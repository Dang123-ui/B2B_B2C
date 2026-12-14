# Báo cáo Kiến trúc Frontend, Phục dựng Prototype, SEO/GEO & WebMCP (Agent B — Issue #14 / B0 — Final Architecture Review)

- **Chủ sở hữu:** Agent B (Frontend / Realtime / SEO & WebMCP Owner)
- **Issue / Nhánh:** `#14` — `feature/14-agent-b-b0-audit-frontend-seo-geo-webmcp`
- **Base SHA:** `363cb9c` (`main` sau PR `#18` / `#12` và PR `#16` / `#9`)
- **Phiên bản Contract A0 được review:** commit `9fdd8b2` trên nhánh `feature/13-agent-a-a0-kiem-ke-thiet-ke-database-api` (`b2b/docs/audits/A-data-api.md`, đề xuất OpenAPI `0.3.0` / 12 operation — **chưa freeze**)
- **Trạng thái C0 (#15):** nhánh `origin/feature/15-...` chưa được push lên remote tại thời điểm review (`14/12/2026`) → các yêu cầu hạ tầng/NGINX/CI/CSP của B được liệt kê rõ làm đầu vào chờ C xác nhận
- **Ngày hoàn thiện Final Review:** `14/12/2026`
- **Phạm vi W0:** chỉ cập nhật tài liệu `b2b/docs/audits/B-ui-seo.md`. Không sửa code production, backend, `@fudii/api-client`, migration, Docker/NGINX/CI, lockfile hay nhánh A/C.
- **Trạng thái bàn giao:** **`NOT READY FOR MERGE`** (chi tiết điều kiện mở khóa ở §7.6: còn mục `BLOCKED` ADR/Q1–Q16 chờ chủ dự án chốt, chờ đồng thuận cuối A/C trên `9fdd8b2` + C0, và CI/PR chỉ mở khi chủ dự án yêu cầu).

---

## Tóm tắt điều hành (Final Architecture Review)

1. **Phục dựng 100% cả 3 HTML prototype — không bỏ sót, không đếm trùng:**
   - **Prototype 1 (`FOOD2BIZ_v17_Feedback_8-12.html`, `34,07 MB`):** kiểm kê bằng script đủ **444/444 VFS entries** = **248 HTML** (14 nhóm template tái sử dụng) + **18 CSS** (`site.css` 394,5 KB, 16 tầng, 43 `@keyframes`) + **10 JS** (144 hàm, 9 Canvas Studio, 7 Chuyên gia AI + Bizzy, bộ lọc, máy tính giá vốn) + **166 ảnh base64** + **2 meta**; cùng **186 URL Unsplash**.
   - **Prototype 2 (`Management.html`, `1,00 MB`):** kiểm kê đủ **53/53 màn hình** (**38 Admin + 15 CTV**), 338 hàm JS, 3 khối `:root`, 5 `@keyframes`, 4 biểu đồ SVG (`barLine`, `hbars`, `donut`, `ring`), QR/Barcode SVG, Command Palette và Modal/Toast/Drawer.
   - **Prototype 3 (`11 × TaiKhoan_*.html`, `6.341` dòng/file):** chứng minh bằng so sánh từng dòng cả 11 file dùng **100% cùng 1 shell**, chỉ khác **9–14 dòng cấu hình** (`nha-may` và `chuyen-gia-khu-vuc` ẩn 1 tab); `TaiKhoan_dieu-hanh.html` đã loại trừ chính thức (`EXCLUDED`).
2. **Đồng bộ hoàn toàn với A0 mới (`9fdd8b2`) — loại bỏ mọi mâu thuẫn contract:**
   - Cập nhật vòng đời Admin CMS theo đúng **12 operation** của A (`create`, `update` full snapshot + `expected_hash`, `submit`, `review` approve/reject, `publish`, `unpublish`, `republish`, `restore`, `listRevisions` cursor `before`, `getRevision` preview `no-store`, `streamPublicEvents`) + `Idempotency-Key` UUID trên mọi lệnh ghi.
   - Đồng bộ **Cache Dependency Graph** (`public:all`, `public:shared`, `index-entries`, 13 nhóm/cạnh chi tiết, overflow > 20 tags → `["public:all"]`) và cơ chế **fail-closed khi unpublish kể cả mất Redis/revalidate**: dùng `cache: "no-store"` từ primary API + `Cache-Control: private, no-store` + `React.cache()` chống gọi đôi cho đường dữ liệu có thể thu hồi, không dựa riêng vào TTL 300s hay SSE.
   - Sửa sạch mâu thuẫn cũ: khóa đúng tên sự kiện SSE 12 loại + `resync_required`, payload công khai đúng 4 trường `{schema_version, type, slug, version}`, dời **Private SSE** sang W2/W3 (W1 chỉ có `/events/public`), và đồng bộ ký HMAC mới **3 header** (`x-fudii-timestamp`, `x-fudii-nonce`, `x-fudii-signature` + Redis `SET NX EX 610`).
3. **Các vấn đề P0/P1 phát hiện chủ động và đã có giải pháp thiết kế trong B0:**
   - **P0-1 (Fail-closed unpublish):** `PUBLIC_CACHE` (`force-cache` 300s) + thiếu cache tag có thể giữ nội dung đã gỡ tới 5 phút khi revalidate lỗi → chuyển đường dữ liệu thu hồi sang `no-store` + `Cache-Control: private, no-store` + `React.cache()` (§5.5).
   - **P0-2 (Rò rỉ cache phiên riêng tư):** `useLogout()` (`packages/auth-client/src/index.tsx:84-90`) chỉ xóa `["me"]`, không xóa `["portal"]`/`["accounts"]`, không hủy in-flight requests và không đồng bộ các tab khác → cơ chế `sessionEpoch` + `qc.cancelQueries()` + `qc.clear()` + đóng SSE + `BroadcastChannel` (§5.6).
   - **P0-3 (Vi phạm no-price & thiếu `<h1>` trong prototype v17):** `index.html` của v17 có **0 `<h1>`**, mục `dl20` *"Giá tốt tuần này"* + 40 thẻ `m19` lộ giá, `bn17`/`e19`/`f19` hứa đặt hàng/giỏ hàng; code hiện tại còn `"giá sỉ"` ở `<title>` `/san-pham`, `/danh-muc/[slug]`, `tools.ts:86`, `eval-scenarios.json:87` → phương án chuyển đổi chi tiết ở §1.2A & §4.1.
   - **P0-4 (Bản quyền ảnh bên thứ ba):** VFS chứa 9 ảnh chuỗi siêu thị (`aeon`, `coopmart`, `emart`, `go`, `lotte`, `mega`) và `deal-poster.webp` → chặn tuyệt đối không đưa lên production khi chưa có văn bản bản quyền (§2.4).
   - **P0-5 (Lệch 3 bộ Design Token):** `globals.css` cũ vs hardcode hex Admin/Creator vs v17 `v16–v20` + font chết `Playfair Display`/`Lora` → chuẩn hóa semantic tokens & `[data-theme="os"]` cho ADR-09 (§2.2).
   - **P1-1..P1-6:** `ProductGrid` preload 4 ảnh dưới fold, waterfall fetch trên 3 trang chi tiết, Admin/Creator JS bundle > 500 kB, thiếu `loading.tsx`/`error.tsx` & trạng thái lỗi ở Admin `OverviewPage`/`IntegrationsPage`, thiếu 3 WebMCP catalog tool trên `/ecatalogue/[slug]`, lỗi `format:check` 105 file CRLF trên Windows → giải pháp định lượng ở §2, §4, §6, §7.

---

## 1. Full Prototype Reconstruction (Phục dựng đầy đủ 3 HTML Prototype)

### 1.1 Kiểm kê đầy đủ 3 HTML gốc bằng script (không nạp nguyên file lớn vào context)

| Prototype gốc | Dung lượng | Cấu trúc tài nguyên kiểm kê bằng script | Thành phần tương tác, CSS, JS, Biểu đồ, Animation |
|---|---:|---|---|
| **P1:** `b2b/references/landing/FOOD2BIZ_v17_Feedback_8-12.html` | `34.070.493 B` (`32,49 MiB`) | **444 VFS entries:** `248` HTML, `18` CSS (`site.css` `394,5 KB` gộp 16 tầng `fudii..v20` + `dash17.css`), `10` JS (`675 KB` tổng), `166` ảnh base64 (`7,26 MB`: `116` `assets/pc`, `37` `assets/img`, `13` `assets/pt`), `2` file meta (`robots.txt`, `sitemap.xml`); ngoài ra `186` URL `images.unsplash.com`. | `46` trang có `<form>` (`128` form), `230` trang có modal/drawer/sheet, `156` bảng, `24` `<details>`, `246` trang có `<svg>`, `43` `@keyframes` (`pop4`, `rise`, `shim`, `glow`, `wave12`, `bob13`, `scan13`...), `2` khóa `localStorage` (`fudii_`, `fudii_plans16`). JS: `core.js` (`76` fns: mega menu, search modal, drawer, segment picker, method/plan state), `canvas.js` (`23` fns: 9 Canvas Studio + undo/compare/copilot), `ai.js` (`14` fns: 7 chuyên gia AI + Bizzy chat widget + STT/TTS giọng nói), `tools.js` (`14` fns: shelf/food/mix calculators), `dash17.js` (`9` fns: 3 SVG charts `lineChart`/`barH`/`barV` + AI Insights + Hỏi dữ liệu + Todos), `quick.js` (`5` fns), `home.js` (`3` fns). |
| **P2:** `b2b/references/management/Management.html` | `1.000.253 B` (`0,95 MiB`) | **SPA 2 không gian (`const NAV`):** **53 views** = **38 Admin** (9 nhóm) + **15 CTV** (4 nhóm); `44.131 B` CSS (3 `:root`: v6 `#13204A/#1E3FA8/#FFC93C`, v7 override `#102449/#2655C5`, `--v7ink`); `915.541 B` JS (**338 hàm**); `4` ảnh base64; chạy offline không tải font ngoài. | `10` `@media` breakpoints (`380..1280px`) + `prefers-reduced-motion`; `5` `@keyframes` (`fi`, `su`, `sl`, `bl`, `sheet`); **4 biểu đồ SVG** (`barLine`, `hbars`, `donut`, `ring`), `barcodeSvg`, `qrSvg`; global search, Command Palette (`osCommand`), Notification drawer (`toggleNotif`), Modal (`modal`/`closeModal`), Toast, collapsible sidebar groups, mobile bottom nav (`renderBnav`), CSV/backup export, demo reset. |
| **P3:** `b2b/references/account-templates/TaiKhoan_*.html` (`11` file) | `833 KB / file` (`6.341` dòng/file) | **11 file** (`sieu-thi-mini`, `tap-hoa`, `me-be`, `nhap-khau`, `nha-hang`, `cafe`, `khach-san`, `bep-an`, `dai-ly`, `nha-may`, `chuyen-gia-khu-vuc`). So sánh từng dòng: **100% dùng chung 1 khung** (`323 KB` CSS `fudii..v16 + dash17.css`, `456 KB` JS `core.js + dash17.js`), chỉ khác **9 dòng** (9 nhóm khách hàng) hoặc **14 dòng** (`nha-may`, `chuyen-gia-khu-vuc` ẩn 1 tab). | `5` tab (`Tổng quan`, `Đơn hàng`, `Chứng từ`, `Hồ sơ & xác minh`, `Phân quyền`), `16` form nội tuyến (`#qa` hỏi dữ liệu, bộ lọc), `3` modal/drawer (`#drawer`, `#modalBg`, `#modal`), `31–32` SVG (gồm 3 biểu đồ `lineChart`/`barH`/`barV`), `34` `@keyframes`, khối `Việc cần làm hôm nay` (`#todo`), `AI Insights` (`#ins`), `Hỏi dữ liệu` (`#qaOut`), `3` khóa `localStorage` (`fudii_seg`, `fudii_`, `fudii_plans16`). |

### 1.2 Ma trận Phục dựng Toàn phần (Prototype → Route → Component → Interaction → API/Data → Phân loại → Wave → Acceptance)

Quy ước phân loại: **`IMPLEMENTED`** (đã có chạy thật, giữ nguyên) · **`EXTEND`** (đã có nền, nâng cấp theo prototype/contract) · **`NEW`** (chưa có, xây mới đúng phạm vi) · **`DEFER`** (giữ trong roadmap W2–W4+, phụ thuộc backend/data/ADR) · **`EXCLUDED`** (loại trừ có chủ đích theo `PRODUCT_SCOPE.md` & ADR 0003/0004).

#### Bảng 1.2A — Prototype 1: `FOOD2BIZ_v17_Feedback_8-12.html` (248/248 HTML + 16 section trang chủ + 10 JS modules)

| Nhóm VFS / Hành vi JS | SL HTML | Route Web B2B | Component tái sử dụng | Tương tác & trạng thái phục dựng | API / Data Source | Phân loại | Wave | Tiêu chí nghiệm thu chính |
|---|---:|---|---|---|---|---|---|---|
| `index.html` — **16 section trang chủ** (chi tiết ánh xạ từng section bên dưới) | 1 | `/` | `SiteHeader` (mega menu), `HeroSection` (1 `<h1>`), `ServicePillars`, `BusinessModelPicker`, `FeaturedProductsSection`, `BrandStrip`, `ModelCommitments`, `HeroSkuShowcase`, `QuickSearchOrBizzy`, `PersonalizationStrip`, `ConsultChannelSplit`, `MarketAndKnowledge`, `CategoryGrid13`, `EcatalogueShowcase4`, `LeadOrConsultCta`, `PartnerCallout3`, `FaqSection`, `SiteFooter` | Carousel hero (tôn trọng `prefers-reduced-motion`), chọn mô hình đổi highlight & tab mã chủ lực (không ẩn HTML khỏi crawler), mega menu bàn phím, tìm kiếm nhanh, accordion FAQ | `getSolutions`, `getCategories`, `getBrands`, `searchProducts`, `getEcatalogues`, `getRecipes`, `getArticles`, `getCompanies` (W2 thêm lead API, W3 thêm Bizzy API) | **EXTEND** | **B1a** (khung + 16 section dữ liệu thật) → **B2** (form lead, bản tin) → **B3** (Bizzy) | Đủ cấu trúc 16 section v17, đúng 1 `<h1>`, **0 giá / 0 giỏ hàng / 0 checkout**, SEO ≥ 95, A11y ≥ 95, CLS ≤ 0,1, parity 4 viewport |
| `san-pham/index.html` + `130` trang `san-pham/*.html` | 131 | `/san-pham`, `/san-pham/[slug]` | `CatalogFilters` (q, category, brand, origin), `ProductGrid` (`prioritizeFirst`), `ProductCard` (`pcx` bo 18px), `ProductDetailView`, `PaginationNav`, `RelatedProducts`, `RelatedRecipes` | Tìm kiếm không dấu, lọc URL-backed, phân trang `?trang=N` self-canonical, `?q=` noindex, nút mua `COMMERCE_HOSTS` hoặc `/lien-he` | `GET /catalog/products`, `GET /catalog/products/{slug}`, `GET /catalog/categories`, `GET /catalog/brands`, `GET /content/recipes?product=` | **EXTEND** | **B1a** | Giữ 130 slug & 308 `.html`, `orNotFound()` 404 thật, bỏ `"giá sỉ"` ở `<title>`, sửa preload dưới fold, 0 `offers`/giá |
| `danh-muc/*.html` (`13` ngành hàng) | 13 | `/danh-muc`, `/danh-muc/[slug]` | `CategoryDirectory`, `CategoryHeader`, `ProductGrid`, `PaginationNav` | Xem nhóm 13 ngành kèm `assets/pt/*.webp`, lọc/phân trang sản phẩm | `GET /catalog/categories`, `GET /catalog/categories/{slug}`, `GET /catalog/products?category=` | **EXTEND** | **B1a** | `Promise.all` bỏ waterfall, hỗ trợ phân trang khi > 24 SP, bỏ `"giá sỉ"` ở `<title>`, giữ 308 `.html` |
| `giai-phap/index.html` + `9` ngành `giai-phap/*.html` | 10 | `/giai-phap`, `/giai-phap/[segment]` | `SolutionDirectory`, `SolutionHero`, `PainChallengeMatrix`, `SolutionToolCard`, `RelatedRecipes` | Chọn ngành, bảng vấn đề/giải pháp, liên kết công cụ (tài khoản/W2) & công thức | `GET /content/solutions`, `GET /content/solutions/{segment}`, `GET /content/recipes` | **EXTEND** | **B1a** | Giữ 9 segment slug, topic cluster đầy đủ, giữ WebMCP `get_recipe` + `calculate_drink_cost` (`/cafe`) |
| `ecatalogue/index.html` + `4` kênh `ecatalogue/*.html` | 5 | `/ecatalogue`, `/ecatalogue/[slug]` | `EcatalogueDirectory`, `EcatalogueHero` (bìa `cover-*.webp`), `ProductGrid` | Xem 4 eCatalogue theo kênh bán, bỏ copy *"giỏ hàng gợi ý"*, bổ sung 3 WebMCP catalog tool | `GET /content/ecatalogues`, `GET /content/ecatalogues/{slug}` (+ `seo` từ A 0.3.0), `GET /catalog/products?ecatalogue=` | **EXTEND** | **B1a** | Dùng `e.seo` cho metadata khi A 0.3.0 sẵn sàng, bổ sung 3 WebMCP tool, bỏ waterfall |
| `cong-thuc/index.html` + `16` món `cong-thuc/*.html` | 17 | `/cong-thuc`, `/cong-thuc/[slug]` | `RecipeDirectory`, `RecipeDetail`, `FoodCostCalculator` | Quy đổi khẩu phần, nhập giá nguyên liệu phía người dùng → tính tổng/suất/giá bán gợi ý (nhãn rõ nguồn giá người dùng) | `GET /content/recipes`, `GET /content/recipes/{slug}` (W2 thêm `POST /solutions/food-cost` exact decimal) | **EXTEND** | **B1a** (UI) → **B2** (server calculator) | Giữ `Recipe` JSON-LD, WebMCP `calculate_food_cost`/`calculate_drink_cost`, test giá người dùng |
| `goc-am-thuc/index.html` + `9` bài `goc-am-thuc/*.html` | 10 | `/goc-am-thuc`, `/goc-am-thuc/[slug]` | `KnowledgeHubDirectory`, `ArticleReader` (safe `Block` tuple renderer), `RelatedEntities` | Đọc bài theo topic cluster, hiển thị `<time>`, `source_note`, liên kết SP/công thức bằng tên thật (ẩn nếu đích bị gỡ theo A §8.1) | `GET /content/hubs`, `GET /content/articles`, `GET /content/articles/{slug}` | **EXTEND** | **B1a** | 0 raw HTML, chỉ render block tuple hợp lệ `[p/h/tip/ul/ol/q]`, không lộ slug ẩn |
| `ban-tin/index.html` + `9` tin `ban-tin/*.html` | 10 | `/ban-tin`, `/ban-tin/[slug]` | Dùng chung `ArticleReader` + `NewsFeedList` (`kind=news`) | Danh sách tin thị trường có nguồn báo chí, ngày xuất bản, gắn thẻ ngành hàng | Cần mở rộng `content/articles` (`kind=news` hoặc hub riêng) từ A + duyệt bản quyền trích dẫn (Q4) | **DEFER** | **B2** | Chỉ hiển thị tin đã duyệt nguồn & ngày, không hứa biến động giá |
| `nhu-cau/*.html` (`9` biểu mẫu: bộ ảnh, chiết khấu, công nợ, POS, hồ sơ, lốc thử, mẫu thử, quy cách lớn, set quà) | 9 | `/nhu-cau/[loai]` | `CustomerRequestForm` (1 form schema tham số hóa theo 9 loại + checkbox consent bắt buộc) | Validation Zod + React Hook Form, chọn sản phẩm quan tâm, đồng ý xử lý dữ liệu, mã xác nhận gửi thành công | Cần `POST /api/v1/customer-requests` (A2) + chốt Q6 (guest vs auth + consent) | **DEFER** | **B2** | 9 loại dùng 1 template; không hứa chiết khấu/công nợ/tồn kho; không giả lập thành công |
| `nhom/*.html` (`3` nhóm: HoReCa, Siêu thị/NK/Mẹ&Bé, Tạp hóa/NPP) | 3 | `/nhom/[slug]` | `BusinessGroupLanding` (tái sử dụng `SolutionDirectory` lọc theo cụm 3 nhóm) | Điều hướng nhanh tới 3–4 ngành trong cùng nhóm; canonical rõ chống trùng nội dung với `/giai-phap` | `GET /content/solutions` + cấu hình nhóm tĩnh được duyệt | **NEW** | **B1a / B2** | 1 `<h1>`, không trùng meta với `/giai-phap`, 0 link chết từ header/footer |
| `doi-tac/` (`index`, `dai-ly-npp`, `nha-may`) | 3 | `/doi-tac`, `/doi-tac/[loai]` | `PartnerProgramLanding` + CTA `/dang-ky` | Giới thiệu chương trình Chuyên gia Khu vực / Đại lý / Nhà máy, không công bố bảng hoa hồng chưa duyệt | Nội dung CMS duyệt bởi Admin + `POST /auth/register` | **DEFER** | **B2** | Không cam kết hoa hồng/thu nhập giả; CTA nối `/dang-ky` thật |
| `dang-ky-doi-tac.html`, `tai-khoan.html` | 2 | `/dang-ky`, `/dang-nhap`, `/tai-khoan` | `RegisterForm`, `B2BLogin`, `BusinessDashboard` | Đăng ký 4 nhóm (`business` 11 loại, `kol`, `koc`, `ctv`), thẩm định ở Admin, đăng nhập cookie | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /portal` | **IMPLEMENTED / EXTEND** | **B1a** (token) → **B2** (email verify khi có provider) | `noindex` + `X-Robots-Tag`, không lưu token/PII ở `localStorage` |
| `tai-khoan/*.html` (`11` loại) + `dashboard/*.html` (`11` loại, trừ `dieu-hanh` & `index`) | 22 | `/tai-khoan` (`BusinessDashboard` cấu hình 11 loại hình) | Tái sử dụng 100% cùng bảng 1.2C (xem Prototype 3) | Chuyển tab theo loại hình doanh nghiệp, lọc dữ liệu theo organization của người đăng nhập | `GET /portal` (+ API đơn hàng/chứng từ/BI ở W2/W4) | **EXTEND / DEFER** | **B1a** (token) → **B2 / B4** | 1 component dùng chung cho 11 loại hình, không nhân bản 11 web |
| `tai-khoan/dieu-hanh.html`, `dashboard/dieu-hanh.html`, `dashboard/index.html` | 3 | — (chức năng điều hành thuộc `apps/web-admin`) | — | Loại trừ khỏi Web B2B theo PR #6 & `html-mapping.md` | — | **EXCLUDED** | — | Không mở route `/tai-khoan/dieu-hanh` trên Web B2B |
| `ve-food2biz.html`, `ve-fudii.html`, `chinh-sach.html`, `du-lieu-ca-nhan.html` | 4 | `/gioi-thieu`, `/chinh-sach`, `/du-lieu-ca-nhan` | `StaticCmsPage` (render block an toàn từ CMS) | Trang giới thiệu & pháp lý thật; 308 từ `ve-food2biz.html` / `ve-fudii.html` về 1 URL chính theo ADR-01 | Cần nội dung pháp lý duyệt bởi chủ dự án + CMS A1a | **DEFER** | **B1b / B2** | Không công bố điều khoản/chính sách giả; có ngày hiệu lực |
| `bao-gia.html` (`#qForm`), `nhap-hang.html` (`quick.js`), `dat-hang.html` | 3 | `bao-gia` → `/nhu-cau/bao-gia` (W2 RFQ); `nhap-hang` → `/phuong-an` (W2 `purchase_plan` không thanh toán); **`dat-hang` loại trừ** | `RfqBuilder`, `PurchasePlanBuilder` (chỉ là phương án số lượng, chuyển link mua sang PKG/ĐT) | Lập phương án sản phẩm (không giá công khai; giá nhập do khách tự điền nếu tính cost), gửi yêu cầu tư vấn có consent | `POST /customer-requests`, `POST/GET/PATCH /plans` (A2) | `bao-gia`/`nhap-hang`: **DEFER (B2)** · `dat-hang`: **EXCLUDED** | **B2** | **Tuyệt đối không checkout, không thanh toán, không tạo đơn giao dịch** |
| `future-solution/index.html` + `ai.js` (7 chuyên gia + Bizzy + voice) + `canvas.js` (9 Canvas Studio) + `tools.js` | 1 | `/tro-ly-ai` (W3 Bizzy), `/cong-cu/[loai]` (W2/W4 Canvas) | `BizzyStreamShell`, `AiArtifactRenderer`, `CanvasWorkspaceShell` (undo/version/compare/confirm) | Chat streaming có hủy, voice STT/TTS có consent, 9 canvas tính toán deterministic từ backend | `POST /ai/conversations/{id}/messages`, `GET /ai/runs/{id}/events`, `POST /ai/runs/{id}/cancel` (A3/C3) + deterministic services (A2/A4) | **DEFER** | **B3** (Bizzy + 1 workflow thật) → **B4** (9 Canvas) | Không gọi LLM từ trình duyệt; chỉ mở khi có Gemini adapter + budget + evals (AI.md §10) |
| `thiet-ke/index.html` | 1 | — (tài liệu nội bộ định hướng V4) | — | Không đưa ra trang công khai | — | **EXCLUDED** | — | Không xuất hiện trong sitemap hay route công khai |
| **Tổng Prototype 1 HTML** | **248** | **14 nhóm template** | — | **Đủ 10/10 JS modules, 18/18 CSS, 166 ảnh, 2 meta = 444/444 VFS** | — | **100% phủ** | **B1a–B4** | **0 trang sót, 0 trang đếm trùng** |

**Đối chiếu chi tiết chuyển đổi 16 section của `index.html` (FOOD2BIZ v17 Feedback 8.12) tại B1a:**
1. `bn17` (Hero Carousel) → **EXTEND (B1a):** thêm đúng **1 `<h1>`** (prototype thiếu `<h1>`), đổi copy *"đúng giá / lên đơn"* thành *"Chọn đúng nguồn hàng nhập khẩu chính ngạch cho mô hình kinh doanh"*, 1 ảnh LCP `priority` duy nhất, tôn trọng `prefers-reduced-motion`.
2. `us20` (Cam kết dịch vụ) → **NEW (B1a):** thanh USP trung thực (chính ngạch, hóa đơn VAT từ đơn vị phân phối, quy cách B2B, 2 nhà nhập khẩu) — không cam kết chiết khấu/tồn kho.
3. `pp20s` `#ban-la-ai` (Chọn mô hình bằng ảnh) → **NEW (B1a):** server-render đầy đủ link tới `/giai-phap/[segment]`, tương tác client highlight mô hình & đổi tab mã chủ lực.
4. `dl20` (*"Giá tốt tuần này"* — **có giá & nhãn giảm giá đỏ**) → **BLOCKED ADR-02 / Q2:** **CẤM hiển thị giá & poster khuyến mãi `deal-poster.webp`**. Đề xuất thay bằng *"Sản phẩm nổi bật theo mùa (không giá)"* đọc từ `GET /catalog/products`, hoặc ẩn chờ chốt ADR-02.
5. `br20` (*"Thương hiệu uy tín"*) → **NEW (B1a):** đọc từ `GET /catalog/brands`, bấm lọc `/san-pham?brand=...`.
6. `c19` (*"Cam kết theo mô hình"*) → **NEW (B1a):** đọc từ `GET /content/solutions` (`pains`/`challenges`), bỏ con số chiết khấu/giá minh họa.
7. `m19` `#ma-chu-luc` (*"Mã chủ lực theo mô hình"* — 40 thẻ SP có giá) → **NEW (B1a):** dựng thẻ `ProductCard` phong cách `pcx` (bo 18px, nền ảnh `#F6F7F9`), **bỏ hoàn toàn giá**, hiện quy cách · xuất xứ · link chi tiết/mua hợp lệ.
8. `b19` (*"Hỏi nhanh một chạm"* Bizzy) → **EXTEND (B1a → B3):** ở B1a làm thanh **Tìm kiếm sản phẩm & kiến thức thật** (`/san-pham?q=`) + chip gợi ý danh mục/công thức; nâng cấp thành Bizzy streaming ở **B3**.
9. `for16` (Banner cá nhân hóa theo mô hình) → **DEFER (B1a/B2):** chỉ bật banner ngữ cảnh nhẹ theo lựa chọn trong phiên (`PER-01` rule-based, không ẩn nội dung SEO, không dùng `localStorage` cho state giao dịch).
10. `ch10` `#tu-van` (*"AI hay gặp người thật?"*) → **EXTEND (B1a → B3):** ở B1a hiển thị kênh liên hệ thật (`getCompanies`: hotline, Zalo, website PKG/ĐT) + `/lien-he`; thẻ AI ghi rõ *"Chưa kích hoạt"* cho tới B3.
11. `n19` `#ban-tin` (*"Góc nhìn thị trường"*) → **EXTEND (B1a → B2):** ở B1a nối với `GET /content/articles` & `GET /content/recipes` thật; bổ sung mục Bản tin thị trường ở B2 khi có nội dung & nguồn được duyệt.
12. `k19s` `#giai-phap-san-pham` (13 ngành hàng) → **EXTEND (B1a):** đọc `GET /catalog/categories` + 13 ảnh `assets/pt/*.webp` tối ưu `next/image`.
13. `e19` (4 eCatalogue) → **EXTEND (B1a):** đọc `GET /content/ecatalogues` + 4 bìa `cover-*.webp`, đổi copy *"Mở là có giỏ hàng gợi ý"* → *"Mở danh mục chọn sẵn theo kênh bán"*.
14. `cta12` `#dat-hang` (Form để lại thông tin) → **EXTEND (B1a → B2):** đổi id `#tu-van-lien-he`, ở B1a dẫn tới `/lien-he` & `/dang-ky` (không dựng form giả); ở B2 nối `POST /customer-requests` có consent.
15. `pa18` (*"Cùng phát triển thị trường"*) → **NEW (B1a → B2):** 3 thẻ hợp tác dẫn tới `/dang-ky` (B2 nối `/doi-tac/[loai]`), không nêu tỷ lệ hoa hồng chưa duyệt.
16. `f19` `#cau-hoi` (FAQ) → **NEW (B1a):** viết lại trung thực không hứa *"một giỏ hàng chung"*; chỉ gắn `FAQPage` JSON-LD khi chủ dự án duyệt nội dung FAQ thật.

#### Bảng 1.2B — Prototype 2: `Management.html` (FUDII OS v6 — 53/53 views = 38 Admin + 15 CTV)

*Lưu ý kiến trúc:* Theo ADR 0003, cơ chế chuyển tab vai trò (`rolesw`) trong 1 SPA đã được tách thành **2 ứng dụng độc lập** `apps/web-admin` (`:8081`) và `apps/web-creator` (`:8082`). Ngoài 38 màn hình gốc của Admin, `web-admin` hiện hữu bổ sung **2 màn hình vận hành cốt lõi** là `/tai-khoan` (*Duyệt tài khoản*, `IMPLEMENTED`) và `/tich-hop` (*Trạng thái tích hợp*, `IMPLEMENTED`).

| Không gian & Nhóm (`NAV`) | Các view trong `Management.html` (mã `id`) | SL | Route đích | Phân loại | Wave | API Dependency & Ghi chú phục dựng |
|---|---|---:|---|---|---|---|
| **Admin — Điều hành** | `home` (Tổng quan) | 1 | `admin: /` | **EXTEND** | **B1b** | `GET /health/ready`, `GET /admin/accounts?status=pending`, thêm tổng hợp `listAdminContent` (nháp chờ duyệt, lỗi relay `last_event_status=failed`), sửa thiếu `isError` |
| **Admin — Điều hành** | `control` (Trung tâm điều hành), `copilot` (AI Copilot) | 2 | `admin: /dieu-hanh`, `/ai-copilot` | **DEFER** | **B3 / B4** | `copilot` phụ thuộc A3/C3 AI run API + Gemini adapter (W3); `control` phụ thuộc metric thật (W4+) |
| **Admin — Bán hàng** | `pos` (Bán tại quầy POS) | 1 | — | **EXCLUDED** | — | Ngoài phạm vi B2B MVP (`PRODUCT_SCOPE.md` §2: không POS, không thanh toán trực tiếp) |
| **Admin — Bán hàng** | `orders`, `shipping`, `inbox`, `social` | 4 | `admin: /don-hang`, `/van-chuyen`, `/hoi-thoai`, `/social` | **DEFER** | **B4+ / TBD** | Không tạo đơn/thanh toán trực tiếp trên FUDII; chỉ đồng bộ đọc khi có quyền Haravan/kênh xã hội (ADR-03, `scope:approved`) |
| **Admin — Hàng hóa** | `products` (Sản phẩm — kèm tạo/sửa/duyệt/xuất bản/nhóm/eCatalogue) | 1 | `admin: /san-pham`, `/san-pham/:code` | **EXTEND** | **B1b** | Chuyển từ public `searchProducts` sang **A1a 12 operation** (`listAdminContent(product)`, `createRevision`, `updateRevision`, `submitRevision`, `reviewRevision`, `publishContent`, `unpublishContent`, `restoreRevision`, `listRevisions`); **không bảng giá sỉ** ở W1 (`priceTab` **DEFER**) |
| **Admin — Hàng hóa** | `inventory` (Tồn kho), `purchase` (Nhập hàng & NCC) | 2 | — | **DEFER / EXCLUDED** | **W4+ / ADR-03** | Tồn kho & PO thuộc hệ thống nhà cung cấp/Haravan (`PRODUCT_SCOPE.md` §4); không giả lập số tồn |
| **Admin — Khách hàng** | `customers` (Khách hàng & CRM — kết hợp duyệt tài khoản `/tai-khoan` đã có) | 1 | `admin: /tai-khoan` (`IMPLEMENTED`), `/khach-hang` (`W2`) | **IMPLEMENTED / DEFER** | **B2** | `/tai-khoan` đã chạy thật (`accounts:manage`); CRM lead/RFQ mở ở **B2** khi A2 có `GET/PATCH /admin/leads` |
| **Admin — Khách hàng** | `mloyalty` (Tích điểm & hạng), `reviews` (Đánh giá) | 2 | — | **DEFER** | **W4+** | Chưa có dữ liệu giao dịch/đánh giá thật (cấm review giả) |
| **Admin — Marketing** | `promos` (Khuyến mãi), `marketing` (Chiến dịch & tự động) | 2 | `admin: /marketing` | **DEFER** | **B3 / B4** | Phân phối Facebook/TikTok/Zalo/Email cần connector được duyệt (`SEO-08`, `scope:approved`, không tự gửi) |
| **Admin — Kênh bán** | `website` (Website & SEO — CMS biên tập, revision, preview, duyệt, xuất bản, URL inventory, AI SEO) | 1 | `admin: /website-seo`, `/noi-dung/:type/:key` | **EXTEND** | **B1b** (CMS + publish) → **B3** (AI SEO runs) | B1b nối 12 operation A1a cho cả 6 loại (`product`, `category`, `article`, `recipe`, `ecatalogue`, `solution`) + preview riêng tư `no-store`; B3 nối `POST/GET /admin/seo/runs` + review gate |
| **Admin — Kênh bán** | `channels` (Kênh bán & sàn TMĐT) | 1 | `admin: /tich-hop` (đã có trạng thái) | **EXTEND / DEFER** | **W4+** | Đọc trạng thái `/admin/integrations` đã có (sửa thiếu loading/error ở B1b); connector Haravan/sàn chờ ADR-03 |
| **Admin — Tài chính & báo cáo** | `finance` (Sổ quỹ & công nợ), `einvoice` (Hóa đơn điện tử), `analytics` (Báo cáo kinh doanh) | 3 | — | **EXCLUDED** (`finance`/`einvoice`) · **DEFER** (`analytics`) | **W4+** | FUDII không thu tiền/xuất hóa đơn/công nợ giao dịch; `analytics` chỉ mở khi có dữ liệu nguồn được duyệt (ADR-07) |
| **Admin — Cộng tác viên** | `cdash`, `programs`, `partners`, `leads`, `corders`, `cpay`, `creports`, `growth`, `cloyalty`, `resources`, `gifts`, `aihub` | 12 | `admin: /ctv/*` | **DEFER** | **B2** (`leads`, `resources`) → **B4+** (phần còn lại) | `programs`/`corders`/`cpay` (hoa hồng, thanh toán CTV) là **rủi ro cao** & chưa có chính sách/dữ liệu thật (`ADR-07`, `scope:approved`); `resources` dùng lại nội dung thật ở B2; `aihub` chờ B3/B4 |
| **Admin — Hệ thống** | `ossetup`, `flows`, `staff`, `settings`, `guide` | 5 | `admin: /he-thong/*` | **DEFER** | **B2 / B4** | Quản lý nhân viên/phân quyền (`staff`) là rủi ro cao (`scope:approved`, sau Q1); `flows`/`ossetup`/`settings` triển khai theo từng module thật |
| **CTV — Chung** | `dash` (Tổng quan) | 1 | `creator: /` | **IMPLEMENTED / EXTEND** | **B1b** | Đọc thật số SP/công thức/bài viết + đồng bộ token & SSE; chưa hiện số hoa hồng giả |
| **CTV — Chung** | `ai` (Trợ lý AI của tôi — persona, studio, practice, legal check) | 1 | `creator: /tro-ly-ai` | **DEFER** | **B3** | Nối AI API có quyền `creator:access` (EX-07 Partner) sau Gemini adapter & evals (không dùng rule giả ở browser) |
| **CTV — Bán hàng** | `myleads` (Khách hàng tiềm năng), `customers` (Khách của tôi), `page` (Trang giới thiệu) | 3 | `creator: /khach-tiem-nang`, `/khach-hang` | **DEFER** | **B2 / B4** | Chỉ hiển thị khách/điểm bán được phân công theo quyền (không cross-org); chờ A2/A4 API |
| **CTV — Bán hàng** | `links` (Liên kết & QR), `catalog` (Sản phẩm & hoa hồng), `myorders` (Đơn hàng & hoa hồng) | 3 | — | **DEFER** | **W4+ / ADR-07** | Cần chính sách tracking/hoa hồng được duyệt (`scope:approved`, không dùng Ecomobi) |
| **CTV — Thu nhập & thưởng** | `payout`, `rewards`, `rank`, `mygifts` | 4 | — | **DEFER** | **W4+ / ADR-07** | Không chi trả ngân hàng/hoa hồng khi chưa duyệt nghiệp vụ |
| **CTV — Hỗ trợ** | `myres` (Tài nguyên bán hàng) | 1 | `creator: /tai-nguyen` | **IMPLEMENTED / EXTEND** | **B1b** | Đang đọc thật SP/công thức/bài viết; bổ sung phân trang, lọc danh mục, bộ ảnh đã duyệt bản quyền |
| **CTV — Hỗ trợ** | `team` (Mời CTV mới), `profile` (Hồ sơ & hợp đồng) | 2 | `creator: /ho-so` | **DEFER** | **B2** (`profile` đọc `/auth/me`) → **W4+** (`team`/e-sign ADR-10) | Không dựng hợp đồng điện tử khi chưa duyệt ADR-10 |
| **Shared OS Shell & Tiện ích** | Sidebar 252px + mobile drawer + bottom nav + topbar + global search + `osCommand` + `modal` + `toast` + 4 SVG charts (`barLine`, `hbars`, `donut`, `ring`) + `qrSvg`/`barcodeSvg` | — | `AdminLayout`, `CreatorLayout`, `@fudii/ui` | **EXTEND** | **B1b** (shell, modal, toast, command) → **B2/B4** (charts khi có metric thật) | Loại bỏ 100% mã hex hardcode; code-split route < 500 kB; bỏ nút `resetDemo` và dữ liệu giả định `genOmni`/`genOrders` |
| **Tổng Prototype 2** | **38 Admin + 15 CTV = 53 views** (+ 2 route bổ sung hiện hữu `/tai-khoan`, `/tich-hop`) | **53** | **2 app Vite (`web-admin`, `web-creator`)** | **100% phủ** | **B1b–B4** | **0 view sót, 0 view đếm trùng** |

#### Bảng 1.2C — Prototype 3: `11 × account-templates/TaiKhoan_*.html` (11/11 mẫu + 1 `EXCLUDED`)

| Thành phần trong 11 mẫu `TaiKhoan_*.html` | Phạm vi áp dụng | Route & Component Web B2B | Dữ liệu & Tương tác | Phân loại | Wave | Tiêu chí nghiệm thu |
|---|---|---|---|---|---|---|
| Khung chung 11 loại hình (`sieu-thi-mini`, `tap-hoa`, `me-be`, `nhap-khau`, `nha-hang`, `cafe`, `khach-san`, `bep-an`, `dai-ly`, `nha-may`, `chuyen-gia-khu-vuc`) | **11/11 file** (khác 9–14 dòng config) | `/tai-khoan` → `BusinessDashboard.tsx` (1 component dùng chung, cấu hình từ `GET /portal`) | Header theo ngành (`--segment`), badge phạm vi dữ liệu 🔒, nút đăng xuất xóa sạch cache | **IMPLEMENTED / EXTEND** | **B1a** (token) + **B1b** (logout cache clear) | Đăng nhập đúng loại hình nào hiện đúng cấu hình đó; `noindex` + `X-Robots-Tag`; không nhận `organization_id` từ client |
| Tab `Tổng quan` — khối "Việc có thể làm hôm nay" (`#todo`) + lối tắt giải pháp | 11/11 | `BusinessDashboard` (`overview`) | Lối tắt thật tới `/giai-phap/[segment]`, `/san-pham`, `/ecatalogue`, `/cong-thuc` (W2 thêm phương án & RFQ) | **IMPLEMENTED / EXTEND** | **B1a → B2** | Không hiện số việc giả lập; mỗi nút dẫn đúng luồng thật |
| Tab `Tổng quan` — Dải KPI (`#kpis`), 3 biểu đồ SVG (`lineChart`, `barH`, `barV`), Bộ lọc kỳ/kênh | 11/11 | `DashboardMetricsPanel` | **Chỉ hiện khi có dữ liệu giao dịch/POS/BI thật theo organization** (ADR-07); ở W1 hiển thị `EmptyState` trung thực giải thích nguồn dữ liệu | **DEFER** | **B4** | Không dựng số liệu/biểu đồ ngẫu nhiên (`VOL`/`MIX`/`SEAS` trong `dash17.js` bị cấm) |
| Tab `Tổng quan` — Khối `AI Insights` (`#ins`) & `Hỏi dữ liệu` (`#qa`/`#qaIn`) | 11/11 | `DashboardAiPanel` (dùng chung `BizzyStreamShell`) | Gọi API AI có quyền theo organization (`BI-01`/`BI-03`); khi chưa bật hiển thị trạng thái `disabled` rõ ràng | **DEFER** | **B3 / B4** | Không trả lời cứng bằng JS cục bộ; tuân thủ quyền dữ liệu theo org |
| Tab `Đơn hàng` (`orders`) | 10/11 (`nha-may` ẩn tab này) | `BusinessDashboard` (`orders`) | Ở W1 hiện trạng thái trống trung thực + link website bán hàng PKG/ĐT; W2 thêm danh sách **Phương án nhập hàng & Yêu cầu báo giá (RFQ)** | **EXTEND / DEFER** | **B2** (RFQ/Plan) → **B4** (đồng bộ đơn Haravan nếu duyệt ADR-03) | Không mô phỏng đơn giao dịch chưa có API |
| Tab `Chứng từ` (`documents`) | 10/11 (`chuyen-gia-khu-vuc` ẩn tab này) | `BusinessDashboard` (`documents`) | W1 dẫn tới hồ sơ SP công khai; W2+ hiển thị tài liệu CO/CQ/ATTP được duyệt & yêu cầu hồ sơ (`TASK-07`) | **DEFER** | **B2 / B4** | Chỉ đọc tài liệu có quyền; URL tải có kiểm quyền |
| Tab `Hồ sơ & xác minh` (`profile`) | 11/11 | `BusinessDashboard` (`profile`) | Đọc thật từ `GET /auth/me` & `GET /portal` (W2+ bổ sung cập nhật hồ sơ doanh nghiệp có duyệt) | **IMPLEMENTED / EXTEND** | **B1a → B2** | Đúng dữ liệu tài khoản & tổ chức hiện tại |
| Tab `Phân quyền` (`permissions`) | 11/11 | `BusinessDashboard` (`permissions`) | Hiển thị quyền thực từ `me.permissions`; mời thành viên/đa org chờ Q13 (`TBD W2`) | **IMPLEMENTED / DEFER** | **B2+ (sau Q13)** | Không cho tự đổi quyền ở client |
| `TaiKhoan_dieu-hanh.html` (đã xóa ở PR #6) | 0 (1 mẫu loại trừ) | — | Chức năng điều hành thuộc `apps/web-admin` | **EXCLUDED** | — | Không phục dựng trong Web B2B |

### 1.3 Bảng đối soát chứng minh 100% Coverage (Kiểm chứng tự động bằng script)

| Prototype | Tổng đơn vị gốc | `IMPLEMENTED` / `EXTEND` | `NEW` | `DEFER` | `EXCLUDED` | Tổng đã ánh xạ | Độ phủ |
|---|---:|---:|---:|---:|---:|---:|---:|
| **P1 — `FOOD2BIZ_v17` (HTML)** | **248** | 211 *(1+131+13+10+5+17+10+2+22)* | 3 *(`nhom/`)* | 29 *(10+9+3+4+2+1)* | 5 *(3 `dieu-hanh`/`dashboard/index`, 1 `dat-hang`, 1 `thiet-ke`)* | **248** *(0 sót, 0 trùng)* | **100%** |
| **P1 — `FOOD2BIZ_v17` (Toàn bộ VFS)** | **444** | 248 HTML + 18 CSS (token) + 10 JS (hành vi) + 166 ảnh (kiểm kê §2.4) + 2 meta (thay bằng dynamic route) | — | — | — | **444** | **100%** |
| **P2 — `Management.html` (Views)** | **53** | 7 *(`home`, `products`, `customers`/duyệt TK, `website`, `channels`/tích hợp, `dash`, `myres`)* | 0 | 43 *(30 Admin + 13 CTV)* | 3 *(`pos`, `finance`, `einvoice`)* | **53** *(0 sót, 0 trùng)* | **100%** |
| **P3 — `TaiKhoan_*.html` (Templates)** | **11** | 11 *(gộp 1 `BusinessDashboard` cấu hình 11 loại hình; widget dữ liệu giao dịch/BI là `DEFER`)* | 0 | — | 0 *(1 `dieu-hanh` đã gỡ ngoài 11 file)* | **11** *(0 sót, 0 trùng)* | **100%** |

### 1.4 Đánh giá kiến trúc Framework hiện tại (Next.js 16.5 vs React 19 / Vite 8)

- **Quyết định kỹ thuật:** **GIỮ NGUYÊN** `Next.js 16.5.0` (App Router, Turbopack, `output: "standalone"`) cho `apps/web-b2b` và `React 19.3.1 + Vite 8.4.1 + React Router 7.18.7` cho `apps/web-admin` và `apps/web-creator` (khớp ADR 0003 & `AGENT_RULES.md` §1). **Không đề xuất chuyển framework.**
- **Phân tích trade-off:**
  - *Web B2B dùng Next.js 16.5:* đáp ứng bắt buộc SSR HTML đầy đủ cho SEO/GEO/AEO, Metadata API, `sitemap.ts`/`robots.ts`, `next/image` tối ưu AVIF/WebP, `next/font`, Route Handler nội bộ `/api/revalidate` gọi `revalidateTag(tag, { expire: 0 })`, và tách riêng Server/Client bundle. Nhược điểm duy nhất là cần quản lý chặt chế độ `no-store` vs Data Cache/Router Cache cho bài toán fail-closed unpublish (đã xử lý triệt để tại §5.5).
  - *Web Admin & Web Creator dùng React + Vite SPA tĩnh:* cả 2 web là `noindex` nội bộ, không cần SSR, chạy trực tiếp qua NGINX không tốn tiến trình Node/RAM trên server, build cực nhanh (`1,26s`), dùng chung 100% `@fudii/ui`, `@fudii/api-client`, `@fudii/auth-client` và TanStack Query. Nhược điểm hiện tại là 1 chunk JS > 500 kB do chưa `React.lazy()` theo route — khắc phục đơn giản ở B1b mà không cần đổi sang Next.js.
  - *Điều kiện xem xét lại (DEFER):* chỉ cân nhắc chuyển Admin/Creator sang SSR nếu phát sinh yêu cầu render SEO công khai trên 2 app này (trái kiến trúc hiện tại).

### 1.5 Thiết kế Visual Regression & Functional Parity Testing đối chiếu Prototype gốc

| Hạng mục | Thiết kế kiểm thử bắt buộc (W1a & W1b) |
|---|---|
| **Viewport chuẩn** | 4 mức bắt buộc: `390×844` (mobile), `768×1024` (tablet), `1280×800` (laptop), `1440×900` (desktop). Điều kiện đạt: `document.documentElement.scrollWidth <= window.innerWidth` ở 100% màn hình & trạng thái. |
| **Ma trận trạng thái chụp Visual Regression (Playwright `toHaveScreenshot`)** | (1) Default SSR loaded; (2) Header Mega Menu mở (desktop) & Drawer mobile mở (`390px`); (3) Hero Carousel slide 1/2 & trạng thái `prefers-reduced-motion: reduce`; (4) Tab mô hình đổi mã chủ lực trên `/`; (5) Lưới sản phẩm `/san-pham`, chi tiết `/san-pham/[slug]`, `/danh-muc/[slug]`, `/cong-thuc/[slug]` (đã nhập số tính food cost); (6) Trạng thái `loading` (skeleton), `empty`, `error` (`503`/mạng); (7) Admin CMS Editor (draft / preview modal / stale 409 banner) & Creator `/tai-nguyen`; (8) Dashboard `/tai-khoan` ít nhất 3 loại hình đại diện (`sieu-thi-mini`, `nha-may`, `chuyen-gia-khu-vuc`). |
| **Ngưỡng & chống flake** | Cố định font (`Be Vietnam Pro`), tắt animation khi chụp (`animations: "disabled"`), mask trường thời gian động (`<time>`), ngưỡng `maxDiffPixelRatio: 0.005` (`0,5%`), lưu baseline snapshot trong repo theo hệ điều hành CI Linux (Docker Playwright image). |
| **Functional Parity Checklist (so với 3 HTML gốc)** | Không mất bất kỳ đường dẫn/tác vụ hợp lệ nào của prototype: điều hướng 13 danh mục + 9 giải pháp + 4 eCatalogue + 16 công thức + 9 bài viết; tìm kiếm không dấu; tính giá vốn đúng công thức; keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`) trên mega menu, modal, tabs, FAQ, sidebar; lọc/tìm kiếm ở Admin & Creator. Mọi khác biệt có chủ đích so với prototype (bỏ giá, bỏ giỏ hàng/checkout, bỏ 9 ảnh siêu thị, bỏ `TaiKhoan_dieu-hanh`, bỏ POS/hoa hồng chưa duyệt) phải được ghi trong bảng **Intentional Deviations** của PR. |

---

## 2. Frontend Architecture, Design System & Media Management

### 2.1 Kiến trúc 3 Web & Ranh giới Module / Shared Packages

| Lớp | Đường dẫn & Quyền sở hữu | Trách nhiệm & Ranh giới bắt buộc | Gap hiện hữu & Giải pháp W1 |
|---|---|---|---|
| **Shared UI** | `b2b/packages/ui` (**B**) | Token CSS (`globals.css`), theme OS (`[data-theme="os"]`), primitive shadcn (`@radix-ui` / `radix-ui`), component dùng chung ≥ 2 web (`EmptyState`, `ErrorBanner`, `ConfirmDialog`, `StatusChip`, `Skeleton`, `DataTable`, `AppShell`). | Thiếu `dialog`, `sheet`, `skeleton`, `accordion`, `dropdown-menu`, `toast`/banner; `globals.css` đang dùng bảng màu cũ → bổ sung qua `pnpm dlx shadcn@4.24.1 add` & chuẩn hóa token ở B1a/B1b. |
| **Shared API Client** | `b2b/packages/api-client` (**A** sở hữu; **B** review & tiêu thụ) | Toàn bộ hàm gọi `/api/v1/*`, `ApiError` (mở rộng `code`, `requestId`, `fields`, `currentVersion`, `retryAfter` tương thích ngược), `CSRF_HEADER`, `Idempotency-Key` header trên lệnh ghi, `ApiProvider`, `useMe`. | B không tự sửa file trong package này; A cập nhật đồng bộ theo `A-data-api.md` §8.2–8.5 trong A1a. |
| **Shared Auth Client** | `b2b/packages/auth-client` (**B** + A review) | `LoginForm`, `RequireAuth`, `useLogout`, đồng bộ trạng thái phiên đa tab (`BroadcastChannel("fudii-auth")`). | **P0-2:** `useLogout()` chưa xóa cache private, chưa hủy request đang chạy, chưa đóng SSE → sửa ở B1b (§5.6). |
| **Realtime Event Client** | `b2b/apps/web-b2b/src/lib/realtime/` (**B**, mở rộng thành `packages/event-client` khi Admin/Creator cùng dùng ở W2+) | Kết nối `EventSource` tới `/api/v1/events/public`, multi-tab `BroadcastChannel` leader, buffer-during-snapshot, dedup `(type, slug, version)`, `resync_required`, fallback poll 30s khi tab visible. | Chưa có → xây mới ở B1b sau khi A1b/C1a sẵn sàng (§5.3). |
| **Web B2B** | `b2b/apps/web-b2b` (**B**) | Next.js App Router: `(public)` Server Components mặc định + Client islands nhỏ; `(auth)` & `(protected)` `noindex` + client-rendered; `api/revalidate/route.ts`; `lib/seo/*`; `lib/webmcp/*`. | Sửa waterfall (`Promise.all` + `React.cache()`), bổ sung `loading.tsx`/`error.tsx`, sửa `ProductGrid` preload, bỏ hex hardcode, dựng lại landing v17. |
| **Web Admin** | `b2b/apps/web-admin` (**B**) | React + Vite + React Router: `RequireAuth app="admin"`, route-level `React.lazy()` + `<ErrorBoundary>`, TanStack Query + React Hook Form + Zod, CMS editor/preview/review/publish/history. | Bundle `526,47 kB` (1 chunk) → code-split theo route; sửa thiếu `isError`/`isPending` ở `OverviewPage` & `IntegrationsPage`; chuyển `/san-pham` sang Admin API A1a. |
| **Web Creator** | `b2b/apps/web-creator` (**B**) | React + Vite + React Router: `RequireAuth app="creator"`, route-level `React.lazy()` + `<ErrorBoundary>`, Tổng quan & Tài nguyên (W2+ mở rộng hồ sơ/leads được phân công). | Bundle `515,51 kB` (1 chunk) → code-split theo route; bổ sung phân trang & lọc danh mục ở `/tai-nguyen`; đồng bộ token. |

**Phân tách State rõ ràng trên cả 3 web:**
1. **Server Data (Web B2B công khai):** RSC `fetch` qua `@fudii/api-client` (dedup trong 1 request bằng `React.cache()`, chế độ `no-store` cho dữ liệu thu hồi theo §5.5).
2. **Client Server-State (Admin, Creator, `/tai-khoan`, tương tác lọc):** TanStack Query với key có namespace tách biệt `["public", ...]` vs `["private", sessionEpoch, ...]` (xóa sạch toàn bộ nhánh `private` khi logout/401/đổi quyền).
3. **URL State:** bộ lọc/tìm kiếm/phân trang công khai (`?q=`, `?trang=`, `?brand=`, `?origin=`, `?category=`) lưu trên URL để chia sẻ được & chuẩn SEO.
4. **Local UI State:** `useState`/`useReducer` cho modal, drawer, tab, form; **không dùng Zustand** nếu chưa có global client state thật sự (đúng `CONVENTIONS.md`); **không lưu token hay PII giao dịch trong `localStorage`**.

### 2.2 Hoàn thiện ADR-09 & Hệ thống Design Tokens thống nhất

Đối chiếu 3 bộ token hiện có trong repo (đã kiểm kê ở §1.1):
- **Bộ cũ (`packages/ui/src/styles/globals.css` / `fudii.css`):** `#123E73`, `#0B2545`, `#C9A24B`, nền `#FBFCFE`, gọi `font-serif` (`Playfair Display` chưa tải).
- **Bộ FUDII OS (`Management.html` / hardcode trong `web-admin`, `web-creator`):** `#13204A`, `#1E3FA8`, `#FFC93C`, nền `#F7F9FD`, viền `#E3E7F2`.
- **Bộ mới (`FOOD2BIZ_v17_Feedback_8-12.html`, tầng thắng cascade `v16–v20`):** `#0A35A6` (`#062A85` hover), `#0A1F4D` navy, `#F7A800` / `#FFC43D` vàng, `#FAF8F5` paper, `#F3EFE8` ivory, `#E23A2E` đỏ cảnh báo/nhấn, **Sans-only `Be Vietnam Pro`** (`v16.css` ghi đè cả `Playfair Display` lẫn `Lora`).

**Kiến trúc Semantic Tokens đề xuất cho ADR-09 (chốt 1 hệ duy nhất trong `packages/ui/src/styles/globals.css`, xóa 100% hex hardcode):**

| Semantic Token | Giá trị Web B2B (mặc định — FOOD2BIZ v17) | Override `[data-theme="os"]` (Admin / Creator) | Ghi chú tương phản WCAG 2.2 AA |
|---|---|---|---|
| `--background` | `#FAF8F5` (paper ấm) | `#F7F9FD` (nền vận hành sáng mát) | Đủ tách biệt khu công khai & nội bộ mà dùng chung 100% component |
| `--surface` / `--muted` | `#F3EFE8` (ivory) / `#F6F7F9` (nền ảnh SP) | `#F1F4FA` | — |
| `--card` | `#FFFFFF` | `#FFFFFF` | — |
| `--foreground` | `#0B1B33` | `#102449` | Contrast trên `#FAF8F5` = `16,8:1` (AAA) |
| `--muted-foreground` | `#525B6B` *(tinh chỉnh từ `#6B7280` để an toàn trên `#FAF8F5`)* | `#55618C` | Contrast trên `#FAF8F5` ≥ `6,4:1` (AA+) |
| `--primary` / `--primary-hover` | `#0A35A6` / `#062A85` (`--primary-foreground: #FFFFFF`) | `#1E3FA8` / `#13204A` | Contrast chữ trắng trên `#0A35A6` = `9,8:1` (AAA) |
| `--navy` / `--navy-deep` | `#0A1F4D` / `#071638` | `#13204A` / `#102449` | Header/footer/sidebar đậm |
| `--accent` / `--accent-soft` | `#F7A800` / `#FFC43D` (`--accent-foreground: #0B1B33`) | `#FFC93C` / `#FFE7A3` (`#13204A`) | **Bắt buộc dùng chữ đậm `#0B1B33` trên nền vàng** (contrast `9,1:1`; cấm chữ trắng trên vàng vì < 2,2:1) |
| `--border` / `--border-warm` | `#E6EAF0` / `#ECE7DE` | `#E3E7F2` | — |
| `--success` / `--warning` / `--destructive` | `#18794E` / `#A86A00` / `#D93C2B` | `#12A150` / `#C98200` / `#D23B3B` | Kèm nền nhẹ (`*-bg`) cho badge/alert đạt AA |
| `--segment` | Ghi đè động theo 11 `business_types.accent` | — | Dùng cho trang giải pháp & dashboard `/tai-khoan` |
| **Typography** | **1 họ duy nhất:** `Be Vietnam Pro` (`next/font/google`, weights `400`, `600`, `700`; tùy chọn `800` nếu không tăng LCP > 100ms). **Bỏ `Playfair Display` & `Lora`.** | `Be Vietnam Pro`, `system-ui` (offline-safe) | H1 `clamp(1.875rem, 3.2vw, 3rem)`, tracking `-0.025em`; body `15.5–16px`, `line-height: 1.6` |
| **Layout & Radius** | Container `max-w-[1200px]` (landing) / `1240px`; header `72px` (`62px` mobile); radius card `18px`, control `12px`, badge/pill `9999px` | Container `1440px`, sidebar `252px`, radius `14px` | Đồng bộ với `site.css` v18–v20 & `Management.html` |

### 2.3 Ma trận Data Source, Interaction & Trạng thái Màn hình (0 Dead Link / 0 Dead Button)

| Màn hình / Nhóm | Data Source | Loading | Empty | Error / 503 | Disabled / Chưa mở wave |
|---|---|---|---|---|---|
| Web B2B `/` & trang danh sách (`/san-pham`, `/danh-muc`, `/ecatalogue`, `/cong-thuc`, `/goc-am-thuc`, `/giai-phap`) | RSC API (`no-store` primary cho phần thu hồi) | `loading.tsx` + `<Suspense>` skeleton khớp hình khối (CLS = 0) | `EmptyState` tiếng Việt + nút xóa bộ lọc / quay lại danh mục | `error.tsx` có nút *"Thử lại"* + thông báo rõ khi API 503 (không rơi về mock/seed) | Mục Bizzy / Lead form ở B1a thay bằng tìm kiếm thật & CTA `/lien-he`, không render nút chết |
| Web B2B chi tiết (`/san-pham/[slug]`, `/cong-thuc/[slug]`, `/goc-am-thuc/[slug]`) | `React.cache()` 1 fetch dùng chung cho `generateMetadata` & `Page` | `loading.tsx` detail skeleton | `orNotFound()` → HTTP **404 thật** (`not-found.tsx` có lối thoát về `/san-pham`, `/`) | `error.tsx` cho 5xx; nếu `purchase_url === null` đổi nút sang *"Liên hệ đơn vị phân phối"* (`/lien-he`) | Không hiển thị nút đặt hàng/giỏ hàng |
| Web B2B `/tai-khoan` (`BusinessDashboard`) | `useMe` + `getPortal` + `getSolutions` | Skeleton header + tabs | Tab chưa có API (`Đơn hàng`, `Chứng từ`, KPI/Charts) hiển thị `EmptyState` giải thích trung thực + CTA sang tính năng đã có | Banner `role="alert"` + nút thử lại; `401` → chuyển `/dang-nhap` | Tài khoản `pending` thấy trạng thái thẩm định rõ ràng; AI Insights đánh dấu *"Chưa kích hoạt"* |
| Web Admin (`/`, `/tai-khoan`, `/san-pham`, `/website-seo`, `/noi-dung/:type/:key`, `/tich-hop`) | TanStack Query → Admin API A1a (`no-store`) | Skeleton bảng/thẻ (`aria-busy="true"`) | *"Chưa có bản ghi phù hợp"* + nút tạo mới (nếu có quyền `M`) | Banner `role="alert"` hiện `detail` + `request_id` + nút retry; `403` hiện giải thích thiếu quyền; `409` mở hộp thoại xung đột (§3.3) | **Xử lý 36 mục `"sắp có"` trong sidebar:** gom vào nhóm thu gọn *"Lộ trình mở rộng"* với `aria-disabled="true"` (không phải `<a>`/`<button>` bấm chết) kèm ghi chú wave dự kiến, hoặc bật/tắt theo cấu hình hiển thị được duyệt |
| Web Creator (`/`, `/tai-nguyen`) | TanStack Query → `/auth/me` + public catalog/content API | Skeleton thẻ sản phẩm/bài viết | *"Không tìm thấy sản phẩm khớp từ khóa"* + nút xóa lọc | Banner `role="alert"` + nút thử lại | 13 mục `"sắp có"` xử lý đồng nhất như Admin: không tạo link/nút chết |

### 2.4 Kiến trúc Media, Assets, Upload & Bản quyền (phụ thuộc Q4 / Q12 với A)

1. **Kiểm kê nguồn gốc & quyết định từng nhóm ảnh:**
   - **`assets/pc/*` (116 ảnh SP `.webp` đã có trong `apps/web-b2b/public/images/products/`):** 14/130 SP chưa có ảnh → hiển thị placeholder có `alt` mô tả, không dùng ảnh SP khác thay thế. Cần chủ dự án xác nhận manifest bản quyền PKG/ĐT (Q4) trước production.
   - **`assets/pt/*` (13 ảnh ngành hàng `.webp` trong VFS):** chưa trích ra repo → trích vào `public/images/categories/` ở B1a sau xác nhận Q4.
   - **`assets/img/*` (37 ảnh trong VFS):**
     - **Được xem xét dùng (sau Q4 & ADR-01):** `logo-food2biz*`, `bn-food2biz*`, `bn-pkg*`, `bn-dt*`, `bn-da-dang*` (rà soát không chữ giá), `cover-*` (4 bìa eCatalogue), `per-*` (4 ảnh mô hình), `shelf-*` (nếu không chứa nhãn giá/siêu thị ngoài).
     - **CHẶN TUYỆT ĐỐI (`EXCLUDED` — P0-4):** 9 ảnh chuỗi siêu thị bên thứ ba (`aeon-1`, `aeon-mall`, `coop-extra`, `coopmart`, `emart`, `go`, `lotte`, `mega`, `mega-1`) và `deal-poster.webp` (chứa nội dung khuyến mãi giá).
   - **`186` URL `images.unsplash.com`:** tạm giữ `remotePatterns` ở B1a để không vỡ 16 công thức/9 bài viết hiện có, nhưng đánh dấu **nợ kỹ thuật LCP & bản quyền** → lộ trình B2 chuyển sang bộ ảnh tự sở hữu lưu trên object storage/CDN của hệ thống.
2. **Ranh giới bảo mật Media & Thu hồi (đồng bộ A `9fdd8b2` §8.9 & Q12):**
   - Frontend chỉ render URL ảnh vượt qua allowlist: đường dẫn nội bộ `/images/...` (không `..`, không query lạ) hoặc origin CDN HTTPS được duyệt trong `next.config.ts`. **Cấm `data:image/svg+xml`, cấm `javascript:`, cấm URL do editor nhập tự do trỏ ngoài allowlist.**
   - Ảnh thuộc đối tượng **có yêu cầu thu hồi ngay khi gỡ xuất bản (Q12)** không được đặt ở URL tĩnh public bất biến (`public/` hay CDN cache vĩnh viễn); phải phục vụ qua origin/storage kiểm quyền hoặc signed URL ngắn hạn (A/C sở hữu storage, B tiêu thụ URL trả về từ API).
   - **Upload ảnh (W2+, phụ thuộc A2/C2):** B xây component `MediaUploader` giới hạn định dạng (`image/webp`, `image/jpeg`, `image/png` — **cấm upload SVG**), giới hạn kích thước client ≤ 5 MB, hiển thị progress/retry/error; backend (A/C) bắt buộc kiểm lại MIME + magic bytes + quét/lưu private storage.

---

## 3. Business Workflows & Role/Permission Matrix

### 3.1 Ma trận Route / Role / Permission / Action (3 Web)

Đồng bộ tuyệt đối với `auth-and-routing.md` và `A-data-api.md` (`9fdd8b2` §8.3, §8.9): `M = content:manage`, `P = content:publish`. **Backend luôn là nguồn quyết định quyền; UI chỉ ẩn/vô hiệu hóa nút để hỗ trợ trải nghiệm và luôn xử lý 401/403 từ API.**

| Chủ thể / Role | Web được truy cập | Route được vào | Quyền nghiệp vụ chính | Hành động bị chặn (403 / 401) |
|---|---|---|---|---|
| **Khách ẩn danh (`Guest`)** | `web-b2b` | 14 route công khai, `/dang-nhap`, `/dang-ky` | Xem catalog/content đã publish (`effective_visible=true`), tính food cost bằng giá tự nhập, dùng 11 tool WebMCP công khai, nhận SSE `/events/public` | Mọi route `/tai-khoan`, Admin, Creator; mọi endpoint ghi (trừ đăng ký/đăng nhập, W2 RFQ theo Q6); không thấy giá sỉ, draft, hay preview |
| **Doanh nghiệp `pending`** | `web-b2b` | Công khai + màn hình thông báo chờ duyệt tại `/tai-khoan` | Xem trạng thái chờ thẩm định, đăng xuất | `GET /portal` và mọi API nghiệp vụ trả `403` |
| **Doanh nghiệp `active` (11 loại hình)** | `web-b2b` | Công khai + `/tai-khoan` (`BusinessDashboard`) | Xem hồ sơ, quyền, giải pháp theo loại hình doanh nghiệp (dữ liệu lọc theo organization của phiên); W2: lập phương án & gửi RFQ; W3: dùng Bizzy trong phạm vi org | Không xem dữ liệu org khác (IDOR), không truy cập Admin/Creator, không dùng `organization_id` từ client |
| **KOL / KOC / CTV (`active`)** | `web-creator` (+ công khai B2B) | `creator: /`, `/tai-nguyen` (W2+: `/ho-so`, `/khach-tiem-nang`) | Xem hồ sơ, tra cứu tài nguyên bán hàng thật; W2+: xem điểm bán/lead được phân công; W3: Partner AI trong phạm vi được giao | Không xem toàn bộ khách hàng/đơn hàng hệ thống, không truy cập Admin hoặc `/tai-khoan` B2B |
| **Nhân viên biên tập (`staff`)** | `web-admin` | `admin: /`, `/san-pham`, `/website-seo`, `/noi-dung/:type/:key`, `/tich-hop` | `admin:access` + `M` (`content:manage`): xem toàn bộ danh sách (kể cả ẩn/nháp), `createRevision`, `updateRevision` (chỉ draft mình tạo), `submitRevision` (chỉ draft mình tạo), `getRevision` (preview `no-store`), `listRevisions`, `restoreRevision` (tạo draft mới) | **Không** có `accounts:manage` (duyệt tài khoản), **không** có `P` (`reviewRevision`, `publishContent`, `unpublishContent`), không sửa draft của người khác (A §8.9) |
| **Quản trị viên (`admin`)** | `web-admin` | Toàn bộ route `web-admin` | `admin:access` + `accounts:manage` + `M` + `P` (`content:publish`): duyệt/từ chối tài khoản, sửa mọi draft, duyệt/từ chối (`reviewRevision`), phát hành/bật lại (`publishContent`), gỡ khẩn cấp (`unpublishContent` kèm `reason`) | **Cấm tự duyệt / tự xuất bản bản do chính mình tạo/sửa/nộp** (Q1, kiểm theo actor trong audit); không tự cấp quyền hay bỏ qua kiểm tra `data_hash` |
| **AI Agent / WebMCP** | `web-b2b` (WebMCP) / Backend tool gateway (W3) | Công khai (WebMCP) | WebMCP: 11 tool chỉ đọc/tính toán. W3 AI: chỉ đề xuất bản nháp qua đường riêng có provenance | **Tuyệt đối không** `submit`, `approve`, `publish`, `unpublish`, `restore`, không nhận cookie Admin, không SQL/URL tùy ý |

### 3.2 Thiết kế đầy đủ Admin CMS theo Lifecycle 12 Operation của Agent A (`9fdd8b2`)

```mermaid
stateDiagram-v2
  [*] --> Draft: createRevision(base_version, data) / restoreRevision(revision_id, expected_version)
  Draft --> Draft: updateRevision(expected_hash, full data)
  Draft --> Submitted: submitRevision(data_hash)
  Submitted --> Approved: reviewRevision(approve, data_hash) [P != author]
  Submitted --> Rejected: reviewRevision(reject, data_hash, note) [P]
  Rejected --> Draft: Tạo draft mới trên live version (không sửa bản cũ)
  Approved --> Published_Visible: publishContent(action=publish, revision_id, expected_version) [P != author]
  Published_Visible --> Unpublished_Hidden: unpublishContent(expected_version, reason) [P]
  Unpublished_Hidden --> Published_Visible: publishContent(action=republish, revision_id=head, expected_version) [P, chỉ khi head approved]
  Published_Visible --> Draft: restoreRevision(revision_id, expected_version) -> tạo draft mới không tự bật public
```

**Thiết kế 5 màn hình CMS trong `apps/web-admin` (triển khai ở B1b):**
1. **Danh sách nội dung & sản phẩm (`/san-pham`, `/website-seo` → `ContentListPage` dùng chung cho 6 `type`):**
   - Gọi `listAdminContent(type, { q, published, status, category, limit: 24, offset })`.
   - Hiển thị đúng 3 tín hiệu độc lập từ `AdminSummary`:
     - Cột **Hiển thị công khai:** phân biệt rõ `effective_visible` (đang thực sự thấy trên Web B2B) vs `published` (cờ riêng của dòng — nếu `published=true` nhưng `effective_visible=false` → gắn badge cảnh báo màu vàng *"Đang bị ẩn theo danh mục/nhà cung cấp cha"*!).
     - Cột **Nháp & Chờ duyệt:** badge `open_draft_count` và `submitted_count`.
     - Cột **Đồng bộ Web B2B (`last_event_status`):** `pending` (*"Đang đồng bộ..."*), `delivered` (*"Đã đồng bộ"*), `failed` (*"Lỗi đồng bộ — cần vận hành kiểm tra"*), `null` (*"Chưa phát sinh sự kiện / bản gốc"* — **không hiển thị là "Đã đồng bộ"**).
   - Sau mọi lệnh ghi, gọi `invalidateQueries` tải lại danh sách vì offset có thể dịch chuyển (A §8.3).
2. **Chi tiết & Soạn thảo (`ContentEditorPage` — `/noi-dung/:type/:key`):**
   - Tải `getAdminContent(type, key)` + `listRevisions(type, key, { limit: 20 })` (phân trang lịch sử bằng cursor `before = next_before`, không tải vô hạn).
   - Form typed theo đúng 6 schema `Snapshot` của A §8.4 (`product`, `category`, `recipe`, `article`, `ecatalogue`, `solution` + 6 trường SEO), validate Zod phía client **trước** gửi (độ dài, slug ASCII `^[a-z0-9]+(-[a-z0-9]+)*$`, product code giữ nguyên case & số 0 đầu, GTIN mod-10, `quantity` tối đa 3 chữ số thập phân, mảng ≤ 200 phần tử, cấm trường lạ/giá/raw HTML).
   - `PATCH /admin/revisions/{id}` luôn gửi **trọn bộ `data` (`full snapshot` gồm cả `null` và `[]`)** + `expected_hash` + `Idempotency-Key` UUID. Không merge ngầm với `live`.
   - Nút **Nộp duyệt (`submitRevision`)**: yêu cầu lưu xong bản nháp mới nhất, xác nhận chuyển sang chỉ đọc và gửi kèm `data_hash` từ server.
3. **Màn hình Preview riêng tư (`RevisionPreviewDrawer` — chỉ trong Web Admin, không có URL public):**
   - Tải `getRevision(id)` (`Cache-Control: private, no-store`).
   - Dựng xem trước bằng chính component trình bày công khai an toàn (không raw HTML), kèm 2 tab: *(a) Xem trước giao diện* và *(b) So sánh thay đổi (Diff) với bản `live` hiện tại*.
   - Hiển thị rõ nguồn snapshot (`revision_no`, `base_version`, `data_hash` rút gọn, tác giả) và cảnh báo nổi bật nếu bất kỳ liên kết tham chiếu nào (`category_slug`, `product_code`, `product_slugs`, `recipe_slugs`, `hub_slug`) đang bị ẩn hoặc lỗi.
4. **Hàng đợi & Màn hình Duyệt / Xuất bản (`ReviewPublishBar`):**
   - Chỉ hiện thao tác tương ứng quyền `P` và điều kiện khác tác giả (Q1); nếu chính người soạn mở bản `submitted` → nút Duyệt ở trạng thái `disabled` kèm giải thích *"Cần người duyệt khác người soạn/sửa/nộp"*.
   - **Từ chối (`reject`):** bắt buộc nhập `note` (`1..1000` ký tự) trong hộp thoại xác nhận.
   - **Duyệt (`approve`):** gửi đúng `data_hash` người duyệt đang xem trong Preview.
   - **Phát hành (`publish`) / Bật lại (`republish`):** hộp thoại xác nhận hiển thị rõ `entity_type`, `entity_key`, `slug`, `revision_no`, `expected_version`, `action`. Lưu ý: nếu `head` là `baseline` đang tắt (chưa từng duyệt), nút `republish` bị khóa và hướng dẫn luồng `Khôi phục (restore) → Nộp duyệt → Duyệt → Phát hành` (khớp A §7.1).
   - **Gỡ khẩn cấp (`unpublish`):** hộp thoại cảnh báo đỏ bắt buộc nhập `reason` (`1..500` ký tự); nếu là `category` cảnh báo rõ *"Sẽ đồng thời ẩn toàn bộ sản phẩm thuộc danh mục này trên Web B2B"* (A §8.1 / Q11).
   - **Khi bật lại `category` (Q11):** hiển thị bảng danh sách sản phẩm con qua `listAdminContent(type="product", category=slug)` để quản trị viên rà soát và chủ động bật lại nếu cần.
5. **Lịch sử & Khôi phục (`RevisionHistoryPanel`):**
   - Hiển thị từng `RevisionSummary` (`revision_no`, `status`, `base_version`, `restored_from`, `data_hash`, `updated_by`, `reviewed_by`, `review_note`, thời gian), đánh dấu bản đang là `current_revision_id`, có nút **Xem trước** và **Khôi phục thành nháp mới (`restoreRevision`)** (hỏi xác nhận, không tự bật public; nếu server trả `422` kèm `fields` do dữ liệu cũ không còn thỏa luật hiện tại → mở form tạo nháp thủ công tô đỏ đúng các trường lỗi).

### 3.3 Xử lý Stale Editor, Concurrent Editing, Unsaved Changes & Crash Recovery

| Kịch bản rủi ro | Cơ chế xử lý bắt buộc phía Frontend |
|---|---|
| **Nháp lỗi thời (`base_version !== entry.version`)** | Ngay khi tải `AdminEntry` + `Revision`, UI đối chiếu `revision.base_version` với `entry.version`. Nếu lệch → hiển thị banner cảnh báo *"Nội dung công khai đã lên phiên bản v{N}; bản nháp này dựa trên v{M} nên không thể duyệt/phát hành"* + nút mở **So sánh 2 bản** và **Tạo bản nháp mới từ v{N}**. **Không tự ghép (auto-merge) dữ liệu.** |
| **Xung đột ghi đồng thời (`409`)** | Bắt chính xác từng mã `code` của A §8.5: `hash_mismatch` (*"Người khác vừa sửa nháp này"*), `stale_version` (đọc `current_version`), `stale_revision`, `invalid_transition`, `already_exists`, `idempotency_conflict`, `reference_hidden`. **Không bao giờ âm thầm ghi đè form đang mở** → giữ nguyên nội dung trong bộ nhớ, mở hộp thoại chọn *(1) Sao chép các trường đã sửa* hoặc *(2) Tải lại bản mới nhất từ máy chủ*. |
| **Lỗi validation (`422`)** | Đọc `err.fields: [{path, code}]` ánh xạ trực tiếp vào `form.setError(path, ...)` với thông điệp tiếng Việt rõ ràng; cuộn focus tới trường lỗi đầu tiên (`aria-invalid="true"`). |
| **Retry an toàn & `Idempotency-Key`** | Mỗi thao tác ghi sinh 1 `Idempotency-Key` (UUID v4) lưu trong state của lần submit đó. Khi lỗi mạng / `503` (mất phản hồi sau commit), nút *"Gửi lại"* **tái sử dụng đúng `Idempotency-Key` cũ** trong cửa sổ 24h (A §7.2); chỉ sinh UUID mới sau khi yêu cầu kết thúc hẳn hoặc người dùng thay đổi nội dung form. |
| **Mất dữ liệu chưa lưu / Đóng tab nhầm** | Khi form `isDirty`: gắn `beforeunload` + React Router `useBlocker` hỏi xác nhận trước khi rời trang. Tự động lưu snapshot tạm vào `sessionStorage` theo khóa `fudii_draft_recovery:${userId}:${type}:${key}:${revId}:${expectedHash}` (debounce 1s) để khôi phục nếu trình duyệt crash; **xóa sạch ngay** khi lưu thành công, bấm hủy, hoặc đăng xuất/đổi tài khoản. |

### 3.4 Ánh xạ Nghiệp vụ chưa có Backend (Chặn giả lập chức năng)

| Nhóm chức năng prototype | API Dependency (A / C) | Wave | Điều kiện mở khóa |
|---|---|---|---|
| 9 biểu mẫu Nhu cầu & RFQ (`nhu-cau/*`, `bao-gia`) | `POST /api/v1/customer-requests`, `GET/PATCH /admin/leads` (A2) | **B2** | Chốt Q6 (guest vs auth + consent) & Q7 (retention PII) |
| Phương án nhập hàng (`nhap-hang` — không checkout) & Server Food Cost | `POST/GET/PATCH /plans`, `POST /solutions/food-cost` (A2) | **B2** | Đóng băng contract W2 |
| Bản tin thị trường (`ban-tin/*`) & Trang pháp lý/Đối tác (`doi-tac/*`, `chinh-sach`, `du-lieu-ca-nhan`) | Mở rộng `content` CMS (A1a/A2) + nội dung thật | **B1b / B2** | Chủ dự án cung cấp & duyệt nội dung pháp lý/nguồn tin (Q4) |
| Trợ lý AI Bizzy (7 chuyên gia), Voice STT/TTS & Admin AI SEO Growth | `POST /ai/conversations/*/messages`, `GET /ai/runs/*/events`, `POST /ai/runs/*/cancel`, `POST/GET /admin/seo/runs` (A3 + C3 Gemini adapter) | **B3** | Cấu hình Gemini key/model/budget + 1 luồng Bizzy & 1 luồng SEO pass eval thật (`AI.md` §10) |
| 9 Canvas Studio (`canvas.js`), Dashboard BI/KPI/Charts (`dash17.js`), Đồng bộ đơn/tồn kho Haravan, Hoa hồng/Affiliate CTV | Domain algorithms & BI APIs (A4) + Haravan/Social connectors (C4) | **B4+** | Chốt ADR-03, ADR-07, Q5, Q13 & `scope:approved` |

---

## 4. SEO / GEO / AEO & WebMCP

### 4.1 Review toàn diện Technical SEO, GEO/AEO & Bảo toàn khi Phục dựng

| Hạng mục | Hiện trạng đo thật (`363cb9c`) | Quy chuẩn bắt buộc khi phục dựng (B1a / B1b) |
|---|---|---|
| **SSR & HTML đầy đủ** | 16/16 route công khai trả HTTP 200 từ server, 1 `<h1>`, đầy đủ nội dung không cần JS. | Phục dựng landing v17 **bắt buộc có đúng 1 `<h1>`** trong `HeroSection` (khắc phục lỗi thiếu `<h1>` của prototype); không ẩn nội dung chính sau click/tab JS; mọi tab ngành trên `/` phải xuất link `<a>` thật trong SSR HTML. |
| **Metadata & Canonical** | `pageMetadata()` thống nhất, hỗ trợ ghi đè `seo_title`, `meta_description`, `social_image_url`, `noindex`; `Ecatalogue` chưa có `seo`. | B1a: bỏ cụm chữ `"giá sỉ"` khỏi `<title>` ở `san-pham/page.tsx:24` và `danh-muc/[slug]/page.tsx:17`; sửa `SiteFooter.tsx:13` (*"báo giá theo tài khoản"*); dùng `e.seo` cho `/ecatalogue/[slug]` khi A `0.3.0` triển khai. |
| **Phân trang & Tìm kiếm** | `?trang=N` self-canonical (indexable); `?q=` có `noindex, follow` + canonical về `/san-pham`. | Giữ nguyên quy chuẩn Google Pagination; mở rộng cho `/danh-muc/[slug]` và `/ecatalogue/[slug]` khi vượt 24 SP; mọi URL có filter tổ hợp phức tạp (`?q=` hoặc nhiều facet) đặt `noindex, follow` và canonical về URL sạch. |
| **Redirects & Soft-404** | `/index.html` → `308 /`; `/:path*.html` → `308 /:path*`; `orNotFound()` trả HTTP 404 thật cho slug sai. | Giữ nguyên rule 308; bổ sung 308 từ `/ve-food2biz` & `/ve-fudii` → URL giới thiệu chính thức sau ADR-01; **luôn chạy `orNotFound()` trước `<Suspense>` stream** để không bao giờ trả HTTP 200 kèm giao diện 404 (chống soft-404). |
| **Sitemap, Robots & `llms.txt`** | `/sitemap.xml` động **189 URL** từ 2 API `index-entries`; `/robots.txt` cấu hình 3 nhóm bot (`Search`, `User-Fetcher`, `Training` theo `AI_TRAINING_CRAWLERS`); `/llms.txt` `4.370 B`. | B1b chuyển đọc `index-entries` & `llms.txt` sang chế độ nhất quán với §5.5 (fail-closed khi unpublish: trang bị gỡ lập tức biến mất khỏi sitemap và `llms.txt`). |
| **Structured Data (`schema-dts`)** | 16/16 trang JSON-LD hợp lệ: `Organization`, `WebSite`, `BreadcrumbList`, `ItemList`, `Product` (chỉ GTIN hợp lệ, **0 `offers`/giá/rating**), `Recipe`, `Article`. | Tuyệt đối không thêm `offers`, `price`, `aggregateRating`, `review`, `availability`. Escape `<` → `\u003c`. Chỉ gắn `FAQPage` cho section `f19` khi nội dung FAQ thật đã được chủ dự án duyệt. |
| **Liên kết nội bộ & Ẩn đích bị thu hồi** | `ArticlePage` render link liên quan theo slug; `RecipePage` link nguyên liệu theo `product_slug`. | Đồng bộ A `9fdd8b2` §8.1: không render link tới sản phẩm/công thức/danh mục đã bị ẩn (`product_slug === null` chỉ hiển thị text nguyên liệu độc lập); dùng tên thật thay vì `slug.replace(/-/g, " ")`. |
| **GEO / AEO & Tuân thủ ADR** | Direct-answer intro, bảng `<dl>`/`<table>`, `<time>`, `source_note`, topic cluster theo 9 ngành. | Giữ nhất quán entity (`SITE_NAME`, `companies`, thương hiệu, danh mục) trên HTML, JSON-LD, sitemap, `llms.txt`. Giữ `FoodCostCalculator` dùng giá do người dùng nhập với nhãn nguồn rõ ràng. Không cam kết thứ hạng AI Search. |

### 4.2 Hoàn thiện Hợp đồng 11 WebMCP Tools

Giữ nguyên thư viện `use-webmcp-tool@0.4.0` + `zod@4.6.7`, feature detection `"modelContext" in document` qua `useSyncExternalStore` + `React.lazy()` (chunk thực đo `8,10 kB + 10,13 kB`; trình duyệt thường **0 byte tool tải thêm**, 0 lỗi console).

| # | Tên tool | Schema & Validation (Zod) | Route đăng ký (cập nhật B1a) | Bảo mật, Hủy & Tương thích |
|---|---|---|---|---|
| 1 | `search_products` | `query?` ≤100, `category?` ≤60, `brand?` ≤120, `limit` 1–20 (mặc định 10) | `(public)/layout.tsx` | **Sửa copy `tools.ts:86` & `eval-scenarios.json:87`:** bỏ câu *"giá sỉ chỉ hiển thị cho tài khoản doanh nghiệp"*, đổi thành *"Không trả giá: FUDII/FOOD2BIZ không công bố giá sỉ công khai"*. |
| 2 | `list_categories` | `{}` | `(public)/layout.tsx` | Đọc `GET /catalog/categories` (`cache: "no-store"` ở trình duyệt); tương thích khi DTO thêm `version`. |
| 3 | `search_knowledge` | `query` 2–100 ký tự | `(public)/layout.tsx` | Tìm bài viết & công thức đã publish (không RAG). |
| 4 | `get_business_solution` | `business_type` ∈ 9 enum | `(public)/layout.tsx` | Từ chối `dieu-hanh` trước khi gọi API. |
| 5 | `get_business_contact` | `{}` | `(public)/layout.tsx` | Chỉ trả thông tin liên hệ công khai đã duyệt (`companies`). |
| 6 | `get_product_details` | `slug` 1–160 | `/san-pham`, `/san-pham/[slug]`, `/danh-muc/[slug]`, **+ `/ecatalogue/[slug]`** *(vá gap)* | Bỏ qua trường `version` khi map `productFacts` hoặc chỉ xuất allowlist; 404 trả `isError` tiếng Việt. |
| 7 | `compare_products` | `slugs` mảng 2–4 phần tử | `/san-pham`, `/san-pham/[slug]`, `/danh-muc/[slug]`, **+ `/ecatalogue/[slug]`** | `Promise.all` truyền cùng `AbortSignal`; từ chối < 2 hoặc > 4 trước khi gọi mạng. |
| 8 | `get_purchase_link` | `slug` 1–160 | `/san-pham`, `/san-pham/[slug]`, `/danh-muc/[slug]`, **+ `/ecatalogue/[slug]`** | Chỉ trả `purchase_url` đã được backend allowlist (`COMMERCE_HOSTS`); thiếu link trả lỗi tiếng Việt hướng dẫn gọi `get_business_contact`. |
| 9 | `get_recipe` | `slug` 1–120 | `/cong-thuc/[slug]`, `/giai-phap/[segment]`, `/goc-am-thuc/[slug]` | Nếu nguyên liệu liên kết SP đã ẩn (`product_slug === null`) → `product_url: null`. |
| 10 | `calculate_food_cost` | `servings > 0`, `target_cost_percent` ∈ (0,100), `ingredients` 1–50 | `/cong-thuc/[slug]` (món ăn), `/goc-am-thuc/food-cost` | Tính toán thuần trên giá do người dùng nhập; không giá mặc định. |
| 11 | `calculate_drink_cost` | Như trên (`servings` = số ly) | `/cong-thuc/[slug]` (đồ uống/Café), `/giai-phap/cafe` | Như trên. |

- **Lifecycle & Compatibility:** `<AgentTools>` tự đăng ký khi mount route và tự hủy khi rời trang; `runTool()` validate bằng `safeParse` trước mọi lời gọi API, trả thông điệp lỗi tiếng Việt chuẩn hóa (`Tham số không hợp lệ: ...`), truyền `AbortSignal` xuống `apiFetch`. Không expose WebMCP ở `/tai-khoan`, `/dang-nhap`, `/dang-ky`, `web-admin`, `web-creator`; không thêm tool ghi/thanh toán/gợi ý sản phẩm khi chưa có nghiệp vụ thật.

### 4.3 Kế hoạch Kiểm thử SEO Crawl, WebMCP Inspector/Evals & AI Search Benchmark

1. **Automated Technical SEO Crawl (chạy mỗi PR chạm `web-b2b` & trước release):**
   - `pnpm run seo:lhci` (7 trang đại diện × 3 lượt): gate bắt buộc `SEO ≥ 95`, `Accessibility ≥ 95`, `CLS ≤ 0.1`.
   - `pnpm exec unlighthouse-ci --site http://localhost:8080` (crawl theo sitemap, `dynamicSampling: 4`, loại trừ `/tai-khoan`, `/dang-nhap`, `/dang-ky`, `q=`).
   - Script kiểm tra **100% URL trong `/sitemap.xml`** (189+ URL): HTTP 200, đúng 1 `<h1>`, có `title`/`meta description`/`canonical` không trùng lặp, JSON-LD parse hợp lệ 0 `offers`/giá, 0 từ khóa giá sỉ trong payload/HTML, 0 liên kết nội bộ gãy, kiểm tra 308 `.html` và 404 slug ẩn/sai.
2. **WebMCP Verification (3 tầng):**
   - Tầng 1 (CI bắt buộc): Vitest `tools.test.ts` (mở rộng phủ đủ 11/11 tool + negative schema + `AbortSignal` + no-price + route registration test).
   - Tầng 2 (Dev/Release — **hiện NOT RUN**): Chrome có `document.modelContext` + `WebMCP Inspector` kiểm tra danh sách tool đăng ký/gỡ đúng theo từng route (kể cả `/ecatalogue/[slug]`).
   - Tầng 3 (Opt-in sau khi có Gemini key/budget — **hiện NOT RUN**): chạy 14 kịch bản `b2b/tests/webmcp/eval-scenarios.json` (`s01–s14`, đã cập nhật `s12`), đo Tool Selection Accuracy & Task Success Rate.
3. **AI Search Benchmark (`b2b/reports/geo/ai-search-benchmark.md` — 50 câu tiếng Việt):**
   - **Trạng thái: Pending / NOT RUN.** Chỉ chạy sau khi deploy tên miền production công khai ≥ 4 tuần và đã gửi sitemap trên Google Search Console + Bing Webmaster Tools; đo thực tế trên Google AI Overviews, Bing Copilot, ChatGPT Search, Perplexity, Claude Web Search, Gemini (lưu ảnh chụp + ngày giờ, không giả lập bằng API LLM không có search).

---

## 5. API, Realtime & Cache — Đồng bộ A0 (`9fdd8b2`) & Hạ tầng C0

### 5.1 Đồng bộ Contract với Agent A (`9fdd8b2`) — KHÔNG Freeze Contract Cũ

- **Trạng thái chính thức:** **CHƯA FREEZE.** Báo cáo này đồng bộ theo commit mới nhất của Agent A là **`9fdd8b2`** (`A-data-api.md`, đề xuất OpenAPI `0.3.0`, 12 operation). B sẽ không chốt cứng implementation theo bản cũ `2c52432` và sẵn sàng đối soát lại nếu A tiếp tục cập nhật sau khi có phản hồi của C (`#15`) và chủ dự án (Q1–Q16).
- **Trả lời chính thức 2 mục checklist còn mở của Agent A (`A-data-api.md` §10):**
  1. **Xác nhận 12 operation, tên/nullable §8.2–8.5, hash mới, submit/review/restore, preview, lỗi 409 & `last_event`:** **ĐỒNG Ý** toàn bộ tên operationId (`listAdminContent`, `getAdminContent`, `createRevision`, `getRevision`, `updateRevision`, `submitRevision`, `reviewRevision`, `publishContent`, `unpublishContent`, `listRevisions`, `restoreRevision`, `streamPublicEvents`), full snapshot v1 + server hash, `Idempotency-Key` UUID, `AdminSummary` (`published` vs `effective_visible`, `open_draft_count`, `submitted_count`, `last_event_status`), lịch sử phân trang `before/next_before`, lỗi `409`/`422`/`503` (có `code`, `request_id`, `current_version`, `fields`), và đồng ý **DEFER** filter `segment` (recipes) cùng `sort` public mới sang diff riêng theo A §10. Client sẽ khai báo `version?: number` và `seo?: Seo` trong giai đoạn deploy hỗn hợp (deploy server trước, client không suy `version === undefined` là `1`).
  2. **Xác nhận cơ chế `no-store` (§8.7), resync, E2E 2 tab & hợp đồng ký mới 3 header (`x-fudii-timestamp`, `x-fudii-nonce`, `x-fudii-signature`):** **ĐỒNG Ý 100%** (xem chi tiết thiết kế đối ứng ở §5.2–§5.6 bên dưới). B sẽ kiểm thử đầy đủ fixture §8.4, §8.6 và ca âm §12.2 (`R3`, `V1`, `S2`, `E2`) ngay khi bước sang B1b.

### 5.2 Sửa sạch Mâu thuẫn SSE Payload, Event Names, Private SSE & Dependency DAG

| Điểm mâu thuẫn cũ (đã loại bỏ) | Chuẩn thống nhất mới (khớp A `9fdd8b2` §8.6–8.7) |
|---|---|
| Tên sự kiện giả định `catalog.product.updated`, `content.revision.published` | **Đúng 12 tên sự kiện theo regex A §8.6:** `catalog.product.{published\|unpublished}`, `catalog.category.{published\|unpublished}`, `content.article.{published\|unpublished}`, `content.recipe.{published\|unpublished}`, `content.ecatalogue.{published\|unpublished}`, `content.solution.{published\|unpublished}` + control frame `resync_required`. |
| Payload có `event_type` hoặc `id` trong JSON `data` | **Đúng 4 trường duy nhất (Draft 2020-12 `additionalProperties: false`):** `{"schema_version": 1, "type": "product|category|article|recipe|ecatalogue|solution", "slug": "...", "version": <int>}`. Phân biệt `published` vs `unpublished` hoàn toàn bằng dòng `event:`. Control frame: `{"schema_version": 1, "reason": "cursor_expired|invalid_cursor|stream_reset|overflow"}`. |
| Gộp Private SSE `GET /events/private` vào W1 | **Tách dứt khoát theo wave:** **W1 (A1b + B1b)** chỉ triển khai **Public SSE (`GET /api/v1/events/public`)**; Admin theo dõi tiến độ đồng bộ qua `last_event` (polling có điều kiện khi `status === "pending"`). **Private SSE (`GET /api/v1/events/private`)** chuyển sang **W2/W3** (cho CRM/jobs/AI runs). |
| Revalidate path `/api/internal/revalidate` với 2 header cũ | Thống nhất `POST {WEB_B2B_INTERNAL_URL}/api/revalidate` với **3 header** (`x-fudii-timestamp`, `x-fudii-nonce`, `x-fudii-signature: sha256=...`) + Redis `SET NX EX 610` (mã trả về `200`/`400`/`401`/`409`/`422`/`503`). |
| Mơ hồ thứ tự phụ thuộc A1a / A1b / B1a / B1b / C1a | **Khóa DAG chuẩn:** `W0 Gate (A0+B0+C0+ADRs)` → **B1a** *(chạy song song ngay, chỉ đọc API 0.2.0 hiện có)* · **A1a** *(DB 0002 + 12 Admin API + `@fudii/api-client`)* · **C1a** *(Celery relay task + NGINX proxy SSE + chặn `/api/revalidate` ngoài + Redis nonce/env)* → **A1b** *(SSE route + signed revalidate sender)* → **B1b** *(Admin CMS 12 ops + SSE client + `POST /api/revalidate` + E2E thật `R3/V1/S2/E2`)*. |

### 5.3 Kiến trúc SSE Client Production-Ready (Multi-tab, Multi-instance, Resync)

1. **Trình tự khởi tạo chống race (`Subscribe-before-Snapshot` — khớp A §8.7):**
   - Mỗi lần mở kết nối mới hoặc nhận `resync_required`: (1) mở `EventSource("/api/v1/events/public")` đăng ký listener cho đủ 12 tên event + `resync_required` và chuyển sang trạng thái `BUFFERING`, (2) tải lại snapshot trang hiện tại (`router.refresh()` / refetch query liên quan) kèm `requestSeq` tăng dần + `AbortController` hủy request cũ, (3) sau khi snapshot hoàn tất, xả hàng đợi buffer: chỉ áp dụng các sự kiện có `version > snapshotVersion` cho từng cặp `(type, slug)` (hoặc luôn refetch nếu là sự kiện gỡ `*.unpublished` hoặc thay đổi cha như `category`/`ecatalogue`). **Không bao giờ lấy `version` của cha để so với `version` của con.**
2. **Xử lý trùng lặp, gap, frame lỗi & thu hồi (`*.unpublished`):**
   - Lưu bảng `seenVersions = Map<"${type}:${slug}", number>` trong phiên; nếu `incoming.version <= seen` và cùng trạng thái → bỏ qua (idempotent, chịu được at-least-once delivery).
   - Nếu `incoming.version > seen + 1` (gap), gặp tên event lạ, JSON sai schema Zod, hoặc nhận `resync_required` → chuyển sang quy trình full resync (tải lại snapshot, xóa dữ liệu cũ nếu trả `404`).
   - Khi nhận `*.unpublished`: **ẩn ngay vùng UI chịu ảnh hưởng** (tránh hiển thị dữ liệu đã gỡ trong lúc chờ refetch), sau đó tải lại nguồn chính và các view phụ thuộc (list, related, category count, sitemap); nếu trang chi tiết trả `404` → chuyển hiển thị trạng thái *"Nội dung không còn khả dụng"* / `notFound()`.
3. **Reconnect, Backoff & Fallback khi mất kết nối / chờ relay:**
   - Tôn trọng `retry: 5000` của server và `Retry-After` nếu gặp `429`/`503`; kết hợp exponential backoff + jitter (`5s → 10s → 20s → max 30s`, ±20% jitter) nếu mất mạng kéo dài.
   - Khi tab mất mạng (`offline`) hoặc stream đứt lâu: ẩn vùng dữ liệu chưa xác minh được nếu cần (theo Q10), tự động refetch khi `online`, `window.focus`, `pageshow` (bắt cả back/forward `bfcache`!), hoặc khi reconnect thành công.
   - **Polling kiểm chứng bổ trợ (khớp A §8.7):** trong lúc tab đang mở (`document.visibilityState === "visible"`), chạy kiểm tra nhẹ định kỳ mỗi **30 s (+ jitter 0..5 s)**, gộp request (`coalescing`), **chỉ giữ dữ liệu khi xác minh OK — nếu lỗi 5xx thì ẩn/báo lỗi thay vì giữ dữ liệu cũ**.
4. **Điều phối Multi-tab & Multi-instance:**
   - **Multi-tab (1 kết nối/origin):** dùng `BroadcastChannel("fudii-public-sse")` kết hợp Web Locks API (`navigator.locks.request("fudii-sse-leader", ...)`): chỉ **1 tab leader** mở kết nối `EventSource` tới `/api/v1/events/public` (tránh chạm giới hạn 5 kết nối/IP của gateway A §8.9) và phát lại frame đã parse cho các tab follower cùng origin. Nếu tab leader đóng, Web Lock tự giải phóng và tab khác lập tức lên làm leader (fallback 1 kết nối/tab nếu trình duyệt cũ không hỗ trợ `BroadcastChannel`/Web Locks).
   - **Multi-instance (nhiều API & nhiều Next.js replica):** mỗi instance FastAPI tự `XREAD` độc lập trên chung Redis Stream `fudii:events:public` (không dùng consumer group); phía Web B2B, relay của A/C gửi `POST /api/revalidate` ký với nonce riêng tới từng replica (hoặc 1 shared cache cluster) và chỉ XADD SSE sau khi tất cả replica ACK `200`.

### 5.4 Cache Dependency Graph đồng bộ 100% với Agent A (`9fdd8b2` §8.6)

| Lớp Cache / Đường đọc | Chính sách mặc định W1 (dữ liệu thu hồi — §5.5) | Tag gắn khi bật lớp tăng tốc an toàn (khớp A §8.6) |
|---|---|---|
| **Next.js Data Cache (`fetch`)** | `cache: "no-store"` đọc trực tiếp primary API | Luôn gắn `public:all` + `public:shared` + nhóm nguồn + tag chi tiết: `product:<slug>`, `category:<slug>`, `ecatalogue:<slug>`, `recipe:<slug>`, `article:<slug>`, `solution:<segment>`, `hub:<slug>`, `topic:<hub>:<slug>`. Nếu > 20 tag → chỉ gắn nhóm + `public:all` (vượt giới hạn không cache). |
| **Next.js HTML / RSC & Router Cache** | `export const dynamic = "force-dynamic"`, response header `Cache-Control: private, no-store`, tắt client prefetch cache (`prefetch={false}` trên link động hoặc buộc refresh trên `pageshow`/focus) | Không cache HTML/RSC ở proxy/CDN/Service Worker cho đường dữ liệu thu hồi. |
| **Metadata + Page trong cùng 1 request** | Dùng `React.cache()` bọc hàm gọi API (`getProductCached`, `getArticleCached`...) để `generateMetadata()` và `Page()` dùng **cùng 1 snapshot** trong 1 request (không gọi đôi, không lệch trạng thái 200 vs 404). | — |
| **Sitemap (`/sitemap.xml`) & `/llms.txt`** | `force-dynamic` + `no-store` + `Cache-Control: private, no-store` | Gắn `public:all`, `public:shared`, `index-entries` (+ `catalog:categories`, `content:solutions`, `content:recipes` cho `llms.txt`). |
| **WebMCP Tools (Client-side)** | Mọi tool gọi `@fudii/api-client` với `cache: "no-store"` (trình duyệt không lấy bản cũ khi SP vừa bị gỡ). | Không lưu cache riêng trong `tools.ts`. |
| **TanStack Query (Admin, Creator, `/tai-khoan`)** | `staleTime: 0` cho dữ liệu Admin CMS (`Cache-Control: private, no-store` từ server), key tách biệt `["private", sessionEpoch, ...]`. | Xóa toàn bộ khi logout / 401 / đổi quyền (§5.6). |

**Khớp 100% đồ thị cạnh vô hiệu hóa của Agent A (§8.6):**
- `product` thay đổi → `public:shared`, `index-entries`, `catalog:products`, `catalog:brands`, `catalog:categories`, `content:ecatalogues`, `content:recipes`, `content:articles`, `content:search`, `product:<slug>`, `category:<cũ/mới>`, `ecatalogue:<cũ/mới>`.
- `category` thay đổi → `public:shared`, `index-entries`, `catalog:categories` + toàn bộ nhóm `product` (kể cả phụ thuộc bắc cầu khi ẩn) + `category:<slug>`.
- `recipe` thay đổi → `public:shared`, `index-entries`, `content:recipes`, `content:articles`, `content:search`, `catalog:products`, `recipe:<slug>`, `product:<cũ/mới>`.
- `article` thay đổi → `public:shared`, `index-entries`, `content:articles`, `content:hubs`, `content:search`, `catalog:products`, `content:recipes`, `article:<slug>`, `hub:<slug>`, `topic:<hub>:<slug>`, `product:<cũ/mới>`, `recipe:<cũ/mới>`.
- `ecatalogue` thay đổi → `public:shared`, `index-entries`, `content:ecatalogues`, `catalog:products`, `content:articles`, `content:recipes`, `ecatalogue:<slug>`.
- `solution` thay đổi → `public:shared`, `index-entries`, `content:solutions`, `solution:<segment>`.
- Đổi `company`/`hub`/`topic`, đổi chính sách, restore DB, hoặc số tag > 20 → **`["public:all"]`** (purge toàn bộ + buộc SSE `resync_required`).

### 5.5 Cơ chế Fail-Closed khi Unpublish (kể cả Redis & Revalidate cùng lỗi)

1. **Nguyên tắc cốt lõi:** Không dựa vào TTL 300s, không dựa vào SSE, và không dựa riêng vào `revalidateTag` để thực thi quyền thu hồi dữ liệu!
2. **Khi Redis sập hoặc `POST /api/revalidate` lỗi kéo dài:**
   - Mọi request GET mới vào Web B2B đọc trực tiếp từ primary API với `cache: "no-store"` → nhận ngay `404` cho nội dung đã gỡ (và ẩn luôn mọi sản phẩm con nếu danh mục cha bị gỡ theo A §8.1), không bao giờ phục vụ HTML/RSC cũ hay `stale-if-error`.
   - Mọi request tới trang danh sách/tìm kiếm/sitemap/`llms.txt` đọc trực tiếp projection mới từ primary → nội dung đã gỡ biến mất ngay lập tức sau commit DB.
   - Với tab trình duyệt **đang mở từ trước**: ngay khi người dùng quay lại tab (`focus`/`pageshow`), chuyển trang, hoặc tới chu kỳ kiểm chứng 30s → tab gọi lại API và ẩn ngay nội dung đã gỡ (nếu nhận `404` xóa dữ liệu khỏi UI; nếu nhận `503` ẩn vùng phụ thuộc và báo tạm gián đoạn, **không giữ dữ liệu cũ**).
3. **Khi `POST /api/revalidate` hoạt động bình thường (cho lớp cache tăng tốc an toàn):** gọi `revalidateTag(tag, { expire: 0 })` (chữ ký 2 tham số bắt buộc đã xác minh trên Next.js 16.5.0) cho từng tag đã qua allowlist — đảm bảo xóa cứng tức thời thay vì stale-while-revalidate.

### 5.6 Bảo mật `POST /api/revalidate` (HMAC + Replay) & Cô lập Cache Phiên (Logout / Đổi quyền / In-flight)

**A. Đặc tả Route Handler `b2b/apps/web-b2b/src/app/api/revalidate/route.ts` (`runtime = "nodejs"`):**
1. Từ chối method khác `POST` (`405`), từ chối `Content-Type` khác `application/json` (`415`), đọc raw bytes tối đa **8 KiB** (vượt → `413`). Không đọc cookie phiên.
2. Kiểm tra `process.env.REVALIDATE_SECRET`: nếu rỗng/chưa cấu hình → trả **`503`** (`disabled`).
3. Đọc 3 header bắt buộc: `x-fudii-timestamp` (Unix giây), `x-fudii-nonce` (UUID v4), `x-fudii-signature` (`sha256=<64 hex thường>`). Nếu thiếu, sai định dạng, hoặc `|now - timestamp| > 300s` → trả **`401`**.
4. Tính `expected = HMAC-SHA256(REVALIDATE_SECRET, Buffer.concat([Buffer.from(`${ts}.${nonce}.`, "utf8"), rawBytes]))` trên đúng raw bytes (không parse rồi stringify lại), so sánh hằng thời gian `crypto.timingSafeEqual` → sai trả **`401`**.
5. **Chống replay xuyên replica bằng Redis chung:** gọi `SET fudii:revalidate:nonce:${nonce} 1 NX EX 610`. Nếu kết nối Redis lỗi → trả **`503`** (fail-closed, không bỏ qua kiểm tra replay); nếu key đã tồn tại → trả **`409`** (`nonce_replayed`).
6. Parse JSON & kiểm tra schema `revalidate-v1.json` (`event_id` UUID, `tags` 1..20 chuỗi duy nhất ≤ 200 ký tự, `additionalProperties: false`) → sai trả **`422`**.
7. Kiểm tra từng tag trong `tags[]` khớp **allowlist nhóm & prefix** của §5.4 (cấm `*`, cấm path `/...`, cấm ký tự điều khiển) → ngoài allowlist trả **`400`**.
8. Gọi `revalidateTag(tag, { expire: 0 })` cho toàn bộ `tags[]`, sau khi hoàn tất mới trả **`200`** `{ok: true, event_id, invalidated: tags.length}`. Tuyệt đối không log `REVALIDATE_SECRET`, raw body, signature hay nonce.

**B. Cô lập Cache Riêng tư & Chống Race khi Logout / Đổi tài khoản / Đổi quyền / Request đang chạy:**
- Quản lý bộ đếm `sessionEpoch` (tăng lên mỗi khi login, logout, nhận `401`, hoặc `me.id` / `me.role` / `me.permissions` / `me.organization?.id` thay đổi).
- Toàn bộ private query key mang tiền tố `["private", sessionEpoch, ...]`.
- Khi gọi `useLogout()` hoặc nhận `401` từ API riêng tư:
  1. Tăng `sessionEpoch` ngay lập tức (mọi response đến muộn từ request in-flight của phiên cũ tự động bị loại bỏ vì lệch `sessionEpoch` và bị abort).
  2. Gọi `await qc.cancelQueries()` để hủy toàn bộ in-flight TanStack Query requests bằng `AbortSignal`.
  3. Đóng toàn bộ kết nối SSE riêng tư (nếu có ở W2/W3) và xóa sạch khóa `fudii_draft_recovery:*` trong `sessionStorage`.
  4. Gọi `qc.clear()` (xóa sạch 100% cache `["me"]`, `["portal"]`, `["accounts"]`, `["admin-content"]`, v.v.) sau đó mới điều hướng về `/dang-nhap`.
  5. Phát `{ type: "AUTH_CHANGED", reason: "logout" }` qua `BroadcastChannel("fudii-auth")` để tất cả các tab khác của cùng ứng dụng lập tức xóa cache & chuyển về trang đăng nhập.

---

## 6. Security, Performance Budget & AI UI Architecture

### 6.1 Review Bảo mật Frontend

| Mối đe dọa | Hiện trạng & Rủi ro | Kiểm soát bắt buộc (B1a / B1b + phối hợp A/C) |
|---|---|---|
| **Auth / Session / Cookie** | Cookie `fudii_session` HttpOnly/SameSite=Lax, không token trong `localStorage`/URL. | Giữ nguyên; sửa `useLogout` xóa sạch cache + hủy in-flight + đồng bộ đa tab (§5.6). |
| **CSRF** | `apiFetch` gắn `x-fudii-csrf: 1` cho request ghi; backend cần siết kiểm `Origin` chặt cho lệnh ghi Admin (A §8.9). | Không bật CORS; mọi lệnh ghi Admin mới gửi đủ `x-fudii-csrf: 1` + `Idempotency-Key`. |
| **XSS & Stored Content** | `JsonLd.tsx` escape `<` → `\u003c`; `ArticlePage` render `Block` tuple. Chưa có sanitizer cho AI Markdown (W3). | **Cấm tuyệt đối `dangerouslySetInnerHTML`** cho mọi dữ liệu người dùng/CMS/AI; chỉ render block tuple đã validate Zod; AI Markdown (B3) render bằng AST React (không `rehype-raw`). |
| **Content-Security-Policy (CSP)** | **Chưa cấu hình CSP** trong `next.config.ts` hoặc `nginx.conf` (P1). | Phối hợp Agent C bật CSP ở B1b: `default-src 'self'; script-src 'self' 'nonce-<per-request>'` (hoặc hash tương thích Next.js 16.5), `style-src 'self' 'unsafe-inline'` (cho Tailwind/style prop `--segment`), `img-src 'self' https://images.unsplash.com` (bỏ Unsplash sau khi tự host ở B2), `font-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'` (`'none'` cho Admin/Creator). |
| **URL Validation & Open Redirect** | `B2BLogin` dùng `?next=`; `purchase_url` đã lọc `COMMERCE_HOSTS` ở backend. | Chuẩn hóa kiểm tra `?next=` phía client chỉ chấp nhận đường dẫn tương đối bắt đầu bằng `/` và không bắt đầu bằng `//` (chống open redirect); mọi link ngoài kiểm scheme `https:` và gắn `rel="noopener noreferrer"`. |
| **PII Leakage & Private Data** | Đã kiểm live 0 trường giá/PII trong HTML/RSC/JSON-LD/WebMCP; cần rà soát log lỗi. | Không đưa email, SĐT, MST, token, note vào URL query, telemetry, console production hay thông điệp lỗi công khai. |
| **Dependency Security** | pnpm 12.26.0 chặn script cài đặt chưa duyệt (`esbuild`, `vue-demi` được duyệt; chặn `puppeteer` tải Chromium), ghim phiên bản trong `pnpm-lock.yaml`. | Giữ nguyên chính sách; mọi thư viện mới ở W1–W3 phải đi qua PR lockfile riêng, kiểm license & audit CVE (phối hợp C). |

### 6.2 Kiến trúc AI UI (Bizzy Chat & Admin AI SEO Growth — W3)

- **Nguyên tắc bất biến (theo `AI.md` §10 & `SECURITY.md` §4):** không bao giờ gọi Gemini API trực tiếp từ trình duyệt; không lưu API key ở frontend; không render raw HTML từ model; không để AI tự gửi lead/tự duyệt/tự xuất bản.
- **Giao thức Streaming (`CONTRACTS.md` §5):**
  - Client gọi `POST /api/v1/ai/conversations/{id}/messages` (kèm `Idempotency-Key`) → nhận `202 {run_id}` → mở stream `GET /api/v1/ai/runs/{run_id}/events` (qua `fetch` streaming có cookie same-origin & `AbortController`, không token trên URL).
  - Xử lý đầy đủ 8 loại event: `run.started`, `tool.started` / `tool.completed` (hiển thị step chip an toàn tiếng Việt, không lộ hidden prompt/reasoning), `message.delta` (ghép nối theo `sequence` tăng dần chống lặp chữ khi reconnect), `artifact.ready` (validate bằng **Zod schema** trước khi render thẻ sản phẩm/bảng chi phí/bản nháp SEO/patch Canvas — nếu sai schema rơi về fallback text an toàn), `run.completed`, `run.failed` (hiện lỗi rõ + nút thử lại), `run.cancelled`.
  - **Cancellation:** nút **"Dừng trả lời"** gọi đồng thời `abortController.abort()` và `POST /api/v1/ai/runs/{run_id}/cancel` để giải phóng tài nguyên backend/Gemini.
  - **Human-in-the-Loop Confirmation:** mọi đề xuất có tác động ngoài (gửi RFQ, áp dụng patch lên Canvas, chuyển bản nháp SEO sang màn hình biên tập) bắt buộc mở `ConfirmDialog` hiển thị chính xác nội dung/version/mục tiêu để người dùng bấm xác nhận thủ công.
  - **Disabled State (503):** khi chưa cấu hình Gemini provider hoặc hết ngân sách, hiển thị trạng thái *"Trợ lý AI hiện chưa được kích hoạt"* rõ ràng — tuyệt đối không giả lập câu trả lời.

### 6.3 Performance Budget định lượng cho cả 3 Web (Tách rõ Lab vs Production)

| Chỉ số | `apps/web-b2b` (Public SSR) | `apps/web-admin` (Vite SPA) | `apps/web-creator` (Vite SPA) | Phân loại đo |
|---|---|---|---|---|
| **JS Bundle (Initial / Route)** | Chunk chính ≤ `180 kB` gzip; WebMCP lazy-load `0 kB` trên trình duyệt thường (`~18 kB` + Zod khi hỗ trợ) | Entry chunk **< `350 kB` raw** (≤ `120 kB` gzip), **0 chunk > 500 kB** (xóa cảnh báo Vite hiện tại `526,47 kB`) | Entry chunk **< `300 kB` raw** (≤ `105 kB` gzip), **0 chunk > 500 kB** (xóa cảnh báo Vite hiện tại `515,51 kB`) | **Build CI (bắt buộc)** |
| **Ảnh & Media** | LCP image ≤ `150 kB` (AVIF/WebP), đúng **1 ảnh `priority`** trên fold (trừ lưới đầu `/san-pham` tối đa 4 thumbnail nhỏ); mọi ảnh dưới fold `loading="lazy"` | Thumbnail ≤ `30 kB` lazy | Thumbnail ≤ `30 kB` lazy | **Code review & Lighthouse** |
| **Font** | Đúng **1 họ** `Be Vietnam Pro` (`display: swap`, 2–3 weights, subset `vietnamese`+`latin`), tổng font ≤ `90 kB` | Offline system/local font, `0` request ngoài | Offline system/local font, `0` request ngoài | **Build & Network audit** |
| **SSR TTFB (với `no-store` primary)** | Lab mục tiêu ≤ `400 ms` p95 (đo thực tế trên Docker local/CI sau B1a) | Static HTML từ NGINX ≤ `50 ms` | Static HTML từ NGINX ≤ `50 ms` | **Lab (cảnh báo)** |
| **Lighthouse CI (Lab — mobile giả lập)** | **Bắt buộc:** `SEO ≥ 95`, `A11y ≥ 95`, `CLS ≤ 0.1` · **Cảnh báo:** `Perf ≥ 90`, `BP ≥ 90`, `LCP ≤ 2500 ms`, `TBT ≤ 200 ms` | N/A (nội bộ `noindex`) | N/A (nội bộ `noindex`) | **CI Gate (`lighthouserc.cjs`)** |
| **Core Web Vitals Production (CrUX p75)** | Mục tiêu sau deploy: `LCP ≤ 2.5s`, `INP ≤ 200ms`, `CLS ≤ 0.1` | — | — | **Production ONLY (hiện Pending/NOT RUN — không dùng số lab thay cho CrUX)** |

### 6.4 Kế hoạch xử lý Bottleneck & Hiệu năng Landing 16 Section

1. **Xóa toàn bộ query waterfall:** chuyển `danh-muc/[slug]`, `ecatalogue/[slug]`, `giai-phap/[segment]` sang `Promise.all`; bọc `getProduct`/`getCategory`/`getArticle`/`getRecipe`/`getEcatalogue`/`getSolution` trong `React.cache()` để `generateMetadata()` và `Page()` chỉ gọi API **1 lần duy nhất** mỗi request (giảm 50% số lượng HTTP call nội bộ trong chế độ `no-store`!).
2. **Sửa lỗi preload dưới fold (nguyên nhân LCP 2,85s ở `/san-pham/[slug]`):** thêm prop `prioritizeFirst?: number` vào `ProductGrid` (mặc định `0` cho khối *"Cùng danh mục"* dưới fold; chỉ đặt `4` trên `/san-pham` và `/danh-muc/[slug]`).
3. **Tối ưu Landing 16 section (B1a):**
   - Tải song song toàn bộ dữ liệu trang chủ trong **1 `Promise.all` duy nhất** ở server; tách phần dưới fold (từ section #7–#16) vào `<Suspense fallback={<SectionSkeleton />}>` để trình duyệt nhận HTML above-the-fold (Hero + USP + Chọn mô hình) cực nhanh.
   - Áp dụng `content-visibility: auto` kết hợp `contain-intrinsic-size` (chiều cao ước lượng khớp skeleton để `CLS = 0`) cho các section dưới fold (thương hiệu, 13 danh mục, 4 eCatalogue, kiến thức, FAQ).
   - Giới hạn JS client ở trang chủ chỉ cho 4 đảo tương tác nhỏ (`HeaderMegaMenu`, `HeroCarousel`, `BusinessModelPicker`, `FaqAccordion`); không nhúng toàn bộ 130 SP vào client bundle.
4. **Code-splitting cho Admin & Creator (B1b):** chuyển toàn bộ route trong `apps/web-admin/src/main.tsx` và `apps/web-creator/src/main.tsx` sang `React.lazy()` + `<Suspense>` (tách riêng `ContentEditorPage` + `RevisionPreviewDrawer` + Zod schema để bundle khởi động < 300 kB).

### 6.5 Tiêu chí định lượng Responsive, Accessibility & Keyboard/Focus

- **Responsive (4 viewport chuẩn `390`, `768`, `1280`, `1440 px`):** 0 lỗi tràn ngang (`scrollWidth <= innerWidth`), bảng dữ liệu bọc `overflow-x-auto`, tiêu đề dài dùng `break-words`, thanh điều hướng đáy mobile có `pb-[env(safe-area-inset-bottom)]` và phần nội dung chính chừa đủ padding dưới không bị che.
- **Accessibility (WCAG 2.2 AA & Lighthouse A11y ≥ 95 — mục tiêu kéo lại `100/100` từ mức `96/100` hiện tại):**
  - Tương phản chữ thường ≥ `4.5:1`, chữ lớn/icon UI ≥ `3:1` (đặc biệt kiểm tra nút/badge nền vàng `#F7A800` dùng chữ `#0B1B33`, và kiểm tra lại nguyên nhân A11y giảm 100→96 ở `SiteHeader`/mobile bottom nav).
  - Vùng chạm tương tác ≥ `44×44 px` trên mobile và ≥ `24×24 px` trên desktop.
  - Mọi Modal/Drawer/Mega Menu dùng primitive Radix (`@fudii/ui/dialog`, `sheet`, `dropdown-menu`): có **focus trap**, đóng bằng `Escape` hoặc bấm backdrop, và **trả focus về nút kích hoạt** khi đóng.
  - Mọi phần tử trạng thái lỗi dùng `role="alert"`, trạng thái cập nhật dùng `role="status"` / `aria-live="polite"`, input lỗi có `aria-invalid="true"` + `aria-describedby`.
  - Tôn trọng `@media (prefers-reduced-motion: reduce)`: tắt tự động trượt carousel, tắt các `@keyframes` trang trí.

---

## 7. Testing Matrix, Roadmap B1–B4, Sổ Quyết định ADR & Handoff

### 7.1 Baseline Thực tế (tái sử dụng kết quả đo trên `363cb9c`) & Kế hoạch xử lý `format:check` FAIL

*Không chạy lại audit thừa; ghi nhận đầy đủ bằng chứng thật đã đo trên `363cb9c` (Windows 11, Node `v22.20.0`, pnpm `12.26.0`, server cô lập `127.0.0.1:3014` → API `127.0.0.1:18000`):*

| Hạng mục baseline (`363cb9c`) | Kết quả | Bằng chứng tóm tắt |
|---|---|---|
| `pnpm run lint` / `pnpm run typecheck` | **PASS** | Exit 0 trên 3 web + 3 shared package |
| `pnpm run test` | **PASS (13/13)** | `@fudii/api-client` 3/3; `@fudii/web-b2b` 10/10 (`food-cost` 3/3 + `webmcp` 7/7) |
| `pnpm run build` | **PASS** | `web-b2b` (19 Dynamic + 3 Static); `web-admin` `526,47 kB` (warn >500 kB); `web-creator` `515,51 kB` (warn >500 kB) |
| `pnpm exec prettier --check docs/audits/B-ui-seo.md` | **PASS** | File B0 chuẩn Prettier |
| `pnpm run format:check` (toàn repo trên Windows) | **FAIL (có sẵn)** | 105 file cũ lệch line ending CRLF vs LF (`b2b/.prettierrc.json` mặc định `lf`, `.gitattributes` dùng `* text=auto`) |
| Live SSR / SEO / No-Price / 308 / 404 / Sitemap | **PASS** | 16/16 public routes HTTP 200, 1 `<h1>`, 0 `offers`/giá, `.html` → 308, slug sai → 404, `X-Robots-Tag` private, `/sitemap.xml` 189 URL |
| Lighthouse CI (`pnpm run seo:lhci`, 7 URL × 3 runs = 21 lượt) | **PASS (exit 0)** | **SEO `100`**, **BP `100`**, **A11y `96`** (≥ 95), **CLS `0`** (≤ 0,1) cả 7/7 trang; warn LCP `2,69–2,95 s` (4 trang ảnh lớn) & TBT lab Windows (`/` `1309 ms`, `/san-pham/[slug]` `317 ms`) |
| `fcdf.mjs precheck` & `scan-secrets` | **PASS** | 0 xung đột với `origin/main`, 0 secret |
| Unlighthouse re-run / WebMCP Inspector / WebMCP Evals / Claude SEO / Playwright E2E / CrUX / AI Search 50 câu | **NOT RUN** | Thiếu Chrome WebMCP/Inspector, API key/budget eval, plugin Claude SEO, API publish/SSE W1, và chưa deploy production |

**Kế hoạch xử lý dứt điểm `pnpm run format:check` FAIL trên Windows (không tự sửa trong W0):**
- *Nguyên nhân gốc:* `.gitattributes` hiện chỉ ép `eol=lf` cho `*.sh`, `*.mjs`, `*.yml`, còn các file `*.ts`, `*.tsx`, `*.json`, `*.css`, `*.md` dùng `* text=auto` → Git trên Windows checkout CRLF trong khi Prettier 3.10.2 kiểm tra `endOfLine: "lf"`.
- *Giải pháp (1 PR cấu hình nhỏ riêng biệt do người giữ file gốc/C thực hiện trước hoặc đầu W1):* thêm rule `*.{ts,tsx,js,jsx,cjs,json,css,md} text eol=lf` vào `.gitattributes` + chạy `git add --renormalize .` 1 lần duy nhất, giữ nguyên CI Ubuntu `pnpm run format:check` làm cổng chặn bắt buộc.

### 7.2 Test Matrix toàn diện (13 lớp kiểm thử cho cả 3 Web & Failure Recovery)

*Tất cả test W1 trở đi hiện ở trạng thái **`NOT RUN`** (chưa triển khai trong W0); các mã `R3`, `V1`, `S2`, `E2` khớp trực tiếp ma trận cổng kiểm thử trong `A-data-api.md` (`9fdd8b2` §12.2).*

| # | Lớp kiểm thử | Công cụ & Chủ sở hữu | Phạm vi & Ca kiểm thử bắt buộc | Gắn cổng A/B/C |
|---|---|---|---|---|
| 1 | **Unit Tests** | Vitest (**B**) | `food-cost.ts`, `metadata.ts`, `structured-data.ts`, `cache-tags.ts`, `revalidate` HMAC/timestamp/nonce/allowlist logic, SSE client reducer/dedup/buffer/backoff, URL validator (`?next=`, external links). | B1a / B1b |
| 2 | **Component Tests** | Vitest + Testing Library (**B**, dùng `__fixtures__/` test-only) | `ProductCard` (0 giá), `HeroSection` (đúng 1 `<h1>`), `SiteHeader` (keyboard mega menu/drawer), `FoodCostCalculator`, `RegisterForm`, `BusinessDashboard` (11 config), `ContentEditorPage` (409/422 mapping, dirty guard), `RevisionPreviewDrawer`. | B1a / B1b |
| 3 | **Contract & Compatibility Tests** | Vitest + JSON Schema Draft 2020-12 (**A + B**) | Validate 100% fixture A §8.4 (`Revision`, `PublishResult`, `AdminSummary`) & §8.6 (`envelope`, `public` 4 trường, `revalidate`); test mixed-version (`version?: number`, `seo?: Seo`); từ chối field cấm (`price`, `extra`). | **`V1`** |
| 4 | **Playwright E2E — Public & Auth** | Playwright (**B**, Docker stack thật PG+Redis+API+3 Web) | Lọc/tìm kiếm/phân trang `/san-pham`, chi tiết 0 giá, 404 slug sai, 308 `.html`, đăng ký → Admin duyệt → đăng nhập vào đúng `/tai-khoan` / `web-admin` / `web-creator`, `pending` bị chặn. | B1a / **`V1`** |
| 5 | **Playwright E2E — Admin → Backend → Worker → B2B (2 Tab)** | Playwright (**A + B + C**, stack thật) | Admin tạo draft (B2B không thấy) → sửa → submit → Admin khác approve → publish → **cả tab B2B đang mở & tab B2B mới mở đều cập nhật không reload**; unpublish (và unpublish `category` cha) → ẩn tức thì cả sản phẩm con & trả 404/mất khỏi sitemap; republish; restore baseline → draft → duyệt → publish. | **`R3`**, **`E2`** |
| 6 | **Failure Recovery & Multi-Instance** | Playwright + Chaos inject (**A + B + C**) | (a) Mất mạng trên tab B2B → phục hồi + resync khi online/focus; (b) **Tắt Redis / tắt `POST /api/revalidate`** → unpublish vẫn fail-closed trả 404 trên GET mới & tab đang mở (không serve stale); (c) 2 replica API + 2 replica Web B2B + 2 tab; (d) Vượt 20 tag → dùng `public:all`; (e) Đổi tài khoản / logout khi đang có request in-flight → abort + xóa sạch cache + đồng bộ tab khác; (f) 2 Admin sửa đồng thời → `409 hash_mismatch` / `stale_version` không ghi đè form đang soạn. | **`E2`**, **`S2`** |
| 7 | **Visual Regression** | Playwright `toHaveScreenshot` (**B**) | 4 viewport (`390/768/1280/1440 px`) × các màn hình & trạng thái §1.5, ngưỡng diff ≤ `0,5%`. | B1a / B1b |
| 8 | **Functional Parity** | Playwright + Checklist (**B**) | Đối chiếu 100% tính năng hợp lệ của 3 HTML prototype + bảng Intentional Deviations. | B1a / B1b |
| 9 | **Accessibility** | `@axe-core/playwright` + Keyboard E2E + LHCI (**B**) | 0 lỗi critical/serious axe-core; A11y ≥ 95 (mục tiêu 100); focus trap + `Escape` + return focus trên modal/drawer/mega menu; `prefers-reduced-motion`. | B1a / B1b |
| 10 | **Responsive** | Playwright (**B**) | `scrollWidth <= innerWidth` trên 100% route chính ở 390/768/1280/1440 px của cả 3 web. | B1a / B1b |
| 11 | **Technical SEO Crawl** | `seo:lhci`, `seo:unlighthouse`, Sitemap crawler (**B**) | 100% sitemap HTTP 200, 1 H1, unique title/desc, canonical chuẩn, JSON-LD 0 lỗi & 0 `offers`/giá, 0 link hỏng, 0 slug ẩn. | **`V1`** |
| 12 | **WebMCP** | Vitest + Unsupported Browser + Inspector + Evals (**B**) | 11/11 unit pass; Chrome thường 0 chunk tool & 0 console error; Inspector & 14 Evals chạy khi đủ môi trường/key. | **`V1`** |
| 13 | **Security & AI UI Safety** | Vitest + Playwright (**A + B + C**) | XSS payload trong CMS/JSON-LD/AI Markdown không thực thi; `?next=//evil.com` bị chặn; `POST /api/revalidate` từ chối sai HMAC (`401`), lệch >300s (`401`), replay nonce (`409`), tag lạ (`400`), schema sai (`422`), thiếu secret/Redis lỗi (`503`); AI tool unauthorized/cancel/503 disabled state (W3). | **`S2`** |

### 7.3 Roadmap Chi tiết B1–B4 (Scope, Dependencies, File Allowlist & Tiêu chí Nghiệm thu)

Thứ tự triển khai nghiêm ngặt: **W0 Gate** → **B1a** (song song A1a/C1a) → **B1b** (sau A1a + C1a + A1b) → **B2** (sau A2) → **B3** (sau A3 + C3) → **B4** (sau A4 + C4).

| Issue đề xuất | Phạm vi chính | Dependencies bắt buộc | File Allowlist của Agent B | Tiêu chí nghiệm thu định lượng |
|---|---|---|---|---|
| **B1a** — Landing FOOD2BIZ v17, Semantic Tokens & Catalog SSR | Thống nhất token ADR-09 (`globals.css` + `[data-theme="os"]`), bỏ 100% hex hardcode; dựng lại `/` 16 section v17 (1 `<h1>`, 0 giá, 0 giỏ hàng); nâng cấp 14 route công khai, `CatalogFilters`, `ProductCard` `pcx`, `prioritizeFirst`, `React.cache()`, `Promise.all`, `loading.tsx`/`error.tsx`, `<Suspense>`; sửa copy `"giá sỉ"` & bổ sung 3 WebMCP tool cho `/ecatalogue/[slug]`; unit/component tests + test-only fixtures. | W0 merge + chốt **ADR-09, ADR-02, ADR-01, Q4** (quyền ảnh `assets/pt`, `assets/img`). **Độc lập** với A1b/C1a (dùng API `0.2.0` hiện có). | `b2b/packages/ui/src/**`, `b2b/apps/web-b2b/next.config.ts` (chỉ `images.formats`), `b2b/apps/web-b2b/src/app/(public)/**`, `src/app/layout.tsx`, `src/components/**`, `src/features/{landing,catalog}/**`, `src/lib/webmcp/tools.ts`, `b2b/tests/webmcp/eval-scenarios.json`, `b2b/apps/web-b2b/public/images/{categories,landing}/**` (ảnh đã duyệt Q4), `b2b/apps/web-b2b/src/__fixtures__/**`, `**/*.test.ts(x)`. | 100% URL/308/404/canonical/JSON-LD/11 WebMCP bảo toàn; 0 giá/0 `offers`/0 ảnh siêu thị ngoài; `lint`/`typecheck`/`test`/`build` PASS; `seo:lhci` SEO ≥ 95, A11y ≥ 95 (mục tiêu 100), CLS ≤ 0,1; 4 viewport `scrollWidth <= innerWidth`; Visual Regression & Functional Parity PASS. |
| **B1b** — Admin CMS 12 Ops, SSE Client, Signed `/api/revalidate` & Fail-Closed E2E | Xây 5 màn hình CMS trên `web-admin` theo 12 operation A1a (draft/submit/review/publish/unpublish/republish/restore/preview `no-store`/history cursor + xử lý 409/422/dirty guard/crash recovery); xây `POST /api/revalidate` (HMAC 3 header + Redis nonce + `revalidateTag(tag, { expire: 0 })`); chuyển đường đọc thu hồi sang `no-store` + `Cache-Control: private, no-store`; xây Public SSE client (multi-tab `BroadcastChannel`, resync, fallback 30s); sửa `useLogout` xóa sạch cache + abort in-flight; code-split `web-admin` & `web-creator` < 500 kB; sửa `OverviewPage`/`IntegrationsPage` thiếu error/loading. | **A1a** (API + `@fudii/api-client`), **C1a** (NGINX + relay + Redis + `REVALIDATE_SECRET`), **A1b** (SSE + revalidate sender), chốt **Q1, Q10, Q11, Q12, Q15, Q16**. | `b2b/apps/web-b2b/src/app/api/revalidate/route.ts`, `b2b/apps/web-b2b/src/lib/{cache-tags.ts,site.ts,realtime/**}`, `b2b/apps/web-b2b/src/app/(public)/**`, `sitemap.ts`, `llms.txt/route.ts`, `b2b/packages/auth-client/src/index.tsx`, `b2b/apps/web-admin/src/**`, `b2b/apps/web-creator/src/**`, Playwright E2E test dir của B. | Toàn bộ cổng **`R3`, `V1`, `S2`, `E2`** PASS trên Docker stack thật (PG+Redis+Worker+2 API+2 Web+2 tab); Admin/Creator chunk < 500 kB; unpublish fail-closed cả khi tắt Redis/revalidate; logout xóa sạch cache đa tab; 0 lỗi axe-core critical/serious. |
| **B2** — Lead/RFQ (9 Nhu cầu), Phương án nhập hàng, Calculator Server & Partner/Creator mở rộng | 1 template `/nhu-cau/[loai]` cho 9 nhu cầu + `/phuong-an` (không checkout) có checkbox consent; nối `POST /solutions/food-cost` server exact decimal; màn hình CRM Leads ở Admin; trang `/ban-tin`, `/doi-tac`, `/gioi-thieu`, `/chinh-sach`, `/du-lieu-ca-nhan` từ CMS; mở rộng Creator (`/ho-so`, `/khach-tiem-nang` được phân công) & tab Phương án/Chứng từ trên `BusinessDashboard`; chuyển ảnh công thức/bài viết khỏi Unsplash sang CDN nội bộ. | **A2** (RFQ, Plans, Food Cost, Leads APIs) + chốt **Q4, Q6, Q7, Q13**. | `b2b/apps/web-b2b/src/**`, `b2b/apps/web-admin/src/**`, `b2b/apps/web-creator/src/**`, `b2b/packages/ui/src/**`. | Form consent & validation đầy đủ; không hứa chiết khấu/công nợ; 0 checkout; Creator chỉ thấy lead được phân công (negative IDOR test PASS); ảnh không còn hotlink Unsplash. |
| **B3** — AI UI: Bizzy Streaming & Admin AI SEO Growth | Xây `BizzyStreamShell` + `AiArtifactRenderer` (Zod-validated cards, safe Markdown 0 raw HTML, cancel, reconnect theo `sequence`, human-in-the-loop confirm, `503` disabled state) trên Web B2B (`/tro-ly-ai` + nâng cấp section `b19`/`ch10`) & Partner AI trên Creator; màn hình chạy/xem nguồn/duyệt AI SEO Growth (`SEO-01..07`) trên Admin `/website-seo`. | **A3** (AI runs/messages/SEO persistence) + **C3** (Gemini adapter + graphs + 1 Bizzy & 1 SEO live eval PASS). | `b2b/apps/web-b2b/src/features/ai/**`, `b2b/apps/web-admin/src/routes/SeoRunsPage.tsx` (và liên quan), `b2b/apps/web-creator/src/routes/AiAssistantPage.tsx`, `b2b/packages/ui/src/**`. | Không gọi LLM/không key trên browser; XSS Markdown test PASS; cancel & reconnect không lặp chữ; 0 hành động ghi không qua confirm; 503 disabled state rõ ràng khi chưa có provider. |
| **B4** — 9 Canvas Studio & Dashboard BI/Metrics thật | Xây `CanvasWorkspaceShell` tái sử dụng cho 9 Canvas (`CAN-01..09`, undo/version/compare/copilot patch + confirm); thay `EmptyState` trên 11 `BusinessDashboard` bằng KPI & 3 biểu đồ SVG (`lineChart`/`barH`/`barV`) đọc từ BI API thật; màn hình mở rộng Admin/Creator theo phạm vi được duyệt. | **A4** (Canvas deterministic/BI APIs) + **C4** (Haravan/Social connectors nếu duyệt) + chốt **ADR-03, ADR-07, ADR-10**. | `b2b/apps/web-b2b/src/features/{canvas,dashboards}/**`, `b2b/apps/web-admin/src/**`, `b2b/apps/web-creator/src/**`. | 0 số liệu/biểu đồ ngẫu nhiên; mọi phép tính/geometry từ backend deterministic; version conflict & undo trên Canvas PASS; kiểm cô lập dữ liệu tenant/org. |

### 7.4 Sổ Quyết định Nghiệp vụ / ADR & Ngoại lệ (`BLOCKED / TBD`) — Bảng Tổng hợp Duy nhất

| ID | Trạng thái | Quyết định cần chủ dự án chốt | Phương án đề xuất an toàn của Agent B | Ảnh hưởng nếu chưa chốt |
|---|---|---|---|---|
| **ADR-09** | **BLOCKED (B1a)** | Thống nhất Design Token: dùng bộ **FOOD2BIZ v17 Feedback 8.12** (`#0A35A6` / `#F7A800` / `#FAF8F5` / `Be Vietnam Pro`) cho Web B2B + `[data-theme="os"]` cho Admin/Creator, hay áp 1 màu chung cả 3 web? | Bộ v17 cho Web B2B + `[data-theme="os"]` cho Admin/Creator trong `packages/ui/globals.css`, xóa 100% hex hardcode (§2.2). | Chặn dựng lại giao diện B1a. |
| **ADR-02 / Q2** | **BLOCKED (B1a)** | Xử lý mục `dl20` *"Giá tốt tuần này"* trên trang chủ v17 và câu chữ *"giá sỉ"* sót lại. | Đổi `dl20` thành *"Sản phẩm nổi bật (không giá)"*; xóa sạch mọi chữ hứa giá sỉ/khuyến mãi giả. | Chặn công bố section `dl20` ở B1a. |
| **ADR-01** | **BLOCKED (B1a)** | Tên thương hiệu hiển thị công khai: `FOOD2BIZ` hay `FUDII` (`SITE_NAME`)? URL giới thiệu chính thức (`/ve-food2biz` hay `/gioi-thieu`)? | Giữ tên package repo `@fudii/*`, dùng `SITE_NAME` cho nhãn hiển thị và 308 các URL cũ về 1 URL chính. | Chặn chốt branding header/footer/title ở B1a. |
| **Q4 / Bản quyền ảnh** | **BLOCKED (B1a/Prod)** | Xác nhận quyền công bố công khai cho 116 ảnh SP (`assets/pc`), 13 ảnh danh mục (`assets/pt`), banner/bìa (`assets/img`), và nguồn tin `ban-tin/*`. | **Chặn tuyệt đối 9 ảnh chuỗi siêu thị ngoài & `deal-poster.webp`**; chỉ đưa lên production ảnh có trong manifest được duyệt. | Chặn trích ảnh `assets/pt`, `assets/img` và chặn go-live production. |
| **Q1 (ADR-04)** | **BLOCKED (B1b)** | Phân tách người soạn & người duyệt (`staff` soạn, `admin` khác duyệt/publish; cấm tự duyệt). | Khớp A §8.9: UI tự disable nút duyệt/publish nếu actor trùng người soạn/sửa/nộp, backend kiểm lại. | Chặn bật nút duyệt/publish ở B1b. |
| **Q10 / Q11 / Q12** | **BLOCKED (B1b)** | Chính sách fail-closed `no-store` khi thu hồi (Q10), gỡ cha ẩn con + danh sách con khi bật lại (Q11), và media/hub/company thu hồi (Q12). | Khớp A `9fdd8b2` §8.1 & §8.7: `no-store` primary cho đường thu hồi, không stale-if-error, hiện cảnh báo `effective_visible` & danh sách con khi bật lại danh mục. | Chặn triển khai cơ chế cache & unpublish ở B1b. |
| **Q15 / Q16** | **BLOCKED (B1b)** | Phê duyệt diff OpenAPI `0.3.0` (12 operations + HMAC 3 header) và quản trị secret/host/CSP/quota bởi C. | Đồng bộ 100% theo A `9fdd8b2` §8 & C0. | Chặn mở nhánh A1/B1b/C1. |
| **Q3 / Q5** | **TBD (W1/W4)** | Mở 46 link `dongthangco.com` vào `COMMERCE_HOSTS` (Q3) và hỗ trợ nhiều nhà cung cấp cho 1 sản phẩm (Q5). | Giữ ẩn `dongthangco.com` & 1 SP–1 link ở W1 theo backend; UI chỉ render `purchase_url` backend trả. | Chưa hiển thị nút mua cho 46 SP Đồng Thắng. |
| **Q6 / Q7 / Q13** | **TBD (W2)** | Quy định gửi RFQ ẩn danh + consent (Q6), retention/xóa PII (Q7), tài khoản đa doanh nghiệp/chuyển owner (Q13). | Hoãn toàn bộ sang W2 (`B2`). | Không ảnh hưởng W1. |
| **AI Crawlers (ADR-06)** | **TBD (Trước deploy)** | Đặt `AI_TRAINING_CRAWLERS=allow` hay `disallow` trong `robots.ts`? | Giữ mặc định `allow` theo cấu hình hiện hữu cho tới khi doanh nghiệp quyết định. | Không chặn W1 dev/staging. |
| **Vị trí `chuyen-gia-khu-vuc`** | **TBD (W2)** | Giữ `chuyen-gia-khu-vuc` trong `/tai-khoan` Web B2B hay chuyển sang `apps/web-creator`? | Giữ trong 11 loại hình Web B2B ở W1 như hiện tại để không phá vỡ auth/routing. | Chốt trước khi mở B2 Partner CRM. |
| **36 mục `"sắp có"` Admin / 13 mục Creator** | **TBD (B1b)** | Gom gọn vào nhóm thu gọn *"Lộ trình mở rộng"* (`aria-disabled`) hay ẩn hẳn cho tới khi có API thật? | Gom vào nhóm thu gọn không phải link/nút bấm chết (§2.3). | Tránh hiểu nhầm tính năng chết cho người dùng nội bộ. |

### 7.5 Sổ Vấn đề Phát hiện ngoài Checklist (Proactive Findings) & Mức độ Ưu tiên

| Mã | Mức độ | Vấn đề & Bằng chứng thực tế | Giải pháp thiết kế trong B0 | Wave xử lý |
|---|---|---|---|---|
| **P0-1** | **P0** | `PUBLIC_CACHE` (`site.ts:11`) cache 300s không có tag → không thể fail-closed khi unpublish hoặc khi Redis/revalidate lỗi. | Chuyển đường dữ liệu thu hồi sang `no-store` + `Cache-Control: private, no-store` + `React.cache()`; handler `/api/revalidate` gọi `revalidateTag(tag, { expire: 0 })` (§5.5). | **B1b** |
| **P0-2** | **P0** | `useLogout()` (`packages/auth-client/src/index.tsx:84-90`) chỉ xóa `["me"]`, bỏ sót cache `["portal"]`/`["accounts"]`, không hủy in-flight requests và không đồng bộ đa tab. | `sessionEpoch` + `qc.cancelQueries()` + `qc.clear()` + xóa `sessionStorage` + đóng SSE + `BroadcastChannel("fudii-auth")` (§5.6). | **B1b** |
| **P0-3** | **P0** | Prototype `FOOD2BIZ v17` `index.html` có **0 `<h1>`**, lộ giá ở `dl20`/`m19`, hứa giỏ hàng ở `bn17`/`e19`/`f19`; code hiện tại còn `"giá sỉ"` ở `san-pham/page.tsx:24`, `danh-muc/[slug]/page.tsx:17`, `tools.ts:86`, `eval-scenarios.json:87`. | Bắt buộc 1 `<h1>`, bỏ hoàn toàn giá/giỏ hàng, sửa sạch 4 chỗ copy còn sót (§1.2A, §4.1–4.2). | **B1a** |
| **P0-4** | **P0** | VFS `assets/img/` chứa **9 ảnh chuỗi siêu thị bên thứ ba** (`aeon`, `coopmart`, `emart`, `go`, `lotte`, `mega`) và `deal-poster.webp` khuyến mãi giá. | Cấm tuyệt đối đưa lên production; lập manifest bản quyền theo Q4 (§2.4). | **B1a** |
| **P0-5** | **P0** | 3 bộ Design Token xung đột trong repo + `HomePage`/`SiteHeader` gọi `font-serif` khi chưa tải `Playfair Display`, còn prototype nhúng font chết `Lora`. | Hợp nhất semantic token ADR-09 + `[data-theme="os"]`, dùng 1 font duy nhất `Be Vietnam Pro` (§2.2). | **B1a** |
| **P1-1** | **P1** | `ProductGrid` (`ProductCard.tsx:42`) đặt cứng `priority={i < 4}` kể cả khối *"Cùng danh mục"* dưới fold trên `/san-pham/[slug]` (góp phần đẩy LCP lên `2,85 s`). | Thêm prop `prioritizeFirst?: number` mặc định `0` (§6.4). | **B1a** |
| **P1-2** | **P1** | Query waterfall tuần tự ở `danh-muc/[slug]/page.tsx:25-26`, `ecatalogue/[slug]/page.tsx:23-24`, `giai-phap/[segment]/page.tsx:32-36` + gọi đôi API giữa `generateMetadata()` và `Page()`. | `Promise.all` + `React.cache()` dedup trong cùng request (§6.4). | **B1a** |
| **P1-3** | **P1** | `web-admin` (`526,47 kB`) và `web-creator` (`515,51 kB`) bị cảnh báo Vite > 500 kB do không code-split theo route. | `React.lazy()` theo route đưa entry chunk < 350 kB (§6.3–6.4). | **B1b** |
| **P1-4** | **P1** | Thiếu `loading.tsx`/`error.tsx` ở `web-b2b`; thiếu trạng thái `isError`/`isPending` ở `web-admin/OverviewPage.tsx` và `IntegrationsPage.tsx`; thiếu CSP header; thiếu 3 WebMCP catalog tool trên `/ecatalogue/[slug]`. | Bổ sung đủ Error/Loading boundary, CSP phối hợp C, và gắn `<AgentTools>` trên `/ecatalogue/[slug]` (§2.3, §4.2, §6.1). | **B1a / B1b** |
| **P1-5** | **P1** | Lighthouse A11y giảm từ `100` (05/12) xuống `96` trên cả 7 trang; `pnpm run format:check` FAIL 105 file CRLF trên Windows. | Rà lại contrast/ARIA ở `SiteHeader`/bottom nav trong B1a để đưa A11y về `100`; chuẩn hóa `.gitattributes` `eol=lf` ở 1 PR cấu hình riêng (§6.5, §7.1). | **B1a / PR cấu hình** |
| **P2-1** | **P2** | `186` URL `images.unsplash.com` hotlink trực tiếp gây tăng LCP (`2,69–2,74 s`) & rủi ro chết link; `ArticlePage` hiện link liên quan bằng `slug.replace(/-/g, " ")`. | DEFER chuyển ảnh sang object storage/CDN nội bộ sang **B2** (điều kiện: có storage/CDN & bộ ảnh được duyệt Q4); hiển thị tiêu đề thật cho liên kết bài viết ở B1a/B2. | **B1a / B2** |

### 7.6 Kiểm tra Nhất quán với A/C & Trạng thái Bàn giao

- **Đồng bộ với Agent A (`#13`, commit `9fdd8b2`):**
  - Đã đối soát 100% và không còn mâu thuẫn giữa B0 và A0 về: 12 operationId & nullable DTO, vòng đời revision/publication (`create`/`update` full snapshot/`submit`/`review`/`publish`/`unpublish`/`republish`/`restore`/`listRevisions`), `Idempotency-Key` UUID, bảng lỗi `409`/`422`/`503`, 12 tên event SSE + payload 4 trường + `resync_required`, Cache Dependency Graph (`public:all`, `public:shared`, `index-entries`, overflow > 20 tags), fail-closed `no-store` khi thu hồi, ký `POST /api/revalidate` 3 header + Redis nonce `610s`, và mã cổng kiểm thử `R3`, `V1`, `S2`, `E2`.
  - **Còn chờ A xác nhận lại:** ghi nhận B đã trả lời xong 2 mục checklist §10 trong B0; giữ trạng thái **chưa freeze** cho tới khi C review & chủ dự án chốt Q1–Q16.
- **Đồng bộ với Agent C (`#15`):**
  - **C0 chưa có trên `origin` (chưa review được tài liệu C0).** Các điểm B cần C xác nhận trong C0/C1a: (1) NGINX chặn `/api/revalidate` & `/api/internal/*` từ ngoài, tắt `proxy_buffering`/`compression` + timeout ≥ 60s cho `/api/v1/events/`; (2) biến `REVALIDATE_SECRET`, `WEB_B2B_INTERNAL_URL`, đồng bộ thời gian & key rotation; (3) Redis chung hỗ trợ `SET NX EX 610` cho nonce của `web-b2b`; (4) chính sách CSP tương thích Next.js 16.5; (5) runner CI Playwright + Docker stack thật cho cổng `R3/V1/S2/E2`; (6) PR chuẩn hóa `.gitattributes` xử lý `format:check` Windows.
- **Trạng thái B0:** **`NOT READY FOR MERGE`** — tài liệu thiết kế B0 đã hoàn thiện 100% phạm vi của Agent B (đủ chuẩn làm nguồn thiết kế chính thức cho W1–W4 mà không cần audit lại), nhưng theo tiêu chí trung thực chỉ chuyển sang `READY FOR MERGE` khi:
  1. Chủ dự án chốt các mục `BLOCKED` (ít nhất **ADR-09, ADR-02, ADR-01, Q4** cho B1a; **Q1, Q10–Q12, Q15–Q16** cho B1b).
  2. Agent A (`#13`) và Agent C (`#15`, sau khi C0 hoàn thành) xác nhận chéo không còn lệch contract/hạ tầng.
  3. Chủ dự án yêu cầu mở PR từ nhánh `#14` qua CI Linux.

*Không tự chuyển sang B1; không tự tạo PR hoặc merge.*
