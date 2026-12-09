# Bản đồ kiến trúc FUDII

> Khảo sát gốc ngày 04/12/2026; cập nhật phần B2B sau Task #4 ngày 07/12/2026. Phần "Hiện trạng" là **đã xác minh** từ file trong repo; phần "Định hướng" là **chưa có code**.

## Hiện trạng (đã xác minh)

Repo `b2b_b2c` gồm thư mục `b2b/` và `b2c/` (đang trống). Từ issue #4, `b2b/` là monorepo pnpm có **MVP chạy được**: Web B2B (Next.js, `apps/web-b2b`), Web Admin và Web Creator (React + Vite, `apps/web-admin`, `apps/web-creator`), 3 package dùng chung (`packages/`), backend FastAPI (`backend/`), Docker Compose + NGINX — chi tiết: [b2b/docs/architecture/](../../b2b/docs/architecture/README.md), quyết định: [ADR 0003](adr/0003-kien-truc-mvp-b2b.md).

Đối chiếu trạng thái từng yêu cầu sau khi PR #6 merge: [Architecture Gap Analysis](../../b2b/docs/architecture/post-task-4-gap-analysis.md). Ranh giới AI SEO & Growth Agent là [ADR 0004 (đề xuất)](adr/0004-ranh-gioi-ai-seo-growth-agent.md); LangGraph và module Website & SEO chưa chạy.

Các file **prototype HTML** (bảng dưới) nằm trong `b2b/references/` làm tài liệu tham khảo thiết kế (ánh xạ sang route: [b2b/docs/architecture/html-mapping.md](../../b2b/docs/architecture/html-mapping.md)). `TaiKhoan_dieu-hanh.html` đã gỡ (không dùng). Mỗi file tự chứa HTML + CSS + JavaScript + ảnh base64; dữ liệu demo nằm trong `localStorage`, không gọi API.

| File | Nội dung | Kích thước |
|---|---|---|
| `Management.html` | **FUDII OS v6 – Omni-channel AI & Operations Workspace**: SPA 2 vai trò `admin` và `ctv` (cộng tác viên) | ~1 MB |
| `TaiKhoan_<ngành>.html` ×11 | Trang tài khoản **FOOD2BIZ** theo ngành: `sieu-thi-mini, tap-hoa, me-be, nhap-khau, nha-hang, cafe, khach-san, bep-an, dai-ly, chuyen-gia-khu-vuc, nha-may`. Bản xem riêng (`window.__STANDALONE`): link sang trang khác chỉ hiện thông báo | ~0.8 MB/file |
| `Langding_page.html` | "FUDII Food Solutions v8 · Bản xem toàn diện (1 file)" — website đầy đủ gộp 1 file, có catalogue lật trang | ~26 MB |
| `Langding_page_v2.html` | "FOOD2BIZ v17 · Bản xem toàn diện (1 file)" | ~28 MB |

Ghi chú: tên file viết "Langding" (không phải "Landing") — giữ nguyên cho tới khi Technical Lead quyết định đổi tên. Thư mục `b2c/` đang trống (git không lưu thư mục rỗng — sẽ xuất hiện trên GitHub khi có file đầu tiên).

### Menu FUDII OS (`const NAV` trong Management.html)
- **admin**: Tổng quan · Trung tâm điều hành · AI Copilot · *Bán hàng* (Đơn hàng, Vận chuyển, POS, Hội thoại đa kênh, Livestream & Social) · *Hàng hóa* (Sản phẩm, Tồn kho & kho hàng, Nhập hàng & NCC) · *Khách hàng* (CRM, Tích điểm & hạng, Đánh giá) · *Marketing* (Khuyến mãi, Chiến dịch & tự động) · *Kênh bán* (Kênh bán & sàn TMĐT, Website & SEO) · *Tài chính & báo cáo* (Sổ quỹ & công nợ, Hóa đơn điện tử, Báo cáo kinh doanh) · *Cộng tác viên* (Tổng quan, Chương trình hoa hồng, Danh sách, Khách tiềm năng, Giao dịch, Thanh toán, Xếp hạng, Tăng trưởng, Loyalty, Tài nguyên bán hàng, Quà tặng, AI Hub) · *Hệ thống* (Thiết lập vận hành, Tự động hóa Flow, Nhân viên & phân quyền, Cấu hình, Hướng dẫn).
- **ctv**: Tổng quan · Trợ lý AI · Liên kết & mã QR · Sản phẩm & hoa hồng · Trang giới thiệu · Khách hàng tiềm năng · Đơn hàng & hoa hồng · Khách hàng của tôi · Thanh toán · Thưởng KPI & referral · Hạng & điểm · Quà tặng · Tài nguyên · Mời CTV mới · Hồ sơ & hợp đồng.
- Vai trò nhân viên (`const ROLES`): Chủ shop/Admin, Trưởng nhóm Sales B2B, Kế toán, Marketing, CSKH/Chat, Thủ kho, Thu ngân.

Tìm nhanh trong file lớn: `Grep "const NAV=" b2b/references/management/Management.html`, `Grep "<h2" b2b/references/account-templates/TaiKhoan_cafe.html`.

## Module registry

Nguồn máy đọc được: `.github/fcdf/team.json` (đường dẫn, người phụ trách, mức rủi ro). Bảng dưới để người đọc:

| Module | Đường dẫn | Rủi ro | Trạng thái |
|---|---|---|---|
| `management-os` | `b2b/references/management/` | medium | tham khảo |
| `account-dashboards` | `b2b/references/account-templates/` | medium | tham khảo |
| `landing` | `b2b/references/landing/`, `b2b/references/architecture/` | low | tham khảo |
| `docs` | `docs/`, `CLAUDE.md` | low | đang dùng |
| `framework` | `.claude/`, `.github/`, `scripts/development/` | high | FCDF |
| `b2b-web` | `b2b/apps/web-b2b/` | medium | MVP |
| `b2b-admin` | `b2b/apps/web-admin/` | medium | MVP |
| `b2b-creator` | `b2b/apps/web-creator/` | medium | MVP |
| `b2b-shared` | `b2b/packages/`, cấu hình pnpm/TS/ESLint gốc của `b2b/` | medium | MVP |
| `b2b-backend` | `b2b/backend/` (vùng nhạy cảm: `modules/auth/`, `modules/users/`, `core/security.py`, `core/config.py`, `core/middleware.py`, `alembic/`, `integrations/`) | medium | MVP |
| `b2b-infra` | `b2b/compose.yaml`, `b2b/infra/`, `b2b/backend/Dockerfile`, `b2b/.env.example`, `b2b/lighthouserc.cjs`, `b2b/unlighthouse.config.ts`, `.github/workflows/b2b-ci.yml` | high | MVP |

Người phụ trách module: điền `owners`/`members[].modules` trong team.json → `fcdf.mjs codeowners --write` sinh `.github/CODEOWNERS`.

## Định hướng (phần chưa có code — không tự triển khai khi chưa có issue được duyệt)

```
Người dùng ──> Next.js/React (frontend) ──> FastAPI (backend) ──> PostgreSQL
                                     │            └──> Redis (cache/queue) ──> Background workers
                                     └── NGINX, Docker
Tích hợp: Haravan (qua website bán hàng của PKG), Facebook, TikTok, Zalo, Email
Ngoài phạm vi hiện tại: Ecomobi, cổng thanh toán ngân hàng — mua hàng điều hướng về website bán hàng của doanh nghiệp
```

Sơ đồ trên đã có khung chạy được trong `b2b/` (issue #4). Module nghiệp vụ, tích hợp thật, AI, cấu hình production vẫn là định hướng — xem mục "Chưa làm" trong [b2b/docs/architecture/README.md](../../b2b/docs/architecture/README.md).
