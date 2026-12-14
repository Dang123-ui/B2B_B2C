# A0 — Kiểm kê & thiết kế Database, API Contract, Event Contract (W0)

| | |
|---|---|
| Issue | [#13](https://github.com/Dang123-ui/B2B_B2C/issues/13) · Agent A (Data/API/backend) · Wave W0 |
| Base SHA | `363cb9c6d1a7ddff37a0bb680798598ae31e5170` (main sau PR #18) |
| Trạng thái | **Đề xuất — chờ chủ dự án duyệt, chờ B (#14) và C (#15) review contract.** Chưa phải quyết định đã chốt. |
| Migration head hiện tại | `0001` (một head duy nhất) |
| Contract đề xuất | API `0.3.0` (bổ sung, không phá vỡ `0.2.0`) · Event `schema_version: 1` |
| Phạm vi file | Chỉ thêm file này. Không sửa code backend, migration, `apps/**`, `packages/**`, Docker/CI. |

## Tóm tắt cho chủ dự án

1. Hệ thống hiện có **12 bảng** (1 migration `0001`), **30 endpoint** REST `/api/v1`, đăng nhập phiên Redis + 5 quyền định nghĩa trong code. Chưa có bản nháp/duyệt/xuất bản, chưa có outbox/sự kiện, chưa có cache backend; Web B2B đặt chu kỳ làm mới cache 300 giây.
2. Đề xuất W1 **nhỏ nhất đủ dùng**: thêm 3 bảng (`content_revisions`, `outbox_events`, `audit_logs`) và cột `version` cho 6 bảng nội dung công khai. **Không** tạo bảng song song cho sản phẩm/bài viết, **không** đổi khóa chính, **không** đổi API hiện có (chỉ thêm trường `version`).
3. Bản nháp nằm riêng trong `content_revisions`; bảng hiện có tiếp tục là "bản công khai". Vì vậy API công khai, sitemap, JSON-LD và 11 tool WebMCP **không cần sửa** và không thể lộ bản nháp.
4. Xuất bản = một transaction (ghi bản công khai + tăng `version` + outbox + audit). Worker (C) yêu cầu Web B2B (B) làm mới cache theo tag rồi báo cho tab đang mở qua SSE.
5. Có **10 câu hỏi nghiệp vụ** cần chủ dự án quyết định (mục 9), quan trọng nhất: ai được duyệt/xuất bản, link mua Đồng Thắng, dữ liệu tham khảo có được công bố không.

## 1. Phương pháp và nguồn

- Đọc: `CLAUDE.md`, `b2b/CLAUDE.md`, `b2b/AGENT_RULES.md`, `b2b/docs/coordination/*`, `b2b/docs/tasks/AGENT-A.md`, toàn bộ `b2b/docs/architecture/*` liên quan (DATABASE, CONTRACTS, BACKEND, SECURITY, INTEGRATIONS, PRODUCT_SCOPE, auth-and-routing, webmcp-tools, html-mapping, post-task-4-gap-analysis, ai-seo-growth-boundaries), ADR 0003/0004; toàn bộ `b2b/backend/app/**`, `alembic/**`, `tests/**`; `packages/api-client/src/index.ts`; `apps/web-b2b/src/lib/webmcp/tools.ts` (chỉ đọc).
- Dữ liệu: **chỉ dữ liệu local an toàn** — DB dev trên máy (chỉ chạy `SELECT`/`EXPLAIN`, không ghi), một PostgreSQL 17 tạm thời dựng riêng rồi xóa, và file seed `backend/app/seed/reference_data.json`. Không truy cập production.
- Issue liên quan còn mở: #14 (Agent B — B0), #15 (Agent C — C0). Không có PR đang mở tại thời điểm kiểm kê.

## 2. Kiểm kê hiện trạng

### 2.1 Runtime

| Thành phần | Thực tế (đã kiểm) | Ghi chú cho thiết kế |
|---|---|---|
| PostgreSQL | 17.12 (Alpine), extension duy nhất `plpgsql` | Chưa có `pg_trgm`, `pgvector`; không cần cho W1 |
| ORM/driver | SQLAlchemy 2.1.9 **đồng bộ (sync)** + psycopg 3.3.9; `create_engine`, `Session` mỗi request | Bộ kit giả định async/asyncpg → **giữ sync**, không đổi framework (AGENT_RULES §1) |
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
- Phiên: Redis lưu SHA-256 của token, TTL 12 h, quyền đọc lại từ DB mỗi request. CSRF: header `x-fudii-csrf: 1` + kiểm `Origin` cho mọi request ghi.
- Phạm vi dữ liệu doanh nghiệp: `primary_organization(user)` — không nhận `organization_id` từ client.

### 2.6 Cache, job, sự kiện

- Backend **không** cache đọc công khai. Web B2B cache fetch 300 s (ISR). NGINX không cache.
- **Không có** outbox, event, SSE, bảng job, idempotency key, audit log.
- Celery chỉ có `ping`/`heartbeat`; kết quả task trong Redis 1 h.

### 2.7 Kiểm thử hiện có (37 test, đều PASS — mục 12)

`test_auth.py` (đăng ký/duyệt/đăng nhập, timing, cookie, khóa tài khoản, CSRF), `test_permissions.py` (ma trận 6 role, cô lập doanh nghiệp, ẩn danh, 11 loại hình, Celery ping), `test_catalog_content.py` (tìm không dấu, lọc/phân trang, **không giá + link mua an toàn**, 404, recipe ↔ product, index-entries, seed idempotent), `test_config.py` (an toàn cấu hình production).
Chưa có: test contract snapshot OpenAPI, test unpublished không xuất hiện ở mọi endpoint công khai (mới có một phần), test trên PostgreSQL thật.

### 2.8 Nợ kỹ thuật đã thấy (không sửa ở W0)

| Vị trí | Hiện trạng | Ảnh hưởng | Đề xuất |
|---|---|---|---|
| `catalog/router.py::search_products` | tải mọi sản phẩm khớp rồi lọc eCatalogue + phân trang trong Python (đã có comment `shortcut:`) | O(n) mỗi request; ổn với 130 dòng (EXPLAIN: Seq Scan, 13 buffer) | Giữ tới ~1–2 nghìn sản phẩm; khi đó đưa phân trang/lọc vào SQL |
| `catalog/router.py::_category_out` | đếm sản phẩm từng danh mục (N+1: 14 truy vấn cho 13 danh mục) | nhỏ | Gộp `GROUP BY` khi chạm file ở A1 |
| `search_text LIKE '%x%'` | Seq Scan | ổn ở quy mô hiện tại | `pg_trgm` chỉ khi có số đo |
| `PublishableMixin.published` | mặc định ORM `True` | đường ghi nào quên đặt cờ sẽ công khai ngay | Dịch vụ xuất bản W1 luôn đặt tường minh; không đổi mặc định (seed dựa vào nó) |
| `seed/loader.py::_upsert` | ghi đè trực tiếp bản công khai, không tăng version, không phát sự kiện | chạy seed sau khi admin đã sửa sẽ **ghi đè** nội dung đã duyệt | A1: seed bỏ qua khóa đã tồn tại ở 6 bảng có `version` (xem Q9) |
| `recipes.ingredients[].product_slug` | slug sản phẩm chép vào JSON lúc seed | đổi slug sản phẩm → link công thức cũ | W1: slug **không đổi sau lần xuất bản đầu** |
| Duyệt/từ chối tài khoản | không có audit | khó truy vết | Có thể dùng `audit_logs` W1 (đụng module users — rủi ro cao, tách riêng) |

## 3. Đối chiếu bộ kit ↔ repo: KEEP / EXTEND / NEW / DEFER / TBD

Nguyên tắc: tái sử dụng bảng hiện có, không tạo bảng song song, chỉ thêm thứ W1 thật sự cần. "DEFER" = chỉ là thiết kế, không tạo bảng.

| Thực thể trong kit (`DATABASE.md`) | Trong repo | Quyết định | Wave | Lý do |
|---|---|---|---|---|
| users | `users` | **KEEP** | — | Đủ cho auth hiện tại; không có `auth_ref` |
| roles / permissions / role_permissions | `users.role` + `roles.py` | **KEEP** (bảng) · **EXTEND** (thêm quyền `content:publish` trong code) | W1 | Quyền tĩnh, 6 role; bảng quyền động chưa cần |
| organizations / memberships | như tên | **KEEP** | — | `tax_code` chưa unique → **TBD** Q8 |
| business_types | `business_types.py` (11 mã) | **KEEP** trong code | — | Kit nói 9; repo có 9 loại khách + `nha-may` + `chuyen-gia-khu-vuc` |
| business_profiles, locations | — | **DEFER** | W2+ | Chưa có nghiệp vụ |
| sessions / verification | Redis / — | **KEEP** / **DEFER** | — | Chưa có nhà cung cấp email/SMS |
| companies / suppliers | `companies` (PKG, DT) | **KEEP** — chính là "supplier" | — | Liên kết organization **DEFER** |
| brands | `products.brand` (chuỗi) | **DEFER** bảng | — | 21 giá trị, không có trang thương hiệu riêng |
| categories | `categories` (phẳng + `group_name`) | **KEEP** · **EXTEND** `version` | W1 | `parent_id` DEFER |
| products | `products` | **KEEP** · **EXTEND** `version` | W1 | Không đổi PK `code` |
| product_categories, product_skus, supplier_products, supplier_packaging | 1 sản phẩm = 1 SKU = 1 công ty, `purchase_url` đơn | **DEFER** | W4 | Chờ Q5 (một sản phẩm nhiều nhà cung cấp?) |
| media_assets, product_media, product_documents | `image` chuỗi đường dẫn tĩnh | **DEFER** | — | Chưa có upload |
| product_segments | `products.ecatalogues` (JSON) | **KEEP** | — | 116/130 có 4 eCatalogue |
| price_lists / price_records | — | **DEFER (bị chặn)** | — | ADR-02: không giá công khai; giá riêng cần chính sách |
| ranking_observations | — | **DEFER** | — | Chưa có dữ liệu bán (ADR-07) |
| content_items | các bảng `articles`, `recipes`, `ecatalogues`, `solutions`, `knowledge_hubs` | **KEEP** — không tạo bảng tổng | — | Tránh bảng song song |
| content_revisions | — | **NEW** `content_revisions` (đa hình, dùng cho cả product/category) | W1 | Một bảng thay cho 6 bảng revision |
| content_reviews, publications | — | **NEW (gộp)** vào `content_revisions` (người duyệt/xuất bản/thời điểm) + `audit_logs` | W1 | Ít bảng hơn, đủ truy vết |
| pages, page_sections, navigation_items | trang viết trong Next.js | **DEFER** | — | Không có CMS trang |
| collections / collection_products | `ecatalogues` + `products.ecatalogues` | **KEEP** | — | |
| recipe_ingredients | JSON `recipes.ingredients` | **KEEP** (JSON) | — | Bảng chuẩn hóa khi cần quy đổi đơn vị |
| content_relationships / sources | JSON slug + `source_note` | **KEEP** | — | |
| redirects | — | **DEFER** | — | W1 cấm đổi slug sau xuất bản |
| leads, consent_records, customer_requests, request_items, partner_*, business_plans, plan_versions, plan_items, outbound_clicks | — | **DEFER** | W2 (A2) | Cần Q6/Q7 (consent, retention) |
| agent_*, conversations, messages, ai_*, knowledge_*, seo_*, geo_*, distribution_jobs | — | **DEFER** | W3 (A3) | Chưa chọn provider (ADR-05) |
| integration_connections, external_*_mappings, webhook_events, sync_jobs, external_order_refs | `integrations/registry.py` (kiểm env) | **KEEP** registry · **DEFER** bảng | W4 | ADR-03 chưa có quyền Haravan |
| outbox_events | — | **NEW** | W1 | Bắt buộc cho publish → sự kiện |
| processed_events | — | **DEFER** | — | W1 không có consumer bền vững trong DB; consumer chống trùng bằng `version` |
| jobs | Celery result backend | **DEFER** | W2/W3 | W1 không có job do người dùng gửi |
| audit_logs | — | **NEW** (tối thiểu) | W1 | Ghi xuất bản/gỡ; yêu cầu bảo mật |
| analytics_events / facts | — | **DEFER** | W4 | Chưa có dữ liệu, consent |
| Redis cache-aside đọc công khai (BACKEND §4) | — | **DEFER** | — | Chưa có số đo cần; dùng làm mới cache theo tag của Next |

Đối chiếu endpoint trong kit (`CONTRACTS.md` §2):

| Kit | Repo | Quyết định |
|---|---|---|
| `GET /catalog/products`, `/{slug}`, `/categories`, `/brands`, `/index-entries` | đã có | **KEEP**; phân trang offset + `total` giữ nguyên (cursor **DEFER**); thêm `version` ở chi tiết |
| `GET /content/pages/{slug}` | — | **DEFER** (không có model trang) |
| `GET /content/articles`, `/recipes`, `/collections` | `/articles`, `/recipes`, `/ecatalogues` | **KEEP** (eCatalogue = collection) |
| `GET/PATCH /admin/products/{id}`, `POST /admin/content/{id}/revisions`, `review`, `publish`, `unpublish` | — | **NEW** W1, gộp chung một bộ route `/admin/content/{type}/{key}` cho 6 loại (mục 8.3) |
| `GET /events/public` | — | **NEW** W1 (A1b) |
| `GET /events/private`, `/jobs/{id}` | — | **DEFER** |
| `POST /solutions/food-cost` | tính ở frontend | **KEEP** ở frontend; endpoint backend **DEFER** tới khi cần lưu phương án (W2) |
| `/customer-requests`, `/admin/leads`, `/plans` | — | **DEFER** W2 |
| `/suppliers/purchase-links` | `purchase_url` trong chi tiết sản phẩm | **KEEP**; nhiều nhà cung cấp **TBD** Q5 |
| `/ai/*`, `/admin/seo/*`, `/integrations/*` | — | **DEFER** W3/W4 |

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

### 4.2 W1 đề xuất (chỉ phần thêm)

```mermaid
erDiagram
  users ||--o{ content_revisions : "created_by"
  users |o--o{ content_revisions : "reviewed_by, published_by"
  users |o--o{ audit_logs : "actor_id (null = he thong)"
  content_revisions }o..o| products : "entity_type=product, entity_key=code"
  content_revisions }o..o| categories : "entity_type=category"
  content_revisions }o..o| articles : "entity_type=article"
  content_revisions }o..o| recipes : "entity_type=recipe"
  content_revisions }o..o| ecatalogues : "entity_type=ecatalogue"
  content_revisions }o..o| solutions : "entity_type=solution"
  content_revisions |o..o{ outbox_events : "payload.revision_id"

  content_revisions { uuid id PK
    varchar entity_type
    varchar entity_key
    int revision_no
    bigint base_version
    varchar status
    jsonb data
    char data_hash
    uuid created_by FK
    uuid reviewed_by FK
    uuid published_by FK }
  outbox_events { uuid event_id PK
    varchar event_type
    varchar aggregate_type
    varchar aggregate_id
    bigint aggregate_version
    jsonb payload
    timestamptz published_at }
  audit_logs { bigint id PK
    uuid actor_id FK
    varchar action
    varchar resource_type
    varchar resource_id }
```

Đường nét đứt biểu diễn liên kết do dịch vụ kiểm tra. Mỗi revision chỉ nhắm đến một cặp `(entity_type, entity_key)`. Dòng đích có thể chưa tồn tại trước lần xuất bản đầu. Khi gỡ nội dung seed chưa có revision, `payload.revision_id` là `null`.
Sáu bảng công khai cùng thêm cột `version bigint NOT NULL DEFAULT 1 CHECK (version > 0)`.

### 4.3 Logic dài hạn (R2–R4)

Dùng sơ đồ logic ở `docs/architecture/DATABASE.md` §2 với các điều chỉnh bắt buộc khi tới wave tương ứng: `SUPPLIER` = `companies`; `PRODUCT` giữ PK `code`; `CONTENT_ITEM` = các bảng nội dung riêng; `CONTENT_REVISION/REVIEW/PUBLICATION` = `content_revisions` + `audit_logs`; `ROLE` là hằng trong code. Mỗi bảng R2+ cần issue + ERD vật lý riêng, không tạo trước.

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
| **W1** | `version` | bigint | NN | `1` (server) | CHECK `> 0`; tăng 1 mỗi lần xuất bản/gỡ |

### 5.2 Bảng hiện có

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
| `segments` | json | NN | `[]` | mã loại hình |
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
| `body` | json | NN | `[]` | khối `[loại, nội dung]` với loại `p`, `h` hoặc `ul` |
| `product_slugs`, `recipe_slugs` | json | NN | `[]` | |
| `hub_slug` | varchar(60) | null | | index, không FK (0 mồ côi) |
| `topic_slug` | varchar(60) | null | | |
| + Publishable (+ `version` W1) | | | | |

**`knowledge_hubs`** — module content · FOOD2BIZ · luôn công khai (không có `published`)
`slug` varchar(60) PK · `name` varchar(120) NN · `description` text · `image_url` varchar(500) · `topics` json NN `[{slug, name, articles[]}]` · + Timestamp. Không vào luồng biên tập W1 (DEFER).

**`ecatalogues`** — module content · FOOD2BIZ · Public khi published
`slug` varchar(60) PK · `name` varchar(120) NN · `segment_label` varchar(200) · `tagline` text · `audience` json NN · `benefits` json NN · + Publishable (+ `version` W1).

**`solutions`** — module content · FOOD2BIZ · Public khi published
`segment` varchar(40) PK (= mã loại hình) · `name` varchar(120) NN · `ecatalogue_brand` varchar(120) · `tagline` text · `image_url` varchar(500) · `pains` json NN · `challenges` json NN · `tool` json null · + Publishable (+ `version` W1).

### 5.3 Bảng mới W1

**`content_revisions`** — module content · FOOD2BIZ · **Internal** (bản nháp không bao giờ ra API công khai)

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| `id` | uuid | NN | ORM uuid4 | PK |
| `entity_type` | varchar(20) | NN | | CHECK ∈ (`product`,`category`,`article`,`recipe`,`ecatalogue`,`solution`) |
| `entity_key` | varchar(160) | NN | | khóa của dòng đích (`code`/`slug`/`segment`) |
| `revision_no` | integer | NN | | CHECK `> 0`; UQ(`entity_type`,`entity_key`,`revision_no`) |
| `base_version` | bigint | null | | `version` của bản công khai lúc tạo nháp; null = nội dung mới |
| `status` | varchar(20) | NN | `'draft'` | CHECK ∈ (`draft`,`approved`,`rejected`,`published`,`superseded`) |
| `data` | jsonb (SQLite: JSON) | NN | | chỉ các trường được phép sửa của loại đó (mục 8.4) |
| `schema_version` | smallint | NN | `1` | phiên bản cấu trúc `data` |
| `data_hash` | char(64) | NN | | SHA-256 (hex thường) của `json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")` |
| `created_by` | uuid | NN | | FK users ON DELETE RESTRICT |
| `reviewed_by` | uuid | null | | FK users RESTRICT |
| `reviewed_at` | timestamptz | null | | |
| `review_note` | varchar(1000) | null | | |
| `published_by` | uuid | null | | FK users RESTRICT |
| `published_at` | timestamptz | null | | |
| `created_at`, `updated_at` | timestamptz | NN | `now()` | |

Ràng buộc thêm:
- `UNIQUE (entity_type, entity_key) WHERE status = 'published'` — mỗi nội dung chỉ một revision đang là bản công khai.
- CHECK `status = 'draft' OR reviewed_by IS NOT NULL`; CHECK `status NOT IN ('published','superseded') OR published_at IS NOT NULL`.
- Index tra cứu dùng chính UQ `(entity_type, entity_key, revision_no)`. Không thêm index cho cột người thực hiện: user không bao giờ bị xóa (chỉ khóa), bảng nhỏ.

**`outbox_events`** — core · kỹ thuật · Internal

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| `event_id` | uuid | NN | ORM uuid4 | PK |
| `event_type` | varchar(80) | NN | | `<module>.<entity>.<action>` với `published` hoặc `unpublished` |
| `schema_version` | smallint | NN | `1` | |
| `aggregate_type` | varchar(20) | NN | | = `entity_type` |
| `aggregate_id` | varchar(160) | NN | | = `entity_key` |
| `aggregate_version` | bigint | NN | | CHECK `> 0` |
| `payload` | jsonb | NN | | theo schema mục 8.6; **không** PII/secret |
| `correlation_id` | varchar(64) | null | | |
| `created_at` | timestamptz | NN | `now()` | |
| `published_at` | timestamptz | null | | null = chưa chuyển xong |
| `attempts` | integer | NN | `0` | CHECK `>= 0` |
| `next_attempt_at` | timestamptz | NN | `now()` | |
| `last_error` | varchar(500) | null | | đã cắt ngắn, không chứa secret |

Ràng buộc: `UNIQUE (aggregate_type, aggregate_id, aggregate_version, event_type)` (chặn phát trùng sự kiện cho cùng phiên bản); index một phần `(next_attempt_at, created_at) WHERE published_at IS NULL`.

**`audit_logs`** — core · Internal · chỉ thêm, không sửa/xóa từ ứng dụng

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | bigint identity | NN | | PK, thứ tự ghi |
| `occurred_at` | timestamptz | NN | `now()` | |
| `actor_id` | uuid | null | | FK users RESTRICT; null = hệ thống |
| `action` | varchar(60) | NN | | `revision.create`, `revision.approve`, `revision.reject`, `content.publish`, `content.unpublish` |
| `resource_type` | varchar(40) | NN | | |
| `resource_id` | varchar(160) | NN | | |
| `outcome` | varchar(20) | NN | `'success'` | CHECK ∈ (`success`,`denied`,`failed`) |
| `correlation_id` | varchar(64) | null | | |
| `metadata` | jsonb | null | | ví dụ `{revision_id, version, self_review}`; không PII |

Index `(resource_type, resource_id, occurred_at DESC)`.

### 5.4 Truy vấn chính và index

| Truy vấn | Hình dạng | Index | Bằng chứng / kế hoạch |
|---|---|---|---|
| Chi tiết sản phẩm công khai | `WHERE slug = ? AND published` | `ix_products_slug` | EXPLAIN local: Index Scan, 1 buffer |
| Danh sách/tìm sản phẩm | `WHERE published AND search_text LIKE ...` | không | EXPLAIN: Seq Scan 130 dòng, 13 buffer — chấp nhận |
| Lịch sử revision của một nội dung | `WHERE entity_type=? AND entity_key=? ORDER BY revision_no DESC` | UQ `(entity_type, entity_key, revision_no)` | đo lại ở A1 |
| Revision đang công khai | `WHERE entity_type=? AND entity_key=? AND status='published'` | UQ một phần | |
| Hàng chờ duyệt (Admin) | `WHERE status IN ('draft','approved')` | không (bảng nhỏ) | thêm index khi > vài nghìn dòng |
| Relay lấy sự kiện | `WHERE published_at IS NULL AND next_attempt_at <= now() ORDER BY created_at LIMIT n FOR UPDATE SKIP LOCKED` | index một phần outbox | test trên PostgreSQL thật |
| Lịch sử audit một nội dung | `WHERE resource_type=? AND resource_id=? ORDER BY occurred_at DESC` | index audit | |

## 6. Kế hoạch migration W1 (`0002`, một head)

| Bước | Nội dung | Khóa bảng / rủi ro | Kiểm chứng |
|---|---|---|---|
| **Expand** | `ADD COLUMN version bigint NOT NULL DEFAULT 1` cho 6 bảng; `ADD CONSTRAINT ... CHECK (version > 0)`; `CREATE TABLE content_revisions, outbox_events, audit_logs` + index | PG 11+: thêm cột có mặc định hằng **không ghi lại bảng**. CHECK quét bảng (≤130 dòng). Bảng lớn trong tương lai: `NOT VALID` rồi `VALIDATE` ở bước sau | `alembic upgrade head` trên DB trống **và** trên DB có seed |
| **Backfill** | **Không cần**: mọi dòng hiện có nhận `version = 1`; revision chỉ được tạo khi có người sửa (dữ liệu nháp khởi tạo từ bản công khai) | — | đếm dòng trước/sau bằng nhau |
| **Validate** | Ràng buộc bảng mới tạo ở trạng thái hợp lệ ngay (bảng trống) | — | test constraint (status, unique một phần) |
| **Switch** | Ở A1, ghi nội dung chỉ qua dịch vụ xuất bản; seed bỏ qua khóa đã tồn tại ở 6 bảng có `version` | đường ghi cũ duy nhất là seed/CLI | test seed không ghi đè nội dung đã duyệt |
| **Contract** | **Không có ở W1.** Không xóa/đổi tên cột nào | — | — |

- `downgrade()` xóa 3 bảng và cột `version` — **mất dữ liệu revision/audit**; chỉ dùng ở dev/CI. Production không chạy downgrade tự động; khôi phục bằng backup (C review quy trình sao lưu `infra/`).
- Kiểu dữ liệu: dùng `sa.JSON().with_variant(JSONB, "postgresql")` để test SQLite vẫn chạy; index một phần khai báo cả `postgresql_where` và `sqlite_where`.
- Lệnh kiểm (theo CI hiện có): `alembic upgrade head && alembic downgrade base && alembic upgrade head`, thêm `alembic check` và một lần upgrade từ `0001` có seed.
- Việc này **chưa làm ở W0**; không chạy DDL nào lên DB dev.

## 7. Xuất bản, outbox, idempotency và đồng thời

### 7.1 Trạng thái revision

```text
draft ──approve(data_hash)──▶ approved ──publish(expected_version)──▶ published ──(revision khác được xuất bản)──▶ superseded
  │                                                                          ▲
  └──reject──▶ rejected                     republish khi đã gỡ: publish lại đúng revision đang "published"
```

- Chỉ sửa được khi `draft`. Duyệt phải gửi kèm `data_hash` người duyệt đã xem → duyệt đúng nội dung, sau duyệt revision **bất biến**.
- Gỡ xuất bản (`unpublish`): đặt `published = false`, tăng `version`, ghi audit + outbox; revision vẫn giữ `published` (nghĩa là "nội dung của bản công khai hiện tại"). Xuất bản lại = gọi publish với chính revision đó.

### 7.2 Transaction xuất bản (một commit, không gọi mạng)

```text
BEGIN
  SELECT dòng công khai FOR UPDATE                       -- null nếu nội dung mới
  SELECT revision WHERE id = revision_id AND entity_type = type AND entity_key = key FOR UPDATE
  nếu không khớp → 404 not_found
  if revision.status == 'published':
      nếu chưa thấy dòng đích, đọc lại FOR UPDATE sau khi lấy khóa revision
      if dòng.published and dòng.version == COALESCE(expected_version, 0) + 1:
          → trả kết quả hiện tại (replay idempotent, KHÔNG tạo sự kiện mới)
      if not dòng.published and dòng.version == expected_version:
          → xuất bản lại sau khi gỡ (chuyển đến kiểm tham chiếu)
      else → 409 stale_version
  kiểm: revision.status == 'approved'                   else 409 revision_not_approved
  kiểm: expected_version IS NOT DISTINCT FROM dòng.version (null nếu mới) → sai: 409 stale_version
  kiểm: revision.base_version IS NOT DISTINCT FROM dòng.version            else 409 stale_revision (phải tạo nháp mới)
  kiểm tham chiếu: danh mục/công ty tồn tại, product_code trong công thức tồn tại, hub tồn tại …
  module sở hữu áp dữ liệu (catalog.apply_published / content.apply_published):
      ghi trường, tính lại search_text, published = true, version += 1 (mới: version = 1)
  UPDATE revision khác đang 'published' → 'superseded'
  UPDATE revision này → 'published', published_by, published_at
  INSERT outbox_events (tags tính sẵn trong transaction)
  INSERT audit_logs (metadata gồm revision_id, version, event_id, thời điểm trả về)
COMMIT
```

- Khóa của publish là `(type, key, revision_id, expected_version)`. Lần đầu tạo mới gửi `expected_version: null`. Nếu gọi lại ngay, trả cùng `PublishResult` từ audit kể cả khi outbox đã dọn. Sau lần đổi version tiếp theo, yêu cầu cũ nhận 409. Gỡ bản công khai khóa cùng dòng, kiểm version và trạng thái, rồi ghi trong một transaction như mục 7.1. Gỡ lặp không tăng version hay tạo sự kiện thứ hai.
- Hai revision khác nhau cùng xuất bản trên một dòng đã có thì người sau nhận 409. Khi tạo mới, `FOR UPDATE` không khóa được dòng chưa tồn tại. Nếu trùng PK, rollback rồi đọc lại để phân biệt phát lại cùng yêu cầu với xung đột. Trùng slug với khóa khác → 409 `already_exists`.
- Module `content` sở hữu revision (theo ADR 0004) và gọi hàm công khai của `catalog` để áp dữ liệu sản phẩm/danh mục — không ghi thẳng bảng của module khác.

### 7.3 Chuyển sự kiện (relay) — A viết hàm, C chạy lịch

```text
tx1 (ngắn): chọn ≤ N sự kiện chờ FOR UPDATE SKIP LOCKED; đặt next_attempt_at = now() + 60 s (lease), attempts += 1; COMMIT
ngoài transaction, theo thứ tự created_at:
   1) POST revalidate tới Web B2B (ký HMAC, timeout 5 s)
   2) XADD fudii:events:public MAXLEN ~ 10000  (bản chiếu công khai)
tx2: thành công → published_at = now(), last_error = null
     thất bại  → next_attempt_at = now() + min(2^attempts, 300) s (+ jitter), last_error (cắt 500 ký tự)
```

- Giao **ít nhất một lần**: sập giữa chừng có thể phát trùng; consumer bỏ qua sự kiện có `version` ≤ bản đã thấy.
- Chỉ hoàn tất hoặc hẹn lại khi `event_id` và `attempts` vẫn khớp lần nhận việc và `published_at IS NULL`. Worker hết lease không được ghi đè kết quả mới. Kiểm lại lease trước khi gửi từng sự kiện trong lô.
- SSE báo thay đổi sau khi yêu cầu làm mới cache thành công. Tab đọc lại API không dùng cache, so phiên bản theo `(type, slug)` và ẩn nội dung khi nhận 404. Nếu nhận sự kiện gỡ, ẩn ngay trong lúc kiểm tra.
- Không bao giờ bỏ sự kiện: quá 10 lần vẫn giữ trạng thái chờ (giãn 5 phút) và hiện ở Admin (trường `last_event` mục 8.4) + metric (C).
- Dọn dẹp: xóa sự kiện đã chuyển quá 7 ngày (hàm của A, C lên lịch) — thời hạn chờ Q7.

### 7.4 Bảng lỗi và hậu quả

| Lỗi | Hậu quả | Xử lý |
|---|---|---|
| Rollback transaction xuất bản | Không có sự kiện, không đổi version | Test "rollback không phát sự kiện" |
| Revalidate lỗi kéo dài | `revalidate: 300` không bảo đảm nội dung cũ biến mất sau 5 phút | Retry, cảnh báo và kiểm tra trực tiếp trạng thái công khai trước khi phục vụ (Q10) |
| Redis Stream mất dữ liệu / cursor quá cũ | Tab không nhận sự kiện cũ | Gửi `resync_required`, client tải lại |
| Relay chạy 2 bản song song | Có thể giao trùng khi lease hết hạn | Test 2 worker trên PG, kể cả worker cũ trả kết quả muộn |
| API nhiều bản sao | Mỗi kết nối SSE tự `XREAD` stream (không dùng consumer group) | Test 2 API (C) |

## 8. Contract diff W1

Phiên bản API đề xuất `0.2.0 → 0.3.0`. Chỉ **bổ sung**, không đổi hay xóa trường/route hiện có; không trường giá; không checkout.

### 8.1 Giữ nguyên

Toàn bộ 30 operation ở mục 2.4 (đường dẫn, tham số, mã lỗi, `{"detail": ...}`) và 11 tool WebMCP. A1 thêm **test snapshot OpenAPI** để CI phát hiện thay đổi phá vỡ.

### 8.2 Bổ sung vào DTO công khai

| DTO (api-client) | Endpoint | Thêm |
|---|---|---|
| `Product` (`ProductDetail`) | `GET /catalog/products/{slug}` | `version: number` |
| `Category` | `GET /catalog/categories`, `/{slug}` | `version: number` |
| `Recipe` (`RecipeDetail`) | `GET /content/recipes/{slug}` | `version: number` |
| `Article` (`ArticleDetail`) | `GET /content/articles/{slug}` | `version: number` |
| `Ecatalogue` | `GET /content/ecatalogues[/{slug}]` | `version: number` |
| `Solution` | `GET /content/solutions[/{segment}]` | `version: number` |

Tool WebMCP chọn trường tường minh nên không bị ảnh hưởng. `ProductSummary`, `IndexEntry` không đổi.

### 8.3 Endpoint mới

`{type}` ∈ `product | category | article | recipe | ecatalogue | solution`; `{key}` = `code` (product), `slug`, hoặc `segment` (solution).

| Method & path · `operationId` đề xuất | Quyền | Mô tả | Thành công |
|---|---|---|---|
| `GET /admin/content/{type}` `?q&published&limit≤100&offset` · `listAdminContent` | `content:manage` | Danh sách cả bản ẩn, kèm số nháp đang mở | 200 `AdminEntryPage` |
| `GET /admin/content/{type}/{key}` · `getAdminContent` | `content:manage` | Bản công khai (kể cả đang ẩn) + version + danh sách revision + `last_event` | 200 `AdminEntry` |
| `POST /admin/content/{type}/{key}/revisions` · `createRevision` | `content:manage` | Tạo nháp `{base_version, data}` | 201 `Revision` |
| `GET /admin/revisions/{id}` · `getRevision` | `content:manage` | Xem nháp (dùng cho preview trong Admin), `Cache-Control: no-store` | 200 `Revision` |
| `PATCH /admin/revisions/{id}` · `updateRevision` | `content:manage` | Sửa nháp `{data, expected_hash}` (chỉ khi `draft`) | 200 `Revision` |
| `POST /admin/revisions/{id}/review` · `reviewRevision` | `content:publish` (**mới**) | `{decision: approve hoặc reject, data_hash, note?}` | 200 `Revision` |
| `POST /admin/content/{type}/{key}/publish` · `publishContent` | `content:publish` | `{revision_id, expected_version}` | 200 `PublishResult` |
| `POST /admin/content/{type}/{key}/unpublish` · `unpublishContent` | `content:publish` | `{expected_version, reason}` | 200 `PublishResult` |
| `GET /events/public` · `streamPublicEvents` | công khai | SSE sự kiện công khai (A1b) | 200 `text/event-stream` |

Mọi request ghi vẫn cần `x-fudii-csrf: 1`. Preview chỉ trong Web Admin (dựng từ `data` của revision) — Web B2B **không** có chế độ nháp ở W1.

`AdminEntryPage = {items: AdminSummary[], total: number}`. Mỗi `AdminSummary` gồm `entity_type`, `entity_key`, `slug`, `published`, `version`, `draft_count` (số revision `draft`). Tìm `q` theo khóa hoặc tên/tiêu đề, lọc `published` nếu có, sắp theo `entity_key` tăng dần. `limit` mặc định 24 (1–100), `offset` mặc định 0 (≥ 0). `total` tính trước phân trang. Với nội dung chỉ có nháp, `live`, `slug`, `version`, `last_event` đều `null`, `published = false`. Các response Admin dùng `Cache-Control: no-store`.

### 8.4 DTO

Với nội dung đã có, `data` là các trường thay đổi so với `base_version`. Bỏ qua trường thì giữ giá trị gốc, `null` chỉ để xóa trường nullable. `PATCH` thay toàn bộ tập thay đổi sau khi kiểm `expected_hash`. Nội dung mới dùng `base_version: null` và phải đủ trường bắt buộc. Client gửi lại hash do server trả về.

Trường được phép trong `data` (Pydantic `extra="forbid"` → gửi `price`, `published`, `version`, `search_text` hay khóa lạ đều bị 422):

| `type` | Trường sửa được |
|---|---|
| product | `slug` (chỉ khi chưa từng xuất bản), `gtin` (kiểm checksum), `name`, `brand`, `company_code`, `category_slug`, `unit`, `pack_size`, `origin`, `shelf_life`, `purchase_url` (bắt buộc `https://`), `image`, `ecatalogues` + nhóm SEO |
| category | `name`, `description`, `group_name`, `brands_summary`, `uses`, `sort_order` + SEO |
| recipe | `title`, `cuisine`, `dish_type`, `station`, `segments`, `time_minutes`, `level`, `servings` (> 0), `image_url`, `lead`, `ingredients` (kiểm `product_code`, server tính `product_slug`), `steps`, `tips` + SEO |
| article | `title`, `summary`, `image_url`, `read_minutes`, `body`, `product_slugs`, `recipe_slugs`, `hub_slug`, `topic_slug` (kiểm các tham chiếu nếu có) + SEO |
| ecatalogue | `name`, `segment_label`, `tagline`, `audience`, `benefits` + SEO |
| solution | `name`, `ecatalogue_brand`, `tagline`, `image_url`, `pains`, `challenges`, `tool` + SEO |

Nhóm SEO = `seo_title`, `meta_description`, `social_image_url`, `author_name`, `source_note`, `noindex`. Kiểm cả cấu trúc JSON lồng nhau theo từng loại. Chỉ trả `purchase_url` công khai qua `allowed_purchase_url` như hiện tại.

`Revision`:

```json
{
  "id": "7f1c2a9e-4d1b-4f6e-9a39-2b8f0c6d5e10",
  "entity_type": "product",
  "entity_key": "03760137",
  "revision_no": 2,
  "base_version": 1,
  "status": "draft",
  "schema_version": 1,
  "data": {"name": "Thịt heo hộp Classic Spam 198 g", "pack_size": "24 Hộp/thùng", "seo_title": null},
  "data_hash": "b3e58e046f47e6fd0d6bf89a97b69e2714fee1211f7e3f5f6cc735633045945a",
  "created_by": "0b5e1c8a-2f4d-4a6b-8c1e-3d5f7a9b1c2d",
  "created_at": "2026-12-15T03:00:00Z",
  "updated_at": "2026-12-15T03:05:00Z",
  "reviewed_by": null,
  "reviewed_at": null,
  "review_note": null,
  "published_at": null
}
```

`PublishResult`:

```json
{
  "entity_type": "product",
  "entity_key": "03760137",
  "slug": "thit-heo-hop-classic-spam-198-g",
  "published": true,
  "version": 2,
  "revision_id": "7f1c2a9e-4d1b-4f6e-9a39-2b8f0c6d5e10",
  "published_at": "2026-12-15T03:10:00Z",
  "event_id": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f",
  "propagation_status": "pending"
}
```

`AdminEntry` (rút gọn):

```json
{
  "entity_type": "product",
  "entity_key": "03760137",
  "slug": "thit-heo-hop-classic-spam-198-g",
  "published": true,
  "version": 2,
  "live": {"name": "Thịt heo hộp Classic Spam 198 g"},
  "revisions": [{"id": "7f1c2a9e-4d1b-4f6e-9a39-2b8f0c6d5e10", "revision_no": 2, "status": "published", "created_by": "0b5e1c8a-2f4d-4a6b-8c1e-3d5f7a9b1c2d", "updated_at": "2026-12-15T03:05:00Z"}],
  "last_event": {"event_id": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "published_at": null, "attempts": 1, "last_error": null}
}
```

`propagation_status: "pending"` nghĩa là DB đã commit nhưng cache/SSE **chưa chắc** đã cập nhật; Admin theo dõi qua `last_event`.

### 8.5 Lỗi

Giữ định dạng `{"detail": "<thông điệp tiếng Việt>"}` (api-client đang đọc `detail`). Endpoint mới **thêm** `code` (và dữ liệu phụ) để Admin phân biệt — client cũ bỏ qua trường lạ.

| HTTP | `code` | Khi nào |
|---|---|---|
| 401 / 403 | (như hiện tại) | chưa đăng nhập / thiếu quyền / thiếu CSRF |
| 404 | `not_found` | không có nội dung/revision |
| 409 | `stale_version` + `current_version` | `expected_version` lệch |
| 409 | `stale_revision` | revision dựa trên version cũ, phải tạo nháp mới |
| 409 | `revision_not_draft` / `revision_not_approved` | sai trạng thái |
| 409 | `hash_mismatch` | `data_hash`/`expected_hash` khác nội dung hiện tại |
| 409 | `already_exists` | tạo nháp "mới" (`base_version = null`) cho khóa đã tồn tại hoặc slug trùng khi xuất bản |
| 422 | (mảng lỗi FastAPI) | dữ liệu sai, trường lạ, tham chiếu không tồn tại |
| 503 | `stream_unavailable` | SSE: Redis lỗi hoặc đủ giới hạn kết nối (kèm `Retry-After`) |

Ví dụ: `{"detail": "Nội dung đã được người khác cập nhật", "code": "stale_version", "current_version": 3}`.

### 8.6 Event schema (JSON Schema 2020-12)

**Envelope nội bộ** (dòng `outbox_events`; không bao giờ gửi nguyên văn ra ngoài):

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
    "aggregate_version": {"type": "integer", "minimum": 1},
    "occurred_at": {"type": "string", "format": "date-time"},
    "correlation_id": {"type": ["string", "null"], "maxLength": 64},
    "payload": {
      "type": "object",
      "required": ["slug", "revision_id", "tags"],
      "additionalProperties": false,
      "properties": {
        "slug": {"type": "string", "minLength": 1, "maxLength": 160},
        "revision_id": {"type": ["string", "null"], "format": "uuid"},
        "actor_id": {"type": ["string", "null"], "format": "uuid"},
        "tags": {"type": "array", "minItems": 1, "maxItems": 20, "uniqueItems": true, "items": {"type": "string", "maxLength": 200}}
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
    "version": {"type": "integer", "minimum": 1}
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
    "tags": {"type": "array", "minItems": 1, "maxItems": 20, "uniqueItems": true, "items": {"type": "string", "maxLength": 200}}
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
    "payload": {"slug": "thit-heo-hop-classic-spam-198-g", "revision_id": "7f1c2a9e-4d1b-4f6e-9a39-2b8f0c6d5e10", "actor_id": "0b5e1c8a-2f4d-4a6b-8c1e-3d5f7a9b1c2d", "tags": ["product:thit-heo-hop-classic-spam-198-g", "catalog:products", "catalog:brands", "catalog:categories", "category:thit", "index-entries"]}
  },
  "public": {"schema_version": 1, "type": "product", "slug": "thit-heo-hop-classic-spam-198-g", "version": 2},
  "revalidate": {"event_id": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "tags": ["product:thit-heo-hop-classic-spam-198-g", "catalog:products", "catalog:brands", "catalog:categories", "category:thit", "index-entries"]}
}
```

**Gỡ nội dung (W1, đề xuất cho B/C).** Mọi đường đọc có thể chứa nội dung bị gỡ, kể cả HTML, danh sách, liên kết lồng nhau, sitemap, JSON-LD và WebMCP, phải kiểm tra dữ liệu công khai hiện hành. Dùng `no-store` cho các đường này nếu chưa kiểm tra được phiên bản trước khi trả cache. Không dùng bản lưu khi API lỗi. Nếu API trả 404, loại nội dung khỏi kết quả. Nếu không xác minh được, trả 503. Khi thu hồi, yêu cầu làm mới trên mọi bản sao. SSE chỉ giúp cập nhật tab đang mở.

**Tag cache** (backend tính trong transaction; B gắn tag tương ứng vào `fetch` của Web B2B):

| type | tags |
|---|---|
| product | `product:<slug>`, `catalog:products`, `catalog:brands`, `catalog:categories` (số sản phẩm), `category:<slug danh mục mới>` (+ danh mục cũ nếu đổi), `index-entries` |
| category | `category:<slug>`, `catalog:categories`, `catalog:products` (gắn cả ở chi tiết có tên danh mục), `index-entries` |
| article | `article:<slug>`, `content:articles`, `content:search`, `index-entries` |
| recipe | `recipe:<slug>`, `content:recipes`, `content:search`, `index-entries` |
| ecatalogue | `ecatalogue:<slug>`, `content:ecatalogues`, `index-entries` |
| solution | `solution:<segment>`, `content:solutions`, `index-entries` |

### 8.7 Cổng phối hợp (port)

**SSE `GET /api/v1/events/public`** (A viết route; C cấu hình NGINX; B viết client):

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

- Header: `Content-Type: text/event-stream`, `Cache-Control: no-store`, `X-Accel-Buffering: no`. Heartbeat comment mỗi 20 s. `id` = ID Redis Stream (tăng dần trong stream), **không** phải `event_id`.
- Lần đầu kết nối, server chốt ID cuối stream (rỗng dùng `0-0`) trước khi mở luồng. Client đọc lại snapshot sau khi kết nối, server đọc tiếp từ ID đã chốt. Khi kết nối lại, đọc sau `Last-Event-ID`. Nếu ID đã hết hạn, sai định dạng, vượt cuối stream hoặc stream đã mất, chốt mốc mới rồi gửi `resync_required` kèm `id` mới. Client tải lại snapshot và bỏ các sự kiện cũ hơn phiên bản đã nhận.
- Giới hạn kết nối mỗi tiến trình API (đề xuất 200, C chốt) → quá giới hạn trả 503 + `Retry-After`. Không giữ DB session trong stream. Không có sự kiện riêng tư trên kênh này.

**Revalidate (A gửi → B nhận)** — `POST {WEB_B2B_INTERNAL_URL}/api/revalidate`, body theo schema trên, header `x-fudii-timestamp: <unix giây>` và `x-fudii-signature: sha256=<hex HMAC-SHA256(REVALIDATE_SECRET, timestamp + "." + body)>`. B từ chối nếu lệch > 300 s hoặc chữ ký sai (401), trả 200 khi đã gọi `revalidateTag` cho mọi tag (gọi lại cùng `event_id` vô hại). Biến `REVALIDATE_SECRET`, `WEB_B2B_INTERNAL_URL` do C thêm vào mẫu env.

**Relay (A cung cấp → C chạy)** — hàm `app.core.events.relay_once(limit: int = 100) -> RelayResult{claimed, delivered, failed}` và `app.core.events.purge_delivered(older_than_days: int = 7) -> int`. C viết task Celery + lịch Beat (đề xuất 2 s / lần cho relay, 1 lần/ngày cho purge), không truy cập bảng outbox trực tiếp.

### 8.8 Test bắt buộc ở A1

Fresh + upgrade migration trên PostgreSQL; snapshot OpenAPI (không đổi route cũ); **không giá**: quét schema OpenAPI và mọi response công khai không có khóa chứa `price`/`gia_si`; nháp/ẩn không xuất hiện ở list, detail, search, index-entries; 401/403 cho từng endpoint admin (ẩn danh, business, ctv, staff không có `content:publish`); sửa nháp đồng thời → `hash_mismatch`; hai revision khác nhau cùng xuất bản → một 200 một 409; gọi lại publish (kể cả tạo mới với `expected_version: null`) → cùng kết quả, không thêm sự kiện; rollback → không sự kiện; trường lạ trong `data` → 422; relay: trùng sự kiện, retry, 2 worker `SKIP LOCKED` (PG); SSE: kết nối lại với `Last-Event-ID`, cursor hết hạn → `resync_required`. Thử seed lại sau lần xuất bản đầu, gỡ khi cache lỗi, mất stream và hết lease giữa lô.

## 9. Xung đột / câu hỏi cần chủ dự án quyết định

| # | Vấn đề | Lựa chọn | Mặc định an toàn nếu chưa chốt |
|---|---|---|---|
| Q1 | **Ai được duyệt và xuất bản?** (ADR-04) | (a) chỉ `admin`; (b) cả `staff`; (c) bắt buộc người duyệt ≠ người soạn | `content:publish` chỉ cho `admin`; cho phép tự duyệt nhưng ghi `self_review: true` trong audit; AI không bao giờ duyệt |
| Q2 | Giá trong bản HTML/nội dung vs không công khai giá (ADR-02). Dữ liệu seed có câu "Giá sỉ theo bậc, giao từ kho nhà nhập khẩu" | Giữ câu chữ / sửa câu chữ | Không có trường giá ở bất kỳ API nào; đề nghị B/biên tập rà lại câu chữ hứa hẹn giá |
| Q3 | 46 link mua `dongthangco.com` đang bị ẩn | Thêm `dongthangco.com` vào `COMMERCE_HOSTS` / giữ ẩn | Giữ ẩn (chỉ `phatkiengia.com`) |
| Q4 | Dữ liệu tham khảo (130 sản phẩm, 16 công thức, 9 bài) có được công bố thật? | Có / phải xác nhận từng phần | Production không seed (`SEED_REFERENCE_DATA=false`) |
| Q5 | Một sản phẩm có thể bán bởi **nhiều** nhà cung cấp (PKG và ĐT)? | Có → cần `supplier_products` (W4) / Không | Giữ 1 sản phẩm — 1 công ty — 1 link |
| Q6 | Lead/RFQ có cho khách chưa đăng nhập gửi không, consent thế nào? (W2) | | Chưa làm |
| Q7 | Thời hạn lưu revision, audit, sự kiện đã chuyển (ADR-06) | | Revision + audit: giữ vô hạn tới khi có chính sách; outbox đã chuyển: 7 ngày |
| Q8 | Mã số thuế doanh nghiệp có phải duy nhất? | | Không ràng buộc (chỉ cảnh báo trùng ở Admin, sau này) |
| Q9 | Chạy lại seed có được ghi đè nội dung admin đã sửa, kể cả lần xuất bản đầu (`version = 1`)? | | Không: seed bỏ qua khóa đã tồn tại ở 6 bảng có `version` |
| Q10 | Khi gỡ nội dung, có chấp nhận tạm ẩn trang nếu API không xác minh được trạng thái công khai? | Trả 503 hoặc chỉ hiện phần đã xác minh | Không phục vụ bản cũ, kể cả khi SSE mất kết nối. Cảnh báo vận hành khi làm mới cache lỗi. |

Khác biệt kỹ thuật giữa bộ kit và repo (đã chọn theo quy tắc "quy chuẩn hiện hữu > prototype", cần chủ dự án ghi nhận): giữ **SQLAlchemy sync** (kit giả định async); giữ **khóa tự nhiên** `code`/`slug` (kit dùng UUID); giữ lỗi `{"detail"}` + thêm `code` (kit đề xuất `{code,message,request_id}`); quyền trong code thay vì bảng; Admin/Creator là **Vite** (kit vẽ 3 app Next.js); 11 loại hình (kit nói 9); nhánh FCDF tên `feature/…` (AGENT_RULES ghi `feat/…`).

## 10. Yêu cầu review

**Agent B (#14)** — xác nhận được hoặc gửi change request:
- [ ] Trường `version` bổ sung (8.2) đủ để so sánh với SSE; không cần thêm trường công khai khác.
- [ ] Danh sách tag cache (8.6) khớp cách Web B2B fetch; B sẽ gắn tag vào `PUBLIC_CACHE`.
- [ ] Hợp đồng `POST /api/revalidate` (chữ ký, cửa sổ 300 s, mã trả về).
- [ ] Định dạng SSE + `resync_required`; client chống trùng theo `version`.
- [ ] DTO Admin (8.3–8.5) đủ cho màn hình sửa/duyệt/xuất bản; preview dựng trong Admin.

**Agent C (#15)** — xác nhận được hoặc gửi change request:
- [ ] Port `relay_once` / `purge_delivered`, lease 60 s, backoff tối đa 300 s, lịch Beat.
- [ ] NGINX: `proxy_buffering off` + timeout > 20 s cho `/api/v1/events/`; giới hạn 200 kết nối/tiến trình.
- [ ] Biến môi trường `REVALIDATE_SECRET`, `WEB_B2B_INTERNAL_URL`; secret không log.
- [ ] Job CI chạy pytest trên PostgreSQL (cho `SKIP LOCKED`, JSONB, index một phần).
- [ ] Rủi ro bảo mật: quyền `content:publish`, tự duyệt (Q1), audit append-only (quyền DB của user runtime), sao lưu trước migration `0002`.

## 11. Đề xuất issue A1 (chưa tạo — chờ A0 merge và chủ dự án đồng ý)

| Issue | Nội dung | Phụ thuộc | Rủi ro |
|---|---|---|---|
| **A1a** — Migration `0002` + revision/publish API + outbox ghi | Mục 5.3, 6, 7.1–7.2, 8.2–8.5; quyền `content:publish`; api-client thêm `version` + hàm admin; test 8.8 (phần không cần relay) | A0 merge, Q1 | **Cao** (migration + phân quyền) → cần `scope:approved` |
| **A1b** — Relay + SSE + ký revalidate | `relay_once`, `purge_delivered`, `GET /events/public`, gửi revalidate; test relay/SSE trên PG | A1a, C1a (runtime/NGINX/CI), hợp đồng B đã duyệt | Cao (hạ tầng sự kiện) |
| A1c (tùy chọn) | Phân trang/lọc sản phẩm trong SQL, gộp N+1 danh mục | khi > ~1–2 nghìn sản phẩm | Thấp |

Không tự chuyển sang A1.

## 12. Kết quả kiểm thử W0

| Kiểm tra | Kết quả | Bằng chứng |
|---|---|---|
| Backend `ruff check .` | **PASS** | `All checks passed!` (container tạm từ image `fudii-b2b-api`, mã nguồn base SHA mount chỉ đọc) |
| Backend `ruff format --check .` | **PASS** | `52 files already formatted` |
| Backend `pytest -q` | **PASS** | `37 passed, 1 warning` (cảnh báo deprecation opentelemetry có sẵn) |
| Alembic `upgrade head → downgrade base → upgrade head` trên PostgreSQL 17 tạm | **PASS** | `Running upgrade -> 0001` / `Running downgrade 0001 ->` / `Running upgrade -> 0001` |
| `alembic check` (model ↔ migration) | **PASS** | `No new upgrade operations detected.` |
| `alembic heads` | **PASS** | `0001 (head)` — một head; DB dev cũng ở `0001` |
| Seed trên PG tạm, chạy 2 lần | **PASS** | cả 2 lần: `companies=2, categories=13, products=130, recipes=16, articles=9, ecatalogues=4, solutions=9` |
| Quét OpenAPI tìm thuộc tính giá | **PASS** | 0 thuộc tính chứa `price`/`cost`/`gia_si` trong 30 operation |
| Kiểm kê DB dev (chỉ `SELECT`/`EXPLAIN`) | **PASS** | số liệu mục 2.2–2.3, 5.4 |
| JSON trong báo cáo + fixture khớp event schema | **PASS** | 7/7 khối JSON parse được; 3 schema hợp lệ Draft 2020-12; fixture `envelope`, `public`, `revalidate` hợp lệ (kiểm cả `format: uuid`, `date-time`) bằng `jsonschema`; schema công khai từ chối thêm trường `price`; dữ liệu SSE mẫu = fixture `public` |
| Đối chiếu bổ sung trên nhánh #13 | **PASS** | SHA-256 của `Revision.data` khớp `data_hash`, các ID và tag khớp giữa fixture, 9 `operationId` đề xuất khác nhau, 11 tên tool khớp `tools.ts` |
| Frontend lint/typecheck/test/build | **NOT RUN** | W0 không đổi frontend; chỉ thêm tài liệu |
| Render sơ đồ Mermaid | **NOT RUN** | không có mermaid-cli trong môi trường; cú pháp `erDiagram` cơ bản |
| B/C review contract | **NOT RUN (chờ)** | yêu cầu ở mục 10 |

Không có lỗi mới; không sửa test.

## 13. Ngoài phạm vi và giới hạn

- Không đổi code, migration, api-client, frontend, Docker/CI, quy tắc gốc. Không chạy DDL lên DB dev.
- Số liệu chỉ từ dữ liệu local (seed từ bản thiết kế); production chưa có dữ liệu thật để đo.
- Không cam kết SLO (p95, publish→hiển thị ≤ 2 s) khi chưa đo trên hạ tầng thật.
- Bảng R2–R4 chỉ là ánh xạ, chưa thiết kế vật lý chi tiết — làm trong issue của wave tương ứng.
