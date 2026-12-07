# Báo cáo SEO kỹ thuật — 05/12/2026 (issue #4)

Máy đo: Windows 11, Chrome 158 headless, Lighthouse 13.6 qua Lighthouse CI 0.16.1 (giả lập di động, mạng chậm). Stack Docker local (`http://localhost:8080`), dữ liệu tham khảo dev. **Điểm lab, không phải dữ liệu người dùng thật** — Core Web Vitals thật cần đo sau khi deploy (CrUX/Search Console).

## 1. Trước (baseline): bản thiết kế `references/landing/Langding_page_v2.html`
Mở bằng máy chủ tĩnh, 1 lần đo:

| Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS | Dung lượng tải |
|---|---|---|---|---|---|---|---|
| **25** | 100 | n/a (lỗi đo) | 90 | **142 s** | 3 678 ms | 0,013 | **29,7 MB** |

Lighthouse chỉ chấm lớp vỏ ngoài (thiếu meta description). Vấn đề SEO thật lớn hơn điểm số: 224 trang nằm trong JSON và hiển thị qua iframe dựng bằng JavaScript → một URL duy nhất, crawler không đọc được nội dung trang con, không sitemap/robots thật.

## 2. Sau: Web B2B mới — Lighthouse CI (`pnpm seo:lhci`, trung vị 3 lần/trang)

| Trang | Perf | A11y | BP | SEO | LCP (ms) | TBT (ms) | CLS |
|---|---|---|---|---|---|---|---|
| `/` | 100 | 100 | 100 | 100 | 794 | 67 | 0 |
| `/san-pham` | 93 | 100 | 100 | 100 | 3 199 | 59 | 0 |
| `/san-pham/nuoc-ep-quyt-malee-200-ml` | 95 | 100 | 100 | 100 | 2 793 | 67 | 0 |
| `/danh-muc/cotdua` | 96 | 100 | 100 | 100 | 2 852 | 56 | 0 |
| `/giai-phap/cafe` | 100 | 100 | 100 | 100 | 782 | 50 | 0 |
| `/cong-thuc/ca-ri-do-vai` | 93 | 100 | 100 | 100 | 3 090 | 103 | 0 |
| `/goc-am-thuc/food-cost` | 96 | 100 | 100 | 100 | 2 733 | 47 | 0 |

Assertion (`lighthouserc.cjs`): **PASS** (SEO ≥ 95, A11y ≥ 95, CLS ≤ 0,1 bắt buộc). Cảnh báo còn lại: **LCP 2,7–3,2 s > 2,5 s** ở trang có ảnh lớn (ảnh sản phẩm/ảnh món Unsplash qua bộ tối ưu ảnh, mạng giả lập chậm).

### Đã sửa sau lần đo đầu (1 lần/trang)
| Vấn đề | Trước sửa | Sửa | Sau |
|---|---|---|---|
| Lỗi console `/favicon.ico` 404 | BP 96 | thêm `app/icon.svg` | BP 100 |
| Vùng chạm nhỏ (link chân trang) | A11y 94–96 | `inline-block py-1` | A11y 100 |
| Heading nhảy H1→H3 ở lưới sản phẩm | A11y 94–95 | H2 ẩn "Danh sách sản phẩm" | A11y 100 |
| JS WebMCP (Zod, schema) tải ở mọi trang | TBT 100–280 ms, Perf 85–94 | chỉ tải khi trình duyệt có `document.modelContext` | TBT 47–103 ms, Perf 93–100 |
| Font 3 độ đậm × 2 subset tải trước | — | còn 2 độ đậm | ít request font hơn |

## 3. Unlighthouse — crawl nhiều trang (`pnpm exec unlighthouse-ci`)
Phát hiện 189 URL từ sitemap; lấy mẫu 4 trang/nhóm route động → **40 trang** trong 211 s.

| Chỉ số (40 trang) | Trung bình | Thấp nhất |
|---|---|---|
| Performance | 100 | 92 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 94 | 66 |

SEO < 95 ở 8 trang: `/dang-nhap`, `/dang-ky` (noindex có chủ đích — đã loại khỏi lần quét sau trong `unlighthouse.config.ts`) và `/san-pham?trang=1…6`. **Lỗi thật đã sửa**: phân trang từng bị noindex + canonical về trang 1 (trái hướng dẫn Google) → nay mỗi trang `?trang=N` tự canonical, chỉ `?q=` (tìm kiếm nội bộ) noindex. Xác nhận bằng HTML: `/san-pham?trang=2` canonical `…/san-pham?trang=2`, không thẻ robots. **Chưa chạy lại Unlighthouse sau sửa** (NOT RUN).

## 4. Kiểm tra crawl toàn bộ sitemap (script kiểm tra trong phiên, 189 URL)
HTTP 200: 189/189 · đúng 1 H1: 189/189 · meta description + canonical: 189/189 · title trùng: 0 · JSON-LD lỗi cú pháp: 0 · dữ liệu giá trong HTML: 0 · **link nội bộ hỏng: 0**. Thêm: URL `.html` cũ → 308; slug không tồn tại → 404 thật; `/tai-khoan` có `X-Robots-Tag: noindex, nofollow`; Admin/Creator noindex toàn bộ.

## 5. Claude SEO
**NOT RUN** — plugin phải do người dùng cài bằng lệnh `/plugin` trong Claude Code (Claude không chạy được lệnh này). Sau khi cài: `/seo setup` → `/seo audit http://localhost:8080` (baseline) → sửa → audit lại → lưu báo cáo cạnh file này.

## Việc tiếp theo
1. Giảm LCP trang có ảnh: ảnh món tự lưu (không hotlink Unsplash), kích thước ảnh nhỏ hơn cho màn hình di động.
2. Chạy lại Unlighthouse sau sửa phân trang; chạy Claude SEO audit.
3. Sau deploy công khai: Rich Results Test, Search Console, Bing Webmaster, CrUX.
