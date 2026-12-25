"""Closed W1 content snapshots and their stable server-side digest."""

import hashlib
import json
import math
import re
from decimal import Decimal
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.catalog.schemas import allowed_purchase_url
from app.modules.cms.schemas import _assert_no_raw_script, _assert_safe_url


class ClosedSnapshot(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    seo_title: str | None = Field(max_length=70)
    meta_description: str | None = Field(max_length=170)
    social_image_url: str | None = Field(max_length=500)
    author_name: str | None = Field(max_length=120)
    source_note: str | None = Field(max_length=300)
    noindex: bool
    canonical_url: str | None = Field(None, max_length=500)
    og_title: str | None = Field(None, max_length=120)
    og_description: str | None = Field(None, max_length=320)

    @field_validator("canonical_url")
    @classmethod
    def canonical(cls, v):
        if v:
            _assert_safe_url(v)
            if not v.startswith("/") or "?" in v or "#" in v or ".." in v:
                raise ValueError("Expected canonical path")
        return v


class CompanySnapshot(ClosedSnapshot):
    name: str = Field(min_length=1, max_length=120)
    full_name: str = Field(min_length=1, max_length=255)
    website: str | None = Field(None, max_length=300)
    phone: str | None = Field(None, max_length=30)
    hotline: str | None = Field(None, max_length=30)
    email: str | None = Field(None, max_length=200)
    zalo: str | None = Field(None, max_length=300)
    address: str | None = Field(None, max_length=500)
    image_url: str | None = Field(None, max_length=500)

    @field_validator("website", "zalo")
    @classmethod
    def links(cls, v):
        return _assert_safe_url(v) if v else v


class BrandSnapshot(ClosedSnapshot):
    name: str = Field(min_length=1, max_length=120)
    description: str | None = None
    image_url: str | None = Field(None, max_length=500)


class ProductSnapshot(ClosedSnapshot):
    slug: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=160)
    gtin: str | None = Field(pattern=r"^\d{8}(?:\d{4}(?:\d{1,2})?)?$", max_length=14)
    name: str = Field(min_length=1, max_length=255)
    brand: str = Field(min_length=1, max_length=120)
    company_code: str = Field(min_length=1, max_length=10)
    category_slug: str = Field(min_length=1, max_length=60)
    unit: str | None = Field(max_length=30)
    pack_size: str | None = Field(max_length=60)
    origin: str | None = Field(max_length=60)
    shelf_life: str | None = Field(max_length=60)
    purchase_url: str | None = Field(max_length=500)
    image: str | None = Field(max_length=300)
    ecatalogues: list[str] = Field(max_length=200)

    @field_validator("purchase_url")
    @classmethod
    def approved_purchase_host(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not allowed_purchase_url(value):
            raise ValueError("purchase_url host is not approved")
        return value


class CategorySnapshot(ClosedSnapshot):
    name: str = Field(min_length=1, max_length=120)
    description: str | None
    group_name: str | None = Field(max_length=120)
    brands_summary: str | None = Field(max_length=200)
    uses: list[str] = Field(max_length=200)
    sort_order: int = Field(ge=0)


class IngredientSnapshot(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    name: str = Field(min_length=1, max_length=255)
    quantity: float = Field(gt=0)
    unit: str = Field(min_length=1, max_length=60)
    product_code: str | None = Field(max_length=20)

    @field_validator("quantity")
    @classmethod
    def precise_quantity(cls, value: float) -> float:
        if not math.isfinite(value):
            raise ValueError("quantity must be finite")
        number = Decimal(str(value))
        if number * 1000 != (number * 1000).to_integral_value() or number >= 10**12:
            raise ValueError("quantity must have at most 3 decimal places and 12 integer digits")
        return value


class RecipeSnapshot(ClosedSnapshot):
    title: str = Field(min_length=1, max_length=255)
    cuisine: str | None = Field(max_length=60)
    dish_type: str | None = Field(max_length=60)
    station: str | None = Field(max_length=60)
    segments: list[str] = Field(max_length=200)
    time_minutes: int | None = Field(gt=0)
    level: str | None = Field(max_length=40)
    servings: int = Field(gt=0)
    image_url: str | None = Field(max_length=500)
    lead: str | None
    ingredients: list[IngredientSnapshot] = Field(max_length=200)
    steps: list[str] = Field(max_length=200)
    tips: list[str] = Field(max_length=200)


_ARTICLE_NEWS_FIELDS = (
    "article_kind",
    "source_name",
    "source_url",
    "editorial_note",
    "key_points",
    "takeaway",
    "home_slot",
)


class ArticleSnapshot(ClosedSnapshot):
    title: str = Field(min_length=1, max_length=255)
    summary: str | None
    image_url: str | None = Field(max_length=500)
    read_minutes: int | None = Field(gt=0)
    body: list[list] = Field(max_length=200)
    product_slugs: list[str] = Field(max_length=200)
    recipe_slugs: list[str] = Field(max_length=200)
    hub_slug: str | None = Field(max_length=60)
    topic_slug: str | None = Field(max_length=60)
    sort_order: int = Field(ge=0)
    article_kind: str = Field(default="culinary", pattern=r"^(culinary|market_news)$")
    source_name: str | None = Field(default=None, max_length=160)
    source_url: str | None = Field(default=None, max_length=500)
    editorial_note: str | None = Field(default=None, max_length=4000)
    key_points: list[str] = Field(default_factory=list, max_length=50)
    takeaway: str | None = Field(default=None, max_length=1000)
    home_slot: str | None = Field(default=None, pattern=r"^(lead|side|more)$")

    @field_validator("source_url")
    @classmethod
    def safe_source_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        parsed = urlsplit(value)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("source_url must be a valid https URL")
        return value

    @field_validator("body")
    @classmethod
    def closed_blocks(cls, blocks: list[list]) -> list[list]:
        for block in blocks:
            if not isinstance(block, list) or len(block) != 2:
                raise ValueError("article block must contain type and content")
            tag, content = block
            if tag == "ul":
                if not isinstance(content, list) or not all(isinstance(x, str) for x in content):
                    raise ValueError("ul block requires string items")
            elif tag not in ("p", "h", "tip") or not isinstance(content, str):
                raise ValueError("unsupported article block")
        return blocks


class CataloguePage(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    pageNumber: int = Field(gt=0)
    imageUrl: str = Field(min_length=1, max_length=500)
    thumbnailUrl: str | None = None
    label: str | None = None
    width: int | None = Field(None, gt=0)
    height: int | None = Field(None, gt=0)
    alt: str | None = None


class EcatalogueSnapshot(ClosedSnapshot):
    thumbnail_url: str | None = Field(None, max_length=500)
    pdf_url: str | None = Field(None, max_length=500)
    pages: list[CataloguePage] = Field(default_factory=list, max_length=300)
    related_product_slugs: list[str] = Field(default_factory=list, max_length=300)

    @field_validator("pages")
    @classmethod
    def ordered(cls, v):
        if any(page.pageNumber != i for i, page in enumerate(v, 1)):
            raise ValueError("Invalid page order")
        return v

    name: str = Field(min_length=1, max_length=120)
    segment_label: str | None = Field(max_length=200)
    tagline: str | None
    audience: list[str] = Field(max_length=200)
    benefits: list[str] = Field(max_length=200)


class Pain(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    title: str = Field(min_length=1)
    pillar: str | None
    text: str = Field(min_length=1)


class Challenge(Pain):
    context: str = Field(min_length=1)


class SolutionTool(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    name: str = Field(min_length=1)
    description: str = Field(min_length=1)


class SolutionBlock(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    id: str = Field(min_length=1, max_length=100)
    type: Literal["hero", "challenges", "editorial", "products", "video", "cta", "related"]
    order: int = Field(ge=0)
    enabled: bool = True
    heading: str = ""
    description: str = ""
    richText: str = ""
    imageUrl: str | None = None
    videoUrl: str | None = None
    ctaLabel: str | None = None
    ctaHref: str | None = None
    productSlugs: list[str] = Field(default_factory=list, max_length=100)
    relatedSegments: list[str] = Field(default_factory=list, max_length=100)


class SolutionSnapshot(ClosedSnapshot):
    sections: list[SolutionBlock] = Field(default_factory=list, max_length=100)

    name: str = Field(min_length=1, max_length=120)
    ecatalogue_brand: str | None = Field(max_length=120)
    tagline: str | None
    image_url: str | None = Field(max_length=500)
    pains: list[Pain] = Field(max_length=200)
    challenges: list[Challenge] = Field(max_length=200)
    tool: SolutionTool | None


SNAPSHOT_MODELS = {
    "brand": BrandSnapshot,
    "company": CompanySnapshot,
    "product": ProductSnapshot,
    "category": CategorySnapshot,
    "recipe": RecipeSnapshot,
    "article": ArticleSnapshot,
    "ecatalogue": EcatalogueSnapshot,
    "solution": SolutionSnapshot,
}


def validate_snapshot(kind: str, data: dict) -> dict:
    """Return a normalized, JSON-safe, closed snapshot; unknown kinds fail closed."""
    model = SNAPSHOT_MODELS[kind]
    parsed = model.model_validate(data)
    normalized = parsed.model_dump(mode="json", exclude_unset=True)
    if kind == "article" and any(field in data for field in _ARTICLE_NEWS_FIELDS):
        for k in _ARTICLE_NEWS_FIELDS:
            normalized.setdefault(k, getattr(parsed, k))
    _assert_no_raw_script({k: v for k, v in normalized.items() if k != "editorial_note"})
    if kind == "article" and not any(field in data for field in _ARTICLE_NEWS_FIELDS):
        for field in _ARTICLE_NEWS_FIELDS:
            normalized.pop(field, None)
    if kind == "product" and normalized["gtin"] and not valid_gtin(normalized["gtin"]):
        raise ValueError("invalid GTIN check digit")
    return normalized


def valid_gtin(value: str) -> bool:
    if not re.fullmatch(r"\d{8}|\d{12}|\d{13}|\d{14}", value):
        return False
    digits = [int(char) for char in value]
    check = digits.pop()
    total = sum(
        digit * (3 if index % 2 == 0 else 1) for index, digit in enumerate(reversed(digits))
    )
    return (10 - total % 10) % 10 == check


def snapshot_hash(kind: str, key: str, base_version: int | None, data: dict) -> str:
    canonical_data = json.loads(json.dumps(data, ensure_ascii=False, allow_nan=False))
    if kind == "recipe":
        for ingredient in canonical_data["ingredients"]:
            ingredient["quantity"] = int(Decimal(str(ingredient["quantity"])) * 1000)
    payload = {
        "schema_version": 1,
        "entity_type": kind,
        "entity_key": key,
        "base_version": base_version,
        "data": canonical_data,
    }
    raw = json.dumps(
        payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()
