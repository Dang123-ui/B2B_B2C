# B1a — Báo cáo triển khai FOOD2BIZ v17 CMS-Ready Frontend (Issue #24)

- **Issue:** `#24` (`[Agent B] B1a — Phục dựng Landing FOOD2BIZ v17, Catalog UI & SEO (W1)`)
- **Base `main`:** `89de9c5ad8e8639697cb71205d5343c97a1c1398` (sau W0 merge PR #22/#20/#21)
- **Branch:** `feature/24-agent-b-b1a-phuc-dung-landing-food2biz-v`
- **Pull Request:** Chưa mở (theo yêu cầu chỉ commit & push lên nhánh riêng của task, không tự merge)
- **Source of truth:** `FOOD2BIZ_v17_Feedback_8-12.html` (VFS `index.html`, `site.css`, `v18/v19/v20.css`, `core.js`, `home.js`), `B-ui-seo.md` (B0 FINAL), `A-data-api.md` (A0 contract), `C-platform-security-ai.md` (C0 FINAL), Issue `#24`.

## 1. Kiến trúc CMS-Ready & Tách biệt Lớp

- **Typed 16-Section Registry (`b2b/apps/web-b2b/src/features/landing/section-registry.tsx`):**
  - Tách bạch 3 lớp: **Presentation Renderer** (`HeroCarousel`, `PersonaShowcase`, `LandingSections`, `InteractiveSections`) ← **CMS Content Configuration** (`landing-schema.ts`, `getLandingConfig()`) ← **Business Data thật từ API `0.2.0`** (`src/lib/data/index.ts`).
  - Mỗi block section có `id` ổn định, `type` (1 trong 16 loại), `schemaVersion`, `enabled`, `order` và `content` được validate bằng **Zod**.
  - Cho phép chỉnh nội dung, ảnh desktop/mobile, CTA, danh sách lặp (slide, USP, cam kết, FAQ, đối tác), đảo thứ tự, ẩn/hiện hoặc thêm/bớt block mà không sửa code JSX/TSX; dùng chung 1 `LandingPageRenderer` cho cả trang công khai (SSR) và CMS Preview.
  - **Không nhúng raw HTML/JS từ CMS:** mọi URL/ảnh đều qua `safeHrefSchema` & `safeImageUrlSchema` (chặn `javascript:`, `data:`, `vbscript:`).
  - **Không sao chép SKU vào CMS:** `dl20`, `br20`, `m19`, `n19`, `k19s`, `e19` chỉ lưu ID/slug tham chiếu (`productIds`, `brandNames`, `categorySlugs`, `ecatalogueSlugs`, `featuredArticleSlug`, `pinnedArticleSlugs`), dữ liệu chuẩn kéo trực tiếp từ API thật.
- **Website Settings tập trung (`site-settings-schema.ts` + `src/lib/data/site-settings.ts`):**
  - Quản trị tập trung `SiteHeader` (branding, mega-menu 13 ngành hàng từ API thật, mega-menu giải pháp kèm preview ảnh, tìm kiếm nhanh `/`, mobile drawer, giữ nguyên điểm vào `/dang-nhap`, `/dang-ky`, `/tai-khoan`), `SiteFooter`, SEO mặc định và **Floating Contact Widget (Phone + Zalo)**.
- **Widget liên hệ nổi Phone & Zalo (`src/components/ContactWidget.tsx`):**
  - Điều khiển 100% qua `SiteSettingsConfig.contactWidget` (`enabled`, `position`, `buttonLabel`, `panelTitle`, `channels[]` gồm `type: "phone" | "zalo"`, `label`, `subtitle`, `value`, `order`).
  - Khi bấm tự động điều hướng chuẩn `tel:<số>` cho điện thoại và `https://zalo.me/<số>` cho Zalo (`target="_blank" rel="noopener noreferrer"`).
- **Chính sách B2B Ẩn Giá Công Khai (ADR-02 — Owner xác nhận):**
  - Ẩn toàn bộ giá bán công khai, chiết khấu `%`, nút giỏ hàng/thanh toán trên toàn bộ 16 section và các trang danh mục vì mỗi đối tác B2B có chính sách giá riêng; giữ công cụ tính food-cost do người dùng tự nhập ở `/cong-thuc/[slug]`.
- **Preview & Draft Guardrail (`src/lib/cms/preview.ts`):**
  - `CMS_PREVIEW_HEADERS` áp dụng `Cache-Control: no-store, no-cache, must-revalidate` và `X-Robots-Tag: noindex, nofollow`; `validateCmsPreviewPayload()` fail-safe về cấu hình chuẩn khi payload lỗi.

## 2. Mapping đầy đủ 16/16 Section (`FOOD2BIZ_v17_Feedback_8-12.html` → Next.js CMS-Ready)

| # | Type | HTML gốc (`index.html`) | Renderer (Next.js) | CMS Fields chính | API / Data Source |
| --- | --- | --- | --- | --- | --- |
| 1 | `bn17` | `<section class="bn17">` (6 slides) | `HeroCarousel.tsx` | `slides[]` (6 slide: `desktopImageUrl`, `mobileImageUrl`, `eyebrow`, `title*`, `description`, `primaryCta`, `secondaryCta`, `durationMs`, `order`, `enabled`, `visualKind`) | `queryPublicProducts` (`total`), `getPublicBrands` (live count-up) |
| 2 | `us20` | `<section class="us20">` | `Us20Section` | `items[]` (`icon`, `title`, `subtitle`, `order`, `enabled`) | CMS config (`getLandingConfig`) |
| 3 | `pp20s` | `<section id="ban-la-ai" class="pp20s">` | `Pp20sSection` | `title*`, `subtitle`, `ctaLabel`, `personaCodes[]`, `personas[].imageUrl/href/label` | CMS config + `PersonaContext` |
| 4 | `dl20` | `<section class="dl20">` (0 giá/0 giỏ) | `Dl20Section` | `title`, `badge`, `spotlight*`, `productIds[]`, `maxItems` | `queryPublicProducts` (API `0.2.0`) |
| 5 | `br20` | `<section class="br20">` | `Br20Section` | `title`, `viewAll*`, `brandNames[]`, `maxItems` | `getPublicBrands` + `queryPublicProducts` |
| 6 | `c19` | `<section class="c19">` | `C19Section` | `tabPrefix`, `primaryCta*`, `personas[].commitments[]` | CMS config + `PersonaContext` |
| 7 | `m19` | `<section id="ma-chu-luc" class="m19">` | `M19Section` | `viewAll*`, `maxItemsPerPersona`, `personas[].featuredProductIds[] / preferredCategories[]` | `queryPublicProducts` + `PersonaContext` |
| 8 | `b19` | `<section class="b19">` | `B19Section` | `eyebrow`, `title*`, `subtitle`, `moreLink*`, `personas[].quickPrompts[]` | CMS config + `PersonaContext` *(AI live ở W3)* |
| 9 | `for16` | `<section class="for16" data-for16>` | `For16Section` | `eyebrowPrefix`, `publicScopeNote`, `personas[].for16{headline, description, primaryCta*, secondaryCta*}` | CMS config + `PersonaContext` *(không cấp quyền dashboard)* |
| 10 | `ch10` | `<section id="tu-van" class="ch10">` | `Ch10Section` | `eyebrow`, `title*`, `aiCard`, `humanCard{regions[], cta*}` | `getPublicCompanies` (API `0.2.0`, 0 số chuyên gia giả) |
| 11 | `n19` | `<section id="ban-tin" class="n19">` | `N19Section` | `eyebrow`, `title*`, `subtitle`, `featuredArticleSlug`, `pinnedArticleSlugs[]`, `maxSecondaryItems` | `getPublicArticles` (API `0.2.0`) |
| 12 | `k19s` | `<section id="giai-phap-san-pham" class="k19s">` | `K19sSection` | `eyebrow`, `title*`, `heroCategorySlug`, `categorySlugs[]`, `categoryImageOverrides` | `getPublicCategories` + `queryPublicProducts` |
| 13 | `e19` | `<section class="e19">` | `E19Section` | `eyebrow`, `title*`, `subtitle`, `ecatalogueSlugs[]`, `coverOverrides` | `getPublicEcatalogues` + `queryPublicProducts` |
| 14 | `cta12` | `<section id="dat-hang" class="cta12">` | `Cta12Section` | `eyebrow`, `title*`, `subtitle`, `*Label`, `pdpConsentText`, `marketingConsentText`, `success*` | `getPublicCompanies` *(Lead submit API chờ Agent A W2)* |
| 15 | `pa18` | `<section class="pa18">` | `Pa18Section` | `title`, `subtitle`, `tracks[]` (`number`, `title`, `description`, `ctaLabel`, `href`, `imageUrl`, `order`, `enabled`) | CMS config |
| 16 | `f19` | `<section id="cau-hoi" class="f19">` | `F19Section` | `eyebrow`, `title*`, `subtitle`, `policyLink*`, `items[]` (`id`, `question`, `answer`, `order`, `enabled`) | CMS config |

## 3. Bằng chứng kiểm thử (`PASS / FAIL / NOT RUN / BLOCKED`)

| Kiểm tra | Trạng thái | Chi tiết / Bằng chứng |
| --- | --- | --- |
| `pnpm run lint` | **PASS** | 0 errors, 0 warnings |
| `pnpm run typecheck` | **PASS** | 6/6 workspace packages/apps sạch |
| `pnpm run test` | **PASS** | **26/26** (`packages/api-client` 3/3 + `apps/web-b2b` 23/23: phủ 16/16 section, 6/6 slide Hero, `for16`, đột biến nội dung/thứ tự/ẩn-hiện/tham chiếu ID/media override, XSS URL block, `ContactWidget` Phone/Zalo, 11/11 WebMCP, SEO, health probes) |
| `pnpm run build` | **PASS** | `web-b2b` (Next 16.5 Turbopack), `web-admin`, `web-creator` |
| Prettier / `fcdf.mjs scan-secrets` / `precheck` | **PASS** | Sạch format, 0 secret, 0 xung đột `origin/main` |
| Live SSR / SEO / No-Price / True 404 (`:3000` → `:18000`) | **PASS** | 8 route public trả 200, đúng 1 `<h1>`, 0 copy giá/giỏ hàng, route slug sai trả **HTTP 404 thật** |
| 4 Viewport Screenshots & Interactive Test (`390 / 768 / 1280 / 1440 px`) | **PASS** | Đủ 16/16 `data-cms-section`, 6/6 slides, 1 `<h1>`, 0 tràn ngang, 0 runtime exception; click tab Persona `"Nhà hàng · Café"` cập nhật `for16` live; click `ContactWidget` mở đủ link `tel:0344340044`, `https://zalo.me/0344340044`, `tel:0353325353`, `https://zalo.me/0353325353` |
| Lighthouse CI (`pnpm run seo:lhci`, Lab 21 runs) | **PASS (exit 0)** | Đạt `SEO ≥ 95`, `A11y ≥ 95`, `Best Practices ≥ 90`, `CLS ≤ 0.1` *(cảnh báo lab mobile CPU trên ảnh Unsplash đã ghi nhận)* |
| Field CrUX (`LCP/INP/CLS` p75), Visual Regression baseline Linux CI, WebMCP Inspector Evals | **NOT RUN** | Phụ thuộc môi trường CI Linux / staging / browser WebMCP |
| Website CMS Editor trong `web-admin` (Page Editor drag-drop, Media Library, Global Settings UI, Draft → Preview → Publish → Rollback qua API & SSE không rebuild) | **BLOCKED (B1b)** | Phụ thuộc Agent A bổ sung CMS API/schema ngoài A0 (xem mục 4) và Agent C hạ tầng SSE/cache invalidation |

## 4. Change Request cho Agent A & Phối hợp Agent C (B1b)

Đối chiếu `b2b/docs/audits/A-data-api.md` (dòng 137–141 & 430–471), hợp đồng A0 hiện mới bao phủ 6 bảng thực thể (`categories`, `products`, `recipes`, `articles`, `ecatalogues`, `solutions`) và **chưa có** bảng/API cho Website CMS Page Builder. Đề xuất Change Request cho **Agent A** trước khi mở B1b:

1. **Landing / Page CMS API (`pages` + `page_revisions` + `page_publications`):**
   - `GET /api/v1/public/pages/{slug}` (chỉ trả bản published, hỗ trợ `ETag`/epoch version; tương thích trực tiếp `LandingPageConfigSchema` 16 section).
   - `GET/POST/PUT /api/v1/admin/pages/{slug}/drafts`, `POST .../preview-token`, `POST .../publish`, `POST .../rollback` (dùng chung lifecycle revision/RBAC/audit log của A0).
2. **Global Site Settings API (`site_settings`):**
   - `GET /api/v1/public/site-settings` & `PUT/POST /api/v1/admin/site-settings` (quản trị Header, Footer, Mega-Menu, Branding, SEO và **Contact Widget Phone/Zalo** theo `SiteSettingsSchema`).
3. **Media Library API (`media_assets`):**
   - `GET/POST/DELETE /api/v1/admin/media` (lưu `asset_id`, `url`, `alt`, `width`, `height`, `rights_status`, `approved_by` để thực thi Q4 ngay tại upload).
4. **Lead Consultation API (`cta12`):**
   - `POST /api/v1/public/leads` (chống spam/rate-limit, lưu consent PDPA, trả `lead_id`).
5. **Phối hợp Agent C (Cache / SSE):**
   - Sự kiện `page.published` / `site_settings.published` đi qua outbox → SSE + cache invalidation để `web-b2b` cập nhật tức thì mà không rebuild Docker image, giữ fail-closed khi unpublish.

## 5. Approval Gates & Lưu ý `#9`

- **ADR-02 / Q2 (Ẩn giá công khai):** Đã xác nhận từ Owner & thực thi 100% trên toàn site.
- **ADR-09 (Shared `packages/ui`):** Tokens & motion v17 được đóng gói trong `b2b/apps/web-b2b/src/app/v17-theme.css` (chưa ghi đè `packages/ui/src/styles/globals.css`).
- **Q4 (Tài sản hình ảnh):** Theo yêu cầu trực tiếp của Owner, đã trích xuất và sử dụng đúng **35 ảnh gốc từ `FOOD2BIZ_v17_Feedback_8-12.html`** tại `b2b/apps/web-b2b/public/images/v17/` (logo, 4 cặp banner desktop/mobile `bn-*.webp`, 4 ảnh persona `per-*.webp`, 4 bìa eCatalogue `cover-*.webp`, 13 ảnh cắt nền `pt/*.webp`, `banner-mix.webp`, `banner-oliu.webp`, `minimart-aisle.webp`, `shelf-1.webp`) và giữ nguyên chặn tuyệt đối 9 ảnh chuỗi siêu thị bên thứ ba + `deal-poster.webp` (chứa chữ giá ưu đãi).
- **ADR-01 (Brand/URL) & Issue `#9`:** Giữ nguyên cấu trúc URL hiện hữu; tiếp tục ghi nhận mâu thuẫn `#9` giữa ADR cũ (modular monolith + Docker Compose) và kiến trúc đích W0 (microservices + K3s 01 VPS); Agent B không tự sửa ADR chuẩn.
