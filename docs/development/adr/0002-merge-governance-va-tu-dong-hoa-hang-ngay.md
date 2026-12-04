# ADR 0002 — Merge có phê duyệt, bản tin 07:30, đồng bộ 17:00

- Trạng thái: Đề xuất (chờ Technical Lead chấp thuận)
- Ngày: 04/12/2026
- Kế thừa: ADR 0001 (GitHub là nguồn sự thật, CLI không phụ thuộc, hook chỉ là lớp hỗ trợ)

## Bối cảnh
Yêu cầu mới: (1) AI được merge khi người có thẩm quyền đồng ý, thay cho cấm tuyệt đối; (2) bản tin việc cá nhân lúc 07:30 không cần bật máy; (3) tự lưu công việc dở dang lúc 17:00 trên máy từng người; (4) không gọi LLM định kỳ.

## Quyết định
1. **Phê duyệt merge chỉ đến từ lời người dùng.** Hook UserPromptSubmit nhận câu "merge PR #n"/"đồng ý" (bỏ câu hỏi, câu phủ định) và ghi phê duyệt vào `.git/fcdf/approvals.json`, gắn PR + commit đầu PR, hết hạn sau 30 phút, dùng một lần. Agent không ghi được file này (guard Bash + Write/Edit). `fcdf.mjs merge` kiểm tra quyền (team.json tech-lead/`canMerge` + quyền GitHub ≥ WRITE, theo tài khoản `gh`), CI, số approve, xung đột, nháp, rồi `gh pr merge --match-head-commit` (GitHub từ chối nếu commit đổi). Không bao giờ `--admin`.
2. **Bảo vệ nhánh là hàng rào thật**; `fcdf.mjs protect --apply` do Technical Lead tự chạy. Nhóm 1 người dùng `minApprovals: 0` vì GitHub không cho tự approve.
3. **Bản tin 07:30 chạy trên GitHub Actions**, đăng vào một issue "📬 Hộp thư FUDII — @login" mỗi người (comment nhắc tên → GitHub Notifications/email). Chọn issue riêng thay vì một issue chung để mỗi người chỉ nhận việc của mình; chọn comment thay vì email/Slack để không cần secret hay dịch vụ ngoài.
4. **Đồng bộ 17:00 chạy bằng bộ lập lịch của hệ điều hành** (Task Scheduler / launchd / systemd user timer) gọi `fcdf.mjs sync --scheduled` — vì Actions không thấy file chưa push. Chạy dưới tài khoản người dùng, dùng `gh` keyring, không lưu token. Thử lại mỗi giờ tới 22:00 và chạy bù khi đăng nhập/bật máy; mỗi mốc chỉ hoàn thành một lần.
5. **Đồng bộ thận trọng mặc định dừng**: chỉ nhánh nhiệm vụ, commit đúng danh sách file, dừng khi có secret/file ngoài phạm vi/vùng nhạy cảm chưa duyệt/phân kỳ/thao tác Git dở; không đổi trạng thái nhiệm vụ, không merge.
6. Vòng đời chuẩn hóa: Backlog → Assigned → In Progress → In Review → Approved → Done (+ Blocked, Changes Requested, Reopened, Cancelled). Nhãn cũ `status:todo` được hiểu là Assigned; `setup` đổi tên.

## Hệ quả
- (+) Người dùng không cần bấm Merge trên GitHub; mọi merge có dấu vết (comment trên PR) và gắn đúng commit đã duyệt.
- (+) Không tốn token định kỳ; bản tin không cần máy cá nhân.
- (−) Phê duyệt chỉ có hiệu lực trên máy nơi người duyệt gõ (lưu local) — đúng ý đồ "người duyệt ra lệnh cho agent của chính họ".
- (−) Mỗi thành viên có thêm một issue hộp thư; đồng bộ 17:00 tạo commit `wip(...)` và PR nháp (squash merge gom lại khi merge).
- (−) "Chưa đồng bộ" gộp chung máy tắt/mất mạng/chưa cài lịch, vì máy offline không ghi được kết quả lên GitHub.
- (−) Đã kiểm thử bằng mô phỏng; bộ lập lịch thật trên macOS/Linux chưa chạy thử trên máy thật.
