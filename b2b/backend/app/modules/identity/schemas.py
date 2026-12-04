import uuid

from pydantic import BaseModel

from app.modules.identity.models import User
from app.modules.identity.roles import permissions_for


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    role: str
    business_segment: str | None
    permissions: list[str]

    @classmethod
    def of(cls, user: User) -> "UserOut":
        return cls(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            business_segment=user.business_segment,
            permissions=sorted(permissions_for(user.role)),
        )
