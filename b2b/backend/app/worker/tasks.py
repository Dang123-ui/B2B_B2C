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


@celery_app.task(ignore_result=True, soft_time_limit=50, time_limit=65)
def relay_publications():
    import app.models  # noqa: F401
    from app.core.db import SessionLocal
    from app.modules.content.relay import process_outbox_batch

    with SessionLocal() as db:
        process_outbox_batch(db)


@celery_app.task(ignore_result=True, soft_time_limit=60, time_limit=75)
def media_batch():
    import app.models  # noqa: F401
    from app.modules.cms.storage import process_pending

    for _ in range(4):
        if not process_pending():
            break


@celery_app.task(ignore_result=True, time_limit=600)
def clean_uploads():
    import app.models  # noqa: F401
    from app.modules.cms.storage import cleanup

    cleanup()
