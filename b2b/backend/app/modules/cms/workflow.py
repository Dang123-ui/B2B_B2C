from copy import deepcopy
from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select

from app.modules.cms.models import MediaAsset, MediaReference
from app.modules.content.relay import enqueue
from app.modules.content.revision_models import ContentItem, ContentRevision, Publication
from app.modules.content.snapshots import snapshot_hash


def check_version(actual, expected, header=None):
    if (
        expected is not None
        and expected != actual
        or header is not None
        and header.strip('"') != str(actual)
    ):
        raise HTTPException(409, "Phiên bản đã thay đổi")


def media_urls(value):
    if isinstance(value, dict):
        for v in value.values():
            yield from media_urls(v)
    elif isinstance(value, list):
        for v in value:
            yield from media_urls(v)
    elif isinstance(value, str) and value.startswith("/media/"):
        yield value


def track_media(db, rev, data, public):
    urls = set(media_urls(data))
    if not urls:
        return
    try:
        ids = {UUID(url.split("/")[2]) for url in urls}
    except ValueError as exc:
        raise HTTPException(422, "URL media không hợp lệ") from exc
    assets = db.scalars(
        select(MediaAsset).where(MediaAsset.id.in_(ids)).order_by(MediaAsset.id).with_for_update()
    ).all()
    allowed = {url for a in assets for url in (a.url, *[v["url"] for v in a.variants])}
    if not urls <= allowed or any(
        a.state in {"deleted", "deleting", "failed", "legacy"} or public and a.state != "published"
        for a in assets
    ):
        raise HTTPException(409, "Media chưa hợp lệ hoặc chưa công bố")
    tracked = set(
        db.scalars(select(MediaReference.media_id).where(MediaReference.revision_id == rev.id))
    )
    for a in assets:
        if a.id not in tracked:
            db.add(MediaReference(media_id=a.id, revision_id=rev.id))


def record(db, kind, key, data, actor, *, action=None, source=None, note=None):
    item = db.scalar(
        select(ContentItem)
        .where(ContentItem.kind == kind, ContentItem.key == key)
        .with_for_update()
    )
    if not item:
        item = ContentItem(kind=kind, key=key)
        db.add(item)
        db.flush()
    current = db.scalar(
        select(Publication.version)
        .where(Publication.item_id == item.id)
        .order_by(Publication.version.desc())
        .limit(1)
    )
    now = datetime.now(UTC)
    rev = ContentRevision(
        item_id=item.id,
        kind=kind,
        revision_no=item.next_no,
        base_version=current,
        created_by=actor,
        updated_by=actor,
        created_at=now,
        updated_at=now,
        restored_from=source,
        status="approved" if action else "draft",
        data=data,
        data_hash=snapshot_hash(kind, key, current, data),
        review_note=note,
    )
    item.next_no += 1
    db.add(rev)
    db.flush()
    track_media(db, rev, data, action == "publish")
    if action:
        pub = Publication(
            item_id=item.id,
            version=(current or 0) + 1,
            kind=kind,
            key=key,
            revision_id=rev.id,
            visible=action != "unpublish",
            action=action,
            actor_id=actor,
            occurred_at=now,
        )
        db.add(pub)
        db.flush()
        enqueue(db, pub, key)
    return rev


def history(kind, key):
    return (
        select(ContentRevision)
        .join(ContentItem, ContentItem.id == ContentRevision.item_id)
        .where(ContentItem.kind == kind, ContentItem.key == key)
        .order_by(ContentRevision.revision_no.desc())
    )


HERO = {
    "heroTitle1": "titleLine1",
    "heroAccent": "titleAccent",
    "heroDesc": "description",
    "heroPrimaryCta": "primaryCtaLabel",
    "heroSecondaryCta": "secondaryCtaLabel",
    "heroMediaUrl": "imageUrl",
}


def landing(data, base):
    if "heroTitle1" not in data:
        return data
    updated = deepcopy(base or {})
    by_type = {s["type"]: s for s in updated.get("sections", []) if "type" in s}
    if "content" not in by_type.get("h25", {}):
        raise HTTPException(409, "Cần import bố cục landing trước khi chỉnh Hero")
    for block in data.get("sections", []):
        if block.get("type") not in by_type:
            raise HTTPException(422, "Section không tồn tại")
        by_type[block["type"]].update({k: block[k] for k in ("enabled", "order") if k in block})
    hero = by_type["h25"]["content"]
    for k, v in HERO.items():
        if data.get(k):
            hero[v] = data[k]
    if "stats" in data:
        values = {s["key"]: s for s in data["stats"]}
        for metric in hero.get("metrics", []):
            metric.update(values.get(metric["key"], {}))
    if "heroCategorySlug" in data and "k19s" in by_type:
        by_type["k19s"].setdefault("content", {})["heroCategorySlug"] = data["heroCategorySlug"]
    if "showFeaturedHeroCard" in data and "k19s" in by_type:
        by_type["k19s"].setdefault("content", {})["showFeaturedHeroCard"] = data[
            "showFeaturedHeroCard"
        ]
    if "featuredProductSlugs" in data and "dl27" in by_type:
        by_type["dl27"].setdefault("content", {})["productIds"] = data["featuredProductSlugs"]
    updated["sections"].sort(key=lambda s: s.get("order", 0))
    return updated


def studio(data):
    result = dict(data or {})
    for section in result.get("sections", []):
        block = section.get("content", {})
        if section.get("type") == "h25":
            result.update({k: block.get(v) for k, v in HERO.items()})
            result["stats"] = block.get("metrics", [])
        if section.get("type") == "k19s":
            result["heroCategorySlug"] = block.get("heroCategorySlug")
            result["showFeaturedHeroCard"] = block.get("showFeaturedHeroCard", True)
        if section.get("type") == "dl27":
            result["featuredProductSlugs"] = block.get("productIds", [])
    return result


def settings(data, base):
    if "siteName" not in data:
        return data
    out = deepcopy(base or {})
    if "branding" not in out or "header" not in out:
        raise HTTPException(409, "Cần import site settings trước khi sửa")
    for group, mapping in {
        "branding": {"siteName": "siteName", "logoUrl": "logoUrl"},
        "seo": {
            "defaultSeoTitle": "defaultTitle",
            "defaultSeoDesc": "defaultDescription",
            "defaultOgImage": "defaultOgImage",
        },
        "header": {"headerNav": "mobileNavLinks"},
        "footer": {"footerLinks": "catalogLinks", "legalNotice": "legalNotice"},
    }.items():
        for key, target in mapping.items():
            if data.get(key):
                out.setdefault(group, {})[target] = data[key]
    for channel in out.get("contactWidget", {}).get("channels", []):
        value = data.get("contactPhone" if channel["type"] == "phone" else "contactZalo")
        if value:
            channel["value"] = value
    out.setdefault("aiWidget", {}).update(data.get("aiWidget", {}))
    for k in ("contactEmail", "socialLinks"):
        if k in data:
            out[k] = data[k]
    return out
