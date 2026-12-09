import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.modules.auth.deps import require_permission
from app.modules.auth.schemas import OrganizationOut
from app.modules.users.models import User
from app.modules.users.roles import AccountStatus, Permission
from app.modules.users.service import primary_organization, set_account_status

router = APIRouter(
    prefix="/admin/accounts",
    tags=["admin: accounts"],
    dependencies=[Depends(require_permission(Permission.ACCOUNTS_MANAGE))],
)


class AccountOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    phone: str | None
    role: str
    status: str
    created_at: datetime
    organization: OrganizationOut | None


def _out(db: Session, u: User) -> AccountOut:
    org = primary_organization(db, u.id)
    return AccountOut(
        id=u.id, email=u.email, full_name=u.full_name, phone=u.phone, role=u.role,
        status=u.status, created_at=u.created_at,
        organization=OrganizationOut(
            id=org.id, name=org.name, business_type=org.business_type, status=org.status
        ) if org else None,
    )  # fmt: skip


@router.get("", response_model=list[AccountOut])
def list_accounts(status: AccountStatus | None = None, db: Session = Depends(get_db)):
    q = select(User).order_by(User.created_at.desc()).limit(200)
    if status:
        q = q.where(User.status == status)
    return [_out(db, u) for u in db.scalars(q)]


def _change(user_id: uuid.UUID, status: str, db: Session) -> AccountOut:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "Không tìm thấy tài khoản")
    set_account_status(db, user, status)
    return _out(db, user)


@router.post("/{user_id}/approve", response_model=AccountOut)
def approve(user_id: uuid.UUID, db: Session = Depends(get_db)):
    return _change(user_id, AccountStatus.ACTIVE, db)


@router.post("/{user_id}/reject", response_model=AccountOut)
def reject(user_id: uuid.UUID, db: Session = Depends(get_db)):
    return _change(user_id, AccountStatus.REJECTED, db)
