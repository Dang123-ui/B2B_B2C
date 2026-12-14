// 8 Renderer độc lập theo cấu hình CMS chuẩn FOOD2BIZ v17:
// `us20`, `dl20`, `br20`, `n19`, `k19s`, `e19`, `pa18`, `f19` + `LandingSkeleton`.
// - CMS chỉ tham chiếu ID/slug; dữ liệu chuẩn lấy từ API thật (`Product`, `Brand`, `Category`, `Ecatalogue`, `Article`).
// - Ẩn tuyệt đối giá bán công khai, chiết khấu và giỏ hàng (ADR-02).
import type { ArticleSummary, Category, Ecatalogue, ProductSummary } from "@fudii/api-client";
import Link from "next/link";
import type { z } from "zod";
import { HorizontalRail } from "./HorizontalRail";

export interface BrandItem {
  name: string;
  product_count: number;
}
import type {
  Br20BlockSchema,
  Dl20BlockSchema,
  E19BlockSchema,
  F19BlockSchema,
  K19sBlockSchema,
  N19BlockSchema,
  Pa18BlockSchema,
  ServicePillarSchema,
  Us20BlockSchema,
} from "./landing-schema";

type Us20Content = z.infer<typeof Us20BlockSchema>["content"];
type Dl20Content = z.infer<typeof Dl20BlockSchema>["content"];
type Br20Content = z.infer<typeof Br20BlockSchema>["content"];
type N19Content = z.infer<typeof N19BlockSchema>["content"];
type K19sContent = z.infer<typeof K19sBlockSchema>["content"];
type E19Content = z.infer<typeof E19BlockSchema>["content"];
type Pa18Content = z.infer<typeof Pa18BlockSchema>["content"];
type F19Content = z.infer<typeof F19BlockSchema>["content"];
type ServiceIcon = z.infer<typeof ServicePillarSchema>["icon"];

function ServiceIconSvg({ icon }: { icon: ServiceIcon }) {
  switch (icon) {
    case "vat":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 3h10a2 2 0 012 2v16l-3-2-2 2-2-2-2 2-2-2-3 2V5a2 2 0 012-2z"
          />
          <path strokeLinecap="round" d="M9 8h6M9 12h6" />
        </svg>
      );
    case "check":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      );
    case "catalog":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
        </svg>
      );
    case "importers":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"
          />
        </svg>
      );
    case "support":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M18 10a6 6 0 10-12 0v5a2 2 0 002 2h1v-5H6m12 0h-3v5h1a2 2 0 002-2v-5z"
          />
        </svg>
      );
  }
}

/** 2. `us20` — Thanh 5 cam kết dịch vụ */
export function Us20Section({ content }: { content: Us20Content }) {
  const items = content.items.filter((i) => i.enabled).sort((a, b) => a.order - b.order);
  if (items.length === 0) return null;

  return (
    <section
      data-cms-section="us20"
      aria-label={content.ariaLabel}
      className="border-b border-[#E6EAF0] bg-white"
    >
      <div className="v17-wrap py-4">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {items.map((item) => (
            <li key={item.id} className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF0FF] text-[#0A35A6]"
              >
                <ServiceIconSvg icon={item.icon} />
              </span>
              <span className="min-w-0">
                <b className="block truncate text-sm font-bold text-[#0B1B33]">{item.title}</b>
                <small className="block truncate text-xs text-[#5E6B85]">{item.subtitle}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 4. `dl20` — Sản phẩm nổi bật (tham chiếu ID từ CMS, 0 giá công khai / 0 giỏ hàng) */
export function Dl20Section({
  content,
  products,
}: {
  content: Dl20Content;
  products: ProductSummary[];
}) {
  const byRef = new Map<string, ProductSummary>();
  for (const p of products) {
    byRef.set(p.code, p);
    byRef.set(p.slug, p);
  }

  const explicit = content.productIds
    .map((ref) => byRef.get(ref))
    .filter((p): p is ProductSummary => Boolean(p));
  const resolved = (explicit.length > 0 ? explicit : products).slice(0, content.maxItems);

  if (resolved.length === 0) return null;

  return (
    <section
      data-cms-section="dl20"
      aria-labelledby="dl20-heading"
      className="bg-[#F4F6F9] pb-4 pt-8"
    >
      <div className="v17-wrap">
        <div className="rounded-[20px] border border-[#E6EAF0] bg-white p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2
              id="dl20-heading"
              className="text-xl font-extrabold tracking-tight text-[#0B1B33] sm:text-2xl"
            >
              {content.title}
            </h2>
            <span className="inline-flex items-center rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-bold text-[#8A5A00]">
              {content.badge}
            </span>
            <Link
              href={content.viewAllHref}
              className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-[#0A35A6] hover:underline"
            >
              {content.viewAllLabel} →
            </Link>
          </div>

          <div className="grid items-stretch gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
            {/* Editorial Spotlight Panel dùng ảnh banner-mix.webp chuẩn v17 (0 giá công khai) */}
            <Link
              href={content.viewAllHref}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#0A1F4D] p-5 text-center text-white transition hover:shadow-lg"
            >
              {content.spotlightImageUrl && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={content.spotlightImageUrl}
                    alt={content.title}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-[#0A1F4D]/85 via-[#0A1F4D]/55 to-[#071638]/92"
                  />
                </>
              )}
              <div className="relative z-10">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFC43D]">
                  {content.spotlightEyebrow}
                </span>
                <b className="mt-1.5 block font-mono text-4xl font-extrabold tracking-tight text-white">
                  {content.spotlightTitle}
                </b>
                <p className="mt-2 text-xs font-medium leading-relaxed text-white/85">
                  {content.spotlightSubtitle}
                </p>
              </div>
              <div className="relative z-10 mt-6 rounded-xl border border-white/15 bg-[#071638]/75 p-3 text-white backdrop-blur-sm">
                <p className="text-[11px] text-[#9DBBFF]">Chính sách riêng theo đối tác B2B</p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#0A35A6] transition group-hover:bg-[#F7A800] group-hover:text-[#0A1F4D]">
                  {content.spotlightCta} →
                </span>
              </div>
            </Link>

            {/* Horizontal Product Rail */}
            <HorizontalRail
              ariaLabel={content.title}
              trackClassName="grid auto-cols-[72%] grid-flow-col gap-3.5 p-0.5 sm:auto-cols-[44%] lg:auto-cols-[calc((100%-3*14px)/4)]"
            >
              {resolved.map((p) => (
                <article key={p.code} className="v17-sku-card flex snap-start flex-col">
                  <Link
                    href={`/san-pham/${p.slug}`}
                    prefetch={false}
                    className="relative block aspect-square overflow-hidden rounded-2xl bg-gradient-to-b from-[#F7F8FA] to-[#EFF2F6]"
                  >
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image}
                        alt={p.name}
                        loading="lazy"
                        className="v17-sku-img h-full w-full object-contain p-4 mix-blend-multiply"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-xs text-[#5E6B85]">
                        Chưa có ảnh
                      </span>
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[10.5px] font-bold text-[#0B1B33] shadow-sm">
                      {p.brand}
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col gap-1 px-1.5 pt-2.5">
                    <span className="truncate text-[11px] font-bold uppercase tracking-wide text-[#5E6B85]">
                      {[p.brand, p.origin].filter(Boolean).join(" · ")}
                    </span>
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#0B1B33]">
                      <Link
                        href={`/san-pham/${p.slug}`}
                        prefetch={false}
                        className="hover:text-[#0A4BD6] hover:underline"
                      >
                        {p.name}
                      </Link>
                    </h3>
                    {p.pack_size && (
                      <span className="text-xs text-[#5E6B85]">
                        Quy cách: {p.pack_size}
                        {p.unit ? ` (${p.unit})` : ""}
                      </span>
                    )}
                    <div className="mt-auto pt-2.5">
                      <Link
                        href={`/san-pham/${p.slug}`}
                        prefetch={false}
                        className="inline-flex min-h-[36px] w-full items-center justify-center rounded-full bg-[#EAF0FD] px-3 text-xs font-bold text-[#0A35A6] transition hover:bg-[#0A35A6] hover:text-white"
                      >
                        Xem quy cách →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </HorizontalRail>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 5. `br20` — Thương hiệu nổi bật (tham chiếu brandNames + thứ tự từ CMS) */
export function Br20Section({
  content,
  brands,
  products,
}: {
  content: Br20Content;
  brands: BrandItem[];
  products: ProductSummary[];
}) {
  const brandPhoto = new Map<string, string>();
  const brandOrigin = new Map<string, string>();
  for (const p of products) {
    if (p.brand && p.image && !brandPhoto.has(p.brand)) {
      brandPhoto.set(p.brand, p.image);
    }
    if (p.brand && p.origin && !brandOrigin.has(p.brand)) {
      brandOrigin.set(p.brand, p.origin);
    }
  }

  const byName = new Map(brands.map((b) => [b.name.toLowerCase(), b]));
  const ordered =
    content.brandNames.length > 0
      ? [
          ...content.brandNames
            .map((name) => byName.get(name.toLowerCase()))
            .filter((b): b is BrandItem => Boolean(b)),
          ...brands.filter(
            (b) => !content.brandNames.some((n) => n.toLowerCase() === b.name.toLowerCase()),
          ),
        ]
      : brands;

  const list = ordered.slice(0, content.maxItems);
  if (list.length === 0) return null;

  return (
    <section
      data-cms-section="br20"
      aria-labelledby="br20-heading"
      className="bg-[#F4F6F9] pb-8 pt-3"
    >
      <div className="v17-wrap">
        <div className="rounded-[20px] border border-[#E6EAF0] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <h2
              id="br20-heading"
              className="text-xl font-extrabold tracking-tight text-[#0B1B33] sm:text-2xl"
            >
              {content.title}
            </h2>
            <Link
              href={content.viewAllHref}
              className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-[#0A35A6] hover:underline"
            >
              {content.viewAllLabel} →
            </Link>
          </div>

          <HorizontalRail
            ariaLabel={content.title}
            trackClassName="grid auto-cols-[106px] grid-flow-col gap-3.5 p-0.5 sm:auto-cols-[118px]"
          >
            {list.map((b) => {
              const photo = brandPhoto.get(b.name);
              const origin = brandOrigin.get(b.name);
              return (
                <Link
                  key={b.name}
                  href={`/san-pham?brand=${encodeURIComponent(b.name)}`}
                  prefetch={false}
                  className="group grid snap-start justify-items-center gap-1.5 text-center"
                >
                  <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-2xl border border-[#E6EAF0] bg-white p-3 transition group-hover:border-[#C9D6F2] group-hover:shadow-md">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo}
                        alt={b.name}
                        loading="lazy"
                        className="h-full w-full object-contain mix-blend-multiply transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-sm font-extrabold text-[#0A35A6]">
                        {b.name.slice(0, 4)}
                      </span>
                    )}
                  </span>
                  <b className="w-full truncate text-xs font-bold text-[#0B1B33] group-hover:text-[#0A35A6]">
                    {b.name}
                  </b>
                  <small className="w-full truncate text-[11px] text-[#5E6B85]">
                    {b.product_count} mã{origin ? ` · ${origin}` : ""}
                  </small>
                </Link>
              );
            })}
          </HorizontalRail>
        </div>
      </div>
    </section>
  );
}

/** 11. `n19` — Bản tin thị trường / Góc Ẩm Thực (hỗ trợ chọn bài nổi bật & ghim bài bằng slug) */
export function N19Section({
  content,
  articles,
}: {
  content: N19Content;
  articles: ArticleSummary[];
}) {
  if (articles.length === 0) return null;

  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  const featured =
    (content.featuredArticleSlug ? bySlug.get(content.featuredArticleSlug) : undefined) ??
    articles[0];

  const pinned = content.pinnedArticleSlugs
    .map((slug) => bySlug.get(slug))
    .filter((a): a is ArticleSummary => a !== undefined && a.slug !== featured.slug);
  const rest = articles.filter(
    (a) => a.slug !== featured.slug && !pinned.some((p) => p.slug === a.slug),
  );
  const secondary = [...pinned, ...rest].slice(0, content.maxSecondaryItems);

  const fallbackPhoto =
    "https://images.unsplash.com/photo-1603414668543-e9b7ba59b04a?w=1200&q=75&auto=format&fit=crop";

  return (
    <section
      id="ban-tin"
      data-cms-section="n19"
      aria-labelledby="n19-heading"
      className="relative overflow-hidden bg-[#0A1F4D] py-16 text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_400px_at_85%_-10%,rgba(157,187,255,0.22),transparent_60%)]"
      />
      <div className="v17-wrap relative z-10">
        <div className="mb-8 grid items-end gap-4 lg:grid-cols-[7fr_5fr] lg:gap-10">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[#F5B942]">
              <i className="v17-dot-gold inline-block" />
              {content.eyebrow}
            </span>
            <h2
              id="n19-heading"
              className="mt-2.5 text-[clamp(28px,3.2vw,42px)] font-extrabold leading-[1.12] tracking-tight text-white"
            >
              {content.titlePrefix}{" "}
              <em className="v17-serif-em text-[#9DBBFF]">{content.titleAccent}</em>
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-white/80">
            {content.subtitle}{" "}
            <Link
              href={content.viewAllHref}
              className="font-bold text-white underline underline-offset-4 hover:text-[#FFC43D]"
            >
              {content.viewAllLabel} →
            </Link>
          </p>
        </div>

        <div className="grid items-stretch gap-6 lg:grid-cols-[7fr_5fr]">
          {/* Featured Article Card */}
          <Link
            href={`/goc-am-thuc/${featured.slug}`}
            className="group grid overflow-hidden rounded-[22px] bg-white text-[#0B1B33] shadow-2xl md:grid-cols-[1.1fr_1fr]"
          >
            <figure className="relative min-h-[240px] overflow-hidden bg-[#E9E4D8]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featured.image_url || fallbackPhoto}
                alt={featured.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute left-3.5 top-3.5 rounded-full bg-[#F5B942] px-3 py-1 text-xs font-extrabold text-[#0A1F4D]">
                Bài nổi bật
              </span>
            </figure>
            <span className="flex flex-col gap-2.5 p-6">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0A4BD6]">
                {featured.hub_slug || "Góc Ẩm Thực"}
              </span>
              <b className="line-clamp-3 text-xl font-extrabold leading-snug text-[#0B1B33]">
                {featured.title}
              </b>
              {featured.summary && (
                <small className="line-clamp-3 text-sm leading-relaxed text-[#2E3A55]">
                  {featured.summary}
                </small>
              )}
              <em className="mt-auto pt-2 text-sm font-bold not-italic text-[#0A4BD6] group-hover:underline">
                Đọc bài viết →
              </em>
            </span>
          </Link>

          {/* Secondary Article List */}
          <ul className="grid gap-3.5">
            {secondary.map((art) => (
              <li key={art.slug}>
                <Link
                  href={`/goc-am-thuc/${art.slug}`}
                  className="grid h-full grid-cols-[96px_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 text-white transition hover:bg-white/[0.12] sm:grid-cols-[116px_minmax(0,1fr)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={art.image_url || fallbackPhoto}
                    alt={art.title}
                    loading="lazy"
                    className="h-24 w-full rounded-xl bg-[#1C2F5E] object-cover"
                  />
                  <span className="grid gap-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#9DBBFF]">
                      {art.hub_slug || "Kiến thức F&B"}
                    </span>
                    <b className="line-clamp-2 text-sm font-bold leading-snug text-white sm:text-base">
                      {art.title}
                    </b>
                    {art.summary && (
                      <small className="line-clamp-1 text-xs text-white/75">{art.summary}</small>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** 12. `k19s` — 13 Ngành hàng nhập khẩu dạng Bento Grid (ảnh sản phẩm nghiêng bật lên khi hover) */
export function K19sSection({
  content,
  categories,
  products,
}: {
  content: K19sContent;
  categories: Category[];
  products: ProductSummary[];
}) {
  if (categories.length === 0) return null;

  const sampleProductByCat = new Map<string, ProductSummary>();
  const brandsByCat = new Map<string, Set<string>>();
  for (const p of products) {
    if (!p.category_slug) continue;
    if (!sampleProductByCat.has(p.category_slug) && p.image) {
      sampleProductByCat.set(p.category_slug, p);
    }
    if (p.brand) {
      const set = brandsByCat.get(p.category_slug) ?? new Set<string>();
      set.add(p.brand);
      brandsByCat.set(p.category_slug, set);
    }
  }

  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const ordered =
    content.categorySlugs.length > 0
      ? [
          ...content.categorySlugs
            .map((s) => bySlug.get(s))
            .filter((c): c is Category => Boolean(c)),
          ...categories.filter((c) => !content.categorySlugs.includes(c.slug)),
        ]
      : categories;

  const heroSlug = content.heroCategorySlug ?? ordered[0]?.slug;
  const sorted = [
    ...ordered.filter((c) => c.slug === heroSlug),
    ...ordered.filter((c) => c.slug !== heroSlug),
  ];

  return (
    <section
      id="giai-phap-san-pham"
      data-cms-section="k19s"
      aria-labelledby="k19-heading"
      className="bg-white py-16"
    >
      <div className="v17-wrap">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="v17-eyebrow">{content.eyebrow}</span>
            <h2
              id="k19-heading"
              className="mt-1.5 max-w-2xl text-[clamp(26px,2.8vw,38px)] font-extrabold leading-tight tracking-tight text-[#0B1B33]"
            >
              {content.titlePrefix}{" "}
              <em className="v17-serif-em text-[#0A4BD6]">{content.titleAccent}</em>
            </h2>
          </div>
          <Link
            href={content.viewAllHref}
            className="text-sm font-bold text-[#0A4BD6] hover:underline"
          >
            {content.viewAllLabel} →
          </Link>
        </div>

        <div className="grid auto-rows-[210px] grid-cols-2 gap-4 lg:auto-rows-[240px] lg:grid-cols-4">
          {sorted.map((cat, idx) => {
            const isHero = idx === 0;
            const sample = sampleProductByCat.get(cat.slug);
            const imgSrc = content.categoryImageOverrides[cat.slug] ?? sample?.image ?? null;
            const catBrands =
              cat.brands_summary || [...(brandsByCat.get(cat.slug) ?? [])].slice(0, 3).join(" · ");

            return (
              <Link
                key={cat.slug}
                href={`/danh-muc/${cat.slug}`}
                prefetch={false}
                className={`v17-k19-card block ${
                  isHero ? "v17-k19-hero col-span-2 row-span-2" : ""
                }`}
              >
                <div
                  className={`relative z-10 grid gap-1 ${
                    isHero ? "max-w-[60%] p-7" : "max-w-[74%] p-5"
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-bold ${
                      isHero ? "text-[#9DBBFF]" : "text-[#5E6B85]"
                    }`}
                  >
                    {cat.product_count} mã
                  </span>
                  <b
                    className={`font-extrabold leading-tight ${
                      isHero
                        ? "text-[clamp(26px,2.6vw,36px)] text-white"
                        : "text-base text-[#0B1B33]"
                    }`}
                  >
                    {cat.name}
                  </b>
                  {catBrands && (
                    <small className={`text-xs ${isHero ? "text-white/75" : "text-[#5E6B85]"}`}>
                      {catBrands}
                    </small>
                  )}
                  {isHero && sample && (
                    <span className="mt-3 hidden border-t border-white/20 pt-3 text-xs text-white/90 sm:block">
                      Tiêu biểu: {sample.name}
                    </span>
                  )}
                </div>
                {imgSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imgSrc}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="v17-k19-prod"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** 13. `e19` — 4 eCatalogue theo mô hình dạng bìa tạp chí 3D */
export function E19Section({
  content,
  ecatalogues,
  products,
}: {
  content: E19Content;
  ecatalogues: Ecatalogue[];
  products: ProductSummary[];
}) {
  if (ecatalogues.length === 0) return null;

  const bySlug = new Map(ecatalogues.map((e) => [e.slug, e]));
  const list =
    content.ecatalogueSlugs.length > 0
      ? [
          ...content.ecatalogueSlugs
            .map((s) => bySlug.get(s))
            .filter((e): e is Ecatalogue => Boolean(e)),
          ...ecatalogues.filter((e) => !content.ecatalogueSlugs.includes(e.slug)),
        ]
      : ecatalogues;

  const coverThemes = [
    "from-[#0A1F4D] via-[#123E73] to-[#0A35A6]",
    "from-[#1B3A4B] via-[#0F4C5C] to-[#0B2545]",
    "from-[#2C3E50] via-[#1F5A9E] to-[#0A1F4D]",
    "from-[#1E293B] via-[#334155] to-[#0F172A]",
  ];

  return (
    <section data-cms-section="e19" aria-labelledby="e19-heading" className="v17-e19-bg py-16">
      <div className="v17-wrap">
        <div className="mb-8 grid items-end gap-4 lg:grid-cols-[1fr_1fr_auto] lg:gap-10">
          <div>
            <span className="v17-eyebrow">{content.eyebrow}</span>
            <h2
              id="e19-heading"
              className="mt-1.5 text-[clamp(28px,3vw,40px)] font-extrabold leading-[1.12] tracking-tight text-[#0B1B33]"
            >
              {content.titlePrefix}{" "}
              <em className="v17-serif-em text-[#0A4BD6]">{content.titleAccent}</em>
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#2E3A55]">{content.subtitle}</p>
          <Link
            href={content.viewAllHref}
            className="text-sm font-bold text-[#0A4BD6] hover:underline"
          >
            {content.viewAllLabel} →
          </Link>
        </div>

        <ul className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-7">
          {list.map((ec, idx) => {
            const overrideImg = content.coverOverrides[ec.slug];
            const previewProd = products[idx * 2];
            const gradient = coverThemes[idx % coverThemes.length];

            return (
              <li key={ec.slug} className="relative z-10">
                <Link href={`/ecatalogue/${ec.slug}`} className="v17-e19-link group grid gap-1.5">
                  <span
                    className={`v17-e19-cover mb-5 flex flex-col justify-between overflow-hidden bg-gradient-to-br ${gradient} p-5 text-white`}
                  >
                    {overrideImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={overrideImg}
                        alt={`Bìa eCatalogue ${ec.name}`}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <>
                        <span className="relative z-10 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FFC43D]">
                          <span>eCatalogue</span>
                          <span>0{idx + 1}</span>
                        </span>
                        {previewProd?.image && (
                          <span className="relative z-10 my-auto flex justify-center py-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewProd.image}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className="h-32 w-32 rounded-2xl bg-white/95 object-contain p-3 shadow-lg sm:h-40 sm:w-40"
                            />
                          </span>
                        )}
                        <span className="relative z-10">
                          <b className="block text-xl font-extrabold leading-tight sm:text-2xl">
                            {ec.name}
                          </b>
                          {ec.segment_label && (
                            <span className="mt-1 block text-xs text-white/80">
                              {ec.segment_label}
                            </span>
                          )}
                        </span>
                      </>
                    )}
                  </span>

                  <span className="text-xs font-bold text-[#0A35A6]">eCatalogue</span>
                  <b className="text-xl font-extrabold leading-tight text-[#0B1B33] group-hover:text-[#0A4BD6]">
                    {ec.name}
                  </b>
                  {ec.segment_label && (
                    <small className="text-xs text-[#5E6B85]">{ec.segment_label}</small>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** 15. `pa18` — Chương trình hợp tác (Chuyên gia khu vực / Đại lý NPP / Nhà máy) */
export function Pa18Section({ content }: { content: Pa18Content }) {
  const tracks = content.tracks.filter((t) => t.enabled).sort((a, b) => a.order - b.order);
  if (tracks.length === 0) return null;

  return (
    <section
      data-cms-section="pa18"
      aria-labelledby="pa18-heading"
      className="border-t border-[#DCE4F2] bg-white py-14"
    >
      <div className="v17-wrap">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <h2
            id="pa18-heading"
            className="text-[clamp(26px,2.8vw,36px)] font-extrabold tracking-tight text-[#0B1B33]"
          >
            {content.title}
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-[#2E3A55]">{content.subtitle}</p>
        </div>

        <ul className="grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:grid-rows-2">
          {tracks.map((tr, idx) => {
            const isHero = idx === 0;
            return (
              <li key={tr.id} className={isHero ? "lg:row-span-2" : ""}>
                <Link
                  href={tr.href}
                  className={`group grid gap-4 ${
                    isHero ? "" : "sm:grid-cols-[180px_minmax(0,1fr)] sm:items-start"
                  }`}
                >
                  <span className="relative block overflow-hidden rounded-[18px] bg-[#E9E4D8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tr.imageUrl}
                      alt={tr.imageAlt}
                      loading="lazy"
                      className={`w-full object-cover transition duration-500 group-hover:scale-105 ${
                        isHero ? "aspect-[16/11]" : "aspect-[4/3] sm:aspect-square"
                      }`}
                    />
                    <em className="absolute left-3.5 top-3 rounded-full bg-[#0B1630]/65 px-2.5 py-1 font-mono text-xs font-extrabold not-italic tracking-wider text-white backdrop-blur-sm">
                      {tr.number}
                    </em>
                  </span>
                  <span className="grid gap-1.5">
                    <b className="text-lg font-extrabold leading-snug text-[#0B1B33] group-hover:text-[#0A4BD6]">
                      {tr.title}
                    </b>
                    <span className="text-sm leading-relaxed text-[#2E3A55]">{tr.description}</span>
                    <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[#0A4BD6]">
                      {tr.ctaLabel} →
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** 16. `f19` — FAQ Accordion CRUD (câu hỏi, câu trả lời, thứ tự) */
export function F19Section({ content }: { content: F19Content }) {
  const items = content.items.filter((i) => i.enabled).sort((a, b) => a.order - b.order);
  if (items.length === 0) return null;

  return (
    <section
      id="cau-hoi"
      data-cms-section="f19"
      aria-labelledby="f19-heading"
      className="border-t border-[#DCE4F2] bg-white py-14"
    >
      <div className="v17-wrap grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
        <div>
          <span className="v17-eyebrow">{content.eyebrow}</span>
          <h2
            id="f19-heading"
            className="mt-2 text-[clamp(24px,2.6vw,34px)] font-extrabold leading-tight tracking-tight text-[#0B1B33]"
          >
            {content.titlePrefix}{" "}
            <em className="v17-serif-em text-[#0A4BD6]">{content.titleAccent}</em>{" "}
            {content.titleSuffix}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#2E3A55]">{content.subtitle}</p>
          <Link
            href={content.policyLinkHref}
            className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#0A4BD6] hover:underline"
          >
            {content.policyLinkLabel} →
          </Link>
        </div>

        <div className="divide-y divide-[#DCE4F2] border-y border-[#DCE4F2]">
          {items.map((item) => (
            <details key={item.id} className="v17-faq group py-1">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-bold text-[#0B1B33] hover:text-[#0A4BD6]">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="v17-faq-plus shrink-0 text-2xl font-normal leading-none text-[#0A4BD6]"
                >
                  +
                </span>
              </summary>
              <p className="pb-4 pr-8 text-sm leading-relaxed text-[#2E3A55]">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingSkeleton({ label }: { label: string }) {
  return (
    <section aria-busy="true" aria-label={label} className="bg-[#F4F6F9] py-10">
      <div className="v17-wrap space-y-4">
        <div className="h-7 w-64 animate-pulse rounded-lg bg-[#DCE4F2]" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-60 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    </section>
  );
}
