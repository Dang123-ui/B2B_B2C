import { RequireAuth, useLogout } from "@fudii/auth-client";
import { Button } from "@fudii/ui/components/button";
import { useCallback } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useState } from "react";

// Menu theo tab CTV trong references/management/Management.html (const NAV). KOL/KOC/CTV dùng chung;
// chức năng khác nhau sẽ do role/permission ở backend quyết định. Mục chưa có backend: "sắp có".
const NAV: { label: string; to?: string; group?: boolean }[] = [
  { label: "Tổng quan", to: "/" },
  { label: "Trợ lý AI của tôi" },
  { label: "Bán hàng", group: true },
  { label: "Liên kết & mã QR" },
  { label: "Sản phẩm & hoa hồng" },
  { label: "Trang giới thiệu" },
  { label: "Khách hàng tiềm năng" },
  { label: "Đơn hàng & hoa hồng" },
  { label: "Khách hàng của tôi" },
  { label: "Thu nhập & thưởng", group: true },
  { label: "Thanh toán" },
  { label: "Thưởng KPI & referral" },
  { label: "Hạng & điểm thưởng" },
  { label: "Quà tặng" },
  { label: "Hỗ trợ", group: true },
  { label: "Tài nguyên bán hàng", to: "/tai-nguyen" },
  { label: "Mời CTV mới" },
  { label: "Hồ sơ & hợp đồng" },
];

const ICON: Record<string, string> = {
  "Tổng quan": "🏠",
  "Trợ lý AI của tôi": "✨",
  "Liên kết & mã QR": "🔗",
  "Sản phẩm & hoa hồng": "🛒",
  "Trang giới thiệu": "📱",
  "Khách hàng tiềm năng": "📇",
  "Đơn hàng & hoa hồng": "🧾",
  "Khách hàng của tôi": "💬",
  "Thanh toán": "💳",
  "Thưởng KPI & referral": "🏆",
  "Hạng & điểm thưởng": "🏅",
  "Quà tặng": "🎁",
  "Tài nguyên bán hàng": "🗂️",
  "Mời CTV mới": "🤝",
  "Hồ sơ & hợp đồng": "👤",
};

export function CreatorLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);
  const toLogin = useCallback(() => navigate("/dang-nhap", { replace: true }), [navigate]);
  const title = NAV.find((item) => item.to === location.pathname)?.label ?? "Cổng CTV";
  return (
    <RequireAuth app="creator" onAnonymous={toLogin}>
      {(me) => (
        <div className="min-h-screen bg-[#F7F9FD] text-[#13204A] lg:flex">
          {menuOpen && (
            <button
              type="button"
              aria-label="Đóng menu"
              className="fixed inset-0 z-30 bg-[#13204A]/40 lg:hidden"
              onClick={() => setMenuOpen(false)}
            />
          )}
          <aside
            id="creator-menu"
            className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col bg-[#13204A] text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
          >
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <div>
                <strong className="text-xl tracking-wide">FUDII</strong>
                <span className="ml-2 rounded-md bg-[#FFC93C] px-2 py-1 text-[10px] font-bold tracking-widest text-[#13204A]">
                  PARTNER
                </span>
              </div>
              <button
                type="button"
                className="rounded p-2 lg:hidden"
                aria-label="Đóng menu"
                onClick={() => setMenuOpen(false)}
              >
                ✕
              </button>
            </div>
            <p className="mx-3 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold">
              🧑‍🍳 Cổng CTV · {me.role.toUpperCase()}
            </p>
            <nav aria-label="Menu cộng tác viên" className="mt-3 flex-1 overflow-y-auto px-2 pb-5">
              <ul className="space-y-1 text-sm">
                {NAV.map((it) => (
                  <li key={it.label}>
                    {it.group ? (
                      <p className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-widest text-[#9DAAD2]">
                        {it.label}
                      </p>
                    ) : it.to ? (
                      <NavLink
                        to={it.to}
                        end
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-10 items-center rounded-lg px-3 py-2 text-[#DCE3F7] hover:bg-white/10 aria-[current=page]:bg-[#1E3FA8] aria-[current=page]:font-semibold"
                      >
                        <span aria-hidden="true" className="mr-3 w-5 shrink-0 text-center">
                          {ICON[it.label]}
                        </span>
                        {it.label}
                      </NavLink>
                    ) : (
                      <span
                        aria-disabled="true"
                        className="flex min-h-10 items-center justify-between px-3 py-2 text-white/50"
                      >
                        <span aria-hidden="true" className="mr-3 w-5 shrink-0 text-center">
                          {ICON[it.label]}
                        </span>
                        <span className="min-w-0 flex-1">{it.label}</span>
                        <span className="text-[10px]">sắp có</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
            <p className="border-t border-white/10 px-4 py-3 text-xs text-[#9DAAD2]">{me.email}</p>
          </aside>
          <div className="min-w-0 flex-1">
            <header className="sticky top-0 z-20 flex min-h-[62px] items-center gap-3 border-b border-[#E3E7F2] bg-white px-4 text-sm sm:px-6">
              <button
                type="button"
                aria-label="Mở menu"
                aria-controls="creator-menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
                className="grid h-10 w-10 place-items-center rounded-lg bg-[#F3F6FC] lg:hidden"
              >
                ☰
              </button>
              <strong className="min-w-0 truncate text-base">{title}</strong>
              <span className="ml-auto hidden max-w-48 truncate font-semibold sm:block">
                {me.full_name || me.email}
              </span>
              <Button variant="outline" size="sm" onClick={() => logout().then(toLogin)}>
                Đăng xuất
              </Button>
            </header>
            <main
              id="noi-dung"
              className="mx-auto w-full max-w-[1440px] px-4 pb-24 pt-6 sm:px-6 lg:pb-12"
            >
              <Outlet context={me} />
            </main>
          </div>
          <nav
            aria-label="Điều hướng nhanh"
            className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-[#E3E7F2] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            <NavLink
              to="/"
              end
              className="flex min-h-16 flex-col items-center justify-center text-xs font-semibold text-[#55618C] aria-[current=page]:text-[#1E3FA8]"
            >
              <span aria-hidden="true" className="text-lg">
                🏠
              </span>
              Tổng quan
            </NavLink>
            <NavLink
              to="/tai-nguyen"
              className="flex min-h-16 flex-col items-center justify-center text-xs font-semibold text-[#55618C] aria-[current=page]:text-[#1E3FA8]"
            >
              <span aria-hidden="true" className="text-lg">
                🗂️
              </span>
              Tài nguyên
            </NavLink>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex min-h-16 flex-col items-center justify-center text-xs font-semibold text-[#55618C]"
            >
              <span aria-hidden="true" className="text-lg">
                ☰
              </span>
              Thêm
            </button>
          </nav>
        </div>
      )}
    </RequireAuth>
  );
}
