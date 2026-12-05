# Kiểm thử WebMCP — 05/12/2026

Hợp đồng tool: `docs/architecture/webmcp-tools.md`. Mã: `apps/web-b2b/src/lib/webmcp/`.

| Kiểm thử | Kết quả | Bằng chứng |
|---|---|---|
| Unit — 11 tool có tên, mô tả, JSON Schema object | PASS | `tools.test.ts` "mỗi tool có tên, mô tả và JSON Schema dạng object" |
| Unit — `search_products` gọi đúng API, trả URL, không có giá | PASS | test tương ứng (mock fetch) |
| Unit — tham số sai bị từ chối **trước** khi gọi API (limit 999, compare 1 sản phẩm, `dieu-hanh`, servings âm) | PASS | `fetch` không được gọi |
| Unit — `get_purchase_link` trả link website bán hàng / lỗi rõ khi chưa có | PASS | |
| Unit — slug không tồn tại → lỗi 404 có thông điệp | PASS | |
| Unit — `calculate_drink_cost` (20 ly, 25%) = 5 000 đ/ly, giá gợi ý 20 000 đ | PASS | |
| Unit — `AbortSignal` chuyển xuống `fetch` | PASS | |
| Unit — `calculateCost` (3 test: công thức, không mục tiêu, dữ liệu sai) | PASS | `food-cost.test.ts` |
| Trình duyệt không hỗ trợ WebMCP: trang chạy bình thường, không tải mã tool | PASS | Lighthouse: 0 lỗi console, TBT 47–103 ms sau khi tải lười |
| Backend kiểm quyền độc lập với tool | PASS | tool chỉ gọi API công khai; API riêng tư trả 401/403 (`backend/tests/test_permissions.py`) |
| Đăng ký thật trên trình duyệt có WebMCP + WebMCP Inspector | NOT RUN | cần Chrome có WebMCP và extension Inspector |
| WebMCP Evals (14 kịch bản `tests/webmcp/eval-scenarios.json`) | NOT RUN | cần API key mô hình; chưa chọn nhà cung cấp AI |
| Tool Selection Accuracy / Task Success Rate | Pending | đo khi chạy Evals |

Tổng unit test web-b2b: **10/10 PASS** (`pnpm --filter @fudii/web-b2b test`).
