"""Pydantic schemas cho CMS mở rộng (cms-api-contract.md — worktree 24)."""

import re
from datetime import datetime
from typing import Any, Literal
from urllib.parse import urlsplit
from uuid import UUID

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator, model_validator

ALLOWED_IMAGE_MIMES = frozenset({"image/webp", "image/avif", "image/png", "image/jpeg"})


def _assert_safe_url(value: str) -> str:
    lower = value.strip().lower()
    parsed = urlsplit(lower)
    if (
        lower.startswith("//")
        or "\\" in lower
        or parsed.username is not None
        or (parsed.scheme and not parsed.hostname)
        or "x-amz-" in lower
        or any(ord(c) < 32 for c in lower)
        or parsed.path.endswith(".svg")
    ):
        raise ValueError("URL không an toàn")
    if not (lower.startswith("/") or lower.startswith("https://")):
        raise ValueError("URL ảnh phải bắt đầu bằng / hoặc https://")
    return value.strip()


def _assert_no_raw_script(obj: Any, depth=0) -> None:
    if depth > 16:
        raise ValueError("CMS nesting limit")
    if isinstance(obj, str):
        low = obj.lower()
        if (
            re.search(r"<\s*/?[a-z!]|(?:javascript|vbscript|data):|x-amz-signature", low)
            or "\x00" in low
        ):
            raise ValueError("Payload CMS không được chứa script hoặc javascript: URL")
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if re.search(
                r"password|secret|token|private|internal|price|inventory|cost|wholesale|__proto__|apikey|api_key|html|actor_id|uploaded_by|editorial_note",
                k,
                re.I,
            ):
                raise ValueError("Trường nội bộ không hợp lệ")
            if isinstance(v, str) and v and k.lower().endswith(("href", "url", "image", "path")):
                if not (k.lower().endswith("href") and v.startswith(("#", "tel:", "mailto:"))):
                    _assert_safe_url(v)
            _assert_no_raw_script(v, depth + 1)
    elif isinstance(obj, list):
        for v in obj:
            _assert_no_raw_script(v, depth + 1)


class PublicStatsOut(BaseModel):
    products: int
    imported: int
    origins: int
    brands: int
    categories: int
    suppliers: int
    customers: int
    chains: int


class PublicPartnerLogoOut(BaseModel):
    id: str
    name: str
    imageUrl: str
    darkBg: bool
    order: int


class PublicPartnerLogosOut(BaseModel):
    customers: list[PublicPartnerLogoOut]
    chains: list[PublicPartnerLogoOut]


class AdminPartnerLogoOut(PublicPartnerLogoOut):
    version: int
    group: Literal["customer", "retail_chain"]
    rightsApproved: bool
    enabled: bool
    updatedAt: datetime


class PartnerLogoIn(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str | None = Field(default=None, min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    name: str = Field(min_length=1, max_length=160)
    group: Literal["customer", "retail_chain"]
    imageUrl: str = Field(min_length=1, max_length=500, alias="imageUrl")
    darkBg: bool = False
    order: int = Field(default=0, ge=0)
    rightsApproved: bool = False
    enabled: bool = True

    @field_validator("imageUrl")
    @classmethod
    def _safe_img(cls, v: str) -> str:
        return _assert_safe_url(v)


class PartnerLogoUpdateIn(BaseModel):
    version: int | None = None
    name: str | None = Field(default=None, min_length=1, max_length=160)
    group: Literal["customer", "retail_chain"] | None = None
    imageUrl: str | None = Field(default=None, min_length=1, max_length=500)
    darkBg: bool | None = None
    order: int | None = Field(default=None, ge=0)
    rightsApproved: bool | None = None
    enabled: bool | None = None

    @field_validator("imageUrl")
    @classmethod
    def _safe_img(cls, v: str | None) -> str | None:
        return _assert_safe_url(v) if v is not None else None


class PartnerLogoReorderItem(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    order: int = Field(ge=0)


class PartnerLogoReorderIn(BaseModel):
    @model_validator(mode="before")
    @classmethod
    def accept_ids(cls, raw):
        if isinstance(raw, dict) and isinstance(raw.get("ids"), list):
            return {"items": [{"id": value, "order": i} for i, value in enumerate(raw["ids"])]}
        return raw

    items: list[PartnerLogoReorderItem] = Field(min_length=1, max_length=500)


class PageAction(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int | None = Field(None, ge=0)
    revision_id: UUID | None = None


class CmsPageDraftIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    data: dict[str, Any] = Field(validation_alias=AliasChoices("content", "data"))
    expected_version: int | None = Field(None, ge=0)
    note: str | None = Field(None, max_length=500)

    @field_validator("data")
    @classmethod
    def _safe_payload(cls, v):
        _assert_no_raw_script(v)
        if any(
            k in v and not isinstance(v[k], dict)
            for k in ("aiWidget", "contactWidget", "branding", "footer", "header", "seo")
        ):
            raise ValueError("Invalid settings")
        if not isinstance(v.get("contactWidget", {}).get("channels", []), list) or any(
            not isinstance(c, dict)
            or c.get("type") not in ("phone", "zalo")
            or not isinstance(c.get("value"), str)
            for c in v.get("contactWidget", {}).get("channels", [])
        ):
            raise ValueError("Invalid contact channels")
        if set(v.get("aiWidget", {})) - {
            "name",
            "enabled",
            "tagline",
            "placeholder",
            "quickPrompts",
        }:
            raise ValueError("Invalid widget option")
        sections = v.get("sections", [])
        if (
            not isinstance(sections, list)
            or len(sections) > 100
            or any(
                not isinstance(x, dict)
                or not isinstance(x.get("type", ""), str)
                or not isinstance(x.get("content", {}), dict)
                or not isinstance(x.get("id"), str)
                or type(x.get("order", 0)) is not int
                or x.get("order", 0) < 0
                or type(x.get("enabled", True)) is not bool
                for x in sections
            )
            or len({x["id"] for x in sections}) != len(sections)
        ):
            raise ValueError("Invalid sections")
        for section in sections:
            if section.get("type") == "h25":
                metrics = section.get("content", {}).get("metrics", [])
                if not isinstance(metrics, list) or any(
                    not isinstance(m, dict) or not isinstance(m.get("key"), str) for m in metrics
                ):
                    raise ValueError("Invalid hero metrics")
        if "stats" in v and (
            not isinstance(v["stats"], list)
            or any(
                not isinstance(m, dict)
                or not isinstance(m.get("key"), str)
                or m.get("mode") not in ("auto", "override")
                or type(m.get("overrideValue", 0)) is not int
                or m.get("overrideValue", 0) < 0
                for m in v["stats"]
            )
        ):
            raise ValueError("Invalid stats")
        return v


class SiteSettingsUpdateIn(CmsPageDraftIn):
    data: dict[str, Any] = Field(validation_alias=AliasChoices("settings", "data"))


class MediaAssetIn(BaseModel):
    url: str = Field(min_length=1, max_length=500)
    alt: str = Field(min_length=1, max_length=300)
    mimeType: str = Field(min_length=1, max_length=80)
    width: int | None = Field(default=None, gt=0)
    height: int | None = Field(default=None, gt=0)
    sizeBytes: int | None = Field(default=None, ge=0)
    rightsApproved: bool = False

    @field_validator("url")
    @classmethod
    def _safe_url(cls, v: str) -> str:
        return _assert_safe_url(v)

    @field_validator("mimeType")
    @classmethod
    def _allowed_mime(cls, v: str) -> str:
        mime = v.strip().lower()
        if mime not in ALLOWED_IMAGE_MIMES:
            raise ValueError("Định dạng ảnh không được hỗ trợ (chỉ WebP, AVIF, PNG, JPEG)")
        return mime


class MediaAssetOut(BaseModel):
    id: UUID
    url: str
    alt: str
    mimeType: str
    width: int | None
    height: int | None
    sizeBytes: int | None
    rightsApproved: bool
    uploadedBy: UUID | None
    createdAt: datetime


class LeadCreateIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    phone: str = Field(min_length=8, max_length=40)
    email: str | None = Field(default=None, max_length=200)
    companyName: str | None = Field(default=None, max_length=200)
    businessType: str | None = Field(default=None, max_length=60)
    message: str | None = Field(default=None, max_length=2000)
    source: str = Field(default="landing_cta12", max_length=60)
    pdpaConsent: bool = Field(strict=True)

    @field_validator("pdpaConsent")
    @classmethod
    def _require_consent(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Cần đồng ý chính sách bảo vệ dữ liệu cá nhân (PDPA)")
        return v


class LeadUpdateIn(BaseModel):
    status: Literal["new", "contacted", "qualified", "closed"] | None = None
    note: str | None = Field(default=None, max_length=2000)


class LeadOut(BaseModel):
    id: UUID
    name: str
    phone: str
    email: str | None
    companyName: str | None
    businessType: str | None
    message: str | None
    source: str
    pdpaConsent: bool
    status: str
    note: str | None
    createdAt: datetime
    updatedAt: datetime
