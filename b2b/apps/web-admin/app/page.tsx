import { BackendStatus } from "@fudii/ui";

// Khu vực chức năng tách từ không gian "admin" của b2b/Management.html — chưa triển khai.
const AREAS = [
  "Tổng quan & Trung tâm điều hành",
  "Bán hàng: đơn hàng, vận chuyển, hội thoại đa kênh",
  "Hàng hóa: sản phẩm, tồn kho, nhập hàng & nhà cung cấp",
  "Khách hàng: CRM, tích điểm, đánh giá",
  "Marketing: khuyến mãi, chiến dịch tự động",
  "Kênh bán: Haravan, sàn TMĐT, website",
  "Tài chính & báo cáo",
  "Quản lý Affiliate: KOL/KOC/CTV, chương trình hoa hồng",
  "Hệ thống: nhân viên & phân quyền, cấu hình, tích hợp",
];

export default function AdminHome() {
  return (
    <>
      <h1>Web quản trị FUDII</h1>
      <p className="muted">
        Dành cho đội ngũ quản trị và vận hành. Đăng nhập bằng tài khoản role <code>admin</code> hoặc{" "}
        <code>staff</code> (quyền <code>admin:access</code>).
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
