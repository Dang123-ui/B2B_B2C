import os

# Đặt trước khi import app: test dùng SQLite trong bộ nhớ + Redis giả (fakeredis).
os.environ.update(DATABASE_URL="sqlite://", REDIS_URL="redis://127.0.0.1:1/0")

import fakeredis  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import app.models  # noqa: E402, F401
from app.core import redis as redis_store  # noqa: E402
from app.core.db import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.modules.users.roles import AccountStatus  # noqa: E402
from app.modules.users.service import create_account  # noqa: E402
from app.seed.loader import load_reference  # noqa: E402

PASSWORD = "matkhau-test-123"
CSRF = {"x-fudii-csrf": "1"}


@pytest.fixture(autouse=True)
def fake_redis(monkeypatch):
    monkeypatch.setattr(redis_store, "redis_client", fakeredis.FakeRedis(decode_responses=True))


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(engine, expire_on_commit=False)
    with factory() as session:
        yield session
    engine.dispose()


@pytest.fixture
def client(db):
    app.dependency_overrides[get_db] = lambda: db
    yield TestClient(app, headers=CSRF)
    app.dependency_overrides.clear()


@pytest.fixture
def seeded(db):
    load_reference(db)
    return db


@pytest.fixture
def account(db):
    """Tạo tài khoản đã duyệt theo role."""

    def make(
        role: str,
        email: str | None = None,
        business_type: str | None = None,
        status=AccountStatus.ACTIVE,
    ):
        return create_account(
            db, email=email or f"{role}-{business_type or 'x'}@example.com", password=PASSWORD,
            role=role, status=status, business_type=business_type,
            organization_name="Cửa hàng thử" if role == "business" else None,
        )  # fmt: skip

    return make


@pytest.fixture
def login(client, account):
    """Đăng nhập (cookie phiên lưu trong client) và trả về thông tin /auth/login."""

    def do(role: str, business_type: str | None = None, **kw) -> dict:
        user = account(role, business_type=business_type, **kw)
        r = client.post("/api/v1/auth/login", json={"email": user.email, "password": PASSWORD})
        assert r.status_code == 200, r.text
        return r.json()

    return do
