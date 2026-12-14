// Typed CMS Section Registry cho đủ 16/16 section của FOOD2BIZ v17.
// - Tách hoàn toàn Presentation Renderer, CMS Content Configuration và Business Data (API 0.2.0).
// - Dùng chung 1 renderer duy nhất cho cả Website công khai (SSR) và CMS Preview (desktop/tablet/mobile).
// - Hỗ trợ sắp xếp thứ tự tự do (`order`), bật/tắt (`enabled`), thêm/bớt section từ registry hợp lệ.
import type {
  ArticleSummary,
  Category,
  Company,
  Ecatalogue,
  ProductSummary,
} from "@fudii/api-client";
import type { ReactNode } from "react";
import { HeroCarousel, type HeroLiveMetrics } from "./HeroCarousel";
import { Ch10Section, Cta12Section, ScrollReveal } from "./InteractiveSections";
import type { LandingPageConfig, LandingSectionBlock, LandingSectionType } from "./landing-schema";
import {
  Br20Section,
  Dl20Section,
  E19Section,
  F19Section,
  K19sSection,
  N19Section,
  Pa18Section,
  Us20Section,
  type BrandItem,
} from "./LandingSections";
import { PersonaProvider } from "./PersonaContext";
import { B19Section, C19Section, For16Section, M19Section, Pp20sSection } from "./PersonaShowcase";

export interface LandingBusinessData {
  products: ProductSummary[];
  productTotal: number;
  brands: BrandItem[];
  categories: Category[];
  ecatalogues: Ecatalogue[];
  articles: ArticleSummary[];
  companies: Company[];
}

export const REGISTERED_SECTION_TYPES: readonly LandingSectionType[] = [
  "bn17",
  "us20",
  "pp20s",
  "dl20",
  "br20",
  "c19",
  "m19",
  "b19",
  "for16",
  "ch10",
  "n19",
  "k19s",
  "e19",
  "cta12",
  "pa18",
  "f19",
] as const;

export function computeHeroMetrics(
  data: Pick<LandingBusinessData, "productTotal" | "brands" | "products">,
): HeroLiveMetrics {
  const uniqueOrigins = new Set(data.products.map((p) => p.origin).filter(Boolean)).size;
  return {
    products: data.productTotal,
    brands: data.brands.length,
    origins: uniqueOrigins > 0 ? uniqueOrigins : 8,
    vat: 100,
  };
}

export function renderLandingSection(
  block: LandingSectionBlock,
  data: LandingBusinessData,
): ReactNode {
  if (!block.enabled) return null;

  switch (block.type) {
    case "bn17":
      return (
        <HeroCarousel
          key={block.id}
          slides={block.content.slides}
          ariaLabel={block.content.ariaLabel}
          metrics={computeHeroMetrics(data)}
        />
      );
    case "us20":
      return <Us20Section key={block.id} content={block.content} />;
    case "pp20s":
      return <Pp20sSection key={block.id} content={block.content} />;
    case "dl20":
      return (
        <ScrollReveal key={block.id}>
          <Dl20Section content={block.content} products={data.products} />
        </ScrollReveal>
      );
    case "br20":
      return (
        <ScrollReveal key={block.id}>
          <Br20Section content={block.content} brands={data.brands} products={data.products} />
        </ScrollReveal>
      );
    case "c19":
      return <C19Section key={block.id} content={block.content} />;
    case "m19":
      return <M19Section key={block.id} content={block.content} products={data.products} />;
    case "b19":
      return <B19Section key={block.id} content={block.content} />;
    case "for16":
      return <For16Section key={block.id} content={block.content} />;
    case "ch10":
      return (
        <ScrollReveal key={block.id}>
          <Ch10Section content={block.content} companies={data.companies} />
        </ScrollReveal>
      );
    case "n19":
      return (
        <ScrollReveal key={block.id}>
          <N19Section content={block.content} articles={data.articles} />
        </ScrollReveal>
      );
    case "k19s":
      return (
        <ScrollReveal key={block.id}>
          <K19sSection
            content={block.content}
            categories={data.categories}
            products={data.products}
          />
        </ScrollReveal>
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
    case "cta12":
      return (
        <ScrollReveal key={block.id}>
          <Cta12Section content={block.content} companies={data.companies} />
        </ScrollReveal>
      );
    case "pa18":
      return (
        <ScrollReveal key={block.id}>
          <Pa18Section content={block.content} />
        </ScrollReveal>
      );
    case "f19":
      return (
        <ScrollReveal key={block.id}>
          <F19Section content={block.content} />
        </ScrollReveal>
      );
  }
}

/**
 * Renderer tổng hợp dùng chung cho cả trang chủ công khai và Admin CMS Preview.
 * Tự động sắp xếp theo `order`, lọc `enabled` và đồng bộ Persona giữa `pp20s/c19/m19/b19/for16`.
 */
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

  return (
    <PersonaProvider personas={config.personas} defaultCode={config.defaultPersonaCode}>
      {orderedSections.map((block) => renderLandingSection(block, data))}
    </PersonaProvider>
  );
}
