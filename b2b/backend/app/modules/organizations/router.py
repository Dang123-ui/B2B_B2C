from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.modules.auth.deps import require_permission
from app.modules.auth.schemas import OrganizationOut
from app.modules.organizations.business_types import (
    BUSINESS_TYPES,
    BusinessType,
    get_business_type,
)
from app.modules.users.models import User
from app.modules.users.roles import Permission
from app.modules.users.service import primary_organization

router = APIRouter(tags=["business"])


class PortalOut(BaseModel):
    organization: OrganizationOut
    business_type: BusinessType


@router.get("/business-types", response_model=list[BusinessType])
def list_business_types() -> list[BusinessType]:
    return BUSINESS_TYPES


@router.get("/portal", response_model=PortalOut)
def portal(
    user: User = Depends(require_permission(Permission.PORTAL_ACCESS)),
    db: Session = Depends(get_db),
) -> PortalOut:
    """Dashboard của doanh nghiệp đang đăng nhập. Không nhận organization_id từ client:
    luôn lấy doanh nghiệp của chính người dùng → không đọc được dữ liệu doanh nghiệp khác."""
    org = primary_organization(db, user.id)
    btype = get_business_type(org.business_type) if org else None
    if org is None or btype is None:
        raise HTTPException(404, "Tài khoản chưa gắn doanh nghiệp")
    return PortalOut(
        organization=OrganizationOut(
            id=org.id, name=org.name, business_type=org.business_type, status=org.status
        ),
        business_type=btype,
    )
