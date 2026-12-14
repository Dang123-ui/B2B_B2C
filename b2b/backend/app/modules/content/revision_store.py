"""Persist W1 snapshots with relations outside revision JSON."""

from copy import deepcopy

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.modules.catalog.models import Product
from app.modules.content.revision_models import (
    ArticlePlacement,
    ArticleProduct,
    ArticleRecipe,
    ContentRevision,
    ProductEcatalogue,
    RecipeIngredient,
    RevisionProduct,
)
from app.modules.content.snapshots import snapshot_hash, validate_snapshot


def store_snapshot(db: Session, revision: ContentRevision, key: str, raw: dict) -> None:
    """Store a closed snapshot and its ordered FK edges in one caller-owned transaction."""
    full = validate_snapshot(revision.kind, raw)
    revision.data_hash = snapshot_hash(revision.kind, key, revision.base_version, full)
    data = deepcopy(full)
    revision.data = data
    db.add(revision)
    db.flush()
    _delete_edges(db, revision)

    if revision.kind == "product":
        db.add(
            RevisionProduct(
                revision_id=revision.id,
                company_code=data.pop("company_code"),
                category_slug=data.pop("category_slug"),
            )
        )
        db.flush()
        for pos, slug in enumerate(data.pop("ecatalogues")):
            db.add(ProductEcatalogue(revision_id=revision.id, ecatalogue_slug=slug, pos=pos))
    elif revision.kind == "recipe":
        for pos, ingredient in enumerate(data.pop("ingredients")):
            db.add(RecipeIngredient(revision_id=revision.id, pos=pos, **ingredient))
    elif revision.kind == "article":
        product_slugs = data.pop("product_slugs")
        if len(product_slugs) != len(set(product_slugs)):
            raise ValueError("article product reference is duplicated")
        products = {
            p.slug: p.code
            for p in db.scalars(select(Product).where(Product.slug.in_(product_slugs)))
        }
        if len(products) != len(set(product_slugs)):
            raise ValueError("article product reference does not exist")
        for pos, slug in enumerate(product_slugs):
            db.add(ArticleProduct(revision_id=revision.id, product_code=products[slug], pos=pos))
        for pos, slug in enumerate(data.pop("recipe_slugs")):
            db.add(ArticleRecipe(revision_id=revision.id, recipe_slug=slug, pos=pos))
        hub_slug = data.pop("hub_slug")
        topic_slug = data.pop("topic_slug")
        sort_order = data.pop("sort_order")
        if hub_slug:
            db.add(
                ArticlePlacement(
                    revision_id=revision.id,
                    hub_slug=hub_slug,
                    topic_slug=topic_slug,
                    sort_order=sort_order,
                )
            )
        elif topic_slug or sort_order:
            raise ValueError("article placement requires a hub")

    revision.data = data
    db.flush()


def load_snapshot(db: Session, revision: ContentRevision, key: str) -> dict:
    """Rebuild the same full snapshot; reject any corrupt or missing relation."""
    data = deepcopy(revision.data)
    if revision.kind == "product":
        relation = db.get(RevisionProduct, revision.id)
        if relation is None:
            raise ValueError("missing product revision relation")
        data["company_code"] = relation.company_code
        data["category_slug"] = relation.category_slug
        data["ecatalogues"] = list(
            db.scalars(
                select(ProductEcatalogue.ecatalogue_slug)
                .where(ProductEcatalogue.revision_id == revision.id)
                .order_by(ProductEcatalogue.pos)
            )
        )
    elif revision.kind == "recipe":
        ingredients = db.scalars(
            select(RecipeIngredient)
            .where(RecipeIngredient.revision_id == revision.id)
            .order_by(RecipeIngredient.pos)
        )
        data["ingredients"] = [
            {
                "name": i.name,
                "quantity": float(i.quantity),
                "unit": i.unit,
                "product_code": i.product_code,
            }
            for i in ingredients
        ]
    elif revision.kind == "article":
        product_codes = list(
            db.scalars(
                select(ArticleProduct.product_code)
                .where(ArticleProduct.revision_id == revision.id)
                .order_by(ArticleProduct.pos)
            )
        )
        products = {
            p.code: p.slug
            for p in db.scalars(select(Product).where(Product.code.in_(product_codes)))
        }
        if len(products) != len(product_codes):
            raise ValueError("missing article product target")
        data["product_slugs"] = [products[code] for code in product_codes]
        data["recipe_slugs"] = list(
            db.scalars(
                select(ArticleRecipe.recipe_slug)
                .where(ArticleRecipe.revision_id == revision.id)
                .order_by(ArticleRecipe.pos)
            )
        )
        placement = db.get(ArticlePlacement, revision.id)
        data["hub_slug"] = placement.hub_slug if placement else None
        data["topic_slug"] = placement.topic_slug if placement else None
        data["sort_order"] = placement.sort_order if placement else 0
    full = validate_snapshot(revision.kind, data)
    if snapshot_hash(revision.kind, key, revision.base_version, full) != revision.data_hash:
        raise ValueError("snapshot hash mismatch")
    return full


def _delete_edges(db: Session, revision: ContentRevision) -> None:
    if revision.kind == "product":
        db.execute(delete(ProductEcatalogue).where(ProductEcatalogue.revision_id == revision.id))
        db.execute(delete(RevisionProduct).where(RevisionProduct.revision_id == revision.id))
    elif revision.kind == "recipe":
        db.execute(delete(RecipeIngredient).where(RecipeIngredient.revision_id == revision.id))
    elif revision.kind == "article":
        db.execute(delete(ArticlePlacement).where(ArticlePlacement.revision_id == revision.id))
        db.execute(delete(ArticleProduct).where(ArticleProduct.revision_id == revision.id))
        db.execute(delete(ArticleRecipe).where(ArticleRecipe.revision_id == revision.id))
