import { RequireAuth, useLogout } from "@fudii/auth-client";
import { Button } from "@fudii/ui/components/button";
import { useCallback } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";

// Menu theo tab Admin trong references/management/Management.html (const NAV).
// Mục có `to` đã hoạt động với backend thật; mục còn lại chưa triển khai (không tạo trang giả).
type Item = { label: string; to?: string };
const NAV: { group: string; items: Item[] }[] = [
  {
    group: "Điều hành",
    items: [
      { label: "Tổng quan", to: "/" },
      { label: "Trung tâm điều hành" },
      { label: "AI Copilot" },
    ],
  },
  {
    group: "Bán hàng",
    items: [
      { label: "Đơn hàng" },
      { label: "Vận chuyển" },
      { label: "Hội thoại đa kênh" },
      { label: "Livestream & Social" },
    ],
  },
  {
    group: "Hàng hóa",
    items: [{ label: "Sản phẩm" }, { label: "Tồn kho & kho hàng" }, { label: "Nhập hàng & NCC" }],
  },
  {
    group: "Khách hàng",
    items: [
      { label: "Duyệt tài khoản", to: "/tai-khoan" },
      { label: "CRM" },
      { label: "Tích điểm & hạng" },
      { label: "Đánh giá" },
    ],
  },
  { group: "Marketing", items: [{ label: "Khuyến mãi" }, { label: "Chiến dịch & tự động" }] },
  { group: "Kênh bán", items: [{ label: "Kênh bán & sàn TMĐT" }, { label: "Website & SEO" }] },
  {
    group: "Tài chính & báo cáo",
    items: [
      { label: "Sổ quỹ & công nợ" },
      { label: "Hóa đơn điện tử" },
      { label: "Báo cáo kinh doanh" },
    ],
  },
  {
    group: "Cộng tác viên",
    items: [
      { label: "Chương trình hoa hồng" },
      { label: "Danh sách CTV/KOL/KOC" },
      { label: "Thanh toán" },
    ],
  },
  {
    group: "Hệ thống",
    items: [
      { label: "Tích hợp", to: "/tich-hop" },
      { label: "Nhân viên & phân quyền" },
      { label: "Tự động hóa Flow" },
    ],
  },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const logout = useLogout();
  const toLogin = useCallback(() => navigate("/dang-nhap", { replace: true }), [navigate]);
  return (
    <RequireAuth app="admin" onAnonymous={toLogin}>
      {(me) => (
        <div className="min-h-screen md:grid md:grid-cols-[260px_1fr]">
          <aside className="bg-navy p-4 text-white/90">
            <p className="text-lg font-bold text-gold">FUDII Admin</p>
            <nav aria-label="Menu quản trị" className="mt-4 space-y-4 text-sm">
              {NAV.map((g) => (
                <div key={g.group}>
                  <p className="text-xs uppercase tracking-wide text-white/60">{g.group}</p>
                  <ul className="mt-1 space-y-1">
                    {g.items.map((it) => (
                      <li key={it.label}>
                        {it.to ? (
                          <NavLink
                            to={it.to}
                            end
                            className="block rounded px-2 py-1 hover:bg-white/10 aria-[current=page]:bg-white/15 aria-[current=page]:font-semibold"
                          >
                            {it.label}
                          </NavLink>
                        ) : (
                          <span
                            aria-disabled="true"
                            className="flex justify-between px-2 py-1 text-white/50"
                          >
                            {it.label} <span className="text-[10px]">sắp có</span>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>
          <div>
            <header className="flex items-center justify-between border-b bg-card px-6 py-3 text-sm">
              <span>
                {me.full_name || me.email} · {me.role}
              </span>
              <Button variant="outline" size="sm" onClick={() => logout().then(toLogin)}>
                Đăng xuất
              </Button>
            </header>
            <main className="p-6">
              <Outlet />
            </main>
          </div>
        </div>
      )}
    </RequireAuth>
  );
}
