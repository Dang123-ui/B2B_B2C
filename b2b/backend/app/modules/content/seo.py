"""Metadata edits use the same review and publication gate as the underlying content."""

from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.modules.auth.deps import require_permission
from app.modules.catalog.router import index_entries as catalog_index
from app.modules.catalog.schemas import allowed_purchase_url
from app.modules.cms.workflow import check_version, history
from app.modules.content import admin_service as service
from app.modules.content.admin_schemas import CreateRevisionIn, KindLiteral
from app.modules.content.cache import PublicRoute
from app.modules.content.revision_models import ContentItem
from app.modules.content.router import index_entries as content_index
from app.modules.users.models import User
from app.modules.users.roles import Permission

router = APIRouter(tags=["seo"], route_class=PublicRoute)


class Metadata(BaseModel):
    model_config = ConfigDict(extra="forbid")
    seo_title: str | None = Field(None, max_length=70)
    meta_description: str | None = Field(None, max_length=170)
    noindex: bool = False
    canonical_url: str | None = Field(None, max_length=500)
    social_image_url: str | None = Field(None, max_length=500)
    og_title: str | None = Field(None, max_length=120)
    og_description: str | None = Field(None, max_length=320)
    expected_version: int | None = Field(None, ge=0)


def current(db, kind, slug, lock=False):
    model, pk = service._ENTITY_MODELS[kind]
    query = select(model).where(getattr(model, "slug" if kind == "product" else pk) == slug)
    row = db.scalar(query)
    if row is None:
        raise HTTPException(404, "Không tìm thấy trang")
    key = getattr(row, pk)
    if lock:
        db.scalar(
            select(ContentItem)
            .where(ContentItem.kind == kind, ContentItem.key == key)
            .with_for_update()
        )
        db.refresh(row, with_for_update=True)
    rev = db.scalar(history(kind, key).limit(1))
    result = Metadata.model_validate(row, from_attributes=True).model_dump(
        exclude={"expected_version"}
    )
    if rev and rev.status == "draft" and rev.review_note == "seo":
        result.update({k: rev.data[k] for k in result if k in rev.data})
    return key, result | dict(
        entity_type=kind,
        slug=slug,
        version=rev.revision_no if rev else 0,
        updated_at=rev.updated_at if rev else row.updated_at,
        revision_id=rev.id if rev else None,
    )


@router.get("/admin/seo/{kind}/{slug}")
def get_seo(
    kind: KindLiteral,
    slug: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
):
    return current(db, kind, slug)[1]


@router.put("/admin/seo/{kind}/{slug}")
def put_seo(
    kind: KindLiteral,
    slug: str,
    body: Metadata,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
):
    key, previous = current(db, kind, slug, True)
    check_version(previous["version"], body.expected_version, request.headers.get("if-match"))
    fields = body.model_dump(exclude={"expected_version"}, exclude_unset=True)
    if not fields:
        raise HTTPException(422, "Thiếu trường SEO")
    data = service.studio_snapshot(db, kind, key, fields)
    if (
        kind == "product"
        and data["purchase_url"]
        and not allowed_purchase_url(data["purchase_url"])
    ):
        raise HTTPException(409, "Cần duyệt URL mua hàng trước khi tạo revision")
    _, rev = service.create_revision(
        db,
        user=user,
        kind=kind,
        key=key,
        payload=CreateRevisionIn(data=data, note="seo"),
        idempotency_key=uuid4(),
        correlation_id=request.state.request_id,
    )
    return dict(
        entity_type=kind,
        slug=slug,
        version=rev["revision_no"],
        updated_at=rev["updated_at"],
        revision_id=rev["id"],
        status=rev["status"],
        **{f: data.get(f) for f in Metadata.model_fields if f != "expected_version"},
    )


@router.get("/index-entries")
def index_entries(db: Session = Depends(get_db)):
    return catalog_index(db) + content_index(db)
