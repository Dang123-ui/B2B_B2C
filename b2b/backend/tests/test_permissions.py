import pytest

from app.modules.business.segments import SEGMENTS
from app.modules.identity.roles import ROLE_PERMISSIONS, Role
from app.worker.tasks import ping


def test_every_role_has_permissions():
    assert set(ROLE_PERMISSIONS) == set(Role)


@pytest.mark.parametrize(
    ("role", "segment", "portal", "integrations"),
    [
        ("admin", None, 200, 200),
        ("staff", None, 403, 200),
        ("business", "tap-hoa", 200, 403),
        ("kol", None, 403, 403),
        ("koc", None, 403, 403),
        ("ctv", None, 403, 403),
    ],
)
def test_access_by_role(client, login, role, segment, portal, integrations):
    headers = login(role, segment=segment)
    assert client.get("/api/v1/business/portal", headers=headers).status_code == portal
    assert client.get("/api/v1/integrations", headers=headers).status_code == integrations


def test_portal_returns_users_segment(client, login):
    body = client.get(
        "/api/v1/business/portal", headers=login("business", segment="nha-may")
    ).json()
    assert body["segment"]["code"] == "nha-may"
    assert "orders" not in body["segment"]["tabs"]


def test_integrations_are_not_configured_by_default(client, login):
    items = client.get("/api/v1/integrations", headers=login("admin")).json()
    assert {i["code"] for i in items} == {"haravan", "facebook", "tiktok", "zalo", "email"}
    assert not any(i["configured"] for i in items)


def test_segments_are_public_and_complete(client):
    items = client.get("/api/v1/business/segments").json()
    assert len(items) == 12
    assert len({i["code"] for i in items}) == 12
    assert all(i["tabs"][0] == "overview" for i in items)


def test_segment_codes_match_reference_files():
    from pathlib import Path

    html = Path(__file__).resolve().parents[2]
    refs = {p.stem.removeprefix("TaiKhoan_") for p in html.glob("TaiKhoan_*.html")}
    if refs:  # bản clone có thể thiếu file HTML lớn
        assert refs == {s.code for s in SEGMENTS}


def test_ping_task_runs():
    assert ping.apply().get() == "pong"
