import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone", // image Docker gọn: chỉ chép server.js + phần phụ thuộc cần thiết
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@fudii/ui", "@fudii/api-client"],
  // Chạy `npm run dev` không qua NGINX: chuyển /api sang backend (mặc định Docker ở cổng 8000).
  async rewrites() {
    const api = process.env.API_URL ?? "http://localhost:8000";
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
  },
};

export default config;
