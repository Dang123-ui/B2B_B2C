"""A1a regression gates for known W0 failures; no W1 runtime is enabled yet."""

from types import SimpleNamespace

import pytest
from sqlalchemy import select

from app.modules.catalog.models import Category, Product
from app.modules.content.models import Article, Recipe
from app.seed.loader import load_reference


def test_reference_reload_preserves_existing_product_edit(db, seeded):
    product = db.scalar(select(Product).order_by(Product.code))
    assert product is not None
    product.name = "Tên đã được biên tập"
    db.commit()

    load_reference(db)
    db.refresh(product)

    assert product.name == "Tên đã được biên tập"


def test_reference_seed_is_disabled_in_production(db, monkeypatch):
    from app.seed import loader

    monkeypatch.setattr(loader, "get_settings", lambda: SimpleNamespace(environment="production"))
    with pytest.raises(RuntimeError, match="disabled in production"):
        loader.load_reference(db)
    assert db.scalar(select(Product).limit(1)) is None


def test_hidden_category_hides_product_detail(client, seeded):
    product = seeded.scalar(select(Product).order_by(Product.code))
    assert product is not None
    category = seeded.get(Category, product.category_slug)
    assert category is not None
    category.published = False
    seeded.commit()

    response = client.get(f"/api/v1/catalog/products/{product.slug}")

    assert response.status_code == 404
    page = client.get("/api/v1/catalog/products", params={"category": category.slug}).json()
    assert product.slug not in {item["slug"] for item in page["items"]}
    index = client.get("/api/v1/catalog/index-entries").json()
    assert product.slug not in {item["slug"] for item in index if item["type"] == "product"}


def test_hidden_product_is_not_referenced_by_public_recipe(client, seeded):
    recipe = seeded.scalar(select(Recipe).order_by(Recipe.slug))
    assert recipe is not None
    linked = next((i for i in recipe.ingredients if i.get("product_slug")), None)
    assert linked is not None
    product = seeded.scalar(select(Product).where(Product.slug == linked["product_slug"]))
    assert product is not None
    product.published = False
    seeded.commit()

    response = client.get(f"/api/v1/content/recipes/{recipe.slug}")

    assert response.status_code == 200
    assert all(
        ingredient.get("product_slug") != product.slug
        for ingredient in response.json()["ingredients"]
    )
    assert all(
        ingredient.get("product_code") != product.code
        for ingredient in response.json()["ingredients"]
    )
    filtered = client.get("/api/v1/content/recipes", params={"product": product.code}).json()
    assert recipe.slug not in {item["slug"] for item in filtered}


def test_hidden_product_is_not_referenced_by_public_article(client, seeded):
    article = next((a for a in seeded.scalars(select(Article)) if a.product_slugs), None)
    assert article is not None
    product = seeded.scalar(select(Product).where(Product.slug == article.product_slugs[0]))
    assert product is not None
    product.published = False
    seeded.commit()

    response = client.get(f"/api/v1/content/articles/{article.slug}")

    assert response.status_code == 200
    assert product.slug not in response.json()["product_slugs"]
