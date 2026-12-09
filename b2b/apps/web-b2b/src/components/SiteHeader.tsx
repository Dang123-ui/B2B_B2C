import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

const NAV = [
  { href: "/san-pham", label: "Sản phẩm" },
  { href: "/danh-muc", label: "Danh mục" },
  { href: "/giai-phap", label: "Giải pháp" },
  { href: "/ecatalogue", label: "eCatalogue" },
  { href: "/cong-thuc", label: "Công thức" },
  { href: "/goc-am-thuc", label: "Kiến thức" },
  { href: "/lien-he", label: "Liên hệ" },
];

export function SiteHeader() {
  return (
    <>
      <div className="bg-[#081A33] px-4 py-2 text-center text-xs text-[#D9E2EF]">
        Nguồn thực phẩm nhập khẩu chính ngạch ·{" "}
        <span className="font-semibold text-[#F2D38A]">Giải pháp cho từng mô hình kinh doanh</span>
      </div>
      <header className="sticky top-0 z-40 border-b border-[#DDE4EE] bg-white text-[#0B1B30]">
        <div className="mx-auto flex min-h-[72px] max-w-[1240px] items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="flex shrink-0 flex-col leading-none"
            aria-label={`${SITE_NAME} — Trang chủ`}
          >
            <strong className="font-serif text-xl tracking-wide text-[#0B2545] sm:text-2xl">
              {SITE_NAME}
            </strong>
            <small className="mt-1 text-[9px] font-extrabold tracking-[.24em] text-[#C9A24B]">
              B2B FOOD SOLUTIONS
            </small>
          </Link>
          <nav
            aria-label="Menu chính"
            className="ml-3 hidden min-w-0 flex-1 flex-wrap items-center gap-x-1 text-sm font-semibold lg:flex"
          >
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="rounded-lg px-2 py-2 hover:bg-[#F5F7FB] hover:text-[#123E73]"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto hidden shrink-0 items-center gap-2 sm:flex">
            <Link
              href="/tai-khoan"
              className="rounded-full border border-[#DDE4EE] px-4 py-2 text-sm font-semibold hover:border-[#123E73]"
            >
              Tài khoản
            </Link>
            <Link
              href="/dang-ky"
              className="rounded-full bg-[#123E73] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B2545]"
            >
              Đăng ký đối tác
            </Link>
          </div>
          <details className="group relative ml-auto lg:hidden sm:ml-0">
            <summary
              className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-[#DDE4EE] px-3 font-semibold [&::-webkit-details-marker]:hidden"
              aria-label="Mở menu"
            >
              ☰ <span className="ml-2 text-sm">Menu</span>
            </summary>
            <nav
              aria-label="Menu trên màn hình nhỏ"
              className="absolute right-0 top-full mt-2 w-[min(320px,85vw)] rounded-xl border border-[#DDE4EE] bg-white p-3 shadow-xl"
            >
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#F5F7FB]"
                >
                  {n.label}
                </Link>
              ))}
              <div className="mt-2 border-t border-[#DDE4EE] pt-2 sm:hidden">
                <Link
                  href="/dang-nhap"
                  className="block rounded-lg px-3 py-2 text-sm font-semibold"
                >
                  Đăng nhập
                </Link>
                <Link href="/dang-ky" className="block rounded-lg px-3 py-2 text-sm font-semibold">
                  Đăng ký đối tác
                </Link>
              </div>
            </nav>
          </details>
        </div>
      </header>
      <nav
        aria-label="Điều hướng nhanh"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#DDE4EE] bg-white pb-[env(safe-area-inset-bottom)] text-[#0B2545] md:hidden"
      >
        <Link
          href="/"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold"
        >
          <span aria-hidden="true" className="text-lg">
            ⌂
          </span>
          Trang chủ
        </Link>
        <Link
          href="/san-pham"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold"
        >
          <span aria-hidden="true" className="text-lg">
            ▦
          </span>
          Sản phẩm
        </Link>
        <Link
          href="/giai-phap"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold"
        >
          <span aria-hidden="true" className="text-lg">
            ◇
          </span>
          Giải pháp
        </Link>
        <Link
          href="/tai-khoan"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold"
        >
          <span aria-hidden="true" className="text-lg">
            ◉
          </span>
          Tài khoản
        </Link>
      </nav>
    </>
  );
}
