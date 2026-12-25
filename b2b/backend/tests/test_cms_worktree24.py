"""Kiểm thử toàn bộ hợp đồng CMS mở rộng cho worktree 24 (cms-api-contract.md)."""

from uuid import uuid4

from app.modules.content.models import Article


def test_public_stats_and_partner_logos_q4_filter_and_crud(client, seeded, login):
    # Chưa có partner logo -> stats vẫn đếm đúng dữ liệu thật từ DB seed
    r_stats = client.get("/api/v1/public/stats")
    assert r_stats.status_code == 200, r_stats.text
    stats = r_stats.json()
    assert stats["products"] == 130
    assert stats["categories"] == 13
    assert stats["suppliers"] == 2
    assert stats["brands"] > 0
    assert stats["origins"] > 0
    assert stats["customers"] == 0
    assert stats["chains"] == 0

    # Admin tạo 3 logo: 1 customer đã duyệt Q4, 1 customer chưa duyệt Q4, 1 retail_chain đã duyệt
    login("staff", email="cms-staff@example.com")
    assert (
        client.post(
            "/api/v1/admin/partner-logos",
            json=dict(
                name="Restricted", imageUrl="/logo.png", group="customer", rightsApproved=True
            ),
        ).status_code
        == 403
    )
    login("admin", email="logo-admin@example.com")
    for payload in (
        {
            "id": "cust-annam",
            "name": "Annam Gourmet",
            "group": "customer",
            "imageUrl": "/images/v39/logo37/cust-annam.png",
            "darkBg": False,
            "order": 1,
            "rightsApproved": True,
            "enabled": True,
        },
        {
            "id": "cust-unapproved",
            "name": "Chưa duyệt Q4",
            "group": "customer",
            "imageUrl": "/images/v39/logo37/pending.png",
            "darkBg": False,
            "order": 0,
            "rightsApproved": False,
            "enabled": True,
        },
        {
            "id": "chain-aeon",
            "name": "AEON",
            "group": "retail_chain",
            "imageUrl": "/images/v39/logo37/chain-aeon.png",
            "darkBg": True,
            "order": 0,
            "rightsApproved": True,
            "enabled": True,
        },
    ):
        res = client.post("/api/v1/admin/partner-logos", json=payload)
        assert res.status_code == 201, res.text

    # Public chỉ trả logo enabled=true AND rights_approved=true
    r_pub = client.get("/api/v1/public/partner-logos")
    assert r_pub.status_code == 200
    body = r_pub.json()
    assert [c["id"] for c in body["customers"]] == ["cust-annam"]
    assert [c["id"] for c in body["chains"]] == ["chain-aeon"]
    assert body["chains"][0]["darkBg"] is True

    # Stats cập nhật động theo partner_logos đã duyệt
    stats2 = client.get("/api/v1/public/stats").json()
    assert stats2["customers"] == 1
    assert stats2["chains"] == 1

    # Reorder & update & delete
    r_re = client.patch(
        "/api/v1/admin/partner-logos/reorder",
        json={"items": [{"id": "cust-annam", "order": 5}, {"id": "chain-aeon", "order": 2}]},
    )
    assert r_re.status_code == 200
    r_upd = client.put(
        "/api/v1/admin/partner-logos/cust-unapproved",
        json={"rightsApproved": True},
    )
    assert r_upd.status_code == 200
    assert len(client.get("/api/v1/public/partner-logos").json()["customers"]) == 2

    assert client.delete("/api/v1/admin/partner-logos/cust-unapproved").status_code == 204


def test_cms_pages_draft_publish_rollback_and_site_settings(client, login):
    # Chưa publish -> public trả 404 (để Web B2B dùng fallback mặc định)
    assert client.get("/api/v1/public/pages/home").status_code == 404
    assert client.get("/api/v1/public/site-settings").status_code == 404

    login("staff", email="page-staff@example.com")
    # Chặn raw <script>
    bad = client.put(
        "/api/v1/admin/pages/home/draft",
        json={"data": {"hero": "<script>alert(1)</script>"}},
    )
    assert bad.status_code == 422

    # Lưu draft v1
    r_d1 = client.put(
        "/api/v1/admin/pages/home/draft",
        json={"data": {"schemaVersion": "2.1", "sections": [{"id": "sec-h25", "enabled": True}]}},
    )
    assert r_d1.status_code == 200
    assert r_d1.json()["published"] is False

    # Staff không có quyền publish page hay cập nhật site-settings
    assert client.post("/api/v1/admin/pages/home/publish").status_code == 403
    assert (
        client.put("/api/v1/admin/site-settings", json={"data": {"branding": {}}}).status_code
        == 403
    )

    # Admin publish v1 -> public đọc được
    login("admin", email="page-admin@example.com")
    r_p1 = client.post("/api/v1/admin/pages/home/publish")
    assert r_p1.status_code == 200
    assert r_p1.json()["version"] == 1
    assert client.get("/api/v1/public/pages/home").json()["schemaVersion"] == "2.1"

    # Sửa draft & publish v2 -> rollback về v1
    client.put(
        "/api/v1/admin/pages/home/draft",
        json={"data": {"schemaVersion": "2.2", "sections": []}},
    )
    r_p2 = client.post("/api/v1/admin/pages/home/publish")
    assert r_p2.json()["version"] == 2
    assert client.get("/api/v1/public/pages/home").json()["schemaVersion"] == "2.2"

    r_rb = client.post("/api/v1/admin/pages/home/rollback")
    assert r_rb.status_code == 200
    assert r_rb.json()["version"] == 3
    assert client.get("/api/v1/public/pages/home").json()["schemaVersion"] == "2.1"

    # Site settings
    r_ss = client.put(
        "/api/v1/admin/site-settings",
        json={"data": {"schemaVersion": "site-settings-2.1", "contactWidget": {"enabled": True}}},
    )
    assert r_ss.status_code == 200
    assert r_ss.json()["version"] == 1
    assert client.get("/api/v1/public/site-settings").json()["schemaVersion"] == "site-settings-2.1"


def test_market_news_articles_filter_and_fields(client, seeded, login):
    # Tạo bài tin thị trường trực tiếp & kiểm tra filter ?kind=market_news vs culinary
    seeded.add(
        Article(
            slug="gia-dau-oliu-chau-au-q4",
            title="Xu hướng nguồn cung dầu ô-liu Địa Trung Hải quý IV",
            summary="Sản lượng thu hoạch cải thiện giúp nguồn hàng B2B ổn định hơn.",
            body=[["p", "Chi tiết thị trường dầu ô-liu."]],
            article_kind="market_news",
            source_name="Olive Oil Times",
            source_url="https://www.oliveoiltimes.com/business",
            editorial_note="Biên tập lại cho khách HORECA",
            key_points=["Nguồn cung Tây Ban Nha phục hồi", "Ổn định tồn kho quý IV"],
            takeaway="Nên chốt kế hoạch nhập hàng theo tháng.",
            home_slot="lead",
            published=True,
            search_text="xu huong dau oliu",
        )
    )
    seeded.commit()

    r_news = client.get("/api/v1/content/articles", params={"kind": "market_news"})
    assert r_news.status_code == 200
    news_items = r_news.json()
    assert len(news_items) == 1
    assert news_items[0]["kind"] == "market_news"
    assert news_items[0]["source_name"] == "Olive Oil Times"
    assert news_items[0]["home_slot"] == "lead"

    r_cul = client.get("/api/v1/content/articles", params={"kind": "culinary"})
    assert r_cul.status_code == 200
    assert all(x["kind"] == "culinary" for x in r_cul.json())
    assert len(r_cul.json()) >= 1

    r_det = client.get("/api/v1/content/articles/gia-dau-oliu-chau-au-q4")
    assert r_det.status_code == 200
    det = r_det.json()
    assert det["key_points"] == ["Nguồn cung Tây Ban Nha phục hồi", "Ổn định tồn kho quý IV"]
    assert det["takeaway"] == "Nên chốt kế hoạch nhập hàng theo tháng."

    # Kiểm tra tạo revision ArticleSnapshot có trường tin thị trường qua Admin A1a API
    login("staff", email="news-staff@example.com")
    r_rev = client.post(
        "/api/v1/admin/content/article/ban-tin-thit-nhap-khau/revisions",
        json={
            "base_version": None,
            "data": {
                "title": "Bản tin thịt nhập khẩu",
                "summary": "Tóm tắt",
                "image_url": None,
                "read_minutes": 3,
                "body": [["p", "Nội dung phân tích"]],
                "product_slugs": [],
                "recipe_slugs": [],
                "hub_slug": None,
                "topic_slug": None,
                "sort_order": 0,
                "article_kind": "market_news",
                "source_name": "VnExpress",
                "source_url": "https://vnexpress.net/kinh-doanh",
                "editorial_note": "Ghi chú",
                "key_points": ["Điểm 1"],
                "takeaway": "Kết luận",
                "home_slot": "side",
                "seo_title": None,
                "meta_description": None,
                "social_image_url": None,
                "author_name": None,
                "source_note": None,
                "noindex": False,
            },
        },
        headers={"Idempotency-Key": str(uuid4())},
    )
    assert r_rev.status_code == 201, r_rev.text
    assert r_rev.json()["data"]["article_kind"] == "market_news"


def test_media_library_and_public_leads_with_pdpa(client, login):
    # Lead thiếu PDPA consent -> 422
    r_no_pdpa = client.post(
        "/api/v1/public/leads",
        json={"name": "Anh Nam", "phone": "0909123456", "pdpaConsent": False},
    )
    assert r_no_pdpa.status_code == 422

    # Lead hợp lệ -> 201
    r_lead = client.post(
        "/api/v1/public/leads",
        json={
            "name": "Chị Lan",
            "phone": "0353325353",
            "companyName": "Siêu thị Mini Lan",
            "businessType": "sieu-thi-mini",
            "message": "Cần báo giá nhóm thịt hộp và dầu ô-liu",
            "pdpaConsent": True,
        },
    )
    assert r_lead.status_code == 201, r_lead.text
    lead_id = r_lead.json()["id"]

    # Admin quản lý media & leads
    login("admin", email="ops-admin@example.com")
    r_media = client.post(
        "/api/v1/admin/media",
        json={
            "url": "/images/v39/img35/hero.webp",
            "alt": "Ảnh Hero FOOD2BIZ v39",
            "mimeType": "image/webp",
            "width": 1600,
            "height": 900,
            "rightsApproved": True,
        },
    )
    assert r_media.status_code == 201, r_media.text
    media_id = r_media.json()["id"]
    assert len(client.get("/api/v1/admin/media").json()) == 1
    assert client.delete(f"/api/v1/admin/media/{media_id}").status_code == 204

    r_leads = client.get("/api/v1/admin/leads")
    assert r_leads.status_code == 200
    assert len(r_leads.json()) == 1
    r_patch = client.patch(
        f"/api/v1/admin/leads/{lead_id}",
        json={"status": "contacted", "note": "Đã gọi tư vấn qua Zalo"},
    )
    assert r_patch.status_code == 200
    assert r_patch.json()["status"] == "contacted"
