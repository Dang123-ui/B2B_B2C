"""Các bảng CMS mở rộng theo hợp đồng cms-api-contract.md (không chồng chéo với bảng lõi)."""

from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base
from app.core.models import TimestampMixin

JSON_DOCUMENT = JSON().with_variant(JSONB, "postgresql")


class PartnerLogo(TimestampMixin, Base):
    """Logo khách hàng & hệ thống chuỗi bán lẻ hiển thị ở section cl37."""

    __tablename__ = "partner_logos"
    __table_args__ = (
        CheckConstraint("logo_group IN ('customer','retail_chain')"),
        CheckConstraint("sort_order >= 0"),
        Index("ix_partner_logos_public", "logo_group", "enabled", "rights_approved", "sort_order"),
    )

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    version: Mapped[int] = mapped_column(Integer, default=1, server_default="1")
    name: Mapped[str] = mapped_column(String(160))
    logo_group: Mapped[str] = mapped_column(String(20))
    image_url: Mapped[str] = mapped_column(String(500))
    dark_bg: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    sort_order: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    rights_approved: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    enabled: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")


class CmsPage(TimestampMixin, Base):
    """Bố cục trình bày của trang CMS (ví dụ `home`) — lưu draft, bản đang công bố và bản trước."""

    __tablename__ = "cms_pages"
    __table_args__ = (CheckConstraint("version >= 0"),)

    slug: Mapped[str] = mapped_column(String(80), primary_key=True)
    edit_version: Mapped[int] = mapped_column(BigInteger, default=0, server_default="0")
    draft_data: Mapped[dict | None] = mapped_column(JSON_DOCUMENT)
    published_data: Mapped[dict | None] = mapped_column(JSON_DOCUMENT)
    previous_published_data: Mapped[dict | None] = mapped_column(JSON_DOCUMENT)
    version: Mapped[int] = mapped_column(BigInteger, default=0, server_default="0")
    published: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    updated_by: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))


class SiteSetting(TimestampMixin, Base):
    """Cấu hình toàn cục cho Website B2B (1 bản ghi `default`: liên hệ, AI widget, Header/Footer)."""

    __tablename__ = "site_settings"
    __table_args__ = (CheckConstraint("version >= 1"),)

    key: Mapped[str] = mapped_column(String(40), primary_key=True, default="default")
    data: Mapped[dict] = mapped_column(JSON_DOCUMENT)
    version: Mapped[int] = mapped_column(BigInteger, default=1, server_default="1")
    updated_by: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))


class MediaAsset(TimestampMixin, Base):
    """Thư viện ảnh quản trị CMS có kiểm duyệt bản quyền (Q4)."""

    __tablename__ = "media_assets"
    __table_args__ = (
        CheckConstraint("width IS NULL OR width > 0"),
        CheckConstraint("height IS NULL OR height > 0"),
        CheckConstraint("size_bytes IS NULL OR size_bytes >= 0"),
        Index("ix_media_assets_created", "created_at"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    filename: Mapped[str | None] = mapped_column(String(255))
    state: Mapped[str] = mapped_column(
        String(20), default="legacy", server_default="legacy", index=True
    )
    sha256: Mapped[str | None] = mapped_column(String(64), index=True)
    object_key: Mapped[str | None] = mapped_column(String(255))
    variants: Mapped[list] = mapped_column(JSON_DOCUMENT, default=list, server_default="[]")
    attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    focal_x: Mapped[float | None] = mapped_column(Float)
    focal_y: Mapped[float | None] = mapped_column(Float)
    url: Mapped[str] = mapped_column(String(500), unique=True)
    alt: Mapped[str] = mapped_column(String(300))
    mime_type: Mapped[str] = mapped_column(String(80))
    width: Mapped[int | None] = mapped_column(Integer)
    height: Mapped[int | None] = mapped_column(Integer)
    size_bytes: Mapped[int | None] = mapped_column(BigInteger)
    rights_approved: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    uploaded_by: Mapped[UUID | None] = mapped_column(Uuid, ForeignKey("users.id"))


class LeadInquiry(TimestampMixin, Base):
    """Yêu cầu tư vấn / báo giá B2B từ form cta12 (lưu consent PDPA)."""

    __tablename__ = "leads"
    __table_args__ = (
        CheckConstraint("status IN ('new','contacted','qualified','closed')"),
        Index("ix_leads_status_created", "status", "created_at"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    name: Mapped[str] = mapped_column(String(160))
    phone: Mapped[str] = mapped_column(String(40))
    email: Mapped[str | None] = mapped_column(String(200))
    company_name: Mapped[str | None] = mapped_column(String(200))
    business_type: Mapped[str | None] = mapped_column(String(60))
    message: Mapped[str | None] = mapped_column(Text)
    source: Mapped[str] = mapped_column(
        String(60), default="landing_cta12", server_default="landing_cta12"
    )
    pdpa_consent: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    status: Mapped[str] = mapped_column(String(20), default="new", server_default="new")
    note: Mapped[str | None] = mapped_column(Text)


class MediaReference(Base):
    __tablename__ = "media_references"
    media_id: Mapped[UUID] = mapped_column(ForeignKey("media_assets.id"), primary_key=True)
    revision_id: Mapped[UUID] = mapped_column(
        ForeignKey("content_revisions.id"), primary_key=True, index=True
    )


class CacheVersion(Base):
    __tablename__ = "cache_versions"
    tag: Mapped[str] = mapped_column(String(200), primary_key=True)
    version: Mapped[int] = mapped_column(BigInteger)
