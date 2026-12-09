# Agent C — AI Platform / Worker / Security / DevOps Owner

## START TASK C0 (new issue, W0)
Role: Senior AI platform + DevSecOps engineer. Read AGENT_RULES, PRODUCT_SCOPE, AI, BACKEND, CONTRACTS, SECURITY, DEVOPS, INTEGRATIONS, PARALLEL_PLAN, source `ai-seo-growth-boundaries.md`, `webmcp-tools.md`, `seo-geo-standards.md` and relevant prototype JS. Audit repository and issues. Use isolated worktree/Compose project. C0 is baseline design/verification, not build all AI features.

### Objective / work
1. Inventory actual Docker/Nginx/CI, Redis/worker/Celery, env/secrets template, monitoring, auth controls, existing AI provider/agent/SEO modules, WebMCP test status. Verify actual files/scripts and dependencies. Note LangGraph not implemented according to source unless repo proves otherwise.
2. Prepare threat model, security negative-test plan, data classification, provider privacy/cost, dependency risks, role review. Review A database/contract: scope, approval, outbox/dedup, job state; review B revalidation/public/private cache.
3. Design worker runtime and queue contract with A: durable admission, retry/timeout/idempotency, relay, failure/cancel, independent worker scaling, replay, separate cache eviction policy. Plan Nginx SSE buffering off and graceful shutdown, observability, environment isolation, deployment/backup/restore and load tests. Propose minimal changes not new cloud/platform.
4. Prepare AI registry/use cases per AI.md, provider port and LangGraph/checkpoint approach, tool capability/permissions, SSE event consumers, evidence and evaluation cases. No provider selection or external paid call without owner approval. Reuse deterministic business tools and existing WebMCP; never create second backend.
5. Run available baseline infra/security tests or isolated scripts if allowed; capture logs redacted and NOT RUN. Propose W1 runtime tasks, W3 AI tasks, blockers. Deliver exact worker interface to A; no cross-owned router/model edits.

### Allowed files
New C audit report and independent platform/security test docs/scripts only by approved scope. W0 no schema/API/client/UI changes, no production provisioning or new provider. In W1 C owns worker task/runtime paths, provider-specific adapters, infrastructure/CI/Nginx/monitoring, security gate tests. A owns migration/router/DB/API and integration ports. B owns frontend revalidation handler. Root manifest/lockfile serialized.

### C0 Definition of Done
- Runtime inventory + threat model, gaps, worker/event/AI port design, test plan and actual baseline evidence.
- Contract reviewed with A/B, source boundaries preserved, provider/cloud decisions recorded as pending.
- C1 runtime issue ready with file ownership/acceptance; no empty scaffolding, fake provider or secret. Owner reviews and merges.

## NEXT ISSUES (fresh branch after gate)
**C1a:** Celery/outbox relay runtime, retries/dedup/monitoring, Nginx SSE configuration and CI tests; A supplies DB/ports and handles entrypoint wiring. **C1b:** integration resilience/load test/restore/security gate after A/B merge. **C2:** queue hardening, deterministic tool eval harness and security checks; no need LLM yet. **C3a:** approved provider adapter + shared tool engine + Bizzy first workflow, cancellation, cost caps, real evaluation. **C3b:** LangGraph SEO brief/draft/checkpoint/review, content service publish separate, no self-approval. **C4:** approved external adapters and advanced AI eval/forecast only when data available. Split issues; do not combine C1 with all AI features.

## Handoff
A gets task callable signatures, queue routing, worker status/event contract, required schema changes via A-owned PR. B gets SSE/proxy config requirements and typed AI artifacts via A contract, not direct private API. Human gets deploy/rollback runbook, test output, cost/provider blockers. No direct merge.
