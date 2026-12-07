// Lighthouse CI cho các trang công khai của Web B2B (chạy trên stack Docker: http://localhost:8080).
// Ngưỡng theo tiêu chí MVP: SEO ≥ 95, Accessibility ≥ 95 (bắt buộc); Performance ≥ 90 (cảnh báo —
// điểm lab dao động trên máy CI, Core Web Vitals thật phải đo bằng dữ liệu người dùng).
// Báo cáo lưu ở .lighthouseci/ (không tải lên dịch vụ công khai).
const BASE = process.env.LHCI_BASE_URL ?? "http://localhost:8080";
const PATHS = [
  "/",
  "/san-pham",
  "/san-pham/nuoc-ep-quyt-malee-200-ml",
  "/danh-muc/cotdua",
  "/giai-phap/cafe",
  "/cong-thuc/ca-ri-do-vai",
  "/goc-am-thuc/food-cost",
];

module.exports = {
  ci: {
    collect: {
      url: PATHS.map((p) => BASE + p),
      numberOfRuns: Number(process.env.LHCI_RUNS ?? 3),
      settings: { chromeFlags: "--headless=new --no-sandbox" },
    },
    assert: {
      assertions: {
        "categories:seo": ["error", { minScore: 0.95, aggregationMethod: "median-run" }],
        "categories:accessibility": ["error", { minScore: 0.95, aggregationMethod: "median-run" }],
        "categories:best-practices": ["warn", { minScore: 0.9, aggregationMethod: "median-run" }],
        "categories:performance": ["warn", { minScore: 0.9, aggregationMethod: "median-run" }],
        "largest-contentful-paint": [
          "warn",
          { maxNumericValue: 2500, aggregationMethod: "median-run" },
        ],
        "cumulative-layout-shift": [
          "error",
          { maxNumericValue: 0.1, aggregationMethod: "median-run" },
        ],
        "total-blocking-time": ["warn", { maxNumericValue: 200, aggregationMethod: "median-run" }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
