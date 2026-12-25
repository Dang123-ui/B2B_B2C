"""Router cho 12 Admin Content operations và public SSE stream theo A0 §8.3."""

from typing import Any
from uuid import NAMESPACE_URL, UUID, uuid4, uuid5

from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.responses import JSONResponse, StreamingResponse
from redis.asyncio import Redis
from redis.exceptions import RedisError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core import redis as redis_store
from app.core.config import get_settings
from app.core.db import get_db
from app.modules.auth.deps import require_permission
from app.modules.content import admin_service as svc
from app.modules.content.admin_schemas import (
    AdminEntryOut,
    AdminEntryPageOut,
    CreateRevisionIn,
    KindLiteral,
    PublishContentIn,
    PublishResultOut,
    RestoreRevisionIn,
    ReviewRevisionIn,
    RevisionOut,
    RevisionPageOut,
    RevisionStatusLiteral,
    SubmitRevisionIn,
    UnpublishContentIn,
    UpdateRevisionIn,
)
from app.modules.content.relay import PUBLIC_EVENT_STREAM
from app.modules.users.models import User
from app.modules.users.roles import Permission

router = APIRouter(tags=["admin-content"])

_NO_STORE = {"Cache-Control": "private, no-store"}


def _require_publisher(
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    _pub: User = Depends(require_permission(Permission.CONTENT_PUBLISH)),
) -> User:
    return user


def _parse_idempotency(raw: str | None) -> UUID:
    if not raw:
        raise svc.AdminError(400, "invalid_request", "Thiếu header Idempotency-Key (UUID)")
    try:
        return UUID(raw.strip())
    except ValueError as exc:
        if raw.startswith(("publish-", "unpublish-", "rollback-")) and len(raw) <= 240:
            return uuid5(NAMESPACE_URL, raw)
        raise svc.AdminError(
            400, "invalid_request", "Header Idempotency-Key phải là UUID hợp lệ"
        ) from exc


def _error_response(exc: svc.AdminError, request_id: str) -> JSONResponse:
    body: dict[str, Any] = {
        "detail": exc.detail,
        "code": exc.code,
        "request_id": request_id,
    }
    if exc.has_current_version:
        body["current_version"] = exc.current_version
    if exc.fields is not None:
        body["fields"] = exc.fields
    return JSONResponse(body, status_code=exc.status_code, headers=_NO_STORE)


def _json_ok(data: Any, status_code: int = 200) -> JSONResponse:
    content = data.model_dump(mode="json") if hasattr(data, "model_dump") else data
    return JSONResponse(content, status_code=status_code, headers=_NO_STORE)


@router.get(
    "/admin/content/{type}",
    operation_id="listAdminContent",
    response_model=AdminEntryPageOut,
)
def list_admin_content(
    request: Request,
    type: KindLiteral,
    q: str | None = Query(None, min_length=1, max_length=100),
    published: bool | None = None,
    status: RevisionStatusLiteral | None = None,
    category: str | None = Query(None, min_length=1, max_length=60),
    limit: int = Query(24, ge=1, le=100),
    offset: int = Query(0, ge=0, le=10000),
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        page = svc.list_admin_content(
            db,
            kind=type,
            q=q,
            published=published,
            status_filter=status,
            category=category,
            limit=limit,
            offset=offset,
        )
        return _json_ok(page)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.get(
    "/admin/content/{type}/{key}",
    operation_id="getAdminContent",
    response_model=AdminEntryOut,
)
def get_admin_content(
    request: Request,
    type: KindLiteral,
    key: str,
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        return _json_ok(svc.get_admin_content(db, kind=type, key=key))
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.get(
    "/admin/content/{type}/{key}/revisions",
    operation_id="listRevisions",
    response_model=RevisionPageOut,
)
def list_revisions(
    request: Request,
    type: KindLiteral,
    key: str,
    status: RevisionStatusLiteral | None = None,
    before: int | None = Query(None, ge=1),
    limit: int = Query(24, ge=1, le=100),
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        return _json_ok(
            svc.list_revisions(
                db, kind=type, key=key, status_filter=status, before=before, limit=limit
            )
        )
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.post(
    "/admin/content/{type}/{key}/revisions",
    operation_id="createRevision",
    response_model=RevisionOut,
    status_code=201,
)
def create_revision(
    type: KindLiteral,
    key: str,
    payload: CreateRevisionIn,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        idem = _parse_idempotency(idempotency_key) if idempotency_key else uuid4()
        match = request.headers.get("if-match")
        if match is not None:
            version = match.strip('"')
            if (
                not version.isdigit()
                or len(version) > 16
                or (
                    payload.expected_version is not None
                    and int(version) != payload.expected_version
                )
            ):
                raise svc.AdminError(409, "stale_version", "Invalid If-Match")
            payload.expected_version = int(version)
        code, result = svc.create_revision(
            db,
            user=user,
            kind=type,
            key=key,
            payload=payload,
            idempotency_key=idem,
            correlation_id=request_id,
        )
        return _json_ok(result, status_code=code)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.get(
    "/admin/revisions/{id}",
    operation_id="getRevision",
    response_model=RevisionOut,
)
def get_revision(
    request: Request,
    id: UUID,
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        return _json_ok(svc.get_revision(db, revision_id=id))
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.patch(
    "/admin/revisions/{id}",
    operation_id="updateRevision",
    response_model=RevisionOut,
)
def update_revision(
    request: Request,
    id: UUID,
    payload: UpdateRevisionIn,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        idem = _parse_idempotency(idempotency_key)
        code, result = svc.update_revision(
            db,
            user=user,
            revision_id=id,
            payload=payload,
            idempotency_key=idem,
            correlation_id=request_id,
        )
        return _json_ok(result, status_code=code)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.post(
    "/admin/revisions/{id}/submit",
    operation_id="submitRevision",
    response_model=RevisionOut,
)
def submit_revision(
    request: Request,
    id: UUID,
    payload: SubmitRevisionIn,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        idem = _parse_idempotency(idempotency_key)
        code, result = svc.submit_revision(
            db,
            user=user,
            revision_id=id,
            payload=payload,
            idempotency_key=idem,
            correlation_id=request_id,
        )
        return _json_ok(result, status_code=code)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.post(
    "/admin/revisions/{id}/review",
    operation_id="reviewRevision",
    response_model=RevisionOut,
)
def review_revision(
    request: Request,
    id: UUID,
    payload: ReviewRevisionIn,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: User = Depends(_require_publisher),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        idem = _parse_idempotency(idempotency_key)
        code, result = svc.review_revision(
            db,
            user=user,
            revision_id=id,
            payload=payload,
            idempotency_key=idem,
            correlation_id=request_id,
        )
        return _json_ok(result, status_code=code)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.post("/admin/content/{type}/{key}/rollback")
@router.post(
    "/admin/content/{type}/{key}/publish",
    operation_id="publishContent",
    response_model=PublishResultOut,
)
def publish_content(
    type: KindLiteral,
    key: str,
    payload: PublishContentIn,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: User = Depends(_require_publisher),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        idem = _parse_idempotency(idempotency_key)
        if request.url.path.endswith("/rollback"):
            payload.action = "rollback"
        code, result = svc.publish_content(
            db,
            user=user,
            kind=type,
            key=key,
            payload=payload,
            idempotency_key=idem,
            correlation_id=request_id,
        )
        result = result | dict(
            id=key, published_revision_id=result["revision_id"], published_at=result["occurred_at"]
        )
        return _json_ok(result, status_code=code)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.post(
    "/admin/content/{type}/{key}/unpublish",
    operation_id="unpublishContent",
    response_model=PublishResultOut,
)
def unpublish_content(
    request: Request,
    type: KindLiteral,
    key: str,
    payload: UnpublishContentIn,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: User = Depends(_require_publisher),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        idem = _parse_idempotency(idempotency_key)
        code, result = svc.unpublish_content(
            db,
            user=user,
            kind=type,
            key=key,
            payload=payload,
            idempotency_key=idem,
            correlation_id=request_id,
        )
        return _json_ok(result, status_code=code)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.post(
    "/admin/content/{type}/{key}/restore",
    operation_id="restoreRevision",
    response_model=RevisionOut,
    status_code=201,
)
def restore_revision(
    request: Request,
    type: KindLiteral,
    key: str,
    payload: RestoreRevisionIn,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    request_id = request.state.request_id
    try:
        idem = _parse_idempotency(idempotency_key)
        code, result = svc.restore_revision(
            db,
            user=user,
            kind=type,
            key=key,
            payload=payload,
            idempotency_key=idem,
            correlation_id=request_id,
        )
        return _json_ok(result, status_code=code)
    except svc.AdminError as exc:
        return _error_response(exc, request_id)


@router.get(
    "/events/public",
    operation_id="streamPublicEvents",
)
async def stream_public_events(
    request: Request,
    last_event_id: str | None = Header(default=None, alias="Last-Event-ID"),
    once: bool = Query(
        default=False, description="Đóng stream ngay sau khi gửi replay (cho kiểm thử)"
    ),
):
    try:
        rows = await run_in_threadpool(
            redis_store.redis_client.xrevrange, PUBLIC_EVENT_STREAM, count=101
        )
    except RedisError:
        return JSONResponse(
            {"code": "events_unavailable", "detail": "Retry later"},
            503,
            headers={"Retry-After": "5"},
        )
    cursor = rows[0][0] if rows else "0-0"
    start = next((i for i, (_, m) in enumerate(rows) if m["id"] == last_event_id), None)
    reset = bool(last_event_id and start is None) or (start is None and len(rows) > 100)

    def frame(m):
        return f"id: {m['id']}\nevent: content.changed\n: timestamp {m['timestamp']}\ndata: {m['data']}\n\n"

    async def event_stream():
        yield "retry: 5000\n\n"
        if reset:
            yield "event: resync\ndata: {}\n\n"
        for _, message in reversed(rows[: start if start is not None else 100]):
            yield frame(message)
        if once:
            return
        position = cursor
        async with Redis.from_url(
            get_settings().redis_url, decode_responses=True, socket_timeout=20
        ) as listener:
            try:
                while not await request.is_disconnected():
                    batch = await listener.xread(
                        {PUBLIC_EVENT_STREAM: position}, count=100, block=15000
                    )
                    if not batch:
                        yield ": ping\n\n"
                    for _, events in batch:
                        for stream_id, message in events:
                            position = stream_id
                            yield frame(message)
            except RedisError:
                yield "event: resync\ndata: {}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@router.delete("/admin/content/{type}/{key}", status_code=204)
def remove_content(
    request: Request,
    type: KindLiteral,
    key: str,
    user: User = Depends(_require_publisher),
    db: Session = Depends(get_db),
):
    from fastapi import Response

    entry = svc.get_admin_content(db, kind=type, key=key)
    if entry.published:
        svc.unpublish_content(
            db,
            user=user,
            kind=type,
            key=key,
            payload=UnpublishContentIn(expected_version=entry.version, reason="Admin delete"),
            idempotency_key=uuid4(),
            correlation_id=request.state.request_id,
        )
    elif not entry.version:
        raise svc.AdminError(409, "invalid_transition", "Draft requires review or rejection")
    return Response(status_code=204)
