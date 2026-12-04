from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.modules.business.segments import SEGMENTS, Segment, get_segment
from app.modules.identity.deps import require_permission
from app.modules.identity.models import User
from app.modules.identity.roles import Permission
from app.modules.identity.schemas import UserOut

router = APIRouter(prefix="/business", tags=["business"])


class PortalOut(BaseModel):
    user: UserOut
    segment: Segment | None


@router.get("/segments", response_model=list[Segment])
def list_segments() -> list[Segment]:
    return SEGMENTS


@router.get("/portal", response_model=PortalOut)
def portal(user: User = Depends(require_permission(Permission.PORTAL_ACCESS))) -> PortalOut:
    """Cấu hình Business Portal của người đang đăng nhập — giao diện dựng theo nhóm của họ."""
    return PortalOut(user=UserOut.of(user), segment=get_segment(user.business_segment))
