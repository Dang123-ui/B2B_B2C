"""Lệnh quản trị. Tạo tài khoản:
    python -m app.cli create-user --email admin@example.com --role admin --name "Quản trị"
Mật khẩu được hỏi khi chạy (hoặc đặt FUDII_NEW_USER_PASSWORD khi chạy tự động).
"""

import argparse
import getpass
import os

from sqlalchemy import select

from app.core.db import SessionLocal
from app.core.security import hash_password
from app.modules.business.segments import SEGMENT_CODES
from app.modules.identity.models import User
from app.modules.identity.roles import Role


def create_user(
    email: str, password: str, role: str, name: str = "", segment: str | None = None
) -> User:
    if role not in {r.value for r in Role}:
        raise ValueError(f"Role không hợp lệ: {role}")
    if (role == Role.BUSINESS) != bool(segment):
        raise ValueError("Chỉ tài khoản business có --segment, và business bắt buộc có --segment")
    if segment and segment not in SEGMENT_CODES:
        raise ValueError(f"Nhóm khách hàng không hợp lệ: {segment}")
    if len(password) < 8:
        raise ValueError("Mật khẩu tối thiểu 8 ký tự")
    email = email.strip().lower()
    with SessionLocal() as db:
        if db.scalar(select(User).where(User.email == email)):
            raise ValueError(f"Email đã tồn tại: {email}")
        user = User(
            email=email,
            password_hash=hash_password(password),
            full_name=name,
            role=role,
            business_segment=segment,
        )
        db.add(user)
        db.commit()
        return user


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    cu = sub.add_parser("create-user", help="Tạo tài khoản")
    cu.add_argument("--email", required=True)
    cu.add_argument("--role", required=True, choices=[r.value for r in Role])
    cu.add_argument("--name", default="")
    cu.add_argument("--segment", choices=sorted(SEGMENT_CODES), help="Bắt buộc với role business")
    args = parser.parse_args(argv)

    password = os.environ.get("FUDII_NEW_USER_PASSWORD") or getpass.getpass("Mật khẩu: ")
    try:
        user = create_user(args.email, password, args.role, args.name, args.segment)
    except ValueError as e:
        parser.error(str(e))
    print(f"Đã tạo {user.email} ({user.role})")


if __name__ == "__main__":
    main()
