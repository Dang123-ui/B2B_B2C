from datetime import UTC, datetime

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
