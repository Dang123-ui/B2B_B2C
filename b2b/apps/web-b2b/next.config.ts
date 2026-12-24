import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  // Dùng output standalone cho Docker; trên Vercel để mặc định để Edge/CDN tối ưu trực tiếp.
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@fudii/ui", "@fudii/api-client", "@fudii/auth-client"],
  poweredByHeader: false,
  images: {
    // Ảnh minh họa công thức/bài viết trong bản thiết kế lấy từ Unsplash; ảnh sản phẩm nằm ở /public.
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  async redirects() {
    // URL cũ của bản thiết kế FOOD2BIZ (vd. /san-pham/abc.html) → URL mới không đuôi .html
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/:path*.html", destination: "/:path*", permanent: true },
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
