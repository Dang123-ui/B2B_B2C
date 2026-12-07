# Xác thực, phân quyền và điều hướng 3 web

Một hệ thống đăng nhập cho cả 3 web; **backend quyết định quyền** — frontend, URL hay tham số WebMCP không bao giờ được tin.

## Khái niệm
| Khái niệm | Lưu ở | Ghi chú |
|---|---|---|
| User | `users` | email (duy nhất, chữ thường), mật khẩu Argon2, họ tên, SĐT |
| Role | `users.role` | `admin`, `staff` (Web Admin, **không đăng ký công khai**, tạo bằng CLI) · `business` (Web B2B) · `kol`, `koc`, `ctv` (Web Creator) |
| Permission | `modules/users/roles.py` | `admin:access`, `accounts:manage`, `content:manage`, `portal:access`, `creator:access` |
| Account Status | `users.status` | `pending` → `active` / `rejected` / `suspended` |
| Organization | `organizations` + `memberships` | doanh nghiệp của tài khoản `business` (owner); trạng thái đổi cùng tài khoản |
| Business Type | `organizations.business_type` | 11 mã trong `modules/organizations/business_types.py` |
| Data Scope | theo organization | `/portal` và module nghiệp vụ sau này **chỉ** lấy doanh nghiệp của người đăng nhập, không nhận `organization_id` từ client |

## Luồng
```mermaid
sequenceDiagram
  participant U as Người dùng
  participant B as Web B2B
  participant A as API
  participant M as Web Admin
  U->>B: /dang-ky (chọn loại tài khoản → form tương ứng)
  B->>A: POST /auth/register
  A-->>B: 201 pending (tạo user + organization nếu là doanh nghiệp)
  M->>A: GET /admin/accounts?status=pending → POST /approve
  U->>B: /dang-nhap
  B->>A: POST /auth/login (cookie fudii_session)
  A-->>B: Me {home_app, home_url, organization}
  alt home_app = b2b
    B->>U: /tai-khoan → GET /portal → dashboard theo loại hình
  else admin / creator
    B->>U: chuyển sang home_url (Web Admin / Web Creator)
  end
```
- Đăng nhập ở web nào cũng được; mỗi web có `RequireAuth app="…"` (`@fudii/auth-client`) chuyển người dùng về đúng web của họ.
- Tài khoản `pending`: đăng nhập được, thấy thông báo thẩm định; API nghiệp vụ trả 403. `rejected`/`suspended`: không đăng nhập được; phiên đang mở mất hiệu lực ngay.
- Xác minh email/SĐT ⏳ (chưa chọn nhà cung cấp email/SMS).

## Phiên & bảo mật
- **Phiên phía server**: cookie `fudii_session` (HttpOnly, SameSite=Lax, Secure khi production) chứa mã ngẫu nhiên 256-bit; Redis lưu theo SHA-256 của mã, TTL `SESSION_TTL_HOURS`. Đăng xuất xóa phiên.
- **CSRF** (`core/middleware.py`, theo OWASP): mọi POST/PUT/PATCH/DELETE vào `/api/` phải có header `x-fudii-csrf: 1` (trang khác không gửi được header tự đặt khi không có CORS) và `Origin` (nếu có) thuộc `TRUSTED_ORIGINS`.
- **Nhiều subdomain production**: `SESSION_COOKIE_DOMAIN=.ten-mien.vn`, `TRUSTED_ORIGINS` = 3 origin thật, `APP_URL_*` = 3 địa chỉ thật. Backend từ chối khởi động production nếu cookie không Secure hoặc còn origin localhost.
- Đăng nhập sai và email không tồn tại trả cùng thông điệp, cùng thời gian xử lý (chống dò tài khoản).
- Test: `backend/tests/test_auth.py`, `test_permissions.py` (ma trận 6 role, cô lập doanh nghiệp, CSRF, khóa tài khoản).

## Route theo web
| Web | Công khai | Cần đăng nhập |
|---|---|---|
| B2B `:8080` | `/`, `/san-pham…`, `/danh-muc…`, `/giai-phap…`, `/ecatalogue…`, `/cong-thuc…`, `/goc-am-thuc…`, `/lien-he`, `/dang-nhap`, `/dang-ky` | `/tai-khoan` (business, active) |
| Admin `:8081` | `/dang-nhap` | `/`, `/tai-khoan`, `/tich-hop` (admin/staff) |
| Creator `:8082` | `/dang-nhap` (đăng ký ở Web B2B) | `/` (kol/koc/ctv) |
