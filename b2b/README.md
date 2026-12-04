# FUDII B2B — khung MVP (3 web + backend dùng chung)

| Web | Dành cho | Địa chỉ khi chạy bằng Docker |
|---|---|---|
| **Web B2B** | Landing Page công khai + **Business Portal** cho khách hàng doanh nghiệp (giao diện theo 12 nhóm khách hàng) | http://localhost:8080 |
| **Web quản trị** | Đội ngũ quản trị và vận hành FUDII | http://localhost:8081 |
| **Web Affiliate** | KOL, KOC, CTV (phân biệt bằng role/permission) | http://localhost:8082 |
| API (tài liệu tương tác) | Lập trình viên | http://localhost:8000/api/docs |

Cả 3 web dùng chung **một backend, một hệ thống đăng nhập, một cơ sở dữ liệu**. Kiến trúc: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Phân tích file HTML tham khảo: [docs/REFERENCE_ANALYSIS.md](docs/REFERENCE_ANALYSIS.md) · Quy ước: [docs/CONVENTIONS.md](docs/CONVENTIONS.md) · Lý do chọn công nghệ: [ADR 0003](../docs/development/adr/0003-kien-truc-mvp-b2b.md).

> **Thành viên không lập trình:** không cần đọc tiếp. Nói với Claude *"Chạy thử hệ thống B2B và mở web quản trị cho tôi xem"* — Claude làm các bước bên dưới.

## Chạy toàn bộ hệ thống (Docker)

Cần: [Docker Desktop](https://www.docker.com/products/docker-desktop/) đang chạy. Trong thư mục `b2b/`:

```bash
cp .env.example .env            # lần đầu; Windows PowerShell: Copy-Item .env.example .env
docker compose up --build -d    # lần đầu mất vài phút để build
docker compose ps               # mọi dịch vụ "running"; api, postgres, redis "healthy"
```

Mở http://localhost:8080 — mục **Trạng thái hệ thống** phải báo cả 4 dòng "hoạt động" (worker cần tới ~30 giây sau khi khởi động).

Tạo tài khoản (mật khẩu được hỏi khi chạy, tối thiểu 8 ký tự):

```bash
docker compose exec api python -m app.cli create-user --email admin@example.com --role admin --name "Quản trị"
docker compose exec api python -m app.cli create-user --email cafe@example.com --role business --segment cafe
```

Role: `admin`, `staff` (Web quản trị) · `business` + `--segment <nhóm>` (Business Portal) · `kol`, `koc`, `ctv` (Web Affiliate). Mã nhóm: xem `GET /api/v1/business/segments`.

Dừng: `docker compose down` (dữ liệu giữ trong volume) · Xóa sạch dữ liệu local: `docker compose down -v`.

## Phát triển

| Việc | Lệnh (trong `b2b/`) |
|---|---|
| Cài thư viện frontend | `npm install` |
| Chạy 1 web có hot reload (backend vẫn chạy bằng Docker ở cổng 8000) | `npm run dev:b2b` (cổng 3000) · `npm run dev:admin` (3001) · `npm run dev:affiliate` (3002) |
| Kiểm tra frontend | `npm run lint` · `npm run format:check` · `npm run typecheck` · `npm run build` |
| Cài thư viện backend | `cd backend && python -m venv .venv && .venv/Scripts/pip install -r requirements-dev.txt` (macOS/Linux: `.venv/bin/pip`) |
| Kiểm tra backend | `cd backend && .venv/Scripts/ruff check . && .venv/Scripts/ruff format --check . && .venv/Scripts/pytest -q` |
| Tạo migration mới (khi đổi model) | `docker compose exec api alembic revision -m "mo ta"` rồi viết `upgrade/downgrade` |

CI (GitHub Actions, `.github/workflows/b2b-ci.yml`) chạy đúng các kiểm tra trên + migration lên/xuống trên PostgreSQL thật + kiểm tra `compose.yaml` cho mọi PR chạm `b2b/`.

## Cấu trúc

```
b2b/
├── apps/
│   ├── web-b2b/          Next.js — Landing (/) + Business Portal (/portal, /portal/<nhóm>)
│   ├── web-admin/        Next.js — Web quản trị
│   └── web-affiliate/    Next.js — Web Affiliate (KOL/KOC/CTV)
├── packages/
│   ├── api-client/       Gọi API + kiểu dữ liệu dùng chung cho 3 web
│   └── ui/               Component + CSS dùng chung (AppShell, BackendStatus)
├── backend/              FastAPI (modular monolith)
│   ├── app/core/         cấu hình, database, Redis, bảo mật (mật khẩu, JWT)
│   ├── app/api/          health check
│   ├── app/modules/      identity (đăng nhập, role, permission) · business (12 nhóm khách hàng)
│   ├── app/integrations/ khung tích hợp Haravan, Facebook, TikTok, Zalo, Email (chưa kết nối thật)
│   ├── app/worker/       Celery worker + beat
│   ├── alembic/          migration database
│   └── tests/
├── infra/                NGINX + Dockerfile cho web
├── docs/                 kiến trúc, phân tích tham khảo, quy ước
├── compose.yaml          môi trường development đầy đủ
├── *.html, *.png, *.md   file tham khảo thiết kế (giữ nguyên, không sửa)
```

## Gặp sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Windows: `additional privileges requested: pass "--allow=fs.read=..."` khi build | Lỗi đường dẫn của Docker bản mới trên Windows. PowerShell: `$env:BUILDX_BAKE_ENTITLEMENTS_FS=0; docker compose up --build -d` (Git Bash: `BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build -d`) |
| `port is already allocated` | Một chương trình khác dùng cổng 8000/8080–8082 — tắt nó, hoặc đổi cổng bên trái trong `compose.yaml` |
| API khởi động lỗi `JWT_SECRET` | Thiếu file `.env` hoặc khóa < 32 ký tự — chạy lại bước `cp .env.example .env` |
| Trang web báo "Không kết nối được backend" | `docker compose ps` xem `api` có `healthy` không; `docker compose logs api` để xem lỗi |
| Worker báo "lỗi" | Chờ 30 giây sau khi khởi động; vẫn lỗi thì `docker compose logs worker beat` |
