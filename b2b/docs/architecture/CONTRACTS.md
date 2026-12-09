# API First & Event Contracts

Owner A, consumer reviewers B/C. Proposed routes below are logical examples, **not rename instructions**. Existing endpoints `/catalog/index-entries`, `/content/index-entries` and `@fudii/api-client` must continue working. Inspect actual OpenAPI/auth/versioning; use repository standard. Contract PR merges before consuming changes. Generate client from pinned schema if repo supports it; otherwise extend existing typed client with contract tests. A alone changes shared API schema/client outputs. Do not create duplicate package.

## 1. Conventions
- REST JSON, version existing prefix (examples `/api/v1`), OpenAPI operationId stable, typed request/response, UTC ISO8601, IDs opaque, consistent null/missing semantics. Currency decimal string or existing exact encoding, never float for business money.
- Public DTO allowlist, private DTO separate; no price fields (including hidden JSON), inventory, private docs/lead/AI or draft on public. Authenticated endpoints use server-derived identity/scope, permission per action/object. Validation length, enums, filters/sorts allowlist. List cursor opaque with stable sort and limit cap (e.g. 24 default, 100 max), existing SEO pagination compatibility.
- Error envelope proposed `{code,message,request_id,details?}` or current equivalent; 400/422 invalid, 401 unauthenticated, 403 forbidden, 404 missing/concealed private, 409 state/idempotency conflict, 412 stale `If-Match` if chosen, 429 throttled + Retry-After, 503 provider unavailable. No stack trace/PII. Use request ID across API, job, event.
- Mutation accepts expected_version/If-Match, idempotency key for commands with side effects; server stores request hash and outcome. 202 job with status URL; no success before durable accept. Retry only safe/idempotent operations.

## 2. Contract inventory
| Method/path example | Scope | DTO/behavior | Wave |
|---|---|---|---|
| GET /catalog/products | public | lightweight published list, q/category/brand/cursor; no price | W1 |
| GET /catalog/products/{slug} | public | SKU specs, media, supplier links; 404 unpublished | W1 |
| GET /catalog/categories, /brands | public | published taxonomy | W1 |
| GET /catalog/index-entries | public | existing sitemap entries canonical/lastModified | W1 |
| GET /content/pages/{slug}, /content/index-entries | public | published revision only, seo metadata | W1 |
| GET /content/articles, /recipes, /collections | public | published, typed DTO | W1+ |
| GET /admin/products/{id}; PATCH same | catalog permission | edit + version guard; draft/publish separate where required | W1 |
| POST /admin/content/{id}/revisions | content.edit | create immutable revision | W1 |
| POST /admin/content/{id}/review | content.review | revision_id, expected_version, decision | W1 |
| POST /admin/content/{id}/publish | content.publish | approved revision/hash + key; outbox | W1 |
| POST /admin/content/{id}/unpublish | content.publish | version + audit/outbox | W1 |
| GET /events/public | anonymous safe | SSE public change notifications | W1 |
| GET /events/private | authenticated | scoped SSE admin/partner/job | W1+ |
| POST /customer-requests | guest/auth per policy | consent, request kind, items; no sale | W2 |
| GET /admin/leads; PATCH /admin/leads/{id} | crm scope | list/assign/status | W2 |
| POST /solutions/food-cost | public or auth | user-supplied costs + deterministic result | W2/reuse |
| POST /plans; GET/PATCH /plans/{id} | owner | draft revision, version guard | W2 |
| GET /suppliers/purchase-links | public | verified destination links only | W2/reuse |
| POST /ai/conversations/{id}/messages | conversation owner | 202 run ID, idempotent | W3 |
| GET /ai/runs/{id}/events | owner | SSE AI run events | W3 |
| POST /ai/runs/{id}/cancel | owner | cancel request, terminal state explicit | W3 |
| POST /admin/seo/runs | seo.request | 202 job | W3 |
| GET /admin/seo/runs/{id}; POST /review | seo.read/review | evidence, revision/hash, approval | W3 |
| GET /jobs/{id} | job owner/scope | progress/error/result | W1+ |
| POST /integrations/{connection}/webhook | verified provider | validate/dedup, queue; actual signature per provider | later |
| POST /admin/integrations/{id}/sync | integration.manage | authorized 202 job | later |

Routes for user/auth, organization, partner and existing tools retain actual contracts; add only required endpoints with approval. Avoid changing WebMCP tool schemas without compatibility tests.

## 3. Representative payloads (proposal)
Public list item:
```json
{"id":"uuid","slug":"dau-oliu","name":"Dầu ô liu","brand":"Monini","thumbnail":{"url":"/media/abc.webp","alt":"Dầu ô liu"},"supplier_count":1,"version":12}
```
List response `{items:[],next_cursor:null,total?:number}`; exact total optional if costly. Public detail includes approved GTIN, pack size, origin, shelf life, supplier links, updated_at. No reference_price. Multiple suppliers: expose approved links per supplier; preserve singular existing `purchase_url` compatibility with explicit selection policy; never silently pick supplier if ambiguous.

Publish request example `{revision_id,expected_version,approval_id}` plus Idempotency-Key; response `{id,published_revision_id,version,published_at,propagation_status:"pending"}`. A successful DB commit is not proof that all caches are fresh. Preview private/no-store; public published only.

Food cost input: servings >0, ingredients [{name,quantity,purchase_quantity,purchase_price,unit?}], target_cost_percent 0<target<=100 if supplied. Verify unit consistency, exact decimal rounding, reject zero denominator. Price comes from user, never inferred. Reuse existing calculator schema and regression cases.

## 4. Domain events
Internal envelope `{event_id,event_type,schema_version,aggregate_type,aggregate_id,aggregate_version,occurred_at,correlation_id,payload}`. UUID event IDs are not chronological cursor; SSE uses monotonic stream cursor within channel (e.g. Redis stream ID). Internal event may have scoped metadata; public projection allowlisted separately. Do not forward raw outbox payload.

| Event | Produced by | Consumer / visibility |
|---|---|---|
| catalog.product.published/updated/unpublished | catalog | invalidate catalog/list/category/index; public safe ID/slug/version only if visible change |
| content.revision.published/content.unpublished | content | revalidate page, sitemap, collections; public safe projection |
| content.review.requested | content | admin scoped only |
| crm.lead.created/assigned | crm | private authorized staff |
| job.progress/completed/failed | worker | scoped job owner |
| integration.sync.completed | integration | private + individual catalog publication events if changed |
| ai.run.started/completed/failed | AI | scoped user/admin |

Event schema changes additive or new version; old consumers tolerate unknown event types and fields. At-least-once delivery, consumers idempotent; no ordering promise across aggregates. Per aggregate version reject stale event; gaps trigger refresh.

## 5. SSE / cache coherency contract
- `text/event-stream`, no-store, heartbeat comment, `id`, `event`, JSON `data`. One public connection per page/tab or shared implementation; private endpoint isolated; use existing same-origin secure cookie or authenticated fetch stream, never bearer in query string. Disconnect cancellation; bounded connection/buffer per instance/user; server reconnect guidance.
- Public event example:
```text
id: 1730000000000-0
event: catalog.product.updated
data: {"schema_version":1,"slug":"dau-oliu","version":12}

```
- Last-Event-ID replay within retention. Expired/unavailable cursor => `resync_required`, client refreshes authorized snapshot. Snapshot-to-stream race handled by subscribing before refresh with version comparison or cursor supplied with snapshot. Do not use single Redis consumer group to fan out to all API instances; each gateway needs broadcast/read cursor or fanout strategy.
- Pipeline: transaction commit → outbox dispatch → cache generation invalidation/revalidation → public notification; if Next cache invalidation fails, retry and client refetch versioned fresh API rather than stale snapshot; target eventual consistency and report failure. Unpublish/privacy revocation must not be served via stale public cache; design purge + fail-closed access policy; SSE not security boundary.
- AI events `run.started`, `tool.started`, `tool.completed`, `message.delta`, `artifact.ready`, `run.completed`, `run.failed`, `run.cancelled`; sequence per run, `run_id`, safe labels. Never stream hidden prompts, reasoning, secrets or unfiltered tool outputs. Persist final message once; reconnect snapshot/offset or clear resync, not duplicate text.

## 6. Contract freeze checklist
A publishes OpenAPI diff, event JSON Schemas/examples, error semantics, scopes, pagination and generated client diff; B/C sign off consumers; CI checks drift, breaking changes and public no-price. A maps every proposed route to current or new operationId and records deferred routes. Contract PR contains no unrelated business changes. No fake production endpoint to unblock UI; use test fixtures generated from contract. Changes after freeze require separate contract PR and fresh base.
