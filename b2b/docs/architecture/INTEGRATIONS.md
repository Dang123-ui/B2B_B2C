# Integration architecture — Haravan & provider ports

Owner A for mappings/domain contract; C for provider adapters/runtime; B for external link UI. Current scope **no direct sales**. Prepare two separate Haravan connections (Phát Kiến Gia, Đồng Thắng); no claims about available API endpoints/scopes until official docs and credentials verified. No Ecomobi, banking or payment integration. No external network/credentials without authorization.

## 1. Adapter contract (logical, not official Haravan API)
- Connection `{connection_id,supplier_id,provider,external_shop_key,secret_ref,status}`. External IDs strings scoped per connection; product and variant mapping separate. Product master internal ID stable; SKU verification via GTIN/manual review, never auto-merge by name alone.
- Port capabilities: `list_products(cursor)`, `list_variants(product,cursor)`, `get_purchase_link(mapping)`, optional `list_prices`, `list_inventory`, `list_order_refs`, `verify_webhook`, `normalize_event`; capability registry indicates supported/authorized methods. Unsupported fails explicitly. Interface only when a current use case requires; no placeholder success.
- Field ownership: FOOD2BIZ owns taxonomy, descriptions/SEO additions, business segments, published projection; Haravan/supplier owns actual external product/variant, official transaction prices/stock/orders; user owns input cost. Never expose imported private prices public. Conflicts staged/reviewed. Missing/unknown != zero. No direct checkout API calls; redirect only verified allowlisted HTTPS links, no sensitive query params. Multiple offers explicit choice.

## 2. Sync and webhooks
Authorized connection onboarding, scoped token/secret, read capability check. Initial paginated pull with bounded batch, idempotent upsert, cursor/checkpoint, provenance/source timestamp, error/quarantine. Incremental sync by verified provider semantics; handle deletions/unpublish by policy, do not erase curated fields. Rate limits/429/Retry-After, timeout/backoff, concurrency per store. No external HTTP in DB transaction. Webhook validate official signature over correct raw body and replay rules, connection mapping, event ID dedup, durable intake then job, return correct status. Do not invent signature algorithm. Reconcile periodic sync for missing/duplicate events. Separate shop credentials and logs.

## 3. Other adapters
| Adapter | Scope | Gate |
|---|---|---|
| LLM/embedding | chat, workflow, structured output | provider/model, budget, privacy approval |
| Search Console/Bing | SEO evidence/measurement | site verification + OAuth scopes |
| GA4/analytics | if business approves | consent, access, retention |
| Facebook/TikTok/Zalo/Email | draft distribution per approved channel | account permission, approval version, rate limit, dedup, unsubscribe where appropriate |
| POS | sell-out, inventory/lot data | separate data source agreement; no assumption Haravan provides it |

External provider adapters cannot directly mutate cross-domain tables. Use public services, queue, audit. No arbitrary model-generated URLs. Store minimal data, redact raw logs. Unknown publish/send outcome => reconcile, not blindly retry. No social ad spend automation in this scope.

## 4. Acceptance
Two isolated fake adapters in tests only (overlapping external IDs, no cross-store collision); deterministic mapping, idempotent replay, permission, token isolation, rate limit/error, unsupported capability, no price leak, stale source flag. Live integration only after official API documentation/scopes and approved sandbox credentials; record actual capability matrix and tested endpoints then. Link-only feature can work before API access. Do not report live Haravan sync until tested against both actual stores.
