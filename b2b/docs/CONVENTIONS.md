# Quy ước phát triển FUDII B2B

Quy trình chung (issue, nhánh, PR, rủi ro, review): [DEVELOPMENT_RULES](../../docs/development/DEVELOPMENT_RULES.md). Tài liệu này chỉ thêm phần riêng cho `b2b/`.

## Ngôn ngữ
- **Code, tên biến/hàm/bảng/endpoint: tiếng Anh** (`business_segment`, `/business/portal`).
- **Giao diện, thông báo lỗi cho người dùng, tài liệu, comment giải thích nghiệp vụ: tiếng Việt.**
- Mã nhóm khách hàng giữ dạng slug tiếng Việt không dấu như tên file tham khảo (`sieu-thi-mini`).

## Backend (Python 3.12, FastAPI)
- Module nghiệp vụ trong `app/modules/<tên>/`: `models.py` (SQLAlchemy), `schemas.py` (Pydantic, dữ liệu vào/ra API), `router.py` (endpoint). Không đọc thẳng bảng của module khác.
- Mọi endpoint cần đăng nhập dùng `Depends(current_user)` hoặc `Depends(require_permission(...))`. Không tin role/quyền do client gửi.
- Đổi model ⇒ thêm migration Alembic (có `downgrade`) trong cùng PR. Migration là **rủi ro cao**.
- Cấu hình/khóa chỉ qua biến môi trường (`app/core/config.py`), thêm biến mới vào `.env.example` với giá trị mẫu an toàn.
- Gọi dịch vụ ngoài, việc chậm, việc định kỳ ⇒ task Celery (`app/worker/`).
- Kiểm tra: `ruff check`, `ruff format`, `pytest` (test dùng SQLite trong bộ nhớ; thêm test cho logic mới, đặc biệt phân quyền).

## Frontend (Next.js App Router, TypeScript)
- Gọi API chỉ qua `@fudii/api-client` (đường dẫn tương đối `/api/v1`), không hardcode `localhost`.
- Component dùng cho ≥ 2 web ⇒ `packages/ui`; chỉ dùng cho 1 web ⇒ để trong web đó.
- Màu/khoảng cách lấy từ CSS variable trong `packages/ui/src/styles.css` (theo DESIGN_SYSTEM.md); màu riêng nhóm khách hàng lấy từ cấu hình nhóm (`--accent`).
- Chuyển trang nội bộ dùng `next/link`. Chữ hiển thị tiếng Việt, có `lang="vi"`, nút/tab có nhãn cho trình đọc màn hình.
- Kiểm tra: `npm run lint`, `format:check`, `typecheck`, `build`.

## Thư viện mới
Thêm thư viện (npm/pip) là thay đổi **MEDIUM**: ghi lý do trong PR, ghim phiên bản chính xác, cập nhật lockfile (`package-lock.json`) / `requirements*.txt`.
