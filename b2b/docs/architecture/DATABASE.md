# Database design — PostgreSQL

Status: target logical/physical design proposal, not a migration. Owner A. Before DDL, inspect existing models, Alembic heads, data/constraints, tables such as `companies`, existing catalog/content and auth. Map each proposed entity to KEEP/EXTEND/NEW/DEFER; never create parallel tables for an existing domain. Only implement migrations required for the current wave. Database/API design review is a gate before consumer implementation.

## 1. Conventions
- `id`: UUID (or existing PK type preserved); `*_id`: same type as referenced PK. `ts`: timestamptz UTC; `text`, `bool`, `int`, `bigint`, `numeric(p,s)`, `jsonb`. `!` required, `?` nullable. Default audit columns `created_at ts!`, `updated_at ts!`; mutable aggregate `version bigint! default 1`, check >0; actor columns when applicable. All FKs indexed if used for joins/deletes, restrict delete by default. Junction table composite PK unless noted. Do not silently change existing PK.
- Money `numeric(19,4)` with currency ISO code, no float; quantity `numeric(18,6)` and normalized unit. User prices separate from supplier prices. Check amounts >=0, qty >0, dimensions >0 where known. Null unknown. GTIN text (leading zero); validate checksum; no globally unique barcode until identity policy confirmed. Unique slug per canonical namespace; old slug redirect mapping. Status controlled by check/enum per existing convention.
- 3NF for core records, JSONB for versioned configurable section/canvas/evidence only, validated schema_version, not arbitrary state. Store media object keys not base64. No PostgreSQL large objects for ordinary images. No permanent full provider payload with PII by default.
- Public/private isolation through explicit projections + authorization; optional RLS defense-in-depth only with connection-pool tenant reset tests. Tenant scope from authenticated membership, never solely from request parameter. Shared catalog is platform owned, supplier-specific records scoped supplier.

## 2. Logical ERD
```mermaid
erDiagram
 USER ||--o{ MEMBERSHIP : joins
 ORGANIZATION ||--o{ MEMBERSHIP : has
 ROLE ||--o{ MEMBERSHIP : grants
 ORGANIZATION ||--o{ LOCATION : owns
 ORGANIZATION ||--o| SUPPLIER : represents
 PRODUCT ||--o{ SKU : contains
 BRAND ||--o{ PRODUCT : labels
 PRODUCT ||--o{ PRODUCT_CATEGORY : belongs
 CATEGORY ||--o{ PRODUCT_CATEGORY : groups
 SKU ||--o{ SUPPLIER_PRODUCT : offered_by
 SUPPLIER ||--o{ SUPPLIER_PRODUCT : owns
 SUPPLIER_PRODUCT ||--o{ PRICE_RECORD : history
 SUPPLIER ||--o{ CONNECTION : connects
 CONNECTION ||--o{ EXTERNAL_MAPPING : maps
 SUPPLIER_PRODUCT ||--o{ EXTERNAL_MAPPING : maps
 CONTENT_ITEM ||--o{ CONTENT_REVISION : versions
 CONTENT_REVISION ||--o{ CONTENT_REVIEW : reviewed
 CONTENT_REVISION ||--o{ PUBLICATION : published
 ORGANIZATION ||--o{ LEAD : requests
 LEAD ||--o{ CUSTOMER_REQUEST : has
 CUSTOMER_REQUEST ||--o{ REQUEST_ITEM : contains
 USER ||--o{ CONVERSATION : owns
 CONVERSATION ||--o{ MESSAGE : contains
 CONVERSATION ||--o{ AI_RUN : executes
 AI_RUN ||--o{ TOOL_RUN : calls
 AI_RUN ||--o{ APPROVAL : requires
 BUSINESS_PLAN ||--o{ PLAN_VERSION : versions
 PLAN_VERSION ||--o{ PLAN_ITEM : contains
 SEO_PROJECT ||--o{ SEO_RUN : tracks
 SEO_RUN ||--o{ SEO_FINDING : produces
```
Exact optionality (guest lead, platform org, system actor) and FK names validated with current domain. No FK from outbox polymorphic aggregate to arbitrary tables; use typed event validation. Physical ERD after inventory must include every accepted FK, nullable field, cardinality, constraints, index, lifecycle and ownership; export Mermaid + SQLAlchemy metadata/migration diff.

## 3. Data dictionary (target; A maps to existing schema)

Notation: `id` implicit as above, `→` FK; UQ unique. R1 core; R2 lead/solutions; R3 AI/SEO; R4 integration/analytics dependent. Stage assignment not authorization to create all tables now.

### Identity / organization (R1–2)
| Entity | Core columns | Constraints / notes |
|---|---|---|
| users | id, email text?, phone text?, status text!, auth_ref text? | normalized contact unique where set; at least one verified auth identifier per current auth |
| roles / permissions | id, code text!, name text! | UQ code per table |
| role_permissions | role_id→roles!, permission_id→permissions! | composite PK |
| organizations | id, name text!, type text!, tax_code text?, status text! | tax identifier normalization, uniqueness policy TBD |
| memberships | id, org_id→organizations!, user_id→users!, role_id→roles!, status text! | UQ org/user/role; scoped lookup |
| business_types | id, code text!, name text! | UQ code; 9 stable codes mapped from repo |
| business_profiles | org_id→organizations!, business_type_id→business_types!, goals jsonb?, budget numeric?, currency char(3)? | UQ org/type; private |
| locations | id, org_id→organizations!, name text!, address text?, region_code text? | index org, region; private address |
| sessions / verification | existing auth model; token_hash, expiry, revoked_at; verification status, actor, expiry | reuse auth; no raw token/OTP; separate document permissions |

### Catalog / supplier (R1)
| Entity | Core columns | Constraints / notes |
|---|---|---|
| companies/suppliers | id, org_id→organizations? (if used), code text!, display_name text!, website text?, status text! | UQ code; reuse `companies` if equivalent |
| brands | id, name text!, slug text! | UQ slug |
| categories | id, parent_id→categories?, slug text!, name text!, sort_order int!, status text! | UQ slug; reject cycles |
| products | id, brand_id→brands?, slug text!, name text!, description text?, status text!, published_at ts?, version bigint! | UQ slug; publication scope; no public price fields |
| product_categories | product_id→products!, category_id→categories! | composite PK + reversed index |
| product_skus | id, product_id→products!, internal_code text!, gtin text?, origin_code text?, pack_size text?, unit_code text?, shelf_life_value int?, shelf_life_unit text?, width_mm numeric?, height_mm numeric?, depth_mm numeric?, weight_g numeric?, dimension_source text? | UQ internal_code; gtin lookup; verified vs estimated dimensions |
| supplier_products | id, supplier_id→suppliers!, sku_id→product_skus!, supplier_sku text!, purchase_url text?, status text!, source_updated_at ts? | UQ supplier_id/supplier_sku; supplier+SKU can have multiple packaging offers if required |
| supplier_packaging | id, supplier_product_id→supplier_products!, unit_code text!, units_per_case numeric!, label text? | UQ supplier_product/unit; positive |
| media_assets | id, storage_key text!, mime text!, bytes bigint!, sha256 text?, visibility text!, status text!, alt text? | UQ storage key; public/private split |
| product_media | product_id→products!, media_id→media_assets!, sort_order int! | composite PK; order index |
| product_documents | id, product_id→products!, supplier_id→suppliers?, media_id→media_assets!, type text!, visibility text!, verified_at ts? | permissions; no public private certificates |
| product_segments | product_id→products!, business_type_id→business_types!, score numeric?, evidence_source text? | composite PK; provenance |
| price_lists / price_records | list: id,supplier_id→suppliers!, audience text!, currency char(3)!; record: id,list_id→price_lists!,supplier_product_id→supplier_products!, amount numeric!, valid_from ts!,valid_to ts?,source text! | **defer unless private pricing approved**; no overlaps for same scope; same supplier FK/service constraint |
| ranking_observations | id, sku_id→product_skus!, segment_id→business_types?, metric text!, period_start date!, period_end date!, value numeric!, sample_size int?, source text! | unique metric/sku/segment/period/source; separate sell-in and sell-out, suppress sparse data as policy |

### Content / publication (R1)
| Entity | Core columns | Constraints / notes |
|---|---|---|
| content_items | id, type text!, slug text!, status text!, published_revision_id→content_revisions?, version bigint! | UQ type/slug; revision must belong to same item (composite FK or guarded transaction) |
| content_revisions | id, item_id→content_items!, revision_no int!, title text!, body jsonb!, schema_version int!, seo_title text?, seo_description text?, source_note text?, author_id→users?, noindex bool!, created_by→users? | UQ item/revision_no; immutable after submission; body sanitized |
| content_reviews | id, revision_id→content_revisions!, reviewer_id→users!, decision text!, reason text?, reviewed_at ts! | reviewer authorization; immutable decision |
| publications | id, item_id→content_items!, revision_id→content_revisions!, action text!, actor_id→users!, published_at ts!, idempotency_key text! | UQ item/key; history; explicit unpublish |
| pages / page_sections | page id, content_item_id→content_items!; sections in revision body or normalized child rows with revision_id, section_key, type, position, config jsonb | no mutable draft content in public response; whitelist section types |
| navigation_items | id, revision_id→content_revisions!, parent_key text?, label text!, href text!, position int! | validate internal path/allowlisted external URL |
| collections / collection_products | collection id, content_item_id→content_items!; child revision_id, product_id, position | ensure published references in public projection |
| recipes / recipe_ingredients | recipe id, item_id→content_items!; ingredient id, revision_id, sku_id?, name text!, qty numeric!, unit text!; servings numeric! in revision | positive servings; source for conversion; allergens verified only |
| content_relationships / sources | id, revision_id→content_revisions!, target type/id or source_url, label, verified_at | validate polymorphic refs; no arbitrary fetch |
| redirects | id, old_path text!, new_path text!, status_code int! | UQ old_path; no redirect cycles or open redirects |

### CRM / partner / plans (R2+)
| Entity | Core columns | Constraints / notes |
|---|---|---|
| leads | id, org_id→organizations?, contact_name text?, contact_ref text?, source text!, status text!, assigned_to→users?, consent_id?, owner_scope text! | guest leads possible; encrypted/limited contact; private only |
| consent_records | id, subject_ref text!, purpose text!, policy_version text!, granted_at ts!, revoked_at ts? | append history; purpose separation |
| lead_activities / assignments | id, lead_id→leads!, actor_id→users?, type text!, occurred_at ts!, note text?; assignment has assigned_to, from/to | scoped, auditable |
| customer_requests | id, lead_id→leads!, type text!, status text!, details jsonb!, idempotency_key text! | RFQ, samples, docs, credit inquiry etc; scoped uniqueness; not order |
| request_items | id, request_id→customer_requests!, supplier_product_id→supplier_products?, qty numeric?, unit text?, note text? | positive if set; inquiry only |
| partner_profiles / partner_assignments | id, user_id→users!, region_code text?, status text!; assignment partner_id, location_id, valid_from, valid_to | unique active assignment per approved rule; least privilege |
| business_plans | id, org_id→organizations?, owner_user_id→users?, kind text!, status text!, current_version_id?, version bigint! | require owner or ephemeral guest flow, no anonymous durable data unless approved |
| plan_versions | id, plan_id→business_plans!, revision_no int!, inputs jsonb!, result jsonb!, schema_version int!, data_as_of ts?, provenance jsonb! | UQ plan/revision; immutable; deterministic calculator version |
| plan_items | id, plan_version_id→plan_versions!, sku_id→product_skus?, supplier_product_id?, qty numeric!, unit text!, input_unit_price numeric?, currency char(3)? | private user-entered cost, provenance; no order |
| outbound_clicks | id, supplier_product_id?, anonymous_session_ref?, occurred_at ts!, source text? | privacy-safe tracking; no claim of conversion |

### AI / SEO (R3+)
| Entity | Core columns | Constraints / notes |
|---|---|---|
| agent_definitions / agent_versions | id, code text!, active_version_id?; version id, agent_id, version_no, prompt_ref, tool_policy jsonb!, config jsonb! | UQ code, agent/version; immutable version |
| conversations / messages | conversation id, owner_user_id?, org_id?, agent_id?, status text!; message id, conversation_id!, role text!, content jsonb!, seq bigint! | UQ conversation/seq; auth and retention |
| ai_runs | id, conversation_id?, agent_version_id!, requester_id?, org_id?, run_kind text!, status text!, request_key text!, checkpoint_ref text?, started_at ts?, ended_at ts?, error_code text? | UQ scoped request_key; separate from checkpoint |
| ai_tool_runs | id, run_id→ai_runs!, call_id text!, tool_code text!, status text!, input_redacted jsonb?, output_ref text?, started_at ts?, duration_ms int? | UQ run/call_id; no raw secrets |
| ai_approvals | id, run_id→ai_runs!, action text!, target_revision_id?, target_hash text!, reviewer_id→users!, decision text!, decided_at ts!, expires_at ts? | exact revision/hash, one-time action; separate publish command |
| ai_usage | id, run_id→ai_runs!, provider text!, model text!, input_tokens int?, output_tokens int?, cost numeric?, currency char(3)?, status text! | quota reservation/settlement atomic; cost unknown allowed |
| knowledge_documents / chunks | document id, source_ref text!, visibility text!, org_id?, revision text!, status text!; chunk id, doc_id, ordinal, content text!, checksum text! | UQ doc/ordinal; ACL before retrieval; optional pgvector migration only when selected |
| ai_eval_cases / results / feedback | case id, suite text!, version text!, input jsonb!, assertions jsonb!; result id, case_id, run_id?, status, score?, evidence_ref; feedback message_id, user_id, rating | no production PII in test sets |
| seo_projects / seo_runs | project id, site_scope text!, status; run id, project_id, ai_run_id?, kind, status, source_version, evidence_ref | URL allowlist; metadata for audits/workflow |
| seo_findings / keywords / metrics | finding id, run_id, url, rule_code, severity, evidence jsonb; keyword id, project_id, normalized_query; metric id, keyword_id?, date, url, source, dimensions jsonb, clicks?, impressions?, position? | unique per source/dimensions/day, never invent keyword volume |
| seo_clusters / briefs / sources | cluster id, project_id, parent_id?, topic; brief id, project_id, run_id, target_url?, content_revision_id?, data jsonb, version; source id, run_id, url, fetched_at, evidence_hash | content module owns drafts; external evidence untrusted |
| geo_eval_cases / results | case id, question, locale, suite_version; result id, case_id, provider, model, timestamp, cited_urls jsonb, evidence_ref | conditional on public indexing + access |
| distribution_jobs | id, revision_id, channel text!, approval_id!, status!, idempotency_key!, external_ref? | per-channel approval, UQ key; defer actual send |

LangGraph checkpoint storage uses its own managed schema/namespace, retained separately; no content publication state derived solely from checkpoint. Avoid circular imports/foreign keys for cross-domain technical metadata unless justified.

### Integration / events / analytics (R1+)
| Entity | Core columns | Constraints / notes |
|---|---|---|
| integration_connections | id, supplier_id→suppliers?, provider text!, external_shop_key text!, secret_ref text?, status text! | UQ provider/shop; separate PKG and DT credentials |
| external_product_mappings | id, connection_id!, external_product_id text!, product_id→products!, synced_at ts?, status text! | UQ connection/external_product_id; external IDs as text |
| external_variant_mappings | id, connection_id!, external_variant_id text!, supplier_product_id→supplier_products!, external_product_id text?, synced_at ts?, status text! | UQ connection/variant; verify supplier matches connection |
| webhook_events | id, connection_id!, external_event_id text!, event_type text!, payload_ref text?, status text!, received_at ts! | UQ connection/event; verify signature before persist/process |
| sync_jobs / cursors | job id, connection_id!, kind, status, attempts, started_at, ended_at, counters jsonb; cursor connection_id, resource, cursor text?, watermark ts? | UQ connection/resource cursor; bounded batch |
| external_order_refs | id, connection_id, external_order_id, org_id?, source_updated_at | deferred; UQ connection/order, not checkout |
| outbox_events | event_id UUID PK, event_type text!, schema_version int!, aggregate_type text!, aggregate_id text!, aggregate_version bigint!, payload jsonb!, created_at ts!, published_at ts?, attempts int!, next_attempt_at ts?, last_error text? | pending partial index; payload no secrets; transaction with domain change |
| processed_events | consumer text!, event_id UUID!, processed_at ts! | composite PK; idempotency for durable consumers |
| jobs | id, kind text!, scope_ref text!, request_key text!, status text!, attempts int!, progress int?, error_code text?, result_ref text?, timestamps | UQ kind/scope/request_key; state guard; worker may use existing table |
| audit_logs | id, actor_id?, scope_ref?, action text!, resource_type text!, resource_id text!, correlation_id text!, outcome text!, occurred_at ts!, metadata_redacted jsonb? | append-only permission; retention |
| analytics_events / facts | event id, event_name, source, occurred_at, subject_ref?, dimensions jsonb; fact source/period/metric/grain/value/unit | consent & retention, provenance, dedup; no mock business metrics |

## 4. Index and transaction strategy
- Partial published product index `(updated_at DESC,id DESC) WHERE status='published'`; category join `(category_id,product_id)`; slug UQ; supplier mapping scoped UQ; normalized text/trigram index only after `EXPLAIN (ANALYZE, BUFFERS)` and benchmark. Stable cursor tuple with tie-breaker ID. For public search accents, persist normalized search text or valid immutable expression; test Vietnamese `đ/d`, punctuation and GTIN. No index every column.
- Content `type,slug` UQ, revision `(item_id,revision_no)` UQ, publication pointer lookup; lead `(org_id,status,updated_at DESC)`; messages `(conversation_id,seq)`; jobs `(status,next_attempt_at)` if needed; outbox pending `(next_attempt_at,created_at)` partial. Use query workload evidence, test migration locks.
- Admin publish: lock aggregate or compare expected version, verify reviewer & exact revision/hash, update published pointer/status, append audit and outbox in single transaction; no external network in DB transaction. Failed compare => rollback + 409/412; never publish event for zero updated rows.
- Customer request: validate scope+consent+items, unique idempotency key and request hash, persist lead/request/outbox; duplicate same payload returns same result; diff payload conflict.
- Import/sync: stage/validate small batches, upsert via scoped mapping; never overwrite owned field without rule. Audit rejected rows, no fake defaults. No live API during DB transaction.

## 5. Migration process / DoD
1. Inventory current schema, Alembic head, duplicate/orphan counts, table size, data ownership; attach schema diff/ERD and ADR. A is sole migration owner; one head unless repo explicitly supports multiple.
2. Expand (nullable/additive fields) → backfill idempotent bounded jobs → validate constraints → switch readers/writers → contract/remove in later PR only after verification. Consider concurrent indexes outside transaction when needed; migration scripts reviewed for locks and backups. Never destructive downgrade production blindly.
3. Test fresh DB upgrade, upgrade from representative prior revision, constraints/unique, authorization, rollback/recovery plan, no production seed of demo prices, restore rehearsal. Document migration command based on repo. No destructive test on live DB.
4. A delivers approved physical ERD + actual data dictionary + migration + query plan for current wave. C reviews isolation/backup; B reviews DTO mapping. Future tables remain design only until issue approved.
