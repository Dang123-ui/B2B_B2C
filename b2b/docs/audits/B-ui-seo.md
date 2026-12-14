# Báo cáo Kiến trúc Frontend, Phục dựng Prototype, SEO/GEO & WebMCP (Agent B — Issue #14 / B0-FINAL — Architecture Hardening)

- **Chủ sở hữu:** Agent B (Frontend / Realtime / SEO & WebMCP Owner)
- **Issue / Nhánh:** `#14` — `feature/14-agent-b-b0-audit-frontend-seo-geo-webmcp`
- **Base SHA:** `363cb9c` (`main` sau PR `#18` / `#12` và PR `#16` / `#9`)
- **Phiên bản Contract A0 được đối soát:** commit **`040ff78`** trên `origin/feature/13-agent-a-a0-kiem-ke-thiet-ke-database-api` (`b2b/docs/audits/A-data-api.md`, bản ghép OpenAPI 3.1 `0.3.0` gồm 42 operations = 30 gốc + 12 mới, 43 schemas — trạng thái **`PROPOSED / CHƯA FREEZE`**)
- **Trạng thái C0 (#15):** nhánh `origin/feature/15-...` chưa được push lên remote tại thời điểm rà soát (`14/12/2026`) → toàn bộ điểm phối hợp với C được đánh dấu **`PROPOSED — chờ C0`**
- **Quy ước trạng thái kiểm chứng:** **`VERIFIED`** (đã chạy/đo thật có bằng chứng) · **`AGREED`** (đã có bằng chứng đồng thuận 2 phía trong commit/tài liệu) · **`PROPOSED`** (phương án kỹ thuật đề xuất, chờ review/thực thi) · **`BLOCKED`** (chờ quyết định nghiệp vụ/ADR hoặc phụ thuộc chưa xong) · **`NOT RUN`** (chưa chạy được do thiếu môi trường/implementation W1)
- **Phạm vi W0:** chỉ chỉnh sửa tài liệu `b2b/docs/audits/B-ui-seo.md`. Không sửa code production, backend, `@fudii/api-client`, migration, Docker/NGINX/CI, lockfile hay nhánh A/C.
- **Phân tách Gate bàn giao (chi tiết §7.6):**
  - **Documentation Merge Gate (W0 — tài liệu B0):** **`READY FOR OWNER REVIEW`** *(tài liệu đã hoàn thiện, tự kiểm 0 lỗi, không còn mâu thuẫn nội bộ; chưa merge vì tuân thủ nguyên tắc không tự tạo PR/merge và chờ A/C xác nhận chéo trên `040ff78`/C0).*
  - **Implementation Gate (W1a / W1b):** **`BLOCKED`** *(B1a chờ ADR-09, ADR-02/Q2, ADR-01, Q4; B1b chờ A0/C0 chốt contract & Q1, Q10–Q12, Q15–Q16).*

---

## Tóm tắt điều hành (Architecture Hardening)

1. **Phục dựng 100% 3 HTML prototype — phân biệt rõ Kiểm kê Prototype vs Implementation hiện hữu (`VERIFIED`):**
   - **P1 (`FOOD2BIZ_v17_Feedback_8-12.html`, `34,07 MB`):** kiểm kê bằng script đủ **444/444 VFS** (**248 HTML** → 14 nhóm template, 18 CSS, 10 JS, 166 ảnh base64, 2 meta + 186 URL Unsplash). *Implementation thực tế hiện mới có 14 route công khai, `/dang-nhap`, `/dang-ky`, `/tai-khoan` (giao diện cũ).*
   - **P2 (`Management.html`, `1,00 MB`):** **53/53 views** (**38 Admin + 15 CTV**), 338 hàm JS, 4 biểu đồ SVG, QR/Barcode, Command Palette. *Implementation hiện có 5 route thật trên `web-admin` (gồm `/tai-khoan`, `/tich-hop` bổ sung) và 2 route thật trên `web-creator`.*
   - **P3 (`11 × TaiKhoan_*.html`, `6.341` dòng/file):** **11/11 mẫu** chung 1 shell (chỉ khác 9–14 dòng cấu hình), `TaiKhoan_dieu-hanh.html` `EXCLUDED`. *Implementation hiện có 1 `BusinessDashboard` khung 11 loại hình, chưa có API đơn hàng/chứng từ/BI.*
2. **Hardening Kiến trúc Frontend cho Production (W1–W4 — `PROPOSED`):**
   - **Performance & Cache (§5.4–5.5):** giữ **`cache: "no-store"`** cho mọi đường dữ liệu có thể thu hồi (bảo vệ tuyệt đối fail-closed khi unpublish kể cả mất Redis/revalidate); phân tích rõ chi phí tải `no-store` trên pool PG `5+2`/process của A và thiết kế `React.cache()` (chống gọi đôi metadata/page) + điều kiện nâng cấp sang versioned/generation-checked cache sau khi chứng minh an toàn.
   - **Streaming SSR (§6.4):** loại bỏ anti-pattern `await Promise.all()` chặn render ở cấp trang; chỉ await dữ liệu tối thiểu cho `generateMetadata`/`orNotFound()` (bảo đảm HTTP 404 thật trước stream) & Hero above-the-fold, đẩy các section dưới fold vào async Server Components độc lập bọc `<Suspense>` phân cấp ưu tiên.
   - **Realtime (§5.2–5.3):** phân tích rủi ro head-of-line blocking khi đợi toàn bộ replica ACK; khắc phục giới hạn native `EventSource` (không đọc được `429`/`503`/`Retry-After`, không tự backoff+jitter, giới hạn 6 conn/origin HTTP/1.1 vs 5 conn/IP của A) bằng wrapper reconnect có backoff+jitter, `BroadcastChannel` + Web Locks leader failover, bounded buffer (200 event), anti-storm jitter trên `resync_required` & polling 30s, bỏ giả định `version` phải liên tục (`incoming.version > seen` → refetch snapshot). Không cam kết thu hồi tức thời với tab offline.
   - **Shared Architecture & Shared AI Workspace (§2.1, §6.2):** chốt đồ thị phụ thuộc 1 chiều giữa shared packages + ngưỡng tách package tránh overengineering; mở rộng Bizzy thành **Shared AI Workspace** dùng chung cho cả 3 web (multi-session, streaming, durable background jobs, Zod artifacts, provenance, HITL approval, usage/budget, permission).
   - **Security (§3.2, §5.6, §6.1):** xử lý logout **đa tab (same-origin `BroadcastChannel`) + đa origin (`:8080/:8081/:8082` dựa vào `users.session_epoch` & Redis xóa phiên phía server của A `040ff78`)**, hủy in-flight requests, draft recovery có TTL, CSP riêng cho Next.js vs Vite SPA, và phương án **Solo-Admin** cho Q1.
   - **Testing, Observability & Deployment (§7.2–7.4):** bổ sung kế hoạch Load/Stress/Spike/Soak test + browser memory leak soak test, monitoring tối giản cho Docker MVP, mixed-version deployment, feature flags và rollback plan.
3. **Đồng bộ Contract A0 (`040ff78`) & Kiểm soát rủi ro:** đã đối soát toàn bộ diff OpenAPI 3.1 (42 operations, 43 schemas), quy tắc `rejected` là trạng thái kết thúc, tranh slug trả `409 already_exists`, bật lại danh mục tự khôi phục sản phẩm con đủ điều kiện (không gửi publish/republish từng con), và `users.session_epoch`. Mọi P0/P1 (§7.5) đều đã có giải pháp rõ ràng.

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
| `danh-muc/*.html` (`13` ngành hàng) | 13 | `/danh-muc`, `/danh-muc/[slug]` | `CategoryDirectory`, `CategoryHeader`, `ProductGrid`, `PaginationNav` | Xem nhóm 13 ngành kèm `assets/pt/*.webp`, lọc/phân trang sản phẩm | `GET /catalog/categories`, `GET /catalog/categories/{slug}`, `GET /catalog/products?category=` | **EXTEND** | **B1a** | Streaming `<Suspense>` bỏ waterfall, hỗ trợ phân trang khi > 24 SP, bỏ `"giá sỉ"` ở `<title>`, giữ 308 `.html` |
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

### 1.3 Bảng đối soát 100% Coverage Prototype vs Hiện trạng Implementation thực tế (`VERIFIED`)

*Phân biệt rõ: cột "Phân loại kế hoạch" là độ phủ thiết kế của B0 trên toàn bộ prototype; cột "Hiện trạng code thực tế (`363cb9c`)" phản ánh những gì thực sự đang chạy trong repo.*

| Prototype | Tổng đơn vị gốc | `IMPLEMENTED` / `EXTEND` | `NEW` | `DEFER` | `EXCLUDED` | Tổng đã ánh xạ | Hiện trạng code thực tế (`363cb9c`) |
|---|---:|---:|---:|---:|---:|---:|---|
| **P1 — `FOOD2BIZ_v17` (HTML)** | **248** | 211 *(1+131+13+10+5+17+10+2+22)* | 3 *(`nhom/`)* | 29 *(10+9+3+4+2+1)* | 5 *(3 `dieu-hanh`/`dashboard/index`, 1 `dat-hang`, 1 `thiet-ke`)* | **248 (100%)** | Đang có 14 route công khai SSR + `/dang-nhap`, `/dang-ky`, `/tai-khoan` theo giao diện cũ; **chưa** dựng lại landing v17, `nhom/`, `ban-tin/`, `nhu-cau/`, `doi-tac/`, AI/Canvas. |
| **P1 — `FOOD2BIZ_v17` (Toàn bộ VFS)** | **444** | 248 HTML + 18 CSS (token) + 10 JS (hành vi) + 166 ảnh (kiểm kê §2.4) + 2 meta (dynamic route) | — | — | — | **444 (100%)** | Đã trích 116 ảnh SP (`assets/pc` → `public/images/products/*.webp`); 13 ảnh `assets/pt` và `assets/img` chưa trích. |
| **P2 — `Management.html` (Views)** | **53** | 7 *(`home`, `products`, `customers`/duyệt TK, `website`, `channels`/tích hợp, `dash`, `myres`)* | 0 | 43 *(30 Admin + 13 CTV)* | 3 *(`pos`, `finance`, `einvoice`)* | **53 (100%)** | `web-admin` chạy thật 5 route (`/`, `/tai-khoan`, `/san-pham` chỉ đọc public, `/tich-hop`, `/website-seo` chỉ đọc URL); `web-creator` chạy thật 2 route (`/`, `/tai-nguyen`). |
| **P3 — `TaiKhoan_*.html` (Templates)** | **11** | 11 *(1 `BusinessDashboard` cấu hình 11 loại hình; widget giao dịch/BI là `DEFER`)* | 0 | — | 0 *(1 `dieu-hanh` đã gỡ ngoài 11 file)* | **11 (100%)** | Đã có khung `BusinessDashboard` 11 loại hình đọc `/portal`; tab `Đơn hàng`/`Chứng từ` và KPI/Charts chưa có API thật. |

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

### 2.1 Kiến trúc 3 Web, Shared Architecture & Quy tắc tách Package (`PROPOSED`)

**Đồ thị hướng phụ thuộc bắt buộc (1 chiều, cấm phụ thuộc vòng):**

```text
apps/web-b2b     ──┐
apps/web-admin   ──┼──▶ @fudii/auth-client ──┬──▶ @fudii/api-client (A sở hữu — leaf)
apps/web-creator ──┘                         └──▶ @fudii/ui         (B sở hữu — leaf)
                   ├──▶ [W2+] @fudii/event-client (B sở hữu) ──▶ @fudii/api-client
                   └──▶ [W3+] @fudii/ai-ui        (B sở hữu) ──▶ @fudii/ui, @fudii/api-client, @fudii/event-client
```

**Chính sách Ownership & Thời điểm tách Package (chống overengineering):**

| Lớp / Package | Chủ sở hữu | Thời điểm tách package | Trách nhiệm & Ranh giới bắt buộc | Gap hiện hữu & Giải pháp |
|---|---|---|---|---|
| `@fudii/ui` (`b2b/packages/ui`) | **B** | Đã có (`VERIFIED`) | Token CSS (`globals.css`, `[data-theme="os"]`), primitive shadcn (`radix-ui`), component dùng chung ≥ 2 web (`EmptyState`, `ErrorBanner`, `ConfirmDialog`, `StatusChip`, `Skeleton`, `DataTable`). | Bổ sung `dialog`, `sheet`, `skeleton`, `accordion`, `dropdown-menu`, `confirm-dialog` qua shadcn CLI ở B1a/B1b; xóa 100% hex hardcode. |
| `@fudii/api-client` (`b2b/packages/api-client`) | **A** *(B review & tiêu thụ)* | Đã có (`VERIFIED`) | Toàn bộ lời gọi `/api/v1/*`, `ApiError` (`status`, `message`, + tùy chọn `code`, `requestId`, `fields`, `currentVersion`, `retryAfter`), `CSRF_HEADER`, `Idempotency-Key` trên lệnh ghi, `ApiProvider`, `useMe`. | B không sửa file trong package này; A mở rộng theo OpenAPI `0.3.0` (`040ff78`) ở A1a. |
| `@fudii/auth-client` (`b2b/packages/auth-client`) | **B** *(A review)* | Đã có (`VERIFIED`) | `LoginForm`, `RequireAuth`, `useLogout`, `sessionEpoch`, đồng bộ đăng xuất same-origin (`BroadcastChannel`) & xử lý `401` đa origin (§5.6). | **P0-2:** sửa `useLogout` xóa sạch cache + hủy in-flight + đồng bộ tab ở B1b. |
| **Realtime Client** (`apps/web-b2b/src/lib/realtime/` → `@fudii/event-client`) | **B** | **B1b:** giữ nội bộ trong `web-b2b` (chỉ 1 web dùng `/events/public`). **W2:** tách thành `packages/event-client` qua 1 PR lockfile riêng ngay khi web thứ 2 (`web-admin`/`web-creator`) dùng SSE. | Wrapper `EventSource` + backoff/jitter, `BroadcastChannel` + Web Locks leader failover, bounded buffer (200 event), `resync_required`, fallback poll 30s (§5.3). | Tránh tạo workspace package sớm khi chỉ có 1 consumer ở W1. |
| **Shared AI UI & Artifact Renderer** (`@fudii/ai-ui`) | **B** | **W3:** tạo 1 lần duy nhất khi mở đồng thời Bizzy (B2B), AI SEO (Admin) và Partner AI (Creator). | `AiWorkspaceShell`, `AiStreamClient`, `SafeMarkdown`, `AiArtifactRegistry` (Zod), `HumanApprovalBar`, `UsageBudgetMeter` (§6.2). | Cấm triển khai lặp lại UI chat/stream/artifact riêng lẻ ở 3 web. |
| **Web B2B / Admin / Creator** (`apps/*`) | **B** | Đã có (`VERIFIED`) | `web-b2b`: Next.js App Router + `src/lib/data/` (tầng truy xuất dữ liệu dùng `React.cache()` để B1b chuyển đổi `no-store`/tags tập trung, không sửa dàn trải 14 page). `web-admin` & `web-creator`: Vite SPA + route-level `React.lazy()` + `<ErrorBoundary>`. | Tách tầng `src/lib/data/` ngay ở B1a giúp B1b không xung đột file với B1a; code-split Admin/Creator < 500 kB ở B1b. |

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
2. **Ranh giới bảo mật Media & Thu hồi (đồng bộ A `040ff78` §8.9 & Q12):**
   - Frontend chỉ render URL ảnh vượt qua allowlist: đường dẫn nội bộ `/images/...` (không `..`, không query lạ) hoặc origin CDN HTTPS được duyệt trong `next.config.ts`. **Cấm `data:image/svg+xml`, cấm `javascript:`, cấm URL do editor nhập tự do trỏ ngoài allowlist.**
   - Ảnh thuộc đối tượng **có yêu cầu thu hồi ngay khi gỡ xuất bản (Q12)** không được đặt ở URL tĩnh public bất biến (`public/` hay CDN cache vĩnh viễn); phải phục vụ qua origin/storage kiểm quyền hoặc signed URL ngắn hạn (A/C sở hữu storage, B tiêu thụ URL trả về từ API).
   - **Upload ảnh (W2+, phụ thuộc A2/C2):** B xây component `MediaUploader` giới hạn định dạng (`image/webp`, `image/jpeg`, `image/png` — **cấm upload SVG**), giới hạn kích thước client ≤ 5 MB, hiển thị progress/retry/error; backend (A/C) bắt buộc kiểm lại MIME + magic bytes + quét/lưu private storage.

---

## 3. Business Workflows & Role/Permission Matrix

### 3.1 Ma trận Route / Role / Permission / Action (3 Web)

Đồng bộ tuyệt đối với `auth-and-routing.md` và `A-data-api.md` (`040ff78` §8.3, §8.9): `M = content:manage`, `P = content:publish`. **Backend luôn là nguồn quyết định quyền; UI chỉ ẩn/vô hiệu hóa nút để hỗ trợ trải nghiệm và luôn xử lý 401/403 từ API.**

| Chủ thể / Role | Web được truy cập | Route được vào | Quyền nghiệp vụ chính | Hành động bị chặn (403 / 401) |
|---|---|---|---|---|
| **Khách ẩn danh (`Guest`)** | `web-b2b` | 14 route công khai, `/dang-nhap`, `/dang-ky` | Xem catalog/content đã publish (`effective_visible=true`), tính food cost bằng giá tự nhập, dùng 11 tool WebMCP công khai, nhận SSE `/events/public` | Mọi route `/tai-khoan`, Admin, Creator; mọi endpoint ghi (trừ đăng ký/đăng nhập, W2 RFQ theo Q6); không thấy giá sỉ, draft, hay preview |
| **Doanh nghiệp `pending`** | `web-b2b` | Công khai + màn hình thông báo chờ duyệt tại `/tai-khoan` | Xem trạng thái chờ thẩm định, đăng xuất | `GET /portal` và mọi API nghiệp vụ trả `403` |
| **Doanh nghiệp `active` (11 loại hình)** | `web-b2b` | Công khai + `/tai-khoan` (`BusinessDashboard`) | Xem hồ sơ, quyền, giải pháp theo loại hình doanh nghiệp (dữ liệu lọc theo organization của phiên); W2: lập phương án & gửi RFQ; W3: dùng Bizzy trong phạm vi org | Không xem dữ liệu org khác (IDOR), không truy cập Admin/Creator, không dùng `organization_id` từ client |
| **KOL / KOC / CTV (`active`)** | `web-creator` (+ công khai B2B) | `creator: /`, `/tai-nguyen` (W2+: `/ho-so`, `/khach-tiem-nang`) | Xem hồ sơ, tra cứu tài nguyên bán hàng thật; W2+: xem điểm bán/lead được phân công; W3: Partner AI trong phạm vi được giao | Không xem toàn bộ khách hàng/đơn hàng hệ thống, không truy cập Admin hoặc `/tai-khoan` B2B |
| **Nhân viên biên tập (`staff`)** | `web-admin` | `admin: /`, `/san-pham`, `/website-seo`, `/noi-dung/:type/:key`, `/tich-hop` | `admin:access` + `M` (`content:manage`): xem toàn bộ danh sách (kể cả ẩn/nháp), `createRevision`, `updateRevision` (chỉ draft mình tạo), `submitRevision` (chỉ draft mình tạo), `getRevision` (preview `no-store`), `listRevisions`, `restoreRevision` (tạo draft mới) | **Không** có `accounts:manage` (duyệt tài khoản), **không** có `P` (`reviewRevision`, `publishContent`, `unpublishContent`), không sửa draft của người khác (A §8.9) |
| **Quản trị viên (`admin`)** | `web-admin` | Toàn bộ route `web-admin` | `admin:access` + `accounts:manage` + `M` + `P` (`content:publish`): duyệt/từ chối tài khoản, sửa mọi draft, duyệt/từ chối (`reviewRevision`), phát hành/bật lại (`publishContent`), gỡ khẩn cấp (`unpublishContent` kèm `reason`) | **Cấm tự duyệt / tự xuất bản bản do chính mình tạo/sửa/nộp** (Q1, kiểm theo actor trong audit); không tự cấp quyền hay bỏ qua kiểm tra `data_hash` |
| **AI Agent / WebMCP** | `web-b2b` (WebMCP) / Backend tool gateway (W3) | Công khai (WebMCP) | WebMCP: 11 tool chỉ đọc/tính toán. W3 AI: chỉ đề xuất bản nháp qua đường riêng có provenance | **Tuyệt đối không** `submit`, `approve`, `publish`, `unpublish`, `restore`, không nhận cookie Admin, không SQL/URL tùy ý |

### 3.2 Thiết kế đầy đủ Admin CMS theo Lifecycle 12 Operation của Agent A (`040ff78`)

```mermaid
stateDiagram-v2
  [*] --> Draft: createRevision(base_version, data) / restoreRevision(revision_id, expected_version)
  Draft --> Draft: updateRevision(expected_hash, full data)
  Draft --> Submitted: submitRevision(data_hash)
  Submitted --> Approved: reviewRevision(approve, data_hash) [P != author]
  Submitted --> Rejected: reviewRevision(reject, data_hash, note) [P — trạng thái kết thúc]
  Rejected --> [*]: Không sửa/submit lại ID cũ (409 invalid_transition) — tạo Draft ID mới
  Approved --> Published_Visible: publishContent(action=publish, revision_id, expected_version) [P != author]
  Published_Visible --> Unpublished_Hidden: unpublishContent(expected_version, reason) [P]
  Unpublished_Hidden --> Published_Visible: publishContent(action=republish, revision_id=head, expected_version) [P, chỉ khi head approved]
  Published_Visible --> Draft: restoreRevision(revision_id, expected_version) -> tạo draft mới không tự bật public
```

**Thiết kế 5 màn hình CMS trong `apps/web-admin` (triển khai ở B1b — đồng bộ `040ff78`):**
1. **Danh sách nội dung & sản phẩm (`/san-pham`, `/website-seo` → `ContentListPage` dùng chung cho 6 `type`):**
   - Gọi `listAdminContent(type, { q, published, status, category, limit: 24, offset })`.
   - Hiển thị 3 tín hiệu độc lập từ `AdminSummary`: **Hiển thị công khai** (`effective_visible` vs `published` — nếu `published=true` nhưng `effective_visible=false` → gắn badge cảnh báo *"Đang ẩn theo danh mục/công ty cha hoặc chưa đủ quyền Q4"*), **Nháp & Chờ duyệt** (`open_draft_count`, `submitted_count`), và **Đồng bộ Web B2B** (`last_event_status`: `pending` / `delivered` / `failed` / `null` — `null` không suy là đã giao). Sau mọi lệnh ghi gọi `invalidateQueries` tải lại danh sách vì offset có thể dịch.
2. **Chi tiết & Soạn thảo (`ContentEditorPage` — `/noi-dung/:type/:key`):**
   - Tải `getAdminContent(type, key)` + `listRevisions(type, key, { limit: 20 })` (cursor `before = next_before`).
   - Form typed theo đúng 6 `Snapshot` schema trong OpenAPI `040ff78` (`seo_title` ≤ 70, `meta_description` ≤ 170, slug ASCII, product code giữ case & số 0 đầu, GTIN mod-10, `quantity` tối đa 3 chữ số lẻ, mảng ≤ 200 phần tử, cấm trường lạ/giá/raw HTML).
   - `PATCH /admin/revisions/{id}` gửi **full snapshot** (`null` + `[]`) + `expected_hash` + `Idempotency-Key` UUID. Trạng thái `rejected` là **trạng thái kết thúc của ID đó** (`040ff78` §7.1): UI ẩn nút Sửa/Nộp trên revision bị từ chối và chỉ hiện nút *"Tạo bản nháp mới từ bản hiện hành"*.
   - **Tranh chấp slug giữa 2 mã sản phẩm (`040ff78` §7.2):** nếu `publishContent` trả `409 already_exists` (mã khác đã chiếm slug trước), UI hiển thị thông báo rõ *"Slug này đã được gán cho sản phẩm khác; snapshot đã duyệt không bị đổi — hãy tạo bản nháp mới với slug khác"* (không tự thêm hậu tố).
3. **Màn hình Preview riêng tư (`RevisionPreviewDrawer` — chỉ trong Web Admin, `Cache-Control: private, no-store`):**
   - Tải `getRevision(id)`, hiển thị 2 tab: *(a) Xem trước giao diện* và *(b) Diff so với `live`*, gắn cảnh báo nếu liên kết tham chiếu đang ẩn/lỗi hoặc chứa link lịch sử bị chặn chính sách.
4. **Hàng đợi & Thanh Duyệt / Xuất bản (`ReviewPublishBar`) + Xử lý bài toán Solo-Admin (Q1):**
   - **Mặc định an toàn (2-person rule — `BLOCKED Q1`):** `staff` soạn/nộp; `admin` **khác actor tạo/sửa/nộp** mới được `reviewRevision` & `publishContent`; nút Duyệt/Phát hành tự disable kèm giải thích nếu trùng actor.
   - **Bài toán khi hệ thống chỉ có 1 Admin duy nhất (Solo-Admin deadlock):** nếu áp cứng 2-person rule khi tổ chức chỉ có 1 tài khoản `admin` (không có `staff`), luồng xuất bản sẽ tắc hoàn toàn. B ghi nhận 2 phương án trình chủ dự án chốt ở Q1 (§7.4): *(a) Khuyến nghị production:* luôn tạo ít nhất 1 `staff` soạn + 1 `admin` duyệt; *(b) Ngoại lệ vận hành Solo-Admin (chỉ mở nếu chủ dự án duyệt tường minh Q1b & backend cho phép):* bật bước xác nhận thứ hai ghi nhận rõ `self_review: true` trong audit + cảnh báo vận hành, **tuyệt đối cấm tự duyệt bản nháp sinh từ AI**. Khi Q1 chưa chốt → giữ trạng thái `BLOCKED` cho self-review.
   - **Từ chối (`reject`):** bắt buộc `note` (`1..1000`). **Duyệt (`approve`):** gửi đúng `data_hash` đang xem trong Preview. **Phát hành/Bật lại (`publish`/`republish`):** nếu `head` là `baseline` đang tắt → khóa nút `republish`, hướng dẫn `restore → submit → approve → publish`.
   - **Gỡ / Bật lại danh mục (`unpublish` / `republish` trên `category` — đồng bộ `040ff78` §8.1 & Q11):** trước khi người dùng bấm xác nhận lệnh trên danh mục, UI gọi trước `listAdminContent(type="product", category=slug)` để **hiển thị rõ số lượng & danh sách sản phẩm con bị ảnh hưởng**; khi gỡ bắt buộc nhập `reason` (`1..500`); khi bật lại danh mục, backend **tự khôi phục khả năng đọc các sản phẩm con đủ điều kiện** (UI **KHÔNG** gọi publish/republish từng con; sản phẩm đã gỡ riêng vẫn giữ ẩn).
5. **Lịch sử & Khôi phục (`RevisionHistoryPanel`):**
   - Hiển thị `RevisionSummary`, đánh dấu `current_revision_id`, có nút **Xem trước** và **Khôi phục thành nháp mới (`restoreRevision`)**; nếu `422` kèm `fields` do dữ liệu cũ vi phạm luật mới → mở form chỉnh sửa thủ công tô đỏ đúng trường lỗi.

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
| **SSR Streaming & Crawlability** | 16/16 route công khai trả HTTP 200 từ server, 1 `<h1>`, đầy đủ nội dung không cần JS (`VERIFIED`). | Phục dựng landing v17 **bắt buộc có đúng 1 `<h1>`** trong `HeroSection`; các khối dưới fold dùng **Next.js Server `<Suspense>`** (vẫn gửi đủ HTML trong chính response HTTP ban đầu cho Googlebot/Bingbot/AI SearchBot, **không** chuyển thành client-only fetch); mọi tab ngành trên `/` phải xuất link `<a>` thật trong SSR HTML. |
| **Metadata & Canonical** | `pageMetadata()` thống nhất, hỗ trợ ghi đè `seo_title`, `meta_description`, `social_image_url`, `noindex`; `Ecatalogue` chưa có `seo`. | B1a: bỏ cụm chữ `"giá sỉ"` khỏi `<title>` ở `san-pham/page.tsx:24` và `danh-muc/[slug]/page.tsx:17`; sửa `SiteFooter.tsx:13` (*"báo giá theo tài khoản"*); dùng `e.seo` cho `/ecatalogue/[slug]` khi A `0.3.0` triển khai. |
| **Phân trang & Tìm kiếm** | `?trang=N` self-canonical (indexable); `?q=` có `noindex, follow` + canonical về `/san-pham`. | Giữ nguyên quy chuẩn Google Pagination; mở rộng cho `/danh-muc/[slug]` và `/ecatalogue/[slug]` khi vượt 24 SP; mọi URL có filter tổ hợp phức tạp (`?q=` hoặc nhiều facet) đặt `noindex, follow` và canonical về URL sạch. |
| **Redirects & Soft-404** | `/index.html` → `308 /`; `/:path*.html` → `308 /:path*`; `orNotFound()` trả HTTP 404 thật cho slug sai. | Giữ nguyên rule 308; bổ sung 308 từ `/ve-food2biz` & `/ve-fudii` → URL giới thiệu chính thức sau ADR-01; **luôn chạy `orNotFound()` trước `<Suspense>` stream** để không bao giờ trả HTTP 200 kèm giao diện 404 (chống soft-404). |
| **Sitemap, Robots & `llms.txt`** | `/sitemap.xml` động **189 URL** từ 2 API `index-entries`; `/robots.txt` cấu hình 3 nhóm bot (`Search`, `User-Fetcher`, `Training` theo `AI_TRAINING_CRAWLERS`); `/llms.txt` `4.370 B`. | B1b chuyển đọc `index-entries` & `llms.txt` sang chế độ nhất quán với §5.5 (fail-closed khi unpublish: trang bị gỡ lập tức biến mất khỏi sitemap và `llms.txt`). |
| **Structured Data (`schema-dts`)** | 16/16 trang JSON-LD hợp lệ: `Organization`, `WebSite`, `BreadcrumbList`, `ItemList`, `Product` (chỉ GTIN hợp lệ, **0 `offers`/giá/rating**), `Recipe`, `Article`. | Tuyệt đối không thêm `offers`, `price`, `aggregateRating`, `review`, `availability`. Escape `<` → `\u003c`. Chỉ gắn `FAQPage` cho section `f19` khi nội dung FAQ thật đã được chủ dự án duyệt. |
| **Liên kết nội bộ & Ẩn đích bị thu hồi** | `ArticlePage` render link liên quan theo slug; `RecipePage` link nguyên liệu theo `product_slug`. | Đồng bộ A `040ff78` §8.1: không render link tới sản phẩm/công thức/danh mục đã bị ẩn (`product_slug === null` chỉ hiển thị text nguyên liệu độc lập); dùng tên thật thay vì `slug.replace(/-/g, " ")`. |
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

## 5. API, Realtime & Cache — Đồng bộ A0 (`040ff78`) & Hạ tầng C0

### 5.1 Đồng bộ Contract với Agent A (`040ff78`) — KHÔNG Freeze Contract Cũ

- **Trạng thái chính thức:** **`PROPOSED / CHƯA FREEZE`**. Báo cáo đối soát theo commit mới nhất **`040ff78`** của Agent A (`A-data-api.md`, bản ghép OpenAPI 3.1 `0.3.0` gồm **42 operations = 30 gốc + 12 mới**, **43 schemas**). Mọi mục chỉ chuyển sang `AGREED` khi cả hai phía có bằng chứng đồng thuận bằng commit SHA; không tự sửa contract của A.
- **Đối soát trực tiếp checklist §10 của Agent A (`040ff78`):**
  1. **Đã tiếp nhận từ B0 trước (`AGREED` giữa `60180ef` & `040ff78`):** tag `ecatalogue` hai phía, `catalog:categories`, `content:hubs`, `public:shared`, `public:all`, 4 trường SSE công khai, `EcatalogueOut.seo`, `AdminSummary` chống N+1, `data_hash`/`base_version` trong lịch sử phân trang.
  2. **Phản hồi của B trên 2 mục mở §10 (`PROPOSED — B đồng ý, chờ A ghi nhận & C review`):**
     - **Mục 1 (Diff OpenAPI §8.5 + 12 operationId + nullable + `rejected` kết thúc + tranh slug `409 already_exists` + `last_event` + DEFER `segment`/`sort`):** B đồng ý toàn bộ schema & hành vi mới trong `040ff78`; đặc biệt đã cập nhật §3.2 khớp quy tắc **bật lại `category` tự khôi phục sản phẩm con đủ điều kiện** (B chỉ xem trước ảnh hưởng bằng `listAdminContent(category)`, không gọi publish/republish từng con). Client khai báo `version?: number` và `seo?: Seo` cho giai đoạn deploy hỗn hợp.
     - **Mục 2 (`no-store` §8.7, resync, E2E 2 tab, ký 3 header `x-fudii-timestamp` + `x-fudii-nonce` + `x-fudii-signature` + Redis `SET NX EX 610`):** B đồng ý toàn bộ mã trả về (`200`/`400`/`401`/`409`/`422`/`503`) và bổ sung phân tích rủi ro head-of-line blocking đa replica (§5.3) & chi phí tải `no-store` (§5.5) để A/C cùng chốt.

### 5.2 Sửa sạch Mâu thuẫn SSE Payload, Event Names, Private SSE & Dependency DAG (`PROPOSED`)

| Điểm mâu thuẫn cũ (đã loại bỏ) | Chuẩn thống nhất mới (khớp A `040ff78` §8.6–8.7) |
|---|---|
| Tên sự kiện giả định `catalog.product.updated`, `content.revision.published` | **Đúng 12 tên sự kiện theo regex A §8.6:** `catalog.(product\|category).(published\|unpublished)` và `content.(article\|recipe\|ecatalogue\|solution).(published\|unpublished)` + control frame `resync_required`. |
| Payload có `event_type` hoặc `id` trong JSON `data` | **Đúng 4 trường duy nhất (`additionalProperties: false`):** `{"schema_version": 1, "type": "...", "slug": "...", "version": <int>}`. Phân biệt `published` vs `unpublished` bằng dòng `event:`. Control frame: `{"schema_version": 1, "reason": "cursor_expired\|invalid_cursor\|stream_reset\|overflow"}`. |
| Gộp Private SSE `GET /events/private` vào W1 | **W1 (A1b + B1b)** chỉ triển khai **Public SSE (`GET /api/v1/events/public`, `operationId: streamPublicEvents`)**; Admin theo dõi `last_event` bằng polling có điều kiện khi `status === "pending"`. **Private SSE (`GET /api/v1/events/private`)** chuyển sang **W2/W3** (CRM/jobs/AI runs). |
| Revalidate `/api/internal/revalidate` với 2 header cũ | Thống nhất `POST {WEB_B2B_INTERNAL_URL}/api/revalidate` với **3 header** (`x-fudii-timestamp`, `x-fudii-nonce`, `x-fudii-signature: sha256=...`) + Redis `SET NX EX 610`. |
| Thứ tự song song B1a / B1b / A1a / A1b / C1a | **Tối đa hóa song song:** sau W0 Gate, **B1a** (API `0.2.0` + tách `src/lib/data/`), **A1a** (DB `0002` + 12 Admin API + `@fudii/api-client`), **C1a** (Celery relay + NGINX + Redis + env) **chạy song song 100%** → **A1b** (SSE + revalidate sender) → **B1b** (Admin CMS + `no-store`/tags + `/api/revalidate` + SSE client + E2E thật `R3/V1/S2/E2`). |

### 5.3 Kiến trúc SSE Client Production-Ready & Đánh giá Rủi ro Hạ tầng (`PROPOSED`)

1. **Đánh giá việc đợi TẤT CẢ replica ACK trước khi phát SSE (A `040ff78` §7.3):**
   - *Với MVP 1 replica `web-b2b`:* gọi tuần tự 1 đích ACK rồi `XADD` là đơn giản, đúng thứ tự, không gây nghẽn.
   - *Khi mở rộng ≥ 2 replica `web-b2b`:* chờ **tất cả** replica cùng ACK trong 5s gây **head-of-line blocking** nếu chỉ 1 replica chậm/treo (khiến các replica khỏe & tab đang mở bị trễ thông báo SSE). **Đề xuất phối hợp A/C cho multi-replica:** (a) dựa vào `no-store` (§5.5) làm lớp bảo vệ fail-closed thực sự; (b) với lớp cache tăng tốc về sau, dùng **1 shared Redis Next cache handler** (chỉ cần 1 lần ACK toàn cụm) hoặc **cách ly ngay replica lỗi khỏi load balancer** thay vì chặn toàn cụm; nếu quá ngân sách 5s vẫn alert `failed` và phát `resync_required` sau khi replica khỏe đã sạch cache.
2. **Hạn chế của Native `EventSource` & thiết kế Wrapper khắc phục:**
   - Native `EventSource` có 3 hạn chế thực tế: *(i)* không đọc được HTTP status (`429`/`503`) và header `Retry-After`; *(ii)* tự reconnect theo khoảng cố định `retry:` không có exponential backoff + jitter (dễ gây reconnect storm khi server vừa khởi động lại); *(iii)* bị giới hạn **6 kết nối/origin trên HTTP/1.1** (trong khi A §8.9 đề xuất giới hạn **5 kết nối SSE/IP**).
   - **Giải pháp cho Public SSE (`apps/web-b2b/src/lib/realtime/public-sse.ts`):** dùng **managed wrapper** bọc `EventSource`: khi `onerror` xảy ra, **chủ động `es.close()` ngay** để tắt auto-reconnect cứng của trình duyệt, sau đó tự lên lịch mở lại với **exponential backoff + full jitter** (`min(30_000, 2_000 * 2^attempt) * random(0.5..1.0)` ms) và reset counter sau khi nhận frame hợp lệ (`: ping` hoặc event). Khi không nhận được bất kỳ frame/comment nào trong `45s` (> 2× chu kỳ heartbeat `20s` của A) → coi kết nối chết ngầm (half-open socket), chủ động đóng & reconnect. *(Private SSE ở W2/W3 dùng `fetch` streaming với `ReadableStream` + cookie same-origin để đọc được chính xác `401`/`403`/`429`/`Retry-After`.)*
3. **Điều phối Multi-tab & Leader Failover (bảo vệ giới hạn 5 kết nối/IP):**
   - Dùng **Web Locks API (`navigator.locks.request("fudii-sse-leader", ...)`) + `BroadcastChannel("fudii-public-sse")`**. Trong cùng 1 origin, dù người dùng mở 10 tab Web B2B cũng chỉ có **1 kết nối `EventSource` duy nhất** tại tab leader (phù hợp hạn mức 5 kết nối/IP ngay cả sau NAT văn phòng).
   - Leader phát heartbeat nội bộ qua `BroadcastChannel` mỗi `5s` và broadcast mọi frame đã parse cho tab follower. Nếu tab leader đóng hoặc treo > `15s`, Web Lock tự giải phóng (hoặc follower phát hiện timeout) và bầu leader mới ngay lập tức (fallback 1 kết nối/tab có jitter nếu trình duyệt không hỗ trợ Web Locks/`BroadcastChannel`).
4. **Thứ tự sự kiện, Deduplication, Bounded Buffer & Anti-Storm Controls:**
   - **Subscribe-before-Snapshot + Bounded Buffer:** khi mở/resync, đăng ký đủ 12 tên event + `resync_required` trước khi gọi snapshot; đệm sự kiện vào hàng đợi giới hạn tối đa **`200` sự kiện**. Nếu buffer vượt `200` → xóa buffer, chuyển thẳng sang jittered resync (không rò bộ nhớ).
   - **Bỏ giả định version liên tục (sửa lỗi thiết kế cũ):** không kiểm `incoming.version > seen + 1` như "gap lỗi" vì một đối tượng có thể chuyển qua nhiều lần publish/unpublish/republish khi tab ẩn hoặc sự kiện baseline không phát. Quy tắc đơn giản & an toàn: lưu `seenVersions = Map<"${type}:${slug}", number>`; nếu `incoming.version <= seen` và không phải `*.unpublished` → bỏ qua (dedup); nếu `incoming.version > seen` → luôn refetch snapshot mới nhất (không áp delta, không so version cha với con).
   - **Chống Reconnect / Refetch / Polling Storm:**
     - Khi nhận `resync_required` (vd. Redis restart/stream trim đẩy tới 500 tab cùng lúc): áp **random jitter `[0..5_000 ms]`** trước khi gọi refetch snapshot để trải tải API/DB.
     - Fallback polling `30s` (khi tab visible & chờ relay/mất stream): chỉ **tab leader** poll với jitter `[0..5_000 ms]`, gộp request (`coalescing`), **dừng hoàn toàn khi `document.visibilityState === "hidden"`**, refetch có debounce khi `focus`/`pageshow`/`online`.
     - Mọi refetch đều gắn `AbortController` + `requestSeq` để hủy request cũ và bỏ qua response đến muộn.
   - **Giới hạn trung thực:** không cam kết thu hồi tức thời đối với tab đang **offline**, byte đã gửi xong tới trình duyệt, ảnh đã tải vào bộ nhớ thiết bị hay bản sao đã được công cụ tìm kiếm bên thứ ba lưu trữ.

### 5.4 Performance, Phân tầng Cache & Đánh giá Chi phí `no-store` (`PROPOSED`)

**Đánh giá chi phí thực tế của `cache: "no-store"` dưới tải đồng thời:**
- Theo `A-data-api.md` (`040ff78` §8.10), mỗi tiến trình FastAPI dùng pool DB **`5 + overflow 2`** (tối đa 7 kết nối đồng thời/process) và mỗi trang Web B2B hiện gọi `2–5` API.
- Nếu bật `no-store` toàn phần mà **không dedup**, `100` user đồng thời mở `/` hoặc `/san-pham/[slug]` có thể sinh `200–500` query DB cùng lúc → chạm ngưỡng `pool_timeout 2s` và đẩy TTFB tăng mạnh.
- **Chiến lược phân tầng tối ưu tải nhưng giữ tuyệt đối Fail-Closed khi unpublish:**

| Tầng | Cơ chế | Phạm vi áp dụng | Rủi ro stale khi unpublish | Trạng thái |
|---|---|---|---|---|
| **Tầng 0 — Per-Request Dedup** | `React.cache()` bọc mọi hàm đọc trong `apps/web-b2b/src/lib/data/` | 100% route SSR (`generateMetadata` + `Page` + layout dùng chung 1 kết quả trong 1 request → giảm ngay **~40–50%** số HTTP call tới FastAPI) | **0** (chỉ sống trong 1 request) | **B1a (`PROPOSED`)** |
| **Tầng 1 — Fail-Closed Direct Read (`no-store`)** | `cache: "no-store"` + `dynamic = "force-dynamic"` + `Cache-Control: private, no-store` (HTML/RSC, sitemap, `llms.txt`, WebMCP) | **Mặc định bắt buộc ở W1b** cho mọi đường dữ liệu có thể thu hồi (khớp A `040ff78` §8.7). Chịu tải MVP (~20–50 RPS trên 1–2 API process) | **0 (Fail-Closed tuyệt đối kể cả khi Redis/revalidate sập)** | **B1b (`PROPOSED`, chờ Q10)** |
| **Tầng 2 — Versioned / Generation-Checked Cache + Single-Flight Anti-Stampede** | Cache phản hồi theo khóa `(route/query, generation_token)` kèm **single-flight promise coalescing** (100 request trùng khóa chỉ chạy 1 fetch tới API, chống cache stampede); trước khi trả từ cache kiểm tra 1 lần `generation` từ DB/primary (nếu unpublish tăng generation → miss ngay lập tức) | **Chỉ bật sau W1** khi load test (§7.2) chứng minh `no-store` làm PG pool > 60% hoặc TTFB p95 > 400ms **và** A+B+C ký duyệt bằng chứng fail-closed + `POST /api/revalidate` + shared Redis cache | **0** (nếu kiểm generation fail-closed; chưa chứng minh được → **giữ nguyên Tầng 1 `no-store`**) | **DEFER (sau chứng minh tải & review A/C)** |

**Cache Dependency Graph đồng bộ 100% với Agent A (`040ff78` §8.6):**
- Mọi bản cache tầng tăng tốc (nếu kích hoạt) phải gắn đủ `public:all` + `public:shared` + nhóm nguồn + cạnh chi tiết (`product:<slug>`, `category:<slug>`, `ecatalogue:<slug>`, `recipe:<slug>`, `article:<slug>`, `solution:<segment>`, `hub:<slug>`, `topic:<hub>:<slug>`).
- Quy tắc cạnh lồng nhau: `product` ↔ `catalog:{products,brands,categories}`, `content:{ecatalogues,recipes,articles,search}`, `category:<cũ/mới>`, `ecatalogue:<cũ/mới>`; `category` ↔ toàn bộ nhóm `product` (do gỡ cha ẩn con); `recipe`/`article` ↔ `product:<cũ/mới>`, `recipe:<cũ/mới>`, `hub:<slug>`, `topic:<hub>:<slug>`; đổi `company`/`hub`/`topic`, đổi chính sách, restore DB hoặc > 20 tag → **`["public:all"]`**.
- **Router Cache & Back/Forward (`bfcache`):** tắt `prefetch={false}` cho link dẫn tới dữ liệu thu hồi (hoặc buộc kiểm lại trên `pageshow`/`focus`), không cache HTML/RSC ở NGINX proxy/CDN/Service Worker.

### 5.5 Cơ chế Fail-Closed khi Unpublish (kể cả Redis & Revalidate cùng lỗi)

1. Không bao giờ dựa riêng vào TTL 300s, SSE hay `revalidateTag` làm biên giới bảo vệ quyền thu hồi.
2. Khi Redis sập hoặc `POST /api/revalidate` lỗi: mọi GET mới đọc trực tiếp primary qua `no-store` → trả ngay `404` cho đối tượng đã gỡ (và ẩn luôn sản phẩm con nếu danh mục/công ty cha bị gỡ), loại ngay khỏi `/sitemap.xml` và `/llms.txt`; nếu backend không xác minh được trả `503` và ẩn vùng phụ thuộc — **0 stale-if-error, 0 fallback seed**.
3. Khi `POST /api/revalidate` hoạt động (cho lớp cache tăng tốc an toàn): gọi `revalidateTag(tag, { expire: 0 })` (chữ ký 2 tham số bắt buộc của Next.js 16.5.0 đã `VERIFIED` trong `revalidate.d.ts`) để xóa cứng tức thời.

### 5.6 Bảo mật `POST /api/revalidate` (HMAC + Replay) & Cô lập Phiên Đa tab / Đa origin (`PROPOSED`)

**A. Đặc tả Route Handler `b2b/apps/web-b2b/src/app/api/revalidate/route.ts` (`runtime = "nodejs"`):**
1. Chỉ nhận `POST`, `application/json`, raw bytes ≤ **8 KiB** (`405`/`415`/`413`), không đọc cookie.
2. Thiếu `REVALIDATE_SECRET` → **`503`**. Đọc 3 header: `x-fudii-timestamp` (Unix giây, lệch ≤ `300s`), `x-fudii-nonce` (UUID v4), `x-fudii-signature` (`sha256=<64 hex thường>`). Tính `HMAC-SHA256(REVALIDATE_SECRET, utf8("${ts}.${nonce}.") + rawBytes)` trên đúng raw bytes, so bằng `crypto.timingSafeEqual` → sai/quá hạn trả **`401`**.
3. Chống replay xuyên replica: `SET fudii:revalidate:nonce:${nonce} 1 NX EX 610` trên Redis chung → trùng trả **`409`**, Redis lỗi trả **`503`** (fail-closed).
4. Validate `revalidate-v1.json` (`422`), kiểm từng tag khớp allowlist nhóm/prefix §5.4 (`400`), gọi `revalidateTag(tag, { expire: 0 })` cho toàn bộ tag rồi mới trả **`200`**. Không log secret, raw body, signature hay nonce.

**B. Cô lập Cache Riêng tư, Logout Đa tab + Đa origin & Đổi quyền giữa phiên:**
- **Phân biệt rõ Same-Origin vs Cross-Origin:** 3 web chạy trên **3 origin độc lập** (`:8080`, `:8081`, `:8082` hoặc 3 subdomain). `BroadcastChannel("fudii-auth")` **chỉ đồng bộ được các tab trong cùng 1 origin**; **không truyền được xuyên origin**!
- **Cơ chế phối hợp đầy đủ 2 lớp (đồng bộ `users.session_epoch` của A `040ff78`):**
  1. *Cùng origin (Multi-tab):* khi bấm đăng xuất hoặc nhận `401`, tăng `sessionEpoch`, gọi `await qc.cancelQueries()` (hủy mọi in-flight request qua `AbortSignal`), đóng SSE, xóa `qc.clear()` + toàn bộ khóa `fudii_draft_recovery:*` trong `sessionStorage`, rồi phát `BroadcastChannel("fudii-auth")` để mọi tab khác cùng origin lập tức làm sạch & chuyển về `/dang-nhap`.
  2. *Xuyên origin (Multi-app `:8080` ↔ `:8081` ↔ `:8082`) & Đổi quyền/khóa tài khoản giữa phiên:* dựa vào **server-side Redis session deletion + `users.session_epoch`** (A `040ff78` §5.3 & §8.9). Ngay khi người dùng logout ở app khác hoặc Admin khóa/đổi quyền → request kế tiếp (hoặc kiểm tra `/auth/me` khi `window.focus` / `visibilitychange`) nhận **`401`** (hoặc **`403`** khi bị hạ quyền) → interceptor toàn cục kích hoạt quy trình hủy in-flight + xóa sạch `qc.clear()` + xóa `sessionStorage` + cập nhật lại quyền hoặc chuyển `/dang-nhap`.
- **Bảo mật Draft Recovery (`sessionStorage`):** khóa theo `userId:type:key:revId:expectedHash`, gắn `expiresAt` TTL tối đa **`24h`** (tự dọn bản hết hạn khi khởi động), **tuyệt đối không lưu token, mật khẩu hay PII nhạy cảm**, xóa ngay khi lưu thành công / hủy / logout / `401`.

---

## 6. Security, Shared AI Workspace & Streaming Performance

### 6.1 Review Bảo mật Frontend (`PROPOSED` — phối hợp A & C)

| Mối đe dọa | Hiện trạng (`VERIFIED`) | Kiểm soát bắt buộc (B1a / B1b + C) |
|---|---|---|
| **Auth, Session & Multi-origin Logout** | Cookie `fudii_session` HttpOnly/SameSite=Lax; `useLogout` chưa xóa cache private (`P0-2`). | `sessionEpoch` + `qc.cancelQueries()` + `qc.clear()` + `BroadcastChannel` (same-origin) + `users.session_epoch` server-side (cross-origin) (§5.6). |
| **CSRF & Origin** | `apiFetch` gắn `x-fudii-csrf: 1`; không bật CORS. | Lệnh ghi Admin 0.3.0 bắt buộc đủ `x-fudii-csrf: 1`, `Idempotency-Key` và `Origin` chuẩn (A `040ff78` §8.9). |
| **XSS & AI Output Safety** | `JsonLd.tsx` escape `<`; `ArticlePage` render `Block` tuple. | Cấm `dangerouslySetInnerHTML` cho nội dung động/CMS/AI; chỉ render block/artifact qua Zod + AST Markdown không `rehype-raw`. |
| **CSP (tách rõ Next.js vs Vite SPA)** | **Chưa có CSP** (`P1-4`). | **Web B2B (Next.js dynamic):** middleware sinh per-request nonce (`script-src 'self' 'nonce-<n>' 'strict-dynamic'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' https://images.unsplash.com`, `connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'`). **Web Admin & Creator (Vite tĩnh qua NGINX):** header CSP tĩnh tại NGINX (`script-src 'self'`, **không `'unsafe-inline'` cho script**, `frame-ancestors 'none'`, `connect-src 'self'`). |
| **URL Validation & Open Redirect** | `B2BLogin` dùng `?next=`; `purchase_url` lọc `COMMERCE_HOSTS`. | Helper `safeInternalPath(next)` chỉ nhận đường dẫn bắt đầu `/` và không bắt đầu `//`, không chứa `\` hay scheme (`http:`, `javascript:`); link ngoài kiểm `https:` + `rel="noopener noreferrer"`. |
| **PII & Dependency Security** | 0 giá/PII trong HTML/RSC/JSON-LD/WebMCP (`VERIFIED`); pnpm supply-chain policy bật. | Không ghi email/SĐT/MST/token/note vào URL, log console production, hay `localStorage`; mọi thư viện mới qua PR lockfile riêng được duyệt. |

### 6.2 Kiến trúc Shared AI Workspace (`@fudii/ai-ui` — hỗ trợ toàn bộ AI Agent ở W3/W4, `PROPOSED`)

Mở rộng từ Bizzy Chat thành **1 Shared AI Workspace duy nhất** (không triển khai lặp lại giữa 3 web) phục vụ toàn bộ AI Agent trong `AI.md`: **Bizzy**, **7 Chuyên gia (`EX-01..EX-07`)**, **Canvas Copilot (`COP-01`)**, **Admin AI SEO Growth (`SEO-01..08`)**, **Partner AI (`EX-07` / Creator)** và **Admin Copilot (`ADM-01..05`)**.

| Mô-đun trong `@fudii/ai-ui` | Chức năng & Hợp đồng bắt buộc | Kiểm soát bảo mật & quyền |
|---|---|---|
| **`WorkspaceSessionRail`** | Multi-session: danh sách hội thoại theo `org_id`/`role`, tạo mới, đổi phiên, tìm kiếm, gắn nhãn loại agent/expert đang dùng. | Cô lập hoàn toàn theo `sessionEpoch` & `org_id` từ backend; xóa sạch cache khi logout. |
| **`AiRunStreamClient`** | Hai chế độ thống nhất: *(1) Interactive short stream* (`POST /ai/conversations/{id}/messages` → `202 {run_id}` → `fetch` stream `/ai/runs/{id}/events`, `AbortController`, `sequence` dedup, nút **Hủy** `POST /ai/runs/{id}/cancel`); *(2) Durable background task* (Celery/LangGraph `interrupt()` cho SEO/batch jobs dài — theo dõi `GET /jobs/{id}` + tiến độ từng bước + **Resume** sau duyệt). | Cookie same-origin, không token URL; **tuyệt đối không gọi Gemini hay lưu API key trên browser**; `503` hiển thị trạng thái *"Chức năng AI chưa được kích hoạt"* (không giả thành công). |
| **`AiArtifactRegistry` + `SafeMarkdown`** | Bộ render có kiểm **Zod schema** cho từng loại artifact cấu trúc: `ProductCardArtifact` (0 giá), `CostBreakdownArtifact` (nhãn giá người dùng nhập), `CanvasPatchArtifact` (diff trước/sau + undo), `SeoBriefArtifact`, `SeoDraftArtifact`, `ChecklistArtifact`. Mọi văn bản render bằng AST Markdown an toàn (0 raw HTML, allowlist link `https:`/`/`). | Artifact sai schema rơi về fallback text an toàn + ghi cảnh báo; treat output model là dữ liệu không tin cậy. |
| **`ProvenanceBadgeBar`** | Gắn nhãn bắt buộc phân biệt rõ **"Dữ liệu xác thực từ hệ thống (as-of)"** (kèm link nguồn SKU/công thức/bài viết) vs **"Gợi ý tham khảo từ AI"** (khớp `AI.md` §1.1). | Không để gợi ý AI giả dạng quy chuẩn ATTP, chứng từ hay giá chính thức. |
| **`HumanApprovalBar`** | Thanh xác nhận human-in-the-loop bắt buộc trước mọi hành động có tác động ngoài (tạo draft CMS từ SEO draft, áp dụng patch lên Canvas, chuẩn bị RFQ) — hiển thị chính xác nội dung, `revision_id`/`data_hash`, và nút xác nhận thủ công. | AI không bao giờ tự `submit`/`approve`/`publish`/`restore` hay gửi thông tin ra ngoài; kiểm lại quyền & version ở server lúc thực thi. |
| **`UsageBudgetMeter` + `AgentPermissionGate`** | Hiển thị hạn mức token/lượt chạy của user/org (từ API usage của A3/C3), cảnh báo mềm tại 80%, dừng rõ ràng khi hết ngân sách (`429`/`503`); ẩn/chặn agent ngoài quyền (`SEO Growth` chỉ `web-admin`, `Partner AI` chỉ `web-creator`, `Bizzy` trên `web-b2b`). | Thực thi quyền thực sự ở tool gateway backend; UI chỉ phản ánh capability được phép. |

### 6.3 Performance Budget định lượng cho cả 3 Web (Tách rõ Lab vs Production)

| Chỉ số | `apps/web-b2b` (Public SSR) | `apps/web-admin` (Vite SPA) | `apps/web-creator` (Vite SPA) | Trạng thái & Nguồn đo |
|---|---|---|---|---|
| **JS Bundle (Initial / Route)** | Chunk chính ≤ `180 kB` gzip; WebMCP `0 kB` trên trình duyệt thường (`~18 kB` + Zod khi có `modelContext`) | Entry chunk **< `350 kB` raw** (≤ `120 kB` gzip), **0 chunk > 500 kB** *(hiện `526,47 kB` — `VERIFIED`)* | Entry chunk **< `300 kB` raw** (≤ `105 kB` gzip), **0 chunk > 500 kB** *(hiện `515,51 kB` — `VERIFIED`)* | **Build CI gate** |
| **Ảnh & Media** | LCP image ≤ `150 kB` (AVIF/WebP), đúng **1 ảnh `priority`** trên fold (trừ lưới đầu `/san-pham` tối đa 4 thumbnail); ảnh dưới fold `loading="lazy"` | Thumbnail ≤ `30 kB` lazy | Thumbnail ≤ `30 kB` lazy | **Code review & LHCI** |
| **Font** | Đúng **1 họ** `Be Vietnam Pro` (`display: swap`, 2–3 weights, `vietnamese`+`latin`), tổng ≤ `90 kB` | Offline system/local font, `0` request ngoài | Offline system/local font, `0` request ngoài | **Build & Network** |
| **SSR TTFB (`no-store` primary)** | Lab mục tiêu ≤ `400 ms` p95 trên tải chuẩn MVP (20–50 RPS) | Static NGINX ≤ `50 ms` | Static NGINX ≤ `50 ms` | **Load test (`NOT RUN`)** |
| **Lighthouse CI (Lab — mobile)** | **Bắt buộc:** `SEO ≥ 95`, `A11y ≥ 95`, `CLS ≤ 0.1` · **Cảnh báo:** `Perf ≥ 90`, `BP ≥ 90`, `LCP ≤ 2500 ms`, `TBT ≤ 200 ms` | N/A (`noindex`) | N/A (`noindex`) | **CI Gate (`VERIFIED` baseline)** |
| **Publish-to-Visible Latency** | Mục tiêu thử nghiệm trên stack khỏe: p95 ≤ `2 s` (từ commit Admin tới tab B2B đang mở & tab mới) | — | — | **E2E/Load (`NOT RUN` — không cam kết khi lỗi)** |
| **Production CrUX (p75)** | Mục tiêu sau deploy: `LCP ≤ 2.5s`, `INP ≤ 200ms`, `CLS ≤ 0.1` | — | — | **`NOT RUN` (chỉ đo sau deploy thật)** |

### 6.4 Streaming SSR Không Chặn Render & Tối ưu Landing 16 Section (`PROPOSED`)

**Khắc phục lỗi thiết kế cũ (`await Promise.all()` ở top-level chặn toàn bộ stream):**
- **KHÔNG** gọi `await Promise.all([getSolutions, getCategories, getBrands, searchProducts, getRecipes, getArticles, getEcatalogues])` ở cấp đầu `HomePage` vì chỉ cần 1 API chậm sẽ chặn toàn bộ TTFB & vô hiệu hóa `<Suspense>`!
- **Kiến trúc 3 tầng Streaming SSR chuẩn cho Web B2B:**

| Tầng ưu tiên | Thành phần & Route | Hành vi Server Rendering & HTTP Status | Mục tiêu hiệu năng |
|---|---|---|---|
| **Tier 0 — Pre-Stream Gate (Blocking tối thiểu)** | `generateMetadata()` + `orNotFound()` trên mọi trang động (`/san-pham/[slug]`, `/danh-muc/[slug]`, `/cong-thuc/[slug]`, `/goc-am-thuc/[slug]`, `/giai-phap/[segment]`, `/ecatalogue/[slug]`) qua hàm bọc `React.cache()` trong `src/lib/data/` | Bắt buộc giải quyết **trước khi bắt đầu stream** để trả **HTTP 404 thật** cho slug sai/đã gỡ (0 soft-404) và dedup 100% giữa metadata & body. | 1 HTTP call nội bộ duy nhất cho entity chính |
| **Tier 1 — Immediate Above-the-Fold (LCP Critical)** | Trên `/`: Hero `<h1>` + 1 ảnh LCP `priority` + USP bar (`us20`). Trên chi tiết SP: ảnh SP chính `priority` + thông số `<dl>` + nút mua/liên hệ. | Render & flush ngay trong chunk HTML đầu tiên; `sizes` chuẩn xác cho mobile/desktop; không bị chặn bởi dữ liệu công thức/bài viết/SP liên quan. | LCP ≤ `2,5 s`, CLS = `0` |
| **Tier 2 — Streamed `<Suspense>` Mid-Fold** | Trên `/`: `BusinessModelPicker`, `FeaturedProductsSection`, `BrandStrip`, `HeroSkuShowcase` (mỗi khối là **1 async Server Component độc lập** bọc `<Suspense fallback={<Skeleton />}>`). | Tải song song tự nhiên (không waterfall), stream HTML ngay khi từng API trả về, crawler vẫn nhận đủ 100% HTML trong response ban đầu. | TTFB thấp, không chặn Tier 1 |
| **Tier 3 — Streamed `<Suspense>` Below-the-Fold** | Trên `/`: `CategoryGrid13`, `EcatalogueShowcase4`, `KnowledgeHighlight`, `PartnerCallout`, `FaqSection`. Trên `/san-pham/[slug]`: `RelatedRecipes` & `RelatedProducts` (`prioritizeFirst={0}` — **sửa lỗi preload 4 ảnh dưới fold `P1-1`**). | Kết hợp `<Suspense>` + `content-visibility: auto` với `contain-intrinsic-size` khớp skeleton để trình duyệt không tính layout dưới fold sớm mà vẫn giữ `CLS = 0`. | Giảm TBT & tải giải mã ảnh ban đầu |

- **Code-splitting Admin & Creator (B1b):** tách toàn bộ route bằng `React.lazy()` + `<Suspense>` (tách riêng `ContentEditorPage`, `RevisionPreviewDrawer`, Zod schema) đưa entry chunk từ `526 kB` / `516 kB` xuống `< 350 kB`.

### 6.5 Tiêu chí định lượng Responsive, Accessibility & Keyboard/Focus (`PROPOSED`)

- **Responsive:** 4 viewport (`390`, `768`, `1280`, `1440 px`), `scrollWidth <= innerWidth`, bảng bọc `overflow-x-auto`, bottom nav có `safe-area-inset-bottom`.
- **Accessibility (WCAG 2.2 AA — kéo Lighthouse A11y từ `96` về `100` ở B1a):** contrast chữ ≥ `4.5:1` (nền vàng `#F7A800` bắt buộc chữ `#0B1B33`), icon/UI ≥ `3:1`, vùng chạm ≥ `44×44 px` mobile / `24×24 px` desktop, modal/drawer/mega menu có focus trap + `Escape` + trả focus về trigger, `role="alert"`/`aria-live="polite"`, tôn trọng `prefers-reduced-motion`.

---

## 7. Testing, Observability, Deployment, Roadmap B1–B4 & Cross-Agent Alignment

### 7.1 Baseline Thực tế (`363cb9c`, `VERIFIED`) & Kế hoạch sửa `format:check` trên Windows

*Tái sử dụng kết quả đã chạy thật trên `363cb9c` (Windows 11, Node `v22.20.0`, pnpm `12.26.0`, server cô lập `127.0.0.1:3014` → API `127.0.0.1:18000`); không chạy lại audit thừa:*

| Hạng mục baseline (`363cb9c`) | Trạng thái | Bằng chứng thực tế |
|---|---|---|
| `pnpm run lint` / `pnpm run typecheck` | **`VERIFIED` (PASS)** | Exit 0 trên 3 web + 3 shared package |
| `pnpm run test` | **`VERIFIED` (PASS 13/13)** | `@fudii/api-client` 3/3; `@fudii/web-b2b` 10/10 (`food-cost` 3/3 + `webmcp` 7/7) |
| `pnpm run build` | **`VERIFIED` (PASS)** | `web-b2b` (19 Dynamic + 3 Static); `web-admin` `526,47 kB` (warn >500 kB); `web-creator` `515,51 kB` (warn >500 kB) |
| `pnpm exec prettier --check docs/audits/B-ui-seo.md` | **`VERIFIED` (PASS)** | File B0 chuẩn Prettier |
| `pnpm run format:check` (toàn repo trên Windows) | **`VERIFIED` (FAIL có sẵn)** | 105 file cũ lệch CRLF vs LF (`b2b/.prettierrc.json` mặc định `lf`, `.gitattributes` dùng `* text=auto`) |
| Live SSR / SEO / No-Price / 308 / 404 / Sitemap | **`VERIFIED` (PASS)** | 16/16 public routes HTTP 200, 1 `<h1>`, 0 `offers`/giá, `.html` → 308, slug sai → 404, `X-Robots-Tag` private, `/sitemap.xml` 189 URL |
| Lighthouse CI (`pnpm run seo:lhci`, 7 URL × 3 runs = 21 lượt) | **`VERIFIED` (PASS exit 0)** | **SEO `100`**, **BP `100`**, **A11y `96`** (≥ 95), **CLS `0`** (≤ 0,1) cả 7/7 trang; warn LCP `2,69–2,95 s` (4 trang ảnh lớn) & TBT lab Windows (`/` `1309 ms`, `/san-pham/[slug]` `317 ms`) |
| `fcdf.mjs precheck` & `scan-secrets` | **`VERIFIED` (PASS)** | 0 xung đột với `origin/main`, 0 secret |
| Unlighthouse re-run / WebMCP Inspector / WebMCP Evals / Claude SEO / Playwright E2E / Load-Soak / CrUX / AI Search 50 câu | **`NOT RUN`** | Thiếu Chrome WebMCP/Inspector, API key/budget eval, plugin Claude SEO, implementation W1 và chưa deploy production |

**Kế hoạch xử lý dứt điểm `pnpm run format:check` FAIL trên Windows (`PROPOSED`, 1 PR cấu hình riêng do C/owner thực hiện, không trộn vào B0/B1a):**
- *Lưu ý kỹ thuật Git:* `.gitattributes` dùng khớp mẫu `fnmatch` và **KHÔNG hỗ trợ cú pháp ngoặc nhọn `{ts,tsx,...}`**. Phải khai báo **từng đuôi file trên một dòng riêng**:
  ```text
  *.ts text eol=lf
  *.tsx text eol=lf
  *.js text eol=lf
  *.jsx text eol=lf
  *.cjs text eol=lf
  *.json text eol=lf
  *.css text eol=lf
  *.md text eol=lf
  ```
- Sau đó chạy `git add --renormalize .` 1 lần duy nhất trong PR cấu hình đó, giữ nguyên CI Linux `pnpm run format:check` làm cổng chặn.

### 7.2 Test Matrix, Load/Soak Testing & Observability tối giản cho MVP (`NOT RUN` ở W0 — bắt buộc W1+)

| # | Lớp kiểm thử | Công cụ & Owner | Phạm vi, Workload & Tiêu chí đạt | Cổng A/B/C |
|---|---|---|---|---|
| 1 | **Unit & Component** | Vitest + Testing Library (**B**) | `food-cost`, `metadata`, `structured-data`, `cache-tags`, HMAC/nonce/allowlist, SSE reducer/backoff/buffer, URL validator; component tests dùng `__fixtures__/` test-only (`ProductCard` 0 giá, `HeroSection` 1 `<h1>`, `SiteHeader`, `ContentEditorPage` 409/422, `RevisionPreviewDrawer`). | B1a / B1b |
| 2 | **Contract & Compatibility** | Vitest + JSON Schema Draft 2020-12 (**A + B**) | Validate 100% OpenAPI `040ff78` (42 ops, 43 schemas), fixture §8.4/§8.6; test mixed-version (`version?: number`, `seo?: Seo`); từ chối field cấm (`price`, `extra`). | **`V1`** |
| 3 | **Playwright E2E (3 Web + 2 Tab)** | Playwright trên Docker stack thật (**A + B + C**) | Public filter/404/308/0 giá; đăng ký→duyệt→đăng nhập; Admin draft→submit→approve→publish cập nhật cả tab B2B đang mở & mới mở; unpublish (và unpublish/republish `category` cha: con đủ điều kiện tự hiện lại, con gỡ riêng giữ ẩn); `rejected` terminal (`409 invalid_transition`); tranh slug (`409 already_exists`); restore baseline. | **`R3`**, **`V1`**, **`E2`** |
| 4 | **Visual Regression, Functional Parity, A11y & Responsive** | Playwright + `@axe-core/playwright` (**B**) | 4 viewport (`390/768/1280/1440 px`), `scrollWidth <= innerWidth`, diff ≤ `0,5%`, 0 lỗi axe-core critical/serious, keyboard focus trap/Escape, `prefers-reduced-motion`, bảng Intentional Deviations. | B1a / B1b |
| 5 | **SEO Crawl & WebMCP** | `seo:lhci`, `seo:unlighthouse`, Sitemap crawler, Vitest + Inspector/Evals (**B**) | 100% sitemap 200, 1 H1, canonical, JSON-LD 0 `offers`/giá, 0 slug ẩn; 11/11 WebMCP unit + 0 chunk trên Chrome thường + Inspector/Evals khi đủ môi trường. | **`V1`** |
| 6 | **Security & Failure Recovery** | Vitest + Playwright + Chaos (**A + B + C**) | XSS/CSP/open redirect; HMAC 3 header (`401`/`409`/`400`/`422`/`503`); **tắt Redis / tắt `/api/revalidate`** → unpublish vẫn fail-closed 404; mất mạng → resync; logout đa tab (`BroadcastChannel`) + đa origin (`users.session_epoch` → `401`) + hủy in-flight; 2 Admin sửa đồng thời (`409`) không ghi đè form. | **`S2`**, **`E2`** |
| 7 | **Load / Stress / Spike Test** | k6 (**C** chạy), EXPLAIN/Pool (**A**), SSR TTFB/RAM (**B**) | **Load chuẩn MVP:** `20–50 RPS` trong 10 phút trên `/`, `/san-pham`, `/san-pham/[slug]` (chế độ `no-store`) → API p95 ≤ `250 ms`, SSR TTFB p95 ≤ `400 ms`, PG pool ≤ `60%`, 0 lỗi 5xx. **Spike test:** `150 RPS` trong 2 phút + **`resync_required` storm trên 200 kết nối SSE đồng thời** → kiểm jitter `[0..5s]`, hệ thống trả `429`/`503` có kiểm soát, tự phục hồi < `30s`. | **`P1`**, **`E2`** |
| 8 | **Soak, Concurrent SSE & Browser Memory Leak** | k6 + Playwright CDP Heap Snapshot (**B + C**) | Mở **`50–200` SSE stream đồng thời** + publish/unpublish mỗi phút trong `1–4 giờ`: đo publish-to-visible latency (mục tiêu thử nghiệm p95 ≤ `2s` khi khỏe), RAM tiến trình Next.js/FastAPI ổn định không tăng tuyến tính; đo Chrome JS Heap trên tab B2B mở 2 giờ (nhận ≥ 120 events + 10 lần reconnect) đảm bảo heap sau GC không rò rỉ listener/buffer. | **`P1`**, **`E2`** |

**Observability tối giản cho Docker MVP (`PROPOSED` — không dựng ELK/Datadog/Grafana nặng ở MVP):**
- **Structured JSON Logs:** Next.js server (`/api/revalidate`, SSR errors) + FastAPI + Celery xuất log JSON gọn gồm `timestamp`, `level`, `service`, `request_id`, `route_template`, `status`, `duration_ms` (**cấm log cookie, secret, signature, nonce, PII**).
- **Health & Relay Visibility:** `/health/ready` (DB, Redis, Worker) + số liệu `last_event` (`pending`/`delivered`/`failed`, `attempts`, `last_error`) hiển thị trực tiếp ngay trên `web-admin` (tái sử dụng dữ liệu A1a, không cần dashboard observability riêng).
- **Frontend Performance & Error Tracking:** Lighthouse CI trên mỗi PR chạm `web-b2b`; sau deploy công khai dùng miễn phí **Google Search Console (CrUX Core Web Vitals)** + `web-vitals` report nhẹ nội bộ nếu chủ dự án duyệt.

### 7.3 Chiến lược Deployment, Mixed-Version, Feature Flags & Rollback cho Docker MVP (`PROPOSED`)

1. **Thứ tự triển khai Mixed-Version an toàn (Zero-Breaking Rolling Update):**
   - *Bước 1 (Backend/DB trước):* chạy migration `0002` (expand → backfill Q4 → validate) và deploy FastAPI `0.3.0` (chỉ thêm `version` và `Ecatalogue.seo`, giữ nguyên 100% 30 endpoint cũ `0.2.0` → Web B2B/Admin cũ vẫn chạy bình thường).
   - *Bước 2 (Frontend sau):* deploy `web-b2b` / `web-admin` mới đọc `version?: number`, `seo?: Seo` an toàn (nếu chưa có field thì bỏ qua so sánh version, không giả định `version = 1`), và chỉ parse `schema_version: 1` cho event/snapshot (gặp version lạ → fallback resync).
   - *Bước 3 (Bật tính năng có kiểm soát):* bật biến cờ môi trường sau khi xác minh health & smoke test trên môi trường đích.
2. **Feature Flags (env-driven, mặc định `false` cho chức năng mới tới khi vượt gate):**
   - `NEXT_PUBLIC_ENABLE_PUBLIC_SSE` (mặc định `false` → chỉ bật sau khi A1b+C1a+E2 PASS; khi tắt, B2B vẫn đọc `no-store` fail-closed bình thường).
   - `VITE_ENABLE_ADMIN_CMS` (mặc định `false` → chỉ bật sau khi A1a+R3/V1/S2 PASS và Q1 được duyệt).
   - `NEXT_PUBLIC_ENABLE_AI_WORKSPACE` / `VITE_ENABLE_AI_WORKSPACE` (mặc định `false` → chỉ bật ở W3 sau Gemini adapter + live eval PASS).
3. **Kế hoạch Rollback cho Docker Compose MVP:**
   - *Mức 1 (Tức thì, < 1 phút):* đặt `ENABLE_ADMIN_CMS=false` / `ENABLE_PUBLIC_SSE=false` và reload container → khóa ngay luồng ghi/SSE mà giữ nguyên đường đọc an toàn.
   - *Mức 2 (Rollback image):* quay về Docker image tag trước đó của `web-b2b`/`web-admin`/`web-creator` (an toàn nhờ tương thích ngược `0.3.0` → `0.2.0`).
   - *Mức 3 (DB):* giữ nguyên schema expand của `0002` trong cửa sổ rollback Q14 (không chạy `downgrade` phá hủy bản ghi đã commit).

### 7.4 Roadmap Chi tiết B1–B4, Parallel DAG, Ownership & File Allowlist Hẹp (`PROPOSED`)

**Đồ thị song song & thứ tự merge tối ưu (tối đa hóa công việc độc lập):**

```text
W0 Gate (A0 + B0 + C0 + ADR chốt)
   ├──▶ [B1a: Landing v17 + Tokens + lib/data] ──┐  (song song 100%, dùng API 0.2.0)
   ├──▶ [A1a: DB 0002 + 12 API + api-client]  ───┼──▶ [A1b: SSE + Revalidate Sender] ──▶ [B1b: Admin CMS + SSE + Revalidate + E2E]
   └──▶ [C1a: Relay + NGINX + Redis + CI]     ───┘                                                   │
                                                                                                     ▼
                                                                                      W1 Gate (R3/V1/S2/E2/P1)
                                                                                                     │
                                                                 ┌───────────────────────────────────┴──────────────────────────────────┐
                                                                 ▼                                                                      ▼
                                                    W2: A2 ──▶ B2 (RFQ/Plan/Cost/Creator)                             W3: A3 + C3 ──▶ B3 (Shared AI Workspace)
                                                                                                                                        │
                                                                                                                                        ▼
                                                                                                                           W4: A4 + C4 ──▶ B4 (9 Canvas + BI)
```

*Ghi chú chống mâu thuẫn B1a ↔ B1b:* **B1a** gom toàn bộ hàm gọi API công khai vào `apps/web-b2b/src/lib/data/` (dùng `React.cache()` trên API `0.2.0` hiện hữu, guard sẵn `seo?: Seo` nếu có). Khi sang **B1b**, Agent B **chỉ chuyển chế độ đọc (`no-store`/tags) tập trung trong `src/lib/data/`** và thêm `api/revalidate/route.ts` + `lib/realtime/` — không phải sửa dàn trải lại 14 file page của B1a!

| Issue | Phạm vi & Không mâu thuẫn | Dependencies | File Allowlist hẹp của Agent B *(cấm chạm `backend/`, `packages/api-client/`, `infra/`, lockfile)* | Tiêu chí nghiệm thu định lượng |
|---|---|---|---|---|
| **B1a** — Landing FOOD2BIZ v17, Semantic Tokens, Streaming SSR & Catalog | Áp token ADR-09 (`globals.css` + `[data-theme="os"]`), xóa 100% hex hardcode; dựng lại `/` 16 section v17 (1 `<h1>`, 0 giá, 0 giỏ hàng, 3 tầng `<Suspense>` không `Promise.all` chặn render); tạo tầng `src/lib/data/` (`React.cache()`, API `0.2.0`); nâng cấp `ProductCard` (`prioritizeFirst`), `CatalogFilters`, `loading.tsx`/`error.tsx`; sửa `"giá sỉ"` & thêm 3 WebMCP tool cho `/ecatalogue/[slug]`; unit/component tests + `__fixtures__/`. | W0 merge + chốt **ADR-09, ADR-02/Q2, ADR-01, Q4** (quyền ảnh). **Độc lập 100% với A1a/A1b/C1a.** | `b2b/packages/ui/src/{styles/globals.css,components/*}`, `b2b/apps/web-b2b/next.config.ts` *(chỉ `images.formats`)*, `b2b/apps/web-b2b/src/app/{layout.tsx,(public)/**}`, `b2b/apps/web-b2b/src/components/**`, `b2b/apps/web-b2b/src/features/{landing,catalog}/**`, `b2b/apps/web-b2b/src/lib/{data/**,seo/**,webmcp/tools.ts}`, `b2b/tests/webmcp/eval-scenarios.json`, `b2b/apps/web-b2b/public/images/{categories,landing}/**` *(ảnh đã duyệt Q4)*, `b2b/apps/web-b2b/src/__fixtures__/**`. | 100% URL/308/404 thật trước stream/canonical/JSON-LD/11 WebMCP bảo toàn; 0 giá/0 `offers`/0 ảnh siêu thị ngoài; `lint`/`typecheck`/`test`/`build` PASS; `seo:lhci` SEO ≥ 95, A11y ≥ 95 (mục tiêu 100), CLS ≤ 0,1; 4 viewport `scrollWidth <= innerWidth`; Visual Regression & Parity PASS. |
| **B1b** — Admin CMS 12 Ops, `no-store` Fail-Closed, SSE Client, Signed `/api/revalidate` & E2E | Chuyển `src/lib/data/` sang `no-store` + `Cache-Control: private, no-store` + `cache-tags.ts`; xây `api/revalidate/route.ts` (HMAC 3 header + Redis nonce + `revalidateTag(tag, { expire: 0 })`); xây `lib/realtime/` (managed `EventSource`, leader `BroadcastChannel`/Web Locks, bounded buffer 200, jittered resync/30s poll); xây 5 màn hình Admin CMS 12 ops (`040ff78`) + stale 409/422 + draft recovery TTL 24h; sửa `useLogout` đa tab/đa origin; code-split Admin & Creator < 500 kB; sửa `OverviewPage`/`IntegrationsPage`; E2E + soak memory test. | **B1a** (để có `lib/data/`), **A1a** (12 ops + `@fudii/api-client`), **C1a** (NGINX/relay/Redis/env), **A1b** (SSE + sender), chốt **Q1, Q10–Q12, Q15–Q16**. | `b2b/apps/web-b2b/src/app/api/revalidate/route.ts`, `b2b/apps/web-b2b/src/app/{sitemap.ts,llms.txt/route.ts,(public)/layout.tsx}`, `b2b/apps/web-b2b/src/lib/{data/**,cache-tags.ts,site.ts,realtime/**}`, `b2b/packages/auth-client/src/index.tsx`, `b2b/apps/web-admin/src/{main.tsx,layouts/AdminLayout.tsx,routes/**,features/cms/**}`, `b2b/apps/web-creator/src/{main.tsx,layouts/CreatorLayout.tsx,routes/**}`, `b2b/tests/e2e/**`. | Cổng **`R3`, `V1`, `S2`, `E2`, `P1`** PASS trên Docker stack thật (2 API + 2 Web + 2 tab); unpublish fail-closed cả khi tắt Redis/revalidate; Admin/Creator entry chunk < `350 kB` (0 cảnh báo > 500 kB); logout đa tab/đa origin xóa sạch cache; 0 lỗi axe-core critical/serious; soak test 0 memory leak. |
| **B2** — 9 Nhu cầu/RFQ, Phương án nhập hàng, Calculator Server & Creator mở rộng | Template `/nhu-cau/[loai]` (9 nhu cầu + consent) & `/phuong-an` (không checkout); nối server food-cost; CRM Leads ở Admin; trang `/ban-tin`, `/doi-tac`, `/gioi-thieu`, `/chinh-sach`, `/du-lieu-ca-nhan` từ CMS; Creator `/ho-so` & `/khach-tiem-nang` (được phân công); tự host ảnh thay Unsplash; tách `@fudii/event-client` nếu ≥ 2 web dùng SSE (PR lockfile riêng). | **A2** (RFQ, Plans, Food Cost, Leads APIs) + chốt **Q4, Q6, Q7, Q13**. | `b2b/apps/web-b2b/src/app/(public)/{nhu-cau,phuong-an,ban-tin,doi-tac,gioi-thieu,chinh-sach,du-lieu-ca-nhan}/**`, `b2b/apps/web-b2b/src/features/{requests,knowledge,dashboards}/**`, `b2b/apps/web-admin/src/routes/LeadsPage.tsx`, `b2b/apps/web-creator/src/routes/{ProfilePage.tsx,LeadsPage.tsx}`, `b2b/packages/event-client/**` *(chỉ khi PR lockfile được duyệt)*. | Consent & Zod validation đầy đủ; 0 hứa chiết khấu/công nợ; 0 checkout; negative IDOR test Creator PASS; 0 ảnh hotlink Unsplash trên trang mới. |
| **B3** — Shared AI Workspace (`@fudii/ai-ui`) cho Bizzy, AI SEO & Partner AI | Tạo `packages/ai-ui` (1 PR lockfile riêng) và tích hợp vào cả 3 web: multi-session, short streaming + durable background jobs, cancel/resume, Zod Artifact Registry, SafeMarkdown, Provenance badges, HITL `HumanApprovalBar`, Usage/Budget meter, `503` disabled state. | **A3** (AI runs/messages/SEO persistence) + **C3** (Gemini adapter + graphs + 1 Bizzy & 1 SEO live eval PASS). | `b2b/packages/ai-ui/src/**`, `b2b/apps/web-b2b/src/{app/(public)/tro-ly-ai/**,features/ai/**}`, `b2b/apps/web-admin/src/routes/SeoRunsPage.tsx`, `b2b/apps/web-creator/src/routes/AiAssistantPage.tsx`. | 0 code chat/stream trùng lặp giữa 3 web; 0 gọi LLM/key trên browser; XSS Markdown test PASS; cancel & reconnect không lặp chữ; 0 hành động ghi thiếu HITL confirm; `503` disabled state trung thực. |
| **B4** — 9 Canvas Studio & Dashboard BI/Metrics thật | `CanvasWorkspaceShell` cho `CAN-01..09` (undo/version/compare/copilot patch + confirm); thay `EmptyState` trên 11 `BusinessDashboard` bằng KPI + 3 biểu đồ SVG đọc BI API thật; màn hình mở rộng Admin/Creator theo phạm vi được duyệt. | **A4** (Canvas deterministic/BI APIs) + **C4** (Haravan/Social connectors nếu duyệt) + chốt **ADR-03, ADR-07, ADR-10**. | `b2b/apps/web-b2b/src/features/{canvas,dashboards}/**`, `b2b/apps/web-admin/src/features/analytics/**`, `b2b/apps/web-creator/src/features/partner/**`. | 0 số liệu/biểu đồ ngẫu nhiên; mọi phép tính từ backend deterministic; version conflict & undo Canvas PASS; kiểm cô lập dữ liệu tenant/org. |

### 7.5 Decision Log — Sổ Quyết định Nghiệp vụ / ADR & Ngoại lệ (`BLOCKED / TBD`)

*Quyết định chưa chốt không chặn Documentation Merge Gate của B0, nhưng là điều kiện bắt buộc tại Implementation Gate tương ứng:*

| ID | Trạng thái | Quyết định cần chủ dự án chốt | Phương án đề xuất an toàn của Agent B | Chặn công việc nào? |
|---|---|---|---|---|
| **ADR-09** | **`BLOCKED`** | Bộ Design Token thống nhất: v17 (`#0A35A6`/`#F7A800`/`#FAF8F5`/`Be Vietnam Pro`) cho B2B + `[data-theme="os"]` cho Admin/Creator hay 1 màu chung cả 3 web? | Bộ v17 cho B2B + `[data-theme="os"]` cho Admin/Creator, xóa 100% hex hardcode (§2.2). | Chặn **B1a** |
| **ADR-02 / Q2** | **`BLOCKED`** | Xử lý mục `dl20` *"Giá tốt tuần này"* trên trang chủ v17 và copy *"giá sỉ"* sót lại. | Đổi `dl20` thành *"Sản phẩm nổi bật (không giá)"*; xóa sạch mọi câu chữ hứa giá sỉ. | Chặn **B1a** |
| **ADR-01** | **`BLOCKED`** | Thương hiệu hiển thị: `FOOD2BIZ` hay `FUDII` (`SITE_NAME`)? URL giới thiệu chính (`/gioi-thieu` hay `/ve-food2biz`)? | Giữ namespace `@fudii/*`, cấu hình tên hiển thị qua `SITE_NAME`, 308 các URL cũ về 1 URL chính. | Chặn **B1a** |
| **Q4 / Bản quyền ảnh** | **`BLOCKED`** | Quyền công bố công khai cho 116 ảnh `assets/pc`, 13 ảnh `assets/pt`, banner/bìa `assets/img`, nguồn `ban-tin/*`. | **Chặn tuyệt đối 9 ảnh chuỗi siêu thị & `deal-poster.webp`**; chỉ đưa lên production ảnh có trong manifest Q4. | Chặn trích ảnh **B1a** & go-live |
| **Q1 (ADR-04 + Solo-Admin)** | **`BLOCKED`** | Phân tách người soạn/người duyệt & xử lý trường hợp hệ thống chỉ có **1 Admin duy nhất**: *(a)* luôn bắt buộc 2 tài khoản (`staff` soạn, `admin` duyệt) hay *(b)* cho phép break-glass `self_review: true` có bước xác nhận kép & audit (cấm tuyệt đối cho AI draft)? | Khuyến nghị *(a)* cho production; chỉ bật *(b)* nếu chủ dự án duyệt rõ Q1b; giữ `BLOCKED` cho self-review tới khi chốt (§3.2). | Chặn bật nút duyệt/publish **B1b** |
| **Q10 / Q11 / Q12** | **`BLOCKED`** | Fail-closed `no-store` khi thu hồi (Q10), bật lại `category` tự hiện con đủ điều kiện (Q11 — đồng bộ `040ff78`), và media/hub thu hồi qua origin kiểm quyền (Q12). | Khớp hoàn toàn A `040ff78` §8.1 & §8.7; UI xem trước ảnh hưởng danh mục con trước khi xác nhận lệnh trên `category`. | Chặn **B1b** |
| **Q15 / Q16** | **`BLOCKED`** | Phê duyệt diff OpenAPI `0.3.0` (42 ops, 43 schemas, HMAC 3 header) và quản trị host/cookie/CSP/secret/quota bởi C. | Đồng bộ A `040ff78` & C0. | Chặn freeze contract & **B1b** |
| **Q3 / Q5** | **`TBD`** | Mở 46 link `dongthangco.com` vào `COMMERCE_HOSTS` (Q3) & nhiều NCC/1 SP (Q5). | Giữ ẩn `dongthangco.com` & 1 SP–1 link ở W1 theo backend. | Không chặn W1 |
| **Q6 / Q7 / Q13** | **`TBD`** | Gửi RFQ ẩn danh + consent (Q6), retention/xóa PII (Q7), đa org/chuyển owner (Q13). | Hoãn toàn bộ sang W2 (**B2**). | Không chặn W1 |
| **AI Crawlers (ADR-06)** | **`TBD`** | `AI_TRAINING_CRAWLERS=allow` hay `disallow` trong `robots.ts`? | Giữ mặc định `allow` tới khi doanh nghiệp quyết định trước deploy công khai. | Không chặn W1 |
| **`chuyen-gia-khu-vuc` & mục `"sắp có"`** | **`TBD`** | Giữ `chuyen-gia-khu-vuc` ở B2B hay chuyển Creator (W2)? Gom 36 mục `"sắp có"` Admin / 13 mục Creator vào nhóm thu gọn `aria-disabled` hay ẩn hẳn? | Giữ ở B2B trong W1; gom nhóm thu gọn không phải link/nút chết (§2.3). | Không chặn W1a |

### 7.6 Sổ Vấn đề Phát hiện ngoài Checklist (P0 / P1 / P2)

| Mã | Mức | Vấn đề & Bằng chứng (`VERIFIED`) | Giải pháp thiết kế trong B0 (`PROPOSED`) | Wave |
|---|---|---|---|---|
| **P0-1** | **P0** | `PUBLIC_CACHE` (`site.ts:11`) cache 300s không tag → lộ dữ liệu gỡ khi Redis/revalidate lỗi. | Đường thu hồi dùng `no-store` + `Cache-Control: private, no-store` + `React.cache()`; `/api/revalidate` gọi `revalidateTag(tag, { expire: 0 })` (§5.4–5.5). | **B1b** |
| **P0-2** | **P0** | `useLogout()` (`auth-client/src/index.tsx:84-90`) bỏ sót private cache, không hủy in-flight, không đồng bộ đa tab/đa origin. | `sessionEpoch` + `qc.cancelQueries()` + `qc.clear()` + `BroadcastChannel` (same-origin) + `users.session_epoch` server-side (cross-origin) (§5.6). | **B1b** |
| **P0-3** | **P0** | Prototype `index.html` có **0 `<h1>`**, lộ giá (`dl20`/`m19`) & giỏ hàng (`bn17`/`e19`/`f19`); code hiện tại còn `"giá sỉ"` ở `san-pham/page.tsx:24`, `danh-muc/[slug]/page.tsx:17`, `tools.ts:86`, `eval-scenarios.json:87`. | Bắt buộc 1 `<h1>`, bỏ giá/giỏ hàng, sửa sạch 4 vị trí copy (§1.2A, §4.1–4.2). | **B1a** |
| **P0-4** | **P0** | VFS `assets/img/` chứa 9 ảnh chuỗi siêu thị bên thứ ba & `deal-poster.webp`. | Cấm đưa lên production; lập manifest bản quyền Q4 (§2.4). | **B1a** |
| **P0-5** | **P0** | 3 bộ Design Token xung đột + font chết `Playfair Display`/`Lora`. | Semantic tokens ADR-09 + `[data-theme="os"]` + 1 font `Be Vietnam Pro` (§2.2). | **B1a** |
| **P0-6** | **P0** | **Lỗi thiết kế phát hiện ở vòng Hardening:** `await Promise.all()` ở đầu `HomePage` chặn toàn bộ Streaming SSR; native `EventSource` không đọc được `429`/`503`/`Retry-After` và không có jitter backoff; `.gitattributes` không hỗ trợ cú pháp `{ts,tsx}`! | Đã sửa dứt điểm trong B0: 3 tầng `<Suspense>` (§6.4), managed SSE wrapper + anti-storm jitter (§5.3), `.gitattributes` 1 đuôi/dòng (§7.1). | **Đã sửa trong B0** |
| **P1-1..5** | **P1** | `ProductGrid` preload 4 ảnh dưới fold (`ProductCard.tsx:42`); waterfall fetch 3 trang chi tiết; bundle Vite Admin (`526 kB`) & Creator (`516 kB`) > 500 kB; thiếu `loading.tsx`/`error.tsx`, error state `OverviewPage`/`IntegrationsPage`, CSP, 3 WebMCP tool trên `/ecatalogue/[slug]`; LHCI A11y giảm 100→96; `format:check` Windows CRLF. | Giải pháp định lượng đầy đủ tại §2.3, §4.2, §6.1, §6.4–6.5, §7.1. | **B1a / B1b / PR cấu hình** |
| **P2-1** | **P2** | `186` URL `images.unsplash.com` hotlink (LCP 2,69–2,74 s); `ArticlePage` hiện link bằng `slug.replace(/-/g, " ")`. | DEFER chuyển ảnh sang CDN nội bộ sang **B2** (điều kiện: có storage & ảnh Q4); hiện tiêu đề thật ở B1a/B2. | **B1a / B2** |

### 7.7 Bảng Đối soát Cross-Agent (A / B / C) & Trạng thái Bàn giao (2 Gate riêng biệt)

| Hạng mục liên Agent | Agent liên quan | Phiên bản / SHA đối chiếu | Trạng thái | Ghi chú & Hành động phối hợp |
|---|---|---|---|---|
| 12 operationId, OpenAPI 3.1 `0.3.0` (42 ops, 43 schemas), `rejected` terminal, tranh slug `409 already_exists`, bật lại `category` tự khôi phục con | **A (#13)** | **`040ff78`** | **`PROPOSED`** *(B đồng ý, chờ A ghi nhận)* | B đã đồng bộ §3.2, §5.1, §7.4 đúng theo `040ff78`; không tự sửa contract của A. |
| Cache tags (`ecatalogue`, `catalog:categories`, `content:hubs`, `public:shared`, `public:all`), 4 trường SSE, `EcatalogueOut.seo`, `AdminSummary` chống N+1 | **A (#13)** | **`60180ef` ↔ `040ff78`** | **`AGREED`** | Đã được cả A (`040ff78` §10) và B xác nhận trùng khớp. |
| Cơ chế `no-store` fail-closed (§8.7), HMAC 3 header + Redis nonce `610s`, `users.session_epoch` | **A (#13)** + **C (#15)** | **`040ff78`** / C0 chưa push | **`PROPOSED`** *(chờ C0 & A đánh giá multi-replica ACK)* | B nêu thêm phân tích head-of-line blocking khi đợi toàn bộ replica ACK (§5.3) và chi phí tải `no-store` trên pool PG `5+2` (§5.4). |
| NGINX chặn `/api/revalidate` ngoài, SSE `proxy_buffering off` + timeout ≥ 60s, giới hạn 5 conn/IP, Redis nonce chung, biến env, CSP Next/Vite, k6 load + Playwright CI, PR `.gitattributes` | **C (#15)** | **C0 chưa có trên `origin`** | **`BLOCKED / PROPOSED — chờ C0`** | Không ghi nhận đồng thuận khi chưa có C0; toàn bộ yêu cầu đầu vào đã liệt kê rõ tại §5.3, §5.6, §6.1, §7.1–7.2. |

**Đánh giá trạng thái Gate (trung thực theo điều kiện thực tế):**
1. **Documentation Merge Gate (W0 — tài liệu `b2b/docs/audits/B-ui-seo.md`):** **`READY FOR OWNER REVIEW`** *(đủ 100% kiểm kê 3 prototype không sót/không trùng, đã hardening đầy đủ 11 hạng mục kiến trúc, đồng bộ A0 `040ff78`, không còn mâu thuẫn nội bộ, Prettier + precheck + secret scan PASS; chưa chuyển `READY FOR MERGE` vì còn chờ C0 xác nhận chéo hạ tầng và chủ dự án chưa yêu cầu mở PR).*
2. **Implementation Gate (B1a / B1b):** **`BLOCKED`** *(B1a chờ chốt ADR-09, ADR-02/Q2, ADR-01, Q4; B1b chờ A0/C0 chốt & freeze OpenAPI `0.3.0` + Q1, Q10–Q12, Q15–Q16).*

*Không tự tạo PR, không tự merge, không tự chuyển sang B1.*
