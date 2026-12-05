// Cấu hình website công khai. SITE_URL bắt buộc đúng tên miền thật khi triển khai (canonical, sitemap).
export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:8080").replace(
  /\/$/,
  "",
);
export const SITE_NAME = process.env.SITE_NAME ?? "FUDII";
export const SITE_DESCRIPTION =
  "Thực phẩm nhập khẩu chính ngạch cho siêu thị mini, tạp hóa, nhà hàng, café, khách sạn, bếp ăn và đại lý — danh mục, giải pháp theo mô hình kinh doanh, công thức định lượng và kiến thức vận hành.";

/** Đường dẫn không được index (robots.txt + X-Robots-Tag). */
export const PRIVATE_PATHS = ["/tai-khoan", "/dang-nhap", "/dang-ky", "/api/"];

/** Dữ liệu công khai đọc từ API được cache 5 phút (ISR); trang riêng tư không dùng cache này. */
export const PUBLIC_CACHE = { cache: "force-cache", next: { revalidate: 300 } } as const;
