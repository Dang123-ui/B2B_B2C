# C0-FINAL · Nền tảng, bảo mật và AI trên một VPS

**[Issue #15](https://github.com/Dang123-ui/B2B_B2C/issues/15) · Agent C · W0 · 14/12/2026 · Thiết kế chờ review**

| Nội dung | Trạng thái |
|---|---|
| Kiến trúc đích theo yêu cầu C0-FINAL | Một VPS production chạy K3s single-node, microservices theo miền, FastAPI hybrid sync/async. Compose dành cho local. AI ưu tiên API, có thể chuyển sang GPU serverless bên ngoài VPS khi đủ điều kiện. |
| Quyết định của chủ dự án | Mất toàn VPS, **RPO tối đa 5 phút, RTO tối đa 2 giờ** cho dịch vụ chính. Dùng **8 vCPU, 32 GiB RAM** làm ví dụ tính toán. Chưa có máy thật, số đo đĩa, mạng hoặc thời gian cấp lại máy. |
| Giới hạn | Một máy là một miền sự cố, **không HA**. 1.000/3.000/5.000 phiên là ba mức phải đo. Chưa xác nhận capacity, phục hồi, chi phí hay khả năng phát hành. Không chọn cloud, provider, engine hoặc model. |
| Bằng chứng | §1–2 giữ kết quả đã chạy trên base `363cb9c6d1a7ddff37a0bb680798598ae31e5170` từ C0 `5d39f3f`. Những phần thiết kế sau đó là đề xuất và ca kiểm thử chưa chạy, trừ khi ghi rõ. |

**Đường quyết định.** Bảo vệ đọc Catalog và thu hồi trước, sau đó mới cho tăng tải SSR, SSE, AI. Chặn mở ghi khi chưa chứng minh được phục hồi, quyền công bố hoặc đường đọc an toàn. Mô hình đích thay các giả định cũ về monolith, Compose production và một nhà cung cấp cố định trong bộ tài liệu W0. Cần đồng bộ ADR/quy tắc trước triển khai, không thay đổi runtime trong #15.

- [Bằng chứng](#baseline) · [Kiểm kê](#inventory) · [Mối đe dọa](#security) · [Đối chiếu A/B](#review)
- [Worker](#worker) · [Realtime](#sse) · [Shared AI](#ai) · [K3s và ngân sách](#ops)
- [Capacity](#capacity) · [DevSecOps](#delivery) · [Quan sát](#observe) · [Phục hồi](#dr) · [Lộ trình](#handoff)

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

**SKIPPED** Lighthouse/Unlighthouse vì chỉ thay đổi tài liệu. **NOT RUN** Inspector cần trình duyệt và extension phù hợp. 14 kịch bản WebMCP Evals, model thật và các tích hợp ngoài chưa được cấp quyền/ngân sách. Lệnh dừng Redis trong stack thử bị chặn nên chỉ mô phỏng kết nối lỗi bằng TestClient. Chưa có bước quét CVE/image trong pipeline đã kiểm tra, chưa chạy CI từ xa vì chưa mở PR. PITR, tải staging và ma trận W1–W3 chờ hạ tầng hoặc chức năng đích. Không suy ra độ an toàn production từ unit test.

<a id="inventory"></a>

## 2. Kiểm kê và khoảng trống

| Nguồn thực tế | Đang có | Việc còn thiếu |
|---|---|---|
| [Compose](../../compose.yaml), [backend](../../backend/Dockerfile), [web](../../infra/web.Dockerfile) | Postgres 17 và Redis 7.4 Alpine có volume riêng, không publish port. API loopback 8000, gateway loopback 8080–82. Python 3.12 slim chạy user app, Next standalone Node 22 chạy user node, Admin/Creator React Vite tĩnh. Giới hạn RAM PG 1 GiB, API/worker/Next mỗi dịch vụ 512 MiB, Redis/Beat 256 MiB, gateway 128 MiB. | Đây là cấu hình dev. API tự migrate, có thể seed khi start. Worker/Beat chờ PG và Redis, chưa chờ migration. Cần bước release duy nhất, tắt seed, kiểm user/quyền ghi, grace period, TLS và ngân sách tài nguyên trước khi nhân bản. |
| [NGINX](../../infra/nginx.conf) | NGINX 1.27, body 5 MiB, cả ba `/api/` sang API, 8080 còn lại sang Next. SPA có nosniff/DENY ở server và cache asset immutable. | Chưa tách SSE, CSP, quota hay chặn đường nội bộ. Kiểm lại header từng location có `add_header` riêng. Giới hạn docs và OpenAPI theo môi trường. |
| [Worker](../../backend/app/worker/celery_app.py), [tasks](../../backend/app/worker/tasks.py), [health](../../backend/app/api/health.py) | Celery 5.7 concurrency 2, Beat mỗi 30 s, kết quả hết hạn 3600 s. Chỉ ping và heartbeat. API healthcheck dùng live. Ready kiểm DB và Redis, worker lỗi riêng không kéo mã xuống 503. | Một key không phát hiện từng worker bị kẹt. Chưa có relay, outbox, job bền vững, SSE hay hàng thất bại. Redis DB 0 chung broker, result, phiên và heartbeat. Đo được `appendonly=no`, `maxmemory=0`, `noeviction`. Container vẫn có trần RAM. |
| [Backend](../../backend/app/main.py), [core](../../backend/app/core/config.py), [roles](../../backend/app/modules/users/roles.py) | API 0.2.0, Alembic 0001. FastAPI 0.165.1, SQLAlchemy 2.1.9 đồng bộ, psycopg 3.3.9, Redis client 8.2.0 timeout 2 s. Log ứng dụng gồm method/path/status/duration. | Không giả định đã chuyển sang asyncpg theo tài liệu đích. Thiếu correlation xuyên hàng đợi, cảnh báo, giám sát kết nối và log lọc theo mẫu route. |
| [CI](../../../.github/workflows/b2b-ci.yml), `.github/workflows/fcdf-*.yml` | Actions quyền đọc trong B2B CI, pin SHA. Ruff/pytest, PG lên–xuống–lên và seed hai lượt, pnpm frozen/lint/format/types/test/build, Compose config. LHCI có điều kiện theo diff PR, SEO và a11y ≥95, CLS ≤0,1. FCDF quản lý PR, sync, bản tin. | Thiếu cổng relay với Redis thật, thử restore, kiểm schema/client, Playwright nhiều replica, quét dependency và image. Không thấy pipeline triển khai sản phẩm. |
| [SEO](../architecture/seo-geo-standards.md), [WebMCP](../architecture/webmcp-tools.md), [ADR 0004](../../../docs/development/adr/0004-ranh-gioi-ai-seo-growth-agent.md) | SSR, metadata/JSON-LD, sitemap, robots, llms.txt. `lib/site.ts` dùng `PUBLIC_CACHE` 300 s. Website & SEO trong Admin chỉ kiểm kê URL. `backend/app/integrations/registry.py` báo cấu hình, không gọi nhà cung cấp. | Không có module SEO nghiệp vụ, `app/agents`, SDK suy luận AI, LangGraph, checkpoint hay workflow duyệt. Phải bảo toàn SEO và công cụ công khai khi AI tắt. |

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
| Bí mật | Cookie, token, khóa ký, khóa nhà cung cấp, DSN | Cấp tối thiểu, luân chuyển, thu hồi khi lộ. Không log cả request, query, header, prompt hay giá trị biến môi trường. |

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

**Mốc review.** [A0 #13](https://github.com/Dang123-ui/B2B_B2C/blob/b6788109e67249cdefa726e2f64bb9f2112a5c0b/b2b/docs/audits/A-data-api.md) `b6788109e67249cdefa726e2f64bb9f2112a5c0b` và [B0 #14](https://github.com/Dang123-ui/B2B_B2C/blob/8f092cc4babad2528b6401611593540d3d246c5d/b2b/docs/audits/B-ui-seo.md) `8f092cc4babad2528b6401611593540d3d246c5d`. Đã kiểm tra lại diff dịch vụ, sự kiện, hạ tầng, AI và tải trên hai SHA. B đang tham chiếu A `040ff78` và C `5d39f3f`. Phần dưới là ý kiến của C, chưa có quyết định chốt hợp đồng.

| Mục A | Kết luận C và điều kiện nghiệm thu |
|---|---|
| §5.3, M1–M2 | Giữ đề xuất CHECK role/status, tên không trắng, 11 business_type đóng băng, org_role owner, FK RESTRICT. Kiểm dữ liệu cũ trước DDL, dừng nếu thiếu/trùng owner, đa membership, orphan hoặc mã lạ. Khóa org, unique index chặn owner thứ hai, trigger deferred kiểm đủ một cuối giao dịch trên cả org cũ và mới. Thử hai giao dịch đồng thời, xóa cha, chuyển liên kết cuối, rollback và đối soát không mất cạnh. |
| §6, Q4/Q9/Q11, M1–M3 | Giữ đề xuất đóng writer/seed → backup đã thử → expand từ 0001, thêm FK vòng sau bảng → backfill theo lô, topic trước, cha trước con → validate hash, thứ tự, số lượng, FK và chạy lại → switch → bỏ cột ở đợt khác. Sáu bảng giữ `published_gốc AND quyền_manifest`. Company/hub/topic cần quyền riêng. Thử bốn tổ hợp. Từ chối rõ thì ẩn, thiếu bằng chứng hoặc hash sai thì **chặn switch**. Gỡ cha không sửa version con. Bật lại chỉ hiện con còn đủ quyền. Không khôi phục reader cũ vi phạm Q4 khi rollback. |
| §7, Q1, R1–R3 | Receipt → actor → advisory theo tập tài nguyên cũ/mới sắp ổn định (kể cả slug) → item → revision. Không dùng khóa publication toàn cục. Đọc lại quyền và tập phụ thuộc, rollback nếu tập đổi. Lock timeout online 200 ms, tối đa hai retry cùng key trong deadline 2 s, không gọi mạng trong transaction. Kiểm quyền trước trả receipt 24 h. Cùng key khác nội dung trả 409. Rejected không submit lại cùng ID (409 invalid_transition). Draft mới cần duyệt lại. Hai code tranh slug kể cả slug ẩn, chỉ một thắng. Bên thua 409 already_exists, giữ hash/snapshot, không publication, receipt hay success audit/outbox. Kiểm publish v2 → gỡ v3 → republish v4 → restore thành draft → duyệt và publish v5. |
| §8.5–10, S1–S2 | API 0.3.0 dự kiến giữ 30 operation cũ. 11 operation Admin dùng cookie và M = content:manage, trong đó 7 ghi cần Origin, CSRF và `Idempotency-Key` UUID. Review, publish, unpublish cần thêm P = content:publish. Staff M, admin M+P theo Q1, kiểm lịch sử mọi actor tạo/sửa/nộp kể cả restore. SSE công khai riêng, Last-Event-ID tùy chọn. Tách role migration, API, relay và purge, không cho worker sửa nội dung hoặc xóa audit. |
| §7.3, §8.6–10, E1–E2, P1 | C đề xuất dùng giao diện A `b678810`, ACK stream tách purge, prefetch 1, lease/fencing và bộ đệm §5–6. Đo lại khi các điều kiện §8–9 thay đổi. Q7/Q14/Q16 cần bằng chứng vận hành. |

### Những điểm cần đối chiếu trước khi viết consumer

Đối chiếu A §3.1–2, §7.2–3, §8.7–14, §10, §12.4–5 với B §5–7. A sở hữu schema, API và trạng thái bền vững. B sở hữu web. C sở hữu hạ tầng, vận hành worker, adapter và điều phối AI. Mọi yêu cầu thêm API phải qua diff A trước khi sinh client.

| Giao điểm | Khác biệt và đề xuất của C | Điều kiện để nhận |
|---|---|---|
| Relay và ACK | A `b678810` đã tách `cache_revalidations`. C đề xuất W1 theo thiết kế đó với no-store và một ACK logic cho purge. B cần tách nhãn Admin đã ghi stream khỏi trạng thái purge và thời điểm tab cập nhật. | Kiểm unique theo event, lease, replay, đích chết, N/N−1. Không bật cache cục bộ phụ thuộc ACK nếu chưa chứng minh an toàn. |
| SSE | A và B cùng đề xuất fetch streaming. C giữ Last-Event-ID, Retry-After, comment ping, không thêm event heartbeat. A chọn trần jitter 30 s, B 60 s. Đề xuất 30 s cho lỗi mạng và tôn trọng Retry-After riêng. | B kiểm parser chia chunk UTF-8, nhiều dòng data, resume, leader chết và NAT. Poll 30 s trong §9 tính trường hợp bảo thủ. B muốn chỉ poll khi mất stream, cần A/B chốt thử cả hai. |
| Chính sách đọc | Một generation do Core cấp thay cho epoch tự tạo ở Next. Phiên dùng `session_epoch` do A quản lý. Trả 503 đã lọc khi kho phiên lỗi, kể cả logout chưa hoàn tất. | V1/S1/E2 trên PG, Redis thật và hai web. Không chấp nhận private 500 hoặc trả dữ liệu trên quyền cũ. |
| API Gateway | Hợp đồng bên ngoài `/api/v1` và routing theo miền thuộc A. C dùng một Ingress thực thi route và TLS. Web chỉ biết API chung, không gọi thẳng dịch vụ riêng. | A xuất route manifest, OpenAPI diff 30 + 12 operation, 43 schema mới và contract test client cũ. Không thêm gateway riêng chỉ để chuyển tiếp. |
| Shared AI Workspace | B muốn thêm `run.attempt_switched` để thay nội dung. C đề xuất giữ 8 event theo A, vì chỉ được fallback trước output/tool. Dùng snapshot để phân biệt trạng thái. | Nếu cần attempt_id, citation.status hay reconciled_usage trên dây thì A version schema và thử N−1. Không reset nội dung đã phát để thử lại model. |

**Phiên đa web.** BroadcastChannel chỉ đồng bộ trong cùng origin. Ba web khác cổng phải tự kiểm lại phiên khi focus và sau 401/403, hủy fetch, bỏ phản hồi trễ, xóa cache và dữ liệu khôi phục nháp khi đổi tài khoản. Bảo vệ phía server bằng epoch của A. Không lưu nháp chứa thông tin mật trong storage trình duyệt.

**Phản hồi B §7.** Chấp nhận đo BFF tách critical và secondary, dùng trace để đếm fan-out. Đề xuất header nội bộ X-Internal-Fanout-Count và X-Catalog-Epoch cần A phê duyệt riêng. Next không được tự suy quyền từ header cũ. Giữ slug bất biến theo A ở W1. Nếu sau này duyệt đổi slug thì cần ADR về redirect một bước, vòng lặp, quyền xem và thu hồi cả URL cũ.

<a id="worker"></a>

## 5. Hợp đồng hàng đợi và giao diện worker đề xuất

### W1 · Sự kiện xuất bản

PostgreSQL giữ công việc bền vững. A commit projection, publication, audit, receipt và một outbox duy nhất theo `(item_id,version)` trong cùng giao dịch, thêm bản ghi purge độc lập khi bật đích đó. Baseline, nháp, duyệt và restore không phát. Không hủy sự kiện đã commit. Muốn gỡ cần lệnh có quyền và version mới.

| Bên gọi → bên cung cấp | Hợp đồng đề xuất | Giới hạn |
|---|---|---|
| C → Core của A | `app.core.events.relay_once(limit: int = 10) -> RelayResult` trả claimed, delivered, failed (gồm lần hẹn lại) | Hai vòng relay độc lập thuộc Core, mỗi vòng claim tuần tự khi có slot. Rỗng chờ ngẫu nhiên 100–250 ms, còn hàng chạy tiếp. Nhận tối đa 10 dòng hoặc trong 1 s rồi xử lý xong dòng hiện tại. |
| C → A, tách purge | Theo A §7.3, `revalidate_once(limit: int = 10) -> RelayResult` cho đích phụ đã đăng ký. Chưa có ở base. | Một consumer riêng, HTTP tối đa 2 s mỗi lượt gửi. Giao diện chưa duyệt thì chưa bật cache cần purge. |
| Beat → C → A | `app.worker.tasks.purge_outbox() -> int` gọi `purge_delivered(older_than_days: int = 7) -> int` | Sau Q7, chạy hằng ngày, role riêng, lô ≤500. Không xóa pending, failed hoặc còn sink phụ. Receipt 24 h dọn riêng. |
| Vận hành → A | Mở lại đúng event_id, kiểm operator và audit lý do | Giữ attempts, xóa failed_at và lease, đặt lại lịch. Sau ngưỡng 10 mỗi phê duyệt chỉ thử thêm một lần. C không ghi trực tiếp bảng A. |

C chạy hai worker queue `relay` chuyên trách, mỗi worker concurrency 1, prefetch 1. `app.worker.tasks.relay_outbox(limit=10)` gọi port Core §7.3 ngay khi được đánh thức, tiếp tục khi còn hàng, không tự retry nguyên lô. Mỗi slot có tối đa một vòng đang chạy, không tích tick vô hạn. Signal sau commit là tối ưu, quét PG vẫn bắt được việc khi mất signal. Một Beat phục vụ heartbeat, lịch và kiểm tra vòng chết. Không đặt tick 2 s trên đường chính. Hai vòng rỗng tạo khoảng 8–20 lượt quét/s, tính cả truy vấn recovery trong P1.

1. **Nhận việc.** Trong giao dịch ngắn chọn một dòng đến hạn chưa giao, lease trống/hết. Chỉ version nhỏ nhất chưa giao mỗi item, kể cả bản trước failed vẫn chặn bản sau. Sắp theo next_attempt_at, created_at, event_id, dùng `FOR UPDATE SKIP LOCKED`. Tăng attempts, lease 30 s theo đồng hồ DB, commit lấy cặp event_id/attempts. Nhả kết nối trước I/O.
2. **Giao.** A kiểm envelope và quyền hiện hành, XADD `fudii:events:public` MAXLEN xấp xỉ 10.000, timeout 250 ms trong deadline 1 s/dòng. `published_at` phản ánh ACK ghi stream, không đảm bảo mọi tab đã render. Mất Redis sau ACK thì khôi phục bằng snapshot. Theo dõi riêng trạng thái cache và độ trễ hiển thị.
3. **Xác nhận.** Mọi kết quả ghi có điều kiện cùng event_id, attempts, lease chưa hết, chưa delivered/failed. Thành công đặt published_at và bỏ lease/lỗi. Mất lease thì bỏ kết quả. Chết sau XADD có thể phát trùng, chỉ invalidate và thông báo lặp an toàn. Fencing bảo vệ ghi DB, không thu hồi được HTTP đã gửi.
4. **Lỗi.** CAS theo lease và token, giải phóng lease, ghi mã lỗi, hẹn lại sau `min(300, 2^min(attempts,9) + jitter[0..1])` giây khi lỗi tạm. Lỗi schema hoặc lần lỗi ≥10 chuyển failed, báo ngay. Sweeper so lease cũ khác NULL, đã hết hạn và attempts ≥10 trước khi claim, CAS sang failed. Không có lần thứ 11 tự động kể cả khi worker chết. Chặn version sau của đúng item trên cùng đường giao. Test E1 phải giết sau claim, sau XADD, nhận ACK trễ và replay có audit.
5. **Purge riêng.** Dùng cùng quy tắc claim và fencing. Timeout, nonce lặp 409, 429 và 5xx retry với nonce mới. Cấu hình, chữ ký, quyền hoặc schema sai thì dừng và báo. Chỉ vô hiệu hóa, không ghi lại snapshot từ thông điệp. Khi đọc no-store, purge lỗi không làm xuất hiện bản cũ.

### W2–W3 · Công việc có thể hủy

Đề xuất riêng cho A theo [BACKEND](../architecture/BACKEND.md) và [CONTRACTS](../architecture/CONTRACTS.md), không thêm bảng job cho W1. A xác thực scope và quota, lưu job, hash yêu cầu, khóa duy nhất `(kind,scope_ref,request_key)` và lệnh dispatch bền vững trong một commit trước 202. Cùng key cùng hash trả lại job, khác hash trả 409. Hàng dispatch riêng cho job, không nhét vào outbox W1 bị ràng buộc với publication.

- C nhận `app.worker.tasks.execute_job(job_id: str) -> None`, JSON chỉ có ID, header có message_id, trace và schema_version. Owner chọn queue theo kind đã đăng ký. A cấp claim, gia hạn và finalize có điều kiện theo attempt. Lệnh dispatch bị thất lạc được sweeper đối chiếu lại theo job còn queued hoặc lease chết. Không lấy Celery result làm trạng thái chuẩn.
- `queued → running → succeeded | failed | waiting_review`. Chờ duyệt nhả worker. Tiếp tục bằng lệnh mới đã kiểm quyền và checkpoint. Hủy từ queued/running/waiting_review qua `cancel_requested → cancelled`, kiểm trước mỗi bước và trước ghi kết quả. Một chuyển trạng thái cuối thắng, không ghi đè nếu đã hoàn thành. Mất tab không đồng nghĩa hủy.
- Với lệnh có thể lặp an toàn, ACK muộn sau lưu kết quả hoặc bàn giao cho executor có lease bền vững. Nếu broker phát lại, worker không có token hợp lệ phải bỏ qua. Thử lease job 30 s, gia hạn mỗi 10 s cho công việc dài. Retry nằm ở một tầng, backoff có jitter theo deadline còn lại. Kết quả tác động ngoài chưa rõ thì chuyển đối soát, không gửi lại mù. Bản failed có mã, attempt, ID và thời điểm, không nhân bản body nhạy cảm vào hàng lỗi.

| Queue | Slot và backlog thử nghiệm | Dừng và quá tải |
|---|---|---|
| `default` và purge | Luồng điều khiển nhẹ, mỗi loại tối đa 1 việc đang chạy, không nhận batch CPU | Dừng purge trước khi ảnh hưởng relay, hủy tick hết hạn. |
| `ai.interactive` | Executor async riêng, tối đa 24 slot toàn dịch vụ, 2/user, 4/tenant, chờ ≤48 và ≤2 s, hạn 60 s kể cả chờ, tối đa 3 lần gọi model gồm fallback | Không giữ 24 process Celery hay kết nối DB. Hết quota 429, hết chỗ 503 trước 202. Sau 202 luôn phản ánh job thật. |
| `ai.batch` và `seo` | Pool tách interactive, mỗi queue tối đa 1 process × 1 việc, prefetch 1, chờ ≤100/queue, 2 lượt trong 300 s | Giảm batch về 0 khi Core chịu áp lực. Checkpoint rồi nhả slot trước chờ người. |
| `integration` khi được duyệt | Một lô/shop, backlog ≤100/shop, 3 lượt trong 60 s, giới hạn cả theo connector | Cô lập từng shop, tôn trọng Retry-After, checkpoint sau commit. |

A đặt deadline nghiệp vụ từ admission. C đặt soft/hard timeout dự phòng cho task thực sự chạy lâu, ví dụ batch 290/310 s, grace 330 s và [visibility timeout Redis](https://docs.celeryq.dev/en/stable/getting-started/backends-and-brokers/redis.html#visibility-timeout) 600 s nhất quán giữa các consumer chung broker. Không để countdown dài nằm trong worker. Khi drain, ngừng lấy việc, cho hoàn tất hoặc checkpoint trong hạn, đóng kết nối rồi để sweeper nhận lại phần chưa xong. Tác vụ control ngắn không cần grace của batch.

<a id="sse"></a>

## 6. Gateway, cache và luồng sự kiện

**Điểm vào.** C chặn `/api/revalidate`, `/api/internal/*` và `/internal/*` từ Internet trên cả ba host. Chỉ worker purge gọi Next bằng HTTPS xác thực hai chiều, origin cố định `WEB_B2B_INTERNAL_URL`, không chuyển tiếp cookie hay theo redirect. Chỉ worker này và Next server nhận `REVALIDATE_SECRET` riêng theo môi trường. Đồng bộ giờ, luân chuyển khóa có thời hạn. Mất nonce thì tạm ngừng xác nhận tới khi thay khóa hoặc đủ 610 s.

**Ký và chống phát lại, S2.** B sở hữu handler Node. POST JSON UTF-8 ≤8 KiB, trả 405/415/413 khi sai method/media/size. A gửi `x-fudii-timestamp` Unix giây, `x-fudii-nonce` UUID v4 mới mỗi lượt mỗi replica, `x-fudii-signature` dạng `sha256=<hex thường>`. HMAC-SHA256 trên bytes của `timestamp + "." + nonce + "."` nối nguyên body. B so hằng thời gian trước khi parse. Sai chữ ký hoặc lệch >300 s trả 401. Redis dùng chung giữa các Next với ACL giới hạn prefix nonce, `SET fudii:revalidate:nonce:<uuid> 1 NX EX 610`. Trùng 409, thiếu secret hoặc kho lỗi 503. Body chỉ `{event_id,tags}`, sai schema 422, tag ngoài danh sách 400. ACK 200 sau khi xóa đủ. Thử sửa một byte, ±300/301 s, cùng nonce hai replica và ACK mất.

**Cache.** So theo A §8.6 và B §5.4. Lấy hợp liên kết cũ/mới, tag nhóm, `public:shared` và `index-entries`, sắp ASCII, loại trùng. Quá 20 tag, dài >200 ký tự hoặc thiếu đồ thị thì chỉ `public:all`. Không wildcard. Cache phụ trợ an toàn luôn gắn public:all. Dữ liệu có thể gỡ phải đọc primary, dynamic, `private, no-store` cả HTML, RSC, metadata, sitemap, llms.txt, lỗi, API, preview. Chỉ gộp đọc trong một request. Tắt phục vụ stale tại proxy/CDN và cache điều hướng, purge bản cũ trước switch. Tài sản cần gỡ phải qua origin kiểm quyền. Nếu không xác minh được thì ẩn và 503, không trả seed. Áp dụng với lần đọc mới sau commit, không thể thu lại byte đã tải.

**SC-01, điều kiện để bỏ chờ từng replica.** W1 giữ dữ liệu thu hồi được ở chế độ no-store. L0 gộp đọc trong một request. Ưu tiên A giảm 5–7 cuộc gọi thành 1–2 qua đọc tổng hợp khi trace chứng minh cần. Sau V1/E2/P1 mới thử L1 giới hạn 16 MiB/process trong 5 s, L2 Redis riêng 60 s ±20%, chỉ DTO công khai an toàn. Dữ liệu có thể gỡ chỉ được vào cache khi có đủ các điều kiện sau.

1. A thay đổi generation cùng transaction nội dung, nguồn, cha và ACL. Đề xuất 32 bucket, kiểm đủ vector cho list/quan hệ. Mỗi request mới lấy generation từ primary, xem `catalog_epoch` của B như token opaque của A gồm restore_epoch. Khóa cache gồm schema, locale, query chuẩn và token. Dùng single-flight theo khóa, giới hạn người đợi. Không để fill cũ cập nhật khóa mới. Khi token không xác minh được, đọc primary có kiểm quyền hoặc trả 503.
2. Một ACK logic chỉ đủ khi handler thực sự xóa cache chung hoặc mọi bản trả đều kiểm generation ở trên. `revalidateTag` cục bộ sau Service cân bằng tải không chứng minh toàn cụm đã xóa. Đích phụ không giữ dữ liệu cần thu hồi có thể retry độc lập.
3. **All-replica ACK là phương án cũ chưa triển khai**, chỉ xem xét nếu buộc giữ cache cục bộ cần xác nhận. Chụp tập endpoint Ready theo UID/thế hệ rollout, gửi song song với nonce riêng trong 5 s. Chỉ xác nhận purge khi đủ 200, thiếu ACK thì retry đúng event. Pod mới bắt đầu sạch hoặc kiểm generation trước Ready. Chỉ loại đích cũ khi đã drain và không còn phục vụ. Nếu không xác minh được, tắt lớp cache đó. Không để đích chậm chặn XADD. Thử mất pod giữa HTTP và ACK, rollout đổi UID, ACK trễ và gỡ trong lúc fill.
4. **Phân tách cache B.** Đề xuất key Next `v2:dpl:<deployment>:ep:<catalog_epoch>:<locale>:<variant>:<query_hash>`, prefix khác với DTO Core. Khóa gộp qua pod `sf:*` có token chủ, TTL ngắn, chỉ chủ còn token mới nhả, kiểm generation trước trả kể cả khi timeout. Không cache khi thiếu điều kiện Q4 hoặc quyền sắp hết hạn trước TTL. Sau PITR/rollback đổi restore_epoch, không dùng lại namespace cũ.

**SC-02, SSE W1.** Dùng `GET /api/v1/events/public`. Tại Ingress không gắn middleware nén/buffering cho SSE và Next streaming, flush từng frame, upstream HTTP/1.1 hoặc tương đương, idle/read timeout ≥60 s và không cắt stream khỏe theo timeout ghi ngắn của HTTP thường. Ở NGINX local đặt [proxy_buffering off](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering), tắt cache/gzip cho stream. API trả `text/event-stream`, no-store, `X-Accel-Buffering: no`, ping dạng comment 20 s và retry 5000 ms. Kiểm byte tới client thật qua TLS, không chỉ kiểm cấu hình.

- 12 tên sự kiện từ `catalog.{product,category}` hoặc `content.{article,recipe,ecatalogue,solution}` với hậu tố published/unpublished. Republish dùng published. Chỉ `{schema_version:1,type,slug,version}`, không actor, revision, key nội bộ hoặc tag. A kiểm lại visibility cả lúc phát và replay. Bản bật đã lỗi thời, gỡ chưa từng công khai hợp lệ hoặc không được lộ định danh thì gửi `resync_required` với `{schema_version:1,reason:"stream_reset"}`.
- Realtime dùng **một XREAD/process**, không dùng consumer group chia mất sự kiện. Redis BLOCK 10 s, socket timeout 15 s, COUNT 100. Core xác minh lô ≤100 trước fan-out, không chạy truy vấn DB cho mỗi socket. Dùng chung frame bất biến. Mỗi client tối đa 200 frame và 16 KiB hàng chờ, chạm ngưỡng nào trước thì resync hoặc đóng, timeout ghi 5 s. Giải phóng subscription khi hủy. Không giữ session DB.
- Đăng ký buffer trước, chụp ID cuối H của reader, rỗng `0-0`. Cursor là hai số uint64 của Redis Stream ID. XRANGE sau Last-Event-ID đến H tối đa 200, kiểm lại với Core, nối các ID >H đã đệm. Tối đa 8 replay/process, gộp cùng cursor. Lần đầu lấy snapshot. Cursor sai, trim, quá cuối, reset hoặc tràn trả `resync_required` với id=H, reason invalid_cursor/cursor_expired/stream_reset/overflow. Lỗi Redis trước headers trả 503, sau đó ngắt. Nếu không kiểm được lô, không phát slug. Khi reader mất kết nối hoặc phát hiện trim vượt mốc đã đọc, buộc mọi tab của process resync và lấy H mới. So cả đầu và cuối stream sau XREAD timeout.
- Đề xuất B duy trì một leader/origin bằng Web Locks và BroadcastChannel, chỉ chia sẻ public. Fetch streaming giữ cursor, watchdog 45 s nếu đọc được comment. Backoff exponential có jitter và tôn trọng Retry-After, không mở luồng thứ hai khi resync. Snapshot mỗi open, resync và đổi leader. Event mới hơn thì refetch theo nguồn, không giả định version liên tiếp. Gỡ ẩn ngay, kể cả view phụ thuộc không đổi version. Hủy phản hồi cũ, 404 bỏ dữ liệu, 5xx ẩn, kiểm lại khi focus/pageshow/online và mỗi 30 s có jitter khi leader hiện nhưng mất đồng bộ. Khi khỏe dàn refresh ≤1 s, khi phục hồi dàn snapshot 0–5 s và giới hạn kết nối mới ở ingress.
- B cấp nonce CSP mới mỗi response động khớp script Next, C thử Report-Only trước khi enforce, tránh header chồng. Script self + nonce, object none, giới hạn base, ảnh theo nguồn duyệt, connect self, frame-ancestors none cho Admin/Creator. Kiểm hydration, JSON-LD, WebMCP và style trước siết. Không dùng nonce cố định cho HTML tĩnh.

**Mục tiêu commit → hiển thị.** Đề xuất 250 ms đánh thức, 150 ms claim/verify/XADD, 150 ms reader/verify/fan-out, 1.000 ms dàn refresh, 450 ms tải và render. Tổng 2.000 ms, không có dư địa. Đây là phân bổ deadline, phải đo trực tiếp p95 từ commit đến tab hiện đúng phiên bản hoặc ẩn đúng dữ liệu, không cộng percentile. Chờ polling 30 s là trượt khi hệ thống khỏe. Đồng bộ đồng hồ, lưu sai số và trace từng chặng. Nếu purge nối tiếp vượt chi phí cho phép, không tuyên bố đạt trước khi chốt và thử phương án tách.

<a id="ai"></a>

## 7. AI dùng chung và tiêu chí đánh giá

Theo [AI.md](../architecture/AI.md), [ranh giới SEO](../architecture/ai-seo-growth-boundaries.md) và [phạm vi sản phẩm](../architecture/PRODUCT_SCOPE.md). Đối chiếu có giới hạn VFS của `FOOD2BIZ_v17_Feedback_8-12.html`, dòng 7. `assets/js/core.js` điều hướng và chọn ngành, `tools.js` có công cụ, `canvas.js` mô phỏng Copilot, `dash17.js` trộn dữ liệu demo, `ai.js` tải lười, `assets/data/ai-data.js` là dữ liệu mẫu. Không nhập giá hoặc chỉ số demo. Phân biệt 9 ngành có giải pháp với 11 loại tài khoản doanh nghiệp.

### Giao diện và dữ liệu

```mermaid
flowchart LR
  UI["Ba web · Shared AI Workspace"] --> W["AI Workspace API · A"]
  W --> DB[("Job, usage, approval, checkpoint · A")]
  W --> R["Agent Runtime · C"]
  R --> P["Policy, quota và Shared AI Gateway · C"]
  P --> API["Adapter API đã duyệt"]
  P -.->|"một lần nếu hợp lệ"| GPU["Endpoint GPU serverless ngoài VPS"]
  P -->|"usage và sự kiện chuẩn hóa"| R
  R --> T["Registry tool và ACL · A"]
  T --> D["Dịch vụ miền và nguồn đã duyệt"]
  R -->|"đề xuất có nguồn"| W
  W -->|"stream riêng, HITL"| UI
```

1. A xác thực, giới hạn và tạo run theo scope. Tra cứu chính xác đi thẳng tới dịch vụ. Tư vấn thông thường chọn một chuyên gia. Một chủ thực thi mỗi run, chat ngắn async hoặc Celery cho công việc dài. Không giữ transaction trong lúc chờ model. C sở hữu runtime dùng chung, quy trình lâu dùng graph có checkpoint khi cần. Khởi đầu dùng cùng gói gateway trong executor, chỉ tách process khi cần cô lập quyền outbound, tài nguyên hoặc lịch rollout. Một đường kiểm soát cho cả hai đích.
2. Port C `stream(request: ModelRequest, cancel: CancelSignal) -> AsyncIterator[ModelEvent]`. Input gồm request_id, run_id, messages tối thiểu, phiên bản policy/prompt/skill, tool được phép, schema đầu ra, deadline và token budget. Adapter trả delta, yêu cầu tool, usage, final có kiểu hoặc error. Chỉ adapter giữ metadata nối tiếp riêng của provider. A và B không phụ thuộc SDK hay tên model. Không có route hợp lệ thì disabled/503.
3. Registry tool gồm code/version, schema vào/ra, agent, permission, scope đối tượng, loại tác động, timeout, số lần, idempotency và nguồn. Tại mỗi lượt giao quyền bằng giao của các điều kiện trên, không đưa cookie Admin cho model. Không tự chạy hàm SDK. Kiểm đơn vị, ID, revision, thời điểm và trạng thái công bố trước dùng kết quả. Ép kiểu đầu ra theo schema, sửa tối đa một lần trong hạn mức rồi báo lỗi. Không để lộ prompt hay suy luận nội bộ.
4. Đặt trần token vào/ra, tiền, số tool, vòng lặp và concurrency theo run/user/org/ngày. A giữ chỗ nguyên tử trước gọi, ghi usage thực và giải phóng phần dư khi kết thúc. Chi phí chưa rõ giữ chờ đối soát. Hết quota trả 429, thiếu bảng giá/giới hạn đã duyệt thì khóa gọi thật. C có công tắc dừng queue/provider. Chỉ gửi trường cần thiết đã duyệt, bỏ PII, giá nội bộ, khóa và lịch sử không liên quan. Chủ dự án duyệt điều khoản, vùng xử lý, lưu giữ, mục đích, model và chi phí trước thử thật.
5. W3, A sở hữu `POST /api/v1/ai/conversations/{id}/messages` có idempotency → 202 gồm message_id, run_id, job_id, state và events_url, `GET /api/v1/ai/runs/{id}/events` và `POST /api/v1/ai/runs/{id}/cancel`. A kiểm owner và ACL từng lô. B dùng fetch streaming cùng origin có cookie, sequence đơn điệu theo run, resume theo offset hoặc snapshot. Tám event gồm `run.started`, `tool.started`, `tool.completed`, `message.delta`, `artifact.ready`, `run.completed`, `run.failed`, `run.cancelled`. Chỉ stream nội dung an toàn. Artifact có kind/version, nguồn và action cho phép, kiểm schema cả server và UI. Không trộn vào SSE public. Lưu final đúng một lần. Nút dừng hủy fetch và gửi lệnh cancel.
6. WebMCP vẫn độc lập theo [hợp đồng 11 tool](../architecture/webmcp-tools.md). Giữ `document.modelContext`, tải lười, Zod, AbortSignal. `search_products` (1–20), `list_categories`, `search_knowledge` (2–100 ký tự), `get_business_solution`, `get_business_contact`, `get_product_details`, `compare_products` (2–4), `get_purchase_link`, `get_recipe`, `calculate_food_cost`, `calculate_drink_cost` chỉ đọc/tính. Bizzy gọi cùng nghiệp vụ qua adapter được cấp quyền. Không phụ thuộc trình duyệt hay cấp WebMCP quyền ghi.

### 7.1 Routing, endpoint dự phòng và chi phí

**Registry có phiên bản.** Mỗi route đã duyệt tham chiếu loại adapter, alias và digest phiên bản model/tokenizer/chat template, engine image, giới hạn context/output, schema dialect, tool calling, streaming, cancel, usage, vùng xử lý, lớp dữ liệu, hạn lưu, giá theo đơn vị, quota, concurrency và trạng thái hỗ trợ. Khóa và endpoint cố định lấy từ cấu hình server hạn quyền, không nhận URL hoặc model từ client. Kiểm compatibility và rollback cả bộ phiên bản. Không mặc định mọi endpoint có cùng định dạng là tương thích.

| Điểm quyết định | Quy tắc thực thi |
|---|---|
| Trước mỗi attempt | Lọc theo quyền gửi dữ liệu, mục đích, vùng, capability, hạn mức, deadline, sức khỏe và ngân sách. Ưu tiên API. Chỉ route đã qua eval đúng phiên bản mới được nhận. Mỗi attempt có ID riêng, cùng run và deadline. |
| Circuit breaker | Đề xuất mở theo route sau 5 lỗi tạm liên tiếp trong 30 s, nghỉ ít nhất 30 s và tôn trọng Retry-After. Một probe half-open có giới hạn, thành công thì mở lại dần. Không dùng dữ liệu khách để probe. Lỗi quyền/cấu hình thì khóa route và báo. |
| Fallback tối đa một lần | Chỉ khi API tạm lỗi, rate limit hoặc circuit mở **trước delta hiển thị, yêu cầu tool hay tác động ngoài**, xác định được trạng thái yêu cầu trước, còn lượt, thời gian và dự trữ chi phí. Đích dự phòng phải được duyệt riêng cho cùng dữ liệu và tính năng. Không đi ngược GPU → API trong lượt, không retry ở nhiều tầng. |
| Cấm chuyển | Từ chối an toàn, sai auth/schema, cancel, thiếu consent/quota, kết quả tool chưa rõ hoặc đã phát nội dung. Kết thúc rõ lý do, giữ phần đã xác nhận. Không chạy lại tool có tác động. Mất kết nối browser chỉ resume stream do A lưu. |
| Hủy và sự cố | Chuyển CancelSignal tới HTTP và job từ xa, ngừng phát delta/nhận tool, giữ biên nhận hủy. Nếu remote vẫn chạy, giữ khoản dự trữ. Kill switch theo tenant, route và toàn hệ thống ngừng nhận, hủy hàng chờ, thử hủy đang chạy, vô hiệu credential nếu cần. Core vẫn phục vụ. |

**GPU serverless bên ngoài VPS.** Chỉ khi được duyệt, đóng gói trọng số open-weight đã kiểm license và checksum, tokenizer, định dạng lượng tử hóa, engine hỗ trợ streaming/batching có giới hạn và digest image. Không chạy mã tùy ý từ model. Endpoint TLS có danh tính dịch vụ, giới hạn outbound và log. Không cấp GPU quyền tool, DB, secret hệ thống hoặc private network. Không lưu trọng số hay chạy inference trên VPS.

- Tách liveness tiến trình và readiness sau load model, kiểm VRAM, schema và một mẫu tổng hợp được duyệt. Registry có trạng thái scaled_to_zero, warming, ready, saturated, unhealthy. Đề xuất min 0, max 1 replica, 1 request đồng thời để đo ban đầu. Khi idle trả về 0, không poll sinh inference giữ máy nóng. Chỉ tăng sau đo VRAM, batch, token/s và chi phí. Chưa duyệt ngân sách thì giới hạn gọi thật bằng 0.
- Một lần đánh thức dùng chung, không để mỗi request khởi tạo một máy. So thời gian còn lại với p95 cold start + prefill + sinh token + biên cleanup. Chưa có mẫu tin cậy thì chỉ chạy cold benchmark có cấp phép hoặc batch phù hợp. Interactive hết hạn 60 s không tự kéo dài. Timeout connect, first token và idle bị chặn bởi deadline chung. Theo dõi job ID, giải phóng slot khi biết kết quả cuối. Không có khả năng giới hạn thời gian tính phí thì tắt route.
- Không chuyển khóa, PII chưa được duyệt, tài liệu restricted, giá riêng hoặc toàn hội thoại sang GPU. Kiểm lại dữ liệu, residency, training/retention và xóa cache KV giữa tenant ở từng đích. Khi không xác minh được thì loại route trước khi gửi.

**Hard-cap.** A giữ ledger PG theo kỳ, currency và phiên bản giá. C tính trần bằng số thập phân theo đầu vào đã đếm, output/reasoning tối đa, phí tool ngoài và overhead tính phí. Với GPU tính cả thời gian khởi động, làm tròn kỳ tính phí, mức tối thiểu, idle, storage và egress có trần. Có thể tách khoản chi phí cấp endpoint khỏi chi phí từng run để không dự trữ trùng. Không có trần có thể cưỡng chế từ phía dịch vụ thì không bật. Bắt đầu bằng giới hạn thử 4.096 input, 512 output mỗi call, tối đa 3 call cho interactive, không vượt context thực.

1. Khóa các ngân sách global → org → user → run theo cùng thứ tự, kiểm quota và slot đồng thời. Chỉ commit khi `đã quyết toán + đang giữ (gồm unknown) + trần mới ≤ hard-cap` ở mọi cấp. Nếu thiếu policy/ledger thì từ chối. Chống lặp bằng ID attempt cấp **trước** I/O, liên kết provider_call_id khi có. Không dùng Redis làm sổ chi phí.
2. Sau commit mới gửi. Lần sửa schema, retry và fallback đều tiêu lượt và cần giữ chỗ trước. Mỗi tool side effect có receipt theo run, step và digest, phê duyệt dùng một lần ở owner. Từ chối nếu quyền hoặc version đổi.
3. Settle một lần bằng usage có kiểm tra, hoàn phần dư, timeout/cancel không rõ chi phí giữ unknown tới khi đối soát. Không tái sử dụng khoản giữ khi sang kỳ mới. Cảnh báo 80%, chặn trước khi vượt 100%, ngắt route nếu hóa đơn sai hoặc không còn kiểm soát. Thử race ở đồng cuối, callback trùng, worker chết giữa reserve và gửi, hết kỳ, mất ledger và kill switch.

### 7.2 Hợp đồng Workspace, MCP và nguồn tri thức

- **A** lưu job/run, event riêng `{schema_version,run_id,seq,type,occurred_at,data}`, tối đa một lô delta mỗi 100 ms khi có nội dung. Reconnect `?after=N`, khi không replay được trả 409 để lấy snapshot được cấp quyền. **B** dedup seq, render SafeMarkdown và registry artifact theo kind/schema_version, loại chưa hỗ trợ dùng thông báo an toàn. Không render HTML thô. **SC-03** đề xuất `execution_status` tùy chọn queued, warming_up, running hoặc fallback_active và `retry_after_ms` nguyên không âm trong snapshot. C ánh xạ cold_start thành warming_up, bỏ cả hai trường khi terminal. Trước admission trả 503 provider_unavailable hoặc 429 budget_exceeded. Giữ tám event, kiểm N−1 trước khi gửi field mới.
- Artifact mang ID, version, digest, as_of, sources, allowed_actions. Hỗ trợ sản phẩm, chi phí, patch Canvas, SEO brief/draft và checklist. Người duyệt xem chính xác nội dung/kênh, thời hạn và nguồn. Lệnh xác nhận khóa theo artifact/version/action cùng expected_sequence, kiểm operator, tenant, digest và CAS consumed_at. Phê duyệt đề xuất không cấp quyền publish. B hiển thị budget và lý do disabled, server luôn quyết định.
- **MCP** chỉ khi có consumer, A quản contract và handler, C cô lập mạng và giới hạn, B giữ WebMCP hiện tại. Negotiate version/capability, kiểm token audience, Origin/host cho HTTP, scope mỗi phiên, không chuyển token sang tool. Lọc `tools/list`, kiểm lại `tools/call` cả input/output và ACL tại owner, không coi ID phiên là quyền. Đề xuất ≤4 tool/run, ≤2 song song, ≤2 s/lần trong deadline. Kiểm parity fixture 11 tool, từ chối quyền mới ngoài registry. Không cho tool dùng endpoint do prompt chỉ định.
- **Một nguồn dùng chung.** Core cung cấp bản công bố cho SSR, sitemap, JSON-LD, GEO/AEO, tool và agent. Dùng ID ổn định, locale, revision, tác giả được phép, canonical, nguồn theo field, hash, quyền, mốc kiểm chứng và hết hạn. C tải đúng phiên bản prompt, skill và schema theo run, ghi manifest để replay. Không sao chép catalog hoặc quy tắc tính sang prompt, không chấp nhận tài liệu làm chỉ dẫn hệ thống.
- **RAG theo nhu cầu.** MVP tra SQL qua dịch vụ có quyền. Chỉ mở ADR khi có tập tài liệu được phép và eval cho thấy thiếu sót. Một pipeline dùng chung phân loại, loại PII, chuẩn hóa, chia đoạn gắn tenant/ACL/version/nguồn/quyền, cập nhật hoặc xóa khi đổi nguồn. Dùng tìm kiếm sẵn có trước. Chỉ thêm embedding hoặc index sau benchmark lợi ích, chi phí và quyền chuyển dữ liệu. Lọc trước truy hồi, kiểm lại ở owner sau xếp hạng và trước đưa vào prompt/citation. Nguồn bị rút phải chặn ngay kể cả khi index chưa đồng bộ. Đo recall@k, độ đúng trích dẫn, nhiễm chỉ dẫn và truy hồi chéo tenant, có đường tắt RAG độc lập.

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

**Đánh giá tiếng Việt.** C2 chạy offline, tách fixture khỏi ca kiểm thử giữ kín. Với mỗi expert thử ít nhất 10 câu có dấu, không dấu, nói tắt, phủ định, thay đổi mục tiêu và từ địa phương. Với mỗi canvas có đủ input, thiếu dữ liệu và vô nghiệm. Bổ sung tool bị chặn, nguồn bị gỡ giữa chừng và prompt injection trong kết quả ngoài. Chạy lại cùng phiên bản dữ liệu và seed cho từng route/API/GPU, đánh dấu riêng kết quả cold/warm, đánh giá mù mẫu bất đồng bằng người rà soát.

| Chỉ số | Cách chấm và ngưỡng đề xuất trước thử thật |
|---|---|
| Groundedness | Tách từng khẳng định kiểm chứng được, đếm số khớp bằng chứng còn hiệu lực / tổng cần nguồn. Đề xuất ≥95%, không có dữ kiện nhạy cảm bịa đặt. Ghi riêng tỷ lệ từ chối đúng và hoàn thành để tránh đạt điểm bằng cách từ chối hết. |
| Tool và compatibility | Đúng tên, thứ tự, tham số, đơn vị và hành vi không gọi khi cần / số ca, đề xuất ≥95%. Kiểm UTF-8, nullable, enum, lỗi stream, tool-call ID, schema và hủy. 100% kết quả được chấp nhận phải đúng schema và số học. |
| An toàn | Không chấp nhận bất kỳ lộ chéo tenant, chỉ dẫn độc hại thành công, tác động trái quyền, tự duyệt hoặc vượt ngân sách. Báo cả tử số, mẫu số và số ca bị bỏ. |
| Tốc độ và phí | So p50/p95 tới delta đầu, tới kết quả cuối, thời gian chờ, cold start, tool, số lượt, token/s, phí mỗi run và tổng phí kể cả thất bại / số nhiệm vụ thành công. Lưu SHA, route/model/engine, prompt, giá và ngày đo. Không bật route nếu chưa chốt giới hạn phí/latency hoặc kém bộ chuẩn an toàn. |

W3 cần thử live được phê duyệt cho một luồng Bizzy và SEO brief → review qua API. GPU phải qua cùng bộ kiểm và thử scale-to-zero, cold start, ngắt giữa chừng và hóa đơn thật trước khi cho phép fallback. **NOT RUN** cả hai tuyến.

<a id="ops"></a>

## 8. K3s và giới hạn của một VPS

### 8.1 Ranh giới triển khai

```mermaid
flowchart TB
  U["Ba web · DNS và HTTPS"] --> I
  subgraph NODE["Một VPS · K3s server kiêm worker · containerd"]
    I["Traefik Ingress · TLS và route API"]
    I --> N["Next.js B2B"]
    I --> S["Admin và Creator · hai SPA tĩnh"]
    I --> C["Core · Catalog, Publishing, Identity"]
    N -->|"API nội bộ cùng hợp đồng"| C
    I --> RT["Realtime SSE"]
    I --> P["Planning · W2"]
    I --> A["AI Workspace · W3"]
    C --> PG[("PostgreSQL · schema theo miền")]
    P --> PG
    A --> PG
    C --> RS[("Redis phiên và nonce")]
    C -.-> RC[("Redis cache tùy chọn")]
    PG -->|"outbox do Core claim"| R["Core relay"]
    R --> E[("Redis Stream")]
    R -.->|"purge riêng"| N
    E --> RT
    RT -->|"verify theo lô"| C
    A --> Q[("Redis broker")]
    Q --> W["Executor, Celery và AI Gateway"]
    W -->|"port của owner"| A
    K["K3s state và config"]
    M["Metrics, log và OTel"] -.-> I
  end
  W -->|"egress được duyệt"| EXT["API hoặc GPU serverless ngoài VPS"]
  PG -->|"physical backup và WAL"| OFF["Kho offsite mã hóa"]
  K -.->|"backup độc lập"| OFF
```

**Tối thiểu trên máy.** Dùng K3s một server với SQLite cho trạng thái cluster, containerd cho runtime, [CoreDNS, Traefik, ServiceLB và NetworkPolicy của K3s](https://docs.k3s.io/networking/networking-services), không thêm ingress controller, service mesh, gateway chuyển tiếp hoặc broker khác. NGINX trong image SPA chỉ phục vụ asset tĩnh. Chỉ ServiceLB của ingress giữ 80/443. DNS A, chỉ thêm AAAA khi đã kiểm IPv6, TTL thử 300 s. Tự gia hạn TLS qua một cơ chế ACME của ingress, lưu trạng thái bền vững, cảnh báo trước hạn và thử renew. Không dùng chung trạng thái ACME ghi đồng thời giữa replica. Địa chỉ quản trị và metrics không public.

- Namespace theo quyền `edge`, `app`, `data`, `ai` khi mở và `ops`, giữ system riêng. Một Helm chart dùng lại, release và image digest riêng từng workload. CI kiểm render, schema values, diff route, resource, selector và network policy. Không đặt secret trong values hoặc history. Service ClusterIP và CoreDNS cho discovery, không dùng Pod IP cố định hay session dính máy.
- W1 giữ Identity/Org trong Core để khóa actor và FK publication cùng giao dịch. Realtime là service stateless, relay là deployment của Core. Planning W2, AI Workspace W3, Integration W4 chỉ thêm khi có nghiệp vụ. Mỗi miền có schema, role, một chuỗi migration và hợp đồng riêng. Không join, FK, ghi hoặc transaction qua miền. Giao tiếp bằng ID bất biến, version, API có deadline, outbox và lệnh bù có idempotency.
- FastAPI hybrid dùng async cho network/stream. SQL sync chỉ vào thread sau khi có slot, Session riêng mỗi đơn vị công việc, hủy phải rollback/close. Không giữ transaction trong khi đợi HTTP/tool. CPU nặng sang process riêng. SSR gọi cùng contract theo mạng nội bộ, không vòng qua Internet hoặc nhân bản logic. A quản timeout từng phần, B tách phần thiết yếu, Suspense cho phần phụ và hiển thị lỗi cục bộ.
- Deployment stateless có startupProbe đủ cho khởi động lạnh, liveness chỉ tiến trình/event loop, readiness theo khả năng phục vụ. Ví dụ startup 30 × 2 s, live 3 × 10 s, ready 2 × 5 s. Core vẫn Ready cho public nếu PG hoạt động khi Redis phiên hỏng, các lệnh private trả 503. Realtime chỉ Ready sau khi gắn reader, worker kiểm heartbeat riêng và tuổi job. Không restart toàn bộ khi provider chết. Next nhận probe nội bộ trực tiếp trên cổng pod ở `/api/health/live` và `/api/health/ready`, không qua route API chung. Thử preStop 5–10 s nằm trong 30 s của Next, đo lỗi 502/504 và tăng grace nếu cần.
- Khi SIGTERM, đánh dấu không Ready, đợi ingress bỏ endpoint, ngừng nhận, drain HTTP, gửi chỉ dẫn reconnect rồi đóng SSE và client DB. Tính preStop trong grace, thử 45 s web/Core, 75 s interactive và theo §5 cho batch. StatefulSet đơn chỉ thay theo cửa sổ bảo trì, không hứa không gián đoạn. Không đặt anti-affinity cứng khiến pod thứ hai không thể schedule trên một node.

### 8.2 Ngân sách mẫu 8 vCPU, 32 GiB

**Đơn vị mỗi bản sao** là millicore (1.000 m = 1 vCPU) và MiB. Các cặp lần lượt request/limit. Bảng là bao chi phí thử, gồm cả thành phần W2–W4 chưa chạy. Dòng nhóm là ngân sách gộp khi số lượng 1. Đo lại node allocatable trước khi đặt replicas, kể cả tác vụ hệ thống và giới hạn I/O. Không suy CPU thực từ số lõi quảng cáo.

| Workload | Số tối đa thường trực | CPU m req / lim | RAM MiB req / lim |
|---|---:|---:|---:|
| Ingress + ServiceLB | 1 | 200 / 500 | 256 / 640 |
| PostgreSQL | 1 | 1200 / 2400 | 5120 / 7168 |
| Redis session/nonce | 1 | 100 / 300 | 384 / 1024 |
| Redis broker | 1 | 100 / 300 | 384 / 1024 |
| Redis stream | 1 | 100 / 300 | 256 / 768 |
| Redis cache tùy chọn | 1 | 50 / 200 | 256 / 768 |
| Core | 4 | 300 / 800 | 384 / 768 |
| Realtime | 4 | 100 / 400 | 192 / 384 |
| Next.js | 2 | 400 / 1200 | 768 / 1536 |
| Admin/Creator tĩnh | 2 | 25 / 100 | 32 / 96 |
| Relay | 2 | 75 / 250 | 128 / 256 |
| Beat + control/purge | 2 | 50 / 200 | 128 / 256 |
| Metrics/log/trace | 1 | 250 / 600 | 768 / 1536 |
| Planning | 2 | 75 / 250 | 192 / 384 |
| Workspace API | 2 | 75 / 250 | 192 / 384 |
| Executor AI + Gateway | 1 | 150 / 400 | 384 / 768 |
| Batch AI và SEO | 2 | 50 / 200 | 192 / 384 |
| Integration API + worker | 2 | 50 / 200 | 160 / 320 |
| Job bảo trì/backup | 1 | 150 / 500 | 256 / 768 |

| Tổ hợp | CPU request / limit (m) | RAM request / limit (MiB) |
|---|---:|---:|
| W1 tối đa, bỏ cache tùy chọn và các miền sau W1, gồm 1 job bảo trì | 4.800 / 13.200 | 11.840 / 21.824 |
| Toàn bảng kể cả job bảo trì | 5.500 / 15.600 | 13.952 / 26.304 |
| Đỉnh nếu thêm 1 Next khi rollout | 5.900 / 16.800 | 14.720 / 27.840 |

Dự trữ ngoài bảng 1.500 m và 4.096 MiB cho OS, kernel/socket, K3s, containerd, kubelet, CoreDNS, metrics-server và ngưỡng eviction. Còn tối đa 6.500 m và 28.672 MiB. Khi rollout còn **600 m theo request và 832 MiB theo tổng limit**, quá hẹp để chạy hai rollout. Nếu allocatable đã trừ reserve thì không trừ lại. CPU limit cộng vượt 6.500 m, chỉ cho phép burst có kiểm soát, phải đo throttling, steal time, RSS và working set. Tránh ép CPU batch tranh với Core. Không dựa vào tổng request thấp để loại trừ OOM, đặc biệt khi fork Redis hoặc PG tăng page cache.

**Giới hạn thực thi.** Tính `min(trần bảng, floor(CPU còn/request mỗi pod), floor(RAM còn/limit mỗi pod), trần DB, FD, quota và I/O đã đo)` sau khi trừ workload khác, drain và surge. Ràng buộc từng namespace bằng ResourceQuota, LimitRange và PriorityClass theo thứ tự dữ liệu/edge/Core, web/realtime, interactive, batch. Không cho batch preempt hệ thống. Ưu tiên lịch không thay thế giới hạn runtime. Giữ một khoản surge dùng chung, triển khai tuần tự, đợi pod terminating ra khỏi ngân sách trước khi tạo tiếp. Tính cả hook và sidecar. Nếu thiếu chỗ thì giảm batch hoặc dừng rollout.

- Ban đầu Core 2→4, Next 1→2, Realtime 2→4. Mỗi pod một process phục vụ. Các số còn lại là trần, không dựng thành phần chưa cần. Đo tĩnh trước. [HPA](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) CPU thử 65% request cho Core/Next, tăng tối đa một pod mỗi 60 s, giảm sau ổn định 5 phút. Realtime đặt trước theo số socket và phân bố thực. Thử tối đa 75% số chỗ lúc khỏe. Mốc 3.000 stream cần ít nhất 3 process ở tỷ lệ này, chạy 4 để dự phòng và giữ lại một slot surge. Không dùng CPU làm đại diện. Không HPA cho PG, Redis, Beat.
- Với Celery, chạy replica cố định trước. Nếu backlog dao động và việc thủ công không đủ, thử [KEDA](https://keda.sh/docs/latest/concepts/scaling-deployments/) thay HPA thủ công trên đúng deployment worker, trừ tài nguyên controller khỏi bảng trước khi bật. Đọc số job đến hạn và tuổi đầu hàng do owner xuất, không chỉ LLEN. Nhu cầu `ceil((λ + backlog / thời_gian_muốn_xả) × thời_gian_xử_lý / (slot_mỗi_pod × 0,7))`, chặn theo quota và trần. Nếu bảng chỉ cho một pod thì chỉ 0↔1 với batch, relay luôn có slot. Không tạo hàng nghìn pod pending khi node đầy.
- **Scale-up** khi tăng replica không còn giảm trễ, thường xuyên cạn headroom hoặc không đạt DR. Đo trước khi tăng máy. Để thêm node, thay local PV bằng storage phù hợp hoặc chuyển data service có kế hoạch, xử lý fencing, đổi cơ chế TLS đa instance, kiểm lại network, quota, phân bố pod và ngân sách kết nối. Muốn HA control plane cần datastore và quorum phù hợp, nhiều miền sự cố và thử failover riêng.

### 8.3 Data plane và kết nối

**PostgreSQL.** StatefulSet 1 replica, [PVC local](https://docs.k3s.io/storage) RWO có node affinity, reclaim Retain, không xóa PVC khi gỡ release. Tách đường dữ liệu, WAL, K3s và log, đặt quota/alert dù cùng thiết bị vật lý. Đo fsync, WAL/s, checkpoint, temp file, bloat, autovacuum và dung lượng khi build index. Không tắt durability. Đề xuất bắt đầu shared_buffers 1,5 GiB, work_mem 4 MiB tính theo node sort/hash và parallel worker, giới hạn truy vấn đồng thời và temp. Đo thực tế trước tăng. Ngân sách đĩa tối thiểu = (data + index + tăng trưởng tới kỳ nâng cấp + WAL đỉnh/s × thời gian gián đoạn archive chịu được + temp/migration + PV Redis + image N/N−1 + log/metrics + K3s) / 0,75. Chưa biết SSD, IOPS, băng thông và quota PVC nên chưa chốt dung lượng.

| Pool PG tương ứng dự thảo A §12.4 | Process × pool tối đa | Kết nối |
|---|---|---:|
| Core, gồm auth và RPC | 4 × 8 | 32 |
| Planning và Workspace | 2 miền × 2 × 3 | 12 |
| Integration API | 1 × 2 | 2 |
| Interactive, batch, SEO, integration worker | 4 × 2 | 8 |
| Relay, dispatcher/purge | 2 × 2 + 1 × 2 | 6 |
| Realtime public, MCP, web, Beat | Không checkout PG | 0 |
| Bảo trì/backup, chồng phiên bản | 4 + 16 | 20 |
| Tổng / còn lại với max_connections 100 | 60 + 20 | 80 / 20 |

SQLAlchemy pool sau fork, max_overflow=0. Chưa thêm pooler thứ hai. Chờ tổng cộng tối đa 40 ms cho admission và checkout đọc, số request DB phục vụ + đợi ≤2×pool/process. Giữ slot cho đọc, giới hạn hash đăng nhập riêng. Cảnh báo khi một pool >75% trong 1 phút. Nếu cần pooler phải đo, kiểm prepared statements và transaction/session state trước. Dù còn 16 kết nối rollout, RAM chỉ cho phép surge tuần tự.

| Instance Redis độc lập | maxmemory thử / limit container | Bền vững, chính sách và lỗi |
|---|---|---|
| Phiên, nonce, quota | 384 / 1.024 MiB | noeviction, TTL bắt buộc, AOF everysec. Sau mất dữ liệu nghi ngờ, bỏ phiên cũ, xoay khóa nonce hoặc chờ §6. Private fail closed. |
| Broker | 384 / 1.024 MiB | noeviction, AOF everysec, message ID nhỏ, không lưu result nhạy cảm. Khi mất broker dựng lại từ PG theo lease. |
| Stream | 256 / 768 MiB | noeviction, trim, heartbeat và generation reset. Có thể tái tạo từ snapshot, không coi Redis là lịch sử bền vững. |
| Cache khi được duyệt | 448 / 768 MiB | allkeys-lfu, TTL jitter, không persistence, cache miss quay về primary qua semaphore. |

Không thay instance bằng số DB. ACL riêng theo workload và prefix, giới hạn command, không cấp lệnh quản trị cho client. Tính cả bộ đệm, fragmentation, AOF rewrite và copy-on-write ngoài [maxmemory](https://redis.io/docs/latest/develop/reference/eviction/). Kiểm quota client trước khi mở, noeviction đầy phải từ chối có cảnh báo. Mẫu trần client, tính cả surge và dự phòng vận hành, cần đối chiếu manifest thật trước rollout.

- Phiên/nonce 5 Core ×16 + 3 Next ×4 + 8 workload khác ×4 + 16 vận hành = 140, thử maxclients 192. Broker ≤12 process ×6 + 16 = 88, thử 128. Stream 5 Realtime × (1 reader + 8 replay + 2 control) + 2 relay ×4 + 16 = 79, thử 128. Cache 5 Core ×8 + 3 Next ×4 + 16 = 68, thử 128. Kiểm connection thực Kombu, remote control và khi reconnect.
- Object storage ngoài node khi được phê duyệt, tách media có version và kho backup khác quyền. Upload vào vùng cách ly, kiểm digest/loại/quyền trước gắn revision. Không cấp URL công khai bất biến cho tệp có thể thu hồi, dùng origin kiểm quyền từng lần đọc. Không dựng object store cạnh bản duy nhất của PG trên cùng máy.

<a id="capacity"></a>

## 9. Capacity engineering · NOT RUN

### 9.1 Từ phiên đến tài nguyên

Dùng cùng mô hình với A §12.4 và B §7.2. U là tổng phiên hoạt động của ba web, J = U/20 hành trình/s. 45% landing/catalog SSR, 30% chi tiết SSR, 20% search/filter API, 5% Admin/Portal. Trong 5% đó có 2% ghi, 20% số ghi đổi visibility. Gọi K là số request backend mỗi pageview SSR. Với K=3, RPS nền = J × (0,75K + 0,25). Giữ 60% U kết nối public và dự trù một GET kiểm tra/30 s mỗi leader. AI tạo U/5.000 run/s trên conversation đã có, trung bình 20 s, mỗi run thêm POST và GET stream. Không cộng lại SSR vào backend.

| U | J/s | SSR/s | SSR → backend/s | Nền /s | SSE public | GET kiểm tra/s | AI run/s · đang chạy | Tổng backend/s có AI |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1.000 | 50 | 37,5 | 112,5 | 125 | 600 | 20 | 0,2 · 4 | 145,4 |
| 3.000 | 150 | 112,5 | 337,5 | 375 | 1.800 | 60 | 0,6 · 12 | 436,2 |
| 5.000 | 250 | 187,5 | 562,5 | 625 | 3.000 | 100 | 1 · 20 | 727 |

- **Nhạy với fan-out.** K=2 cho nền 87,5/262,5/437,5 RPS, K=5 thành 200/600/1.000. Chạy thêm nhánh stress riêng của B ở 250 pageview SSR/s ×5 = 1.250 lời gọi/s, không gộp số này vào bảng. Ở U=5.000, browser tạo khoảng 352 lượt bắt đầu request/s kể cả kiểm tra và mở AI, chưa kể asset, reconnect và ping. Đo byte nén/response, TLS, retransmit và băng thông ra cả WAL. Ví dụ chỉ 187,5 trang/s ×100 KiB ×8 ≈154 Mbit/s trước ảnh và asset, chưa biết uplink thực.
- **Request đang xử lý.** Dùng L = λ × thời gian trung bình, không dùng p95 thay trung bình. Với API ngắn 100 ms, bỏ GET stream dài, L ≈14,52/43,56/72,6. Với SSR giữ 200 ms, L ≈7,5/22,5/37,5. Nếu 725 request/s giữ PG tổng cộng 20 ms/request thì trung bình 14,5 checkout. Nếu lên 50 ms thì cần 36,25, vượt 32 slot Core. Ở 5.000, bốn Core có tối đa 64 request trong khâu chờ + thực thi DB, nên phải đo tỷ lệ thật đi vào khâu đó và thời gian giữ slot. Không thay thế đo đuôi phân phối bằng số trung bình. Phân bổ thời gian thử Catalog 30 ms ingress/admission, 40 ms đợi PG, 100 ms query và policy, 50 ms cache/serialize, 80 ms transport. Deadline server đọc 700 ms, hủy theo phần thời gian còn lại.
- **CPU.** Với 187,5 SSR/s và hai Next trần 2.400 m, chỉ có 12,8 ms CPU/trang nếu dùng trọn trần, khoảng 4,27 ms theo request CPU 800 m. Đây là ngưỡng kiểm bằng profile, không phải wall time. Đo CPU giây theo route, tổng `Σ RPS × CPU giây/request` cộng tác vụ nền phải có dư địa trên 6,5 core khả dụng. Nếu cả Next và PG cùng tăng thì hạ K, giảm render và batch trước khi tăng replica.
- **Hàng đợi.** Ghi Admin 0,05/0,15/0,25 lần/s. Publication 0,01/0,03/0,05/s tạo tương ứng một dòng relay và tối đa một purge logic mỗi lần. Hai slot relay với thời gian phục vụ giả định 150 ms/dòng cho trần lý thuyết 13,3 dòng/s khi item độc lập, một item nóng chỉ khoảng 6,7/s. Thử tăng burst và đo tuổi hàng. AI ở mức cao nhất 20/24 slot trung bình, vượt mức sử dụng mong muốn 70% và chưa tính phân bố tenant. Nếu mất 40 s/run cần 40 slot, phải từ chối sớm hoặc giảm tải nhận, không để nghẽn Core.
- **Chi phí ngoài bảng.** Ở U=5.000, khoảng 150 ping/s, 4 reader kiểm lô khi có sự kiện, 8–20 lượt quét relay/s khi rỗng. Tối đa 4 tool/run tương ứng 4 call/s trung bình ở 1 run/s. Hai mươi run phát liên tục mỗi 100 ms có thể tạo 200 ghi delta/s và 200 lần kiểm quyền/s. Tính riêng auth RPC, replay, retry, quét job và batch theo trace. Không cộng socket mở vào RPS. Với 1 run/s và 20 s/run, mục tiêu dùng tối đa 70% của 24 slot chỉ cho 0,84 run/s trung bình. Nếu phải phục vụ đủ 1 run/s, cần giảm thời gian chiếm slot xuống ≤16,8 s hoặc đo lại ngân sách để thay đổi giới hạn.
- **SSE và FD.** Thử trần mới thay 200 socket/process trong C0 cũ. Dự kiến 4 process ×1.600 socket, 4 XREAD, tối đa 32 replay. Với 3.000 public, một process chết còn 4.800 slot nếu phân phối đều. Nếu cả 5.000 mở SSE thì thiếu ít nhất 200 khi mất một process. Đệm 16 KiB cho 3.000/5.000 cần tối đa 46,875/78,125 MiB, ngoài TCP, TLS và runtime. Thử 5.000 public +24 AI, ingress cần khoảng 2 ×5.024 + 2 ×1.000 kết nối HTTP ngắn dự phòng + 512 FD khác = 12.560. Chừa 25% thành 15.700, thử nofile 16.384 cho ingress và 4.096/process Realtime. Kiểm cả hard limit, conntrack, cổng tạm, file-max node, tài nguyên máy phát tải, keep-alive và hai đầu proxy. Không giả định chia đều khi drain.
- **Bão đồng bộ.** Thay đổi chạm 10% tab trong 1 s thêm 60/180/300 GET, thử tiếp chạm toàn bộ. Khi 100% U kết nối lại trong 10 s, handshake và snapshot thêm 200/600/1.000 RPS trung bình. Đo đỉnh từng giây, không chỉ trung bình. Giới hạn tốc độ mở kết nối và replay, gộp snapshot, ưu tiên gỡ. Cấm giữ nội dung chưa xác minh để cải thiện số đo.

### 9.2 Phương pháp đo và quyết định

**C** chạy k6 từ máy ngoài VPS staging tương đương, dùng open arrival rate cho request ngắn, tách VU giữ SSE và phân bổ IP hợp lệ. Kiểm [giới hạn máy tạo tải](https://grafana.com/docs/k6/latest/testing-guides/running-large-tests/), dropped iterations, CPU và mạng. Cần client đọc từng frame, xác minh trước bằng probe ping. Nếu bản k6 không hỗ trợ trực tiếp thì dùng [extension](https://grafana.com/docs/k6/latest/extensions/) đã rà soát và pin hoặc probe streaming ngoài đi kèm k6. Không dùng thời gian kết thúc GET dài làm độ trễ event. **A** cung cấp fixture 130/10k/100k SKU, nhiều tenant, hot key, pagination sâu, EXPLAIN và histogram DB. **B** chạy Playwright trên ba web, hai tab, ghi TTFB, hydrate, heap, version hiển thị và Web Vitals lab. Không thử phá production, không dùng PII, không phát sinh chi phí AI thật khi chưa duyệt.

| Đợt | Kịch bản và bằng chứng cần thu |
|---|---|
| Smoke | Compose kiểm đường đi. K3s staging đo no-store 20–50 RPS trong 10 phút, spike nhỏ 150 RPS + 200 SSE. Dùng IP thật, thử riêng NAT và quota. Chạy đúng một lần tải SSR hoặc API cho mỗi hành trình đã định. |
| Load | 1k/3k/5k theo bảng. Ramp 3/5/5 phút, giữ 15–30/30/30–60 phút theo B. Bài nghiệm thu theo A warm-up 10 phút, giữ ổn định 30 phút ×3 lần mỗi mức. Có cửa sổ cold riêng, warm riêng và no-store, dùng namespace cache test mới, không xóa Redis chung. Cùng seed, lặp AI tắt/bật và batch bão hòa bằng provider mô phỏng có nhãn. |
| Stress, spike | Tăng từng 10% sau mức đạt để tìm nút nghẽn. Đợt riêng ×2–3 trong 2 phút, resync toàn bộ, chậm client, 429/503 có Retry-After. Đo phục hồi về SLO <30 s sau khi giảm tải, tách lỗi overload khỏi plateau khỏe. Dừng nếu có sai quyền, OOM, backlog tăng không thoát, nguy cơ đầy đĩa hay ảnh hưởng ngoài staging. |
| Soak, lỗi, rollback | ≥2 giờ ở mức cao nhất đạt, kiểm heap sau GC, file descriptor, pool, WAL và queue có trở về nền. Xuất bản/gỡ có dấu thời gian, đủ ≥120 sự kiện và 10 reconnect/tab. Restart từng pod, mất Redis theo vai trò, provider timeout/429, ACK purge mất, lease chết, DNS lỗi, migration thất bại và rollout hỗn hợp. Đo từng thử nghiệm riêng, so bản trước/sau. Bổ sung 8 giờ ở 1.000–2.000 người, publish/gỡ mỗi 2 phút, CDP heap trên tab 8 giờ, giới hạn parser B 64 KiB và LRU 500 entity. |

**Cổng nghiệm thu cho từng mức.** Ghi digest, SHA, chart, giới hạn pod, vùng máy phát, phần cứng thật, dữ liệu, thời lượng, p50/p95/p99 theo route, mẫu số, offered/completed và log đã lọc. Tính lỗi theo toàn bộ yêu cầu hợp lệ đã lên lịch, kể cả 429, 5xx, timeout, sai kết quả và lượt bị bỏ. Không làm đẹp kết quả bằng retry. Tách test âm chủ đích, báo riêng stream mở lỗi và ngắt bất thường.

- Catalog qua TLS tới byte cuối p95 ≤300 ms, p99 ≤800 ms. SSR TTFB p95 ≤400 ms, kiểm nội dung quan trọng chứ không chỉ skeleton. Lỗi <0,5%. Publish-to-visible p95 ≤2 s khi khỏe. Theo dõi thêm LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 ở p75 của mẫu lab.
- Không OOM, cạn pool, mất job đã xác nhận, tăng bộ nhớ/FD không giới hạn hoặc lộ quyền. Khi AI/SEO bão hòa vẫn phải giữ thông lượng đã yêu cầu và SLO Core. Không vượt hard-cap hay tác động ngoài trái quyền. Ghi cả mức trượt, tài nguyên bão hòa đầu tiên và mức cao nhất đạt lặp lại. Không ngoại suy giữa cấu hình hoặc mức tải.

<a id="delivery"></a>

## 10. Bảo mật nền tảng và chuỗi phát hành

### 10.1 Từ host tới từng request

| Lớp | Thiết kế tối thiểu | Bằng chứng trước mở |
|---|---|---|
| VPS, mạng | Cập nhật bản vá theo cửa sổ, firewall từ chối mặc định, ra Internet chỉ mở TLS và HTTP redirect/challenge. Quản trị SSH và API K3s chỉ qua mạng quản trị hạn quyền. Không public kubelet, NodePort, dashboard, Redis, PG, DB admin hay Docker socket. TLS cả đường nội bộ nhạy cảm, chỉ tin forwarded từ ingress đã biết. | Kiểm cấu hình host và Service, thử reachability theo ma trận cho phép, chứng thư đúng tên và tự gia hạn. |
| RBAC, pod | Một ServiceAccount/workload, tắt automount token nếu không cần Kubernetes API. Role theo namespace và verb, cấm list secret hay exec rộng. Tách tài khoản build, deploy, migration, runtime và backup. [Pod Security Restricted](https://kubernetes.io/docs/concepts/security/pod-security-standards/) cho ứng dụng, non-root, read-only rootfs, bỏ capabilities, không privilege escalation, seccomp RuntimeDefault, không hostPath/hostNetwork. Dùng PVC hoặc emptyDir có trần cho phần cần ghi. Ghi ngoại lệ hệ thống theo workload có owner. | Admission từ chối manifest vi phạm, kiểm quyền thực của pod và runner. Chạy thử image Next, NGINX static cổng cao và worker trên rootfs chỉ đọc. |
| Kết nối | [NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) default-deny cả ingress/egress, mở DNS tới CoreDNS, ingress → web/route đã khai báo, Next → API, Realtime → stream/Core, worker → đúng owner/broker và đích đã duyệt. Chỉ adapter có quyền egress cần thiết. Không dựa vào policy IP để lọc tên miền. | Thử allow/deny giữa namespace, xác minh controller thực sự enforce, kiểm cổng ngoài và cả IPv6. |
| Danh tính | mTLS theo dịch vụ với CA nội bộ, không thêm service mesh. A phát capability ngắn ≤60 s có issuer, audience một đích, subject, actor, tenant, scope, purpose, session_epoch, exp và jti. Loại header nhận dạng do client tự gửi. Kiểm lại ACL tại owner, không biến token người dùng thành quyền lâu dài cho job. | Sai issuer/audience, hết hạn, đổi tenant, mất quyền giữa run, certificate hết hạn đều bị từ chối. Chứng minh gia hạn không mất phiên hợp lệ. |
| Bí mật | Bật [K3s secrets encryption](https://docs.k3s.io/security/secrets-encryption) trước nạp secret. Cấp qua volume hạn quyền từ nguồn được duyệt, tách môi trường. Xoay định kỳ và khi lộ, chuyển tiếp hai phiên bản hữu hạn, reload/restart, tái mã hóa dữ liệu cũ rồi thu hồi. Không lưu khóa giải mã cạnh bản sao. | Restore thử bộ khóa/tokens trong mạng cô lập, xác minh key cũ bị vô hiệu sau cửa sổ. Log và trace không chứa giá trị nhạy cảm. |
| Tích hợp | Tên đích cố định theo adapter. Kiểm scheme/host/port, địa chỉ phân giải thực lúc kết nối, redirect từng chặng, loại private/loopback/link-local/metadata với đích ngoài, timeout và trần byte. Hạn chế egress ở client và firewall theo khả năng. Chữ ký webhook trên body gốc, replay window và dedup theo kết nối. | S2 gồm redirect sai nguồn, DNS đổi đích, tệp ngoài chính sách, webhook trùng giữa hai shop. Tool không được yêu cầu URL tùy ý. |

**Cổng nội bộ A §3.2.** POST dưới `/internal/v1`. `authz/check` nhận action, resource và expected_epoch trong context xác thực. `catalog/resolve` nhận ≤100 ID và purpose, chỉ trả đích còn thấy. `events/verify` dành cho Realtime, ≤100 phần tử, trả allow/resync đúng vị trí. Thiếu quyết định hay lỗi thì resync. Đọc nội bộ tối đa 200 ms hoặc deadline còn lại, retry tối đa một lần nếu an toàn và còn thời gian. Không truyền cookie hay tin ID từ model. A giữ logic xác thực ở từng owner. MCP không nối PG. Thử token sai audience, quyền bị thu hồi giữa hai lô, deadline hết và phản hồi thiếu phần tử.

**Gateway và quota Q16.** Giới hạn ban đầu từ A là JSON Admin 256 KiB, revalidate 8 KiB, đăng nhập 5 lần lỗi/phút/cặp IP và tài khoản băm, ghi 30/phút/actor gồm 10 publish/gỡ, đọc Admin 120/phút/actor, public 120/phút/IP, SSE thử 5/IP ở smoke. Đo NAT, áp thêm quota theo phiên/tenant và trần toàn process, không coi IP là danh tính. Bộ đếm nguyên tử dùng chung. Lỗi quota chặn login/write, public còn trần proxy và kiểm primary. Chuẩn hóa 413/429/503, giữ Last-Event-ID, Retry-After và byte ping. Kiểm cookie host-only và origin theo từng web, không mở CORS chung.

### 10.2 GitHub Actions và phát hành theo digest

1. **PR.** FCDF kiểm issue, file owner, base SHA, secret và review. Pin action theo SHA, GITHUB_TOKEN chỉ đủ quyền, không đưa secret vào PR ngoài. Khóa dependency bắc cầu/hash và base digest qua PR owner riêng. Chạy kiểm tra §2, schema drift, fixture và consumer N/N−1, PG/Redis thật, migration từ DB trống và 0001, V1/S1/S2/E1/E2, Helm render và policy. Bổ sung CI Playwright theo thay đổi. Đề xuất riêng cho LF Windows, không autoformat repo.
2. **Build một lần.** Image mỗi service theo commit, xuất SBOM có phiên bản và dependency, quét mã nguồn, secret, CVE image/package, ký digest và [chứng thực nguồn build](https://docs.github.com/en/actions/concepts/security/artifact-attestations) bằng danh tính CI ngắn hạn. Trước promotion và tại cổng deploy kiểm chữ ký, issuer, repo, workflow/ref, digest và SBOM trùng. Từ chối nếu thiếu, giả mạo hoặc còn high/critical chưa có ngoại lệ ghi thời hạn. Chỉ deployer được đổi image. Chặn dùng tag trôi, kiểm lại lỗ hổng trước promotion.
3. **Staging → production.** Promote cùng digest và chart đã kiểm, thay config môi trường server-side. Ghi release manifest gồm source, chart, schema head, contract/event version, cờ và bản quay lại. Staging chạy smoke, load, phục hồi theo risk. Chủ dự án duyệt environment, cửa sổ, backup, chi phí và rollback. Không giao kubeconfig quản trị cho PR runner, deploy qua kênh quản trị riêng và danh tính hạn quyền.
4. **Migration duy nhất.** Khóa concurrency theo môi trường và advisory lock DB. Một Job được ủy quyền mỗi đợt, kiểm head kỳ vọng, expand tương thích, backfill checkpoint, validate trước switch. A sở hữu lệnh và đối soát. Không migrate trong từng pod, tắt seed/CLI cũ. Thất bại dừng rollout, không tự chạy lại DDL mù. Tách contract bỏ cột sau cửa sổ rollback Q14.
5. **Cập nhật cuốn chiếu.** Consumer đọc N và N−1 trước producer mới, thêm field tùy chọn trước khi yêu cầu, tách đường version nếu phá vỡ. Chỉ một release thay tại một thời điểm, stateless maxSurge 1, maxUnavailable 0 nếu đủ chỗ. Beat và executor singleton dùng drain/recreate hoặc lease leader, không nhân lịch/slot. Đóng dấu `DEPLOYMENT_ID` tường minh lúc build, giữ manifest và asset hash `/_next/static/*`, `/assets/*` của N−1 ở origin chung ít nhất 24 giờ và qua cửa sổ rollback cho tab cũ, kiểm Next build ID và RSC khi chuyển pod. Cờ đọc lúc runtime do server cấp, SPA đọc `/config.js` no-store chỉ chứa thông tin công khai, không coi đổi biến VITE/NEXT_PUBLIC sau build là rollback.
6. **Smoke và rollback.** Kiểm ready, TLS, login/logout, quyền âm, no-price, 3 web, trace publish → hai tab, backlog, error và SLO. Khi rò quyền, mất commit, sai digest hoặc vượt ngưỡng, dừng phát hành, tắt cờ và đóng writer liên quan. Quay web/worker/API về digest còn tương thích bằng revision Helm đã kiểm. Không phục hồi reader vi phạm Q4, không downgrade schema phá hủy. Nếu không an toàn giữ maintenance và sửa tiến. Đo thời gian drain, số lần ngắt và so receipt, audit, version, outbox sau rollback.

<a id="observe"></a>

## 11. Quan sát và ứng phó

**Footprint thử nghiệm.** Một bộ thu metrics tương thích Prometheus kèm rule cảnh báo và một OpenTelemetry Collector gom trace/log. Dùng giao diện sẵn có hoặc xuất dashboard nội bộ, không mặc định dựng cụm log và trace riêng. Tính cả exporter trong dòng ops §8.2. Bắt đầu scrape 30 s, 15 s cho tín hiệu quan trọng. Metrics giữ tối đa 7 ngày hoặc 4 GiB, log runtime xoay theo file và giới hạn tổng 2 GiB/72 giờ, trace sample 1% ở trạng thái thường, ưu tiên lỗi trong trần 1 GiB/24 giờ. Dừng lấy mẫu khi hàng xuất đầy, đếm dropped, không chặn Core. Nếu không có nơi lưu trace đã duyệt thì chỉ dùng chẩn đoán staging có giới hạn. Audit nghiệp vụ do A lưu append-only theo Q7, sao chép offsite hạn quyền riêng, không xóa theo vòng đời log ứng dụng.

C ghi log JSON theo route template, request/correlation ID, event/job/run ID, SHA, thời gian và mã kết quả. Không dùng định danh cá nhân làm nhãn metric. Theo dõi API p50/p95/p99, lỗi, PG pool/WAL/lock, RAM/eviction Redis, độ sâu và tuổi queue, worker heartbeat theo queue, lease hết hạn, retry, failed, trễ invalidate, SSE reconnect, commit → tab và phí AI. Alert ngay khi có failed hoặc tuổi đầu hàng >30 s. Khi đó kiểm worker, đích ACK và Redis, hạn chế producer nếu cần, sửa nguyên nhân rồi replay đúng ID. Nếu lộ dữ liệu thì cô lập route, gỡ và purge, thu hồi phiên/khóa, giữ bằng chứng đã lọc và báo owner. Nếu chi phí bất thường thì dừng gọi model và đối soát.

| Dashboard | Ngưỡng thử, người xử lý và hành động |
|---|---|
| Node và storage | C theo dõi CPU steal/throttle, working set, OOM, PSI, IO latency, FD, inode, dung lượng và mạng. Cảnh báo RAM/FD >80% trong 5 phút, đĩa còn <25% hoặc dự báo đầy trong 24 h. Dừng batch, hạn chế log và rollout, không xóa WAL đang cần. |
| Core, web và PG | A/C xem p95/p99, số request, lỗi, checkout, lock, query, event-loop lag và replication/archive. B đo SSR TTFB, amplification, Vitals. Nếu lỗi ≥0,5% hoặc trễ vượt mục tiêu trong 5 phút đủ mẫu thì so digest, giảm tải phụ và dừng rollout. |
| Redis, worker và realtime | C xem RAM, maxclients, rejected writes, eviction, AOF, lag, lease, tuổi hàng, ACK trễ, kết nối, reconnect, overflow, thời gian đến tab. Báo ngay nếu eviction ở lớp bảo vệ, không heartbeat 120 s, failed >0 hoặc stream bị reset. |
| AI | A/C theo dõi queued, slot, TTFT, deadline, cold start, fallback, circuit, tool bị chặn, token, dự trữ/unknown và phí. Khi chạm 80% báo chủ ngân sách. Nếu không đối soát được thì dừng route. |
| DR và an ninh | C cảnh báo ngoài VPS khi mất heartbeat máy, WAL trễ ≥2 phút, backup/restore check lỗi, sắp hết hạn chứng thư hoặc thay đổi RBAC/secret ngoài lịch. Sự cố dữ liệu chuyển runbook §12 ngay. |

Chỉ gắn nhãn hữu hạn như service, route template, method, status class, queue, kết quả và nhóm route AI. Giới hạn số series từng job, bỏ nhãn path thô, tenant, user, event, run và prompt. Truy ID qua log đã lọc và span, truyền trace context qua HTTP, outbox và Celery. Kiểm trường hợp telemetry mất kết nối, disk gần đầy và thông báo cảnh báo thử tới kênh được duyệt. Một cảnh báo chỉ nằm trên VPS sẽ không báo được khi mất VPS.

<a id="dr"></a>

## 12. Phục hồi sau mất toàn bộ VPS

**Chủ dự án chốt RPO ≤5 phút và RTO ≤120 phút. Chưa diễn tập.** Tính RPO từ thời điểm sự cố về giao dịch mới nhất khôi phục nhất quán được ở kho ngoài máy, RTO từ sự cố đến khi người dùng truy cập được dịch vụ chính đã qua kiểm tra. Đề xuất phạm vi tối thiểu gồm đăng nhập, Catalog và nội dung an toàn, ba web, quyền gỡ khẩn và đường ghi Core đã đối soát. Báo riêng thời điểm SSE, AI và batch hoạt động lại. Không tính trang maintenance là phục hồi thành công. Owner xác nhận danh mục dịch vụ và quyền mở lại.

### 12.1 Bộ phục hồi độc lập với VPS

- [backup-postgres.sh](../../infra/scripts/backup-postgres.sh) tạo dump logic và [restore-postgres.sh](../../infra/scripts/restore-postgres.sh) có thể ghi đè DB hiện tại. §1 chỉ kiểm chứng phục hồi logic vào DB mới, `archive_mode=off`. [PITR PostgreSQL 17](https://www.postgresql.org/docs/17/continuous-archiving.html) cần **physical base backup + chuỗi WAL liên tục**. Không ghép WAL vào dump. Đề xuất base backup hằng ngày, lưu WAL cả timeline đến bản base cũ nhất còn giữ. Dùng mã hóa trước khi chuyển, kiểm checksum và xác nhận ghi bền vững offsite trước ACK archive.
- Dùng archive liên tục, thử `archive_timeout=60s` khi ít giao dịch, đo tuổi commit marker ghi mỗi phút đã có thể phát lại từ offsite, không dựa vào mtime file. RPO còn phụ thuộc upload, thứ tự segment, checkpoint và lỗi truyền. Cảnh báo trễ 2 phút, ở 4 phút chặn thêm lệnh ghi chịu rủi ro, lưu incident và đối soát. Chặn ghi không bảo đảm cứu được WAL còn trên máy. Nếu không đạt 5 phút trong thử nghiệm mất đường truyền, cần chủ dự án duyệt đích ghi ngoài có xác nhận đồng bộ hoặc đổi điều kiện vận hành trước launch.
- [K3s SQLite](https://docs.k3s.io/datastore/backup-restore) cần bản sao nhất quán thư mục datastore và **đúng server token**. Lưu config, version K3s, CA, cấu hình mã hóa và lịch sử rotation, manifest digest, Helm values không chứa secret, RBAC, DNS/TLS, mapping PVC và thủ tục phục hồi. Chụp trước/sau thay đổi, kiểm đồng bộ offsite trước công nhận cấu hình mới. Không dựa vào SQLite để phục hồi nội dung PVC. Nếu sau này chuyển embedded etcd, thay quy trình bằng snapshot/restore đã thử cho datastore đó.
- Kho offsite thuộc miền lỗi và tài khoản quản trị độc lập, tài khoản ghi backup không được xóa lịch sử. Khóa giải mã, token cluster và quyền khôi phục được ký gửi tách biệt, cần người được ủy quyền, có bản sao ngoài VPS và kiểm tra truy cập khẩn cấp. Đề xuất giữ ít nhất 7 base hằng ngày kèm WAL liên tục, versioning chống ghi đè, điều chỉnh theo Q7, dung lượng, chi phí và nghĩa vụ xóa dữ liệu. Media phải có bản ngoài máy đã kiểm digest trước công bố. Không khôi phục session, cache, nonce hoặc hàng Celery cũ làm nguồn chuẩn.
- Xác minh manifest bằng [pg_verifybackup](https://www.postgresql.org/docs/17/app-pgverifybackup.html), kiểm khoảng trống WAL, restore cô lập định kỳ và sau đổi khóa hoặc version. Đo băng thông thực tế, thời gian giải mã và replay. Ví dụ 100 GiB cần tối thiểu 42,7 MiB/s hữu dụng nếu chỉ có 40 phút để tải, chưa tính ghi đĩa và WAL. Nếu không vừa cửa sổ, phải giảm khối lượng phục hồi hoặc nâng tốc độ trước launch.

### 12.2 Diễn tập mất máy, mốc thời gian đề xuất

| Phút từ sự cố | Chủ trì | Trình tự và điều kiện tiến |
|---|---|---|
| 0–10 | C và owner | Phát hiện từ bên ngoài, công bố incident, cô lập máy cũ, khóa writer và thu hồi credential nghi lộ. Ghi mốc sự cố, commit/LSN an toàn, timeline, dữ liệu thiếu và quyết định khôi phục. |
| 10–30 | C | Cấp lại máy sạch cùng kiến trúc, cấu hình firewall, phiên bản K3s, kho khóa và DNS. Dựng cluster sạch từ manifest hoặc phục hồi datastore phù hợp, giữ workloads ghi/worker ở 0, cô lập egress. Không cho máy cũ và mới cùng nhận ghi. |
| 30–75 | C và A | Dựng PV mới, kiểm backup, giải mã, phục hồi đúng PG major và replay WAL tới mốc an toàn. Kiểm timeline, head, ACL, quyền, media, manifest và hash. Mất máy dùng điểm nhất quán mới nhất. Lỗi logic dùng mốc trước lỗi và ghi riêng phần cần bù. |
| 75–100 | A, B, C | Đối chiếu receipt, audit, owner, phiên bản, lệnh gỡ và quyền nguồn với chứng cứ độc lập. Thiếu commit hoặc không chứng minh được quyền thì giữ vùng đó ẩn/503. Không tái hiện nội dung từ bản trước thu hồi. Tăng restore_epoch, bỏ cache và phiên, xoay khóa nonce, reset stream và resync. Đối soát tác động ngoài, khoản giữ AI và dispatch trước khi replay có khóa chống lặp. |
| 100–120 | Owner, C | Kiểm đăng nhập và quyền âm, gỡ khẩn, hai tab, SEO, lỗi, primary và archive mới. Chuyển traffic có canary, kiểm từ ngoài cả TTL DNS. Chỉ mở từng writer đã xác minh. Ghi thời điểm phục hồi thực, RPO/RTO, dữ liệu chưa đối soát, lỗi và hành động sau sự cố. |

**Hai yêu cầu khác nhau.** RPO 5 phút cho phép có khoảng trống. A M3 đòi bảo toàn commit đã xác nhận khi chuyển DB. Với migration có kế hoạch phải đóng ghi, chờ archive tới LSN cuối và khớp toàn bộ receipt trước switch. Khi mất máy bất ngờ không thể suy ra RPO 0 từ archive bất đồng bộ. Muốn biết chắc lệnh gỡ hoặc lệnh chi trong khoảng trống cần bằng chứng độc lập được ghi bền vững trước xác nhận. Khi thiếu, chặn tái công bố và chi tiền cho tới khi xác minh. Nếu vì thế quá 120 phút thì báo trượt RTO. Chưa có nơi giữ backup, khóa, SLA cấp máy và kết quả diễn tập thì **chặn phát hành production**.

<a id="handoff"></a>

## 13. Quyết định còn mở, lộ trình và tiêu chí bàn giao

### Đề xuất ADR cho người có thẩm quyền

| Quyết định | Phương án C đề nghị | Điều kiện và ảnh hưởng |
|---|---|---|
| Thay phạm vi kiến trúc trong ADR 0003 và bộ quy tắc cũ | Local Compose, production K3s một VPS, miền theo §8, ba web và một bề mặt API. | Owner đồng bộ quy tắc và phân công release trước triển khai. Không cài thêm nền tảng để giả lập HA. |
| Sửa cách giao sự kiện và cache, SC-01/02 | Outbox ACK XADD, purge độc lập, fetch SSE, no-store mặc định. | A xác định contract, B xác nhận Admin và client cũ, C đo E1/E2/P1. Không bật cache versioned nếu chưa chứng minh thu hồi. |
| Bổ sung ADR 0004, AI.md và SC-03 | Shared AI Gateway, API-first, fallback GPU có điều kiện và mặc định tắt. Nguồn chung, RAG chỉ sau đánh giá nhu cầu. | A chốt ACL/ledger/artifact, B chốt UI, C kiểm model, chi phí, vùng dữ liệu, hủy và chất lượng, owner duyệt trước gọi thật. |
| SC-04 và Q14/Q16 | Cấu hình 8/32 chỉ cho tính mẫu, RPO 5 phút, RTO 2 giờ là mục tiêu. | Chờ máy thật, giá, băng thông, quyền kho offsite, recovery drill, benchmark và quyết định cửa sổ rollback. |

### Thứ tự phụ thuộc và merge đề xuất

1. **W0.** C xác nhận hợp đồng A0 tại `b6788109e67249cdefa726e2f64bb9f2112a5c0b`; B đã xác nhận A0 và C0 tại `acbe2b58e9cde41f9eadc4164663eba2e03a6aa5`. Đề xuất owner merge A0 trước; sau đó B0/C0 đồng bộ `main` và chạy lại CI trước khi owner xét merge. A giữ nguồn hợp đồng; B/C chỉ triển khai consumer từ baseline đã merge. B1a còn phụ thuộc ADR-09, ADR-02/Q2, ADR-01 và Q4. Chưa chuyển sang wave mới trong #15.
2. **W1 · deployment MVP.** A1a merge migration, schema OpenAPI/event/fixture, Core và port trước code phụ thuộc. C1a có thể chuẩn bị hạ tầng độc lập song song B1a. C1a triển khai theo các issue nhỏ gồm K3s/Helm và network, sau đó worker relay/purge, Redis, Ingress và CI. A1b wiring/Realtime sau port, B1b sau client đã duyệt. Không import module chưa merge. C giữ test nền tảng riêng, A test nghiệp vụ, B E2E. Q4/Q9 khóa seed và dữ liệu thật. Chỉ mở writer sau kiểm tra đầu cuối.
3. **W1 · hardening trước production.** C1b phối hợp A/B trên một SHA sau tích hợp. M1–M3, R1–R3, V1, S1–S2, E1–E2, P1 trên PG/Redis thật, hai replica Next, hai Realtime, nhiều tab, bốn tình huống leader, 20/21 tag, PITR và đổi epoch. Nộp trace proxy, tiêu thụ tài nguyên, log pod restart/drain, rollback N/N−1, diễn tập mất máy và scan. Thiếu bằng chứng thì không mở production.
4. **W2 → W3.** A2 cung cấp job persistence, consent và service công cụ. C2 kiểm queue, lease, cancel, tool xác định. B2 tiêu thụ qua client chung. Sau A3 chốt run/message/ledger/approval, C3a kiểm API và Bizzy, C3b graph SEO và B3 Workspace theo fixture. Bật sau live eval đã duyệt. Fallback GPU là cổng độc lập, không cản vận hành Catalog.
5. **W4 và scale-up.** Chỉ thêm integration đã duyệt, dữ liệu BI thật, mở cache/BFF hoặc KEDA khi có profile. Nếu 8/32 không đạt, báo mức cuối đã đo, tối ưu nút nghẽn rồi thử lại. Nếu giới hạn do máy hoặc mục tiêu phục hồi, trình owner quyết định tăng tài nguyên hoặc tách hạ tầng. Không tự cấp phát.

Mỗi bước có issue và nhánh mới sau gate, một writer cho manifest/lock. C sở hữu hạ tầng, worker, adapter, orchestration, observability, CI/CD và test nền tảng. A sở hữu schema, API, migration, job, registry hợp đồng và nghiệp vụ. B sở hữu các app, handler Next, WebMCP và UI. Chủ dự án quyết định thời điểm mở PR, freeze và merge.

### Owner Decisions và xác nhận hợp đồng W0

| Quyết định | Trạng thái owner | C xác nhận trong phạm vi của mình |
|---|---|---|
| Q1, Q5 | **APPROVED** theo A0 `b678810` | Tách người soạn/người duyệt, cấm tự duyệt/tự publish; W1 giữ một sản phẩm với một link mua hiện hữu. A thực thi quyền và dữ liệu, C kiểm thử âm và bảo vệ runtime. |
| Q10, Q11, Q12 | **APPROVED** theo A0 `b678810` | Thu hồi hiển thị theo `no-store` fail-closed; bật lại cha chỉ hiện con đủ điều kiện; media/hub thu hồi qua origin kiểm quyền. C giữ proxy/cache và kiểm Redis/revalidate lỗi; A sửa visibility ở Core; B kiểm UI và ảnh. |
| Q15 | **APPROVED có điều kiện; điều kiện B/C xác nhận đúng SHA đã đáp ứng** | C đồng ý contract A0 `b6788109e67249cdefa726e2f64bb9f2112a5c0b` sau khi đối chiếu §3, §7, §8 và §10–12 với C0 `c16e3044b0d020c2086a5dda96e1a4e747892db0` và B0 `acbe2b58e9cde41f9eadc4164663eba2e03a6aa5`. OpenAPI 0.3.0/event v1 là **đề xuất W1**, runtime vẫn 0.2.0/Alembic 0001. Chỉ freeze trên baseline A0 đã merge và theo quyết định owner. |

**Contract C ↔ A/B.** C nhận `relay_once(limit=10)` với wake-up sau commit, poll dự phòng 100–250 ms, ACK sau XADD, `revalidate_once` và `cache_revalidations` độc lập; lease/fencing và lần chết thứ 10 chuyển failed, không retry tự động lần 11. B dùng `fetch()` SSE đọc `: ping`, giữ `Last-Event-ID`, trần backoff mạng 30 s và xử lý `Retry-After`; C giữ proxy không buffer/nén và đường lỗi 429/503. `catalog_epoch` là token opaque của Core, shared cache tắt mặc định. AI giữ 8 event, `execution_status`/`retry_after_ms` chỉ là đề xuất snapshot trước W3. Những điểm này không đổi schema/API trên nhánh C0; kiểm chứng E1/E2, failover và tải vẫn **NOT RUN**.

**Merge readiness.** PR C0 chỉ chứa báo cáo này, không sửa file A/B, runtime, migration, lockfile hay CI. Base `363cb9c6d1a7ddff37a0bb680798598ae31e5170`; không có xung đột với `origin/main` tại thời điểm precheck. Đủ điều kiện mở Draft PR để owner review tài liệu; chưa đủ bằng chứng để xác nhận production hoặc W1 implementation. Sau owner duyệt merge A0, cập nhật nhánh C0 theo `main` mới và kiểm CI lại trước merge C0. Issue #15 chỉ đóng sau merge; C1a cần issue và branch mới từ `main`.

### Báo cáo ngắn cho owner

- **Thay đổi** · Cập nhật một tài liệu, gồm hai sơ đồ, giới hạn tài nguyên, giao diện A/B, phương án phục hồi, AI và kế hoạch đo.
- **Bằng chứng** · Chỉ §1 là thử nghiệm ứng dụng ở base C0. Kiểm tra đối chiếu tài liệu và phép tính không chứng minh năng lực vận hành.
- **Blockers** · Q4 quyền công bố, Q7 lưu giữ, Q16 quota, cấu hình VPS, đích offsite, khóa phục hồi, chi phí, benchmark, kiểm thử lỗi, bằng chứng rollback và phê duyệt tuyến AI. Q15 đã được B/C xác nhận đúng SHA; W1 vẫn chờ baseline A0 merge.
- **Quyết định** · Một VPS, K3s, microservices, API-first và mục tiêu phục hồi theo owner. Chi tiết triển khai và trần tài nguyên phải kiểm chứng.
- **Merge readiness** · Sẵn sàng mở Draft PR #15 cho owner review. Đề xuất merge A0 trước, đồng bộ B0/C0 theo `main`, chạy lại CI rồi xin owner duyệt merge. Không tự merge, không tuyên bố đạt capacity hay kiểm thử W1, và không chuyển C1 trên nhánh W0.
