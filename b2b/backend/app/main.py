from fastapi import APIRouter, FastAPI

from app.api import health
from app.integrations import router as integrations
from app.modules.business import router as business
from app.modules.identity import router as identity

app = FastAPI(
    title="FUDII B2B API",
    version="0.1.0",
    description="Backend dùng chung cho Web B2B, Web quản trị và Web Affiliate.",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/v1/openapi.json",
)

api = APIRouter(prefix="/api/v1")
api.include_router(health.router)
api.include_router(identity.router)
api.include_router(business.router)
api.include_router(integrations.router)
app.include_router(api)
