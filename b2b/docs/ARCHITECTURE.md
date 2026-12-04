# Kiến trúc FUDII B2B (MVP)

> Trạng thái 04/12/2026: **khung chạy được**, chưa có nghiệp vụ. Mọi mục ghi "đã có" đều đã chạy thử trên Docker (xem báo cáo trong PR). Lý do chọn: [ADR 0003](../../docs/development/adr/0003-kien-truc-mvp-b2b.md).

## Tổng quan

```mermaid
flowchart LR
  U1[Khách / doanh nghiệp] --> N
  U2[Quản trị, vận hành] --> N
  U3[KOL · KOC · CTV] --> N
  N[NGINX<br/>:8080 :8081 :8082] -->|/| W1[Web B2B<br/>Landing + Business Portal]
  N -->|/| W2[Web quản trị]
  N -->|/| W3[Web Affiliate]
  N -->|/api/| API[FastAPI<br/>backend dùng chung]
  API --> PG[(PostgreSQL)]
  API --> R[(Redis)]
  R --> WK[Celery worker]
  BT[Celery beat] --> R
  API -.khung, chưa kết nối.-> INT[Haravan · Facebook · TikTok · Zalo · Email]
```

- **Monorepo** (`b2b/`): 3 web Next.js + 2 package dùng chung (npm workspaces) + 1 backend Python.
- **Modular monolith**: một tiến trình FastAPI, chia module theo nghiệp vụ trong `backend/app/modules/`. Tách service riêng chỉ khi có lý do đo được.
- **Cùng origin**: mỗi web gọi `/api/v1/...` trên chính cổng của nó; NGINX (Docker) hoặc `rewrites` của `next dev` chuyển sang backend → không cần CORS, cookie/token dùng chung dễ.
- **Mua hàng** đi qua website bán hàng của doanh nghiệp: không có giỏ hàng/thanh toán nội bộ, không Ecomobi.
- **Chưa chọn** nhà cung cấp cloud và AI: không có code gắn AWS/OpenRouter. Thêm sau bằng biến môi trường + module riêng.

## Thành phần

| Thành phần | Đường dẫn | Đã có |
|---|---|---|
| Web B2B | `apps/web-b2b` | Landing (`/`), danh sách nhóm (`/portal`), giao diện Portal dùng chung cấu hình theo nhóm (`/portal/<nhóm>`) |
| Web quản trị | `apps/web-admin` | Trang chủ + trạng thái hệ thống + danh sách khu vực chức năng (tách từ `Management.html` admin) |
| Web Affiliate | `apps/web-affiliate` | Trang chủ + trạng thái hệ thống + khu vực chức năng (tách từ `Management.html` ctv) |
| `@fudii/api-client` | `packages/api-client` | Hàm gọi API + kiểu dữ liệu khớp OpenAPI |
| `@fudii/ui` | `packages/ui` | `AppShell`, `BackendStatus`, CSS token theo DESIGN_SYSTEM |
| Backend | `backend/app` | Health, đăng nhập JWT, role/permission, 12 nhóm khách hàng, khung tích hợp, worker/beat |
| Migration | `backend/alembic` | `0001` bảng `users` |
| Hạ tầng | `compose.yaml`, `infra/` | PostgreSQL 17, Redis 7.4, API, worker, beat, 3 web, NGINX |
| CI | `../.github/workflows/b2b-ci.yml` | ruff, pytest, migration lên/xuống trên PostgreSQL, eslint, prettier, tsc, next build, compose config |

## API v1 (hợp đồng)

Nguồn chuẩn: OpenAPI tại `/api/v1/openapi.json` (giao diện: `/api/docs`). Lỗi trả về dạng `{"detail": "..."}` với mã HTTP chuẩn (401 chưa đăng nhập, 403 thiếu quyền, 422 dữ liệu sai, 503 phụ thuộc lỗi).

| Method & đường dẫn | Quyền | Mô tả |
|---|---|---|
| `GET /api/v1/health/live` | công khai | Tiến trình API còn sống |
| `GET /api/v1/health/ready` | công khai | `database`, `redis` (503 nếu lỗi), `worker` (theo heartbeat của beat) |
| `POST /api/v1/auth/login` | công khai | `{email, password}` → `{access_token}` (JWT, mặc định 60 phút) |
| `GET /api/v1/auth/me` | đã đăng nhập | Thông tin tài khoản + danh sách permission |
| `GET /api/v1/business/segments` | công khai | Cấu hình 12 nhóm khách hàng |
| `GET /api/v1/business/portal` | `portal:access` | Tài khoản + cấu hình nhóm của chính họ |
| `GET /api/v1/integrations` | `integrations:read` | 5 kênh tích hợp + đã cấu hình hay chưa |

Gửi token: header `Authorization: Bearer <token>`.

## Phân quyền

Quyền luôn đọc lại từ database mỗi request (token chỉ chứa user id) → đổi role/khóa tài khoản có hiệu lực ngay.

| Role | Web | Permission |
|---|---|---|
| `admin` | Quản trị | tất cả |
| `staff` | Quản trị | `admin:access`, `integrations:read` |
| `business` (+ `business_segment`) | B2B / Business Portal | `portal:access` |
| `kol`, `koc`, `ctv` | Affiliate | `affiliate:access` (tách quyền riêng khi nghiệp vụ khác nhau) |

Định nghĩa: `backend/app/modules/identity/roles.py`. Bảo vệ endpoint: `Depends(require_permission(Permission.X))`.

## Mở rộng

- **Module nghiệp vụ mới** (vd. `catalog`, `orders`, `affiliate`): tạo `backend/app/modules/<tên>/` theo mẫu `identity/` (`models.py`, `schemas.py`, `router.py`), đăng ký router trong `app/main.py`, import model trong `alembic/env.py`, tạo migration, thêm test. Module chỉ gọi module khác qua hàm/service công khai của module đó, không đọc thẳng bảng của nhau.
- **Tích hợp thật**: tạo `backend/app/integrations/<kênh>/`, đọc khóa từ biến môi trường đã khai trong `registry.py`; việc gọi ra ngoài chạy trong task Celery (có retry), webhook đi vào router riêng có kiểm tra chữ ký. Việc này thuộc **rủi ro cao** — cần `scope:approved`.
- **Tác vụ định kỳ**: thêm vào `beat_schedule` trong `app/worker/celery_app.py`.
- **Trang mới**: thêm route trong `apps/<web>/app/`; component dùng chung cho ≥ 2 web đưa vào `packages/ui`.

## Chưa làm (có chủ đích)

Màn hình đăng nhập và lưu phiên trên frontend · module nghiệp vụ (sản phẩm, đơn hàng, CRM, hoa hồng…) · tích hợp thật · AI agent · cấu hình production (HTTPS, tên miền, sao lưu, giám sát Prometheus/Grafana/Loki) · giới hạn tần suất đăng nhập.
