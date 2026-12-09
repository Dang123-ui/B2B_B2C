# FUDII B2B — 3 web + backend dùng chung

| Web | Dành cho | Công nghệ | Địa chỉ (Docker) |
|---|---|---|---|
| **Web B2B** | Khách công khai (sản phẩm, giải pháp, công thức, kiến thức) + doanh nghiệp đăng nhập (dashboard theo 11 loại hình) | Next.js (server-render, SEO/GEO, WebMCP) | http://localhost:8080 |
| **Web Admin** | Đội ngũ quản trị, vận hành; Website & SEO hiện có inventory URL công khai, chưa có AI/audit/biên tập | React + Vite | http://localhost:8081 |
| **Web Creator** | KOL, KOC, CTV | React + Vite | http://localhost:8082 |
| API | Lập trình viên | FastAPI | http://localhost:8000/api/docs |

Cả 3 web dùng chung **một backend, một hệ thống đăng nhập, một PostgreSQL**. Tài liệu: [kiến trúc](docs/architecture/README.md) · [gap analysis sau Task #4](docs/architecture/post-task-4-gap-analysis.md) · [ranh giới AI SEO & Growth Agent (chưa triển khai)](docs/architecture/ai-seo-growth-boundaries.md) · [ánh xạ HTML → route](docs/architecture/html-mapping.md) · [đăng nhập & phân quyền](docs/architecture/auth-and-routing.md) · [chuẩn SEO/GEO](docs/architecture/seo-geo-standards.md) · [WebMCP](docs/architecture/webmcp-tools.md) · [thư viện & license](docs/architecture/dependencies.md) · [quy ước](docs/CONVENTIONS.md) · [báo cáo đo](reports/) · quy tắc cho Claude: [CLAUDE.md](CLAUDE.md).

> **Thành viên không lập trình:** nói với Claude *"Chạy thử hệ thống B2B và mở web cho tôi xem"* — Claude làm các bước bên dưới.

## Chạy toàn bộ hệ thống (Docker)
Cần [Docker Desktop](https://www.docker.com/products/docker-desktop/) đang chạy. Trong thư mục `b2b/`:

```bash
cp .env.example .env            # lần đầu (PowerShell: Copy-Item .env.example .env)
docker compose up --build -d    # lần đầu mất vài phút; dev tự nạp dữ liệu từ bản thiết kế (SEED_REFERENCE_DATA=true)
docker compose ps               # 7 dịch vụ running; api, postgres, redis, web-b2b "healthy"
```

Tạo tài khoản quản trị (mật khẩu được hỏi khi chạy, ≥ 8 ký tự) rồi đăng nhập ở http://localhost:8081:

```bash
docker compose exec api python -m app.cli create-user --email admin@example.com --role admin --name "Quản trị"
```

Doanh nghiệp, KOL/KOC/CTV tự đăng ký ở http://localhost:8080/dang-ky → quản trị duyệt ở Web Admin → đăng nhập được chuyển đúng web/dashboard.

Dừng: `docker compose down` (giữ dữ liệu) · Xóa sạch dữ liệu local: `docker compose down -v` · Sao lưu/khôi phục: `sh infra/scripts/backup-postgres.sh` / `sh infra/scripts/restore-postgres.sh backups/<file>.dump`.

## Phát triển
Cần Node ≥ 22 và pnpm 12 (`npm install -g pnpm@12.26.0`), Python 3.12.

| Việc | Lệnh (trong `b2b/`) |
|---|---|
| Cài thư viện frontend | `pnpm install` |
| Chạy 1 web có hot reload (backend chạy bằng Docker ở :8000) | `pnpm dev:b2b` (:3000) · `pnpm dev:admin` (:5173) · `pnpm dev:creator` (:5174) |
| Kiểm tra frontend | `pnpm run lint` · `format:check` · `typecheck` · `test` · `build` |
| Cài & kiểm tra backend | `cd backend && python -m venv .venv && .venv/Scripts/pip install -r requirements-dev.txt` rồi `.venv/Scripts/ruff check . && .venv/Scripts/pytest -q` (macOS/Linux: `.venv/bin/…`) |
| Migration mới | sửa model → `docker compose exec api alembic revision --autogenerate -m "mo ta"` → kiểm tra file sinh ra |
| Trích lại dữ liệu từ bản thiết kế | `cd backend && python scripts/extract_reference.py` (không lấy giá/hoa hồng) |
| SEO: Lighthouse CI | stack đang chạy → `pnpm seo:lhci` (đặt `CHROME_PATH` nếu Chrome không ở chỗ mặc định) |
| SEO: crawl nhiều trang | `pnpm exec unlighthouse-ci --site http://localhost:8080` (kết quả trong `.unlighthouse/`) |

CI (`.github/workflows/b2b-ci.yml`) chạy lại các kiểm tra trên, migration lên/xuống + seed trên PostgreSQL thật, `docker compose config`, và **Lighthouse CI** khi PR chạm Web B2B.

## Cấu trúc
```
b2b/
├── apps/
│   ├── web-b2b/src/app/       (public)/ (auth)/ (protected)/ sitemap.ts robots.ts llms.txt
│   │              lib/        seo/ (metadata, JSON-LD) · webmcp/ (11 tool) · features/ · components/
│   ├── web-admin/src/         routes/ layouts/
│   └── web-creator/src/       routes/ layouts/
├── packages/   ui/ (shadcn + Tailwind) · api-client/ · auth-client/
├── backend/app/
│   ├── core/                  cấu hình, database, Redis, phiên, CSRF, log
│   ├── modules/               auth · users · organizations · catalog · content
│   ├── integrations/          pkg_website (link mua), facebook/tiktok/zalo/email (chưa kết nối)
│   ├── worker/                Celery worker + beat
│   └── seed/                  dữ liệu trích từ bản thiết kế (không giá)
├── backend/alembic/ · backend/tests/ · backend/scripts/
├── infra/                     NGINX, Dockerfile web, script sao lưu
├── references/                bản thiết kế HTML gốc (chỉ tham khảo)
├── docs/ · reports/ (seo, geo, webmcp) · tests/webmcp/
├── compose.yaml · pnpm-workspace.yaml · lighthouserc.cjs · unlighthouse.config.ts · .env.example
```

## Gặp sự cố
| Hiện tượng | Cách xử lý |
|---|---|
| Windows: `additional privileges requested: pass "--allow=fs.read=..."` khi build | PowerShell: `$env:BUILDX_BAKE_ENTITLEMENTS_FS=0; docker compose up --build -d` (Git Bash: `BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build -d`) |
| `port is already allocated` | Chương trình khác dùng cổng 8000/8080–8082: tắt nó hoặc đổi cổng bên trái trong `compose.yaml` |
| API không khởi động, lỗi cấu hình | Thiếu `.env` hoặc `.env` cũ: chạy lại `cp .env.example .env` |
| Đăng nhập xong bị đá ra / lỗi "Thiếu header chống CSRF" | Gọi API không qua `@fudii/api-client`, hoặc mở web bằng địa chỉ không có trong `TRUSTED_ORIGINS` |
| Trang báo không tải được dữ liệu | `docker compose ps` xem `api` healthy chưa; `docker compose logs api` |
| `pnpm install` báo "Ignored build scripts" / "minimumReleaseAge" | Chính sách bảo mật pnpm: chỉ duyệt gói cần thiết (`pnpm approve-builds <gói>`), chọn phiên bản đã phát hành đủ lâu |
