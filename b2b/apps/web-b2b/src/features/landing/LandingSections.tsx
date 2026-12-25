// 9 Server-friendly Renderers tái tạo 100% giao diện & hiệu ứng FOOD2BIZ v39:
// `dl27`, `br20`, `cl37`, `k19s`, `e19`, `pa26`, `g21`, `n32`, `f19` + `LandingSkeleton`.
// - Ưu tiên dữ liệu thật từ API (`Product`, `Brand`, `Category`, `Ecatalogue`, `Article`, `Company`);
//   luôn có fallback đúng 100% nội dung gốc FOOD2BIZ v39 để không bao giờ bị mất section khi backend offline.
// - Tuân thủ ADR-02: 0 giá bán công khai, 0 chiết khấu, 0 giỏ hàng/thanh toán.
import type {
  ArticleSummary,
  Category,
  Company,
  Ecatalogue,
  ProductSummary,
} from "@fudii/api-client";
import Link from "next/link";
import type { z } from "zod";
import { ProductCard } from "@/features/catalog/ProductCard";
import { BrandExhibition3D } from "./BrandExhibition3D";
import {
  getCategoryPalette,
  selectRepresentativeCategorySkus,
  type VerticalGalleryCategory,
} from "./category-gallery-data";
import { CategoryVerticalGallery } from "./CategoryVerticalGallery";
import { CountUpNumber } from "./CountUpNumber";
import { HorizontalRail } from "./HorizontalRail";
import type {
  Br20BlockSchema,
  Cl37BlockSchema,
  Dl27BlockSchema,
  E19BlockSchema,
  F19BlockSchema,
  G21BlockSchema,
  K19sBlockSchema,
  N32BlockSchema,
  Pa26BlockSchema,
} from "./landing-schema";

export interface BrandItem {
  name: string;
  product_count: number;
}

type Dl27Content = z.infer<typeof Dl27BlockSchema>["content"];
type Br20Content = z.infer<typeof Br20BlockSchema>["content"];
type Cl37Content = z.infer<typeof Cl37BlockSchema>["content"];
type K19sContent = z.infer<typeof K19sBlockSchema>["content"];
type E19Content = z.infer<typeof E19BlockSchema>["content"];
type Pa26Content = z.infer<typeof Pa26BlockSchema>["content"];
type G21Content = z.infer<typeof G21BlockSchema>["content"];
type N32Content = z.infer<typeof N32BlockSchema>["content"];
type F19Content = z.infer<typeof F19BlockSchema>["content"];

const FALLBACK_ECATALOGUE_DISPLAY: Record<
  string,
  { shortTitle: string; subtitle: string; coverUrl: string }
> = {
  "global-selection": {
    shortTitle: "Nhập khẩu",
    subtitle: "Siêu thị tư nhân · Bản in: Global Selection",
    coverUrl: "/images/v39/img/cover-global-selection.webp",
  },
  "ke-vang": {
    shortTitle: "Mini Mart",
    subtitle: "Siêu thị mini · Bản in: Kệ Vàng",
    coverUrl: "/images/v39/img/cover-ke-vang.webp",
  },
  "hang-quen": {
    shortTitle: "Tạp hóa",
    subtitle: "Tạp hóa truyền thống · Bản in: Hàng Quen",
    coverUrl: "/images/v39/img/cover-hang-quen.webp",
  },
  "nang-niu": {
    shortTitle: "Mẹ thông thái",
    subtitle: "Mẹ thông thái · Bản in: Nâng Niu",
    coverUrl: "/images/v39/img/cover-nang-niu.webp",
  },
};

function ArrowRight({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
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

/** 3. `dl27` — Giá tốt tuần này (100% layout v39, luôn hiển thị đủ kể cả khi offline, 0 giá công khai) */
export function Dl27Section({
  content,
  products,
  companies = [],
}: {
  content: Dl27Content;
  products: ProductSummary[];
  companies?: Company[];
}) {
  const byRef = new Map<string, ProductSummary>();
  for (const p of products) {
    byRef.set(p.code, p);
    byRef.set(p.slug, p);
  }

  const fallbackMetaByCode = new Map(content.fallbackItems.map((item) => [item.code, item]));

  // Đồng bộ chính xác thứ tự sản phẩm "Giá tốt tuần này" với file ref HTML (hoặc danh sách CMS cấu hình):
  // ưu tiên khớp từng mã từ API thật, nếu mã chưa nằm trong trang đầu API thì giữ đúng item ref chuẩn.
  const explicitRefs = content.productIds.filter(Boolean);
  const mapLiveProduct = (p: ProductSummary) => {
    const meta = fallbackMetaByCode.get(p.code);
    return {
      code: p.code,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      origin: p.origin || meta?.origin || "Nhập khẩu",
      pack: p.pack_size || meta?.pack || "Quy cách chuẩn B2B",
      shelfLife: meta?.shelfLife || (p.unit ? `Đơn vị: ${p.unit}` : "Đủ hồ sơ công bố"),
      supplier: meta?.supplier || "Phát Kiến Gia",
      rankLabel: meta?.rankLabel || "Top 1 nhập hàng · Chính ngạch",
      imageUrl: p.image || meta?.imageUrl || null,
    };
  };

  let cards;
  if (explicitRefs.length > 0) {
    cards = explicitRefs
      .map((ref) => {
        const live = byRef.get(ref);
        if (live) return mapLiveProduct(live);
        const fb = fallbackMetaByCode.get(ref);
        return fb ? { ...fb, imageUrl: fb.imageUrl ?? null } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .slice(0, content.maxItems);
  } else if (content.fallbackItems.length > 0) {
    cards = content.fallbackItems.slice(0, content.maxItems).map((fb) => {
      const live = byRef.get(fb.code) ?? byRef.get(fb.slug);
      if (live) return mapLiveProduct(live);
      return { ...fb, imageUrl: fb.imageUrl ?? null };
    });
  } else {
    cards = products.slice(0, content.maxItems).map(mapLiveProduct);
  }

  if (cards.length === 0) return null;

  void companies;

  return (
    <section data-cms-section="dl27" aria-labelledby="dl27h" className="bg-[#F4F6F9] pb-6 pt-9">
      <div className="v17-wrap">
        <div className="mb-1.5 flex flex-wrap items-center gap-3.5">
          <h2
            id="dl27h"
            className="v39-fd m-0 text-[22px] font-extrabold leading-tight tracking-[-0.015em] text-[#0E1A33] sm:text-[26px]"
          >
            {content.title}
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF4D6] px-2.5 py-1.5 text-[13px] font-bold text-[#7A4F00]">
            <svg
              className="h-[15px] w-[15px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            {content.periodBadge}
          </span>
          <Link
            href={content.viewAllHref}
            className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-[#0A35A6] hover:underline"
          >
            {content.viewAllLabel}
            <ArrowRight />
          </Link>
        </div>

        <p className="mb-2 text-sm text-[#5B6474]">{content.subtitle}</p>

        <HorizontalRail
          ariaLabel={content.title}
          trackClassName="grid auto-cols-[80%] grid-flow-col gap-4 px-2 pb-4 pt-6 sm:auto-cols-[46%] lg:auto-cols-[calc((100%-3*16px)/4)]"
        >
          {cards.map((p, idx) => (
            <ProductCard
              key={p.code}
              as="article"
              variant="deal"
              rankIndex={idx + 1}
              ribbonLabel={content.cardBadge.toUpperCase()}
              policyHref="/#lien-he"
              className="snap-start"
              p={{
                code: p.code,
                slug: p.slug,
                name: p.name,
                brand: p.brand,
                origin: p.origin,
                pack_size: p.pack,
                image: p.imageUrl,
                shelfLife: p.shelfLife,
                supplier: p.supplier,
                rankLabel: p.rankLabel,
              }}
            />
          ))}
        </HorizontalRail>
      </div>
    </section>
  );
}

/** 4. `br20` — Thương hiệu uy tín (21 thương hiệu chuẩn v39) */
export function Br20Section({
  content,
  brands,
  products,
}: {
  content: Br20Content;
  brands: BrandItem[];
  products: ProductSummary[];
}) {
  const brandByName = new Map<string, BrandItem>();
  for (const b of brands) brandByName.set(b.name.toLowerCase(), b);

  const brandThumb = new Map<string, { image?: string | null; origin?: string | null }>();
  for (const p of products) {
    const key = p.brand.toLowerCase();
    if (!brandThumb.has(key)) {
      brandThumb.set(key, { image: p.image, origin: p.origin });
    }
  }

  const fallbackByName = new Map(content.fallbackBrands.map((b) => [b.name.toLowerCase(), b]));

  const orderedNames =
    content.brandNames.length > 0
      ? content.brandNames
      : brands.length > 0
        ? brands.map((b) => b.name)
        : content.fallbackBrands.map((b) => b.name);

  const resolved = orderedNames
    .map((name) => {
      const key = name.toLowerCase();
      const found = brandByName.get(key);
      const fb = fallbackByName.get(key);
      const thumb = brandThumb.get(key);
      const overrideImg = content.brandImageOverrides[name];
      if (!found && !fb && !overrideImg) return null;
      return {
        name: found?.name ?? fb?.name ?? name,
        product_count: found?.product_count ?? fb?.count ?? 0,
        image: overrideImg ?? thumb?.image ?? fb?.imageUrl ?? null,
        origin: thumb?.origin ?? fb?.origin ?? null,
      };
    })
    .filter((b): b is NonNullable<typeof b> => Boolean(b))
    .slice(0, content.maxItems);

  if (resolved.length === 0) return null;

  return (
    <BrandExhibition3D
      title={content.title}
      viewAllLabel={content.viewAllLabel}
      viewAllHref={content.viewAllHref}
      liveBrands={resolved.map((b) => ({
        name: b.name,
        product_count: b.product_count,
        origin: b.origin,
      }))}
    />
  );
}

/** 5. `cl37` — Những điểm bán đang nhập hàng cùng FOOD2BIZ (Logo động từ CMS/Backend + số liệu động) */
export function Cl37Section({
  content,
  partnerLogos,
  productTotal = 0,
  suppliersCount = 0,
}: {
  content: Cl37Content;
  partnerLogos?: {
    customers: Cl37Content["row1Logos"];
    chains: Cl37Content["row2Logos"];
  } | null;
  productTotal?: number;
  suppliersCount?: number;
}) {
  const row1 = (
    partnerLogos && partnerLogos.customers.length > 0 ? partnerLogos.customers : content.row1Logos
  ).filter((logo) => logo.enabled !== false && logo.rightsApproved !== false);

  const row2 = (
    partnerLogos && partnerLogos.chains.length > 0 ? partnerLogos.chains : content.row2Logos
  ).filter((logo) => logo.enabled !== false && logo.rightsApproved !== false);

  const resolveStatValue = (st: Cl37Content["stats"][number]) => {
    if (st.mode === "override") return st.value;
    switch (st.key) {
      case "customers":
        return row1.length > 0 ? row1.length : st.value;
      case "chains":
        return row2.length > 0 ? row2.length : st.value;
      case "products":
        return productTotal > 0 ? productTotal : st.value;
      case "suppliers":
        return suppliersCount > 0 ? suppliersCount : st.value;
      default:
        return st.value;
    }
  };

  return (
    <section
      data-cms-section="cl37"
      aria-labelledby="cl37h"
      className="v39-cl37 py-14 sm:py-[72px]"
    >
      <div className="mx-auto mb-9 max-w-[860px] px-5 text-center">
        <p className="m-0 mb-2.5 text-[12.5px] font-extrabold uppercase tracking-[0.16em] text-[#FBBF24]">
          {content.eyebrow}
        </p>
        <h2
          id="cl37h"
          className="v39-fd m-0 mb-3 text-[clamp(28px,3.6vw,46px)] font-extrabold leading-[1.1] text-white"
        >
          {content.title}
        </h2>
        <p className="m-0 text-base leading-[1.6] text-[#C7D2FE]">{content.subtitle}</p>

        <div className="mx-auto mt-7 grid max-w-[780px] grid-cols-3 items-start gap-2.5 sm:gap-10">
          {content.stats.map((st) => (
            <div key={st.label} className="min-w-0 text-center">
              <CountUpNumber
                value={resolveStatValue(st)}
                className="v39-fd block whitespace-nowrap text-[clamp(24px,6.5vw,46px)] font-extrabold leading-none text-white"
              />
              <span className="mt-1.5 block text-[11px] leading-[1.35] text-[#A5B4FC] sm:text-[13px]">
                {st.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Row 1: Customer logos */}
      {row1.length > 0 && (
        <>
          <p className="mb-1.5 mt-5 flex items-center justify-center gap-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#93C5FD] before:h-px before:w-14 before:bg-[#93C5FD]/40 after:h-px after:w-14 after:bg-[#93C5FD]/40">
            {content.row1Label}
          </p>
          <div className="v39-cl37-row">
            <div className="v39-cl37-track">
              {row1.map((logo) => (
                <span
                  key={`r1-a-${logo.id ?? logo.name}`}
                  className={`v39-cl37-tile ${logo.darkBg ? "is-dark" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.imageUrl} alt={logo.name} title={logo.name} loading="lazy" />
                </span>
              ))}
              <span aria-hidden="true" className="contents">
                {row1.map((logo) => (
                  <span
                    key={`r1-b-${logo.id ?? logo.name}`}
                    className={`v39-cl37-tile ${logo.darkBg ? "is-dark" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logo.imageUrl} alt="" title={logo.name} loading="lazy" />
                  </span>
                ))}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Row 2: Retail chains (reverse direction) */}
      {row2.length > 0 && (
        <>
          <p className="mb-1.5 mt-5 flex items-center justify-center gap-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#93C5FD] before:h-px before:w-14 before:bg-[#93C5FD]/40 after:h-px after:w-14 after:bg-[#93C5FD]/40">
            {content.row2Label}
          </p>
          <div className="v39-cl37-row is-reverse">
            <div className="v39-cl37-track">
              {row2.map((logo) => (
                <span
                  key={`r2-a-${logo.id ?? logo.name}`}
                  className={`v39-cl37-tile ${logo.darkBg ? "is-dark" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.imageUrl} alt={logo.name} title={logo.name} loading="lazy" />
                </span>
              ))}
              <span aria-hidden="true" className="contents">
                {row2.map((logo) => (
                  <span
                    key={`r2-b-${logo.id ?? logo.name}`}
                    className={`v39-cl37-tile ${logo.darkBg ? "is-dark" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logo.imageUrl} alt="" title={logo.name} loading="lazy" />
                  </span>
                ))}
              </span>
            </div>
          </div>
        </>
      )}

      <div className="mt-8 px-5 text-center">
        <Link
          href={content.primaryCtaHref}
          className="v39-sheen inline-flex items-center gap-2 rounded-full bg-[#FBBF24] px-7 py-3.5 text-sm font-extrabold text-[#111827] transition hover:bg-[#F7A800]"
        >
          {content.primaryCtaLabel} →
        </Link>
      </div>
    </section>
  );
}

/** 6. `k19s` — Ngành hàng động theo Backend/CMS (không cố định 13 ngành; ô lớn chủ lực điều chỉnh được qua `heroCategorySlug`) */
export function K19sSection({
  content,
  categories,
  products,
  productTotal = 0,
}: {
  content: K19sContent;
  categories: Category[];
  products: ProductSummary[];
  productTotal?: number;
}) {
  const catLead = new Map<string, { image: string | null; name: string; brands: Set<string> }>();
  for (const p of products) {
    const existing = catLead.get(p.category_slug);
    if (!existing) {
      catLead.set(p.category_slug, {
        image: p.image ?? null,
        name: p.name,
        brands: new Set([p.brand]),
      });
    } else {
      existing.brands.add(p.brand);
      if (!existing.image && p.image) existing.image = p.image;
    }
  }

  const fbBySlug = new Map(content.fallbackCategories.map((c) => [c.slug, c]));

  const baseList =
    categories.length > 0
      ? categories.map((c) => {
          const fb = fbBySlug.get(c.slug);
          const meta = catLead.get(c.slug);
          return {
            slug: c.slug,
            name: c.name,
            count: c.product_count,
            brands: meta ? [...meta.brands].slice(0, 3).join(" · ") : fb?.brands || "Chính ngạch",
            leadProduct: meta?.name || fb?.leadProduct,
            imageUrl: content.categoryImageOverrides[c.slug] || fb?.imageUrl || meta?.image || null,
          };
        })
      : content.fallbackCategories.map((fb) => ({
          slug: fb.slug,
          name: fb.name,
          count: fb.count,
          brands: fb.brands,
          leadProduct: fb.leadProduct,
          imageUrl: content.categoryImageOverrides[fb.slug] || fb.imageUrl,
        }));

  if (baseList.length === 0) return null;

  const bySlug = new Map(baseList.map((c) => [c.slug, c]));
  const ordered =
    content.categorySlugs.length > 0
      ? content.categorySlugs
          .map((slug) => bySlug.get(slug))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
      : baseList;
  const resolved = ordered.length > 0 ? ordered : baseList;

  const heroIdx = content.heroCategorySlug
    ? Math.max(
        0,
        resolved.findIndex((c) => c.slug === content.heroCategorySlug),
      )
    : 0;
  const sortedForBento =
    content.showFeaturedHeroCard === false
      ? resolved
      : [resolved[heroIdx], ...resolved.filter((_, idx) => idx !== heroIdx)].filter(Boolean);

  const dynamicCategoryCount = resolved.length;
  const dynamicProductCount =
    productTotal > 0 ? productTotal : resolved.reduce((acc, c) => acc + c.count, 0);
  const titlePrefixText = content.titlePrefix.replace(
    /\{categoryCount\}/g,
    String(dynamicCategoryCount),
  );
  const viewAllText = content.viewAllLabel.replace(
    /\{productCount\}/g,
    String(dynamicProductCount),
  );

  const galleryCategories: VerticalGalleryCategory[] = sortedForBento.map((cat) => {
    const skus = selectRepresentativeCategorySkus(
      cat.slug,
      products,
      cat.count,
      content.categoryImageOverrides[cat.slug] ?? null,
      5,
    );
    const brandList = [
      ...new Set([
        ...skus.map((s) => s.brand).filter(Boolean),
        ...cat.brands
          .split("·")
          .map((s) => s.trim())
          .filter((s) => s && s !== "Chính ngạch"),
      ]),
    ].slice(0, 4);

    return {
      slug: cat.slug,
      name: cat.name,
      count: cat.count,
      brands: brandList.length > 0 ? brandList : ["Chính ngạch"],
      brandsLabel: brandList.length > 0 ? brandList.join(" · ") : cat.brands,
      leadProduct: skus[0]?.name ?? cat.leadProduct ?? null,
      href: `/danh-muc/${cat.slug}`,
      palette: getCategoryPalette(cat.slug),
      skus,
    };
  });

  return (
    <CategoryVerticalGallery
      eyebrow={content.eyebrow}
      titlePrefix={titlePrefixText}
      titleAccent={content.titleAccent}
      viewAllLabel={viewAllText}
      viewAllHref={content.viewAllHref}
      categories={galleryCategories}
    />
  );
}

/** 7. `e19` — 4 eCatalogue theo mô hình (luôn đủ 4 cuốn bìa 3D kể cả khi offline) */
export function E19Section({
  content,
  ecatalogues,
  products,
}: {
  content: E19Content;
  ecatalogues: Ecatalogue[];
  products: ProductSummary[];
}) {
  const liveList = ecatalogues.map((ec, i) => {
    const fb = FALLBACK_ECATALOGUE_DISPLAY[ec.slug];
    return {
      slug: ec.slug,
      shortTitle: fb?.shortTitle ?? ec.name,
      subtitle: fb?.subtitle ?? ec.segment_label ?? ec.tagline ?? ec.name,
      coverUrl: content.coverOverrides[ec.slug] ?? fb?.coverUrl ?? products[i]?.image ?? null,
    };
  });

  const baseList =
    liveList.length > 0
      ? liveList
      : content.fallbackEcatalogues.map((fb) => ({
          slug: fb.slug,
          shortTitle: fb.shortTitle,
          subtitle: fb.subtitle,
          coverUrl: content.coverOverrides[fb.slug] ?? fb.coverUrl,
        }));

  if (baseList.length === 0) return null;

  const bySlug = new Map(baseList.map((e) => [e.slug, e]));
  const ordered =
    content.ecatalogueSlugs.length > 0
      ? content.ecatalogueSlugs
          .map((slug) => bySlug.get(slug))
          .filter((e): e is NonNullable<typeof e> => Boolean(e))
      : baseList;
  const resolved = ordered.length > 0 ? ordered : baseList;
  const eyebrowText = content.eyebrow.replace(/\{count\}/g, String(resolved.length));
  const viewAllText = content.viewAllLabel.replace(/\{count\}/g, String(resolved.length));

  return (
    <section
      data-cms-section="e19"
      aria-labelledby="h-e19"
      className="v17-e19-bg border-y border-[#E6DEC9] py-16"
    >
      <div className="v17-wrap">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div>
            <span className="v17-eyebrow">{eyebrowText}</span>
            <h2
              id="h-e19"
              className="v39-fd mt-2 text-[clamp(28px,3vw,40px)] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#0E1A33]"
            >
              {content.titlePrefix}{" "}
              <em className="not-italic text-[#0A35A6]">{content.titleAccent}</em>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5568]">{content.subtitle}</p>
            <Link
              href={content.viewAllHref}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#0A35A6] hover:underline"
            >
              {viewAllText}
              <ArrowRight />
            </Link>
          </div>

          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {resolved.map((ec) => (
              <li key={ec.slug}>
                <Link
                  href={`/ecatalogue/${ec.slug}`}
                  prefetch={false}
                  className="v17-e19-link group block"
                >
                  <div className="v17-e19-cover overflow-hidden bg-[#0A1F4D]">
                    {ec.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={ec.coverUrl}
                        alt={`Bìa eCatalogue ${ec.shortTitle}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col justify-between p-4 text-white">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#F7A800]">
                          eCatalogue
                        </span>
                        <b className="text-lg font-extrabold leading-tight">{ec.shortTitle}</b>
                      </div>
                    )}
                  </div>
                  <div className="mt-4">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5B6474]">
                      eCatalogue
                    </span>
                    <b className="v39-fd block text-base font-extrabold text-[#0E1A33] group-hover:text-[#0A35A6]">
                      {ec.shortTitle}
                    </b>
                    <small className="mt-0.5 block text-xs leading-snug text-[#5B6474]">
                      {ec.subtitle}
                    </small>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** 9. `pa26` — Cùng phát triển thị trường (3 thẻ đối tác 4:5) */
export function Pa26Section({ content }: { content: Pa26Content }) {
  const cards = content.cards.filter((c) => c.enabled).sort((a, b) => a.order - b.order);
  if (cards.length === 0) return null;

  return (
    <section
      data-cms-section="pa26"
      aria-labelledby="pa26t"
      className="bg-white pb-[84px] pt-[76px]"
    >
      <div className="v17-wrap">
        <div className="mb-8 grid items-end gap-x-14 gap-y-2.5 md:grid-cols-2">
          <p className="m-0 text-[12.5px] font-extrabold uppercase tracking-[0.14em] text-[#0A35A6] md:col-span-2">
            {content.eyebrow}
          </p>
          <h2
            id="pa26t"
            className="v39-fd m-0 text-[clamp(28px,3vw,40px)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#0E1A33]"
          >
            {content.title}
          </h2>
          <p className="m-0 max-w-[460px] text-base leading-[1.6] text-[#4A5568]">
            {content.subtitle}
          </p>
        </div>

        <ul className="grid gap-5 md:grid-cols-3">
          {cards.map((card) => (
            <li key={card.id}>
              <Link
                href={card.href}
                className="group relative block aspect-[16/10] overflow-hidden rounded-[4px] bg-[#0B1430] text-white md:aspect-[4/5]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.imageUrl}
                  alt={card.imageAlt}
                  loading="lazy"
                  width={900}
                  height={600}
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-b from-[#060C20]/0 via-[#060C20]/30 to-[#060C20]/90"
                />
                <span className="absolute inset-x-0 bottom-0 z-10 block p-6">
                  <b className="v39-fd mb-2.5 block text-[22px] font-extrabold leading-[1.2] tracking-[-0.015em]">
                    {card.title}
                  </b>
                  <em className="inline-flex items-center gap-2 text-[14.5px] font-bold not-italic text-[#F7A800]">
                    {card.ctaLabel}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </em>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 10. `g21` — Mở gian hàng trên FOOD2BIZ (Dành cho nhà cung cấp) */
export function G21Section({ content }: { content: G21Content }) {
  return (
    <section
      id="g21-supplier"
      data-cms-section="g21"
      aria-labelledby="g21h"
      className="bg-white pb-12 pt-2"
    >
      <div className="v17-wrap">
        <div className="grid items-center gap-7 rounded-[22px] bg-[#0B1B33] p-6 text-white sm:p-9 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="inline-block text-xs font-extrabold uppercase tracking-[0.12em] text-[#F7A800]">
              {content.eyebrow}
            </span>
            <h2
              id="g21h"
              className="v39-fd mb-2.5 mt-2 text-[clamp(24px,2.6vw,34px)] font-extrabold leading-tight tracking-[-0.02em] text-white"
            >
              {content.title}
            </h2>
            <p className="mb-5 text-[15.5px] leading-[1.55] text-[#C9D6F2]">
              {content.description}
            </p>
            <Link
              href={content.ctaHref}
              className="v39-sheen inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0A35A6] px-6 text-sm font-bold text-white transition hover:bg-[#1E5BD8]"
            >
              {content.ctaLabel}
              <ArrowRight />
            </Link>
          </div>

          <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {content.steps.map((st) => (
              <li
                key={st.number}
                className="rounded-[14px] bg-white/[0.07] p-4 text-[15px] font-semibold text-white"
              >
                <b className="mb-1 block text-[13px] font-extrabold text-[#F7A800]">{st.number}</b>
                {st.title}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** 11. `n32` — Bản tin thị trường (biên tập lại từ nguồn báo uy tín qua Backend Articles/CMS, bố cục Lora serif) */
export function N32Section({
  content,
  articles,
}: {
  content: N32Content;
  articles: ArticleSummary[];
}) {
  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  const toNewsCard = (a: ArticleSummary, fallbackImg: string): N32Content["fallbackLead"] => ({
    id: a.slug,
    category: a.hub_slug ? a.hub_slug.replace(/-/g, " ") : "Bản tin thị trường",
    title: a.title,
    summary: a.summary || "",
    keyPoints: [],
    takeaway: undefined,
    source: `Biên tập FOOD2BIZ${a.read_minutes ? ` · ${a.read_minutes} phút đọc` : ""}`,
    imageUrl: a.image_url || fallbackImg,
    href: `/goc-am-thuc/${a.slug}`,
  });

  const featuredArticle = content.featuredArticleSlug
    ? bySlug.get(content.featuredArticleSlug)
    : undefined;
  const lead = featuredArticle
    ? {
        ...toNewsCard(featuredArticle, content.fallbackLead.imageUrl),
        keyPoints: content.fallbackLead.keyPoints,
        takeaway: content.fallbackLead.takeaway,
      }
    : articles.length > 0 && !content.featuredArticleSlug
      ? {
          ...toNewsCard(articles[0], content.fallbackLead.imageUrl),
          keyPoints: content.fallbackLead.keyPoints,
          takeaway: content.fallbackLead.takeaway,
        }
      : content.fallbackLead;

  const usedSlugs = new Set<string>([lead.id]);
  const pinnedSide = content.pinnedArticleSlugs
    .map((slug) => bySlug.get(slug))
    .filter((a): a is ArticleSummary => Boolean(a && !usedSlugs.has(a.slug)));
  const remainingForSide = articles.filter((a) => !usedSlugs.has(a.slug));
  const liveSideSource = (pinnedSide.length > 0 ? pinnedSide : remainingForSide).slice(0, 3);
  const sideItems =
    liveSideSource.length >= 3
      ? liveSideSource.map((a, idx) =>
          toNewsCard(a, content.fallbackSide[idx]?.imageUrl || "/images/v39/img24/home-hero.jpg"),
        )
      : content.fallbackSide;
  sideItems.forEach((it) => usedSlugs.add(it.id));

  const remainingForMore = articles.filter((a) => !usedSlugs.has(a.slug)).slice(0, 3);
  const moreItems =
    remainingForMore.length >= 3
      ? remainingForMore.map((a, idx) =>
          toNewsCard(a, content.fallbackMore[idx]?.imageUrl || "/images/v39/img24/home-hero.jpg"),
        )
      : content.fallbackMore;

  return (
    <section
      id="ban-tin"
      data-cms-section="n32"
      aria-labelledby="n32-heading"
      className="border-t border-[#E5E1D8] bg-white py-16 text-[#121417]"
    >
      <div className="v17-wrap">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-[3px] border-[#121417] pb-3.5">
          <div>
            <span className="mb-2 block text-[12.5px] font-extrabold uppercase tracking-[0.16em] text-[#C8102E]">
              {content.eyebrow}
            </span>
            <h2
              id="n32-heading"
              className="v39-lora m-0 text-[clamp(26px,3vw,38px)] font-bold leading-[1.14] tracking-[-0.01em] text-[#121417]"
            >
              {content.title}
            </h2>
            <p className="mt-2 max-w-[70ch] text-[13.5px] leading-relaxed text-[#5B6270]">
              {content.editorialNote}
            </p>
          </div>
          <time className="text-[13.5px] font-semibold text-[#5B6270]">{content.updatedLabel}</time>
        </header>

        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <article>
            <Link
              href={lead.href}
              className="group relative block overflow-hidden rounded-[4px] bg-[#F4F6F9]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lead.imageUrl}
                alt={lead.title}
                loading="lazy"
                className="aspect-video w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            </Link>
            <span className="mt-3.5 inline-block text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[#C8102E]">
              {lead.category}
            </span>
            <h3 className="v39-lora mb-2.5 mt-1.5 text-[clamp(22px,2.2vw,30px)] font-bold leading-[1.22] text-[#121417]">
              <Link href={lead.href} className="hover:text-[#C8102E]">
                {lead.title}
              </Link>
            </h3>
            <p className="mb-3 text-base leading-[1.65] text-[#3D434D]">{lead.summary}</p>
            {lead.keyPoints.length > 0 && (
              <ul className="mb-3.5 grid gap-2">
                {lead.keyPoints.map((pt) => (
                  <li
                    key={pt}
                    className="relative pl-[18px] text-[15px] leading-[1.55] before:absolute before:left-0 before:top-[0.55em] before:h-2 before:w-2 before:bg-[#C8102E]"
                  >
                    {pt}
                  </li>
                ))}
              </ul>
            )}
            {lead.takeaway && (
              <p className="mb-3 border-l-4 border-[#1E5BD8] bg-[#F6F4EF] px-3.5 py-3 text-[15px] leading-[1.55] text-[#121417]">
                <b className="text-[#1E5BD8]">Với anh/chị:</b> {lead.takeaway}
              </p>
            )}
            <p className="text-[12.5px] font-semibold text-[#5B6270]">{lead.source}</p>
            <Link
              href={lead.href}
              className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#0B57D0] hover:underline"
            >
              Đọc bài đầy đủ
              <ArrowRight />
            </Link>
          </article>

          <div className="grid content-start gap-4">
            {sideItems.map((item) => (
              <article
                key={item.id}
                className="grid grid-cols-[100px_minmax(0,1fr)] gap-3.5 border-b border-[#E5E1D8] pb-4 last:border-b-0 sm:grid-cols-[132px_minmax(0,1fr)]"
              >
                <Link href={item.href} className="block overflow-hidden rounded-[3px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    className="h-[76px] w-[100px] object-cover sm:h-[92px] sm:w-[132px]"
                  />
                </Link>
                <div className="min-w-0">
                  <span className="mb-1 inline-block text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#C8102E]">
                    {item.category}
                  </span>
                  <h4 className="v39-lora mb-1.5 text-[16.5px] font-bold leading-[1.32] text-[#121417]">
                    <Link href={item.href} className="hover:text-[#C8102E]">
                      {item.title}
                    </Link>
                  </h4>
                  <p className="mb-1.5 line-clamp-3 text-[13.5px] leading-[1.5] text-[#5B6270]">
                    {item.summary}
                  </p>
                  {item.takeaway && (
                    <p className="my-1.5 border-l-4 border-[#1E5BD8] bg-[#F6F4EF] px-2.5 py-2 text-[13px] leading-[1.45] text-[#121417]">
                      <b className="text-[#1E5BD8]">Với anh/chị:</b> {item.takeaway}
                    </p>
                  )}
                  <p className="text-[12px] font-semibold text-[#5B6270]">{item.source}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="mt-7 grid gap-5 border-t border-[#E5E1D8] pt-5 md:grid-cols-3">
          {moreItems.map((item) => (
            <article key={item.id} className="flex flex-col">
              <Link href={item.href} className="block overflow-hidden rounded-[3px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover transition duration-300 hover:scale-[1.03]"
                />
              </Link>
              <span className="mt-2.5 inline-block text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#C8102E]">
                {item.category}
              </span>
              <h4 className="v39-lora mt-1 text-[16.5px] font-bold leading-[1.35] text-[#121417]">
                <Link href={item.href} className="hover:text-[#C8102E]">
                  {item.title}
                </Link>
              </h4>
              <p className="mt-1.5 line-clamp-3 text-sm leading-[1.5] text-[#5B6270]">
                {item.summary}
              </p>
              <p className="mt-auto pt-2 text-xs font-semibold text-[#5B6270]">{item.source}</p>
            </article>
          ))}
        </div>

        <Link
          href={content.viewAllHref}
          className="mt-6 inline-flex items-center gap-1 border-b-2 border-[#1E5BD8] pb-0.5 text-[14.5px] font-bold text-[#1E5BD8]"
        >
          {content.viewAllLabel} →
        </Link>
      </div>
    </section>
  );
}

/** 12. `f19` — Câu hỏi thường gặp */
export function F19Section({ content }: { content: F19Content }) {
  const items = content.items.filter((i) => i.enabled).sort((a, b) => a.order - b.order);
  if (items.length === 0) return null;

  return (
    <section
      id="cau-hoi"
      data-cms-section="f19"
      aria-labelledby="f19h"
      className="border-t border-[#E6EAF0] bg-white py-14"
    >
      <div className="v17-wrap">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <span className="v17-eyebrow">{content.eyebrow}</span>
            <h2
              id="f19h"
              className="v39-fd mt-2 text-[clamp(24px,2.5vw,34px)] font-extrabold leading-tight tracking-[-0.025em] text-[#0E1A33]"
            >
              {content.titlePrefix}{" "}
              <em className="not-italic text-[#0A35A6]">{content.titleAccent}</em>
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#4A5568]">{content.subtitle}</p>
            <Link
              href={content.policyLinkHref}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#0A35A6] hover:underline"
            >
              {content.policyLinkLabel}
              <ArrowRight />
            </Link>
          </div>

          <div className="divide-y divide-[#DCE4F2] border-y border-[#DCE4F2]">
            {items.map((item) => (
              <details key={item.id} className="v17-faq group py-3.5">
                <summary className="v39-fd flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-extrabold text-[#0E1A33] hover:text-[#0A35A6]">
                  <span>{item.question}</span>
                  <span
                    aria-hidden="true"
                    className="v17-faq-plus shrink-0 text-2xl font-normal text-[#0A35A6]"
                  >
                    +
                  </span>
                </summary>
                <p className="mb-2 mt-2 max-w-[640px] text-[15.5px] leading-relaxed text-[#4A5568]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Streaming Fallback Skeleton */
export function LandingSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="bg-[#FAF8F5] py-12">
      <div className="v17-wrap space-y-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-[#DCE4F2]/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-[#E4E8EF] bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
