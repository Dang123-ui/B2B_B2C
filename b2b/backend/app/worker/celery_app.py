from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "fudii", broker=settings.redis_url, backend=settings.redis_url, include=["app.worker.tasks"]
)
celery_app.conf.update(
    timezone="Asia/Ho_Chi_Minh",
    result_expires=3600,
    broker_connection_retry_on_startup=True,
    # Celery Beat: lịch chạy định kỳ. heartbeat chứng minh beat + worker đang hoạt động.
    worker_prefetch_multiplier=1,
    beat_schedule={
        "publication-relay": {
            "task": "app.worker.tasks.relay_publications",
            "schedule": 2.0,
            "options": {"expires": 4},
        },
        "worker-heartbeat": {"task": "app.worker.tasks.heartbeat", "schedule": 30.0},
    },
)

if settings.minio_endpoint:
    celery_app.conf.beat_schedule.update(
        {
            "media": {
                "task": "app.worker.tasks.media_batch",
                "schedule": 3.0,
                "options": {"expires": 6},
            },
            "media-cleanup": {"task": "app.worker.tasks.clean_uploads", "schedule": 3600.0},
        }
    )
