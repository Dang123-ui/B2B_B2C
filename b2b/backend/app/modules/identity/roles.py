"""Vai trò và quyền dùng chung cho cả 3 web. Thêm quyền mới: thêm vào Permission rồi gán cho role."""

from enum import StrEnum


class Role(StrEnum):
    ADMIN = "admin"  # Web quản trị — toàn quyền
    STAFF = "staff"  # Web quản trị — nhân sự vận hành
    BUSINESS = "business"  # Web B2B — Business Portal (kèm business_segment)
    KOL = "kol"  # Web Affiliate
    KOC = "koc"  # Web Affiliate
    CTV = "ctv"  # Web Affiliate


class Permission(StrEnum):
    ADMIN_ACCESS = "admin:access"
    PORTAL_ACCESS = "portal:access"
    AFFILIATE_ACCESS = "affiliate:access"
    USERS_MANAGE = "users:manage"
    INTEGRATIONS_READ = "integrations:read"


_AFFILIATE = frozenset({Permission.AFFILIATE_ACCESS})

ROLE_PERMISSIONS: dict[Role, frozenset[Permission]] = {
    Role.ADMIN: frozenset(Permission),
    Role.STAFF: frozenset({Permission.ADMIN_ACCESS, Permission.INTEGRATIONS_READ}),
    Role.BUSINESS: frozenset({Permission.PORTAL_ACCESS}),
    Role.KOL: _AFFILIATE,
    Role.KOC: _AFFILIATE,
    Role.CTV: _AFFILIATE,
}


def permissions_for(role: str) -> frozenset[Permission]:
    return ROLE_PERMISSIONS.get(role, frozenset())
