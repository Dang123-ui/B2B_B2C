from redis import Redis
from redis.backoff import NoBackoff
from redis.retry import Retry

from app.core.config import get_settings

redis_client = Redis.from_url(
    get_settings().redis_url,
    decode_responses=True,
    socket_timeout=2,
    socket_connect_timeout=1,
    retry=Retry(NoBackoff(), 0),
)

# Celery Beat → worker ghi key này định kỳ; health check đọc để biết worker còn chạy.
WORKER_HEARTBEAT_KEY = "fudii:worker:heartbeat"
