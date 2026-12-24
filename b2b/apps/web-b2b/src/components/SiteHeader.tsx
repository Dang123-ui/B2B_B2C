"use client";
// Header tái tạo 100% FOOD2BIZ v39 dùng cấu hình Website Settings tập trung (CMS-Ready):
// - Trên trang chủ `/`: trong suốt chữ trắng phủ lên Hero `h25`, chuyển nền trắng sắc nét khi cuộn
//   hoặc khi mở mega-drawer `Bạn là ai?` (`wp26`). Trên các trang con: nền trắng cố định.
// - Nút `Bạn là ai?` gạch chân vàng mở đúng full-width mega-drawer `wp26` 4 cột như v39.
// - Mega-Menu `Giải pháp theo ngành` (3 cột), `eCatalogue & Công thức` (preview ảnh sống),
//   `Về FOOD2BIZ`, `Sản phẩm` (luôn đủ 13 ngành hàng kể cả khi backend offline).
// - Nút `Tài khoản` (`/tai-khoan`) & `Đăng ký` (`/dang-ky`): 11 Dashboard chỉ mở sau khi đăng ký/đăng nhập theo ngành đã chọn.
import type { Category, Ecatalogue } from "@fudii/api-client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QuoteDrawer } from "@/components/QuoteDrawer";
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettingsConfig,
} from "@/features/landing/site-settings-schema";

interface PreviewCardItem {
  key: string;
  label: string;
  summary: string;
  href: string;
  imageUrl: string;
}

const FALLBACK_CATEGORIES: Pick<Category, "slug" | "name" | "product_count">[] = [
  { slug: "thit", name: "Thịt nguội & thịt hộp", product_count: 20 },
  { slug: "haisan", name: "Cá ngừ & hải sản hộp", product_count: 9 },
  { slug: "dau", name: "Dầu ô liu & giấm", product_count: 9 },
  { slug: "cotdua", name: "Nước cốt dừa & cốt me", product_count: 8 },
  { slug: "xot", name: "Mayonnaise & xốt chấm", product_count: 10 },
  { slug: "xotmy", name: "Xốt mì Ý & súp kem", product_count: 9 },
  { slug: "pasta", name: "Mì Ý & nui", product_count: 5 },
  { slug: "rau", name: "Bắp & rau củ đóng hộp", product_count: 7 },
  { slug: "traicay", name: "Trái cây ngâm & topping", product_count: 7 },
  { slug: "nuocep", name: "Nước ép & nước dừa", product_count: 20 },
  { slug: "spread", name: "Bơ đậu phộng & mứt", product_count: 10 },
  { slug: "pizza", name: "Pizza đông lạnh", product_count: 8 },
  { slug: "phache", name: "Nguyên liệu pha chế & kẹo", product_count: 8 },
];

const ECATALOGUE_PREVIEWS: PreviewCardItem[] = [
  {
    key: "ct",
    label: "Công thức tham khảo",
    summary: "Món ăn, đồ uống tham khảo từ nguyên liệu có sẵn",
    href: "/cong-thuc",
    imageUrl: "/images/v39/img24/rc-com-chien-thit-hop.jpg",
  },
  {
    key: "gat",
    label: "Góc Ẩm Thực",
    summary: "Cảm hứng món mới từ sản phẩm trên FOOD2BIZ",
    href: "/goc-am-thuc",
    imageUrl: "/images/v39/img24/rc-caprese-balsamic.jpg",
  },
  {
    key: "global-selection",
    label: "eCatalogue Nhập khẩu",
    summary: "Cửa hàng nhập khẩu · Siêu thị tư nhân",
    href: "/ecatalogue/global-selection",
    imageUrl: "/images/v39/img/cover-global-selection.webp",
  },
  {
    key: "ke-vang",
    label: "eCatalogue Mini Mart",
    summary: "Chuỗi siêu thị mini · Siêu thị mini",
    href: "/ecatalogue/ke-vang",
    imageUrl: "/images/v39/img/cover-ke-vang.webp",
  },
  {
    key: "hang-quen",
    label: "eCatalogue Tạp hóa",
    summary: "Tạp hóa truyền thống",
    href: "/ecatalogue/hang-quen",
    imageUrl: "/images/v39/img/cover-hang-quen.webp",
  },
  {
    key: "nang-niu",
    label: "eCatalogue Mẹ thông thái",
    summary: "Mẹ thông thái · Gia đình có con đi học",
    href: "/ecatalogue/nang-niu",
    imageUrl: "/images/v39/img/cover-nang-niu.webp",
  },
];

function ChevronDown() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 opacity-70 transition-transform group-hover:rotate-180"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ArrowSmall() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-[#0A35A6] opacity-50 transition group-hover:translate-x-1 group-hover:opacity-100"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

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
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [scrolled, setScrolled] = useState(false);
  const [whoOpen, setWhoOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteCount, setQuoteCount] = useState(0);
  const [query, setQuery] = useState("");
  const [activeEcPreview, setActiveEcPreview] = useState<PreviewCardItem>(ECATALOGUE_PREVIEWS[0]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleQuoteCount = useCallback((count: number) => setQuoteCount(count), []);
  const handleCloseQuote = useCallback(() => setQuoteOpen(false), []);

  const isOverHero = isHome && !scrolled && !whoOpen && !mobileOpen;
  const resolvedCategories = categories.length > 0 ? categories : FALLBACK_CATEGORIES;

  const megaSolutions = useMemo(
    () => settings.header.megaSolutions.filter((x) => x.enabled).sort((a, b) => a.order - b.order),
    [settings.header.megaSolutions],
  );

  const retailItems = megaSolutions.filter((x) => x.group === "retail");
  const horecaItems = megaSolutions.filter((x) => x.group === "horeca");
  const partnerItems = megaSolutions.filter((x) => x.group === "partner");
  const mobileLinks = settings.header.mobileNavLinks
    .filter((l) => l.enabled)
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onOpenWho = () => {
      setQuoteOpen(false);
      setWhoOpen(true);
    };
    const onOpenQuote = () => {
      setWhoOpen(false);
      setMobileOpen(false);
      setSearchOpen(false);
      setQuoteOpen(true);
    };
    window.addEventListener("f2b:open-who", onOpenWho);
    window.addEventListener("f2b:open-quote", onOpenQuote);
    return () => {
      window.removeEventListener("f2b:open-who", onOpenWho);
      window.removeEventListener("f2b:open-quote", onOpenQuote);
    };
  }, []);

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
        setWhoOpen(false);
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

  const navLinkClass = isOverHero
    ? "inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[13.5px] font-semibold text-white transition hover:bg-white/10 xl:px-2.5 xl:text-[14.5px]"
    : "inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[13.5px] font-semibold text-[#0E1A33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6] xl:px-2.5 xl:text-[14.5px]";

  return (
    <>
      <header className={`v39-hdr ${isOverHero ? "is-over-hero" : "is-solid"}`}>
        <div className="v17-wrap flex h-[72px] items-center gap-3 lg:gap-5">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => {
              setWhoOpen(false);
              setMobileOpen((v) => !v);
            }}
            className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border lg:hidden ${
              isOverHero
                ? "border-white/35 bg-white/12 text-white"
                : "border-[#C7D3E8] bg-white text-[#0E1A33]"
            }`}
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
            onClick={() => setWhoOpen(false)}
            className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7A800]"
            aria-label={`${settings.branding.siteName} — Trang chủ`}
          >
            {settings.branding.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.branding.logoUrl}
                alt={settings.branding.siteName}
                width={111}
                height={56}
                className="v39-logo-img h-10 w-auto object-contain transition sm:h-11"
              />
            ) : (
              <span
                className={`v39-fd text-lg font-extrabold tracking-tight ${
                  isOverHero ? "text-white" : "text-[#0A1F4D]"
                }`}
              >
                {settings.branding.siteName}
              </span>
            )}
          </Link>

          {/* Desktop Navigation (Exact v39 order) */}
          <nav aria-label="Điều hướng chính" className="hidden flex-1 items-center lg:flex">
            <ul className="flex items-center gap-0.5 xl:gap-1">
              {/* 1. Bạn là ai? yellow-underlined trigger */}
              <li className="mr-1.5 flex items-center">
                <button
                  type="button"
                  onClick={() => setWhoOpen((v) => !v)}
                  aria-haspopup="true"
                  aria-expanded={whoOpen}
                  className={`v39-who-btn ${isOverHero ? "text-white" : "text-[#0E1A33]"}`}
                >
                  Bạn là ai?
                </button>
              </li>

              {/* 2. Giải pháp theo ngành (3-column mega-menu) */}
              <li className="group relative">
                <Link href="/giai-phap" className={navLinkClass}>
                  Giải pháp theo ngành
                  <ChevronDown />
                </Link>
                <div className="v17-mega invisible absolute left-0 top-full z-[70] w-[720px] pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="rounded-2xl border border-[#DCE4F2] bg-white p-5 text-[#0E1A33]">
                    <div className="grid grid-cols-3 gap-5">
                      <div>
                        <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5B6474]">
                          Bán lẻ
                        </span>
                        <ul className="space-y-1">
                          {retailItems.map((it) => (
                            <li key={it.code}>
                              <Link
                                href={it.href}
                                prefetch={false}
                                className="block rounded-lg px-2.5 py-2 text-sm font-bold text-[#0E1A33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                              >
                                {it.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5B6474]">
                          Ăn uống · lưu trú
                        </span>
                        <ul className="space-y-1">
                          {horecaItems.map((it) => (
                            <li key={it.code}>
                              <Link
                                href={it.href}
                                prefetch={false}
                                className="block rounded-lg px-2.5 py-2 text-sm font-bold text-[#0E1A33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                              >
                                {it.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5B6474]">
                          Phân phối &amp; hợp tác
                        </span>
                        <ul className="space-y-1">
                          {partnerItems.map((it) => (
                            <li key={it.code}>
                              <Link
                                href={it.href}
                                prefetch={false}
                                className="block rounded-lg px-2.5 py-2 text-sm font-bold text-[#0E1A33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                              >
                                {it.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end border-t border-[#DCE4F2] pt-3 text-sm">
                      <Link href="/giai-phap" className="font-bold text-[#0A35A6] hover:underline">
                        Xem tất cả giải pháp →
                      </Link>
                    </div>
                  </div>
                </div>
              </li>

              {/* 3. eCatalogue & Công thức (list + live preview card) */}
              <li className="group relative">
                <Link href="/ecatalogue" className={navLinkClass}>
                  eCatalogue &amp; Công thức
                  <ChevronDown />
                </Link>
                <div className="v17-mega invisible absolute left-0 top-full z-[70] w-[640px] pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="grid grid-cols-[1.15fr_0.85fr] gap-5 rounded-2xl border border-[#DCE4F2] bg-white p-5 text-[#0E1A33]">
                    <div>
                      <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5B6474]">
                        Công thức &amp; {ecatalogues.length || 4} eCatalogue
                      </span>
                      <ul className="space-y-1">
                        {ECATALOGUE_PREVIEWS.map((item) => (
                          <li key={item.key}>
                            <Link
                              href={item.href}
                              prefetch={false}
                              onMouseEnter={() => setActiveEcPreview(item)}
                              onFocus={() => setActiveEcPreview(item)}
                              className="block rounded-xl px-3 py-2 transition hover:bg-[#EAF0FD]"
                            >
                              <b className="block text-sm font-bold text-[#0E1A33]">{item.label}</b>
                              <small className="block text-xs text-[#5B6474]">{item.summary}</small>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      href={activeEcPreview.href}
                      className="group/pv relative flex flex-col justify-end overflow-hidden rounded-xl bg-[#0A1F4D] p-4 text-white"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeEcPreview.imageUrl}
                        alt={activeEcPreview.label}
                        className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover/pv:scale-105"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#081640]/95 via-[#081640]/45 to-transparent"
                      />
                      <div className="relative z-10">
                        <b className="v39-fd block text-base font-extrabold">
                          {activeEcPreview.label}
                        </b>
                        <small className="mt-1 block text-xs leading-relaxed text-[#E3E9F7]">
                          {activeEcPreview.summary}
                        </small>
                        <em className="mt-3 inline-flex items-center gap-1 text-xs font-bold not-italic text-[#F7A800]">
                          Xem ngay →
                        </em>
                      </div>
                    </Link>
                  </div>
                </div>
              </li>

              {/* 4. Về FOOD2BIZ */}
              <li>
                <Link href="/#cau-hoi" className={navLinkClass}>
                  Về FOOD2BIZ
                </Link>
              </li>

              {/* 5. Sản phẩm (13 categories always populated) */}
              <li className="group relative">
                <Link href="/san-pham" className={navLinkClass}>
                  Sản phẩm
                  <ChevronDown />
                </Link>
                <div className="v17-mega invisible absolute right-0 top-full z-[70] w-[580px] pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="rounded-2xl border border-[#DCE4F2] bg-white p-5 text-[#0E1A33]">
                    <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5B6474]">
                      {resolvedCategories.length} ngành hàng nhập khẩu chính ngạch
                    </p>
                    <ul className="grid grid-cols-2 gap-1.5">
                      {resolvedCategories.map((c) => (
                        <li key={c.slug}>
                          <Link
                            href={`/danh-muc/${c.slug}`}
                            prefetch={false}
                            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium text-[#0E1A33] transition hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                          >
                            <span className="truncate">{c.name}</span>
                            <span className="ml-2 text-xs text-[#5B6474]">{c.product_count}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-center justify-between border-t border-[#DCE4F2] pt-3">
                      <Link
                        href="/danh-muc"
                        className="text-xs font-semibold text-[#5B6474] hover:text-[#0A35A6]"
                      >
                        Xem trang ngành hàng
                      </Link>
                      <Link
                        href="/san-pham"
                        className="inline-flex items-center gap-1 text-sm font-bold text-[#0A35A6] hover:underline"
                      >
                        Xem toàn bộ{" "}
                        {resolvedCategories.reduce((sum, c) => sum + c.product_count, 0) > 0
                          ? `${resolvedCategories.reduce((sum, c) => sum + c.product_count, 0)} mã`
                          : "sản phẩm"}{" "}
                        →
                      </Link>
                    </div>
                  </div>
                </div>
              </li>
            </ul>
          </nav>

          {/* Right Action Tools (Exact v39 single-line layout) */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {/* Search button */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Tìm sản phẩm (phím /)"
              title="Tìm sản phẩm · phím /"
              className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${
                isOverHero
                  ? "border-white/35 bg-white/12 text-white hover:bg-white/22"
                  : "border-[#C7D3E8] bg-white text-[#0E1A33] hover:border-[#0A35A6] hover:text-[#0A35A6]"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" d="m21 21-4.3-4.3" />
                <circle cx="11" cy="11" r="7" />
              </svg>
            </button>

            {/* Mobile "Bạn là ai?" trigger */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setWhoOpen((v) => !v);
              }}
              aria-expanded={whoOpen}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F7A800] px-3 text-xs font-extrabold text-[#0E1A33] lg:hidden"
            >
              Bạn là ai?
            </button>

            {/* Đăng ký button (reg20 with sheen — single line) */}
            <Link
              href={settings.header.registerHref}
              className={`v39-sheen v39-sheen-delay-1 hidden h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-[13.5px] font-bold transition sm:inline-flex ${
                isOverHero
                  ? "border-white/80 bg-transparent text-white hover:bg-white hover:text-[#0E1A33]"
                  : "border-[#0A35A6] bg-white text-[#0A35A6] hover:bg-[#EAF0FD]"
              }`}
            >
              {settings.header.registerLabel}
            </Link>

            {/* Tài khoản (compact circular badge matching v39 — đăng nhập xong vào đúng 1/11 Dashboard) */}
            <Link
              href={settings.header.accountHref}
              aria-label={settings.header.accountLabel}
              title={settings.header.accountLabel}
              className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border transition md:inline-flex ${
                isOverHero
                  ? "border-white/40 bg-white/10 hover:border-white/80 hover:bg-white/20"
                  : "border-[#C7D3E8] bg-white hover:border-[#0A35A6] hover:bg-[#EAF0FD]"
              }`}
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#1452F0] text-xs font-extrabold text-white shadow-sm">
                T
              </span>
            </Link>

            {/* Báo giá button (qbtn — mở ngăn kéo trượt Danh sách báo giá chuẩn v39) */}
            <button
              type="button"
              onClick={() => {
                setWhoOpen(false);
                setMobileOpen(false);
                setQuoteOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={quoteOpen}
              aria-label="Mở danh sách báo giá"
              className="v39-sheen v39-sheen-delay-2 inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1452F0] px-4 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#0A35A6]"
            >
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
                <path d="M9 13h6M9 17h4" />
              </svg>
              <span>{settings.header.primaryCtaLabel}</span>
              {quoteCount > 0 && (
                <span className="ml-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#0A1F4D]/45 px-1 text-[11px] font-extrabold text-white">
                  {quoteCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Full-Width "Bạn là ai?" Visual Mega-Drawer (`wp26` — 100% exact v39 4 columns) */}
        {whoOpen && (
          <div className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-[#0E1A33]/10 bg-white text-[#0E1A33] shadow-2xl">
            <div className="v17-wrap py-7">
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_0.85fr]">
                {/* Col 1: Tạp hóa · NPP · Đại lý */}
                <div>
                  <Link
                    href="/giai-phap/tap-hoa"
                    onClick={() => setWhoOpen(false)}
                    className="group relative block aspect-[16/10] overflow-hidden rounded-[4px] bg-[#E9EDF5]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/v39/img24/taphoa-hero.jpg"
                      alt="Dãy kệ cửa hàng tiện lợi hiện đại ở TP.HCM"
                      className="h-full w-full object-cover object-[center_70%] transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <p className="mb-1.5 mt-3.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0E1A33]">
                    Tạp hóa · Nhà phân phối · Đại lý
                  </p>
                  <ul>
                    {[
                      { label: "Tạp hóa", href: "/giai-phap/tap-hoa" },
                      { label: "Nhà phân phối · Đại lý", href: "/giai-phap/dai-ly" },
                    ].map((it) => (
                      <li key={it.label}>
                        <Link
                          href={it.href}
                          onClick={() => setWhoOpen(false)}
                          className="group flex items-center justify-between border-b border-[#0E1A33]/10 py-2 text-[15px] font-semibold text-[#0E1A33] hover:text-[#0A35A6]"
                        >
                          {it.label}
                          <ArrowSmall />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Col 2: HORECA */}
                <div>
                  <Link
                    href="/giai-phap/nha-hang"
                    onClick={() => setWhoOpen(false)}
                    className="group relative block aspect-[16/10] overflow-hidden rounded-[4px] bg-[#E9EDF5]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/v39/img24/horeca.jpg"
                      alt="Đầu bếp nếm mì Ý trong bếp chuyên nghiệp"
                      className="h-full w-full object-cover object-[60%_40%] transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <p className="mb-1.5 mt-3.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0E1A33]">
                    HORECA
                  </p>
                  <ul>
                    {[
                      { label: "Quán ăn", href: "/giai-phap/nha-hang" },
                      { label: "Nhà hàng", href: "/giai-phap/nha-hang" },
                      { label: "Café", href: "/giai-phap/cafe" },
                      { label: "Khách sạn", href: "/giai-phap/khach-san" },
                      { label: "Bếp ăn tập thể", href: "/giai-phap/bep-an" },
                    ].map((it) => (
                      <li key={it.label}>
                        <Link
                          href={it.href}
                          onClick={() => setWhoOpen(false)}
                          className="group flex items-center justify-between border-b border-[#0E1A33]/10 py-2 text-[15px] font-semibold text-[#0E1A33] hover:text-[#0A35A6]"
                        >
                          {it.label}
                          <ArrowSmall />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Col 3: Siêu thị mini · Cửa hàng nhập khẩu · Mẹ thông thái */}
                <div>
                  <Link
                    href="/giai-phap/sieu-thi-mini"
                    onClick={() => setWhoOpen(false)}
                    className="group relative block aspect-[16/10] overflow-hidden rounded-[4px] bg-[#E9EDF5]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/v39/img24/doitac-chuyengia.jpg"
                      alt="Nhân viên siêu thị đứng giữa quầy hàng"
                      className="h-full w-full object-cover object-[center_30%] transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <p className="mb-1.5 mt-3.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0E1A33]">
                    Siêu thị mini · Cửa hàng nhập khẩu · Mẹ thông thái
                  </p>
                  <ul>
                    {[
                      { label: "Siêu thị mini", href: "/giai-phap/sieu-thi-mini" },
                      {
                        label: "Siêu thị tư nhân & Cửa hàng nhập khẩu",
                        href: "/giai-phap/nhap-khau",
                      },
                      { label: "Mẹ thông thái", href: "/giai-phap/me-be" },
                    ].map((it) => (
                      <li key={it.label}>
                        <Link
                          href={it.href}
                          onClick={() => setWhoOpen(false)}
                          className="group flex items-center justify-between border-b border-[#0E1A33]/10 py-2 text-[15px] font-semibold text-[#0E1A33] hover:text-[#0A35A6]"
                        >
                          {it.label}
                          <ArrowSmall />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Col 4: Hợp tác & eCatalogue */}
                <div className="lg:border-l lg:border-[#0E1A33]/10 lg:pl-6">
                  <div className="flex items-center justify-between">
                    <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0E1A33]">
                      Hợp tác
                    </p>
                    <button
                      type="button"
                      onClick={() => setWhoOpen(false)}
                      aria-label="Đóng bảng chọn mô hình"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#F1F4FA] text-xs font-bold text-[#0E1A33] hover:bg-[#DCE4F2]"
                    >
                      ✕
                    </button>
                  </div>
                  <ul>
                    {[
                      { label: "Mở gian hàng trên FOOD2BIZ", href: "/#lien-he" },
                      { label: "Nhà máy · nhãn hàng", href: "/dang-ky?loai=nha-may" },
                      {
                        label: "Chuyên gia phát triển khu vực",
                        href: "/dang-ky?loai=chuyen-gia-khu-vuc",
                      },
                    ].map((it) => (
                      <li key={it.label}>
                        <Link
                          href={it.href}
                          onClick={() => setWhoOpen(false)}
                          className="group flex items-center justify-between border-b border-[#0E1A33]/10 py-2 text-[14.5px] font-semibold text-[#0E1A33] hover:text-[#0A35A6]"
                        >
                          {it.label}
                          <ArrowSmall />
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <p className="mb-1.5 mt-5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0E1A33]">
                    eCatalogue
                  </p>
                  <ul>
                    {[
                      { label: "Hàng Quen · Tạp hóa", href: "/ecatalogue/hang-quen" },
                      { label: "Mini Mart", href: "/ecatalogue/ke-vang" },
                      { label: "Nhập khẩu", href: "/ecatalogue/global-selection" },
                      { label: "Mẹ thông thái", href: "/ecatalogue/nang-niu" },
                    ].map((it) => (
                      <li key={it.label}>
                        <Link
                          href={it.href}
                          onClick={() => setWhoOpen(false)}
                          className="group flex items-center justify-between border-b border-[#0E1A33]/10 py-2 text-[14.5px] font-semibold text-[#0E1A33] hover:text-[#0A35A6]"
                        >
                          {it.label}
                          <ArrowSmall />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Backdrop when whoOpen */}
      {whoOpen && (
        <button
          type="button"
          aria-label="Đóng menu chọn mô hình"
          onClick={() => setWhoOpen(false)}
          className="fixed inset-0 z-50 bg-[#0E1A33]/35"
        />
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[75] lg:hidden">
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-[#0E1A33]/50"
          />
          <nav
            aria-label="Menu di động"
            className="relative flex h-full w-[min(320px,86vw)] flex-col bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#DCE4F2] pb-4">
              <span className="v39-fd text-lg font-extrabold text-[#0A1F4D]">
                {settings.branding.siteName}
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Đóng"
                className="grid h-9 w-9 place-items-center rounded-full bg-[#F4F6F9] text-lg"
              >
                ✕
              </button>
            </div>

            <ul className="mt-4 flex-1 space-y-1 overflow-y-auto">
              {mobileLinks.map((link) => (
                <li key={link.id}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-sm font-bold text-[#0E1A33] hover:bg-[#EAF0FD] hover:text-[#0A35A6]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#DCE4F2] pt-4">
              <Link
                href={settings.header.loginHref}
                onClick={() => setMobileOpen(false)}
                className="rounded-full border border-[#C7D3E8] py-2.5 text-center text-xs font-bold text-[#0E1A33]"
              >
                Đăng nhập
              </Link>
              <Link
                href={settings.header.registerHref}
                onClick={() => setMobileOpen(false)}
                className="rounded-full bg-[#F7A800] py-2.5 text-center text-xs font-extrabold text-[#0E1A33]"
              >
                Đăng ký
              </Link>
            </div>
          </nav>
        </div>
      )}

      {/* Quick Search Modal (/) */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm nhanh sản phẩm"
          className="fixed inset-0 z-[80] flex items-start justify-center bg-[#0E1A33]/55 px-4 pt-20 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[#DCE4F2] bg-white p-5 shadow-2xl">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={settings.header.searchPlaceholder}
                className="h-12 flex-1 rounded-xl border border-[#C7D3E8] px-4 text-sm text-[#0E1A33] focus:border-[#0A35A6] focus:outline-none"
              />
              <button
                type="submit"
                className="h-12 rounded-xl bg-[#0A35A6] px-5 text-sm font-bold text-white hover:bg-[#082B8A]"
              >
                Tìm
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Đóng tìm kiếm"
                className="grid h-12 w-12 place-items-center rounded-xl bg-[#F4F6F9] text-lg text-[#0E1A33]"
              >
                ✕
              </button>
            </form>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#5B6474]">Gợi ý:</span>
              {settings.header.searchSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    router.push(`/san-pham?q=${encodeURIComponent(s)}`);
                  }}
                  className="rounded-full border border-[#DCE4F2] bg-[#F6F8FC] px-3 py-1 font-semibold text-[#0E1A33] hover:border-[#0A35A6] hover:text-[#0A35A6]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Slide-over Quote Drawer (chuẩn v39 `drawer()`) */}
      <QuoteDrawer open={quoteOpen} onClose={handleCloseQuote} onCountChange={handleQuoteCount} />
    </>
  );
}
