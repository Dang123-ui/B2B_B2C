import { BackendStatus } from "@fudii/ui";

// Khu vực chức năng tách từ không gian "ctv" của b2b/Management.html — chưa triển khai.
// KOL, KOC, CTV dùng chung web này; chức năng khác nhau do role/permission ở backend quyết định.
const AREAS = [
  "Tổng quan & Trợ lý AI",
  "Liên kết giới thiệu & mã QR",
  "Sản phẩm & mức hoa hồng",
  "Trang giới thiệu cá nhân",
  "Khách hàng tiềm năng & khách hàng của tôi",
  "Đơn hàng & hoa hồng",
  "Thanh toán",
  "Thưởng KPI, hạng & điểm, quà tặng",
  "Tài nguyên bán hàng",
  "Mời CTV mới",
  "Hồ sơ & hợp đồng",
];

export default function AffiliateHome() {
  return (
    <>
      <h1>Web Affiliate</h1>
      <p className="muted">
        Dành cho KOL, KOC và cộng tác viên (role <code>kol</code>, <code>koc</code>,{" "}
        <code>ctv</code>, quyền <code>affiliate:access</code>).
      </p>
      <h2>Trạng thái hệ thống</h2>
      <BackendStatus />
      <h2>Khu vực chức năng (chưa triển khai)</h2>
      <ul className="grid">
        {AREAS.map((a) => (
          <li key={a} className="card">
            {a}
          </li>
        ))}
      </ul>
    </>
  );
}
