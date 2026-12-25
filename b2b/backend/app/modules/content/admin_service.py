"""Dịch vụ nghiệp vụ A1a: vòng đời revision, idempotency, publication, outbox & audit."""

import hashlib
import json
import re
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.text import normalize
from app.modules.catalog.models import Brand, Category, Company, Product, ProductRedirect
from app.modules.catalog.visibility import public_product_filter
from app.modules.cms.workflow import track_media
from app.modules.content.admin_schemas import (
    AdminEntryOut,
    AdminEntryPageOut,
    AdminSummaryOut,
    CreateRevisionIn,
    EventStateOut,
    PublishContentIn,
    PublishResultOut,
    RestoreRevisionIn,
    ReviewRevisionIn,
    RevisionOut,
    RevisionPageOut,
    RevisionSummaryOut,
    SubmitRevisionIn,
    UnpublishContentIn,
    UpdateRevisionIn,
)
from app.modules.content.models import Article, Ecatalogue, KnowledgeHub, Recipe, Solution
from app.modules.content.relay import enqueue
from app.modules.content.revision_models import (
    AuditLog,
    CommandReceipt,
    ContentItem,
    ContentRevision,
    HubTopic,
    OutboxEvent,
    Publication,
)
from app.modules.content.revision_store import load_snapshot, store_snapshot
from app.modules.content.snapshots import SNAPSHOT_MODELS
from app.modules.users.models import User

_PRODUCT_KEY_RE = re.compile(r"^[A-Za-z0-9_-]{1,20}$")
_SLUG_KEY_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

_ENTITY_MODELS = {
    "brand": (Brand, "slug"),
    "company": (Company, "code"),
    "product": (Product, "code"),
    "category": (Category, "slug"),
    "recipe": (Recipe, "slug"),
    "article": (Article, "slug"),
    "ecatalogue": (Ecatalogue, "slug"),
    "solution": (Solution, "segment"),
}


class AdminError(Exception):
    def __init__(
        self,
        status_code: int,
        code: str,
        detail: str,
        *,
        current_version: int | None = None,
        has_current_version: bool = False,
        fields: list[dict[str, str]] | None = None,
    ) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.code = code
        self.detail = detail
        self.current_version = current_version
        self.has_current_version = has_current_version
        self.fields = fields


def _utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


def validate_key(kind: str, key: str) -> None:
    if kind not in SNAPSHOT_MODELS:
        raise AdminError(422, "validation_error", "Loại nội dung không hợp lệ")
    if kind == "company":
        if not _PRODUCT_KEY_RE.fullmatch(key) or len(key) > 10:
            raise AdminError(422, "validation_error", "Invalid code")
        return
    if kind == "product":
        if not _PRODUCT_KEY_RE.fullmatch(key):
            raise AdminError(
                422,
                "validation_error",
                "Mã sản phẩm không hợp lệ",
                fields=[{"path": "key", "code": "invalid_key"}],
            )
        return
    max_len = 40 if kind == "solution" else 60 if kind in ("category", "ecatalogue") else 120
    if len(key) > max_len or not _SLUG_KEY_RE.fullmatch(key):
        raise AdminError(
            422,
            "validation_error",
            "Khóa nội dung không hợp lệ",
            fields=[{"path": "key", "code": "invalid_key"}],
        )


def _request_hash(operation: str, scope: str, body: dict[str, Any]) -> str:
    raw = json.dumps(
        {"op": operation, "scope": scope, "body": body},
        sort_keys=True,
        ensure_ascii=False,
        separators=(",", ":"),
        default=str,
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _check_receipt(
    db: Session, actor_id: UUID, request_id: UUID, operation: str, req_hash: str
) -> tuple[int, dict[str, Any]] | None:
    existing = db.get(CommandReceipt, (actor_id, request_id))
    if existing is None:
        return None
    if existing.operation != operation or existing.request_hash != req_hash:
        raise AdminError(
            409,
            "idempotency_conflict",
            "Idempotency-Key đã được dùng cho yêu cầu khác",
        )
    return existing.http_status, existing.result


def _save_receipt(
    db: Session,
    *,
    actor_id: UUID,
    request_id: UUID,
    item_id: UUID,
    operation: str,
    req_hash: str,
    http_status: int,
    result: dict[str, Any],
) -> None:
    db.add(
        CommandReceipt(
            actor_id=actor_id,
            request_id=request_id,
            item_id=item_id,
            operation=operation,
            request_hash=req_hash,
            http_status=http_status,
            result=result,
        )
    )


def _audit(
    db: Session,
    *,
    actor_id: UUID | None,
    action: str,
    item_id: UUID | None,
    revision_id: UUID | None,
    outcome: str,
    correlation_id: str,
    details: dict[str, Any] | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            item_id=item_id,
            revision_id=revision_id,
            outcome=outcome,
            correlation_id=correlation_id,
            details=details,
        )
    )


def _latest_publication(db: Session, item_id: UUID) -> Publication | None:
    return db.scalar(
        select(Publication)
        .where(Publication.item_id == item_id)
        .order_by(Publication.version.desc())
        .limit(1)
    )


def _delivery_status(ev: OutboxEvent) -> str:
    if ev.published_at is not None:
        return "delivered"
    if ev.failed_at is not None:
        return "failed"
    return "pending"


def _event_state(db: Session, pub: Publication | None) -> EventStateOut | None:
    if pub is None:
        return None
    ev = db.scalar(
        select(OutboxEvent).where(
            OutboxEvent.item_id == pub.item_id, OutboxEvent.version == pub.version
        )
    )
    if ev is None:
        return None
    return EventStateOut(
        event_id=ev.event_id,
        status=_delivery_status(ev),  # type: ignore[arg-type]
        attempts=ev.attempts,
        published_at=_utc(ev.published_at),
        last_error=ev.last_error,
    )


def _title_from_snapshot(kind: str, snap: dict[str, Any], fallback: str) -> str:
    val = snap.get("title") if kind in ("recipe", "article") else snap.get("name")
    return str(val) if val else fallback


def _slug_from_snapshot(kind: str, key: str, snap: dict[str, Any] | None) -> str:
    if kind == "product" and snap and snap.get("slug"):
        return str(snap["slug"])
    return key


def _effective_visible(db: Session, kind: str, key: str, pub: Publication | None) -> bool:
    if pub is None or not pub.visible:
        return False
    if kind == "product":
        return bool(
            db.scalar(select(Product.code).where(Product.code == key, public_product_filter()))
        )
    return True


def _revision_summary(item: ContentItem, rev: ContentRevision) -> RevisionSummaryOut:
    return RevisionSummaryOut(
        id=rev.id,
        entity_type=item.kind,  # type: ignore[arg-type]
        entity_key=item.key,
        revision_no=rev.revision_no,
        base_version=rev.base_version,
        restored_from=rev.restored_from,
        status=rev.status,  # type: ignore[arg-type]
        schema_version=1,
        data_hash=rev.data_hash,
        created_by=rev.created_by,
        updated_by=rev.updated_by,
        created_at=_utc(rev.created_at) or datetime.now(UTC),
        updated_at=_utc(rev.updated_at) or datetime.now(UTC),
        submitted_at=_utc(rev.submitted_at),
        reviewed_by=rev.reviewed_by,
        reviewed_at=_utc(rev.reviewed_at),
        review_note=rev.review_note,
    )


def _revision_out(db: Session, item: ContentItem, rev: ContentRevision) -> RevisionOut:
    try:
        snap = load_snapshot(db, rev, item.key)
    except ValueError as exc:
        raise AdminError(503, "integrity_error", str(exc)) from exc
    return RevisionOut(**_revision_summary(item, rev).model_dump(), data=snap)


def _validate_references(
    db: Session, kind: str, snap: dict[str, Any], *, require_published: bool
) -> None:
    def check(model, column, keys, visible):
        keys = set(keys)
        if not keys:
            return
        rows = dict(
            db.execute(select(column, visible).select_from(model).where(column.in_(keys))).all()
        )
        if rows.keys() != keys:
            raise AdminError(422, "validation_error", f"Missing {model.__tablename__} reference")
        if require_published and not all(rows.values()):
            raise AdminError(409, "reference_hidden", f"Hidden {model.__tablename__} reference")

    if kind == "product":
        check(Company, Company.code, [snap["company_code"]], Company.published)
        check(Category, Category.slug, [snap["category_slug"]], Category.published)
        check(Brand, Brand.name, [snap["brand"]], Brand.published)
        check(Ecatalogue, Ecatalogue.slug, snap["ecatalogues"], Ecatalogue.published)
    elif kind == "recipe":
        check(
            Product,
            Product.code,
            [i["product_code"] for i in snap["ingredients"] if i.get("product_code")],
            public_product_filter(),
        )
    elif kind == "ecatalogue":
        check(Product, Product.slug, snap.get("related_product_slugs", []), public_product_filter())
    elif kind == "solution":
        blocks = snap.get("sections", [])
        check(
            Product,
            Product.slug,
            [slug for b in blocks for slug in b.get("productSlugs", [])],
            public_product_filter(),
        )
        check(
            Solution,
            Solution.segment,
            [slug for b in blocks for slug in b.get("relatedSegments", [])],
            Solution.published,
        )
    elif kind == "article":
        check(Product, Product.slug, snap["product_slugs"], public_product_filter())
        check(Recipe, Recipe.slug, snap["recipe_slugs"], Recipe.published)
        hub_slug = snap.get("hub_slug")
        topic_slug = snap.get("topic_slug")
        if hub_slug:
            hub = db.get(KnowledgeHub, hub_slug)
            if hub is None:
                raise AdminError(
                    422,
                    "validation_error",
                    f"Knowledge hub '{hub_slug}' không tồn tại",
                    fields=[{"path": "data.hub_slug", "code": "not_found"}],
                )
            if require_published and hub.published is False:
                raise AdminError(409, "reference_hidden", f"Knowledge hub '{hub_slug}' đang bị ẩn")
            if topic_slug and db.get(HubTopic, (hub_slug, topic_slug)) is None:
                # Tự đồng bộ HubTopic nếu hub đã có topic trong JSON nhưng chưa backfill bảng hub_topics
                match = next(
                    (
                        (pos, t)
                        for pos, t in enumerate(hub.topics or [])
                        if isinstance(t, dict) and t.get("slug") == topic_slug
                    ),
                    None,
                )
                if match is not None:
                    pos, topic = match
                    db.add(
                        HubTopic(
                            hub_slug=hub_slug,
                            slug=topic_slug,
                            name=str(topic.get("name") or topic_slug),
                            pos=pos,
                            published=True,
                        )
                    )
                    db.flush()
                else:
                    raise AdminError(
                        422,
                        "validation_error",
                        f"Chủ đề '{topic_slug}' không thuộc hub '{hub_slug}'",
                        fields=[{"path": "data.topic_slug", "code": "not_found"}],
                    )


def _article_body_text(blocks: list) -> str:
    parts: list[str] = []
    for block in blocks:
        if len(block) == 2:
            parts.extend(block[1] if isinstance(block[1], list) else [block[1]])
    return " ".join(str(p) for p in parts)


def _apply_live_projection(
    db: Session, *, kind: str, key: str, version: int, snap: dict[str, Any]
) -> str:
    """Đồng bộ snapshot đã duyệt vào bảng đọc công khai trong cùng transaction publish."""
    now = datetime.now(UTC)
    seo_fields = {
        "kind": kind,
        "canonical_url": snap.get("canonical_url"),
        "og_title": snap.get("og_title"),
        "og_description": snap.get("og_description"),
        "version": version,
        "seo_title": snap["seo_title"],
        "meta_description": snap["meta_description"],
        "social_image_url": snap["social_image_url"],
        "author_name": snap["author_name"],
        "source_note": snap["source_note"],
        "noindex": snap["noindex"],
        "published": True,
        "updated_at": now,
    }
    if kind in ("company", "brand"):
        model, field = _ENTITY_MODELS[kind]
        row = db.scalar(select(model).where(getattr(model, field) == key))
        if kind == "brand" and row and row.name != snap["name"]:
            raise AdminError(409, "conflict", "Brand name is a stable product reference")
        row = row or model(**{field: key})
        for k, v in (snap | seo_fields).items():
            setattr(row, k, v)
        db.add(row)
        return key
    if kind == "product":
        other = db.scalar(select(Product).where(Product.slug == snap["slug"], Product.code != key))
        if other is not None:
            raise AdminError(409, "already_exists", "Slug sản phẩm đã thuộc mã khác")
        cat = db.get(Category, snap["category_slug"])
        search = normalize(
            f"{snap['name']} {snap['brand']} {cat.name if cat else ''} {snap['origin'] or ''} {key}"
        )[:4000]
        row = db.get(Product, key) or Product(code=key)
        redirect = db.get(ProductRedirect, snap["slug"])
        if redirect and redirect.code != key:
            raise AdminError(409, "conflict", "Reserved slug")
        if redirect:
            db.delete(redirect)
        if row.slug and row.slug != snap["slug"]:
            db.merge(ProductRedirect(slug=row.slug, code=key))

        for field in (
            "slug",
            "gtin",
            "name",
            "brand",
            "company_code",
            "category_slug",
            "unit",
            "pack_size",
            "origin",
            "shelf_life",
            "purchase_url",
            "image",
            "ecatalogues",
        ):
            setattr(row, field, snap[field])
        for k, v in (seo_fields | {"search_text": search}).items():
            setattr(row, k, v)
        db.add(row)
        return snap["slug"]

    if kind == "category":
        search = normalize(f"{snap['name']} {snap['description'] or ''}")[:4000]
        row = db.get(Category, key) or Category(slug=key)
        for field in ("name", "description", "group_name", "brands_summary", "uses", "sort_order"):
            setattr(row, field, snap[field])
        for k, v in (seo_fields | {"search_text": search}).items():
            setattr(row, k, v)
        db.add(row)
        return key

    if kind == "recipe":
        codes = [i["product_code"] for i in snap["ingredients"] if i.get("product_code")]
        slug_by_code = {
            p.code: p.slug for p in db.scalars(select(Product).where(Product.code.in_(codes)))
        }
        ingredients = [
            i | {"product_slug": slug_by_code.get(i["product_code"])} for i in snap["ingredients"]
        ]
        search = normalize(
            " ".join(
                [
                    snap["title"],
                    snap["lead"] or "",
                    snap["cuisine"] or "",
                    *[i["name"] for i in snap["ingredients"]],
                ]
            )
        )[:4000]
        row = db.get(Recipe, key) or Recipe(slug=key)
        for field in (
            "title",
            "cuisine",
            "dish_type",
            "station",
            "segments",
            "time_minutes",
            "level",
            "servings",
            "image_url",
            "lead",
            "steps",
            "tips",
        ):
            setattr(row, field, snap[field])
        row.ingredients = ingredients
        for k, v in (seo_fields | {"search_text": search}).items():
            setattr(row, k, v)
        db.add(row)
        return key

    if kind == "article":
        search = normalize(f"{snap['title']} {_article_body_text(snap['body'])}")[:4000]
        row = db.get(Article, key) or Article(slug=key)
        for field in (
            "title",
            "summary",
            "image_url",
            "read_minutes",
            "body",
            "product_slugs",
            "recipe_slugs",
            "hub_slug",
            "topic_slug",
        ):
            setattr(row, field, snap[field])
        row.article_kind = snap.get("article_kind", "culinary")
        row.source_name = snap.get("source_name")
        row.source_url = snap.get("source_url")
        row.editorial_note = snap.get("editorial_note")
        row.key_points = snap.get("key_points", [])
        row.takeaway = snap.get("takeaway")
        row.home_slot = snap.get("home_slot")
        for k, v in (seo_fields | {"search_text": search}).items():
            setattr(row, k, v)
        db.add(row)
        return key

    if kind == "ecatalogue":
        search = normalize(f"{snap['name']} {snap['tagline'] or ''}")[:4000]
        row = db.get(Ecatalogue, key) or Ecatalogue(slug=key)
        row.pages = snap.get("pages", [])
        row.thumbnail_url = snap.get("thumbnail_url")
        row.pdf_url = snap.get("pdf_url")
        row.related_product_slugs = snap.get("related_product_slugs", [])
        for field in ("name", "segment_label", "tagline", "audience", "benefits"):
            setattr(row, field, snap[field])
        for k, v in (seo_fields | {"search_text": search}).items():
            setattr(row, k, v)
        db.add(row)
        return key

    search = normalize(f"{snap['name']} {snap['tagline'] or ''}")[:4000]
    row = db.get(Solution, key) or Solution(segment=key)
    row.sections = snap.get("sections", [])
    for field in (
        "name",
        "ecatalogue_brand",
        "tagline",
        "image_url",
        "pains",
        "challenges",
        "tool",
    ):
        setattr(row, field, snap[field])
    for k, v in (seo_fields | {"search_text": search}).items():
        setattr(row, k, v)
    db.add(row)
    return key


def _build_admin_summary(
    db: Session, item: ContentItem
) -> tuple[AdminSummaryOut, dict[str, Any] | None, UUID | None, EventStateOut | None]:
    revs = list(
        db.scalars(
            select(ContentRevision)
            .where(ContentRevision.item_id == item.id)
            .order_by(ContentRevision.revision_no.desc())
        )
    )
    pub = _latest_publication(db, item.id)
    live_snap: dict[str, Any] | None = None
    current_rev_id: UUID | None = None
    if pub is not None:
        current_rev_id = pub.revision_id
        pub_rev = db.get(ContentRevision, pub.revision_id)
        if pub_rev is not None:
            live_snap = load_snapshot(db, pub_rev, item.key)
    latest_snap = live_snap
    if latest_snap is None and revs:
        latest_snap = load_snapshot(db, revs[0], item.key)

    event_state = _event_state(db, pub)
    timestamps = [_utc(item.created_at) or datetime.now(UTC)]
    if revs:
        timestamps.append(_utc(revs[0].updated_at) or datetime.now(UTC))
    if pub is not None:
        timestamps.append(_utc(pub.occurred_at) or datetime.now(UTC))

    summary = AdminSummaryOut(
        entity_type=item.kind,  # type: ignore[arg-type]
        entity_key=item.key,
        slug=_slug_from_snapshot(item.kind, item.key, live_snap) if pub is not None else None,
        published=bool(pub.visible) if pub is not None else False,
        effective_visible=_effective_visible(db, item.kind, item.key, pub),
        version=pub.version if pub is not None else None,
        open_draft_count=sum(1 for r in revs if r.status == "draft"),
        submitted_count=sum(1 for r in revs if r.status == "submitted"),
        title_or_name=_title_from_snapshot(item.kind, latest_snap or {}, item.key),
        updated_at=max(timestamps),
        last_event_status=event_state.status if event_state else None,
    )
    return summary, live_snap, current_rev_id, event_state


def list_admin_content(
    db: Session,
    *,
    kind: str,
    q: str | None = None,
    published: bool | None = None,
    status_filter: str | None = None,
    category: str | None = None,
    limit: int = 24,
    offset: int = 0,
) -> AdminEntryPageOut:
    if kind not in SNAPSHOT_MODELS:
        raise AdminError(422, "validation_error", "Loại nội dung không hợp lệ")
    if category is not None and kind != "product":
        raise AdminError(
            422,
            "validation_error",
            "Tham số category chỉ dùng cho type=product",
            fields=[{"path": "category", "code": "invalid_parameter"}],
        )

    stmt = (
        select(ContentItem)
        .where(
            ContentItem.kind == kind,
            select(ContentRevision.id)
            .where(ContentRevision.item_id == ContentItem.id)
            .correlate(ContentItem)
            .exists(),
        )
        .order_by(ContentItem.key.asc())
    )
    if status_filter is not None:
        stmt = stmt.where(
            select(ContentRevision.id)
            .where(
                ContentRevision.item_id == ContentItem.id,
                ContentRevision.status == status_filter,
            )
            .correlate(ContentItem)
            .exists()
        )

    latest = (
        select(Publication.item_id, func.max(Publication.version).label("version"))
        .group_by(Publication.item_id)
        .subquery()
    )
    counts = (
        select(
            ContentRevision.item_id,
            func.count().filter(ContentRevision.status == "draft").label("drafts"),
            func.count().filter(ContentRevision.status == "submitted").label("submitted"),
        )
        .group_by(ContentRevision.item_id)
        .subquery()
    )
    is_live = func.coalesce(Publication.visible, False)
    stmt = (
        stmt.join(counts, counts.c.item_id == ContentItem.id)
        .outerjoin(latest, latest.c.item_id == ContentItem.id)
        .outerjoin(
            Publication,
            (Publication.item_id == ContentItem.id) & (Publication.version == latest.c.version),
        )
        .outerjoin(
            OutboxEvent,
            (OutboxEvent.item_id == ContentItem.id) & (OutboxEvent.version == latest.c.version),
        )
        .join(
            ContentRevision,
            (ContentRevision.item_id == ContentItem.id)
            & (ContentRevision.revision_no == ContentItem.next_no - 1),
        )
    )
    if published is not None:
        stmt = stmt.where(is_live == published)
    model, pk = _ENTITY_MODELS[kind]
    title = model.title if kind in ("article", "recipe") else model.name
    stmt = stmt.outerjoin(model, getattr(model, pk) == ContentItem.key)
    if category:
        stmt = stmt.where(Product.category_slug == category)
    slug = Product.slug if kind == "product" else ContentItem.key
    visibility = public_product_filter() if kind == "product" else is_live
    stmt = stmt.add_columns(
        Publication,
        OutboxEvent,
        counts.c.drafts,
        counts.c.submitted,
        ContentRevision.updated_at,
        ContentRevision.data["title" if kind in ("article", "recipe") else "name"].as_string(),
        title,
        slug,
        visibility,
    )
    query_norm = normalize(q or "")
    if not query_norm:
        total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
        stmt = stmt.limit(limit).offset(offset)
    matched = []
    for (
        item,
        pub,
        event,
        drafts,
        submitted,
        updated,
        draft_title,
        live_title,
        slug,
        visible,
    ) in db.execute(stmt):
        name = live_title if pub else draft_title
        if query_norm and query_norm not in normalize(f"{item.key} {name} {slug or ''}"):
            continue
        matched.append(
            AdminSummaryOut(
                entity_type=kind,
                entity_key=item.key,
                slug=slug if pub else None,
                published=bool(pub and pub.visible),
                effective_visible=bool(pub and pub.visible and visible),
                version=pub.version if pub else None,
                open_draft_count=drafts,
                submitted_count=submitted,
                title_or_name=name or item.key,
                updated_at=max(_utc(updated), _utc(pub.occurred_at)) if pub else _utc(updated),
                last_event_status=_delivery_status(event) if event else None,
            )
        )
    if not query_norm:
        return AdminEntryPageOut(items=matched, total=total)
    total = len(matched)
    return AdminEntryPageOut(items=matched[offset : offset + limit], total=total)


def get_admin_content(db: Session, *, kind: str, key: str) -> AdminEntryOut:
    validate_key(kind, key)
    item = db.scalar(select(ContentItem).where(ContentItem.kind == kind, ContentItem.key == key))
    if item is None:
        raise AdminError(404, "not_found", "Không tìm thấy nội dung")
    summary, live_snap, current_rev_id, last_event = _build_admin_summary(db, item)
    return AdminEntryOut(
        **summary.model_dump(),
        live=live_snap,
        current_revision_id=current_rev_id,
        last_event=last_event,
    )


def list_revisions(
    db: Session,
    *,
    kind: str,
    key: str,
    status_filter: str | None = None,
    before: int | None = None,
    limit: int = 24,
) -> RevisionPageOut:
    validate_key(kind, key)
    item = db.scalar(select(ContentItem).where(ContentItem.kind == kind, ContentItem.key == key))
    if item is None:
        raise AdminError(404, "not_found", "Không tìm thấy nội dung")
    stmt = select(ContentRevision).where(ContentRevision.item_id == item.id)
    if status_filter is not None:
        stmt = stmt.where(ContentRevision.status == status_filter)
    if before is not None:
        stmt = stmt.where(ContentRevision.revision_no < before)
    rows = list(db.scalars(stmt.order_by(ContentRevision.revision_no.desc()).limit(limit + 1)))
    has_more = len(rows) > limit
    page = rows[:limit]
    return RevisionPageOut(
        items=[_revision_summary(item, r) for r in page],
        next_before=page[-1].revision_no if has_more and page else None,
    )


def get_revision(db: Session, *, revision_id: UUID) -> RevisionOut:
    rev = db.get(ContentRevision, revision_id)
    if rev is None:
        raise AdminError(404, "not_found", "Không tìm thấy bản nháp")
    item = db.get(ContentItem, rev.item_id)
    if item is None or item.kind not in SNAPSHOT_MODELS:
        raise AdminError(404, "not_found", "Không tìm thấy nội dung")
    return _revision_out(db, item, rev)


def studio_snapshot(db, kind, key, raw):
    model, pk = _ENTITY_MODELS[kind]
    row = db.scalar(select(model).where(getattr(model, pk) == key))
    fields = SNAPSHOT_MODELS[kind].model_fields
    base = {name: getattr(row, name, None) for name in fields if hasattr(model, name)}
    if row is None:
        for name in (
            "uses",
            "steps",
            "segments",
            "tips",
            "audience",
            "benefits",
            "challenges",
            "pains",
            "product_slugs",
            "recipe_slugs",
            "key_points",
            "sections",
            "pages",
            "related_product_slugs",
            "ecatalogues",
        ):
            if name in fields:
                base[name] = []
        base["noindex"] = False
    if kind in ("article", "category"):
        base["sort_order"] = getattr(row, "sort_order", 0)
    if kind == "recipe":
        base["ingredients"] = [
            {k: v for k, v in i.items() if k != "product_slug"}
            for i in (base.get("ingredients") or [])
        ]
    data = raw.copy()
    if data.pop(pk, key) != key:
        raise ValueError("key mismatch")
    if "kind" in data and kind == "article":
        data["article_kind"] = data.pop("kind")
    if kind == "company" and not base.get("name"):
        base["name"] = data.get("full_name")
    seo = data.pop("seo", {})
    if not isinstance(seo, dict) or set(seo) - {
        "seo_title",
        "meta_description",
        "canonical_url",
        "og_title",
        "og_description",
        "social_image_url",
        "noindex",
    }:
        raise ValueError("Invalid SEO")
    return base | data | seo


def create_revision(
    db: Session,
    *,
    user: User,
    kind: str,
    key: str,
    payload: CreateRevisionIn,
    idempotency_key: UUID,
    correlation_id: str,
) -> tuple[int, dict[str, Any]]:
    validate_key(kind, key)
    req_hash = _request_hash("createRevision", f"{kind}:{key}", payload.model_dump(mode="json"))
    cached = _check_receipt(db, user.id, idempotency_key, "createRevision", req_hash)
    if cached is not None:
        return cached

    item = db.scalar(
        select(ContentItem)
        .where(ContentItem.kind == kind, ContentItem.key == key)
        .with_for_update()
    )
    current_pub = _latest_publication(db, item.id) if item else None
    current_version = current_pub.version if current_pub else None
    if payload.expected_version is not None:
        if payload.expected_version != (current_version or 0):
            raise AdminError(409, "stale_version", "Stale version")
        payload.base_version = current_version
    if "base_version" not in payload.model_fields_set:
        payload.base_version = current_version
    if payload.base_version != current_version:
        raise AdminError(
            409,
            "stale_version",
            "Phiên bản nền không khớp bản công bố hiện tại",
            current_version=current_version,
            has_current_version=True,
        )

    if item is None:
        item = ContentItem(kind=kind, key=key, next_no=1)
        db.add(item)
        db.flush()

    rev_no = item.next_no
    item.next_no = rev_no + 1
    now = datetime.now(UTC)
    rev = ContentRevision(
        item_id=item.id,
        kind=kind,
        revision_no=rev_no,
        base_version=payload.base_version,
        review_note=payload.note,
        status="draft",
        schema_version=1,
        data={},
        data_hash="",
        created_by=user.id,
        updated_by=user.id,
        created_at=now,
        updated_at=now,
    )
    try:
        data = payload.data
        if (
            "slug" in data
            and kind != "product"
            or "segment" in data
            or "seo" in data
            or kind == "company"
        ):
            data = studio_snapshot(db, kind, key, data)
        _validate_references(
            db,
            kind,
            SNAPSHOT_MODELS[kind].model_validate(data).model_dump(),
            require_published=False,
        )
        store_snapshot(db, rev, key, data)
        snap = load_snapshot(db, rev, key)
        track_media(db, rev, snap, False)
    except ValidationError as exc:
        db.rollback()
        fields = [
            {"path": ".".join(str(p) for p in err["loc"]), "code": str(err["type"])}
            for err in exc.errors()
        ]
        raise AdminError(
            422, "validation_error", "Dữ liệu snapshot không hợp lệ", fields=fields
        ) from exc
    except (ValueError, IntegrityError) as exc:
        db.rollback()
        raise AdminError(422, "validation_error", "Invalid revision or reference") from exc

    result = _revision_out(db, item, rev).model_dump(mode="json")
    result.update(
        revision_id=str(rev.id),
        version=rev.base_version or 0,
        content=result["data"],
        slug=item.key,
    )
    _audit(
        db,
        actor_id=user.id,
        action="revision.create",
        item_id=item.id,
        revision_id=rev.id,
        outcome="success",
        correlation_id=correlation_id,
        details={"revision_no": rev.revision_no, "data_hash": rev.data_hash},
    )
    _save_receipt(
        db,
        actor_id=user.id,
        request_id=idempotency_key,
        item_id=item.id,
        operation="createRevision",
        req_hash=req_hash,
        http_status=201,
        result=result,
    )
    db.commit()
    return 201, result


def update_revision(
    db: Session,
    *,
    user: User,
    revision_id: UUID,
    payload: UpdateRevisionIn,
    idempotency_key: UUID,
    correlation_id: str,
) -> tuple[int, dict[str, Any]]:
    req_hash = _request_hash("updateRevision", str(revision_id), payload.model_dump(mode="json"))
    cached = _check_receipt(db, user.id, idempotency_key, "updateRevision", req_hash)
    if cached is not None:
        return cached

    rev = db.get(ContentRevision, revision_id, with_for_update=True)
    if rev is None:
        raise AdminError(404, "not_found", "Không tìm thấy bản nháp")
    item = db.get(ContentItem, rev.item_id)
    if item is None or item.kind not in SNAPSHOT_MODELS:
        raise AdminError(404, "not_found", "Unknown content revision")

    if rev.status != "draft":
        raise AdminError(409, "invalid_transition", "Chỉ sửa được bản ghi ở trạng thái draft")
    if rev.data_hash != payload.expected_hash:
        raise AdminError(409, "hash_mismatch", "Hash bản nháp đã thay đổi, vui lòng tải lại")

    if rev.created_by and rev.created_by != user.id and user.role != "admin":
        raise AdminError(403, "forbidden", "Not the draft owner")
    rev.updated_by = user.id
    rev.updated_at = datetime.now(UTC)
    try:
        store_snapshot(db, rev, item.key, payload.data)
        snap = load_snapshot(db, rev, item.key)
        _validate_references(db, item.kind, snap, require_published=False)
        track_media(db, rev, snap, False)
    except ValidationError as exc:
        db.rollback()
        fields = [
            {"path": ".".join(str(p) for p in err["loc"]), "code": str(err["type"])}
            for err in exc.errors()
        ]
        raise AdminError(
            422, "validation_error", "Dữ liệu snapshot không hợp lệ", fields=fields
        ) from exc
    except (ValueError, IntegrityError) as exc:
        db.rollback()
        raise AdminError(422, "validation_error", "Invalid revision or reference") from exc

    result = _revision_out(db, item, rev).model_dump(mode="json")
    result.update(
        revision_id=str(rev.id),
        version=rev.base_version or 0,
        content=result["data"],
        slug=item.key,
    )
    _audit(
        db,
        actor_id=user.id,
        action="revision.update",
        item_id=item.id,
        revision_id=rev.id,
        outcome="success",
        correlation_id=correlation_id,
        details={"data_hash": rev.data_hash},
    )
    _save_receipt(
        db,
        actor_id=user.id,
        request_id=idempotency_key,
        item_id=item.id,
        operation="updateRevision",
        req_hash=req_hash,
        http_status=200,
        result=result,
    )
    db.commit()
    return 200, result


def submit_revision(
    db: Session,
    *,
    user: User,
    revision_id: UUID,
    payload: SubmitRevisionIn,
    idempotency_key: UUID,
    correlation_id: str,
) -> tuple[int, dict[str, Any]]:
    req_hash = _request_hash("submitRevision", str(revision_id), payload.model_dump(mode="json"))
    cached = _check_receipt(db, user.id, idempotency_key, "submitRevision", req_hash)
    if cached is not None:
        return cached

    rev = db.get(ContentRevision, revision_id, with_for_update=True)
    if rev is None:
        raise AdminError(404, "not_found", "Không tìm thấy bản nháp")
    item = db.get(ContentItem, rev.item_id)
    if item is None or item.kind not in SNAPSHOT_MODELS:
        raise AdminError(404, "not_found", "Unknown content revision")

    if rev.status != "draft":
        raise AdminError(409, "invalid_transition", "Chỉ nộp duyệt được bản ở trạng thái draft")
    if rev.data_hash != payload.data_hash:
        raise AdminError(409, "hash_mismatch", "Hash bản nháp không khớp")

    snap = load_snapshot(db, rev, item.key)
    _validate_references(db, item.kind, snap, require_published=True)

    now = datetime.now(UTC)
    rev.status = "submitted"
    rev.submitted_at = now
    rev.updated_at = now
    db.flush()

    result = _revision_out(db, item, rev).model_dump(mode="json")
    result.update(
        revision_id=str(rev.id),
        version=rev.base_version or 0,
        content=result["data"],
        slug=item.key,
    )
    _audit(
        db,
        actor_id=user.id,
        action="revision.submit",
        item_id=item.id,
        revision_id=rev.id,
        outcome="success",
        correlation_id=correlation_id,
    )
    _save_receipt(
        db,
        actor_id=user.id,
        request_id=idempotency_key,
        item_id=item.id,
        operation="submitRevision",
        req_hash=req_hash,
        http_status=200,
        result=result,
    )
    db.commit()
    return 200, result


def review_revision(
    db: Session,
    *,
    user: User,
    revision_id: UUID,
    payload: ReviewRevisionIn,
    idempotency_key: UUID,
    correlation_id: str,
) -> tuple[int, dict[str, Any]]:
    req_hash = _request_hash("reviewRevision", str(revision_id), payload.model_dump(mode="json"))
    cached = _check_receipt(db, user.id, idempotency_key, "reviewRevision", req_hash)
    if cached is not None:
        return cached

    rev = db.get(ContentRevision, revision_id, with_for_update=True)
    if rev is None:
        raise AdminError(404, "not_found", "Không tìm thấy bản nháp")
    item = db.get(ContentItem, rev.item_id)
    if item is None or item.kind not in SNAPSHOT_MODELS:
        raise AdminError(404, "not_found", "Unknown content revision")

    if rev.status != "submitted":
        raise AdminError(409, "invalid_transition", "Chỉ duyệt được bản ở trạng thái submitted")
    if user.id in (rev.created_by, rev.updated_by):
        raise AdminError(403, "forbidden", "Không được tự duyệt bản nháp do chính mình tạo")
    if rev.data_hash != payload.data_hash:
        raise AdminError(409, "hash_mismatch", "Hash bản nháp không khớp")

    if payload.decision == "approve":
        snap = load_snapshot(db, rev, item.key)
        _validate_references(db, item.kind, snap, require_published=True)

    now = datetime.now(UTC)
    rev.status = "approved" if payload.decision == "approve" else "rejected"
    rev.reviewed_by = user.id
    rev.reviewed_at = now
    rev.review_note = payload.note
    rev.updated_by = user.id
    rev.updated_at = now
    db.flush()

    result = _revision_out(db, item, rev).model_dump(mode="json")
    result.update(
        revision_id=str(rev.id),
        version=rev.base_version or 0,
        content=result["data"],
        slug=item.key,
    )
    _audit(
        db,
        actor_id=user.id,
        action=f"revision.{payload.decision}",
        item_id=item.id,
        revision_id=rev.id,
        outcome="success",
        correlation_id=correlation_id,
        details={"note": payload.note},
    )
    _save_receipt(
        db,
        actor_id=user.id,
        request_id=idempotency_key,
        item_id=item.id,
        operation="reviewRevision",
        req_hash=req_hash,
        http_status=200,
        result=result,
    )
    db.commit()
    return 200, result


def publish_content(
    db: Session,
    *,
    user: User,
    kind: str,
    key: str,
    payload: PublishContentIn,
    idempotency_key: UUID,
    correlation_id: str,
) -> tuple[int, dict[str, Any]]:
    validate_key(kind, key)
    req_hash = _request_hash("publishContent", f"{kind}:{key}", payload.model_dump(mode="json"))
    cached = _check_receipt(db, user.id, idempotency_key, "publishContent", req_hash)
    if cached is not None:
        return cached

    item = db.scalar(
        select(ContentItem)
        .where(ContentItem.kind == kind, ContentItem.key == key)
        .with_for_update()
    )
    if item is None:
        raise AdminError(404, "not_found", "Không tìm thấy nội dung")
    rev = db.get(ContentRevision, payload.revision_id, with_for_update=True)
    if rev is None or rev.item_id != item.id:
        raise AdminError(404, "not_found", "Không tìm thấy bản nháp thuộc nội dung này")

    current_pub = _latest_publication(db, item.id)
    current_version = current_pub.version if current_pub else None

    if (payload.expected_version or None) != current_version:
        raise AdminError(
            409,
            "stale_version",
            "Phiên bản hiện tại đã thay đổi",
            current_version=current_version,
            has_current_version=True,
        )

    if payload.action == "rollback":
        prior = db.scalar(
            select(Publication)
            .where(
                Publication.item_id == item.id,
                Publication.revision_id == rev.id,
                Publication.visible.is_(True),
            )
            .limit(1)
        )
        if not prior:
            raise AdminError(409, "invalid_transition", "Revision was never published")
    elif payload.action == "publish":
        if rev.status != "approved":
            raise AdminError(409, "invalid_transition", "Chỉ phát hành được bản đã được duyệt")
        if rev.base_version != current_version:
            raise AdminError(
                409,
                "stale_revision",
                "Bản nháp dựa trên phiên bản cũ hơn bản công bố hiện tại",
                current_version=current_version,
                has_current_version=True,
            )
    else:  # republish
        if current_pub is None or current_pub.visible:
            raise AdminError(409, "invalid_transition", "Chỉ tái công bố được nội dung đang bị gỡ")
        if rev.status not in ("approved", "baseline"):
            raise AdminError(
                409, "invalid_transition", "Bản tái công bố phải ở trạng thái đã duyệt"
            )

    snap = load_snapshot(db, rev, item.key)
    _validate_references(db, kind, snap, require_published=True)
    track_media(db, rev, snap, True)

    next_version = (current_version or 0) + 1
    now = datetime.now(UTC)
    old_slug = (
        db.scalar(select(Product.slug).where(Product.code == key)) if kind == "product" else None
    )
    slug = _apply_live_projection(db, kind=kind, key=key, version=next_version, snap=snap)

    pub = Publication(
        item_id=item.id,
        version=next_version,
        kind=kind,
        key=key,
        revision_id=rev.id,
        visible=True,
        action="republish" if payload.action == "rollback" else payload.action,
        actor_id=user.id,
        occurred_at=now,
    )
    db.add(pub)
    db.flush()

    event_id = enqueue(db, pub, slug, correlation_id, old_slug)
    result = PublishResultOut(
        entity_type=kind,  # type: ignore[arg-type]
        entity_key=key,
        slug=slug,
        revision_id=rev.id,
        version=next_version,
        published=True,
        action="republish" if payload.action == "rollback" else payload.action,
        occurred_at=now,
        event_id=event_id,
    ).model_dump(mode="json")

    _audit(
        db,
        actor_id=user.id,
        action=f"content.{payload.action}",
        item_id=item.id,
        revision_id=rev.id,
        outcome="success",
        correlation_id=correlation_id,
        details={"version": next_version, "event_id": str(event_id)},
    )
    _save_receipt(
        db,
        actor_id=user.id,
        request_id=idempotency_key,
        item_id=item.id,
        operation="publishContent",
        req_hash=req_hash,
        http_status=200,
        result=result,
    )
    db.commit()

    return 200, result


def unpublish_content(
    db: Session,
    *,
    user: User,
    kind: str,
    key: str,
    payload: UnpublishContentIn,
    idempotency_key: UUID,
    correlation_id: str,
) -> tuple[int, dict[str, Any]]:
    validate_key(kind, key)
    req_hash = _request_hash("unpublishContent", f"{kind}:{key}", payload.model_dump(mode="json"))
    cached = _check_receipt(db, user.id, idempotency_key, "unpublishContent", req_hash)
    if cached is not None:
        return cached

    item = db.scalar(
        select(ContentItem)
        .where(ContentItem.kind == kind, ContentItem.key == key)
        .with_for_update()
    )
    if item is None:
        raise AdminError(404, "not_found", "Không tìm thấy nội dung")

    current_pub = _latest_publication(db, item.id)
    current_version = current_pub.version if current_pub else None
    if current_pub is None or payload.expected_version != current_version:
        raise AdminError(
            409,
            "stale_version",
            "Phiên bản hiện tại không khớp",
            current_version=current_version,
            has_current_version=True,
        )
    if not current_pub.visible:
        raise AdminError(409, "invalid_transition", "Nội dung đã bị gỡ trước đó")

    next_version = current_pub.version + 1
    now = datetime.now(UTC)
    model_cls, _ = _ENTITY_MODELS[kind]
    live_row = db.scalar(
        select(model_cls).where(getattr(model_cls, _ENTITY_MODELS[kind][1]) == key)
    )
    slug = key
    if live_row is not None:
        live_row.published = False
        live_row.version = next_version
        live_row.updated_at = now
        if kind == "product":
            slug = live_row.slug

    pub = Publication(
        item_id=item.id,
        version=next_version,
        kind=kind,
        key=key,
        revision_id=current_pub.revision_id,
        visible=False,
        action="unpublish",
        actor_id=user.id,
        occurred_at=now,
        reason=payload.reason.strip(),
    )
    db.add(pub)
    db.flush()

    event_id = enqueue(db, pub, slug, correlation_id)
    result = PublishResultOut(
        entity_type=kind,  # type: ignore[arg-type]
        entity_key=key,
        slug=slug,
        revision_id=current_pub.revision_id,
        version=next_version,
        published=False,
        action="unpublish",
        occurred_at=now,
        event_id=event_id,
    ).model_dump(mode="json")

    _audit(
        db,
        actor_id=user.id,
        action="content.unpublish",
        item_id=item.id,
        revision_id=current_pub.revision_id,
        outcome="success",
        correlation_id=correlation_id,
        details={"version": next_version, "reason": payload.reason.strip()},
    )
    _save_receipt(
        db,
        actor_id=user.id,
        request_id=idempotency_key,
        item_id=item.id,
        operation="unpublishContent",
        req_hash=req_hash,
        http_status=200,
        result=result,
    )
    db.commit()

    return 200, result


def restore_revision(
    db: Session,
    *,
    user: User,
    kind: str,
    key: str,
    payload: RestoreRevisionIn,
    idempotency_key: UUID,
    correlation_id: str,
) -> tuple[int, dict[str, Any]]:
    validate_key(kind, key)
    req_hash = _request_hash("restoreRevision", f"{kind}:{key}", payload.model_dump(mode="json"))
    cached = _check_receipt(db, user.id, idempotency_key, "restoreRevision", req_hash)
    if cached is not None:
        return cached

    item = db.scalar(
        select(ContentItem)
        .where(ContentItem.kind == kind, ContentItem.key == key)
        .with_for_update()
    )
    if item is None:
        raise AdminError(404, "not_found", "Không tìm thấy nội dung")

    current_pub = _latest_publication(db, item.id)
    current_version = current_pub.version if current_pub else None
    if current_pub is None or payload.expected_version != current_version:
        raise AdminError(
            409,
            "stale_version",
            "Phiên bản hiện tại không khớp",
            current_version=current_version,
            has_current_version=True,
        )

    source = db.get(ContentRevision, payload.revision_id, with_for_update=True)
    if source is None or source.item_id != item.id:
        raise AdminError(404, "not_found", "Không tìm thấy bản lịch sử cần khôi phục")

    snap = load_snapshot(db, source, item.key)
    rev_no = item.next_no
    item.next_no = rev_no + 1
    now = datetime.now(UTC)
    restored = ContentRevision(
        item_id=item.id,
        kind=kind,
        revision_no=rev_no,
        base_version=current_version,
        restored_from=source.id,
        status="draft",
        schema_version=1,
        data={},
        data_hash="",
        created_by=user.id,
        updated_by=user.id,
        created_at=now,
        updated_at=now,
    )
    store_snapshot(db, restored, item.key, snap)
    track_media(db, restored, snap, False)

    result = _revision_out(db, item, restored).model_dump(mode="json")
    _audit(
        db,
        actor_id=user.id,
        action="revision.restore",
        item_id=item.id,
        revision_id=restored.id,
        outcome="success",
        correlation_id=correlation_id,
        details={"restored_from": str(source.id)},
    )
    _save_receipt(
        db,
        actor_id=user.id,
        request_id=idempotency_key,
        item_id=item.id,
        operation="restoreRevision",
        req_hash=req_hash,
        http_status=201,
        result=result,
    )
    db.commit()
    return 201, result


def count_audit_logs(db: Session) -> int:
    return int(db.scalar(select(func.count()).select_from(AuditLog)) or 0)
