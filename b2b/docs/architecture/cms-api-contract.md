# FOOD2BIZ CMS v1 · #23, #24, #25

Bổ sung CONTRACTS.md và A-data-api §8. Base URL `/api/v1`. OpenAPI tại
`/api/v1/openapi.json`, Swagger tại `/api/docs`. Giữ tên và định dạng A0.
Thay đổi không tương thích cần phối hợp với #24 và #25 trước khi đổi phiên bản.

## Quyền và lỗi

Cookie phiên HttpOnly, Origin trong TRUSTED_ORIGINS và X-Fudii-CSRF bằng 1 khi ghi.
Staff soạn nháp, admin duyệt quyền ảnh, công bố và sửa cấu hình công khai. API quản trị
không cache. AI chỉ đọc cùng DTO công khai như Web. Không chuyển cookie admin, bản
nháp, dữ liệu lead, giá nội bộ hoặc khóa truy cập vào công cụ AI.

Ví dụ lỗi CMS `{"code":"http_409","detail":"Phiên bản đã thay đổi","request_id":"…"}`.
401 thiếu phiên, 403 thiếu quyền/CSRF, 404 ẩn hoặc không tồn tại, 409 lệch phiên bản,
trạng thái hoặc tham chiếu, 422 sai input, 429 quá hạn mức Nginx, 503 phụ thuộc lỗi.
Lỗi xác thực cũ có thể chỉ chứa detail. Đọc lại bản mới khi gặp 409. Dùng cùng
Idempotency-Key cho lần thử lại cùng lệnh, UUID hoặc tiền tố thao tác kèm UUID.

## Trang, cấu hình và logo

* GET và PUT `/admin/pages/home/draft` dùng
  `{"content":{"sections":[{"id":"sec-h25","type":"h25","enabled":true,"order":0,"content":{"titleLine1":"FOOD2BIZ","metrics":[]}}]},"expected_version":0}`.
  Trả content, version, revision_id, published. Khi đã import có thể gửi heroTitle1
  và các điều chỉnh enabled/order theo type. Giữ id duy nhất, tối đa 100 section,
  order nguyên không âm, không HTML, bí mật hoặc URL đã ký. Dùng expected_version
  hoặc If-Match khi lưu. Bản đầy đủ thay thế bố cục.
* POST `/admin/pages/home/publish`, `/unpublish`, `/rollback` cùng tiền tố, gửi
  `{"expected_version":1}`, thêm revision_id của bản từng công bố khi rollback.
  Đọc version mới trong phản hồi. propagation_status pending nghĩa là còn chờ relay.
  GET `/admin/pages/home/revisions?limit=50&offset=0` trả danh sách.
* GET và PUT `/admin/site-settings` nhận `{"settings":{"siteName":"FOOD2BIZ"},"expected_version":0}`
  sau import, trả settings, version, updated_at. PUT có hiệu lực ngay. Header, footer,
  branding, seo, contactWidget và aiWidget là cấu hình giao diện công khai.
* GET/POST `/admin/partner-logos`, PUT/DELETE theo id, PATCH `/admin/partner-logos/reorder`
  với `{"ids":["logo-a","logo-b"]}`. Chỉ logo enabled và rightsApproved được hiển thị.
* GET `/public/snapshot` trả page, settings, partnerLogos, stats và version
  khi home và cấu hình đã công bố. Có thể đọc riêng `/public/pages/home`,
  `/public/site-settings`, `/public/stats`, `/public/partner-logos`.

## Danh mục và nội dung

GET `/catalog/products?limit=200&offset=0` trả `{items, total}`. Danh sách sản phẩm
công khai cho phép limit từ 1 đến 200, mặc định 24. Tăng offset theo số mục đã
nhận đến khi đủ total. Giới hạn của API quản trị giữ nguyên.

PostgreSQL giữ các bảng nghiệp vụ và quan hệ sản phẩm, nhà cung cấp, thương hiệu,
danh mục. JSONB dùng cho bố cục, cấu hình, các trang catalogue và snapshot revision.
Migration 0003 và 0004 bổ sung cms_pages, site_settings, partner_logos, media_assets,
media_references, cache_versions và trường SEO. Không lưu binary trong DB.

1. GET `/admin/content/{type}/{key}`. type là product, category, company, brand,
   solution, article, recipe hoặc ecatalogue. Sản phẩm dùng code. POST cùng đường dẫn
   thêm `/revisions` với Idempotency-Key và ví dụ
   `{"expected_version":0,"data":{"slug":"ban-tin","title":"Tin mới","kind":"market_news","body":[["p","Nội dung"]]}}`
   cho article/ban-tin. GET revisions trả items và next_before.
2. GET `/admin/revisions/{id}` lấy data_hash. PATCH với expected_hash và data.
   POST `/submit` với data_hash. Admin khác POST `/review` với data_hash và
   decision approve hoặc reject kèm note khi từ chối. Dùng khóa riêng cho mỗi lệnh.
3. POST `/admin/content/{type}/{key}/publish` với revision_id và expected_version
   của bản công khai (0 nếu chưa có). POST `/unpublish` với expected_version và reason.
   DELETE gỡ công khai, giữ lịch sử. POST `/restore` tạo nháp, `/rollback` chọn bản từng công bố.
4. GET/PUT `/admin/seo/{type}/{slug}` hỗ trợ seo_title, meta_description, canonical_url,
   noindex, og_title, og_description, social_image_url. PUT trả revision_id của nháp
   cần duyệt theo bước 2. GET `/index-entries` chỉ trả bản đủ điều kiện index.
   GET `/public/pages/solution-{segment}` và `/public/ecatalogues/{slug}/manifest`
   đọc projection gốc của solution và ecatalogue.

## Media

POST `/admin/media/presign` với
`{"filename":"logo.png","mime_type":"image/png","size_bytes":512,"alt_text":"Logo"}`
và sha256 hex chữ thường nếu có. JPEG, PNG, WebP, AVIF, PDF, MP4 tối đa 25 MiB.
PUT binary đúng Content-Type đến upload_url trong 10 phút. POST
`/admin/media/{media_id}/complete` với `{"alt_text":"Logo"}` trả 202. GET theo id
đến khi state là ready hoặc failed. Worker xác minh định dạng, kích thước, hash,
tạo WebP và AVIF. Admin PATCH theo id với `{"rights_approved":true}` rồi POST
`/publish`. Chờ published trước khi công bố nội dung. Chỉ lưu url dạng
`/media/{uuid}/1600.webp` hoặc URL variant. Không lưu upload_url.
GET `/admin/media?limit=24&offset=0` trả items, total. Không tham số trả mảng cũ.
Thay ảnh bằng asset mới. DELETE từ chối khi còn revision tham chiếu.
Nginx phục vụ GET/HEAD từ public/ của bucket food2biz-media. tmp/, original/
và variants/ cần quyền riêng.

## Cache và sự kiện

Projection, revision, publication, audit, phiên bản tag PostgreSQL và outbox ghi
cùng transaction. GET công khai dùng Redis theo path, query và phiên bản tag,
TTL 120 giây, stale thêm 30 giây trong cùng phiên bản, ETag và If-None-Match.
Relay thử lại có backoff. POST nội bộ /api/revalidate với
`{"tags":["cms:page:home","seo:index-entries"],"version":2}` và x-fudii-timestamp
(giây), x-fudii-nonce, x-fudii-signature hex HMAC SHA256 của timestamp.nonce.rawBody.
Next trả 200 với status revalidated. Cấu hình REVALIDATE_URL và REVALIDATE_HMAC_SECRET
trước vận hành. Dev bỏ qua Next nếu không có URL.

GET `/events/public` sau commit và revalidation, ví dụ khung SSE A0

```text
id: 2ae5a1c0-2749-4ca4-ac69-b99076ac8ab5
event: content.changed
: timestamp 2026-12-25T00:00:00+00:00
data: {"type":"page","slug":"home","version":2,"action":"publish"}
```

Timestamp là comment SSE. Client bỏ id trùng và phiên bản cũ của cùng tài nguyên.
Gửi Last-Event-ID khi nối lại. Khi nhận resync, tải lại snapshot và dữ liệu đang xem.
Redis Streams lưu cửa sổ replay, tối đa 100 sự kiện mỗi lần nối lại.

## Triển khai và khôi phục

* Dùng MinIO hiện hữu hoặc profile media của Compose, volume minio-data. Đặt
  MINIO_ENDPOINT, MINIO_UPLOAD_ORIGIN (HTTPS ở production), MINIO_ACCESS_KEY,
  MINIO_SECRET_KEY và image được phê duyệt. Tách tài khoản root khỏi ứng dụng.
  Chạy `python -m app.modules.cms.storage` một lần bằng tài khoản khởi tạo có quyền
  tạo bucket và đặt policy trên bucket FOOD2BIZ riêng. Runtime chỉ cần list và
  đọc/ghi/xóa object trong bucket. Worker và beat chạy theo compose.yaml.
* Từ backend chạy alembic upgrade head. Dùng checkout #24 tin cậy đã cài phụ thuộc,
  Chromium và dữ liệu danh mục tương ứng. Chạy `python -m scripts.import_cms PATH_TO_WEB_B2B`
  để dry-run, kiểm tra checksum và missing, thêm --apply để lưu nháp và object.
  Không tự phê duyệt bản quyền hoặc ghi đè bản đã sửa. Kiểm tra ảnh, liên kết và
  nội dung do catalogue HTML được render thành trang ảnh.
* Tạm ngừng ghi, worker và beat khi sao lưu đồng bộ. Lưu pg_dump -Fc và
  `python -m scripts.media_backup BACKUP_DIR` ngoài volume, bảo vệ như dữ liệu riêng.
  Khôi phục vào DB trống bằng pg_restore --exit-on-error và bucket riêng bằng
  `python -m scripts.media_backup BACKUP_DIR --restore --bucket RECOVERY_BUCKET`.
  Kiểm tra checksum, migration, policy, số bản ghi và ảnh trước chuyển lưu lượng.
  Dùng bộ sao lưu trước import để quay lui khi chưa có ghi mới. Sau khi có chỉnh sửa
  độc lập, đối chiếu audit theo checksum, phục hồi từng revision, không hạ schema
  trên DB có dữ liệu. Không xóa nguồn #24.
