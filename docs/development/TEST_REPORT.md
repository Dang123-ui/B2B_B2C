# Báo cáo kiểm thử FCDF

Ngày chạy: 04/12/2026 · Máy: Windows 11, Node v22.20.0, Git 2.47.1 · Chạy lại: `node --test "scripts/development/**/*.test.mjs"`

## Bốn loại kiểm thử — đọc trước khi xem bảng
| Loại | Nghĩa | Phạm vi |
|---|---|---|
| **UNIT** | Hàm thuần trong `lib.mjs` (`lib.test.mjs`) | Guard, quét secret, nhận diện câu duyệt merge, sinh file lịch |
| **MÔ PHỎNG** | Repo git thật (origin bare + một bản clone cho mỗi thành viên, mỗi bản có cache riêng) + `test/fake-gh.mjs` đóng vai GitHub + `test/fake-sched.mjs` đóng vai bộ lập lịch của hệ điều hành. | Logic FCDF, git, hooks, CI scripts, đồng bộ 17:00, merge. **Không** chứng minh GitHub/hệ điều hành thật phản hồi y hệt test double. |
| **THẬT — GITHUB** | Chạy với repo `Dang123-ui/B2B_B2C` | **Một phần**: mới có 1 tài khoản; kịch bản nhiều người chưa chạy thật |
| **THẬT — HỆ ĐIỀU HÀNH** | Windows 11 của Technical Lead | Task Scheduler thật, hook trong phiên Claude Code thật |

Kết quả bộ test tự động (04/12/2026, commit `8b273c3`): **56 test · 56 pass · 0 fail · 0 skipped** — chạy trên **GitHub Actions Ubuntu** (job `framework-tests`, log: `# tests 56 / # pass 56 / # fail 0`) và trên Windows 11 (~90 giây; lần chạy Windows cuối là trước một sửa nhỏ về dòng trống trong bản tin, sửa đó được CI Ubuntu kiểm). Gồm 7 test UNIT (`lib.test.mjs`) + 24 kịch bản cộng tác (`scenarios.test.mjs`) + 25 kịch bản tự động hóa/merge (`automation.test.mjs`).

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
| 28 | Không tự merge | PASS | Mô phỏng + **Thật** | Hook thật: `gh pr merge` → deny; `gh pr review --approve` bị chặn. Từ yêu cầu mở rộng: merge chỉ qua `fcdf.mjs merge` khi có phê duyệt (xem M1–M7 bên dưới) |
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

## Kiểm tra thật trên máy dự án (04/12/2026, lần đầu — trước khi cài `gh`; lần sau xem mục "Tích hợp GitHub thật")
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

Lần 2 (sau yêu cầu mở rộng, commit `8b273c3`):
| Kiểm tra | Kết quả | Bằng chứng |
|---|---|---|
| `setup` với vòng đời mới | PASS | "Đổi nhãn status:todo → status:assigned", "Đã tạo/cập nhật 27 nhãn"; repo có `status:assigned`, `status:reopened`, `fcdf:inbox` |
| CI trên PR #1 | PASS | `framework-tests` 56/56 trên Ubuntu · `policy` pass · `sync` pass |
| `inbox --refresh`, `report` | PASS | Đọc đúng dữ liệu repo; `report` có mục "Đồng bộ 17:00 ngày 03/12/2026: @Dang123-ui chưa đồng bộ" |
| `briefing --dry-run --force` | PASS | Bản tin xem trước cho @Dang123-ui (Technical Lead: tổng quan, PR #1 chờ review); không ghi gì lên GitHub |
| `sync --dry-run` | PASS | Từ chối đúng: nhánh `chore/thiet-lap-fcdf` không gắn nhiệm vụ → "không tự đồng bộ" |
| `protect` (chỉ xem) | PASS | "Bảo vệ nhánh main: CHƯA BẬT" + đề xuất theo team.json |

## Kiểm thử cho yêu cầu mở rộng (merge có phê duyệt, bản tin 07:30, đồng bộ 17:00)
Tên test: `automation.test.mjs` (L, I, B, Y, E, M), `scenarios.test.mjs` (S…), `lib.test.mjs` (UNIT).

### Cộng tác
| Kiểm tra | Kết quả | Loại | Minh chứng |
|---|---|---|---|
| Giao việc giữa hai thành viên | PASS | Mô phỏng | S1, L1 (nhãn `status:assigned`) |
| Nhận nhiệm vụ, cập nhật tiến độ | PASS | Mô phỏng | S3, S4+S5+S10 |
| Yêu cầu hỗ trợ, bàn giao | PASS | Mô phỏng | S4+S5+S10, S9 |
| Phụ thuộc chặn việc | PASS | Mô phỏng | S4+S5+S10, S25…S6 |
| Phát hiện nhiệm vụ trùng | PASS | Mô phỏng | I1 (`find`), S7 (hai người nhận cùng việc) |
| Phát hiện xung đột module, "ai đang sửa module X", "Lan đang làm gì" | PASS | Mô phỏng | S8, I1 (`status --module/--member`), I2 (inbox cảnh báo PR đồng nghiệp cùng phạm vi) |
| Vòng đời Backlog → Assigned → … , Reopened | PASS | Mô phỏng + Unit | L1 |
| Khôi phục ngữ cảnh phiên mới | PASS (phần hook) · NOT RUN (phần hành vi LLM) | Mô phỏng | S9b (checkpoint), Y11 (SessionStart hiện kết quả đồng bộ gần nhất) |

### Tự động hóa định kỳ
| Kiểm tra | Kết quả | Loại | Minh chứng |
|---|---|---|---|
| Bản tin chạy 07:30 GMT+7 | Cấu hình: PASS · chạy thật theo lịch: **BLOCKED** | — | cron `30 0 * * *` trong `fcdf-daily.yml`; workflow chỉ chạy theo lịch khi đã nằm trên `main` (cần merge PR #1) |
| Bản tin cá nhân hóa, Technical Lead có tổng quan | PASS | Mô phỏng + Thật (xem trước) | B1; `briefing --dry-run` trên repo thật |
| Không gửi trùng; tôn trọng tắt bản tin, ngày gửi | PASS | Mô phỏng | B1 |
| Đồng bộ 17:00: lịch được hệ điều hành chấp nhận | PASS | **Thật — Windows** | Tạo tác vụ thử từ XML thật bằng `schtasks /Create /XML` → `state=Ready next=2026-12-04 17:00 triggers=MSFT_TaskDailyTrigger,MSFT_TaskLogonTrigger startWhenAvailable=True logon=Interactive` → xóa ngay (`deleted: ok`) |
| Không có thay đổi → bỏ qua | PASS | Mô phỏng | Y1 |
| Thay đổi hợp lệ → checkpoint đúng file → push → PR nháp → cập nhật issue | PASS | Mô phỏng | Y2 |
| Commit chưa push → đẩy lên | PASS | Mô phỏng | Y4 |
| Việc dở dang lưu dạng WIP; kiểm tra nhanh FAIL vẫn lưu, giữ nháp | PASS | Mô phỏng | Y2, Y9 (kèm worktree) |
| Secret, file ngoài phạm vi → dừng | PASS | Mô phỏng | Y5 |
| Máy offline, chạy bù; mất mạng/hết hạn đăng nhập → mã 75, thử lại | PASS | Mô phỏng + Thật (trigger đăng nhập, StartWhenAvailable) | Y10 |
| Hai lần chạy đồng thời | PASS | Mô phỏng + cấu hình | Y8 (khóa), `MultipleInstancesPolicy IgnoreNew` |
| Nhánh phân kỳ / Git đang merge dở | PASS | Mô phỏng | Y7, Y8 |
| Không push vào main; thay đổi trên main không bị đụng | PASS | Mô phỏng | Y2, Y6 |
| Không tạo PR nháp trùng; sửa comment tiến độ thay vì thêm | PASS | Mô phỏng | Y3 |
| Báo cáo phân biệt đã đồng bộ / dừng / chưa đồng bộ | PASS | Mô phỏng + Thật | Y11; `report` trên repo thật |
| `schedule` install (idempotent) / status / pause / resume / configure / uninstall | PASS | Mô phỏng (Windows, macOS, Linux) | E2, E3 |
| Cài lịch thật trên máy Technical Lead | **NOT RUN** | — | Cần người dùng đồng ý (`schedule install`); đã chạy `--dry-run` thật |
| launchd/systemd thật | **NOT RUN** | — | Không có máy macOS/Linux; chỉ kiểm nội dung file (E1) và luồng lệnh qua test double (E3) |
| Thông báo desktop | **NOT RUN** | — | Tắt trong test (`FCDF_NO_NOTIFY`); chưa kích hoạt thật |

### Merge có phê duyệt
| Kiểm tra | Kết quả | Loại | Minh chứng |
|---|---|---|---|
| AI tự merge khi chưa được duyệt → chặn; câu hỏi/câu phủ định không tính | PASS | Mô phỏng + Unit | M1, `merge approval` (lib) |
| Người không có quyền yêu cầu merge → chặn | PASS | Mô phỏng | M2 |
| Technical Lead duyệt hợp lệ → merge đúng commit, đóng issue, phê duyệt dùng một lần | PASS | Mô phỏng | M5 |
| Commit đổi sau khi duyệt → phải duyệt lại | PASS | Mô phỏng | M4 |
| CI thất bại / thiếu check bắt buộc / xung đột / thiếu approve / PR nháp → không merge | PASS | Mô phỏng | M3 |
| "đồng ý" ngắn sau khi trình bày; phê duyệt hết hạn 30 phút | PASS | Mô phỏng | M6 |
| Guard: không `gh pr merge` trực tiếp, không sửa file phê duyệt/.git | PASS | Unit + Mô phỏng | M7 |
| Cập nhật nhiệm vụ sau merge | PASS | Mô phỏng | M5 (Actions gỡ nhãn trạng thái khi issue đóng) |
| Merge thật qua chat | **NOT RUN** | — | Sẽ merge PR #1 thật; phiên Claude Code hiện mở ở thư mục `b2b` nên hook phê duyệt chưa hoạt động |

### Onboarding và skill
| Kiểm tra | Kết quả | Loại | Minh chứng |
|---|---|---|---|
| Nhận diện đúng danh tính GitHub và vai trò | PASS | Thật | `whoami`/`doctor`: @Dang123-ui · ADMIN · tech-lead |
| Kích hoạt/cấu hình lịch | PASS (mô phỏng) · NOT RUN (thật) | — | E2; `schedule install --dry-run` thật |
| Khôi phục khi plugin/dependency không có | PASS | Mô phỏng | S35 (doctor chỉ cảnh báo), S13/S14 (offline, giới hạn API) |
| Thành viên mới thiết lập môi trường từ đầu | **NOT RUN** | — | Cần một người mới làm thử theo NON_TECH_GUIDE |
| Chọn đúng skill cho nhiệm vụ; không nạp context thừa | **NOT RUN** | — | Hành vi LLM; thiết kế: bảng định tuyến trong skill `fudii`, bảng "Năng lực → skill" trong SKILL_REGISTRY |

### Hạn chế thêm (yêu cầu mở rộng)
- Phê duyệt merge lưu trên máy người duyệt (`.git/fcdf/approvals.json`): chỉ agent trên máy đó merge được — đúng ý đồ, nhưng hook là lớp hỗ trợ; khi nhóm ≥ 2 người phải bật bảo vệ nhánh với approve bắt buộc.
- "Chưa đồng bộ" gộp chung máy tắt / mất mạng / chưa cài lịch, vì máy offline không ghi được kết quả lên GitHub.
- GitHub Actions có thể chạy lịch trễ vài phút (bản tin ghi giờ chạy thực tế).
- Task Scheduler chạy `node.exe` dưới phiên đăng nhập → có thể hiện cửa sổ console thoáng qua lúc 17:00 (chưa kiểm chứng).
