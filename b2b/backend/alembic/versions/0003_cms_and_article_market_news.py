"""cms tables and article market news columns

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-23 13:45:00.000000
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

JSON_DOC = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.add_column(
        "articles",
        sa.Column(
            "article_kind",
            sa.String(length=20),
            server_default="culinary",
            nullable=False,
        ),
    )
    op.add_column("articles", sa.Column("source_name", sa.String(length=160), nullable=True))
    op.add_column("articles", sa.Column("source_url", sa.String(length=500), nullable=True))
    op.add_column("articles", sa.Column("editorial_note", sa.Text(), nullable=True))
    op.add_column(
        "articles",
        sa.Column("key_points", sa.JSON(), server_default="[]", nullable=False),
    )
    op.add_column("articles", sa.Column("takeaway", sa.Text(), nullable=True))
    op.add_column("articles", sa.Column("home_slot", sa.String(length=20), nullable=True))
    op.create_index("ix_articles_article_kind", "articles", ["article_kind"], unique=False)
    op.create_index("ix_articles_home_slot", "articles", ["home_slot"], unique=False)

    op.create_table(
        "partner_logos",
        sa.Column("id", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("logo_group", sa.String(length=20), nullable=False),
        sa.Column("image_url", sa.String(length=500), nullable=False),
        sa.Column("dark_bg", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("sort_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column("rights_approved", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("enabled", sa.Boolean(), server_default="true", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("logo_group IN ('customer','retail_chain')"),
        sa.CheckConstraint("sort_order >= 0"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_partner_logos_public",
        "partner_logos",
        ["logo_group", "enabled", "rights_approved", "sort_order"],
        unique=False,
    )

    op.create_table(
        "cms_pages",
        sa.Column("slug", sa.String(length=80), nullable=False),
        sa.Column("draft_data", JSON_DOC, nullable=True),
        sa.Column("published_data", JSON_DOC, nullable=True),
        sa.Column("previous_published_data", JSON_DOC, nullable=True),
        sa.Column("version", sa.BigInteger(), server_default="0", nullable=False),
        sa.Column("published", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("version >= 0"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("slug"),
    )

    op.create_table(
        "site_settings",
        sa.Column("key", sa.String(length=40), nullable=False),
        sa.Column("data", JSON_DOC, nullable=False),
        sa.Column("version", sa.BigInteger(), server_default="1", nullable=False),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("version >= 1"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("key"),
    )

    op.create_table(
        "media_assets",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("url", sa.String(length=500), nullable=False),
        sa.Column("alt", sa.String(length=300), nullable=False),
        sa.Column("mime_type", sa.String(length=80), nullable=False),
        sa.Column("width", sa.Integer(), nullable=True),
        sa.Column("height", sa.Integer(), nullable=True),
        sa.Column("size_bytes", sa.BigInteger(), nullable=True),
        sa.Column("rights_approved", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("uploaded_by", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("width IS NULL OR width > 0"),
        sa.CheckConstraint("height IS NULL OR height > 0"),
        sa.CheckConstraint("size_bytes IS NULL OR size_bytes >= 0"),
        sa.ForeignKeyConstraint(["uploaded_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("url"),
    )
    op.create_index("ix_media_assets_created", "media_assets", ["created_at"], unique=False)

    op.create_table(
        "leads",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("phone", sa.String(length=40), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=True),
        sa.Column("company_name", sa.String(length=200), nullable=True),
        sa.Column("business_type", sa.String(length=60), nullable=True),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("source", sa.String(length=60), server_default="landing_cta12", nullable=False),
        sa.Column("pdpa_consent", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("status", sa.String(length=20), server_default="new", nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("status IN ('new','contacted','qualified','closed')"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_leads_status_created", "leads", ["status", "created_at"], unique=False)


def downgrade() -> None:
    for table in (
        "leads",
        "partner_logos",
        "site_settings",
        "cms_pages",
        "media_assets",
        "articles",
    ):
        if op.get_bind().scalar(sa.text(f"SELECT EXISTS(SELECT 1 FROM {table})")):
            raise RuntimeError("Restore a pre-0003 backup to preserve content")
    op.drop_index("ix_leads_status_created", table_name="leads")
    op.drop_table("leads")
    op.drop_index("ix_media_assets_created", table_name="media_assets")
    op.drop_table("media_assets")
    op.drop_table("site_settings")
    op.drop_table("cms_pages")
    op.drop_index("ix_partner_logos_public", table_name="partner_logos")
    op.drop_table("partner_logos")
    op.drop_index("ix_articles_home_slot", table_name="articles")
    op.drop_index("ix_articles_article_kind", table_name="articles")
    op.drop_column("articles", "home_slot")
    op.drop_column("articles", "takeaway")
    op.drop_column("articles", "key_points")
    op.drop_column("articles", "editorial_note")
    op.drop_column("articles", "source_url")
    op.drop_column("articles", "source_name")
    op.drop_column("articles", "article_kind")
