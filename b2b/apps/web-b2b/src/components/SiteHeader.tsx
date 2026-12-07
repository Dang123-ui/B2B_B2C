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
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-gold">
          {SITE_NAME}
        </Link>
        <nav aria-label="Menu chính" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-accent">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex gap-3 text-sm">
          <Link href="/dang-nhap" className="hover:text-accent">
            Đăng nhập
          </Link>
          <Link href="/dang-ky" className="rounded-md bg-gold px-3 py-1 font-semibold text-navy">
            Đăng ký
          </Link>
        </div>
      </div>
    </header>
  );
}
