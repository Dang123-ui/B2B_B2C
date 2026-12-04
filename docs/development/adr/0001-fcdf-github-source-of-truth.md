# ADR 0001 — FCDF: GitHub là nguồn sự thật, CLI không phụ thuộc, hook chỉ là lớp hỗ trợ

- Trạng thái: Đề xuất (chờ Technical Lead chấp thuận)
- Ngày: 04/12/2026

## Bối cảnh
Thành viên Technical và Non-Tech cùng phát triển FUDII bằng Claude Code trên máy riêng. Cần biết ai làm gì, giao việc hai chiều, tránh làm trùng, an toàn khi người không biết Git thao tác. Repo hiện chỉ có prototype HTML.

## Quyết định
1. **GitHub là nguồn sự thật duy nhất**: Issues (nhiệm vụ), nhãn `status:*` (trạng thái), quan hệ blocked-by gốc của GitHub (phụ thuộc), comments (trao đổi/bàn giao), PR (thay đổi), Actions (tự động hóa). Không xây server/database/WebSocket riêng.
2. **Nhãn là trạng thái chuẩn**, GitHub Project chỉ là bảng hiển thị tùy chọn: nhãn đọc/ghi được bằng `GITHUB_TOKEN` của Actions và bằng quyền Triage; Project v2 không truy cập được bằng `GITHUB_TOKEN` của Actions (cần GitHub App hoặc PAT) và CLI cần scope `project`.
3. **Một CLI Node.js không dependency** (`scripts/development/fcdf.mjs` + `lib.mjs`) dùng chung cho skill, hook và Actions. Node có sẵn trên mọi máy và trong kế hoạch frontend; không cần `npm install`.
4. **Hook là lớp hỗ trợ local**, không phải ranh giới bảo mật. Hàng rào thật: branch protection/rulesets, CODEOWNERS, required checks.
5. **Cache trong `.git/fcdf/`**: không bao giờ bị commit, dùng chung giữa các worktree; TTL 10 phút; dữ liệu cũ luôn được đánh dấu.
6. **Tái sử dụng** superpowers, frontend-design, `/code-review`, `/security-review`; chỉ tự viết phần đặc thù FUDII (định tuyến, cộng tác, guard, 3 agent).
7. CI chạy chính sách từ **nhánh đích** (`FCDF_ROOT` trỏ vào checkout của PR) để PR không tự nới lỏng chính sách.

## Hệ quả
- (+) Không vận hành thêm hạ tầng; hoạt động cả khi Claude Code không mở (thông báo GitHub).
- (+) Kiểm thử được: 30 test tự động (mô phỏng GitHub bằng test double + repo git thật).
- (−) Race condition khi nhận việc chỉ được giảm (đọc lại sau khi gán), không loại bỏ tuyệt đối.
- (−) Deadline nằm trong nội dung issue (đọc được bởi Actions), Project chỉ phản chiếu.
- (−) Phụ thuộc `gh` ≥ 2.106 cho quan hệ blocked-by.
