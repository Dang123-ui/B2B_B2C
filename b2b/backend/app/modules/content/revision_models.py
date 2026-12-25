"""A1a Core revision, publication and delivery records.

The additive migration creates these tables before any legacy reader or writer switches.
"""

from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Identity,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    UniqueConstraint,
    Uuid,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base

JSON_DOCUMENT = JSON().with_variant(JSONB, "postgresql")


class ContentItem(Base):
    __tablename__ = "content_items"
    __table_args__ = (
        UniqueConstraint("kind", "key"),
        UniqueConstraint("id", "kind"),
        UniqueConstraint("id", "kind", "key"),
        CheckConstraint("next_no > 0"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    kind: Mapped[str] = mapped_column(String(20))
    key: Mapped[str] = mapped_column(String(160))
    next_no: Mapped[int] = mapped_column(Integer, default=1, server_default="1")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ContentRevision(Base):
    __tablename__ = "content_revisions"
    __table_args__ = (
        ForeignKeyConstraint(["item_id", "kind"], ["content_items.id", "content_items.kind"]),
        ForeignKeyConstraint(
            ["item_id", "restored_from"], ["content_revisions.item_id", "content_revisions.id"]
        ),
        ForeignKeyConstraint(
            ["item_id", "base_version"],
            ["publications.item_id", "publications.version"],
            name="fk_content_revisions_base_publication",
            use_alter=True,
        ),
        UniqueConstraint("item_id", "revision_no"),
        UniqueConstraint("item_id", "id"),
        UniqueConstraint("id", "kind"),
        CheckConstraint("revision_no > 0"),
        CheckConstraint("schema_version = 1"),
        CheckConstraint("status IN ('baseline','draft','submitted','approved','rejected')"),
        Index("ix_content_revisions_review", "status", "submitted_at", "id"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    item_id: Mapped[UUID] = mapped_column(Uuid)
    kind: Mapped[str] = mapped_column(String(20))
    revision_no: Mapped[int] = mapped_column(Integer)
    base_version: Mapped[int | None] = mapped_column(BigInteger)
    restored_from: Mapped[UUID | None] = mapped_column(Uuid)
    status: Mapped[str] = mapped_column(String(16), default="draft", server_default="draft")
    schema_version: Mapped[int] = mapped_column(SmallInteger, default=1, server_default="1")
    data: Mapped[dict] = mapped_column(JSON_DOCUMENT)
    data_hash: Mapped[str] = mapped_column(String(64))
    created_by: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))
    updated_by: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reviewed_by: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    review_note: Mapped[str | None] = mapped_column(String(1000))


class Publication(Base):
    __tablename__ = "publications"
    __table_args__ = (
        ForeignKeyConstraint(
            ["item_id", "kind", "key"],
            ["content_items.id", "content_items.kind", "content_items.key"],
        ),
        ForeignKeyConstraint(
            ["item_id", "revision_id"], ["content_revisions.item_id", "content_revisions.id"]
        ),
        UniqueConstraint("kind", "key", "version"),
        CheckConstraint("version > 0"),
        CheckConstraint("action IN ('baseline','publish','unpublish','republish')"),
        Index("ix_publications_revision", "item_id", "revision_id"),
    )

    item_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    version: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    kind: Mapped[str] = mapped_column(String(20))
    key: Mapped[str] = mapped_column(String(160))
    revision_id: Mapped[UUID] = mapped_column(Uuid)
    visible: Mapped[bool] = mapped_column(Boolean)
    action: Mapped[str] = mapped_column(String(12))
    actor_id: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    reason: Mapped[str | None] = mapped_column(String(500))


class CommandReceipt(Base):
    __tablename__ = "command_receipts"
    __table_args__ = (
        CheckConstraint("http_status BETWEEN 200 AND 299"),
        Index("ix_command_receipts_created_at", "created_at"),
    )

    actor_id: Mapped[UUID] = mapped_column(Uuid, ForeignKey("users.id"), primary_key=True)
    request_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    item_id: Mapped[UUID] = mapped_column(Uuid, ForeignKey("content_items.id"))
    operation: Mapped[str] = mapped_column(String(40))
    request_hash: Mapped[str] = mapped_column(String(64))
    http_status: Mapped[int] = mapped_column(SmallInteger)
    result: Mapped[dict] = mapped_column(JSON_DOCUMENT)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class OutboxEvent(Base):
    __tablename__ = "outbox_events"
    __table_args__ = (
        ForeignKeyConstraint(
            ["item_id", "version"], ["publications.item_id", "publications.version"]
        ),
        UniqueConstraint("item_id", "version"),
        CheckConstraint("schema_version = 1"),
        CheckConstraint("attempts >= 0"),
        CheckConstraint("published_at IS NULL OR failed_at IS NULL"),
        Index(
            "ix_outbox_pending",
            "next_attempt_at",
            "created_at",
            "event_id",
            postgresql_where=text("published_at IS NULL AND failed_at IS NULL"),
        ),
        Index("ix_outbox_published_at", "published_at"),
    )

    event_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    item_id: Mapped[UUID] = mapped_column(Uuid)
    version: Mapped[int] = mapped_column(BigInteger)
    event_type: Mapped[str] = mapped_column(String(80))
    schema_version: Mapped[int] = mapped_column(SmallInteger, default=1, server_default="1")
    payload: Mapped[dict] = mapped_column(JSON_DOCUMENT)
    correlation_id: Mapped[str | None] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    next_attempt_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    lease_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error: Mapped[str | None] = mapped_column(String(500))
    failed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class CacheRevalidation(Base):
    __tablename__ = "cache_revalidations"
    __table_args__ = (
        CheckConstraint("attempts >= 0"),
        CheckConstraint("published_at IS NULL OR failed_at IS NULL"),
        Index(
            "ix_cache_revalidations_pending",
            "next_attempt_at",
            "created_at",
            "event_id",
            postgresql_where=text("published_at IS NULL AND failed_at IS NULL"),
        ),
    )

    event_id: Mapped[UUID] = mapped_column(
        Uuid, ForeignKey("outbox_events.event_id"), primary_key=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    next_attempt_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    lease_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    failed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error: Mapped[str | None] = mapped_column(String(500))


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        ForeignKeyConstraint(
            ["item_id", "revision_id"], ["content_revisions.item_id", "content_revisions.id"]
        ),
        CheckConstraint("revision_id IS NULL OR item_id IS NOT NULL"),
        CheckConstraint("outcome IN ('success','denied','failed')"),
        Index("ix_audit_logs_item_time", "item_id", "occurred_at", "id"),
    )

    id: Mapped[int] = mapped_column(
        BigInteger().with_variant(Integer, "sqlite"), Identity(), primary_key=True
    )
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    actor_id: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(60))
    item_id: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("content_items.id"))
    revision_id: Mapped[UUID | None] = mapped_column(Uuid)
    outcome: Mapped[str] = mapped_column(String(10))
    correlation_id: Mapped[str] = mapped_column(String(64))
    details: Mapped[dict | None] = mapped_column("metadata", JSON_DOCUMENT)


class RevisionProduct(Base):
    __tablename__ = "revision_products"
    __table_args__ = (
        ForeignKeyConstraint(
            ["revision_id", "kind"], ["content_revisions.id", "content_revisions.kind"]
        ),
        CheckConstraint("kind = 'product'"),
        Index("ix_revision_products_company", "company_code"),
        Index("ix_revision_products_category", "category_slug"),
    )

    revision_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    kind: Mapped[str] = mapped_column(String(20), default="product", server_default="product")
    company_code: Mapped[str] = mapped_column(String(10), ForeignKey("companies.code"))
    category_slug: Mapped[str] = mapped_column(String(60), ForeignKey("categories.slug"))


class ProductEcatalogue(Base):
    __tablename__ = "product_ecatalogues"
    __table_args__ = (
        UniqueConstraint("revision_id", "pos"),
        CheckConstraint("pos >= 0"),
        Index("ix_product_ecatalogues_reverse", "ecatalogue_slug", "revision_id"),
    )

    revision_id: Mapped[UUID] = mapped_column(
        Uuid, ForeignKey("revision_products.revision_id"), primary_key=True
    )
    ecatalogue_slug: Mapped[str] = mapped_column(
        String(60), ForeignKey("ecatalogues.slug"), primary_key=True
    )
    pos: Mapped[int] = mapped_column(Integer)


class RecipeIngredient(Base):
    __tablename__ = "recipe_ingredients"
    __table_args__ = (
        ForeignKeyConstraint(
            ["revision_id", "kind"], ["content_revisions.id", "content_revisions.kind"]
        ),
        CheckConstraint("kind = 'recipe'"),
        CheckConstraint("pos >= 0"),
        CheckConstraint("quantity > 0"),
        Index("ix_recipe_ingredients_product", "product_code", "revision_id"),
    )

    revision_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    pos: Mapped[int] = mapped_column(Integer, primary_key=True)
    kind: Mapped[str] = mapped_column(String(20), default="recipe", server_default="recipe")
    name: Mapped[str] = mapped_column(String(255))
    quantity: Mapped[float] = mapped_column(Numeric(15, 3))
    unit: Mapped[str] = mapped_column(String(60))
    product_code: Mapped[str | None] = mapped_column(String(20), ForeignKey("products.code"))


class ArticleProduct(Base):
    original_slug: Mapped[str | None] = mapped_column(String(160))
    __tablename__ = "article_products"
    __table_args__ = (
        ForeignKeyConstraint(
            ["revision_id", "kind"], ["content_revisions.id", "content_revisions.kind"]
        ),
        UniqueConstraint("revision_id", "pos"),
        CheckConstraint("kind = 'article'"),
        CheckConstraint("pos >= 0"),
        Index("ix_article_products_reverse", "product_code", "revision_id"),
    )

    revision_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    product_code: Mapped[str] = mapped_column(
        String(20), ForeignKey("products.code"), primary_key=True
    )
    kind: Mapped[str] = mapped_column(String(20), default="article", server_default="article")
    pos: Mapped[int] = mapped_column(Integer)


class ArticleRecipe(Base):
    __tablename__ = "article_recipes"
    __table_args__ = (
        ForeignKeyConstraint(
            ["revision_id", "kind"], ["content_revisions.id", "content_revisions.kind"]
        ),
        UniqueConstraint("revision_id", "pos"),
        CheckConstraint("kind = 'article'"),
        CheckConstraint("pos >= 0"),
        Index("ix_article_recipes_reverse", "recipe_slug", "revision_id"),
    )

    revision_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    recipe_slug: Mapped[str] = mapped_column(
        String(120), ForeignKey("recipes.slug"), primary_key=True
    )
    kind: Mapped[str] = mapped_column(String(20), default="article", server_default="article")
    pos: Mapped[int] = mapped_column(Integer)


class HubTopic(Base):
    __tablename__ = "hub_topics"
    __table_args__ = (
        UniqueConstraint("hub_slug", "pos"),
        CheckConstraint("pos >= 0"),
    )

    hub_slug: Mapped[str] = mapped_column(
        String(60), ForeignKey("knowledge_hubs.slug"), primary_key=True
    )
    slug: Mapped[str] = mapped_column(String(60), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    pos: Mapped[int] = mapped_column(Integer)
    published: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")


class ArticlePlacement(Base):
    __tablename__ = "article_placement"
    __table_args__ = (
        ForeignKeyConstraint(
            ["revision_id", "kind"], ["content_revisions.id", "content_revisions.kind"]
        ),
        ForeignKeyConstraint(
            ["hub_slug", "topic_slug"], ["hub_topics.hub_slug", "hub_topics.slug"]
        ),
        CheckConstraint("kind = 'article'"),
        CheckConstraint("sort_order >= 0"),
        Index("ix_article_placement_hub", "hub_slug", "topic_slug", "sort_order"),
    )

    revision_id: Mapped[UUID] = mapped_column(Uuid, primary_key=True)
    kind: Mapped[str] = mapped_column(String(20), default="article", server_default="article")
    hub_slug: Mapped[str] = mapped_column(String(60), ForeignKey("knowledge_hubs.slug"))
    topic_slug: Mapped[str | None] = mapped_column(String(60))
    sort_order: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
