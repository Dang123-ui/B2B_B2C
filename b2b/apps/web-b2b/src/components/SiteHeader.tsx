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
      <div className="bg-navy px-4 py-2 text-center text-xs text-white/90">
        Nguồn thực phẩm nhập khẩu chính ngạch ·{" "}
        <span className="font-semibold text-accent">Giải pháp cho từng mô hình kinh doanh</span>
      </div>
      <header className="sticky top-0 z-40 border-b border-border bg-card text-foreground">
        <div className="mx-auto flex min-h-[72px] max-w-6xl items-center gap-3 px-4">
          <Link
            href="/"
            className="flex shrink-0 flex-col leading-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            aria-label={`${SITE_NAME} — Trang chủ`}
          >
            <strong className="text-xl font-bold tracking-wide text-navy sm:text-2xl">
              {SITE_NAME}
            </strong>
            <small className="mt-1 text-[10px] font-bold tracking-[.22em] text-primary">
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
                className="rounded-lg px-2.5 py-2 text-foreground hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto hidden shrink-0 items-center gap-2 sm:flex">
            <Link
              href="/tai-khoan"
              className="inline-flex min-h-11 items-center rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Tài khoản
            </Link>
            <Link
              href="/dang-ky"
              className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Đăng ký đối tác
            </Link>
          </div>
          <details className="group relative ml-auto sm:ml-0 lg:hidden">
            <summary
              className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-border px-3 font-semibold text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden"
              aria-label="Mở menu điều hướng"
            >
              <span aria-hidden="true">☰</span> <span className="ml-2 text-sm">Menu</span>
            </summary>
            <nav
              aria-label="Menu trên màn hình nhỏ"
              className="absolute right-0 top-full mt-2 w-[min(320px,85vw)] rounded-xl border border-border bg-card p-3 shadow-xl"
            >
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-secondary hover:text-primary"
                >
                  {n.label}
                </Link>
              ))}
              <div className="mt-2 border-t border-border pt-2 sm:hidden">
                <Link
                  href="/dang-nhap"
                  className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-secondary"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/dang-ky"
                  className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-secondary"
                >
                  Đăng ký đối tác
                </Link>
              </div>
            </nav>
          </details>
        </div>
      </header>
      <nav
        aria-label="Điều hướng nhanh"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] text-navy md:hidden"
      >
        <Link
          href="/"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true" className="text-lg">
            ⌂
          </span>
          Trang chủ
        </Link>
        <Link
          href="/san-pham"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true" className="text-lg">
            ▦
          </span>
          Sản phẩm
        </Link>
        <Link
          href="/giai-phap"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true" className="text-lg">
            ◇
          </span>
          Giải pháp
        </Link>
        <Link
          href="/tai-khoan"
          className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-ring"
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
