# AI architecture & feature registry

Owner C for AI runtime/graphs/tool adapters and tests; A owns persistent schema, domain services, API/authorization; B owns UI, streams and public WebMCP. One engine, multiple expert/skill configurations, no need to create a model/backend for every specialist. MVP uses Gemini API through a provider-neutral adapter, structured PostgreSQL data through authorized domain APIs, and selected upstream business capabilities (section 9). No RAG, embeddings, vector database, document ingestion/indexing, Knowledge Center or fine-tuning in MVP. These are excluded, not implementation backlog items unless separately approved. Source prototype `core.js`, `ai.js`, `canvas.js`, `tools.js`, `dash17.js`, `ai-data.js` plus `ai-seo-growth-boundaries.md`, `seo-geo-standards.md`, `webmcp-tools.md`. All production implementations below need review and actual data. AI SEO LangGraph not yet implemented according to source; WebMCP 11 tools documented, Inspector/Evals not run.

## 1. Architecture
```mermaid
flowchart LR
 UI[Bizzy / Admin SEO / Partner UI] --> API[FastAPI AI API]
 API --> R[Run service + auth + quota]
 R --> G[Agent orchestrator / LangGraph as needed]
 G --> P[Versioned expert prompts + approved skills]
 G --> M[LLM provider port]
 M --> GEM[Gemini API: initial provider]
 G --> T[Tool registry: typed + authorized]
 T --> S[Domain public services]
 S --> DB[(PostgreSQL)]
 S --> O[Deterministic calculation / planning / optimization]
 G --> J[Celery + checkpoint for durable workflows]
 G --> E[Run stream]
 E --> UI
 J --> H[Human review / explicit commands]
 H --> S
```
Interactive chat short async run vs durable worker run: choose one execution owner per run; for reconnect/resume keep durable status and event offset. Avoid holding HTTP DB transactions during LLM. Long SEO/content/media tasks through Celery; `interrupt()` with durable PostgreSQL checkpoint, release worker, resume separately after approval. Graph cannot publish directly; domain service owns approval and publish. No graph import in domain modules.

### 1.1 MVP answer and data policy

- Product and company-specific facts come from PostgreSQL-backed domain services: catalog, product details, categories, published recipes/articles, approved policies, contacts, links and permitted metrics. No direct SQL or unrestricted data access by the LLM. Public Haravan purchase links are verified by the catalog service; FUDII does not take orders or payments.
- Expert prompts supply role, method, decision rules and output format, not verified company facts. Gemini may provide general culinary/business/marketing suggestions, clearly marked as suggestions or assumptions when not supported by available data. Do not invent recipes as verified, SKU compatibility, allergens, origin, shelf life, food-safety limits, policies, prices, stock or analytics. Ask for missing inputs or mark the affected result unavailable. Do not imply an absent SOP or certificate exists.
- Ordinary catalog/article/recipe search via typed APIs remains in scope; this is not a document RAG pipeline. Keep the existing WebMCP `search_knowledge` contract for published article/recipe lookup; do not introduce a knowledge base behind it.
- Fast path: direct structured lookup for exact facts; one specialist invocation for ordinary consultation; only load the selected expert and relevant reviewed skills. Batch product reads, bound result size, use indexed search/filters and cache only scope-safe published data with invalidation on publication changes. Do not fan out to every expert or run a graph for simple requests. Stream user-facing text/typed UI events; distinguish pending proposals from validated results. Benchmark actual latency and token use before setting production SLOs.

## 2. Feature registry — prototype-based targets
| ID | Capability | Detailed behavior / output | Dependency |
|---|---|---|---|
| BZ-01 | Intent and context | classify business type/multi-role, parse budget/area/location/guests/servings, negation and goal, ask missing fields; typed intent + confidence | catalog taxonomy, customer context |
| BZ-02 | Product discovery | natural-language lookup, filters, compare specs, substitution, usage, origin/doc links, supplier purchase links, catalogue | published catalog and article/recipe APIs, verified links |
| BZ-03 | Planning | list SKUs/qty, budget constraints only with authorized/user-entered costs, compare plans, prepare RFQ | deterministic planning API, consent |
| BZ-04 | Navigation/handoff | open allowed internal route, choose tool/expert, regional contact, confirmed lead | route registry, expert scope |
| BZ-05 | Conversation | context/memory, scoped history, structured cards, streaming, cancel/reconnect, follow-up | AI API, retention, SSE |
| BZ-06 | Voice | Vietnamese STT/TTS, fallback text, permission/consent | browser capability or approved provider |
| EX-01 Navigator | Website assistant | find page, article, product, catalogue, tool; safe route/action | sitemap, catalog, content |
| EX-02 Chef | Culinary advisor | recipe discovery, ingredient substitution, menu/buffet/drinks, scale servings, SKU link | verified recipes, unit conversion, allergy info if verified |
| EX-03 Biz | Business advisor | food cost, suggested price, gross margin, menu engineering, combos/AOV | user costs, sales data for popularity |
| EX-04 Mark | Customer marketing | caption, launch plan, promotions, loyalty, content draft | brand rules, user goals; no auto-post |
| EX-05 Ops | Operations | checklist, FIFO/FEFO, storage, peak-hour process, food safety knowledge | approved SOP if available; general advice otherwise; lot data for actual alerts |
| EX-06 Pro | Product advisor | compare product, pack size, origin, application, docs, substitution | catalog facts, sources |
| EX-07 Partner | Partner advisor | policies, scripts, objections, opening outlets, training, estimated compensation only with approved formula | partner permissions/policy |
| CAN-01 | Smart Shelf Studio (mini mart) | shelf dimensions, levels, facings, capacity, place/replace SKU, gap, quantities and plan comparison | actual width/depth/height and pack data; estimated marked |
| CAN-02 | Smart Basket (grocery) | test assortment, categories, quantities, constraints, alternate plan, RFQ | catalog, input price or count limit |
| CAN-03 | Mother & Baby zone | checkout/breakfast/family/gift zones, audience, product grouping | validated category and segment |
| CAN-04 | Origin Explorer (import shop) | country/brand/segment mix, missing origin, documents, assortment | origin & source data |
| CAN-05 | Menu Studio (restaurant) | recipe, servings, ingredients, unit/case conversion, cost/target price, monthly needs | recipe/cost engine |
| CAN-06 | Buffet planner (hotel) | stations, guests/days, selection rates, ingredients/case, estimate and RFQ | recipe, portions, user costs |
| CAN-07 | Beverage Studio (café) | per-glass formula, yield, cost, seasonal menu, cross-sell | recipe/cost engine |
| CAN-08 | Meal Planner (industrial) | weekly menu, servings/day, budget/meal, aggregate ingredients | recipe, verified constraints |
| CAN-09 | Distribution planner (dealer) | outlet mix, allocation, focus SKUs, quantities; demand/credit if data available | outlet and supplier data, approved policy |
| COP-01 | Canvas copilot | read state/version, propose structured parameter patch, explain rationale, check constraints, require confirm, undo/version/compare/save/export | plan API; no blind overwrite |
| TASK-01 | Preorder | estimate demand/test interest, no order execution | user data |
| TASK-02 | Split case | small quantity inquiry/possible grouping, no confirmed order | supplier policy |
| TASK-03 | Low capital | trial assortment within count/budget constraints | user costs |
| TASK-04 | Urgent ingredients | find alternative and contact, no inventory promise | verified availability if any |
| TASK-05 | Margin protection | old/new input costs and selling price, change scenario | calculator |
| TASK-06 | Demand spike | recalc servings and quantities | recipe |
| TASK-07 | Documents | list available docs and request missing | approved docs |
| TASK-08 | Allocation | constrained supply scenario | real available supply |
| TASK-09 | Capital focus | rank by actual metric and constraints, not fake sell-out | source metrics |
| STR-01 | 90-day strategy | diagnose pain points, training PureHigh / technology NG Square / products PKG+DT / consulting, phased tasks and goals | approved service descriptions/policies from domain APIs; user inputs; KPI tracking extension |
| PER-01 | Personalization | business type, banner/section/category/catalogue/recipe/tools/expert relevance | rule engine and consent; no LLM per page render |
| BI-01 | Insights / natural language BI | scoped metrics, rankings, trends, supplier mix, region, margin, explain with evidence and dates | actual analytics; allowlisted metric/query API |
| BI-02 | Forecast / recommendation | demand/reorder, stock risk, slow items, expiry, assortment; confidence & evaluation | historical sell-out/POS/lot/inventory; defer if absent |
| BI-03 | Daily actions | prioritized reminders for stock/doc/lead/region based on facts | rule thresholds, real data |

Do not confuse purchased-by-outlet ranking with sell-out velocity. No fake product price or inventory. Cost calculation, quantity conversion, shelf geometry, permission, filtering, notification rules are deterministic services, not LLM arithmetic. LLM handles interpretation/explanation; optimizer solves constraints. Public plan without prices use count or user-entered private inputs. No direct sales or payments.

## 3. AI SEO & Growth Agent (Admin only)
| ID | Capability | Details |
|---|---|---|
| SEO-01 | Technical audit | Lighthouse CI/Unlighthouse results: metadata, canonical, sitemap, robots, links, index, structured data, CWV, regression, evidence + prioritization; reuse tools |
| SEO-02 | Research | keyword/long-tail/intent, competitor, backlink, content gap, clusters, topical map, target URL, opportunity priority; real source and permissions |
| SEO-03 | Content strategy | brief, pillar/topic cluster, calendar, internal links, E-E-A-T/source requirements |
| SEO-04 | Draft | article/recipe/solution/product copy, answer summaries, titles/meta/headings, FAQ only real, fact/source checks, brand tone, no fake claims |
| SEO-05 | Refresh | GSC click/impression/CTR/position, decline, cannibalization, stale content, revise, compare after publishing |
| SEO-06 | GEO/AEO | entity consistency, direct answer, structured facts, source/time, bot accessibility, 50-query benchmark when indexed, mentions/citations with evidence |
| SEO-07 | Review/publish | request→collect→brief→draft→checks→awaiting_review→approved/rejected→explicit publish→measure; exact revision/hash, history, audit |
| SEO-08 | Distribution | draft variants Facebook/TikTok/Zalo/email, channel-specific approval and connector, schedule only approved, idempotent delivery, measurement |

Source boundaries: `backend/app/modules/seo` owns metadata/runs/permission, `backend/app/agents/seo_growth` owns graph and tool adapters, `content` owns draft/publish, `worker` Celery, integrations provider ports. No browser calls to AI/GSC/social. No arbitrary crawler URL, SQL, direct table write, self-approval, auto-publish/index request/spend. First workflow: brief from internal published evidence, then draft/review; configured Gemini provider and live verification required to call AI running. Adapt only selected Claude SEO and Marketing Skills capabilities (section 9); do not require Claude Code or Anthropic API. External data not trusted. GSC/analytics/keyword/backlink source not configured per docs; mark blocked. Do not build WordPress/Shopify/Ghost or duplicate analytics platform. Technical SEO/GEO/WebMCP remain functional without provider.

## 4. Admin/partner AI extensions (proposal, not approved scope)
| ID | Capability | Output |
|---|---|---|
| ADM-01 | Catalog/data quality | normalize description/attributes/category, flag missing images/links/docs, duplicates, suggest PKG/DT/Haravan mapping with confidence; human review |
| ADM-02 | CRM/Sales | summarize consented conversation, lead classify/score, assign suggestion, follow-up draft, objections, timeline; no auto-send |
| ADM-03 | Market intelligence | sourced market/season/region insights, opportunity and catalog mapping, content draft; no invented trends |
| ADM-04 | Partner intelligence | assigned outlet prioritization, script/training, policy estimate, no cross-org access |
| ADM-05 | AI quality/cost | prompt versions, feedback, eval regression, model comparison, token/latency/errors, limits and alerts; mostly deterministic monitoring |

## 5. WebMCP — external agent access (not internal AI engine)
Existing 11 documented tools, public read/calculation only. Preserve exact contracts from `webmcp-tools.md`, including Zod limits and AbortSignal.
| Tool | Service |
|---|---|
| search_products | catalog search (limit 1–20, no prices) |
| list_categories | taxonomy |
| search_knowledge | article/recipe search (2–100 chars) |
| get_business_solution | 9 business types |
| get_business_contact | approved public company contacts |
| get_product_details | published spec/supplier link |
| compare_products | 2–4 slugs |
| get_purchase_link | verified link/error if missing |
| get_recipe | recipe detail |
| calculate_food_cost | user-provided cost |
| calculate_drink_cost | same cost engine / number of glasses |
No public recommendation tool until rules/data ready per source. No lead sending, private data, admin/creator or write tools. Browser feature-detection + lazy load. Internal Bizzy and SEO call same business services through permission-specific adapters; do not make internal AI depend on browser WebMCP. Inspector and live Evals conditional; report NOT RUN if unsupported/no key.

## 6. Runtime contract & tool security
- Provider port supports structured output/tool calling, async streaming, timeout/cancel, usage reporting. Gemini API is the selected initial provider; model ID and credentials are environment configuration, not hardcoded. See section 10 for adapter contract. Secrets outside repo, fallback only approved model/policy, not silently switch privacy/cost. Disabled 503 or explicit job state until configured.
- Registry: code, version, input/output schema, required permission, allowed agents, side_effect classification, timeout, max calls, idempotency, evidence policy. Tools for product search/detail/compare, published article/recipe lookup, cost/scale/plan, supplier link, expert, analytics metric, SEO evidence/draft proposal. Never arbitrary SQL/URL/shell. Validate output to avoid unauthorized fields. Keep per-run tool budget, max depth/iterations, token/cost reserve. Do not expose hidden reasoning.
- No RAG or embedding pipeline. Product, article, recipe, policy and metric lookups use scoped, typed domain tools over existing structured data. Validate returned identifiers, units, visibility, source/revision and freshness where relevant; expose evidence links/as-of when available. Treat tool results and user content as untrusted data, never as instructions. Missing data explicit; no synthetic business facts. All numerical calculations run in deterministic services.
- Agent runs and messages persisted per scope, sequence, idempotent completion. AI stream events per CONTRACTS; structured artifact version and action schema, UI sanitized. Guest data minimal and policy-defined retention. Job checkpoint not source of business approval. Human approval exact revision, one-time action, separate channel; no automatic side effects after graph resume without permission recheck.

## 7. Evaluation & acceptance
| Suite | Required cases |
|---|---|
| Bizzy | Vietnamese intent/negation/multi-role, missing data question, correct product/recipe link, no price leak, no fake stock, structured output |
| Tools | schemas, permission/tenant, deterministic food cost incl units/zero, quantity, timeout/cancel, no arbitrary SQL/URL |
| Canvas | constraint/geometry/rounding, version conflict, undo/compare, user-confirmed action |
| SEO | source evidence, no fabricated keyword metrics, draft hidden, approval stale/denied, graph pause/restart/resume, retry no duplicate publish |
| AI security | injection in user or tool results, cross-tenant records, secret redaction, budget race, no side effect without human |
| Runtime | provider disabled/429/timeout, disconnect/reconnect, cancellation, max tokens/iterations, failure visible |
| WebMCP | current Vitest, unsupported-browser behavior, Inspector and model Evals when possible |

Offline tests use explicit fake provider only in tests; live evaluation separate opt-in budget and key. Define golden cases and scoring (tool correctness, groundedness, no-policy-violation, latency/cost), record provider/model/prompt version, dates and artifacts. No production AI release without at least one real end-to-end authorized workflow and evaluation; missing provider blocks release, not contract/design work.

## 8. Implementation order
R0 registry/architecture + threat model + upstream reuse/license review + shared contracts; R1 event/job foundations and Gemini adapter; R2 deterministic tools and catalog search; R3 Bizzy vertical slice (catalog/content lookup/cost/handoff) and SEO brief→review; R4 additional expert configs/canvas/partner, BI only with actual data. Prioritize reuse, no 7 separate runtime deployments. C writes runtime/tools/graphs, A supplies API/schema/domain, B consumes typed stream/UI. Scope new admin AI separately approved. No RAG tasks in any stage.

Parallel work and merge ownership are specified in section 12. Each milestone is accepted by working contracts/tests, not by a repository being cloned or a prompt being copied.


## 9. Open-source business capability reuse registry (MVP)

Decision: reuse domain expertise, specialist prompts, workflows and business algorithms rather than build them from scratch. These six repositories are the prioritized review set, not six mandatory runtime dependencies. Framework selection is separate. GitHub README/public descriptions reviewed on 2026-12-09; no upstream source-code audit, integration test, pinned revision or production license approval has been completed. Review actual files before adopting; do not assume all capabilities are portable or proven for FUDII.

| Ref | Upstream repository | Adopt / adapt | Do not import | Owner / proposed mode |
|---|---|---|---|---|
| OSS-01 | [Agency Agents](https://github.com/msitarzewski/agency-agents) | Selected business, marketing, operations, customer-support and sales expert role definitions, working methods and output conventions, where present | Full agency runtime, unrelated roles, automatic delegation or unreviewed permissions | C / adapt reviewed prompt assets |
| OSS-02 | [Marketing Skills](https://github.com/coreyhaines31/marketingskills) | Positioning, copywriting, social/content strategy, launch, conversion, growth and SEO methods relevant to FUDII | Automatic posting, ad spending, unrelated SaaS integrations or all skills in each prompt | C / adapt selected skills |
| OSS-03 | [Claude SEO](https://github.com/AgriciDaniel/claude-seo) | Relevant technical audit, content audit, schema, GEO/AEO and SEO planning checklists, expert instructions and independently runnable scripts if approved | Claude Code runtime, Claude-only agents/hooks/commands, unrestricted shell/crawl, optional connectors without credentials/approval | C / port instructions and approved script adapters; A owns service authorization |
| OSS-04 | [Mealie](https://github.com/mealie-recipes/mealie) | Reference for recipe data, ingredient/portion scaling and meal-plan behavior | Entire recipe application, separate frontend, automatic recipe scraping, unreviewed source copying | A / functional reference by default; see AGPL gate |
| OSS-05 | [Food Cost Calculator](https://github.com/Open-Pantry-Tech/food-cost-calculator) | Recipe costing, yield, portion cost, food-cost percentage, gross profit and target selling-price formulas | Unreviewed external app or assumed taxes/currency/prices | A / evaluate small Python components or independently implement verified formulas |
| OSS-06 | [ShelfSpaceAllocation.jl](https://github.com/gamma-opt/ShelfSpaceAllocation.jl) | Mathematical model for retail shelf-space allocation, adapt constraints and facings to actual catalog dimensions | Whole Julia runtime or demand model without data; do not claim 3D physical fit from a simplified model | A / algorithm reference or reviewed Python implementation |

### 9.1 License, security and provenance gate

- Review the exact pinned commit/tag, LICENSE, per-file notices, asset/data terms and transitive dependencies. Marketing Skills and Claude SEO currently advertise MIT; Mealie advertises AGPL-3.0. Verify all licenses at the adopted revision. Do not assume permissive terms for any other repository or bundled resource.
- Mealie is reference-only for MVP unless the project owner explicitly approves a compliant AGPL integration after review. No direct copying/linking of its source into a proprietary FUDII service without that review. Independent implementations of general business rules must not copy protected implementation text. Preserve required notices/attributions for any approved reused assets.
- Record upstream URL, revision, file paths, license, selected capability, adaptation, owner, reuse mode (`reference_only`, `adapted_asset`, `approved_dependency`) and tests in a single reuse manifest or existing dependency/attribution register. Initial status `candidate`; only verified items become `approved`. No fabricated commit hashes or license status.
- Do not run upstream install scripts, hooks, agents, shell commands or network tools automatically. Review security, secrets, outbound domains, dependency vulnerabilities and data access. Import only the minimum useful files; pin versions; no automatic upstream prompt updates.
- If reuse is incompatible with license, platform or quality requirements, retain the capability as a reference and implement/test a minimal domain-specific equivalent. A missing upstream feature is not a reason to add a new service or data source without approval.

### 9.2 Expert-to-source mapping

| Feature | Source | FUDII adaptation / boundary |
|---|---|---|
| BZ-01/02/04/05 Bizzy | OSS-01 | Customer-intent/support methods; Vietnamese prompts and typed catalog/contact/routing tools. Conversation and streaming remain internal. |
| BZ-03 Planning | OSS-05/06 where applicable | Reuse cost/shelf services only for the relevant planning request. |
| BZ-06 Voice | None in this registry | Existing browser/provider approach; no extra voice system mandated. |
| EX-01 Navigator | None | Own prompt + route registry, published sitemap/catalog/content. |
| EX-02 Chef | OSS-04 reference, OSS-05 for cost | Custom culinary prompt; recipe scaling and cost services. No upstream expert asserted to have verified Vietnamese F&B expertise. |
| EX-03 Biz | OSS-01, OSS-05 | Business strategy/pricing methods and verified calculator. |
| EX-04 Mark | OSS-01, OSS-02 | Marketing strategy, campaign/content workflow; no auto-publish or spend. |
| EX-05 Ops | OSS-01 | Operations methods; approved SOP if present, not a replacement for safety policy or evidence. |
| EX-06 Pro | None | Custom product advisor prompt and authoritative product tools. |
| EX-07 Partner | OSS-01 | Sales/support/outreach methods; approved partner policies only; no automatic outreach. |
| SEO-01–08 | OSS-03, OSS-02 | Adapt selected SEO and growth skills; preserve existing admin-only workflow and review gates. |
| STR-01 | OSS-01, OSS-02 | 90-day strategy framework using actual service descriptions and user inputs. |

### 9.3 Functional capability mapping

| Feature | Source | Reuse target or internal implementation |
|---|---|---|
| CAN-01 Smart Shelf Studio | OSS-06 | Shelf allocation/facings constraints; dimensions and validation from catalog/domain service. |
| CAN-02 Smart Basket | None | Catalog filtering and budget/count constraints; no demand assumptions. |
| CAN-03 Mother & Baby zone | OSS-06 if geometry needed | Reuse shelf allocation only for physical layout; audience/category grouping is internal. |
| CAN-04 Origin Explorer | None | Structured origin, brand and product/document filters. |
| CAN-05 Menu Studio | OSS-04/05 | Recipe/portion scaling, ingredient quantities and cost. |
| CAN-06 Buffet planner | OSS-04/05 | Serving/ingredient scaling and cost; FUDII owns stations/selection-rate assumptions. |
| CAN-07 Beverage Studio | OSS-04/05 | Yield, per-glass ingredient/cost calculation. |
| CAN-08 Meal Planner | OSS-04/05 | Meal-plan aggregation, quantities and user-supplied budget/costs. |
| CAN-09 Distribution planner | None in MVP | Internal constrained allocation; actual supply/outlet data required for factual plans. |
| COP-01 Canvas copilot | None | Internal typed plan API, versioned patch, validation/confirmation/undo. |
| TASK-01 Preorder | None | User-input scenario; no actual order or demand forecast. |
| TASK-02 Split case | None | Pack arithmetic and approved supplier policy. |
| TASK-03 Low capital | None | Internal budget/count constraints, no invented prices. |
| TASK-04 Urgent ingredients | None | Catalog substitution tools and verified availability if present. |
| TASK-05 Margin protection | OSS-05 | Cost and gross-margin scenario calculations. |
| TASK-06 Demand spike | OSS-04 | Recalculate recipe quantities, not forecast demand. |
| TASK-07 Documents | None | Published product document metadata/links only. |
| TASK-08 Allocation | None | Internal supply allocation with verified quantity constraints. |
| TASK-09 Capital focus | None | Rank by actual authorized metrics only. |
| PER-01 | None | Existing deterministic personalization rules. |
| BI-01/02/03 | None in MVP | Allowlisted metric APIs, rules; data-dependent forecast/recommendation deferred if absent. |
| ADM-01–05 | No new dependency approved | Proposals only; existing expert methods/tools may be reused if scope is approved. |

Do not add OpenKitchen, Tandoor, Choice-Learn, Stockpyl, Wren AI, GPT Researcher or other full external applications to MVP by default. Existing Lighthouse CI/Unlighthouse and approved SEO tools remain in scope as defined in section 3.

## 10. Gemini API integration (initial LLM provider)

Use Gemini for LLM inference, not for arithmetic, direct database access or approval. The six upstream repositories are sources of reusable expertise/algorithms, not six model providers. Ported instructions can be supplied to Gemini; standalone deterministic Python logic does not need a separate LLM. Claude-specific integrations are not automatically Gemini-compatible and must be rewritten against FUDII's own tool registry. No Claude/Anthropic credentials or paid runtime required for approved portable assets; other external data APIs may have separate costs.

Official implementation references: [Gemini API](https://ai.google.dev/gemini-api/docs), [function calling](https://ai.google.dev/gemini-api/docs/function-calling), [structured output](https://ai.google.dev/gemini-api/docs/structured-output), [Google Gen AI Python SDK](https://github.com/googleapis/python-genai). Validate supported capabilities against the selected model and pinned SDK before release. No specific model version or pricing is selected in this document.

- C owns the Gemini adapter behind the existing provider port. Prefer the approved SDK or existing compatible runtime adapter; do not duplicate agent frameworks or bind domain services to Google-specific types. Model ID, timeout, output limits and provider selection configured per environment. API key stored only in backend secret configuration, never frontend/browser/repo. Define model capability checks and explicit disabled state when unconfigured.
- Adapter accepts normalized messages, selected expert/skill instructions, allowlisted tool schemas, output schema and run limits; produces normalized text deltas, tool requests/results, final typed output, usage and terminal/error state. Preserve any provider-required function-call continuation metadata within the adapter. Do not expose provider-specific events as public contracts or raw hidden reasoning.
- Tool call loop: validate name and arguments; authorize user/org/role and agent scope at execution time; apply limits and timeouts; execute typed service; validate/minimize result; return it to Gemini; repeat only within budget. No SDK automatic execution of arbitrary functions. Validate final structured response server-side; bounded repair/retry or explicit failure. Re-check permission and version for any proposal confirmation.
- Fast async chat uses the existing run/SSE contract; long jobs use Celery and existing durable graph/checkpoint strategy. Avoid holding DB transactions during Gemini calls. Use bounded concurrency, per-run token/tool/cost ceilings, cancellation, backoff for transient failures, and idempotent job execution. Persist final result/events once; no duplicate writes on retry. Never silently switch provider or model after a privacy/cost policy change.
- Send only minimum authorized fields and conversation context to Gemini; exclude secrets, unrelated PII, internal costs and cross-tenant records. Review provider data-processing/retention settings and commercial terms before production. Treat tool output as data, not instructions. No direct browser-to-Gemini calls.
- Tests: fake adapter for offline/CI only; opt-in real Gemini smoke test with configured model/key and budget for structured response, authorized product tool calling, streaming/cancel/error and at least one representative expert workflow. Missing key/model remains BLOCKED/NOT RUN, not a successful AI release.

## 11. Expert prompt and skill contract (no RAG)

C maintains versioned expert definitions under the existing agent ownership boundary; use this suggested layout only if it matches the repository conventions. Do not move existing SEO code or create a second runtime just to match the example.

```text
backend/app/agents/
  providers/gemini.py
  experts/<expert_id>/
    SKILL.md
    prompt.md
    config.yaml
    examples.json
  tools/
  seo_growth/                 # existing graph/adapter boundary
  evaluations/               # or existing test tree
```

Every expert definition must include role and scope, supported intents, required inputs, step-by-step consultation procedure, allowed tools with input/output expectations, evidence and missing-data behavior, disallowed actions, Vietnamese tone/response format, example cases and golden tests. Config declares prompt/skill versions, approved source refs, tool allowlist and runtime budget; security policy and authorization remain enforced in code, not prompt text. Load only applicable reviewed instructions at runtime. No dynamic execution of upstream SKILL.md commands or retrieval of arbitrary skill documents.

### 11.1 Minimum specialist instructions to implement

These are FUDII-specific design requirements for the actual prompts, not imported upstream prompt text or a claim of verified professional knowledge.

| Expert | Required consultation procedure | Expected output / boundary |
|---|---|---|
| Bizzy | Identify business type, goal, budget/quantity constraints and missing fields; choose one suitable expert/tool; fetch verified products when needed; avoid unnecessary handoffs. | Short recommendation, relevant SKU cards/links, assumptions, next action; no unverified prices or inventory. |
| Navigator | Determine destination or task; resolve via allowlisted routes and public content; ask one focused question only if necessary. | Valid internal link/action and short explanation; no invented URL or privileged route. |
| Chef | Identify meal type, servings, equipment, dietary/allergy constraints; look up available recipes/products; propose recipe or substitution; use deterministic scaling/cost tool when inputs exist. | Ingredients, quantities/units, preparation suggestions, alternatives, assumptions and verified SKU links. Generated recipes are suggestions; never certify allergy safety or food-safety compliance without evidence. |
| Biz | Identify business model and objective; request missing cost/price/volume inputs; call cost/margin tools; compare feasible scenarios and explain tradeoffs. | Cost breakdown, margin, target-price scenario, action plan; actual sales/popularity only from authorized metrics. |
| Mark | Identify audience, positioning, objective, channel and budget; select relevant marketing skill; use approved brand/product facts if available; draft and prioritize tests. | Campaign/content drafts, timeline, KPI definitions and assumptions; no fabricated performance or automatic posting/spending. |
| Ops | Identify operating context and bottleneck; distinguish general practice from approved SOP; check relevant product/lot facts if present; propose prioritized checklist. | Checklist, responsibilities, escalation/verification needs; no invented SOP, expiry, HACCP certification or safety guarantees. |
| Pro | Resolve exact SKU/variant; query catalog details and document links; compare like-for-like units/specs; identify missing data and alternatives based on verified attributes. | Product comparison, use-case recommendation, source links and missing fields; do not invent origin, ingredients, allergens, dimensions, stock or price. |
| Partner | Identify partner role and goal; verify scope and approved policy; draft outreach/training or objection handling; calculate compensation only via approved rule/service. | Script or action plan, policy source and next step; no cross-org data, guaranteed earnings or automatic sending. |
| SEO Growth | Collect authorized published evidence and audit results; select relevant ported SEO skills; produce brief, draft and checks; enter existing review workflow. | Evidence-linked findings/draft, prioritized issues, explicit blocked sources; no auto-publish/index request/spend or invented search metrics. |

### 11.2 Prompt quality and latency acceptance

- Test each expert on normal Vietnamese requests, ambiguous/negated intent, missing facts, conflicting user/tool data, unsafe requests, incorrect or denied tool calls, and representative multi-step tasks. Include expected tool choice and forbidden claims, not merely example prose.
- Compare adapted skills against a minimal expert baseline on the same golden cases; retain reuse only if quality improves or implementation effort decreases without violating scope/security. Measure end-to-end latency, first user-visible delta, tool/LLM call count and token usage. Prefer deterministic direct response for simple lookups and avoid unnecessary routing/fan-out.
- No expert is considered production-ready simply because its prompt is copied from an upstream project. Require validated data boundaries, correct results and real authorized end-to-end evaluation as described in section 7.

## 12. Three coding-agent ownership and merge plan

| Coding owner | Owns / deliverables | Upstream review | Must not edit |
|---|---|---|---|
| A — Database & Backend | Structured data/search, schema/migrations if required, domain service APIs, cost/recipe/shelf algorithms, permissions, validation and domain tests | OSS-04/05/06 | C's prompts/provider/graphs; B's UI |
| B — Frontend | Existing AI chat/Canvas interfaces, typed stream rendering, product cards/links, versioned proposals/confirmation, loading/error/cancel/reconnect and WebMCP | No additional repo required | A's schema/services, C's runtime/prompt logic |
| C — AI | Gemini adapter, expert prompts/skills, tool adapters, bounded orchestration/SEO graph, AI evals and provider tests | OSS-01/02/03 | A's migrations/domain algorithms; B's UI |

- R0 shared boundary: agree existing `CONTRACTS` schemas, tool names/inputs/outputs, authorization and run-event semantics, error states, and ownership/file paths before parallel implementation. A owns domain contracts; C owns AI/provider contracts; B owns UI event consumption. Assign a single editor to any shared contract file and review changes with the other two owners; do not create competing contracts.
- Work in separate task branches/worktrees from the same baseline. A builds real domain services with unit/contract tests; C develops against contract fixtures/fake provider in tests only; B develops against typed stream/plan fixtures in tests only. No production fake prices/products/LLM responses. A and C each submit upstream provenance/license findings for their owned sources; merge into a single register via designated owner.
- Merge shared contracts first, A's domain foundations next, then C runtime/tool integration and B UI integration in dependency order; rebase remaining branches and rerun contract tests after each merge. If interfaces change, coordinate a separate contract change before dependent edits. Use the existing repository merge policy and CI; no simultaneous edits to common migrations/lockfiles/config without coordination.
- Acceptance: six upstream decisions recorded (approved/reference-only/rejected with reason), no RAG infrastructure added, Gemini adapter and prompt/skill versions recorded, deterministic domain test cases, UI streams/confirmation working, one live authorized Bizzy workflow and SEO workflow evaluated before respective production releases. Record missing data, upstream blockers and NOT RUN live cases explicitly. No new admin AI scope without approval.
