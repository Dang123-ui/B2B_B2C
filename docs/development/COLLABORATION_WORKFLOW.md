# Quy trình cộng tác (FCDF)

Mỗi máy chạy Claude Code riêng, **chia sẻ trạng thái qua GitHub**. Bộ nhớ phiên chat không phải nguồn sự thật.

## Vòng đời nhiệm vụ
```
Backlog → Todo → In Progress ⇄ Blocked
                     ↓
                 In Review ⇄ Changes Requested
                     ↓
                  Approved → Done          (Cancelled: đóng "not planned")
```
| Trạng thái | Lưu ở | Ai/khi nào chuyển |
|---|---|---|
| Backlog, Todo | nhãn `status:backlog/todo` | người giao (`assign`), form issue |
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
| Hook Stop | Nhắc cập nhật/gửi việc khi có thay đổi chưa gửi | 1 lần cho mỗi trạng thái, không gọi mạng |
| Hook SessionEnd | Lưu checkpoint (nhánh, issue, số file chưa commit) | local |
| Actions `fcdf-sync` | Nhãn trạng thái theo PR/review, báo phụ thuộc đã xong, gắn nhãn từ form | theo sự kiện |
| Actions `fcdf-daily` | Gắn/nhắc quá hạn, nhắc PR chờ review > 2 ngày (1 lần) | Thứ 2–6 ~08:17 |
| GitHub Notifications | Khi Claude Code không mở: web/email/app theo cài đặt của từng người | — |

Claude Code **không** tự nhận và làm nhiệm vụ ở chế độ nền; mọi việc bắt đầu khi thành viên mở phiên và yêu cầu.

## GitHub Projects (tùy chọn)
Nhãn là nguồn trạng thái chính. Nếu `team.json` có `project`, CLI phản chiếu Status/Deadline sang Project; các workflow có sẵn của Project (closed → Done, review → Approved/Changes Requested) giữ bảng đồng bộ khi PR thay đổi. Thiết lập: TECH_LEAD_GUIDE.md.
