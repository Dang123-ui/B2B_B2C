# Hướng dẫn quản trị FCDF cho Technical Lead

## 1. Repo và lần đưa FCDF lên đầu tiên
Repo GitHub: `Dang123-ui/b2b_b2c`. Thư mục gốc repo (`b2b_b2c/`) chứa FCDF (`.claude/`, `.github/`, `scripts/`, `docs/`, `CLAUDE.md`), prototype trong `b2b/`, và `b2c/`. Mở Claude Code/VS Code **tại thư mục gốc** để hooks và skills có hiệu lực.

FCDF được đưa vào bằng PR từ nhánh `chore/thiet-lap-fcdf` (guard chặn push thẳng vào `main`). Ở PR này, bước `policy` báo SKIPPED vì `main` chưa có FCDF — bình thường; từ PR sau sẽ chạy đầy đủ. Mỗi người tự đăng nhập: `gh auth login --web`.

Lưu ý: `Langding_page*.html` ~27MB/file (giới hạn GitHub 100MB/file). Mỗi lần sửa làm lịch sử nặng thêm cỡ đó; cân nhắc tách ảnh base64 hoặc Git LFS trước khi team sửa nhiều.

## 2. Team registry
Sửa `.github/fcdf/team.json` (qua PR sau lần đầu):
```json
"members": [
  { "login": "github-username", "name": "Nguyễn Thị Lan", "aliases": ["Lan BA"], "role": "tech-lead | frontend | backend | database | designer | ba | qa | pm | member", "modules": ["account-dashboards"] }
]
```
- `role` chứa `tech-lead` ⇒ được tính là người duyệt rủi ro cao và chủ CODEOWNERS mặc định.
- `aliases`: tên gọi khác để "giao cho Lan" ánh xạ đúng; trùng tên ⇒ Claude hỏi lại.
- `modules.<tên>`: `paths` (glob kiểu gitignore), `owners` (login), `risk` (`low|medium|high`). Thêm module mới khi có code Next.js/FastAPI.
- `sensitivePaths`: đường dẫn luôn cần Technical Lead review. `protectedBranches`: guard chặn push. `project`: `{ "owner": "...", "number": N }` hoặc `null`.

Sau khi sửa: `node scripts/development/fcdf.mjs codeowners --write` để sinh `.github/CODEOWNERS`.

## 3. Nhãn và GitHub Project
```bash
node scripts/development/fcdf.mjs setup                      # tạo/cập nhật toàn bộ nhãn (cần quyền Write)
gh auth refresh -s project                                   # chỉ khi dùng Project
node scripts/development/fcdf.mjs setup --project "FUDII"    # tạo Project, liên kết repo, trường Deadline, ghi vào team.json
```
Trên web Project: (1) sửa tùy chọn trường **Status** thành: Backlog, Todo, In Progress, Blocked, In Review, Changes Requested, Approved, Done, Cancelled; (2) **Workflows**: bật Auto-add (repo này), Item closed → Done, Pull request merged → Done, Code changes requested → Changes Requested, Code review approved → Approved. Nhãn vẫn là nguồn trạng thái chính; Project là bảng hiển thị.

## 4. Quyền thành viên
| Vai trò | Quyền repo | Lý do |
|---|---|---|
| Thành viên sửa code/giao diện qua Claude (kể cả Non-Tech) | **Write** | cần push nhánh nhiệm vụ và mở PR |
| Chỉ quản lý/giao việc | **Triage** | gán người, nhãn, đóng issue |
| Technical Lead | **Admin/Maintain** | cấu hình bảo vệ, duyệt rủi ro cao |
Mỗi người dùng tài khoản GitHub riêng.

## 5. Bảo vệ nhánh `main` (hàng rào thật — hook chỉ là lớp hỗ trợ)
Settings → Rules → Rulesets → New branch ruleset (hoặc Branches → Branch protection rule), target `main`:
- Require a pull request before merging · 1 approval · **Require review from Code Owners** · Dismiss stale approvals.
- Require status checks: `policy` và `framework-tests` (workflow "FCDF PR policy") — chọn sau khi chúng chạy lần đầu.
- Block force pushes · Restrict deletions · Không cho phép bypass (trừ khi khẩn cấp và có ghi lại).

**Kiểm tra gói GitHub**: rulesets/branch protection cho repo **private** cần GitHub Pro/Team/Enterprise. Gói Free + private: các quy tắc không được thực thi → chỉ còn guard local + CI cảnh báo; nên nâng gói Team cho tổ chức.

Settings → Code security: bật Dependabot alerts; Secret scanning + Push protection nếu gói hỗ trợ (miễn phí cho repo public, repo private cần GitHub Secret Protection).

## 6. Duyệt việc rủi ro cao
Issue có nhãn `risk:high` (tự gắn khi PR chạm vùng nhạy cảm, hoặc gắn tay) → đọc đề xuất → đồng ý thì gắn **`scope:approved`**. `fcdf.mjs start` chỉ chấp nhận nhãn do người có role `tech-lead` gắn. Sau đó vẫn bắt buộc review PR trước merge.

## 7. Plugin và skill
Quy trình duyệt: SKILL_REGISTRY.md. Plugin dùng chung khai báo ở `enabledPlugins` trong `.claude/settings.json`; mỗi máy cài bằng bootstrap hoặc `/plugin install <tên>@claude-plugins-official`.

## 8. Bảo trì FCDF
- Mọi thay đổi `.claude/`, `.github/`, `scripts/development/` đi qua PR (module `framework`, rủi ro cao).
- Test: `node --test "scripts/development/**/*.test.mjs"` (30 test, ~40 giây, không cần mạng). CI tự chạy khi framework đổi.
- Chẩn đoán lỗi GitHub: `FCDF_DEBUG=1 node scripts/development/fcdf.mjs inbox --refresh` in lỗi gốc của `gh`.
- `doctor` kiểm tra máy thành viên. Cache: `.git/fcdf/state.json` (xóa được an toàn).
- Yêu cầu `gh` ≥ 2.106 (quan hệ blocked-by, `--mention`, `project item-edit --field`).
- Hooks khai báo trong `.claude/settings.json`; thành viên cần **trust** thư mục dự án khi Claude Code hỏi lần đầu để hooks và plugin dự án có hiệu lực.

## 9. Việc chưa tự động
- Đồng bộ Project bằng Actions (cần GitHub App/PAT) — hiện dựa vào workflow có sẵn của Project.
- Hợp nhất hai bộ design token, đổi tên `Langding_page*`, chọn thương hiệu chính — câu hỏi mở trong BUSINESS_CONTEXT.md.
