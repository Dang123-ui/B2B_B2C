"""Lớp tích hợp kênh bên ngoài. Hiện chỉ là danh sách + trạng thái cấu hình, chưa gọi dịch vụ thật.

Thêm tích hợp thật: tạo app/integrations/<code>/ (client, webhook), đọc khóa từ biến môi trường
trong env_keys, rồi gọi từ module nghiệp vụ hoặc task Celery. Không hardcode khóa/nhà cung cấp.
"""

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Integration:
    code: str
    name: str
    purpose: str
    env_keys: tuple[str, ...]  # tên biến dự kiến; đổi khi triển khai thật

    def is_configured(self) -> bool:
        return all(os.getenv(k) for k in self.env_keys)


INTEGRATIONS: list[Integration] = [
    Integration(
        "haravan",
        "Haravan",
        "Đồng bộ sản phẩm, tồn kho, đơn hàng với website bán hàng",
        ("HARAVAN_SHOP_DOMAIN", "HARAVAN_ACCESS_TOKEN"),
    ),
    Integration(
        "facebook",
        "Facebook",
        "Fanpage, bình luận, Messenger (webhook)",
        ("FACEBOOK_APP_SECRET", "FACEBOOK_PAGE_ACCESS_TOKEN"),
    ),
    Integration(
        "tiktok",
        "TikTok",
        "Nội dung, bình luận, tin nhắn (webhook)",
        ("TIKTOK_APP_KEY", "TIKTOK_APP_SECRET"),
    ),
    Integration(
        "zalo", "Zalo OA", "Tin nhắn, tư vấn, chăm sóc khách hàng", ("ZALO_OA_ACCESS_TOKEN",)
    ),
    Integration(
        "email",
        "Email",
        "Thông báo, xác nhận, marketing automation",
        ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"),
    ),
]
