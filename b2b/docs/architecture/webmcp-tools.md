# WebMCP — tool cho AI agent trên Web B2B

Dùng hook `useWebMCP` của **use-webmcp-tool 0.4.0** (Google Chrome Labs, Apache-2.0) — không tự viết framework. Luồng: agent → `document.modelContext` → hook → `runTool` (Zod kiểm tham số) → `@fudii/api-client` → FastAPI → PostgreSQL. Không có backend WebMCP riêng.

- Mã: `apps/web-b2b/src/lib/webmcp/` — `tools.ts` (định nghĩa), `RegisteredTools.tsx` (đăng ký), `AgentTools.tsx` (feature detection + tải lười).
- **Feature detection**: chỉ khi trình duyệt có `document.modelContext` mới tải mã tool (Zod, schema). Trình duyệt thường: không thêm byte nào, trang chạy bình thường.
- **Theo ngữ cảnh**: tool đăng ký khi trang hiển thị, tự gỡ khi rời trang.
- **Chỉ đọc + tính toán**, `readOnlyHint: true` (annotation chỉ là gợi ý, **không** phải cơ chế bảo mật — bảo mật nằm ở backend). Không có tool thanh toán, đổi quyền, xóa dữ liệu, SQL/HTTP/shell tùy ý; không expose Web Admin/Creator; không đọc dữ liệu tài khoản.

## Hợp đồng tool
Input là JSON Schema sinh từ Zod (`z.toJSONSchema`). Lỗi trả `isError` với thông điệp tiếng Việt. Hỗ trợ hủy qua `AbortSignal`.

| Tool | Input | Output | Đăng ký ở |
|---|---|---|---|
| `search_products` | `query?`, `category?`, `brand?`, `limit` 1–20 | `{total, products[{slug,name,brand,pack_size,origin,url}]}` — không giá | mọi trang công khai |
| `list_categories` | — | `[{slug,name,product_count,uses,url}]` | mọi trang |
| `search_knowledge` | `query` 2–100 ký tự | `[{type: article\|recipe, slug, title, snippet, url}]` | mọi trang |
| `get_business_solution` | `business_type` ∈ 9 loại có trang giải pháp | `{name, tagline, tool, challenges[], url}` | mọi trang |
| `get_business_contact` | — | `[{company, website, hotline, phone, email, address, zalo}]` (công khai) | mọi trang |
| `get_product_details` | `slug` | quy cách, xuất xứ, hạn dùng, GTIN, đơn vị phân phối, `url`, `purchase_url` | trang sản phẩm/danh mục |
| `compare_products` | `slugs` 2–4 | mảng thông tin sản phẩm | trang sản phẩm/danh mục |
| `get_purchase_link` | `slug` | `{product, purchase_url, seller_website}`; lỗi rõ khi chưa có link | trang sản phẩm/danh mục |
| `get_recipe` | `slug` | `{title, servings, time_minutes, ingredients[{…, product_url}], steps, url}` | công thức, giải pháp, bài viết |
| `calculate_food_cost` | `servings`, `target_cost_percent?`, `ingredients[{name, quantity, purchase_quantity, purchase_price}]` | `{total_cost, cost_per_serving, suggested_price_per_serving, lines}` | trang công thức món, bài food cost |
| `calculate_drink_cost` | như trên (`servings` = số ly) | như trên | công thức đồ uống, `/giai-phap/cafe` |

Giá trong `calculate_*` do **người dùng cung cấp**; hệ thống không có giá giả.

**Chưa đăng ký** (nghiệp vụ chưa chạy thật): `recommend_products` (cần quy tắc gợi ý dựa trên dữ liệu bán thật), gửi báo giá/tin nhắn (cần module quotations + bước xác nhận của người dùng — human-in-the-loop).

## Kiểm thử
| Loại | Trạng thái | Bằng chứng |
|---|---|---|
| Unit (Vitest, `tools.test.ts`) | PASS 7/7 | schema hợp lệ mọi tool; gọi đúng API; từ chối tham số sai trước khi gọi API; lỗi 404; link mua; tính giá vốn; chuyển AbortSignal |
| Feature detection (trình duyệt không WebMCP) | PASS | Lighthouse trên Chrome thường: không lỗi console, không tải mã tool |
| WebMCP Inspector (webmcp-tools) | NOT RUN | cần Chrome bản có WebMCP + extension Inspector |
| WebMCP Evals (webmcp-tools) | NOT RUN | cần API key mô hình (chưa chọn nhà cung cấp AI). Kịch bản sẵn: `tests/webmcp/eval-scenarios.json` |
