import logging

from fastapi import APIRouter, FastAPI

from app.api import health
from app.core.middleware import access_log, csrf_protect
from app.integrations import router as integrations
from app.modules.auth import router as auth
from app.modules.catalog import router as catalog
from app.modules.content import router as content
from app.modules.organizations import router as organizations
from app.modules.users import router as users

logging.basicConfig(
    level=logging.INFO, format="%(asctime)s level=%(levelname)s logger=%(name)s %(message)s"
)

app = FastAPI(
    title="FUDII API",
    version="0.2.0",
    description="Backend dùng chung cho Web B2B, Web Admin và Web Creator.",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/v1/openapi.json",
)
app.middleware("http")(csrf_protect)
app.middleware("http")(access_log)

api = APIRouter(prefix="/api/v1")
for module in (health, auth, users, organizations, catalog, content, integrations):
    api.include_router(module.router)
app.include_router(api)
