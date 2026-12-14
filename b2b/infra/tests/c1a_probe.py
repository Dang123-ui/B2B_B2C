"""C1a test-only ports. Real transports, no Core tables or application wiring."""

import os
import socket
import time
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Event, Thread
from types import SimpleNamespace

import psycopg
from app.worker.celery_app import celery_app as celery_app
from app.worker.tasks import register_outbox, relay_outbox, revalidate_outbox
from redis import Redis
from redis.backoff import NoBackoff
from redis.retry import Retry

db = os.environ["DATABASE_URL"]
redis = Redis.from_url(os.environ["REDIS_URL"], socket_timeout=3, decode_responses=True)
idle = SimpleNamespace(claimed=0, delivered=0, failed=0)
sent = SimpleNamespace(claimed=1, delivered=1, failed=0)


def relay_once(*, limit):
    redis.sadd("probe:relays", socket.gethostname())
    if limit != 10:
        redis.set("probe:relay_hint", limit)
    if not redis.exists("probe:ready"):
        return idle
    # Test ledger only. The driver explicitly controls lease expiry and retries.
    with psycopg.connect(db) as conn:
        row = conn.execute("""
            UPDATE probe SET attempt=attempt+1, state='busy'
            WHERE state='ready' AND attempt<10 RETURNING attempt
        """).fetchone()
    if not row:
        if redis.get("probe:failed_worker") == socket.gethostname():
            redis.set("probe:resumed", "1")
        return idle
    attempt = row[0]
    if attempt == 10:
        # Unreachable test sink. No ACK or local retry by the worker.
        redis.set("probe:failed_worker", socket.gethostname())
        Redis(host="127.0.0.1", port=1, retry=Retry(NoBackoff(), 0)).xadd(
            "probe:stream", {"version": 1}
        )
    redis.xadd("probe:stream", {"version": 1})
    if attempt == 1:
        # A late ACK must lose to the subsequent claim.
        redis.blpop("probe:release", timeout=2)
    with psycopg.connect(db) as conn:
        ack = conn.execute(
            "UPDATE probe SET state='done' WHERE state='busy' AND attempt=%s", (attempt,)
        ).rowcount
    redis.rpush("probe:acks", f"{attempt}:{ack}")
    return sent if ack else SimpleNamespace(claimed=1, delivered=0, failed=1)


def revalidate_once(*, limit):
    if limit == 4:
        redis.set("probe:purging", "1")
        redis.blpop("probe:purge_release", timeout=2)
        redis.set("probe:purging", "0")
        raise TimeoutError("test-only purge timeout")
    if redis.get("probe:purging") == "0":
        redis.set("probe:purge_recovered", "1")
    return idle


register_outbox(relay_once=relay_once, revalidate_once=revalidate_once)


def wait_until(check, timeout=10):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        if check():
            return
        time.sleep(0.03)
    raise AssertionError(f"Timed out at line {check.__code__.co_firstlineno}")


def check_workers():
    wait_until(lambda: redis.scard("probe:relays") == 2, 30)
    relay_outbox.delay(3)
    wait_until(lambda: redis.get("probe:relay_hint") == "3")
    with psycopg.connect(db, autocommit=True) as conn:
        conn.execute("CREATE TABLE probe(attempt int, state text)")
        conn.execute("INSERT INTO probe VALUES (0, 'ready')")
        revalidate_outbox.delay(4)
        wait_until(lambda: redis.get("probe:purging") == "1")
        redis.set("probe:ready", "1")  # No hint. Rely on the fallback poll.
        wait_until(lambda: redis.xlen("probe:stream") == 1)
        assert conn.execute("UPDATE probe SET state='ready' WHERE state='busy'").rowcount == 1
        assert redis.blpop("probe:acks", timeout=3) == ("probe:acks", "2:1")
        assert redis.get("probe:purging") == "1"
        redis.rpush("probe:release", "go")
        redis.rpush("probe:purge_release", "go")
        assert redis.blpop("probe:acks", timeout=3) == ("probe:acks", "1:0")
        assert redis.xlen("probe:stream") == 2
        assert conn.execute("SELECT * FROM probe").fetchone() == (2, "done")
        wait_until(lambda: redis.exists("probe:purge_recovered"))
        conn.execute("UPDATE probe SET attempt=9, state='ready'")
        wait_until(lambda: redis.exists("probe:resumed"))
        assert conn.execute("SELECT * FROM probe").fetchone() == (10, "busy")
        # Only the Core sweeper can finalize an expired lease. Simulate its decision.
        conn.execute("UPDATE probe SET state='failed' WHERE attempt=10 AND state='busy'")
        relay_outbox.delay(2)
        wait_until(lambda: redis.get("probe:relay_hint") == "2")
        assert conn.execute("SELECT * FROM probe").fetchone() == (10, "failed")
        assert redis.xlen("probe:stream") == 2
    print("PASS unavailable test Redis sink, no worker ACK or attempt 11 in test ledger")
    print("PASS two relay workers, hints, polling, duplicate XADD, fenced ACK, independent purge")


release_frame = Event()


class Origin(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        if self.path != "/api/v1/events/public":
            self.send_error(418)  # A forwarded internal request is a test failure.
            return
        cursor = self.headers.get("Last-Event-ID")
        if cursor in {"429-0", "503-0"}:
            self.send_response(int(cursor[:3]))
            self.send_header("Retry-After", "7")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        assert cursor == "7-0" and not self.headers.get("Accept-Encoding")
        assert self.request_version == "HTTP/1.1"
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(b": ping\n\n")
        self.wfile.flush()
        if release_frame.wait(5):
            self.wfile.write(b"id: 8-0\ndata: {}\n\n")


def check_proxy():
    server = ThreadingHTTPServer(("0.0.0.0", 8000), Origin)
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        for port in (8080, 8081, 8082):
            for path in ("/api/revalidate", "/api/internal/test", "/internal/v1/test"):
                client = HTTPConnection("nginx", port, timeout=3)
                client.request("POST", path)
                assert client.getresponse().status == 404
                client.close()
            for cursor in ("429-0", "503-0", "7-0"):
                release_frame.clear()
                client = HTTPConnection("nginx", port, timeout=3)
                client.request(
                    "GET",
                    "/api/v1/events/public",
                    headers={"Last-Event-ID": cursor, "Accept-Encoding": "gzip"},
                )
                response = client.getresponse()
                if cursor == "7-0":
                    assert response.status == 200 and not response.getheader("Content-Encoding")
                    assert response.getheader("Cache-Control") == "no-store"
                    assert response.read(8) == b": ping\n\n"
                    release_frame.set()
                    assert response.read() == b"id: 8-0\ndata: {}\n\n"
                else:
                    assert response.status == int(cursor[:3])
                    assert response.getheader("Retry-After") == "7"
                client.close()
    finally:
        server.shutdown()
        server.server_close()
    print(
        "PASS all three origins, internal routes blocked, SSE ping before EOF, cursor and Retry-After"
    )


if __name__ == "__main__":
    check_workers()
    check_proxy()
