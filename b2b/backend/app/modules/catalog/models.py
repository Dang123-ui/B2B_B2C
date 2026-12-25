from sqlalchemy import JSON, Boolean, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base
from app.core.models import PublishableMixin


class Company(PublishableMixin, Base):
    """Công ty nhập khẩu/phân phối (vd. Phát Kiến Gia) — thông tin liên hệ công khai."""

    __tablename__ = "companies"

    code: Mapped[str] = mapped_column(String(10), primary_key=True)
    published: Mapped[bool | None] = mapped_column(Boolean)
    name: Mapped[str] = mapped_column(String(120))
    full_name: Mapped[str] = mapped_column(String(255))
    website: Mapped[str | None] = mapped_column(String(300))
    hotline: Mapped[str | None] = mapped_column(String(30))
    phone: Mapped[str | None] = mapped_column(String(30))
    email: Mapped[str | None] = mapped_column(String(200))
    address: Mapped[str | None] = mapped_column(String(500))
    zalo: Mapped[str | None] = mapped_column(String(300))

    image_url: Mapped[str | None] = mapped_column(String(500))


class Brand(PublishableMixin, Base):
    __tablename__ = "brands"
    name: Mapped[str] = mapped_column(String(120), primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True)
    image_url: Mapped[str | None] = mapped_column(String(500))
    description: Mapped[str | None] = mapped_column(Text)


class ProductRedirect(Base):
    __tablename__ = "product_redirects"
    slug: Mapped[str] = mapped_column(String(160), primary_key=True)
    code: Mapped[str] = mapped_column(ForeignKey("products.code"), index=True)


class Category(PublishableMixin, Base):
    __tablename__ = "categories"

    slug: Mapped[str] = mapped_column(String(60), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    group_name: Mapped[str | None] = mapped_column(String(120))
    brands_summary: Mapped[str | None] = mapped_column(String(200))
    uses: Mapped[list] = mapped_column(JSON, default=list)
    sort_order: Mapped[int] = mapped_column(default=0)


class Product(PublishableMixin, Base):
    """Sản phẩm công khai. KHÔNG có cột giá: giá sỉ chỉ trả theo tài khoản (chưa làm)."""

    __tablename__ = "products"

    code: Mapped[str] = mapped_column(String(20), primary_key=True)
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    gtin: Mapped[str | None] = mapped_column(String(14))
    name: Mapped[str] = mapped_column(String(255))
    brand: Mapped[str] = mapped_column(String(120), ForeignKey("brands.name"), index=True)
    company_code: Mapped[str] = mapped_column(ForeignKey("companies.code"), index=True)
    category_slug: Mapped[str] = mapped_column(ForeignKey("categories.slug"), index=True)
    unit: Mapped[str | None] = mapped_column(String(30))
    pack_size: Mapped[str | None] = mapped_column(String(60))
    origin: Mapped[str | None] = mapped_column(String(60))
    shelf_life: Mapped[str | None] = mapped_column(String(60))
    purchase_url: Mapped[str | None] = mapped_column(String(500))
    image: Mapped[str | None] = mapped_column(String(300))
    ecatalogues: Mapped[list] = mapped_column(JSON, default=list)
