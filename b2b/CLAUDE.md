# FUDII B2B — quy tắc riêng khi làm việc trong `b2b/`

Bổ sung cho `../CLAUDE.md` (quy tắc chung, FCDF). Chạy/kiểm thử: `README.md`. Kiến trúc: `docs/architecture/`.

## Kiến trúc (không tự đổi ngoài issue được duyệt)
- Đúng **3 web**: `apps/web-b2b` (Next.js — công khai + dashboard 11 loại hình), `apps/web-admin`, `apps/web-creator` (React + Vite, file tĩnh). Không thêm web thứ tư, không làm website riêng cho từng loại hình.
- **1 backend** FastAPI (`backend/app/modules/*`), 1 PostgreSQL, 1 Redis. Module chỉ gọi hàm công khai của module khác. Không microservice, Kafka, Kubernetes, vector DB, API gateway.
- Dùng chung: `packages/ui` (shadcn — thêm component bằng `pnpm dlx shadcn@4.24.1 add <tên>` trong `packages/ui`), `packages/api-client` (mọi lời gọi API), `packages/auth-client` (đăng nhập, `RequireAuth`).
- Không checkout/thanh toán, Haravan, Ecomobi. Nút "Mua" dẫn sang website trong `COMMERCE_HOSTS`. Không hardcode AWS/OpenRouter/nhà cung cấp AI.
- `references/` chỉ để tham khảo, **không sửa, không Read cả file** (Grep + offset). Dữ liệu công khai lấy qua `backend/scripts/extract_reference.py` — không bao giờ trích giá sỉ, hoa hồng, danh sách người.

## Bảo mật & dữ liệu
- Backend quyết định quyền: mọi endpoint riêng tư dùng `require_permission(...)`; dữ liệu doanh nghiệp lọc theo organization của người đăng nhập, **không nhận `organization_id` từ client**.
- Request ghi phải có header `x-fudii-csrf: 1` (api-client tự thêm). Không bật CORS.
- Không đưa giá/review/tồn kho giả vào trang, API công khai hay JSON-LD. Không demo data trong production (`SEED_REFERENCE_DATA=false`).
- Sửa `modules/auth`, `modules/users`, `core/security.py`, `core/config.py`, `core/middleware.py`, migration, Docker/CI = **rủi ro cao** (cần `scope:approved`).

## Trang công khai Web B2B — bắt buộc (chi tiết: `docs/architecture/seo-geo-standards.md`)
Server Component + `generateMetadata` → `pageMetadata()` · 1 H1 · `<Breadcrumbs>` · JSON-LD từ `lib/seo/structured-data.ts` (schema-dts) · `next/image` có `alt` · 404 bằng `orNotFound()` · trang mới tự vào sitemap qua `index-entries` · không index khu riêng tư.

## WebMCP (chi tiết: `docs/architecture/webmcp-tools.md`)
Tool định nghĩa trong `apps/web-b2b/src/lib/webmcp/tools.ts` (Zod → JSON Schema), đăng ký theo trang bằng `<AgentTools names=[...]>`. Chỉ thêm tool khi nghiệp vụ đã chạy thật; chỉ đọc/tính toán; hành động có tác động ngoài cần xác nhận người dùng; không tool thanh toán/đổi quyền/xóa/SQL/HTTP tùy ý. Thêm tool = thêm test trong `tools.test.ts`.

## Trước khi gửi PR
1. Backend: `ruff check . && ruff format --check . && pytest -q` (trong `backend/`).
2. Frontend: `pnpm run lint && pnpm run format:check && pnpm run typecheck && pnpm run test && pnpm run build`.
3. Sửa trang công khai: chạy stack Docker → `pnpm seo:lhci` (SEO/A11y ≥ 95). Có Claude SEO thì chạy `/seo page <url>`; ghi kết quả vào PR.
4. Đổi model → migration (`alembic revision --autogenerate`) có `downgrade`, thử lên/xuống.
5. Đổi API/quyền/module → cập nhật `docs/architecture/` trong cùng PR.
