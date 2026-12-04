# Quy tắc phát triển

## Cấp độ công việc
| Cấp | Ví dụ | Quy trình tối thiểu |
|---|---|---|
| Quick | sửa chữ, màu, khoảng cách | issue → nhánh → sửa → xem trước → precheck → PR |
| Standard | trang/chức năng mới trong 1 module, sửa lỗi | + tiêu chí nghiệm thu, kế hoạch ngắn trong issue, kiểm thử theo AC, `fudii-qa` |
| Complex | nhiều module, shared component | + `superpowers:writing-plans`, chia việc/phụ thuộc, `fudii-guard`, review module owners |
| Critical | rủi ro cao (bên dưới) | + `scope:approved` của Technical Lead trước khi làm, ADR, `/security-review`, Technical Lead review bắt buộc |

Quality gate bắt buộc không được bỏ để tiết kiệm token/thời gian.

## Rủi ro
- **LOW**: đọc code, phân tích, kiểm tra GitHub, UI nhỏ, chạy test local, tài liệu thường.
- **MEDIUM**: thêm chức năng, sửa API nội bộ, thêm dependency, refactor trong một module, shared component, business logic.
- **HIGH**: authentication/authorization, migration quan trọng, thay đổi kiến trúc, API breaking change, tenant isolation, hạ tầng & CI/CD, secrets/credentials, **quy tắc hoa hồng/doanh thu**, tích hợp **Haravan/Facebook/TikTok/Zalo/Email**, xóa dữ liệu, deployment production, thay đổi FCDF/quyền hạn.
  - Ai cũng được tạo issue/đề xuất. Triển khai chỉ khi issue có `risk:high` + `scope:approved` (do Technical Lead gắn — `fcdf.mjs start` kiểm tra người gắn nhãn).
  - Vùng nhạy cảm theo đường dẫn: `sensitivePaths` và module `risk: high` trong `.github/fcdf/team.json`. CI tự gắn `risk:high` cho PR chạm vùng này.

## Git workflow
```
Nhận việc (start) → đồng bộ base → nhánh/worktree riêng → làm → xem trước → người dùng nghiệm thu
→ kiểm thử + AI review → precheck → commit → push nhánh → PR → người review + CI → merge (con người quyết định; AI thực thi bằng `fcdf.mjs merge` khi được yêu cầu) → Done
```
Đồng bộ 17:00 (nếu đã cài lịch) có thể tự tạo commit `wip(#số): checkpoint tự động …` và PR nháp `[WIP]` trên nhánh nhiệm vụ — khi gửi review, dùng lại PR nháp đó.
- Nhánh: `feature|fix|ui|docs/<số-issue>-<tên-ngắn>` (tự tạo bởi `fcdf.mjs start`). Base: `main`.
- Commit: `<loại>(#<số>): <mô tả>` — loại ∈ `feat, fix, ui, docs, chore`.
- Worktree (`start <số> --worktree`) khi cần làm song song nhiều việc hoặc chạy nhiều agent; người Non-Tech dùng nhánh thường.
- Cập nhật nhánh đã push: `git merge origin/main` (không rebase lịch sử đã chia sẻ).
- Xung đột: giải quyết từng đoạn; khi cả hai phía có ý nghĩa nghiệp vụ → hỏi người dùng/tác giả kia. Không chọn hết một phía.
- Thay đổi không thuộc nhiệm vụ trong working tree: giữ nguyên, không commit chung.

### Trước khi push (tự động trong `fcdf.mjs precheck`)
nhánh không được bảo vệ · thay đổi chưa commit · so với base (tụt hậu, xung đột) · file ngoài phạm vi · vùng nhạy cảm · secrets · file > 10MB.

### Tuyệt đối không
push vào `main`/nhánh bảo vệ · force push · xóa nhánh người khác · `reset --hard`/`clean -f` tùy tiện · merge khi chưa có yêu cầu rõ ràng của người có thẩm quyền (hoặc merge bằng cách khác ngoài `fcdf.mjs merge`) · tự approve · tự deploy · bypass CI/branch protection (`--admin`). (Guard hook chặn ở máy local; branch protection chặn trên GitHub.)

## Pull Request
- Dùng `.github/pull_request_template.md`. `Closes #số` khi hoàn thành toàn bộ AC; `Refs #số` khi một phần.
- Reviewer: CODEOWNERS tự yêu cầu; thêm người khi cần. Góp ý → sửa trên cùng PR, không mở PR mới.
- AI review (`/code-review`, `fudii-guard`) không thay thế phê duyệt của Technical Lead/module owner.

## Kiểm thử
Báo kết quả: **PASS / FAIL / SKIPPED / NOT RUN** + bằng chứng; tách lỗi có sẵn và lỗi mới. Prototype HTML hiện chưa có test tự động → kiểm tra bằng trình duyệt (playwright-cli nếu có) và ghi rõ NOT RUN cho phần không kiểm được. Thay đổi FCDF: `node --test "scripts/development/**/*.test.mjs"`.

## Đồng bộ tri thức
Thay đổi API response, schema/field, quy tắc phân quyền, quy tắc hoa hồng, shared component, luồng đăng ký → cập nhật tài liệu tương ứng (ARCHITECTURE_MAP, BUSINESS_CONTEXT, DESIGN_SYSTEM, ADR) **trong cùng PR**. Chỉ ghi thông tin đã xác minh; quyết định nghiệp vụ dẫn nguồn issue/PR.

## File prototype lớn
Không Read toàn bộ; Grep rồi đọc theo đoạn. Sửa nhỏ, đúng chỗ. Ảnh base64 làm mỗi lần sửa nặng thêm ~27MB lịch sử → khi chuyển sang Next.js nên tách ảnh ra file riêng (quyết định của Technical Lead).
