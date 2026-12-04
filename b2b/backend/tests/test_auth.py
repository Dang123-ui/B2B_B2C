import pytest
from sqlalchemy import select

from app import cli
from app.modules.identity.models import User
from tests.conftest import PASSWORD


def test_live(client):
    assert client.get("/api/v1/health/live").json() == {"status": "ok"}


def test_login_and_me(client, login):
    headers = login("business", segment="cafe")
    me = client.get("/api/v1/auth/me", headers=headers).json()
    assert me["role"] == "business"
    assert me["business_segment"] == "cafe"
    assert me["permissions"] == ["portal:access"]


def test_wrong_password_and_unknown_email_look_the_same(client):
    cli.create_user("a@example.com", PASSWORD, "admin")
    wrong = client.post(
        "/api/v1/auth/login", json={"email": "a@example.com", "password": PASSWORD + "x"}
    )
    unknown = client.post(
        "/api/v1/auth/login", json={"email": "x@example.com", "password": PASSWORD}
    )
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


@pytest.mark.parametrize("auth", [None, "Bearer not-a-jwt"])
def test_me_requires_valid_token(client, auth):
    headers = {"Authorization": auth} if auth else {}
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401


def test_deactivated_user_is_rejected(client, login, session_factory):
    headers = login("admin")
    with session_factory() as s:
        user = s.scalar(select(User))
        user.is_active = False
        s.commit()
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401


@pytest.mark.parametrize(
    "args",
    [
        ("business", None),  # business thiếu nhóm khách hàng
        ("kol", "cafe"),  # role khác không được có nhóm
        ("business", "khong-co"),  # nhóm không tồn tại
        ("superuser", None),  # role không tồn tại
    ],
)
def test_create_user_validation(session_factory, args):
    role, segment = args
    with pytest.raises(ValueError):
        cli.create_user("b@example.com", PASSWORD, role, segment=segment)


def test_create_user_rejects_short_password_and_duplicate(session_factory):
    with pytest.raises(ValueError):
        cli.create_user("c@example.com", "short", "admin")
    cli.create_user("C@Example.com ", PASSWORD, "admin")
    with pytest.raises(ValueError):
        cli.create_user("c@example.com", PASSWORD, "staff")
