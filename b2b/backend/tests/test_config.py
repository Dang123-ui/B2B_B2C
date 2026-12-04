import pytest
from pydantic import ValidationError

from app.core.config import Settings

BASE = {"database_url": "sqlite://", "redis_url": "redis://x"}
SAMPLE = "dev-only-change-me-0123456789abcdef0123456789"


def test_sample_secret_allowed_in_development():
    assert Settings(**BASE, environment="development", jwt_secret=SAMPLE)


def test_sample_secret_rejected_in_production():
    with pytest.raises(ValidationError):
        Settings(**BASE, environment="production", jwt_secret=SAMPLE)


def test_short_secret_rejected():
    with pytest.raises(ValidationError):
        Settings(**BASE, jwt_secret="too-short")
