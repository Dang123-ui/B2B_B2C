# Chi tiết luồng làm việc (đọc khi cần)

## Câu hỏi nên / không nên hỏi người Non-Tech
- Nên hỏi: ai được dùng chức năng, quy tắc nghiệp vụ (tính hoa hồng thế nào, trạng thái nào được hủy), nội dung chữ hiển thị, ưu tiên giữa hai lựa chọn giao diện, deadline (chỉ khi họ đang giao việc).
- Không hỏi: tên nhánh, cấu trúc thư mục, cách đặt tên biến, framework, lệnh git, chạy test nào — tự quyết theo DEVELOPMENT_RULES.md.
- Hỏi một câu mỗi lần, có gợi ý lựa chọn.

## Chức năng mới (Standard)
1. `fudii-ba` chuyển mô tả thành: mục tiêu, user story, nhóm người dùng, luồng, tiêu chí nghiệm thu (Given/When/Then), phạm vi module, phụ thuộc, rủi ro, câu hỏi còn mở.
2. Hỏi người dùng các câu hỏi còn mở (chỉ nghiệp vụ). Ghi tóm tắt + AC vào issue.
3. Kiểm tra chức năng tương tự đã có (Grep trong file prototype/module) để tái sử dụng cấu trúc và class CSS.
4. Kế hoạch ngắn → triển khai từng bước → xem trước → `fudii-qa` → `fudii-guard` → skill `submit`.

## Giao diện theo ảnh
1. Đọc ảnh người dùng gửi; mô tả lại bằng lời những gì sẽ đổi (bố cục, màu, chữ) để họ xác nhận nếu mơ hồ.
2. Dùng biến màu/font trong DESIGN_SYSTEM.md, không mã màu mới tùy tiện. Có đủ trạng thái loading/empty/error/success, responsive, tương phản đủ, điều hướng bàn phím.
3. Xem trước: prototype mở trực tiếp file HTML (`start <file>` trên Windows, `open <file>` trên macOS). Nếu có `playwright-cli`: `playwright-cli open file:///<đường dẫn>` rồi `playwright-cli screenshot` cho desktop và mobile.
4. Người dùng chỉnh nhiều lần → sửa tiếp trên **cùng nhánh**, không tạo bản/nhánh mới mỗi lần.

## Sửa lỗi
1. Tái hiện (bước, trang, dữ liệu). Thu thập lỗi console/log.
2. Tìm nguyên nhân gốc; không che lỗi bằng hardcode, bỏ validation, xóa test, nuốt exception.
3. Sửa → kiểm tra lại đúng kịch bản lỗi + các chức năng liên quan (regression).

## Thiếu API / phụ thuộc nhóm khác
1. `fcdf.mjs find` tìm việc Backend tương ứng; chưa có → `assign --to <người phụ trách backend> --type feature --module <m>` với mô tả **API contract** cần (method, path, input, output, lỗi).
2. `fcdf.mjs depend <việc của mình> --on <việc backend>`; nếu không làm tiếp được: `update <số> --status blocked --note "Chờ #<số>"`.
3. Có thể làm tiếp với dữ liệu giả **chỉ ở local**, đánh dấu rõ trong code (TODO + số issue), không gửi PR dùng mock cho production.

## Prototype HTML hiện tại
- Một file chứa cả HTML/CSS/JS; dữ liệu demo lưu localStorage. Thay đổi nên nhỏ, đúng chỗ; tìm vị trí bằng Grep (vd. `const NAV=` trong b2b/references/management/Management.html). Code ứng dụng thật nằm trong b2b/apps và b2b/backend.
- Các file `TaiKhoan_*.html` có cấu trúc giống nhau: sửa một trang thì kiểm tra có cần sửa đồng bộ các trang còn lại không và hỏi người dùng.
