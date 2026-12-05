import { RequireAuth, useLogout } from "@fudii/auth-client";
import { Button } from "@fudii/ui/components/button";
import { useCallback } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";

// Menu theo tab CTV trong references/management/Management.html (const NAV). KOL/KOC/CTV dùng chung;
// chức năng khác nhau sẽ do role/permission ở backend quyết định. Mục chưa có backend: "sắp có".
const NAV: { label: string; to?: string }[] = [
  { label: "Tổng quan", to: "/" },
  { label: "Trợ lý AI bán hàng & nội dung" },
  { label: "Liên kết & mã QR" },
  { label: "Sản phẩm & hoa hồng" },
  { label: "Trang giới thiệu" },
  { label: "Khách hàng tiềm năng" },
  { label: "Đơn hàng & hoa hồng" },
  { label: "Khách hàng của tôi" },
  { label: "Thanh toán" },
  { label: "Thưởng KPI & referral" },
  { label: "Hạng & điểm" },
  { label: "Quà tặng" },
  { label: "Tài nguyên bán hàng" },
  { label: "Livestream & marketing" },
  { label: "Mời CTV mới" },
  { label: "Hồ sơ & hợp đồng" },
];

export function CreatorLayout() {
  const navigate = useNavigate();
  const logout = useLogout();
  const toLogin = useCallback(() => navigate("/dang-nhap", { replace: true }), [navigate]);
  return (
    <RequireAuth app="creator" onAnonymous={toLogin}>
      {(me) => (
        <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
          <aside className="bg-navy p-4 text-white/90">
            <p className="text-lg font-bold text-gold">FUDII Creator</p>
            <nav aria-label="Menu cộng tác viên" className="mt-4">
              <ul className="space-y-1 text-sm">
                {NAV.map((it) => (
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
            </nav>
          </aside>
          <div>
            <header className="flex items-center justify-between border-b bg-card px-6 py-3 text-sm">
              <span>
                {me.full_name || me.email} · {me.role.toUpperCase()}
              </span>
              <Button variant="outline" size="sm" onClick={() => logout().then(toLogin)}>
                Đăng xuất
              </Button>
            </header>
            <main className="p-6">
              <Outlet context={me} />
            </main>
          </div>
        </div>
      )}
    </RequireAuth>
  );
}
