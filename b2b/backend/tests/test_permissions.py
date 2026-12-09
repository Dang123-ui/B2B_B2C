from pathlib import Path

import pytest

from app.modules.organizations.business_types import BUSINESS_TYPES
from app.modules.users.roles import ROLE_PERMISSIONS, Role
from app.worker.tasks import ping


def test_every_role_has_permissions():
    assert set(ROLE_PERMISSIONS) == set(Role)


@pytest.mark.parametrize(
    ("role", "btype", "accounts", "integrations", "portal"),
    [
        ("admin", None, 200, 200, 404),  # có quyền nhưng không thuộc doanh nghiệp nào
        ("staff", None, 403, 200, 403),
        ("business", "tap-hoa", 403, 403, 200),
        ("kol", None, 403, 403, 403),
        ("koc", None, 403, 403, 403),
        ("ctv", None, 403, 403, 403),
    ],
)
def test_access_by_role(client, login, role, btype, accounts, integrations, portal):
    login(role, business_type=btype)
    assert client.get("/api/v1/admin/accounts").status_code == accounts
    assert client.get("/api/v1/admin/integrations").status_code == integrations
    assert client.get("/api/v1/portal").status_code == portal


def test_portal_only_shows_own_organization(client, account, login):
    account("business", email="other@example.com", business_type="nha-hang")
    me = login("business", business_type="cafe")
    portal = client.get("/api/v1/portal", params={"organization_id": "ignored"}).json()
    assert portal["organization"]["id"] == me["organization"]["id"]
    assert portal["business_type"]["code"] == "cafe"


def test_anonymous_is_rejected(client):
    for path in ("/api/v1/auth/me", "/api/v1/portal", "/api/v1/admin/accounts"):
        assert client.get(path).status_code == 401


def test_business_types_are_the_11_reference_templates(client):
    codes = {t["code"] for t in client.get("/api/v1/business-types").json()}
    assert len(codes) == 11 and "dieu-hanh" not in codes
    refs = Path(__file__).resolve().parents[2] / "references/account-templates"
    files = {p.stem.removeprefix("TaiKhoan_") for p in refs.glob("TaiKhoan_*.html")}
    if files:  # bản clone có thể thiếu file HTML lớn
        assert files == {t.code for t in BUSINESS_TYPES}


def test_ping_task_runs():
    assert ping.apply().get() == "pong"
