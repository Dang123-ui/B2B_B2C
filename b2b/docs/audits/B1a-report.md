# B1a — Báo cáo triển khai phần độc lập (Issue #24)

- **Issue:** `#24` (`[Agent B] B1a — Phục dựng Landing FOOD2BIZ v17, Catalog UI & SEO (W1)`)
- **Base `main`:** `89de9c5ad8e8639697cb71205d5343c97a1c1398` (sau W0 merge PR #22/#20/#21)
- **Branch:** `feature/24-agent-b-b1a-phuc-dung-landing-food2biz-v`
- **Commit triển khai chính:** `8f7ea0c` (`40 files changed, +2152 / -455`) — 100% trong allowlist `b2b/apps/web-b2b/src/**` và `b2b/tests/webmcp/eval-scenarios.json` (**0 file** của Agent A/C, backend, `packages/*`, infra/CI, lockfile hay ảnh chưa duyệt)
- **Pull Request:** Chưa mở (theo yêu cầu chỉ commit & push lên nhánh riêng của task)
- **Cập nhật GitHub Issue:** `https://github.com/Dang123-ui/B2B_B2C/issues/24#issuecomment-7689997647`

## 1. Phần độc lập đã triển khai

- **Tầng truy xuất dữ liệu tập trung (`b2b/apps/web-b2b/src/lib/data/index.ts`) & K3s Health Probes:**
  - Bọc toàn bộ lời gọi công khai API `0.2.0` bằng `React.cache()` + phân tầng `AbortSignal.timeout()` (`critical: 2500ms`, `secondary: 1800ms`, `belowFold: 1500ms`) + `resolveOrNotFound()` đảm bảo **HTTP 404 thật trước streaming boundary** (đã phát hiện & loại bỏ `(public)/loading.tsx` vì gây soft-404 HTTP 200 trên route `[slug]`).
  - Bổ sung `GET /api/health/live`, `GET /api/health/ready` + `SIGTERM`/`SIGINT` graceful shutdown (`src/lib/runtime/shutdown.ts`).
- **Phục dựng Landing modular theo cấu trúc FOOD2BIZ v17 & Streaming SSR (`src/features/landing/**`, `src/app/(public)/page.tsx`):**
  - Bỏ `await Promise.all()` chặn render ở đầu `HomePage`.
  - Tier 1 (`HeroSection` đúng 1 `<h1>` + tìm kiếm nhanh + USP pillars `us20`) flush tức thì.
  - Tier 2/3 (`BusinessModelPicker` `bm20`, `FeaturedProductsView` `dl20` không giá, `BrandStripView` `br20`, `CategoryGridView` `cat13`, `EcatalogueShowcaseView` `e19` không giỏ hàng, `KnowledgeHighlightView` `kn20`, `PartnerCalloutView`, `FaqSectionView` `f19`) stream độc lập qua `<Suspense>` + `<SectionErrorBoundary>`, 100% dữ liệu thật từ API `0.2.0` (không mock API production).
- **Catalog UI, Responsive, A11y & Anti-Amplification:**
  - `ProductGrid` thêm `prioritizeFirst = 0` mặc định (khắc phục `P1-1` preload ảnh dưới fold; chỉ bật `prioritizeFirst={4}` ở lưới đầu `/san-pham`, `/danh-muc/[slug]`, `/ecatalogue/[slug]`) và `prefetch={false}` trên link sản phẩm/danh mục lớn.
  - Bổ sung `CatalogFilters` (`q`/`brand`/`origin` → `noindex, follow` + canonical sạch), `PaginationNav` (`?trang=N` indexable self-canonical cho `/san-pham`, `/danh-muc/[slug]`, `/ecatalogue/[slug]`), `EmptyState`, `SectionErrorBoundary`, `(public)/error.tsx`.
  - Chuẩn hóa `SiteHeader` & `SiteFooter` dùng semantic token hiện có (khắc phục lỗi contrast vàng trên nền trắng ở header), touch target ≥ 44px, `rel="noopener noreferrer"`.
- **No-Price Policy (`P0-3`) & 11 WebMCP Tools:**
  - Sửa sạch copy `"giá sỉ"` / `"báo giá theo tài khoản"` ở `san-pham/page.tsx`, `danh-muc/[slug]/page.tsx`, `lien-he/page.tsx`, `SiteFooter.tsx`, `structured-data.ts`, `lib/webmcp/tools.ts`, và `tests/webmcp/eval-scenarios.json` (`s12`).
  - Bổ sung 3 tool WebMCP còn thiếu (`get_product_details`, `compare_products`, `get_purchase_link`) cho `/ecatalogue/[slug]`; bảo toàn trọn vẹn 11/11 tool.
- **Fixtures & Tests cô lập (`src/__fixtures__/b1a.ts` — chỉ test-only):**
  - Mở rộng Vitest lên **25/25 tests** (`api-client` 3 + `food-cost` 3 + `webmcp` 9 phủ đủ 11/11 tool + `seo` 2 + `data/health` 3 + `landing/UI` 5).

## 2. Bằng chứng kiểm thử (`PASS / FAIL / NOT RUN`)

| Kiểm tra | Trạng thái | Chi tiết |
| --- | --- | --- |
| `pnpm run lint` | **PASS** | 0 errors, 0 warnings |
| `pnpm run typecheck` | **PASS** | 6/6 workspace packages/apps sạch |
| `pnpm run test` | **PASS** | **25/25** (`packages/api-client` 3/3, `apps/web-b2b` 22/22) |
| `pnpm run build` | **PASS** | `web-b2b` (Next 16.5 Turbopack), `web-admin`, `web-creator` |
| Prettier (toàn bộ file B1a) | **PASS** | `All matched files use Prettier code style!` |
| `fcdf.mjs scan-secrets` & `precheck` | **PASS** | 0 secret, 0 xung đột `origin/main` |
| Live SSR / SEO / 404 / 308 / Sitemap / `llms.txt` / No-Price (`:3024` → `:18000`) | **PASS** | **27/27 PASS** (14 public routes 200 + 1 `<h1>` + JSON-LD 0 `offers`/giá + 0 copy cấm; 3 route slug sai trả **HTTP 404 thật**; 308 `.html`; `?q=` `noindex`; `?trang=2` self-canonical; `/sitemap.xml` 189 URL; `/llms.txt` 4370 B; `/api/health/{live,ready}` 200; `/tai-khoan` `X-Robots-Tag: noindex, nofollow`) |
| 4 Viewport Responsive (Headless Chrome CDP `390/768/1280/1440 px` × 6 route) | **PASS** | **24/24 PASS** (`scrollWidth <= innerWidth`, 1 `<h1>`, 0 runtime exception) |
| Lighthouse CI (`pnpm run seo:lhci`, 7 URL × 3 lượt = 21 runs — **Lab**) | **PASS (exit 0)** | **0 errors**: `SEO ≥ 95`, `Accessibility ≥ 95`, `Best Practices ≥ 90`, `CLS ≤ 0.1` đạt 100%; `/` LCP ≤ 2,5s & TBT giảm `1309ms → 566ms`; `/san-pham/[slug]` TBT ≤ 200ms. *(Cảnh báo lab mobile CPU: LCP 2,80–2,99s ở 4 trang ảnh nặng/Unsplash và TBT > 200ms ở 5 trang).* |
| Field CrUX (`LCP/INP/CLS` p75), Visual Regression snapshot baseline Linux CI, WebMCP Inspector/Evals, Contract `0.3.0` & B1b SSE/CMS | **NOT RUN** | Chờ môi trường production/staging, Owner duyệt Gate bên dưới và A1a/C1a merge |

## 3. Phần giữ Approval Gate & Cảnh báo `#9`

- **Chưa áp dụng lên production tới khi Owner chốt (B0 §7.5):**
  1. **ADR-09:** giữ bộ token màu hiện hành của `packages/ui/src/styles/globals.css` (chưa ghi đè bảng màu v17 `#0A35A6`/`#F7A800` và chưa sửa `packages/ui`).
  2. **ADR-01:** giữ `SITE_NAME` đọc từ env và giữ nguyên cấu trúc URL hiện hữu.
  3. **ADR-02 / Q2:** cụm sản phẩm nổi bật (`dl20`) hiện dùng tiêu đề trung tính *"Sản phẩm nhập khẩu tiêu biểu"* (0 giá/0 giỏ hàng), chờ Owner xác nhận copy cuối.
  4. **Q4 (Ảnh):** chưa trích ảnh từ VFS (`assets/pt`, `assets/img`), tiếp tục chặn tuyệt đối 9 ảnh chuỗi siêu thị bên ngoài & `deal-poster.webp`.
- **Ghi nhận mâu thuẫn `#9`:** Issue `#9` vẫn mở — tồn tại chênh lệch giữa ADR/quy tắc cũ (`AGENT_RULES.md`/`b2b/CLAUDE.md`: modular monolith + Docker Compose) và kiến trúc đích đã chốt ở W0 (`A0/B0/C0-FINAL`: microservices theo miền + K3s single-node 01 VPS). Agent B không tự sửa ADR hay kiến trúc chuẩn; đề xuất Tech Lead/Owner đồng bộ `#9` trước rollout W1b.

## 4. Handoff cho B1b

- Toàn bộ public data paths đã tập trung tại `b2b/apps/web-b2b/src/lib/data/index.ts` (B1b chỉ đổi `no-store`/tags tại 1 điểm).
- Chưa mở PR và không tự merge theo yêu cầu hiện tại; sẵn sàng hoàn thiện visual parity sau khi Owner chốt ADR-09/ADR-01/ADR-02/Q4 hoặc mở PR bất cứ lúc nào Owner yêu cầu.
