"use client";
// Header chuẩn FOOD2BIZ v17 dùng cấu hình Website Settings tập trung (CMS-Ready):
// - Sticky glass blur header (rgba(250,248,245,.88))
// - Hover Mega-Menu "Sản phẩm" (13 ngành hàng từ API thật)
// - Hover Mega-Menu "Giải pháp theo ngành" kèm khung ảnh preview đổi mượt (CMS-configurable)
// - Hover Mega-Menu "eCatalogue & Kiến thức" (Công thức, Góc ẩm thực, eCatalogue từ API thật)
// - Giữ nguyên điểm vào Đăng nhập (/dang-nhap), Đăng ký (/dang-ky) và Tài khoản (/tai-khoan)
// - Modal Tìm nhanh sản phẩm (hỗ trợ phím tắt `/` và `Esc`) + Mobile Drawer trượt
import type { Category, Ecatalogue } from "@fudii/api-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_SITE_SETTINGS,
  type MegaSolutionItem,
  type SiteSettingsConfig,
} from "@/features/landing/site-settings-schema";

export function SiteHeader({
  categories = [],
  ecatalogues = [],
  settings = DEFAULT_SITE_SETTINGS,
}: {
  categories?: Category[];
  ecatalogues?: Ecatalogue[];
  settings?: SiteSettingsConfig;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const megaSolutions = useMemo(
    () => settings.header.megaSolutions.filter((x) => x.enabled).sort((a, b) => a.order - b.order),
    [settings.header.megaSolutions],
  );

  const [activePreview, setActivePreview] = useState<MegaSolutionItem>(
    megaSolutions[1] ?? megaSolutions[0] ?? DEFAULT_SITE_SETTINGS.header.megaSolutions[0],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !searchOpen &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    router.push(trimmed ? `/san-pham?q=${encodeURIComponent(trimmed)}` : "/san-pham");
  };

  const retailItems = megaSolutions.filter((x) => x.group === "retail");
  const horecaItems = megaSolutions.filter((x) => x.group === "horeca");
  const mobileLinks = settings.header.mobileNavLinks
    .filter((l) => l.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <>
      <header className="v17-hdr">
        <div className="v17-wrap flex h-[72px] items-center gap-4 lg:gap-7">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C7D3E8] bg-white text-[#0B1B33] lg:hidden"
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu điều hướng"}
            aria-expanded={mobileOpen}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              {mobileOpen ? (
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          {/* Brand Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A35A6]"
            aria-label={`${settings.branding.siteName} — Trang chủ`}
          >
            {settings.branding.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.branding.logoUrl}
                alt={settings.branding.siteName}
                width={111}
                height={56}
                className="h-10 w-auto object-contain sm:h-12"
              />
            ) : (
              <>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#0A35A6] to-[#0A1F4D] text-xs font-extrabold tracking-tight text-white shadow-sm sm:h-10 sm:w-10 sm:text-sm">
                  {settings.branding.logoMark}
                </span>
                <span className="flex flex-col leading-none">
                  <span className="text-base font-extrabold tracking-tight text-[#0A1F4D] sm:text-lg">
                    {settings.branding.siteName}
                  </span>
                  <span className="mt-0.5 hidden text-[10px] font-bold tracking-[0.12em] text-[#0A35A6] xl:block">
                    {settings.branding.tagline}
                  </span>
                </span>
              </>
            )}
          </Link>

          {/* Desktop Navigation with v17 Hover Mega-Menus */}
          <nav aria-label="Điều hướng chính" className="hidden flex-1 items-center gap-0.5 lg:flex">
            <ul className="flex items-center gap-0.5 xl:gap-1">
              {/* 1. Sản phẩm Mega-Menu */}
              <li className="group relative">
                <Link
                  href="/san-pham"
                  className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-sm font-semibold text-[#0B1B33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6] xl:px-3.5"
                >
                  Sản phẩm
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4 text-[#5E6B85] transition-transform group-hover:rotate-180"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 8l4 4 4-4" />
                  </svg>
                </Link>
                <div className="v17-mega invisible absolute left-0 top-full z-[70] w-[600px] pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="rounded-2xl border border-[#DCE4F2] bg-white p-5">
                    <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#5E6B85]">
                      {categories.length || 13} ngành hàng nhập khẩu chính ngạch
                    </p>
                    <ul className="grid grid-cols-2 gap-1.5">
                      {categories.map((c) => (
                        <li key={c.slug}>
                          <Link
                            href={`/danh-muc/${c.slug}`}
                            prefetch={false}
                            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium text-[#0B1B33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                          >
                            <span className="truncate">{c.name}</span>
                            <span className="ml-2 text-xs text-[#5E6B85]">{c.product_count}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-center justify-between border-t border-[#DCE4F2] pt-3">
                      <Link
                        href="/danh-muc"
                        className="text-xs font-semibold text-[#5E6B85] hover:text-[#0A35A6]"
                      >
                        Xem trang ngành hàng
                      </Link>
                      <Link
                        href="/san-pham"
                        className="inline-flex items-center gap-1 text-sm font-bold text-[#0A35A6] hover:underline"
                      >
                        Xem toàn bộ danh mục →
                      </Link>
                    </div>
                  </div>
                </div>
              </li>

              {/* 2. Giải pháp theo ngành Mega-Menu with Live Preview Image */}
              <li className="group relative">
                <Link
                  href="/giai-phap"
                  className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-sm font-semibold text-[#0B1B33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6] xl:px-3.5"
                >
                  Giải pháp theo ngành
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4 text-[#5E6B85] transition-transform group-hover:rotate-180"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 8l4 4 4-4" />
                  </svg>
                </Link>
                <div className="v17-mega invisible absolute -left-24 top-full z-[70] w-[780px] pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="grid grid-cols-[1fr_1fr_240px] gap-4 rounded-2xl border border-[#DCE4F2] bg-white p-5">
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#5E6B85]">
                        Bán lẻ
                      </p>
                      <ul className="space-y-1">
                        {retailItems.map((item) => (
                          <li key={item.code}>
                            <Link
                              href={item.href}
                              onMouseEnter={() => setActivePreview(item)}
                              onFocus={() => setActivePreview(item)}
                              className="block rounded-xl px-2.5 py-2 transition hover:bg-[#F4F6F9]"
                            >
                              <span className="block text-sm font-bold text-[#0B1B33]">
                                {item.label}
                              </span>
                              <span className="block truncate text-xs text-[#5E6B85]">
                                {item.summary}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#5E6B85]">
                        Ăn uống · lưu trú · phân phối
                      </p>
                      <ul className="space-y-1">
                        {horecaItems.map((item) => (
                          <li key={item.code}>
                            <Link
                              href={item.href}
                              onMouseEnter={() => setActivePreview(item)}
                              onFocus={() => setActivePreview(item)}
                              className="block rounded-xl px-2.5 py-2 transition hover:bg-[#F4F6F9]"
                            >
                              <span className="block text-sm font-bold text-[#0B1B33]">
                                {item.label}
                              </span>
                              <span className="block truncate text-xs text-[#5E6B85]">
                                {item.summary}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      href={activePreview.href}
                      className="group/pv relative flex flex-col justify-end overflow-hidden rounded-xl bg-[#0A1F4D] p-4 text-white"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activePreview.imageUrl}
                        alt={activePreview.label}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-500 group-hover/pv:scale-105"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#071638]/95 via-[#071638]/40 to-transparent"
                      />
                      <span className="relative z-10">
                        <span className="block text-base font-extrabold">
                          {activePreview.label}
                        </span>
                        <span className="mt-1 block text-xs text-white/80">
                          {activePreview.summary}
                        </span>
                        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0A1F4D]">
                          Xem giải pháp →
                        </span>
                      </span>
                    </Link>
                  </div>
                </div>
              </li>

              {/* 3. Kiến thức & eCatalogue Mega-Menu */}
              <li className="group relative">
                <Link
                  href="/ecatalogue"
                  className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-sm font-semibold text-[#0B1B33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6] xl:px-3.5"
                >
                  eCatalogue &amp; Kiến thức
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4 text-[#5E6B85] transition-transform group-hover:rotate-180"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 8l4 4 4-4" />
                  </svg>
                </Link>
                <div className="v17-mega invisible absolute left-0 top-full z-[70] w-[420px] pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="rounded-2xl border border-[#DCE4F2] bg-white p-4">
                    <ul className="space-y-1">
                      <li>
                        <Link
                          href="/cong-thuc"
                          className="block rounded-xl px-3 py-2 transition hover:bg-[#EAF0FD]"
                        >
                          <span className="block text-sm font-bold text-[#0B1B33]">
                            Công thức chuẩn định lượng
                          </span>
                          <span className="block text-xs text-[#5E6B85]">
                            Định lượng từng phần ăn &amp; công cụ tự nhập tính food-cost
                          </span>
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/goc-am-thuc"
                          className="block rounded-xl px-3 py-2 transition hover:bg-[#EAF0FD]"
                        >
                          <span className="block text-sm font-bold text-[#0B1B33]">
                            Góc Ẩm Thực
                          </span>
                          <span className="block text-xs text-[#5E6B85]">
                            Kinh nghiệm bảo quản, chọn nguyên liệu &amp; vận hành bếp
                          </span>
                        </Link>
                      </li>
                      {ecatalogues.map((ec) => (
                        <li key={ec.slug}>
                          <Link
                            href={`/ecatalogue/${ec.slug}`}
                            className="block rounded-xl px-3 py-2 transition hover:bg-[#F4F6F9]"
                          >
                            <span className="block text-sm font-bold text-[#0A35A6]">
                              eCatalogue {ec.name}
                            </span>
                            {ec.segment_label && (
                              <span className="block text-xs text-[#5E6B85]">
                                {ec.segment_label}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>

              <li>
                <Link
                  href="/lien-he"
                  className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-2.5 text-sm font-semibold text-[#0B1B33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6] xl:px-3.5"
                >
                  Liên hệ
                </Link>
              </li>
            </ul>
          </nav>

          {/* Header Tools: Quick Search + Account/Auth Entry + Consult CTA */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Tìm sản phẩm (phím /)"
              title="Tìm sản phẩm · phím /"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C7D3E8] bg-white text-[#0B1B33] transition hover:border-[#0A35A6] hover:text-[#0A35A6] sm:h-11 sm:w-11"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
              </svg>
            </button>

            <div className="group relative hidden sm:block">
              <Link
                href={settings.header.loginHref}
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-[#C7D3E8] bg-white px-4 text-sm font-semibold text-[#0B1B33] transition hover:border-[#0A35A6] hover:text-[#0A35A6]"
              >
                {settings.header.accountLabel}
              </Link>
              <div className="v17-mega invisible absolute right-0 top-full z-[70] w-52 pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="grid gap-1 rounded-2xl border border-[#DCE4F2] bg-white p-2">
                  <Link
                    href={settings.header.loginHref}
                    className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0B1B33] hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                  >
                    Đăng nhập đối tác
                  </Link>
                  <Link
                    href={settings.header.registerHref}
                    className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0B1B33] hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                  >
                    {settings.header.registerLabel}
                  </Link>
                  <Link
                    href={settings.header.accountHref}
                    className="rounded-xl px-3 py-2 text-xs font-medium text-[#5E6B85] hover:bg-[#F4F6F9] hover:text-[#0B1B33]"
                  >
                    Cổng tài khoản của tôi
                  </Link>
                </div>
              </div>
            </div>

            <Link
              href={settings.header.primaryCtaHref}
              className="inline-flex min-h-[42px] items-center whitespace-nowrap rounded-full bg-[#0A35A6] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#062A85] sm:min-h-[44px] sm:px-4 sm:text-sm"
            >
              {settings.header.primaryCtaLabel}
            </Link>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Điều hướng di động"
            className="border-t border-[#DCE4F2] bg-white px-4 py-4 shadow-lg lg:hidden"
          >
            <div className="grid gap-1">
              {mobileLinks.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold text-[#0B1B33] hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>

      {/* Quick Search Modal (Shortcut `/`) */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm nhanh sản phẩm"
          className="fixed inset-0 z-[90] flex items-start justify-center bg-[#071638]/60 px-4 pt-20 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
        >
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={settings.header.searchPlaceholder}
                className="h-12 flex-1 rounded-xl border border-[#C7D3E8] px-4 text-sm text-[#0B1B33] focus:border-[#0A35A6] focus:outline-none focus:ring-2 focus:ring-[#0A35A6]/25"
              />
              <button
                type="submit"
                className="h-12 rounded-xl bg-[#0A35A6] px-5 text-sm font-bold text-white hover:bg-[#062A85]"
              >
                Tìm
              </button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#5E6B85]">
              <span>Gợi ý nhanh:</span>
              {settings.header.searchSuggestions.map((term) => (
                <Link
                  key={term}
                  href={`/san-pham?q=${encodeURIComponent(term)}`}
                  onClick={() => setSearchOpen(false)}
                  className="rounded-full bg-[#F4F6F9] px-3 py-1.5 font-semibold text-[#0B1B33] hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                >
                  {term}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="ml-auto rounded-lg px-2 py-1 text-xs font-semibold text-[#5E6B85] hover:bg-[#F4F6F9]"
              >
                Esc để đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
