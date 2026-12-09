# Frontend — Next.js / React / TypeScript

Owner B. Use 3 apps already in repo (`apps/web-b2b`, `apps/web-admin`, actual Creator/Partner name from audit), existing UI/shared packages, package manager and @fudii/api-client. A owns generated API client/contract. B owns UI and Next cache revalidation handler; C owns proxy and runtime. No rebuild Foundation or new frontend app unless approved.

## 1. Route and component inventory
| Prototype area | Production approach |
|---|---|
| Homepage and 9 business types | SSR pages, CMS sections mapped to typed components, responsive layout, industry config |
| 130 product details, 13 category routes | dynamic slug template, lightweight list, true 404; preserve canonical URLs and 308 redirects |
| 16 recipes, 9 news, 9 culinary posts | dynamic content templates, revision-based published projection |
| 4 eCatalogues | collection template; no duplicated product data |
| 9 need forms | shared request form schema, type-specific fields, consent and real API on R2 |
| 12 role dashboards | shared widgets + scoped server data; defer metrics not sourced |
| 9 canvas / Bizzy | reusable shell, validated structured outputs, tools, versioned plans |
| Admin | catalog, content edit/preview/review/publish, URL inventory, lead/AI run UI by wave |
| Creator/Partner | scoped points, leads, training, AI support, not full admin clone |

Review prototype design tokens and conflicts (editorial ivory/navy/gold vs current brand blue/gold CSS); propose one token set for approval. Shared components: layout/header/footer/breadcrumb, cards, form fields, skeleton/empty/error, media, tables, role navigation, modal focus/keyboard, status chips, canvas controls, AI stream renderer. Use existing Tailwind/style conventions. Don't import VFS iframe/monolithic JS/localStorage as production state. Preserve useful visual assets only with permission.

## 2. Rendering / product load
- Keep public server HTML complete/indexable. Existing docs use `force-dynamic` public layout and PUBLIC_CACHE 5 min; verify installed Next version and route behavior before changing. Server Components for public reads; Client Components only interactions. React Suspense independent sections, parallel data loads, above-fold content prioritized; metadata/critical notFound semantics before stream where needed. Avoid waterfalls, hydration mismatch, giant client bundle. ISR/SSG only after ADR proving correct revalidation, not wholesale switch.
- List default 24 logical example, API filter/sort and cursor; preserve existing indexable `?trang=N` canonical pagination as supported; search `?q=` noindex canonical listing. No entire 130/10000 products embedded in JS. Load more or paginated navigation; abort obsolete requests and stable key. List thumbnail responsive sizes; detail lazy media, only actual LCP image priority/preload, explicit width/height prevent CLS. Object storage/CDN for versioned images, `next/image`, WebP/AVIF if supported. No base64 VFS.
- State: API server-state existing library or TanStack Query after review; local UI state React; minimal client store. Private data no localStorage tokens/PII. Public and private keys/caches separate; reset on logout/role change. Debounced search, URL-backed filters; keyboard navigation, focus, loading/error/empty, reduced motion.
- Price absent in public cards, RSC payload, HTML, hydration, metadata, JSON-LD, WebMCP and public AI structured output. Product actions View supplier link / Request consultation, never checkout. Show unavailable link honestly.

## 3. Realtime contract
Shared SSE client in existing shared/frontend package if appropriate (B owns path; A signs contract). Subscribe public stream on B2B and scoped stream in authenticated apps. On versioned event invalidate only affected queries/section; router refresh for server data where appropriate. One connection per app/session strategy; reconnect exponential+jitter, Last-Event-ID, resync snapshot, abort/unsubscribe, visibility handling. Ignore stale versions; no PII event logs. Auth credentials never URL params. Polling fallback bounded only if needed. User editing forms never silently overwrite unsaved changes; show stale version conflict and compare/reload.

Next revalidation handler server-only, signed HMAC/timestamp/nonce or equivalent existing internal auth, rate-limit, allowlisted tags/paths (never arbitrary URL/path from client). Revalidate versioned tags per approved installed Next API; handle retries/replay safely and multi-instance behavior. A and B test commit→invalidate→SSE→fresh data; C config proxy buffering off for stream routes. TTL 5 min fallback not realtime mechanism. Unpublish/private revocation test fail-closed.

## 4. SEO / GEO / AEO regression (source: seo-geo-standards.md)
- `generateMetadata` → `pageMetadata()`; canonical/OG/title/description unique, one H1, Breadcrumbs + BreadcrumbList, `orNotFound()` true 404, old .html 308. Sitemap reads `/catalog/index-entries`, `/content/index-entries`, only published/indexable, lastModified. Robots + X-Robots-Tag for account/login/register and Admin/Creator. Robots is not auth.
- schema-dts Organization/WebSite, ItemList, Product (valid GTIN checksum), Recipe, Article; no offers, price, reviews, ratings, stock; FAQ only real content. Product rich results trade-off as recorded in existing doc, don't fabricate markup. Entity naming, direct-answer intro, specs table, sources/date, actual author where available, topic cluster. Preserve crawler policy/llms.txt, AI training setting requires business decision. External crawler/AI benchmark after public deployment; no ranking promise.
- Existing scripts `pnpm run lint && pnpm run typecheck && pnpm run test && pnpm run build`, stack then `pnpm seo:lhci` (SEO and accessibility >=95 gate, performance >=90 warning), `pnpm seo:unlighthouse` if applicable. Verify actual scripts, not invent command success. Do not change gates to pass.

## 5. WebMCP (source: webmcp-tools.md)
Reuse `apps/web-b2b/src/lib/webmcp/{tools.ts,RegisteredTools.tsx,AgentTools.tsx}`, existing `useWebMCP` hook version per lockfile, feature-detect `document.modelContext` and lazy load tool bundle; contextual registration/unregister, Zod validation, AbortSignal, error in Vietnamese. Preserve 11 public tool contracts listed in AI.md; only read/calculation. No browser provider calls, private accounts, payment, free SQL/HTTP. No new WebMCP backend. Ensure unsupported browsers work and no tool chunk loaded (verify measured rather than assert zero bytes).

## 6. UI for AI and content
AI stream consumes typed events, incremental safe text, structured product/plan cards by schema, status/retry/cancel/error/resync, never render raw HTML from model. Sanitize Markdown/link schemes. Confirm before lead/share/apply consequential action. Business calculator deterministic and accessible, provenance/estimation labels, no invented prices. Admin content editor separate draft/preview/approve/publish, correct revision hash, 409 stale warning, job progress, evidence sources, error/disabled if provider missing. No publish directly from frontend.

## 7. Acceptance
B runs existing UI/SEO/WebMCP regression, Playwright e2e (catalog filter/detail, no price, missing product 404, admin draft hidden, approve/publish both fresh and already-open B2B tab, SSE reconnect, no reload, mobile keyboard). Test fixtures isolated in tests/story preview; never fallback public route to fixture. Capture build/bundle size, LCP/INP/CLS with device/network/environment, Lighthouse before/after, no claim until measured. W0 independent UI inventory/component tests; W1 real integration after A contracts/API and C runtime gates.
