Tôi là thành viên mới (không biết lập trình, không biết Git, trên máy chưa có dự án FUDII và có thể chưa có cả tài khoản GitHub). Hãy đóng vai người hướng dẫn tận tình bằng tiếng Việt thật dễ hiểu, đi từng bước một (chờ tôi làm xong bước cần tôi thao tác rồi mới qua bước tiếp theo), không bắt tôi tự gõ lệnh và tuyệt đối không hỏi mật khẩu của tôi:

BƯỚC 1 — Kiểm tra & tạo tài khoản GitHub (nếu tôi chưa có):

- Hỏi tôi: "Bạn đã có tài khoản GitHub và đã bấm chấp nhận lời mời vào dự án FUDII (Dang123-ui/B2B_B2C) chưa?"
- Nếu tôi CHƯA có tài khoản GitHub:
  - Mở giúp tôi trang https://github.com/signup trên trình duyệt và hướng dẫn tôi tạo tài khoản, xác nhận email.
  - Nhắc tôi nhắn tên đăng nhập (username — không gửi mật khẩu) cho Technical để được mời vào dự án.
  - Hướng dẫn tôi mở https://github.com/Dang123-ui/B2B_B2C/invitations bấm "Accept invitation".
- Dù tôi mới tạo hay đã có tài khoản: nhắc tôi mở https://github.com/settings/notifications để bật nhận Email ở mục "Participating, @mentions and custom", và gợi ý tải app GitHub trên điện thoại để nhận thông báo việc mới & bản tin 07:30 sáng.
- Đợi tôi xác nhận đã vào được dự án rồi mới sang Bước 2.

BƯỚC 2 — Tự động cài công cụ cần thiết trên máy:

- Kiểm tra và tự cài phần còn thiếu: Git, GitHub CLI (gh), Node.js LTS (dùng winget trên Windows hoặc brew trên macOS). Nếu Windows thiếu winget thì hướng dẫn tôi cài "App Installer" trên Microsoft Store.
- Sau khi cài xong nhớ tự làm mới PATH để dùng được ngay.

BƯỚC 3 — Đăng nhập GitHub & cấu hình danh tính:

- Hỏi tôi Họ tên hiển thị và Email tài khoản GitHub để tự cấu hình git (user.name và user.email).
- Kiểm tra `gh auth status`. Nếu chưa đăng nhập, hãy mở giúp tôi cửa sổ đăng nhập `gh auth login --web --git-protocol https` (trên Windows mở một cửa sổ PowerShell riêng để tôi dễ bấm Enter) và hướng dẫn tôi từng bước nhập mã 8 ký tự trên trình duyệt rồi bấm Authorize.

BƯỚC 4 — Tự động tải dự án từ GitHub về máy:

- Tải (clone) dự án `Dang123-ui/B2B_B2C` về thư mục `fudii` nằm trong thư mục người dùng của tôi (`~/fudii`). Nếu thư mục đã tồn tại thì kiểm tra xem có đúng repo dự án không và kéo bản mới nhất về.

BƯỚC 5 — Đọc tài liệu để hiểu toàn bộ hệ thống & hoàn tất cấu hình:

- Đọc kỹ các file trong thư mục `~/fudii`: `README.md`, `CLAUDE.md`, `docs/development/NON_TECH_GUIDE.md` và `.github/fcdf/team.json` để nắm rõ toàn bộ hệ thống FUDII.
- Chạy `node scripts/development/fcdf.mjs doctor` trong thư mục `~/fudii`; nếu còn mục nào báo lỗi (FAIL) thì tự xử lý hoặc hướng dẫn tôi từng bước để sửa cho hết lỗi.
- Kiểm tra xem tên đăng nhập GitHub của tôi đã có trong `.github/fcdf/team.json` chưa; nếu chưa thì nhắc tôi báo Technical Lead thêm vào.
- Giải thích dễ hiểu cho tôi về tính năng "tự động lưu công việc dở dang lúc 17:00 hằng ngày" và hỏi tôi có đồng ý bật không — nếu tôi đồng ý thì chạy `node scripts/development/fcdf.mjs schedule install`.

BƯỚC 6 — Bàn giao & Hướng dẫn tôi sử dụng:

- Hướng dẫn tôi bước cuối bắt buộc: thoát hẳn Claude Desktop (Windows: chuột phải biểu tượng Claude dưới khay đồng hồ góc phải dưới → Quit; macOS: Cmd+Q), mở lại vào tab Code (Local), chọn đúng thư mục `fudii`, bấm "Yes, I trust", rồi gõ thử "Tôi có nhiệm vụ mới không?".
- Dựa trên `README.md` vừa đọc, tóm tắt lại cho tôi thật ngắn gọn, dễ hiểu:
  1. Nhịp làm việc hằng ngày (07:30 bản tin – trong ngày – 17:00 tự lưu).
  2. Bảng các câu nói (prompt) hay dùng nhất để tôi biết cách xem việc, giao việc, nhận việc, gửi ảnh sửa giao diện, xem thử và gửi duyệt.
  3. 3 lưu ý an toàn để tôi yên tâm không sợ bấm nhầm làm hỏng dự án.






  
