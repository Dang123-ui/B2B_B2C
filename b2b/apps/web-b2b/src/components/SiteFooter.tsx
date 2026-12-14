import type { Company } from "@fudii/api-client";
import Link from "next/link";
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettingsConfig,
} from "@/features/landing/site-settings-schema";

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

  return (
    <footer className="bg-[#071638] text-[#AEBBD0]">
      <div className="v17-wrap py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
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
                <>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-sm font-extrabold tracking-tight text-white">
                    {settings.branding.logoMark}
                  </span>
                  <span className="text-xl font-extrabold tracking-tight text-white">
                    {settings.branding.siteName}
                  </span>
                </>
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

          {/* Column 2: Danh mục */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">Danh mục</h2>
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
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Giải pháp theo ngành
            </h2>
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

          {/* Column 4: Importers */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Liên hệ trực tiếp
            </h2>
            <div className="mt-4 space-y-4 text-xs leading-relaxed">
              {companies.map((c) => (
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
            © {new Date().getFullYear()} {settings.branding.siteName}. {settings.footer.legalNotice}
          </p>
          <div className="flex items-center gap-4">
            <Link href="/sitemap.xml" className="hover:text-white">
              Sitemap
            </Link>
            <Link href="/llms.txt" className="hover:text-white">
              llms.txt
            </Link>
            <Link href={settings.header.loginHref} className="hover:text-white">
              Đăng nhập
            </Link>
            <Link href={settings.header.registerHref} className="hover:text-white">
              Đăng ký
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
