# Thư viện, repository và công cụ đã dùng (05/12/2026)

Phiên bản ghim chính xác trong `pnpm-lock.yaml` và `backend/requirements*.txt`. pnpm 12 bật chính sách chuỗi cung ứng: chặn script cài đặt chưa duyệt (chỉ cho `esbuild`, `vue-demi`; **từ chối** `puppeteer` tải Chromium), chặn bản phát hành quá mới (`minimumReleaseAge`). Không clone repo ngoài vào mã ứng dụng.

## Chạy trong production
| Thành phần | Phiên bản | License | Dùng cho |
|---|---|---|---|
| Next.js | 16.5.0 | MIT | Web B2B (SSR, Metadata API, sitemap/robots, next/image, next/font) |
| React / React DOM | 19.3.1 | MIT | 3 web |
| React Router | 7.18.7 | MIT | Web Admin/Creator (bản 8 cần Node ≥ 22.22) |
| Vite (+ @vitejs/plugin-react 6.3.1) | 8.4.1 | MIT | build Web Admin/Creator ra file tĩnh |
| Tailwind CSS (+ @tailwindcss/postcss, @tailwindcss/vite) | 4.3.5 | MIT | giao diện |
| shadcn/ui (CLI 4.24.1; component chép vào `packages/ui`) + radix-ui 1.8.1, class-variance-authority 0.7.1, cn 0.5.2, lucide-react 1.87.0, tw-animate-css 1.4.0 | — | MIT | component dùng chung |
| TanStack Query | 5.108.4 | MIT | gọi API phía trình duyệt |
| React Hook Form + @hookform/resolvers | 7.92.0 / 7.0.10 | MIT | form đăng ký/đăng nhập |
| Zod | 4.6.7 | MIT | kiểm tra form + tham số WebMCP, sinh JSON Schema |
| schema-dts (google/schema-dts) | 2.1.0 | Apache-2.0 | kiểu JSON-LD Schema.org |
| use-webmcp-tool (GoogleChromeLabs) | 0.4.0 | Apache-2.0 | đăng ký tool WebMCP |
| FastAPI | 0.165.1 | MIT | backend |
| Uvicorn | 0.55.0 | BSD-3 | chạy API |
| SQLAlchemy / Alembic | 2.1.9 / 1.20.1 | MIT | ORM / migration |
| psycopg | 3.3.9 | LGPL-3.0 | driver PostgreSQL (dùng như thư viện, không sửa mã) |
| redis-py | 8.2.0 | MIT | phiên + hàng đợi |
| Celery (worker + beat) | 5.7.0 | BSD-3 | tác vụ nền |
| pydantic-settings | 2.16.4 | MIT | cấu hình |
| pwdlib[argon2] | 0.4.2 | MIT | băm mật khẩu Argon2 |
| PostgreSQL / Redis / NGINX (image Docker) | 17-alpine / 7.4-alpine / 1.27-alpine | PostgreSQL / RSALv2-SSPLv1 (Redis 7.4) / BSD-2 | hạ tầng (Redis chỉ dùng nội bộ, không cung cấp như dịch vụ) |

Đã bỏ so với khung 04/12: `pyjwt` (thay bằng phiên cookie), `clsx` + `tailwind-merge` (thay bằng `cn` của shadcn), npm workspaces (thay bằng pnpm). Không dùng `starlette-csrf` (bỏ bảo trì từ 2023) — CSRF theo OWASP trong ~20 dòng (`core/middleware.py`).

## Chỉ dùng khi phát triển / CI
| Công cụ | Phiên bản | License | Dùng cho |
|---|---|---|---|
| pnpm | 12.26.0 | MIT | monorepo |
| TypeScript | 6.0.3 | Apache-2.0 | kiểm tra kiểu (eslint-config-next 16.5 chưa hỗ trợ TS 7) |
| ESLint + eslint-config-next + typescript-eslint + react-hooks | 9.39.5 / 16.5.0 / 8.74.0 / 7.1.1 | MIT | lint |
| Prettier | 3.10.2 | MIT | định dạng |
| Vitest | 5.1.2 | MIT | unit test frontend |
| Lighthouse CI (@lhci/cli) | 0.16.1 | Apache-2.0 | SEO/a11y/perf mỗi PR, báo cáo lưu nội bộ (không tải lên dịch vụ công khai) |
| Unlighthouse | 0.20.0 | MIT | crawl & audit nhiều trang (skill agent đi kèm gói: **đã từ chối**) |
| pytest, httpx2, ruff, fakeredis | 9.2.0 / 2.17.1 / 0.17.6 / 2.41.0 | MIT/BSD | test & lint backend |
| uv | (máy dev) | MIT/Apache-2.0 | tạo venv nhanh |

## Plugin Claude Code
| Plugin | Phiên bản | License | Trạng thái |
|---|---|---|---|
| Claude SEO (AgriciDaniel/claude-seo) | 2.7.1 | MIT | Đã đánh giá: không telemetry; có hook PreToolUse (chạy Python qua Node) mỗi lần đọc/ghi file, script crawl, extension tùy chọn gọi API bên thứ ba khi có key. Cài bằng lệnh `/plugin` (chỉ người dùng gõ được) — xem SKILL_REGISTRY |
| WebMCP tools (GoogleChromeLabs/webmcp-tools) | — | Apache-2.0 | Inspector/Evals: chưa chạy (cần Chrome có WebMCP + API key mô hình) |
