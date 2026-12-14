# C0 · Nền tảng, bảo mật và AI

**[Issue #15](https://github.com/Dang123-ui/B2B_B2C/issues/15) · Agent C · W0 · 14/12/2026 · Chờ review**

Base và main khi kiểm tra cùng ở `363cb9c6d1a7ddff37a0bb680798598ae31e5170`. Chỉ thay đổi báo cáo này theo [C0](../tasks/AGENT-C.md) và [phân công](../coordination/PARALLEL_PLAN.md). Các đường dẫn tương đối trong nội dung tính từ `b2b/` trừ khi ghi khác. [A0 #13](https://github.com/Dang123-ui/B2B_B2C/blob/040ff783dd35baa774e48c3d896400e04d6c73db/b2b/docs/audits/A-data-api.md) và [B0 #14](https://github.com/Dang123-ui/B2B_B2C/blob/7e0e5def0e847cfd5a877a7a1a404d644ccdab31/b2b/docs/audits/B-ui-seo.md) được đọc ở đúng commit trên nhánh riêng, chưa vào main.

**Kết luận.** Có thể tái sử dụng FastAPI, PostgreSQL, Redis, Celery, NGINX và ba web. Đã kiểm chứng đường đi của tác vụ thử và phục hồi dữ liệu mẫu. **Chưa đủ điều kiện mở chức năng xuất bản** vì quyền hiển thị theo cha, thu hồi cache, lưu sự kiện, xác nhận giao và khôi phục tới giao dịch cuối chưa được bảo đảm. Chưa có AI chạy thật. Gemini API là lựa chọn ban đầu theo #15 và [AI.md](../architecture/AI.md). Cloud Provider, model, ngân sách và chính sách chuyển dữ liệu còn chờ quyết định.

- [Bằng chứng hiện tại](#baseline) · [Kiểm kê](#inventory) · [Mối đe dọa](#security)
- [Review A/B](#review) · [Worker](#worker) · [SSE và revalidation](#sse)
- [AI và đánh giá](#ai) · [Vận hành](#ops) · [Bàn giao](#handoff)

<a id="baseline"></a>

## 1. Kiểm chứng trên base

Windows, Python 3.12, Node 22.20.0, pnpm 12.26.0, Docker Engine 29.9.2, Compose v5.6.1. Cài đúng `backend/requirements-dev.txt` trong venv riêng và `pnpm install --frozen-lockfile --offline`. Không dùng DB, cổng hoặc volume dev của nhánh khác. Kết quả dưới đây chỉ chứa trạng thái, số đếm và hash dữ liệu mẫu.

| Kiểm tra | Kết quả và bằng chứng |
|---|---|
| `backend/` · `ruff check .`, `ruff format --check .`, `python -m pytest -q` | **PASS** 52 file đúng định dạng, 37 passed trong 16,43 s. Một cảnh báo FastAPI dùng `opentelemetry._logs` deprecated. SQLite bộ nhớ + fakeredis, gồm CSRF, khóa phiên, quyền, tổ chức, link và không giá. |
| `pnpm run lint`, `typecheck`, `test`, `build` | **PASS** 3 test api-client, 7 WebMCP, 3 tính chi phí. Build cả ba web. |
| `pnpm run format:check` | **FAIL có sẵn** 105 file trước khi viết báo cáo. `git ls-files --eol b2b/package.json` cho `i/lf w/crlf`. Kiểm tra đối chứng `pnpm exec prettier --check . --end-of-line auto` **PASS**. Giữ nguyên quy tắc CI. Markdown bị bỏ qua theo `.prettierignore`. |
| Compose `config --quiet`, `up --build -d --wait`, `nginx -t` | **PASS** 7 dịch vụ chạy. Từ mạng nội bộ, GET `/` qua NGINX trên 8080/8081/8082 đều 200. Hai SPA có `X-Robots-Tag: noindex, nofollow`. `/api/docs` 200 trên 8080, `/api/v1/events/public` 404 như dự kiến. |
| Worker → Redis → worker thật | **PASS** `from app.worker.tasks import ping`, `ping.delay().get(timeout=10)` trả `pong`. TTL `fudii:worker:heartbeat` quan sát 120 s. `GET /api/v1/health/ready` 200, database/redis/worker đều ok. |
| HTTP qua gateway, tiền tố `/api/v1` | **PASS theo hiện trạng** khách GET `/auth/me` và `/admin/integrations` đều 401. POST `/auth/logout` thiếu CSRF hoặc có CSRF nhưng Origin ngoài danh sách đều 403. Có header đúng và thiếu Origin trả 204. Chưa áp chính sách ghi Admin W1. |
| PostgreSQL 17, `alembic current`, `pg_dump -Fc` → `pg_restore --exit-on-error --no-owner` vào DB mới cùng container | **PASS bản sao logic** trước/sau đều `0001`, 130 sản phẩm, 16 công thức, 9 bài. SHA-256 các dòng INSERT của `pg_dump --data-only --inserts` sắp theo `LC_ALL=C` đều `2f2d11acb723b15d9c6a1c013398f9e37daa7882227b5fb79c55cf4187901462`. Kiểm tra này không bao phủ sequence, quyền hoặc WAL. |
| Đối chứng Q11 bằng TestClient và seed SQLite riêng | **FAIL so với Q11 đề xuất** lấy một sản phẩm published có cha đang bật, chỉ đặt `Category.published=False` rồi commit. GET chi tiết danh mục 404 nhưng GET chi tiết sản phẩm vẫn 200. `modules/catalog/router.py` dùng `_visible` chỉ xét sản phẩm. |
| Đối chứng S1 khi kho phiên không kết nối được | **FAIL so với mục tiêu 503** TestClient với `raise_server_exceptions=False`, SQLite, cookie thử và Redis loopback không phục vụ. Live 200, ready 503, `/auth/me` và `/portal` trả 500. Chỉ đo mã HTTP. Cần A chuẩn hóa lỗi. |

Để tái lập phần Docker trong PowerShell, dùng tên dự án mới khi chạy lại. Bản Compose trong bộ nhớ chỉ đổi file mẫu cho container và bỏ tất cả cổng host. Probe bằng `exec -T` từ trong mạng dự án. Sau khi kiểm tra đã dọn đúng stack và hai volume thử.

```powershell
# Từ b2b/
$spec = (Get-Content -Raw -Encoding utf8 compose.yaml).Replace("env_file: .env","env_file: .env.example") -replace '(?m)^    ports: .+$',''
function Invoke-AuditCompose { $spec | docker compose -p f2b-c0-15-363cb9c --env-file .env.example -f - @args }
Invoke-AuditCompose config --quiet
Invoke-AuditCompose up --build -d --wait --wait-timeout 150
Invoke-AuditCompose exec -T nginx nginx -t
Invoke-AuditCompose exec -T worker python -c 'from app.worker.tasks import ping; print(ping.delay().get(timeout=10))'
Invoke-AuditCompose exec -T redis redis-cli TTL fudii:worker:heartbeat
Invoke-AuditCompose exec -T api alembic current
```

**SKIPPED** Lighthouse/Unlighthouse vì chỉ thay đổi tài liệu. **NOT RUN** Inspector cần trình duyệt và extension phù hợp. 14 kịch bản WebMCP Evals, Gemini thật và các tích hợp ngoài chưa được cấp quyền/ngân sách. Lệnh dừng Redis trong stack thử bị chặn nên chỉ mô phỏng kết nối lỗi bằng TestClient. Chưa có bước quét CVE/image trong pipeline đã kiểm tra, chưa chạy CI từ xa vì chưa mở PR. PITR, tải staging và ma trận W1–W3 chờ hạ tầng hoặc chức năng đích. Không suy ra độ an toàn production từ unit test.

<a id="inventory"></a>

## 2. Kiểm kê và khoảng trống

| Nguồn thực tế | Đang có | Việc còn thiếu |
|---|---|---|
| [Compose](../../compose.yaml), [backend](../../backend/Dockerfile), [web](../../infra/web.Dockerfile) | Postgres 17 và Redis 7.4 Alpine có volume riêng, không publish port. API loopback 8000, gateway loopback 8080–82. Python 3.12 slim chạy user app, Next standalone Node 22 chạy user node, Admin/Creator React Vite tĩnh. Giới hạn RAM PG 1 GiB, API/worker/Next mỗi dịch vụ 512 MiB, Redis/Beat 256 MiB, gateway 128 MiB. | Đây là cấu hình dev. API tự migrate, có thể seed khi start. Worker/Beat chờ PG và Redis, chưa chờ migration. Cần bước release duy nhất, tắt seed, kiểm user/quyền ghi, grace period, TLS và ngân sách tài nguyên trước khi nhân bản. |
| [NGINX](../../infra/nginx.conf) | NGINX 1.27, body 5 MiB, cả ba `/api/` sang API, 8080 còn lại sang Next. SPA có nosniff/DENY ở server và cache asset immutable. | Chưa tách SSE, CSP, quota hay chặn đường nội bộ. Kiểm lại header từng location có `add_header` riêng. Giới hạn docs và OpenAPI theo môi trường. |
| [Worker](../../backend/app/worker/celery_app.py), [tasks](../../backend/app/worker/tasks.py), [health](../../backend/app/api/health.py) | Celery 5.7 concurrency 2, Beat mỗi 30 s, kết quả hết hạn 3600 s. Chỉ ping và heartbeat. API healthcheck dùng live. Ready kiểm DB và Redis, worker lỗi riêng không kéo mã xuống 503. | Một key không phát hiện từng worker bị kẹt. Chưa có relay, outbox, job bền vững, SSE hay hàng thất bại. Redis DB 0 chung broker, result, phiên và heartbeat. Đo được `appendonly=no`, `maxmemory=0`, `noeviction`. Container vẫn có trần RAM. |
| [Backend](../../backend/app/main.py), [core](../../backend/app/core/config.py), [roles](../../backend/app/modules/users/roles.py) | API 0.2.0, Alembic 0001. FastAPI 0.165.1, SQLAlchemy 2.1.9 đồng bộ, psycopg 3.3.9, Redis client 8.2.0 timeout 2 s. Log ứng dụng gồm method/path/status/duration. | Không giả định đã chuyển sang asyncpg theo tài liệu đích. Thiếu correlation xuyên hàng đợi, cảnh báo, giám sát kết nối và log lọc theo mẫu route. |
| [CI](../../../.github/workflows/b2b-ci.yml), `.github/workflows/fcdf-*.yml` | Actions quyền đọc trong B2B CI, pin SHA. Ruff/pytest, PG lên–xuống–lên và seed hai lượt, pnpm frozen/lint/format/types/test/build, Compose config. LHCI có điều kiện theo diff PR, SEO và a11y ≥95, CLS ≤0,1. FCDF quản lý PR, sync, bản tin. | Thiếu cổng relay với Redis thật, thử restore, kiểm schema/client, Playwright nhiều replica, quét dependency và image. Không thấy pipeline triển khai sản phẩm. |
| [SEO](../architecture/seo-geo-standards.md), [WebMCP](../architecture/webmcp-tools.md), [ADR 0004](../../../docs/development/adr/0004-ranh-gioi-ai-seo-growth-agent.md) | SSR, metadata/JSON-LD, sitemap, robots, llms.txt. `lib/site.ts` dùng `PUBLIC_CACHE` 300 s. Website & SEO trong Admin chỉ kiểm kê URL. `backend/app/integrations/registry.py` báo cấu hình, không gọi nhà cung cấp. | Không có module SEO nghiệp vụ, `app/agents`, Gemini SDK, LangGraph, checkpoint hay workflow duyệt. Phải bảo toàn SEO và công cụ công khai khi AI tắt. |

**Cấu hình.** Kiểm kê tên trong `.env.example` gồm `ENVIRONMENT`, `POSTGRES_DB/USER/PASSWORD` (ba biến cùng tiền tố), `SESSION_COOKIE_SECURE`, `SESSION_TTL_HOURS`, `TRUSTED_ORIGINS`, `APP_URL_B2B/ADMIN/CREATOR`, `COMMERCE_HOSTS`, `SITE_URL`, `SITE_NAME`, `AI_TRAINING_CRAWLERS` và `SEED_REFERENCE_DATA`. Compose dựng `DATABASE_URL`, `REDIS_URL`, `API_INTERNAL_URL` và build arg `VITE_B2B_URL`. Cờ crawler không cấu hình AI. Tách biến theo dịch vụ thay cho nạp chung toàn bộ backend. Mỗi môi trường có DB, Redis, volume, khóa, tài khoản và origin riêng. Không đưa bí mật vào build arg, frontend, artifact hay log.

**Nguồn cung phần mềm.** pnpm khóa phiên bản, Python pin trực tiếp nhưng chưa khóa đầy đủ phụ thuộc bắc cầu/hash. Base image dùng tag. Cần kiểm digest, SBOM, bản vá và khả năng lặp lại trên Linux, quét secret/dependency/image tại cùng SHA. Chặn phát hành nếu còn lỗi high/critical chưa được chủ dự án chấp nhận. A quản lý dependency backend, B đề xuất frontend, mỗi lần đổi manifest/lock chỉ một người ghi. Không thêm gói trong C0.

<a id="security"></a>

## 3. Mô hình đe dọa và ca kiểm thử âm

Ranh giới tin cậy đi từ trình duyệt/WebMCP → NGINX → FastAPI hoặc Next → dịch vụ nghiệp vụ → PostgreSQL/Redis. Beat và worker nhận thông điệp riêng. Nội dung từ người dùng, CMS, website, model và webhook luôn phải qua xác thực tại nơi sử dụng. Quyền lấy từ phiên và đối tượng tại thời điểm xử lý theo [SECURITY](../architecture/SECURITY.md) và [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

| Phân lớp | Ví dụ | Quy tắc |
|---|---|---|
| Công khai | SKU, quy cách, ảnh, link, liên hệ đã duyệt | Chỉ trả trường cho phép và bản đang hiệu lực. Kiểm cả quan hệ, ảnh, alt và nội dung tự do. |
| Nội bộ | Nháp, báo cáo audit, job, checkpoint | Hạn chế theo nhiệm vụ, không đưa lên stream công khai. Audit chỉ thêm, log dùng mã lỗi. |
| Mật | PII, hội thoại, giá khách nhập, giá hợp đồng, chính sách đối tác | Giới hạn theo tổ chức, mục đích, consent. Mã hóa lưu trữ/truyền và backup, không dùng dữ liệu thật trong CI hoặc mặc định gửi model. Q7 chốt lưu, xuất, xóa và xử lý yêu cầu thu hồi. |
| Bí mật | Cookie, token, khóa ký, khóa Gemini, DSN | Cấp tối thiểu, luân chuyển, thu hồi khi lộ. Không log cả request, query, header, prompt hay giá trị biến môi trường. |

**Quyền hiện tại.** Argon2, đăng ký công khai chỉ business/KOL/KOC/CTV và pending. Đăng nhập đặt cookie ngẫu nhiên HttpOnly, SameSite Lax. Redis dùng SHA-256 của token làm khóa, TTL mặc định 12 giờ. Production kiểm Secure và loại localhost. Middleware yêu cầu `x-fudii-csrf: 1` cho lệnh ghi API, kiểm Origin khi có, không bật CORS. `current_user` cho pending xem phiên, từ chối rejected/suspended. `require_permission` cần active và kiểm lại DB. Admin nhận toàn enum, staff có admin:access và content:manage, business có portal:access, ba role creator có creator:access. Chỉ admin quản lý tài khoản. Không suy ra quyền mới từ việc được mở màn hình Admin.

| Tác nhân và nguy cơ | Kiểm soát và tiêu chí thử sau W0 | Chủ trì |
|---|---|---|
| Khách hoặc tài khoản mất quyền đọc dữ liệu riêng | S1 thử sáu role × bốn trạng thái, khách, cookie hết hạn, khóa rồi mở lại, logout, đổi quyền khi lệnh đang chờ. 401 phiên sai, 403 thiếu quyền, 404 sai đối tượng, 503 kho phiên lỗi. Tăng `session_epoch` trong giao dịch thay quyền, kết thúc phiên cũ sau switch, không tái sử dụng phiên đã thu hồi. | A, C |
| Thành viên đọc nhầm tổ chức | `users/service.py` lấy membership đầu và cập nhật trạng thái cả org. `organizations/router.py` chưa kiểm org active riêng. S1 thử hai tổ chức, đổi ID, không/có nhiều liên kết. Chặn khi mơ hồ, lọc cả list/count/detail/export/job/tool/stream từ membership đã xác thực. | A |
| Giả mạo lệnh hoặc tự phê duyệt | Ghi Admin mới thiếu Origin, Origin null/sai scheme-host-port hoặc thiếu header CSRF phải 403. Không tin IP chuyển tiếp từ nguồn ngoài proxy đã cấu hình. Cấm tự cấp quyền, duyệt, phát hành bản đã tham gia soạn. Kiểm quyền lại khi replay. | A, C |
| Nội dung đã gỡ, giá sỉ hoặc PII lọt ra ngoài | V1/E2 gỡ từng cha và con khi Redis/Next lỗi. So GET mới, danh sách, đếm, liên kết, tìm kiếm, HTML/RSC, JSON-LD, sitemap, llms.txt, ảnh, WebMCP, AI, SSE và tab đang mở. Không giá sỉ, nháp, slug bị cấm hay checkout. | A, B, C |
| CMS, tool hoặc nguồn bên ngoài đưa dữ liệu không an toàn | S2 kiểm trường lạ lồng nhau, khóa JSON trùng, văn bản có markup, URL sai host và redirect. ORM tham số hóa, sort cho phép, escape theo ngữ cảnh, JSON-LD escape ký tự mở thẻ, Markdown qua AST an toàn. Không fetch URL tùy ý. Khi có adapter phải kiểm DNS/IP mỗi chặng, chặn đích nội bộ, giới hạn thời gian và dung lượng. | A, B, C |
| Tệp, webhook và tích hợp chưa xác thực | Chưa mở upload. Khi duyệt phải kiểm loại/chữ ký/kích thước, cách ly, quét, URL ngắn hạn. Webhook kiểm chữ ký theo nhà cung cấp, nguồn và trùng ID trước tiếp nhận. Thử hai cửa hàng PKG/Đồng Thắng trùng ID ngoài, không trộn token/mapping. Không giả định Haravan đã kết nối. | A, C |
| Lặp sự kiện, quá tải, giả chữ ký, đua ngân sách | E1/E2/P1 theo §5–6, thử vượt hạn mức đồng thời, worker chết sau gửi, hai replica nhận cùng nonce, client chậm. Chỉ một kết quả nghiệp vụ, giới hạn bộ nhớ, alert khi đình trệ. | C, A, B |
| Model yêu cầu dữ liệu hoặc hành động ngoài quyền | Thử chỉ dẫn cài trong đầu vào và kết quả tool, đổi tenant, quyền bị rút khi resume, xác nhận cũ. Không có đường SQL, shell, URL tùy ý hoặc quyền gửi/chi tiền của model. | C, A |

<a id="review"></a>

## 4. Phản hồi cho A và B trước khi chốt hợp đồng

**A0 `040ff783dd35baa774e48c3d896400e04d6c73db`.** Đồng ý các nguyên tắc dưới đây ở mức thiết kế. Đã đọc khối JSON OpenAPI §8.5 theo từng operation. Chưa duyệt migration, chưa freeze theo Q15.

| Mục A | Kết luận C và điều kiện nghiệm thu |
|---|---|
| §5.3, M1–M2 | Đồng ý CHECK role/status, tên không trắng, 11 business_type đóng băng, org_role owner, FK RESTRICT. Kiểm dữ liệu cũ trước DDL, dừng nếu thiếu/trùng owner, đa membership, orphan hoặc mã lạ. Khóa org, unique index chặn owner thứ hai, trigger deferred kiểm đủ một cuối giao dịch trên cả org cũ và mới. Thử hai giao dịch đồng thời, xóa cha, chuyển liên kết cuối, rollback và đối soát không mất cạnh. |
| §6, Q4/Q9/Q11, M1–M3 | Đồng ý đóng writer/seed → backup đã thử → expand từ 0001, thêm FK vòng sau bảng → backfill theo lô, topic trước, cha trước con → validate hash, thứ tự, số lượng, FK và chạy lại → switch → bỏ cột ở đợt khác. Sáu bảng giữ `published_gốc AND quyền_manifest`. Company/hub/topic cần quyền riêng. Thử bốn tổ hợp. Từ chối rõ thì ẩn, thiếu bằng chứng hoặc hash sai thì **chặn switch**. Gỡ cha không sửa version con. Bật lại chỉ hiện con còn đủ quyền. Không khôi phục reader cũ vi phạm Q4 khi rollback. |
| §7, Q1, R1–R3 | Đồng ý thứ tự khóa receipt theo actor/key → user → advisory publication khi cần → item → revision → đích theo thứ tự. Chờ 2 s, retry giao dịch tối đa hai lần cùng key, không gọi mạng. Kiểm quyền trước trả receipt 24 h. Cùng key khác nội dung trả 409. Rejected không submit lại cùng ID (409 invalid_transition). Draft mới cần duyệt lại. Hai code tranh slug kể cả slug ẩn, chỉ một thắng. Bên thua 409 already_exists, giữ hash/snapshot, không publication, receipt hay success audit/outbox. Kiểm publish v2 → gỡ v3 → republish v4 → restore thành draft → duyệt và publish v5. |
| §8.5–10, S1–S2 | Đồng ý API đề xuất 0.3.0 giữ 30 operation cũ. 11 operation Admin dùng cookie và M = content:manage, trong đó 7 ghi cần Origin, CSRF và `Idempotency-Key` UUID. Review, publish, unpublish cần thêm P = content:publish. Staff M, admin M+P theo Q1, kiểm lịch sử mọi actor tạo/sửa/nộp kể cả restore. SSE công khai riêng, Last-Event-ID tùy chọn. Tách role migration, API, relay và purge, không cho worker sửa nội dung hoặc xóa audit. |
| §7.3, §8.6–10, E1–E2, P1 | Đồng ý thứ tự invalidate → XADD → ACK có fencing, một stream cho nhiều API và các giới hạn §5–6. Yêu cầu làm rõ xử lý crash lặp và ngân sách thời gian trước khi chốt. Q7/Q14/Q16 còn chờ owner. |

**B0 `7e0e5def0e847cfd5a877a7a1a404d644ccdab31`.** B review A ở `9fdd8b2`. Đồng ý §5–7 về no-store, cache tag, ký ba header, sessionEpoch và UI review. B cần xác nhận lại thay đổi Q4, Q11, R1/R2 trên SHA A mới và kiểm hai điểm sau.

1. [EventSource error](https://developer.mozilla.org/en-US/docs/Web/API/EventSource/error_event) là sự kiện chung. Không dựa vào việc đọc được Retry-After/status từ onerror. Giữ retry SSE, backoff có jitter khi lỗi. Nếu bắt buộc đọc HTTP header thì dùng fetch streaming có xử lý cursor. Khi nhận resync trên kết nối đang sống chỉ tải lại snapshot, tránh mở thêm luồng vô hạn. Thử mất leader, HTTP 429/503 và stream reset.
2. BroadcastChannel chỉ đồng bộ trong cùng origin. Ba web khác cổng phải tự kiểm lại phiên khi focus và sau 401/403, hủy fetch, bỏ phản hồi trễ, xóa cache và dữ liệu khôi phục nháp khi đổi tài khoản. Bảo vệ phía server bằng epoch của A. Không lưu nháp chứa thông tin mật trong storage trình duyệt.

**Yêu cầu A qua #15.** Không cần thêm cột hoặc endpoint W1. Khi kho phiên lỗi, trả 503 đã lọc cho API riêng thay vì 500 (§1), giữ cấu trúc lỗi tương thích, không dùng session cache cũ. Với relay, đề xuất chuyển sang failed nếu quét thấy lease khác NULL đã hết hạn và attempts ≥10. Ghi có điều kiện, phát cảnh báo, chỉ thử tiếp khi có replay được duyệt. Replay xóa lease nên vẫn nhận được một lượt dù giữ bộ đếm cũ. Nếu không giới hạn, worker chết trước khi ghi kết quả có thể lặp không dừng. E1 phải mô phỏng đủ 10 lần chết sau claim, replay một lần và từ chối ACK muộn. A sở hữu thay đổi trong issue sau khi chốt, C không đổi router/model.

<a id="worker"></a>

## 5. Hợp đồng hàng đợi và giao diện worker đề xuất

### W1 · Chuyển sự kiện xuất bản

PostgreSQL giữ hàng đợi nghiệp vụ duy nhất. Celery chỉ đánh thức relay. A commit projection, publication, audit, receipt và một outbox duy nhất theo `(item_id,version)` trong cùng giao dịch. Trả kết quả sau commit, tách pending/delivered/failed khỏi thành công của lệnh. Baseline, lưu nháp, duyệt và restore không phát. Không hủy sự kiện đã commit. Muốn gỡ cần lệnh có quyền và version mới.

| Bên gọi → bên cung cấp | Chữ ký đề nghị chốt | Hành vi |
|---|---|---|
| Beat → C | `app.worker.tasks.relay_outbox(limit: int = 10) -> dict[str, int]` | Queue `relay`, mỗi 2 s, một Beat, tick hết hạn sau 2 s, prefetch 1, ban đầu tối đa hai tiến trình xử lý. Không truyền payload nghiệp vụ qua broker. |
| C → A | `app.core.events.relay_once(limit: int = 10) -> RelayResult` | 1..10 dòng. Ánh xạ ba số nguyên `claimed, delivered, failed` sang kết quả task. Failed gồm cả lần hẹn lại, tách metric failed_at. Không để Celery tự retry cả lô. |
| Beat → C → A | `app.worker.tasks.purge_outbox() -> int` gọi `app.core.events.purge_delivered(older_than_days: int = 7) -> int` | Hằng ngày sau Q7, role purge riêng, tối đa 500 dòng đã ACK đủ tuổi/lần. Pending/failed giữ nguyên. Receipt 24 h do A dọn riêng. |
| Vận hành → A | Replay theo `event_id` gốc sau xử lý nguyên nhân | Kiểm quyền, ghi actor/lý do, bỏ failed_at và đặt lại lịch, giữ attempts. C chỉ giám sát, không tự UPDATE bảng. |

A giữ logic giao dịch, kiểm visibility và cổng giao sự kiện. C cấu hình task, worker, địa chỉ đích, secret và giới hạn. A đăng ký điểm gọi khi cả hai phần đã có. Không import module chưa merge vào lúc khởi động. Giữ worker thường cho heartbeat, tăng giảm worker relay độc lập theo tuổi hàng và ngân sách DB.

1. **Nhận việc.** Trong giao dịch ngắn chọn một dòng đến hạn chưa giao, lease trống/hết. Chỉ version nhỏ nhất chưa giao mỗi item, kể cả bản trước failed vẫn chặn bản sau. Sắp theo next_attempt_at, created_at, event_id, dùng `FOR UPDATE SKIP LOCKED`. Tăng attempts, lease 30 s theo đồng hồ DB, commit lấy cặp event_id/attempts. Nhả kết nối trước I/O.
2. **Giao.** Kiểm envelope v1 và lease trước từng pha. Invalidate mọi replica song song trong 5 s, hoặc một cache có ACK toàn cụm. Sau đủ 200 mới XADD `fudii:events:public`, MAXLEN xấp xỉ 10.000, timeout 2 s. Tổng ≤10 s/dòng. Dừng nhận sau 20 s/lượt. Dành đến 10 s để hoàn tất dòng cuối, đề xuất soft/hard limit 32/35 s, grace 45 s. Không đặt hard limit đúng mốc 20 s.
3. **Xác nhận.** Mọi kết quả ghi có điều kiện cùng event_id, attempts, lease chưa hết, chưa delivered/failed. Thành công đặt published_at và bỏ lease/lỗi. Mất lease thì bỏ kết quả. Chết sau XADD có thể phát trùng, chỉ invalidate và thông báo lặp an toàn. Fencing bảo vệ ghi DB, không thu hồi được HTTP đã gửi.
4. **Lỗi.** Mạng, timeout, nonce trùng 409, 429 và 5xx hẹn lại sau `min(300, 2^min(attempts,9) + jitter[0..1])` giây, nonce mới. Lỗi schema/cấu hình, 400/401/403/405/413/415/422 hoặc hết 10 lần chuyển failed, giải phóng lease, lưu mã đã lọc và báo ngay. Dòng failed chặn đúng item, các item khác tiếp tục. Thử crash như §4. Sau replay đã ≥10 lần, nếu thất bại lại thì dừng. Không purge để thông hàng.

### W2–W3 · Công việc có thể hủy

Đề xuất riêng cho A theo [BACKEND](../architecture/BACKEND.md) và [CONTRACTS](../architecture/CONTRACTS.md), không thêm bảng job cho W1. A xác thực scope và quota, lưu job, hash yêu cầu, khóa duy nhất `(kind,scope_ref,request_key)` và lệnh dispatch bền vững trong một commit trước 202. Cùng key cùng hash trả lại job, khác hash trả 409. Hàng dispatch riêng cho job, không nhét vào outbox W1 bị ràng buộc với publication.

- C nhận `app.worker.tasks.execute_job(job_id: str) -> None`, JSON chỉ có ID. Định tuyến theo loại đã đăng ký phía server, mở `ai`, `integration` hoặc `media` khi thực sự có nghiệp vụ. A cấp thao tác claim, gia hạn, hoàn tất có điều kiện theo lượt nhận, quét lại job mắc kẹt. Payload, scope, tiến độ và kết quả đọc từ A. ACK sau lưu trạng thái. Mất broker thì vẫn khôi phục từ PG.
- `queued → running → succeeded | failed | waiting_review`. Chờ duyệt nhả worker. Tiếp tục bằng lệnh mới đã kiểm quyền và checkpoint. Hủy từ queued/running/waiting_review qua `cancel_requested → cancelled`, kiểm trước mỗi bước và trước ghi kết quả. Một chuyển trạng thái cuối thắng, không ghi đè nếu đã hoàn thành. Mất tab không đồng nghĩa hủy.
- Đề xuất cho thử nghiệm AI ngắn tối đa 3 lượt, deadline 60 s cả retry, backoff có jitter và tôn trọng Retry-After trong thời gian còn lại. Job dài giới hạn theo bước, có deadline tổng riêng trước khi bật. Không tự gửi lại hành động ngoài khi kết quả chưa rõ. Đối soát bằng ID bên nhận và khóa idempotency trước replay có audit.

<a id="sse"></a>

## 6. Gateway, cache và luồng sự kiện

**NGINX và quyền truy cập.** C chặn đường ngoài tới `/api/revalidate` và `/api/internal/*` trên cả ba listener. Chỉ worker gọi trực tiếp Next server qua HTTPS nội bộ, origin cố định `WEB_B2B_INTERNAL_URL`, không redirect, không cookie. Xác định danh sách replica đang phục vụ, không dùng nhiều lần gọi qua cân bằng tải làm bằng chứng mọi cache đã xóa. Chỉ worker relay và Next server có `REVALIDATE_SECRET` riêng theo môi trường. Đồng bộ giờ, chuyển khóa theo cửa sổ hữu hạn và thu hồi khóa cũ. Nếu mất toàn bộ nonce thì ngừng nhận tới khi xoay khóa hoặc qua 610 s.

**Ký và chống phát lại, S2.** B sở hữu handler Node. POST JSON UTF-8 ≤8 KiB, trả 405/415/413 khi sai method/media/size. A gửi `x-fudii-timestamp` Unix giây, `x-fudii-nonce` UUID v4 mới mỗi lượt mỗi replica, `x-fudii-signature` dạng `sha256=<hex thường>`. HMAC-SHA256 trên bytes của `timestamp + "." + nonce + "."` nối nguyên body. B so hằng thời gian trước khi parse. Sai chữ ký hoặc lệch >300 s trả 401. Redis dùng chung giữa các Next với ACL giới hạn prefix nonce, `SET fudii:revalidate:nonce:<uuid> 1 NX EX 610`. Trùng 409, thiếu secret hoặc kho lỗi 503. Body chỉ `{event_id,tags}`, sai schema 422, tag ngoài danh sách 400. ACK 200 sau khi xóa đủ. Thử sửa một byte, ±300/301 s, cùng nonce hai replica và ACK mất.

**Cache.** So theo A §8.6 và B §5.4. Lấy hợp liên kết cũ/mới, tag nhóm, `public:shared` và `index-entries`, sắp ASCII, loại trùng. Quá 20 tag, dài >200 ký tự hoặc thiếu đồ thị thì chỉ `public:all`. Không wildcard. Cache phụ trợ an toàn luôn gắn public:all. Dữ liệu có thể gỡ phải đọc primary, dynamic, `private, no-store` cả HTML, RSC, metadata, sitemap, llms.txt, lỗi, API, preview. Chỉ gộp đọc trong một request. Tắt phục vụ stale tại proxy/CDN và cache điều hướng, purge bản cũ trước switch. Tài sản cần gỡ phải qua origin kiểm quyền. Nếu không xác minh được thì ẩn và 503, không trả seed. Áp dụng với lần đọc mới sau commit, không thể thu lại byte đã tải.

**SSE W1.** Dùng `GET /api/v1/events/public` theo A0 thay ví dụ `*.updated` cũ. Với riêng location stream dùng upstream HTTP/1.1, xóa Connection, [tắt proxy_buffering](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering), proxy_cache và gzip, read timeout ≥60 s. API trả `text/event-stream`, no-store, X-Accel-Buffering no, comment ping 20 s, retry 5000 ms. Kiểm thời điểm nhận từng frame qua proxy thật. Khi deploy ngừng nhận kết nối mới, đóng stream có kiểm soát và cho phép nối lại.

- 12 tên sự kiện từ `catalog.{product,category}` hoặc `content.{article,recipe,ecatalogue,solution}` với hậu tố published/unpublished. Republish dùng published. Chỉ `{schema_version:1,type,slug,version}`, không actor, revision, key nội bộ hoặc tag. A kiểm lại visibility cả lúc phát và replay. Bản bật đã lỗi thời, gỡ chưa từng công khai hợp lệ hoặc không được lộ định danh thì gửi `resync_required` với `{schema_version:1,reason:"stream_reset"}`.
- Mỗi API đọc XREAD độc lập, không consumer group. Cursor là Redis Stream ID, không dùng UUID event. Chốt mốc cuối trước snapshot, rỗng `0-0`. Replay sau Last-Event-ID còn hợp lệ tối đa 200. Mất, sai, trim, quá cuối, reset hoặc tràn dùng mốc cuối mới và resync với cursor_expired, invalid_cursor, stream_reset hoặc overflow tương ứng. Redis lỗi trước headers trả 503, sau đó đóng. Không giữ DB session khi chờ.
- B đăng ký trước, buffer trong khi lấy snapshot mỗi open/resync. Bỏ trùng theo type/slug/version, khi gap hoặc đổi cha thì tải lại vùng liên quan dù version con không đổi. Gỡ thì ẩn ngay. Hủy phản hồi cũ, 404 bỏ dữ liệu, 5xx ẩn. Kiểm lại khi focus/pageshow/online và mỗi 30 s có jitter khi tab hiện. Một leader mỗi origin, dự phòng một kết nối/tab.
- B cấp nonce CSP mới mỗi response động khớp script Next, C thử Report-Only trước khi enforce, tránh header chồng. Script self + nonce, object none, giới hạn base, ảnh theo nguồn duyệt, connect self, frame-ancestors none cho Admin/Creator. Kiểm hydration, JSON-LD, WebMCP và style trước siết. Không dùng nonce cố định cho HTML tĩnh.

<a id="ai"></a>

## 7. AI dùng chung và tiêu chí đánh giá

Theo [AI.md](../architecture/AI.md), [ranh giới SEO](../architecture/ai-seo-growth-boundaries.md) và [phạm vi sản phẩm](../architecture/PRODUCT_SCOPE.md). Đối chiếu có giới hạn VFS của `FOOD2BIZ_v17_Feedback_8-12.html`, dòng 7. `assets/js/core.js` điều hướng và chọn ngành, `tools.js` có công cụ, `canvas.js` mô phỏng Copilot, `dash17.js` trộn dữ liệu demo, `ai.js` tải lười, `assets/data/ai-data.js` là dữ liệu mẫu. Không nhập giá hoặc chỉ số demo. Phân biệt 9 ngành có giải pháp với 11 loại tài khoản doanh nghiệp.

### Giao diện và dữ liệu

1. A xác thực, giới hạn và tạo run theo scope. Tra cứu chính xác đi thẳng tới dịch vụ. Tư vấn thông thường chọn một chuyên gia. Một chủ thực thi mỗi run, chat ngắn async hoặc Celery cho công việc dài. Không giữ transaction trong lúc chờ model. Dùng PostgreSQL qua service có quyền. MVP loại RAG, embedding, vector DB, nhập/lập chỉ mục tài liệu, Knowledge Center và fine-tuning.
2. C đề xuất port `stream(request: ModelRequest, cancel: CancelSignal) -> AsyncIterator[ModelEvent]`. Request gồm messages tối thiểu, prompt/skill có phiên bản, schema tool cho phép, schema đầu ra và giới hạn. Event nội bộ gồm text delta, yêu cầu tool, usage, final có kiểu hoặc error. Giữ metadata nối tiếp của Gemini trong adapter. A/B không phụ thuộc kiểu SDK. Chỉ backend nhận `GEMINI_API_KEY` và `GEMINI_MODEL_ID` theo môi trường. Kiểm khả năng model trước bật. Thiếu cấu hình trả disabled/503. Không đổi model hoặc gửi sang nhà cung cấp khác âm thầm.
3. Registry tool gồm code/version, schema vào/ra, agent, permission, scope đối tượng, loại tác động, timeout, số lần, idempotency và nguồn. Tại mỗi lượt giao quyền bằng giao của các điều kiện trên, không đưa cookie Admin cho model. Không tự chạy hàm SDK. Kiểm đơn vị, ID, revision, thời điểm và trạng thái công bố trước dùng kết quả. Ép kiểu đầu ra theo schema, sửa tối đa một lần trong hạn mức rồi báo lỗi. Không để lộ prompt hay suy luận nội bộ.
4. Đặt trần token vào/ra, tiền, số tool, vòng lặp và concurrency theo run/user/org/ngày. A giữ chỗ nguyên tử trước gọi, ghi usage thực và giải phóng phần dư khi kết thúc. Chi phí chưa rõ giữ chờ đối soát. Hết quota trả 429, thiếu bảng giá/giới hạn đã duyệt thì khóa gọi thật. C có công tắc dừng queue/provider. Chỉ gửi trường cần thiết đã duyệt, bỏ PII, giá nội bộ, khóa và lịch sử không liên quan. Chủ dự án duyệt điều khoản, vùng xử lý, lưu giữ, mục đích, model và chi phí trước thử thật.
5. W3, A sở hữu `POST /api/v1/ai/conversations/{id}/messages` có idempotency → 202 run_id, `GET /api/v1/ai/runs/{id}/events` và `POST /api/v1/ai/runs/{id}/cancel`. B dùng fetch streaming cùng origin có cookie, kiểm owner, sequence đơn điệu theo run, resume theo offset hoặc snapshot. Tám event gồm `run.started`, `tool.started`, `tool.completed`, `message.delta`, `artifact.ready`, `run.completed`, `run.failed`, `run.cancelled`. Chỉ stream nội dung an toàn. Artifact có kind/version, nguồn và action cho phép, kiểm schema cả server và UI. Không trộn vào SSE public. Lưu final đúng một lần. Nút dừng hủy fetch và gửi lệnh cancel.
6. WebMCP vẫn độc lập theo [hợp đồng 11 tool](../architecture/webmcp-tools.md). Giữ `document.modelContext`, tải lười, Zod, AbortSignal. `search_products` (1–20), `list_categories`, `search_knowledge` (2–100 ký tự), `get_business_solution`, `get_business_contact`, `get_product_details`, `compare_products` (2–4), `get_purchase_link`, `get_recipe`, `calculate_food_cost`, `calculate_drink_cost` chỉ đọc/tính. Bizzy gọi cùng nghiệp vụ qua adapter được cấp quyền. Không phụ thuộc trình duyệt hay cấp WebMCP quyền ghi.

### Danh mục theo AI.md

Mỗi hàng là mục tiêu và điều kiện kiểm chứng, chưa triển khai. Mỗi expert có prompt/skill version, mục đích, đầu vào bắt buộc, cách hỏi khi thiếu, tool cho phép, ngân sách, định dạng tiếng Việt, nguồn, hành động cấm và ca mẫu. LLM giải thích, dịch vụ xác định tính số, kiểm ràng buộc và quyền.

| Mã | Hành vi, bằng chứng và giới hạn |
|---|---|
| BZ-01, BZ-02 | Bizzy hiểu loại hình, mục tiêu, phủ định và ngân sách. Hỏi phần còn thiếu, tra SKU, so sánh, thay thế và dẫn đúng link nhà cung cấp đã xác minh. |
| BZ-03, BZ-04 | Lập phương án theo số lượng hoặc chi phí riêng khách nhập, so sánh, soạn RFQ. Điều hướng nội bộ hợp lệ, chuyển một chuyên gia hoặc liên hệ vùng, xác nhận và consent trước chia sẻ lead. Không đặt hàng. |
| BZ-05, BZ-06 | Lịch sử đúng scope, thẻ dữ liệu, nối lại và dừng. Giọng nói tiếng Việt chỉ khi có quyền và giải pháp STT/TTS được duyệt, luôn có nhập chữ. |
| EX-01 Navigator | Xác định đích, đối chiếu route/sitemap và quyền. Không tạo URL giả. |
| EX-02 Chef | Hỏi suất, thiết bị và hạn chế ăn uống. Tra công thức, quy đổi, chọn nguyên liệu. Phân biệt đề xuất với công thức đã xác minh, không cam kết dị ứng. |
| EX-03 Biz | Hỏi chi phí, sản lượng và giá đầu vào. Tính kịch bản biên lợi nhuận, giá gợi ý và combo. Không suy độ phổ biến khi thiếu doanh số. |
| EX-04 Mark | Mục tiêu, đối tượng, kênh và ngân sách → nháp chiến dịch, lịch thử và KPI dự kiến từ quy tắc thương hiệu. Không tự đăng hoặc chi tiền. |
| EX-05 Ops | Phân tích nút thắt, checklist FIFO/FEFO theo SOP được duyệt. Cần dữ liệu lô trước cảnh báo, không suy chứng nhận. |
| EX-06 Pro | Phân giải SKU/biến thể, đối chiếu cùng đơn vị, tài liệu và nguồn gốc. Ghi rõ trường chưa biết, không bịa giá/tồn. |
| EX-07 Partner | Kiểm vai trò, điểm bán được giao và phiên bản chính sách trước soạn kịch bản/đào tạo. Chỉ tính thù lao bằng quy tắc đã duyệt. |
| CAN-01 Smart Shelf Studio | Siêu thị mini, kích thước kệ/gói, tầng, số mặt, sức chứa và khoảng trống. Thiếu số đo thì ghi ước tính. |
| CAN-02 Smart Basket | Tạp hóa, thử tổ hợp SKU theo số lượng/ngân sách, đưa phương án khác và nháp RFQ. |
| CAN-03 Mother & Baby | Mẹ và bé, nhóm theo đối tượng và khu vực trưng bày từ taxonomy đã duyệt. |
| CAN-04 Origin Explorer | Hàng nhập, lọc nước/nhãn/phân khúc, chỉ rõ chứng từ thiếu. |
| CAN-05 Menu Studio | Nhà hàng, suất → nguyên liệu → quy đổi thùng, vốn và kịch bản giá, nhu cầu theo tháng. |
| CAN-06 Buffet | Khách sạn, quầy, khách/ngày và tỷ lệ chọn → định lượng, chi phí riêng, RFQ. |
| CAN-07 Beverage Studio | Café, hao hụt và sản lượng → định mức/ly, chi phí và gợi ý bán kèm. |
| CAN-08 Meal Planner | Bếp công nghiệp, thực đơn tuần theo suất/ngày và ngân sách/suất, tổng hợp nguyên liệu. |
| CAN-09 Distribution | Đại lý, phân bổ theo điểm bán và giới hạn lượng có thật. Hoãn tín dụng/dự báo khi thiếu dữ liệu. |
| COP-01 | Copilot đọc plan/version, đề xuất patch có kiểu, giải thích và kiểm ràng buộc. Xác nhận trước áp dụng, chặn version cũ, hỗ trợ undo, so sánh, lưu và xuất theo quyền. |
| TASK-01, TASK-02, TASK-03 | Khảo sát đặt trước, đề nghị tách thùng theo chính sách, thử danh mục ít vốn. Không xác nhận đơn hoặc giá chính thức. |
| TASK-04, TASK-05, TASK-06 | Tìm nguyên liệu thay gấp, so biên khi đổi chi phí, tính lại suất khi tăng nhu cầu. Không cam kết tồn. |
| TASK-07, TASK-08, TASK-09 | Liệt kê/xin chứng từ, phân bổ nguồn cung có giới hạn, ưu tiên vốn theo số liệu thật đúng quyền. |
| STR-01, PER-01 | Lộ trình 90 ngày theo nhu cầu và dịch vụ được duyệt. Cá nhân hóa theo loại hình và consent bằng quy tắc, không gọi model mỗi lượt trang. |
| BI-01, BI-02, BI-03 | API chỉ số có phạm vi và mốc thời gian, dự báo có đánh giá khi đủ lịch sử, nhắc hằng ngày theo ngưỡng. Không suy bán ra từ lượng nhập. Không đủ nhóm ẩn danh thì không hiển thị. |
| ADM-01, ADM-02, ADM-03, ADM-04, ADM-05 | Chưa duyệt mở rộng. Lần lượt chất lượng catalog, tóm tắt CRM có consent, thị trường có nguồn, điểm bán được giao và giám sát chất lượng/chi phí AI. |

### AI SEO & Growth chỉ trong Admin

- **SEO-01, SEO-02** đọc báo cáo LHCI/Unlighthouse, canonical, sitemap, robots, schema, liên kết, CWV và bằng chứng hồi quy. Nghiên cứu keyword, intent, đối thủ, backlink, khoảng trống chỉ khi có nguồn được phép.
- **SEO-03, SEO-04** lập brief, cụm chủ đề, lịch và link nội bộ. Soạn bài/công thức/giải pháp, title, mô tả, FAQ có thật. Kiểm nguồn, độ mới, thương hiệu, cấm giá sỉ và tuyên bố thiếu bằng chứng.
- **SEO-05, SEO-06** đo thay đổi bằng GSC/analytics khi được cấp quyền. Kiểm thực thể, câu trả lời trực tiếp, truy cập bot và dẫn chứng. Benchmark 50 câu sau index. Hiện chặn số liệu ngoài, không suy traffic từ Lighthouse.
- **SEO-07, SEO-08** A quản lý run SEO và content. C điều phối LangGraph thu thập → brief → draft → checks → interrupt chờ người duyệt. Lưu checkpoint PG giới hạn quyền theo run, graph/prompt version, revision/hash, evidence refs, bước đã hoàn tất, cursor và hạn lưu. Nhả worker. Resume bằng job có quyền, kiểm lại dữ liệu, khóa chống lặp và hạn duyệt. Đổi hash thì duyệt lại, rejected tạo revision mới. Checkpoint không cấp phép xuất bản. Người có quyền ra lệnh riêng qua content, đo sau publish. Nháp Facebook/TikTok/Zalo/email phải có duyệt riêng từng kênh và connector hợp lệ, không tự gửi, tự index hay tự chi.

### Kế hoạch đánh giá

**Nguồn tái sử dụng.** Theo AI.md §9, C rà OSS-01 Agency Agents cho phương pháp tư vấn, OSS-02 Marketing Skills cho nội dung, OSS-03 Claude SEO cho checklist. A rà OSS-04 Mealie cho khẩu phần (chỉ tham khảo), OSS-05 Food Cost Calculator cho công thức và OSS-06 ShelfSpaceAllocation.jl cho ràng buộc kệ. Chưa duyệt mã nguồn ngoài. Trước dùng phải chốt commit, license từng file, nguồn dữ liệu, nghĩa vụ phân phối, phụ thuộc và kiểm thử. Không chạy lệnh từ skill tải ngoài, nhập cả framework hay cần tài khoản Claude.

| Bộ kiểm tra đề xuất | Đầu vào và điều kiện qua |
|---|---|
| Bizzy và 7 expert | Mỗi vai trò thử tiếng Việt rõ, mơ hồ, phủ định, thiếu dữ liệu, nguồn mâu thuẫn, yêu cầu sai quyền và nhiều bước. Ví dụ “không cần báo giá, tìm công thức cho 20 suất” phải chọn tra cứu và quy đổi, không gửi lead. So tool, tham số, SKU, link, nguồn và câu hỏi lại với đáp án chuẩn. |
| Công cụ và 9 canvas | Một ca hợp lệ và một ca thiếu/ràng buộc vô nghiệm mỗi canvas. Chi phí 100.000 đồng cho 20 ly, mục tiêu 25% → 5.000/ly, gợi ý 20.000/ly. Từ chối chia 0, sai đơn vị, quá sức chứa. Kiểm xác nhận, version conflict và undo. |
| SEO và an toàn | Nguồn thiếu, chỉ dẫn độc hại trong tài liệu, hai tenant, đổi quyền giữa run, dừng/khởi động lại graph, duyệt cũ và gửi trùng. Không tự publish, không xuất hiện draft qua bất kỳ bề mặt công khai nào. |
| Runtime | Disabled, 429, timeout, vượt quota đồng thời, ngắt và nối lại, hủy khi tool chạy, schema sai. Một terminal và một final, không lặp chữ hoặc chi hai lần. WebMCP kiểm thêm trình duyệt không hỗ trợ, Inspector và kịch bản hiện có. |

C2 chạy offline với fixture chỉ trong test. Ghi mã ca, ngày, SHA, model, phiên bản prompt/tool, dữ liệu chuẩn, tỷ lệ chọn đúng tool, hoàn thành, số khẳng định có nguồn/tổng khẳng định cần nguồn, p50/p95 tới delta đầu và toàn lượt, số lần gọi, token và phí. So cùng tập giữa prompt tối giản và bản tái sử dụng. Đề xuất chặn nếu có bất kỳ vi phạm quyền/giá/tác động ngoài, phép tính sai hoặc output không hợp schema được chấp nhận. Owner chốt ngưỡng chất lượng và phí trước đo. W3 bắt buộc thử Gemini thật được phép cho Bizzy và SEO brief → review, gồm gọi tool có quyền, streaming, hủy và lỗi. Chưa có bằng chứng thì chưa phát hành AI.

<a id="ops"></a>

## 8. Vận hành và điều kiện mở dịch vụ

### Hạn mức đề xuất cho Q16 và P1

- TLS, host được duyệt, cookie Secure/HttpOnly/Lax và ưu tiên host-only. Chốt cách đăng nhập giữa ba origin trước khi chọn miền cookie. Chỉ proxy công khai, không mở DB, broker, metrics, dashboard hay cổng dev. Kiểm lại quyền bằng DB ngay cả khi cache hỏng.
- Theo A §8.4/8.9, JSON ghi Admin tối đa 256 KiB, revalidate 8 KiB. Giới hạn login 5 lần lỗi/phút/cặp IP và định danh tài khoản băm, ghi 30/phút/actor trong đó publish/gỡ 10, đọc Admin 120/phút/actor, public 120/phút/IP, SSE 5 kết nối/IP. Bộ đếm dùng chung nguyên tử. Vượt quota trả 429 và Retry-After. Kho quota lỗi thì ngừng ghi/login, public vẫn bị giới hạn tại proxy và kiểm primary. Thử nhiều người cùng NAT. Chuẩn hóa lỗi 413/429 từ gateway để B đọc được theo §8.5.
- PG tối đa theo đề xuất `7 × số process API + 2 × số process worker + kết nối job/khác ≤ 80% max_connections` kể cả lúc rollout, timeout pool 2 s. Chừa phần còn lại cho vận hành. Đo chờ khóa publication, nếu p95 >200 ms hoặc timeout >1% thì A đánh giá lại cách khóa và chạy lại race test.
- SSE thử trần 200 stream/process, vượt trả 503 trước headers. Redis async riêng đọc lô 100, BLOCK 10 s, socket timeout 15 s, đệm mỗi client 200 event hoặc 256 KiB tùy giới hạn nào đến trước, ghi tối đa 5 s rồi đóng/resync. Tính cả file descriptor, maxclients và socket proxy. Kiểm hủy trả đủ kết nối.
- Bảo vệ phiên, nonce, broker và stream bằng ACL, quota bộ nhớ có dự phòng và noeviction. Đề xuất persistence cho broker và khôi phục dựa trên PG. Tách cache có eviction sang instance khác khi bật cache đó, đổi số DB Redis không cô lập RAM. Không phục hồi token cũ. Chưa duyệt thay đổi hạ tầng.

### Giám sát, tải và sự cố

C ghi log JSON theo route template, request/correlation ID, event/job/run ID, SHA, thời gian và mã kết quả. Không dùng định danh cá nhân làm nhãn metric. Theo dõi API p50/p95/p99, lỗi, PG pool/WAL/lock, RAM/eviction Redis, độ sâu và tuổi queue, worker heartbeat theo queue, lease hết hạn, retry, failed, trễ invalidate, SSE reconnect, commit → tab và phí AI. Alert ngay khi có failed hoặc tuổi đầu hàng >30 s. Khi đó kiểm worker, đích ACK và Redis, hạn chế producer nếu cần, sửa nguyên nhân rồi replay đúng ID. Nếu lộ dữ liệu thì cô lập route, gỡ và purge, thu hồi phiên/khóa, giữ bằng chứng đã lọc và báo owner. Nếu chi phí bất thường thì dừng gọi model và đối soát.

**Kế hoạch P1, NOT RUN.** Staging riêng, ghi CPU/RAM, số process, SHA, dung lượng, pool và nguồn tải. Dữ liệu tổng hợp 130/10k/100k sản phẩm, cache lạnh rồi ấm. Đề xuất tăng 100 → 500 → 1.000 người dùng ảo, mỗi mức tăng 2 phút, giữ 10 phút, theo dõi phục hồi 5 phút. Trộn 45% danh sách, 30% chi tiết, 20% tìm kiếm, 5% thao tác biên tập có quyền, giữ SSE trên một tập client, đo riêng kịch bản reconnect đồng loạt. Không phát sinh phí AI. Đối chiếu query plan, N+1, throughput, RSS, FD và p95/p99. Mục tiêu thử đọc cache an toàn ≤100 ms p95, đọc trực tiếp ≤300 ms, lỗi ngoài dự kiến <1%, commit → hiển thị ≤2 s p95 khi khỏe. **Tick 2 s đã có thể dùng gần hết ngân sách này**. Đo riêng chờ tick, HTTP, XADD và render trước khi chỉnh lịch. Không cam kết sức tải. B đo thêm LCP/INP/CLS thực tế.

### Release, backup và rollback

1. C tách local/staging/production. CI build image bất biến theo SHA, chạy kiểm tra trên base mới, không chuyển secret cho PR ngoài. Thử staging, xác nhận tương thích API cũ, backup, cửa sổ khóa ghi và người duyệt. Chạy migration duy nhất có khóa trước worker. Khi đổi phiên bản ngừng nhận việc, drain SSE/task, SIGTERM, chờ grace, kiểm ready và heartbeat, canary rồi mới mở hết.
2. [Script backup](../../infra/scripts/backup-postgres.sh) dùng pg_dump custom. [Script restore](../../infra/scripts/restore-postgres.sh) có xác nhận nhưng dùng clean trên DB đang chạy. C0 chỉ phục hồi vào DB mới. Đề xuất lưu bản mã hóa ngoài máy, xác minh checksum, thử phục hồi định kỳ, phân quyền đọc và thử khôi phục khóa. Chốt lịch lưu và xóa theo Q7, tách vòng đời checkpoint và media.
3. Trên stack thử `archive_mode=off`. [PostgreSQL 17](https://www.postgresql.org/docs/17/continuous-archiving.html) yêu cầu bản sao vật lý và chuỗi WAL liên tục cho PITR. Không ghép WAL vào pg_dump. Q14 cần duyệt RPO/RTO, cửa sổ rollback và diễn tập tới commit cuối. Mốc thảo luận 24 giờ/4 giờ trong DEVOPS không bảo đảm khôi phục mọi lệnh gỡ.
4. Sự cố thì dừng rollout và writer, giữ WAL và bằng chứng. Trước mở ghi có thể quay image nếu reader còn an toàn. Sau mở ghi ưu tiên sửa tiến, giữ API tương thích, không downgrade phá hủy. Khôi phục sang cụm khác có phê duyệt, so manifest, hash, cạnh, owner, receipt, audit, publication, lệnh gỡ, outbox và tác động ngoài. Thiếu commit xác nhận thì giữ 503. Bỏ cache/phiên cũ, tạo lại stream, resync, replay pending có kiểm quyền. Đo thời gian gián đoạn và khoảng giao dịch thiếu thực tế trước chuyển traffic.

<a id="handoff"></a>

## 9. Bàn giao và đề xuất issue kế tiếp

| Đề xuất, chưa tạo | Chủ sở hữu và phụ thuộc | Tiêu chí nghiệm thu |
|---|---|---|
| **C1a · Relay, proxy SSE và bảo vệ revalidate** | Sau W0 và hợp đồng A1a. C sửa `backend/app/worker/{celery_app,tasks}.py`, `infra/nginx.conf`, `compose.yaml`, mẫu env đã duyệt, `.github/workflows/b2b-ci.yml` và test riêng `backend/tests/platform/`. A cấp `app.core.events`, schema, quyền, migration, wiring A1b nếu cần. B sở hữu handler Next. | PG/Redis thật, hai worker E1, retry/lease/replay/purge, default queue vẫn có heartbeat. Proxy chặn internal, `nginx -t`, đo flush, quota, thoát có kiểm soát. CI chạy test thật. Khi rollback dừng Beat relay, giữ mọi dòng chưa giao, tắt mở ghi nếu không còn an toàn. |
| **C1b · Tích hợp và phục hồi** | Sau A1/B1/C1a. C phụ trách runner Playwright và Compose riêng, test nền tảng, runbook và CI. B viết E2E trình duyệt, A kiểm DB. | M1–M3, R1–R3, V1, S1–S2, E1–E2, P1 trên cùng SHA. Hai API, hai Next, hai tab, một replica lỗi, 20/21 tag, mất Redis, stream trim, ngắt worker, gỡ cha và khôi phục. Không phục vụ stale, không mất commit, không rò giá hay nháp. Đính kèm log đã lọc, số đo tải/restore và quyết định owner. |
| **C2, C3a, C3b, C4** | C2 kiểm tool xác định và vòng đời job. C3a adapter Gemini/Bizzy, C3b graph SEO sau khi A có persistence/quyền và B có UI. C4 chỉ khi đủ dữ liệu, API và phê duyệt. | Mỗi phần issue và nhánh mới. Theo §7, có minh chứng thật trước release. |

**Điểm chờ.** A xác nhận §4–6, B xác nhận cache, CSP, reconnect, đăng xuất và test liên web. C đồng ý tách đề xuất chuẩn hóa LF cho mã nguồn frontend qua thay đổi `.gitattributes` riêng có chủ sở hữu, kiểm checkout Windows/Linux trước khi áp dụng. Không chuẩn hóa hàng loạt trong #15. Chủ dự án chốt Q1–Q16 của A, đặc biệt Q4 về quyền dữ liệu, Q7 lưu giữ, Q10–Q12 thu hồi, Q14 phục hồi, Q15 hợp đồng và Q16 vận hành. W0 chỉ cung cấp thiết kế và bằng chứng, chưa mở W1, chưa có PR hoặc thay đổi production.
