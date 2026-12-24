// Typed CMS Section Registry cho đủ 13/13 section chuẩn 100% FOOD2BIZ v39.
// - Dùng chung 1 renderer duy nhất cho cả Website công khai (SSR) và CMS Preview.
// - Hỗ trợ sắp xếp thứ tự tự do (`order`), bật/tắt (`enabled`), thêm/bớt section từ registry hợp lệ.
import type {
  ArticleSummary,
  Category,
  Company,
  Ecatalogue,
  ProductSummary,
} from "@fudii/api-client";
import type { ReactNode } from "react";
import type { PartnerLogosPayload, PublicSiteStats } from "@/lib/data/cms-public";
import { HeroH25, type HeroLiveMetrics } from "./HeroH25";
import { Cta12Section, S21Section, ScrollReveal } from "./InteractiveSections";
import type { LandingPageConfig, LandingSectionBlock, LandingSectionType } from "./landing-schema";
import {
  Br20Section,
  Cl37Section,
  Dl27Section,
  E19Section,
  F19Section,
  G21Section,
  K19sSection,
  N32Section,
  Pa26Section,
  type BrandItem,
} from "./LandingSections";
import { ModelAccordionSection } from "./ModelAccordionSection";

export interface LandingBusinessData {
  products: ProductSummary[];
  productTotal: number;
  brands: BrandItem[];
  categories: Category[];
  ecatalogues: Ecatalogue[];
  articles: ArticleSummary[];
  companies: Company[];
  siteStats?: PublicSiteStats | null;
  partnerLogos?: PartnerLogosPayload | null;
}

export const REGISTERED_SECTION_TYPES: readonly LandingSectionType[] = [
  "h25",
  "pp27s",
  "dl27",
  "br20",
  "cl37",
  "k19s",
  "e19",
  "s21",
  "pa26",
  "g21",
  "n32",
  "f19",
  "cta12",
] as const;

export function computeHeroMetrics(
  data: Pick<
    LandingBusinessData,
    "productTotal" | "brands" | "products" | "companies" | "siteStats" | "partnerLogos"
  >,
): HeroLiveMetrics {
  const uniqueOrigins = new Set(data.products.map((p) => p.origin).filter(Boolean)).size;
  const importedCount =
    data.products.length > 0
      ? data.products.filter((p) => p.origin && !/việt nam/i.test(p.origin)).length
      : 0;

  return {
    products: data.siteStats?.products ?? data.productTotal,
    imported: data.siteStats?.imported ?? (importedCount > 0 ? importedCount : 0),
    origins: data.siteStats?.origins ?? uniqueOrigins,
    brands: data.siteStats?.brands ?? data.brands.length,
    suppliers: data.siteStats?.suppliers ?? data.companies.length,
    customers:
      data.siteStats?.customers ?? (data.partnerLogos ? data.partnerLogos.customers.length : 0),
  };
}

export function renderLandingSection(
  block: LandingSectionBlock,
  data: LandingBusinessData,
): ReactNode {
  if (!block.enabled) return null;

  switch (block.type) {
    case "h25":
      return <HeroH25 key={block.id} content={block.content} metrics={computeHeroMetrics(data)} />;
    case "pp27s":
      return <ModelAccordionSection key={block.id} content={block.content} />;
    case "dl27":
      return (
        <ScrollReveal key={block.id}>
          <Dl27Section
            content={block.content}
            products={data.products}
            companies={data.companies}
          />
        </ScrollReveal>
      );
    case "br20":
      return (
        <Br20Section
          key={block.id}
          content={block.content}
          brands={data.brands}
          products={data.products}
        />
      );
    case "cl37":
      return (
        <ScrollReveal key={block.id}>
          <Cl37Section
            content={block.content}
            partnerLogos={data.partnerLogos}
            productTotal={data.siteStats?.products ?? data.productTotal}
            suppliersCount={data.siteStats?.suppliers ?? data.companies.length}
          />
        </ScrollReveal>
      );
    case "k19s":
      return (
        <K19sSection
          key={block.id}
          content={block.content}
          categories={data.categories}
          products={data.products}
          productTotal={data.siteStats?.products ?? data.productTotal}
        />
      );
    case "e19":
      return (
        <ScrollReveal key={block.id}>
          <E19Section
            content={block.content}
            ecatalogues={data.ecatalogues}
            products={data.products}
          />
        </ScrollReveal>
      );
    case "s21":
      return (
        <ScrollReveal key={block.id}>
          <S21Section content={block.content} companies={data.companies} />
        </ScrollReveal>
      );
    case "pa26":
      return (
        <ScrollReveal key={block.id}>
          <Pa26Section content={block.content} />
        </ScrollReveal>
      );
    case "g21":
      return (
        <ScrollReveal key={block.id}>
          <G21Section content={block.content} />
        </ScrollReveal>
      );
    case "n32":
      return (
        <ScrollReveal key={block.id}>
          <N32Section content={block.content} articles={data.articles} />
        </ScrollReveal>
      );
    case "f19":
      return (
        <ScrollReveal key={block.id}>
          <F19Section content={block.content} />
        </ScrollReveal>
      );
    case "cta12":
      return (
        <ScrollReveal key={block.id}>
          <Cta12Section content={block.content} companies={data.companies} />
        </ScrollReveal>
      );
  }
}

export function LandingPageRenderer({
  config,
  data,
  sectionFilter,
}: {
  config: LandingPageConfig;
  data: LandingBusinessData;
  sectionFilter?: (block: LandingSectionBlock) => boolean;
}) {
  const orderedSections = [...config.sections]
    .filter((s) => s.enabled && (!sectionFilter || sectionFilter(s)))
    .sort((a, b) => a.order - b.order);

  return <>{orderedSections.map((block) => renderLandingSection(block, data))}</>;
}
