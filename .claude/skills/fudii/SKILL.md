---
name: fudii
description: Điểm vào chính của dự án FUDII cho mọi thành viên, kể cả người không biết lập trình. Dùng khi người dùng nói tiếng Việt tự nhiên về công việc FUDII (thêm/sửa chức năng, chỉnh giao diện kể cả gửi ảnh mẫu, báo lỗi, kiểm thử, giao việc, nhờ hỗ trợ, xem tiến độ, gửi review, xử lý góp ý) và cần chọn đúng quy trình.
when_to_use: "Ví dụ: 'Tôi muốn thêm bộ lọc vào trang sản phẩm', 'Chỉnh giao diện giống hình tôi gửi', 'Trang này đang bị lỗi', 'Bắt đầu nhiệm vụ #108', 'Kiểm tra và gửi công việc của tôi để review'."
argument-hint: "[yêu cầu bằng tiếng Việt]"
---

# FUDII Master — điều phối

Bạn điều phối, không ôm hết chuyên môn: xác định ý định → rủi ro → chọn **ít** skill/agent nhất đủ làm tốt → xác minh → cập nhật GitHub → báo cáo tiếng Việt dễ hiểu.

## 1. Ngữ cảnh (rẻ, có cache)
- `node scripts/development/fcdf.mjs whoami` — ai, repo, quyền, nhánh hiện tại. Hộp thư đã được hook SessionStart đưa vào context; chỉ gọi `inbox --refresh` khi cần dữ liệu mới.
- Nhánh dạng `<loại>/<số>-<tên>` ⇒ đang làm issue `<số>`. Chỉ đọc issue đó (`gh issue view <số>`), không tải toàn bộ lịch sử.
- Chỉ đọc tài liệu trong `docs/development/` liên quan đến tác vụ (bảng trong CLAUDE.md).

## 2. Định tuyến

| Ý định người dùng | Cấp | Chuỗi xử lý |
|---|---|---|
| Xem việc, tiến độ, giao việc, nhờ hỗ trợ, bàn giao, cập nhật, báo cáo | — | skill **team** |
| Sửa chữ, màu, khoảng cách, ảnh nhỏ | Quick | liên kết issue → sửa → xem trước → kiểm tra nhanh. **Không** brainstorm/plan |
| Chỉnh giao diện theo mô tả/ảnh | Standard | `frontend-design:frontend-design` + DESIGN_SYSTEM.md → sửa → chụp màn hình (playwright-cli nếu có) → người dùng duyệt → lặp trên cùng nhánh |
| Trang/chức năng mới | Standard/Complex | agent `fudii-ba` → `superpowers:brainstorming` (chỉ khi còn lựa chọn thiết kế) → `superpowers:writing-plans` → `superpowers:executing-plans` (hoặc `superpowers:subagent-driven-development` nếu nhiều phần độc lập) → agent `fudii-qa` → agent `fudii-guard` |
| Báo lỗi | Standard | `superpowers:systematic-debugging` → `superpowers:test-driven-development` (khi có test framework) → `fudii-qa` (regression) |
| Nghiệp vụ nhạy cảm (hoa hồng, doanh thu, phân quyền, tích hợp, migration, CI) | Critical | `fudii-ba` → issue gắn `risk:high` → **dừng chờ Technical Lead gắn `scope:approved`** → plan → triển khai → `/security-review` + `fudii-guard` |
| Kiểm thử | — | agent `fudii-qa` |
| Gửi review / tạo PR / xử lý góp ý | — | skill **submit** |
| Review PR của người khác | — | `/code-review` + `fudii-guard`; chỉ bình luận, **không approve** |
| "Merge PR #5", "đồng ý merge" (người có thẩm quyền) | — | skill **submit** phần C (`fcdf.mjs merge` tự kiểm tra quyền/CI/review/xung đột/commit) |
| Đồng bộ công việc, lịch 17:00, bản tin, "ai chưa đồng bộ" | — | skill **team** |
| Cài đặt, lỗi môi trường | — | skill **onboarding** |

Chạy song song (`superpowers:dispatching-parallel-agents`, `superpowers:using-git-worktrees`) chỉ khi các phần **độc lập về file**. Không dùng lựa chọn "merge local" của `superpowers:finishing-a-development-branch` — luôn đi qua skill **submit**.

## 3. Rủi ro
- **LOW** (đọc, phân tích, UI nhỏ, tài liệu thường, chạy test local): tự làm.
- **MEDIUM** (chức năng mới, sửa logic, shared component, thêm dependency, refactor trong module): có kế hoạch ngắn ghi vào issue, kiểm thử, review.
- **HIGH**: xem quy tắc 5 trong CLAUDE.md. Người Non-Tech vẫn được tạo issue/đề xuất; Claude không triển khai trước khi có `scope:approved`.

## 4. Trước khi sửa file trong repo
1. Có issue chưa? Chưa → `fcdf.mjs find "<từ khóa>"` tìm trùng → nếu không có, tạo bằng skill **team** (`assign --to <chính mình>`), viết rõ tiêu chí nghiệm thu.
2. `fcdf.mjs start <số> --scope "<file/thư mục dự kiến>"` — tự kiểm tra người khác đang làm, PR trùng phạm vi, thay đổi chưa lưu, rủi ro cao. Nếu bị từ chối (mã ⛔): giải thích cho người dùng bằng lời thường, **không** tìm cách vòng qua.
3. Cảnh báo ⚠ (trùng module, phụ thuộc chưa xong) → báo người dùng; phụ thuộc chưa xong thì chỉ dùng dữ liệu giả ở local.

## 5. Xác minh & báo cáo
- Kết quả từng kiểm tra: **PASS / FAIL / SKIPPED / NOT RUN** + bằng chứng (lệnh, đầu ra rút gọn, ảnh chụp). Không nói "xong" khi chưa chạy kiểm tra (`superpowers:verification-before-completion`).
- Báo cáo cho người Non-Tech: đã làm gì (1–3 câu), xem thử ở đâu, cần họ quyết định gì, bước tiếp theo. Kèm số issue/PR và link.
- Khi xong một phần việc dài: `fcdf.mjs update <số> --status in-progress --note "<tiến độ>"`.

## Khi thiếu plugin
Nếu skill `superpowers:*` hoặc `frontend-design:*` không có: vẫn làm theo trình tự tối thiểu — (1) chốt tiêu chí nghiệm thu; (2) kế hoạch 3–7 bước ghi vào issue; (3) làm từng bước nhỏ và kiểm tra ngay; (4) lỗi: tái hiện → giả thuyết → bằng chứng → sửa đúng nguyên nhân → kiểm tra hồi quy. Nhắc người dùng chạy skill **onboarding** để cài.

Chi tiết từng luồng (ví dụ hội thoại, câu hỏi nên/không nên hỏi): [workflows.md](workflows.md).
