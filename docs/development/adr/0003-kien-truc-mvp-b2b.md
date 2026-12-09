# ADR 0003 — Kiến trúc MVP FUDII B2B: 3 web + backend dùng chung, SEO/GEO-first, WebMCP-native

- Trạng thái: Đề xuất (chờ Technical Lead chấp thuận qua PR của issue #4)
- Ngày: 04/12/2026, sửa 05/12/2026 theo đặc tả SEO/GEO/WebMCP (`b2b/docs/architecture/MASTER_PROMPT_SEO_GEO_WEBMCP.md`)

## Bối cảnh
Issue #4: MVP chạy được cho Web B2B (công khai + dashboard 11 loại hình), Web Admin, Web Creator (KOL/KOC/CTV); một backend, một hệ thống đăng nhập, một PostgreSQL. Website phải được tìm thấy/trích dẫn trên Google, Bing và AI search, và AI agent dùng được qua WebMCP. Không checkout/thanh toán/Haravan/Ecomobi; chưa chọn cloud/AI provider. Bản HTML trong `b2b/references/` chỉ để tham khảo.

## Quyết định
1. **Monorepo pnpm 12** trong `b2b/` (3 app, 3 package dùng chung, backend Python). Không Turborepo: chưa cần cache build phân tán.
2. **Web B2B = Next.js 16 server-render** mọi trang công khai (route group `(public)` `dynamic = "force-dynamic"`, dữ liệu API cache 5 phút). Lý do: HTML đầy đủ cho crawler mà build không cần backend; dashboard render phía trình duyệt bằng cookie → không cache nhầm dữ liệu tài khoản.
3. **Web Admin/Creator = React + Vite + React Router 7**, build tĩnh do NGINX phục vụ (không Node lúc chạy), `noindex`. React Router 7 vì bản 8 cần Node ≥ 22.22.
4. **UI**: Tailwind 4 + shadcn/ui trong `packages/ui` (component chép bằng CLI chính thức, dùng `cn` của shadcn); TanStack Query; React Hook Form + Zod.
5. **Phiên cookie phía server + CSRF** thay JWT Bearer: mã ngẫu nhiên trong cookie HttpOnly/SameSite=Lax, dữ liệu phiên trong Redis (theo hash). CSRF theo OWASP (header tự đặt + kiểm Origin), tự viết ~20 dòng vì `starlette-csrf` bỏ bảo trì từ 2023. Quyền đọc lại từ database mỗi request.
6. **Đăng ký công khai → thẩm định → kích hoạt**; admin/staff chỉ tạo bằng CLI. Organization + business_type xác định dashboard; dữ liệu lọc theo organization của người đăng nhập.
7. **11 loại hình là cấu hình** (`business_types.py`) + một dashboard dùng chung — theo phân tích 11 file `TaiKhoan_*.html` (cùng khung). Bỏ `dieu-hanh`.
8. **Dữ liệu công khai trích từ bản thiết kế** bằng script vào `seed/reference_data.json` (130 sản phẩm, 13 danh mục, 9 giải pháp, 16 công thức, 9 bài viết, 4 eCatalogue). Không trích giá sỉ, thống kê nội bộ, danh sách người, hoa hồng. Chỉ nạp khi `SEED_REFERENCE_DATA=true` (dev/CI).
9. **SEO/GEO bằng tính năng có sẵn**: Metadata API, `sitemap.ts`, `robots.ts` (bot tìm kiếm/người dùng cho phép; bot huấn luyện theo cấu hình), `llms.txt`, JSON-LD qua schema-dts (không offers/giá/review). Đo bằng Lighthouse CI (mỗi PR), Unlighthouse, Claude SEO (plugin, người dùng tự cài).
10. **WebMCP = use-webmcp-tool** trong Web B2B: 11 tool chỉ đọc/tính toán, Zod kiểm tham số + sinh JSON Schema, đăng ký theo trang, **mã tool chỉ tải khi trình duyệt có `document.modelContext`**. Không backend WebMCP riêng.
11. **Link mua** chỉ khi host thuộc `COMMERCE_HOSTS` (mặc định `phatkiengia.com`).
12. **Phiên bản ghim**: xem `b2b/docs/architecture/dependencies.md`. TypeScript 6.0 + ESLint 9 (eslint-config-next 16.5 chưa hỗ trợ TS 7/ESLint 10).
13. **Chưa làm**: báo giá, giá theo tài khoản, đơn hàng/chứng từ, affiliate & hoa hồng, AI/LangGraph, màn hình sửa SEO ở Admin, xác minh email, production (HTTPS, giám sát), giao diện giống bản HTML từng chi tiết.

## Hệ quả
- (+) SEO 100 / Accessibility 100 / Best Practices 100 trên 7 trang mẫu (Lighthouse, giả lập di động); 189 URL sitemap, 0 link hỏng; bản gốc: Performance 25, LCP 142 s, 29,7 MB.
- (+) Một lệnh `docker compose up --build -d` dựng 7 dịch vụ; một lệnh kiểm tra mỗi phía; CI có migration thật + Lighthouse.
- (−) LCP trang có ảnh lớn 2,7–3,2 s (lab) > mục tiêu 2,5 s; cần tối ưu ảnh.
- (−) Sản phẩm không đủ điều kiện rich result Product (không giá công khai) — quyết định kinh doanh.
- (−) Test backend dùng SQLite; khác biệt PostgreSQL được bắt ở bước migration CI và chạy Docker.
- (−) Windows + Docker Compose v5 cần `BUILDX_BAKE_ENTITLEMENTS_FS=0` khi build.
