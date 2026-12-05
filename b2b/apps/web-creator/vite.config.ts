import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Build ra file tĩnh (dist/) — production phục vụ bằng NGINX, không cần Node.
// Dev: /api chuyển sang backend (Docker, cổng 8000) để cùng origin → cookie phiên hoạt động.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { "/api": process.env.API_INTERNAL_URL ?? "http://localhost:8000" } },
});
