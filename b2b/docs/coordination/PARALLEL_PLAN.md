# 3-Agent parallel execution — ownership, dependencies and merge gates

**Objective:** maximize independent work, not guarantee zero conflicts. Repository not inspected; actual paths must be mapped at W0. A = Data/API/backend, B = Frontend, C = AI/worker/security/DevOps. Owner (human) reviews/merges; agents use GitHub issues/PRs and do not directly edit another agent's files. Do not assign all 3 to a single mega issue.

## 1. Ownership matrix
| Area (map to actual repo) | Writer | Review/consumer | Rule |
|---|---|---|---|
| ORM models, Alembic config and migrations, seed/import | A | C security/restore, B DTO | A sole migration writer, one head |
| `backend/app/modules/**`, API routes, `core` DB/auth/cache/SSE | A | C, B | C requests port or policy, A wires |
| OpenAPI/event JSON schemas, shared `@fudii/api-client` and generated types | A | B+C | contract-only PR before consumers |
| `apps/web-b2b`, `apps/web-admin`, actual third app, shared UI/event-client | B | A+C | B sole writer, no edits generated client |
| Next revalidation handler, SEO/GEO and WebMCP UI | B | A+C | signing/event contract with A |
| `backend/app/agents/**`, AI provider adapters, Celery task definitions/runtime | C | A | A owns persistence/schema and API |
| `backend/app/integrations/**` provider-specific adapters | C | A | port and data mapping A, adapter C |
| Docker/Nginx/CI/CD/monitoring, root env template | C | A+B | owner reviews env var additions |
| Domain tests vs UI tests vs AI/infra tests | A/B/C respectively | peer | test folders explicit, no shared fixture edits concurrently |
| root dependency manifests/lockfiles, backend entrypoint/router registration, shared test config | designated writer per file | all | A owns backend entrypoint/deps by default; C owns root pipeline/env; B owns frontend workspace dependency request; serialize lockfile changes with owner-approved separate PR |
| canonical architecture docs, ADR, root AGENTS/CLAUDE | human/assigned owner | all | no simultaneous rewrite; each agent may add isolated audit report |

If existing structure places worker/agent code under modules or app, assign file-level ownership in issue. File allowlists enforced by PR checklist or CI script if already supported. No broad autoformat across repo. Schema and client generated from one contract; do not regenerate separately in B/C branch. Dependencies shared lockfiles: request change (package/version/reason/security/license); designated writer updates manifest + lockfile together in a short standalone PR, all rebase.

## 2. Parallel work by waves
Each cell is a **separate issue/branch** (IDs below are suggested labels, not existing GitHub IDs). W0 starts concurrently. W1+ starts only from new baseline main. Within a wave contract changes and wiring may require sub-PRs, not silent edits.

| Wave | Agent A | Agent B | Agent C | Gate |
|---|---|---|---|---|
| W0 — start now | A0 inventory actual DB/API, gap mapping, physical ERD, W1 contract freeze PR | B0 audit routes/components, tokens, SEO/WebMCP baseline, isolated UI tests/design mapping | C0 audit Docker/worker/AI/auth/CI, threat model, provider/queue decision proposals, baseline tests | owner reviews database/contract and scope; record base SHA |
| W1 — first vertical slice | A1 migration + catalog/content published/revision/publish APIs, outbox/cache/SSE port | B1 componentization, server catalog, Admin editor/preview/publish, event client/revalidation | C1 worker relay/queue runtime, proxy SSE, CI/security/load skeleton with real checks | Admin→commit→event→B2B, draft/private no leak |
| W2 — tools and leads | A2 RFQ/lead/consent, deterministic cost/plan APIs, supplier links | B2 request forms, calculator, plan view, partner shell by actual scope | C2 job lifecycle resilience, security tests, AI tool evaluation harness | real RFQ/plan and scoped access; no checkout |
| W3 — AI first release | A3 AI run/message/approval, SEO/content workflow persistence and contracts | B3 Bizzy streaming UI and Admin SEO review/run UI | C3 provider port + Bizzy/SEO graph, tools, checkpoint, tests | live approved provider + one Bizzy and one SEO workflow; otherwise blocked release, not fake success |
| W4+ | A4 partner/analytics/mapping service | B4 more canvas/expert/partner views | C4 adapters, advanced AI/SEO/ops | source data, permissions and feature ADRs |

### W0 precise boundaries (can run immediately)
A0 produces `docs/audits/A-data-api.md` (or agreed new path), approved ERD/data dictionary mapping existing schema, contract diff, migration proposal; no destructive DDL. B0 produces `docs/audits/B-ui-seo.md`, screenshot/design inventory, baseline regression commands and optional isolated test-only component fixture; no new production API assumptions. C0 produces `docs/audits/C-platform-security-ai.md`, runtime inventory, security/DevOps plan and optional independently owned test script; no provider or production credential. W0 changes to shared contract/client are A-only and reviewed by B/C. If existing Issue already implements something, mark KEEP and propose smallest next gap.

### W1 merge strategy (avoid dependency deadlock)
1. Freeze contract and schema plan at end W0. A1 starts migration and domain APIs, B1 builds presentational components + typed consumer tests from frozen contract (fixtures test-only), C1 implements worker/proxy/CI in owned files against frozen ports. All 3 run in parallel.
2. If API/worker entrypoint needs cross-wiring, C sends callable/task contract to A; A owns registration PR. C can test worker in isolated test harness. Do not make A depend on C's unmerged module import; either merge compatible worker adapter first or gate registration in a separate A1b after C1a. No temporary import stub returning success.
3. Preferred merge sequence: A1a schema/domain/API → C1a runtime/relay/proxy → A1b wiring if necessary → B1 UI/revalidation → C1b integrated CI gate or separate small fix PR owned by relevant file owner. B may merge earlier independent component PR if no unavailable runtime dependency. Rebase and run checks after each predecessor; owner chooses based on actual dependency DAG.
4. End-to-end gate uses real PostgreSQL/Redis/worker/API, not mocked runtime. C runs integration suite, B owns e2e UI test, A owns backend consistency tests. Both new and open B2B tabs show approved version; old SSE cursor resync; unpublished/draft no leakage; audit events valid. W2 starts only after gate or explicit owner exception for independent work.

### W2/W3 gates
For each wave A publishes contract diff first if new endpoints; B/C can build independent work from frozen prior baseline. W3 graph code can be developed/tested offline while A writes persistence, B UI uses typed fixtures. Real AI release blocked until approved provider/API key + budget + actual tests. Merge order schema/API → runtime/workflow → frontend integration → release gate, with same separate wiring PR when required. After any merge create new task/branch for new scope, do not extend merged issue.

## 3. Worktree / environment example
Use existing repo scripts; adapt shell/paths. Human assigns issue IDs and base SHA; no guessed remote changes.
```bash
git fetch origin
git worktree add ../food2biz-a -b feat/<issue-a>-data-api origin/main
git worktree add ../food2biz-b -b feat/<issue-b>-frontend origin/main
git worktree add ../food2biz-c -b feat/<issue-c>-platform-ai origin/main
```
One Agent per worktree; separate env files (ignored), compose project names `f2b-a/b/c`, distinct ports/DB/volumes. Shared Docker images fine, never shared mutable DB. Each branch has recorded base SHA. Before PR merge, owner requests rebase/merge main per repository policy, rerun tests; no force push others.

## 4. Cross-agent handshake
Issue comment format:
```text
Owner: A/B/C | Wave: Wn | Base SHA: ...
Allowed files: ... | PR: ... | Status: ready / doing / blocked / review / merged
Contract version / migration head: ...
Done + evidence: ...
Dependency needed from: ... | Proposed interface/acceptance: ...
Next handoff: ...
```
Contract change request: reason, OpenAPI/event/schema diff, backward compatibility, affected consumers, test; A owns next PR, B/C approve contract before implementation. Security issue: C reports, relevant owner fixes; no unrelated code edits. If ownership collision, split PR or assign one writer in issue. Never claim a message was delivered without actual GitHub access.

## 5. Owner merge checklist
- Confirm issue scope, one writer per touched file, no new migration head/client drift/lockfile conflict, PR based on correct SHA, no secret/demo data.
- Review A schema constraints/indices/auth and actual migration; B UI/SEO/no-price/streaming; C retry/idempotency/proxy/security and AI disabled state. Require independent reviewer when possible.
- CI pass; unresolved tests explicit; integration gates complete for release. Merge via repository policy. Close issue, record main SHA, notify dependents in issue; create next issue from current main.

## 6. Capacity and risks
C has broad responsibilities; keep C0 audit only, C1 runtime first, AI graph only W3, defer extras. A is contract bottleneck: small contract PRs and early B/C review. B avoids speculative backend via UI audit/component tests first. Cannot guarantee conflict-free merges without repo inspection, disciplined ownership and baseline freeze. No dates/time commitments until actual inventory. If one Agent blocked by contract, do independent tests/design/audit in owned scope rather than invent API or provider.
