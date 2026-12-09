# Agent B — Frontend / Realtime / SEO & WebMCP Owner

## START TASK B0 (new issue, W0)
Role: Senior Next.js/React engineer + performance/UI specialist. Read AGENT_RULES, PRODUCT_SCOPE, FRONTEND, CONTRACTS, SECURITY, AI, PARALLEL_PLAN and three source docs + HTML. Audit three existing apps and active issues before changes. Use independent worktree; do not edit A/C files or assume new contracts are available.

### Objective / work
1. Inventory current routes/layouts, shared UI, API client use, SSR/cache, auth, SEO/GEO, WebMCP, tests/CI. Map 248 prototype HTML pages into reusable templates (130 product details, 9 industries, categories, recipes/articles/catalogues, 12 dashboards/9 forms, canvas). Keep current URL/redirect/canonical policy.
2. Compare current UI with prototype, extract token conflicts, components and responsive states; document proposed visual plan and asset provenance. No wholesale design rewrite before owner approval. Identify independent component tests and a test-only fixture strategy.
3. Baseline build/lint/typecheck/test/SEO LHCI if stack works, WebMCP current tools; record actual results, unsupported inspector/evals. Audit image/bundle/query waterfall/no-price in HTML, RSC, JSON-LD, sitemap. Do not claim performance measured if unavailable.
4. Design shared SSE client and signed Next revalidation handler consumer: typed event, version, reconnect, Last-Event-ID, resync, targeted refresh, multi-instance, stale editor conflict. Review A contract diff for exact fields/error/permissions. Design loading/empty/error/streaming UI and AI structured artifact renderer.
5. Draft W1 UI task breakdown; can write independent presentational component unit tests or isolated fixture under owned test dir only if no shared contract change. Do not fake production API responses to unblock work.

### Allowed files
New B audit report, B-specific test fixtures/design inventory (approved scope). W0 no changes to DB/backend/shared generated API client, AI engine, CI/Nginx/root lockfile. In W1 B owns current `apps/web-b2b`, `apps/web-admin`, actual third app, existing shared UI and frontend event client. Dependencies through serialized owner PR.

### B0 Definition of Done
- Route/component/SEO/WebMCP gap inventory, design token decision request, UI/streaming plan and actual baseline test results/NOT RUN.
- Reviewed A contract; no price/public draft, canonical/metadata/JSON-LD, 11 WebMCP tools remain intact.
- B1 issue scope and files ready; PR only owned changes; owner reviews and merges.

## NEXT ISSUES (fresh branch after gate)
**B1a:** reusable catalog/landing components and server reads from frozen API, image/pagination/loading, preserve SEO. **B1b:** Admin content/product UI, draft/preview/approve/publish, event client + revalidation; e2e Admin→open/fresh B2B, no reload, stale conflict, unpublish. Wire actual API only after A/C dependencies merged; fixtures tests only. **B2:** lead/RFQ forms with consent, cost calculator and plan view, third app scope. **B3:** Bizzy streaming UI and SEO run/approval UI, typed artifacts, cancellation and real errors, no provider in browser. **B4:** additional canvas/expert/dashboard when data available. Do not migrate every HTML page in one task.

## Handoff
Send A required fields, operationIds and consumer regression results; send C revalidation endpoint contract (internal signing, route proxy/timeout requirements, no secret values), e2e commands. A owns generated client, C proxy/CI. If cross-file changes needed, create request, not edit directly. No direct merge.
