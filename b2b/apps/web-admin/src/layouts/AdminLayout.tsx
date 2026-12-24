import { RequireAuth, useLogout } from "@fudii/auth-client";
import { Button } from "@fudii/ui/components/button";
import { useCallback, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";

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
      { label: "Bán tại quầy (POS)" },
      { label: "Hội thoại đa kênh" },
      { label: "Livestream & Social" },
    ],
  },
  {
    group: "Hàng hóa",
    items: [
      { label: "Sản phẩm", to: "/san-pham" },
      { label: "Tồn kho & kho hàng" },
      { label: "Nhập hàng & NCC" },
    ],
  },
  {
    group: "Khách hàng",
    items: [
      { label: "Duyệt tài khoản", to: "/tai-khoan" },
      { label: "Khách hàng & CRM" },
      { label: "Tích điểm & hạng" },
      { label: "Đánh giá" },
    ],
  },
  { group: "Marketing", items: [{ label: "Khuyến mãi" }, { label: "Chiến dịch & tự động" }] },
  {
    group: "Kênh bán",
    items: [
      { label: "Kênh bán & sàn TMĐT" },
      { label: "Quản trị CMS", to: "/cms" },
      { label: "Website & SEO", to: "/website-seo" },
    ],
  },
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
      { label: "Tổng quan CTV" },
      { label: "Chương trình hoa hồng" },
      { label: "Danh sách CTV" },
      { label: "Khách tiềm năng CTV" },
      { label: "Giao dịch CTV" },
      { label: "Thanh toán CTV" },
      { label: "Xếp hạng CTV" },
      { label: "Tăng trưởng CTV" },
      { label: "Loyalty CTV" },
      { label: "Tài nguyên bán hàng" },
      { label: "Quà tặng CTV" },
      { label: "AI Hub CTV" },
    ],
  },
  {
    group: "Hệ thống",
    items: [
      { label: "Thiết lập vận hành" },
      { label: "Tích hợp", to: "/tich-hop" },
      { label: "Nhân viên & phân quyền" },
      { label: "Tự động hóa (Flow)" },
      { label: "Cấu hình" },
      { label: "Hướng dẫn" },
    ],
  },
];

const ICON: Record<string, string> = {
  "Tổng quan": "🏠",
  "Trung tâm điều hành": "⚡",
  "AI Copilot": "✨",
  "Đơn hàng": "🧾",
  "Vận chuyển": "🚚",
  "Bán tại quầy (POS)": "🏪",
  "Hội thoại đa kênh": "💬",
  "Livestream & Social": "🔴",
  "Sản phẩm": "📦",
  "Tồn kho & kho hàng": "🏬",
  "Nhập hàng & NCC": "🚛",
  "Duyệt tài khoản": "👥",
  "Khách hàng & CRM": "👥",
  "Tích điểm & hạng": "🏅",
  "Đánh giá": "⭐",
  "Khuyến mãi": "🏷️",
  "Chiến dịch & tự động": "📣",
  "Kênh bán & sàn TMĐT": "🔌",
  "Quản trị CMS": "🧩",
  "Website & SEO": "🌐",
  "Sổ quỹ & công nợ": "💰",
  "Hóa đơn điện tử": "🧾",
  "Báo cáo kinh doanh": "📊",
  "Tổng quan CTV": "🧑‍🍳",
  "Chương trình hoa hồng": "🎯",
  "Danh sách CTV": "🤝",
  "Khách tiềm năng CTV": "📇",
  "Giao dịch CTV": "💵",
  "Thanh toán CTV": "💳",
  "Xếp hạng CTV": "📈",
  "Tăng trưởng CTV": "🚀",
  "Loyalty CTV": "🏆",
  "Tài nguyên bán hàng": "🗂️",
  "Quà tặng CTV": "🎁",
  "AI Hub CTV": "🧠",
  "Thiết lập vận hành": "🛠️",
  "Tích hợp": "🔌",
  "Nhân viên & phân quyền": "🔐",
  "Tự động hóa (Flow)": "⚡",
  "Cấu hình": "⚙️",
  "Hướng dẫn": "📘",
};

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);
  const toLogin = useCallback(() => navigate("/dang-nhap", { replace: true }), [navigate]);
  const title =
    NAV.flatMap((group) => group.items).find((item) => item.to === location.pathname)?.label ??
    "Quản trị";
  return (
    <RequireAuth app="admin" onAnonymous={toLogin}>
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
            id="admin-menu"
            className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col bg-[#13204A] text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
          >
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <div>
                <strong className="text-xl tracking-wide">FUDII</strong>
                <span className="ml-2 rounded-md bg-[#FFC93C] px-2 py-1 text-[10px] font-bold tracking-widest text-[#13204A]">
                  OS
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
              🏢 Quản trị
            </p>
            <nav
              aria-label="Menu quản trị"
              className="mt-3 flex-1 space-y-3 overflow-y-auto px-2 pb-5 text-sm"
            >
              {NAV.map((g) => (
                <div key={g.group}>
                  <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-[#9DAAD2]">
                    {g.group}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {g.items.map((it) => (
                      <li key={it.label}>
                        {it.to ? (
                          <NavLink
                            to={it.to}
                            end
                            onClick={() => setMenuOpen(false)}
                            className="flex min-h-10 items-center rounded-lg px-3 py-2 text-[#DCE3F7] hover:bg-white/10 aria-[current=page]:bg-[#1E3FA8] aria-[current=page]:font-semibold"
                          >
                            <span aria-hidden="true" className="w-5 shrink-0 text-center">
                              {ICON[it.label]}
                            </span>
                            {it.label}
                          </NavLink>
                        ) : (
                          <span
                            aria-disabled="true"
                            className="flex min-h-10 items-center justify-between px-3 py-2 text-white/50"
                          >
                            <span aria-hidden="true" className="w-5 shrink-0 text-center">
                              {ICON[it.label]}
                            </span>
                            <span className="min-w-0 flex-1">{it.label}</span>
                            <span className="text-[10px]">sắp có</span>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
            <p className="border-t border-white/10 px-4 py-3 text-xs text-[#9DAAD2]">{me.email}</p>
          </aside>
          <div className="min-w-0 flex-1">
            <header className="sticky top-0 z-20 flex min-h-[62px] items-center gap-3 border-b border-[#E3E7F2] bg-white px-4 text-sm sm:px-6">
              <button
                type="button"
                aria-label="Mở menu"
                aria-controls="admin-menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
                className="grid h-10 w-10 place-items-center rounded-lg bg-[#F3F6FC] lg:hidden"
              >
                ☰
              </button>
              <strong className="min-w-0 truncate text-base">{title}</strong>
              <span className="ml-auto hidden max-w-48 truncate font-semibold sm:block">
                {me.full_name || me.email} · {me.role}
              </span>
              <Button variant="outline" size="sm" onClick={() => logout().then(toLogin)}>
                Đăng xuất
              </Button>
            </header>
            <main
              id="noi-dung"
              className="mx-auto w-full max-w-[1440px] px-4 pb-24 pt-6 sm:px-6 lg:pb-12"
            >
              <Outlet />
            </main>
          </div>
          <nav
            aria-label="Điều hướng nhanh"
            className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-[#E3E7F2] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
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
              to="/tai-khoan"
              className="flex min-h-16 flex-col items-center justify-center text-xs font-semibold text-[#55618C] aria-[current=page]:text-[#1E3FA8]"
            >
              <span aria-hidden="true" className="text-lg">
                👥
              </span>
              Tài khoản
            </NavLink>
            <NavLink
              to="/website-seo"
              className="flex min-h-16 flex-col items-center justify-center text-xs font-semibold text-[#55618C] aria-[current=page]:text-[#1E3FA8]"
            >
              <span aria-hidden="true" className="text-lg">
                🌐
              </span>
              Website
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
