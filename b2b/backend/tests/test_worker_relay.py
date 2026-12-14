from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from celery.concurrency.solo import TaskPool
from celery.exceptions import ImproperlyConfigured

from app.worker import tasks

IDLE = SimpleNamespace(claimed=0, delivered=0, failed=0)


def worker(*queues):
    routing = SimpleNamespace(consume_from=queues)
    app = SimpleNamespace(amqp=SimpleNamespace(queues=routing))
    return SimpleNamespace(app=app, pool_cls=TaskPool, concurrency=1)


@pytest.fixture
def poller(monkeypatch):
    monkeypatch.setattr(tasks, "_ports", {})
    monkeypatch.setattr(tasks, "_poller", None)
    return tasks.OutboxPoller(None)


def test_dedicated_queue_and_real_port_required(poller):
    assert not poller.include_if(worker("celery"))
    for queues in [("relay",), ("revalidate",), ("relay", "celery")]:
        with pytest.raises(ImproperlyConfigured):
            poller.include_if(worker(*queues))
    tasks.register_outbox(relay_once=Mock())
    wrong = worker("relay")
    wrong.concurrency = 2
    with pytest.raises(ImproperlyConfigured):
        poller.include_if(wrong)
    with pytest.raises(RuntimeError):
        tasks.relay_outbox()


@pytest.mark.parametrize("limit", [0, 11, True, 1.5, "1", None])
def test_reject_invalid_batch_size(poller, limit):
    with pytest.raises(ValueError):
        tasks.relay_outbox(limit)


def test_coalesced_hints_and_queue_isolation(poller, monkeypatch):
    tasks.register_outbox(relay_once=Mock(), revalidate_once=Mock())
    assert poller.include_if(worker("revalidate"))
    monkeypatch.setattr(tasks, "_poller", poller)
    with pytest.raises(RuntimeError):
        tasks.relay_outbox()
    for _ in range(100):
        tasks.revalidate_outbox(3)
    assert poller.wake.get_nowait() == 3
    assert poller.wake.empty()


def test_drain_before_idle_and_recover_without_retrying_batch(poller, monkeypatch, caplog):
    # Core reports a failed delivery, then raises. Only Core can retry an event.
    batch = Mock(
        side_effect=[
            SimpleNamespace(claimed=1, delivered=0, failed=1),
            TimeoutError("private data"),
            IDLE,
        ]
    )
    tasks.register_outbox(relay_once=batch)
    assert poller.include_if(worker("relay"))
    backoff = Mock()
    monkeypatch.setattr(poller.stopping, "wait", backoff)

    def idle(*, timeout):
        assert 0.1 <= timeout <= 0.25
        assert batch.call_count == 3
        poller.stopping.set()
        raise tasks.Empty

    monkeypatch.setattr(poller.wake, "get", idle)
    poller.run()
    backoff.assert_called_once_with(1)
    assert "private data" not in caplog.text
    assert "Outbox port failed" in caplog.text
    assert all(call.kwargs == {"limit": 10} for call in batch.call_args_list)


def test_live_thread_wakes_and_stops(poller, monkeypatch):
    waiting = tasks.Event()
    delivered = tasks.Event()
    monkeypatch.setattr(tasks, "uniform", lambda *_: 30)

    def batch(*, limit):
        (waiting if limit == 10 else delivered).set()
        return IDLE

    tasks.register_outbox(relay_once=batch)
    assert poller.include_if(worker("relay"))
    poller.start(None)
    try:
        assert waiting.wait(2)
        tasks.relay_outbox(2)
        assert delivered.wait(2)
    finally:
        poller.stop(None)
    assert not poller.thread.is_alive()
    with pytest.raises(RuntimeError):
        tasks.relay_outbox()
