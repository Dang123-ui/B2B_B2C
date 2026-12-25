"""Run with a seeded test stack. One loopback Uvicorn process, external PG + Redis."""

import argparse
import json
import logging
import math
import platform
import socket
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import psutil
import urllib3
import uvicorn
from sqlalchemy import event

from app.core.db import engine
from app.main import app


def run(users=10, count=500, snapshot=False):
    logging.disable(logging.INFO)
    paths = [
        "catalog/products?limit=24",
        "catalog/categories",
        "content/solutions",
        "public/stats",
        "content/index-entries",
    ]
    if snapshot:
        paths.append("public/snapshot")
    server = uvicorn.Server(uvicorn.Config(app, access_log=False, log_level="warning"))
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    root = f"http://127.0.0.1:{sock.getsockname()[1]}/api/v1/"
    thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
    thread.start()
    for _ in range(100):
        if server.started:
            break
        time.sleep(0.05)
    pool = urllib3.PoolManager(maxsize=users, timeout=5, retries=False)

    def get(i):
        start = time.perf_counter()
        try:
            r = pool.request("GET", root + paths[i % len(paths)])
            return (time.perf_counter() - start) * 1000, r.status, r.headers.get("X-Cache")
        except urllib3.exceptions.HTTPError:
            return (time.perf_counter() - start) * 1000, 0, None

    for i in range(len(paths)):
        assert get(i)[1] == 200
    sql = []

    @event.listens_for(engine, "before_cursor_execute")
    def before(conn, cursor, statement, parameters, context, many):
        context.bench_start = time.perf_counter()

    @event.listens_for(engine, "after_cursor_execute")
    def after(conn, cursor, statement, parameters, context, many):
        sql.append(1000 * (time.perf_counter() - context.bench_start))

    proc = psutil.Process()
    proc.cpu_percent()
    start = time.perf_counter()
    with ThreadPoolExecutor(max_workers=users) as workers:
        results = list(workers.map(get, range(count)))
    elapsed = time.perf_counter() - start
    values = sorted(i[0] for i in results)
    print(
        json.dumps(
            dict(
                os=platform.platform(),
                python=platform.python_version(),
                logical_cpu=psutil.cpu_count(),
                ram_gib=round(psutil.virtual_memory().total / 2**30, 1),
                users=users,
                requests=count,
                paths=paths,
                cpu_percent=proc.cpu_percent(),
                rss_end_mib=round(proc.memory_info().rss / 2**20, 1),
                p_ms={p: round(values[math.ceil(count * p / 100) - 1], 2) for p in (50, 95, 99)},
                seconds=round(elapsed, 2),
                rps=round(count / elapsed, 1),
                errors=sum(r[1] != 200 for r in results),
                hits=sum(r[2] == "hit" for r in results),
                sql_count=len(sql),
                sql_mean_ms=round(sum(sql) / max(1, len(sql)), 2),
            )
        )
    )
    server.should_exit = True
    thread.join(5)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--snapshot", action="store_true")
    run(snapshot=parser.parse_args().snapshot)
