// Unlighthouse: crawl và chạy Lighthouse cho nhiều trang Web B2B (không chỉ trang chủ).
// Chỉ dùng khi phát triển/audit, không phải service production. Chạy (stack Docker đang chạy):
//   pnpm seo:unlighthouse                       (giao diện xem kết quả)
//   pnpm exec unlighthouse-ci --site http://localhost:8080   (CI, báo cáo trong .unlighthouse/)
// Dùng Chrome có sẵn trên máy (biến CHROME_PATH) — không tải Chromium của puppeteer.
export default {
  site: "http://localhost:8080",
  outputPath: ".unlighthouse",
  scanner: {
    sitemap: true,
    // Lấy mẫu mỗi nhóm route động (/san-pham/[slug], /cong-thuc/[slug]…) thay vì quét hết.
    dynamicSampling: 4,
    // Trang riêng tư (noindex có chủ đích) và kết quả tìm kiếm nội bộ không cần chấm SEO.
    exclude: ["/tai-khoan", "/dang-nhap", "/dang-ky", "q="],
    device: "mobile",
  },
  puppeteerOptions: { executablePath: process.env.CHROME_PATH },
  ci: {
    budget: { seo: 95, accessibility: 95, "best-practices": 90, performance: 85 },
    buildStatic: false,
  },
};
