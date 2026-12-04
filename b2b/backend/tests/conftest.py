import os

# Đặt trước khi import app: test dùng SQLite trong bộ nhớ, không cần PostgreSQL/Redis.
os.environ.update(
    DATABASE_URL="sqlite://",
    REDIS_URL="redis://127.0.0.1:1/0",
    JWT_SECRET="test-only-secret-key-at-least-32-chars",
)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app import cli  # noqa: E402
from app.core.db import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402

PASSWORD = "matkhau-test-123"


@pytest.fixture
def session_factory(monkeypatch):
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(engine, expire_on_commit=False)
    monkeypatch.setattr(cli, "SessionLocal", factory)
    yield factory
    engine.dispose()


@pytest.fixture
def client(session_factory):
    def override():
        with session_factory() as s:
            yield s

    app.dependency_overrides[get_db] = override
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def login(client):
    """Tạo tài khoản theo role rồi trả về header Authorization."""

    def make(role: str, segment: str | None = None, email: str | None = None) -> dict:
        email = email or f"{role}@example.com"
        cli.create_user(email, PASSWORD, role, segment=segment)
        r = client.post("/api/v1/auth/login", json={"email": email, "password": PASSWORD})
        assert r.status_code == 200, r.text
        return {"Authorization": f"Bearer {r.json()['access_token']}"}

    return make
