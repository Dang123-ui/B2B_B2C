import re
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.modules.organizations.business_types import BUSINESS_TYPE_CODES
from app.modules.organizations.models import Membership, Organization
from app.modules.users.models import User
from app.modules.users.roles import AccountStatus, Role

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class AccountError(ValueError):
    pass


def create_account(
    db: Session,
    *,
    email: str,
    password: str,
    role: str,
    full_name: str = "",
    phone: str | None = None,
    status: str = AccountStatus.PENDING,
    business_type: str | None = None,
    organization_name: str | None = None,
    tax_code: str | None = None,
) -> User:
    """Tạo tài khoản (+ doanh nghiệp nếu role business). Dùng cho đăng ký công khai và CLI."""
    email = email.strip().lower()
    if not _EMAIL.match(email):
        raise AccountError("Email không hợp lệ")
    if role not in {r.value for r in Role}:
        raise AccountError(f"Role không hợp lệ: {role}")
    if len(password) < 8:
        raise AccountError("Mật khẩu tối thiểu 8 ký tự")
    if role == Role.BUSINESS:
        if business_type not in BUSINESS_TYPE_CODES:
            raise AccountError("Loại hình doanh nghiệp không hợp lệ")
        if not (organization_name or "").strip():
            raise AccountError("Thiếu tên doanh nghiệp / cửa hàng")
    elif business_type:
        raise AccountError("Chỉ tài khoản doanh nghiệp có loại hình kinh doanh")
    if db.scalar(select(User.id).where(User.email == email)):
        raise AccountError("Email đã được đăng ký")

    user = User(
        email=email, password_hash=hash_password(password), full_name=full_name.strip(),
        phone=phone, role=role, status=status,
    )  # fmt: skip
    db.add(user)
    db.flush()
    if role == Role.BUSINESS:
        org = Organization(
            name=organization_name.strip(), business_type=business_type, tax_code=tax_code,
            status=status,
        )  # fmt: skip
        db.add(org)
        db.flush()
        db.add(Membership(user_id=user.id, organization_id=org.id, org_role="owner"))
    db.commit()
    return user


def primary_organization(db: Session, user_id: uuid.UUID) -> Organization | None:
    return db.scalar(
        select(Organization)
        .join(Membership, Membership.organization_id == Organization.id)
        .where(Membership.user_id == user_id)
        .order_by(Membership.created_at)
        .limit(1)
    )


def set_account_status(db: Session, user: User, status: str) -> None:
    """Duyệt/từ chối/khóa: đổi cả tài khoản và doanh nghiệp đứng tên (nếu có)."""
    user.status = status
    org = primary_organization(db, user.id)
    if org is not None:
        org.status = status
    db.commit()
