import type { Company } from "@fudii/api-client";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function SiteFooter({ companies }: { companies: Company[] }) {
  return (
    <footer className="mt-16 bg-navy text-sm text-white/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="text-base font-bold text-gold">{SITE_NAME}</p>
          <p className="mt-2">
            Khách hàng mua hàng trên website bán hàng chính thức của đơn vị phân phối. {SITE_NAME}{" "}
            tư vấn giải pháp, báo giá theo tài khoản và đồng hành sau bán.
          </p>
        </div>
        {companies.map((c) => (
          <address key={c.code} className="not-italic">
            <p className="font-semibold text-white">{c.full_name}</p>
            {c.address && <p>{c.address}</p>}
            {c.hotline && (
              <p>
                Hotline:{" "}
                <a className="inline-block py-1" href={`tel:${c.hotline.replace(/\s/g, "")}`}>
                  {c.hotline}
                </a>
              </p>
            )}
            {c.email && (
              <p>
                Email:{" "}
                <a className="inline-block py-1" href={`mailto:${c.email}`}>
                  {c.email}
                </a>
              </p>
            )}
            {c.website && (
              <p>
                <a className="inline-block py-1" href={c.website} rel="noopener">
                  {new URL(c.website).host}
                </a>
              </p>
            )}
          </address>
        ))}
      </div>
      <div className="border-t border-white/10">
        <nav
          aria-label="Liên kết chân trang"
          className="mx-auto flex max-w-6xl flex-wrap gap-4 px-4 py-4"
        >
          {[
            ["/giai-phap", "Giải pháp"],
            ["/cong-thuc", "Công thức"],
            ["/goc-am-thuc", "Góc ẩm thực"],
            ["/lien-he", "Liên hệ"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="inline-block py-1">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
