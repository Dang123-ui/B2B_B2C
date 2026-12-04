from functools import lru_cache

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Đọc từ biến môi trường hoặc file .env (b2b/.env khi chạy local). Không có giá trị mặc định
    cho kết nối và secret để cấu hình thiếu thì báo lỗi ngay khi khởi động."""

    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore")

    environment: str = "development"
    database_url: str
    redis_url: str
    jwt_secret: str = Field(min_length=32)
    jwt_expire_minutes: int = 60

    @model_validator(mode="after")
    def _no_sample_secret_in_production(self) -> "Settings":
        if self.environment == "production" and self.jwt_secret.startswith("dev-only"):
            raise ValueError(
                "JWT_SECRET đang là giá trị mẫu trong .env.example — đổi trước khi chạy"
            )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
