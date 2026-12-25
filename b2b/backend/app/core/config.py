from functools import lru_cache
from urllib.parse import urlparse

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

LOCAL_ORIGINS = [
    "http://localhost:8080",
    "http://localhost:8081",
    "http://localhost:8082",
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5174",
]


class Settings(BaseSettings):
    """Đọc từ biến môi trường hoặc file .env (b2b/.env khi chạy local). Không có giá trị mặc định
    cho kết nối database/Redis để cấu hình thiếu thì báo lỗi ngay khi khởi động."""

    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore")

    environment: str = "development"
    database_url: str
    redis_url: str
    minio_endpoint: str = ""
    minio_upload_origin: str = ""
    minio_access_key: str = ""
    minio_secret_key: str = ""
    revalidate_url: str = ""
    revalidate_hmac_secret: str = ""
    site_url: str = "http://localhost:8080"

    # Phiên đăng nhập: cookie HttpOnly chứa mã ngẫu nhiên, dữ liệu phiên lưu trong Redis.
    session_cookie_name: str = "fudii_session"
    session_cookie_domain: str | None = None  # production nhiều subdomain: ".ten-mien.vn"
    session_cookie_secure: bool = False
    session_ttl_hours: int = 12
    # Origin được phép gửi request ghi (chống CSRF). JSON list trong biến môi trường.
    trusted_origins: list[str] = LOCAL_ORIGINS

    # Địa chỉ 3 web để điều hướng sau đăng nhập theo loại tài khoản.
    app_url_b2b: str = "http://localhost:8080"
    app_url_admin: str = "http://localhost:8081"
    app_url_creator: str = "http://localhost:8082"

    # Website bán hàng bên ngoài được phép làm link mua hàng (FUDII không có checkout).
    commerce_hosts: list[str] = ["phatkiengia.com"]

    @model_validator(mode="after")
    def _production_safety(self) -> "Settings":
        if self.environment == "production":
            if not self.session_cookie_secure:
                raise ValueError(
                    "Production bắt buộc SESSION_COOKIE_SECURE=true (cookie chỉ qua HTTPS)"
                )
            if any(urlparse(o).hostname == "localhost" for o in self.trusted_origins):
                raise ValueError("Production không được tin cậy origin localhost (TRUSTED_ORIGINS)")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
