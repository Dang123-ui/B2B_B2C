"""Cache only validated public JSON. One SQL version read fences even a Redis outage."""

import asyncio
from hashlib import sha256
from time import monotonic, time
from uuid import uuid4

from fastapi import Request, Response
from fastapi.routing import APIRoute
from redis import Redis
from redis.backoff import NoBackoff
from redis.exceptions import RedisError
from redis.retry import Retry
from sqlalchemy import select
from starlette.concurrency import run_in_threadpool

from app.core.config import get_settings
from app.core.db import SessionLocal, engine
from app.modules.cms.models import CacheVersion

# Separate latency and pool budget from sessions and the relay.
cache = Redis.from_url(
    get_settings().redis_url,
    decode_responses=True,
    socket_timeout=0.15,
    socket_connect_timeout=0.15,
    max_connections=32,
    retry=Retry(NoBackoff(), 0),
)
failures = 0
retry_after = 0.0


def tags(path):
    if path == "/api/v1/index-entries":
        return ["seo:index-entries"]
    area, group, *detail = path.removeprefix("/api/v1/").split("/")
    if group == "index-entries":
        return ["seo:index-entries"]
    if area in {"catalog", "content"}:
        return ["content:recipes", "content:articles"] if group == "search" else [f"{area}:{group}"]
    if group == "pages" and detail[0].startswith("solution-"):
        return ["content:solutions"]
    if group == "pages":
        return ["cms:page:" + detail[0], "cms:partner-logos", "cms:public-stats"]
    if group == "ecatalogues":
        return ["content:ecatalogues"]
    if group == "snapshot":
        return ["cms:page:home", "cms:site-settings", "cms:public-stats", "cms:partner-logos"]
    return ["cms:public-stats" if group == "stats" else "cms:" + group]


def lookup(path, query):
    with SessionLocal() as db:
        versions = db.execute(
            select(CacheVersion.tag, CacheVersion.version)
            .where(CacheVersion.tag.in_(tags(path)))
            .order_by(CacheVersion.tag)
        ).all()
    key = "fudii:public:v1:" + sha256(repr((versions, path, query)).encode()).hexdigest()
    hit = cache.get(key)
    if hit and float(hit.split("\n", 1)[0]) > time():
        return key, hit, "hit"
    if cache.set(key + ":refresh", uuid4().hex, nx=True, ex=3):
        return key, None, "miss"
    return key, hit, "stale" if hit else "wait"


class PublicRoute(APIRoute):
    def get_route_handler(self):
        run = super().get_route_handler()

        async def handler(request: Request):
            global failures, retry_after
            path = request.url.path
            if (
                monotonic() < retry_after
                or request.method != "GET"
                or not path.startswith(
                    (
                        "/api/v1/public/",
                        "/api/v1/content/",
                        "/api/v1/catalog/",
                        "/api/v1/index-entries",
                    )
                )
                or engine.dialect.name != "postgresql"
                or len(request.url.query) > 512
            ):
                return await run(request)
            try:
                key, hit, state = await run_in_threadpool(lookup, path, request.url.query)
                if state == "wait":
                    for _ in range(5):
                        await asyncio.sleep(0.02)
                        hit = await run_in_threadpool(cache.get, key)
                        if hit:
                            state = "hit"
                            break
                failures = 0
            except RedisError:
                failures += 1
                if failures >= 5:
                    retry_after = monotonic() + 5
                response = await run(request)
                response.headers["X-Cache"] = "bypass"
                return response
            if hit:
                response = Response(hit.split("\n", 1)[1], media_type="application/json")
            else:
                response = await run(request)
                if response.status_code != 200 or response.media_type != "application/json":
                    return response
                if state == "miss" and len(response.body) < 512000:
                    try:
                        await run_in_threadpool(
                            cache.set,
                            key,
                            str(time() + 120) + "\n" + response.body.decode(),
                            ex=150,
                        )
                    except RedisError:
                        pass
            etag = '"' + sha256(response.body).hexdigest() + '"'
            headers = {"ETag": etag, "Cache-Control": "public, no-cache", "X-Cache": state}
            if request.headers.get("if-none-match") == etag:
                return Response(status_code=304, headers=headers)
            response.headers.update(headers)
            return response

        return handler
