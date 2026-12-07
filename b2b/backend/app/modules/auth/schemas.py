import uuid
from typing import Literal

from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.modules.organizations.models import Organization
from app.modules.users.models import User
from app.modules.users.roles import home_app, permissions_for


class RegisterRequest(BaseModel):
    account_type: Literal["business", "kol", "koc", "ctv"]  # admin/staff không đăng ký công khai
    email: str = Field(max_length=320)
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=200)
    phone: str | None = Field(default=None, max_length=30)
    business_type: str | None = None
    organization_name: str | None = Field(default=None, max_length=255)
    tax_code: str | None = Field(default=None, max_length=20)


class LoginRequest(BaseModel):
    email: str = Field(max_length=320)
    password: str = Field(max_length=128)


class OrganizationOut(BaseModel):
    id: uuid.UUID
    name: str
    business_type: str
    status: str


class MeOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    role: str
    status: str
    permissions: list[str]
    home_app: Literal["b2b", "admin", "creator"]
    home_url: str
    organization: OrganizationOut | None

    @classmethod
    def of(cls, user: User, org: Organization | None) -> "MeOut":
        app = home_app(user.role)
        s = get_settings()
        url = {"admin": s.app_url_admin, "creator": s.app_url_creator}.get(
            app, f"{s.app_url_b2b}/tai-khoan"
        )
        return cls(
            id=user.id, email=user.email, full_name=user.full_name, role=user.role,
            status=user.status, permissions=sorted(permissions_for(user.role)), home_app=app,
            home_url=url,
            organization=OrganizationOut(
                id=org.id, name=org.name, business_type=org.business_type, status=org.status
            ) if org else None,
        )  # fmt: skip


class RegisterResponse(BaseModel):
    status: str
    message: str
