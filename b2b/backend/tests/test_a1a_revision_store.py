"""Snapshot storage must round-trip through normalized relations without losing its hash."""

from sqlalchemy import select

from app.modules.catalog.models import Product
from app.modules.content.models import Article, Recipe
from app.modules.content.revision_models import ContentItem, ContentRevision, HubTopic
from app.modules.content.revision_store import load_snapshot, store_snapshot
from tests.test_a1a_snapshots import product_snapshot


def test_product_revision_round_trip_uses_relation_tables(seeded):
    assert seeded.scalar(select(Product).where(Product.code == "03760137")) is not None
    item = ContentItem(kind="product", key="03760137")
    seeded.add(item)
    seeded.flush()
    revision = ContentRevision(
        item_id=item.id,
        kind="product",
        revision_no=1,
        base_version=None,
        status="draft",
        schema_version=1,
        data={},
        data_hash="",
    )

    store_snapshot(seeded, revision, item.key, product_snapshot())
    seeded.commit()

    assert "company_code" not in revision.data
    assert "category_slug" not in revision.data
    assert "ecatalogues" not in revision.data
    assert load_snapshot(seeded, revision, item.key) == product_snapshot()

    edited = product_snapshot() | {"ecatalogues": ["global-selection"]}
    store_snapshot(seeded, revision, item.key, edited)
    seeded.commit()
    assert load_snapshot(seeded, revision, item.key) == edited

    revision.data_hash = "0" * 64
    seeded.flush()
    try:
        load_snapshot(seeded, revision, item.key)
    except ValueError as exc:
        assert "hash mismatch" in str(exc)
    else:
        raise AssertionError("corrupt revision must be rejected")


def test_article_revision_round_trip_resolves_ordered_relations(seeded):
    source = seeded.get(Article, "nuoc-cot-dua-bep-nong")
    assert source is not None and source.product_slugs and source.recipe_slugs
    seeded.add(HubTopic(hub_slug=source.hub_slug, slug=source.topic_slug, name="Kỹ thuật", pos=0))
    item = ContentItem(kind="article", key=source.slug)
    seeded.add(item)
    seeded.flush()
    revision = ContentRevision(
        item_id=item.id,
        kind="article",
        revision_no=1,
        base_version=None,
        status="draft",
        schema_version=1,
        data={},
        data_hash="",
    )
    snapshot = {
        "title": source.title,
        "summary": source.summary,
        "image_url": source.image_url,
        "read_minutes": source.read_minutes,
        "body": source.body,
        "product_slugs": source.product_slugs,
        "recipe_slugs": source.recipe_slugs,
        "hub_slug": source.hub_slug,
        "topic_slug": source.topic_slug,
        "sort_order": 0,
        "seo_title": source.seo_title,
        "meta_description": source.meta_description,
        "social_image_url": source.social_image_url,
        "author_name": source.author_name,
        "source_note": source.source_note,
        "noindex": source.noindex,
    }

    store_snapshot(seeded, revision, item.key, snapshot)
    seeded.commit()

    assert "product_slugs" not in revision.data
    assert "hub_slug" not in revision.data
    assert load_snapshot(seeded, revision, item.key) == snapshot


def test_recipe_revision_round_trip_keeps_exact_ingredient_order(seeded):
    source = seeded.get(Recipe, "ca-ri-do-vai")
    assert source is not None and source.ingredients
    item = ContentItem(kind="recipe", key=source.slug)
    seeded.add(item)
    seeded.flush()
    revision = ContentRevision(
        item_id=item.id,
        kind="recipe",
        revision_no=1,
        base_version=None,
        status="draft",
        schema_version=1,
        data={},
        data_hash="",
    )
    snapshot = {
        "title": source.title,
        "cuisine": source.cuisine,
        "dish_type": source.dish_type,
        "station": source.station,
        "segments": source.segments,
        "time_minutes": source.time_minutes,
        "level": source.level,
        "servings": source.servings,
        "image_url": source.image_url,
        "lead": source.lead,
        "ingredients": [
            {key: value for key, value in ingredient.items() if key != "product_slug"}
            for ingredient in source.ingredients
        ],
        "steps": source.steps,
        "tips": source.tips,
        "seo_title": source.seo_title,
        "meta_description": source.meta_description,
        "social_image_url": source.social_image_url,
        "author_name": source.author_name,
        "source_note": source.source_note,
        "noindex": source.noindex,
    }

    store_snapshot(seeded, revision, item.key, snapshot)
    seeded.commit()

    assert "ingredients" not in revision.data
    assert load_snapshot(seeded, revision, item.key) == snapshot
