"""delivery and media

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-25 08:41:13.231442
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "brands",
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("image_url", sa.String(length=500), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("kind", sa.String(length=20), nullable=True),
        sa.Column("version", sa.BigInteger(), nullable=True),
        sa.Column("seo_title", sa.String(length=70), nullable=True),
        sa.Column("meta_description", sa.String(length=170), nullable=True),
        sa.Column("social_image_url", sa.String(length=500), nullable=True),
        sa.Column("author_name", sa.String(length=120), nullable=True),
        sa.Column("source_note", sa.String(length=300), nullable=True),
        sa.Column("published", sa.Boolean(), nullable=False),
        sa.Column("canonical_url", sa.String(length=500), nullable=True),
        sa.Column("og_title", sa.String(length=120), nullable=True),
        sa.Column("og_description", sa.String(length=320), nullable=True),
        sa.Column("noindex", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("search_text", sa.String(length=4000), server_default="", nullable=False),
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
        sa.PrimaryKeyConstraint("name"),
        sa.UniqueConstraint("slug"),
    )
    op.create_table(
        "cache_versions",
        sa.Column("tag", sa.String(length=200), nullable=False),
        sa.Column("version", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("tag"),
    )
    op.create_table(
        "media_references",
        sa.Column("media_id", sa.Uuid(), nullable=False),
        sa.Column("revision_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(
            ["media_id"],
            ["media_assets.id"],
        ),
        sa.ForeignKeyConstraint(
            ["revision_id"],
            ["content_revisions.id"],
        ),
        sa.PrimaryKeyConstraint("media_id", "revision_id"),
    )
    op.create_index(
        op.f("ix_media_references_revision_id"), "media_references", ["revision_id"], unique=False
    )
    op.create_table(
        "product_redirects",
        sa.Column("slug", sa.String(length=160), nullable=False),
        sa.Column("code", sa.String(length=20), nullable=False),
        sa.ForeignKeyConstraint(
            ["code"],
            ["products.code"],
        ),
        sa.PrimaryKeyConstraint("slug"),
    )
    op.create_index(op.f("ix_product_redirects_code"), "product_redirects", ["code"], unique=False)
    op.add_column(
        "article_products", sa.Column("original_slug", sa.String(length=160), nullable=True)
    )
    op.add_column("articles", sa.Column("canonical_url", sa.String(length=500), nullable=True))
    op.add_column("articles", sa.Column("og_title", sa.String(length=120), nullable=True))
    op.add_column("articles", sa.Column("og_description", sa.String(length=320), nullable=True))
    op.add_column("categories", sa.Column("canonical_url", sa.String(length=500), nullable=True))
    op.add_column("categories", sa.Column("og_title", sa.String(length=120), nullable=True))
    op.add_column("categories", sa.Column("og_description", sa.String(length=320), nullable=True))
    op.add_column(
        "cms_pages", sa.Column("edit_version", sa.BigInteger(), server_default="0", nullable=False)
    )
    op.add_column("companies", sa.Column("image_url", sa.String(length=500), nullable=True))
    op.add_column("companies", sa.Column("kind", sa.String(length=20), nullable=True))
    op.add_column("companies", sa.Column("version", sa.BigInteger(), nullable=True))
    op.add_column("companies", sa.Column("seo_title", sa.String(length=70), nullable=True))
    op.add_column("companies", sa.Column("meta_description", sa.String(length=170), nullable=True))
    op.add_column("companies", sa.Column("social_image_url", sa.String(length=500), nullable=True))
    op.add_column("companies", sa.Column("author_name", sa.String(length=120), nullable=True))
    op.add_column("companies", sa.Column("source_note", sa.String(length=300), nullable=True))
    op.add_column("companies", sa.Column("canonical_url", sa.String(length=500), nullable=True))
    op.add_column("companies", sa.Column("og_title", sa.String(length=120), nullable=True))
    op.add_column("companies", sa.Column("og_description", sa.String(length=320), nullable=True))
    op.add_column(
        "companies", sa.Column("noindex", sa.Boolean(), server_default="false", nullable=False)
    )
    op.add_column(
        "companies",
        sa.Column("search_text", sa.String(length=4000), server_default="", nullable=False),
    )
    op.add_column("ecatalogues", sa.Column("thumbnail_url", sa.String(length=500), nullable=True))
    op.add_column("ecatalogues", sa.Column("pdf_url", sa.String(length=500), nullable=True))
    op.add_column("ecatalogues", sa.Column("pages", sa.JSON(), server_default="[]", nullable=False))
    op.add_column(
        "ecatalogues",
        sa.Column("related_product_slugs", sa.JSON(), server_default="[]", nullable=False),
    )
    op.add_column("ecatalogues", sa.Column("canonical_url", sa.String(length=500), nullable=True))
    op.add_column("ecatalogues", sa.Column("og_title", sa.String(length=120), nullable=True))
    op.add_column("ecatalogues", sa.Column("og_description", sa.String(length=320), nullable=True))
    op.add_column("media_assets", sa.Column("filename", sa.String(length=255), nullable=True))
    op.add_column(
        "media_assets",
        sa.Column("state", sa.String(length=20), server_default="legacy", nullable=False),
    )
    op.add_column("media_assets", sa.Column("sha256", sa.String(length=64), nullable=True))
    op.add_column("media_assets", sa.Column("object_key", sa.String(length=255), nullable=True))
    op.add_column(
        "media_assets",
        sa.Column(
            "variants",
            sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql"),
            server_default="[]",
            nullable=False,
        ),
    )
    op.add_column(
        "media_assets", sa.Column("attempts", sa.Integer(), server_default="0", nullable=False)
    )
    op.add_column(
        "media_assets", sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column("media_assets", sa.Column("focal_x", sa.Float(), nullable=True))
    op.add_column("media_assets", sa.Column("focal_y", sa.Float(), nullable=True))
    op.create_index(op.f("ix_media_assets_sha256"), "media_assets", ["sha256"], unique=False)
    op.create_index(op.f("ix_media_assets_state"), "media_assets", ["state"], unique=False)
    op.add_column(
        "partner_logos", sa.Column("version", sa.Integer(), server_default="1", nullable=False)
    )
    op.add_column("products", sa.Column("canonical_url", sa.String(length=500), nullable=True))
    op.add_column("products", sa.Column("og_title", sa.String(length=120), nullable=True))
    op.add_column("products", sa.Column("og_description", sa.String(length=320), nullable=True))
    op.execute(
        "UPDATE article_products a SET original_slug = p.slug FROM products p WHERE p.code=a.product_code"
    )
    op.execute("UPDATE cms_pages SET edit_version=version")
    # Null denoted visible before the publication flags were introduced.
    for table in ("companies", "knowledge_hubs"):
        op.execute(f"UPDATE {table} SET published=true WHERE published IS NULL")
    import re
    import unicodedata

    conn = op.get_bind()
    for name in conn.scalars(sa.text("SELECT DISTINCT brand FROM products ORDER BY brand")):
        folded = unicodedata.normalize("NFD", name.lower().replace("đ", "d"))
        ascii_name = "".join(c for c in folded if not unicodedata.combining(c))
        slug = re.sub("[^a-z0-9]+", "-", ascii_name).strip("-")
        if not slug:
            raise ValueError("Brand needs an explicit slug")
        conn.execute(
            sa.text("INSERT INTO brands(name,slug,published) VALUES (:name,:slug,true)"),
            dict(name=name, slug=slug),
        )
    op.create_foreign_key("fk_products_brand", "products", "brands", ["brand"], ["name"])
    op.add_column("recipes", sa.Column("canonical_url", sa.String(length=500), nullable=True))
    op.add_column("recipes", sa.Column("og_title", sa.String(length=120), nullable=True))
    op.add_column("recipes", sa.Column("og_description", sa.String(length=320), nullable=True))
    op.add_column(
        "solutions", sa.Column("sections", sa.JSON(), server_default="[]", nullable=False)
    )
    op.add_column("solutions", sa.Column("canonical_url", sa.String(length=500), nullable=True))
    op.add_column("solutions", sa.Column("og_title", sa.String(length=120), nullable=True))
    op.add_column("solutions", sa.Column("og_description", sa.String(length=320), nullable=True))


def downgrade() -> None:
    conn = op.get_bind()
    for table in (
        "products",
        "brands",
        "companies",
        "articles",
        "categories",
        "recipes",
        "solutions",
        "ecatalogues",
        "content_items",
        "media_assets",
        "cms_pages",
        "partner_logos",
        "knowledge_hubs",
    ):
        if conn.scalar(sa.text(f"SELECT EXISTS(SELECT 1 FROM {table})")):
            raise RuntimeError(
                "Restore the pre-0004 database and object backup to preserve CMS and media history"
            )
    op.drop_constraint("fk_products_brand", "products", type_="foreignkey")
    for table in ("media_references", "cache_versions", "product_redirects", "brands"):
        op.drop_table(table)
    for table in (
        "articles",
        "categories",
        "products",
        "solutions",
        "recipes",
        "ecatalogues",
        "companies",
    ):
        for column in ("canonical_url", "og_title", "og_description"):
            op.drop_column(table, column)
    for table, columns in {
        "companies": "image_url kind version seo_title meta_description social_image_url author_name source_note noindex search_text",
        "article_products": "original_slug",
        "media_assets": "filename state sha256 object_key variants attempts expires_at focal_x focal_y",
        "ecatalogues": "pages thumbnail_url pdf_url related_product_slugs",
        "solutions": "sections",
        "partner_logos": "version",
        "cms_pages": "edit_version",
    }.items():
        for column in columns.split():
            op.drop_column(table, column)
