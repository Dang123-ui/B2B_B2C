"""A1a regression gates for known W0 failures; no W1 runtime is enabled yet."""

import pytest
from sqlalchemy import select

from app.modules.catalog.models import Category, Product
from app.modules.content.models import Recipe
from app.seed.loader import load_reference


@pytest.mark.xfail(
    strict=True, raises=AssertionError, reason="#23 M2: the current seed overwrites staff edits"
)
def test_reference_reload_preserves_existing_product_edit(db, seeded):
    product = db.scalar(select(Product).order_by(Product.code))
    assert product is not None
    product.name = "Tên đã được biên tập"
    db.commit()

    load_reference(db)
    db.refresh(product)

    assert product.name == "Tên đã được biên tập"


@pytest.mark.xfail(
    strict=True,
    raises=AssertionError,
    reason="#23 V1: a hidden category still exposes its products",
)
def test_hidden_category_hides_product_detail(client, seeded):
    product = seeded.scalar(select(Product).order_by(Product.code))
    assert product is not None
    category = seeded.get(Category, product.category_slug)
    assert category is not None
    category.published = False
    seeded.commit()

    response = client.get(f"/api/v1/catalog/products/{product.slug}")

    assert response.status_code == 404


@pytest.mark.xfail(
    strict=True, raises=AssertionError, reason="#23 V1: recipes still expose hidden product slugs"
)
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
