"""FOOD2BIZ object storage. Only public/ is readable without credentials."""

import hashlib
import io
import json
import logging
import re
import struct
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from urllib.parse import urlsplit

import urllib3
from minio import Minio
from minio.commonconfig import CopySource
from PIL import Image, ImageOps
from pypdf import PdfReader
from sqlalchemy import or_, select

from app.core.config import get_settings
from app.core.db import SessionLocal
from app.modules.cms.models import MediaAsset, MediaReference

BUCKET = "food2biz-media"
MAX_BYTES = 25 * 1024 * 1024
EXT = {
    "image/webp": "webp",
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/avif": "avif",
    "application/pdf": "pdf",
    "video/mp4": "mp4",
}
log = logging.getLogger(__name__)


@lru_cache
def client(upload=False):
    cfg = get_settings()
    url = urlsplit(cfg.minio_upload_origin if upload else cfg.minio_endpoint)
    if (
        not url.netloc
        or not cfg.minio_access_key
        or not cfg.minio_secret_key
        or (cfg.environment == "production" and upload and url.scheme != "https")
    ):
        raise RuntimeError("MinIO configuration missing")
    return Minio(
        url.netloc,
        cfg.minio_access_key,
        cfg.minio_secret_key,
        secure=url.scheme == "https",
        region="us-east-1",
        http_client=urllib3.PoolManager(timeout=urllib3.Timeout(connect=2, read=12), retries=False),
    )


def init_bucket():
    store = client()
    if not store.bucket_exists(BUCKET):
        store.make_bucket(BUCKET)
    store.set_bucket_policy(
        BUCKET,
        json.dumps(
            {
                "Version": "2012-10-17",
                "Statement": [
                    {
                        "Effect": "Allow",
                        "Principal": {"AWS": ["*"]},
                        "Action": ["s3:GetObject"],
                        "Resource": [f"arn:aws:s3:::{BUCKET}/public/*"],
                    }
                ],
            }
        ),
    )


def fetch(key, size):
    stream = client().get_object(BUCKET, key)
    try:
        raw = stream.read(size + 1)
        if len(raw) != size:
            raise ValueError("size mismatch")
        return raw
    finally:
        stream.close()
        stream.release_conn()


def put(key, raw, mime):
    client().put_object(
        BUCKET,
        key,
        io.BytesIO(raw),
        len(raw),
        content_type=mime,
        metadata={"sha256": hashlib.sha256(raw).hexdigest()},
    )


def validate(raw, mime):
    if not 0 < len(raw) <= MAX_BYTES or mime not in EXT:
        raise ValueError("unsupported upload")
    if mime.startswith("image/"):
        with Image.open(io.BytesIO(raw), formats=["PNG", "JPEG", "AVIF", "WEBP"]) as im:
            if (
                Image.MIME.get(im.format) != mime
                or im.width * im.height > 16_000_000
                or getattr(im, "n_frames", 1) != 1
            ):
                raise ValueError("invalid image")
            im.verify()
    elif mime == "application/pdf":
        if not raw.startswith(b"%PDF-") or not raw.rstrip().endswith(b"%%EOF"):
            raise ValueError("PDF signature")
        pdf = PdfReader(io.BytesIO(raw), strict=True)
        if pdf.is_encrypted or not 1 <= len(pdf.pages) <= 300:
            raise ValueError("invalid PDF")
        # Reject active content even inside compressed object streams.
        pending = [pdf.root_object]
        seen = set()
        while pending:
            obj = pending.pop().get_object()
            if id(obj) in seen:
                continue
            seen.add(id(obj))
            if len(seen) > 100000:
                raise ValueError("PDF complexity")
            if isinstance(obj, dict):
                if set(obj) & {
                    "/A",
                    "/AA",
                    "/OpenAction",
                    "/JS",
                    "/JavaScript",
                    "/EmbeddedFiles",
                    "/AcroForm",
                    "/RichMediaContent",
                    "/EF",
                    "/Launch",
                    "/XFA",
                }:
                    raise ValueError("active PDF")
                pending.extend(obj.values())
            elif isinstance(obj, list):
                pending.extend(obj)
    else:
        if raw[4:8] != b"ftyp" or raw[8:12] not in (b"isom", b"mp41", b"mp42", b"iso2", b"avc1"):
            raise ValueError("MP4 signature")
        offset = 0
        found = set()
        while offset < len(raw):
            size, box = struct.unpack_from(">I4s", raw, offset)
            if size < 8 or offset + size > len(raw):
                raise ValueError("MP4 box")
            found.add(box)
            offset += size
        if not {b"moov", b"mdat"} <= found or b"vide" not in raw:
            raise ValueError("missing video")


def process(asset):
    raw = fetch(asset.object_key, asset.size_bytes)
    digest = hashlib.sha256(raw).hexdigest()
    if asset.sha256 and asset.sha256 != digest:
        raise ValueError("checksum mismatch")
    validate(raw, asset.mime_type)
    original = f"original/{digest}"
    if asset.object_key != original:
        put(original, raw, asset.mime_type)
    variants = []
    if asset.mime_type.startswith("image/"):
        with Image.open(io.BytesIO(raw)) as image:
            image = ImageOps.exif_transpose(image)
            asset.width, asset.height = image.size
            image = image.convert("RGBA" if image.has_transparency_data else "RGB")
            image.info.clear()
            for width, fmt in [(240, "webp"), (768, "webp"), (1600, "webp"), (1600, "avif")]:
                resized = image.copy()
                resized.thumbnail((width, width), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                resized.save(
                    buf,
                    format=fmt,
                    quality=80,
                    **({"speed": 8, "max_threads": 1} if fmt == "avif" else {}),
                )
                label = f"{width}.{fmt}"
                put(f"variants/{digest}/{label}", buf.getvalue(), f"image/{fmt}")
                variants.append(
                    dict(
                        label=label,
                        url=f"/media/{asset.id}/{label}",
                        width=resized.width,
                        height=resized.height,
                        format=fmt,
                    )
                )
    asset.variants = variants
    asset.object_key = original
    asset.sha256 = digest
    asset.state = "ready"


def expose(asset):
    if not asset.rights_approved:
        raise ValueError("rights")
    for v in asset.variants:
        client().copy_object(
            BUCKET,
            "public/" + v["url"][7:],
            CopySource(BUCKET, f"variants/{asset.sha256}/{v['label']}"),
        )
    if not asset.variants:
        client().copy_object(
            BUCKET, "public/" + asset.url[7:], CopySource(BUCKET, asset.object_key)
        )
    asset.state = "published"


def process_pending():
    now = datetime.now(UTC)
    with SessionLocal() as db:
        a = db.scalar(
            select(MediaAsset)
            .where(
                MediaAsset.state.in_(["queued", "publishing", "deleting"]),
                or_(MediaAsset.expires_at <= now, MediaAsset.expires_at.is_(None)),
            )
            .order_by(MediaAsset.updated_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if not a:
            return False
        try:
            if a.state == "queued":
                process(a)
            elif a.state == "publishing":
                expose(a)
            elif not db.scalar(
                select(MediaReference.media_id).where(MediaReference.media_id == a.id)
            ):
                for url in {a.url, *[v["url"] for v in a.variants]}:
                    client().remove_object(BUCKET, "public/" + url[7:])
                a.state = "deleted"
            a.attempts = 0
            a.expires_at = None
        except Exception as exc:
            a.attempts += 1
            log.error("media_failed id=%s error=%s", a.id, type(exc).__name__)
            if a.state != "deleting" and (a.attempts >= 3 or isinstance(exc, ValueError)):
                a.state = "failed"
            a.expires_at = now + timedelta(seconds=30 * a.attempts)
        db.commit()
        return True


def cleanup():
    now = datetime.now(UTC)
    with SessionLocal() as db:
        expiring = db.scalars(
            select(MediaAsset)
            .where(MediaAsset.state == "uploading", MediaAsset.expires_at < now)
            .with_for_update(skip_locked=True)
        )
        for asset in expiring:
            asset.state = "failed"
        db.commit()
        for prefix in ("tmp/", "original/", "variants/"):
            for obj in client().list_objects(BUCKET, prefix=prefix, recursive=True):
                if obj.last_modified > now - timedelta(days=1):
                    continue
                key = obj.object_name
                if not re.fullmatch(
                    r"(tmp/[0-9a-f-]{36}|original/[a-f0-9]{64}|variants/[a-f0-9]{64}/\d+\.(webp|avif))",
                    key,
                ):
                    continue
                target = (
                    MediaAsset.object_key == key
                    if prefix == "tmp/"
                    else MediaAsset.sha256 == key.split("/")[1]
                )
                active = db.scalar(
                    select(MediaAsset.id)
                    .where(
                        target,
                        or_(
                            MediaAsset.state.not_in(["deleted", "failed"]),
                            select(MediaReference.media_id)
                            .where(MediaReference.media_id == MediaAsset.id)
                            .exists(),
                        ),
                    )
                    .limit(1)
                )
                db.commit()
                if not active:
                    client().remove_object(BUCKET, key)


if __name__ == "__main__":
    init_bucket()
