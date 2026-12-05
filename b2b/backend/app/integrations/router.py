from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.integrations.registry import INTEGRATIONS
from app.modules.auth.deps import require_permission
from app.modules.users.roles import Permission

router = APIRouter(
    prefix="/admin/integrations",
    tags=["admin: integrations"],
    dependencies=[Depends(require_permission(Permission.ADMIN_ACCESS))],
)


class IntegrationOut(BaseModel):
    code: str
    name: str
    purpose: str
    configured: bool


@router.get("", response_model=list[IntegrationOut])
def list_integrations() -> list[IntegrationOut]:
    return [
        IntegrationOut(code=i.code, name=i.name, purpose=i.purpose, configured=i.is_configured())
        for i in INTEGRATIONS
    ]
