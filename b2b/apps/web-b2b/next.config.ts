import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  // Dùng output standalone cho Docker; trên Vercel để mặc định để Edge/CDN tối ưu trực tiếp.
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@fudii/ui", "@fudii/api-client", "@fudii/auth-client"],
  poweredByHeader: false,
  images: {
    // Ảnh minh họa công thức/bài viết trong bản thiết kế lấy từ Unsplash; ảnh động từ MinIO CDN qua MEDIA_PUBLIC_HOST.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      ...(process.env.MEDIA_PUBLIC_HOST
        ? [
            {
              protocol: "https" as const,
              hostname: process.env.MEDIA_PUBLIC_HOST.replace(/^https?:\/\//, "").split("/")[0]!,
            },
          ]
        : []),
    ],
  },
  async redirects() {
    // URL cũ của bản thiết kế FOOD2BIZ (vd. /san-pham/abc.html) → URL mới không đuôi .html
    // Giữ nguyên các tệp HTML tĩnh flipbook trong /v39-ecat/*.html để iframe tải trực tiếp từ Edge CDN.
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/giai-phap/:path*.html", destination: "/giai-phap/:path*", permanent: true },
      { source: "/san-pham/:path*.html", destination: "/san-pham/:path*", permanent: true },
      { source: "/danh-muc/:path*.html", destination: "/danh-muc/:path*", permanent: true },
      { source: "/ecatalogue/:path*.html", destination: "/ecatalogue/:path*", permanent: true },
      { source: "/cong-thuc/:path*.html", destination: "/cong-thuc/:path*", permanent: true },
      { source: "/goc-am-thuc/:path*.html", destination: "/goc-am-thuc/:path*", permanent: true },
    ];
  },
  async rewrites() {
    // `next dev` không qua NGINX: chuyển /api sang backend (mặc định Docker ở cổng 8000).
    // Trên Vercel review Frontend thuần (chưa khai báo API_INTERNAL_URL) thì bỏ rewrite localhost.
    const api = process.env.API_INTERNAL_URL ?? (process.env.VERCEL ? "" : "http://localhost:8000");
    return api ? [{ source: "/api/:path*", destination: `${api}/api/:path*` }] : [];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Trang riêng tư không được index dù bot bỏ qua robots.txt.
      ...["/tai-khoan/:path*", "/dang-nhap", "/dang-ky"].map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
};

export default config;
