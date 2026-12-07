import logging
import time

from fastapi import Request
from fastapi.responses import JSONResponse

from app.core.config import get_settings

log = logging.getLogger("fudii.access")

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
CSRF_HEADER = "x-fudii-csrf"


async def csrf_protect(request: Request, call_next):
    """Chống CSRF cho API dùng cookie (OWASP: custom request header + kiểm tra Origin).
    Trình duyệt không cho trang khác gửi header tự đặt mà không qua CORS preflight — API không bật
    CORS nên preflight thất bại. Kèm SameSite=Lax trên cookie phiên."""
    if request.method in UNSAFE_METHODS and request.url.path.startswith("/api/"):
        if request.headers.get(CSRF_HEADER) != "1":
            return JSONResponse({"detail": "Thiếu header chống CSRF"}, status_code=403)
        origin = request.headers.get("origin")
        if origin and origin not in get_settings().trusted_origins:
            return JSONResponse({"detail": "Origin không được phép"}, status_code=403)
    return await call_next(request)


async def access_log(request: Request, call_next):
    """Nhật ký truy cập dạng key=value (structured), không ghi cookie/body."""
    start = time.perf_counter()
    response = await call_next(request)
    log.info(
        "method=%s path=%s status=%s duration_ms=%.1f",
        request.method,
        request.url.path,
        response.status_code,
        (time.perf_counter() - start) * 1000,
    )
    return response
