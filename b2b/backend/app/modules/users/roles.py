"""Role, permission, trạng thái tài khoản và web đích theo role. Dùng chung cho cả 3 web."""

from enum import StrEnum


class Role(StrEnum):
    ADMIN = "admin"  # Web Admin — toàn quyền; không đăng ký công khai
    STAFF = "staff"  # Web Admin — nhân sự vận hành; không đăng ký công khai
    BUSINESS = "business"  # Web B2B — dashboard theo loại hình doanh nghiệp
    KOL = "kol"  # Web Creator
    KOC = "koc"  # Web Creator
    CTV = "ctv"  # Web Creator


PUBLIC_SIGNUP_ROLES = frozenset({Role.BUSINESS, Role.KOL, Role.KOC, Role.CTV})


class AccountStatus(StrEnum):
    PENDING = "pending"  # đã đăng ký, chờ thẩm định
    ACTIVE = "active"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class Permission(StrEnum):
    ADMIN_ACCESS = "admin:access"
    ACCOUNTS_MANAGE = "accounts:manage"
    CONTENT_MANAGE = "content:manage"
    CONTENT_PUBLISH = "content:publish"
    PORTAL_ACCESS = "portal:access"
    CREATOR_ACCESS = "creator:access"


_CREATOR = frozenset({Permission.CREATOR_ACCESS})

ROLE_PERMISSIONS: dict[Role, frozenset[Permission]] = {
    Role.ADMIN: frozenset(Permission),
    Role.STAFF: frozenset({Permission.ADMIN_ACCESS, Permission.CONTENT_MANAGE}),
    Role.BUSINESS: frozenset({Permission.PORTAL_ACCESS}),
    Role.KOL: _CREATOR,
    Role.KOC: _CREATOR,
    Role.CTV: _CREATOR,
}


def permissions_for(role: str) -> frozenset[Permission]:
    return ROLE_PERMISSIONS.get(role, frozenset())


def home_app(role: str) -> str:
    """Web mà tài khoản thuộc về: b2b | admin | creator."""
    if role in (Role.ADMIN, Role.STAFF):
        return "admin"
    if role == Role.BUSINESS:
        return "b2b"
    return "creator"
