import type { Company } from "@fudii/api-client";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function SiteFooter({ companies }: { companies: Company[] }) {
  return (
    <footer className="mt-16 bg-navy text-sm text-white/90">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="text-base font-bold text-accent">{SITE_NAME}</p>
          <p className="mt-2 leading-relaxed">
            Khách hàng đặt mua trên website bán hàng chính thức của đơn vị phân phối khi có liên
            kết. {SITE_NAME} tư vấn giải pháp danh mục theo mô hình kinh doanh và đồng hành vận hành
            sau bán — không công bố giá bán công khai hay thanh toán trực tiếp trên trang.
          </p>
        </div>
        {companies.map((c) => (
          <address key={c.code} className="not-italic">
            <p className="font-semibold text-white">{c.full_name}</p>
            {c.address && <p className="mt-1">{c.address}</p>}
            {c.hotline && (
              <p>
                Hotline:{" "}
                <a
                  className="inline-block py-1 underline-offset-2 hover:underline"
                  href={`tel:${c.hotline.replace(/\s/g, "")}`}
                >
                  {c.hotline}
                </a>
              </p>
            )}
            {c.email && (
              <p>
                Email:{" "}
                <a
                  className="inline-block py-1 underline-offset-2 hover:underline"
                  href={`mailto:${c.email}`}
                >
                  {c.email}
                </a>
              </p>
            )}
            {c.website && (
              <p>
                <a
                  className="inline-block py-1 underline-offset-2 hover:underline"
                  href={c.website}
                  rel="noopener noreferrer"
                >
                  {new URL(c.website).host}
                </a>
              </p>
            )}
          </address>
        ))}
      </div>
      <div className="border-t border-white/15">
        <nav
          aria-label="Liên kết chân trang"
          className="mx-auto flex max-w-6xl flex-wrap gap-x-5 gap-y-2 px-4 py-4"
        >
          {[
            ["/san-pham", "Sản phẩm"],
            ["/danh-muc", "Danh mục"],
            ["/giai-phap", "Giải pháp"],
            ["/ecatalogue", "eCatalogue"],
            ["/cong-thuc", "Công thức"],
            ["/goc-am-thuc", "Góc ẩm thực"],
            ["/lien-he", "Liên hệ"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center py-1 underline-offset-2 hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
