from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.text import normalize
from app.modules.catalog.models import Product
from app.modules.catalog.router import IndexEntry, index_entry
from app.modules.catalog.schemas import SeoOut, seo_of
from app.modules.catalog.visibility import public_product_filter
from app.modules.content.cache import PublicRoute
from app.modules.content.models import Article, Ecatalogue, KnowledgeHub, Recipe, Solution

router = APIRouter(route_class=PublicRoute, prefix="/content", tags=["content"])


class _Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RecipeSummary(_Out):
    slug: str
    title: str
    cuisine: str | None
    dish_type: str | None
    segments: list[str]
    time_minutes: int | None
    servings: int
    image_url: str | None
    lead: str | None


class RecipeDetail(RecipeSummary):
    station: str | None
    level: str | None
    ingredients: list[dict]
    steps: list[str]
    tips: list[str]
    version: int = 1
    seo: SeoOut


class ArticleSummary(_Out):
    slug: str
    title: str
    summary: str | None
    image_url: str | None
    read_minutes: int | None
    hub_slug: str | None
    kind: str = "culinary"
    source_name: str | None = None
    source_url: str | None = None
    home_slot: str | None = None
    updated_at: datetime


class ArticleDetail(ArticleSummary):
    body: list
    product_slugs: list[str]
    recipe_slugs: list[str]
    topic_slug: str | None
    key_points: list[str] = []
    takeaway: str | None = None
    author_name: str | None
    source_note: str | None
    version: int = 1
    seo: SeoOut


class HubOut(_Out):
    slug: str
    name: str
    description: str | None
    image_url: str | None
    topics: list[dict]


class EcatalogueOut(_Out):
    slug: str
    name: str
    segment_label: str | None
    tagline: str | None
    audience: list[str]
    benefits: list[str]
    version: int = 1
    seo: SeoOut


class SolutionOut(_Out):
    segment: str
    name: str
    ecatalogue_brand: str | None
    tagline: str | None
    image_url: str | None
    pains: list[dict]
    challenges: list[dict]
    tool: dict | None
    sections: list[dict] = []
    version: int = 1
    seo: SeoOut


class SearchHit(BaseModel):
    type: str
    slug: str
    title: str
    snippet: str | None


def _get(db: Session, model, key):
    row = db.get(model, key)
    if row is None or not getattr(row, "published", True):
        raise HTTPException(404, "Không tìm thấy nội dung")
    return row


def _published(model):
    return select(model).where(model.published.is_(True))


@router.get("/recipes", response_model=list[RecipeSummary])
def list_recipes(
    product: str | None = Query(None, description="Mã hoặc slug sản phẩm"),
    db: Session = Depends(get_db),
):
    if product:
        visible_product = db.scalar(
            select(Product).where(
                public_product_filter(), or_(Product.code == product, Product.slug == product)
            )
        )
        if visible_product is None:
            return []
    rows = db.scalars(_published(Recipe).order_by(Recipe.title))
    return [
        r for r in rows
        if not product or any(
            visible_product.code == i.get("product_code")
            or visible_product.slug == i.get("product_slug")
            for i in r.ingredients
        )
    ]  # fmt: skip


def _article_summary(a: Article) -> ArticleSummary:
    return ArticleSummary(
        slug=a.slug,
        title=a.title,
        summary=a.summary,
        image_url=a.image_url,
        read_minutes=a.read_minutes,
        hub_slug=a.hub_slug,
        kind=a.article_kind or "culinary",
        source_name=a.source_name,
        source_url=a.source_url,
        home_slot=a.home_slot,
        updated_at=a.updated_at,
    )


def _ecatalogue_out(e: Ecatalogue) -> EcatalogueOut:
    return EcatalogueOut(
        slug=e.slug,
        name=e.name,
        segment_label=e.segment_label,
        tagline=e.tagline,
        audience=e.audience,
        benefits=e.benefits,
        version=e.version or 1,
        seo=seo_of(e),
    )


def _solution_out(s: Solution) -> SolutionOut:
    return SolutionOut(
        segment=s.segment,
        name=s.name,
        ecatalogue_brand=s.ecatalogue_brand,
        tagline=s.tagline,
        image_url=s.image_url,
        pains=s.pains,
        challenges=s.challenges,
        tool=s.tool,
        version=s.version or 1,
        seo=seo_of(s),
    )


@router.get("/recipes/{slug}", response_model=RecipeDetail)
def get_recipe(slug: str, db: Session = Depends(get_db)):
    r = _get(db, Recipe, slug)
    codes = {i.get("product_code") for i in r.ingredients if i.get("product_code")}
    slugs = {i.get("product_slug") for i in r.ingredients if i.get("product_slug")}
    visible = list(
        db.scalars(
            select(Product).where(
                public_product_filter(), or_(Product.code.in_(codes), Product.slug.in_(slugs))
            )
        )
    )
    by_code = {p.code: p for p in visible}
    by_slug = {p.slug: p for p in visible}
    ingredients = []
    for ingredient in r.ingredients:
        projected = dict(ingredient)
        code = ingredient.get("product_code")
        linked = by_code.get(code) if code else by_slug.get(ingredient.get("product_slug"))
        projected["product_code"] = linked.code if linked else None
        projected["product_slug"] = linked.slug if linked else None
        ingredients.append(projected)
    return RecipeDetail(
        **RecipeSummary.model_validate(r).model_dump(),
        station=r.station,
        level=r.level,
        ingredients=ingredients,
        steps=r.steps,
        tips=r.tips,
        version=r.version or 1,
        seo=seo_of(r),
    )


@router.get("/articles", response_model=list[ArticleSummary])
def list_articles(
    hub: str | None = Query(None, max_length=60),
    limit: int = Query(100, ge=1, le=100),
    offset: int = Query(0, ge=0, le=10000),
    kind: str | None = Query(None, pattern=r"^(culinary|market_news)$"),
    db: Session = Depends(get_db),
):
    q = _published(Article).order_by(Article.title)
    if hub:
        q = q.where(Article.hub_slug == hub)
    if kind:
        q = q.where(Article.article_kind == kind)
    return [_article_summary(a) for a in db.scalars(q.limit(limit).offset(offset))]


@router.get("/articles/{slug}", response_model=ArticleDetail)
def get_article(slug: str, db: Session = Depends(get_db)):
    a = _get(db, Article, slug)
    visible_products = set(
        db.scalars(
            select(Product.slug).where(public_product_filter(), Product.slug.in_(a.product_slugs))
        )
    )
    visible_recipes = set(
        db.scalars(
            select(Recipe.slug).where(Recipe.published.is_(True), Recipe.slug.in_(a.recipe_slugs))
        )
    )
    return ArticleDetail(
        **_article_summary(a).model_dump(),
        body=a.body,
        product_slugs=[slug for slug in a.product_slugs if slug in visible_products],
        recipe_slugs=[slug for slug in a.recipe_slugs if slug in visible_recipes],
        topic_slug=a.topic_slug,
        key_points=a.key_points or [],
        takeaway=a.takeaway,
        author_name=a.author_name,
        source_note=None,
        version=a.version or 1,
        seo=seo_of(a),
    )


@router.get("/hubs", response_model=list[HubOut])
def list_hubs(db: Session = Depends(get_db)):
    hubs = list(db.scalars(_published(KnowledgeHub).order_by(KnowledgeHub.slug)))
    visible = set(db.scalars(select(Article.slug).where(Article.published.is_(True))))
    result = []
    for h in hubs:
        out = HubOut.model_validate(h)
        out.topics = [
            topic | dict(articles=[a for a in topic.get("articles", []) if a in visible])
            for topic in h.topics
        ]
        result.append(out)
    return result


@router.get("/ecatalogues", response_model=list[EcatalogueOut])
def list_ecatalogues(db: Session = Depends(get_db)):
    return [
        _ecatalogue_out(e) for e in db.scalars(_published(Ecatalogue).order_by(Ecatalogue.name))
    ]


@router.get("/ecatalogues/{slug}", response_model=EcatalogueOut)
def get_ecatalogue(slug: str, db: Session = Depends(get_db)):
    return _ecatalogue_out(_get(db, Ecatalogue, slug))


@router.get("/solutions", response_model=list[SolutionOut])
def list_solutions(db: Session = Depends(get_db)):
    return [_solution_out(s) for s in db.scalars(_published(Solution))]


@router.get("/solutions/{segment}", response_model=SolutionOut)
def get_solution(segment: str, db: Session = Depends(get_db)):
    row = _get(db, Solution, segment)
    out = _solution_out(row)
    blocks = [b for b in row.sections if b.get("enabled", True)]
    products = {slug for block in blocks for slug in block.get("productSlugs", [])}
    visible = (
        set(
            db.scalars(
                select(Product.slug).where(public_product_filter(), Product.slug.in_(products))
            )
        )
        if products
        else set()
    )
    related = {slug for block in blocks for slug in block.get("relatedSegments", [])}
    allowed = (
        set(
            db.scalars(
                select(Solution.segment).where(
                    Solution.published.is_(True), Solution.segment.in_(related)
                )
            )
        )
        if related
        else set()
    )
    out.sections = [
        b
        | dict(
            productSlugs=[slug for slug in b.get("productSlugs", []) if slug in visible],
            relatedSegments=[slug for slug in b.get("relatedSegments", []) if slug in allowed],
        )
        for b in sorted(blocks, key=lambda b: b["order"])
    ]
    return out


@router.get("/search", response_model=list[SearchHit])
def search_knowledge(
    q: str = Query(min_length=2, max_length=100),
    limit: int = Query(10, ge=1, le=30),
    db: Session = Depends(get_db),
):
    """Tìm trong bài viết kiến thức và công thức (không dấu cũng được)."""
    tokens = normalize(q).split()
    if not tokens:
        raise HTTPException(422, "Empty search")
    hits: list[SearchHit] = []
    for model, kind, text in ((Article, "article", "summary"), (Recipe, "recipe", "lead")):
        where = [model.search_text.contains(t, autoescape=True) for t in tokens]
        for row in db.scalars(_published(model).where(*where).limit(limit)):
            hits.append(
                SearchHit(type=kind, slug=row.slug, title=row.title, snippet=getattr(row, text))
            )
    return hits[:limit]


@router.get("/index-entries", response_model=list[IndexEntry])
def index_entries(db: Session = Depends(get_db)):
    """Trang được phép index (cho sitemap)."""
    out: list[IndexEntry] = []
    for model, kind, key in ((Article, "article", "slug"), (Recipe, "recipe", "slug"),
                             (Ecatalogue, "ecatalogue", "slug"), (Solution, "solution", "segment")):  # fmt: skip
        for row in db.scalars(_published(model).where(model.noindex.is_(False))):
            out.append(index_entry(kind, getattr(row, key), row))
    return out
