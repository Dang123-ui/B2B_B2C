from sqlalchemy import JSON, Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base
from app.core.models import PublishableMixin, TimestampMixin


class Recipe(PublishableMixin, Base):
    __tablename__ = "recipes"

    slug: Mapped[str] = mapped_column(String(120), primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    cuisine: Mapped[str | None] = mapped_column(String(60))
    dish_type: Mapped[str | None] = mapped_column(String(60))
    station: Mapped[str | None] = mapped_column(String(60))
    segments: Mapped[list] = mapped_column(JSON, default=list)
    time_minutes: Mapped[int | None]
    level: Mapped[str | None] = mapped_column(String(40))
    servings: Mapped[int]
    image_url: Mapped[str | None] = mapped_column(String(500))
    lead: Mapped[str | None] = mapped_column(Text)
    # [{name, quantity, unit, product_code, product_slug}] — product_* có khi nguyên liệu là sản phẩm FUDII
    ingredients: Mapped[list] = mapped_column(JSON, default=list)
    steps: Mapped[list] = mapped_column(JSON, default=list)
    tips: Mapped[list] = mapped_column(JSON, default=list)


class Article(PublishableMixin, Base):
    __tablename__ = "articles"

    slug: Mapped[str] = mapped_column(String(120), primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    summary: Mapped[str | None] = mapped_column(Text)
    image_url: Mapped[str | None] = mapped_column(String(500))
    read_minutes: Mapped[int | None]
    # Khối nội dung: ["p", text] | ["h", text] | ["ul", [items]] …
    body: Mapped[list] = mapped_column(JSON, default=list)
    product_slugs: Mapped[list] = mapped_column(JSON, default=list)
    recipe_slugs: Mapped[list] = mapped_column(JSON, default=list)
    hub_slug: Mapped[str | None] = mapped_column(String(60), index=True)
    topic_slug: Mapped[str | None] = mapped_column(String(60))
    # Phân loại bài viết ("culinary" | "market_news") và trường biên tập tin thị trường (n32).
    article_kind: Mapped[str] = mapped_column(
        String(20), default="culinary", server_default="culinary", index=True
    )
    source_name: Mapped[str | None] = mapped_column(String(160))
    source_url: Mapped[str | None] = mapped_column(String(500))
    editorial_note: Mapped[str | None] = mapped_column(Text)
    key_points: Mapped[list] = mapped_column(JSON, default=list)
    takeaway: Mapped[str | None] = mapped_column(Text)
    home_slot: Mapped[str | None] = mapped_column(String(20), index=True)


class KnowledgeHub(TimestampMixin, Base):
    __tablename__ = "knowledge_hubs"

    slug: Mapped[str] = mapped_column(String(60), primary_key=True)
    published: Mapped[bool | None] = mapped_column(Boolean)
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    image_url: Mapped[str | None] = mapped_column(String(500))
    topics: Mapped[list] = mapped_column(JSON, default=list)  # [{slug, name, articles: [slug]}]


class Ecatalogue(PublishableMixin, Base):
    __tablename__ = "ecatalogues"

    slug: Mapped[str] = mapped_column(String(60), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    segment_label: Mapped[str | None] = mapped_column(String(200))
    tagline: Mapped[str | None] = mapped_column(Text)
    audience: Mapped[list] = mapped_column(JSON, default=list)
    benefits: Mapped[list] = mapped_column(JSON, default=list)

    thumbnail_url: Mapped[str | None] = mapped_column(String(500))
    pdf_url: Mapped[str | None] = mapped_column(String(500))
    pages: Mapped[list] = mapped_column(JSON, default=list, server_default="[]")
    related_product_slugs: Mapped[list] = mapped_column(JSON, default=list, server_default="[]")


class Solution(PublishableMixin, Base):
    """Trang giải pháp theo loại hình kinh doanh (/giai-phap/<segment>)."""

    __tablename__ = "solutions"

    segment: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    ecatalogue_brand: Mapped[str | None] = mapped_column(String(120))
    tagline: Mapped[str | None] = mapped_column(Text)
    image_url: Mapped[str | None] = mapped_column(String(500))
    pains: Mapped[list] = mapped_column(JSON, default=list)
    challenges: Mapped[list] = mapped_column(JSON, default=list)
    tool: Mapped[dict | None] = mapped_column(JSON)
    sections: Mapped[list] = mapped_column(JSON, default=list, server_default="[]")
