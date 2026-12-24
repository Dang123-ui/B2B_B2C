# Hợp đồng API CMS & Dữ liệu Động (Không Chồng Chéo — Single Source of Truth)

> Tài liệu thiết kế ranh giới API chuẩn giữa **Agent A (Backend/DB)**, **Agent B (`web-b2b` & `web-admin` Tab `/cms`)** và **Agent C (Cache/SSE)** để tránh trùng lặp dữ liệu, trùng endpoint hoặc xung đột sở hữu sau này.

---

## 1. Nguyên tắc phân tách (Zero-Overlap Rule)

| Tầng dữ liệu | Nguồn chân lý (Single Source of Truth) | Quy tắc chống chồng chéo |
| --- | --- | --- |
| **1. Nghiệp vụ lõi (Domain Catalog & Content)** | Các bảng sẵn có ở A0: `products`, `categories`, `brands`, `companies`, `ecatalogues`, `solutions`, `recipes`, `articles` | **Tuyệt đối không nhân bản** thông tin sản phẩm, ngành hàng, giải pháp hay công thức vào JSON Landing Page. Landing Page chỉ lưu **slug/ID tham chiếu** (ví dụ `heroCategorySlug`, `featuredArticleSlug`, `productIds`). |
| **2. Số liệu tổng hợp động (Live Aggregated Stats)** | `GET /api/v1/public/stats` (tính từ DB thật + cho phép override trong CMS nếu cần) | Mọi con số (`mã thực phẩm`, `mã nhập khẩu`, `quốc gia`, `thương hiệu`, `nhà cung cấp`, `khách hàng`, `chuỗi bán lẻ`, `số ngành hàng`) **không bao giờ hardcode tĩnh**. |
| **3. Đối tác & Logo khách hàng (`cl37`)** | Bảng riêng `partner_logos` (`GET /api/v1/public/partner-logos`, CRUD Admin) | Không nhồi 60+ logo vào JSON trang chủ `pages/home` khi số lượng tăng lên hàng trăm. Tách thành bảng có nhóm (`customer` \| `retail_chain`), thứ tự, `dark_bg`, trạng thái duyệt bản quyền `rights_approved` (Q4). |
| **4. Bố cục trang & Cấu hình chung (Presentation CMS)** | `pages` (ví dụ `home`) + `site_settings` (1 bản ghi toàn cục) | Chỉ lưu phần trình bày: thứ tự/ẩn-hiện 13 section, chữ Hero, chọn ngành hàng chủ lực `heroCategorySlug`, 4 câu FAQ (tự sinh `FAQPage` JSON-LD), **1 số Hotline/Zalo duy nhất**, cấu hình **Widget AI BIZZI**, Header/Footer/OG Image. |

---

## 2. Danh mục Endpoint rõ ràng (Public Read vs Admin Write)

### A. Nhóm 1 — Nghiệp vụ lõi (ĐÃ CÓ ở A0 — chỉ mở rộng cột & endpoint Admin ghi)

| Nghiệp vụ | Public Read (đã có) | Admin CMS Write (A1a/A1b mở) | Mở rộng cần thiết (không chồng chéo) |
| --- | --- | --- | --- |
| **Sản phẩm** | `GET /api/v1/catalog/products`, `/{slug}` | Revision workflow 12 ops A0 (`/api/v1/admin/content/product/...`) | Giữ nguyên ADR-02 (0 giá public). |
| **Ngành hàng** *(không cố định 13)* | `GET /api/v1/catalog/categories`, `/{slug}` | `POST/PUT/DELETE` + revision `/api/v1/admin/content/category/...` | Thêm `display_order`, `is_featured_hero` (hoặc chọn `heroCategorySlug` từ CMS `pages/home` — khuyến nghị chọn ở `pages/home` để 1 nơi duy nhất quyết định ô lớn Bento). |
| **Giải pháp theo ngành** (`/giai-phap/[segment]`) | `GET /api/v1/content/solutions`, `/{segment}` | `PUT /api/v1/admin/content/solution/{segment}` (+ revision/publish) | Quản trị trực tiếp `name`, `tagline`, `challenges[]` (`title`, `context`, `text`), `image_url`, `seo` (`seo_title`, `meta_description`, `noindex`) trong tab **Giải pháp theo ngành** ở `/cms`. |
| **Công thức** (`/cong-thuc/[slug]`) | `GET /api/v1/content/recipes`, `/{slug}` | `POST/PUT /api/v1/admin/content/recipe/{slug}` (+ revision/publish) | Quản trị trực tiếp `title`, `lead`, `servings`, `time_minutes`, `segments[]`, `ingredients[]`, `steps[]`, `image_url`, `seo` trong tab **Công thức** ở `/cms`. |
| **Tin thị trường & Bài viết** (`n32` + `/goc-am-thuc`) | `GET /api/v1/content/articles?kind=market_news\|culinary` | `POST/PUT /api/v1/admin/content/article/{slug}` (+ revision/publish) | Dùng chung bảng `articles`, phân biệt bằng `kind` (`"culinary"` \| `"market_news"`) + bổ sung cột cho tin biên tập từ báo mạng: `source_name`, `source_url`, `editorial_note`, `key_points[]`, `takeaway`, `home_slot` (`"lead"` \| `"side"` \| `"more"` \| `null`). |
| **eCatalogue** | `GET /api/v1/content/ecatalogues`, `/{slug}` | Revision workflow `/api/v1/admin/content/ecatalogue/...` | Giữ nguyên, hỗ trợ số lượng động (không giới hạn 4). |

### B. Nhóm 2 — Số liệu tổng hợp động (MỚI — 1 endpoint nhẹ duy nhất)

- **Endpoint:** `GET /api/v1/public/stats`
- **Biến môi trường Web B2B đã gắn sẵn:** `PUBLIC_STATS_CMS_URL` ([cms-public.ts](file:///d:/Thuc_tap/b2b_b2c-worktrees/14-worktrees/24/b2b/apps/web-b2b/src/lib/data/cms-public.ts))
- **Response JSON chuẩn:**
```json
{
  "products": 130,
  "imported": 117,
  "origins": 7,
  "brands": 21,
  "categories": 13,
  "suppliers": 2,
  "customers": 31,
  "chains": 29
}
```
- **Cơ chế kết hợp CMS:** mỗi chỉ số trên Landing Page có cờ `mode: "auto" | "override"`. Khi `"auto"` → lấy số thật từ `GET /api/v1/public/stats`; khi Admin bật `"override"` → hiển thị số nhập tay trong `pages/home`.

### C. Nhóm 3 — Logo khách hàng & Hệ thống bán lẻ (`cl37`) (MỚI — bảng `partner_logos`)

- **Public Read:** `GET /api/v1/public/partner-logos` *(chỉ trả `enabled = true AND rights_approved = true`)*
- **Admin CRUD:** `GET/POST /api/v1/admin/partner-logos`, `PUT/DELETE /api/v1/admin/partner-logos/{id}`, `PATCH /api/v1/admin/partner-logos/reorder`
- **Biến môi trường Web B2B đã gắn sẵn:** `PARTNER_LOGOS_CMS_URL` ([cms-public.ts](file:///d:/Thuc_tap/b2b_b2c-worktrees/14-worktrees/24/b2b/apps/web-b2b/src/lib/data/cms-public.ts))
- **Response JSON chuẩn (`GET /api/v1/public/partner-logos`):**
```json
{
  "customers": [
    { "id": "cust-1", "name": "Annam Gourmet", "imageUrl": "/images/v39/logo37/cust-annam.png", "darkBg": false, "order": 0 }
  ],
  "chains": [
    { "id": "chain-1", "name": "AEON", "imageUrl": "/images/v39/logo37/chain-aeon.png", "darkBg": false, "order": 0 }
  ]
}
```

### D. Nhóm 4 — Bố cục Landing Page & Cài đặt chung (`pages` & `site_settings`)

- **Landing Page (`home`):**
  - `GET /api/v1/public/pages/home` → trả JSON chuẩn `LandingPageConfigSchema` ([landing-schema.ts](file:///d:/Thuc_tap/b2b_b2c-worktrees/14-worktrees/24/b2b/apps/web-b2b/src/features/landing/landing-schema.ts)) — gắn qua `LANDING_CMS_URL`.
  - `GET/PUT /api/v1/admin/pages/{slug}/draft`, `POST .../publish`, `POST .../rollback`.
- **Site Settings (1 số liên hệ duy nhất, Widget AI, Header/Footer, SEO mặc định):**
  - `GET /api/v1/public/site-settings` → trả JSON chuẩn `SiteSettingsSchema` ([site-settings-schema.ts](file:///d:/Thuc_tap/b2b_b2c-worktrees/14-worktrees/24/b2b/apps/web-b2b/src/features/landing/site-settings-schema.ts)) — gắn qua `SITE_SETTINGS_CMS_URL`.
  - `PUT /api/v1/admin/site-settings` (kiểm quyền `admin`, lưu audit log).
- **Thư viện ảnh & Yêu cầu tư vấn (`cta12`):**
  - `GET/POST/DELETE /api/v1/admin/media` (kiểm duyệt bản quyền `Q4`, định dạng WebP/AVIF, `alt`, kích thước).
  - `POST /api/v1/public/leads` (chống spam/rate-limit, lưu consent PDPA) & `GET/PATCH /api/v1/admin/leads`.

---

## 3. Luồng cập nhật tức thì (Admin `/cms` → Web B2B)

1. Nhân viên chỉnh sửa trong 1 tab duy nhất **`Quản trị CMS` (`/cms`)** trên `apps/web-admin` (6 sub-tab: *Landing Page & Số liệu*, *Logo khách hàng*, *Tin thị trường*, *Giải pháp theo ngành*, *Công thức*, *Liên hệ & AI Widget*).
2. Backend (Agent A) validate payload, lưu revision mới vào PostgreSQL, ghi `audit_log` và bắn sự kiện ra outbox (`page.published`, `site_settings.published`, `partner_logos.updated`, `solution.published`, `recipe.published`, `article.published`).
3. Relay/SSE (Agent C) gọi `POST /api/revalidate` (ký HMAC) trên `web-b2b` và đẩy sự kiện SSE cho trình duyệt đang mở → Web B2B cập nhật tức thì mà **không cần build hay khởi động lại container**.
