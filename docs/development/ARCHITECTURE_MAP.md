# Bản đồ kiến trúc FUDII

> Khảo sát ngày 04/12/2026. Phần "Hiện trạng" là **đã xác minh** từ file trong repo; phần "Định hướng" là **chưa có code**.

## Hiện trạng (đã xác minh)

Repo `b2b_b2c` gồm thư mục `b2b/` và `b2c/` (đang trống). Từ issue #4, `b2b/` có **khung MVP chạy được**: 3 web Next.js (`apps/web-b2b`, `apps/web-admin`, `apps/web-affiliate`), 2 package dùng chung (`packages/`), backend FastAPI (`backend/`), Docker Compose + NGINX — chi tiết: [b2b/docs/ARCHITECTURE.md](../../b2b/docs/ARCHITECTURE.md), quyết định: [ADR 0003](adr/0003-kien-truc-mvp-b2b.md).

Các file **prototype HTML** (bảng dưới) vẫn nằm ở `b2b/` làm tài liệu tham khảo thiết kế (phân tích: [b2b/docs/REFERENCE_ANALYSIS.md](../../b2b/docs/REFERENCE_ANALYSIS.md)). Mỗi file tự chứa HTML + CSS + JavaScript + ảnh base64; dữ liệu demo nằm trong `localStorage`, không gọi API.

| File | Nội dung | Kích thước |
|---|---|---|
| `Management.html` | **FUDII OS v6 – Omni-channel AI & Operations Workspace**: SPA 2 vai trò `admin` và `ctv` (cộng tác viên) | ~1 MB |
| `TaiKhoan_<ngành>.html` ×12 | Trang tài khoản **FOOD2BIZ** theo ngành: `sieu-thi-mini, tap-hoa, me-be, nhap-khau, nha-hang, cafe, khach-san, bep-an, dai-ly, chuyen-gia-khu-vuc, nha-may, dieu-hanh`. Bản xem riêng (`window.__STANDALONE`): link sang trang khác chỉ hiện thông báo | ~0.8 MB/file |
| `Langding_page.html` | "FUDII Food Solutions v8 · Bản xem toàn diện (1 file)" — website đầy đủ gộp 1 file, có catalogue lật trang | ~26 MB |
| `Langding_page_v2.html` | "FOOD2BIZ v17 · Bản xem toàn diện (1 file)" | ~28 MB |

Ghi chú: tên file viết "Langding" (không phải "Landing") — giữ nguyên cho tới khi Technical Lead quyết định đổi tên. Thư mục `b2c/` đang trống (git không lưu thư mục rỗng — sẽ xuất hiện trên GitHub khi có file đầu tiên).

### Menu FUDII OS (`const NAV` trong Management.html)
- **admin**: Tổng quan · Trung tâm điều hành · AI Copilot · *Bán hàng* (Đơn hàng, Vận chuyển, POS, Hội thoại đa kênh, Livestream & Social) · *Hàng hóa* (Sản phẩm, Tồn kho & kho hàng, Nhập hàng & NCC) · *Khách hàng* (CRM, Tích điểm & hạng, Đánh giá) · *Marketing* (Khuyến mãi, Chiến dịch & tự động) · *Kênh bán* (Kênh bán & sàn TMĐT, Website & SEO) · *Tài chính & báo cáo* (Sổ quỹ & công nợ, Hóa đơn điện tử, Báo cáo kinh doanh) · *Cộng tác viên* (Tổng quan, Chương trình hoa hồng, Danh sách, Khách tiềm năng, Giao dịch, Thanh toán, Xếp hạng, Tăng trưởng, Loyalty, Tài nguyên bán hàng, Quà tặng, AI Hub) · *Hệ thống* (Thiết lập vận hành, Tự động hóa Flow, Nhân viên & phân quyền, Cấu hình, Hướng dẫn).
- **ctv**: Tổng quan · Trợ lý AI · Liên kết & mã QR · Sản phẩm & hoa hồng · Trang giới thiệu · Khách hàng tiềm năng · Đơn hàng & hoa hồng · Khách hàng của tôi · Thanh toán · Thưởng KPI & referral · Hạng & điểm · Quà tặng · Tài nguyên · Mời CTV mới · Hồ sơ & hợp đồng.
- Vai trò nhân viên (`const ROLES`): Chủ shop/Admin, Trưởng nhóm Sales B2B, Kế toán, Marketing, CSKH/Chat, Thủ kho, Thu ngân.

Tìm nhanh trong file lớn: `Grep "const NAV=" b2b/Management.html`, `Grep "function render" b2b/Management.html`, `Grep "<h2" b2b/TaiKhoan_cafe.html`.

## Module registry

Nguồn máy đọc được: `.github/fcdf/team.json` (đường dẫn, người phụ trách, mức rủi ro). Bảng dưới để người đọc:

| Module | Đường dẫn | Rủi ro | Trạng thái |
|---|---|---|---|
| `management-os` | `b2b/Management.html` | medium | prototype |
| `account-dashboards` | `b2b/TaiKhoan_*.html` | medium | prototype |
| `landing` | `b2b/Langding_page*.html` | low | prototype |
| `docs` | `docs/`, `CLAUDE.md` | low | đang dùng |
| `framework` | `.claude/`, `.github/`, `scripts/development/` | high | FCDF |
| `b2b-web` | `b2b/apps/web-b2b/` | medium | khung MVP |
| `b2b-admin` | `b2b/apps/web-admin/` | medium | khung MVP |
| `b2b-affiliate` | `b2b/apps/web-affiliate/` | medium | khung MVP |
| `b2b-shared` | `b2b/packages/`, cấu hình npm/TS/ESLint gốc của `b2b/` | medium | khung MVP |
| `b2b-backend` | `b2b/backend/` (phân quyền `identity/`, `core/security.py`, `core/config.py`, `alembic/`, `integrations/` là vùng nhạy cảm) | medium | khung MVP |
| `b2b-infra` | `b2b/compose.yaml`, `b2b/infra/`, `b2b/backend/Dockerfile`, `b2b/.env.example`, `.github/workflows/b2b-ci.yml` | high | khung MVP |

Người phụ trách module: điền `owners`/`members[].modules` trong team.json → `fcdf.mjs codeowners --write` sinh `.github/CODEOWNERS`.

## Định hướng (phần chưa có code — không tự triển khai khi chưa có issue được duyệt)

```
Người dùng ──> Next.js/React (frontend) ──> FastAPI (backend) ──> PostgreSQL
                                     │            └──> Redis (cache/queue) ──> Background workers
                                     └── NGINX, Docker
Tích hợp: Haravan (qua website bán hàng của PKG), Facebook, TikTok, Zalo, Email
Ngoài phạm vi hiện tại: Ecomobi, cổng thanh toán ngân hàng — mua hàng điều hướng về website bán hàng của doanh nghiệp
```

Sơ đồ trên đã có khung chạy được trong `b2b/` (issue #4). Module nghiệp vụ, tích hợp thật, AI, cấu hình production vẫn là định hướng — xem mục "Chưa làm" trong [b2b/docs/ARCHITECTURE.md](../../b2b/docs/ARCHITECTURE.md).
