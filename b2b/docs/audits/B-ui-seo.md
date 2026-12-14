# Báo cáo Audit Frontend, SEO/GEO, WebMCP & Kế hoạch Landing FOOD2BIZ v17 Feedback 8.12 (Agent B — B0 / Wave W0)

- **Chủ sở hữu:** Agent B (Frontend / Realtime / SEO & WebMCP Owner)
- **Issue:** `#14` — `[Agent B] B0 — Audit Frontend, SEO/GEO/WebMCP và kế hoạch landing FOOD2BIZ v17 Feedback 8.12 (W0)`
- **Nhánh:** `feature/14-agent-b-b0-audit-frontend-seo-geo-webmcp`
- **Base SHA:** `363cb9c` (`main` sau PR `#18` / issue `#12` và PR `#16` / issue `#9`)
- **Ngày thực hiện:** 09/12/2026 (cập nhật review contract diff của Agent A ngày 14/12/2026)
- **Phạm vi thay đổi trong PR B0:** chỉ thêm báo cáo `b2b/docs/audits/B-ui-seo.md` (không sửa backend, migration, `@fudii/api-client`, AI engine, Docker/NGINX/CI, lockfile gốc hay production UI trước gate W0).

---

## 1. Tóm tắt điều hành

1. **Hiện trạng 3 web chạy thật trên nền monorepo pnpm 12.26.0:** `apps/web-b2b` (Next.js 16.5.0 App Router SSR), `apps/web-admin` (`@fudii/web-admin`, React 19.3.1 + Vite 8.4.1 + React Router 7.18.7), và `apps/web-creator` (`@fudii/web-creator`, React 19.3.1 + Vite 8.4.1 + React Router 7.18.7; nhãn UI hiển thị `FUDII PARTNER` / `Cổng CTV`). Cả 3 dùng chung `@fudii/ui`, `@fudii/api-client`, `@fudii/auth-client`.
2. **Baseline chất lượng hiện tại (đo thật ngày 09/12/2026 trên `363cb9c`):**
   - `pnpm run lint`: **PASS** (exit 0)
   - `pnpm run typecheck`: **PASS** (exit 0 trên toàn bộ 6 package/app)
   - `pnpm run test`: **PASS** (**13/13**: 3 test `@fudii/api-client`, 3 test `food-cost.ts`, 7 test 11 tool WebMCP)
   - `pnpm run build`: **PASS** (3 web build sạch; Vite cảnh báo chunk JS > 500 kB ở Admin `526.47 kB` và Creator `515.51 kB` do chưa code-split theo route)
   - `pnpm run format:check`: **FAIL (lỗi có sẵn trên Windows — CRLF vs LF)** ở 105 file cũ; không chạy `--write .` để giữ sạch phạm vi B0
   - **Kiểm tra live SSR/SEO/no-price/redirect/404/sitemap** (chạy trên instance độc lập `127.0.0.1:3014` kết nối read-only tới API `127.0.0.1:18000`): **16/16** route công khai HTTP 200, đúng 1 `<h1>`, JSON-LD hợp lệ không `offers`/giá, không lộ trường giá trong HTML/RSC, `.html` → `308`, slug không tồn tại → `404` thật, `/tai-khoan`, `/dang-nhap`, `/dang-ky` có `X-Robots-Tag: noindex, nofollow`, `/sitemap.xml` có **189 URL**.
   - **Lighthouse CI (`pnpm run seo:lhci`, 7 trang × 3 lần = 21 lượt trên `127.0.0.1:3014`):** **PASS** (exit 0) mọi gate bắt buộc — **SEO `100/100`**, **Best Practices `100/100`**, **Accessibility `96/100`** (≥ 95), **CLS `0`** (≤ 0,1) trên cả 7/7 trang; cảnh báo (warn) LCP `2,69–2,95 s` ở 4 trang có ảnh lớn và TBT cao ở `/` (`1309 ms`) & `/san-pham/[slug]` (`317 ms`) trong môi trường đo lab Windows (xem §5.2).
   - **WebMCP Inspector / WebMCP Evals / Claude SEO / Unlighthouse re-run / AI Search 50 câu:** **NOT RUN** (ghi rõ điều kiện thiếu tại §5.3).
3. **Phát hiện quan trọng từ phân tích `FOOD2BIZ_v17_Feedback_8-12.html` (`34,07 MB`, `444` tài nguyên VFS, `248` trang HTML):**
   - **3 bộ Design Token đang xung đột thực sự trong repo** (cần chốt **ADR-09** trước B1a): `packages/ui/src/styles/globals.css` (bộ `fudii.css` cũ `#123E73`/`#C9A24B`/`Playfair Display`) vs `web-admin`/`web-creator` (hardcode hex `Management.html` `#13204A`/`#1E3FA8`/`#FFC93C`) vs tầng CSS cuối `v16–v20` trong `FOOD2BIZ_v17_Feedback_8-12.html` (`#0A35A6`/`#F7A800`/`#FAF8F5`/`#E23A2E`, sans-only `Be Vietnam Pro`).
   - **Lỗi SEO & chính sách trong prototype mới cần chuyển đổi khi dựng lại ở B1a:** trang `index.html` của prototype **không có thẻ `<h1>` nào**; có mục **"Giá tốt tuần này"** (`dl20`), giá trên 40 thẻ sản phẩm (`m19`), và copy hứa **"đúng giá / lên đơn / giỏ hàng gợi ý / một giỏ hàng"** (`bn17`, `e19`, `f19`) — trái quy tắc không giá công khai và không checkout (`AGENT_RULES.md` §2, `ADR-02`).
   - **Copy còn sót trong code hiện tại:** `<title>` ở `/san-pham` (`san-pham/page.tsx:24`) và `/danh-muc/[slug]` (`danh-muc/[slug]/page.tsx:17`) còn cụm `"giá sỉ"`; mô tả tool `search_products` (`tools.ts:86`) và kịch bản `s12` (`eval-scenarios.json:87`) vẫn ghi `"giá sỉ chỉ hiển thị cho tài khoản doanh nghiệp"`.
   - **Lỗ hổng cache/realtime/hiệu năng cần xử lý ở W1:** `PUBLIC_CACHE` chưa gắn `tags`, `useLogout()` chưa xóa cache TanStack Query riêng tư (`qc.clear()`), `ProductGrid` đặt `priority={i < 4}` ngay cả ở khối dưới fold trên trang chi tiết sản phẩm, thiếu `loading.tsx`/`error.tsx`, và **Next.js 16.5.0 yêu cầu chữ ký 2 tham số `revalidateTag(tag, profile)`** (dùng `{ expire: 0 }` để purge ngay khi unpublish).
4. **Kết quả review Contract Diff của Agent A (`2c52432`, `b2b/docs/audits/A-data-api.md`):** Đã rà soát toàn bộ Mục 7–10 (OpenAPI 0.3.0, 6 DTO công khai bổ sung `version`, 9 endpoint admin/SSE mới, 3 JSON Schema Draft 2020-12, bảng tag cache, `POST /api/revalidate`, và 5 mục checklist review cho B). **Đồng ý cơ bản để đóng băng contract W1** kèm 3 đề xuất bổ sung nhẹ về tag cache (`ecatalogue:<slug>` khi SP đổi eCatalogue, `catalog:categories` khi SP đổi danh mục/publish, `content:hubs` khi bài viết đổi hub) và vài trường hiển thị danh sách Admin (§7.1–7.2).

---

## 2. Kiểm kê kiến trúc 3 web & shared packages

### 2.1 Tổng quan 3 ứng dụng hiện hữu (xác minh tên & công nghệ)

| Ứng dụng | Package workspace | Stack thực tế | Cổng NGINX | Vai trò hiện hữu | Ghi chú đặt tên (ADR-01) |
|---|---|---|---|---|---|
| Web B2B | `@fudii/web-b2b` (`b2b/apps/web-b2b`) | Next.js 16.5.0 (App Router, Turbopack, `output: "standalone"`), React 19.3.1, Tailwind CSS 4.3.5 | `:8080` | 14 trang công khai SEO/GEO + WebMCP, đăng nhập/đăng ký, `/tai-khoan` dashboard 11 loại hình | Tên hiển thị qua `SITE_NAME` (mặc định `FUDII`), hero ghi `FOOD2BIZ` |
| Web Admin | `@fudii/web-admin` (`b2b/apps/web-admin`) | React 19.3.1, Vite 8.4.1, React Router 7.18.7, file tĩnh, `noindex` | `:8081` | Tổng quan, Duyệt tài khoản, tra cứu Sản phẩm (đọc public API), Tích hợp, Website & SEO (URL inventory) | Nhãn UI: `FUDII OS` |
| Web Creator | `@fudii/web-creator` (`b2b/apps/web-creator`) | React 19.3.1, Vite 8.4.1, React Router 7.18.7, file tĩnh, `noindex` | `:8082` | Tổng quan + Tài nguyên bán hàng (đọc public API) cho KOL/KOC/CTV | **Tên repo chính thức:** `apps/web-creator`; UI hiển thị `FUDII PARTNER` / `Cổng CTV` |

### 2.2 Kiểm kê route, layout & component

#### A. `apps/web-b2b` (22 mục App Router)

| Route / File | Loại render | Layout | API gọi | SEO / JSON-LD | WebMCP `<AgentTools>` | Ghi chú audit |
|---|---|---|---|---|---|---|
| `/` (`(public)/page.tsx`) | Dynamic SSR (`force-dynamic`) | `(public)/layout.tsx` | `getSolutions`, `getCategories`, `getRecipes`, `getArticles` (+ `getCompanies` ở layout) | `pageMetadata`, `Organization`, `WebSite` (từ layout) | 5 global tools từ `(public)/layout.tsx` | Đang dùng giao diện cũ (hero navy + 4 khối cơ bản); hardcode hex màu |
| `/san-pham` (`(public)/san-pham/page.tsx`) | Dynamic SSR | `(public)` | `searchProducts(limit=24, offset)`, `getCategories` | `pageMetadata` (`?trang=N` self-canonical, `?q=` `noindex`), `Breadcrumbs`, `ItemList` | + `get_product_details`, `compare_products`, `get_purchase_link` | `<title>` còn chữ `"giá sỉ"`; chưa có bộ lọc brand/origin/sort trên trang |
| `/san-pham/[slug]` | Dynamic SSR | `(public)` | `getProduct` (`orNotFound`), sau đó parallel `getRecipes`, `searchProducts(limit=9)` | `pageMetadata` + `p.seo`, `Breadcrumbs`, `Product` (no `offers`/price) | + 3 catalog tools | `ProductGrid` cuối trang vẫn gắn `priority={i < 4}` (preload dưới fold) |
| `/danh-muc` | Dynamic SSR | `(public)` | `getCategories` | `pageMetadata`, `Breadcrumbs` | 5 global tools | Không có `ItemList` JSON-LD (không bắt buộc nhưng có thể bổ sung) |
| `/danh-muc/[slug]` | Dynamic SSR | `(public)` | `getCategory` → **tuần tự** `searchProducts(limit=100)` | `pageMetadata` + `c.seo`, `Breadcrumbs`, `ItemList` | + 3 catalog tools | `<title>` còn chữ `"giá sỉ"`; waterfall 2 fetch tuần tự; không phân trang nếu > 100 SP |
| `/giai-phap` | Dynamic SSR | `(public)` | `getSolutions` | `pageMetadata`, `Breadcrumbs` | 5 global tools | 9 mô hình kinh doanh |
| `/giai-phap/[segment]` | Dynamic SSR | `(public)` | `getSolution` → **tuần tự** `getRecipes({})` lọc trên app | `pageMetadata` + `s.seo`, `Breadcrumbs` | + `get_recipe` (+ `calculate_drink_cost` cho `cafe`) | Waterfall; kéo toàn bộ recipes rồi filter bằng chuỗi `RECIPE_SEGMENT` cứng |
| `/ecatalogue` | Dynamic SSR | `(public)` | `getEcatalogues` | `pageMetadata`, `Breadcrumbs` | 5 global tools | 4 eCatalogue |
| `/ecatalogue/[slug]` | Dynamic SSR | `(public)` | `getEcatalogue` → **tuần tự** `searchProducts(limit=100)` | `pageMetadata`, `Breadcrumbs`, `ItemList` | **Thiếu** 3 catalog tools (`get_product_details`, `compare_products`, `get_purchase_link`) | Waterfall 2 fetch tuần tự; chưa dùng `e.seo` (DTO chưa có `seo`) |
| `/cong-thuc` | Dynamic SSR | `(public)` | `getRecipes` | `pageMetadata`, `Breadcrumbs` | 5 global tools | Ảnh Unsplash (`priority={i < 3}`) |
| `/cong-thuc/[slug]` | Dynamic SSR | `(public)` | `getRecipe` (`orNotFound`) | `pageMetadata` + `r.seo`, `Breadcrumbs`, `Recipe` | + `get_recipe`, `calculate_food_cost` hoặc `calculate_drink_cost` | Có `FoodCostCalculator` (Client Component, giá do khách nhập) |
| `/goc-am-thuc` | Dynamic SSR | `(public)` | `getHubs`, `getArticles` (parallel) | `pageMetadata`, `Breadcrumbs` | 5 global tools | Hiển thị theo topic cluster |
| `/goc-am-thuc/[slug]` | Dynamic SSR | `(public)` | `getArticle` (`orNotFound`) | `pageMetadata` + `a.seo`, `Breadcrumbs`, `Article` | + `get_recipe` (+ `calculate_food_cost` cho `slug === "food-cost"`) | Render block cấu trúc an toàn (không raw HTML); link liên quan hiển thị slug bỏ dấu gạch |
| `/lien-he` | Dynamic SSR | `(public)` | `getCompanies` | `pageMetadata`, `Breadcrumbs` | 5 global tools | Chỉ thông tin liên hệ công khai; chưa có form gửi nhu cầu (W2) |
| `/dang-nhap`, `/dang-ky` | Dynamic (`(auth)/layout.tsx`) | `(auth)` (`ApiProvider` + `SiteHeader`) | `login` / `getBusinessTypes` + `register` | `robots: noindex, nofollow` + header `X-Robots-Tag` | Không đăng ký | `RegisterForm` dùng `react-hook-form` + `zod` + `useWatch` đúng quy ước |
| `/tai-khoan` | Static shell + Client (`(protected)/layout.tsx`) | `(protected)` (`ApiProvider` + `SiteHeader`) | `useMe`, `getPortal`, `getSolutions` | `robots: noindex, nofollow` + header `X-Robots-Tag` | Không đăng ký | `BusinessDashboard` cấu hình 11 loại hình; tab Đơn hàng/Chứng từ ghi rõ chưa có API |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt` | Dynamic route (`force-dynamic`) | Root | `getIndexEntries` / env / 4 API content+catalog | Sitemap 189 URL; AI crawler policy; tóm tắt Markdown | — | Hoạt động đúng |
| `/_not-found`, `/icon.svg` | Static | Root | — | HTTP 404 thật | — | Thiếu `loading.tsx` và `error.tsx` ở mọi segment |

**Components riêng của `apps/web-b2b`:** `SiteHeader.tsx` (topbar + sticky header + mobile `<details>` menu + mobile fixed bottom nav 4 mục), `SiteFooter.tsx`, `Breadcrumbs.tsx`, `JsonLd.tsx`, `ProductCard.tsx` (`ProductCard`, `ProductGrid`), `B2BLogin.tsx`, `RegisterForm.tsx`, `BusinessDashboard.tsx`, `FoodCostCalculator.tsx`.

#### B. `apps/web-admin` (7 routes)

| Route | Component | API gọi | Trạng thái & ghi chú audit |
|---|---|---|---|
| `/dang-nhap` | `LoginPage` | `login` | Dùng `LoginForm` từ `@fudii/auth-client` |
| `/` | `OverviewPage` | `getReadiness` (poll 30s), `getAccounts("pending")` | **Thiếu trạng thái `isError`** cho cả 2 query |
| `/tai-khoan` | `AccountsPage` | `getAccounts`, `getBusinessTypes`, `approveAccount`, `rejectAccount` | Đủ loading/error/empty; filter client-side; bảng dùng `@fudii/ui/table` |
| `/san-pham` | `ProductsPage` | `searchProducts`, `getCategories` | Chỉ đọc **public API** (không thấy sản phẩm draft/unpublished, không sửa/publish); hardcode màu `#1E3FA8`/`#E3E7F2` |
| `/tich-hop` | `IntegrationsPage` | `getIntegrations` | **Thiếu `isPending`, `isError`, và empty state** |
| `/website-seo` | `WebsiteSeoPage` | `getIndexEntries` | Chỉ xem URL inventory; chưa có editor SEO, revision, preview, approve/publish |
| `*` | `NotFoundPage` | — | Trang 404 nội bộ |

**Layout:** `AdminLayout.tsx` dùng `RequireAuth app="admin"`, sidebar `252px` (9 nhóm, 41 mục menu trong đó **5 mục thật** và 36 mục gắn nhãn `"sắp có"`), mobile drawer + bottom nav 4 mục. Toàn bộ layout hardcode bảng màu FUDII OS (`#13204A`, `#1E3FA8`, `#FFC93C`, `#F7F9FD`, `#E3E7F2`).

#### C. `apps/web-creator` (4 routes)

| Route | Component | API gọi | Trạng thái & ghi chú audit |
|---|---|---|---|
| `/dang-nhap` | `LoginPage` | `login` | Dùng `LoginForm` từ `@fudii/auth-client` |
| `/` | `OverviewPage` | `searchProducts(limit=1)`, `getRecipes`, `getArticles` | Đủ trạng thái lỗi cơ bản; ghi rõ chưa có affiliate/hoa hồng |
| `/tai-nguyen` | `ResourcesPage` | `searchProducts(limit=24)`, `getRecipes`, `getArticles` | Đủ pending/error/empty; chỉ hiển thị 6 công thức & 6 bài viết đầu, không phân trang |
| `*` | `NotFoundPage` | — | Trang 404 nội bộ |

**Layout:** `CreatorLayout.tsx` dùng `RequireAuth app="creator"`, sidebar `252px` (**2 mục thật**, 13 mục `"sắp có"`), mobile drawer + bottom nav 3 mục. Hardcode bảng màu FUDII OS tương tự `AdminLayout`.

### 2.3 Kiểm kê Shared Packages

| Package | Chủ sở hữu | Nội dung hiện có | Ghi chú / Gap |
|---|---|---|---|
| `@fudii/ui` (`b2b/packages/ui`) | Agent B | 11 component shadcn (`alert`, `badge`, `button`, `card`, `input`, `label`, `select`, `separator`, `table`, `tabs`, `textarea`) + `src/styles/globals.css` | Thiếu component nền cho W1: `dialog`/`sheet` (modal có focus trap/Escape), `skeleton`, `toast`/`sonner` hoặc status banner, `empty-state`, `dropdown-menu`/`popover` (mega menu header), `accordion` (FAQ). `globals.css` chỉ chứa bộ màu cũ `fudii.css`. |
| `@fudii/api-client` (`b2b/packages/api-client`) | **Agent A** (B chỉ review & tiêu thụ) | 29 hàm API + `apiFetch` (tự gắn `x-fudii-csrf: 1`, `credentials: "same-origin"`, hỗ trợ `next: { revalidate, tags }`), `ApiError`, `ApiProvider` (`staleTime: 30_000`, retry tối đa 2 lần lỗi 5xx), `useMe` | Chưa có: `PUT/PATCH/DELETE` helper, header `If-Match`/`Idempotency-Key`, error envelope `{code, message, request_id, details}`, cursor pagination, admin catalog/content CRUD/revision/publish, SSE event types. |
| `@fudii/auth-client` (`b2b/packages/auth-client`) | B + A review | `LoginForm`, `useLogout`, `RequireAuth` | **`useLogout()` chỉ gọi `qc.setQueryData(["me"], null)`**, chưa xóa toàn bộ cache riêng tư (`qc.clear()` / `qc.removeQueries()`), có nguy cơ lộ dữ liệu tài khoản cũ nếu đổi tài khoản trong cùng phiên trình duyệt. |

### 2.4 Audit SSR, Caching, Hiệu năng tải sản phẩm & Bundle

| Hạng mục | Hiện trạng thực tế | Đánh giá & hành động đề xuất |
|---|---|---|
| **Chiến lược render công khai** | `(public)/layout.tsx` đặt `export const dynamic = "force-dynamic"`; mọi `fetch` truyền `PUBLIC_CACHE = { cache: "force-cache", next: { revalidate: 300 } }`. | **Tốt cho build không cần backend & SSR đầy đủ HTML**, nhưng **thiếu `tags`** nên không thể purge có chọn lọc khi Admin publish/unpublish (chỉ chờ hết TTL 5 phút). Chưa chuyển sang ISR/SSG hàng loạt; giữ `force-dynamic` + tagged fetch cache và bổ sung revalidation handler ở B1b. |
| **Query waterfall** | `danh-muc/[slug]/page.tsx:25-26`, `ecatalogue/[slug]/page.tsx:23-24`, `giai-phap/[segment]/page.tsx:32-36` gọi 2 API tuần tự (thêm `getSolution` rồi kéo toàn bộ `getRecipes({})`). Ngoài ra `(public)/layout.tsx` gọi `getCompanies` trên mọi request. | Chuyển sang `Promise.all` (vẫn xử lý `orNotFound` đúng cho entity chính) và yêu cầu A thêm filter `segment` vào `GET /content/recipes`. |
| **Streaming & ranh giới lỗi** | Chưa có `<Suspense>` cho các khối phụ trên trang công khai; không có `loading.tsx` hay `error.tsx` ở bất kỳ route segment nào. | Bổ sung `loading.tsx` (skeleton) + `error.tsx` (retry rõ ràng) + `<Suspense>` cho khối gợi ý/liên quan ở B1a; giữ metadata và `orNotFound()` trước stream để đảm bảo HTTP 404 thật. |
| **Ảnh & LCP** | 116 ảnh sản phẩm là `.webp` trong `public/images/products/` (14/130 sản phẩm chưa có ảnh); ảnh công thức/bài viết hotlink `images.unsplash.com`. `next.config.ts` chưa bật `formats: ["image/avif", "image/webp"]`. **`ProductGrid` (`ProductCard.tsx:42`) hardcode `priority={i < 4}`** nên trang `/san-pham/[slug]` preload thêm 4 ảnh sản phẩm liên quan nằm dưới fold, tranh băng thông với ảnh LCP chính! | Thêm prop `prioritizeFirst?: number` (mặc định `0` cho khối dưới fold, `4` cho lưới trên fold); bật `formats: ["image/avif", "image/webp"]`; tự host ảnh công thức/landing thay cho hotlink Unsplash khi có quyền sử dụng. |
| **Font** | `layout.tsx` chỉ tải `Be_Vietnam_Pro` (`400`, `700`), nhưng `HomePage` (`page.tsx:31`) và `SiteHeader` (`SiteHeader.tsx:28`) dùng class `font-serif` (rơi về font serif hệ thống). | Phù hợp với bản `FOOD2BIZ v17 Feedback 8.12` (`v16.css` chuyển toàn bộ sang sans `Be Vietnam Pro` — bỏ `font-serif` và không tải `Lora`/`Playfair Display` thừa; cân nhắc thêm weight `600`/`800` sau khi đo ảnh hưởng LCP). |
| **Bundle size** | `web-b2b`: tổng static JS chunks `.next/static/chunks/*.js` = `883.22 kB` (không nén; chunk lớn nhất `223.94 kB`), WebMCP tách riêng `8.10 kB + 10.13 kB` lazy-load. `web-admin`: **1 chunk JS `526.47 kB`** (`165.95 kB` gzip) — cảnh báo Vite > 500 kB. `web-creator`: **1 chunk JS `515.51 kB`** (`162.69 kB` gzip) — cảnh báo Vite > 500 kB. | Bổ sung `React.lazy()` theo route cho `web-admin` và `web-creator` trong B1b để tách bundle dưới 500 kB và sẵn sàng cho editor/AI UI. |
| **Phân trang & tìm kiếm** | `/san-pham` dùng `limit=24`, `offset=(page-1)*24` với `?trang=N`. `/danh-muc/[slug]` và `/ecatalogue/[slug]` đặt cứng `limit=100` không phân trang. Chưa có tìm kiếm debounce / filter theo brand, origin trên Web B2B. | Giữ `?trang=N` self-canonical cho SEO; chuẩn bị hỗ trợ filter/sort URL-backed + `AbortController` cho tìm kiếm client khi cần. |

### 2.5 Audit Auth, Bảo mật UI & Cô lập Cache

| Kiểm tra | Hiện trạng | Đánh giá |
|---|---|---|
| Cookie phiên & CSRF | Cookie `fudii_session` HttpOnly SameSite=Lax (same-origin qua NGINX), `apiFetch` tự gắn `x-fudii-csrf: 1` cho request ghi. Không lưu token/PII vào `localStorage`/`sessionStorage`. | **Đạt** |
| Cô lập cache khi đăng xuất / đổi vai trò | `useLogout()` (`packages/auth-client/src/index.tsx:84-90`) chỉ reset key `["me"]`, không xóa `["portal"]`, `["accounts"]`, `["admin-products"]`, v.v. | **Cần sửa ở B1b:** gọi `qc.clear()` (hoặc xóa toàn bộ private query prefix) và đóng kết nối SSE private ngay khi logout hoặc 401. |
| Ngăn index khu riêng tư | `robots.ts` disallow `PRIVATE_PATHS`; `next.config.ts` gắn `X-Robots-Tag: noindex, nofollow` cho `/tai-khoan/:path*`, `/dang-nhap`, `/dang-ky`; NGINX gắn `X-Robots-Tag` cho `:8081`, `:8082`; `index.html` của Admin/Creator có `<meta name="robots" content="noindex, nofollow">`. | **Đạt** (đã xác minh live header trên `127.0.0.1:3014`). |
| Security headers & XSS | `next.config.ts` có `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`. `JsonLd.tsx` escape `<` → `\u003c`. `ArticlePage` render block cấu trúc, không dùng `dangerouslySetInnerHTML` cho nội dung bài viết. **Chưa có Content-Security-Policy (CSP)** ở `next.config.ts` hoặc `nginx.conf`. | **Cần phối hợp với Agent C** thiết kế CSP tương thích Next.js (script nonce / JSON-LD / `next/image` / SSE `connect-src 'self'`). |
| Tính toán giá vốn | `FoodCostCalculator.tsx` ghi rõ "Nhập giá mua… Dữ liệu chỉ tính trên máy bạn"; `food-cost.ts` dùng số thực JS + `Math.round()` (phù hợp VND nguyên, cần lưu ý chính sách exact decimal ở backend W2). | **Đạt** về provenance (không dùng giá giả). |

### 2.6 Audit SEO / GEO / AEO (đối chiếu `seo-geo-standards.md`)

| Tiêu chí | Hiện trạng kiểm chứng | Gap cần xử lý |
|---|---|---|
| HTML đầy đủ từ server + 1 `<h1>` | **16/16** route công khai kiểm tra live trả HTTP 200, đầy đủ nội dung không cần JS, đúng **1 `<h1>`**. | Prototype `FOOD2BIZ v17` `index.html` có **0 `<h1>`** — bắt buộc bổ sung `<h1>` khi dựng lại B1a. |
| Metadata duy nhất, canonical, OG | `pageMetadata()` thống nhất trên mọi trang; `seo_title`/`meta_description`/`social_image_url`/`noindex` override sẵn sàng. | **Copy còn sót:** `/san-pham` (`san-pham/page.tsx:24`) và `/danh-muc/[slug]` (`danh-muc/[slug]/page.tsx:17`) còn chữ `"giá sỉ"` trong `<title>`; `SiteFooter.tsx:13` ghi `"báo giá theo tài khoản"`. Cần cập nhật đồng bộ với quyết định no-price MVP. |
| Phân trang & tìm kiếm nội bộ | `/san-pham?trang=2` self-canonical, không `noindex`; `/san-pham?q=cot+dua` trả `noindex, follow` + canonical `/san-pham`. | **Đạt.** |
| Redirect `.html` cũ & 404 thật | `/index.html` → `308 /`; `/san-pham/nuoc-ep-quyt-malee-200-ml.html` → `308 /san-pham/nuoc-ep-quyt-malee-200-ml`; slug sai → `404` thật. | Khi dựng landing mới phải giữ nguyên rule 308 và bổ sung map redirect nếu URL mới/cũ thay đổi. |
| JSON-LD (`schema-dts`) | Hợp lệ cú pháp 16/16 trang: `Organization`, `WebSite`, `BreadcrumbList`, `ItemList`, `Product` (chỉ GTIN hợp lệ, **0 `offers`/giá/review/rating**), `Recipe`, `Article`. | Giữ nguyên quy tắc không bịa `offers`/`AggregateRating`. `FAQPage` chỉ thêm cho section FAQ trang chủ khi nội dung thật & không hứa giỏ hàng/checkout. |
| Sitemap, Robots, `llms.txt` | `/sitemap.xml` động gồm **189 URL** (8 trang mục + 181 entries published & indexable); `/robots.txt` cấu hình nhóm SearchBot/UserFetcher/TrainingBot (`AI_TRAINING_CRAWLERS`); `/llms.txt` 4.370 byte. | Cần bổ sung tag cache `seo:sitemap` và `seo:llms` ở B1b để purge ngay khi publish/unpublish. |
| GEO / AEO & E-E-A-T | Có direct-answer, bảng `<dl>`/`<table>` thông số, `<time>` cập nhật, `source_note`, topic cluster theo ngành. | Chưa có tác giả chuyên gia thật (`author_name` rỗng → fallback Organization); chưa đo được AI Search 50 câu (chưa deploy công khai). |

### 2.7 Audit WebMCP (11 tool công khai)

Xác minh khớp 100% với `docs/architecture/webmcp-tools.md` và `AI.md` §5:

| # | Tool | Giới hạn input (Zod) | Nơi đăng ký hiện tại | Gap / Ghi chú |
|---|---|---|---|---|
| 1 | `search_products` | `query?` ≤100, `category?` ≤60, `brand?` ≤120, `limit` 1–20 | `(public)/layout.tsx` (mọi trang công khai) | **Copy lỗi thời ở `tools.ts:86`:** còn câu `"giá sỉ chỉ hiển thị cho tài khoản doanh nghiệp"` (cần sửa trong B1a cùng `eval-scenarios.json:87` thành thông điệp trung thực chưa công bố giá). |
| 2 | `list_categories` | `{}` | `(public)/layout.tsx` | Đạt |
| 3 | `search_knowledge` | `query` 2–100 | `(public)/layout.tsx` | Đạt (không thêm RAG) |
| 4 | `get_business_solution` | `business_type` ∈ 9 segment | `(public)/layout.tsx` | Đạt |
| 5 | `get_business_contact` | `{}` | `(public)/layout.tsx` | Đạt |
| 6 | `get_product_details` | `slug` 1–160 | `/san-pham`, `/san-pham/[slug]`, `/danh-muc/[slug]` | **Gap:** chưa đăng ký trên `/ecatalogue/[slug]` (dù trang này hiển thị danh sách sản phẩm). |
| 7 | `compare_products` | `slugs` 2–4 | `/san-pham`, `/san-pham/[slug]`, `/danh-muc/[slug]` | Như trên (thiếu ở `/ecatalogue/[slug]`). |
| 8 | `get_purchase_link` | `slug` 1–160 | `/san-pham`, `/san-pham/[slug]`, `/danh-muc/[slug]` | Như trên. Nếu W1 hỗ trợ nhiều NCC, giữ tương thích `purchase_url` + bổ sung mảng `purchase_links` không breaking. |
| 9 | `get_recipe` | `slug` 1–120 | `/cong-thuc/[slug]`, `/giai-phap/[segment]`, `/goc-am-thuc/[slug]` | Đạt |
| 10 | `calculate_food_cost` | `servings > 0`, `target_cost_percent` (0,100), `ingredients` 1–50 | `/cong-thuc/[slug]` (món ăn), `/goc-am-thuc/food-cost` | Đạt; giữ giá do người dùng nhập |
| 11 | `calculate_drink_cost` | Như trên (`servings` = số ly) | `/cong-thuc/[slug]` (đồ uống/Café), `/giai-phap/cafe` | Đạt |

- **Feature detection & bundle lazy-load:** `AgentTools.tsx` kiểm tra `"modelContext" in document` qua `useSyncExternalStore` (server trả `false`). Kiểm tra build thật xác nhận mã WebMCP tách riêng thành 2 chunk nhỏ (`35x4vk0eyia34.js` `8.10 kB`, `3osx65-tox0yl.js` `10.13 kB`, cùng Zod lazy-load theo nhu cầu) — trình duyệt thường không tải chunk tool.
- **Bảo mật:** toàn bộ 11 tool `readOnlyHint: true`, chỉ gọi API công khai, không expose ở Admin/Creator hay `/tai-khoan`. Không đăng ký `recommend_products` hay tool ghi khi chưa có nghiệp vụ thật.

### 2.8 Kiểm kê Test & CI Frontend

- **CI hiện hữu (`.github/workflows/b2b-ci.yml`):**
  - Job `frontend` (Ubuntu 24.04, Node 22, pnpm 12.26.0): `pnpm install --frozen-lockfile` → `lint` → `format:check` → `typecheck` → `test` → `build`.
  - Job `lighthouse` (PR chạm `apps/web-b2b|packages|backend|infra|compose.yaml|lighthouserc.cjs`): dựng Docker Compose → `pnpm run seo:lhci` (gate bắt buộc: `SEO >= 95`, `Accessibility >= 95`, `CLS <= 0.1`; cảnh báo: `Performance >= 90`, `Best Practices >= 90`, `LCP <= 2500ms`, `TBT <= 200ms`).
- **Khoảng trống kiểm thử hiện tại:**
  - Chỉ có **13 unit test** (`packages/api-client`: 3; `apps/web-b2b`: 3 `food-cost` + 7 `webmcp`).
  - **0 component unit test** (React Testing Library / Vitest DOM) cho `SiteHeader`, `ProductCard`, `FoodCostCalculator`, `RegisterForm`, `BusinessDashboard`, `WebsiteSeoPage`, `ProductsPage`.
  - **0 Playwright E2E test** trong repo và CI (chưa kiểm thử tự động luồng Admin publish → B2B tab đang mở & tab mới, no-price HTML/RSC, 404, SSE reconnect, mobile keyboard).
  - **Lỗi `format:check` trên Windows:** `.gitattributes` đặt `* text=auto` trong khi máy Windows checkout CRLF cho file không có rule riêng, khiến `prettier --check .` báo 105 file ở local (CI Linux vẫn kiểm soát LF).

---

## 3. Phân tích Prototype FOOD2BIZ v17 Feedback 8.12 & Ánh xạ Template

### 3.1 Kiểm kê VFS thực tế (`b2b/references/landing/FOOD2BIZ_v17_Feedback_8-12.html`)

Phân tích tự động (không đọc nguyên khối vào context, chỉ parse `<script id="vfs">`):

- **Dung lượng file:** `34.070.493 bytes` (`32,49 MiB` / `34,07 MB`)
- **Tổng số tài nguyên VFS:** **444 entries**
  - **248 trang HTML** (tăng 24 trang so với bản v17 cũ 224 trang: thêm `ban-tin/` 10 trang, `nhu-cau/` 9 trang, `nhom/` 3 trang, `doi-tac/` thêm 2 trang)
  - **18 file CSS:** `fudii.css`, `v4.css`, `v5.css`, `v7.css`–`v16.css`, `v18.css`–`v20.css`, `dash17.css`, và bản gộp `site.css` (`394,5 KB`)
  - **10 file JS:** `core.js` (`266,6 KB`), `ai-data.js` (`93,4 KB`), `catalog.js` (`78,6 KB`), `dash17.js` (`77,5 KB`), `canvas.js` (`65,2 KB`), `ai.js` (`49,2 KB`), `tools.js` (`27,1 KB`), `data/tools.js` (`18,5 KB`), `quick.js` (`8,4 KB`), `home.js` (`4,9 KB`)
  - **166 ảnh nhúng base64** (`7,26 MB` chuỗi data URI): `162` `.webp`, `3` `.jpg`, `1` `.png` — phân bổ tại `assets/pc/` (116 ảnh SP), `assets/img/` (37 ảnh thương hiệu/banner/bìa/cửa hàng), `assets/pt/` (13 ảnh danh mục)
  - **186 URL ảnh Unsplash ngoài** (`images.unsplash.com`)
  - **2 file meta tĩnh:** `robots.txt`, `sitemap.xml` (bản xem offline — không dùng)

### 3.2 Ánh xạ 248 trang HTML prototype → Template dùng lại

Nguyên tắc: **không tạo 248 trang tĩnh, không nhúng VFS/iframe/localStorage**. Toàn bộ 248 HTML được gom về **14 nhóm template tái sử dụng**:

| Nhóm trong VFS | Số trang HTML | Template / Route Web B2B | Trạng thái hiện tại | Wave triển khai | Quy tắc SEO / Chính sách |
|---|---:|---|---|---|---|
| `index.html` | 1 | `/` (`(public)/page.tsx`) | Đang là giao diện cũ | **B1a** (dựng lại theo v17 Feedback 8.12) | Thêm `<h1>`, bỏ giá & giỏ hàng, giữ `Organization` + `WebSite` JSON-LD |
| `san-pham/` (`index` + 130 SP) | 131 | `/san-pham`, `/san-pham/[slug]` | ✅ Đã có template SSR | **B1a** (nâng cấp card/filter/layout theo token mới) | Giữ URL & 308 `.html`; 0 giá/0 `offers`; `orNotFound()` 404 |
| `danh-muc/*.html` | 13 | `/danh-muc`, `/danh-muc/[slug]` | ✅ Đã có template SSR | **B1a** (nâng cấp UI + phân trang + parallel fetch) | Giữ URL & 308; bỏ chữ `"giá sỉ"` ở `<title>` |
| `giai-phap/` (`index` + 9 ngành) | 10 | `/giai-phap`, `/giai-phap/[segment]` | ✅ Đã có template SSR | **B1a** (nâng cấp UI + ảnh ngành + liên kết sản phẩm) | Giữ 9 segment slug, topic cluster |
| `ecatalogue/` (`index` + 4 kênh) | 5 | `/ecatalogue`, `/ecatalogue/[slug]` | ✅ Đã có template SSR | **B1a** (bìa eCatalogue + bổ sung 3 WebMCP catalog tools) | Không nhân bản dữ liệu SP; không "giỏ hàng gợi ý" có giá |
| `cong-thuc/` (`index` + 16 món) | 17 | `/cong-thuc`, `/cong-thuc/[slug]` | ✅ Đã có + `FoodCostCalculator` | **B1a/B2** (cải thiện UI, nối deterministic API ở W2) | Giữ `Recipe` JSON-LD & tool `calculate_*_cost` |
| `goc-am-thuc/` (`index` + 9 bài) | 10 | `/goc-am-thuc`, `/goc-am-thuc/[slug]` | ✅ Đã có template SSR | **B1a** (nâng cấp UI đọc bài & liên kết tiêu đề thật) | Giữ `Article` JSON-LD, `<time>`, `source_note` |
| `ban-tin/` (`index` + 9 tin thị trường) | 10 | `/ban-tin`, `/ban-tin/[slug]` (dùng chung template `Article` có phân loại `kind=news`) | ⏳ Chưa có | **B1b / B2** (khi A có model/API tin thị trường đã kiểm duyệt nguồn) | Chỉ đăng tin có nguồn gốc/ngày tháng xác thực; không bịa số liệu |
| `nhu-cau/*.html` (9 biểu mẫu nhu cầu) | 9 | 1 template dùng chung `/nhu-cau/[loai]` (hoặc `/yeu-cau/[loai]`) | ⏳ Chưa có | **B2** (sau khi A có `POST /customer-requests` + consent) | Là lead/RFQ, **không hứa chiết khấu/công nợ/tồn kho** chưa xác minh |
| `nhom/*.html` (3 nhóm: HoReCa, Siêu thị/NK/Mẹ&Bé, Tạp hóa/NPP) | 3 | `/nhom/[slug]` (template gom cụm 9 giải pháp theo 3 nhóm) | ⏳ Chưa có | **B1a / B2** (nếu duyệt đưa vào nav; mặc định liên kết thẳng 9 `/giai-phap/[segment]`) | Canonical rõ, tránh trùng lặp nội dung với `/giai-phap` |
| `doi-tac/` (`index`, `dai-ly-npp`, `nha-may`) | 3 | `/doi-tac`, `/doi-tac/[loai]` (template trang hợp tác) | ⏳ Chưa có | **B2** (gắn form đăng ký đối tác thật `/dang-ky` + thông tin pháp lý) | Không công bố bảng hoa hồng/thu nhập chưa duyệt |
| `tai-khoan.html`, `tai-khoan/*` (12), `dashboard/*` (13) | 26 | `/tai-khoan` (`BusinessDashboard` 11 loại hình; **bỏ `dieu-hanh`**) | 🟡 Khung 11 loại hình đã có | **B2 / B4** (bổ sung widget có dữ liệu thật theo từng wave) | `noindex`, lọc theo organization từ backend; không dựng dashboard giả |
| `dang-ky-doi-tac.html`, `bao-gia.html`, `nhap-hang.html`, `dat-hang.html` | 4 | `/dang-ky` (đã có); `bao-gia` → W2 RFQ; **`nhap-hang`/`dat-hang` KHÔNG dựng checkout** | ✅ `/dang-ky`; ⏳ RFQ; ❌ Checkout | **B2** (RFQ + phương án nhập hàng không thanh toán) | Giữ nguyên ranh giới không bán trực tiếp / không giỏ thanh toán |
| `ve-food2biz.html`, `ve-fudii.html`, `chinh-sach.html`, `du-lieu-ca-nhan.html` | 4 | Template trang tĩnh/CMS `/gioi-thieu`, `/chinh-sach`, `/du-lieu-ca-nhan` | ⏳ Chờ nội dung pháp lý duyệt | **B1b / B2** (qua CMS có duyệt & xuất bản) | 308 từ `ve-food2biz.html`/`ve-fudii.html` về 1 URL chính duy nhất (ADR-01) |
| `future-solution/index.html` | 1 | Shell giao diện Bizzy / 9 Canvas tái sử dụng | ⏳ Chưa có | **B3** (Bizzy streaming) & **B4** (Canvas mở rộng) | Gọi backend AI API có quyền, không gọi LLM từ trình duyệt |
| `thiet-ke/index.html` | 1 | **Không đưa ra trang công khai** (tài liệu thiết kế nội bộ) | ❌ Loại trừ | — | — |
| **Tổng cộng** | **248** | **14 nhóm template** | — | — | **100% trang prototype đã được ánh xạ** |

### 3.3 Đối chiếu chi tiết Giao diện hiện tại ↔ Landing FOOD2BIZ v17 Feedback 8.12

**Web B2B hiện tại (`apps/web-b2b/src/app/(public)/page.tsx`):** chỉ gồm 1 khối Hero tối (navy gradient + 2 nút CTA + ô tìm kiếm + 3 chỉ số đếm) và 4 section phẳng (`Giải pháp`, `Danh mục`, `Công thức`, `Góc ẩm thực`). Header chỉ có 7 link phẳng, không mega menu danh mục/giải pháp.

**Landing mới `FOOD2BIZ v17 Feedback 8.12` (`index.html`):** gồm **Header có mega menu 13 danh mục + 11 mô hình/đối tác**, **16 section nội dung**, và **Footer 4 cột** (2 công ty PKG + ĐT, 9 ngành, chính sách, tài khoản). Bảng đối chiếu & chuyển đổi chính sách từng section:

| # | Section prototype (`class` / `id`) | Nội dung trong prototype | Vi phạm chính sách / SEO phát hiện | Phương án dựng lại ở Web B2B | Wave |
|---|---|---|---|---|---|
| 1 | `bn17` (Hero Carousel) | Slide giới thiệu FOOD2BIZ + Bizzy; ảnh `bn-food2biz*.webp` + Unsplash | **0 thẻ `<h1>`**; copy có *"đúng giá"*, *"Bizzy lên đơn theo ngân sách"* | Dựng Hero SSR ưu tiên LCP với **đúng 1 `<h1>`**, đổi copy sang *"Chọn đúng nguồn hàng nhập khẩu chính ngạch cho mô hình của bạn"*, ảnh LCP `priority` duy nhất (desktop + mobile responsive), nút CTA tới `/giai-phap` & `/san-pham` | **B1a** |
| 2 | `us20` (Cam kết dịch vụ / USP) | 4–5 điểm nổi bật B2B (chính ngạch, hóa đơn VAT, 2 nhà nhập khẩu, quy cách B2B) | Kiểm tra không cam kết giao hàng/tồn kho/chiết khấu chưa xác minh | Dựng thanh USP gọn nhẹ bằng token mới, nội dung trung thực theo `PRODUCT_SCOPE.md` | **B1a** |
| 3 | `pp20s` `#ban-la-ai` (Bạn kinh doanh mô hình nào?) | Chọn mô hình kinh doanh bằng ảnh (`per-*.webp`) | 1 ảnh dùng URL Unsplash ngoài | Dựng bộ chọn mô hình (Server HTML đầy đủ link tới `/giai-phap/[segment]`, tương tác client highlight tab/lọc mã chủ lực không ẩn nội dung khỏi crawler) | **B1a** |
| 4 | `dl20` (**"Giá tốt tuần này"**) | Poster khuyến mãi `deal-poster.webp` + 8 sản phẩm **có giá & nhãn giảm giá đỏ `#E23A2E`** | **VI PHẠM NGHIÊM TRỌNG ADR-02 / `AGENT_RULES.md` §2** (cấm giá sỉ & khuyến mãi giả trên public) | **BỎ hoàn toàn giá & giảm giá.** Đề xuất thay bằng khối **"Sản phẩm nổi bật / Được quan tâm theo mùa"** đọc từ API catalog thật (0 giá, có quy cách/xuất xứ/link NCC) — **cần chủ dự án chốt** | **B1a** (sau chốt) |
| 5 | `br20` ("Thương hiệu uy tín") | Dải logo/sản phẩm thương hiệu từ `/catalog/brands` (21 ảnh SP) | Không lộ giá | Dựng từ `GET /catalog/brands` + link lọc `/san-pham?brand=...` | **B1a** |
| 6 | `c19` (Cam kết theo mô hình) | 5 nhóm pain-point/cam kết theo mô hình kinh doanh | Có nhắc mức giá/chiết khấu minh họa; dùng 5 ảnh Unsplash | Dựng từ dữ liệu `GET /content/solutions` (`pains`/`challenges`), bỏ con số chiết khấu/giá minh họa | **B1a** |
| 7 | `m19` `#ma-chu-luc` ("Mã chủ lực theo mô hình") | 5 tab mô hình × 8 sản phẩm = 40 thẻ SP (`pcx`) | **HIỂN THỊ GIÁ** trên thẻ sản phẩm | Dựng thẻ `ProductCard` theo layout `pcx` mới (bo góc `18px`, ảnh `aspect-square` nền `#F6F7F9`, brand, tên, quy cách · xuất xứ, nút *"Xem chi tiết"* / *"Website bán hàng"*), **tuyệt đối không có giá** | **B1a** |
| 8 | `b19` ("Hỏi nhanh một chạm") | Ô hỏi nhanh Bizzy + prompt gợi ý | Có câu hỏi giá; backend AI chưa triển khai ở W1 | Ở **B1a**: thay bằng thanh **Tìm kiếm sản phẩm & kiến thức thật** (`GET /san-pham?q=`) + gợi ý danh mục/công thức (không gắn chatbot giả). Nâng cấp thành **Bizzy AI streaming thật ở B3** | **B1a** (search) → **B3** (Bizzy) |
| 9 | `for16` (Khối cá nhân hóa ẩn) | `hidden` chờ JS `localStorage` chọn ngành | Tránh ẩn nội dung SEO hoặc dùng localStorage làm state giao dịch | Chỉ hiển thị banner ngữ cảnh nhẹ khi người dùng chủ động chọn mô hình trong phiên (PER-01 rule-based, không LLM) | **B1a / B2** |
| 10 | `ch10` `#tu-van` ("Trò chuyện với AI, hay gặp người thật?") | So sánh 2 kênh: tư vấn AI vs chuyên viên PKG/ĐT | AI chưa mở ở W1 | Ở **B1a**: tập trung kênh liên hệ thật (`getCompanies`: hotline, Zalo, website PKG/ĐT) + link `/lien-he`, `/dang-ky`; thẻ AI gắn trạng thái trung thực *"Sắp ra mắt"* hoặc chỉ hiện ở **B3** | **B1a** → **B3** |
| 11 | `n19` `#ban-tin` ("Góc nhìn thị trường") | 3 bài bản tin + kiến thức | Có câu nhắc biến động giá; ảnh Unsplash | Ở **B1a**: nối với `GET /content/articles` & `GET /content/recipes` thật (Góc ẩm thực & Công thức). Mở rộng mục Bản tin khi A có API tin thị trường đã kiểm duyệt | **B1a** → **B2** |
| 12 | `k19s` `#giai-phap-san-pham` (13 ngành hàng) | Lưới 13 danh mục kèm ảnh `assets/pt/*.webp` | Đạt (không giá) | Dựng từ `GET /catalog/categories` + 13 ảnh thumbnail tối ưu `next/image` | **B1a** |
| 13 | `e19` (4 eCatalogue) | 4 bìa `cover-*.webp`, tiêu đề *"Mở là có giỏ hàng gợi ý"* | Copy *"giỏ hàng gợi ý"* gây hiểu nhầm có checkout | Giữ 4 thẻ eCatalogue từ `GET /content/ecatalogues`, sửa copy thành *"Mở danh mục chọn sẵn theo kênh bán"* → `/ecatalogue/[slug]` | **B1a** |
| 14 | `cta12` `#dat-hang` (Để lại thông tin tư vấn) | Form nhập SĐT/nhu cầu | Chưa có `POST /customer-requests` ở W1; id `#dat-hang` gây hiểu nhầm đặt hàng | Ở **B1a**: khối CTA dẫn sang `/lien-he` & `/dang-ky` (không làm form giả trả thành công). Ở **B2**: nối form lead/RFQ có checkbox đồng ý (consent) tới API thật | **B1a** (CTA) → **B2** (Form thật) |
| 15 | `pa18` ("Cùng phát triển thị trường") | 3 thẻ đối tác (Đại lý/NPP, Nhà máy/Nhãn hàng, Chuyên gia khu vực) | 3 ảnh Unsplash | Dựng khối giới thiệu hợp tác dẫn tới `/dang-ky` (và `/doi-tac/[loai]` ở B2), không cam kết tỷ lệ hoa hồng | **B1a** → **B2** |
| 16 | `f19` `#cau-hoi` (FAQ) | Câu hỏi *"Một giỏ hàng, hai nhà nhập khẩu — hoạt động thế nào?"* | Copy *"một giỏ hàng"* trái mô hình điều hướng sang website PKG/ĐT | Viết lại FAQ trung thực bằng nội dung thực tế (cách tra cứu quy cách, mua hàng trên website chính thức của đơn vị phân phối, đăng ký tài khoản doanh nghiệp). Chỉ gắn `FAQPage` JSON-LD khi chủ dự án duyệt nội dung FAQ thật | **B1a** |

### 3.4 Ma trận xung đột Design Token & Đề xuất ADR-09

Phân tích toàn bộ 16 tầng CSS trong `site.css` (`fudii.css → v4 → v5 → v7 → ... → v20.css`) cho thấy repo hiện có **3 bộ token mâu thuẫn nhau**:

| Token / Thuộc tính | Bộ 1: `packages/ui/src/styles/globals.css` (từ `fudii.css` cũ — đang dùng ở Web B2B) | Bộ 2: Hardcode trong `web-admin` & `web-creator` (từ `Management.html`) | Bộ 3: `FOOD2BIZ_v17_Feedback_8-12.html` (tầng cuối `v16–v20` thắng cascade) | Ghi chú xung đột |
|---|---|---|---|---|
| **Màu thương hiệu chính** | `--primary: #123E73` (`--ring: #1F5A9E`) | `#1E3FA8` (hardcode, active nav/button) | `--f2b / --b: #0A35A6`, hover `#062A85`, `--blue: #0A4BD6` | **3 sắc xanh khác nhau** giữa B2B cũ, Admin/Creator và Landing mới |
| **Màu Navy đậm** | `--navy: #0B2545` | `#13204A` (sidebar) | `--navy: #0A1F4D`, `--navy2: #071638` | Chênh nhẹ nhưng tách làm 3 giá trị rời |
| **Màu nhấn Vàng/Gold** | `--gold: #C9A24B`, `--accent: #F2D38A` (vàng đồng trầm) | `#FFC93C` / `#FFE7A3` (vàng tươi) | `--f2y / --acc / --gold: #F7A800`, `--f2y2: #FFC43D` (vàng cam đậm) | Lưu ý tương phản WCAG ≥ 4.5:1: chữ trắng trên `#F7A800` không đạt → **bắt buộc dùng chữ đậm `#0B1B33`/`#0A1F4D` trên nền vàng** |
| **Màu nền trang & thẻ** | `--background: #FBFCFE`, `--card: #FFFFFF`, `--muted: #EAF0F8` | `#F7F9FD` nền, `#FFFFFF` thẻ, `#F3F6FC` wash | `--paper: #FAF8F5`, `--ivory: #F3EFE8`, `--card: #FFFFFF`, nền ảnh SP `#F6F7F9` | Bộ cũ nền trắng lạnh xanh; bộ mới nền **ấm ivory/paper** |
| **Màu chữ chính / phụ** | `#0B1B30` / `#5E6B7D` | `#13204A` / `#55618C` | `--ink: #111827` (`--ink20: #0B1B33`) / `--muted: #6B7280` (`--mut20: #667085`) | Cần kiểm tra contrast ≥ 4.5:1 trên nền `#FAF8F5` (`#6B7280` trên `#FAF8F5` ≈ 4.6:1, nên chọn `#525B6B` hoặc `#4B5563` cho an toàn) |
| **Màu viền** | `--border: #DDE4EE` | `#E3E7F2` | `--line: #ECE7DE`, `--ln20: #E6EAF0` | Khác sắc ấm vs lạnh |
| **Màu trạng thái** | ok `#1E8E5A`, warn `#B7791F`, err `#D93C2B` | ok `#12A150`, warn `#C98200`, err `#D23B3B` | ok `#18794E`, warn `#A86A00`, err `#D93C2B`, promo `#E23A2E` | Có thể hợp nhất 1 bộ semantic đạt WCAG AA |
| **Typography** | `Be Vietnam Pro` (400/700) + `font-serif` lỗi (chưa tải `Playfair Display`) | `Be Vietnam Pro` / system-ui (offline) | **`v16.css` chốt Sans-only `Be Vietnam Pro`** (`400/500/600/700/800`, `h1–h3` `800`, `-0.025em`); `index.html` có link Google Font `Lora` nhưng **bị `v16.css` ghi đè thành font chết** | Rất quan trọng: không tải `Playfair Display` hay `Lora`! Dùng 1 họ chữ duy nhất `Be Vietnam Pro` giúp LCP nhanh và nhất quán cả 3 web |
| **Container & Radius** | `max-w-6xl` (`1152px`), `--radius: 12px` | `max-w-[1440px]`, `14px` | `--w / --w18: 1200px`, `--hdr: 72px`, `--r-s: 8px`, `--r-m: 16px`, `--r: 18px`, `--r-l: 24px` | Khác nhau ở độ rộng container và bo góc card (`18px` trên `pcx`) |

**Đề xuất cho ADR-09 (trình chủ dự án phê duyệt trước B1a):**
- **Phương án khuyến nghị (Phương án 1 — Hợp nhất theo FOOD2BIZ v17 Feedback 8.12 + scope nhẹ cho OS):**
  - Cập nhật token gốc trong `packages/ui/src/styles/globals.css` theo bộ **v17 Feedback 8.12**: `--primary: #0A35A6`, `--primary-hover: #062A85`, `--navy: #0A1F4D`, `--accent/gold: #F7A800` (foreground `#0B1B33`), `--background: #FAF8F5`, `--surface: #F3EFE8`, `--card: #FFFFFF`, `--foreground: #0B1B33`, `--muted-foreground: #525B6B`, `--border: #E6EAF0`, `--radius-card: 18px`, font duy nhất `Be Vietnam Pro`.
  - Xóa toàn bộ mã hex hardcode trong `SiteHeader`, `HomePage`, `BusinessDashboard`, `AdminLayout`, `CreatorLayout`, `ProductsPage`, `ResourcesPage`; thay bằng biến semantic Tailwind/CSS (`bg-navy`, `text-primary`, `bg-surface`, `border-border`).
  - Cho phép `web-admin` / `web-creator` dùng chung token hoặc đặt lớp override nhẹ `[data-app="os"]` cho nền `#F7F9FD` nếu chủ dự án muốn tách thị giác khu vận hành và trang công khai.
- **Phương án 2 (Giữ 2 theme tách biệt qua `[data-theme]`):** giữ `globals.css` cho B2B theo v17 Feedback 8.12 và tạo `[data-theme="fudii-os"]` riêng cho Admin/Creator (không còn hardcode hex).

### 3.5 Kiểm kê nguồn gốc tài sản & bản quyền ảnh (Asset Provenance)

| Nhóm tài sản | Số lượng | Vị trí trong VFS / Repo | Nguồn gốc & rủi ro bản quyền | Hướng xử lý đề xuất |
|---|---:|---|---|---|
| Ảnh sản phẩm (`assets/pc/*`) | 116 | VFS: 113 `.webp` + 3 `.jpg`; Repo: **116 `.webp`** tại `apps/web-b2b/public/images/products/` (khớp 100% mã SP; còn 14/130 SP chưa có ảnh) | Ảnh bao bì sản phẩm do PKG / Đồng Thắng cung cấp trong prototype | Giữ 116 ảnh `.webp` hiện có; yêu cầu xác nhận quyền công bố công khai từ PKG/ĐT trước khi go-live; bổ sung 14 ảnh thiếu qua luồng upload/media chuẩn ở W1+. |
| Ảnh danh mục (`assets/pt/*`) | 13 | VFS: 13 `.webp` (`assets/pt/*.webp`); **chưa trích ra repo** | Ảnh đại diện 13 ngành hàng từ ảnh sản phẩm | Trích tối ưu vào `public/images/categories/` ở B1a sau khi xác nhận quyền cùng ảnh sản phẩm. |
| Ảnh logo, banner, bìa eCatalogue, persona (`assets/img/*`) | 37 | VFS: `logo-food2biz*` (3), `bn-*` (8), `cover-*` (4), `per-*` (4), `shelf-*` (4), `banner-*` (2), `deal-poster.webp` (1), `minimart-aisle.webp` (1), `ship.webp` (1), **và 9 ảnh chuỗi siêu thị bên thứ ba** (`aeon-1`, `aeon-mall`, `coop-extra`, `coopmart`, `emart`, `go`, `lotte`, `mega`, `mega-1`) | **RỦI RO PHÁP LÝ:** 9 ảnh siêu thị (`aeon`, `coopmart`, `emart`, `go`, `lotte`, `mega`) chứa thương hiệu/hình ảnh địa điểm bên thứ ba. `deal-poster.webp` chứa nội dung khuyến mãi giá. | **KHÔNG đưa 9 ảnh chuỗi siêu thị và `deal-poster.webp` vào production** khi chưa có giấy phép bằng văn bản. Chỉ sử dụng `logo-food2biz*` (theo ADR-01), `bn-*` (sau rà soát không chứa giá), `cover-*`, `per-*` nếu chủ dự án xác nhận quyền sở hữu. |
| Ảnh minh họa ngoài (`images.unsplash.com`) | 186 URL duy nhất | Nhúng trực tiếp URL Unsplash trong HTML/dữ liệu công thức & bài viết (`next.config.ts` đang allow `images.unsplash.com`) | Phụ thuộc CDN ngoài (tăng LCP từ `0,8s` lên `2,7–3,2s` như đo ở báo cáo 05/12), nguy cơ chết link hoặc thay đổi giấy phép | Trong B1a tạm giữ `remotePatterns` để không vỡ ảnh công thức/bài viết cũ; kế hoạch dài hạn (W1b/W2) thay bằng ảnh nội bộ được duyệt trên object storage / CDN riêng. |
| Dữ liệu nhạy cảm / minh họa trong JS VFS | 4 cụm | `catalog.js` (`PR` giá sỉ, `RANK`, `NET`, `PROV`), `ai-data.js` (`CTV`, `AGENCY`, `EXPERTS`), `dash17.js` | **CẤM TRÍCH / CẤM NHẬP PRODUCTION** (`AGENT_RULES.md` §2, `html-mapping.md`) | Tuyệt đối không trích xuất; chỉ giữ trong `b2b/references/` làm tài liệu tham khảo. |

---

## 4. Kế hoạch dựng lại Landing Page theo FOOD2BIZ v17 Feedback 8.12 (cho B1a)

### 4.1 Nguyên tắc bất biến (Non-negotiables)

1. **Bảo toàn 100% URL, Redirect & Canonical:** giữ nguyên toàn bộ 14 route công khai (`/`, `/san-pham`, `/san-pham/[slug]`, `/danh-muc`, `/danh-muc/[slug]`, `/giai-phap`, `/giai-phap/[segment]`, `/ecatalogue`, `/ecatalogue/[slug]`, `/cong-thuc`, `/cong-thuc/[slug]`, `/goc-am-thuc`, `/goc-am-thuc/[slug]`, `/lien-he`), giữ rule `308` cho `/index.html` và `/:path*.html`, giữ `?trang=N` self-canonical và `?q=` `noindex`, giữ `orNotFound()` trả 404 thật.
2. **Bảo toàn SEO/GEO/JSON-LD:** mỗi trang đúng 1 `<h1>` (khắc phục lỗi thiếu `<h1>` của prototype), `generateMetadata` → `pageMetadata()`, `<Breadcrumbs>` trên mọi trang con, JSON-LD qua `schema-dts` (`Organization`, `WebSite`, `BreadcrumbList`, `ItemList`, `Product`, `Recipe`, `Article`) — **không `offers`, không giá, không review/rating/tồn kho giả**.
3. **Bảo toàn 11 WebMCP tool:** giữ nguyên hợp đồng input/output + Zod + `AbortSignal`, bổ sung đăng ký 3 catalog tool trên `/ecatalogue/[slug]` và sửa câu mô tả lỗi thời ở `tools.ts:86`.
4. **Không giá công khai & không checkout:** mọi thẻ sản phẩm `ProductCard` mới chỉ hiển thị ảnh, thương hiệu, tên, quy cách, xuất xứ và nút dẫn sang chi tiết / website bán hàng hợp lệ trong `COMMERCE_HOSTS` (hoặc `/lien-he` nếu chưa có link).
5. **Server Components mặc định:** toàn bộ nội dung chính của landing render trên server; chỉ tách các đảo tương tác nhỏ thành Client Component (`HeroCarousel`, `SegmentSwitcher`, `HeaderMegaMenu`, `QuickSearchBar`). Không ẩn nội dung SEO sau thao tác click.

### 4.2 Kiến trúc component tái sử dụng cho B1a

```text
b2b/packages/ui/src/
  styles/globals.css            # Bộ token thống nhất theo ADR-09 (v17 Feedback 8.12)
  components/                   # Thêm qua shadcn CLI nếu cần: dialog, sheet, skeleton, accordion

b2b/apps/web-b2b/src/
  components/
    SiteHeader.tsx              # Header v17: topbar, logo, mega menu 13 danh mục + 9 ngành, CTA, mobile drawer + bottom nav
    SiteFooter.tsx              # Footer 4 cột (PKG + ĐT, 9 ngành, danh mục, chính sách/tài khoản)
    EmptyState.tsx              # Trạng thái trống chuẩn
    ErrorFallback.tsx           # Trạng thái lỗi + nút thử lại
    Skeletons.tsx               # Skeleton cho lưới SP, chi tiết SP, landing section
  features/
    landing/
      HeroSection.tsx           # Đúng 1 <h1>, ảnh LCP priority duy nhất, CTA kép + tìm kiếm nhanh
      ServicePillars.tsx        # Thanh cam kết B2B (us20)
      BusinessModelPicker.tsx   # Chọn mô hình kinh doanh (pp20s) — link SSR đầy đủ + highlight client
      FeaturedProductsSection.tsx # Thay dl20 (KHÔNG giá) + m19 mã chủ lực theo mô hình
      BrandStrip.tsx            # Thương hiệu uy tín từ /catalog/brands (br20)
      CategoryGrid.tsx          # 13 ngành hàng kèm ảnh (k19s)
      EcatalogueShowcase.tsx    # 4 eCatalogue theo kênh bán (e19, không "giỏ hàng")
      KnowledgeHighlight.tsx    # Công thức & Góc ẩm thực mới nhất (thay n19 ở B1a)
      PartnerCallout.tsx        # Khối hợp tác & CTA liên hệ/đăng ký (pa18 + cta12)
      FaqSection.tsx            # FAQ trung thực (f19, không hứa 1 giỏ hàng chung)
    catalog/
      ProductCard.tsx           # Thẻ pcx mới (bo 18px, ảnh 1:1, không giá, prop prioritizeFirst rõ ràng)
      CatalogFilters.tsx        # Bộ lọc URL-backed (category/brand/origin/q) cho /san-pham
```

### 4.3 Kế hoạch hiệu năng, Responsive & Accessibility

- **Hiệu năng & LCP:**
  - Tải 1 họ font duy nhất `Be_Vietnam_Pro` (`next/font/google`, `display: "swap"`). Không tải `Lora` hay `Playfair Display`.
  - Chỉ **1 ảnh duy nhất** trên fold được gắn `priority` (ảnh Hero trên `/`, ảnh sản phẩm chính trên `/san-pham/[slug]`, tối đa 4 ảnh đầu trên `/san-pham` và `/danh-muc/[slug]`). Mọi khối dưới fold đặt `loading="lazy"` (`priority={false}`).
  - Bật `images.formats: ["image/avif", "image/webp"]` trong `next.config.ts`; khai báo chính xác `sizes` cho mọi `<Image>` để tránh tải ảnh quá khổ trên mobile.
  - Bọc các section dưới fold (công thức, bài viết, sản phẩm liên quan) trong `<Suspense fallback={<SectionSkeleton />}>` kết hợp tải song song `Promise.all` ở server; không kéo toàn bộ 130/10.000 SP vào client JS.
- **Responsive & Accessibility:**
  - Kiểm thử ở 4 mức viewport: `390px` (mobile), `768px` (tablet), `1280px` & `1440px` (desktop); đảm bảo `scrollWidth <= innerWidth`.
  - Điều hướng bàn phím đầy đủ cho Mega Menu, Drawer mobile, Tabs mô hình và FAQ (`aria-expanded`, `aria-controls`, `Escape` để đóng, focus ring rõ ràng).
  - Tương phản chữ ≥ 4.5:1 (đặc biệt chữ trên nền vàng `#F7A800` phải dùng `#0B1B33`), vùng chạm tối thiểu `44×44px` cho nút/link mobile, tôn trọng `prefers-reduced-motion` (tắt auto-advance carousel khi bật giảm chuyển động).

### 4.4 Chiến lược Component Unit Tests & Test-only Fixtures (độc lập với backend)

- Tạo thư mục fixture **chỉ dùng trong test**: `b2b/apps/web-b2b/src/__fixtures__/` (gắn guard ESLint hoặc quy ước cấm import từ `src/app/**` và `src/features/**` ngoài `*.test.ts(x)`).
- Các bộ test trình diễn/hợp đồng UI có thể viết độc lập ngay ở B1a (không cần mock production API):
  1. `ProductCard.test.tsx`: xác nhận hiển thị quy cách/xuất xứ/link chi tiết, **tuyệt đối không xuất hiện ký tự/trường giá** (`đ`, `VND`, `price`), không đặt `priority` khi `priority={false}`.
  2. `HeroSection.test.tsx`: xác nhận đúng **1 `<h1>`**, có link `/giai-phap`, `/san-pham`, không chứa copy hứa hẹn đặt hàng/giá sỉ.
  3. `MetadataAndJsonLd.test.ts`: test `pageMetadata()`, `productLd()`, `productListLd()`, `recipeLd()`, `articleLd()` đảm bảo không có `offers`/`price`/`aggregateRating`/`review`, GTIN hợp lệ, canonical đúng.
  4. `WebMCPTools.test.ts`: mở rộng test hiện có (7 test) cho đủ 11 tool + kiểm tra mô tả không hứa giá sỉ.
  5. `SiteHeader.test.tsx`: kiểm tra `aria-label`, trạng thái đóng/mở menu bằng bàn phím, link hợp lệ.

---

## 5. Kết quả Baseline Thực tế (09/12/2026 — SHA `363cb9c`)

### 5.1 Kiểm tra tĩnh, Unit Test & Build (đã chạy thật)

Môi trường đo: Windows 11, Node `v22.20.0`, pnpm `12.26.0`, cài đặt bằng `pnpm install --frozen-lockfile` (`1026` package, supply-chain policy PASS, không đổi lockfile).

| Kiểm tra | Lệnh thực thi (trong `b2b/`) | Trạng thái | Bằng chứng thực tế |
|---|---|---|---|
| ESLint | `pnpm run lint` | **PASS** | Exit 0 trên 3 web và 3 shared package |
| TypeScript | `pnpm run typecheck` | **PASS** | Exit 0 trên 6 workspace (`ui`, `api-client`, `auth-client`, `web-admin`, `web-creator`, `web-b2b` gồm `next typegen`) |
| Unit test | `pnpm run test` | **PASS (13/13)** | `@fudii/api-client`: `3/3` (`src/index.test.ts`, 54 ms); `@fudii/web-b2b`: `10/10` (`food-cost.test.ts` 3/3 + `webmcp/tools.test.ts` 7/7) |
| Production build | `pnpm run build` | **PASS** | `web-b2b` Next.js 16.5.0 Turbopack compiled `9.9s` + TS `18.3s` (19 Dynamic `ƒ` + 3 Static `○` routes); `web-admin` Vite `1.26s` (`dist/assets/index-*.js` **`526.47 kB`**, gzip `165.95 kB`, CSS `45.19 kB` — **cảnh báo > 500 kB**); `web-creator` Vite `1.26s` (`dist/assets/index-*.js` **`515.51 kB`**, gzip `162.69 kB`, CSS `44.81 kB` — **cảnh báo > 500 kB**) |
| Prettier format | `pnpm run format:check` | **FAIL (lỗi có sẵn)** | Exit 1 trên 105 file cũ do khác biệt line ending CRLF trên Windows (đã được ghi nhận sẵn trong `post-task-4-gap-analysis.md`). File báo cáo mới `b2b/docs/audits/B-ui-seo.md` được kiểm tra riêng bằng `prettier --check`. |

### 5.2 Kiểm tra Live SSR, SEO, No-Price & Lighthouse CI

Khởi chạy server `next start --port 3014 --hostname 127.0.0.1` cô lập riêng cho worktree `#14` (kết nối read-only tới API `http://127.0.0.1:18000` đang chạy sẵn; không chạm hay khởi động lại container Docker nào):

- **Kiểm tra HTML/SEO/No-Price trên 26 URL mẫu (`audit_live_seo.mjs`):**
  - **16/16 route công khai:** HTTP `200`, đúng `1` thẻ `<h1>`, JSON-LD hợp lệ cú pháp (`ldOk=true`), **0 `offers`/giá/rating** trong JSON-LD, **0 trường giá** (`reference_price`, `wholesale_price`, `unit_price`, `cost_price`) trong HTML & RSC payload.
  - **Phân trang & tìm kiếm:** `/san-pham?trang=2` → canonical tự trỏ `.../san-pham?trang=2` (indexable); `/san-pham?q=cot+dua` → `<meta name="robots" content="noindex, follow">` + canonical `.../san-pham`.
  - **Redirect 308 & 404 thật:** `/index.html` → `308 /`; `/san-pham/nuoc-ep-quyt-malee-200-ml.html` → `308 /san-pham/nuoc-ep-quyt-malee-200-ml`; `/san-pham/slug-khong-ton-tai-999` → `404`; `/danh-muc/slug-khong-ton-tai-999` → `404`.
  - **Chặn index khu riêng tư:** `/tai-khoan`, `/dang-nhap`, `/dang-ky` đều có header `X-Robots-Tag: noindex, nofollow`.
  - **Tài nguyên crawler:** `/sitemap.xml` HTTP `200` (**189 URL**); `/robots.txt` HTTP `200` (35 dòng); `/llms.txt` HTTP `200` (4.370 byte).
  - **Lưu ý phát hiện:** `/san-pham` và `/danh-muc/cotdua` còn cụm chữ `"giá sỉ"` trong `<title>` (không phải giá số nhưng cần chỉnh đồng bộ chính sách ở B1a).

- **Lighthouse CI (`LHCI_BASE_URL=http://127.0.0.1:3014 pnpm run seo:lhci`, trung vị 3 lần/trang, Chrome headless):**

| Trang | Perf | A11y | BP | SEO | LCP (ms) | TBT (ms) | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/` | 75 ⚠️ | 96 | 100 | 100 | 967 | 1 309 ⚠️ | 0 |
| `/san-pham` | 98 | 96 | 100 | 100 | 1 017 | 156 | 0 |
| `/san-pham/nuoc-ep-quyt-malee-200-ml` | 89 ⚠️ | 96 | 100 | 100 | 2 845 ⚠️ | 317 ⚠️ | 0 |
| `/danh-muc/cotdua` | 93 | 96 | 100 | 100 | 2 948 ⚠️ | 144 | 0 |
| `/giai-phap/cafe` | 99 | 96 | 100 | 100 | 766 | 119 | 0 |
| `/cong-thuc/ca-ri-do-vai` | 94 | 96 | 100 | 100 | 2 743 ⚠️ | 157 | 0 |
| `/goc-am-thuc/food-cost` | 95 | 96 | 100 | 100 | 2 692 ⚠️ | 125 | 0 |

- **Kết quả assertion (`lighthouserc.cjs`):** **PASS (exit 0)** — 0 lỗi `error` (`SEO ≥ 95`, `Accessibility ≥ 95`, `CLS ≤ 0.1` đều đạt).
- **Quan sát chẩn đoán cho B1a (tách rõ lab vs thực tế):**
  - **Accessibility giảm từ `100` (báo cáo 05/12) xuống `96`** trên cả 7 trang (vẫn vượt ngưỡng 95) — dấu hiệu phát sinh từ thành phần dùng chung ở header/mobile nav sau đợt chỉnh sửa gần đây; B1a cần rà lại độ tương phản & aria khi dựng lại `SiteHeader`.
  - **LCP `2,69–2,95 s`** trên 4 trang ảnh lớn (`/san-pham/[slug]`, `/danh-muc/cotdua`, `/cong-thuc/[slug]`, `/goc-am-thuc/[slug]`) phù hợp đúng 2 nguyên nhân đã chỉ ra ở §2.4: hotlink ảnh Unsplash ngoài + `ProductGrid` preload 4 ảnh liên quan dưới fold bằng `priority={i < 4}`.
  - **TBT trên `/` (`1 309 ms`) và `/san-pham/[slug]` (`317 ms`)** là số liệu lab trên máy Windows chạy song song nhiều tác vụ, cần đo lại trên CI Ubuntu khi dựng B1a (không coi là Core Web Vitals thực tế).

### 5.3 Các kiểm tra NOT RUN & Lý do trung thực

| Kiểm tra | Trạng thái | Lý do cụ thể |
|---|---|---|
| `pnpm seo:unlighthouse` (chạy lại sau sửa phân trang) | **NOT RUN** | Mục tiêu B0 chỉ audit baseline 7 trang chuẩn qua `seo:lhci`; crawl 40–189 URL toàn site sẽ chạy tại gate B1a trên stack Docker hoàn chỉnh. |
| WebMCP Inspector (`GoogleChromeLabs/webmcp-tools`) | **NOT RUN** | Cần trình duyệt Chrome phiên bản hỗ trợ API thử nghiệm `document.modelContext` + extension Inspector (chưa có trên máy audit). |
| WebMCP Evals (14 kịch bản `tests/webmcp/eval-scenarios.json`) | **NOT RUN** | Cần Chrome hỗ trợ WebMCP + API key mô hình AI và ngân sách eval (chưa cấu hình trong W0). |
| Claude SEO (`/seo audit`, `/seo page`) | **NOT RUN** | Plugin tùy chọn do người dùng cài bằng `/plugin` trong Claude Code; không khả dụng trong phiên audit tự động. |
| Playwright E2E (Admin → B2B realtime, keyboard mobile) | **NOT RUN** | Chưa có bộ test Playwright và chưa có API publish/SSE ở W0 (dự kiến triển khai ở B1b). |
| Core Web Vitals thật (CrUX), Search Console, Bing Webmaster, Benchmark AI Search 50 câu | **NOT RUN (Pending)** | Website chưa deploy tên miền công khai và chưa được lập chỉ mục. |
| Khởi động stack NGINX `127.0.0.1:8080-8082` | **NOT RUN** | Container `fudii-b2b-nginx-1` đang chạy sẵn từ phiên khác trả empty reply (`curl 52`); theo `AGENT_RULES.md` §1 Agent B không dừng/khởi động lại container Docker không thuộc worktree riêng. |

---

## 6. Thiết kế Realtime (SSE Client + Signed Next Revalidation) & Trạng thái UI

### 6.1 Thiết kế Shared SSE Client

- **Vị trí đề xuất (B sở hữu trong W1b):** `b2b/packages/event-client/` (workspace package mới `@fudii/event-client` — hoặc đặt trong `apps/web-b2b/src/lib/realtime/` nếu muốn tránh thêm workspace package/lockfile ở bước đầu; khuyến nghị package riêng qua 1 PR manifest/lockfile nhỏ được duyệt để cả 3 web dùng chung).
- **2 kênh SSE tách biệt tuyệt đối (theo `CONTRACTS.md` §5):**
  1. **Public stream (`GET /api/v1/events/public`):** dùng trên `web-b2b` (chỉ nhận payload công khai allowlist: `{schema_version, event_type, aggregate_type, slug, version}` — không PII, không draft, không giá).
  2. **Private stream (`GET /api/v1/events/private`):** dùng trên `web-admin`, `web-creator` và `/tai-khoan` đã đăng nhập; xác thực bằng **same-origin cookie `fudii_session`** qua `EventSource` (`withCredentials: true`) hoặc `fetch()` streaming (tuyệt đối **không bao giờ truyền token/session qua URL query string**).
- **Quản lý kết nối & phục hồi lỗi:**
  - **1 kết nối / tab (hoặc chia sẻ giữa các tab cùng origin qua `BroadcastChannel` leader election)** để tránh vượt giới hạn kết nối SSE của trình duyệt và backend.
  - **Reconnect với exponential backoff + jitter:** `1s → 2s → 4s → 8s → 16s → max 30s` (±20% jitter), tôn trọng trường `retry:` từ server nếu có. Khi lỗi `401`/`403` trên private stream → **dừng reconnect ngay**, gọi callback hết phiên.
  - **Cursor & `Last-Event-ID`:** lưu `lastEventId` trong bộ nhớ phiên; khi reconnect gửi lại `Last-Event-ID`. Nếu server phát sự kiện `resync_required` (cursor quá hạn hoặc mất chuỗi) → làm mới snapshot toàn bộ query đang mở (`invalidateQueries` + `router.refresh()`).
  - **Visibility & Cleanup:** lắng nghe `visibilitychange` (tạm nghỉ hoặc giảm tần suất resync khi tab ẩn lâu > 5 phút; khi tab quay lại kích hoạt resync nếu mất kết nối), luôn hủy bằng `AbortController` khi unmount hoặc logout.
  - **Chống race snapshot ↔ stream & bỏ qua bản cũ:** mỗi aggregate giữ `lastAppliedVersion` (monotone integer); nếu `incoming.version <= lastAppliedVersion` → bỏ qua (idempotent). Subcribe SSE trước khi fetch snapshot ban đầu hoặc đồng bộ theo `version`/`cursor` trả về cùng snapshot.
  - **Targeted refresh:**
    - Trên `web-b2b`: nhận `catalog.product.updated/published/unpublished` hoặc `content.revision.published/unpublished` → chỉ gọi `router.refresh()` khi đường dẫn hiện tại khớp `slug`/danh mục/sitemap bị ảnh hưởng (không reload toàn trang, không mất trạng thái scroll/input của người dùng).
    - Trên `web-admin`/`web-creator`: chỉ `qc.invalidateQueries` đúng `queryKey` tương ứng (vd. `["admin-products"]`, `["seo-index-entries"]`, `["accounts"]`, `["jobs", jobId]`).
  - **Bảo vệ bản nháp đang sửa (Stale Editor Conflict):** trên form biên tập Admin, **không bao giờ âm thầm ghi đè** dữ liệu chưa lưu khi nhận sự kiện SSE có `version > formBaseVersion` hoặc khi API trả `409 Conflict` / `412 Precondition Failed`. Hiển thị thanh cảnh báo rõ ràng (tiếng Việt) cho phép: *(1) Xem thay đổi mới nhất*, *(2) Giữ bản đang sửa để sao chép*, hoặc *(3) Tải lại bản mới*.

### 6.2 Thiết kế Signed Next.js On-Demand Revalidation Handler

- **Đường dẫn Route Handler (server-only, B sở hữu ở B1b — đã thống nhất với Agent A mục 8.7):** `b2b/apps/web-b2b/src/app/api/revalidate/route.ts` (chỉ nhận `POST`, `runtime = "nodejs"`). Lưu ý: trên NGINX `:8080`, `location /api/` đang proxy sang FastAPI nên traffic ngoài **không vào được** `web-b2b:3000/api/revalidate`; worker gọi trực tiếp qua mạng nội bộ Docker `{WEB_B2B_INTERNAL_URL}/api/revalidate` (nhờ Agent C xác nhận thêm rule bảo vệ).
- **Xác minh API thực tế của Next.js 16.5.0 đã cài trong repo** (`node_modules/next/dist/server/web/spec-extension/revalidate.d.ts`):
  - `revalidateTag(tag: string, profile: string | CacheLifeConfig)` — **bắt buộc 2 tham số** (gọi 1 tham số sẽ lỗi TypeScript!).
  - `updateTag(tag: string)` — **chỉ dùng trong Server Action**, không gọi được trong Route Handler.
  - `revalidatePath(originalPath: string, type?: "layout" | "page")`.
  - **Quyết định triển khai:** gọi **`revalidateTag(tag, { expire: 0 })`** cho mọi tag hợp lệ trong `body.tags` để purge ngay lập tức (không phục vụ stale-while-revalidate — đặc biệt quan trọng cho `unpublish` và câu hỏi Q10 của A).
- **Hệ thống Cache Tags (đồng bộ theo tên tag trong `A-data-api.md` §8.6 + bổ sung 3 tag còn thiếu đề xuất cho A):**

| Tag (khớp A §8.6) | Dữ liệu bao phủ | Đường dẫn Web B2B gắn tag |
|---|---|---|
| `product:<slug>`, `catalog:products`, `catalog:brands` | Chi tiết SP, danh sách SP, thương hiệu, trang chủ | `/`, `/san-pham`, `/san-pham/<slug>` |
| `category:<slug>`, `catalog:categories` | Danh mục & `product_count` | `/`, `/danh-muc`, `/danh-muc/<slug>`, `/san-pham` |
| `article:<slug>`, `content:articles`, `content:hubs` *(đề xuất bổ sung)* | Bài viết & topic cluster | `/`, `/goc-am-thuc`, `/goc-am-thuc/<slug>` |
| `recipe:<slug>`, `content:recipes` | Công thức | `/`, `/cong-thuc`, `/cong-thuc/<slug>`, `/giai-phap/<segment>` |
| `ecatalogue:<slug>`, `content:ecatalogues` | 4 eCatalogue & danh sách SP trong eCatalogue | `/`, `/ecatalogue`, `/ecatalogue/<slug>` |
| `solution:<segment>`, `content:solutions` | 9 giải pháp | `/`, `/giai-phap`, `/giai-phap/<segment>` |
| `content:search` | Tìm kiếm kiến thức | `/goc-am-thuc` (nếu có server search) |
| `index-entries` | `/catalog/index-entries`, `/content/index-entries`, `/llms.txt` | `/sitemap.xml`, `/llms.txt` |

- **Hợp đồng bảo mật & chống lạm dụng cho `POST /api/revalidate` (đồng bộ A §8.6–8.7):**
  - **Body JSON:** `{"event_id": "<uuid>", "tags": ["..."]}` (1–20 phần tử, duy nhất, mỗi tag ≤ 200 ký tự).
  - **Xác thực nội bộ:** header `x-fudii-timestamp` (Unix giây, từ chối nếu lệch quá cửa sổ cho phép — đề xuất `±60s` hoặc tối đa `±300s` theo A §8.7 kèm dedup `event_id` trong TTL 300s) và `x-fudii-signature: sha256=<hex HMAC-SHA256(REVALIDATE_SECRET, timestamp + "." + rawBody)>`, so sánh bằng `crypto.timingSafeEqual`. Khi chưa cấu hình `REVALIDATE_SECRET` → trả `503` (disabled rõ ràng).
  - **Allowlist nghiêm ngặt:** chỉ chấp nhận tag khớp regex allowlist của bảng trên (trả `400` nếu có tag lạ); không bao giờ nhận URL/path tùy ý từ client. Gọi lại cùng `event_id` là idempotent (trả `200`).
  - **Multi-instance:** với 1 instance `web-b2b` (MVP Docker Compose) gọi trực tiếp là đủ; nếu scale nhiều replica về sau cần shared Next cache handler (Redis) hoặc fan-out từ relay (phối hợp Agent C).
  - **Yêu cầu NGINX gửi Agent C:** đảm bảo `/api/revalidate` không lộ ra mạng ngoài, và cấu hình `proxy_buffering off`, `proxy_http_version 1.1`, `Connection ""`, `proxy_read_timeout > 20s` cho `/api/v1/events/` và `/api/v1/ai/runs/`.

### 6.3 Thiết kế Trạng thái UI (`loading`, `empty`, `error`, `streaming`) & AI Artifact Renderer

| Trạng thái | Quy chuẩn triển khai bắt buộc (tiếng Việt) |
|---|---|
| **Loading** | Dùng Skeleton đúng hình khối thẻ/bảng (`aria-busy="true"`, `role="status"`), không nhấp nháy layout (CLS = 0). Route Next.js dùng `loading.tsx` + `<Suspense>` cho khối phụ. |
| **Empty** | Khối `EmptyState` thống nhất: tiêu đề ngắn, giải thích trung thực lý do trống (vd. "Không có sản phẩm khớp bộ lọc" hoặc "Chưa có dữ liệu đơn hàng"), 1 nút hành động rõ ràng (xóa bộ lọc / xem danh mục). Không điền số 0 giả hoặc số liệu minh họa. |
| **Error & Disabled** | `error.tsx` (Next.js) và banner `role="alert"` (Admin/Creator): hiển thị thông điệp tiếng Việt thân thiện + `request_id` (nếu backend trả) + nút *"Thử lại"*. Với lỗi `503` (AI provider hoặc tích hợp chưa cấu hình), hiển thị rõ trạng thái *"Chức năng chưa được kích hoạt"* — không giả thành công. |
| **Streaming (AI Bizzy / SEO Run ở B3)** | Tiêu thụ đúng các event theo `CONTRACTS.md` §5 (`run.started`, `tool.started`, `tool.completed`, `message.delta`, `artifact.ready`, `run.completed`, `run.failed`, `run.cancelled`). Hiển thị tiến trình từng bước công cụ bằng nhãn an toàn (không lộ prompt ẩn/reasoning), nút **"Dừng / Hủy"** (`POST /ai/runs/{id}/cancel`), cơ chế nối lại theo `sequence`/offset không lặp chữ. |
| **Structured Artifact Renderer & An toàn XSS** | Mọi văn bản AI render bằng bộ phân tích Markdown an toàn (tuyệt đối **không `dangerouslySetInnerHTML`** từ output model; chỉ cho phép scheme link `https:`, `http:`, hoặc đường dẫn nội bộ `/` trong allowlist). Thẻ sản phẩm/phương án/bản nháp SEO phải validate bằng **Zod schema** trước khi render; nếu sai schema rơi về fallback an toàn và ghi cảnh báo. Mọi hành động có tác động ngoài (gửi RFQ/lead, duyệt/xuất bản nội dung, áp dụng patch lên Canvas) **bắt buộc có hộp thoại xác nhận human-in-the-loop** hiển thị đúng `revision_id`/nội dung sẽ thực hiện. |

---

## 7. Review Contract Diff của Agent A & Yêu cầu phối hợp

### 7.1 Review chính thức Contract Diff W1 của Agent A (`2c52432`, `b2b/docs/audits/A-data-api.md`)

Đã rà soát đầy đủ Mục 7, Mục 8 (API `0.2.0 → 0.3.0`, 6 DTO công khai, 9 endpoint mới, 3 JSON Schema 2020-12, bảng tag cache, cổng SSE & revalidate) và trả lời trực tiếp 5 mục checklist Agent A yêu cầu tại Mục 10 của `A-data-api.md`:

| # | Mục review từ Agent A (`A-data-api.md` §10) | Kết luận của Agent B | Chi tiết / Đề xuất điều chỉnh (additive, không breaking) |
|---|---|---|---|
| 1 | Trường `version` bổ sung vào 6 DTO công khai (§8.2) | **ĐỒNG Ý** | Đủ để client so sánh với `version` của SSE; giữ nguyên 30 endpoint và 11 tool WebMCP; 0 trường giá. **Đề xuất bổ sung nhỏ:** thêm `seo: SeoOut` vào `EcatalogueOut` (`GET /content/ecatalogues/{slug}`) vì `ecatalogues` đã có `PublishableMixin` và §8.4 cho phép sửa SEO của eCatalogue; nếu tiện ở A1a/A1c, thêm query optional `segment` vào `GET /content/recipes` để tránh kéo toàn bộ công thức trên `/giai-phap/[segment]`. |
| 2 | Danh sách tag cache (§8.6) | **ĐỒNG Ý QUY ƯỚC TÊN + ĐỀ XUẤT BỔ SUNG 3 TAG** | B thống nhất dùng đúng tên tag của A (`product:<slug>`, `category:<slug>`, `index-entries`, v.v.). Tuy nhiên bảng §8.6 cần bổ sung 3 trường hợp để tránh trang bị cũ tới 5 phút: **(a)** khi `product` đổi `ecatalogues` → phát thêm `ecatalogue:<slug>` (cả cũ lẫn mới); **(b)** khi `product` publish/unpublish/đổi danh mục → phát thêm `catalog:categories` (vì `/danh-muc` và `/` hiển thị `product_count`); **(c)** khi `article` publish/unpublish/đổi `hub_slug` → phát thêm `content:hubs` (vì `/goc-am-thuc` gọi `GET /content/hubs`). |
| 3 | Hợp đồng `POST /api/revalidate` (§8.6–8.7) | **ĐỒNG Ý** | Thống nhất đường dẫn `POST {WEB_B2B_INTERNAL_URL}/api/revalidate`, body `{event_id, tags}`, header `x-fudii-timestamp` + `x-fudii-signature: sha256=...`. **Xác nhận kỹ thuật Next.js 16.5.0:** B sẽ gọi `revalidateTag(tag, { expire: 0 })` (2 tham số bắt buộc) để purge tức thời cho cả publish lẫn unpublish; từ chối tag ngoài allowlist (`400`), sai chữ ký/quá hạn (`401`), thiếu `REVALIDATE_SECRET` (`503`); đề xuất thu hẹp cửa sổ timestamp xuống `60s` hoặc dedup `event_id` trong `300s`. |
| 4 | Định dạng SSE `GET /api/v1/events/public` + `resync_required` (§8.6–8.7) | **ĐỒNG Ý** | Bản chiếu công khai 4 trường `{schema_version, type, slug, version}` an toàn, sạch, không PII/giá/draft. Vì dòng `event:` đã phân biệt rõ `*.published` và `*.unpublished`, client sẽ đăng ký `addEventListener` theo từng tên event + `resync_required` và lọc trùng theo `version` — không cần thêm trường vào `data`. |
| 5 | DTO Admin (§8.3–8.5) & Preview trong Admin | **ĐỒNG Ý + 2 ĐỀ XUẤT NHỎ CHO UX** | Luồng `draft → approve(data_hash) → publish(expected_version)` + mã lỗi `409` (`stale_version` + `current_version`, `stale_revision`, `hash_mismatch`) + preview dựng trong Web Admin từ `GET /admin/revisions/{id}` (`no-store`) rất sạch. **Đề xuất bổ sung nhỏ:** **(a)** `AdminEntryPage` trả các trường tối thiểu cho bảng (`entity_key`, `slug`, `title_or_name`, `published`, `version`, `open_draft_count`, `updated_at`, `last_event_status`) để tránh N+1; **(b)** mảng `revisions[]` trong `AdminEntry` kèm `data_hash` và `base_version` để UI cảnh báo sớm bản nháp lỗi thời trước khi bấm publish. |

### 7.2 Nhu cầu mở rộng cho W2+ (không chặn W1 Freeze)

| Hạng mục / Endpoint | Nhu cầu từ Frontend (W2+) | Ràng buộc tương thích ngược |
|---|---|---|
| `GET /api/v1/catalog/products` | Bổ sung `sort` allowlist (`name_asc`, `updated_desc`) và phân trang SQL (A1c) | Giữ nguyên `limit`/`offset`/`total` và `?trang=N` |
| `POST /api/v1/customer-requests` | 9 biểu mẫu nhu cầu + `consent_accepted`, `consent_version` (W2) | Lead/RFQ, không bán trực tiếp |
| `POST /api/v1/solutions/food-cost` | Tính toán exact decimal trên server khớp bộ test hiện có (W2) | Không phá vỡ WebMCP `calculate_*_cost` |
| `GET /api/v1/events/private` | Kênh SSE riêng tư theo cookie phiên cho job/admin/AI run (W2/W3) | Tách biệt hoàn toàn khỏi `/events/public` |

### 7.3 Handoff gửi Agent C (Infra / Proxy / Security / CI)

1. **NGINX proxy (`b2b/infra/nginx.conf`):**
   - Đảm bảo `/api/revalidate` trên `web-b2b:3000` không bao giờ lộ ra mạng ngoài ở cổng `:8080` (chỉ gọi nội bộ trong Docker network từ worker/API qua `{WEB_B2B_INTERNAL_URL}/api/revalidate`).
   - Cấu hình `proxy_buffering off;`, `proxy_cache off;`, `proxy_http_version 1.1;`, `proxy_set_header Connection "";`, `proxy_read_timeout 3600s;` (hoặc > 20s theo heartbeat) cho `/api/v1/events/` và `/api/v1/ai/runs/`.
2. **Bảo mật & Biến môi trường:**
   - Định nghĩa biến bí mật nội bộ `REVALIDATE_SECRET` và `WEB_B2B_INTERNAL_URL` trong `.env.example` (chỉ backend/worker và server `web-b2b` đọc, không prefix `NEXT_PUBLIC_`).
   - Phối hợp chính sách `Content-Security-Policy` tương thích Next.js 16.5.0, JSON-LD, `next/image` và SSE `connect-src 'self'`.
3. **CI / E2E (W1b):**
   - Chuẩn bị runner chạy Playwright E2E thật trên Docker Compose (PostgreSQL + Redis + Worker + API + 3 Web) cho gate W1 (`Admin publish → B2B tab đang mở & tab mới`, `unpublish → 404`, `no-price`).

### 7.4 Quyết định nghiệp vụ / ADR cần chủ dự án chốt trước W1

| ADR / Vấn đề | Câu hỏi cần chốt | Đề xuất an toàn của Agent B |
|---|---|---|
| **ADR-09 (Design Token)** | Hợp nhất theo bảng màu **FOOD2BIZ v17 Feedback 8.12** (`#0A35A6` / `#F7A800` / `#FAF8F5` / `Be Vietnam Pro`) cho cả 3 web hay giữ `[data-theme="fudii-os"]` riêng cho Admin/Creator? | Hợp nhất vào `packages/ui/src/styles/globals.css`, bỏ toàn bộ hex hardcode; tùy chọn `[data-theme="os"]` cho nền Admin/Creator nếu muốn phân biệt khu vận hành. |
| **ADR-02 (Section `dl20` "Giá tốt tuần này")** | Section #4 trên landing mới đang hiển thị giá & giảm giá — thay bằng khối **"Sản phẩm nổi bật / Theo mùa (không giá)"** hay ẩn ở B1a? | Thay bằng **"Sản phẩm nổi bật (không giá)"** từ catalog thật để giữ nhịp bố cục landing v17 mà không vi phạm quy tắc no-price. |
| **ADR-01 (Thương hiệu & Tên app)** | Thương hiệu hiển thị trên Web B2B dùng `FOOD2BIZ` hay `FUDII` (`SITE_NAME`)? Giữ tên package `apps/web-creator` với nhãn UI `FUDII PARTNER`? | Giữ nguyên cấu trúc/tên package repo hiện tại; dùng biến `SITE_NAME` cho tên hiển thị sau khi chủ dự án chốt. |
| **Bản quyền tài sản ảnh** | Xác nhận quyền sử dụng công khai đối với 116 ảnh SP, 13 ảnh danh mục, các banner/bìa `assets/img/*`, và **9 ảnh chuỗi siêu thị bên thứ ba** (`aeon`, `coopmart`, `emart`, `go`, `lotte`, `mega`). | **Không đưa 9 ảnh chuỗi siêu thị & `deal-poster.webp`** lên production; chỉ dùng ảnh đã xác nhận quyền. |
| **Link mua Đồng Thắng (Q3 của A)** | 46 sản phẩm có link `dongthangco.com` đang bị ẩn bởi `COMMERCE_HOSTS` — có bật thêm không? | Giữ đúng chính sách hiện hành từ backend (`allowed_purchase_url`); không hardcode ở frontend. |

---

## 8. Đề xuất chia nhỏ Issue Wave W1 (B1a & B1b)

Sau khi gate W0 hoàn tất (Owner duyệt báo cáo A0/B0/C0, chốt ADR-09/ADR-02, và A merge PR Contract Freeze W0), mở **2 issue độc lập** từ `main` mới:

### Issue đề xuất 1: `[Agent B] B1a — Dựng lại Landing FOOD2BIZ v17 Feedback 8.12, bộ Token thống nhất & Component Catalog SSR`

- **Phụ thuộc:** W0 gate (ADR-09, ADR-02, quyền sử dụng ảnh `assets/img` & `assets/pt`), PR W0 Contract Freeze của A (nếu dùng thêm `sort`/`segment`). Có thể bắt đầu phần token + presentational components bằng API công khai hiện có + test-only fixtures.
- **File được phép sửa (Allowlist):**
  - `b2b/packages/ui/src/styles/globals.css`, `b2b/packages/ui/src/components/*` (nếu thêm component shadcn qua CLI chuẩn)
  - `b2b/apps/web-b2b/next.config.ts` (chỉ phần `images.formats` — giữ nguyên redirects/headers)
  - `b2b/apps/web-b2b/src/app/layout.tsx`, `src/app/(public)/**`, `src/components/**`, `src/features/landing/**`, `src/features/catalog/**`
  - `b2b/apps/web-b2b/src/lib/webmcp/tools.ts` (chỉ sửa câu mô tả dòng 86) và `b2b/tests/webmcp/eval-scenarios.json` (dòng 87)
  - `b2b/apps/web-b2b/public/images/{categories,landing}/*` (chỉ ảnh đã được duyệt bản quyền)
  - `b2b/apps/web-b2b/src/__fixtures__/**` & `**/*.test.ts(x)` (chỉ dùng cho test)
- **Không sửa:** backend, migration, `@fudii/api-client`, Docker/NGINX/CI, lockfile (nếu cần gói mới như `@testing-library/react`, mở PR lockfile riêng được duyệt).
- **Tiêu chí nghiệm thu (DoD B1a):**
  - [ ] Landing `/` dựng lại theo cấu trúc FOOD2BIZ v17 Feedback 8.12 (Header mega menu, Hero có đúng **1 `<h1>`**, USP, chọn mô hình, sản phẩm nổi bật không giá, thương hiệu, mã chủ lực không giá, 13 danh mục, 4 eCatalogue, kiến thức/công thức, hợp tác/CTA, FAQ trung thực, Footer 4 cột).
  - [ ] Toàn bộ 14 route công khai dùng token thống nhất từ `@fudii/ui` (0 hex hardcode mới), khắc phục lỗi `priority` dưới fold ở `ProductGrid`, loại bỏ waterfall tuần tự, bổ sung `loading.tsx`/`error.tsx` + `<Suspense>`.
  - [ ] Sửa copy `"giá sỉ"` ở `<title>` `/san-pham`, `/danh-muc/[slug]` và `tools.ts:86`; bổ sung 3 WebMCP catalog tool cho `/ecatalogue/[slug]`.
  - [ ] Bảo toàn 100% URL, 308 `.html`, 404 thật, canonical `?trang=N`, `?q=` noindex, JSON-LD không `offers`/giá, 11 WebMCP tool.
  - [ ] Component unit tests pass (`ProductCard` no-price, `HeroSection` 1 H1, `Metadata/JSON-LD`, 11 WebMCP tools).
  - [ ] `pnpm run lint`, `typecheck`, `test`, `build` và **`pnpm run seo:lhci` (SEO ≥ 95, A11y ≥ 95, CLS ≤ 0.1)** PASS trên stack Docker; ảnh chụp kiểm tra responsive 390 / 768 / 1280 / 1440 px không tràn ngang.

### Issue đề xuất 2: `[Agent B] B1b — Admin Editor/Review/Publish UI, Shared SSE Client, Signed Revalidation & E2E Vertical Slice`

- **Phụ thuộc:** A1a (API Admin catalog/content revision/review/publish/unpublish + `@fudii/api-client` sinh mới + SSE endpoint) và C1a (worker relay + NGINX proxy SSE + chặn `/api/internal/*` + `REVALIDATE_SECRET`).
- **File được phép sửa (Allowlist):**
  - `b2b/apps/web-b2b/src/app/api/revalidate/route.ts`
  - `b2b/apps/web-b2b/src/lib/cache-tags.ts`, `b2b/apps/web-b2b/src/lib/site.ts`, và gắn tag cache trên `apps/web-b2b/src/app/(public)/**`, `sitemap.ts`, `llms.txt/route.ts`
  - `b2b/apps/web-b2b/src/lib/realtime/**` (hoặc `b2b/packages/event-client/**` nếu được duyệt package mới)
  - `b2b/packages/auth-client/src/index.tsx` (sửa `useLogout` xóa toàn bộ cache riêng tư + đóng SSE)
  - `b2b/apps/web-admin/src/**` (giao diện sửa sản phẩm/nội dung, tạo revision, preview riêng tư `no-store`, review/approve/publish/unpublish, cảnh báo xung đột `409/412`, code-splitting route < 500 kB, sửa thiếu error/loading state ở `OverviewPage` & `IntegrationsPage`)
  - `b2b/apps/web-creator/src/**` (code-splitting route < 500 kB, đồng bộ token, gắn SSE listener)
  - Bộ test Playwright E2E của B (đường dẫn thống nhất với C)
- **Tiêu chí nghiệm thu (DoD B1b):**
  - [ ] Luồng thật đầu-cuối (real PostgreSQL + Redis + Worker + API + NGINX): Admin tạo draft → **B2B không lộ draft** → Admin duyệt & publish đúng revision → **cả tab B2B mới mở và tab B2B đang mở tự cập nhật không cần reload trang**.
  - [ ] Admin unpublish → `POST /api/revalidate` purge ngay bằng `revalidateTag(tag, { expire: 0 })` → B2B trả `404` fail-closed và loại khỏi `/sitemap.xml`.
  - [ ] Kiểm thử SSE reconnect (`Last-Event-ID`, `resync_required`), bỏ qua version cũ, xung đột chỉnh sửa đồng thời (`409` `stale_version`/`stale_revision`/`hash_mismatch`) không ghi đè bản nháp chưa lưu, và đăng xuất xóa sạch cache riêng tư.
  - [ ] Xác thực HMAC/timestamp trên `POST /api/revalidate`: từ chối chữ ký sai/quá hạn (`401`), tag ngoài allowlist (`400`), và trả `503` khi thiếu `REVALIDATE_SECRET`.
  - [ ] Bundle JS của `web-admin` và `web-creator` giảm dưới 500 kB nhờ route-level code-splitting; toàn bộ unit test + E2E + Lighthouse CI PASS.
