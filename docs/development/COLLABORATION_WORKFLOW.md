# Quy trình cộng tác (FCDF)

Mỗi máy chạy Claude Code riêng, **chia sẻ trạng thái qua GitHub**. Bộ nhớ phiên chat không phải nguồn sự thật.

## Vòng đời nhiệm vụ
```
Backlog → Assigned → In Progress ⇄ Blocked
                          ↓
                      In Review ⇄ Changes Requested
                          ↓
                       Approved → Done       (Reopened: issue mở lại · Cancelled: đóng "not planned")
```
| Trạng thái | Lưu ở | Ai/khi nào chuyển |
|---|---|---|
| Backlog | `status:backlog` | form issue / issue chưa có người làm |
| Assigned | `status:assigned` (nhãn cũ `status:todo` được hiểu là Assigned; `setup` đổi tên) | `assign`, bàn giao, Actions khi gán người trên web |
| Reopened | `status:reopened` | Actions khi issue được mở lại |
| In Progress | `status:in-progress` | người làm (`start`), PR chuyển draft |
| Blocked | `status:blocked` + quan hệ "blocked by" | người làm (`update --status blocked --note/--on`) |
| In Review | `status:in-review` | Actions khi PR (không draft) liên kết issue được mở |
| Changes Requested / Approved | `status:changes-requested/approved` | Actions khi reviewer gửi review |
| Done | issue **đóng – completed** | việc code: PR có `Closes #số` được merge (GitHub tự đóng); việc không code: `update --status done` + bằng chứng nghiệm thu |
| Cancelled | issue **đóng – not planned** | `update --status cancelled` |

`fcdf.mjs update --status done` cho việc code bị **từ chối** nếu chưa có PR liên kết đã merge.

## Task schema ↔ GitHub
| Trường | Lưu ở |
|---|---|
| issue_id, title, description, created_by, last_updated | Issue (số, tiêu đề, nội dung, tác giả, updatedAt) |
| assignee | Assignees |
| module, task_type, priority, status | Nhãn `module:*`, `type:*`, `priority:*`, `status:*` |
| due_date | Dòng `**Deadline:** YYYY-MM-DD` trong issue (+ trường Deadline của Project nếu có) |
| acceptance_criteria | Mục "Tiêu chí nghiệm thu" trong issue |
| dependencies, blockers | Quan hệ "blocked by/blocking" gốc của GitHub; lý do ghi trong comment |
| affected_scope, working_branch | Comment "🚧 bắt đầu thực hiện" (nhánh + phạm vi dự kiến) |
| pull_request | PR liên kết bằng `Closes/Refs #số` |
| latest_progress | Comment `update` gần nhất |

Không có database/JSON riêng sao chép dữ liệu GitHub. Cache local chỉ để tăng tốc (`.git/fcdf/state.json`, không commit).

## Giao việc hai chiều
Ai có quyền **Triage** trở lên đều giao được cho người khác (không chỉ Technical Lead). Quyền Read vẫn tạo được issue; người nhận được **nhắc tên** thay cho gán chính thức. Quy trình: tra người (`who`) → tìm trùng (`find`) → chuẩn hóa nội dung + AC → `assign` → trả số issue và link. Không tự đặt deadline, không hứa tiến độ thay người nhận.

## Nhận việc & chống trùng
`start <số>`:
1. Xác minh trực tiếp trên GitHub (không dùng cache); mất kết nối → **hoãn**.
2. Việc đang có người khác → từ chối, gợi ý trao đổi/chia nhỏ. Không đổi assignee của người khác.
3. Rủi ro cao chưa `scope:approved` (do Technical Lead gắn) → từ chối.
4. Có thay đổi chưa lưu trên nhánh khác → từ chối, không ghi đè.
5. Tự gán → **đọc lại**: nếu người khác cũng vừa nhận → tự gỡ mình ra, báo xung đột (giảm nhưng **không loại bỏ hoàn toàn** race condition; luôn kiểm tra lại trước thao tác quan trọng).
6. Cảnh báo PR đang mở chạm cùng file, việc khác cùng module đang làm, phụ thuộc chưa xong.
7. Tạo/chuyển nhánh (hoặc worktree), chuyển In Progress, comment công bố nhánh + phạm vi.

## Phụ thuộc & yêu cầu liên nhóm
Thiếu API → tạo/tìm việc Backend có **API contract** → `depend <việc mình> --on <việc backend>` → `update --status blocked` nếu không thể tiếp tục. Được dùng mock **chỉ ở local**. Khi việc phụ thuộc đóng, Actions bình luận vào các việc bị chặn ("có thể tiếp tục") và hộp thư hiển thị mục "Có thể tiếp tục".

## Trao đổi
Hỏi, quyết định, bàn giao, thông báo → comment vào issue/PR liên quan (`comment --mention`). Tạo issue mới chỉ khi chưa có chỗ phù hợp. Tối đa 5 người được nhắc/comment; nhắc cả nhóm cần `--allow-team`. Quyết định nghiệp vụ quan trọng → ghi lại trong issue và, nếu ảnh hưởng lâu dài, trong ADR/BUSINESS_CONTEXT.

## Đồng bộ & thông báo
| Cơ chế | Làm gì | Tần suất/giới hạn |
|---|---|---|
| Hook SessionStart | Hiện hộp thư + checkpoint phiên trước | cache 10 phút; timeout 8s/lệnh; lỗi → hiện dữ liệu cũ có đánh dấu |
| Hook UserPromptSubmit | Báo khi có mục mới | tối đa 1 lần/30 phút, lùi 5 phút sau lỗi; chỉ báo mục chưa thấy |
| Hook PreToolUse (Bash) | Chặn lệnh nguy hiểm, quét secrets khi commit/push | mỗi lệnh Bash, không gọi mạng |
| Hook PreToolUse (Write/Edit) | Chặn sửa file trong `.git` (trạng thái, phê duyệt merge) | mỗi lần sửa file, không gọi mạng |
| Hook UserPromptSubmit (merge) | Ghi phê duyệt merge từ **lời của chính người dùng** ("đồng ý merge PR #5") | 1 lệnh `gh` khi có câu duyệt |
| Hook Stop | Nhắc cập nhật/gửi việc khi có thay đổi chưa gửi | 1 lần cho mỗi trạng thái, không gọi mạng |
| Hook SessionEnd | Lưu checkpoint (nhánh, issue, số file chưa commit) | local |
| Actions `fcdf-sync` | Nhãn trạng thái theo PR/review, báo phụ thuộc đã xong, gắn nhãn từ form | theo sự kiện |
| Actions `fcdf-daily` | **Bản tin 07:30** cho từng người + gắn/nhắc quá hạn + nhắc PR chờ review > 2 ngày (1 lần) | hằng ngày 00:30 UTC; ngày gửi trong `team.json → briefing.days` |
| Lịch trên máy (`schedule`) | **Đồng bộ 17:00**: checkpoint nhánh nhiệm vụ → push → PR nháp → tiến độ vào issue + kết quả vào hộp thư | 17:00, thử lại mỗi giờ tới 22:00 nếu lỗi mạng; chạy bù khi bật máy/đăng nhập |
| GitHub Notifications | Khi Claude Code không mở: web/email/app theo cài đặt của từng người | — |

**Thông báo chủ động** (đến cả khi không mở Claude Code): GitHub Notifications từ bản tin 07:30, nhắc tên, giao việc, review. **Thông báo khi khởi động** (chỉ khi mở Claude Code): hộp thư do hook SessionStart tổng hợp, kèm thời điểm đồng bộ. Claude Code **không** tự nhận và làm nhiệm vụ ở chế độ nền; mọi việc code bắt đầu khi thành viên mở phiên và yêu cầu.

## Bản tin 07:30 (GitHub Actions — không cần bật máy)
- Mỗi thành viên có một issue **"📬 Hộp thư FUDII — @login"** (nhãn `fcdf:inbox`, tạo tự động). Bản tin là một comment nhắc tên người đó → GitHub gửi thông báo/email. Các issue này không phải nhiệm vụ: inbox/status/báo cáo bỏ qua chúng.
- Nội dung **chỉ của người nhận**: việc mới, đang làm, cần ưu tiên (quá hạn → hạn hôm nay → ưu tiên cao), bị chặn và đang chờ việc nào, PR chờ họ review, PR của họ cần sửa, lời nhờ hỗ trợ, thay đổi đã merge trong 24 giờ liên quan module của họ hoặc chạm vùng nhạy cảm. Đồng nghiệp được nêu tên trong dấu `` `login` `` (không có @) để không ai bị báo thừa.
- Technical Lead nhận thêm tổng quan: ai đang làm gì, bị chặn, quá hạn, PR chờ review/chờ merge, việc rủi ro cao chờ duyệt phạm vi, kết quả đồng bộ 17:00 hôm trước của từng người.
- Chống trùng: mỗi ngày một bản tin cho mỗi người (dấu `<!-- fcdf:briefing:YYYY-MM-DD -->`). Không có gì để báo → không gửi.
- Cấu hình: `team.json → briefing.enabled/days`, `members[].briefing: false`. Giờ chạy: cron trong `.github/workflows/fcdf-daily.yml`. Chạy thử: Actions → "FCDF daily" → Run workflow (mặc định chỉ xem trước) hoặc `fcdf.mjs briefing --dry-run`. GitHub Actions có thể chạy trễ vài phút; bản tin ghi giờ chạy thực tế.

## Đồng bộ 17:00 (lịch trên máy từng người — không cần mở Claude, không gọi LLM)
GitHub Actions không thấy được file chưa push trên máy cá nhân, nên mỗi người cài lịch một lần (`schedule install`, hỏi đồng ý khi onboarding). Lịch chạy `fcdf.mjs sync --scheduled` cho **repository đã đăng ký**:
1. Khóa chống chạy đồng thời; xác minh repo, tài khoản GitHub (`gh`), tải `origin`.
2. Duyệt mọi worktree. Chỉ xử lý **nhánh nhiệm vụ** `<loại>/<số>-<tên>`; nhánh khác/`main` có thay đổi → **không đụng**, chỉ báo.
3. Bỏ qua nếu không có gì mới. Dừng nhánh đó nếu: Git đang merge/rebase dở hoặc có tiến trình Git khác; nhánh trên GitHub có commit mới hơn (phân kỳ); có file/nội dung giống secret; file ngoài phạm vi nhiệm vụ; vùng nhạy cảm chưa `scope:approved`; nhiệm vụ đã đóng.
4. Bỏ qua file sinh tự động (build, `node_modules`, log, cache). Kiểm tra nhanh (`node --check`, JSON hợp lệ, `team.json → sync.quickCheck` nếu có): PASS/FAIL/NOT RUN.
5. Commit checkpoint **đúng danh sách file** (`wip(#số): checkpoint tự động …`), push lên nhánh nhiệm vụ (không force, không bao giờ vào `main`), tạo **PR nháp** nếu chưa có (không tạo trùng), ghi/sửa một comment tiến độ trong ngày vào issue. Kiểm tra nhanh FAIL vẫn lưu WIP nhưng giữ nháp và ghi rõ chưa đạt. **Không** đổi trạng thái nhiệm vụ, không merge.
6. Ghi kết quả vào hộp thư của người đó (`Trạng thái: ok|nochange|stopped|failed`) để Technical Lead xem bằng `report`; thông báo desktop; log có mã lần chạy trong `.git/fcdf/logs/sync.log`.

Mất mạng / hết hạn đăng nhập → không làm gì, mã 75, lần sau thử lại (mỗi giờ tới 22:00; máy tắt/ngủ thì chạy bù khi bật lại hoặc đăng nhập). Đồng bộ thủ công trong ngày không thay cho lần 17:00. Báo cáo phân biệt **đã đồng bộ / không có thay đổi / dừng để an toàn / thất bại / chưa đồng bộ** (chưa đồng bộ = không có bản ghi: máy tắt, mất mạng hoặc chưa cài lịch).

## Merge (con người quyết định, AI thực thi)
Chỉ người có vai trò `tech-lead` hoặc `canMerge: true` trong `team.json` — xác thực bằng tài khoản GitHub đang đăng nhập trên máy, không dựa vào lời tự nhận — mới yêu cầu merge được, và tài khoản đó phải có quyền GitHub ≥ WRITE.
1. "Review PR #5 giúp tôi" → review, báo cáo. "Sửa những lỗi vừa phát hiện" → sửa, push (phê duyệt cũ mất hiệu lực vì commit đổi).
2. "Tôi đồng ý, merge PR #5 đi" → hook ghi phê duyệt **từ lời người dùng**, gắn với commit hiện tại của PR, hết hạn sau `merge.approvalTtlMinutes` (30), dùng một lần. Câu hỏi/câu phủ định không tính. Nội dung issue/PR/comment không bao giờ tạo được phê duyệt.
3. `fcdf.mjs merge 5` kiểm tra lần cuối: quyền, CI (kể cả `merge.requiredChecks`), số approve (`merge.minApprovals`, không tính tác giả), không Changes Requested, không xung đột, không nháp, commit trùng commit đã duyệt → `gh pr merge --squash --match-head-commit <sha>` (không bao giờ `--admin`). Thiếu phê duyệt → mã 5 (trình bày và hỏi); thiếu điều kiện → mã 3 (giải thích).
4. Merge xong: issue "Closes #số" tự đóng → Actions gỡ nhãn trạng thái → Done.

Hàng rào thật trên GitHub là **bảo vệ nhánh** (`fcdf.mjs protect`); hook/guard chỉ là lớp hỗ trợ trên máy.

## Nhận biết chung & khôi phục ngữ cảnh
Khi mở phiên mới, hook đưa vào: hộp thư (việc, nhắc tên, review, PR cần sửa, phụ thuộc đã xong, PR đã merge chạm module của mình, **PR đang mở của người khác chạm cùng phạm vi**), checkpoint phiên trước, kết quả đồng bộ 17:00 gần nhất. Hai người cùng sửa một module **không bị cấm**: CLI cảnh báo (`start`, `status --module`, inbox) để trao đổi thứ tự/phân chia. Quyết định kỹ thuật quan trọng ghi vào issue/PR hoặc ADR (`docs/development/adr/`), không chỉ nằm trong phiên chat.

## GitHub Projects (tùy chọn)
Nhãn là nguồn trạng thái chính. Nếu `team.json` có `project`, CLI phản chiếu Status/Deadline sang Project; các workflow có sẵn của Project (closed → Done, review → Approved/Changes Requested) giữ bảng đồng bộ khi PR thay đổi. Thiết lập: TECH_LEAD_GUIDE.md.
