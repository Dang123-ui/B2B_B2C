"""Contract checks for W1 draft snapshots before any writer is enabled."""

import pytest
from pydantic import ValidationError

from app.modules.content.snapshots import snapshot_hash, valid_gtin, validate_snapshot


def product_snapshot():
    return {
        "slug": "thit-heo-hop-classic-spam-198-g",
        "gtin": None,
        "name": "Thịt heo hộp Classic Spam 198 g",
        "brand": "SPAM",
        "company_code": "DT",
        "category_slug": "thit",
        "unit": "Hộp",
        "pack_size": "24 Hộp/thùng",
        "origin": "Mỹ",
        "shelf_life": "36 tháng",
        "purchase_url": None,
        "image": "/images/products/03760137.webp",
        "ecatalogues": ["global-selection", "hang-quen", "ke-vang", "nang-niu"],
        "seo_title": None,
        "meta_description": None,
        "social_image_url": None,
        "author_name": None,
        "source_note": None,
        "noindex": False,
    }


def test_product_snapshot_is_closed_and_digest_includes_base_version():
    data = validate_snapshot("product", product_snapshot())
    digest = snapshot_hash("product", "03760137", 1, data)

    assert len(digest) == 64
    assert digest == "78def8aebeae211043ecb4f4468795efc63e72ce1bd54a4f1974552711631ee2"
    assert digest == snapshot_hash("product", "03760137", 1, dict(reversed(list(data.items()))))
    assert digest != snapshot_hash("product", "03760137", 2, data)
    with pytest.raises(ValidationError):
        validate_snapshot("product", data | {"price": 1})
    with pytest.raises(ValidationError):
        validate_snapshot("product", data | {"published": True})
    with pytest.raises(ValidationError):
        validate_snapshot("product", data | {"purchase_url": "https://example.com/buy"})


def test_snapshot_requires_full_fields_and_valid_gtin():
    with pytest.raises(ValidationError):
        validate_snapshot("product", {"name": "Incomplete"})
    assert valid_gtin("4006381333931")
    assert not valid_gtin("4006381333932")
    with pytest.raises(ValueError, match="GTIN"):
        validate_snapshot("product", product_snapshot() | {"gtin": "4006381333932"})


def test_recipe_quantity_is_precise_and_hash_uses_thousandths():
    recipe = {
        "title": "Bánh mì",
        "cuisine": None,
        "dish_type": None,
        "station": None,
        "segments": [],
        "time_minutes": None,
        "level": None,
        "servings": 1,
        "image_url": None,
        "lead": None,
        "ingredients": [{"name": "Nước", "quantity": 1.125, "unit": "L", "product_code": None}],
        "steps": [],
        "tips": [],
        "seo_title": None,
        "meta_description": None,
        "social_image_url": None,
        "author_name": None,
        "source_note": None,
        "noindex": False,
    }
    data = validate_snapshot("recipe", recipe)
    assert snapshot_hash("recipe", "banh-mi", None, data)
    with pytest.raises(ValidationError):
        validate_snapshot(
            "recipe",
            recipe
            | {
                "ingredients": [
                    {"name": "Nước", "quantity": 1.1234, "unit": "L", "product_code": None}
                ]
            },
        )
