"""Durable publication relay. Redis stores a bounded, public replay window only."""

import hashlib
import hmac
import json
import logging
import time
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import urllib3
from redis.exceptions import RedisError
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core import redis as redis_store
from app.core.config import get_settings
from app.modules.cms.models import CacheVersion
from app.modules.content.revision_models import CacheRevalidation, OutboxEvent, Publication

log = logging.getLogger(__name__)
PUBLIC_EVENT_STREAM = "fudii:stream:public"
http = urllib3.PoolManager(timeout=urllib3.Timeout(connect=1, read=3), retries=False)


def event_type_for(kind: str, published: bool) -> str:
    prefix = "catalog" if kind in ("product", "category", "company", "brand") else "content"
    suffix = "published" if published else "unpublished"
    return f"{prefix}.{kind}.{suffix}"


def tags_for_entity(kind, slug):
    tags = {
        "page": [f"cms:page:{slug}"],
        "site_settings": ["cms:site-settings"],
        "partner_logos": ["cms:partner-logos", "cms:public-stats"],
        "company": ["catalog:companies", "catalog:products"],
        "brand": ["catalog:brands", "catalog:products"],
        "category": ["catalog:categories", "catalog:products", f"catalog:category:{slug}"],
        "product": [
            "catalog:products",
            "catalog:categories",
            "catalog:brands",
            f"catalog:product:{slug}",
        ],
        "solution": ["content:solutions", f"cms:page:solution-{slug}", f"content:solution:{slug}"],
        "recipe": ["content:recipes", "content:articles", f"content:recipe:{slug}"],
        "article": ["content:articles", "content:hubs", f"content:article:{slug}"],
        "ecatalogue": ["content:ecatalogues", "catalog:products", f"content:ecatalogue:{slug}"],
    }[kind]
    if "catalog:products" in tags:
        tags.extend(
            [
                "catalog:brands",
                "catalog:categories",
                "cms:public-stats",
                "content:recipes",
                "content:articles",
                "content:solutions",
                "content:ecatalogues",
            ]
        )
    if kind not in ("partner_logos", "site_settings"):
        tags.append("seo:index-entries")
    return sorted(set(tags))


def enqueue(db, pub, slug, correlation_id=None, old_slug=None):
    tags = tags_for_entity(pub.kind, slug)
    if old_slug and old_slug != slug:
        tags.append(f"catalog:product:{old_slug}")
    if db.get_bind().dialect.name == "postgresql":
        stmt = insert(CacheVersion).values([dict(tag=t, version=1) for t in sorted(set(tags))])
        db.execute(
            stmt.on_conflict_do_update(
                index_elements=["tag"], set_={"version": CacheVersion.version + 1}
            )
        )
    event_id = uuid4()
    db.add(
        OutboxEvent(
            event_id=event_id,
            item_id=pub.item_id,
            version=pub.version,
            event_type=event_type_for(pub.kind, pub.visible),
            payload={"slug": slug, "tags": tags},
            correlation_id=correlation_id,
            created_at=pub.occurred_at,
            next_attempt_at=pub.occurred_at,
        )
    )
    db.flush()
    db.add(
        CacheRevalidation(
            event_id=event_id, created_at=pub.occurred_at, next_attempt_at=pub.occurred_at
        )
    )
    return event_id


def revalidate(ev):
    cfg = get_settings()
    if not cfg.revalidate_url:
        if cfg.environment == "production":
            raise RuntimeError("revalidation disabled")
        return False
    if not cfg.revalidate_hmac_secret:
        raise RuntimeError("authentication required")
    body = json.dumps({"tags": ev.payload["tags"], "version": ev.version}, separators=(",", ":"))
    stamp, nonce = str(int(time.time())), str(uuid4())
    sig = hmac.digest(
        cfg.revalidate_hmac_secret.encode(), f"{stamp}.{nonce}.{body}".encode(), hashlib.sha256
    ).hex()
    res = http.request(
        "POST",
        cfg.revalidate_url,
        body=body.encode(),
        redirect=False,
        headers={
            "content-type": "application/json",
            "x-fudii-timestamp": stamp,
            "x-fudii-nonce": nonce,
            "x-fudii-signature": "sha256=" + sig,
        },
    )
    if res.status != 200 or res.json().get("status") != "revalidated":
        raise RuntimeError("revalidation failed")
    return True


def process_outbox_batch(db: Session, *, limit: int = 10) -> int:
    now = datetime.now(UTC)
    pending = db.execute(
        select(OutboxEvent, Publication, CacheRevalidation)
        .join(
            Publication,
            (Publication.item_id == OutboxEvent.item_id)
            & (Publication.version == OutboxEvent.version),
        )
        .join(CacheRevalidation, CacheRevalidation.event_id == OutboxEvent.event_id)
        .where(
            OutboxEvent.published_at.is_(None),
            OutboxEvent.failed_at.is_(None),
            OutboxEvent.next_attempt_at <= now,
        )
        .order_by(OutboxEvent.created_at, OutboxEvent.event_id)
        .limit(limit)
        .with_for_update(skip_locked=True, of=OutboxEvent)
    ).all()
    # Release SQL locks and connections before external HTTP. A lost worker leaves a timed lease.
    for ev, _, _ in pending:
        ev.next_attempt_at = now + timedelta(seconds=90)
        ev.lease_until = ev.next_attempt_at
    db.commit()
    delivered = 0
    for ev, pub, rv in pending:
        stage = "revalidation"
        success = False
        invalidated = False
        try:
            invalidated = revalidate(ev)
            stage = "redis"
            msg = {
                "id": str(ev.event_id),
                "timestamp": pub.occurred_at.isoformat(),
                "data": json.dumps(
                    dict(
                        type=pub.kind,
                        slug=ev.payload["slug"],
                        version=ev.version,
                        action=pub.action,
                    ),
                    separators=(",", ":"),
                ),
            }
            r = redis_store.redis_client
            seen = f"fudii:sent:{ev.event_id}"
            with r.pipeline() as pipe:
                pipe.watch(seen)
                if not pipe.exists(seen):
                    pipe.multi()
                    pipe.xadd(PUBLIC_EVENT_STREAM, msg, maxlen=1000)
                    pipe.set(seen, "1", ex=86400)
                    pipe.execute()
            success = True
        except (RedisError, urllib3.exceptions.HTTPError, ValueError, RuntimeError, AttributeError):
            log.warning("relay_failed event_id=%s stage=%s", ev.event_id, stage)
        finished = datetime.now(UTC)
        current = db.get(OutboxEvent, ev.event_id, with_for_update=True, populate_existing=True)
        if (
            current.published_at
            or current.lease_until != now + timedelta(seconds=90)
            and db.get_bind().dialect.name == "postgresql"
        ):
            db.rollback()
            continue
        ev.lease_until = None
        ev.attempts += 1
        rv.attempts += 1
        if invalidated:
            rv.published_at = finished
            rv.last_error = None
        if success:
            ev.published_at = finished
            ev.last_error = None
            delivered += 1
        else:
            ev.last_error = stage
            ev.next_attempt_at = finished + timedelta(seconds=min(60, 2 ** min(6, ev.attempts)))
            if not invalidated:
                rv.next_attempt_at = ev.next_attempt_at
                rv.last_error = stage
        db.commit()
    return delivered
