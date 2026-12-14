import logging
from datetime import UTC, datetime
from queue import Empty, Full, Queue
from random import uniform
from threading import Event, Thread
from typing import Protocol

from celery import bootsteps
from celery.concurrency.solo import TaskPool
from celery.exceptions import ImproperlyConfigured

from app.core.redis import WORKER_HEARTBEAT_KEY, redis_client
from app.worker.celery_app import celery_app


@celery_app.task
def ping() -> str:
    """Tác vụ kiểm thử: gửi vào hàng đợi và nhận lại "pong"."""
    return "pong"


@celery_app.task
def heartbeat() -> str:
    now = datetime.now(UTC).isoformat()
    redis_client.set(WORKER_HEARTBEAT_KEY, now, ex=120)  # quá 2 phút không ghi lại = worker dừng
    return now


class RelayResult(Protocol):
    claimed: int
    delivered: int
    failed: int


class Batch(Protocol):
    def __call__(self, *, limit: int) -> RelayResult: ...


logger = logging.getLogger(__name__)
_ports: dict[str, Batch] = {}
_poller = None


def register_outbox(*, relay_once: Batch, revalidate_once: Batch | None = None) -> None:
    """A1b registers Core ports at worker startup, before Celery builds its bootsteps."""
    _ports.clear()
    _ports["relay"] = relay_once
    if revalidate_once is not None:
        _ports["revalidate"] = revalidate_once


class OutboxPoller(bootsteps.StartStopStep):
    """One serial loop per dedicated worker. Only wake-ups travel over the broker."""

    def include_if(self, worker):
        queues = set(worker.app.amqp.queues.consume_from)
        if not queues.intersection({"relay", "revalidate"}):
            return False
        if len(queues) != 1 or worker.pool_cls is not TaskPool or worker.concurrency != 1:
            raise ImproperlyConfigured("Outbox requires one queue, --pool=solo --concurrency=1")
        self.queue = queues.pop()
        if self.queue not in _ports:
            raise ImproperlyConfigured(f"Missing Core port for {self.queue}")
        self.batch = _ports[self.queue]
        self.wake = Queue(maxsize=1)
        self.stopping = Event()
        self.thread = Thread(target=self.run, name=self.queue, daemon=True)
        return True

    def start(self, worker):
        global _poller
        _poller = self
        self.thread.start()

    def close(self, worker):
        global _poller
        _poller = None
        self.stopping.set()
        self.notify(10)

    def stop(self, worker):
        self.close(worker)
        self.thread.join(timeout=5)
        if self.thread.is_alive():
            logger.error("Outbox drain timed out queue=%s", self.queue)

    terminate = stop

    def notify(self, limit: int):
        try:
            self.wake.put_nowait(limit)
        except Full:
            pass  # One pending hint suffices. The durable backlog lives in Core.

    def run(self):
        limit = 10
        while not self.stopping.is_set():
            batch_limit, limit = limit, 10
            try:
                result = self.batch(limit=batch_limit)
                if result.claimed:
                    logger.info(
                        "Outbox queue=%s claimed=%d delivered=%d failed=%d",
                        self.queue,
                        result.claimed,
                        result.delivered,
                        result.failed,
                    )
                    continue
            except Exception:
                # Core owns leases, fencing and retries. Never log the exception payload.
                logger.error("Outbox port failed queue=%s", self.queue)
                self.stopping.wait(1)
                continue
            try:
                limit = self.wake.get(timeout=uniform(0.1, 0.25))
                self.wake.task_done()
            except Empty:
                pass


celery_app.steps["worker"].add(OutboxPoller)


def _signal(queue: str, limit: int):
    if type(limit) is not int or not 1 <= limit <= 10:
        raise ValueError("Outbox wake-up requires limit in 1..10")
    poller = _poller
    if poller is None or poller.queue != queue or poller.stopping.is_set():
        raise RuntimeError("Outbox worker is not ready")
    poller.notify(limit)


@celery_app.task(ignore_result=True)
def relay_outbox(limit: int = 10) -> None:
    """Post-commit hint only. Completion is not a delivery ACK."""
    _signal("relay", limit)


@celery_app.task(ignore_result=True)
def revalidate_outbox(limit: int = 10) -> None:
    _signal("revalidate", limit)
