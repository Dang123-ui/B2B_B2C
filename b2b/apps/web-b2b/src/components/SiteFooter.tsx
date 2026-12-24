import type { Company } from "@fudii/api-client";
import Link from "next/link";
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettingsConfig,
} from "@/features/landing/site-settings-schema";

const FALLBACK_COMPANIES: Pick<Company, "code" | "name" | "address" | "hotline" | "website">[] = [
  {
    code: "PKG",
    name: "Công ty TNHH Phát Kiến Gia",
    address: "86/5 Thích Quảng Đức, Phường Đức Nhuận, TP. HCM",
    hotline: "0344 340 044",
    website: "https://phatkiengia.com",
  },
  {
    code: "DT",
    name: "Công ty TNHH TMDV Tiếp thị Đồng Thắng",
    address: "438 Nơ Trang Long, Phường Bình Lợi Trung, TP. HCM",
    hotline: "0353 325 353",
    website: "https://dongthangco.com",
  },
];

export function SiteFooter({
  companies,
  settings = DEFAULT_SITE_SETTINGS,
}: {
  companies: Company[];
  settings?: SiteSettingsConfig;
}) {
  const catalogLinks = settings.footer.catalogLinks
    .filter((l) => l.enabled)
    .sort((a, b) => a.order - b.order);
  const solutionLinks = settings.footer.solutionLinks
    .filter((l) => l.enabled)
    .sort((a, b) => a.order - b.order);
  const resolvedCompanies = companies.length > 0 ? companies : FALLBACK_COMPANIES;

  return (
    <footer className="bg-[#071638] text-[#AEBBD0]">
      <div className="v17-wrap py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.15fr]">
          {/* Column 1: Brand + Partner box */}
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              {settings.branding.footerLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.branding.footerLogoUrl}
                  alt={settings.branding.siteName}
                  width={127}
                  height={64}
                  className="h-14 w-auto object-contain"
                />
              ) : (
                <span className="v39-fd text-xl font-extrabold tracking-tight text-white">
                  {settings.branding.siteName}
                </span>
              )}
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#AEBBD0]">
              {settings.footer.summaryPrefix} <strong className="text-white">Phát Kiến Gia</strong>{" "}
              &amp; <strong className="text-white">Đồng Thắng</strong>.
            </p>
            <div className="mt-5 rounded-2xl border border-[#FFC43D]/30 bg-white/[0.04] p-4">
              <p className="text-sm font-bold text-[#FFC43D]">{settings.footer.partnerCardTitle}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#C9D6F2]">
                {settings.footer.partnerCardBody}
              </p>
              <Link
                href={settings.footer.partnerCardCtaHref}
                className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#FFC43D] hover:underline"
              >
                {settings.footer.partnerCardCtaLabel} →
              </Link>
            </div>
          </div>

          {/* Column 2: Mua hàng */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Mua hàng</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {catalogLinks.map((link) => (
                <li key={link.id}>
                  <Link href={link.href} className="transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Giải pháp */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Giải pháp</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {solutionLinks.map((link) => (
                <li key={link.id}>
                  <Link href={link.href} className="transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Importers (luôn hiển thị đủ 2 công ty kể cả offline) */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Liên hệ đặt hàng
            </h2>
            <div className="mt-4 space-y-4 text-xs leading-relaxed">
              {resolvedCompanies.map((c) => (
                <div key={c.code} className="rounded-xl bg-white/[0.04] p-3.5">
                  <p className="font-bold text-white">{c.name}</p>
                  {c.address && <p className="mt-1 text-[#AEBBD0]">{c.address}</p>}
                  {c.hotline && (
                    <p className="mt-1">
                      Hotline/Zalo:{" "}
                      <a
                        href={`tel:${c.hotline.replace(/\s+/g, "")}`}
                        className="font-semibold text-white hover:underline"
                      >
                        {c.hotline}
                      </a>
                    </p>
                  )}
                  {c.website && (
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block font-semibold text-[#FFC43D] hover:underline"
                    >
                      {c.website.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#8FA2C2]">
          <p>
            © {new Date().getFullYear()} {settings.branding.siteName}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/#cau-hoi" className="hover:text-white">
              Về FOOD2BIZ
            </Link>
            <span aria-hidden="true">·</span>
            <Link href={settings.header.registerHref} className="hover:text-white">
              Đăng ký đối tác
            </Link>
            <span aria-hidden="true">·</span>
            <Link href={settings.header.accountHref} className="hover:text-white">
              Tài khoản
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/sitemap.xml" className="hover:text-white">
              Sitemap
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/llms.txt" className="hover:text-white">
              llms.txt
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
