from collections.abc import Callable

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import get_db
from app.core.security import session_user_id
from app.modules.users.models import User
from app.modules.users.roles import AccountStatus, Permission, permissions_for

_UNAUTHORIZED = HTTPException(status.HTTP_401_UNAUTHORIZED, "Chưa đăng nhập hoặc phiên đã hết hạn")


def current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Người đang đăng nhập (kể cả tài khoản đang chờ duyệt). Quyền luôn đọc lại từ database."""
    token = request.cookies.get(get_settings().session_cookie_name)
    user_id = session_user_id(token) if token else None
    user = db.get(User, user_id) if user_id else None
    if user is None or user.status in (AccountStatus.REJECTED, AccountStatus.SUSPENDED):
        raise _UNAUTHORIZED
    return user


def require_permission(permission: Permission) -> Callable[..., User]:
    """Chỉ tài khoản đã được duyệt (active) và có quyền mới qua được."""

    def dependency(user: User = Depends(current_user)) -> User:
        if user.status != AccountStatus.ACTIVE:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Tài khoản đang chờ thẩm định")
        if permission not in permissions_for(user.role):
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Tài khoản không có quyền này")
        return user

    return dependency
