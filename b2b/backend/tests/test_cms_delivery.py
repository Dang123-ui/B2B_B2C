import io
from uuid import uuid4

import pytest
from PIL import Image
from sqlalchemy import select

from app.modules.catalog.models import Brand, Company, Product
from app.modules.catalog.schemas import allowed_purchase_url
from app.modules.cms.storage import validate
from app.modules.content.relay import process_outbox_batch
from app.modules.content.revision_models import OutboxEvent

API = "/api/v1"
ADMIN = API + "/admin"


def test_page_versions_rollback_and_replay(client, db, login):
    login("staff")
    page = ADMIN + "/pages/home"
    r = client.put(page + "/draft", json={"content": {"title": "Private"}, "expected_version": 0})
    assert r.status_code == 200
    assert r.json()["version"] == 1
    assert (
        client.put(page + "/draft", json={"content": {}, "expected_version": 0}).status_code == 409
    )
    assert client.get(API + "/public/pages/home").status_code == 404
    assert client.post(page + "/publish").status_code == 403
    assert db.scalar(select(OutboxEvent)) is None
    login("admin")
    args = {
        "headers": {"Idempotency-Key": "publish-page-home-" + str(uuid4())},
        "json": {"expected_version": 1},
    }
    result = client.post(page + "/publish", **args).json()
    assert client.post(page + "/publish", **args).json() == result
    assert (
        client.get(page + "/revisions").json()[0]["revision_id"] == result["published_revision_id"]
    )
    assert process_outbox_batch(db) == 1
    assert process_outbox_batch(db) == 0
    stream = API + "/events/public?once=true"
    frame = client.get(stream).text
    assert "Private" not in frame and '"slug":"home"' in frame
    event_id = frame.split("id: ")[1].splitlines()[0]
    assert "content.changed" not in client.get(stream, headers={"Last-Event-ID": event_id}).text
    assert "event: resync" in client.get(stream, headers={"Last-Event-ID": "missing"}).text
    assert (
        client.post(page + "/unpublish", json={"expected_version": result["version"]}).status_code
        == 200
    )
    assert client.get(API + "/public/pages/home").status_code == 404


def test_media_boundary(client, login):
    login("staff")
    endpoint = ADMIN + "/media/presign"
    for mime in ["image/svg+xml", "text/html", "image/gif"]:
        assert (
            client.post(
                endpoint, json=dict(filename="a", mime_type=mime, size_bytes=45, alt_text="")
            ).status_code
            == 422
        )
    with pytest.raises(ValueError):
        validate(b"abc", "application/pdf")
    buf = io.BytesIO()
    Image.new("RGB", (2, 2)).save(buf, "PNG")
    validate(buf.getvalue(), "image/png")
    with pytest.raises(ValueError):
        validate(buf.getvalue(), "image/jpeg")
    for content in [
        {"secret": "x"},
        {"sections": [{"type": "h25", "id": "hero", "content": {"metrics": [0]}}]},
        {"ctaHref": "//bad.test"},
        {"price": 10},
        {"html": "<img>"},
        {"x": "data:image/png;base64,..."},
    ]:
        assert client.put(ADMIN + "/pages/home/draft", json={"content": content}).status_code == 422


def test_hidden_supplier_brand_and_purchase(client, seeded):
    p = seeded.scalar(select(Product))
    assert allowed_purchase_url("https://bad.test@phatkiengia.com/") is None
    assert allowed_purchase_url("https://phatkiengia.com:8888/") is None
    for row in [seeded.get(Company, p.company_code), seeded.get(Brand, p.brand)]:
        row.published = False
        seeded.commit()
        assert client.get(API + "/catalog/products/" + p.slug).status_code == 404
        assert p.slug not in [x["slug"] for x in client.get(API + "/index-entries").json()]
        row.published = True
        seeded.commit()


def test_seo_edit_requires_independent_review(client, seeded, login):
    login("staff")
    url = ADMIN + "/seo/category/thit"
    r = client.put(
        url,
        json={
            "expected_version": 0,
            "seo_title": "Review me",
            "noindex": True,
            "canonical_url": "/danh-muc/thit",
        },
    )
    assert r.status_code == 200, r.text
    assert client.put(url, json={"expected_version": 0, "noindex": True}).status_code == 409
    rid = r.json()["revision_id"]
    path = ADMIN + "/revisions/" + rid
    draft = client.get(path).json()
    assert client.get(API + "/catalog/categories/thit").json()["seo"]["noindex"] is False

    def command(path, **kwargs):
        result = client.post(path, json=kwargs, headers={"Idempotency-Key": str(uuid4())})
        assert result.status_code == 200, result.text

    command(path + "/submit", data_hash=draft["data_hash"])
    login("admin")
    command(path + "/review", data_hash=draft["data_hash"], decision="approve")
    command(ADMIN + "/content/category/thit/publish", revision_id=rid, expected_version=0)
    assert client.get(API + "/catalog/categories/thit").json()["seo"]["seo_title"] == "Review me"
    assert "thit" not in [e["slug"] for e in client.get(API + "/index-entries").json()]


@pytest.mark.parametrize(
    ("kind", "key", "body"),
    [
        (
            "article",
            "ban-tin",
            dict(slug="ban-tin", title="Today", kind="market_news", body=[["p", "Summary"]]),
        ),
        ("company", "NEW", dict(code="NEW", full_name="Supplier")),
        (
            "solution",
            "tap-hoa",
            dict(
                segment="tap-hoa",
                sections=[dict(type="hero", order=0, id="header", heading="Hello")],
            ),
        ),
        (
            "ecatalogue",
            "ke-vang",
            dict(slug="ke-vang", pages=[{"pageNumber": 1, "imageUrl": "/images/p.jpg"}]),
        ),
        (
            "recipe",
            "test",
            dict(slug="test", title="Soup", servings=1, steps=["Cook"], ingredients=[]),
        ),
    ],
)
def test_studio_draft(client, seeded, login, kind, key, body):
    login("staff")
    path = f"{ADMIN}/content/{kind}/{key}"
    res = client.post(path + "/revisions", json={"data": body})
    assert res.status_code == 201, res.text
    assert res.json()["revision_id"]
    assert client.get(path).json()["open_draft_count"] == 1
    assert client.get(f"{ADMIN}/content/{kind}?status=draft").json()["total"] == 1


def test_unapproved_logo_never_emits_public_event(client, login, db):
    login("staff")
    path = ADMIN + "/partner-logos"
    logo = dict(id="pending", name="Pending", group="customer", imageUrl="/logo.png")
    assert client.post(path, json=logo).status_code == 201
    assert client.put(path + "/pending", json={"name": "Draft"}).status_code == 200
    assert client.patch(path + "/reorder", json={"ids": ["pending"]}).status_code == 403
    assert client.delete(path + "/pending").status_code == 204
    assert db.scalar(select(OutboxEvent)) is None


def test_variant_references_survive_unpublish(client, login, db):
    from app.modules.cms.models import MediaAsset

    login("admin")
    mid = uuid4()
    prefix = f"/media/{mid}/"
    url = prefix + "240.webp"
    db.add(
        MediaAsset(
            id=mid,
            url=prefix + "1600.webp",
            alt="Hero",
            mime_type="image/png",
            variants=[dict(url=url)],
            rights_approved=True,
            state="published",
        )
    )
    db.commit()
    path = ADMIN + "/pages/home"
    assert (
        client.put(path + "/draft", json={"content": {"imageUrl": prefix + "bogus"}}).status_code
        == 409
    )
    assert client.put(path + "/draft", json={"content": {"imageUrl": url}}).status_code == 200
    assert client.post(path + "/publish").status_code == 200
    assert client.post(path + "/unpublish").status_code == 200
    assert client.delete(ADMIN + "/media/" + str(mid)).status_code == 409


def test_session_failure_is_not_anonymous(client, login, monkeypatch):
    from redis.exceptions import ConnectionError

    from app.core import redis as store

    login("admin")

    def outage(*args):
        raise ConnectionError("private diagnostic")

    monkeypatch.setattr(store.redis_client, "get", outage)
    response = client.get(ADMIN + "/site-settings")
    assert response.status_code == 503 and "private diagnostic" not in response.text
    assert client.get(API + "/public/stats").status_code == 200
