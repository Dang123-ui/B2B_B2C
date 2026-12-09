# FOOD2BIZ / FUDII — Architecture & 3-Agent Execution Kit

**Bản đề xuất v0.1 · 09/12/2026 · Chờ review trên repository thật.** Đây là bộ tài liệu triển khai, không phải code đã chạy hoặc quyết định đã duyệt. FOOD2BIZ là tên giao diện mới; FUDII là tên trong tài liệu/repo hiện có. Không tự đổi namespace, tên app, domain, package `@fudii/api-client` hoặc branding production.

## Bắt đầu

1. Đưa các tài liệu này vào repo qua **một PR tài liệu riêng**, sau khi đối chiếu các tài liệu hiện có. Giữ nguyên `AGENTS.md`, `CLAUDE.md` hiện hữu; đọc `AGENT_RULES.md` và bổ sung quy tắc còn thiếu nếu được chủ repo duyệt. Không ghi đè cả thư mục docs.
2. Giữ HTML nguồn và 3 tài liệu gốc ở vị trí tham chiếu hiện có hoặc cung cấp cho cả ba Agent. Bộ ZIP không chứa lại HTML 33 MB hay các tài liệu nguồn.
3. Chốt một base SHA sau khi PR tài liệu merge. Giao ba file `docs/tasks/AGENT-*.md` cho ba Agent; cả ba đọc `AGENT_RULES.md`, `PRODUCT_SCOPE.md`, `PARALLEL_PLAN.md` và `CONTRACTS.md`.
4. Chạy W0 (audit & baseline contracts) song song. Agent A sở hữu migration/API contracts; B giao diện; C AI/worker/security/DevOps. Không yêu cầu B hoặc C triển khai dựa trên schema/API chưa duyệt. Các nhánh W1 phải được tạo từ main mới sau khi W0 merge.
5. Mỗi issue có nhánh, PR, test, handoff; sau merge tạo **issue/branch mới** cho wave tiếp theo. Chủ repo review và merge; Agent không tự merge.

## Danh mục file

| File | Vai trò |
|---|---|
| [AGENT_RULES.md](../../AGENT_RULES.md) | Quy tắc bắt buộc cho mọi Agent |
| [PRODUCT_SCOPE.md](../architecture/PRODUCT_SCOPE.md) | Nghiệp vụ, phạm vi, nguồn dữ liệu và xung đột |
| [DATABASE.md](../architecture/DATABASE.md) | ERD, data dictionary, constraints, migration |
| [CONTRACTS.md](../architecture/CONTRACTS.md) | API First, OpenAPI, event/SSE contracts |
| [BACKEND.md](../architecture/BACKEND.md) | Async backend, services, queue/outbox, realtime/cache |
| [FRONTEND.md](../architecture/FRONTEND.md) | Next.js, rendering, UI, SEO/GEO, WebMCP |
| [SECURITY.md](../architecture/SECURITY.md) | RBAC, privacy, threat model, AI và tích hợp |
| [DEVOPS.md](../architecture/DEVOPS.md) | Docker, CI/CD, observability, recovery, load testing |
| [AI.md](../architecture/AI.md) | Danh mục AI, tools, LangGraph, đánh giá |
| [INTEGRATIONS.md](../architecture/INTEGRATIONS.md) | Haravan hai nhà cung cấp, provider ports |
| [PARALLEL_PLAN.md](PARALLEL_PLAN.md) | Ma trận ownership, waves, merge gates |
| [AGENT-A.md](../tasks/AGENT-A.md) | Database + API/backend nghiệp vụ |
| [AGENT-B.md](../tasks/AGENT-B.md) | Frontend + realtime client + SEO/WebMCP |
| [AGENT-C.md](../tasks/AGENT-C.md) | AI + worker + DevOps + security |

## Điều kiện còn thiếu

Chưa truy cập repository, schema/migrations, OpenAPI thực tế, GitHub issue đang mở, hạ tầng, quyền Haravan, AI provider, dữ liệu POS, hay kết quả benchmark. Đường dẫn và tên bảng/endpoint mới là thiết kế mục tiêu; phải lập mapping tới tài nguyên hiện có trước khi code. Không coi các chức năng trong prototype là production. Các quyết định nghiệp vụ chưa rõ được ghi trong PRODUCT_SCOPE; không dùng dữ liệu giả để vượt nghiệm thu.
