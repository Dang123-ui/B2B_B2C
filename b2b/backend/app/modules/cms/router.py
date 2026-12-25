"""Router cho các endpoint CMS mở rộng (cms-api-contract.md — Nhóm 2, 3, 4)."""

import re
from datetime import UTC, datetime
from uuid import NAMESPACE_URL, UUID, uuid4, uuid5

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core import redis as redis_store
from app.core.db import get_db
from app.core.text import normalize
from app.modules.auth.deps import require_permission
from app.modules.catalog.models import Category, Company, Product
from app.modules.catalog.visibility import public_product_filter
from app.modules.cms.models import (
    CacheVersion,
    CmsPage,
    LeadInquiry,
    MediaAsset,
    PartnerLogo,
    SiteSetting,
)
from app.modules.cms.schemas import (
    AdminPartnerLogoOut,
    CmsPageDraftIn,
    LeadCreateIn,
    LeadOut,
    LeadUpdateIn,
    MediaAssetIn,
    MediaAssetOut,
    PageAction,
    PartnerLogoIn,
    PartnerLogoReorderIn,
    PartnerLogoUpdateIn,
    PublicPartnerLogoOut,
    PublicPartnerLogosOut,
    PublicStatsOut,
    SiteSettingsUpdateIn,
)
from app.modules.cms.workflow import check_version, history, landing, record, settings, studio
from app.modules.content.admin_service import _check_receipt, _request_hash, _save_receipt
from app.modules.content.cache import PublicRoute
from app.modules.content.models import Ecatalogue
from app.modules.content.revision_models import AuditLog, ContentRevision
from app.modules.content.router import get_solution
from app.modules.users.models import User
from app.modules.users.roles import Permission

router = APIRouter(route_class=PublicRoute, tags=["cms"])

_PAGE_SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
_DOMESTIC_ORIGINS = frozenset({"viet nam", "vn", "vietnam"})
_LEAD_RATE_LIMIT = 10
_LEAD_RATE_WINDOW_SEC = 600


def _audit(db: Session, user: User | None, action: str, details: dict) -> None:
    db.add(
        AuditLog(
            actor_id=user.id if user else None,
            action=action,
            item_id=None,
            revision_id=None,
            outcome="success",
            correlation_id=str(uuid4()),
            details=details,
        )
    )


def _partner_public_out(row: PartnerLogo) -> PublicPartnerLogoOut:
    return PublicPartnerLogoOut(
        id=row.id,
        name=row.name,
        imageUrl=row.image_url,
        darkBg=row.dark_bg,
        order=row.sort_order,
    )


def _partner_admin_out(row: PartnerLogo) -> AdminPartnerLogoOut:
    return AdminPartnerLogoOut(
        id=row.id,
        name=row.name,
        version=row.version,
        group=row.logo_group,  # type: ignore[arg-type]
        imageUrl=row.image_url,
        darkBg=row.dark_bg,
        order=row.sort_order,
        rightsApproved=row.rights_approved,
        enabled=row.enabled,
        updatedAt=row.updated_at,
    )


def _media_out(row: MediaAsset) -> MediaAssetOut:
    return MediaAssetOut(
        id=row.id,
        url=row.url,
        alt=row.alt,
        mimeType=row.mime_type,
        width=row.width,
        height=row.height,
        sizeBytes=row.size_bytes,
        rightsApproved=row.rights_approved,
        uploadedBy=row.uploaded_by,
        createdAt=row.created_at,
    )


def _lead_out(row: LeadInquiry) -> LeadOut:
    return LeadOut(
        id=row.id,
        name=row.name,
        phone=row.phone,
        email=row.email,
        companyName=row.company_name,
        businessType=row.business_type,
        message=row.message,
        source=row.source,
        pdpaConsent=row.pdpa_consent,
        status=row.status,
        note=row.note,
        createdAt=row.created_at,
        updatedAt=row.updated_at,
    )


# ---------------------------------------------------------------------------
# Nhóm 2 — Số liệu tổng hợp động (Public)
# ---------------------------------------------------------------------------


@router.get("/public/stats", response_model=PublicStatsOut)
def get_public_stats(db: Session = Depends(get_db)):
    visible = list(db.execute(select(Product.origin, Product.brand).where(public_product_filter())))
    origins_set = {normalize(p.origin) for p in visible if p.origin and p.origin.strip()}
    imported_count = sum(
        1 for p in visible if p.origin and normalize(p.origin) not in _DOMESTIC_ORIGINS
    )
    brands_count = len({p.brand.strip().lower() for p in visible if p.brand and p.brand.strip()})
    categories_count = int(
        db.scalar(select(func.count()).select_from(Category).where(Category.published.is_(True)))
        or 0
    )
    suppliers_count = int(
        db.scalar(select(func.count()).select_from(Company).where(Company.published.is_(True))) or 0
    )
    customers_count = int(
        db.scalar(
            select(func.count())
            .select_from(PartnerLogo)
            .where(
                PartnerLogo.logo_group == "customer",
                PartnerLogo.enabled.is_(True),
                PartnerLogo.rights_approved.is_(True),
            )
        )
        or 0
    )
    chains_count = int(
        db.scalar(
            select(func.count())
            .select_from(PartnerLogo)
            .where(
                PartnerLogo.logo_group == "retail_chain",
                PartnerLogo.enabled.is_(True),
                PartnerLogo.rights_approved.is_(True),
            )
        )
        or 0
    )
    return PublicStatsOut(
        products=len(visible),
        imported=imported_count,
        origins=len(origins_set),
        brands=brands_count,
        categories=categories_count,
        suppliers=suppliers_count,
        customers=customers_count,
        chains=chains_count,
    )


# ---------------------------------------------------------------------------
# Nhóm 3 — Logo khách hàng & Chuỗi bán lẻ (cl37)
# ---------------------------------------------------------------------------


@router.get("/public/partner-logos", response_model=PublicPartnerLogosOut)
def get_public_partner_logos(db: Session = Depends(get_db)):
    rows = list(
        db.scalars(
            select(PartnerLogo)
            .where(PartnerLogo.enabled.is_(True), PartnerLogo.rights_approved.is_(True))
            .order_by(PartnerLogo.sort_order.asc(), PartnerLogo.id.asc())
        )
    )
    return PublicPartnerLogosOut(
        customers=[_partner_public_out(r) for r in rows if r.logo_group == "customer"],
        chains=[_partner_public_out(r) for r in rows if r.logo_group == "retail_chain"],
    )


@router.get("/admin/partner-logos", response_model=list[AdminPartnerLogoOut])
def list_admin_partner_logos(
    group: str | None = Query(None, pattern=r"^(customer|retail_chain)$"),
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    stmt = select(PartnerLogo).order_by(PartnerLogo.logo_group.asc(), PartnerLogo.sort_order.asc())
    if group:
        stmt = stmt.where(PartnerLogo.logo_group == group)
    return [_partner_admin_out(r) for r in db.scalars(stmt)]


@router.post(
    "/admin/partner-logos",
    response_model=AdminPartnerLogoOut,
    status_code=status.HTTP_201_CREATED,
)
def create_partner_logo(
    payload: PartnerLogoIn,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    if payload.rightsApproved and user.role != "admin":
        raise HTTPException(403, "Admin approval required")
    logo_id = (
        payload.id or f"{'cust' if payload.group == 'customer' else 'chain'}-{uuid4().hex[:8]}"
    )
    if db.get(PartnerLogo, logo_id) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "ID logo đối tác đã tồn tại")
    row = PartnerLogo(
        id=logo_id,
        name=payload.name.strip(),
        logo_group=payload.group,
        image_url=payload.imageUrl,
        dark_bg=payload.darkBg,
        sort_order=payload.order,
        rights_approved=payload.rightsApproved,
        enabled=payload.enabled,
    )
    db.add(row)
    _audit(db, user, "partner_logo.create", {"id": logo_id, "group": payload.group})
    db.flush()
    record(
        db,
        "partner_logos",
        logo_id,
        jsonable_encoder(_partner_admin_out(row)),
        user.id,
        action="publish" if row.rights_approved and row.enabled else None,
    )
    db.commit()
    db.refresh(row)

    return _partner_admin_out(row)


@router.put("/admin/partner-logos/{logo_id}", response_model=AdminPartnerLogoOut)
def update_partner_logo(
    logo_id: str,
    payload: PartnerLogoUpdateIn,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    row = db.get(PartnerLogo, logo_id, with_for_update=True)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy logo đối tác")
    if user.role != "admin" and (row.rights_approved or payload.rightsApproved):
        raise HTTPException(403, "Admin approval required")
    was_visible = row.rights_approved and row.enabled
    check_version(row.version, payload.version)
    row.version += 1
    if payload.name is not None:
        row.name = payload.name.strip()
    if payload.group is not None:
        row.logo_group = payload.group
    if payload.imageUrl is not None:
        row.image_url = payload.imageUrl
    if payload.darkBg is not None:
        row.dark_bg = payload.darkBg
    if payload.order is not None:
        row.sort_order = payload.order
    if payload.rightsApproved is not None:
        row.rights_approved = payload.rightsApproved
    if payload.enabled is not None:
        row.enabled = payload.enabled
    row.updated_at = datetime.now(UTC)
    _audit(db, user, "partner_logo.update", {"id": logo_id})
    db.flush()
    record(
        db,
        "partner_logos",
        logo_id,
        jsonable_encoder(_partner_admin_out(row)),
        user.id,
        action="publish"
        if row.rights_approved and row.enabled
        else ("unpublish" if was_visible else None),
    )
    db.commit()
    db.refresh(row)

    return _partner_admin_out(row)


@router.delete("/admin/partner-logos/{logo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_partner_logo(
    logo_id: str,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    row = db.get(PartnerLogo, logo_id, with_for_update=True)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy logo đối tác")
    if user.role != "admin" and row.rights_approved:
        raise HTTPException(403, "Admin approval required")
    db.delete(row)
    _audit(db, user, "partner_logo.delete", {"id": logo_id})
    db.flush()
    record(
        db,
        "partner_logos",
        logo_id,
        {"deleted": True},
        user.id,
        action="unpublish" if row.rights_approved and row.enabled else None,
    )
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.patch("/admin/partner-logos/reorder", response_model=list[AdminPartnerLogoOut])
def reorder_partner_logos(
    payload: PartnerLogoReorderIn,
    user: User = Depends(require_permission(Permission.CONTENT_PUBLISH)),
    db: Session = Depends(get_db),
):
    now = datetime.now(UTC)
    ids = [item.id for item in payload.items]
    found = {
        r.id: r
        for r in db.scalars(
            select(PartnerLogo)
            .where(PartnerLogo.id.in_(ids))
            .order_by(PartnerLogo.id)
            .with_for_update()
        )
    }
    if len(ids) != len(set(ids)):
        raise HTTPException(422, "Trùng logo")
    for item in payload.items:
        row = found.get(item.id)
        if row is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Không tìm thấy logo '{item.id}'")
        row.version += 1
        row.sort_order = item.order
        row.updated_at = now
    _audit(db, user, "partner_logo.reorder", {"count": len(payload.items)})
    db.flush()
    record(db, "partner_logos", "all", {"order": ids}, user.id, action="publish")
    db.commit()

    rows = list(
        db.scalars(
            select(PartnerLogo).order_by(PartnerLogo.logo_group.asc(), PartnerLogo.sort_order.asc())
        )
    )
    return [_partner_admin_out(r) for r in rows]


# ---------------------------------------------------------------------------
# Nhóm 4a — Bố cục trang CMS (Landing Page `home`, ...)
# ---------------------------------------------------------------------------


def _check_page_slug(slug: str) -> str:
    if not _PAGE_SLUG_RE.fullmatch(slug) or len(slug) > 80:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Slug trang không hợp lệ")
    return slug


def _page_admin_out(slug, row, rev=None):
    return dict(
        id=slug,
        slug=slug,
        version=row.edit_version if row else 0,
        revision_id=rev.id if rev else None,
        published_version=row.version if row else None,
        published=bool(row and row.published),
        status="published"
        if row and row.published and row.draft_data == row.published_data
        else "draft",
        draftData=row.draft_data if row else None,
        publishedData=row.published_data if row and row.published else None,
        content=studio(row.draft_data if row else None),
        hasRollback=bool(row and row.previous_published_data),
        updated_at=row.updated_at if row else None,
        updatedAt=row.updated_at if row else None,
    )


@router.get("/public/pages/{slug}")
def get_public_page(slug: str, db: Session = Depends(get_db)):
    _check_page_slug(slug)
    if slug.startswith("solution-"):
        return get_solution(slug.removeprefix("solution-"), db)
    row = db.get(CmsPage, slug)
    if not row or not row.published:
        raise HTTPException(404, "Trang chưa công bố")
    if slug == "home":
        return render_home(row.published_data, get_public_partner_logos(db))
    return row.published_data


def render_home(data, logos):
    from copy import deepcopy

    page = deepcopy(data)
    sections = []
    for section in page.get("sections", []):
        if not section.get("enabled", True):
            continue
        if section.get("type") == "cl37":
            if not logos.customers or not logos.chains:
                continue
            section.setdefault("content", {}).update(
                row1Logos=logos.customers, row2Logos=logos.chains
            )
        sections.append(section)
    if "sections" in page:
        page["sections"] = sorted(sections, key=lambda x: x.get("order", 0))
    return page


@router.get("/admin/pages/{slug}/draft")
def get_admin_page_draft(
    slug: str,
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    return _page_admin_out(
        slug, db.get(CmsPage, _check_page_slug(slug)), db.scalar(history("page", slug).limit(1))
    )


@router.get("/admin/pages/{slug}/revisions")
def get_page_history(
    slug: str,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    return [
        dict(
            revision_id=r.id,
            version=r.revision_no,
            status="published" if r.status == "approved" else r.status,
            updated_at=r.updated_at,
            updated_by=r.updated_by,
            note=r.review_note,
        )
        for r in db.scalars(history("page", _check_page_slug(slug)).offset(offset).limit(limit))
    ]


@router.put("/admin/pages/{slug}/draft")
def save_admin_page_draft(
    slug: str,
    payload: CmsPageDraftIn,
    request: Request,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    row = db.get(CmsPage, _check_page_slug(slug), with_for_update=True)
    check_version(
        row.edit_version if row else 0, payload.expected_version, request.headers.get("if-match")
    )
    if not row:
        row = CmsPage(slug=slug, edit_version=0)
        db.add(row)
    row.draft_data = landing(payload.data, row.draft_data) if slug == "home" else payload.data
    row.edit_version += 1
    row.updated_by = user.id
    row.updated_at = datetime.now(UTC)
    rev = record(db, "page", slug, row.draft_data, user.id, note=payload.note)
    _audit(db, user, "cms_page.draft", {"slug": slug, "revision": str(rev.id)})
    db.commit()
    return _page_admin_out(slug, row, rev)


@router.post("/admin/pages/{slug}/publish")
@router.post("/admin/pages/{slug}/rollback")
@router.post("/admin/pages/{slug}/unpublish")
def change_page(
    slug: str,
    request: Request,
    payload: PageAction | None = None,
    user: User = Depends(require_permission(Permission.CONTENT_PUBLISH)),
    db: Session = Depends(get_db),
):
    action = request.url.path.rsplit("/", 1)[1]
    row = db.get(CmsPage, _check_page_slug(slug), with_for_update=True)
    if not row or row.draft_data is None:
        raise HTTPException(404, "Không tìm thấy bản nháp")
    command = payload or PageAction()
    key = request.headers.get("idempotency-key")
    digest = _request_hash(action, slug, command.model_dump())
    if key:
        token = uuid5(NAMESPACE_URL, key)
        receipt = _check_receipt(db, user.id, token, action, digest)
        if receipt:
            return receipt[1]
    check_version(row.edit_version, command.expected_version, request.headers.get("if-match"))
    target = row.draft_data
    if action == "rollback":
        if command.revision_id:
            source = db.scalar(
                history("page", slug).where(
                    ContentRevision.id == command.revision_id, ContentRevision.status == "approved"
                )
            )
            target = source.data if source else None
        else:
            target = row.previous_published_data
        if target is None:
            raise HTTPException(404, "Không có bản công bố cũ")
    elif action == "unpublish":
        if not row.published:
            raise HTTPException(409, "Trang đã gỡ")
        target = row.published_data
    elif (
        command.revision_id and command.revision_id != db.scalar(history("page", slug).limit(1)).id
    ):
        raise HTTPException(409, "Bản nháp đã thay đổi")
    row.previous_published_data = row.published_data
    row.published = action != "unpublish"
    row.published_data = target if row.published else None
    if row.published:
        row.draft_data = target
    row.version += 1
    row.edit_version += 1
    row.updated_by = user.id
    row.updated_at = datetime.now(UTC)
    rev = record(
        db,
        "page",
        slug,
        target,
        user.id,
        action="publish" if row.published else "unpublish",
        source=command.revision_id,
    )
    _audit(db, user, "cms_page." + action, {"slug": slug, "version": row.version})
    result = jsonable_encoder(
        _page_admin_out(slug, row, rev)
        | dict(
            published_revision_id=rev.id,
            published_at=row.updated_at,
            propagation_status="pending",
            status="published" if row.published else "unpublished",
        )
    )
    if payload is None:
        result["version"] = row.version
    if key:
        _save_receipt(
            db,
            actor_id=user.id,
            request_id=token,
            item_id=rev.item_id,
            operation=action,
            req_hash=digest,
            http_status=200,
            result=result,
        )
    db.commit()
    return result


@router.get("/public/site-settings")
def get_public_site_settings(db: Session = Depends(get_db)):
    row = db.get(SiteSetting, "default")
    if not row:
        raise HTTPException(404, "Chưa có cấu hình")
    return row.data


def settings_response(row):
    data = row.data if row else {}
    cfg = dict(data)
    cfg.update(data.get("branding", {}))
    cfg["legalNotice"] = data.get("footer", {}).get("legalNotice")
    for channel in data.get("contactWidget", {}).get("channels", []):
        cfg["contact" + channel["type"].title()] = channel["value"]
    return dict(
        version=row.version if row else 0,
        data=data,
        settings=cfg,
        updated_at=row.updated_at if row else None,
        updatedAt=row.updated_at if row else None,
    )


@router.get("/admin/site-settings")
def get_admin_site_settings(
    _user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    row = db.get(SiteSetting, "default")
    if not row and (rev := db.scalar(history("site_settings", "default").limit(1))):
        row = SiteSetting(key="default", data=rev.data, version=0, updated_at=rev.updated_at)
    return settings_response(row)


@router.put("/admin/site-settings")
def update_admin_site_settings(
    payload: SiteSettingsUpdateIn,
    request: Request,
    user: User = Depends(require_permission(Permission.CONTENT_PUBLISH)),
    db: Session = Depends(get_db),
):
    row = db.get(SiteSetting, "default", with_for_update=True)
    check_version(
        row.version if row else 0, payload.expected_version, request.headers.get("if-match")
    )
    if not row:
        seed = db.scalar(history("site_settings", "default").limit(1))
        row = SiteSetting(key="default", version=0, data=seed.data if seed else None)
        db.add(row)
    row.data = settings(payload.data, row.data)
    row.updated_by = user.id
    row.updated_at = datetime.now(UTC)
    row.version += 1
    record(db, "site_settings", "default", row.data, user.id, action="publish")
    _audit(db, user, "site_settings.update", {"version": row.version})
    db.commit()
    return settings_response(row)


@router.get("/public/snapshot")
def public_snapshot(db: Session = Depends(get_db)):
    row = db.get(CmsPage, "home")
    if not row or not row.published:
        raise HTTPException(404, "Home unavailable")
    config = get_public_site_settings(db)
    logos = get_public_partner_logos(db)
    page = render_home(row.published_data, logos)
    stats = get_public_stats(db)
    versions = dict(
        db.execute(
            select(CacheVersion.tag, CacheVersion.version).where(
                CacheVersion.tag.in_(
                    ["cms:page:home", "cms:site-settings", "cms:partner-logos", "cms:public-stats"]
                )
            )
        ).all()
    )
    return dict(
        page=page, settings=config, partnerLogos=logos, stats=stats, version=sum(versions.values())
    )


@router.get("/public/ecatalogues/{slug}/manifest")
def manifest(slug: str, db: Session = Depends(get_db)):
    row = db.get(Ecatalogue, slug)
    if not row or not row.published:
        raise HTTPException(404, "Không có catalogue")
    allowed = set(
        db.scalars(
            select(Product.slug).where(
                public_product_filter(), Product.slug.in_(row.related_product_slugs)
            )
        )
    )
    return dict(
        slug=slug,
        title=row.name,
        subtitle=row.tagline,
        thumbnailUrl=row.thumbnail_url,
        pdfUrl=row.pdf_url,
        pages=row.pages,
        relatedProductSlugs=[s for s in row.related_product_slugs if s in allowed],
        version=row.version or 1,
    )


@router.post("/admin/media", response_model=MediaAssetOut, status_code=status.HTTP_201_CREATED)
def create_admin_media(
    payload: MediaAssetIn,
    user: User = Depends(require_permission(Permission.CONTENT_MANAGE)),
    db: Session = Depends(get_db),
):
    from app.core.config import get_settings

    if get_settings().environment == "production" or not payload.url.startswith("/images/"):
        raise HTTPException(422, "Use presign for new uploads")
    existing = db.scalar(select(MediaAsset).where(MediaAsset.url == payload.url))
    if existing is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Đường dẫn ảnh đã tồn tại trong thư viện")
    row = MediaAsset(
        url=payload.url,
        alt=payload.alt.strip(),
        mime_type=payload.mimeType,
        width=payload.width,
        height=payload.height,
        size_bytes=payload.sizeBytes,
        rights_approved=payload.rightsApproved,
        uploaded_by=user.id,
    )
    db.add(row)
    _audit(db, user, "media.create", {"url": payload.url})
    db.commit()
    db.refresh(row)
    return _media_out(row)


@router.post("/public/leads", status_code=status.HTTP_201_CREATED)
def submit_public_lead(
    payload: LeadCreateIn,
    request: Request,
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    rate_key = f"fudii:rl:lead:{client_ip}"
    try:
        hits = redis_store.redis_client.incr(rate_key)
        if hits == 1:
            redis_store.redis_client.expire(rate_key, _LEAD_RATE_WINDOW_SEC)
        if hits > _LEAD_RATE_LIMIT:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "Bạn gửi quá nhiều yêu cầu, vui lòng thử lại sau ít phút",
            )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(503, "Rate limiter unavailable") from exc

    row = LeadInquiry(
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        email=payload.email.strip() if payload.email else None,
        company_name=payload.companyName.strip() if payload.companyName else None,
        business_type=payload.businessType.strip() if payload.businessType else None,
        message=payload.message.strip() if payload.message else None,
        source=payload.source.strip(),
        pdpa_consent=payload.pdpaConsent,
        status="new",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "status": row.status}


@router.get("/admin/leads", response_model=list[LeadOut])
def list_admin_leads(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0, le=10000),
    status_filter: str | None = Query(
        None, alias="status", pattern=r"^(new|contacted|qualified|closed)$"
    ),
    _user: User = Depends(require_permission(Permission.ADMIN_ACCESS)),
    db: Session = Depends(get_db),
):
    stmt = select(LeadInquiry).order_by(LeadInquiry.created_at.desc())
    if status_filter:
        stmt = stmt.where(LeadInquiry.status == status_filter)
    return [_lead_out(r) for r in db.scalars(stmt.limit(limit).offset(offset))]


@router.patch("/admin/leads/{lead_id}", response_model=LeadOut)
def update_admin_lead(
    lead_id: UUID,
    payload: LeadUpdateIn,
    user: User = Depends(require_permission(Permission.ADMIN_ACCESS)),
    db: Session = Depends(get_db),
):
    row = db.get(LeadInquiry, lead_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy yêu cầu tư vấn")
    if payload.status is not None:
        row.status = payload.status
    if payload.note is not None:
        row.note = payload.note.strip()
    row.updated_at = datetime.now(UTC)
    _audit(db, user, "lead.update", {"id": str(lead_id), "status": row.status})
    db.commit()
    db.refresh(row)
    return _lead_out(row)
