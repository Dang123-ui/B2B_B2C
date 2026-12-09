# Backend architecture — async, API-first, modular monolith

Owner A for domain/API/data core; C for worker runtime/AI integrations and infrastructure. Reuse FastAPI, PostgreSQL, Redis, Celery and current repo conventions; verify installed versions. No duplicate backend or microservice requirement.

```mermaid
flowchart LR
 UI[Three Next.js apps] --> API[FastAPI REST/SSE]
 API --> S[Domain services]
 S --> DB[(PostgreSQL)]
 S --> RC[(Redis cache)]
 DB --> O[Outbox relay]
 O --> E[Redis Streams / event distribution]
 E --> I[Cache invalidation + signed revalidation]
 I --> SSE[Public/private SSE gateway]
 SSE --> UI
 API --> J[Durable job admission]
 J --> W[Celery workers]
 W --> S
 W --> L[Provider adapters]
```

## 1. Domain boundaries
| Module | Owns | Dependencies |
|---|---|---|
| identity/organizations | auth, membership, permission | existing auth, no business imports |
| catalog | product/SKU/supplier/media/search/published projection | identity, media, event port |
| content | revision, approval, publishing, index entries | catalog public service, identity, event port |
| crm/partners | lead/request/assignment/consent | identity, catalog |
| solutions | cost, quantity, shelf, plans | catalog read, deterministic rules |
| analytics | metrics, provenance, read views | permitted facts, no raw model SQL |
| integrations | adapter ports and mapping orchestration | service interfaces; no direct cross-domain writes |
| seo | audits, briefs, evidence, requests | content service; no graph import |
| agents | graph/LLM/tools | public domain service interfaces |
| core | db, errors, auth middleware, events, cache | no imports from feature modules |

Router → application service → repository/domain; DTO separate from ORM. Transaction boundary in service/unit of work, not every repository method. Other modules use public service, not repository/table writes. No circular import; shared types limited to true contracts. Existing path mapping required before new files.

## 2. Async and concurrent workloads
- FastAPI ASGI + current async SQLAlchemy driver (asyncpg if compatible), HTTPX async connection pooling; lifespan resources initialized once per process, graceful close. Avoid blocking requests, file reads, synchronous ORM, CPU loops in event loop; isolate legacy sync and CPU workloads with bounded thread/process pools or worker jobs. Celery tasks may be synchronous; do not call async code unsafely across loops.
- AsyncSession per request/unit of work; no session sharing among concurrent tasks; each parallel DB task own session if justified. Pool budgets across all processes `api_replicas*workers*(pool_size+max_overflow)+worker_connections+admin_reserve <= db_connection_budget`; choose config via tests, reserve maintenance. No open DB transaction while streaming LLM, SSE or waiting external HTTP.
- Bounded timeouts, per-provider concurrency semaphore, cancellation, backpressure, max request size/rate. Never unbounded gather/create_task. Set query statement/lock timeouts; handle deadlock/serialization retries only for idempotent transaction. Avoid N+1 via eager/selectinload or projection queries; do not use ORM lazy loads in async serialization.
- HTTP read path: cache hit → small DTO; miss → indexed DB query, cache populate with version fence. Writes return after durable commit, not after long async work; 202 only after durable job admission. Do not use FastAPI BackgroundTasks for jobs requiring durability.

## 3. Durable jobs and event delivery
C owns Celery runtime, task routing, queue configuration, worker tests. A owns DB jobs/outbox schema and transaction admission. Agree stable `job_id` and event contract before wiring.
- Queues `default`, `integration`, `ai`, `media` logical separation only when use case; concurrency/time/memory limits per workload. Broker and cache separate instances or isolated deployment/config with memory policy protecting durable data; Redis DB numbers alone do not isolate memory/eviction.
- Persist job state and outbox before dispatch; relay with leases or `FOR UPDATE SKIP LOCKED` in short transaction, dispatch idempotently; recovery sweeper for stranded records. Acknowledge only appropriate after work; retries bounded exponential + jitter, classify transient/permanent, failed state and manual replay. Do not promise exactly-once delivery; dedup via job/event keys, unique constraints and external provider idempotency if supported. External unknown outcome needs reconciliation before retry.
- States queued/running/waiting_review/succeeded/failed/cancel_requested/cancelled; terminal state cannot regress. Progress meaningful, bounded, scoped. Timeout, max attempts, run duration and result retention. LangGraph pause releases worker; resume via authorized separate job.
- Outbox publish DB mutation + event atomically; durable consumer dedup; replay beyond retention from DB snapshot. Redis Streams fanout each gateway instance rather than competing consumers for public broadcast. Event dispatcher errors must surface in metrics and Admin status.

## 4. Realtime and cache
A: event projection, cache invalidation, SSE route and auth; B: shared client, Next revalidation endpoint and UI refresh; C: worker relay runtime, Nginx, monitor. Contract handshake with idempotency/version.
- Public published read cache only. Cache-aside key `pub:<resource>:<normalized-filter>:<generation>`; generation per aggregate/list namespace; version fencing to prevent stale fill race. Canonical filter keys bounded; TTL 5 minutes retained as fallback from current docs; shorter TTL or no-cache for sensitive state, no private public CDN. Use single-flight/lock with expiry and jitter to avoid stampede; degrade to DB with bounded load if Redis unavailable.
- Publish: verify permission/version/approval → PostgreSQL commit with outbox → relay → generation bump, invalidate impacted detail/category/brand/home/collection/search/index entries → signed Next.js invalidation → notify SSE. Event retries on failures; SSE client refetches versioned authoritative snapshot. Next cache not necessarily instant across replicas; shared cache/invalidation or broadcast to each replica. No guarantee until measured.
- Unpublish/revoke: prioritize fail-closed public projection and purge at every relevant cache/CDN; no stale-if-error for restricted content. Draft never cached publicly. Separate preview auth/no-store. Define operator recovery for stuck invalidation and public status alert.
- SSE limits: heartbeat 15–30s proposed; proxy no buffering, timeout above heartbeat; bounded connection count, buffer, replay retention; Last-Event-ID and resync fallback, public event excludes private/price. Do not hold DB sessions for stream. Client close frees resource. Test two API replicas, reconnect, duplicate/out-of-order, Redis failure and recovery.

## 5. Catalog/search performance
- Lightweight list projection, bounded cursor pagination, stable sort. Detail route loads SKU/media/suppliers only; related article optional independent query. No base64 image/API payload; URLs through storage/CDN. Index published/filter/search using query plans; test accents and GTIN. Initial PostgreSQL FTS/trigram or existing implementation; no Elasticsearch by default.
- Import real catalog through validated idempotent import: source hash, counts, rejects, missing URL/image flags. Do not treat all products as imported country origin or seed sample prices. Do not match two suppliers by similar name alone.
- API SLO proposed p95 cached catalog <=100 ms, uncached <=300 ms (server-side under declared workload); publish→visible p95 <=2 s in healthy stack. Include stale/failure and connection behavior, not just happy-path benchmark. Baseline actual hardware before approval.

## 6. Acceptance tests
A: fresh and upgrade migration, auth/tenant/role negative tests, contract snapshots, public no-price/draft, concurrent edits conflict, identical idempotency request returns same result; mutation rollback no event; duplicate relay event, cache stale fill, unpublish, disconnected/replayed SSE; 2 clients see correct published version. C: job retry/cancel/restart/provider disabled, queue overload, proxy flush, restore; B: e2e Admin→B2B. Every failed dependency explicit; do not return hardcoded success. API documentation and actual test results attached to PR.
