import hashlib
import json
import secrets
import uuid

from pwdlib import PasswordHash

from app.core import redis as redis_store
from app.core.config import get_settings

password_hasher = PasswordHash.recommended()  # Argon2


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return password_hasher.verify(password, password_hash)


# Phiên đăng nhập phía server: cookie chỉ chứa mã ngẫu nhiên; Redis lưu theo hash của mã,
# nên lộ dữ liệu Redis không lộ cookie. Đăng xuất / khóa tài khoản có hiệu lực ngay.
def _key(token: str) -> str:
    return "fudii:session:" + hashlib.sha256(token.encode()).hexdigest()


def create_session(user_id: uuid.UUID) -> str:
    token = secrets.token_urlsafe(32)
    ttl = get_settings().session_ttl_hours * 3600
    redis_store.redis_client.set(_key(token), json.dumps({"user_id": str(user_id)}), ex=ttl)
    return token


def session_user_id(token: str) -> uuid.UUID | None:
    raw = redis_store.redis_client.get(_key(token))
    if raw is None:
        return None
    try:
        return uuid.UUID(json.loads(raw)["user_id"])
    except (ValueError, KeyError, TypeError):
        return None


def delete_session(token: str) -> None:
    redis_store.redis_client.delete(_key(token))
