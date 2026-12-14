"""Shared public eligibility for the existing catalog projection."""

from sqlalchemy import and_, exists, select

from app.modules.catalog.models import Category, Product


def public_product_filter():
    """A hidden category also hides its children without changing their own flags."""
    category_visible = exists(
        select(Category.slug).where(
            Category.slug == Product.category_slug, Category.published.is_(True)
        )
    )
    return and_(Product.published.is_(True), category_visible)
