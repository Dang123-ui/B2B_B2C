# Kiến trúc FUDII B2B MVP — SEO/GEO-first, WebMCP-native

> Cập nhật 05/12/2026 (issue #4). Mục ✅ đã chạy thật trên Docker; báo cáo kiểm thử: `b2b/reports/`.
> Đặc tả gốc: [MASTER_PROMPT_SEO_GEO_WEBMCP.md](MASTER_PROMPT_SEO_GEO_WEBMCP.md) · Quyết định: [ADR 0003](../../../docs/development/adr/0003-kien-truc-mvp-b2b.md)

| Tài liệu | Nội dung |
|---|---|
| [html-mapping.md](html-mapping.md) | HTML tham khảo → route/feature/API/trạng thái |
| [auth-and-routing.md](auth-and-routing.md) | Đăng ký, thẩm định, đăng nhập, điều hướng 3 web, phân quyền, CSRF |
| [seo-geo-standards.md](seo-geo-standards.md) | Chuẩn SEO/GEO/AEO bắt buộc cho trang công khai, crawler, đo lường |
| [webmcp-tools.md](webmcp-tools.md) | Hợp đồng 11 tool WebMCP, bảo mật, kiểm thử |
| [dependencies.md](dependencies.md) | Thư viện/repo đã dùng, phiên bản, license |
| [post-task-4-gap-analysis.md](post-task-4-gap-analysis.md) | Đối chiếu yêu cầu sau Task #4 với code: Implemented / Partial / Missing / Incorrect, cây thư mục, công cụ và giới hạn |
| [ai-seo-growth-boundaries.md](ai-seo-growth-boundaries.md) | Ranh giới module Website & SEO, LangGraph, human-in-the-loop, xuất bản trực tiếp lên Web B2B — **thiết kế, chưa triển khai runtime** |

## Sơ đồ

```mermaid
flowchart LR
  G[Google · Bing · ChatGPT search · Perplexity · Claude search] -->|crawl HTML server-render| N
  AG[AI agent hỗ trợ WebMCP] -->|tool trong trang| B2B
  U1[Doanh nghiệp] --> N
  U2[Quản trị] --> N
  U3[KOL · KOC · CTV] --> N
  N[NGINX :8080 :8081 :8082] -->|/| B2B[Web B2B<br/>Next.js SSR]
  N -->|/ tĩnh| ADM[Web Admin<br/>React + Vite]
  N -->|/ tĩnh| CRT[Web Creator<br/>React + Vite]
  N -->|/api/| API[FastAPI<br/>modular monolith]
  B2B -->|RSC fetch, cache 5'| API
  API --> PG[(PostgreSQL)]
  API --> R[(Redis: phiên + hàng đợi)]
  R --> W[Celery worker] 
  BT[Celery beat] --> R
  B2B -.link Mua.-> PKG[Website bán hàng<br/>Phát Kiến Gia]
```

## Nguyên tắc
- **Monorepo pnpm** (`b2b/`): 3 app + 3 package dùng chung (`@fudii/ui` shadcn/Tailwind, `@fudii/api-client`, `@fudii/auth-client`) + backend Python.
- **Modular monolith**: một FastAPI, module `auth`, `users`, `organizations`, `catalog`, `content`, `integrations`, `worker`. Module chỉ dùng hàm công khai của module khác.
- **Cùng origin**: mỗi web gọi `/api/v1` trên cổng của nó → cookie phiên dùng được, không bật CORS.
- **Web B2B server-render** mọi trang công khai (HTML đầy đủ không cần JavaScript); dữ liệu API cache 5 phút; dashboard riêng tư render phía trình duyệt bằng cookie → không cache nhầm dữ liệu tài khoản.
- **Web Admin/Creator** là file tĩnh do NGINX phục vụ (không Node khi chạy), `noindex`.
- **Không checkout/thanh toán, không Haravan/Ecomobi**: nút "Mua" dẫn sang website bán hàng chính thức (`COMMERCE_HOSTS`).
- **Chưa chọn cloud/AI provider**: không có code gắn AWS/OpenRouter.

## Thành phần đã có

| Thành phần | Đường dẫn | Có gì |
|---|---|---|
| Web B2B | `apps/web-b2b/src` | `app/(public)` 14 route công khai; `app/(auth)` đăng nhập/đăng ký; `app/(protected)/tai-khoan`; `sitemap.ts`, `robots.ts`, `llms.txt`; `lib/seo` (metadata, JSON-LD schema-dts); `lib/webmcp` (11 tool); `features/` (catalog, knowledge, dashboards, auth) |
| Web Admin | `apps/web-admin/src` | đăng nhập, layout + menu theo `Management.html`, Tổng quan, Duyệt tài khoản, danh mục sản phẩm đọc từ API, Tích hợp, Website & SEO (inventory URL công khai; chưa có AI/audit/biên tập) |
| Web Creator | `apps/web-creator/src` | đăng nhập, layout + menu CTV, Tổng quan, Tài nguyên bán hàng đọc sản phẩm/công thức/bài viết từ API công khai; chưa có affiliate/hoa hồng |
| Backend | `backend/app` | phiên cookie + CSRF, đăng ký/duyệt, role/permission/organization, catalog (không giá), content, health, worker/beat |
| Dữ liệu | `backend/app/seed/reference_data.json` | 130 sản phẩm, 13 danh mục, 9 giải pháp, 16 công thức, 9 bài viết, 4 eCatalogue, 2 công ty |
| Hạ tầng | `compose.yaml`, `infra/` | PostgreSQL 17, Redis 7.4, API, worker, beat, web-b2b, NGINX (+ file tĩnh), giới hạn RAM, healthcheck, sao lưu/khôi phục |
| CI | `../.github/workflows/b2b-ci.yml` | ruff, pytest, migration lên/xuống + seed trên PostgreSQL; eslint, prettier, tsc, vitest, build; Lighthouse CI khi PR chạm Web B2B |

## API v1 (nguồn chuẩn: `/api/v1/openapi.json`, giao diện `/api/docs`)
Lỗi: `{"detail": "..."}` · 401 chưa đăng nhập · 403 thiếu quyền/chưa duyệt/CSRF · 404 · 409 trùng · 422 dữ liệu sai · 503 phụ thuộc lỗi. Mọi request ghi cần header `x-fudii-csrf: 1`.

| Nhóm | Endpoint | Quyền |
|---|---|---|
| Health | `GET /health/live`, `GET /health/ready` | công khai |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | công khai / đã đăng nhập |
| Doanh nghiệp | `GET /business-types`, `GET /portal` | công khai / `portal:access` + active |
| Catalog | `GET /catalog/products?q&category&brand&origin&ecatalogue&limit&offset`, `/catalog/products/{slug}`, `/catalog/categories[/{slug}]`, `/catalog/brands`, `/catalog/companies`, `/catalog/index-entries` | công khai, không giá |
| Content | `GET /content/recipes[?product]`, `/content/recipes/{slug}`, `/content/articles[?hub]`, `/content/articles/{slug}`, `/content/hubs`, `/content/ecatalogues[/{slug}]`, `/content/solutions[/{segment}]`, `/content/search?q`, `/content/index-entries` | công khai |
| Quản trị | `GET /admin/accounts?status`, `POST /admin/accounts/{id}/approve|reject`, `GET /admin/integrations` | `accounts:manage` / `admin:access` |

## Mở rộng
- **Module mới** (`quotations`, `affiliate`, `orders`…): `backend/app/modules/<tên>/` (models, schemas, router) → đăng ký trong `app/main.py` + `app/models.py` → `alembic revision --autogenerate` → test. Dữ liệu doanh nghiệp luôn lọc theo `organization_id` của người đăng nhập (xem `/portal`).
- **Sửa SEO từng trang** (seo_title, meta_description, noindex…): cột đã có trong bảng (`PublishableMixin`); màn hình nhập ở Web Admin ⏳.
- **Tích hợp thật** (Facebook/TikTok/Zalo/Email): `backend/app/integrations/<kênh>/`, gọi qua Celery, rủi ro cao → cần `scope:approved`.
- **Tool WebMCP mới**: thêm vào `apps/web-b2b/src/lib/webmcp/tools.ts` + test, chỉ khi nghiệp vụ đã chạy thật (xem webmcp-tools.md).

## Chưa làm (có chủ đích)
Báo giá (quotations), giá theo tài khoản, đơn hàng/chứng từ, affiliate & hoa hồng, AI/LangGraph (chưa chọn nhà cung cấp), màn hình sửa SEO/nội dung ở Admin, xác minh email, giới hạn đăng nhập sai, HTTPS/tên miền/giám sát production, giao diện giống bản HTML gốc từng chi tiết.

Sau Task #4, phạm vi tiếp theo được phân tách theo [gap analysis](post-task-4-gap-analysis.md) và [ranh giới AI SEO & Growth Agent](ai-seo-growth-boundaries.md). Menu “sắp có”, cột `seo_*` và registry tích hợp hiện tại không được tính là chức năng đã hoạt động.
