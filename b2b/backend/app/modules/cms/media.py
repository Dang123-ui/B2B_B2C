from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from minio.error import S3Error
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from urllib3.exceptions import HTTPError

from app.core.db import get_db
from app.modules.auth.deps import require_permission
from app.modules.cms.models import MediaAsset, MediaReference, PartnerLogo
from app.modules.cms.router import _audit, _media_out
from app.modules.cms.storage import BUCKET, EXT, MAX_BYTES, client
from app.modules.users.models import User
from app.modules.users.roles import Permission

router = APIRouter(prefix="/admin/media", tags=["media"])


class Upload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    filename: str = Field(min_length=1, max_length=255, pattern=r"^[^/\\\x00-\x1f]+$")
    mime_type: str
    size_bytes: int = Field(strict=True, gt=0, le=MAX_BYTES)
    alt_text: str = Field(max_length=300)
    sha256: str | None = Field(None, pattern="^[0-9a-f]{64}$")
    folder: str | None = Field(None, max_length=80)

    @field_validator("mime_type")
    @classmethod
    def supported(cls, value):
        if value not in EXT:
            raise ValueError("Unsupported type")
        return value


class AssetUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    alt_text: str | None = Field(None, max_length=300)
    width: int | None = Field(None, gt=0)
    height: int | None = Field(None, gt=0)
    focal_x: float | None = Field(None, ge=0, le=1)
    focal_y: float | None = Field(None, ge=0, le=1)
    rights_approved: bool | None = None


def owned(db, user, media_id):
    row = db.get(MediaAsset, media_id, with_for_update=True)
    if (
        row is None
        or row.state in ("deleted", "deleting")
        or (user.role != "admin" and row.uploaded_by != user.id)
    ):
        raise HTTPException(404, "Không tìm thấy media")
    return row


def view(a):
    return dict(
        id=a.id,
        filename=a.filename or a.url.rsplit("/", 1)[-1],
        url=a.url,
        mime_type=a.mime_type,
        size_bytes=a.size_bytes,
        width=a.width,
        height=a.height,
        alt_text=a.alt,
        focal_x=a.focal_x,
        focal_y=a.focal_y,
        state=a.state,
        created_at=a.created_at,
        variants=a.variants,
        rights_approved=a.rights_approved,
        sha256=a.sha256,
    )


@router.get("")
def library(
    q: str | None = Query(None, max_length=100),
    mime: str | None = Query(None, max_length=80),
    limit: int | None = Query(None, ge=1, le=100),
    offset: int = Query(0, ge=0, le=10000),
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    stmt = select(MediaAsset).where(MediaAsset.state.not_in(["deleted", "deleting"]))
    if user.role != "admin":
        stmt = stmt.where((MediaAsset.uploaded_by == user.id) | (MediaAsset.state == "published"))
    if q:
        stmt = stmt.where(
            MediaAsset.alt.icontains(q, autoescape=True)
            | MediaAsset.filename.icontains(q, autoescape=True)
        )
    if mime:
        stmt = stmt.where(MediaAsset.mime_type == mime)
    rows = db.scalars(
        stmt.order_by(MediaAsset.created_at.desc(), MediaAsset.id)
        .limit(limit or 100)
        .offset(offset)
    ).all()
    if limit is None and not q and not mime:
        return [_media_out(a) for a in rows]
    return dict(
        items=[view(a) for a in rows],
        total=db.scalar(select(func.count()).select_from(stmt.subquery())),
    )


@router.post("/presign")
def presign(
    payload: Upload,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    mid = uuid4()
    key = f"tmp/{mid}"
    ttl = timedelta(minutes=10)
    try:
        url = client(True).presigned_put_object(BUCKET, key, expires=ttl)
    except (ValueError, RuntimeError, S3Error, HTTPError) as exc:
        raise HTTPException(503, "MinIO unavailable") from exc
    filename = (
        "1600.webp" if payload.mime_type.startswith("image/") else "file." + EXT[payload.mime_type]
    )
    a = MediaAsset(
        id=mid,
        filename=payload.filename,
        url=f"/media/{mid}/{filename}",
        alt=payload.alt_text,
        mime_type=payload.mime_type,
        size_bytes=payload.size_bytes,
        state="uploading",
        sha256=payload.sha256,
        object_key=key,
        uploaded_by=user.id,
        expires_at=datetime.now(UTC) + ttl,
    )
    db.add(a)
    _audit(db, user, "media.presign", {"id": str(mid)})
    db.commit()
    return dict(
        media_id=mid, upload_url=url, method="PUT", public_url=a.url, expires_at=a.expires_at
    )


@router.get("/{media_id}")
def get_asset(
    media_id: UUID,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    return view(owned(db, user, media_id))


@router.post("/{media_id}/complete", status_code=202)
@router.patch("/{media_id}")
def update(
    media_id: UUID,
    payload: AssetUpdate,
    request: Request,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    a = owned(db, user, media_id)
    if request.method == "POST":
        if a.state in ("queued", "ready", "publishing", "published"):
            return view(a)
        if a.state != "uploading" or a.expires_at.replace(tzinfo=UTC) <= datetime.now(UTC):
            raise HTTPException(409, "Upload expired")
        try:
            obj = client().stat_object(BUCKET, a.object_key)
        except (HTTPError, S3Error, RuntimeError) as exc:
            raise HTTPException(
                409 if getattr(exc, "code", "") in {"NoSuchKey", "NoSuchObject"} else 503,
                "Upload unavailable",
            ) from exc
        if obj.size != a.size_bytes or obj.content_type != a.mime_type:
            raise HTTPException(422, "File size or Content-Type mismatch")
        a.state = "queued"
        a.expires_at = None
    if payload.rights_approved is not None:
        if a.state in {"published", "publishing"} and not payload.rights_approved:
            raise HTTPException(409, "Remove references and delete the published media first")
        if user.role == "admin":
            a.rights_approved = payload.rights_approved
        elif request.method == "PATCH":
            raise HTTPException(403, "Admin approval required")
    if payload.alt_text is not None:
        a.alt = payload.alt_text
    for k in ("focal_x", "focal_y"):
        if k in payload.model_fields_set:
            setattr(a, k, getattr(payload, k))
    _audit(db, user, "media.update", dict(id=str(a.id), state=a.state, approved=a.rights_approved))
    db.commit()
    return view(a)


@router.post("/{media_id}/publish", status_code=202)
def publish(
    media_id: UUID,
    user: User = Depends(require_permission(Permission.CONTENT_PUBLISH)),
    db: Session = Depends(get_db),
):
    a = owned(db, user, media_id)
    if a.state in ("publishing", "published"):
        return view(a)
    if not a.rights_approved or a.state != "ready":
        raise HTTPException(409, "Media not ready or approved")
    a.state = "publishing"
    _audit(db, user, "media.publish", {"id": str(a.id)})
    db.commit()
    return view(a)


@router.delete("/{media_id}", status_code=204)
def delete(
    media_id: UUID,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    a = owned(db, user, media_id)
    if a.state in ("published", "publishing") and user.role != "admin":
        raise HTTPException(403, "Admin required")
    if db.scalar(
        select(MediaReference.media_id).where(MediaReference.media_id == a.id).limit(1)
    ) or db.scalar(select(PartnerLogo.id).where(PartnerLogo.image_url == a.url)):
        raise HTTPException(409, "Media referenced by content history")
    if a.state == "legacy":
        db.delete(a)
    else:
        a.state = "deleting"
        a.expires_at = None
    _audit(db, user, "media.delete", {"id": str(media_id)})
    db.commit()
    return Response(status_code=204)
