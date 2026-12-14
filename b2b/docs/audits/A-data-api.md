# A0 — Kiểm kê & thiết kế Database, API Contract, Event Contract (W0)

| | |
|---|---|
| Issue | [#13](https://github.com/Dang123-ui/B2B_B2C/issues/13) · Agent A (Data/API/backend) · Wave W0 |
| Base SHA | `363cb9c6d1a7ddff37a0bb680798598ae31e5170` (main sau PR #18) |
| Trạng thái | **W0 CLOSURE · READY FOR OWNER REVIEW**. Owner đã duyệt Q1/Q5/Q10/Q11/Q12 và duyệt Q15 có điều kiện; B/C đã xác nhận contract tại SHA `b6788109e67249cdefa726e2f64bb9f2112a5c0b`. Runtime W1 chưa triển khai. |
| Migration head hiện tại | `0001` (một head duy nhất) |
| Contract đề xuất | API `0.3.0` (bổ sung, không phá vỡ `0.2.0`) · Event `schema_version: 1` |
| Phạm vi file | Chỉ cập nhật tài liệu này. Không sửa code backend, migration, `apps/**`, `packages/**`, Docker/CI. |

## Kết luận vòng thiết kế

**READY FOR OWNER REVIEW; CHƯA ĐƯỢC PHÉP MERGE.** Kiểm kê `0001` ở §2, quyền sở hữu dịch vụ §3.1–2, thiết kế Core W1 §4–8.10, contract dự kiến các wave sau §8.11–14, quyết định và thứ tự merge §9–11, kiểm chứng và ngân sách tải §12. Giữ 30 operation và 11 tool. Chỉ người được ủy quyền phát hành. W0 chưa áp dụng DDL, bật dịch vụ hay benchmark.

## 1. Phương pháp và nguồn

- Đọc: `CLAUDE.md`, `b2b/CLAUDE.md`, `b2b/AGENT_RULES.md`, `b2b/docs/coordination/*`, `b2b/docs/tasks/AGENT-A.md`, toàn bộ `b2b/docs/architecture/*` liên quan (DATABASE, CONTRACTS, BACKEND, SECURITY, INTEGRATIONS, PRODUCT_SCOPE, auth-and-routing, webmcp-tools, html-mapping, post-task-4-gap-analysis, ai-seo-growth-boundaries), ADR 0003/0004; toàn bộ `b2b/backend/app/**`, `alembic/**`, `tests/**`; `packages/api-client/src/index.ts`; `apps/web-b2b/src/lib/webmcp/tools.ts` (chỉ đọc).
- Dữ liệu: **chỉ dữ liệu local an toàn** — DB dev trên máy (chỉ chạy `SELECT`/`EXPLAIN`, không ghi), một PostgreSQL 17 tạm thời dựng riêng rồi xóa, và file seed `backend/app/seed/reference_data.json`. Không truy cập production.
- Issue liên quan còn mở: #14 (Agent B — B0), #15 (Agent C — C0). Không có PR đang mở tại thời điểm kiểm kê.

## 2. Kiểm kê hiện trạng

### 2.1 Runtime

| Thành phần | Thực tế (đã kiểm) | Ghi chú cho thiết kế |
|---|---|---|
| PostgreSQL | 17.12 (Alpine), extension duy nhất `plpgsql` | Chưa có `pg_trgm`, `pgvector`; không cần cho W1 |
| ORM/driver | SQLAlchemy 2.1.9 **đồng bộ (sync)** + psycopg 3.3.9; `create_engine`, `Session` mỗi request | Giữ ORM sync cho transaction, async I/O theo workload §8.10 |
| Migration | Alembic 1.20.1, `env.py` chỉ chạy online, `target_metadata = Base.metadata` | `alembic check` sạch: model khớp migration |
| API | FastAPI 0.165.1, OpenAPI 3.1, `version 0.2.0`, prefix `/api/v1` | Lỗi dạng `{"detail": ...}` |
| Redis | redis-py 8.2.0, client sync `socket_timeout=2` | Dùng cho phiên + broker Celery + heartbeat. SSE cần client riêng (timeout dài, `redis.asyncio`) |
| Worker | Celery 5.7, task `ping`, `heartbeat` (Beat 30 s) | Chưa có job nghiệp vụ |
| NGINX | `location /api/ { proxy_pass http://api; }`, **không** `proxy_cache`, buffering mặc định (bật) | SSE cần `proxy_buffering off` cho route sự kiện (việc của C) |
| Web B2B cache | `PUBLIC_CACHE = { cache: "force-cache", next: { revalidate: 300 } }`, chưa dùng tag | Làm mới theo tag là việc của B ở W1 |
| Test | pytest dùng **SQLite in-memory** + fakeredis; CI chạy migration trên PostgreSQL | Tính năng chỉ có ở PG (`SKIP LOCKED`, JSONB) cần job test trên PG (phối hợp C) |

### 2.2 Schema thực tế (`0001`)

| Bảng | Khóa chính | FK | Index/Unique ngoài PK | Số dòng local | Module sở hữu |
|---|---|---|---|---|---|
| `users` | `id` uuid | — | `ix_users_email` UQ, `ix_users_role`, `ix_users_status` | 7 | users |
| `organizations` | `id` uuid | — | `ix_organizations_business_type`, `ix_organizations_status` | 3 | organizations |
| `memberships` | `id` uuid | `user_id`→users CASCADE, `organization_id`→organizations CASCADE | UQ(`user_id`,`organization_id`), 2 index FK | 3 | organizations |
| `companies` | `code` varchar(10) | — | — | 2 | catalog |
| `categories` | `slug` varchar(60) | — | — | 13 | catalog |
| `products` | `code` varchar(20) | `company_code`→companies, `category_slug`→categories (NO ACTION) | `ix_products_slug` UQ, `ix_products_brand`, `ix_products_category_slug`, `ix_products_company_code` | 130 | catalog |
| `recipes` | `slug` varchar(120) | — | — | 16 | content |
| `articles` | `slug` varchar(120) | — (hub_slug **không có FK**) | `ix_articles_hub_slug` | 9 | content |
| `knowledge_hubs` | `slug` varchar(60) | — | — | 3 | content |
| `ecatalogues` | `slug` varchar(60) | — | — | 4 | content |
| `solutions` | `segment` varchar(40) | — | — | 9 | content |
| `alembic_version` | `version_num` | — | — | 1 (`0001`) | — |

Không có CHECK constraint nào; giá trị `role`, `status`, `business_type` chỉ được kiểm trong code. Quan hệ sản phẩm ↔ công thức/bài viết/eCatalogue lưu dạng **mảng JSON** (không có FK).

### 2.3 Chất lượng dữ liệu (local, chỉ đọc)

| Kiểm tra | Kết quả |
|---|---|
| GTIN | 129/130 có GTIN; **0** sai checksum; độ dài 13 (95), 12 (28), 8 (6); **0** trùng; 1 sản phẩm thiếu GTIN |
| Tên sản phẩm trùng | 0 |
| Sản phẩm theo công ty | PKG 68 (67 có link `phatkiengia.com`), DT 62 (**46 link `dongthangco.com` bị ẩn** do `COMMERCE_HOSTS=["phatkiengia.com"]`, 16 không có link) |
| Thương hiệu / xuất xứ | 21 thương hiệu (chuẩn hóa chữ hoa/thường không giảm), 8 xuất xứ |
| Mồ côi (JSON → bảng) | `articles.hub_slug`, `articles.product_slugs`, `articles.recipe_slugs`, `recipes.ingredients[].product_code`, `products.ecatalogues`: **0** mồ côi |
| `solutions.segment` | 9/9 trùng mã 9 loại hình khách hàng trong `business_types.py` (2 loại `nha-may`, `chuyen-gia-khu-vuc` không có trang giải pháp — đúng thiết kế) |
| Tài khoản | business không có membership: 0; user nhiều membership: 0 |
| Giá trong dữ liệu | Không có cột/trường giá. Có 2 câu chữ marketing nhắc giá: "Giá sỉ theo bậc…" (challenge của một trang giải pháp) và "price variance" — xem câu hỏi Q2 |
| Kích thước | Bảng lớn nhất `products` 192 kB |

### 2.4 API thực tế (`/api/v1/openapi.json`, 30 operation)

| Nhóm | Endpoint | Quyền | Ghi chú |
|---|---|---|---|
| Health | `GET /health/live`, `GET /health/ready` | công khai | ready trả 503 khi DB/Redis lỗi |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | công khai / đăng nhập | cookie `fudii_session` |
| Doanh nghiệp | `GET /business-types`, `GET /portal` | công khai / `portal:access` | portal tự lấy org của người đăng nhập |
| Catalog | `GET /catalog/products` (q, category, brand, origin, ecatalogue, limit ≤100, offset), `/catalog/products/{slug}`, `/catalog/categories`, `/catalog/categories/{slug}`, `/catalog/brands`, `/catalog/companies`, `/catalog/index-entries` | công khai | **không có trường giá** (quét schema OpenAPI: 0 thuộc tính `*price*`/`*cost*`) |
| Content | `GET /content/recipes[?product]`, `/content/recipes/{slug}`, `/content/articles[?hub]`, `/content/articles/{slug}`, `/content/hubs`, `/content/ecatalogues[/{slug}]`, `/content/solutions[/{segment}]`, `/content/search?q`, `/content/index-entries` | công khai | chỉ dòng `published = true`; `knowledge_hubs` không có cờ published |
| Quản trị | `GET /admin/accounts`, `POST /admin/accounts/{user_id}/approve`, `/reject`, `GET /admin/integrations` | `accounts:manage` / `admin:access` | chưa có audit log |

operationId đang là tên tự sinh của FastAPI (ví dụ `get_product_api_v1_catalog_products__slug__get`); `@fudii/api-client` viết tay, không sinh từ OpenAPI. **Giữ nguyên**: đổi operationId không có lợi cho consumer hiện tại.

**11 tool WebMCP → API mà tool phụ thuộc** (phải giữ nguyên):

| Tool | API |
|---|---|
| `search_products` | `GET /catalog/products` |
| `list_categories` | `GET /catalog/categories` |
| `get_product_details`, `compare_products`, `get_purchase_link` | `GET /catalog/products/{slug}` |
| `get_business_solution` | `GET /content/solutions/{segment}` |
| `search_knowledge` | `GET /content/search` |
| `get_recipe` | `GET /content/recipes/{slug}` |
| `get_business_contact` | `GET /catalog/companies` |
| `calculate_food_cost`, `calculate_drink_cost` | không gọi backend — tính ở `apps/web-b2b/src/lib/food-cost.ts`, giá do người dùng nhập |

### 2.5 Module, xác thực, phân quyền

- Module: `auth` (router + `current_user`, `require_permission`), `users` (model, `roles.py`, service tạo tài khoản/đổi trạng thái), `organizations` (model, 11 loại hình trong code, `/portal`), `catalog`, `content`; ngoài module: `integrations/registry.py` (chỉ kiểm biến môi trường), `worker/`, `seed/`.
- Role là **một cột chuỗi** trên `users` (`admin`, `staff`, `business`, `kol`, `koc`, `ctv`); permission là bảng ánh xạ trong code: `admin:access`, `accounts:manage`, `content:manage`, `portal:access`, `creator:access`. `content:manage` (admin, staff) hiện **chưa được endpoint nào dùng**.
- Phiên: Redis lưu SHA-256 của token, TTL 12 h, quyền đọc lại từ DB mỗi request. CSRF kiểm `x-fudii-csrf: 1` cho phương thức ghi dưới /api/ và kiểm Origin nếu có.
- Phạm vi dữ liệu doanh nghiệp: `primary_organization(user)` — không nhận `organization_id` từ client.

### 2.6 Cache, job, sự kiện

- Backend **không** cache đọc công khai. Web B2B cache fetch 300 s (ISR). NGINX không cache.
- **Không có** outbox, event, SSE, bảng job, idempotency key, audit log.
- Celery chỉ có `ping`/`heartbeat`; kết quả task trong Redis 1 h.

### 2.7 Kiểm thử hiện có (37 test, đều PASS — mục 12)

`test_auth.py` (đăng ký/duyệt/đăng nhập, timing, cookie, khóa tài khoản, CSRF), `test_permissions.py` (ma trận 6 role, cô lập doanh nghiệp, ẩn danh, 11 loại hình, Celery ping), `test_catalog_content.py` (tìm không dấu, lọc/phân trang, **không giá + link mua an toàn**, 404, recipe ↔ product, index-entries, seed idempotent), `test_config.py` (an toàn cấu hình production).
Bộ pytest chưa có snapshot OpenAPI, chưa phủ hết trường hợp unpublished hay chạy trên PG. Kiểm tra riêng §12.1 dùng PostgreSQL thật.

### 2.8 Nợ kỹ thuật đã thấy (không sửa ở W0)

| Vị trí | Hiện trạng | Ảnh hưởng | Đề xuất |
|---|---|---|---|
| `catalog/router.py::search_products` | tải mọi sản phẩm khớp rồi lọc eCatalogue + phân trang trong Python (đã có comment `shortcut:`) | O(n) mỗi request; ổn với 130 dòng (EXPLAIN: Seq Scan, 13 buffer) | Đưa vào SQL ngay khi chuyển quan hệ W1 (§8.10) |
| `catalog/router.py::_category_out` | đếm sản phẩm từng danh mục (N+1: 14 truy vấn cho 13 danh mục) | nhỏ | Gộp `GROUP BY` khi chạm file ở A1 |
| `search_text LIKE '%x%'` | Seq Scan | ổn ở quy mô hiện tại | `pg_trgm` chỉ khi có số đo |
| `PublishableMixin.published` | mặc định ORM `True` | đường ghi nào quên đặt cờ sẽ công khai ngay | W1 đặt false ở ORM và DB, chỉ đường phát hành được phép bật |
| `seed/loader.py::_upsert` | ghi đè trực tiếp bản công khai, không tăng version, không phát sự kiện | chạy seed sau khi admin đã sửa sẽ **ghi đè** nội dung đã duyệt | A1: seed bỏ qua khóa đã tồn tại ở 6 bảng có `version` (xem Q9) |
| `recipes.ingredients[].product_slug` | slug sản phẩm chép vào JSON lúc seed | đổi slug sản phẩm → link công thức cũ | W1: slug **không đổi sau lần xuất bản đầu** |
| Duyệt/từ chối tài khoản | không có audit | khó truy vết | Có thể dùng `audit_logs` W1 (đụng module users — rủi ro cao, tách riêng) |

## 3. Quyết định kiến trúc đề xuất

KEEP giữ quy ước, EXTEND thêm khả năng, NEW cần cấu trúc mới, DEFER chỉ mở khi có điều kiện bên dưới, TBD cần phê duyệt. Mọi thay đổi từ W1 là đề xuất. Q tham chiếu §9.

| Miền / thực tế | Kết luận và lý do | Điều kiện thay đổi |
|---|---|---|
| users, role, permission, phiên Redis | KEEP UUID, email UQ và 6 vai trò. EXTEND `content:publish` trong code, giới hạn §8.9 | Q1. DEFER bảng quyền động và verification đến khi có ủy quyền riêng hoặc provider được duyệt |
| organizations, memberships | KEEP N:M qua UQ(user, org), không đồng nhất với nhà cung cấp. `primary_organization` lấy membership đầu tiên, `set_account_status` đổi cả org đó | TBD Q8/Q13 trước đa tổ chức. W2 tách trạng thái, tenant FK, không suy quyền owner từ thứ tự |
| business_types, profiles, locations | KEEP 11 mã trong code, 9 segment giải pháp. EXTEND kiểm giá trị, không chuyển nhãn thành ID ngầm | DEFER bảng profile/location đến khi có nhiều cơ sở hoặc nghiệp vụ sở hữu dữ liệu riêng |
| companies, products, categories | KEEP mã và FK. Một `code` là một quy cách bán (SKU) của một công ty, một danh mục chính. EXTEND kiểm hiển thị, GTIN, version | Q3/Q5. DEFER danh mục cây/đa danh mục tới khi có điều hướng thật. Không gộp theo tên/GTIN |
| brands, media/assets/documents | KEEP nhãn brand và đường dẫn được duyệt. DEFER bảng riêng | Tách khi có chủ thể thương hiệu, upload, quyền tài sản hoặc cần thu hồi độc lập |
| articles, recipes, ecatalogues, solutions | EXTEND sáu loại gồm cả product/category. KEEP JSON cho body, steps, text và cấu hình có schema | NEW quan hệ có FK §5.3. `ecatalogues` là collection, không suy phân khúc người dùng từ membership catalogue |
| knowledge_hubs | KEEP bảng hub. NEW chủ đề và phân loại bài có FK, sinh danh sách bài từ quan hệ | W1 hub/topic chỉ đọc, chưa có biên tập độc lập. Q12 nếu cần nhiều chủ đề |
| Revision, review, publication, restore | NEW sổ định danh, snapshot đầy đủ, một quyết định/revision, lịch sử phát hành, khóa lặp, audit, outbox | §5–7. DEFER bảng nhiều vòng duyệt đến khi có nhiều quyết định cho cùng snapshot |
| Trang tĩnh, navigation, redirect, sources | KEEP trang Next và `source_note` được duyệt. DEFER CMS, bảng dẫn nguồn và redirect | Khi cần nhiều nguồn, đổi URL hoặc biên tập trang. W1 không tái sử dụng khóa/slug |
| Job, inbox, cache | KEEP Celery, NEW outbox W1. Job bền vững ở miền có tác vụ thật, inbox cho consumer có side effect | Cache dùng chung chỉ sau gate an toàn và tải §8.10, không cache quyết định quyền |
| Giá / ranking / analytics | BLOCKED giá riêng và dữ liệu bán chưa có quyền. Không trả giá sỉ, không checkout, không tự dựng thứ hạng | Chỉ xét dữ liệu nội bộ có quyền và nguồn thật. DEFER analytics đến W4 có consent |
| RFQ, lead, consent, plans, partner, outbound clicks | DEFER W2+ theo Q6/Q7/Q13. Tính chi phí hiện ở browser | Khi lưu kế hoạch cần đơn vị, decimal, phiên bản công thức và consent theo mục đích |
| AI, messages, SEO/GEO, distribution | DEFER W3. API trước, dự phòng Serverless GPU qua Gateway C, không mặc định RAG. Chưa có runtime này trong kiểm kê | C xác nhận provider, ngân sách, phạm vi dữ liệu, đánh giá và phê duyệt của người thật |
| integrations, mappings, webhook, sync, order refs | KEEP registry kiểm cấu hình. DEFER adapter và bảng W4 | Cần quyền từng shop, mapping và xác nhận field ownership. Không tiếp nhận đơn qua API FUDII |

**Bằng chứng bổ sung.** Đếm trực tiếp `app/seed/reference_data.json` trên nhánh #13 cho 464 liên kết catalogue (116 × 4), 98 nguyên liệu (43 có mã), 38 nhãn phân khúc, 27 liên kết bài–sản phẩm, 18 bài–công thức. Ba hub, sáu topic, chín tham chiếu bài khớp cả hai chiều, không lặp bài. Có 9 khối `tip`. Đây là mốc kiểm tra seed, không dùng làm số đếm bắt buộc cho DB khác.

**Ánh xạ route kit.** KEEP toàn bộ §2.4, gồm cả hai `index-entries`, pagination offset, `purchase_url` và công cụ tính giá đầu vào. EXTEND sáu DTO §8.2. NEW Admin dùng chung theo loại và SSE §8.3 thay cho router quản trị sản phẩm riêng. `collections` dùng ecatalogues. DEFER pages, jobs, private stream, nhà cung cấp nhiều link, lưu phép tính, RFQ/leads/plans, AI/SEO và đồng bộ ngoài theo bảng trên.

### 3.1 Backend Architecture & Service Ownership

**Đích đã chốt cho A0-FINAL.** Microservices theo miền, FastAPI hybrid sync/async, PostgreSQL, Redis, Celery, sự kiện sau commit. Ba web tiếp tục một bề mặt `/api/v1`. K3s trên một VPS do C vận hành, AI ưu tiên API và có đường dự phòng Serverless GPU. Đây là thay đổi so với modular monolith ở `AGENT_RULES.md` §2 và `b2b/CLAUDE.md` §Kiến trúc. Chủ dự án đồng bộ ADR/quy tắc trước rollout. §2 mô tả mã hiện có. Một VPS là một miền sự cố chung, nhiều process không bảo đảm sống sót khi mất máy.

| Miền, thời điểm mở | Dữ liệu và lệnh do dịch vụ sở hữu | Giao tiếp và cô lập sự cố |
|---|---|---|
| Core Catalog & Publishing, W1 | catalog, CMS, hub, snapshot, policy đọc, provenance, publication, audit, receipt, outbox, API §8. Identity/Org là module có giao diện riêng trong Core giai đoạn này vì khóa actor và các FK §5 | Một DB transaction cho duyệt/phát hành. Không RPC vào AI, search, web, Redis hay hàng đợi trong transaction. Đọc công khai vẫn chạy khi dịch vụ phụ mất |
| Realtime, W1 | Kết nối, cursor, buffer tạm theo process. Không sở hữu bản sao nội dung | Đọc public stream và xác minh lô với Core. Core relay là tiến trình riêng thuộc Core, chỉ nó được claim outbox. Realtime chết thì HTTP vẫn đọc được |
| Customer/Planning, khi W2 được duyệt | RFQ, consent, lead, plan/version, input calculator riêng theo tenant | Tham chiếu SKU bằng ID ngoài, kiểm khả dụng qua Core tại lúc dùng. Không giữ transaction khi xác minh. Tự xử lý trạng thái chờ nếu dependency lỗi |
| AI Workspace, W3 | hội thoại, message, run, task, artifact, phê duyệt đề xuất, usage. SEO dùng chung runtime, queue riêng | Gọi AI Gateway của C, tool theo quyền. Có thể tắt mà Catalog và Admin vẫn hoạt động. Chỉ Core sở hữu bản nháp CMS |
| Tool/MCP, khi có consumer | registry version trong code, adapter stateless, không tạo DB danh mục thứ hai | Gọi application service của miền, không nối DB. Có thể đặt adapter cùng tiến trình miền trước khi cần cô lập tải |
| Integration, W4 sau khi duyệt từng shop | kết nối, mapping, dedup webhook, staging và checkpoint | Adapter của C, logic đối soát của A. Gửi đề xuất tới Core, không ghi products. Chậm hoặc bị giới hạn không chặn Core |

- Một PostgreSQL ban đầu, schema/role/migration riêng theo chủ dữ liệu. Bảng hiện tại thuộc Core. Tên trong §5 là cục bộ. Chỉ FK/join/transaction bên trong cùng dịch vụ. Miền khác lưu ID bất biến, version và nguồn, không quyền sửa hoặc đọc SQL chéo. Tách Identity khi có contract thu hồi và thay thế khóa/FK actor đã kiểm chứng, không chia từng router thành một service. Giữ Alembic một head cho Core, không dùng DB chung để đồng bộ release.
- Ba web gọi API Gateway của C qua shared client. Gateway chuyển request tới owner, không cho browser truy cập service nội bộ. SSR và tool dùng cùng logic nghiệp vụ. Không gọi vòng A → B → A. View tổng hợp đọc theo lô hoặc projection riêng cập nhật bằng sự kiện. Mất dữ liệu phụ cho phép thiếu phần tùy chọn, dữ liệu nhạy cảm chưa xác minh phải chặn. Thay đổi nhiều miền dùng trạng thái pending → confirmed/rejected, bù trừ ở owner qua command có key, không commit hai DB hay hứa exactly once.
- Tách API version khỏi phiên bản event/tool. Chủ service xuất OpenAPI và fixture, consumer test cả N/N−1 trước switch. Thêm optional trước, chỉ yêu cầu sau cutover. Thay đổi phá vỡ cần phiên bản mới song song, theo dõi consumer cũ và cửa sổ rollback. §8.5 vẫn là **diff W1**. Các cổng dưới đây không tính vào 42 operation.

### 3.2 Cổng nội bộ và quyền dịch vụ (đề xuất cho review)

Mọi đường dẫn sau chỉ ở mạng dịch vụ. C cấp danh tính workload và kênh xác thực hai chiều. Owner kiểm issuer, audience đúng một service, subject, scope, exp, jti và chữ ký bằng khóa được phép. Capability ngắn hạn (đề xuất ≤60 s) ràng buộc service + actor + tenant + session_epoch + purpose. Loại header danh tính do client gửi, không chuyển tiếp cookie, token người dùng hoặc tin tenant trên body. Workload chỉ đọc public không nhận quyền người dùng. Không dùng bearer làm quyền vĩnh viễn của job.

| Owner / operation | Input → output | Giới hạn |
|---|---|---|
| Core `POST /internal/v1/authz/check` | capability + {action,resource_type,resource_id,expected_epoch} → {allowed,actor_id,tenant_id,epoch,expires_at} theo session và membership hiện hành | Chỉ service được cấp scope. Quyền hiệu lực là giao của actor, service, agent và ACL tại owner. Quyết định deny không tiết lộ object |
| Core `POST /internal/v1/catalog/resolve` | {items:[{type,key,version?}],purpose} → {items:[{type,key,version,slug,canonical_url,updated_at,source_ref?}]} chỉ các đích còn hiệu lực | ≤100, bảo toàn thứ tự phần còn thấy, thiếu = không dùng. Không cho nhập URL. Đọc hiện hành kể cả khi số version không đổi |
| Core `POST /internal/v1/events/verify` | {items:[{type,slug,version,action}]} → {decisions:[allow/resync]} cùng vị trí, kiểm điều kiện §8.6 | Chỉ Realtime, ≤100/lần, không có snapshot/PII. Sai số lượng hoặc timeout thì resync |
| Owner job `execute_job(job_id: str)` và Gateway `stream` | §8.11 và §8.14. ID tham chiếu trạng thái bền vững, không truyền prompt hay secret qua broker | Kiểm quyền lại lúc nhận, resume, trước ghi và trước trả dữ liệu riêng |

HTTP JSON đóng, ID UUID trừ khóa tự nhiên §5.3. Truyền trace/request ID và deadline còn lại. Đọc nội bộ tối đa 200 ms hoặc thời gian còn lại nếu ngắn hơn, fan-out song song có semaphore, tối đa một retry lỗi tạm khi còn đủ hạn. Không nhân retry qua các tầng. 401 sai danh tính, 403 thiếu quyền, 404 che object, 409 lệch phiên bản, 422 input, 429 quota, 503 dependency. Lệnh có side effect cần receipt cục bộ và kiểm quyền lại kể cả khi replay. Tenant lấy từ context đã xác minh, predicates áp cho cả list, count, export, cache, queue, stream. Ghi chéo miền chuẩn bị ngoài transaction rồi xác minh lại ngay tại owner khi thực thi. Quyết định yêu cầu thu hồi nguyên tử phải được thực thi ngay trong miền đang giữ quyền đó.

## 4. ERD

### 4.1 Vật lý hiện tại (`0001`)

```mermaid
erDiagram
  users ||--o{ memberships : "user_id CASCADE"
  organizations ||--o{ memberships : "organization_id CASCADE"
  companies ||--o{ products : "company_code"
  categories ||--o{ products : "category_slug"
  knowledge_hubs |o..o{ articles : "hub_slug (khong FK)"
  products }o..o{ recipes : "ingredients[].product_code (JSON)"
  products }o..o{ articles : "product_slugs (JSON)"
  recipes }o..o{ articles : "recipe_slugs (JSON)"
  ecatalogues }o..o{ products : "products.ecatalogues (JSON)"

  users { uuid id PK
    varchar email UK
    varchar role
    varchar status }
  organizations { uuid id PK
    varchar business_type
    varchar status }
  memberships { uuid id PK
    uuid user_id FK
    uuid organization_id FK }
  companies { varchar code PK }
  categories { varchar slug PK }
  products { varchar code PK
    varchar slug UK
    varchar company_code FK
    varchar category_slug FK }
  recipes { varchar slug PK }
  articles { varchar slug PK
    varchar hub_slug }
  knowledge_hubs { varchar slug PK }
  ecatalogues { varchar slug PK }
  solutions { varchar segment PK }
```

`solutions.segment` khớp mã loại hình trong code (`business_types.py`), không phải bảng.

### 4.2 ERD đích W1

```mermaid
erDiagram
  content_items ||--o{ content_revisions : owns
  users |o--o{ content_revisions : authors
  users |o--o{ content_revisions : reviewers
  users |o--o{ publications : actor
  content_revisions |o..o{ content_revisions : restored_from
  publications |o..o{ content_revisions : base_version
  knowledge_hubs |o--o{ articles : hub
  hub_topics |o--o{ articles : topic
  content_items ||--o{ publications : versions
  content_revisions ||--o{ publications : snapshot
  publications ||--o| outbox_events : emits
  outbox_events ||--o| cache_revalidations : invalidates
  users |o--o{ audit_logs : actor
  users ||--o{ command_receipts : retries
  content_items ||--o{ command_receipts : scope
  content_revisions ||--o| revision_products : product
  companies ||--o{ revision_products : supplier
  categories ||--o{ revision_products : category
  revision_products ||--o{ product_ecatalogues : includes
  ecatalogues ||--o{ product_ecatalogues : target
  content_revisions ||--o{ recipe_ingredients : ingredients
  products |o--o{ recipe_ingredients : optional
  content_revisions ||--o{ article_products : includes
  products ||--o{ article_products : target
  content_revisions ||--o{ article_recipes : includes
  recipes ||--o{ article_recipes : target
  knowledge_hubs ||--o{ hub_topics : contains
  knowledge_hubs ||--o{ article_placement : hub
  hub_topics |o--o{ article_placement : topic
  content_revisions ||--o| article_placement : classification
  publications ||..o| products : current_product
  publications ||..o| categories : current_category
  publications ||..o| recipes : current_recipe
  publications ||..o| articles : current_article
  publications ||..o| ecatalogues : current_ecatalogue
  publications ||..o| solutions : current_solution
```

Mỗi lần phát hành thuộc một loại duy nhất. Chỉ lần mới nhất được một bảng đích tham chiếu. Trước lần đầu chỉ có định danh và nháp. Dòng công khai vẫn tồn tại khi bị gỡ. Đường đứt trong hình W1 biểu diễn các liên kết phiên bản có FK theo §5.3, gồm cả nguồn khôi phục và base_version. Snapshot và quan hệ của nó là nguồn nội dung đã duyệt. `publications` là nguồn lịch sử hiển thị. Sáu bảng cũ là bản đọc đồng bộ trong cùng giao dịch. Cache và Redis không quyết định quyền đọc.

### 4.3 Khả năng mở rộng (DEFER, chưa tạo bảng)

- W2: một tổ chức có nhiều yêu cầu, một yêu cầu có nhiều dòng tham chiếu SKU. PK nội bộ UUID, FK con `(organization_id, request_id)` đến UQ cùng cặp, RESTRICT xóa khi còn chứng từ. Consent riêng theo chủ thể, mục đích, phiên bản chính sách, lúc cấp/rút. Khách vãng lai cần quy trình xác minh tách riêng Q6. Kế hoạch có phiên bản bất biến, đầu vào và kết quả riêng tư. Cấm lấy `company_code` làm tenant.
- W3: run thuộc người/tenant, lưu revision_id và data_hash do Core trả khi tạo nháp từ đề xuất, không FK chéo dịch vụ, duyệt qua cùng chính sách. Không thêm đường ghi công khai. Xóa/ẩn PII theo thời hạn Q7 độc lập với lịch sử bài.
- W4 hoặc sớm hơn khi Q5 yêu cầu: nhóm sản phẩm 1:N SKU, SKU N:M công ty qua offer có UQ(company, supplier_sku), FK SKU nội bộ, link và quy cách theo offer. Backfill từng code cũ thành một SKU và một offer, giữ code/slug và FK công thức. Chỉ trả link đơn khi có lựa chọn chính thức, mơ hồ trả null. Không ép GTIN unique trước khi kiểm quy cách.
- Hai kết nối Phát Kiến Gia/Đồng Thắng riêng, UQ(provider, shop), mỗi kết nối thuộc một company. Map product ngoài → nhóm, variant ngoài → offer, UQ(connection, external_id dạng chuỗi) riêng từng loại, kiểm cùng công ty. Dedup webhook theo (connection, provider_event_id). Nhà cung cấp sở hữu dữ kiện ngoài, giá/tồn/đơn. FOOD2BIZ sở hữu taxonomy, biên tập, SEO, bản công khai. Dữ liệu nhập qua staging, kiểm nguồn và duyệt, không ghi trực tiếp.

## 5. Data dictionary

Ký hiệu: **NN** = NOT NULL; mặc định "ORM" = do ứng dụng đặt, không có `server_default`.

### 5.1 Cột dùng chung

| Mixin | Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|---|
| Timestamp | `created_at` | timestamptz | NN | `now()` | |
| Timestamp | `updated_at` | timestamptz | NN | `now()`, ORM cập nhật khi sửa | dùng làm `lastModified` sitemap |
| Publishable | `seo_title` | varchar(70) | null | | ghi đè title |
| Publishable | `meta_description` | varchar(170) | null | | |
| Publishable | `social_image_url` | varchar(500) | null | | |
| Publishable | `author_name` | varchar(120) | null | | |
| Publishable | `source_note` | varchar(300) | null | | seed ghi "cần doanh nghiệp xác nhận" |
| Publishable | `published` | boolean | NN | ORM `true` | API công khai chỉ lấy `true` |
| Publishable | `noindex` | boolean | NN | ORM `false` | loại khỏi sitemap |
| Publishable | `search_text` | varchar(4000) | NN | ORM `''` | bỏ dấu, chữ thường; do server tính |
| **W1** | `version` | bigint | NN | không có sau switch | CHECK từ 1 đến 9007199254740991, tăng 1 mỗi lần phát hành/gỡ |

### 5.2 Bảng hiện có (`0001`, thay đổi W1 ở §5.3)

Mọi `[]` là default ORM. Các cột không ghi default không có default. Các mảng JSON NN của hub, catalogue và solution cũng mặc định `[]` tại ORM.

**`users`** — module users · chủ dữ liệu FOOD2BIZ · **Confidential (PII)**

| Cột | Kiểu | Null | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | NN | ORM uuid4 | PK |
| `email` | varchar(320) | NN | | UQ (`ix_users_email`); service chuẩn hóa chữ thường |
| `password_hash` | varchar(255) | NN | | Argon2 |
| `full_name` | varchar(200) | NN | ORM `''` | |
| `phone` | varchar(30) | null | | |
| `role` | varchar(20) | NN | | index; 6 giá trị (kiểm trong code) |
| `status` | varchar(20) | NN | ORM `pending` | index; pending/active/rejected/suspended |
| + Timestamp | | | | |

**`organizations`** — module organizations · FOOD2BIZ · Confidential

| Cột | Kiểu | Null | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | NN | ORM uuid4 | PK |
| `name` | varchar(255) | NN | | |
| `business_type` | varchar(40) | NN | | index; 11 mã trong code |
| `tax_code` | varchar(20) | null | | **không unique** (TBD Q8) |
| `address` | varchar(500) | null | | |
| `status` | varchar(20) | NN | ORM `pending` | index; đồng bộ với tài khoản owner |
| + Timestamp | | | | |

**`memberships`** — module organizations · FOOD2BIZ · Internal

| Cột | Kiểu | Null | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | NN | ORM uuid4 | PK |
| `user_id` | uuid | NN | | FK users ON DELETE CASCADE, index |
| `organization_id` | uuid | NN | | FK organizations ON DELETE CASCADE, index |
| `org_role` | varchar(20) | NN | ORM `owner` | |
| + Timestamp | | | | UQ(`user_id`,`organization_id`) |

**`companies`** — module catalog · thông tin do nhà cung cấp công bố, FOOD2BIZ nhập · Public

| Cột | Kiểu | Null | Ràng buộc |
|---|---|---|---|
| `code` | varchar(10) | NN | PK (`PKG`, `DT`) |
| `name` | varchar(120) | NN | |
| `full_name` | varchar(255) | NN | |
| `website`, `zalo` | varchar(300) | null | |
| `hotline`, `phone` | varchar(30) | null | |
| `email` | varchar(200) | null | |
| `address` | varchar(500) | null | |
| + Timestamp | | | không có cờ published → luôn công khai |

**`categories`** — module catalog · taxonomy FOOD2BIZ · Public khi published

| Cột | Kiểu | Null | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `slug` | varchar(60) | NN | | PK |
| `name` | varchar(120) | NN | | |
| `description` | text | null | | |
| `group_name` | varchar(120) | null | | |
| `brands_summary` | varchar(200) | null | | |
| `uses` | json | NN | ORM `[]` | mảng chuỗi |
| `sort_order` | integer | NN | ORM `0` | |
| + Publishable (+ `version` W1) | | | | |

**`products`** — module catalog · dữ kiện sản phẩm từ nhà cung cấp + phần biên tập FOOD2BIZ · Public khi published · **không có cột giá**

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| `code` | varchar(20) | NN | | PK, mã nội bộ |
| `slug` | varchar(160) | NN | | UQ; W1: bất biến sau lần xuất bản đầu |
| `gtin` | varchar(14) | null | | không unique (chưa có chính sách định danh); W1 kiểm checksum khi ghi |
| `name` | varchar(255) | NN | | |
| `brand` | varchar(120) | NN | | index, chuỗi tự do |
| `company_code` | varchar(10) | NN | | FK companies (NO ACTION), index |
| `category_slug` | varchar(60) | NN | | FK categories (NO ACTION), index |
| `unit` | varchar(30) | null | | "Hộp", "Chai"… |
| `pack_size` | varchar(60) | null | | "12 Hộp/thùng" (chuỗi) |
| `origin` | varchar(60) | null | | |
| `shelf_life` | varchar(60) | null | | "36 tháng" (chuỗi) |
| `purchase_url` | varchar(500) | null | | lọc khi đọc: HTTPS + host thuộc `COMMERCE_HOSTS` |
| `image` | varchar(300) | null | | đường dẫn tĩnh |
| `ecatalogues` | json | NN | ORM `[]` | mảng slug eCatalogue |
| + Publishable (+ `version` W1) | | | | |

**`recipes`** — module content · FOOD2BIZ · Public khi published

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `slug` | varchar(120) | NN | | PK |
| `title` | varchar(255) | NN | | |
| `cuisine`, `dish_type`, `station` | varchar(60) | null | | |
| `segments` | json | NN | `[]` | nhãn hiển thị, không phải mã loại hình |
| `time_minutes` | integer | null | | |
| `level` | varchar(40) | null | | |
| `servings` | integer | NN | | W1: kiểm `> 0` ở schema ghi |
| `image_url` | varchar(500) | null | | |
| `lead` | text | null | | |
| `ingredients` | json | NN | `[]` | `[{name, quantity, unit, product_code, product_slug}]` |
| `steps`, `tips` | json | NN | `[]` | mảng chuỗi |
| + Publishable (+ `version` W1) | | | | |

**`articles`** — module content · FOOD2BIZ · Public khi published

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `slug` | varchar(120) | NN | | PK |
| `title` | varchar(255) | NN | | |
| `summary` | text | null | | |
| `image_url` | varchar(500) | null | | |
| `read_minutes` | integer | null | | |
| `body` | json | NN | `[]` | khối `[loại, nội dung]` với loại `p`, `h`, `tip` hoặc `ul` |
| `product_slugs`, `recipe_slugs` | json | NN | `[]` | |
| `hub_slug` | varchar(60) | null | | index, không FK (0 mồ côi) |
| `topic_slug` | varchar(60) | null | | |
| + Publishable (+ `version` W1) | | | | |

**`knowledge_hubs`** — module content · FOOD2BIZ · luôn công khai (không có `published`)
`slug` varchar(60) PK · `name` varchar(120) NN · `description` text · `image_url` varchar(500) · `topics` json NN `[{slug, name, articles[]}]` · + Timestamp. W1 chuyển topics sang quan hệ §5.3.

**`ecatalogues`** — module content · FOOD2BIZ · Public khi published
`slug` varchar(60) PK · `name` varchar(120) NN · `segment_label` varchar(200) · `tagline` text · `audience` json NN · `benefits` json NN · + Publishable (+ `version` W1).

**`solutions`** — module content · FOOD2BIZ · Public khi published
`segment` varchar(40) PK (= mã loại hình) · `name` varchar(120) NN · `ecatalogue_brand` varchar(120) · `tagline` text · `image_url` varchar(500) · `pains` json NN · `challenges` json NN · `tool` json null · + Publishable (+ `version` W1).

### 5.3 Từ điển đích W1

Đây là phần bổ sung/thay thế §5.1–2. Cột mặc định NN, không default, `?` nullable mặc định NULL. `id` độc lập là uuid do server sinh uuid4. FK theo đúng kiểu, RESTRICT cả xóa và đổi khóa nếu không ghi khác. `ts` = timestamptz UTC, `now` do DB cấp, `hash` = char(64) hex thường CHECK đúng 64 ký tự, `v` = bigint CHECK 1..9007199254740991 (JSON number). Mã nghiệp vụ và slug giữ dạng chuỗi, không đổi chữ hoa/thường của code. Mọi thứ tự `pos` int ≥ 0, liên tục từ 0 do service kiểm. Không hard delete item, projection, revision, publication hay audit qua API. Users bị khóa thay vì xóa. Ngoại lệ dọn outbox/receipt §7. Tên entity_type/entity_key trên dây tương ứng kind/key. Audit và receipt tham chiếu item bằng UUID, không liên kết bằng slug tự do.

**Định danh và lịch sử — content, nội bộ**

| Bảng | Cột | Khóa, kiểm tra, index |
|---|---|---|
| `content_items` | id PK, kind varchar(20), key varchar(160), next_no int default 1, created_at ts default now | UQ(kind,key), UQ(id,kind,key), UQ(id,kind), CHECK next_no > 0. Không đổi kind/key |
| `content_revisions` | id PK, item_id uuid, kind varchar(20), revision_no int, base_version v?, restored_from uuid?, status varchar(16) default draft, schema_version smallint default 1, data jsonb, data_hash hash, created_by uuid?, updated_by uuid?, created_at/updated_at ts default now, submitted_at ts?, reviewed_by uuid?, reviewed_at ts?, review_note varchar(1000)? | FK(item_id,kind) → items(id,kind), UQ(item_id,revision_no), UQ(item_id,id), UQ(id,kind), FK(item_id,restored_from) → revisions(item_id,id), các actor FK users. CHECK revision_no > 0, schema_version=1, data object. Index (status,submitted_at,id) cho hàng duyệt |
| `publications` | item_id uuid, kind varchar(20), key varchar(160), version v, revision_id uuid, visible boolean, action varchar(12), actor_id uuid?, occurred_at ts default now, reason varchar(500)? | PK(item_id,version), FK(item_id,kind,key) → items(id,kind,key), FK(item_id,revision_id) → revisions(item_id,id), UQ(kind,key,version), FK actor → users, index (item_id,revision_id). CHECK action thuộc baseline/publish/unpublish/republish. CHECK actor NULL đúng khi baseline. Bắt buộc lý do khi gỡ |
| `command_receipts` | actor_id uuid FK users, request_id uuid, item_id uuid FK items, operation varchar(40), request_hash hash, http_status smallint, result jsonb, created_at ts default now | PK(actor_id,request_id), CHECK 2xx, result object. Index created_at. Lưu kết quả lệnh quản trị trong 24h, phân quyền như snapshot, không lưu thông tin phiên |

Trong các FK trên `items` và `revisions` viết tắt cho `content_items` và `content_revisions`. FK `(item_id,base_version)` → publications(item_id,version) thêm sau tạo bảng. NULL chỉ khi chưa từng có bản đích tại lúc tạo. `restored_from` cùng item và số revision nhỏ hơn, không tự trỏ. Không cần FK vòng khi insert vì baseline có base NULL. CHECK trạng thái:

- `baseline` chỉ cho migration, revision_no=1, base NULL, không actor/decision. Ghi visible theo giao của quyền Q4 và cờ gốc (§6), không dùng cờ gốc làm bằng chứng quyền. Baseline version 1. `unpublish` bắt buộc visible=false, `publish/republish` bắt buộc true.
- `draft/submitted/approved/rejected` có created_by và updated_by. Draft không có submitted_at. Ba trạng thái còn lại phải có submitted_at. Chỉ approved/rejected có đủ reviewed_by và reviewed_at. Rejected cần note không trống. Ngoài quyết định thì note NULL. Đóng băng nội dung sau submit, chỉ cho chuyển trạng thái theo §7. Không lưu thêm status published/superseded trên revision.
- Sáu bảng đọc giữ PK, thêm `kind` varchar(20) hằng CHECK đúng bảng và `version` v. FK `(kind, PK hiện tại, version)` → publications(kind,key,version). Map product→products.code (20), category→categories.slug (60), article/recipe→slug (120), ecatalogue→slug (60), solution→segment (40). CHECK kind thuộc sáu giá trị, key đúng chiều dài tương ứng. Cấm đổi PK, slug đã cấp. Sau lần publish đầu, mọi bản mới của cùng code phải dùng slug đã cấp. Giữ nguyên các snapshot tạo trước đó, kể cả slug khác. Nháp dựa trên base cũ bị stale, không tự sửa slug hoặc tính lại hash của bản đó. UQ products.slug kể cả khi ẩn. CHECK servings > 0, time_minutes/read_minutes > 0 nếu có. `published` NN default false ở cả ORM/DB sau switch.
- Trong cùng transaction ghi publication trước khi upsert bản đọc. Service kiểm phiên bản liền kề, trạng thái khớp visible, loại và dữ liệu đúng revision. Đối soát qua join version lớn nhất với projection, thiếu/sai thì chặn phục vụ đối tượng và báo động. Không có cờ “current” thứ hai.

**Quan hệ theo snapshot — module sở hữu nội dung nguồn**

Riêng hub_topics là danh mục độc lập. Mỗi dòng con revision dưới đây có `revision_id uuid` và `kind varchar(20)` CHECK hằng đúng loại nguồn, FK chung `(revision_id,kind)` → content_revisions(id,kind). Ngoại lệ `product_ecatalogues` chỉ cần FK revision_id → revision_products.revision_id. Mọi FK đích trỏ PK cũ, giữ khóa kể cả khi ẩn. Không thể liên kết đến nháp chưa có dòng đích. Cho thay thế con của draft trong cùng khóa cha. Sau submit bất biến. Bản đọc lấy các con của revision trên publication hiện hành.

| Quan hệ | Cột ngoài kind | Ràng buộc và đường đọc ngược |
|---|---|---|
| `revision_products` (catalog) | revision_id PK, company_code varchar(10) FK companies, category_slug varchar(60) FK categories | Đúng một cho product. Index từng FK đích. Hai FK ở products là bản chiếu của cặp này |
| `product_ecatalogues` (catalog) | revision_id, ecatalogue_slug varchar(60) FK ecatalogues, pos | PK(revision_id,ecatalogue_slug), UQ(revision_id,pos), index(ecatalogue_slug,revision_id) |
| `recipe_ingredients` (content) | revision_id, pos, name varchar(255), quantity numeric(15,3), unit varchar(60), product_code varchar(20)? FK products | PK(revision_id,pos), CHECK quantity > 0, index(product_code,revision_id) khi có code. Cùng SKU được lặp ở các bước khác nhau. Tính product_slug khi đọc |
| `article_products` / `article_recipes` (content) | revision_id, pos, tương ứng product_code varchar(20) FK products / recipe_slug varchar(120) FK recipes | Mỗi bảng PK(revision_id,target), UQ(revision_id,pos), index(target,revision_id). API nhận slug sản phẩm, resolve sang code duy nhất |
| `hub_topics` (content, không thuộc revision) | hub_slug varchar(60) FK knowledge_hubs, slug varchar(60), name varchar(255), pos | PK(hub_slug,slug), UQ(hub_slug,pos). Không dùng topic slug đơn làm FK |
| `article_placement` (content) | revision_id PK, hub_slug varchar(60) FK knowledge_hubs, topic_slug varchar(60)?, sort_order int default 0 | FK(hub_slug,topic_slug) → hub_topics, CHECK sort_order ≥ 0, index(hub_slug,topic_slug,sort_order). Không hub thì không có dòng. Topic cần hub. Phân loại 0..1/bài |

Bổ sung FK articles.hub_slug → knowledge_hubs và FK cặp như placement, CHECK topic NULL hoặc hub khác NULL. Hai cột là bản chiếu. Sinh `topics[].articles` từ bài hiện hành đã lọc, sắp sort_order rồi slug. Giữ thứ tự seed qua sort_order. Không có hai danh sách bài có thể chỉnh độc lập. Mapping snapshot ⇄ storage: `ecatalogues` ↔ product_ecatalogues, `ingredients` ↔ recipe_ingredients, `product_slugs/recipe_slugs` ↔ article_products/article_recipes, `hub_slug/topic_slug/sort_order` ↔ article_placement. Các cột FK sống trong bảng con, không nhân bản trong JSONB của revision. `recipes.segments` hiện là nhãn tự do (Café, Bếp ăn…), giữ JSON text như `audience`, không dùng làm quan hệ hay phân quyền. Nếu Q12 cần lọc theo mã, chuyển sang danh mục mã FK và bảng nối theo revision sau khi map nhãn được duyệt. `solutions.segment` kiểm theo mã code-owned, không FK giả.

**Tài khoản.** Đề xuất users.session_epoch bigint NN DEFAULT 0 CHECK ≥ 0 cho §8.9, tăng trong transaction đổi trạng thái/quyền. Phiên Redis lưu (user_id, epoch), kiểm với DB mỗi lần. Triển khai riêng có duyệt auth, kết thúc phiên legacy có thông báo trước, không chấp nhận epoch thiếu sau switch. Giữ nguyên shape cookie. CHECK users.role/status theo enum §2.5 và §5.2 sau khi preflight, không suy org_role thành quyền toàn hệ thống.

**Organization và membership (W1, đề xuất).** Giữ UUID PK, FK NN, hai index FK và UQ(user_id,organization_id) của §5.2. Không thêm vai trò hoặc bảng mới.

- `organizations`: CHECK `btrim(name) <> ''`, `status IN ('pending','active','rejected','suspended')`, `tax_code IS NULL OR btrim(tax_code) <> ''` (không UNIQUE, Q8). CHECK business_type thuộc bản chụp 11 mã `BUSINESS_TYPE_CODES` của §2.5 tại thời điểm migration. Đóng băng literal trong migration, đối chiếu tập mã với code trong CI, thêm mã DB trước writer.
- `memberships`: CHECK `org_role = 'owner'` theo đường tạo hiện tại, không dựa vào default để cấp quyền. Index UNIQUE có điều kiện `(organization_id) WHERE org_role='owner'` bảo đảm tối đa một owner. Đổi cả hai FK từ CASCADE sang RESTRICT để không mất liên kết khi xóa tài khoản/đơn vị. Khóa org khi thay đổi và kiểm cuối giao dịch bằng constraint trigger deferred trên org và membership: mỗi org còn tồn tại phải có đúng một owner, kể cả khi xóa/đổi liên kết cuối. Tạo org + membership cùng transaction. Không dùng CHECK liên bảng.
- Trước validate, đối soát role lạ, mã ngoài danh sách, owner thiếu/trùng, user nhiều membership và NULL/chuỗi trắng. Có sai lệch thì dừng, không tự chọn owner hoặc đổi role. W1 chỉ mở portal khi user business và org đều active, tìm thấy đúng một membership hợp lệ. Không suy quyền từ dòng đầu tiên. Q13 phải duyệt lại CHECK role, điều kiện active và chuyển owner trước khi mở nhiều thành viên/tenant.

**Dữ liệu tham chiếu.** Thêm `published boolean NN DEFAULT false` cho companies, knowledge_hubs và hub_topics. Trong expand cho NULL tạm, backfill theo manifest đã duyệt rồi validate trước switch (§8.1). Đổi cờ qua thủ tục vận hành ở §8.1. Các cột JSON quan hệ cũ `products.ecatalogues`, `recipes.ingredients`, `articles.product_slugs/recipe_slugs` và `knowledge_hubs.topics` chỉ tồn tại để tương thích đến contract.

**Hạ tầng — core, nội bộ**

| Bảng | Cột | Ràng buộc và index |
|---|---|---|
| `outbox_events` | event_id uuid PK, item_id uuid, version v, event_type varchar(80), schema_version smallint default 1, payload jsonb, correlation_id varchar(64)?, created_at ts default now, attempts int default 0, next_attempt_at ts default now, lease_until ts?, published_at ts?, last_error varchar(500)?, failed_at ts? | FK(item_id,version) → publications, UQ(item_id,version), CHECK schema_version=1, attempts ≥ 0, payload object, không đồng thời delivered/failed, khi kết thúc lease NULL. Index (next_attempt_at,created_at,event_id) WHERE published_at IS NULL AND failed_at IS NULL, index published_at cho purge |
| `cache_revalidations` | event_id uuid PK FK outbox_events, created_at ts default now, attempts int default 0, next_attempt_at ts default now, lease_until ts?, published_at ts?, failed_at ts?, last_error varchar(500)? | Cùng CHECK và index pending như outbox, ACK này chỉ xác nhận purge. Tạo cùng giao dịch nếu có handler, sau retention xóa dòng con đã ACK trước cha. Không thêm endpoint |
| `audit_logs` | id bigint identity PK, occurred_at ts default now, actor_id uuid? FK users, action varchar(60), item_id uuid? FK items, revision_id uuid?, outcome varchar(10), correlation_id varchar(64), metadata jsonb? | FK(item_id,revision_id) → revisions(item_id,id), CHECK có revision phải có item, outcome ∈ success/denied/failed. Index (item_id,occurred_at DESC,id DESC). Actor NULL cho hệ thống/ẩn danh. Metadata chỉ version, event_id, request_id, decision, action, mã lỗi, self_review |

`publications` và audit chỉ INSERT/SELECT cho runtime. Dọn bản ghi kỹ thuật không cascade sang lịch sử. Outbox không ghi bản nháp. Envelope dựng từ publication, item và payload trong §8.6. Thời điểm giao thành công khác thời điểm đổi trạng thái. Khi bật cache §8.10 mới thêm `cache_generations(bucket smallint PK CHECK 0..31, generation bigint NN DEFAULT 0 CHECK >=0)` thuộc Core, nạp đủ 32 hàng trước mở cache. Thiếu bucket thì bỏ cache.

### 5.4 Kiểm soát tải

Số đo từ kiểm kê local `0001`: tìm slug dùng `ix_products_slug` (Index Scan, 1 buffer). LIKE chứa từ khóa quét 130 dòng, 13 buffer. Không suy rộng thành SLO. Kế hoạch SQL và ngưỡng đo ở §8.10.

## 6. Migration và khôi phục (đề xuất, chưa chạy W1)

A là người duy nhất tạo Alembic revision. Từ head `0001` đi một chuỗi tuyến tính: expand dự kiến `0002`, validation/switch là bước kế tiếp sau job backfill, contract ở đợt riêng. Không nhúng tác vụ dài vào startup Dockerfile. C tách migration có khóa triển khai khỏi lệnh khởi động nhiều replica, dừng seed cũ trước mọi bước.

| Pha | Công việc | Cổng qua bước / xử lý lỗi |
|---|---|---|
| Preflight | Xác định head, extension, kích thước, lock, dung lượng WAL, reader/writer và nguồn được phép công bố. C chụp backup nhất quán, ghi LSN, giữ WAL, thử restore sang DB cô lập. A xuất manifest count, khóa, hash theo từng bảng và liên kết có thứ tự | BLOCKED nếu thiếu backup phục hồi được, quyền dữ liệu Q4 hoặc còn writer ngoài kiểm soát. Chỉ giữ read cũ nếu kiểm được Q4, nếu không dùng maintenance/503. Khóa ghi nội dung, seed, CLI và import suốt chuyển đổi |
| Expand | Tạo bảng cha → revision → publication → FK base → con, audit, receipt, outbox. Thêm kind/version nullable vào 6 bảng, giữ JSON cũ. FK/CHECK mới trên bảng có dữ liệu dùng NOT VALID, index theo §5 | Trên bảng nhỏ dùng DDL giao dịch với lock_timeout 2 s, statement_timeout hữu hạn. Hết hạn rollback và chạy lại ngoài giờ. Bảng lớn tạo index concurrently ngoài transaction, kiểm tra invalid trước retry, chỉ gắn UQ sau kiểm trùng |
| Backfill | Quét keyset theo PK, lô đề xuất 100, tạo item và baseline cho **mọi** dòng kể cả hidden. Chuyển liên kết theo thứ tự dưới đây. Ghi version=1, giữ timestamp và lưu cờ gốc vào manifest đối soát. Đặt publication.visible và projection.published theo Q4 bên dưới, không phát event hay tạo actor giả | Checkpoint bằng chính tập baseline đã commit theo UQ khóa tự nhiên, resume bằng anti-join và đối soát cả lô trước. Chạy lại chỉ bỏ qua khi hash, liên kết, version và trạng thái đều khớp. Khác biệt → dừng, không upsert đè |
| Validate | So từng khóa, snapshot dựng lại, tổng và thứ tự từng cạnh, public eligibility, hai index-entries và 30 operation. VALIDATE CONSTRAINT, kiểm head và ORM diff, chạy lại backfill không phát sinh dòng | Không orphan/duplicate, không chênh ngoài các sửa lỗi được duyệt, không publication thiếu revision. Lỗi giữ dữ liệu gốc và bằng chứng, chặn read chưa xác minh, chưa switch |
| Switch | Cài default false ORM/DB, kind hằng, version/kind NOT NULL. Chuyển toàn bộ reader sang FK và policy §8.1. Dừng cache cũ, purge mọi replica/CDN, kiểm HTML thực, chạy canary trước mở ghi và relay | Chặn writer cũ bằng quyền DB và deployment. API mới vẫn phục vụ client cũ. Xác nhận health, audit, backlog, không lộ dữ liệu. Không phục vụ qua replica thiếu bản cập nhật |
| Contract | Chỉ sau cửa sổ rollback Q14, không còn reader cũ qua log, restore drill và chủ dự án duyệt | Migration khác mới bỏ các cột JSON quan hệ cũ. Giữ snapshot/lịch sử. Không xóa trong W1 |

**Visibility Q4.** Đối chiếu manifest có người duyệt, khóa, hash nguồn và quyền sử dụng cả ảnh/liên hệ. Đối với sáu bảng đã có cờ, `visible_v1 = published_gốc AND được_phép`. Với company, hub và topic chưa có cờ, chỉ bật khi được phép. Thiếu quyền, hết hạn, sai hash hay chưa xác minh đều tính false. Giữ nguyên snapshot nội bộ và cờ gốc trong bản đối soát hạn quyền, không bỏ dòng, không tự bật lại khi manifest đổi. Phân biệt từ chối rõ ràng (được chuyển ở trạng thái ẩn) với thiếu bằng chứng (BLOCKED switch tới khi xử lý). Kiểm cả bốn tổ hợp cờ/quyền, sau đó áp điều kiện cha §8.1. Nếu quyền bị rút trong lúc chuyển thì dừng, đối soát lại và chặn reader cũ kể cả khi rollback.

**Ánh xạ backfill.** Nạp topic từ `knowledge_hubs.topics` trước. Xử lý category, ecatalogue, solution → product → recipe → article. Product map danh sách eCatalogue theo slug. Ingredient ưu tiên code, đối chiếu product_slug nếu có, chỉ nhận slug đơn khi resolve duy nhất. Cả hai null là nguyên liệu tự do. Với article, đổi product_slugs sang code, resolve recipe_slugs và cặp hub/topic, lấy sort_order từ vị trí trong topics[].articles. Bài không topic hợp lệ khi không có cạnh ngược. Giữ thứ tự mảng, số chính xác, NULL, source_note và khóa có số 0 đầu. Không suy diễn dữ liệu thiếu. Backfill đọc projection cũ trong cửa sổ đóng ghi, không đi qua API công khai đã lọc.

**Chặn chuyển sai.** Trùng code/slug, khóa khác nhau sau chuẩn hóa, topic mâu thuẫn hai chiều, FK mồ côi, cạnh UQ trùng, mã/slug bất nhất, sai kiểu, tràn độ dài hoặc mất độ chính xác → ghi bảng kê lỗi hạn quyền theo loại/khóa/thứ tự và lý do, dừng lô, chủ dữ liệu sửa có audit rồi chạy lại. Không bỏ phần tử, ghép theo tên, tự tạo cha, đổi ẩn thành hiện hay cắt chuỗi. GTIN trùng là cảnh báo cần xác minh, chưa là UQ. Xác thực chính sách link khi đọc, giữ nguyên link gốc trong vùng nội bộ. Seed `0001` có link bị ẩn vẫn phải round-trip.

**Seed và rollback.** Sau switch tắt `SEED_REFERENCE_DATA` ở production. Dev/CI chỉ bootstrap DB rỗng được chỉ định, dùng baseline tường minh cho fixture được duyệt. Khi chạy lại bỏ qua mọi khóa đã tồn tại (cả version 1, hub, company và item chỉ có nháp). Cấm cập nhật bằng `_upsert` và tránh tạo quan hệ lai khi manifest khác. Nhập lại dữ liệu thật phải qua nháp. Không tự xuất bản khi import.

- Trước mở ghi: rollback code có kiểm soát, giữ bảng mới và dữ liệu cũ. Không quay lại đường đọc làm lộ dữ liệu đã gỡ. Nếu không có reader an toàn thì giữ maintenance/503. Trước switch không chạy song song writer, sau switch chỉ có một nguồn ghi. Tránh dual-write hai hệ thống.
- Sau mở ghi: luôn dựng lại các cột JSON cũ từ quan hệ trong **cùng** transaction đến hết kỳ tương thích (với hub cập nhật cả hub cũ/mới theo thứ tự). Chúng chỉ là bản sao, không khôi phục quyền sửa cho app cũ. Rollback giao diện/worker độc lập, dừng ghi, giữ API tương thích có kiểm public, snapshot, receipt và backlog. Ưu tiên sửa tiến, không downgrade/drop. Không thể phục hồi lịch sử từ JSON cũ.
- Sự cố DB: cô lập writer, lưu WAL và dữ liệu sau mốc, PITR sang DB khác, đối soát đủ mọi giao dịch đã xác nhận theo receipt/audit/publication và replay có khóa chống trùng. Không chuyển traffic nếu thiếu commit hay chưa xác nhận được lệnh gỡ. Bỏ cache cũ, khởi tạo lại stream, resync khách và relay tồn, không phục hồi phiên đã thu hồi. C ghi RPO/RTO thực đo. Không hứa không mất dữ liệu chỉ dựa trên backup định kỳ.

## 7. Vòng đời và giao dịch

### 7.1 Snapshot, duyệt, khôi phục

Mỗi item có chuỗi revision (lịch sử biên tập) và chuỗi publication (lịch sử hiển thị) độc lập. Chưa có publication → version NULL, kể cả đã duyệt. Revision đã duyệt giữ trạng thái `approved` dù đã phát hành hay bị thay. `baseline` phản ánh dữ liệu nhập, không giả chữ ký duyệt. Gỡ giữ dòng và revision, tăng version, đặt visible=false. `current_revision_id` luôn lấy từ lần phát hành mới nhất. `published` trên AdminEntry là cờ của chính dòng, `visible` trong publication là quyết định lúc ghi. Điều kiện đọc hiệu lực còn phụ thuộc §8.1.

| Lệnh | Điều kiện khi giữ khóa | Hiệu ứng duy nhất |
|---|---|---|
| create | base bằng version hiện tại kể cả NULL; item chưa có dòng cho phép nhiều nháp | cấp số, draft đầy đủ, không đổi public |
| update | draft, khớp expected_hash và base | thay snapshot và các con, tính hash lại, updated_by = người sửa |
| submit | draft, hash và base khớp, kiểm toàn bộ trường và tham chiếu | submitted, ghi submitted_at. Từ đây chỉ đọc nội dung |
| approve/reject | submitted và hash đúng. Approve cần base còn mới, kiểm lại dữ liệu và Q1. Reject cho phép bản cũ kèm lý do | approved hoặc rejected, ghi quyết định một lần |
| publish | chỉ approved chưa từng phát hành, base khớp | thêm version, chuyển sang revision được duyệt |
| unpublish | bản hiện hành đang bật, version khớp | thêm version giữ revision, tắt, không đòi base của lần duyệt |
| republish | bản đang tắt, đúng revision hiện hành đã duyệt | thêm version bật lại. Baseline chưa qua duyệt phải restore → submit → approve → publish |
| restore | nguồn cùng item đã từng phát hành kể cả baseline, version hiện tại khớp | sao chép thành draft mới dựa trên version hiện tại, ghi restored_from, giữ lịch sử. Không tự bật public |

Rejected là trạng thái kết thúc của chính revision đó. PATCH, submit, review hay publish lại cùng ID với lệnh mới hợp lệ về quyền và version đều trả 409 invalid_transition, không thay đổi dữ liệu. Lặp cùng key của lệnh đã thành công theo §7.2. Draft cũ không được tự ghép với phiên bản mới. Khi stale hoặc rejected, preview hai bản riêng, biên tập viên tạo draft khác trên bản mới nhất và chọn lại thay đổi. Không sửa bản đã nộp. Preview dựng từ snapshot riêng, hiển thị nguồn, trường khác với live, cảnh báo liên kết ẩn/đã lỗi. Cho xem lịch sử dù đích hiện bị ẩn, không cấp URL preview công khai.

**Full snapshot v1.** `data` trên dây gồm trọn bộ trường biên tập §8.4, cả giá trị null và mảng rỗng, không chứa trường runtime. Trong DB tách quan hệ sang §5.3, JSONB chỉ lưu phần còn lại. Với product và article, bỏ cả FK phân loại, company, hub/topic, sort_order của bài khỏi JSONB, lấy từ revision_products và article_placement. Dựng lại bằng join đúng revision và pos, không trộn với nội dung hiện tại. Chỉ lưu ID bất biến của tài nguyên được tham chiếu, không đóng băng tên/dữ liệu của chúng. Đổi schema cần bộ đọc v1 và chuyển đổi khi tạo draft, không tính lại hash cũ. Restore giữ khóa/slug đã cấp, nếu không còn thỏa validation thì trả 422 kèm đường dẫn trường để tạo bản chỉnh sửa thủ công.

Hash chỉ server tính trên object `{schema_version,entity_type,entity_key,base_version,data}` sau chuẩn hóa. Sắp khóa đệ quy, giữ thứ tự mảng, UTF-8, không đổi Unicode, không NaN, quantity ở dạng số nguyên phần nghìn trong bản dùng để hash (chuyển bằng Decimal chính xác). SHA-256 hex thường của `json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",",":"), allow_nan=False).encode("utf-8")`. Không hash actor/trạng thái/time. Client dùng nguyên hash server gửi. Nếu cùng hash và vẫn draft, cập nhật trùng nội dung không đổi tác giả. Kiểm digest sau round-trip DB và trước quyết định/phát hành, sai dữ liệu lưu → rollback, 503 và báo động.

### 7.2 Đồng thời, idempotency và rollback

1. Xác thực, giới hạn, validate shape trước khóa. Mỗi lệnh ghi có `Idempotency-Key` UUID mới do client sinh. Lưu key này vào command_receipts.request_id, phân biệt với request_id truy vết HTTP mới mỗi lần gửi. Cùng actor và key dùng khóa giao dịch theo cặp (PG advisory xact lock trên hash 64 bit, va chạm chỉ tăng chờ). Kiểm lại quyền hiện tại trước trả kết quả cũ. `request_hash` tính trên operationId, path chuẩn gồm các ID và body chuẩn như trên. Trùng request trả nguyên status/result đã commit trong 24h, không chạy lại kể cả khi live đã đổi. Khác request → 409 `idempotency_conflict`. Sau hạn, không tự retry, đọc lại trạng thái trước khi tạo lệnh mới. Không bảo đảm dedup vô hạn cho create/restore.
2. PostgreSQL READ COMMITTED, một transaction Core. Sau khóa receipt và khóa actor FOR SHARE (đọc lại active, role và session_epoch), đọc trước revision, head và khóa phụ thuộc cũ/mới, kể cả company, category, hub, topic và cha cần kiểm tra. Với publish/gỡ/republish, lấy advisory xact lock **theo tài nguyên** theo thứ tự tăng dần của ID khóa ổn định từ (namespace,kind,key), độc quyền đích ghi, chia sẻ cho đích chỉ đọc. Gộp trùng theo chế độ mạnh nhất, không nâng khóa giữa chừng. Bao gồm slug product khi tranh tên và hai hub bị ghi lại JSON tương thích. Dùng namespace tách receipt. Mọi writer liên quan, kể cả vận hành, dùng cùng thứ tự hoặc đóng ghi trước bảo trì. Không có mutex publication toàn hệ thống.
   - Tiếp theo khóa item đích FOR UPDATE, revision FOR UPDATE, đọc lại head, dependency set, quyền và hash. Nếu tập khác lúc tính khóa, rollback và tính lại, không nối thêm khóa sai thứ tự. Dòng chưa tồn tại dùng khóa định danh + UQ, không dựa vào FOR UPDATE dòng vắng. Khi gỡ cha chỉ khóa cha và kiểm predicate §8.1 lúc đọc, không khóa cả tập con. Lệnh draft khóa item và revision, kiểm tham chiếu bằng FK, không đổi projection. Tăng generation nếu bật §8.10 theo thứ tự bucket cuối transaction.
   - Không chờ RPC hoặc Redis khi giữ khóa. Lock timeout 200 ms cho lệnh online, deadline ghi 2 s, tối đa hai lần thử lại có jitter trong deadline, chỉ cho deadlock/serialization/tập khóa đổi và cùng receipt. Hết hạn → 503 Retry-After. Lệch version, slug, hash → 409 không retry mù. DDL theo ngân sách riêng §6.

3. Khi tạo nháp, `INSERT ... ON CONFLICT(kind,key) DO NOTHING` rồi đọc item có khóa trong lệnh kế tiếp, recheck base. Cấp số bằng `UPDATE ... SET next_no=next_no+1 RETURNING next_no-1` trong cùng transaction, không dùng MAX+1. Baseline cấp số 1 và để next_no=2. Create NULL khi đã có dòng → 409 already_exists. Chỉ khóa theo revision sau khi resolve item và kiểm lại liên kết. Không giữ khóa qua nhiều HTTP request.
4. Khi cập nhật, ghi audit action theo operationId, bổ sung decision hoặc action của publication trong metadata. Mọi thay đổi thành công cùng commit với audit và receipt. Thất bại rollback cả snapshot, con, projection, publication, outbox, receipt và success audit. Ghi audit denied/failed đã lọc bằng giao dịch riêng, không lưu nguyên request. Mất kết nối sau commit → client retry cùng key. Không trả thành công trước commit.

```text
BEGIN theo thứ tự trên, trả sớm nếu trúng receipt
  item = khóa đúng (type,key), head = publication version lớn nhất hoặc NULL
  nếu projection không khớp head → 503 integrity_error
  nếu expected_version IS DISTINCT FROM head?.version → 409 stale_version
  nếu action = unpublish:
      cần head.visible = true, nếu không → 409 invalid_transition
      R = revision của head, visible = false
  nếu action = republish:
      cần head tồn tại, visible=false, revision_id == head.revision_id
      R = revision liên kết với item, cần R.status=approved
      visible = true                         # không so R.base_version
  nếu action = publish:
      R = revision liên kết với item, cần approved, chưa có publication cho R
      nếu R.base_version IS DISTINCT FROM head?.version → 409 stale_revision
      visible = true
  kiểm Q1 và quyền trên item, kiểm slug bất biến
  nếu visible: kiểm hash, snapshot, tham chiếu và chính sách hiện tại, kể cả republish
  dùng tập phụ thuộc cũ và mới đã khóa, kiểm lại theo bước 2, v = COALESCE(head.version,0)+1
  INSERT publication(item, v, R, action, visible, actor, reason)
  nếu visible: module sở hữu upsert nội dung từ R và tính lại search_text chỉ từ trường của chính dòng
  đặt version=v, published=visible, updated_at=thời điểm giao dịch
  INSERT đúng một outbox cho (item,v) với tag cũ ∪ mới
  INSERT cache_revalidations nếu cấu hình, tăng generation trong cùng commit nếu đã chuyển chế độ
  INSERT audit và receipt với kết quả, kể cả event_id
COMMIT
```

Ba nhánh loại trừ nhau. Gỡ giữ nguyên các trường đã chiếu, chỉ đổi cờ/version/timestamp. Không phụ thuộc kiểm hash hay quyền đọc tham chiếu đã ẩn. Lỗi toàn vẹn cần chặn ngay đường đọc và chuyển sang thủ tục cô lập, không tự sửa lịch sử. Không có head thì chỉ publish với expected_version NULL. Khác item → 404. Lệnh mới khác key trên version cũ → 409, kể cả lần gỡ thứ hai. Hai code có thể đề xuất cùng slug trước lần publish đầu. Không đặt chỗ khi tạo/duyệt. Sau khóa publication kiểm lại slug, UQ products.slug là chốt cuối (kể cả hàng ẩn). Chỉ giao dịch thắng commit. Bên thua rollback toàn bộ lệnh → 409 already_exists, không đổi snapshot approved, hash, trạng thái hay slug. Không thêm hậu tố tự động. Muốn đổi slug phải tạo draft mới cho code thua trên base hiện tại, submit và duyệt lại. Cùng code mà head đã thay đổi → stale_version hoặc stale_revision theo thứ tự trên. Không tăng version khi submit/approve. Label hiển thị “đang công khai” lấy từ hiệu lực đọc, không suy từ trạng thái duyệt.

### 7.3 Relay, thứ tự và phục hồi

PostgreSQL outbox lưu công việc chưa giao. Mỗi thay đổi hiển thị thêm một event cùng transaction với publication và audit, republish dùng suffix published. Không phát baseline, nháp, duyệt hay restore. Mốc `published_at` của outbox và `last_event` trên Admin chỉ nói tới ACK ghi stream, không cam kết mọi tab đã render hoặc purge xong.

1. A giữ `app.core.events.relay_once(limit: int = 10) -> RelayResult{claimed,delivered,failed}`. C chạy hai vòng relay có giới hạn trên queue `relay`, prefetch 1, gọi lượt kế ngay khi còn backlog. Khi rỗng poll sau 100–250 ms có jitter. Tín hiệu sau commit chỉ để đánh thức, mất tín hiệu vẫn quét PG. Beat chỉ kiểm tra vòng relay chết và dọn dẹp, không chờ tick 2 giây, không tạo task vô hạn. Mỗi lượt nhận tuần tự tối đa 10, chỉ claim khi còn slot. Dừng nhận sau 1 s và trả slot sau dòng đang xử lý. failed đếm lần chưa giao được, kể cả hẹn lại.
2. Trong transaction ngắn chọn dòng chưa delivered/failed, đến hạn và lease NULL hoặc đã hết. Loại dòng hết lease ở ngưỡng thất bại bước 4. `NOT EXISTS` version thấp hơn chưa delivered của cùng item, gồm cả failed. ORDER BY next_attempt_at,created_at,event_id LIMIT 1 FOR UPDATE SKIP LOCKED. Index UQ(item_id,version) hỗ trợ tra trước, đo index partial cùng cặp WHERE published_at IS NULL khi lịch sử lớn. Tăng attempts và đặt lease_until=clock_timestamp()+30 s rồi commit trả event_id, attempts. Thả connection trước I/O.
3. Kiểm envelope và policy §8.6 theo lô nhỏ, XADD `fudii:events:public` MAXLEN xấp xỉ 10000, timeout 250 ms, tổng deadline 1 s/dòng. Chỉ tên sự kiện + public JSON hoặc resync. Không chờ HTTP hay ACK từng replica. Khi Redis nhận, CAS theo event_id, attempts, lease còn hiệu lực, pending và chưa failed, đóng published_at và bỏ lease/error. Mất lease thì bỏ kết quả. Crash sau XADD có thể giao trùng. Version chỉ có thứ tự theo item, event cũ gửi muộn không được ghi đè state hay mở lại nội dung.
4. Lỗi tạm còn lease dùng cùng CAS, xóa lease và hẹn `min(300,2^min(attempts,9)+jitter)` giây. Schema sai hoặc thất bại lần ≥10 đặt failed_at, xóa lease và alert. **Worker chết không ACK**: mỗi vòng quét trước claim, CAS theo event_id, attempts, lease_until cũ khác NULL đã hết hạn, attempts ≥10, pending → failed_at=now, lease=NULL, alert. Không có lần nhận tự động thứ 11. Lần chết sớm hơn cho nhận lại với token lớn hơn.
5. C theo dõi oldest, pending, failed và lease. Chỉ replay vận hành đã duyệt có audit, giữ nguyên event_id và attempts, xóa failed_at, lease NULL, next_attempt_at=now. Ở ngưỡng ≥10 chỉ cho một lần thử sau mỗi phê duyệt. Không vượt version lỗi của cùng item, item khác tiếp tục. `purge_delivered(older_than_days: int = 7) -> int` mỗi ngày sau Q7, lô ≤500, không xóa failed/pending hoặc bản ghi còn sink phụ. Receipt dọn riêng sau 24h. Redis reset → resync từ dữ liệu chuẩn.
6. **Purge độc lập.** A cung cấp `revalidate_once(limit: int = 10) -> RelayResult` cho worker purge của C. Xử lý `cache_revalidations` riêng khỏi thứ tự stream, dùng cơ chế claim/lease/fencing ở trên theo event_id, không cần kiểm version liền trước, HTTP §8.7 tối đa 2 s. Một ACK từ handler cho lớp cache chung hoặc đích logic, không yêu cầu từng pod. Cache cục bộ khác luôn kiểm generation hoặc chỉ giữ phần không thu hồi. 409 nonce, 429, 5xx, timeout retry bằng nonce mới. Lỗi schema/quyền hoặc hết lượt → failed và cảnh báo. Chỉ purge lặp an toàn, không ghi nội dung từ payload. Không lấy ACK purge thay cho kiểm quyền.
7. **Event liên miền có tác dụng ghi** (khi có consumer): không dựa trên lịch sử SSE. Producer ghi delivery riêng UQ(consumer,event_id) cùng outbox cục bộ, giao lại đến ACK sau commit. Envelope v1 gồm event_id UUID, event_type, schema_version, aggregate_type/id/version, occurred_at UTC, correlation_id, scope_ref và payload đóng theo loại. Consumer ghi inbox PK(producer,event_id) và mutation cùng transaction, version cũ bỏ qua, gap lấy snapshot có quyền từ owner, side effect bên ngoài có idempotency key và đối soát. Thời hạn dedup ≥ cửa sổ replay. Không chuyển nguyên envelope sang public.

### 7.4 Ma trận sự cố

| Điểm hỏng | Kết quả bắt buộc |
|---|---|
| DB rollback hoặc receipt lỗi | Không có thay đổi một phần. Đọc lại/truy vấn bằng cùng key nếu mất phản hồi |
| Commit xong, worker chết | Hàng vẫn chờ. Admin thấy pending. API đã phục vụ theo DB mới |
| Một web replica lỗi / Redis mất | Lỗi purge retry độc lập. Redis mất thì chưa ACK stream, chuyển sang đọc primary có giới hạn. Session lỗi trả 503, không phục vụ bản cũ |
| XADD xong nhưng mất ACK | Có thể lặp. Không bảo đảm exactly once. Consumer so version theo (type,slug), khi gap tải lại, không áp delta |
| Gỡ bị kẹt sau event lỗi | Quyền đọc đã đổi ở DB. Không phụ thuộc outbox để chặn, alert và replay theo thứ tự |
| Stream trim, mất cursor, khởi động lại | Tải baseline hiện hành khi kết nối lại, không dùng ID UUID làm cursor |

## 8. Contract diff W1 và giao diện dự kiến W2–W4

Đề xuất `0.3.0` trên `/api/v1`; Q15 đã được owner duyệt có điều kiện và B/C đã xác nhận đúng SHA A0, nhưng chỉ freeze baseline sau khi A0 merge. Không đổi version thực tế trong W0. §8 là nguồn diff cho OpenAPI 3.1 và `@fudii/api-client` viết tay. 12 operation đề xuất = 9 trước đây + submit, listRevisions và restore. Republish dùng chung publish với action tường minh. Không có endpoint thanh toán, giá sỉ, preview công khai hay gửi URL tùy ý.

### 8.1 Chính sách đọc công khai (Q11/Q12 đã duyệt; triển khai và kiểm thử ở W1)

Tất cả handler dùng chung truy vấn projection từ primary, một snapshot nhất quán cho cả tập và liên kết (một SQL hoặc read-only REPEATABLE READ ngắn). Áp dụng **trước** filter, đếm, facet, phân trang và sinh snippet. Không lấy draft, hàng thiếu publication hợp lệ hoặc liên kết lịch sử để bổ sung dữ liệu thiếu. GET detail ẩn/không tồn tại trả 404 giống nhau. Không xác minh được do hạ tầng → 503, không dùng cache cũ.

| Dữ liệu | Quy tắc đề xuất khi thu hồi |
|---|---|
| category → product | Chỉ đọc product khi product, category và company đều đang bật và còn quyền Q4. Gỡ category ẩn sản phẩm khỏi detail, danh sách, brand/count, tìm kiếm, index và mọi liên kết. Bật lại category tự khôi phục khả năng đọc của các product vẫn đủ điều kiện. Không gửi publish/republish cho con, không đổi cờ, version hay tạo event con. B xem trước bằng listAdminContent(category), làm mới các view theo event cha. Sản phẩm đã gỡ riêng vẫn ẩn |
| ecatalogue ↔ product | Lọc catalogue ẩn trước khi trả mảng hoặc áp filter. Gỡ catalogue không tự gỡ sản phẩm |
| ingredient → product | Giữ mô tả nguyên liệu độc lập đã duyệt, đặt cả code và slug về null nếu product không còn hiệu lực. Filter recipe theo product ẩn trả rỗng kể cả biết code |
| article ↔ product/recipe, hub/topic → article | Bỏ slug ẩn, cả hai chiều. Hub chỉ dựng các bài đủ điều kiện. Tắt article phải mất khỏi search, topic và index |
| company, hub, topic | Chưa có flag trong `0001`. W1 thêm `published boolean NN DEFAULT false` cho companies, knowledge_hubs và hub_topics, backfill theo danh sách được phép Q4/Q12. Vendor tắt ẩn cả product. Hub tắt ẩn topic và bài thuộc hub, topic tắt ẩn bài thuộc topic. Bài độc lập vẫn được đọc. Chưa có quyền thay trực tiếp qua UI |
| Text, media, SEO | Không nhúng URL/HTML nội bộ tùy ý. Text độc lập có thể nhắc hàng đã gỡ. Khi thu hồi bắt buộc cả nội dung sao chép, lập danh sách bài/media liên quan và chặn các nguồn đó trước khi xác nhận. Không hứa xóa dữ liệu người đọc đã tải |

Ba tập tham chiếu tĩnh trên chỉ được nạp/thu hồi bằng đợt vận hành có audit, khóa ghi, làm mới toàn bộ và buộc resync khi mở lại, không mở writer đằng sau API. Nếu cần đổi thường xuyên, đưa vào cùng vòng đời revision qua diff được duyệt trước khi mở. `noindex` chỉ loại khỏi sitemap và đặt robots, không phải quyền truy cập. Tìm kiếm không lưu tên danh mục trong search_text sản phẩm, dùng join hiện hành nếu cần tìm theo tên. Tạo lại search_text khi switch. Phân loại, link, ảnh và source_note đều phải qua allowlist, kể cả trong JSON-LD, social preview, WebMCP và file xuất.

### 8.2 Tương thích

Giữ path, method, operationId tự sinh, query, cookie, DTO, lỗi và status của 30 operation §2.4. Thêm `version` (integer v, bắt buộc sau switch) vào ProductDetail→Product, CategoryOut→Category, RecipeDetail→Recipe, ArticleDetail→Article, EcatalogueOut→Ecatalogue, SolutionOut→Solution ở **mọi** route đang trả đúng DTO đó. Thêm `seo: SeoOut` (client `seo?: Seo` khi chạy hỗn hợp) vào EcatalogueOut ở cả list và detail để metadata dùng noindex và SEO hiện có. Không đổi Summary, HubOut, SearchHit hay IndexEntry. Client trong giai đoạn chạy hỗn hợp nhận `version?: number`, thiếu thì đọc lại, không suy là version=1. Deploy server trước khi yêu cầu trường mới. Không dùng version một item làm ETag cho cả đồ thị. Test cùng client cũ và mới, 11 tên/input/output tool §2.4 giữ nguyên. Calculator dùng giá do người dùng nhập, không đưa vào catalog/event. Đề xuất 503 khi kho phiên hỏng (§8.9) cần diff lỗi riêng cho route cũ và kiểm consumer trước triển khai, chưa nằm trong §8.5.

### 8.3 OpenAPI operation và client

Path tương đối. `T=/admin/content/{type}`, `K=T/{key}`, `R=/admin/revisions/{id}`. Type enum §5.3, id UUID revision, key là khóa tự nhiên của bảng, không nhận UUID item thay cho code. M = content:manage, P = content:publish. Lệnh P cũng cần M để truy cập các bản liên quan. Client export hàm trùng operationId, path params trước rồi input, trả Promise của DTO, stream theo §8.7. Trừ SSE, dùng cookie session, JSON, `Cache-Control: private, no-store`. Tất cả lệnh ghi bắt buộc header CSRF và Idempotency-Key.

| Method, path | operationId | Quyền | Params/body chính xác | Thành công |
|---|---|---|---|---|
| GET T | listAdminContent | M | q, published, status, category, limit, offset | 200 AdminEntryPage |
| GET K | getAdminContent | M | — | 200 AdminEntry |
| POST K/revisions | createRevision | M | {base_version:v?,data:Snapshot} | 201 Revision |
| GET R | getRevision | M | — | 200 Revision (preview) |
| PATCH R | updateRevision | M | {expected_hash:hash,data:Snapshot} | 200 Revision |
| POST R/review | reviewRevision | P | {decision:approve/reject,data_hash:hash,note:string?} | 200 Revision |
| POST K/publish | publishContent | P | {action:publish/republish,revision_id:uuid,expected_version:v?} | 200 PublishResult |
| POST K/unpublish | unpublishContent | P | {expected_version:v,reason:string} | 200 PublishResult |
| GET /events/public | streamPublicEvents | public | Last-Event-ID tùy chọn | 200 text/event-stream |
| POST R/submit | submitRevision | M | {data_hash:hash} | 200 Revision |
| GET K/revisions | listRevisions | M | status, before, limit | 200 RevisionPage |
| POST K/restore | restoreRevision | M | {revision_id:uuid,expected_version:v} | 201 Revision |

**Danh sách**: query đều tùy chọn. limit 1..100 mặc định 24, offset 0..10000 mặc định 0. q 1..100 sau trim, tìm literal không dấu theo key hoặc tên/title hiện hành và draft, escape ký tự LIKE. published boolean lọc cờ của chính dòng, không có projection tính false. status enum revision, lọc EXISTS. category là slug, chỉ cho type=product, lọc theo FK của bản hiện hành kể cả đang ẩn. Kết hợp AND, không nhân đôi item. Sắp key tăng dần, total trước offset. Trang quá cuối trả items rỗng, item không có revision không được liệt kê. Lịch sử sắp revision_no giảm dần. before int dương độc quyền, trả số cuối trang làm next_before nếu còn bản ghi, ngược lại null. Thay đổi xen kẽ có thể làm dịch offset, B tải lại danh sách sau ghi, history dùng before. Không cho sort tùy ý, tham số lạ/lặp → 422.

### 8.4 DTO và validation

Mọi trường trong mô tả DTO/body thành công và request bắt buộc, `?` nghĩa là nhận null. Mốc thời gian UTC ISO8601 đuôi Z. UUID dạng chuỗi chuẩn. Các object đầu vào đóng đệ quy, cấm khóa trùng, field lạ, ép kiểu lỏng, NaN và control char ngoại trừ newline/tab trong văn bản. Body ≤ 256 KiB UTF-8, chỉ application/json. Snapshot là oneOf sáu object theo type của path hoặc item đã resolve từ R, schema_version=1. Đối chiếu độ dài và null theo §5.2/5.3. Không lấy actor, tenant, quyền, trạng thái, version nội bộ hay slug dẫn xuất từ client.

- `AdminSummary` = {entity_type,entity_key,slug:string?,published:boolean,effective_visible:boolean,version:v?,open_draft_count:int,submitted_count:int,title_or_name:string,updated_at:ts,last_event_status:pending/delivered/failed?}. Title/name lấy từ live hoặc revision số lớn nhất khi chỉ có nháp. updated_at = thời điểm mới nhất giữa revision và publication. Đếm riêng status draft và submitted. last_event_status bằng last_event.status hoặc null. Slug = segment cho solution, slug cho loại khác. Khi chưa có publication, slug/version null, hai cờ false, live/current_revision_id/last_event null. `AdminEntryPage` = {items:AdminSummary[],total:int}. `AdminEntry` = AdminSummary + {live:Snapshot?,current_revision_id:uuid?,last_event:EventState?}. Live là nội dung cuối kể cả khi gỡ. GET K trả 404 nếu không có item. Lịch sử tải bằng endpoint riêng.
- `RevisionSummary` = {id,entity_type,entity_key,revision_no,base_version?,restored_from?,status,schema_version,data_hash,created_by?,updated_by?,created_at,updated_at,submitted_at?,reviewed_by?,reviewed_at?,review_note?} theo §5.3. `Revision` thêm {data:Snapshot}. `RevisionPage` = {items:RevisionSummary[],next_before:int?}. B hiển thị “hiện hành” theo current_revision_id và hai cờ, không dùng status để kết luận public.
- `PublishResult` = {entity_type,entity_key,slug,revision_id,version,published:boolean,action,occurred_at,event_id,propagation_status:"pending"}. Action là lệnh vừa ghi. Gỡ vẫn trả revision_id, published=false. Kết quả commit không chứng minh đã đồng bộ. `EventState` = {event_id:uuid,status:pending/delivered/failed,attempts:int,published_at:ts?,last_error:string?} trên version hiện tại, null nếu baseline hoặc hết retention. Không suy null là đã giao.
- Snapshot luôn **thay toàn bộ**, kể cả PATCH. Không merge với live. Tất cả loại có `seo_title?, meta_description?, social_image_url?, author_name?, source_note?, noindex` và các trường dưới. Key nằm ở path, không cho sửa. Slug chữ thường ASCII `^[a-z0-9]+(-[a-z0-9]+)*$`, product code `^[A-Za-z0-9_-]{1,20}$` giữ case và số 0 đầu. Không trim hay đổi khóa ngầm.

| Loại | Trường ngoài SEO |
|---|---|
| product | slug, gtin?, name, brand, company_code, category_slug, unit?, pack_size?, origin?, shelf_life?, purchase_url?, image?, ecatalogues:slug[] |
| category | name, description?, group_name?, brands_summary?, uses:string[], sort_order:int |
| recipe | title, cuisine?, dish_type?, station?, segments:string[], time_minutes?, level?, servings, image_url?, lead?, ingredients:[{name,quantity:number,unit,product_code?}], steps:string[], tips:string[] |
| article | title, summary?, image_url?, read_minutes?, body:Block[], product_slugs:slug[], recipe_slugs:slug[], hub_slug?, topic_slug?, sort_order:int |
| ecatalogue | name, segment_label?, tagline?, audience:string[], benefits:string[] |
| solution | name, ecatalogue_brand?, tagline?, image_url?, pains:Pain[], challenges:Challenge[], tool:{name,description}? |

`Block` = tuple [p/h/tip,string] hoặc [ul,string[]]. `Pain` = {title,pillar:string?,text}, `Challenge` = Pain + {context}. Text thuần 1..4000 ký tự nếu không có limit cụ thể, tên/tiêu đề NN không trắng. Mảng tối đa 200 phần tử mỗi cấp, cạnh duy nhất theo §5.3, thứ tự theo mảng. Article không hub có sort_order=0. Số int32, thời lượng/khẩu phần > 0, quantity > 0 tối đa 12 số nguyên và 3 số lẻ, không làm tròn. GTIN chuỗi 8/12/13/14 chữ số kiểm mod-10. FK tồn tại ngay ở draft. Submit, duyệt và phát hành phải kiểm đích đang công khai và link hợp lệ, trừ khi gỡ. Link cũ bị chặn không được tái công bố, phải sửa hoặc bỏ. Không nhận giá, raw HTML, search_text hay product_slug trong ingredient.

**Fixture test** (dữ liệu giả lập, không seed). Snapshot đầy đủ ở trạng thái draft, sau submit/approve dùng cùng id cho ví dụ publication và sự kiện ở §8.6.

```json
{
  "id": "7f1c2a9e-4d1b-4f6e-9a39-2b8f0c6d5e10",
  "schema_version": 1,
  "entity_type": "product",
  "entity_key": "03760137",
  "base_version": 1,
  "data": {
    "slug": "thit-heo-hop-classic-spam-198-g",
    "gtin": null,
    "name": "Thịt heo hộp Classic Spam 198 g",
    "brand": "SPAM",
    "company_code": "DT",
    "category_slug": "thit",
    "unit": "Hộp",
    "pack_size": "24 Hộp/thùng",
    "origin": "Mỹ",
    "shelf_life": "36 tháng",
    "purchase_url": null,
    "image": "/images/products/03760137.webp",
    "ecatalogues": [
      "global-selection",
      "hang-quen",
      "ke-vang",
      "nang-niu"
    ],
    "seo_title": null,
    "meta_description": null,
    "social_image_url": null,
    "author_name": null,
    "source_note": null,
    "noindex": false
  },
  "revision_no": 2,
  "status": "draft",
  "restored_from": null,
  "data_hash": "78def8aebeae211043ecb4f4468795efc63e72ce1bd54a4f1974552711631ee2",
  "created_by": "0b5e1c8a-2f4d-4a6b-8c1e-3d5f7a9b1c2d",
  "updated_by": "0b5e1c8a-2f4d-4a6b-8c1e-3d5f7a9b1c2d",
  "created_at": "2026-12-15T03:00:00Z",
  "updated_at": "2026-12-15T03:05:00Z",
  "submitted_at": null,
  "reviewed_by": null,
  "reviewed_at": null,
  "review_note": null
}
```

```json
{
  "entity_type":"product","entity_key":"03760137","slug":"thit-heo-hop-classic-spam-198-g",
  "published":true,"version":2,"action":"publish",
  "revision_id":"7f1c2a9e-4d1b-4f6e-9a39-2b8f0c6d5e10",
  "occurred_at":"2026-12-15T03:10:00Z",
  "event_id":"c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f","propagation_status":"pending"
}
```

### 8.5 Lỗi

Các operation mới trả `{detail:string,code:string,request_id:uuid}`, 409 stale có thêm `current_version:v?`, 422 thêm `fields:[{path:string,code:string}]` không echo input. Giữ detail lỗi cũ và mảng validation cũ. Middleware CSRF dùng detail cũ, client coi code/request_id vắng mặt là hợp lệ. Bổ sung field tùy chọn vào ApiError, giữ status/message và constructor cũ, giữ chuỗi header Retry-After, không retry POST bằng key mới.

| HTTP | Code và cách xử lý |
|---|---|
| 400 / 413 / 415 | invalid_request (JSON hỏng, key thiếu/sai), body_too_large, unsupported_media_type |
| 401 / 403 / 404 | unauthenticated, forbidden (kể cả self-review bị cấm), not_found (sai item/scope/ID), không lộ sự tồn tại qua lỗi |
| 409 | stale_version (expected khác), stale_revision (base cũ), hash_mismatch, invalid_transition, already_exists, idempotency_conflict, reference_hidden. B tải lại, không tự ghi đè |
| 422 | validation_error kể cả FK sai, tham chiếu trái loại, version âm, key ngoài miền, lý do gỡ trắng (1..500), reject thiếu note (1..1000) |
| 429 / 503 | rate_limited, unavailable, integrity_error, stream_unavailable. Retry-After giây, tôn trọng backoff. Sau khi mở stream chỉ ngắt và resync |

Đăng ký schemas, securitySchemes cookie, required headers, media type, enum, nullable union và responses trên OpenAPI cho từng operation. Lỗi auth trước lookup, kiểm replay sau auth trước so version, sau đó trạng thái/base/hash và tham chiếu. Không đưa stack, token hay PII vào lỗi.

**OpenAPI tự kiểm.** Khối JSON dưới đây là diff OpenAPI 3.1 của 12 operation, dùng path đầy đủ. `x-add-required` ánh xạ tên DTO sẵn có → trường bắt buộc bổ sung → tên schema sau khi ghép. `x-permissions` yêu cầu đồng thời các quyền liệt kê. §8.3–5 quy định các kiểm tra phụ thuộc DB, quyền, subtype theo path, checksum và chính sách URL mà schema tĩnh không chứng minh được. `origin` áp dụng cho ghi từ trình duyệt theo §8.9. DTO đọc quản trị có thể chứa link lịch sử bị chặn, không được phát lại khi chưa duyệt.

<details>
<summary>OpenAPI 3.1 · 12 operation đề xuất và cách dựng bản 42 operation để kiểm thử</summary>

<!-- A0-OPENAPI -->
```json
{
  "openapi": "3.1.0",
  "info": {"title":"FUDII A0 W1 contract delta","version":"0.3.0"},
  "x-base-version": "0.2.0",
  "x-add-required": {"ProductDetail":{"version":"Version"},"CategoryOut":{"version":"Version"},"RecipeDetail":{"version":"Version"},"ArticleDetail":{"version":"Version"},"EcatalogueOut":{"version":"Version","seo":"SeoOut"},"SolutionOut":{"version":"Version"}},
  "paths": {
    "/api/v1/admin/content/{type}": {
      "get": {
        "operationId": "listAdminContent",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Type"},{"$ref":"#/components/parameters/Query"},{"$ref":"#/components/parameters/Published"},{"$ref":"#/components/parameters/Status"},{"$ref":"#/components/parameters/Category"},{"$ref":"#/components/parameters/Limit"},{"$ref":"#/components/parameters/Offset"}],
        "responses": {
          "200": {"description":"AdminEntryPage","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/AdminEntryPage"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/content/{type}/{key}": {
      "get": {
        "operationId": "getAdminContent",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Type"},{"$ref":"#/components/parameters/Key"}],
        "responses": {
          "200": {"description":"AdminEntry","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/AdminEntry"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/content/{type}/{key}/revisions": {
      "post": {
        "operationId": "createRevision",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Type"},{"$ref":"#/components/parameters/Key"},{"$ref":"#/components/parameters/Origin"},{"$ref":"#/components/parameters/Csrf"},{"$ref":"#/components/parameters/Idempotency"}],
        "requestBody": {"required":true,"content":{"application/json":{"schema":{"$ref":"#/components/schemas/CreateRevision"}}}},
        "responses": {
          "201": {"description":"Revision","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/Revision"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "409": {"$ref":"#/components/responses/Conflict"},
          "413": {"$ref":"#/components/responses/TooLarge"},
          "415": {"$ref":"#/components/responses/UnsupportedMedia"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      },
      "get": {
        "operationId": "listRevisions",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Type"},{"$ref":"#/components/parameters/Key"},{"$ref":"#/components/parameters/Status"},{"$ref":"#/components/parameters/Before"},{"$ref":"#/components/parameters/Limit"}],
        "responses": {
          "200": {"description":"RevisionPage","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/RevisionPage"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/revisions/{id}": {
      "get": {
        "operationId": "getRevision",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Id"}],
        "responses": {
          "200": {"description":"Revision","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/Revision"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      },
      "patch": {
        "operationId": "updateRevision",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Id"},{"$ref":"#/components/parameters/Origin"},{"$ref":"#/components/parameters/Csrf"},{"$ref":"#/components/parameters/Idempotency"}],
        "requestBody": {"required":true,"content":{"application/json":{"schema":{"$ref":"#/components/schemas/UpdateRevision"}}}},
        "responses": {
          "200": {"description":"Revision","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/Revision"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "409": {"$ref":"#/components/responses/Conflict"},
          "413": {"$ref":"#/components/responses/TooLarge"},
          "415": {"$ref":"#/components/responses/UnsupportedMedia"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/revisions/{id}/review": {
      "post": {
        "operationId": "reviewRevision",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage","content:publish"],
        "parameters": [{"$ref":"#/components/parameters/Id"},{"$ref":"#/components/parameters/Origin"},{"$ref":"#/components/parameters/Csrf"},{"$ref":"#/components/parameters/Idempotency"}],
        "requestBody": {"required":true,"content":{"application/json":{"schema":{"$ref":"#/components/schemas/ReviewRevision"}}}},
        "responses": {
          "200": {"description":"Revision","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/Revision"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "409": {"$ref":"#/components/responses/Conflict"},
          "413": {"$ref":"#/components/responses/TooLarge"},
          "415": {"$ref":"#/components/responses/UnsupportedMedia"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/content/{type}/{key}/publish": {
      "post": {
        "operationId": "publishContent",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage","content:publish"],
        "parameters": [{"$ref":"#/components/parameters/Type"},{"$ref":"#/components/parameters/Key"},{"$ref":"#/components/parameters/Origin"},{"$ref":"#/components/parameters/Csrf"},{"$ref":"#/components/parameters/Idempotency"}],
        "requestBody": {"required":true,"content":{"application/json":{"schema":{"$ref":"#/components/schemas/PublishContent"}}}},
        "responses": {
          "200": {"description":"PublishResult","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/PublishResult"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "409": {"$ref":"#/components/responses/Conflict"},
          "413": {"$ref":"#/components/responses/TooLarge"},
          "415": {"$ref":"#/components/responses/UnsupportedMedia"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/content/{type}/{key}/unpublish": {
      "post": {
        "operationId": "unpublishContent",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage","content:publish"],
        "parameters": [{"$ref":"#/components/parameters/Type"},{"$ref":"#/components/parameters/Key"},{"$ref":"#/components/parameters/Origin"},{"$ref":"#/components/parameters/Csrf"},{"$ref":"#/components/parameters/Idempotency"}],
        "requestBody": {"required":true,"content":{"application/json":{"schema":{"$ref":"#/components/schemas/UnpublishContent"}}}},
        "responses": {
          "200": {"description":"PublishResult","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/PublishResult"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "409": {"$ref":"#/components/responses/Conflict"},
          "413": {"$ref":"#/components/responses/TooLarge"},
          "415": {"$ref":"#/components/responses/UnsupportedMedia"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/events/public": {
      "get": {
        "operationId": "streamPublicEvents",
        "security": [],
        "x-permissions": [],
        "parameters": [{"$ref":"#/components/parameters/LastEvent"}],
        "responses": {
          "200": {"description":"SSE","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"no-store"}},"X-Accel-Buffering":{"required":true,"schema":{"type":"string","const":"no"}}},"content":{"text/event-stream":{"schema":{"type":"string","description":"SSE frames per §8.6–7"}}}},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/revisions/{id}/submit": {
      "post": {
        "operationId": "submitRevision",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Id"},{"$ref":"#/components/parameters/Origin"},{"$ref":"#/components/parameters/Csrf"},{"$ref":"#/components/parameters/Idempotency"}],
        "requestBody": {"required":true,"content":{"application/json":{"schema":{"$ref":"#/components/schemas/SubmitRevision"}}}},
        "responses": {
          "200": {"description":"Revision","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/Revision"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "409": {"$ref":"#/components/responses/Conflict"},
          "413": {"$ref":"#/components/responses/TooLarge"},
          "415": {"$ref":"#/components/responses/UnsupportedMedia"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    },
    "/api/v1/admin/content/{type}/{key}/restore": {
      "post": {
        "operationId": "restoreRevision",
        "security": [{"Session":[]}],
        "x-permissions": ["content:manage"],
        "parameters": [{"$ref":"#/components/parameters/Type"},{"$ref":"#/components/parameters/Key"},{"$ref":"#/components/parameters/Origin"},{"$ref":"#/components/parameters/Csrf"},{"$ref":"#/components/parameters/Idempotency"}],
        "requestBody": {"required":true,"content":{"application/json":{"schema":{"$ref":"#/components/schemas/RestoreRevision"}}}},
        "responses": {
          "201": {"description":"Revision","headers":{"Cache-Control":{"required":true,"schema":{"type":"string","const":"private, no-store"}}},"content":{"application/json":{"schema":{"$ref":"#/components/schemas/Revision"}}}},
          "400": {"$ref":"#/components/responses/InvalidRequest"},
          "401": {"$ref":"#/components/responses/Unauthorized"},
          "403": {"$ref":"#/components/responses/Forbidden"},
          "404": {"$ref":"#/components/responses/NotFound"},
          "409": {"$ref":"#/components/responses/Conflict"},
          "413": {"$ref":"#/components/responses/TooLarge"},
          "415": {"$ref":"#/components/responses/UnsupportedMedia"},
          "422": {"$ref":"#/components/responses/InvalidInput"},
          "429": {"$ref":"#/components/responses/Throttled"},
          "503": {"$ref":"#/components/responses/Unavailable"}
        }
      }
    }
  },
  "components": {
    "securitySchemes": {"Session":{"type":"apiKey","in":"cookie","name":"fudii_session"}},
    "parameters": {
      "Type": {"name":"type","in":"path","required":true,"schema":{"$ref":"#/components/schemas/Kind"}},
      "Key": {"name":"key","in":"path","required":true,"schema":{"$ref":"#/components/schemas/Key"}},
      "Id": {"name":"id","in":"path","required":true,"schema":{"$ref":"#/components/schemas/Uuid"}},
      "Csrf": {"name":"x-fudii-csrf","in":"header","required":true,"schema":{"type":"string","const":"1"}},
      "Idempotency": {"name":"Idempotency-Key","in":"header","required":true,"schema":{"$ref":"#/components/schemas/Uuid"}},
      "Origin": {"name":"Origin","in":"header","required":true,"schema":{"type":"string","format":"uri"}},
      "LastEvent": {"name":"Last-Event-ID","in":"header","required":false,"schema":{"type":"string"}},
      "Query": {"name":"q","in":"query","required":false,"schema":{"type":"string","minLength":1,"maxLength":100}},
      "Published": {"name":"published","in":"query","required":false,"schema":{"type":"boolean"}},
      "Status": {"name":"status","in":"query","required":false,"schema":{"$ref":"#/components/schemas/RevisionStatus"}},
      "Category": {"name":"category","in":"query","required":false,"schema":{"type":"string","minLength":1,"maxLength":60,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$","description":"type=product only"}},
      "Limit": {"name":"limit","in":"query","required":false,"schema":{"type":"integer","minimum":1,"maximum":100,"default":24}},
      "Offset": {"name":"offset","in":"query","required":false,"schema":{"type":"integer","minimum":0,"maximum":10000,"default":0}},
      "Before": {"name":"before","in":"query","required":false,"schema":{"type":"integer","minimum":1,"maximum":2147483647}}
    },
    "responses": {
      "InvalidRequest": {"description":"InvalidRequest","content":{"application/json":{"schema":{"$ref":"#/components/schemas/InvalidRequest"}}}},
      "Unauthorized": {"description":"Unauthorized","content":{"application/json":{"schema":{"$ref":"#/components/schemas/Unauthorized"}}}},
      "Forbidden": {"description":"Forbidden","content":{"application/json":{"schema":{"$ref":"#/components/schemas/Forbidden"}}}},
      "NotFound": {"description":"NotFound","content":{"application/json":{"schema":{"$ref":"#/components/schemas/NotFound"}}}},
      "Conflict": {"description":"Conflict","content":{"application/json":{"schema":{"$ref":"#/components/schemas/Conflict"}}}},
      "TooLarge": {"description":"TooLarge","content":{"application/json":{"schema":{"$ref":"#/components/schemas/TooLarge"}}}},
      "UnsupportedMedia": {"description":"UnsupportedMedia","content":{"application/json":{"schema":{"$ref":"#/components/schemas/UnsupportedMedia"}}}},
      "InvalidInput": {"description":"InvalidInput","content":{"application/json":{"schema":{"$ref":"#/components/schemas/InvalidInput"}}}},
      "Throttled": {"description":"Throttled","content":{"application/json":{"schema":{"$ref":"#/components/schemas/Throttled"}}},"headers":{"Retry-After":{"required":true,"schema":{"type":"integer","minimum":1}}}},
      "Unavailable": {"description":"Unavailable","content":{"application/json":{"schema":{"$ref":"#/components/schemas/Unavailable"}}},"headers":{"Retry-After":{"required":true,"schema":{"type":"integer","minimum":1}}}}
    },
    "schemas": {
      "Version": {"type":"integer","minimum":1,"maximum":9007199254740991},
      "Uuid": {"type":"string","format":"uuid"},
      "Instant": {"type":"string","format":"date-time","pattern":"Z$"},
      "Digest": {"type":"string","pattern":"^[0-9a-f]{64}$"},
      "Text": {"type":"string","minLength":1,"maxLength":4000},
      "Kind": {"type":"string","enum":["product","category","article","recipe","ecatalogue","solution"]},
      "Key": {"anyOf":[{"type":"string","minLength":1,"maxLength":20,"pattern":"^[A-Za-z0-9_-]+$"},{"type":"string","minLength":1,"maxLength":120,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"}]},
      "RevisionStatus": {"type":"string","enum":["baseline","draft","submitted","approved","rejected"]},
      "DeliveryStatus": {"type":"string","enum":["pending","delivered","failed"]},
      "ProductSnapshot": {
        "type": "object",
        "additionalProperties": false,
        "required": ["slug","gtin","name","brand","company_code","category_slug","unit","pack_size","origin","shelf_life","purchase_url","image","ecatalogues","seo_title","meta_description","social_image_url","author_name","source_note","noindex"],
        "properties": {
          "slug": {"type":"string","minLength":1,"maxLength":160,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},
          "gtin": {"type":["string","null"],"minLength":1,"maxLength":14,"pattern":"^([0-9]{8}|[0-9]{12,14})$"},
          "name": {"type":"string","minLength":1,"maxLength":255,"pattern":"\\S"},
          "brand": {"type":"string","minLength":1,"maxLength":120},
          "company_code": {"type":"string","minLength":1,"maxLength":10},
          "category_slug": {"type":"string","minLength":1,"maxLength":60,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},
          "unit": {"type":["string","null"],"minLength":1,"maxLength":30},
          "pack_size": {"type":["string","null"],"minLength":1,"maxLength":60},
          "origin": {"type":["string","null"],"minLength":1,"maxLength":60},
          "shelf_life": {"type":["string","null"],"minLength":1,"maxLength":60},
          "purchase_url": {"type":["string","null"],"minLength":1,"maxLength":500,"pattern":"^https://"},
          "image": {"type":["string","null"],"minLength":1,"maxLength":300},
          "ecatalogues": {"type":"array","items":{"type":"string","minLength":1,"maxLength":60,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},"maxItems":200,"uniqueItems":true},
          "seo_title": {"type":["string","null"],"minLength":1,"maxLength":70},
          "meta_description": {"type":["string","null"],"minLength":1,"maxLength":170},
          "social_image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "author_name": {"type":["string","null"],"minLength":1,"maxLength":120},
          "source_note": {"type":["string","null"],"minLength":1,"maxLength":300},
          "noindex": {"type":"boolean"}
        }
      },
      "CategorySnapshot": {
        "type": "object",
        "additionalProperties": false,
        "required": ["name","description","group_name","brands_summary","uses","sort_order","seo_title","meta_description","social_image_url","author_name","source_note","noindex"],
        "properties": {
          "name": {"type":"string","minLength":1,"maxLength":120,"pattern":"\\S"},
          "description": {"type":["string","null"],"minLength":1,"maxLength":4000},
          "group_name": {"type":["string","null"],"minLength":1,"maxLength":120},
          "brands_summary": {"type":["string","null"],"minLength":1,"maxLength":200},
          "uses": {"type":"array","items":{"$ref":"#/components/schemas/Text"},"maxItems":200},
          "sort_order": {"type":"integer","minimum":-2147483648,"maximum":2147483647},
          "seo_title": {"type":["string","null"],"minLength":1,"maxLength":70},
          "meta_description": {"type":["string","null"],"minLength":1,"maxLength":170},
          "social_image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "author_name": {"type":["string","null"],"minLength":1,"maxLength":120},
          "source_note": {"type":["string","null"],"minLength":1,"maxLength":300},
          "noindex": {"type":"boolean"}
        }
      },
      "IngredientInput": {
        "type": "object",
        "additionalProperties": false,
        "required": ["name","quantity","unit","product_code"],
        "properties": {
          "name": {"type":"string","minLength":1,"maxLength":255,"pattern":"\\S"},
          "quantity": {"type":"number","minimum":0.001,"maximum":999999999999.999,"multipleOf":0.001},
          "unit": {"type":"string","minLength":1,"maxLength":60},
          "product_code": {"type":["string","null"],"minLength":1,"maxLength":20,"pattern":"^[A-Za-z0-9_-]+$"}
        }
      },
      "RecipeSnapshot": {
        "type": "object",
        "additionalProperties": false,
        "required": ["title","cuisine","dish_type","station","segments","time_minutes","level","servings","image_url","lead","ingredients","steps","tips","seo_title","meta_description","social_image_url","author_name","source_note","noindex"],
        "properties": {
          "title": {"type":"string","minLength":1,"maxLength":255,"pattern":"\\S"},
          "cuisine": {"type":["string","null"],"minLength":1,"maxLength":60},
          "dish_type": {"type":["string","null"],"minLength":1,"maxLength":60},
          "station": {"type":["string","null"],"minLength":1,"maxLength":60},
          "segments": {"type":"array","items":{"$ref":"#/components/schemas/Text"},"maxItems":200},
          "time_minutes": {"type":["integer","null"],"minimum":1,"maximum":2147483647},
          "level": {"type":["string","null"],"minLength":1,"maxLength":40},
          "servings": {"type":"integer","minimum":1,"maximum":2147483647},
          "image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "lead": {"type":["string","null"],"minLength":1,"maxLength":4000},
          "ingredients": {"type":"array","items":{"$ref":"#/components/schemas/IngredientInput"},"maxItems":200},
          "steps": {"type":"array","items":{"$ref":"#/components/schemas/Text"},"maxItems":200},
          "tips": {"type":"array","items":{"$ref":"#/components/schemas/Text"},"maxItems":200},
          "seo_title": {"type":["string","null"],"minLength":1,"maxLength":70},
          "meta_description": {"type":["string","null"],"minLength":1,"maxLength":170},
          "social_image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "author_name": {"type":["string","null"],"minLength":1,"maxLength":120},
          "source_note": {"type":["string","null"],"minLength":1,"maxLength":300},
          "noindex": {"type":"boolean"}
        }
      },
      "Block": {"oneOf":[{"type":"array","prefixItems":[{"type":"string","enum":["p","h","tip"]},{"$ref":"#/components/schemas/Text"}],"minItems":2,"maxItems":2},{"type":"array","prefixItems":[{"const":"ul"},{"type":"array","items":{"$ref":"#/components/schemas/Text"},"maxItems":200}],"minItems":2,"maxItems":2}]},
      "ArticleSnapshot": {
        "type": "object",
        "additionalProperties": false,
        "required": ["title","summary","image_url","read_minutes","body","product_slugs","recipe_slugs","hub_slug","topic_slug","sort_order","seo_title","meta_description","social_image_url","author_name","source_note","noindex"],
        "properties": {
          "title": {"type":"string","minLength":1,"maxLength":255,"pattern":"\\S"},
          "summary": {"type":["string","null"],"minLength":1,"maxLength":4000},
          "image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "read_minutes": {"type":["integer","null"],"minimum":1,"maximum":2147483647},
          "body": {"type":"array","items":{"$ref":"#/components/schemas/Block"},"maxItems":200},
          "product_slugs": {"type":"array","items":{"type":"string","minLength":1,"maxLength":160,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},"maxItems":200,"uniqueItems":true},
          "recipe_slugs": {"type":"array","items":{"type":"string","minLength":1,"maxLength":120,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},"maxItems":200,"uniqueItems":true},
          "hub_slug": {"type":["string","null"],"minLength":1,"maxLength":60,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},
          "topic_slug": {"type":["string","null"],"minLength":1,"maxLength":60,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},
          "sort_order": {"type":"integer","minimum":0,"maximum":2147483647},
          "seo_title": {"type":["string","null"],"minLength":1,"maxLength":70},
          "meta_description": {"type":["string","null"],"minLength":1,"maxLength":170},
          "social_image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "author_name": {"type":["string","null"],"minLength":1,"maxLength":120},
          "source_note": {"type":["string","null"],"minLength":1,"maxLength":300},
          "noindex": {"type":"boolean"}
        },
        "if": {"properties":{"hub_slug":{"type":"null"}}},
        "then": {"properties":{"topic_slug":{"type":"null"},"sort_order":{"const":0}}}
      },
      "EcatalogueSnapshot": {
        "type": "object",
        "additionalProperties": false,
        "required": ["name","segment_label","tagline","audience","benefits","seo_title","meta_description","social_image_url","author_name","source_note","noindex"],
        "properties": {
          "name": {"type":"string","minLength":1,"maxLength":120,"pattern":"\\S"},
          "segment_label": {"type":["string","null"],"minLength":1,"maxLength":200},
          "tagline": {"type":["string","null"],"minLength":1,"maxLength":4000},
          "audience": {"type":"array","items":{"$ref":"#/components/schemas/Text"},"maxItems":200},
          "benefits": {"type":"array","items":{"$ref":"#/components/schemas/Text"},"maxItems":200},
          "seo_title": {"type":["string","null"],"minLength":1,"maxLength":70},
          "meta_description": {"type":["string","null"],"minLength":1,"maxLength":170},
          "social_image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "author_name": {"type":["string","null"],"minLength":1,"maxLength":120},
          "source_note": {"type":["string","null"],"minLength":1,"maxLength":300},
          "noindex": {"type":"boolean"}
        }
      },
      "SolutionSnapshot": {
        "type": "object",
        "additionalProperties": false,
        "required": ["name","ecatalogue_brand","tagline","image_url","pains","challenges","tool","seo_title","meta_description","social_image_url","author_name","source_note","noindex"],
        "properties": {
          "name": {"type":"string","minLength":1,"maxLength":120,"pattern":"\\S"},
          "ecatalogue_brand": {"type":["string","null"],"minLength":1,"maxLength":120},
          "tagline": {"type":["string","null"],"minLength":1,"maxLength":4000},
          "image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "pains": {
            "type": "array",
            "items": {"type":"object","additionalProperties":false,"required":["title","pillar","text"],"properties":{"title":{"type":"string","minLength":1,"maxLength":4000,"pattern":"\\S"},"pillar":{"type":["string","null"],"minLength":1,"maxLength":4000},"text":{"$ref":"#/components/schemas/Text"}}},
            "maxItems": 200
          },
          "challenges": {
            "type": "array",
            "items": {
              "type": "object",
              "additionalProperties": false,
              "required": ["title","pillar","text","context"],
              "properties": {"title":{"type":"string","minLength":1,"maxLength":4000,"pattern":"\\S"},"pillar":{"type":["string","null"],"minLength":1,"maxLength":4000},"text":{"$ref":"#/components/schemas/Text"},"context":{"$ref":"#/components/schemas/Text"}}
            },
            "maxItems": 200
          },
          "tool": {"type":["object","null"],"additionalProperties":false,"required":["name","description"],"properties":{"name":{"type":"string","minLength":1,"maxLength":4000,"pattern":"\\S"},"description":{"$ref":"#/components/schemas/Text"}}},
          "seo_title": {"type":["string","null"],"minLength":1,"maxLength":70},
          "meta_description": {"type":["string","null"],"minLength":1,"maxLength":170},
          "social_image_url": {"type":["string","null"],"minLength":1,"maxLength":500},
          "author_name": {"type":["string","null"],"minLength":1,"maxLength":120},
          "source_note": {"type":["string","null"],"minLength":1,"maxLength":300},
          "noindex": {"type":"boolean"}
        }
      },
      "Snapshot": {
        "oneOf": [{"$ref":"#/components/schemas/ProductSnapshot"},{"$ref":"#/components/schemas/CategorySnapshot"},{"$ref":"#/components/schemas/RecipeSnapshot"},{"$ref":"#/components/schemas/ArticleSnapshot"},{"$ref":"#/components/schemas/EcatalogueSnapshot"},{"$ref":"#/components/schemas/SolutionSnapshot"}]
      },
      "CreateRevision": {"type":"object","additionalProperties":false,"required":["base_version","data"],"properties":{"base_version":{"anyOf":[{"$ref":"#/components/schemas/Version"},{"type":"null"}]},"data":{"$ref":"#/components/schemas/Snapshot"}}},
      "UpdateRevision": {"type":"object","additionalProperties":false,"required":["expected_hash","data"],"properties":{"expected_hash":{"$ref":"#/components/schemas/Digest"},"data":{"$ref":"#/components/schemas/Snapshot"}}},
      "SubmitRevision": {"type":"object","additionalProperties":false,"required":["data_hash"],"properties":{"data_hash":{"$ref":"#/components/schemas/Digest"}}},
      "ReviewRevision": {
        "oneOf": [
          {"type":"object","additionalProperties":false,"required":["decision","data_hash","note"],"properties":{"decision":{"const":"approve"},"data_hash":{"$ref":"#/components/schemas/Digest"},"note":{"type":["string","null"],"minLength":1,"maxLength":1000}}},
          {"type":"object","additionalProperties":false,"required":["decision","data_hash","note"],"properties":{"decision":{"const":"reject"},"data_hash":{"$ref":"#/components/schemas/Digest"},"note":{"type":"string","minLength":1,"maxLength":1000,"pattern":"\\S"}}}
        ]
      },
      "PublishContent": {
        "oneOf": [
          {"type":"object","additionalProperties":false,"required":["action","revision_id","expected_version"],"properties":{"action":{"const":"publish"},"revision_id":{"$ref":"#/components/schemas/Uuid"},"expected_version":{"anyOf":[{"$ref":"#/components/schemas/Version"},{"type":"null"}]}}},
          {"type":"object","additionalProperties":false,"required":["action","revision_id","expected_version"],"properties":{"action":{"const":"republish"},"revision_id":{"$ref":"#/components/schemas/Uuid"},"expected_version":{"$ref":"#/components/schemas/Version"}}}
        ]
      },
      "UnpublishContent": {"type":"object","additionalProperties":false,"required":["expected_version","reason"],"properties":{"expected_version":{"$ref":"#/components/schemas/Version"},"reason":{"type":"string","minLength":1,"maxLength":500,"pattern":"\\S"}}},
      "RestoreRevision": {"type":"object","additionalProperties":false,"required":["revision_id","expected_version"],"properties":{"revision_id":{"$ref":"#/components/schemas/Uuid"},"expected_version":{"$ref":"#/components/schemas/Version"}}},
      "AdminSummary": {
        "type": "object",
        "additionalProperties": false,
        "required": ["entity_type","entity_key","slug","published","effective_visible","version","open_draft_count","submitted_count","title_or_name","updated_at","last_event_status"],
        "properties": {
          "entity_type": {"$ref":"#/components/schemas/Kind"},
          "entity_key": {"$ref":"#/components/schemas/Key"},
          "slug": {"type":["string","null"],"minLength":1,"maxLength":160,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},
          "published": {"type":"boolean"},
          "effective_visible": {"type":"boolean"},
          "version": {"anyOf":[{"$ref":"#/components/schemas/Version"},{"type":"null"}]},
          "open_draft_count": {"type":"integer","minimum":0,"maximum":2147483647},
          "submitted_count": {"type":"integer","minimum":0,"maximum":2147483647},
          "title_or_name": {"type":"string","minLength":1,"maxLength":255,"pattern":"\\S"},
          "updated_at": {"$ref":"#/components/schemas/Instant"},
          "last_event_status": {"anyOf":[{"$ref":"#/components/schemas/DeliveryStatus"},{"type":"null"}]}
        }
      },
      "AdminEntryPage": {"type":"object","additionalProperties":false,"required":["items","total"],"properties":{"items":{"type":"array","items":{"$ref":"#/components/schemas/AdminSummary"},"maxItems":100},"total":{"type":"integer","minimum":0,"maximum":2147483647}}},
      "AdminEntry": {
        "type": "object",
        "additionalProperties": false,
        "required": ["entity_type","entity_key","slug","published","effective_visible","version","open_draft_count","submitted_count","title_or_name","updated_at","last_event_status","live","current_revision_id","last_event"],
        "properties": {
          "entity_type": {"$ref":"#/components/schemas/Kind"},
          "entity_key": {"$ref":"#/components/schemas/Key"},
          "slug": {"type":["string","null"],"minLength":1,"maxLength":160,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},
          "published": {"type":"boolean"},
          "effective_visible": {"type":"boolean"},
          "version": {"anyOf":[{"$ref":"#/components/schemas/Version"},{"type":"null"}]},
          "open_draft_count": {"type":"integer","minimum":0,"maximum":2147483647},
          "submitted_count": {"type":"integer","minimum":0,"maximum":2147483647},
          "title_or_name": {"type":"string","minLength":1,"maxLength":255,"pattern":"\\S"},
          "updated_at": {"$ref":"#/components/schemas/Instant"},
          "last_event_status": {"anyOf":[{"$ref":"#/components/schemas/DeliveryStatus"},{"type":"null"}]},
          "live": {"anyOf":[{"$ref":"#/components/schemas/Snapshot"},{"type":"null"}]},
          "current_revision_id": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "last_event": {"anyOf":[{"$ref":"#/components/schemas/EventState"},{"type":"null"}]}
        }
      },
      "EventState": {
        "type": "object",
        "additionalProperties": false,
        "required": ["event_id","status","attempts","published_at","last_error"],
        "properties": {
          "event_id": {"$ref":"#/components/schemas/Uuid"},
          "status": {"$ref":"#/components/schemas/DeliveryStatus"},
          "attempts": {"type":"integer","minimum":0,"maximum":2147483647},
          "published_at": {"anyOf":[{"$ref":"#/components/schemas/Instant"},{"type":"null"}]},
          "last_error": {"type":["string","null"],"minLength":1,"maxLength":500}
        }
      },
      "RevisionSummary": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id","entity_type","entity_key","revision_no","base_version","restored_from","status","schema_version","data_hash","created_by","updated_by","created_at","updated_at","submitted_at","reviewed_by","reviewed_at","review_note"],
        "properties": {
          "id": {"$ref":"#/components/schemas/Uuid"},
          "entity_type": {"$ref":"#/components/schemas/Kind"},
          "entity_key": {"$ref":"#/components/schemas/Key"},
          "revision_no": {"type":"integer","minimum":1,"maximum":2147483647},
          "base_version": {"anyOf":[{"$ref":"#/components/schemas/Version"},{"type":"null"}]},
          "restored_from": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "status": {"$ref":"#/components/schemas/RevisionStatus"},
          "schema_version": {"const":1},
          "data_hash": {"$ref":"#/components/schemas/Digest"},
          "created_by": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "updated_by": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "created_at": {"$ref":"#/components/schemas/Instant"},
          "updated_at": {"$ref":"#/components/schemas/Instant"},
          "submitted_at": {"anyOf":[{"$ref":"#/components/schemas/Instant"},{"type":"null"}]},
          "reviewed_by": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "reviewed_at": {"anyOf":[{"$ref":"#/components/schemas/Instant"},{"type":"null"}]},
          "review_note": {"type":["string","null"],"minLength":1,"maxLength":1000}
        }
      },
      "Revision": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id","entity_type","entity_key","revision_no","base_version","restored_from","status","schema_version","data_hash","created_by","updated_by","created_at","updated_at","submitted_at","reviewed_by","reviewed_at","review_note","data"],
        "properties": {
          "id": {"$ref":"#/components/schemas/Uuid"},
          "entity_type": {"$ref":"#/components/schemas/Kind"},
          "entity_key": {"$ref":"#/components/schemas/Key"},
          "revision_no": {"type":"integer","minimum":1,"maximum":2147483647},
          "base_version": {"anyOf":[{"$ref":"#/components/schemas/Version"},{"type":"null"}]},
          "restored_from": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "status": {"$ref":"#/components/schemas/RevisionStatus"},
          "schema_version": {"const":1},
          "data_hash": {"$ref":"#/components/schemas/Digest"},
          "created_by": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "updated_by": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "created_at": {"$ref":"#/components/schemas/Instant"},
          "updated_at": {"$ref":"#/components/schemas/Instant"},
          "submitted_at": {"anyOf":[{"$ref":"#/components/schemas/Instant"},{"type":"null"}]},
          "reviewed_by": {"anyOf":[{"$ref":"#/components/schemas/Uuid"},{"type":"null"}]},
          "reviewed_at": {"anyOf":[{"$ref":"#/components/schemas/Instant"},{"type":"null"}]},
          "review_note": {"type":["string","null"],"minLength":1,"maxLength":1000},
          "data": {"$ref":"#/components/schemas/Snapshot"}
        }
      },
      "RevisionPage": {"type":"object","additionalProperties":false,"required":["items","next_before"],"properties":{"items":{"type":"array","items":{"$ref":"#/components/schemas/RevisionSummary"},"maxItems":100},"next_before":{"type":["integer","null"],"minimum":1,"maximum":2147483647}}},
      "PublishResult": {
        "type": "object",
        "additionalProperties": false,
        "required": ["entity_type","entity_key","slug","revision_id","version","published","action","occurred_at","event_id","propagation_status"],
        "properties": {
          "entity_type": {"$ref":"#/components/schemas/Kind"},
          "entity_key": {"$ref":"#/components/schemas/Key"},
          "slug": {"type":"string","minLength":1,"maxLength":160,"pattern":"^[a-z0-9]+(-[a-z0-9]+)*$"},
          "revision_id": {"$ref":"#/components/schemas/Uuid"},
          "version": {"$ref":"#/components/schemas/Version"},
          "published": {"type":"boolean"},
          "action": {"type":"string","enum":["publish","unpublish","republish"]},
          "occurred_at": {"$ref":"#/components/schemas/Instant"},
          "event_id": {"$ref":"#/components/schemas/Uuid"},
          "propagation_status": {"const":"pending"}
        }
      },
      "InvalidRequest": {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["invalid_request"]}}},
      "Unauthorized": {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["unauthenticated"]}}},
      "Forbidden": {
        "oneOf": [
          {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["forbidden"]}}},
          {"type":"object","additionalProperties":false,"required":["detail"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000}}}
        ]
      },
      "NotFound": {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["not_found"]}}},
      "Conflict": {
        "oneOf": [
          {
            "type": "object",
            "additionalProperties": false,
            "required": ["detail","request_id","code"],
            "properties": {"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["hash_mismatch","invalid_transition","already_exists","idempotency_conflict","reference_hidden"]}}
          },
          {
            "type": "object",
            "additionalProperties": false,
            "required": ["detail","request_id","code","current_version"],
            "properties": {"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["stale_version","stale_revision"]},"current_version":{"anyOf":[{"$ref":"#/components/schemas/Version"},{"type":"null"}]}}
          }
        ]
      },
      "TooLarge": {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["body_too_large"]}}},
      "UnsupportedMedia": {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["unsupported_media_type"]}}},
      "InvalidInput": {
        "type": "object",
        "additionalProperties": false,
        "required": ["detail","request_id","code","fields"],
        "properties": {
          "detail": {"type":"string","minLength":1,"maxLength":4000},
          "request_id": {"$ref":"#/components/schemas/Uuid"},
          "code": {"const":"validation_error"},
          "fields": {"type":"array","items":{"type":"object","additionalProperties":false,"required":["path","code"],"properties":{"path":{"type":"string","minLength":1,"maxLength":4000},"code":{"type":"string","minLength":1,"maxLength":4000}}}}
        }
      },
      "Throttled": {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["rate_limited"]}}},
      "Unavailable": {"type":"object","additionalProperties":false,"required":["detail","request_id","code"],"properties":{"detail":{"type":"string","minLength":1,"maxLength":4000},"request_id":{"$ref":"#/components/schemas/Uuid"},"code":{"type":"string","enum":["unavailable","integrity_error","stream_unavailable"]}}}
    }
  }
}
```

**Kiểm tra độc lập.** Trong môi trường backend từ `b2b/backend`, đặt `DATABASE_URL=sqlite://` và `REDIS_URL=redis://localhost:6379/0`. Chạy `python -X utf8 - ../docs/audits/A-data-api.md` với khối Python dưới đây trên stdin, không dùng `-O`. stdout là JSON OpenAPI ghép để so với app.openapi() của W1. Chỉ đọc schema, không ghi file hay đăng ký route.

```python
import json, re, sys
from pathlib import Path
from fastapi.openapi.models import OpenAPI
from app.main import app

md = Path(sys.argv[1]).read_text(encoding="utf-8")
fence = chr(96) * 3
delta = json.loads(md.split("<!-- A0-OPENAPI -->", 1)[1].split(fence + "json", 1)[1].split(fence, 1)[0])
base = app.openapi()
assert base["info"]["version"] == delta["x-base-version"] == "0.2.0"
doc = json.loads(json.dumps(base))
doc["info"]["version"] = delta["info"]["version"]

def operations(spec):
    return {(p, m): o["operationId"] for p, methods in spec["paths"].items()
            for m, o in methods.items() if m in {"get", "post", "patch", "put", "delete", "head", "options", "trace"}}

assert len(operations(base)) == 30 and len(operations(delta)) == 12
assert not (base["paths"].keys() & delta["paths"].keys())
doc["paths"].update(delta["paths"])
for group, entries in delta["components"].items():
    target = doc["components"].setdefault(group, {})
    assert not (target.keys() & entries.keys())
    target.update(entries)
schemas = doc["components"]["schemas"]
for name, fields in delta["x-add-required"].items():
    model = schemas[name]
    for field, source in fields.items():
        assert field not in model["properties"] and source in schemas
        model["properties"][field] = {"$ref": "#/components/schemas/" + source}
        model["required"].append(field)

ops = operations(doc)
assert len(ops) == len(set(ops.values())) == 42
assert operations(base).items() <= ops.items()
for spec in (delta, doc):
    OpenAPI.model_validate(spec)
    for pointer in re.findall(r'"\$ref": "#/([^"]+)"', json.dumps(spec)):
        node = spec
        for part in pointer.split("/"):
            node = node[part]
print(json.dumps(doc))
```

</details>

### 8.6 Event schema (JSON Schema 2020-12)

**Envelope nội bộ** (dựng từ outbox và publication, không gửi nguyên văn):

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://fudii.local/schemas/events/envelope-v1.json",
  "type": "object",
  "required": ["event_id", "event_type", "schema_version", "aggregate_type", "aggregate_id", "aggregate_version", "occurred_at", "payload"],
  "additionalProperties": false,
  "properties": {
    "event_id": {"type": "string", "format": "uuid"},
    "event_type": {"type": "string", "pattern": "^(catalog\\.(product|category)|content\\.(article|recipe|ecatalogue|solution))\\.(published|unpublished)$"},
    "schema_version": {"const": 1},
    "aggregate_type": {"enum": ["product", "category", "article", "recipe", "ecatalogue", "solution"]},
    "aggregate_id": {"type": "string", "minLength": 1, "maxLength": 160},
    "aggregate_version": {"type": "integer", "minimum": 1, "maximum": 9007199254740991},
    "occurred_at": {"type": "string", "format": "date-time"},
    "correlation_id": {"type": ["string", "null"], "maxLength": 64},
    "payload": {
      "type": "object",
      "required": ["slug", "revision_id", "tags"],
      "additionalProperties": false,
      "properties": {
        "slug": {"type": "string", "minLength": 1, "maxLength": 160},
        "revision_id": {"type": "string", "format": "uuid"},
        "actor_id": {"type": ["string", "null"], "format": "uuid"},
        "tags": {"type": "array", "minItems": 1, "maxItems": 20, "uniqueItems": true, "items": {"type": "string", "minLength": 1, "maxLength": 200}}
      }
    }
  }
}
```

**Bản chiếu công khai** (dữ liệu SSE `data:`; chỉ 4 trường, không actor, không revision):

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://fudii.local/schemas/events/public-v1.json",
  "type": "object",
  "required": ["schema_version", "type", "slug", "version"],
  "additionalProperties": false,
  "properties": {
    "schema_version": {"const": 1},
    "type": {"enum": ["product", "category", "article", "recipe", "ecatalogue", "solution"]},
    "slug": {"type": "string", "minLength": 1, "maxLength": 160},
    "version": {"type": "integer", "minimum": 1, "maximum": 9007199254740991}
  }
}
```

**Yêu cầu revalidate** (backend → Web B2B):

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://fudii.local/schemas/revalidate-v1.json",
  "type": "object",
  "required": ["event_id", "tags"],
  "additionalProperties": false,
  "properties": {
    "event_id": {"type": "string", "format": "uuid"},
    "tags": {"type": "array", "minItems": 1, "maxItems": 20, "uniqueItems": true, "items": {"type": "string", "minLength": 1, "maxLength": 200}}
  }
}
```

Fixture mẫu (B/C dùng cho test, chỉ trong thư mục test):

```json
{
  "envelope": {
    "event_id": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
    "event_type": "catalog.product.published",
    "schema_version": 1,
    "aggregate_type": "product",
    "aggregate_id": "03760137",
    "aggregate_version": 2,
    "occurred_at": "2026-12-15T03:10:00Z",
    "correlation_id": null,
    "payload": {"slug": "thit-heo-hop-classic-spam-198-g", "revision_id": "7f1c2a9e-4d1b-4f6e-9a39-2b8f0c6d5e10", "actor_id": "f3862c01-0d34-475d-9708-ea007fd9ad01", "tags": ["catalog:brands","catalog:categories","catalog:products","category:thit","content:articles","content:ecatalogues","content:recipes","content:search","ecatalogue:global-selection","ecatalogue:hang-quen","ecatalogue:ke-vang","ecatalogue:nang-niu","index-entries","product:thit-heo-hop-classic-spam-198-g","public:shared"]}
  },
  "public": {"schema_version": 1, "type": "product", "slug": "thit-heo-hop-classic-spam-198-g", "version": 2},
  "revalidate": {"event_id": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "tags": ["catalog:brands","catalog:categories","catalog:products","category:thit","content:articles","content:ecatalogues","content:recipes","content:search","ecatalogue:global-selection","ecatalogue:hang-quen","ecatalogue:ke-vang","ecatalogue:nang-niu","index-entries","product:thit-heo-hop-classic-spam-198-g","public:shared"]}
}
```

**Bất biến ngoài schema.** `aggregate_type=kind`, `aggregate_id=key`, `aggregate_version=version`, occurred_at và revision_id từ publication. Actor nếu có phải khớp actor_id của publication, không dùng created_by của draft. Prefix catalog chỉ cho product/category, còn lại content. Tên SSE giữ event_type. `public` chỉ lấy {schema_version,type=kind,slug,version}, solution dùng segment. Validate trùng khớp trước gửi. Nội dung ẩn từ baseline chưa từng công khai không được gửi định danh qua SSE. Chỉ publication ngoài baseline sinh event. Trước XADD, nếu event bật đã lỗi thời hoặc đích không còn visible thì phát control frame resync_required (reason=stream_reset) thay định danh. Với gỡ, chỉ gửi *.unpublished khi có lần publish/republish cho cùng khóa đã qua policy, nếu không thì resync_required. ACK stream sau XADD theo §7.3, purge có trạng thái riêng. Kiểm lại trước gửi kể cả replay bằng truy vấn ngắn theo lô, không giữ session lúc chờ. Khi nghi ngờ trạng thái hoặc yêu cầu ẩn cả định danh, chỉ báo resync. Payload của thông báo nội dung chỉ có bốn trường.

**Đồ thị vô hiệu hóa.** Đường đọc chứa nội dung có thể gỡ luôn đi theo §8.1. Mọi bản cache phụ trợ phụ thuộc phải gắn `public:all`, nhóm danh sách tương ứng kể cả trang chi tiết, và tag đích trực tiếp nếu có. Mọi thay đổi bao gồm `index-entries` và `public:shared` (home, layout, liên hệ, điều hướng, sitemap, index-entries, llms.txt, metadata, JSON-LD, social và kết quả tool nếu có). Trang kết hợp lấy hợp nhóm của các nguồn đã đọc. Không cache truy vấn riêng tư.

| Nguồn | Nhóm bắt buộc ngoài public:shared và index-entries | Cạnh chi tiết bổ sung |
|---|---|---|
| product | catalog:products, catalog:brands, catalog:categories, content:ecatalogues, content:recipes, content:articles, content:search | product:slug, category:slug cũ/mới, ecatalogue:slug cũ/mới |
| category | catalog:categories và mọi nhóm product (kể cả phụ thuộc bắc cầu khi ẩn) | category:slug |
| recipe | content:recipes, content:articles, content:search, catalog:products | recipe:slug, product:slug cũ/mới |
| article | content:articles, content:hubs, content:search, catalog:products, content:recipes | article:slug, hub:slug và topic:hub:slug, product:slug và recipe:slug cũ/mới |
| ecatalogue | content:ecatalogues, catalog:products, content:articles, content:recipes | ecatalogue:slug |
| solution | content:solutions | solution:segment |
| company/hub/topic, đổi chính sách, restore DB | public:all | purge tất cả và buộc kết nối lại |

Tính cả hai phía **trước khi mất liên kết**, chỉ dùng slug chuẩn từ DB. Loại trùng, sắp ASCII. Nếu hơn 20 tag, tag dài hơn 200, không liệt kê được phụ thuộc hoặc không biết phiên bản graph → thay toàn bộ bằng `["public:all"]`, không cắt 20 phần tử đầu. B áp dụng tương tự khi gắn tag: mọi cache phải có public:all và nhóm của nguồn, khi quá giới hạn bỏ tag chi tiết trước, không đủ nhóm thì không cache. Schema chỉ kiểm shape, handler kiểm danh sách nhóm và prefix, không cho wildcard/path tùy ý.

### 8.7 Cổng phối hợp

**Thu hồi kể cả mất Redis.** B thay `PUBLIC_CACHE` cho mọi đường có dữ liệu thu hồi bằng đọc `no-store` từ primary qua API, dynamic render, `Cache-Control: private, no-store` cả HTML/RSC, search, sitemap, llms.txt và lỗi. Tắt prefetch/cache router cho dữ liệu này hoặc kiểm lại trước hiển thị, kể cả back/forward. C bypass proxy/CDN/service worker, loại bản static và purge bản cũ trước switch. Không stale-if-error hay fallback sang seed. Metadata và trang dùng cùng kết quả trong một request. Không nhúng tài sản phải thu hồi ở URL tĩnh bất biến, cần origin kiểm quyền hoặc BLOCKED Q12. Cache theo tag chỉ tăng tốc phần an toàn, không cấp quyền. Muốn cache nội dung sau này phải kiểm generation từ DB trước trả và chống fill cũ, qua review riêng.

Cam kết áp dụng cho lần đọc bắt đầu sau commit. Không thể thu hồi byte đã gửi, tab offline, ảnh đã tải hay index bên thứ ba. Tab mất kết nối ẩn phần chưa xác minh, refetch khi focus/pageshow và khi reconnect. Trong thời gian chờ relay, kiểm lại snapshot mỗi 30 s khi tab hiện (jitter, gộp tải, không giữ dữ liệu cũ khi lỗi). Đây là mục tiêu phát hiện thay đổi, không phải bảo đảm xóa lập tức trên thiết bị.

**SSE** `GET /api/v1/events/public` public, text/event-stream UTF-8, Cache-Control: no-store, X-Accel-Buffering: no. Không giữ DB session. Comment ping mỗi 20 s. Client dùng fetch streaming cùng origin theo B0 §5.3, đăng ký tên theo §8.6, thông báo đồng bộ là control frame độc lập.

```text
retry: 5000

: ping

id: 1765768200000-0
event: catalog.product.published
data: {"schema_version":1,"type":"product","slug":"thit-heo-hop-classic-spam-198-g","version":2}

id: 1765768205000-0
event: resync_required
data: {"schema_version":1,"reason":"cursor_expired"}

```

- Realtime dùng **một XREAD/process** qua redis.asyncio trên stream public, cursor độc lập giữa các process, không consumer group phát chia tải. Cursor là cặp uint64 Redis so theo số. XREAD BLOCK 10 s, socket timeout 15 s, COUNT 100. Đọc một lần, kiểm lô qua Core §3.2, chia sẻ frame immutable tới các socket, không query PG từng người. Tách pool đọc chặn khỏi pool replay và phiên. Giới hạn đồng thời replay 8/process, gộp yêu cầu cùng cursor, dư tải chuyển snapshot. Trước khi mở stream, 429 khi vượt quota, 503 khi đầy process, cả hai có Retry-After.
- Khi kết nối, đăng ký buffer trước rồi chụp high-water H tại reader (rỗng `0-0`). Replay đúng `(Last-Event-ID,H]` tối đa 200 bằng XRANGE exclusive, kiểm lại hiệu lực qua Core kể cả replay. Tiếp tục bản tin >H đã đệm, bỏ trùng ID. Lần đầu không có cursor dùng snapshot và nhận từ H. Cursor sai, mất do trim, sau H, reset hay >200 bản → control frame `resync_required` kèm id=H, reason=invalid_cursor/cursor_expired/stream_reset/overflow. Client mất cursor khi đổi leader vẫn an toàn nhờ snapshot mỗi open. Mất stream giữa chừng hoặc buffer tràn thì resync rồi đóng nếu không ghi kịp. Không dựa vào version liên tục. Khi reader khởi động lấy ID cuối làm H rồi đọc từ H. Sau mất kết nối, reset hoặc phát hiện trim vượt cursor, buộc resync mọi tab của process và lấy mốc mới. Kiểm mốc đầu/cuối khi đọc lại, kể cả lúc XREAD hết hạn.
- B đề xuất một leader/origin qua Web Locks + BroadcastChannel, nếu thiếu thì một kết nối/tab trong quota. Chỉ public mới phát liên tab. Leader thay thế phải lấy snapshot. Ping 20 s, C tắt buffering/nén và đặt proxy timeout ≥60 s. B đọc `: ping` bằng fetch, watchdog 45 s, lưu id sau frame hoàn chỉnh, chuyển cursor cho leader mới, gửi Last-Event-ID bằng header. Không thêm event heartbeat. Khi gặp 429/503 trước header SSE, tôn trọng Retry-After và thêm jitter. Lỗi mạng dùng exponential full jitter trần 30 s. Giới hạn gửi 5 s, queue ≤200 frame và ≤16 KiB/client, vượt thì resync hoặc ngắt, giải phóng subscription khi hủy. Backlog lớn không nhân bản 200 payload mỗi socket.
- B subscribe trước, tải snapshot ở mỗi open/resync, sau đó áp thông báo mới, bỏ trùng (type,slug,version) của nguồn. Khi gỡ ẩn ngay vùng chịu tác động. Tải lại cả view phụ thuộc khi version con không đổi. Bỏ phản hồi cũ nếu lần tải mới hơn đã bắt đầu. 404 bỏ dữ liệu, 5xx ẩn và thử lại. Mất Redis trước headers → 503, sau đó ngắt stream. Gộp refresh theo view, dàn đều tối đa 1 s khi khỏe, khi bão reconnect tách kịch bản phục hồi §12.4.

- **Revalidate** POST nội bộ tới origin cố định `WEB_B2B_INTERNAL_URL/api/revalidate`, không mang cookie. Chỉ chấp nhận ≤ 8 KiB JSON §8.6. Header `x-fudii-timestamp` Unix giây, `x-fudii-nonce` UUID mới mỗi lần gửi, `x-fudii-signature: sha256=<hex thường>`. HMAC-SHA256 với `REVALIDATE_SECRET` trên bytes UTF-8 của `timestamp+"."+nonce+"."` nối raw body đúng như gửi. B so hằng thời gian, lệch >300 s hoặc sai chữ ký → 401. Sau xác thực dùng Redis chung SET NX EX 610 theo nonce, lặp → 409, kho nonce lỗi → 503. Không parse và ký lại JSON. Redis mất nonce → xoay khóa hoặc chặn nhận trong 610 s trước khi mở lại. Schema sai → 422, tag ngoài allowlist → 400, thiếu secret → 503. 200 chỉ sau khi đã invalidate toàn bộ tag tại đích logic. Không đợi mọi replica. ACK mất gửi lại cùng event_id và nonce mới. C cung cấp HTTPS nội bộ, key riêng môi trường, đồng bộ thời gian và xoay khóa có cửa sổ chuyển tiếp. Không log body, chữ ký hay khóa.

### 8.8 Cổng kiểm thử

Ma trận bắt buộc §12.2. Chỉ bật giao diện publish khi API, worker, handler ký và các đường đọc an toàn cùng qua kiểm tra tích hợp.

### 8.9 Ranh giới bảo mật (đề xuất, C review)

| Bằng chứng và rủi ro | Kiểm soát bắt buộc |
|---|---|
| `auth/router.py`, `core/security.py`, `config.py`: session opaque Redis theo SHA-256, TTL 12 h, HttpOnly/Lax, Secure bắt buộc production | HTTPS, cookie host-only nếu có thể, giới hạn miền tin cậy Q16. Đổi token khi login/nâng quyền, hủy phiên cũ và mọi phiên khi khóa/hạ quyền qua auth epoch theo user trước khi cho kích hoạt lại. Theo C0, kho phiên lỗi đang có thể trả 500. A chuẩn hóa 503 unavailable cho private, login, logout khi không hoàn tất, không giả đã thu hồi hoặc fallback. Đây là diff lỗi hạ tầng cần test client cũ. Logout xóa cả key và cookie. Không token trong URL/localStorage |
| `core/middleware.py` yêu cầu `x-fudii-csrf: 1` nhưng chỉ kiểm Origin khi có | Giữ API cũ. Cookie write Admin mới bắt buộc cả header và Origin chính xác theo scheme/host/port, cấm null/thiếu và CORS wildcard. Internal revalidate chỉ ở Next nội bộ theo HMAC, không mở ngoại lệ cho router cookie |
| `auth/deps.py` cho pending qua current_user, `roles.py` cấp mọi Permission cho admin | Luôn require_permission và active, test quyền mới tường minh cả admin. Account signup chỉ public roles. Không lấy role/owner/approver từ request. Kiểm object sau khi resolve, không dùng ID biết trước làm quyền |
| Scope W1 toàn hệ thống cho đội biên tập, chưa có nhà cung cấp tự quản | Admin có M/P, staff M, còn lại không có. M cho xem toàn bộ nội dung biên tập và tạo/restore. Chỉ người tạo hoặc admin được sửa/submit draft. P cần Q1, cấm tự duyệt bản đã tạo/sửa bằng cách đối chiếu các actor create/restore/update/submit trong audit, cấm tự cấp P. Publish và republish cũng phải khác các actor soạn/sửa/nộp. Người duyệt có thể phát hành nếu còn P. Gỡ khẩn cấp chỉ P, bắt buộc lý do. Không mặc nhiên cấp staff quyền ghi tài khoản |
| `users/service.py` chọn membership đầu và đổi trạng thái cả org đó | Không nhận tenant_id/organization_id tùy ý. Trước W2 chọn org trong phiên qua membership active đã kiểm lại, dùng FK tenant §4.3 và filter cả list/count/export/job. Tách trạng thái tài khoản và doanh nghiệp, xử lý chuyển owner cuối cùng trong transaction, cấm xóa dây chuyền hồ sơ. Chưa chốt Q13 thì chặn thao tác đa org |
| JSON tự do có thể đưa trường cấm hoặc script vào bài, SEO và tool | DTO đọc và ghi tách riêng, không bind trực tiếp ORM, cấm extra ở mọi cấp. Escape output theo ngữ cảnh, render block bằng component an toàn, không HTML thô, escape `<` trong JSON-LD. Cấu hình CSP, không cho script/data URL. Duyệt văn bản, file và ảnh để loại giá sỉ/PII trước công khai, kiểm cả alt/snippet. Không chỉ quét tên trường |
| `catalog/schemas.py::allowed_purchase_url` lọc HTTPS/host, không xác minh quyền ảnh | Dùng parser duy nhất, chuẩn hóa hostname IDNA, khớp host hoặc ranh giới subdomain đã duyệt. Chặn userinfo, cổng lạ, query nhạy cảm, redirect ngoài danh sách, path traversal. Image chỉ asset nội bộ hợp lệ hoặc CDN HTTPS duyệt riêng. W1 không fetch URL do editor nhập. Với proxy ảnh/adapter tương lai kiểm từng redirect + DNS đích thực tại lúc kết nối, chặn loopback/private/link-local/metadata, giới hạn thời gian và bytes. Chỉ relay đến origin cấu hình, không theo redirect |
| Audit, lỗi 422, trace, receipt và retry có thể sao chép dữ liệu | Tách role migration/runtime/worker/purge, thu hồi UPDATE/DELETE/TRUNCATE audit và publication, worker chỉ đọc envelope và cập nhật cột relay. Audit thành công thiếu → rollback. Không log cookie, token, nonce, query, note, body hay URL có PII. Dùng route template và request ID, loại input khỏi lỗi. Mã hóa backup và hạn chế đọc snapshot/receipt. PII bị cấm trong nội dung trừ liên hệ doanh nghiệp đã được phép. Q7 quyết định thời hạn và quy trình xử lý yêu cầu xóa |
| AI/proxy công cụ không phải chủ thể duyệt | W1 không credential ghi cho AI. W3 cần cả capability agent và quyền user trên đối tượng, không chuyển cookie admin vào agent. Chỉ đề xuất nội dung qua đường riêng có provenance, không submit/approve/publish/restore, không SQL hay URL tùy ý. Đánh giá prompt injection và truy cập chéo tenant trước nối runtime |

Đề xuất đầu vào cho C kiểm tải: gateway theo IP tin cậy (chỉ nhận forwarded từ proxy được cấu hình), login 5 lần lỗi/phút trên cặp IP và tài khoản băm, ghi 30/phút/actor trong đó publish/gỡ 10/phút, đọc admin 120/phút/actor, public 120/phút/IP, SSE thử 5 kết nối/IP ở smoke, điều chỉnh cho NAT theo Q16 (kết hợp hạn mức mỗi phiên và trần process, không coi IP là danh tính). Dùng bộ đếm nguyên tử chia sẻ, 429 + Retry-After. Kho quota lỗi: khóa write/đăng nhập, public dùng trần tại proxy và vẫn kiểm PostgreSQL. Cần đo false positive với NAT, không ghi email trong key. Không dùng thông báo login để tiết lộ tài khoản.

### 8.10 Kế hoạch truy vấn và giới hạn tài nguyên

| Bằng chứng / giới hạn | W1 và điều kiện nâng cấp |
|---|---|
| `catalog/router.py::_category_out` gọi count từng dòng | Thay 1+N bằng một LEFT JOIN aggregate đã lọc visible theo category hoặc hai query cố định. Giữ count=0. Đếm brand từ cùng tập. Kiểm số query không tăng theo số danh mục |
| `search_products` tải hết rồi lọc JSON, cắt trang ở Python | SQL EXISTS theo revision hiện hành, không join nhân dòng. COUNT và page dùng cùng điều kiện và snapshot, sort name,code. Giữ query hiện tại, offset, limit và total. Kiểm page rỗng. Không tự đổi sang cursor. Lịch sử dùng index ngược UQ(item,revision_no) |
| `content/router.py` lọc ingredient trong Python, trả danh sách không phân trang | Resolve code/slug sang tập SKU visible, dùng EXISTS trên index ngược, hydrate con theo lô. Sort title,slug, search giữ ưu tiên article rồi recipe. Không đổi kích thước contract cũ. Mở endpoint trang riêng trước khi response vượt 1 MiB hoặc p95 vượt mục tiêu |
| Snapshot và các phiên bản cũ tăng theo lượt sửa | List chỉ lấy summary và counts, join trước với publication hiện hành, không trả tất cả lịch sử. Index có điều kiện cho queue. Kiểm bloat/WAL và autovacuum sau tải. Tách bảng/partition khi purge hay vacuum vượt cửa sổ bảo trì |
| LIKE chứa từ, NFD/normalize theo code hiện có | Chưa bật pg_trgm ở `0001`. Đo 130, 10k, 100k bản ghi tổng hợp bằng EXPLAIN (ANALYZE, BUFFERS), cả truy vấn phổ biến/hiếm, offset sâu, số query, ghi và khóa. Chỉ thêm GIN/trigram hoặc composite index khi p95 DB >100 ms và plan chỉ rõ scan/sort là nguyên nhân |
| Publication và JSON tương thích | Khóa đúng tập cũ/mới §7.2. Đo p95 chờ lock, deadlock, retry và số hàng bị ảnh hưởng khi gỡ cha. Nóng một hub thì bỏ mirror sau cửa sổ rollback thay vì tăng timeout |
| Dữ liệu tăng | Chỉ sau EXPLAIN thêm partial index product(category_slug,name,code) WHERE published nếu lọc category trội, đo thêm chi phí ghi. Giữ offset API cũ. Khi trang sâu vượt ngưỡng, mở diff keyset (name,code) với cursor ký ràng buộc bộ lọc và scope. Backfill 100, purge 500 tối đa/lô, checkpoint, điều tiết theo lag/WAL |
| Lịch sử và job | Index duy nhất theo scope, khóa lặp. Lấy job đến hạn bằng index partial theo status, next_attempt_at, id. Dùng paged reads, bỏ quét JSON. Không thay toàn ORM vì SSE |

**Sync, async và admission.** Stateless ở ranh giới request. Không sticky session hay lưu khóa/quyền ở RAM process. Khởi tạo engine, Redis, HTTP client sau fork, đóng khi drain. Một event loop/process async. Profile khởi điểm §12.4, không nhân process mặc định theo CPU mà bỏ qua DB/RAM.

- Query ngắn, SQLAlchemy sync và transaction §7 chạy trong thread giới hạn bằng semaphore **trước** offload. Một Session/request hoặc unit of work, không share thread, có rollback/close khi hủy. Không giữ thread hoặc checkout khi chờ stream/AI/HTTP. Event loop chỉ làm async network, SSE và timeout. CPU nặng sang Celery process. Chỉ thử async driver ở một đường đọc khi profile chứng minh thread chờ I/O chiếm ưu thế, phải giữ transaction/isolation và tổng budget kể cả pool mới.
- Ngân sách thử cho Catalog p95 300 ms: ingress và admission 30, chờ DB ≤40, query/gate 100, cache và serialize 50, transport 80 ms. Đây là phân bổ thời gian, không cộng percentile để kết luận đạt. Deadline server đọc 700 ms, chừa 100 ms đường truyền cho p99. Đặt statement timeout theo hạn còn lại và hủy query khi hết hạn. Mỗi process Core tối đa 2×pool request DB đang chờ hoặc phục vụ, chỉ pool slot cho thread thực thi, chờ một lần tối đa 40 ms kể cả checkout. Đầy quota user → 429, quá tải dịch vụ → 503 + Retry-After, không queue vô hạn. Giữ slot đọc khi ghi nhiều, không retry mutation thiếu key. Auth/hash có limiter CPU riêng. Không bọc cả handler async quanh SQL chặn.
- Cô lập pool Redis phiên/nonce, broker, stream và cache (không để eviction cache đẩy mất session/nonce). C đo memory và giới hạn thật. Cache timeout thử 20 ms rồi bypass, một probe half-open sau 5 s nếu 5 lỗi liên tiếp. Session lỗi trả 503, không giả 401. Mất Redis không được mở rộng tải PG vượt semaphore. Probe hiện tại §2 trả 503 nếu Redis lỗi. C cần tách readiness theo dependency của đường phục vụ để public Core còn nhận traffic khi PG khỏe. Giữ hành vi health cũ cho consumer cũ. Nếu chưa tách được thì chấp nhận 503 toàn tuyến. Khi drain, ngừng nhận request và claim mới, đóng SSE để nối lại, rollback việc chưa commit và trả connection.

**Cache nhiều lớp, chỉ bật sau khi đạt V1/E2/P1.** W1b mặc định no-store cho mọi dữ liệu có thể thu hồi. L0 dùng chung kết quả trong một request đã xác thực, kể cả SEO. L1 LRU giới hạn theo byte/process (thử 16 MiB, TTL 5 s). L2 Redis chỉ DTO public được phép, TTL 60 s ±20% jitter. L1/L2 ban đầu chỉ cho dữ liệu an toàn. Xem xét bật nội dung thu hồi được khi PG pool >60% kéo dài hoặc TTFB p95 >400 ms theo B, có đo lợi ích và chứng minh guard bên dưới. Không cache cookie, 403/404/5xx, preview, dữ liệu tenant, prompt hoặc kết quả tính riêng. Không stale-while-revalidate cho dữ liệu bị thu hồi.

1. Mọi reader xác minh generation từ **primary sau khi request bắt đầu**. Ghi thay đổi ảnh hưởng output, kể cả nguồn/ACL/cha, cùng transaction tăng bucket theo hash ổn định của (kind,key) modulo 32, khóa theo số tăng dần. Mỗi mutation chạm ít nhất bucket của nguồn. List, facet, search, sitemap, view ghép mặc định đọc cả 32 làm một vector trong một SELECT để chống phantom và quan hệ cũ/mới. Chỉ thu hẹp vector khi chứng minh tập phụ thuộc đầy đủ. Không dùng một counter toàn cục mỗi lần ghi. Mất update ngoài đường kiểm soát → vô hiệu cache trước sửa.
2. Khóa `pub:{restore_epoch}:{schema}:{locale}:{route}:{normalized_query_hash}:{hash(vector)}`. Chuẩn hóa cả filter, sort, offset/cursor, scope public và format. Epoch mới bắt buộc sau PITR/rollback trước traffic, xóa namespace cũ sau đó. Xác minh hiệu lực §8.1 từ PG, kể cả quyền hết hạn theo thời gian. TTL không vượt thời điểm hết quyền sớm nhất. Thiếu bằng chứng hoặc dependency động không thể kiểm tra rẻ → đọc trực tiếp có policy hoặc 503, không cache. Khi tất cả đầu vào và quyền khớp mới dùng payload. Cache hit vẫn tốn DB, đo thời gian giữ connection thực.
3. Khi miss, một leader theo đúng key trong process, liên process dùng lease ngắn Redis SET NX PX 1000 với token ngẫu nhiên, compare-and-delete. Waiter đợi tối đa 40 ms có jitter trong deadline, đọc lại key sau khi xác minh generation, nếu quá tải từ chối có kiểm soát. Owner dựng payload và vector cùng snapshot PG, khác vector ban đầu thì bỏ fill, kiểm lại trước ghi, chỉ ghi vào namespace đã đọc. Không giữ DB khi đợi Redis. Cache lỗi thì bypass có limiter. Purge tag §8.6 chỉ thu dọn, request sau commit không thể dùng namespace cũ.

### 8.11 Job và queue theo miền (khi có workload, không thêm bảng W1)

Mỗi service giữ job của mình. `jobs` có id UUID PK, scope_ref do server cấp (tenant + owner hoặc workspace riêng), actor_id, kind, request_key UUID, input_hash, state, attempt, lease_until?, deadline_at, next_attempt_at, progress_seq, percent?, result_ref?, error_code?, created_at, updated_at. UQ(kind,scope_ref,request_key), CHECK attempt/seq ≥0, percent 0..100 hoặc null. Index (scope_ref,created_at DESC,id), (state,next_attempt_at,id) cho pending và lease_until cho running. Kết quả và quyền nằm trong PG, không lấy Celery result làm nguồn chuẩn.

- Owner xác thực, tính hash, kiểm quota và trần backlog trước khi nhận. Cùng key/body → cùng job, khác body → 409. Tạo job queued + dispatch outbox trong một commit trước 202. Celery nhận đúng `execute_job(job_id: str)`, route theo allowlist kind của owner, metadata message_id/trace/schema_version=1 ở header, không có PII, secret hoặc quyền từ payload. `GET /api/v1/jobs/{id}` theo owner được định tuyến bởi loại job đã đăng ký (ID ngoài dạng `owner:uuid`, không dùng làm quyền) → {id,state,attempt,progress_seq,percent,result_ref,error_code,updated_at}, 404 nếu khác scope. Private no-store.
- Chuyển `queued → running → succeeded / failed / waiting_review`. Claim CAS tăng attempt, lease 30 s, heartbeat ≤10 s. Ghi tiến độ theo (job_id,attempt,seq) chỉ khi lease khớp, gộp tối đa 1 lần/s trừ terminal. Lỗi tạm → queued có backoff + jitter nếu còn deadline, không retry validation/deny. Sweeper thu hồi lease hết bằng CAS và dispatch lại nếu còn lượt và thời gian. Nếu quá hạn hoặc hết lượt thì failed, side effect chưa rõ thì waiting_review. Kiểm deadline cả khi còn queued. ACK sau commit, không giao đôi side effect. Timeout khi hệ thống ngoài có thể đã thực hiện → đối soát bằng operation key trước retry. Không xác định được thì chờ review.
- `waiting_review` nhả slot, chỉ resume khi có quyết định hợp lệ và còn quyền, tạo dispatch cùng commit. Đề xuất POST /api/v1/jobs/{id}/cancel cùng ACL và idempotency như lúc tạo, trả 202 khi đã yêu cầu hoặc 200 cho terminal. Cancel CAS từ trạng thái chưa kết thúc sang cancel_requested, hủy upstream và kiểm trước mọi side effect, cuối cùng cancelled. Nếu terminal thắng trước, trả trạng thái đó, không ghi đè hoặc hứa đảo hành động đã thực hiện. Chỉ worker đang giữ lease hoặc sweeper có fencing được finalize, đúng một terminal. Hủy không xóa usage đã phát sinh.

| Queue | Giới hạn khởi điểm để benchmark | Khi quá tải hoặc lỗi |
|---|---|---|
| relay, purge | Hai vòng relay ưu tiên §7.3. Purge theo lô, ưu tiên thấp | Không nhận AI hoặc batch. Đo backlog PG riêng, purge lỗi không giữ luồng phát |
| ai.interactive | 24 lượt gọi Gateway đồng thời toàn dịch vụ, ≤2/user, 4/tenant, ngoài DB. Hàng chờ ≤48, chờ slot ≤2 s. Tối đa 3 lần gọi gồm cả fallback trong deadline 60 s từ admission | Hết quota 429, không có slot hoặc Gateway bị ngắt 503 trước admission. Sau 202 trả trạng thái job thật. Không retry mù sau token đầu |
| ai.batch, seo | Process riêng khỏi interactive, prefetch 1, 1 job/process, deadline 300 s, tối đa 2 lần, hàng chờ ≤100/queue | Khi Core căng, dừng nhận thêm, không dùng slot tương tác |
| integration | Process riêng, tối đa 1 lô/shop, hàng chờ ≤100/shop, deadline 60 s/lô, 3 lần, tôn trọng Retry-After | Checkpoint cursor sau commit, mở circuit theo shop, tiếp tục shop khác |

Giới hạn là giả định Q16. C cấp route, prefetch, CPU/RAM, timeout mềm trước deadline để cleanup, hard timeout dự phòng sau đó, visibility timeout dài hơn hard timeout. A đặt deadline nghiệp vụ, semaphore có hạn, kiểm cancel và sweep. AI async chờ mạng ở executor riêng, không tạo 24 DB connection hoặc giữ 24 Celery process để đợi. Khi có nhiều executor, chia cứng slot theo process và tính cả rollout, không nhân trần toàn cục.

### 8.12 Nguồn tri thức chung, SEO/GEO/AEO

- Core dựng một bản đọc có kiểm quyền từ publication và các cạnh §5.3. Khóa thực thể ổn định `(kind,key)`, canonical theo route và origin đã duyệt, entity ID là canonical + fragment loại. Mỗi bản có version, revision_id nội bộ, published_at, updated_at, locale, title, summary, author công khai nếu được phép, robots, canonical, image và quan hệ product → supplier/category, recipe → ingredient → product, article → hub/topic/product/recipe. Không tự tạo giá, rating, tồn kho, tác giả, claim hay nguồn trích dẫn.
- SEO web, JSON-LD, llms.txt, MCP và câu trả lời AI dùng cùng nguồn. Hai index-entries hiện tại giữ DTO, chỉ trả đường canonical có hiệu lực, không noindex. lastModified lấy thời điểm thay đổi thực sự ảnh hưởng bản đọc (gồm quan hệ/cha vừa thay), không dùng giờ cron. Khi sitemap lớn thì đọc theo lô keyset (type,slug), snapshot nhất quán, chia theo nhóm ở B. Title/description mặc định lấy từ nội dung đã duyệt. Nguồn không rõ thì hiện thiếu, không tạo bằng chứng từ `source_note` chưa xác minh.
- Khi cần citation có kiểm chứng, Core thêm nguồn theo revision: source_id UUID, publisher, canonical_url đã duyệt, retrieved_at, verified_at?, valid_until?, rights_ref, digest và cờ revoked; nối UQ(revision_id,source_id,field_path). Không để URL nhập tự do trở thành lệnh fetch. Bằng chứng phục vụ câu trả lời gồm `{entity_type,key,version,field_path,source_id,url,as_of,verified_at}`. Trước xuất hoặc mở lại artifact kiểm hiệu lực, version, quyền Q4 và thời hạn. Đã gỡ/hết hạn hoặc thay version → bỏ trích dẫn, đánh dấu cần làm mới, không đưa bản cũ trở lại search hay prompt. Thay quyền nguồn cũng phải vô hiệu generation.
- W1 dùng SQL và quan hệ đã chuẩn hóa. W3 SEO chỉ tạo đề xuất có nguồn, không tự index/publish. Chưa cần vector DB hay đồng bộ thêm bản sao tri thức. Nếu sau này thêm search index, chỉ dùng danh sách ID ứng viên rồi kiểm lại Core trước trả cả count và snippet.

### 8.13 Shared Tool Registry, MCP và WebMCP

A giữ contract chung theo (name,version) gồm JSON Schema input/output đóng, permission, tenant_scope, allowed_agents, read/compute/side_effect, timeout, max_calls, provenance và handler domain. W1 giữ B làm chủ `tools.ts`, Zod `inputSchemaOf`, cách đăng ký từng trang và output hiện tại. Lấy fixture từ B, test parity trước khi nối thêm MCP. Không đưa giao thức MCP vào browser hoặc buộc WebMCP gọi thêm service.

| Tool giữ nguyên | Input hiện tại | Handler và output |
|---|---|---|
| search_products | query? ≤100, category? ≤60, brand? ≤120, limit 1..20 mặc định 10 | Catalog list → danh sách slug, name, brand, pack_size, origin, url |
| list_categories | {} | Catalog → slug, name, product_count, uses, url từng dòng |
| get_product_details / compare_products | slug 1..160 / slugs[2..4] cùng giới hạn | Một productFacts hoặc mảng đúng thứ tự, resolve theo lô. Whitelist name, brand, category, pack_size, unit, origin, shelf_life, gtin, distributor, url, purchase_url |
| get_purchase_link | slug 1..160 | {product,purchase_url,seller_website} theo Q3, thiếu link trả lỗi gợi ý get_business_contact như hiện tại, không đặt hàng |
| get_business_solution | business_type thuộc SOLUTION_SEGMENTS | name, tagline, tool, challenges(problem,context,solution), url |
| search_knowledge | query 2..100 | Tối đa 10 SearchHit kèm url hợp lệ |
| get_recipe | slug 1..120 | title, servings, time_minutes, steps, ingredients(name,quantity,unit,product_url?), url. Đích ẩn → null |
| calculate_food_cost / calculate_drink_cost | servings >0, target_cost_percent? trong (0,100), 1..50 ingredients {name 1..200,quantity ≥0,purchase_quantity >0,purchase_price ≥0} | Shared deterministic calculator cho MCP. B giữ tính cục bộ. So fixture làm tròn VND sau tính tổng chưa làm tròn, cost_per_serving, suggested_price_per_serving hoặc null và lines. Dữ liệu người dùng, không công bố hay lưu vào catalog |
| get_business_contact | {} | Chỉ thông tin doanh nghiệp được phép theo trường hiện tại, không lấy contact user |

MCP backend khi được mở: negotiate version/capabilities, `tools/list` lọc theo principal, `tools/call` kiểm tên/version và schema trước gọi handler, kiểm lại quyền/visibility sau gọi và trước trả structuredContent. Giới hạn đề xuất 4 tool/run, 2 song song, 2 s/lần trong deadline run. Không cấp tool SQL/HTTP tùy ý, checkout, đổi quyền, gửi bài hay tự phát hành. Tách quyền dịch vụ, actor và agent. Kể cả ID hợp lệ vẫn kiểm scope theo §3.2, không cho dùng tenant từ arguments. Công cụ riêng bổ sung sau qua version và gate khác. Reject input ngoài schema, audit kết quả/mã lỗi đã lọc, không ghi đối số nhạy cảm. Lỗi tool trả kết quả lỗi rõ, không giả dữ liệu. Không gắn citation bằng cách đổi output 11 tool cũ, truyền trong envelope nội bộ của run.

### 8.14 AI Workspace và cổng C (đề xuất W3)

Dùng một hợp đồng cho ba web. Prefix `/api/v1`, auth cookie, CSRF/Origin và Idempotency-Key cho mutation, object ACL cả khi replay, private no-store. Chỉ bật sau Q7/Q13/Q16 cho phạm vi tương ứng. Mặc định không guest khi chưa có chính sách. Không đưa endpoint W3 vào spec W1.

| Thao tác | Dữ liệu và kết quả tối thiểu |
|---|---|
| POST /ai/conversations | {workspace,agent_code} theo allowlist role → 201 {conversation_id,created_at}. Tenant lấy từ context |
| POST /ai/conversations/{id}/messages | {text,context_refs[],expected_sequence} → 202 {message_id,run_id,job_id,state,events_url}. Cùng transaction khóa conversation, kiểm sequence và budget, ghi message + run + job + dispatch. Một run chưa kết thúc/conversation lúc đầu, 409 nếu cạnh tranh, replay key cũ trả cùng ID |
| GET /ai/runs/{id} | Snapshot {state,last_sequence,final_message?,partial_text?,artifacts[],usage,allowed_actions[],error_code?}. Chỉ owner hoặc reviewer được cấp scope cụ thể |
| GET /ai/runs/{id}/events?after=N | Fetch streaming riêng có auth, cursor số theo run. Chỉ phát seq>N. Cursor ngoài retention → 409 resync_required trước headers, tải snapshot rồi nối từ last_sequence. Không đưa token vào query |
| POST /ai/runs/{id}/cancel | Yêu cầu dừng idempotent → 202 cancel_requested hoặc 200 nếu đã kết thúc. B hủy fetch **và** gửi cancel, mất socket không tự kết thúc job |
| POST /ai/runs/{id}/approvals | {artifact_id,version,digest,action,decision,expected_sequence} → 200 quyết định hoặc 409 khi stale/đã dùng. Chỉ chấp thuận đề xuất đúng phạm vi, không cấp quyền phát hành |

- Workspace giữ conversations(id,scope_ref,owner_id,agent_code,last_sequence), messages UQ(conversation_id,seq), runs(id,conversation_id,input_message_id,job_id UNIQUE,prompt_version,policy_version,deadline,state_seq), tasks UQ(run_id,step_no) với tool/call_id, state, input_digest và output_ref. Mỗi run có một job, lấy state từ job. Final message UQ(run_id) cho role final. Các FK cục bộ kèm scope_ref, index (scope_ref,owner_id,updated_at,id) cho history, không dùng tenant NULL chung giữa cá nhân. Mọi bảng nhạy cảm theo Q7, không lưu reasoning, credentials hoặc payload provider nguyên bản.
- `run_events` PK(run_id,seq) append theo CAS, gộp delta tối đa 100 ms/lần trước persist và emit. Frame {schema_version:1,run_id,seq,type,occurred_at,data}. Chỉ `run.started`, `tool.started`, `tool.completed`, `message.delta`, `artifact.ready`, `run.completed`, `run.failed`, `run.cancelled`. Data lần lượt chứa state, nhãn/call_id, outcome/call_id, text an toàn, artifact_ref, final_message_id + usage, error_code, lý do chuẩn hóa. Terminal và final nếu có ghi một lần cùng trạng thái job. Tách seq theo run khỏi last_sequence của conversation. Chỉ trả partial_text và final đã lọc, kiểm lại quyền các nguồn cả khi replay, che phần không xác minh được. Khi waiting_review, artifact.ready chỉ dẫn action, snapshot cho trạng thái. Khi reconnect lấy PG theo seq, Redis chỉ đánh thức, khử trùng trước nối chữ. Kiểm quyền mỗi lần nối, mỗi lô và trước trả artifact, đóng khi phiên bị thu hồi. Không giữ PG khi đợi model. Giới hạn riêng, queue đầy thì đóng và resume, không rơi dữ liệu bền vững.
- `artifacts` UQ(run_id,artifact_id,version) với kind, schema_version, digest, payload, sources[], as_of, allowed_actions[]. Phối hợp B cho ProductCardArtifact, CostBreakdownArtifact, CanvasPatchArtifact, SeoBriefArtifact, SeoDraftArtifact, ChecklistArtifact. Server validate theo kind/version, B từ chối loại lạ. Tham chiếu thay đổi → đánh dấu stale và kiểm §8.12, không tự apply. Approval UQ(run_id,artifact_id,version,action), gắn digest, actor, thời điểm, hết hạn và consumed_at. CAS một lần, kiểm lại ACL và hash. Người thật dùng lệnh Core M để chuyển đề xuất thành nháp với revision_id/data_hash, rồi duyệt theo Q1. Không chuyển quyền P vào AI. Thay nội dung hoặc quyền phải duyệt lại.
- A gọi đúng port C `stream(request: ModelRequest, cancel: CancelSignal) -> AsyncIterator[ModelEvent]`. Truyền request_id, messages đã tối thiểu hóa, prompt/skill version, tool allowlist, output schema, deadline và token budget. C map text delta, tool request, usage, typed final hoặc error; A kiểm schema và gọi registry, không chuyển tiếp lời gọi thô. C quản lý SDK, secret, routing và GPU. A hủy qua CancelSignal, ngừng tool sau cancel, không giữ SQL transaction trong stream.
- API-first. Chỉ dùng Serverless GPU nếu C xác thực đích, model có capability tương đương, policy dữ liệu và ngân sách cho phép, API lỗi tạm trước output/tool và còn lượt/deadline. Cùng run, attempt mới có provenance. Không fallback khi deny/validation, thiếu quyền, đã có side effect hoặc chưa rõ kết quả; không chuyển dữ liệu âm thầm. Không có đích hợp lệ → disabled/503 trước nhận hoặc failed sau 202.
- Usage ledger UQ(run_id,attempt,provider_call_id) giữ route, model, input/output tokens, đơn giá phiên bản, currency, cost decimal và trạng thái reserved/settled/unknown. Khóa budget theo tenant/user/kỳ, reserve tối đa trước gọi, cảnh báo ở 80%, chặn vượt hạn mức kể cả fallback. Settle theo usage thật đúng một lần, giải phóng phần dư sau đối soát. Hủy/time-out vẫn ghi chi phí đã phát sinh, thiếu usage giữ unknown để đối soát. Không lẫn giá sử dụng AI nội bộ với giá công khai.

## 9. Bảng duyệt một lần Q1–Q16

**Owner Decisions — 14/12/2026.** Owner duyệt Q1/Q5/Q10/Q11/Q12 theo phương án A0 và Q15 có điều kiện B/C xác nhận đúng SHA. B và C đã xác nhận `b6788109e67249cdefa726e2f64bb9f2112a5c0b` trên Issue #13, nên điều kiện review contract đã đáp ứng. Quyết định thiết kế không thay thế kiểm thử, phê duyệt rollout hoặc quyền merge. Các mã còn BLOCKED/TBD vẫn chặn đúng bước ghi ở cột cuối.

| Mã / trạng thái | Phương án đề xuất | Phạm vi ảnh hưởng |
|---|---|---|
| Q1 APPROVED | Staff soạn, admin độc lập duyệt và phát hành, người duyệt có thể phát hành. P được gỡ khẩn | Thiếu người độc lập thì dừng duyệt; S1 vẫn NOT RUN |
| Q2 BLOCKED | Loại lời hứa giá chưa xác minh, rà cả ảnh, SEO và tool. Luôn cấm giá sỉ công khai và checkout | Công bố nội dung chưa rà |
| Q3 TBD | Giữ ẩn 46 link Đồng Thắng tới khi xác minh host và đích mua | Chỉ chặn mở domain |
| Q4 BLOCKED | Duyệt theo khóa và hash cho nội dung, ảnh, liên hệ. Chỉ giữ bật nếu trước đó đã bật và có quyền | Switch dữ liệu thật. Không seed production |
| Q5 APPROVED | Một code = một SKU, một công ty, một link | Mô hình W1 được duyệt; nhiều offer cần quyết định sau và migration riêng |
| Q6 TBD | RFQ cần xác minh danh tính và đồng ý riêng khi chia sẻ lead | W2 chưa mở guest |
| Q7 BLOCKED | Receipt 24h, outbox đã giao 7 ngày, không tự xóa pending. Chủ dữ liệu chốt lịch lưu/xóa PII, revision, audit | Vận hành và purge dữ liệu thật |
| Q8 TBD | Mã số thuế tùy chọn, cảnh báo trùng, không gộp hay cấp quyền theo mã | Hoãn UNIQUE tới khi rõ pháp nhân/chi nhánh |
| Q9 BLOCKED | Chỉ bootstrap dev/CI, bỏ qua mọi khóa có sẵn, kể cả version 1 | Switch phải khóa seed/CLI cũ |
| Q10 APPROVED | Không xác minh được thì ẩn phần phụ thuộc và trả 503, không trả cache cũ | Hành vi W1 được duyệt; V1/E2 vẫn NOT RUN |
| Q11 APPROVED | Gỡ danh mục chỉ ẩn theo cha. Bật lại tự hiện sản phẩm vẫn đủ điều kiện §8.1, không bật lại sản phẩm đã gỡ riêng | B hiển thị ảnh hưởng trước khi xác nhận lệnh; V1 vẫn NOT RUN |
| Q12 APPROVED | Tối đa một topic/bài, segment là nhãn, hub và liên hệ quản trị theo đợt. Media thu hồi được phải qua origin kiểm quyền | Chặn tài sản thiếu cơ chế thu hồi; V1/E2 vẫn NOT RUN |
| Q13 TBD | Tách user/org, xác nhận membership khi đổi tenant, chuyển owner trong một giao dịch | W2 chưa mở đa tổ chức |
| Q14 BLOCKED | C đo RPO/RTO và thử restore, chủ dự án chốt cửa sổ khóa ghi và quay lui | Chuyển DB và bỏ cột cũ |
| Q15 APPROVED (điều kiện đã đáp ứng) | Diff 0.3.0, 12 operation, snapshot, SSE và HMAC được owner duyệt sau xác nhận B/C trên `b678810` | Freeze baseline sau merge A0; giữ runtime 0.2.0 trong W0, kiểm tương thích ở W1 |
| Q16 BLOCKED | C quản lý host, cookie, quota, tài nguyên, secret. Chủ dự án duyệt cấu hình | Mở ghi, SSE và relay trên môi trường đích |

### 9.1 Rủi ro P0 và điều kiện dừng

| Rủi ro | Chặn tại đâu | Bằng chứng cần có trước mở |
|---|---|---|
| Mất dữ liệu, ghi đè seed hoặc restore thiếu commit | §6 đóng writer, idempotent backfill, PITR đối soát | M1–M3 |
| Lộ nội dung đã gỡ, nháp, giá, dữ liệu tenant | §8.1, §8.7, §8.9 đọc từ nguồn, chặn cache, quyền theo đối tượng | V1, S1–S2, E2 |
| Sai người duyệt hoặc ghi đè khi đồng thời | §7 khóa, snapshot, receipt, kiểm quyền | R1–R3 |
| Mất sự kiện hoặc gửi giả | §7.3 và §8.7 outbox, fencing, xác thực và replay | E1–E2 |

Mỗi P0 đã có phương án. Không xem là đã khắc phục ở runtime khi chưa có kiểm thử tương ứng.

## 10. Bàn giao contract và dependency

So với A0 `040ff783dd35baa774e48c3d896400e04d6c73db`, giữ nguyên khối OpenAPI §8.5, 30 operation cũ + 12 mới, 11 tool và bốn trường thông báo nội dung. §3.1–2, §7.2–3, §8.7–14 và §12.4–5 bổ sung ranh giới dịch vụ, đổi cách giao sự kiện và thêm điều kiện đo. [B xác nhận](https://github.com/Dang123-ui/B2B_B2C/issues/13) và [C xác nhận](https://github.com/Dang123-ui/B2B_B2C/issues/13) contract trên **A0 SHA `b6788109e67249cdefa726e2f64bb9f2112a5c0b`**; Q15 đã đủ điều kiện xác nhận. Commit closure này chỉ cập nhật trạng thái quyết định và merge, không đổi payload contract §8.5–14. Baseline được freeze sau khi A0 merge vào main; W1 vẫn cần kiểm thử thực thi.

| Đối chiếu | Phần tiếp nhận | Cần xác nhận trên diff này |
|---|---|---|
| [B0 PR #20](https://github.com/Dang123-ui/B2B_B2C/pull/20) · head `acbe2b58e9cde41f9eadc4164663eba2e03a6aa5` | no-store, Q4/Q11, ghép tag cũ/mới, leader theo origin, SSR giới hạn fan-out, fixture V1 | **AGREED trên A0 `b678810`**: fetch SSE/ping/cursor/resync, 503 phiên, purge độc lập, SC-01/02/03 và workload 45/30/20/5. Trace GET/SSR, E2E 3 web/2 tab/nhiều replica và parity 11 tool là việc W1, NOT RUN; 8 event và artifact chi tiết đối chiếu trước W3 |
| [C0 PR #21](https://github.com/Dang123-ui/B2B_B2C/pull/21) · head `764af839394cc1dcf0a1261d13cd5b8b15ecf998` | relay_once, revalidate_once, execute_job, session_epoch, fencing và port Gateway | **AGREED trên A0 `b678810`**: relay wake-up + poll 100–250 ms, ACK sau XADD và purge độc lập, proxy SSE, 503 phiên, no-store, catalog_epoch và 8 AI event. HTTPS nội bộ, PG/Redis/FD, K3s và GPU là việc triển khai/đo W1/W3, NOT RUN |
| A + B + C | A giữ schema, API, shared api-client, policy và test domain. B giữ apps, Next handler, WebMCP client. C giữ runtime worker, K3s, CI/CD, secrets và Gateway | A cung cấp fixture, workload và metric theo SHA. B kiểm qua browser thật, C cấp proxy, môi trường và telemetry. Kịch bản smoke cũ không thay cho §12.4. Chốt xử lý 503 kho phiên trên API cũ bằng diff riêng trước bật hành vi đó. Không mở thêm route W2–W4 khi freeze W1 |

- **SC-01.** `catalog_epoch` là token opaque từ restore_epoch và vector generation §8.10. B không tự đọc DB, không dựa vào slug/version để tái sử dụng HTML. W1b `FEATURE_SHARED_CACHE=false`. Nếu trace xác nhận SSR gọi 5–7 lần/trang và trượt TTFB p95 400 ms, thử view tổng hợp home/product tại Core qua Gateway (mục tiêu 1–2 lần, SQL theo lô). Diff riêng phải chứng minh V1/E2, quyền và tính mới trên từng request trước khi chia sẻ cache hoặc thêm endpoint.
- **SC-02.** Chọn fetch streaming và wake-up sau commit theo B0 §5.3, giữ poll dự phòng. C xác nhận proxy không bỏ Last-Event-ID, Retry-After, ping và timeout.
- **SC-03.** Đề xuất trường tùy chọn trên snapshot run §8.14, `execution_status` thuộc queued/warming_up/running/fallback_active, `retry_after_ms` nguyên không âm. C ánh xạ cold_start → warming_up. Khi terminal bỏ hai trường, không thêm loại event. Trước admission trả 429 budget_exceeded hoặc 503 provider_unavailable. B không kéo dài deadline run hoặc hứa hủy miễn phí.

C chặn public tới handler revalidate và các route nội bộ, chỉ worker và Next nhận secret ký purge. B kiểm cả chữ ký, nonce và allowlist tag. Cân đối cùng ngân sách tài nguyên trên một máy. Nếu C chưa có đích GPU hợp lệ thì tắt fallback. Không để đường dự phòng trở thành dependency của Catalog.

## 11. Implementation roadmap và thứ tự merge đề xuất

Từng PR dựa trên main mới, một writer/file, có issue và `scope:approved` cho phần rủi ro cao. Tách merge khỏi bật traffic. Tên A1a/A1b dưới đây chỉ phân phần đề xuất cho A1, chưa tạo issue hoặc triển khai.

| Thứ tự | Phạm vi và dependency | Điều kiện qua bước |
|---|---|---|
| W0 | Owner đã duyệt Q1/5/10/11/12; Q15 có điều kiện đã được B/C xác nhận trên A0 `b678810`. A0 PR vào main trước; sau khi owner duyệt merge A0, B0/C0 đồng bộ main và chạy lại CI rồi mới đề nghị owner duyệt merge riêng | Review/CI A0 và phê duyệt merge vẫn cần. Không yêu cầu runtime W1 ở W0; không tự merge |
| W1 · A1a | Core expand/backfill/validate, policy và projection, Admin, transaction + outbox, OpenAPI/client và port relay có test độc lập. Merge contract/port trước adapter sử dụng | M1–M3, R1–R3, V1 và S1–S2 phần Core. Writer và switch còn khóa |
| W1 · C1a và B1 chuẩn bị song song | Sau freeze dùng fixture xây runtime, proxy, môi trường đo và handler/UI. Chỉ nối task vào port, consumer vào client sau merge A1a | C xác minh `relay_outbox(limit=10)` gọi port §7.3, không ghi trực tiếp DB Core. B kiểm client cũ/mới, preview, HMAC và no-store. Không import module từ nhánh khác |
| W1 · A1b rồi tích hợp B/C | Nối relay, Realtime, purge và quan sát failure. Merge adapter sau dependency tương ứng. Chạy chung trên staging cùng SHA | E1–E2, V1, S1–S2 và P1. Trước switch phải đạt §6, Q2/4/7/9/14/16 theo phạm vi, chủ dự án duyệt rollout. Contract DB sau cửa sổ rollback |
| W2 → W3 → W4 | W2 scope org và Planning/job sau Q6/13. W3 registry, Gateway C, AI Workspace và SEO với B sau khi duyệt policy, quota và retention. W4 adapter sau phê duyệt từng shop | §12.5 và đo lại §12.4 khi thêm workload. Chỉ tạo service, schema và OpenAPI mới ở wave có consumer |

## 12. Bằng chứng và ma trận nghiệm thu

### 12.1 Đã chạy trên code hiện có

Base và file nguồn theo §1. Vòng kiểm tra trước A0-FINAL dùng container tạm cùng network namespace cô lập, không mở port, PostgreSQL 17.12 trong tmpfs, Redis 7.4.12, mount backend read-only. Chỉ áp migration có sẵn lên DB tạm trống. Hai container đã dừng. Kết quả cũ có ghi nguồn riêng.

Đối chiếu A0-FINAL trên source hiện tại. `backend/app/core/db.py` dùng `create_engine(..., pool_pre_ping=True)` chưa ấn định budget §12.4. `backend/app/worker/celery_app.py` chỉ có lịch heartbeat 30 s. `apps/web-b2b/src/lib/webmcp/tools.ts` định nghĩa 11 tool §8.13. §10 ghi SHA tài liệu B/C dùng đối chiếu. Các phát hiện riêng của C về phiên chưa được A tái hiện trong vòng này.

| Kiểm tra | Trạng thái | Bằng chứng và giới hạn |
|---|---|---|
| Ruff và pytest tại `e7db462` (backend không đổi) | PASS | `ruff check .` All checks passed, `ruff format --check .` 52 files already formatted, `python -m pytest -q -p no:cacheprovider` 37 passed, 1 warning OpenTelemetry. SQLite + fakeredis, không chứng minh W1 |
| Lịch sử tại `2c52432` | PASS theo báo cáo cũ | `alembic heads` 0001, upgrade/down/up PG tạm và SELECT/EXPLAIN local §2. Không lặp downgrade hoặc truy cập DB dev vòng cuối |
| `alembic upgrade head`, `alembic check` | PASS | `Running upgrade -> 0001`, `No new upgrade operations detected.` trên PG tạm |
| `load_reference` hai lần + SELECT, EXPLAIN ANALYZE BUFFERS | PASS về số dòng | 130 products, 16 recipes, 13 categories, 9 articles, 3 hubs sau lần hai. Slug dùng ix_products_slug, LIKE chứa spam Seq Scan. Không kết luận bảo toàn chỉnh sửa |
| Đổi tên một Product, commit, nạp lại rồi refresh | **FAIL** | `manual_edit_overwritten True`. `seed/loader.py::_upsert` gán lại value. Khắc phục thiết kế §6, test M2 |
| Tắt category, gọi get_category và get_product | **FAIL** | Category 404, product vẫn trả category_name. `catalog/router.py::get_product` và `schemas.py::detail` đọc tên qua db.get không lọc. §8.1 V1 |
| Tắt product đang có trong recipe, gọi get_product và get_recipe | **FAIL** | Product 404, recipe vẫn trả slug. `content/router.py::get_recipe` trả ingredients JSON gốc. §5.3 và §8.1 V1 |
| Hai transaction PG giữ SELECT FOR UPDATE SKIP LOCKED | PASS cơ chế | Hai session chọn hai code khác nhau. Không kiểm lease, fencing hoặc publication W1 |
| `create_session → session_user_id → delete_session` và Redis Streams/NX | PASS cơ chế | Tra được user rồi mất phiên sau xóa. Hai client XREAD cùng ID nhận cùng dòng kế, SET NX EX 610 lần hai bị từ chối. Không kiểm HTTP/SSE/HMAC W1 |
| `app.openapi()` 0.2.0 | PASS | 30 operationId khác nhau, 0 tên thuộc tính schema chứa price/cost/gia_si. Không chứng minh an toàn văn bản, file hoặc output runtime |
| Kiểm tra nhất quán sau `9fdd8b2` | PASS | Khối §8.5 chạy với FastAPI từ nhánh #13. Bản ghép có 42 operation trên 40 path, giữ 30 operation gốc. Đã đối chiếu 12 operation với §8.3, kiểm 43 schema mới bằng Draft 2020-12, 7 khối JSON, fixture và ca âm §12.3. Không xác nhận hành vi W1 |
| UI/lint/build, render Mermaid, E2E W1 | NOT RUN | Không sửa ứng dụng, thiếu mermaid-cli, chưa có implementation W1 |

Ba FAIL đã tái hiện ở SQLite và PG bằng cách gọi hàm service/router trên fixture. Không gọi production. Các sửa đổi ở §5–8 là phương án thiết kế, lỗi trong code còn nguyên.

### 12.2 Bắt buộc triển khai sau freeze — tất cả NOT RUN cho W1

Chạy trên PG và Redis thật, DB/volume cô lập, backend và client build từ cùng SHA. Ghi lệnh, log đã lọc, số lượng trước/sau và kết quả từng trường hợp vào PR tương ứng. SQLite/fakeredis chỉ cho test nhanh.

| ID / owner | Thử nghiệm | Kết quả bắt buộc |
|---|---|---|
| M1 A+C | Fresh và upgrade 0001 có seed, dữ liệu ẩn, reference thiếu/trùng, topic bất nhất, crash giữa lô và chạy lại | Một head, ORM diff sạch, không bỏ dữ liệu, đối soát count/hash/cạnh §3, không event baseline. Lỗi chặn switch |
| M2 A | Chạy lại seed sau sửa version 1, version cao hơn, khi chỉ có nháp và khi đã gỡ. Thử bốn tổ hợp cờ gốc × quyền Q4 và manifest thiếu/sai hash. Ghi thiếu cờ, sai FK/UQ/CHECK, hai owner đồng thời, mất owner cuối, xóa cha | Không ghi đè hay tự công khai, DB từ chối vi phạm, giữ audit |
| M3 A+C | Lỗi DDL/timeout trước switch, dừng ứng dụng sau commit, restore backup + WAL sang DB khác, rollback reader rồi tiến lại | Không mất giao dịch đã xác nhận, không bật lại dữ liệu gỡ, giữ lịch sử/receipt/outbox, đo RPO/RTO |
| R1 A | Hai phiên cùng tạo mới, tranh số, sửa cùng hash, duyệt khi sửa, reject rồi thử submit lại cùng ID (409 invalid_transition), tạo draft ID mới trên base hiện tại rồi submit (200), đổi actor giữa phiên | Không trùng số, không duyệt nhầm nội dung, 403/409 đúng trường hợp |
| R2 A | Cùng expected_version khác key/revision, cùng key cùng/khác body, hai code tranh một slug (một 200, một 409 already_exists, snapshot và hash bên thua bất biến), hai item độc lập không chờ cùng khóa, cạnh cha/con đổi khi tính khóa, response mất sau commit, inject lỗi sau từng INSERT | Một publication/outbox/success audit mỗi chuyển đổi, replay cùng kết quả hoặc 409, rollback nguyên tử |
| R3 A+B | Từ baseline v1 duyệt nháp và publish v2, gỡ v3, republish v4, restore baseline vào draft base=4 rồi duyệt và publish v5. Thử restore khác item, gỡ baseline, stale base, FK ẩn và hash sai | Đúng chuỗi, một bản hiện hành, lịch sử dựng lại đủ quan hệ. Không phát hành baseline chưa duyệt hoặc public preview |
| V1 A+B | So OpenAPI cũ/mới, TS client cũ/mới, 11 tool thật. Gỡ rồi bật lại category có một con đang bật và một con gỡ riêng, chỉ con đủ quyền hiện lại và cả hai giữ version. Gỡ từng cha/con, kiểm list/count, detail, filter, search, gợi ý, hub, sitemap, HTML, RSC, JSON-LD, llms.txt, cache proxy và WebMCP | 30 operation cũ tương thích, 12 mới đúng schema/lỗi. Không giá, nháp, slug/link ẩn hoặc checkout. Kiểm cả GET mới và tab đang mở |
| S1 A+C | Ma trận mọi role/trạng thái, hai tenant, ID khác item, thiếu Origin/CSRF, cookie cũ sau khóa/đổi quyền, self-review, AI, quyền DB và quota song song, giả scope, sai audience, epoch cũ, Redis phiên hỏng | 401/403/404/429/503 đúng, không đổi ngoài phạm vi, không xóa/sửa audit, không PII log |
| S2 A+B+C | Field cấm lồng nhau, script/JSON-LD, redirect/IP nội bộ, HMAC body đổi, nonce lặp xuyên replica, timestamp lệch, tag lạ, thiếu secret | Không thực thi hoặc fetch tùy ý, từ chối theo §8.5 và §8.7, không purge trái phép |
| E1 A+C | Hai relay, mất wake-up, worker muộn, crash sau XADD hoặc HTTP, chết ở lần 10, Redis mất, purge treo và replay | CAS đúng lease, không có lần 11 tự động. Item khác tiến triển, cùng item không vượt bản lỗi. XADD không chờ ACK purge. Trùng không ghi đè bản mới, replay có audit |
| E2 A+B+C | Admin → PG → worker → 2 web replica + 2 Realtime + 2 tab. Thay cả liên kết cũ/mới, 20/21 tag, một replica lỗi, Redis/revalidate tắt, trim/restart, snapshot đua event, tab chậm, 4 ca leader B0 §5.3, cache miss đồng loạt và PITR đổi epoch | Vượt 20 dùng public:all, reconnect không bỏ bản mới, thu hồi không phục vụ stale ngay cả khi SSE hỏng. Kiểm proxy và UI thực |
| P1 A+B+C | §8.10 và §12.4, đo qua ingress, EXPLAIN, tranh lock, tenant, hủy và reconnect hàng loạt | Không N+1, pool và FD trở về nền, 429/503 khi overload, báo cáo từng SLO, SHA và giới hạn đo được |

### 12.3 Kiểm tra chéo tài liệu

Đọc các khối JSON trực tiếp từ Markdown. Ghép diff §8.5 với OpenAPI 0.2.0 trong bộ nhớ, kiểm tra 30 operation gốc và 12 operation mới, $ref, DTO, request và response mẫu. Kiểm SHA-256 snapshot v1, Draft 2020-12 kèm format, liên kết ID/slug/version/actor/tag và SSE. Thử thêm trường cấm, tag trùng/21 tag, version không hợp lệ. Kiểm 12 operationId không trùng, 11 tên tool khớp nguồn, các bảng Markdown, thứ tự mục và quan hệ chính giữa ERD với từ điển. Đây là kiểm tra tĩnh và đọc chéo, không phải chạy pseudocode hay migration mới.

### 12.4 Capacity Plan & Performance Budget — NOT RUN

**Giả định cho Q16.** U là số người hoạt động đồng thời trên ba web cộng lại. Phát tải theo lịch cố định từ máy ngoài VPS, không giảm tốc khi server chậm. Giả định 1 hành trình/20 s/người. Theo B0 §7.2, 45% catalog/landing SSR, 30% product/recipe detail SSR, 20% search/filter API, 5% Admin/Portal có auth. Trong nhóm cuối thử 2% ghi, trong số ghi 20% đổi visibility. Giả định K = 3 request Backend/trang SSR, 1 cho mỗi hành trình còn lại. RPS nền = U/20 × (0,75 × K + 0,25). Dùng trace của B hiệu chỉnh K và tách histogram Catalog theo route.

| U | Hành trình/s | RPS nền | SSE public 60% U | GET đồng bộ /s | Run AI/s | Run đang chạy | Tổng RPS vào |
|---|---|---|---|---|---|---|---|
| 1000 | 50 | 125 | 600 | 20 | 0,2 | 4 | 145,4 |
| 3000 | 150 | 375 | 1800 | 60 | 0,6 | 12 | 436,2 |
| 5000 | 250 | 625 | 3000 | 100 | 1 | 20 | 727 |

- Tính dư 1 GET/30 s mỗi tab hiện có SSE, 1 kết nối/người. AI trên conversation đã có, U/5000 run/s, trung bình 20 s/run gồm đợi tool → số run trung bình, mỗi run thêm 1 POST và 1 GET stream riêng. Tổng = nền + SSE/30 + 2 × run/s, chưa tính burst, reconnect và RPC. W1 bỏ cột AI khỏi tổng. Không quy đổi socket mở thành RPS. Với K=5 tải nền tăng lên 200/600/1000 RPS. Không cộng thêm traffic SSR đã tính trong K.
- Tại 5.000, thêm 150 chu kỳ ping/s, tối đa 4 tool/run trong kịch bản (4 gọi/s trung bình nếu dùng hết), xác minh quyền mỗi lô, 20 run phát liên tục ở 10 lô/s có thể thêm 200 lần ghi delta/s và 200 lần kiểm quyền/s. Đo riêng tải này, polling relay, verify theo process, SSR nhiều GET và retry, cộng vào tải từng owner. Đo lại với gateway chậm 40 s/run (nhu cầu 40 slot vượt 24), từ chối có giới hạn trước khi ảnh hưởng Core.
- Thử đổi nội dung chạm 10% tab trong 1 s (+60/180/300 GET), rồi chạm tất cả. Thử 100% U mở SSE, đồng bộ định kỳ U/30 và kết nối lại toàn bộ trong 10 s (handshake + snapshot thêm 200/600/1000 RPS trung bình). Đo riêng tab trùng, phân bố lệch process, client chậm và reset stream khi rollout.

**Trần thử nghiệm, C xác nhận trước chạy.** Ví dụ PostgreSQL cho phép 100 connection gồm dự phòng. Pool theo process, max_overflow=0. Chỉ khởi động miền đã mở, giảm trần hoặc chia lại nếu máy không đủ. Không tăng replica trước khi kiểm tổng mới.

| Chủ pool | Process × pool | Tối đa PG |
|---|---|---|
| Core gồm Identity và RPC | 4 × 8 | 32 |
| Planning, AI Workspace | 2 × 3 mỗi miền | 12 |
| Integration API | 1 × 2 | 2 |
| Worker ai.interactive, ai.batch, seo, integration | 4 × 2 | 8 |
| Relay, dispatcher/purge | 2 × 2 + 1 × 2 | 6 |
| Realtime public, MCP | không nối PG | 0 |
| Vận hành/migration, process chồng khi rollout | 4 + 16 | 20 |
| Tổng sử dụng tối đa / còn dự phòng | 100 | 80 / 20 |

- 725 request Core/s × 20 ms giữ PG một lần ≈ 14,5 connection bận trung bình. Đếm lại theo tổng thời gian checkout thực/request cả RPC, không dùng trung bình để kết luận p99. Cảnh báo thử ở 75% pool kéo dài 1 phút, giảm batch trước. Theo dõi từng process, queue wait, lock, CPU, RAM, IOPS, WAL, lag và event-loop lag.
- Thử 4 process Realtime × 1600 socket, 4 XREAD riêng + tối đa 32 kết nối replay. Tại 5000 socket, riêng queue 16 KiB cần trần khoảng 78 MiB, chưa tính TLS, TCP, proxy và runtime. C cộng FD hai đầu proxy, pool Redis phiên/nonce/cache/broker riêng, maxclients và phần dư cho drain vào manifest đo. Hết slot thì từ chối có kiểm soát, không giữ PG. Đo headroom khi mất một process.
- Realtime phân bổ 250 ms đánh thức, 150 ms claim/verify/XADD, 150 ms đọc/verify/fan-out, 1000 ms dàn refresh, 450 ms tải và hiển thị. Đo trực tiếp cùng event từ commit tới tab đang hoạt động thấy version mới hoặc ẩn đúng, ghi riêng tới lúc nhận SSE. Đồng bộ đồng hồ và ghi sai số. Mất event hoặc phải đợi poll 30 s là trượt mục tiêu khi khỏe.

**Quy trình và điều kiện đạt.**

1. C ghi SHA, cấu hình VPS thực (vCPU, RAM, disk, network), K3s, quota, số process, PG/Redis/broker, ingress/TLS, vị trí máy tạo tải. A chuẩn bị dữ liệu tổng hợp §8.10, nhiều tenant, hot key, trang sâu, cache lạnh/ấm và no-store. B đo 3 web qua proxy và kiểm E2E §12.2. Dùng nguồn IP phân bố thật và thử riêng NAT §8.9, không giả header để né quota. Smoke Compose chỉ kiểm đường đi.
2. Chạy E2E theo B0 với ramp 3/5/5 phút, giữ 15/15/10 phút. Đo ổn định Backend riêng với warm-up 10 phút, giữ 30 phút × 3 lần/mức, soak 2 giờ ở mức cao nhất đạt. Giữ cùng lịch, seed và dữ liệu để so AI tắt/bật, job nền và burst. Ghi offered/completed RPS, p50/p95/p99 mỗi route và tổng, hàng chờ, lỗi, số mẫu, oldest outbox, thời gian khôi phục. Bổ sung chuỗi publish có đánh dấu để đủ mẫu đo realtime. Tách overload, kill process, Redis down, purge hỏng, rollback khỏi plateau khỏe, công bố riêng mọi lần rớt.
3. Mỗi mức khỏe phải đạt Catalog **p95 ≤300 ms, p99 ≤800 ms**, realtime **p95 ≤2 s**, lỗi **<0,5%**. Đo API từ client qua ingress tới byte cuối, stream tính mở và đứt riêng. Mẫu số là toàn bộ request hợp lệ theo lịch, tính cả 429, 5xx, timeout, bị bỏ và sai kết quả, không che lỗi bằng retry. Không pool timeout, không tăng vô hạn backlog/FD, không lộ chéo tenant hoặc trả dữ liệu gỡ cho request mới kể cả lúc lỗi. AI bật và AI quá tải phải giữ SLO và thông lượng Core ở cùng tải hợp lệ. Nếu trượt, công bố nút thắt và mức đạt gần nhất, đo lại sau chỉnh. Chỉ xác nhận mức đã đo trên cấu hình tương ứng.

### 12.5 Nghiệm thu theo wave sau — NOT RUN

- W2 thử giao job hai lần, crash sau side effect, lease cũ, cancel đua complete và role bị thu hồi. Chỉ một kết quả có hiệu lực, progress tăng, không truy cập job khác scope.
- W3 chạy cùng fixture qua 11 WebMCP và registry, từ chối tool ngoài quyền, nguồn bị gỡ, artifact sai hash và approval dùng lại. Thử mất stream giữa delta, cancel lúc gọi tool, API lỗi trước/sau token đầu, GPU không đủ policy, đối soát usage trùng hoặc thiếu. Không tự duyệt, không ghi đôi, không rò dữ liệu, không nghẽn Core.
- W4 thử webhook trùng/đảo thứ tự, checkpoint sau crash, một shop bị throttle. Không tự sửa dữ liệu đã phát hành, shop khác vẫn tiến triển.

## 13. Trạng thái bàn giao

**READY FOR OWNER REVIEW; CHỜ PHÊ DUYỆT MERGE.** Owner đã duyệt Q1/5/10/11/12; điều kiện B/C của Q15 đã đáp ứng trên A0 `b678810`. PR A0 vào main trước; sau khi merge, B0/C0 đồng bộ main và kiểm tra lại CI trước khi xin duyệt merge. Các Q còn lại chặn đúng bước §9. Ba lỗi đã tái hiện ở §12.1 cần test hồi quy trước bật tính năng. W0 chỉ sửa A0. Chưa triển khai W1, chưa freeze baseline trên main, chưa xác nhận năng lực 1.000–5.000 người dùng. Môi trường một VPS, ngân sách tài nguyên và benchmark thực là điều kiện công bố tải.
