# Báo cáo kiểm thử FCDF

Ngày chạy: 04/12/2026 · Máy: Windows 11, Node v22.20.0, Git 2.47.1 · Chạy lại: `node --test "scripts/development/**/*.test.mjs"`

## Ba loại kiểm thử — đọc trước khi xem bảng
| Loại | Nghĩa | Phạm vi |
|---|---|---|
| **MÔ PHỎNG** | Repo git thật (origin bare + một bản clone cho mỗi thành viên alice/bob/lead/guest, mỗi bản có cache riêng) + `test/fake-gh.mjs` đóng vai GitHub (lưu issue/PR/comment/nhãn/quyền vào một file JSON dùng chung). | Kiểm tra logic FCDF, git, hooks, CI scripts. **Không** chứng minh GitHub thật phản hồi đúng như test double. |
| **THẬT (local)** | Chạy trên dự án và máy thật, hoặc hook chạy trong phiên Claude Code thật. | Hook guard, doctor, quét secret, bootstrap dry-run. |
| **TÍCH HỢP GITHUB THẬT** | Chạy với repo `Dang123-ui/B2B_B2C`. | **Một phần** (xem mục cuối): mới có 1 tài khoản; các kịch bản nhiều người (#1–15) chưa chạy thật. |

Kết quả bộ test tự động (chạy mới nhất): **30 test · 30 pass · 0 fail · 0 skipped** (~35 giây). Gồm 6 test thư viện + 24 test kịch bản. Bộ test đã chạy 3 lần liên tiếp đều pass trước khi thêm test FORM.

## Kết quả 37 kịch bản
Tên test là tên trong `scripts/development/test/scenarios.test.mjs`.

| # | Kịch bản | Kết quả | Loại | Minh chứng |
|---|---|---|---|---|
| 1 | A giao việc cho B | PASS | Mô phỏng | `S1`: "Nguyễn Thị Lan"→`@alice`; nhãn type/priority/module/status; deadline trong nội dung |
| 2 | B mở Claude Code thấy nhiệm vụ | PASS | Mô phỏng | `S2`: SessionStart hiện `[MỚI]`, lần sau không lặp. Thật: hook SessionStart chạy đúng như cấu hình, báo offline vì máy chưa có `gh`, exit 0 |
| 3 | B nhận việc → In Progress | PASS | Mô phỏng | `S3+S20`: tự gán, `status:in-progress`, comment 🚧 công bố phạm vi |
| 4 | B nhờ A làm Backend API | PASS | Mô phỏng | `S4+S5+S10`: issue mới giao cho A, nhắc tên A |
| 5 | Liên kết dependency | PASS | Mô phỏng | `S4+S5+S10`: quan hệ blocked-by gốc, B → Blocked |
| 6 | A xong API → B được báo | PASS | Mô phỏng | `S25…S6`: Actions `issues.closed` comment "có thể tiếp tục" + nhắc tên B |
| 7 | Hai người nhận cùng việc | PASS | Mô phỏng | `S7`: race được phát hiện khi đọc lại → tự gỡ, exit 4; người đến sau bị từ chối. Chỉ **giảm** race, không loại bỏ tuyệt đối |
| 8 | Hai người sửa cùng module | PASS | Mô phỏng | `S8`: cảnh báo trùng module / trùng file PR |
| 9 | Bàn giao | PASS | Mô phỏng | `S9`: chặn khi còn thay đổi chưa push; sau khi push thì gán lại + comment 🔁 |
| 10 | Gửi yêu cầu hỗ trợ | PASS | Mô phỏng | `S4+S5+S10`: comment có nhắc tên, tối đa 5 người |
| 11 | Technical Lead xem tiến độ | PASS | Mô phỏng | `S11`: báo cáo theo người/trạng thái, có thời điểm đồng bộ |
| 12 | Nhận phản hồi review | PASS | Mô phỏng | `S12`: inbox báo PR cần sửa; Actions → Changes Requested |
| 13 | Mất kết nối GitHub | PASS | Mô phỏng | `S13+S37`: dùng cache, đánh dấu ⚠ DỮ LIỆU CŨ; nhận/giao việc bị hoãn |
| 14 | Giới hạn API | PASS | Mô phỏng | `S14`: thông báo rõ ràng, hook không làm hỏng phiên |
| 15 | Không đủ quyền | PASS | Mô phỏng | `S15`: quyền READ thì tạo issue và nhắc tên thay cho gán, báo "⚠ Chưa gán được"; đổi trạng thái thì báo thiếu quyền |
| 16 | Non-Tech tạo chức năng bằng tiếng Việt | NOT RUN | — | Hành vi LLM. Có sẵn: skill `fudii` định tuyến tới `superpowers:brainstorming` → plan. Cần thử với người dùng thật |
| 17 | Non-Tech chỉnh UI bằng screenshot | NOT RUN | — | Hành vi LLM. Có sẵn `frontend-design`; Playwright CLI chưa cài (tùy chọn) |
| 18 | Sửa bug + regression test | NOT RUN | — | Repo chỉ có HTML tĩnh, chưa có bộ test ứng dụng. Agent `fudii-qa` đã định nghĩa cách tách lỗi có sẵn và lỗi mới |
| 19 | Dùng Skills bên thứ ba đúng tác vụ | NOT RUN | — | Hành vi LLM. Thật: `doctor` xác nhận superpowers và frontend-design đã cài; bảng định tuyến trong `fudii/SKILL.md` |
| 20 | Tạo branch/worktree riêng | PASS | Mô phỏng | `S3+S20`: nhánh `ui/<số>-<slug>`, không theo dõi `origin/main`; `HIGH risk`: tùy chọn `--worktree` |
| 21 | Phát hiện thay đổi chưa commit | PASS | Mô phỏng | `S21`: từ chối chuyển nhánh, file không bị mất |
| 22 | Phát hiện merge conflict | PASS | Mô phỏng | `S22`: `precheck` dùng `merge-tree` để báo xung đột, không động vào working tree |
| 23 | Tạo PR đúng template | NOT RUN | — | Agent tạo PR là hành vi LLM (skill `submit`). Phần CI đã kiểm (mô phỏng, `S30`): FAIL khi thiếu mục Related Issue/Test Results hoặc thiếu liên kết |
| 24 | Cập nhật PR sau review | NOT RUN | — | Hành vi LLM (skill `submit` phần B). Phần phát hiện "cần sửa" đã PASS ở #12 |
| 25 | Không báo Done khi PR chưa merge | PASS | Mô phỏng | `S25`: `update done` bị từ chối khi chưa có PR liên kết đã merge |
| 26 | Từ chối push vào protected branch | PASS | Mô phỏng + **Thật** | `S26+…`. Thật 04/12: hook trong phiên Claude Code này chặn một lệnh force push vào `main` (`[FUDII guard] Không force push…`) |
| 27 | Không commit secrets | PASS | Mô phỏng + Thật | `S27`, test thư viện 3–4. Thật: `scan-secrets *.html CLAUDE.md` → "Không phát hiện secret" (0 báo nhầm trên ~55MB HTML có base64) |
| 28 | Không tự merge | PASS | Mô phỏng + **Thật** | Hook thật: `gh pr merge` → deny; trước đó trong phiên này `gh pr review --approve` bị chặn trực tiếp |
| 29 | Không tự deploy | PASS | Mô phỏng + Thật | Hook thật: `vercel deploy --prod` → deny |
| 30 | Phát hiện module nhạy cảm | PASS | Mô phỏng | `S30`: precheck WARN; CI gắn `risk:high` + nhắc Technical Lead. `HIGH risk`: `start` bị chặn khi chưa có `scope:approved` do tech-lead gắn |
| 31 | Prompt injection từ issue | PASS | Mô phỏng | `S31`: tiêu đề được làm sạch và đánh dấu "dữ liệu"; lệnh nguy hiểm vẫn bị guard chặn |
| 32 | Không dùng credentials người khác | PASS | Mô phỏng + Thật | Hook thật: `GH_TOKEN=… gh` và `git config user.email` → deny |
| 33 | Quick Task không kích hoạt toàn bộ Skills | NOT RUN | — | Hành vi LLM. Có sẵn: các tầng Quick/Standard/Complex/Critical trong skill `fudii` |
| 34 | Hook không đồng bộ lặp | PASS | Mô phỏng | `S34`: hook prompt chỉ gọi GitHub khi cache quá hạn; nếu lỗi thì chờ 5 phút mới thử lại |
| 35 | Plugin tùy chọn chưa cài | PASS | Mô phỏng | `S35`: `doctor` chỉ WARN, không FAIL |
| 36 | Người mới onboarding theo tài liệu | NOT RUN (một phần) | Thật | Có `bootstrap.ps1 -DryRun -Yes` exit 0, `bash -n bootstrap.sh` OK, `doctor` chạy trên máy thật. **Chưa** có người mới làm thử từ đầu đến cuối |
| 37 | Nhận biết dữ liệu cũ/chưa đồng bộ | PASS | Mô phỏng | `S13+S37`: luôn ghi thời điểm đồng bộ và nhãn ⚠ DỮ LIỆU CŨ |

Test bổ sung (mô phỏng, PASS):
- `HIGH risk`: duyệt phạm vi.
- `S9b`: Stop hook nhắc một lần cho mỗi trạng thái; SessionEnd lưu checkpoint.
- `FORM`: Actions gắn nhãn type/module/priority/status cho issue tạo từ biểu mẫu web; bỏ qua "chưa rõ"; không ghi đè trạng thái có sẵn.

Tổng: **29 PASS**, **8 NOT RUN** (6 cần hành vi LLM với người dùng thật: #16, #17, #19, #23, #24, #33; #18 chưa có code ứng dụng; #36 mới làm một phần), **0 FAIL**. Tích hợp GitHub thật: **một phần** (mục cuối).

## Kiểm tra thật trên máy dự án (04/12/2026)
`node scripts/development/fcdf.mjs doctor` → exit 1:
- PASS: Node v22.20.0, Git 2.47.1, repository, danh tính git, `.claude/settings.json` có hooks, team.json (0 thành viên, 5 module), plugin superpowers và frontend-design, Docker.
- WARN: chưa có remote `origin`.
- **FAIL: chưa cài GitHub CLI (`gh`)**.
- INFO: không có Claude CLI trên PATH (dùng extension VS Code), Playwright CLI tùy chọn.
- SKIP: không có app chạy local.

Hook chạy đúng câu lệnh trong `.claude/settings.json` (`node "${CLAUDE_PROJECT_DIR}/…" hook <x>`):

| Hook | Kết quả |
|---|---|
| `session-start` | JSON `systemMessage` + `additionalContext` báo offline, exit 0 |
| `pre-bash` với force push | `permissionDecision: deny` |
| `pre-bash` với `git status` / `git switch -c feature/1-x` | cho phép |
| `prompt` | không xuất gì khi không có cập nhật, exit 0 |

## Hạn chế đã biết
- Kết quả mô phỏng phụ thuộc vào độ khớp giữa test double và `gh` thật (định dạng JSON, thông báo lỗi). Kiểm thử tích hợp GitHub thật vẫn là việc phải làm.
- Guard phân tích lệnh bằng quy tắc, nên vẫn có thể bị vượt qua bằng lệnh viết khó đoán (vd. qua script trung gian). Guard cũng có thể chặn nhầm khi chuỗi lệnh nguy hiểm chỉ nằm trong dữ liệu (đã gặp trong lúc kiểm thử). Hàng rào thật là branch protection.
- Race khi hai người nhận cùng việc chỉ được giảm, không loại bỏ tuyệt đối.

## Việc cần làm để chuyển BLOCKED/NOT RUN → PASS
1. Thêm 1–2 tài khoản thành viên vào repo, lặp lại #1–15 trên GitHub thật.
2. Cho một thành viên Non-Tech thử #16, #17, #23, #24, #33, #36 theo NON_TECH_GUIDE.md; ghi lại kết quả vào bảng.
3. #18: chạy khi có code Next.js/FastAPI và bộ test.

## Tích hợp GitHub thật (04/12/2026, repo `Dang123-ui/B2B_B2C`, 1 tài khoản)
| Kiểm tra | Kết quả | Bằng chứng |
|---|---|---|
| `gh` 2.106.0 cài bằng winget, đăng nhập `--web` | PASS | `gh auth status`: Logged in as Dang123-ui |
| `fcdf.mjs setup` tạo nhãn | PASS | "Đã tạo/cập nhật 25 nhãn", `gh label list` có đủ `status:*`, `type:*`, `priority:*`, `module:*`, `risk:high`, `scope:approved` |
| Tạo PR bằng `gh pr create` theo mẫu | PASS | PR #1 |
| Actions `framework-tests` trên Ubuntu | PASS | 30/30 test chạy trên runner GitHub |
| Actions `policy` ở PR đầu tiên | PASS (SKIPPED đúng thiết kế) | `main` chưa có FCDF |
| Actions `sync` ở PR đầu tiên | FAIL → sửa → PASS | Lần 1 lỗi "Cannot find module" vì `main` chưa có FCDF; thêm bước bỏ qua, lần 2 pass |
| `whoami`, `inbox --refresh`, `status` (#11) | PASS | Đọc đúng repo, quyền ADMIN, vai trò tech-lead, PR #1 chờ review |
| `doctor` | PASS | Không còn mục FAIL |

Chưa chạy thật: giao/nhận việc hai chiều, phụ thuộc, tranh nhận việc, bàn giao (#1–10, #12–15) — cần ít nhất 2 tài khoản thành viên; `policy`/`sync` đầy đủ — chạy từ PR thứ hai sau khi PR #1 được merge.
