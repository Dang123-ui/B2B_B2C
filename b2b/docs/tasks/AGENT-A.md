# Agent A — Database & API/Backend Owner

## START TASK A0 (new issue, W0)
Role: Senior data engineer + backend architect. Read root AGENTS/CLAUDE, AGENT_RULES, PRODUCT_SCOPE, DATABASE, CONTRACTS, BACKEND, SECURITY, INTEGRATIONS, PARALLEL_PLAN, HTML VFS + source md. Audit current repository and active issues first. Work on assigned branch/worktree only; no edits to other agents' folders.

### Objective / work
1. Inventory actual schema/ORM, Alembic heads, DB extensions, seeds, API/OpenAPI, domain modules, auth/require_permission, services, cache/jobs/outbox and existing tests. Map current vs desired tables, routes and prototype features KEEP/EXTEND/NEW/DEFER/TBD. Include counts/orphans/duplicates only from safe local data, not prod.
2. Design physical and logical ERD for approved domains: tables/columns/types/null/default, PK/FK/cardinality/unique/check/index, owner/scope, revision/consent/retention, two-store external mapping, no price public, migration dependencies. Identify which existing `companies`/catalog/auth/content tables reused. Document query shapes and indexing evidence or plan.
3. Produce W1 schema migration plan (expand/backfill/validate/contract), transaction boundary for publish + outbox, concurrency/idempotency, job admission, cache generation and public/private projection. Don't run destructive DDL or create future tables yet.
4. Freeze W1 OpenAPI/DTO/error and event JSON schemas/ports (public catalog/content, admin revision/publish, event stream, worker relay/cache revalidation). Preserve existing API and WebMCP contracts; no prices, no checkout. A owns generated API client if actual repo uses it. Publish diff for B/C review; don't change existing API version without ADR.
5. Review conflicts in source (demo price vs no-price; FUDII naming; supplier scope; approval roles); register decisions with owner. Give B/C exact contract version and test fixture schema. Record candidate W1 tasks in issue, not automatically create/merge without permission.

### Allowed files (resolve actual paths before coding)
New A audit report, database design/contract proposal docs assigned by owner, OpenAPI/event schema files and generated client only in approved contract PR; read-only rest. W0 no production migration or feature implementation. Do not edit frontend, AI graph/worker runtime, DevOps or root rules. A owns migrations, backend routers/core and modules in subsequent wave; any shared lockfile update serialized.

### A0 Definition of Done
- Actual schema inventory + approved physical/logical ERD and data dictionary, gap list, ownership; explicit unresolved items and test evidence.
- W1 contract diff, backwards compatibility and B/C review; current endpoints and no-price contract preserved.
- Migration plan and concurrency/event/cache consistency design reviewed by C; no destructive changes.
- Separate PR(s) with base SHA, files, commands/output, blockers, next issues; owner merges. No coding W1 before gate.

## NEXT ISSUES (only after A0 merge, create fresh branch)
**A1a:** implement approved additive migration, catalog and content revisions/publish + auth/no-price, outbox transaction, cache/SSE APIs/ports. Tests fresh+upgrade, query plans, stale version, no-price/draft, idempotency, rollback. **A1b** separate wiring after C runtime PR if needed: relay and signed revalidation integration, end-to-end version consistency. **A2:** RFQ/lead/consent, cost/plan/supplier service. **A3:** AI runs/approvals/messages, SEO metadata/content workflow APIs and schema. **A4:** partner, integrations mappings, analytics only as approved. Split into reviewable issues, not one mega PR.

## Handoff to B/C
Share operationIds, DTOs/events schema version, actual test command, migration head, allowed public fields, auth scope and errors, provider-independent ports. If B/C request new field, use contract change PR. A reviews consumer compatibility, C reviews security/DB recovery. No direct merge.
