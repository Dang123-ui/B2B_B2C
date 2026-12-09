# DevOps, reliability & release engineering

Owner C. Audit Docker Compose, Nginx, GitHub Actions, environments and scripts already present. Reuse existing setup; no cloud selection, Kubernetes or extra infrastructure without ADR. A owns migration code; B owns app build/config logic; C owns deployment wiring, pipeline and runtime policy.

## 1. Runtime topology
- Next.js B2B/Admin/Creator (actual app names), FastAPI ASGI replicas, PostgreSQL, Redis cache, durable broker/event Redis isolated from cache eviction, Celery workers, optional object storage/CDN when approved, Nginx HTTPS reverse proxy. Dev can use existing Compose; production sizing, DB management, TLS and backups require owner decision.
- Separate local/staging/production secrets, DB, Redis namespaces/instances, storage buckets and provider accounts. Each Agent has isolated worktree and Compose project (`COMPOSE_PROJECT_NAME`/unique ports and volumes); never `docker compose down -v` shared environment. Network DB/Redis/worker private; only proxy published externally. Runtime users non-root where supported, pinned reproducible dependencies, health/readiness, graceful shutdown, resource limits.
- API pool budget from BACKEND. Worker concurrency separate from API; dedicated queues only if justified. Broker persistence/recovery, cache eviction policy separate; no assumption that Redis cache is durable. No public exposure of Celery dashboard/metrics.
- Nginx streaming location: HTTP/1.1 upstream (or supported equivalent), proxy_buffering off, cache off, read timeout above heartbeat, compression configured/tested for flush; no buffering of React streamed responses where needed. Secure headers and CORS/origin allowlists, upload limits, TLS. Validate actual config with `nginx -t`; no blanket disabling of cache for all routes.

## 2. CI/CD gates
| Stage | Gate |
|---|---|
| PR metadata | scope/ownership, issue link, base SHA, reviewers, no secrets |
| Backend | lint/type/unit; Postgres/Redis integration; API contract drift; migration fresh + previous revision; security negatives |
| Frontend | existing pnpm lint/typecheck/test/build; WebMCP tool tests; SEO no-price/404/sitemap; bundle check |
| AI/worker | deterministic tool/eval tests, provider disabled, checkpoint/retry/idempotency; live provider tests opt-in only |
| Integration | Compose isolated, e2e Admin→publish→B2B, cache/SSE, permission/tenant, health |
| SEO | `pnpm seo:lhci` existing thresholds SEO/accessibility >=95, performance >=90 warning; keep existing CI rules |
| Supply chain | secret scan, dependency/image scan, SBOM if existing; high/critical release gate |
| Staging | immutable image tag commit SHA, migrations one-shot lock, smoke, metrics, manual approval |
| Production | approved release, backup/restore verification, deploy, smoke, monitor, rollback runbook |

Use existing GitHub Actions workflow files and protected main; C owns workflows and deployment. A/B expose test commands or fixtures, C wires. Shared lockfile change serialized owner. No secret in fork PR; minimum GITHUB_TOKEN rights; pin third-party actions per policy. Never publish artifacts with PII. No unconditional deployment on Agent branch.

## 3. Observability
Structured JSON logs with request_id, job_id, event_id, deployment SHA; redact PII/secrets. Metrics: API throughput/p50/p95/p99/error, active SSE/reconnect/lag, DB pool wait/slow queries/connections, Redis hit ratio/memory, outbox oldest age/failed retry, cache invalidation delay, queue depth/age, worker failure, AI TTFT/total/tool errors/cost/token. Trace across request→outbox→worker→event→frontend with correlation ID. Health liveness no dependency checks; readiness checks essential dependencies without costly queries; degraded cache/provider reported separately. Alerts owner and action, not noise. Choose existing monitoring or minimal compatible stack after audit; no fixed vendor.

## 4. Performance and resilience acceptance (targets proposed, not measured)
- Test workload with k6 or existing tool: baseline 100 → 500 → 1,000 concurrent virtual users as exploratory levels, mixed catalog/detail/search/SSE and small write/AI workload. Specify hardware, dataset, duration, warm/cold cache, concurrency and provider mock vs real; never claim 1,000 users supported without evidence. Ramp then soak, isolate external provider spend. Report p95/p99, errors, throughput, DB pool, RSS, queue age. Define pass limits with owner before load run; proposed cached API p95 <=100 ms, uncached <=300 ms, publish-visible p95 <=2s healthy, error rate <1% excluding deliberate errors; web p75 LCP <=2.5s, INP <=200ms, CLS <=0.1. Lighthouse lab != real-user field metrics.
- Test Redis outage, worker kill/restart, provider timeout/429, duplicate outbox delivery, concurrent edits, old SSE cursor, 2 API replicas, Next cache invalidation failure, stale/unpublished content, recovery. No false success or data loss. Load test on staging, not production without permission.

## 5. Release / rollback / backup
- Before release: verify migration compatibility with old app version, current backups, change list, owner signoff, staging smoke; migration run once with lock; rollout health; old client compatibility. Prefer expand/backfill/contract; do not blindly downgrade DB. Roll back app image if schema compatible; forward fix or restore with explicit RPO impact for destructive migrations. Record deploy SHA/migration head.
- Backup PostgreSQL encrypted, retention and frequency approved, restore into isolated environment and verify counts, auth, catalog/content/outbox consistency. Object storage backup/versioning and lifecycle; secrets recovery procedure. RPO/RTO set by business; proposed MVP target RPO 24h/RTO 4h only for discussion, do not promise. More stringent targets require PITR/appropriate infra. Checkpoint/job retention separately.
- Runbook: unhealthy deployment → stop rollout, inspect health/logs, rollback app if safe; queue backlog → inspect age/worker, pause producer, replay idempotently; provider runaway → disable model/queue, revoke keys; public leak → unpublish, purge caches/CDN, disable serving affected route, preserve evidence; DB recovery → owner authorize restore, reconcile pending outbox/job/provider side effects. Record postmortem.

## 6. Deliverables
C produces actual Compose/CI inventory, environment map and secrets template (names only), isolated local setup, test and deploy runbook, observability baseline, release checklist and benchmark report. No production credentials or provisioning without permission. Record command output and NOT RUN items. Worker core/runtime integration with A gated by contract PR; C does not edit A migration/router or B app files without handoff.
