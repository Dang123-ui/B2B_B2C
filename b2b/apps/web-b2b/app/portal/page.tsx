import { SegmentGrid } from "../SegmentGrid";

export default function PortalIndexPage() {
  return (
    <>
      <h1>Business Portal</h1>
      <p className="muted">
        Sau khi đăng nhập, Portal tự hiển thị theo nhóm khách hàng của tài khoản (dữ liệu từ{" "}
        <code>GET /api/v1/business/portal</code>). Bản khung chưa có màn hình đăng nhập: chọn một
        nhóm bên dưới để xem giao diện dùng chung được cấu hình theo nhóm đó.
      </p>
      <SegmentGrid />
    </>
  );
}
