// Cấu hình website công khai. Tự nhận tên miền Vercel (VERCEL_PROJECT_PRODUCTION_URL / VERCEL_URL)
// khi chưa khai báo SITE_URL để og:image / canonical / sitemap luôn dùng HTTPS công khai.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
export const SITE_URL = (
  process.env.SITE_URL ||
  (vercelHost ? `https://${vercelHost}` : "http://localhost:8080")
).replace(/\/$/, "");
export const SITE_NAME = process.env.SITE_NAME ?? "FOOD2BIZ";
export const DEFAULT_OG_IMAGE = "/images/og-food2biz.jpg";
export const SITE_DESCRIPTION =
  "Thực phẩm nhập khẩu chính ngạch cho siêu thị mini, tạp hóa, nhà hàng, café, khách sạn, bếp ăn và đại lý — danh mục, giải pháp theo mô hình kinh doanh, công thức định lượng và kiến thức vận hành.";

/** Đường dẫn không được index (robots.txt + X-Robots-Tag). */
export const PRIVATE_PATHS = ["/tai-khoan", "/dang-nhap", "/dang-ky", "/api/"];

/** Dữ liệu công khai đọc từ API được cache 5 phút (ISR); trang riêng tư không dùng cache này. */
export const PUBLIC_CACHE = { cache: "force-cache", next: { revalidate: 300 } } as const;
