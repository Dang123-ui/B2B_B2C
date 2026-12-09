import pytest
from sqlalchemy import select

from app.modules.users.models import User
from tests.conftest import PASSWORD

REGISTER = {
    "account_type": "business", "email": "cafe@example.com", "password": PASSWORD,
    "full_name": "Chủ quán", "business_type": "cafe", "organization_name": "Café Mộc",
}  # fmt: skip


def test_register_login_pending_then_approved(client, login):
    assert client.post("/api/v1/auth/register", json=REGISTER).status_code == 201
    r = client.post("/api/v1/auth/login", json={"email": "cafe@example.com", "password": PASSWORD})
    me = r.json()
    assert me["status"] == "pending"
    assert me["home_app"] == "b2b" and me["home_url"].endswith("/tai-khoan")
    assert me["organization"]["business_type"] == "cafe"
    assert client.get("/api/v1/portal").status_code == 403  # chưa duyệt → chưa vào dashboard

    client.post("/api/v1/auth/logout")
    login("admin")
    pending = client.get("/api/v1/admin/accounts", params={"status": "pending"}).json()
    assert [a["email"] for a in pending] == ["cafe@example.com"]
    assert (
        client.post(f"/api/v1/admin/accounts/{pending[0]['id']}/approve").json()["status"]
        == "active"
    )

    client.post("/api/v1/auth/logout")
    client.post("/api/v1/auth/login", json={"email": "cafe@example.com", "password": PASSWORD})
    portal = client.get("/api/v1/portal").json()
    assert portal["business_type"]["code"] == "cafe"
    assert portal["organization"]["name"] == "Café Mộc"


@pytest.mark.parametrize(
    ("body", "code"),
    [
        ({**REGISTER, "account_type": "admin"}, 422),  # không đăng ký admin công khai
        ({**REGISTER, "business_type": "dieu-hanh"}, 422),  # loại hình đã loại bỏ
        ({**REGISTER, "organization_name": ""}, 422),
        ({**REGISTER, "email": "khong-phai-email"}, 422),
        ({**REGISTER, "password": "ngan"}, 422),
    ],
)
def test_register_validation(client, body, code):
    assert client.post("/api/v1/auth/register", json=body).status_code == code


def test_register_creator_and_duplicate_email(client):
    body = {
        "account_type": "kol",
        "email": "kol@example.com",
        "password": PASSWORD,
        "full_name": "KOL",
    }
    assert client.post("/api/v1/auth/register", json=body).status_code == 201
    assert client.post("/api/v1/auth/register", json=body).status_code == 409


def test_login_routes_each_role_to_its_web(login):
    assert login("admin")["home_app"] == "admin"
    assert login("staff")["home_app"] == "admin"
    assert login("ctv")["home_app"] == "creator"
    assert login("business", business_type="nha-hang")["home_url"].endswith("/tai-khoan")


def test_wrong_password_and_unknown_email_look_the_same(client, account):
    account("admin", email="a@example.com")
    wrong = client.post(
        "/api/v1/auth/login", json={"email": "a@example.com", "password": PASSWORD + "x"}
    )
    unknown = client.post(
        "/api/v1/auth/login", json={"email": "x@example.com", "password": PASSWORD}
    )
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_session_cookie_flags_and_logout(client, login):
    login("admin")
    cookie = client.cookies.jar
    assert any(c.name == "fudii_session" and c.has_nonstandard_attr("HttpOnly") for c in cookie)
    assert client.get("/api/v1/auth/me").status_code == 200
    client.post("/api/v1/auth/logout")
    assert client.get("/api/v1/auth/me").status_code == 401


def test_rejected_or_suspended_cannot_login(client, account, db):
    account("ctv", email="c@example.com", status="rejected")
    r = client.post("/api/v1/auth/login", json={"email": "c@example.com", "password": PASSWORD})
    assert r.status_code == 403


def test_suspend_takes_effect_on_existing_session(client, login, db):
    login("kol")
    user = db.scalar(select(User).where(User.role == "kol"))
    user.status = "suspended"
    db.commit()
    assert client.get("/api/v1/auth/me").status_code == 401


def test_csrf_header_and_origin_required_for_writes(client):
    body = {"email": "x@example.com", "password": PASSWORD}
    no_header = client.post("/api/v1/auth/login", json=body, headers={"x-fudii-csrf": ""})
    assert no_header.status_code == 403
    evil = client.post("/api/v1/auth/login", json=body, headers={"origin": "https://evil.example"})
    assert evil.status_code == 403
    ok_origin = client.post(
        "/api/v1/auth/login", json=body, headers={"origin": "http://localhost:8080"}
    )
    assert ok_origin.status_code == 401  # qua lớp CSRF, sai mật khẩu
