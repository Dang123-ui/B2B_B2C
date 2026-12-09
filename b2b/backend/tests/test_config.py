import pytest
from pydantic import ValidationError

from app.core.config import Settings

BASE = {"database_url": "sqlite://", "redis_url": "redis://x"}


def test_development_defaults_are_valid():
    assert Settings(**BASE).session_cookie_secure is False


def test_production_requires_secure_cookie():
    with pytest.raises(ValidationError):
        Settings(**BASE, environment="production", trusted_origins=["https://fudii.vn"])


def test_production_rejects_localhost_origins():
    with pytest.raises(ValidationError):
        Settings(**BASE, environment="production", session_cookie_secure=True)


def test_production_ok():
    s = Settings(
        **BASE,
        environment="production",
        session_cookie_secure=True,
        trusted_origins=["https://fudii.vn"],
    )
    assert s.environment == "production"
