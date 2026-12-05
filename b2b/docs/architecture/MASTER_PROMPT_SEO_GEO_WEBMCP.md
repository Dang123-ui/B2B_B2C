# Đặc tả: FUDII MVP — SEO-first, GEO-first & WebMCP-native (Technical Lead, 05/12/2026)

> Bản tóm tắt có cấu trúc của master prompt Technical Lead giao trong issue #4 (05/12/2026). Đây là yêu cầu gốc để đối chiếu nghiệm thu; trạng thái thực hiện xem `README.md` cùng thư mục và báo cáo trong `b2b/reports/`.

## 1. Nguyên tắc
MVP · Modular Monolith · Monorepo · API-first · SEO/GEO/AEO-first · WebMCP-native · Security-by-design · Reuse-first (ưu tiên framework/thư viện/skill mã nguồn mở phổ biến, không tự viết lại) · Human-in-the-loop khi nghiệp vụ yêu cầu · không over-engineering.

## 2. Phạm vi — đúng 3 frontend, 1 FastAPI, 1 PostgreSQL
- **Web B2B** (`apps/web-b2b`, Next.js App Router + React + TS): website B2B hoàn chỉnh từ `Langding_page_v2.html` + 11 `TaiKhoan_*.html` — công khai, sản phẩm, danh mục, giải pháp, eCatalogue, kiến thức, AI Agent, đăng ký, đăng nhập, dashboard theo nhóm tài khoản.
- **Web Admin** (`apps/web-admin`, React + Vite + TS + React Router): tách tab Admin của `Management.html`, có auth/layout/routing/build riêng, không Next.js.
- **Web Creator** (`apps/web-creator`, React + Vite): tách tab CTV — CTV, KOL/KOC, affiliate; chuẩn bị mở rộng AI bán hàng, nội dung, livestream, marketing. Bỏ cơ chế chuyển tab Admin/CTV.
- **Loại bỏ**: `TaiKhoan_dieu-hanh.html`, web điều hành thứ tư, Haravan trực tiếp, Ecomobi, cổng thanh toán, ngân hàng, checkout riêng, tự giả định API website bán hàng. Mua hàng → website chính thức của Phát Kiến Gia (External Commerce Website) qua cấu hình URL/ánh xạ link.

## 3. Công nghệ bắt buộc
Tailwind + shadcn/ui · TanStack Query · Zustand khi thật cần · React Hook Form + Zod · FastAPI · SQLAlchemy · Alembic · PostgreSQL · Redis · Celery (+ Beat khi cần) · LangGraph (AI orchestration) · NGINX · Docker/Compose · pnpm workspaces · GitHub Actions. Chưa chốt Cloud/AI provider.
**Không tự thêm**: Kubernetes, Kafka, RabbitMQ, service mesh, microservices, Elasticsearch, vector DB riêng, API gateway phức tạp, event sourcing/CQRS, SEO audit/GEO ranking engine tự xây, remote MCP server riêng, WebMCP framework tự xây.

## 4. Repo/framework phải tận dụng
Claude SEO (audit technical/content/schema/sitemap/performance/geo/agentic/ecommerce/cluster…, quy trình baseline → sửa → audit lại → so sánh → lưu báo cáo; là công cụ dev, không deploy) · Next.js Metadata API/sitemap/robots/OG/next/image/next/font/SSG-SSR-ISR · schema-dts · Lighthouse CI trong GitHub Actions (SEO, Performance, Accessibility, Best Practices, budget, regression) · Unlighthouse (crawl nhiều nhóm trang) · use-webmcp-tool · webmcp-tools (Inspector, Evals). Kiểm license, pin phiên bản, không chạy script cài đặt không rõ nguồn, không gửi dữ liệu khách hàng ra công cụ audit ngoài.

## 5. Chuyển HTML → React
Đọc toàn bộ HTML (kể cả các trang đóng gói trong `Langding_page_v2.html`); bảng mapping Source → Page → Function → App → Route → Feature → Permission → API → Status tại `docs/architecture/html-mapping.md`. Tách layout/component/feature/route/data; DOM → React state; không iframe, không component khổng lồ, không dữ liệu demo trong production, không route giả; giữ đủ luồng đăng ký/đăng nhập/điều hướng và chức năng 11 nhóm tài khoản.

## 6. Xác thực & phân quyền
Một hệ thống cho 3 web: User, Role, Permission, Organization, Business Type, Data Scope, Account Status. Đăng ký: chọn loại → form tương ứng → xác minh → thẩm định. Đăng nhập: backend xác thực → điều hướng đúng web/dashboard (café → dashboard café). Không đăng ký Admin công khai. Backend kiểm quyền & cô lập dữ liệu; không tin frontend/URL/WebMCP input. Ưu tiên session cookie an toàn + CSRF. Không làm 11 website riêng.

## 7–8. SEO, GEO, AEO
SSG/ISR/SSR cho trang công khai, nội dung chính trong HTML server; dashboard CSR, không cache nhầm dữ liệu riêng. Title/description duy nhất, canonical, semantic HTML, heading, sitemap, robots, internal link, breadcrumb, URL thân thiện, status đúng, redirect URL cũ, ảnh tối ưu + alt, OG, responsive, Core Web Vitals; kiểm soát filter/search/pagination/trùng lặp; không index dashboard. Structured data (Organization, WebSite, Product, Brand, Offer, ItemList, BreadcrumbList, Article, Recipe, VideoObject, FAQPage khi có thật), không giá/review/tồn kho giả, không lộ giá B2B. Crawler AI (Googlebot, Bingbot, OAI-SearchBot, PerplexityBot, Claude-SearchBot) — phân biệt bot tìm kiếm và huấn luyện; llms.txt nếu hữu ích. Entity nhất quán, topic cluster theo 11 nhóm, câu trả lời trực tiếp, E-E-A-T, không backlink/review giả. Không coi điểm GEO là thứ hạng.

## 9. WebMCP
Lớp mỏng trên API có sẵn (agent → hook → API client → FastAPI → domain → PostgreSQL). Tool công khai: search_products, get_product_details, list_categories, compare_products, get_business_solution, search_knowledge, get_recipe, calculate_food_cost, calculate_drink_cost, recommend_products, get_purchase_link, get_business_contact — **chỉ đăng ký khi nghiệp vụ chạy thật**. Mỗi tool: tên, mô tả, JSON Schema, validation, output có cấu trúc, URL nguồn, xử lý lỗi, timeout/cancel. Đăng ký theo ngữ cảnh trang, feature detection. MVP chỉ đọc + tính toán; hành động có tác động ngoài cần xác nhận; không thanh toán/đổi quyền/xóa/SQL/shell/HTTP tùy ý; annotation không phải bảo mật; không expose Admin/Creator.

## 10–11. Đo lường & quản lý SEO trong Admin
Search Console, Bing Webmaster (+ AI Performance), GA4 nếu đồng ý, Claude SEO, Lighthouse CI, Unlighthouse, WebMCP Evals. Benchmark tiếng Việt ≥ 50 câu; chỉ số Brand Mention/Citation/Recommendation Rate, Citation Accuracy, impressions, clicks, indexed pages, tool selection accuracy, task success — **Pending** khi chưa deploy/index; không số liệu giả. Admin: trường SEO title, meta description, slug, social image, tác giả, nguồn, ngày cập nhật, trạng thái xuất bản, index/noindex; không xây SEO SaaS/crawler/ranking engine.

## 12–13. Cấu trúc & DevOps
Cây thư mục định hướng (apps/, packages/ ui·api-client·auth-client·types·utils, backend/app/modules…, integrations/pkg_website…, infrastructure/, references/, tests/ e2e·seo·webmcp, reports/ seo·geo·webmcp, docs/, .claude/skills, compose.yaml, pnpm-workspace.yaml, lighthouserc.js, .env.example, CLAUDE.md, AGENTS.md) — không tạo file rỗng/abstraction thừa. Compose: web-b2b, api, postgres, redis, worker, scheduler, nginx; Admin/Creator build tĩnh qua NGINX. Multi-stage build, health check, env, secret, migration, structured logging, backup/restore PostgreSQL, giới hạn tài nguyên, không mở PostgreSQL/Redis ra Internet. Công cụ audit chỉ chạy dev/CI.

## 14–17. Cộng tác, kế hoạch, nghiệm thu, bàn giao
Dùng CLAUDE.md/skills/workflow có sẵn; chỉ thêm hướng dẫn mỏng (kiến trúc 3 web, module boundaries, SEO/GEO/AEO, WebMCP, auth, quy trình Claude SEO, kiểm thử trước PR). 6 phase: nền tảng → SEO/GEO song song → chuyển HTML → WebMCP → QA → sẵn sàng public. Nghiệm thu: đúng 3 frontend · 1 FastAPI · 1 PostgreSQL · Lighthouse SEO ≥ 95, Performance ≥ 90, Accessibility ≥ 95 · LCP ≤ 2,5s, INP ≤ 200ms, CLS ≤ 0,1 (xác minh bằng field data) · metadata đầy đủ · structured data không lỗi nghiêm trọng · 0 link nội bộ hỏng · crawler đúng chính sách · 0 rò rỉ dữ liệu riêng · WebMCP critical cases pass · không SEO regression · typecheck/build/lint pass. Bàn giao 15 hạng mục (mã, cây thư mục, sơ đồ, mapping, auth spec, danh sách repo/license, README, Compose, chuẩn SEO/GEO, báo cáo Claude SEO, Lighthouse CI, WebMCP contracts + kết quả, danh sách test, pending, quyết định & giới hạn). Không báo hoàn thành chức năng chưa chạy và kiểm thử.
