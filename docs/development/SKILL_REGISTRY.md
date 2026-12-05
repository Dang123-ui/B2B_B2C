# Skill Registry

Chỉ dùng skills/plugins/tools có trong bảng với trạng thái **Dùng** hoặc **Tùy chọn**. Xác minh ngày 04/12/2026 từ marketplace chính thức `claude-plugins-official` (repo `anthropics/claude-plugins-official`), `anthropic-agent-skills` (repo `anthropics/skills`), README của từng repo, và bản cài trên máy khảo sát.

Kiểm tra lại trên máy Technical Lead (04/12/2026, đọc `~/.claude/plugins/installed_plugins.json` và `plugin.json` của từng plugin): **superpowers 7.0.2** (MIT, `github.com/obra/superpowers`, tác giả Jesse Vincent; 14 skill: brainstorming, writing-plans, executing-plans, subagent-driven-development, dispatching-parallel-agents, test-driven-development, systematic-debugging, using-git-worktrees, finishing-a-development-branch, requesting/receiving-code-review, verification-before-completion, writing-skills, diagnosing-superpowers) · **frontend-design 1.1.1** (Anthropic; `plugin.json` không ghi license) · **design 1.2.0** (Anthropic; accessibility-review, design-critique, design-handoff, design-system, ux-copy…; đang cài ở phạm vi người dùng, *chưa* bật cho dự án). Trên máy này marketplace hiển thị tên `anthropic-plugin-directory`; `doctor` nhận theo tên plugin nên vẫn PASS.

## Năng lực → skill (FCDF chỉ điều phối, không viết lại)
| Năng lực | Dùng | Khi nào (skill `fudii` định tuyến) |
|---|---|---|
| Brainstorming | `superpowers:brainstorming` | chức năng mới còn lựa chọn thiết kế |
| Lập kế hoạch | `superpowers:writing-plans` → `executing-plans` / `subagent-driven-development` | việc Standard/Complex |
| Frontend, UI/UX | `frontend-design:frontend-design` + DESIGN_SYSTEM.md; tùy chọn `design:design-critique`, `design:accessibility-review`, `design:ux-copy` | chỉnh/thiết kế giao diện |
| TDD | `superpowers:test-driven-development` | khi có test framework (chưa có với prototype HTML) |
| Debug | `superpowers:systematic-debugging` | báo lỗi |
| Code review | `/code-review` (có sẵn) + `superpowers:requesting/receiving-code-review` | review PR, xử lý góp ý |
| Security review | `/security-review` (có sẵn) + agent `fudii-guard` | vùng nhạy cảm, trước merge |
| Git worktree/workflow | `superpowers:using-git-worktrees` + `fcdf.mjs start --worktree`; **không** dùng "merge local" của `finishing-a-development-branch` | làm song song |
| Kiểm thử trình duyệt | Playwright CLI (tùy chọn) | chụp/so sánh giao diện |
| Tài liệu | quy tắc 7 CLAUDE.md + agent `fudii-guard` (kiểm tra tài liệu cần cập nhật cùng PR) | thay đổi ảnh hưởng người khác |
| Xác minh trước khi báo xong | `superpowers:verification-before-completion` + agent `fudii-qa` | mọi việc |

Chỉ skill được gọi mới nạp nội dung vào context (progressive disclosure); CLAUDE.md giữ ngắn và trỏ tới tài liệu cần đọc.

## Bảng

| Thành phần | Nguồn / cách gọi | Phiên bản đã kiểm | Mục đích trong FCDF | Trạng thái | Dự phòng khi thiếu |
|---|---|---|---|---|---|
| **superpowers** | `superpowers@claude-plugins-official` (nguồn `github.com/obra/superpowers`); gọi `superpowers:<skill>` | 7.0.2 · commit `22f0b463` (marketplace ghim cùng commit) | Phương pháp: brainstorming, writing-plans, executing-plans, subagent-driven-development, dispatching-parallel-agents, test-driven-development, systematic-debugging, using-git-worktrees, requesting/receiving-code-review, verification-before-completion, writing-skills | **Dùng** (bật trong `.claude/settings.json`) | Trình tự tối thiểu trong skill `fudii` |
| **frontend-design** | `frontend-design@claude-plugins-official`; gọi `frontend-design:frontend-design` | 1.1.1 · `e599fbce` | Chỉnh/thiết kế giao diện | **Dùng** | DESIGN_SYSTEM.md |
| design (Anthropic) | plugin `design`; gọi `design:design-critique`, `design:accessibility-review`, `design:ux-copy` | 1.2.0 · `93a4bd1e` | Góp ý giao diện, kiểm tra WCAG, chữ trên giao diện | **Tùy chọn** (chưa bật cho dự án; ai đã cài thì dùng) | frontend-design + DESIGN_SYSTEM.md |
| `/code-review`, `/security-review`, `/simplify` | Có sẵn trong Claude Code | theo bản Claude Code | Review PR, review bảo mật | **Dùng** | `fudii-guard` |
| GitHub CLI `gh` | github.com/cli/cli (MIT) | ≥ 2.106 (cần `--blocked-by`, `--mention`, `project item-edit --field`) | Mọi thao tác GitHub qua `fcdf.mjs` | **Bắt buộc** | Không — FCDF báo offline |
| Playwright CLI | npm `@playwright/cli` (Apache-2.0, Microsoft) | latest khi cài | Mở prototype, snapshot, chụp màn hình | **Tùy chọn** (người làm UI) | Người dùng tự mở file và mô tả |
| security-guidance | `security-guidance@claude-plugins-official` | 2.0.21 | Hook cảnh báo mẫu code không an toàn khi sửa | **Tùy chọn** (khi có backend) | `/security-review` |
| skill-creator, plugin-dev | `@claude-plugins-official` | — | Technical Lead bảo trì FCDF | **Tùy chọn** (Tech Lead) | superpowers:writing-skills |
| Vercel agent-skills: `react-best-practices`, `web-design-guidelines`, `composition-patterns` | github.com/vercel-labs/agent-skills (MIT); cài `npx skills add vercel-labs/agent-skills` | — | Next.js/React performance, a11y | **Hoãn** — bật khi có code Next.js | frontend-design |
| Context7 | `context7@claude-plugins-official` (MCP do Upstash vận hành, community-managed) | — | Tài liệu thư viện đúng phiên bản | **Hoãn** — khi có Next.js/FastAPI | Docs chính thức |
| feature-dev | `@claude-plugins-official` | — | — | **Không dùng**: trùng superpowers (brainstorming/plans) | — |
| code-review (plugin), pr-review-toolkit | `@claude-plugins-official` | — | — | **Không dùng**: trùng `/code-review` có sẵn + superpowers | — |
| claude-code-setup | `@claude-plugins-official` | — | — | **Không dùng**: chỉ gợi ý cấu hình một lần | — |
| webapp-testing | plugin `example-skills@anthropic-agent-skills` | — | — | **Không dùng**: cần Python Playwright và kéo theo ~12 skill không liên quan; dùng Playwright CLI | — |
| Playwright MCP, GitHub MCP | microsoft/playwright-mcp, github/github-mcp-server | — | — | **Không dùng**: CLI tương ứng đủ năng lực, tốn ít context hơn | — |
| Vercel `deploy-to-vercel`, `vercel-optimize`, plugin `vercel` | vercel-labs/agent-skills, vercel/vercel-plugin | — | — | **Cấm**: triển khai/production thuộc Technical Lead | — |

| **Claude SEO** | marketplace `AgriciDaniel/claude-seo` (MIT, ~34k sao); cài: `/plugin marketplace add AgriciDaniel/claude-seo` → `/plugin install claude-seo@agricidaniel-claude-seo` → `/seo setup` | 2.7.1 (01/12/2026) | Audit SEO/GEO/schema/agentic cho Web B2B (`/seo audit`, `/seo page`, `/seo geo`, `/seo schema`, `/seo agentic`) — quy trình trong `b2b/docs/architecture/seo-geo-standards.md` | **Dùng** — Technical Lead và người sửa trang công khai tự cài; **chưa bật cho toàn dự án** vì có hook PreToolUse chạy Python mỗi lần đọc/ghi file (cần Python 3.11–3.14) và script crawl; extension trả phí chỉ chạy khi có API key | Lighthouse CI + Unlighthouse (tự động trong CI) |
| Lighthouse CI | npm `@lhci/cli` (Apache-2.0, Google) | 0.16.1 | Chấm SEO/A11y/Performance mỗi PR chạm Web B2B (`b2b/lighthouserc.cjs`) | **Dùng** (CI + `pnpm seo:lhci`) | — |
| Unlighthouse | npm `unlighthouse` (MIT) | 0.20.0 | Crawl & audit nhiều trang; skill agent đi kèm gói **đã từ chối** khi cài | **Dùng** (dev/audit) | Lighthouse CI |
| use-webmcp-tool, schema-dts | npm (Apache-2.0, Google) | 0.4.0 / 2.1.0 | WebMCP tool, kiểu JSON-LD trong Web B2B | **Dùng** (thư viện ứng dụng) | — |
| WebMCP tools (Inspector, Evals) | github.com/GoogleChromeLabs/webmcp-tools (Apache-2.0) | — | Kiểm thử tool WebMCP (`b2b/tests/webmcp/eval-scenarios.json`) | **Tùy chọn** — cần Chrome có WebMCP + API key mô hình | Unit test `tools.test.ts` |
| shadcn CLI | `pnpm dlx shadcn@4.24.1 add <component>` trong `b2b/packages/ui` (MIT) | 4.24.1 | Thêm component UI dùng chung | **Dùng** | — |

Plugin cá nhân (cài ở user scope trên máy riêng) không được thêm vào `.claude/settings.json` của dự án nếu chưa qua quy trình dưới.

## Thêm hoặc cập nhật một skill/plugin
1. Tạo issue `type:question` "Đề xuất dùng <tên>" nêu nhu cầu và phương án thay thế đã có.
2. Technical Lead kiểm tra: nguồn chính thức và người duy trì; phiên bản/commit; license; thành phần đi kèm (hooks, MCP server, scripts — đọc trước khi cài); truy cập mạng/dữ liệu ra ngoài; chi phí context (`claude plugin details <tên>`); trùng/xung đột với skill đang dùng.
3. Đồng ý → PR thêm dòng vào bảng + (nếu là plugin dùng chung) `enabledPlugins` trong `.claude/settings.json` + lệnh cài trong bootstrap. PR này thuộc module `framework` (rủi ro cao, Technical Lead review).
4. Cập nhật phiên bản: marketplace `claude-plugins-official` **tự cập nhật mặc định**. Muốn khóa phiên bản: mỗi máy tắt auto-update của marketplace (`/plugin` → Marketplaces), hoặc Technical Lead dựng marketplace nội bộ ghim `owner/repo#tag`. Ghi phiên bản đã kiểm vào bảng sau mỗi lần nâng.

Skill bên thứ ba không được ghi đè quy tắc trong CLAUDE.md, SECURITY_POLICY.md hay phạm vi nhiệm vụ.
