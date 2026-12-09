# Bối cảnh nghiệp vụ FUDII

Tách rõ ba loại thông tin. Không đưa suy đoán vào mục "đã xác minh"; khi có quyết định mới, ghi kèm nguồn (issue/PR/ADR).

## 1. Đã xác minh từ prototype
- **FUDII OS** (Management.html) phục vụ chủ shop và nhân viên (Admin, Trưởng nhóm Sales B2B, Kế toán, Marketing, CSKH/Chat, Thủ kho, Thu ngân) và **cộng tác viên (CTV)** với không gian riêng.
- Năng lực thể hiện trong menu: bán hàng đa kênh (đơn, vận chuyển, POS, hội thoại, livestream/social), hàng hóa & nhà cung cấp, CRM & loyalty, marketing tự động, kênh bán/sàn TMĐT, tài chính (sổ quỹ, công nợ, hóa đơn điện tử, báo cáo), chương trình CTV (hoa hồng, giao dịch, thanh toán, xếp hạng, quà tặng, AI Hub), AI Copilot.
- **FOOD2BIZ** (TaiKhoan_*.html) có trang tài khoản cho 12 nhóm khách hàng doanh nghiệp: siêu thị mini, tạp hóa, mẹ & bé, nhập khẩu, nhà hàng, café/trà, khách sạn, bếp ăn, đại lý, chuyên gia khu vực, nhà máy, điều hành. Mỗi trang có: việc cần làm hôm nay, AI Insights, hỏi dữ liệu, phân quyền xem dữ liệu.
- Website/landing (`FOOD2BIZ_v17_Feedback_8-12.html`) nhắc nhiều tới PKG, Zalo, KOL/KOC, cộng tác viên, nhà cung cấp; có catalogue sản phẩm dạng lật trang.

## 2. Định hướng (từ yêu cầu dự án, chưa có trong code)
- Nhóm người dùng: doanh nghiệp B2B, nhà cung cấp, cộng tác viên, KOL/KOC, quản trị hệ thống.
- Mua hàng **điều hướng về website bán hàng của doanh nghiệp (PKG, nền Haravan)**. Không xử lý thanh toán trong FUDII.
- **Ngoài phạm vi hiện tại**: Ecomobi, cổng thanh toán ngân hàng.
- Tích hợp dự kiến: Haravan (qua website PKG), Facebook, TikTok, Zalo, Email.

## 3. Câu hỏi mở (cần người có thẩm quyền quyết định — tạo issue `type:question`)
- Thương hiệu chính thức cho từng sản phẩm: "FUDII", "FUDII OS", "FOOD2BIZ" dùng ở đâu?
- ~~Bản landing nào đang dùng?~~ Đã chốt 09/12/2026 (#12): `FOOD2BIZ_v17_Feedback_8-12.html` (FOOD2BIZ v17 Feedback 8.12); bản v8 và v17 cũ đã gỡ khỏi repo.
- Quy tắc tính hoa hồng CTV/KOL/KOC (căn cứ, thời điểm ghi nhận, đối soát khi đơn hủy/trả).
- Ma trận phân quyền chính thức theo vai trò.
- Thứ tự ưu tiên chuyển prototype sang Next.js/FastAPI.

Quy tắc hoa hồng, doanh thu, phân quyền là **rủi ro cao**: mọi thay đổi cần Technical Lead duyệt phạm vi (`scope:approved`) và ghi quyết định vào ADR.
