from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.integrations.registry import INTEGRATIONS
from app.modules.identity.deps import require_permission
from app.modules.identity.roles import Permission

router = APIRouter(
    prefix="/integrations",
    tags=["integrations"],
    dependencies=[Depends(require_permission(Permission.INTEGRATIONS_READ))],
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
