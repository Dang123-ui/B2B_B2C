from datetime import datetime
from urllib.parse import urlparse

from pydantic import BaseModel

from app.core.config import get_settings
from app.modules.catalog.models import Category, Company, Product


class SeoOut(BaseModel):
    seo_title: str | None
    meta_description: str | None
    social_image_url: str | None
    noindex: bool
    updated_at: datetime


class CompanyOut(BaseModel):
    code: str
    name: str
    full_name: str
    website: str | None
    hotline: str | None
    phone: str | None
    email: str | None
    address: str | None
    zalo: str | None


class CategoryOut(BaseModel):
    slug: str
    name: str
    description: str | None
    group_name: str | None
    brands_summary: str | None
    uses: list[str]
    product_count: int
    seo: SeoOut


class ProductSummary(BaseModel):
    code: str
    slug: str
    name: str
    brand: str
    category_slug: str
    pack_size: str | None
    unit: str | None
    origin: str | None
    image: str | None


class ProductDetail(ProductSummary):
    gtin: str | None
    shelf_life: str | None
    description: str
    category_name: str
    company: CompanyOut
    ecatalogues: list[str]
    purchase_url: str | None
    seo: SeoOut


class ProductPage(BaseModel):
    total: int
    items: list[ProductSummary]


def seo_of(row) -> SeoOut:
    return SeoOut(
        seo_title=row.seo_title, meta_description=row.meta_description,
        social_image_url=row.social_image_url, noindex=row.noindex, updated_at=row.updated_at,
    )  # fmt: skip


def allowed_purchase_url(url: str | None) -> str | None:
    """Chỉ trả link về website bán hàng đã cấu hình (COMMERCE_HOSTS) — FUDII không có checkout."""
    if not url:
        return None
    host = (urlparse(url).hostname or "").lower()
    ok = any(host == h or host.endswith("." + h) for h in get_settings().commerce_hosts)
    return url if ok and url.startswith("https://") else None


def company_out(c: Company) -> CompanyOut:
    return CompanyOut.model_validate(c, from_attributes=True)


def summary(p: Product) -> ProductSummary:
    return ProductSummary.model_validate(p, from_attributes=True)


def detail(p: Product, category: Category, company: Company) -> ProductDetail:
    facts = [f"quy cách {p.pack_size}" if p.pack_size else None,
             f"xuất xứ {p.origin}" if p.origin else None,
             f"hạn dùng {p.shelf_life}" if p.shelf_life else None]  # fmt: skip
    description = (
        f"{p.name} — {', '.join(f for f in facts if f)}. Đơn vị phân phối: {company.full_name}."
    )
    return ProductDetail(
        **summary(p).model_dump(), gtin=p.gtin, shelf_life=p.shelf_life,
        description=p.meta_description or description, category_name=category.name,
        company=company_out(company), ecatalogues=p.ecatalogues,
        purchase_url=allowed_purchase_url(p.purchase_url), seo=seo_of(p),
    )  # fmt: skip
