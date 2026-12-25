"""Trường dùng chung cho bảng có trang công khai (sản phẩm, danh mục, bài viết, công thức…).
Next.js tự sinh metadata từ nội dung; các trường seo_* chỉ để nhân viên ghi đè khi cần (Web Admin)."""

from datetime import datetime

from sqlalchemy import BigInteger, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class PublishableMixin(TimestampMixin):
    # Nullable during expand/backfill; the reader switches only after Q4 validation.
    kind: Mapped[str | None] = mapped_column(String(20))
    version: Mapped[int | None] = mapped_column(BigInteger)
    seo_title: Mapped[str | None] = mapped_column(String(70))
    meta_description: Mapped[str | None] = mapped_column(String(170))
    social_image_url: Mapped[str | None] = mapped_column(String(500))
    author_name: Mapped[str | None] = mapped_column(String(120))
    source_note: Mapped[str | None] = mapped_column(String(300))
    published: Mapped[bool] = mapped_column(default=True)
    canonical_url: Mapped[str | None] = mapped_column(String(500))
    og_title: Mapped[str | None] = mapped_column(String(120))
    og_description: Mapped[str | None] = mapped_column(String(320))
    noindex: Mapped[bool] = mapped_column(default=False, server_default="false")
    # Văn bản đã bỏ dấu, viết thường — tìm "nuoc ep" ra "Nước ép" (chạy được cả SQLite lẫn PostgreSQL).
    search_text: Mapped[str] = mapped_column(String(4000), default="", server_default="")
