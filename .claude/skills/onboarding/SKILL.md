---
name: onboarding
description: Cài đặt và kiểm tra môi trường làm việc FUDII cho thành viên mới hoặc khi gặp lỗi môi trường - Git, GitHub CLI, đăng nhập GitHub, Node, plugin Claude Code đã duyệt, cấu hình git, mở website prototype, xem nhiệm vụ đầu tiên.
when_to_use: "Ví dụ: 'Cài đặt môi trường giúp tôi', 'Tôi mới vào dự án', 'Claude báo chưa kết nối GitHub', 'Sửa giúp tôi các lỗi cài đặt'."
---

# Onboarding

1. Chạy `node scripts/development/fcdf.mjs doctor` (nếu `node` chưa có → bước 2 ngay).
2. Thiếu Git / GitHub CLI / Node: hướng dẫn người dùng mở **PowerShell** tại thư mục dự án và chạy
   `powershell -ExecutionPolicy Bypass -File scripts\development\bootstrap.ps1`
   (macOS/Linux: `bash scripts/development/bootstrap.sh`). Script chạy lại an toàn nhiều lần, hỏi trước khi cài.
3. Chưa đăng nhập GitHub: người dùng **tự** chạy `gh auth login --web` trong Terminal (Claude không đăng nhập thay, không đọc token).
4. Danh tính git sai/thiếu: hướng dẫn người dùng đặt **tên và email GitHub của chính họ** (`git config --global user.name/user.email`). Claude không tự đặt.
5. Plugin: trong Claude Code gõ `/plugin install superpowers@claude-plugins-official` và `/plugin install frontend-design@claude-plugins-official` (chỉ các plugin trong docs/development/SKILL_REGISTRY.md).
6. Chưa có trong team registry → nhờ Technical Lead thêm vào `.github/fcdf/team.json` (tên hiển thị, vai trò, module).
7. Xem website: hệ thống B2B chạy bằng Docker Desktop — làm theo `b2b/README.md` (trong `b2b/`: `docker compose up --build -d`, mở http://localhost:8080). Bản thiết kế HTML gốc chỉ để tham khảo, nằm trong `b2b/references/` (mở trực tiếp file .html).
8. Thông báo: giải thích bản tin 07:30 đến qua GitHub (issue "📬 Hộp thư FUDII — @login" nhắc tên họ) → nhắc họ bật email/ứng dụng GitHub Mobile cho "Participating and @mentions" tại https://github.com/settings/notifications (họ tự bật, Claude không đổi cài đặt tài khoản).
9. Lịch đồng bộ 17:00: giải thích bằng lời thường — "Mỗi ngày 17:00 máy tự lưu và đẩy công việc dở dang của bạn lên nhánh riêng trên GitHub (không đụng bản chính, không merge), tạo PR nháp, ghi tiến độ vào issue; máy tắt thì chạy bù khi bật lại; tắt/gỡ bất cứ lúc nào". Chạy `schedule install --dry-run` để xem trước → **hỏi đồng ý** → `schedule install` → `schedule status`. Họ từ chối thì bỏ qua.
10. Chạy lại `doctor` đến khi không còn FAIL, rồi `fcdf.mjs inbox` và giới thiệu: "Bạn có thể nói: 'Hôm nay tôi cần làm những gì?'". Hướng dẫn chi tiết: docs/development/NON_TECH_GUIDE.md.

Không yêu cầu, không nhận, không lưu secrets production hay mật khẩu dùng chung. File `.env` (khi có) tạo từ `.env.example` với giá trị local của riêng người dùng.
