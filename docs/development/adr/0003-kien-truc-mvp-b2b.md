# ADR 0003 — Kiến trúc MVP FUDII B2B: 3 web + backend dùng chung

- Trạng thái: Đề xuất (chờ Technical Lead chấp thuận qua PR của issue #4)
- Ngày: 04/12/2026

## Bối cảnh
Issue #4: dựng khung MVP chạy được cho Web B2B (Landing + Business Portal theo 12 nhóm khách hàng), Web quản trị, Web Affiliate (KOL/KOC/CTV); dùng chung backend, đăng nhập, database. Stack do Technical Lead chốt: Next.js/React/TypeScript, FastAPI/SQLAlchemy/Alembic, PostgreSQL, Redis, Celery worker + beat, NGINX, Docker Compose, GitHub Actions. Chưa chọn cloud/AI provider. Không thanh toán nội bộ, không Ecomobi. Sơ đồ `b2b/FUDII System Architecture Overview.png` và master prompt chỉ để tham khảo.

## Quyết định
1. **Monorepo đặt trong `b2b/`**, 15 file HTML tham khảo **giữ nguyên tại chỗ** — FCDF (skills, test, team.json) đang tham chiếu đường dẫn của chúng; dời đi không mang lại giá trị nào cho MVP.
2. **npm workspaces**, không pnpm/Turborepo: có sẵn trong Node, 3 web + 2 package chưa cần cache build phân tán. Xem lại khi build CI > 10 phút.
3. **2 package dùng chung**: `@fudii/api-client` (gọi API + kiểu dữ liệu) và `@fudii/ui` (component + CSS token). Package xuất thẳng mã TypeScript, Next biên dịch qua `transpilePackages` — không cần bước build riêng.
4. **Cùng origin**: mỗi web gọi `/api/v1` trên chính cổng của nó; NGINX chuyển `/api/` vào backend (Docker), `rewrites` của Next làm việc đó khi `next dev`. Không cần CORS. Mỗi web một cổng (8080/8081/8082) thay vì subdomain `*.localhost` vì tên miền phụ không phân giải ổn định trên mọi công cụ Windows.
5. **Đăng nhập JWT (Bearer), quyền đọc lại từ database mỗi request**: token chỉ chứa user id; role → permission định nghĩa trong code (`roles.py`). Mật khẩu băm Argon2 (`pwdlib`). Chưa làm refresh token/cookie — chọn khi làm màn hình đăng nhập.
6. **12 nhóm khách hàng là cấu hình ở backend** (`business/segments.py`), frontend đọc qua API và dựng một giao diện Portal duy nhất — theo phân tích 12 file `TaiKhoan_*.html` (cùng khung, khác cấu hình).
7. **Tích hợp ngoài chỉ là danh sách + trạng thái cấu hình** (`integrations/registry.py`), chưa gọi dịch vụ thật; khóa qua biến môi trường.
8. **Celery beat → task heartbeat → Redis**; `/health/ready` đọc heartbeat để biết worker và beat còn chạy, không cần endpoint gửi task tùy ý.
9. **Migration chạy khi container API khởi động** (`alembic upgrade head`). Đủ cho một container API; chuyển thành bước release riêng khi chạy nhiều bản.
10. **Phiên bản ghim**: Next 16.5, React 19.3, FastAPI 0.165, SQLAlchemy 2.1, Alembic 1.20, Celery 5.7, PostgreSQL 17, Redis 7.4, Python 3.12, Node 22. **TypeScript 6.0 và ESLint 9** (không dùng TypeScript 7/ESLint 10 mới nhất) vì `eslint-config-next` 16.5 yêu cầu TypeScript < 6.1 và `eslint-plugin-react` chưa hỗ trợ ESLint 10 — nâng khi các gói này hỗ trợ.
11. **Không làm ở MVP**: AI agent, giám sát Prometheus/Grafana/Loki, cấu hình production/HTTPS, module nghiệp vụ — có chỗ mở rộng ghi trong `b2b/docs/ARCHITECTURE.md`.

## Hệ quả
- (+) `docker compose up --build` dựng toàn bộ 9 dịch vụ; một lệnh kiểm tra cho mỗi phía (npm / ruff + pytest); CI chạy cả migration trên PostgreSQL thật.
- (+) Thêm nhóm khách hàng = sửa một danh sách, không viết trang mới.
- (−) Test backend dùng SQLite: khác biệt riêng của PostgreSQL chỉ được bắt ở bước migration CI và chạy Docker.
- (−) Windows + Docker Compose v5: build có thể đòi `BUILDX_BAKE_ENTITLEMENTS_FS=0` (lỗi đường dẫn `\` của buildx) — ghi trong `b2b/README.md`.
- (−) Chưa có màn hình đăng nhập: Portal hiện xem thử theo nhóm qua URL; quyền đã được kiểm tra ở API.
