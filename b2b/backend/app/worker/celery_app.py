from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "fudii", broker=settings.redis_url, backend=settings.redis_url, include=["app.worker.tasks"]
)
celery_app.conf.update(
    timezone="Asia/Ho_Chi_Minh",
    result_expires=3600,
    worker_prefetch_multiplier=1,
    task_routes={
        "app.worker.tasks.relay_outbox": {"queue": "relay"},
        "app.worker.tasks.revalidate_outbox": {"queue": "revalidate"},
    },
    broker_connection_retry_on_startup=True,
    # Celery Beat: lịch chạy định kỳ. heartbeat chứng minh beat + worker đang hoạt động.
    beat_schedule={"worker-heartbeat": {"task": "app.worker.tasks.heartbeat", "schedule": 30.0}},
)
