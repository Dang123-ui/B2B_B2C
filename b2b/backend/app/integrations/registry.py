"""Kênh bên ngoài. Hiện chỉ báo đã cấu hình hay chưa — chưa gọi dịch vụ thật nào.

- pkg_website: website bán hàng bên ngoài (Phát Kiến Gia). FUDII chỉ dẫn link mua hàng tới đó
  (COMMERCE_HOSTS + purchase_url của sản phẩm). KHÔNG phải tích hợp Haravan/commerce API.
- facebook, tiktok, zalo, email: tên biến môi trường dự kiến; làm khi có issue được duyệt (rủi ro cao).
"""

import os
from dataclasses import dataclass

from app.core.config import get_settings


@dataclass(frozen=True)
class Integration:
    code: str
    name: str
    purpose: str
    env_keys: tuple[str, ...]

    def is_configured(self) -> bool:
        if self.code == "pkg_website":
            return bool(get_settings().commerce_hosts)
        return all(os.getenv(k) for k in self.env_keys)


INTEGRATIONS: list[Integration] = [
    Integration("pkg_website", "Website bán hàng Phát Kiến Gia",
                "Điều hướng khách tới trang mua hàng chính thức", ("COMMERCE_HOSTS",)),
    Integration("facebook", "Facebook", "Fanpage, bình luận, Messenger",
                ("FACEBOOK_APP_SECRET", "FACEBOOK_PAGE_ACCESS_TOKEN")),
    Integration("tiktok", "TikTok", "Nội dung, bình luận, tin nhắn", ("TIKTOK_APP_KEY", "TIKTOK_APP_SECRET")),
    Integration("zalo", "Zalo OA", "Tin nhắn, chăm sóc khách hàng", ("ZALO_OA_ACCESS_TOKEN",)),
    Integration("email", "Email", "Thông báo, xác nhận", ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD")),
]  # fmt: skip
