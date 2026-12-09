# Product scope & domain boundaries

## 1. Nguồn và hiện trạng
- `FOOD2BIZ_v17_TronBo_Feedback 8.12 finalll.html`: VFS 444 tài nguyên, 248 HTML, 130 trang chi tiết sản phẩm; `assets/js/core.js`, `ai.js`, `canvas.js`, `tools.js`, `dash17.js`, `assets/data/catalog.js`, `ai-data.js` là nguồn phân tích. HTML/LocalStorage/demo dashboard không phải nguồn giao dịch thật. 9 loại hình kinh doanh, 12 dashboard vai trò (9 loại hình + chuyên gia vùng, nhà máy/brand, điều hành), 7 chuyên gia AI, 9 canvas, 9 business tasks.
- `seo-geo-standards.md`: mô tả chuẩn SEO đã áp dụng, PUBLIC_CACHE 5 phút, API công khai không giá, JSON-LD không offers, sitemap từ index-entries, quality gates.
- `webmcp-tools.md`: 11 tool công khai chỉ đọc/tính toán, unit 7/7 theo tài liệu; Inspector/Evals NOT RUN.
- `ai-seo-growth-boundaries.md`: LangGraph/AI provider/publish workflow chưa triển khai theo tài liệu; Issue #9 chỉ có URL inventory đọc từ API. Không giả định repo hiện tại trùng hoàn toàn mô tả.

## 2. Phạm vi sản phẩm
Nền tảng hỗ trợ kinh doanh B2B, tư vấn danh mục, công cụ kinh doanh, nội dung, phát triển điểm bán/đối tác, thu nhận nhu cầu và chuyển khách sang website bán hàng của PKG hoặc Đồng Thắng. Không trực tiếp bán hàng. Không checkout, payment, refund, vận chuyển, quản lý đơn giao dịch độc lập. RFQ là yêu cầu tư vấn/báo giá, không phải đơn hàng. `purchase_plan` chỉ là phương án. Không công khai giá sỉ. Công thức chi phí có thể dùng giá do khách nhập; giá hợp đồng riêng chỉ khi có chính sách và quyền.

| App hiện hữu/logic | Phạm vi | Không làm |
|---|---|---|
| `apps/web-b2b` | Trang chủ, 9 ngành, sản phẩm, danh mục, bài viết, công thức, eCatalogue, lead/RFQ, công cụ, Bizzy, tài khoản | Checkout, giá public, draft |
| `apps/web-admin` | Catalog, CMS, lead, phân quyền, Website & SEO, AI runs/review | Gọi provider trực tiếp, tự duyệt AI |
| App thứ ba (Creator/Partner; xác minh tên repo) | Cộng tác viên/chuyên gia khu vực, điểm bán, khách được phân công, tài liệu, kịch bản AI | Dữ liệu toàn hệ thống, ngân hàng, tracking affiliate không được duyệt |
| Backend chung | Dữ liệu, API, permission, domain logic, job/event, integration | Backend WebMCP riêng |

9 ngành: siêu thị mini, tạp hóa, mẹ & bé, hàng nhập khẩu, nhà hàng, khách sạn, café, bếp ăn công nghiệp, đại lý/NPP. Nhu cầu: bộ ảnh, chiết khấu, dữ liệu POS, lốc thử, quy cách lớn, công nợ, hồ sơ, mẫu thử, set quà. Các nhu cầu là lead/request; không hứa chiết khấu, công nợ hoặc nguồn cung chưa được xác minh.

## 3. Phạm vi release đề xuất
| Gate | Giá trị cần có | Hoãn |
|---|---|---|
| R0 | Audit repo, domain/ERD, contract, security & deployment baseline | Chọn provider/cloud |
| R1 | Catalog + CMS publish → B2B cập nhật, trang sản phẩm nhanh, SEO/WebMCP regression | Full migration 248 trang |
| R2 | Lead/RFQ, công cụ tính cost, liên kết nhà cung cấp, tài khoản/quyền cần thiết | Giao dịch thật |
| R3 | Bizzy tìm sản phẩm/kiến thức, SEO brief→review, AI streaming, workflow có provider thật | 7 agent riêng biệt, toàn bộ 9 canvas cùng lúc |
| R4+ | Partner CRM, canvas mở rộng, Haravan adapters thực, BI khi đủ dữ liệu | POS/forecast/commission/sell-out nếu thiếu quyền/dữ liệu |

## 4. Data ownership
- FOOD2BIZ: taxonomy, nội dung bổ sung, CMS/revisions, business profiles, lead, phương án, conversations, SEO briefs, approvals, audit.
- Nhà cung cấp/Haravan: SKU/variant ngoài, giá giao dịch, tồn kho, đơn hàng, giao nhận và thanh toán; chỉ đọc/đồng bộ khi được cấp quyền. Không tự gọi API mua hàng.
- Khách hàng/POS: giá nhập do khách khai, sell-out, số lượng kho/lô; tách theo organization, có provenance; không coi sell-in là sell-out.
- Mỗi record bên ngoài có source/connection/external ID/fetched_at; missing ≠ 0; dữ liệu demo không nhập production. Ảnh/tài liệu cần quyền sử dụng.

## 5. ADR cần chủ dự án quyết định
| ID | Vấn đề | Default an toàn khi chưa chốt |
|---|---|---|
| ADR-01 | FOOD2BIZ vs FUDII, tên app Creator/Partner, branding | Giữ tên repo hiện tại |
| ADR-02 | Giá demo ở HTML vs public no-price | Không xuất giá public; RFQ hoặc user input |
| ADR-03 | Haravan PKG/ĐT quyền API, field ownership, sync cadence | Chỉ chuẩn bị contract/mapping, link xác minh |
| ADR-04 | Ai được duyệt/xuất bản, phân tách reviewer | Không tự publish; quyền riêng, duyệt đúng revision |
| ADR-05 | LLM/cloud, dữ liệu được gửi provider, ngân sách | Provider disabled, không fake success |
| ADR-06 | Retention, consent, AI training crawlers | Giữ cấu hình hiện hữu có ghi nhận, không tự đổi; chưa bật phân phối |
| ADR-07 | POS, sell-out, partner commission, chính sách tín dụng | Chưa có dữ liệu => disabled/insufficient data |
| ADR-08 | Tải dự kiến, SLO, RPO/RTO, hạ tầng | Mục tiêu thử nghiệm, không cam kết |
| ADR-09 | Thiết kế V4 editorial vs màu brand CSS khác | B trình so sánh token, chủ repo chốt |
| ADR-10 | Phạm vi role/organization, hồ sơ pháp lý | Least privilege, chưa triển khai e-sign nếu chưa duyệt |

Không tự tạo quyết định kinh doanh từ dữ liệu prototype. Mỗi ADR có context, options, decision, owner, date, impacts.
