"""Closed W1 content snapshots and their stable server-side digest."""

import hashlib
import json
import math
import re
from decimal import Decimal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.config import get_settings


class ClosedSnapshot(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    seo_title: str | None = Field(max_length=70)
    meta_description: str | None = Field(max_length=170)
    social_image_url: str | None = Field(max_length=500)
    author_name: str | None = Field(max_length=120)
    source_note: str | None = Field(max_length=300)
    noindex: bool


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
        parsed = urlsplit(value)
        host = (parsed.hostname or "").lower()
        approved = any(
            host == allowed or host.endswith("." + allowed)
            for allowed in get_settings().commerce_hosts
        )
        if parsed.scheme != "https" or parsed.username or parsed.password or not approved:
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


class EcatalogueSnapshot(ClosedSnapshot):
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


class SolutionSnapshot(ClosedSnapshot):
    name: str = Field(min_length=1, max_length=120)
    ecatalogue_brand: str | None = Field(max_length=120)
    tagline: str | None
    image_url: str | None = Field(max_length=500)
    pains: list[Pain] = Field(max_length=200)
    challenges: list[Challenge] = Field(max_length=200)
    tool: SolutionTool | None


SNAPSHOT_MODELS = {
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
    normalized = model.model_validate(data).model_dump(mode="json")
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
