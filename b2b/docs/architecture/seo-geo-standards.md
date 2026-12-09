# Chuẩn SEO / GEO / AEO cho Web B2B

Bắt buộc với **mọi route công khai** mới hoặc sửa (`apps/web-b2b/src/app/(public)`). Dùng tính năng có sẵn của Next.js + schema-dts; không tự viết framework metadata/sitemap/audit.

## 1. Kỹ thuật (đã áp dụng — giữ nguyên khi thêm trang)
| Yêu cầu | Cách làm trong code |
|---|---|
| HTML đầy đủ từ server | Trang là Server Component; `(public)/layout.tsx` đặt `dynamic = "force-dynamic"`, dữ liệu API cache 5 phút (`PUBLIC_CACHE`). Không ẩn nội dung chính sau click/JS |
| Title/description duy nhất, canonical, Open Graph | `generateMetadata` → `pageMetadata()` (`lib/seo/metadata.ts`); ghi đè từ cột `seo_*` khi nhân viên nhập |
| 1 thẻ H1, heading đúng thứ tự | H1 = tên trang; danh sách sản phẩm dưới H2 |
| Breadcrumb + JSON-LD | `<Breadcrumbs>` (BreadcrumbList) trên mọi trang con |
| URL thân thiện, status đúng | slug tiếng Việt không dấu; `orNotFound()` → 404 thật; URL `.html` cũ → 308 |
| Phân trang / tìm kiếm | `?trang=N` tự canonical; `?q=` noindex + canonical về `/san-pham` |
| Không index khu riêng tư | `robots.ts` disallow + header `X-Robots-Tag` cho `/tai-khoan`, `/dang-nhap`, `/dang-ky`; Admin/Creator noindex toàn bộ |
| Sitemap tự động | `sitemap.ts` từ `/catalog/index-entries` + `/content/index-entries` (chỉ trang published, không noindex), có `lastModified` |
| Ảnh | `next/image` (`sizes`, `priority` cho ảnh đầu), `alt` = tên sản phẩm/món; font `next/font` 2 độ đậm |
| Không lộ giá | API công khai không có cột giá; test `test_product_detail_has_no_price…` + script audit kiểm tra HTML |

## 2. Structured data (schema-dts, `lib/seo/structured-data.ts`)
| Trang | JSON-LD |
|---|---|
| Mọi trang | `Organization`, `WebSite` |
| Danh sách, danh mục, eCatalogue | `ItemList`, `BreadcrumbList` |
| Sản phẩm | `Product` (name, sku, gtin **chỉ khi checksum hợp lệ**, brand, category, countryOfOrigin, image, url) |
| Công thức | `Recipe` (ingredients, HowToStep, yield, totalTime) |
| Bài viết | `Article` (author = tổ chức khi chưa có chuyên gia thật) |

Không khai báo `offers`, giá, review, rating, tồn kho. Hệ quả có chủ đích: sản phẩm **không đủ điều kiện rich result Product** của Google (cần giá công khai) — quyết định kinh doanh. FAQPage chỉ thêm khi có hỏi đáp thật. Kiểm tra: Schema Markup Validator / Rich Results Test sau khi deploy công khai (⏳).

## 3. Crawler AI (đối chiếu tài liệu chính thức 05/12/2026)
| Nhóm | Bot | Chính sách hiện tại |
|---|---|---|
| Tìm kiếm | Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot | Cho phép khu công khai |
| Người dùng yêu cầu | ChatGPT-User, Claude-User, Perplexity-User | Cho phép (thường không theo robots.txt) |
| Huấn luyện mô hình | GPTBot, ClaudeBot, Google-Extended, CCBot, Applebot-Extended | `AI_TRAINING_CRAWLERS=allow` (mặc định) \| `disallow` — **cần doanh nghiệp quyết định** |

Khi deploy: kiểm tra thêm CDN/WAF không chặn các bot trên, và `SITE_URL` đúng tên miền. `/llms.txt` có sẵn (tóm tắt site cho agent) — không phải yếu tố xếp hạng.

## 4. GEO/AEO — nội dung
- **Entity nhất quán**: tên tổ chức (`SITE_NAME`), công ty phân phối (bảng `companies`), thương hiệu, danh mục, loại hình khách hàng dùng cùng tên ở trang, JSON-LD, sitemap, llms.txt.
- **Câu trả lời trực tiếp**: mỗi trang có đoạn mở đầu nói rõ "là gì / cho ai"; thông số dạng bảng (`<dl>`, `<table>`): quy cách, đơn vị, xuất xứ, hạn dùng; công thức có định lượng + công cụ tính giá vốn.
- **Ngày cập nhật & nguồn**: bài viết hiển thị `<time>` cập nhật; `source_note` hiển thị khi có. Cần thêm tác giả/chuyên gia thật (E-E-A-T) ⏳.
- **Topic cluster** theo loại hình: trang giải pháp `/giai-phap/<loại>` (trụ cột) ↔ công thức, bài viết, danh mục liên quan. Mở rộng nội dung bằng Claude SEO (`seo-cluster`, content brief) — không sinh hàng loạt bài AI chất lượng thấp.
- Không review giả, backlink mua, nội dung riêng cho crawler.

## 5. Kiểm tra trước khi tạo PR có sửa trang công khai
1. `pnpm run lint && pnpm run typecheck && pnpm run test && pnpm run build`
2. Chạy stack Docker → `pnpm seo:lhci` (SEO ≥ 95, Accessibility ≥ 95 bắt buộc; Performance ≥ 90 cảnh báo). CI chạy lại tự động.
3. Trang mới: có trong sitemap? 1 H1? canonical? JSON-LD hợp lệ? không giá?
4. Nếu đã cài Claude SEO: `/seo page http://localhost:8080/<trang>` và `/seo schema …`; đính kèm điểm chính vào PR.

## 6. Đo lường (không tự xây nền tảng analytics)
Lighthouse CI (mỗi PR) · Unlighthouse (crawl nhiều trang, `pnpm seo:unlighthouse`) · Claude SEO audit · sau khi deploy: Google Search Console, Bing Webmaster Tools (+ AI Performance), IndexNow nếu phù hợp, GA4 nếu doanh nghiệp đồng ý · benchmark AI Search 50 câu: `reports/geo/ai-search-benchmark.md` (**Pending** tới khi site công khai & được index). Điểm audit không phải thứ hạng thật; không cam kết top 1.
