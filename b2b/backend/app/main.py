import logging

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from redis.exceptions import RedisError
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.exc import TimeoutError as PoolTimeout
from starlette.exceptions import HTTPException

from app.api import health
from app.core.middleware import access_log, csrf_protect
from app.integrations import router as integrations
from app.modules.auth import router as auth
from app.modules.catalog import router as catalog
from app.modules.cms import media
from app.modules.cms import router as cms
from app.modules.content import admin_router as admin_content
from app.modules.content import router as content
from app.modules.content import seo
from app.modules.content.admin_router import _error_response
from app.modules.content.admin_service import AdminError
from app.modules.organizations import router as organizations
from app.modules.users import router as users

logging.basicConfig(
    level=logging.INFO, format="%(asctime)s level=%(levelname)s logger=%(name)s %(message)s"
)

app = FastAPI(
    title="FUDII API",
    version="0.3.0",
    description="Backend dùng chung cho Web B2B, Web Admin và Web Creator.",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/v1/openapi.json",
)
app.middleware("http")(csrf_protect)
app.middleware("http")(access_log)

api = APIRouter(prefix="/api/v1")
for module in (
    health,
    auth,
    users,
    organizations,
    catalog,
    content,
    seo,
    admin_content,
    cms,
    media,
    integrations,
):
    api.include_router(module.router)
app.include_router(api)


@app.exception_handler(AdminError)
async def admin_error(request: Request, exc: AdminError):
    return _error_response(exc, request.state.request_id)


@app.exception_handler(RedisError)
@app.exception_handler(OperationalError)
@app.exception_handler(PoolTimeout)
async def dependency_failure(request: Request, exc):
    return JSONResponse(
        dict(code="unavailable", detail="Retry later", request_id=request.state.request_id),
        status_code=503,
        headers={"Retry-After": "5"},
    )


@app.exception_handler(IntegrityError)
@app.exception_handler(RequestValidationError)
@app.exception_handler(HTTPException)
async def api_error(request: Request, exc):
    if isinstance(exc, IntegrityError):
        status, detail, code = 409, "Xung đột dữ liệu", "conflict"
    elif isinstance(exc, RequestValidationError):
        status, detail, code = 422, "Dữ liệu không hợp lệ", "validation_error"
    else:
        status, detail, code = exc.status_code, exc.detail, "http_" + str(exc.status_code)
    if request.url.path.startswith("/api/v1/auth/"):
        return JSONResponse(dict(detail=detail), status_code=status)
    return JSONResponse(
        dict(code=code, detail=detail, request_id=request.state.request_id),
        status_code=status,
        headers=getattr(exc, "headers", None),
    )
