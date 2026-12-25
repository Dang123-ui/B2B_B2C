from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import get_db
from app.core.text import normalize
from app.modules.catalog.models import Brand, Category, Company, Product, ProductRedirect
from app.modules.catalog.schemas import (
    CategoryOut,
    CompanyOut,
    ProductDetail,
    ProductPage,
    company_out,
    detail,
    seo_of,
    summary,
)
from app.modules.catalog.visibility import public_product_filter
from app.modules.content.cache import PublicRoute

router = APIRouter(route_class=PublicRoute, prefix="/catalog", tags=["catalog"])
_visible = public_product_filter()


class BrandOut(BaseModel):
    name: str
    product_count: int
    slug: str
    image_url: str | None
    description: str | None


class IndexEntry(BaseModel):
    type: str
    slug: str
    updated_at: datetime
    lastModified: datetime
    version: int
    canonical_path: str
    url: str
    indexable: bool = True


def index_entry(kind, slug, row):
    path = {
        "category": "danh-muc",
        "product": "san-pham",
        "article": "goc-am-thuc",
        "recipe": "cong-thuc",
        "solution": "giai-phap",
        "ecatalogue": "ecatalogue",
    }[kind]
    canonical = row.canonical_url or f"/{path}/{slug}"
    return IndexEntry(
        type=kind,
        slug=slug,
        updated_at=row.updated_at,
        lastModified=row.updated_at,
        version=row.version or 1,
        canonical_path=canonical,
        url=get_settings().site_url.rstrip("/") + canonical,
    )


def _category_out(c: Category, count: int) -> CategoryOut:
    return CategoryOut(
        slug=c.slug, name=c.name, description=c.description, group_name=c.group_name,
        brands_summary=c.brands_summary, uses=c.uses, product_count=count or 0,
        version=c.version or 1, seo=seo_of(c),
    )  # fmt: skip


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Category).where(Category.published.is_(True)).order_by(Category.sort_order)
    )
    counts = dict(
        db.execute(
            select(Product.category_slug, func.count())
            .where(_visible)
            .group_by(Product.category_slug)
        ).all()
    )
    return [_category_out(c, counts.get(c.slug, 0)) for c in rows]


@router.get("/categories/{slug}", response_model=CategoryOut)
def get_category(slug: str, db: Session = Depends(get_db)):
    c = db.get(Category, slug)
    if c is None or not c.published:
        raise HTTPException(404, "Không tìm thấy danh mục")
    return _category_out(
        c, db.scalar(select(func.count()).where(_visible, Product.category_slug == slug))
    )


@router.get("/products", response_model=ProductPage)
def search_products(
    q: str | None = Query(None, max_length=100, description="Từ khóa, có dấu hoặc không dấu"),
    category: str | None = Query(None, max_length=120),
    brand: str | None = Query(None, max_length=120),
    origin: str | None = Query(None, max_length=120),
    ecatalogue: str | None = Query(None, max_length=120),
    limit: int = Query(24, ge=1, le=200),
    offset: int = Query(0, ge=0, le=10000),
    db: Session = Depends(get_db),
):
    where = [_visible]
    for token in normalize(q or "").split():
        where.append(Product.search_text.contains(token, autoescape=True))
    if category:
        where.append(Product.category_slug == category)
    if brand:
        where.append(func.lower(Product.brand) == brand.lower())
    if origin:
        where.append(func.lower(Product.origin) == origin.lower())
    if ecatalogue:
        from app.modules.content.models import Ecatalogue

        e = db.get(Ecatalogue, ecatalogue)
        if not e or not e.published:
            return ProductPage(total=0, items=[])
        if db.get_bind().dialect.name == "postgresql":
            from sqlalchemy.dialects.postgresql import JSONB

            where.append(Product.ecatalogues.cast(JSONB).contains([ecatalogue]))
        else:
            values = func.json_each(Product.ecatalogues).table_valued("value")
            where.append(select(values.c.value).where(values.c.value == ecatalogue).exists())
    total = db.scalar(select(func.count()).select_from(Product).where(*where))
    rows = db.scalars(
        select(Product)
        .where(*where)
        .order_by(Product.name, Product.code)
        .offset(offset)
        .limit(limit)
    )
    return ProductPage(total=total, items=[summary(p) for p in rows])


@router.get("/products/{slug}", response_model=ProductDetail)
def get_product(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.slug == slug, _visible))
    if p is None:
        target = db.scalar(
            select(Product.slug)
            .join(ProductRedirect, ProductRedirect.code == Product.code)
            .where(ProductRedirect.slug == slug, _visible)
        )
        if target:
            return RedirectResponse(f"/api/v1/catalog/products/{target}", 308)
        raise HTTPException(404, "Không tìm thấy sản phẩm")
    from app.modules.content.models import Ecatalogue

    out = detail(p, db.get(Category, p.category_slug), db.get(Company, p.company_code))
    public = set(
        db.scalars(
            select(Ecatalogue.slug).where(
                Ecatalogue.published.is_(True), Ecatalogue.slug.in_(out.ecatalogues)
            )
        )
    )
    out.ecatalogues = [slug for slug in out.ecatalogues if slug in public]
    return out


@router.get("/brands", response_model=list[BrandOut])
def list_brands(db: Session = Depends(get_db)):
    rows = db.execute(
        select(Product.brand, func.count())
        .where(_visible)
        .group_by(Product.brand)
        .order_by(Product.brand)
    )
    counts = dict(rows.all())
    return [
        BrandOut(
            name=b.name,
            slug=b.slug,
            product_count=counts.get(b.name, 0),
            description=b.description,
            image_url=b.image_url,
        )
        for b in db.scalars(select(Brand).where(Brand.published.is_(True)).order_by(Brand.name))
    ]


@router.get("/companies", response_model=list[CompanyOut])
def list_companies(db: Session = Depends(get_db)):
    return [
        company_out(c)
        for c in db.scalars(
            select(Company).where(Company.published.is_(True)).order_by(Company.code)
        )
    ]


@router.get("/index-entries", response_model=list[IndexEntry])
def index_entries(db: Session = Depends(get_db)):
    """Trang được phép index (cho sitemap)."""
    cats = db.scalars(
        select(Category).where(Category.published.is_(True), Category.noindex.is_(False))
    )
    prods = db.scalars(select(Product).where(_visible, Product.noindex.is_(False)))
    return [index_entry("category", c.slug, c) for c in cats] + [
        index_entry("product", p.slug, p) for p in prods
    ]
