"""Kiểm thử toàn bộ 12 Admin Content operations A1a, idempotency, outbox/relay và SSE."""

from uuid import uuid4

from sqlalchemy import select

from app.modules.catalog.models import Category, Product
from app.modules.content.relay import process_outbox_batch
from app.modules.content.revision_models import (
    AuditLog,
    CacheRevalidation,
    OutboxEvent,
    Publication,
)
from tests.test_a1a_snapshots import product_snapshot


def _idem() -> dict[str, str]:
    return {"Idempotency-Key": str(uuid4())}


def test_full_product_revision_lifecycle_and_idempotency(client, seeded, account, login):
    # 1. Staff tạo nháp sản phẩm mới
    login("staff", email="staff1@example.com")
    snap = product_snapshot() | {
        "slug": "thit-hop-test-a1a",
        "name": "Thịt hộp kiểm thử A1a",
        "ecatalogues": ["global-selection"],
    }
    create_headers = _idem()
    r1 = client.post(
        "/api/v1/admin/content/product/TESTA1A/revisions",
        json={"base_version": None, "data": snap},
        headers=create_headers,
    )
    assert r1.status_code == 201, r1.text
    assert r1.headers.get("cache-control") == "private, no-store"
    rev = r1.json()
    assert rev["status"] == "draft"
    assert rev["revision_no"] == 1

    # Replay đúng Idempotency-Key -> trả y nguyên 201
    r1_replay = client.post(
        "/api/v1/admin/content/product/TESTA1A/revisions",
        json={"base_version": None, "data": snap},
        headers=create_headers,
    )
    assert r1_replay.status_code == 201
    assert r1_replay.json()["id"] == rev["id"]

    # Dùng lại Idempotency-Key với payload khác -> 409 idempotency_conflict
    r1_conflict = client.post(
        "/api/v1/admin/content/product/TESTA1A/revisions",
        json={"base_version": None, "data": snap | {"name": "Tên khác"}},
        headers=create_headers,
    )
    assert r1_conflict.status_code == 409
    assert r1_conflict.json()["code"] == "idempotency_conflict"

    # 2. Staff cập nhật nháp (PATCH) — sai hash bị 409, đúng hash thành công
    r_bad_hash = client.patch(
        f"/api/v1/admin/revisions/{rev['id']}",
        json={"expected_hash": "0" * 64, "data": snap | {"name": "Tên sửa"}},
        headers=_idem(),
    )
    assert r_bad_hash.status_code == 409
    assert r_bad_hash.json()["code"] == "hash_mismatch"

    updated_snap = snap | {"name": "Thịt hộp kiểm thử A1a v2"}
    r_upd = client.patch(
        f"/api/v1/admin/revisions/{rev['id']}",
        json={"expected_hash": rev["data_hash"], "data": updated_snap},
        headers=_idem(),
    )
    assert r_upd.status_code == 200, r_upd.text
    rev = r_upd.json()

    # 3. Staff nộp duyệt (submit)
    r_sub = client.post(
        f"/api/v1/admin/revisions/{rev['id']}/submit",
        json={"data_hash": rev["data_hash"]},
        headers=_idem(),
    )
    assert r_sub.status_code == 200, r_sub.text
    assert r_sub.json()["status"] == "submitted"

    # Staff không có quyền content:publish -> review bị 403
    r_staff_rev = client.post(
        f"/api/v1/admin/revisions/{rev['id']}/review",
        json={"decision": "approve", "data_hash": rev["data_hash"], "note": "ok"},
        headers=_idem(),
    )
    assert r_staff_rev.status_code == 403

    # 4. Admin duyệt (approve) và phát hành (publish)
    login("admin", email="admin1@example.com")
    r_approve = client.post(
        f"/api/v1/admin/revisions/{rev['id']}/review",
        json={"decision": "approve", "data_hash": rev["data_hash"], "note": "Đạt chuẩn"},
        headers=_idem(),
    )
    assert r_approve.status_code == 200, r_approve.text
    assert r_approve.json()["status"] == "approved"

    r_pub = client.post(
        "/api/v1/admin/content/product/TESTA1A/publish",
        json={"action": "publish", "revision_id": rev["id"], "expected_version": None},
        headers=_idem(),
    )
    assert r_pub.status_code == 200, r_pub.text
    pub_res = r_pub.json()
    assert pub_res["version"] == 1
    assert pub_res["published"] is True
    assert pub_res["propagation_status"] == "pending"

    # Kiểm tra bảng public, publication, outbox, cache_revalidation và audit cùng tồn tại
    assert seeded.get(Product, "TESTA1A") is not None
    assert seeded.scalar(select(Publication).where(Publication.key == "TESTA1A")) is not None
    assert seeded.scalar(select(OutboxEvent).where(OutboxEvent.version == 1)) is not None
    assert seeded.scalar(select(CacheRevalidation)) is not None
    assert seeded.scalar(select(AuditLog).where(AuditLog.action == "content.publish")) is not None

    # Public API đọc được sản phẩm vừa publish kèm version=1
    r_public = client.get("/api/v1/catalog/products/thit-hop-test-a1a")
    assert r_public.status_code == 200
    assert r_public.json()["version"] == 1
    assert r_public.json()["name"] == "Thịt hộp kiểm thử A1a v2"

    # Danh sách & chi tiết Admin Content + lịch sử revision
    r_list = client.get(
        "/api/v1/admin/content/product", params={"q": "kiem thu", "published": True}
    )
    assert r_list.status_code == 200
    assert r_list.json()["total"] == 1
    r_get = client.get("/api/v1/admin/content/product/TESTA1A")
    assert r_get.status_code == 200
    assert r_get.json()["current_revision_id"] == rev["id"]
    assert r_get.json()["last_event"]["status"] == "pending"

    # Relay xử lý outbox -> đánh dấu delivered
    assert process_outbox_batch(seeded) == 1
    r_get2 = client.get("/api/v1/admin/content/product/TESTA1A")
    assert r_get2.json()["last_event"]["status"] == "delivered"

    # SSE stream công khai phát đúng 4 trường (0 PII/actor)
    r_sse = client.get("/api/v1/events/public", params={"once": "true"})
    assert r_sse.status_code == 200
    assert "text/event-stream" in r_sse.headers["content-type"]
    assert r_sse.headers["cache-control"] == "no-store"
    assert r_sse.headers["x-accel-buffering"] == "no"
    assert '"slug":"thit-hop-test-a1a"' in r_sse.text
    assert "actor_id" not in r_sse.text

    # 5. Unpublish -> public trả 404, version tăng lên 2
    r_unpub = client.post(
        "/api/v1/admin/content/product/TESTA1A/unpublish",
        json={"expected_version": 1, "reason": "Tạm ngưng nhập hàng"},
        headers=_idem(),
    )
    assert r_unpub.status_code == 200, r_unpub.text
    assert r_unpub.json()["version"] == 2
    assert r_unpub.json()["published"] is False
    assert client.get("/api/v1/catalog/products/thit-hop-test-a1a").status_code == 404

    # 6. Restore tạo draft mới từ revision cũ
    r_rest = client.post(
        "/api/v1/admin/content/product/TESTA1A/restore",
        json={"revision_id": rev["id"], "expected_version": 2},
        headers=_idem(),
    )
    assert r_rest.status_code == 201, r_rest.text
    assert r_rest.json()["restored_from"] == rev["id"]
    assert r_rest.json()["revision_no"] == 2

    r_revs = client.get("/api/v1/admin/content/product/TESTA1A/revisions")
    assert r_revs.status_code == 200
    assert [x["revision_no"] for x in r_revs.json()["items"]] == [2, 1]


def test_self_review_is_forbidden_and_hidden_reference_blocks_submit(client, seeded, login):
    login("admin", email="solo-admin@example.com")
    snap = product_snapshot() | {
        "slug": "sp-self-review",
        "ecatalogues": ["global-selection"],
    }
    rev = client.post(
        "/api/v1/admin/content/product/SELF1/revisions",
        json={"base_version": None, "data": snap},
        headers=_idem(),
    ).json()

    # Ẩn category -> submit bị chặn 409 reference_hidden
    cat = seeded.get(Category, "thit")
    cat.published = False
    seeded.commit()
    r_hidden = client.post(
        f"/api/v1/admin/revisions/{rev['id']}/submit",
        json={"data_hash": rev["data_hash"]},
        headers=_idem(),
    )
    assert r_hidden.status_code == 409
    assert r_hidden.json()["code"] == "reference_hidden"

    # Bật lại category -> submit ok, nhưng admin tự duyệt bài mình tạo -> 403 forbidden
    cat.published = True
    seeded.commit()
    r_sub = client.post(
        f"/api/v1/admin/revisions/{rev['id']}/submit",
        json={"data_hash": rev["data_hash"]},
        headers=_idem(),
    )
    assert r_sub.status_code == 200

    r_self = client.post(
        f"/api/v1/admin/revisions/{rev['id']}/review",
        json={"decision": "approve", "data_hash": rev["data_hash"], "note": None},
        headers=_idem(),
    )
    assert r_self.status_code == 403
    assert r_self.json()["code"] == "forbidden"
