# B1a — Báo cáo triển khai FOOD2BIZ v39 CMS-Ready Frontend, SEO/GEO & Tab Quản trị CMS (Issue #24)

- **Issue:** `#24` (`[Agent B] B1a — Phục dựng Landing FOOD2BIZ v39, Catalog UI, SEO/GEO & CMS Studio`)
- **Base `main`:** `89de9c5ad8e8639697cb71205d5343c97a1c1398` (sau W0 merge PR #22/#20/#21)
- **Branch:** `feature/24-agent-b-b1a-phuc-dung-landing-food2biz-v`
- **Hợp đồng API không chồng chéo:** [cms-api-contract.md](../architecture/cms-api-contract.md)

## 1. Kiến trúc CMS-Ready, Dữ liệu Động & Tách biệt Lớp

- **Typed 13-Section Registry (`b2b/apps/web-b2b/src/features/landing/section-registry.tsx`):**
  - Tái tạo đủ 13/13 section chuẩn **FOOD2BIZ v39** (`h25`, `pp27s`, `dl27`, `br20`, `cl37`, `k19s`, `e19`, `s21`, `pa26`, `g21`, `n32`, `f19`, `cta12`) cùng toàn bộ hiệu ứng (ánh kim `v39-sheen`, count-up `CountUpNumber`, expanding accordion `pp27s`, dải logo 2 chiều `cl37`, Bento grid `k19s`, 3D cover `e19`, slide-over drawer).
  - **100% số liệu động (không static):** Hero (`mã thực phẩm`, `mã nhập khẩu`, `quốc gia`, `thương hiệu`, `nhà cung cấp`, `khách hàng`), `cl37` (`khách hàng`, `chuỗi bán lẻ`, `mã hàng`), `k19s` (`{categoryCount} ngành hàng`, `{productCount} mã`), `e19` (`{count} eCatalogue`), Header (`Xem toàn bộ {count} mã`) đều đọc từ Backend (`GET /api/v1/public/stats` hoặc tính từ API) và hỗ trợ chế độ `auto` / `override` trong CMS.
  - **Ngành hàng linh hoạt (không cố định 13):** `K19sSection` render số lượng ngành động từ Backend/CMS; ngành hàng chủ lực chiếm ô lớn Bento (`thit` mặc định) điều chỉnh tự do qua `heroCategorySlug` + `showFeaturedHeroCard`.
  - **Logo khách hàng & chuỗi bán lẻ (`cl37`) CMS-driven:** loader `getPublicPartnerLogos()` (`PARTNER_LOGOS_CMS_URL`) + quản trị CRUD trong tab CMS (thêm/sửa/xóa/nhóm/duyệt quyền `Q4`).
  - **Bản tin thị trường (`n32`) biên tập từ báo mạng:** ưu tiên lấy từ Backend Articles API (`featuredArticleSlug` / `pinnedArticleSlugs`), hỗ trợ `sourceName`, `sourceUrl`, `keyPoints`, `takeaway`.
- **Widget nổi Web (đã bỏ hoàn toàn thanh Mobile Bottom Nav):**
  - **Widget AI BIZZI (`src/components/BizziAiWidget.tsx`)** + **Widget Liên hệ gọn 1 số duy nhất (`src/components/ContactWidget.tsx`)** xếp gọn gàng góc dưới phải, điều khiển 100% qua `SiteSettingsSchema`.
- **11 Dashboard theo ngành (`/tai-khoan`):**
  - Giữ nguyên toàn bộ 11 loại hình tại `/tai-khoan`, **tuyệt đối không bày công khai trên Landing Page hay trang Giải pháp** — chỉ hiển thị sau khi người dùng đăng ký/đăng nhập đúng loại hình của mình.
- **Tích hợp 1 Tab Quản trị CMS duy nhất trong `apps/web-admin` (`/cms`):**
  - `b2b/apps/web-admin/src/routes/CmsStudioPage.tsx` (gắn vào menu `Kênh bán → Quản trị CMS`), gồm 6 sub-tab: *Landing Page & Số liệu*, *Logo khách hàng*, *Tin thị trường*, *Giải pháp theo ngành (`/giai-phap/[segment]`)*, *Công thức (`/cong-thuc/[slug]`)*, *Liên hệ 1 số & AI Widget*.
  - Đọc dữ liệu thật từ `@fudii/api-client` (`0.2.0`), xuất JSON cấu hình chuẩn `cms-api-contract.md` sẵn sàng nối endpoint ghi của Agent A ở `B1b`.

## 2. SEO / GEO / AEO & WebMCP

- `pageMetadata()` có đầy đủ `title`, `description`, `canonical`, `openGraph.images` (`/images/v39/img35/hero.jpg`).
- Đúng **1 thẻ `<h1>`** trên mỗi trang; JSON-LD `Organization`, `WebSite`, `FAQPage` (tự sinh từ 4 câu hỏi thật `f19`), `Product`, `ItemList`, `BreadcrumbList`, `Recipe`, `Article` — **0 `offers`/giá/review/tồn kho giả (ADR-02)**.
- `/llms.txt` đồng bộ `${SITE_NAME}`, bỏ copy giá sỉ, có `.catch(() => [])` chịu lỗi khi backend offline.
- Bảo toàn đủ **11 WebMCP tools** (`use-webmcp-tool` + feature detection `document.modelContext`).

## 3. Bằng chứng kiểm thử (`PASS / FAIL / NOT RUN / BLOCKED`)

*(Cập nhật kết quả thực tế sau lượt chạy kiểm chứng mới nhất — xem tóm tắt ở PR / trả lời cuối.)*
- `pnpm run lint`: **PASS**
- `pnpm run typecheck`: **PASS** (6/6 workspace packages/apps)
- `pnpm run test`: **PASS** (`packages/api-client` + `apps/web-b2b`: phủ 13/13 section, số liệu động, ngành hàng linh hoạt, logo CMS, `BizziAiWidget`, `ContactWidget` 1 số, `FAQPage` JSON-LD, 11 WebMCP tools, ADR-02 no-price)
- `pnpm run build`: **PASS** (`web-b2b` Next 16.5 Turbopack, `web-admin` Vite 8, `web-creator` Vite 8)
- Lighthouse CI (`pnpm seo:lhci`) trên bản v39 / E2E Admin→B2B SSE: **NOT RUN / BLOCKED (chờ bật full stack Docker + API ghi CMS của Agent A & SSE của Agent C)**.
