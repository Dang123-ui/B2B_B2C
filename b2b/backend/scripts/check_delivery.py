"""Destructive only to its own fixtures. Run on an isolated integration stack."""

import logging
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from hashlib import sha256
from io import BytesIO
from uuid import uuid4

import urllib3
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import select

from app.core.config import get_settings
from app.core.db import SessionLocal
from app.main import app
from app.modules.cms.storage import BUCKET, process_pending
from app.modules.content.relay import process_outbox_batch
from app.modules.content.revision_models import OutboxEvent
from app.modules.users.service import create_account


def run():
    assert os.environ["F2B_TEST_STACK"] == "isolated" and get_settings().environment != "production"
    logging.disable(logging.INFO)
    prefix = uuid4().hex[:10]
    password = uuid4().hex
    email = f"{prefix}@example.test"
    with SessionLocal() as db:
        create_account(db, email=email, password=password, role="admin", status="active")
        db.commit()
    c = TestClient(app, headers={"x-fudii-csrf": "1"})
    api = "/api/v1"
    admin = api + "/admin"
    assert c.post(api + "/auth/login", json=dict(email=email, password=password)).status_code == 200
    buf = BytesIO()
    Image.new("RGB", (640, 360), "blue").save(buf, "PNG")
    raw = buf.getvalue()
    r = c.post(
        admin + "/media/presign",
        json=dict(
            filename="probe.png",
            alt_text="Probe",
            size_bytes=len(raw),
            mime_type="image/png",
            sha256=sha256(raw).hexdigest(),
        ),
    )
    assert r.status_code == 200, r.text
    ticket = r.json()
    http = urllib3.PoolManager(timeout=5, retries=False)
    put = http.request("PUT", ticket["upload_url"], body=raw, headers={"Content-Type": "image/png"})
    assert put.status == 200, put.status
    media = admin + "/media/" + ticket["media_id"]
    r = c.post(media + "/complete", json={"rights_approved": True})
    assert r.status_code == 202, r.text

    def until(state):
        for _ in range(8):
            a = c.get(media).json()
            if a["state"] == state:
                return a
            assert process_pending(), a
        raise AssertionError(state)

    asset = until("ready")
    assert len(asset["variants"]) == 4
    url = os.environ["MEDIA_GATEWAY"] + asset["url"]
    assert http.request("GET", url).status in (403, 404)
    assert (
        http.request(
            "GET", get_settings().minio_endpoint + "/" + BUCKET + "/original/" + asset["sha256"]
        ).status
        == 403
    )
    assert c.post(media + "/publish").status_code == 202
    until("published")
    res = http.request("GET", url)
    assert res.status == 200 and Image.open(BytesIO(res.data)).size == (640, 360), res.status
    assert res.headers["Content-Type"] == "image/webp" and "ETag" in res.headers
    assert http.request("GET", url, headers={"Range": "bytes=0-9"}).status == 206
    print("media OK", asset["url"], sha256(res.data).hexdigest(), flush=True)
    page = admin + "/pages/" + prefix
    public = api + "/public/pages/" + prefix

    def edit(version, title):
        return c.put(
            page + "/draft",
            json=dict(expected_version=version, content=dict(title=title, imageUrl=asset["url"])),
        )

    r = edit(0, "first")
    assert r.status_code == 200, r.text
    assert c.get(public).status_code == 404

    def publish(v):
        r = c.post(
            page + "/publish",
            headers={"Idempotency-Key": f"{prefix}-{v}"},
            json=dict(expected_version=v),
        )
        assert r.status_code == 200, r.text
        return r.json()

    initial = publish(1)
    assert publish(1) == initial
    assert c.get(public).json()["title"] == "first"
    hit = c.get(public)
    assert hit.headers["x-cache"] == "hit"
    assert c.get(public, headers={"If-None-Match": hit.headers["etag"]}).status_code == 304
    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = sorted(
            pool.map(lambda i: edit(initial["version"], "edit" + str(i)).status_code, range(2))
        )
    assert codes == [200, 409], codes
    assert c.get(public).json()["title"] == "first"
    published = publish(initial["version"] + 1)
    assert c.get(public).json()["title"].startswith("edit")
    assert c.delete(media).status_code == 409
    with SessionLocal() as db:
        cfg = get_settings()
        original = cfg.revalidate_url
        cfg.revalidate_url = "http://127.0.0.1:1/revalidate"
        try:
            assert process_outbox_batch(db) == 0
        finally:
            cfg.revalidate_url = original
        events = db.scalars(select(OutboxEvent).where(OutboxEvent.published_at.is_(None))).all()
        assert events and all(e.attempts for e in events)
        for ev in events:
            ev.next_attempt_at = datetime.now(UTC)
        db.commit()
        assert process_outbox_batch(db) >= 2
    replay = api + "/events/public?once=true"
    first = c.get(replay).text
    assert prefix in first and "actor_id" not in first
    last = first.split("id: ")[-1].splitlines()[0]
    assert prefix not in c.get(replay, headers={"Last-Event-ID": last}).text
    r = c.post(
        page + "/rollback",
        json=dict(
            expected_version=published["version"], revision_id=initial["published_revision_id"]
        ),
    )
    assert r.status_code == 200, r.text
    assert c.get(public).json()["title"] == "first"
    assert (
        c.post(page + "/unpublish", json={"expected_version": r.json()["version"]}).status_code
        == 200
    )
    assert c.get(public).status_code == 404
    print("publish/rollback, concurrent edit, ETag, invalidation, outbox retry and SSE replay OK")


if __name__ == "__main__":
    run()
