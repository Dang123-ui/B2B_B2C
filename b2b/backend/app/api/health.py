from collections.abc import Callable

from fastapi import APIRouter, Response, status
from sqlalchemy import text

from app.core.config import get_settings
from app.core.db import engine
from app.core.redis import WORKER_HEARTBEAT_KEY, redis_client
from app.modules.cms.storage import BUCKET, client

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/live")
def live() -> dict:
    return {"status": "ok"}


def _database() -> None:
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))


def _redis() -> None:
    redis_client.ping()


def _media():
    if not client().bucket_exists(BUCKET):
        raise RuntimeError("Missing bucket")


def _worker() -> None:
    if not redis_client.exists(WORKER_HEARTBEAT_KEY):
        raise RuntimeError("no heartbeat")


def _check(fn: Callable[[], None]) -> str:
    try:
        fn()
        return "ok"
    except Exception:
        return "error"


@router.get("/ready")
def ready(response: Response) -> dict:
    """database/redis lỗi → 503 (API chưa phục vụ được). worker chỉ để theo dõi, không chặn API."""
    checks = {"database": _check(_database), "redis": _check(_redis), "worker": _check(_worker)}
    if get_settings().minio_endpoint:
        checks["media"] = _check(_media)
    ok = checks["database"] == "ok" and checks["redis"] == "ok" and checks.get("media") != "error"
    if not ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return {"status": "ok" if ok else "unavailable", "checks": checks}
