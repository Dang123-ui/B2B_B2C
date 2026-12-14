from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.text import normalize
from app.modules.catalog.models import Category, Company, Product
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

router = APIRouter(prefix="/catalog", tags=["catalog"])
_visible = public_product_filter()


class BrandOut(BaseModel):
    name: str
    product_count: int


class IndexEntry(BaseModel):
    type: str
    slug: str
    updated_at: datetime


def _category_out(db: Session, c: Category) -> CategoryOut:
    count = db.scalar(select(func.count()).where(_visible, Product.category_slug == c.slug))
    return CategoryOut(
        slug=c.slug, name=c.name, description=c.description, group_name=c.group_name,
        brands_summary=c.brands_summary, uses=c.uses, product_count=count or 0, seo=seo_of(c),
    )  # fmt: skip


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Category).where(Category.published.is_(True)).order_by(Category.sort_order)
    )
    return [_category_out(db, c) for c in rows]


@router.get("/categories/{slug}", response_model=CategoryOut)
def get_category(slug: str, db: Session = Depends(get_db)):
    c = db.get(Category, slug)
    if c is None or not c.published:
        raise HTTPException(404, "Không tìm thấy danh mục")
    return _category_out(db, c)


@router.get("/products", response_model=ProductPage)
def search_products(
    q: str | None = Query(None, max_length=100, description="Từ khóa, có dấu hoặc không dấu"),
    category: str | None = None,
    brand: str | None = None,
    origin: str | None = None,
    ecatalogue: str | None = None,
    limit: int = Query(24, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    where = [_visible]
    for token in normalize(q or "").split():
        where.append(Product.search_text.contains(token))
    if category:
        where.append(Product.category_slug == category)
    if brand:
        where.append(func.lower(Product.brand) == brand.lower())
    if origin:
        where.append(func.lower(Product.origin) == origin.lower())
    rows = db.scalars(select(Product).where(*where).order_by(Product.name))
    # shortcut: lọc eCatalogue + phân trang trong Python — ổn với vài trăm sản phẩm; khi lên hàng nghìn
    # thì chuyển sang bảng nối product_ecatalogues và LIMIT/OFFSET trong SQL.
    items = [p for p in rows if not ecatalogue or ecatalogue in (p.ecatalogues or [])]
    return ProductPage(total=len(items), items=[summary(p) for p in items[offset : offset + limit]])


@router.get("/products/{slug}", response_model=ProductDetail)
def get_product(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.slug == slug, _visible))
    if p is None:
        raise HTTPException(404, "Không tìm thấy sản phẩm")
    return detail(p, db.get(Category, p.category_slug), db.get(Company, p.company_code))


@router.get("/brands", response_model=list[BrandOut])
def list_brands(db: Session = Depends(get_db)):
    rows = db.execute(
        select(Product.brand, func.count())
        .where(_visible)
        .group_by(Product.brand)
        .order_by(Product.brand)
    )
    return [BrandOut(name=b, product_count=n) for b, n in rows]


@router.get("/companies", response_model=list[CompanyOut])
def list_companies(db: Session = Depends(get_db)):
    return [company_out(c) for c in db.scalars(select(Company).order_by(Company.code))]


@router.get("/index-entries", response_model=list[IndexEntry])
def index_entries(db: Session = Depends(get_db)):
    """Trang được phép index (cho sitemap)."""
    cats = db.scalars(
        select(Category).where(Category.published.is_(True), Category.noindex.is_(False))
    )
    prods = db.scalars(select(Product).where(_visible, Product.noindex.is_(False)))
    return [IndexEntry(type="category", slug=c.slug, updated_at=c.updated_at) for c in cats] + [
        IndexEntry(type="product", slug=p.slug, updated_at=p.updated_at) for p in prods
    ]
