# Quy ước phát triển FUDII B2B

Quy trình chung (issue, nhánh, PR, rủi ro, review): [DEVELOPMENT_RULES](../../docs/development/DEVELOPMENT_RULES.md). Quy tắc ngắn cho Claude: [../CLAUDE.md](../CLAUDE.md).

## Ngôn ngữ
- Code, tên biến/hàm/bảng/endpoint: **tiếng Anh**. Giao diện, thông báo lỗi, tài liệu, comment nghiệp vụ: **tiếng Việt**.
- Slug tiếng Việt không dấu (`sieu-thi-mini`, `/goc-am-thuc/food-cost`).

## Backend (Python 3.12, FastAPI)
- Module trong `app/modules/<tên>/`: `models.py`, `schemas.py`, `router.py` (+ `service.py` khi có logic dùng lại). Model mới import trong `app/models.py`.
- Endpoint riêng tư: `Depends(current_user)` / `Depends(require_permission(...))`. Dữ liệu doanh nghiệp luôn lọc theo organization của người đăng nhập.
- Bảng có trang công khai kế thừa `PublishableMixin` (seo_*, published, noindex, search_text bỏ dấu).
- Đổi model ⇒ migration Alembic (autogenerate rồi đọc lại, có `downgrade`) trong cùng PR — rủi ro cao.
- Cấu hình/khóa qua biến môi trường (`core/config.py`) + mẫu an toàn trong `.env.example`. File `alembic.ini` giữ ASCII.
- Việc chậm, gọi dịch vụ ngoài, định kỳ ⇒ Celery (`app/worker/`).
- Kiểm tra: `ruff check`, `ruff format`, `pytest` (SQLite + fakeredis; test cho mọi logic quyền).

## Frontend
- **Web B2B**: Next.js App Router, `src/app/(public)` server-render cho SEO; tương tác (form, tính toán, dashboard) là Client Component nhỏ trong `src/features/`. Theo `docs/architecture/seo-geo-standards.md`.
- **Web Admin/Creator**: React + Vite + React Router; trang trong `src/routes/`, khung trong `src/layouts/`; build tĩnh.
- Gọi API **chỉ** qua `@fudii/api-client`; dữ liệu phía trình duyệt dùng TanStack Query; form dùng React Hook Form + Zod (`useWatch`, không `watch()` — tương thích React Compiler). Zustand chỉ khi có state client dùng chung thật sự.
- Component dùng cho ≥ 2 web ⇒ `packages/ui` (shadcn) hoặc `packages/auth-client`; chỉ 1 web ⇒ để trong web đó.
- Màu/khoảng cách từ token Tailwind (`packages/ui/src/styles/globals.css`, theo DESIGN_SYSTEM.md); màu loại hình qua biến `--segment`.
- Link nội bộ: `next/link` (B2B) / `react-router` `Link` (Admin/Creator). `lang="vi"`, nhãn cho input/nút, vùng chạm ≥ 24px, heading đúng thứ tự.
- Kiểm tra: `pnpm run lint`, `format:check`, `typecheck`, `test`, `build`.

## Thư viện mới
Thay đổi **MEDIUM**: nêu lý do trong PR, ghim phiên bản chính xác, cập nhật `pnpm-lock.yaml` / `requirements*.txt`, ghi vào `docs/architecture/dependencies.md`. Không thêm thư viện trùng chức năng (vd. đã có `cn`, không thêm `clsx`). Gói cần chạy script cài đặt phải duyệt rõ bằng `pnpm approve-builds`.
