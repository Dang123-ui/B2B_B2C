"""Lệnh quản trị (chạy trong container: docker compose exec api python -m app.cli ...).

create-user  --email a@b.vn --role admin --name "Quản trị"     (mật khẩu được hỏi khi chạy,
             hoặc đặt FUDII_NEW_USER_PASSWORD khi chạy tự động). Tài khoản tạo bằng CLI đã active.
seed-reference                                                   nạp dữ liệu từ bản thiết kế
"""

import argparse
import getpass
import os

from app.core.db import SessionLocal
from app.modules.organizations.business_types import BUSINESS_TYPE_CODES
from app.modules.users.roles import AccountStatus, Role
from app.modules.users.service import AccountError, create_account
from app.seed.loader import load_reference


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    cu = sub.add_parser("create-user", help="Tạo tài khoản đã kích hoạt (kể cả admin/staff)")
    cu.add_argument("--email", required=True)
    cu.add_argument("--role", required=True, choices=[r.value for r in Role])
    cu.add_argument("--name", default="")
    cu.add_argument("--business-type", choices=sorted(BUSINESS_TYPE_CODES))
    cu.add_argument("--organization", help="Tên doanh nghiệp (bắt buộc với role business)")
    sub.add_parser("seed-reference", help="Nạp sản phẩm/nội dung từ bản thiết kế FOOD2BIZ v17")
    args = parser.parse_args(argv)

    with SessionLocal() as db:
        if args.command == "seed-reference":
            counts = load_reference(db)
            print("Đã nạp: " + ", ".join(f"{k}={v}" for k, v in counts.items()))
            return
        password = os.environ.get("FUDII_NEW_USER_PASSWORD") or getpass.getpass("Mật khẩu: ")
        try:
            user = create_account(
                db, email=args.email, password=password, role=args.role, full_name=args.name,
                status=AccountStatus.ACTIVE, business_type=args.business_type,
                organization_name=args.organization,
            )  # fmt: skip
        except AccountError as e:
            parser.error(str(e))
        print(f"Đã tạo {user.email} ({user.role})")


if __name__ == "__main__":
    main()
