# Ánh xạ HTML tham khảo → kiến trúc React (05/12/2026)

File HTML trong `b2b/references/` là **bản thiết kế ý tưởng** (dữ liệu, số liệu, chatbot là minh họa). Không nhúng iframe, không chép nguyên khối HTML: dữ liệu công khai được trích bằng `backend/scripts/extract_reference.py` vào `backend/app/seed/reference_data.json`; giao diện dựng lại bằng component React.

**Trạng thái**: ✅ chạy thật với backend · 🟡 khung/giao diện có, dữ liệu nghiệp vụ chưa có · ⏳ chưa làm (không có route giả).

## 1. `landing/Langding_page_v2.html` (FOOD2BIZ v17) → Web B2B

File 28 MB là "hệ thống file ảo" (`<script id="vfs">`): **388 file, 224 trang**, dữ liệu trong `assets/data/{catalog,tools,ai-data}.js`.

| Trang gốc | Chức năng | Route Web B2B | Quyền | API | Trạng thái |
|---|---|---|---|---|---|
| `index.html` | Trang chủ | `/` | công khai | `/content/solutions`, `/catalog/categories`, `/content/recipes`, `/content/articles` | ✅ |
| `san-pham/*.html` (131) | Chi tiết sản phẩm (quy cách, xuất xứ, hạn dùng, GTIN) | `/san-pham/[slug]` | công khai, **không giá** | `/catalog/products/{slug}` | ✅ 130 sản phẩm, 116 ảnh |
| (tìm kiếm trong `catalog.js`) | Danh sách + tìm kiếm không dấu + phân trang | `/san-pham?q=&trang=` | công khai | `/catalog/products` | ✅ |
| `danh-muc/*.html` (13) | Danh mục | `/danh-muc`, `/danh-muc/[slug]` | công khai | `/catalog/categories` | ✅ |
| `giai-phap/*.html` (9 + index) | Giải pháp theo mô hình kinh doanh | `/giai-phap`, `/giai-phap/[segment]` | công khai | `/content/solutions` | ✅ vấn đề/giải pháp/công cụ |
| `ecatalogue/*.html` (4 + index) | eCatalogue theo kênh bán | `/ecatalogue`, `/ecatalogue/[slug]` | công khai | `/content/ecatalogues`, `/catalog/products?ecatalogue=` | ✅ |
| `cong-thuc/*.html` (16 + index) | Công thức chuẩn định lượng | `/cong-thuc`, `/cong-thuc/[slug]` | công khai | `/content/recipes` | ✅ + máy tính giá vốn |
| `goc-am-thuc/*.html` (9 + index) | Kiến thức bếp & vận hành | `/goc-am-thuc`, `/goc-am-thuc/[slug]` | công khai | `/content/articles`, `/content/hubs` | ✅ |
| `ve-food2biz.html`, chính sách, dữ liệu cá nhân | Nội dung tĩnh | — | công khai | — | ⏳ cần nội dung pháp lý thật |
| `bao-gia.html`, `nhap-hang.html`, `dat-hang.html` | Báo giá / giỏ nhập / đặt hàng | — | tài khoản | — | ⏳ module `quotations` (không checkout: mua trên website PKG) |
| `dang-ky-doi-tac.html` | Đăng ký & xác minh đối tác | `/dang-ky` → duyệt ở Web Admin | công khai | `/auth/register`, `/admin/accounts` | ✅ (xác minh email ⏳) |
| `tai-khoan.html` | Cổng tài khoản | `/dang-nhap` → `/tai-khoan` | tài khoản | `/auth/login`, `/auth/me`, `/portal` | ✅ |
| `doi-tac/index.html` | Chương trình Chuyên gia Phát triển Khu vực | — | công khai | — | ⏳ |
| `future-solution/`, `thiet-ke/`, `dashboard/*` (13) | Trợ lý AI minh họa, định hướng thiết kế, dashboard xem thử | — | — | — | ⏳ (AI chưa chọn nhà cung cấp) |
| `assets/data/catalog.js` `PR` | **Bảng giá sỉ** | — | — | — | ❌ không trích (giá theo tài khoản, chưa làm) |
| `catalog.js` `RANK`, `NET`, `PROV`; `ai-data.js` `CTV`, `AGENCY`, `EXPERTS` | Thống kê nhập hàng, danh sách người/khu vực, hoa hồng CTV, nhân vật AI | — | — | — | ❌ không trích (nội bộ/minh họa; hoa hồng là rủi ro cao) |
| `robots.txt`, `sitemap.xml` (bản xem offline) | — | `/robots.txt`, `/sitemap.xml`, `/llms.txt` | công khai | `/catalog/index-entries`, `/content/index-entries` | ✅ sinh tự động |

URL cũ dạng `/san-pham/<slug>.html` → 308 về `/san-pham/<slug>` (`next.config.ts`).

## 2. `management/Management.html` (FUDII OS v6) → Web Admin + Web Creator

SPA 2 không gian (`const NAV`). Bỏ cơ chế chuyển tab Admin/CTV: tách thành 2 ứng dụng React + Vite độc lập, đăng nhập dùng chung backend.

| Nhóm menu gốc (admin) | Route Web Admin | Quyền | API | Trạng thái |
|---|---|---|---|---|
| Tổng quan | `/` (trạng thái hệ thống, số tài khoản chờ duyệt) | `admin:access` | `/health/ready`, `/admin/accounts` | ✅ |
| Hàng hóa → Sản phẩm | `/san-pham` | `admin:access` (route); dữ liệu API công khai | `/catalog/products`, `/catalog/categories` | 🟡 tìm/lọc/phân trang dữ liệu thật; chưa sửa sản phẩm hay giá |
| Khách hàng → duyệt tài khoản (mới, theo luồng đăng ký) | `/tai-khoan` | `accounts:manage` (admin) | `/admin/accounts`, `.../approve`, `.../reject` | ✅ |
| Hệ thống → Tích hợp | `/tich-hop` | `admin:access` | `/admin/integrations` | ✅ trạng thái cấu hình |
| Kênh bán → Website & SEO | `/website-seo` | `admin:access` (route); dữ liệu API công khai | `/catalog/index-entries`, `/content/index-entries` | 🟡 inventory URL đủ điều kiện sitemap; chưa có audit/biên tập/AI |
| Trung tâm điều hành, AI Copilot, Bán hàng (đơn, vận chuyển, hội thoại, livestream), Hàng hóa, CRM, tích điểm, đánh giá, Marketing, Kênh bán & sàn TMĐT, Tài chính & báo cáo, Cộng tác viên (hoa hồng, danh sách, thanh toán), Nhân viên & phân quyền, Flow | hiển thị trong menu với nhãn "sắp có" | — | — | ⏳ (POS/thanh toán ngoài phạm vi) |

| Menu gốc (ctv) | Route Web Creator | Quyền | Trạng thái |
|---|---|---|---|
| Tổng quan | `/` | `creator:access` (kol/koc/ctv) | ✅ hồ sơ + số nội dung công khai thật |
| Tài nguyên bán hàng | `/tai-nguyen` | `creator:access` | 🟡 tìm sản phẩm, xem công thức và bài viết từ API thật; chưa có link affiliate |
| Trợ lý AI, Liên kết & QR, Sản phẩm & hoa hồng, Trang giới thiệu, Khách tiềm năng, Đơn hàng & hoa hồng, Khách của tôi, Thanh toán, KPI & referral, Hạng & điểm, Quà tặng, Mời CTV, Hồ sơ & hợp đồng | menu "sắp có" | — | ⏳ cần dữ liệu và quy tắc nghiệp vụ thật |

## 3. 11 file `account-templates/TaiKhoan_*.html` → một dashboard dùng chung

So sánh trực tiếp (bỏ dòng ảnh base64): **cùng khung giao diện, cùng số dòng mã**; chỉ khác cấu hình. Không dùng `TaiKhoan_dieu-hanh.html` (đã gỡ). Không làm 11 website riêng.

| Điểm chung (component `BusinessDashboard`) | Khác theo loại hình (`backend/app/modules/organizations/business_types.py`) |
|---|---|
| Đầu trang: biểu tượng, tên doanh nghiệp, chức danh, phạm vi dữ liệu | Biểu tượng, tên loại hình, chức danh, câu mô tả, màu nhấn |
| Tab Tổng quan · Đơn hàng · Chứng từ · Hồ sơ & xác minh · Phân quyền | Tab được bật (Nhà máy không có Đơn hàng; Chuyên gia khu vực không có Chứng từ) |
| Việc cần làm hôm nay, AI Insights, Hỏi dữ liệu, bộ lọc | Câu hỏi gợi ý, bộ lọc, chỉ số (⏳ — cần dữ liệu đơn hàng thật) |

| Mã (route `/tai-khoan` theo tài khoản) | Loại hình | Trạng thái |
|---|---|---|
| `sieu-thi-mini`, `tap-hoa`, `me-be`, `nhap-khau`, `nha-hang`, `cafe`, `khach-san`, `bep-an`, `dai-ly` | Khách hàng doanh nghiệp | 🟡 hồ sơ/quyền và giải pháp thật; đơn hàng/chứng từ ⏳ |
| `nha-may` | Nhà máy · Nhãn hàng | 🟡 |
| `chuyen-gia-khu-vuc` | Chuyên gia Phát triển Khu vực | 🟡 |

Đăng nhập → backend xác định loại hình từ doanh nghiệp của tài khoản → `/tai-khoan` hiển thị đúng cấu hình (khách café thấy dashboard café). Tài khoản chờ duyệt thấy thông báo thẩm định.

## Câu hỏi nghiệp vụ còn mở
1. Link mua của 62 sản phẩm Đồng Thắng trỏ `dongthangco.com`: có được làm link "Mua" không? (hiện chỉ cho `phatkiengia.com`, cấu hình `COMMERCE_HOSTS`).
2. Dữ liệu sản phẩm/công thức/bài viết trong bản thiết kế có phải dữ liệu thật để công bố? (hiện ghi `source_note` "cần xác nhận"; production đặt `SEED_REFERENCE_DATA=false`).
3. `chuyen-gia-khu-vuc` giữ ở Web B2B hay chuyển sang Web Creator?
4. Tên thương hiệu hiển thị: FUDII hay FOOD2BIZ (`SITE_NAME`)?
