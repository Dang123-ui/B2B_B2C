import json

from app.core.text import normalize


def test_normalize_vietnamese():
    assert normalize("Nước Ép  Quýt Đà Lạt") == "nuoc ep quyt da lat"


def test_search_products_without_diacritics(client, seeded):
    page = client.get("/api/v1/catalog/products", params={"q": "nuoc ep quyt"}).json()
    assert page["total"] >= 1
    assert all("Quýt" in p["name"] for p in page["items"])


def test_filters_and_pagination(client, seeded):
    page = client.get("/api/v1/catalog/products", params={"category": "pasta", "limit": 2}).json()
    assert page["total"] > 2 and len(page["items"]) == 2
    assert all(p["category_slug"] == "pasta" for p in page["items"])
    ecat = client.get("/api/v1/catalog/products", params={"ecatalogue": "global-selection"}).json()
    assert ecat["total"] > 0


def test_public_product_page_limit(client, seeded):
    path = "/api/v1/catalog/products"
    assert len(client.get(path).json()["items"]) == 24
    response = client.get(path, params={"limit": 200})
    assert response.status_code == 200
    page = response.json()
    assert len(page["items"]) == page["total"] == 130
    assert (
        client.get(path, params={"limit": 200, "offset": 100}).json()["items"]
        == page["items"][100:]
    )
    for invalid in (0, 201):
        assert client.get(path, params={"limit": invalid}).status_code == 422


def test_product_detail_has_no_price_and_safe_purchase_link(client, seeded):
    items = client.get("/api/v1/catalog/products", params={"limit": 100, "offset": 0}).json()[
        "items"
    ]
    items += client.get("/api/v1/catalog/products", params={"limit": 100, "offset": 100}).json()[
        "items"
    ]
    details = [client.get(f"/api/v1/catalog/products/{p['slug']}").json() for p in items]
    assert len(details) == 130
    text = json.dumps(details, ensure_ascii=False).lower()
    assert '"price' not in text and "giá sỉ" not in text
    links = [d["purchase_url"] for d in details if d["purchase_url"]]
    assert links and all(u.startswith("https://phatkiengia.com/") for u in links)


def test_unknown_slugs_return_404(client, seeded):
    for path in ("catalog/products/khong-co", "catalog/categories/khong-co", "content/recipes/khong-co",
                 "content/articles/khong-co", "content/solutions/dieu-hanh"):  # fmt: skip
        assert client.get(f"/api/v1/{path}").status_code == 404


def test_categories_brands_companies(client, seeded):
    cats = client.get("/api/v1/catalog/categories").json()
    assert len(cats) == 13 and sum(c["product_count"] for c in cats) == 130
    assert any(b["name"] == "Aroy-D" for b in client.get("/api/v1/catalog/brands").json())
    pkg = next(c for c in client.get("/api/v1/catalog/companies").json() if c["code"] == "PKG")
    assert pkg["website"] == "https://phatkiengia.com"


def test_recipe_links_ingredients_to_products(client, seeded):
    r = client.get("/api/v1/content/recipes/ca-ri-do-vai").json()
    linked = [i for i in r["ingredients"] if i["product_slug"]]
    assert r["servings"] == 10 and linked
    slug = linked[0]["product_slug"]
    assert client.get(f"/api/v1/catalog/products/{slug}").status_code == 200
    using = client.get("/api/v1/content/recipes", params={"product": slug}).json()
    assert any(x["slug"] == "ca-ri-do-vai" for x in using)


def test_articles_solutions_search_and_index(client, seeded):
    a = client.get("/api/v1/content/articles/food-cost").json()
    assert a["body"] and a["summary"]
    assert len(client.get("/api/v1/content/solutions").json()) == 9
    hits = client.get("/api/v1/content/search", params={"q": "nuoc cot dua"}).json()
    assert any(h["type"] == "article" for h in hits) and any(h["type"] == "recipe" for h in hits)
    entries = (
        client.get("/api/v1/content/index-entries").json()
        + client.get("/api/v1/catalog/index-entries").json()
    )
    assert {e["type"] for e in entries} == {
        "article",
        "recipe",
        "ecatalogue",
        "solution",
        "category",
        "product",
    }


def test_seed_is_idempotent(client, seeded):
    from app.seed.loader import load_reference

    load_reference(seeded)
    assert client.get("/api/v1/catalog/products", params={"limit": 1}).json()["total"] == 130
