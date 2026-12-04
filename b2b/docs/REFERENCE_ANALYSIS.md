# Phân tích file tham khảo (04/12/2026)

Các file HTML trong `b2b/` là **bản thiết kế ý tưởng**: dữ liệu, số liệu, chatbot trong đó là minh họa, không phải đặc tả đã kiểm chứng. Giữ nguyên tại chỗ (FCDF và tài liệu đang tham chiếu đường dẫn); chỉ đọc để tham khảo.

## 1. Landing Page — `Langding_page_v2.html` (FOOD2BIZ v17)

File 28 MB là một "hệ thống file ảo": thẻ `<script id="vfs">` chứa **388 file, 224 trang HTML**, hiển thị qua iframe. Nhóm trang:

| Nhóm | Ví dụ | Hướng xử lý trong Web B2B |
|---|---|---|
| Trang chủ, giới thiệu | `index.html`, `ve-food2biz.html` | Landing `/` |
| Giải pháp theo mô hình | `giai-phap/<nhóm>.html` (Smart Shelf, Menu Studio & Recipe Costing…) | Trang giải pháp theo nhóm, dùng chung cấu hình 12 nhóm |
| Danh mục, sản phẩm, eCatalogue | `danh-muc/*` (13), `san-pham/*` (131), `ecatalogue/*` (5) | Catalog đọc từ backend (module `catalog` — chưa làm) |
| Công thức món (định lượng, giá vốn) | `cong-thuc/*` (17) | Nội dung + Recipe Costing (chưa làm) |
| Dashboard xem thử | `dashboard/*` (13) | Tham khảo thêm cho Business Portal |
| Báo giá, đặt hàng | `bao-gia.html`, `nhap-hang.html`, `dat-hang.html` | **Chỉ** yêu cầu báo giá / chuyển sang website bán hàng của doanh nghiệp — không có thanh toán nội bộ |
| Đăng ký & xác minh đối tác | `dang-ky-doi-tac.html`, `doi-tac/index.html` | Luồng đăng ký → tạo tài khoản `business` + nhóm khách hàng |
| Tài khoản | `tai-khoan.html`, `tai-khoan/<nhóm>.html` (12) | Business Portal |
| Nội dung | `goc-am-thuc/*` (10), chính sách, dữ liệu cá nhân | Trang nội dung tĩnh |

Màu theo nhóm (`window.FUDII_ACC`) đã đưa vào cấu hình nhóm ở backend.

## 2. `Management.html` (FUDII OS v6) → Web quản trị + Web Affiliate

SPA có 2 không gian (`const NAV`):

- **admin → Web quản trị**: Tổng quan, Trung tâm điều hành, AI Copilot, Bán hàng, Hàng hóa, Khách hàng, Marketing, Kênh bán, Tài chính & báo cáo, *Cộng tác viên* (quản lý chương trình — thuộc quản trị), Hệ thống. Vai trò nhân viên trong file: Chủ shop/Admin, Trưởng nhóm Sales B2B, Kế toán, Marketing, CSKH, Thủ kho, Thu ngân → hiện gộp thành `admin`/`staff`, tách permission khi làm từng module.
- **ctv → Web Affiliate**: Tổng quan, Trợ lý AI, Liên kết & mã QR, Sản phẩm & hoa hồng, Trang giới thiệu, Khách hàng tiềm năng, Đơn hàng & hoa hồng, Khách hàng của tôi, Thanh toán, Thưởng KPI & referral, Hạng & điểm, Quà tặng, Tài nguyên, Mời CTV mới, Hồ sơ & hợp đồng. KOL/KOC/CTV dùng chung, khác nhau bằng role.

## 3. 12 trang `TaiKhoan_*.html` → Business Portal

So sánh trực tiếp (bỏ dòng ảnh base64): **cùng một khung giao diện, cùng số dòng mã**. Chỉ khác cấu hình:

| Điểm chung (một giao diện) | Khác theo nhóm (cấu hình) |
|---|---|
| Đầu trang tài khoản: biểu tượng, tên đơn vị, nhãn "đã xác minh", phạm vi dữ liệu | Biểu tượng, tên nhóm, chức danh người dùng, câu mô tả |
| Tab: Tổng quan · Đơn hàng · Chứng từ · Hồ sơ & xác minh · Phân quyền | Tab nào được bật (vd. Nhà máy không có Đơn hàng; Điều hành chỉ có Tổng quan + Phân quyền) |
| Tổng quan: "Việc cần làm hôm nay", "AI Insights", "Hỏi dữ liệu" | Bộ lọc (nhà phân phối / nhãn hàng / kỳ), câu hỏi gợi ý, chỉ số |
| Hồ sơ: vai trò đăng ký, hồ sơ pháp lý, ký hợp đồng điện tử | Màu nhấn |
| "Ai được xem dữ liệu nào?" | Câu mô tả phạm vi dữ liệu (vd. nhãn hàng chỉ thấy số tổng hợp) |

→ Đã làm: `backend/app/modules/business/segments.py` (12 nhóm: mã, tên, biểu tượng, chức danh, mô tả, màu, tab) + 1 giao diện `apps/web-b2b/app/portal/[segment]`. Thêm sau vào cấu hình: bộ lọc, câu hỏi gợi ý, chỉ số, mô tả phạm vi dữ liệu.

| Mã | Nhóm | Tab |
|---|---|---|
| `sieu-thi-mini`, `tap-hoa`, `me-be`, `nhap-khau`, `nha-hang`, `cafe`, `khach-san`, `bep-an`, `dai-ly` | Khách hàng doanh nghiệp (có màu riêng) | cả 5 |
| `nha-may` | Nhà máy · Nhãn hàng | không có Đơn hàng |
| `chuyen-gia-khu-vuc` | Chuyên gia Phát triển Khu vực | không có Chứng từ |
| `dieu-hanh` | Điều hành FOOD2BIZ | Tổng quan + Phân quyền |

## Câu hỏi nghiệp vụ còn mở

1. **`dieu-hanh`** (Ban điều hành, xem toàn nền tảng) giống người dùng nội bộ hơn là khách hàng — có chuyển sang Web quản trị không?
2. **`chuyen-gia-khu-vuc`** (thu nhập theo bậc, chăm sóc điểm bán) giống đối tác/affiliate — giữ ở Business Portal hay chuyển sang Web Affiliate?
3. `Langding_page.html` (v8) còn dùng không, hay chỉ tham khảo v2?
4. Quy tắc tính hoa hồng KOL/KOC/CTV (căn cứ, thời điểm ghi nhận, đơn hủy/trả).
