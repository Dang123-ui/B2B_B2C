import type { Me } from "@fudii/api-client";
import { useOutletContext } from "react-router";

const B2B_URL = import.meta.env.VITE_B2B_URL ?? "http://localhost:8080";
const ROLE: Record<string, string> = { kol: "KOL", koc: "KOC", ctv: "Cộng tác viên" };

export function OverviewPage() {
  const me = useOutletContext<Me>();
  return (
    <>
      <h1 className="text-2xl font-bold">Xin chào, {me.full_name || me.email}</h1>
      <p className="text-muted-foreground">
        Vai trò: {ROLE[me.role] ?? me.role} · Tài khoản đã được kích hoạt.
      </p>
      <section className="mt-6 rounded-lg border bg-card p-4">
        <h2 className="font-semibold">Bắt đầu với dữ liệu sản phẩm thật</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Liên kết giới thiệu, hoa hồng, đơn hàng và thanh toán đang được xây dựng (cần chốt quy tắc
          hoa hồng). Trong lúc chờ, bạn có thể dùng danh mục, công thức và bài viết công khai để làm
          nội dung.
        </p>
        <ul className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-primary">
          <li>
            <a href={`${B2B_URL}/san-pham`}>Sản phẩm</a>
          </li>
          <li>
            <a href={`${B2B_URL}/cong-thuc`}>Công thức</a>
          </li>
          <li>
            <a href={`${B2B_URL}/goc-am-thuc`}>Góc ẩm thực</a>
          </li>
        </ul>
      </section>
    </>
  );
}
