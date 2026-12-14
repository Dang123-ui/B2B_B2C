# A1a — Báo cáo triển khai Core W1 (Issue #23)

| Mục | Trạng thái |
|---|---|
| Issue | [#23](https://github.com/Dang123-ui/B2B_B2C/issues/23), Agent A, W1 |
| Base | `89de9c5ad8e8639697cb71205d5343c97a1c1398` trên `main` sau W0 |
| Branch task | `feature/23-agent-a-a1a-core-database-catalog-conten` |
| Head đã push trước báo cáo | `69b882ed84b40d2b5bc0effc3da2a0847c1bdc33` |
| Trạng thái | **IN PROGRESS**; chưa đạt nghiệm thu A1a, chưa bật writer hoặc traffic production |
| Pull Request | Không có PR mở; owner yêu cầu chỉ commit và push branch task, không tạo PR |

## Phạm vi và quyết định

Owner đã phê duyệt phạm vi Issue #23; nhãn `scope:approved` hiện diện và FCDF `start 23` thành công. A chỉ sửa migration, backend Core/catalog/content, seed và backend tests trong ownership A. Báo cáo này nằm cạnh [A-data-api.md](A-data-api.md), nguồn contract A0 §5–8. Không sửa branch, frontend, worker runtime hoặc CI của B/C. Quyết định kiến trúc tại #9 và manifest quyền Q4 vẫn mở; không dùng dữ liệu giả để vượt gate.

## Đã triển khai trên branch

1. Migration additive `0002`: bảng item/revision/publication/receipt/outbox/cache revalidation/audit và quan hệ product, recipe, article, hub/topic. Có guard chặn downgrade khi bảng mới chứa dữ liệu. Chưa backfill, validate/switch nguồn ghi hoặc đổi public reader sang publication mới.
2. Snapshot v1 đóng cho sáu loại, kiểm GTIN, purchase host và quantity; SHA-256 canonical khớp fixture A0. Quan hệ product/recipe/article được lưu ở bảng con; đọc lại dựng full snapshot và kiểm hash.
3. Seed reference chỉ thêm dòng thiếu, không ghi đè dòng đã biên tập; chặn seed reference trong production.
4. Public catalog ẩn product khi category bị ẩn; recipe và article bỏ tham chiếu product không còn hiển thị.

Các commit triển khai: `dbd5dbc`, `998da38`, `72d31dd`, `9281722`, `98cd963`, `69b882e`. Đây là nền tảng độc lập, chưa phải vertical slice hoàn chỉnh.

## Kiểm thử đã chạy

| Kiểm tra | Kết quả thực tế |
|---|---|
| Ruff check và Ruff format `--check` | PASS, 60 files |
| Backend `python -m pytest -q -p no:cacheprovider` | PASS, 48 tests |
| Alembic heads/check trên PostgreSQL 17 cô lập | PASS, một head `0002` |
| `0001 → 0002`, seed 130 products, `0002 → 0001 → 0002` trên DB cô lập | PASS |
| Guard downgrade khi bảng mới có dữ liệu | PASS, từ chối downgrade và giữ dữ liệu/version |
| Round-trip revision product/article/recipe và phát hiện hash sai trên PostgreSQL 17 | PASS |
| FCDF precheck, scan-secrets staged, `git diff --check` | PASS tại head nêu trên |
| Redis thật, transaction publish/concurrency, relay, M3 restore, EXPLAIN/capacity, CI | **NOT RUN**; các phần runtime/gate chưa hoàn thành |

## Phần còn lại và blocker

- Cần làm trong A1a: vòng đời create/update/submit/review/publish/unpublish/restore và idempotency, 12 Admin operations theo A0 §8.3, projection/public policy đầy đủ, publication + outbox + audit/receipt trong cùng transaction, relay/cache/SSE port, client/schema, kiểm thử PostgreSQL/Redis và nghiệm thu M1/M2, R1–R3, V1 Core, S1/S2.
- Q4: chưa có manifest quyền theo key/hash cho nội dung, media và liên hệ. **Không** backfill, switch nguồn ghi hoặc mở public traffic cho dữ liệu đó trước khi xác nhận.
- #9 và Q9/Q14/Q16: còn quyết định về kiến trúc canonical và rollout tương ứng. Giữ phần triển khai độc lập, không tự chốt hoặc triển khai hạ tầng thuộc C.
- M3 cần C phối hợp restore và số đo thực; không đánh dấu PASS trước khi chạy.

## Bàn giao và bước kế tiếp

Tiếp tục code/test phần A1a được phép trên branch này, cập nhật Issue #23 theo kết quả thực. B cần operationId/DTO/client frozen sau khi API hiện thực; C cần schema, relay port và fixture. Chỉ owner quyết định mở PR/merge về sau. Không tự merge hay đóng Issue trước merge.
