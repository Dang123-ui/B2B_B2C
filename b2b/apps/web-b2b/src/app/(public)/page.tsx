import type { Metadata } from "next";
import { Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import { SectionErrorBoundary } from "@/components/SectionErrorBoundary";
import type { LandingPageConfig } from "@/features/landing/landing-schema";
import { LandingSkeleton } from "@/features/landing/LandingSections";
import {
  LandingPageRenderer,
  renderLandingSection,
  type LandingBusinessData,
} from "@/features/landing/section-registry";
import {
  getPublicArticles,
  getPublicBrands,
  getPublicCategories,
  getPublicCompanies,
  getPublicEcatalogues,
  queryPublicProducts,
} from "@/lib/data";
import {
  getPublicPartnerLogos,
  getPublicSiteStats,
  type PublicSiteStats,
} from "@/lib/data/cms-public";
import { getLandingConfig } from "@/lib/data/landing-config";
import { pageMetadata } from "@/lib/seo/metadata";
import { faqPageLd } from "@/lib/seo/structured-data";
import { DEFAULT_OG_IMAGE, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: `${SITE_NAME} — Sàn B2B thực phẩm cho cửa hàng, quán ăn, nhà hàng, khách sạn, đại lý`,
  description: SITE_DESCRIPTION,
  path: "/",
  image: DEFAULT_OG_IMAGE,
});

const TIER1_TYPES = new Set(["h25"]);

const EMPTY_DATA: LandingBusinessData = {
  products: [],
  productTotal: 0,
  brands: [],
  categories: [],
  ecatalogues: [],
  articles: [],
  companies: [],
};

async function LandingDynamicSections({
  config,
  siteStats,
}: {
  config: LandingPageConfig;
  siteStats: PublicSiteStats | null;
}) {
  const [
    productsRes1,
    productsRes2,
    brands,
    categories,
    ecatalogues,
    articles,
    companies,
    partnerLogos,
  ] = await Promise.all([
    queryPublicProducts({ limit: 100, offset: 0 }).catch(() => ({
      items: [],
      total: 0,
    })),
    queryPublicProducts({ limit: 100, offset: 100 }).catch(() => ({
      items: [],
      total: 0,
    })),
    getPublicBrands().catch(() => []),
    getPublicCategories().catch(() => []),
    getPublicEcatalogues().catch(() => []),
    getPublicArticles().catch(() => []),
    getPublicCompanies().catch(() => []),
    getPublicPartnerLogos().catch(() => null),
  ]);

  const productsRes = {
    items: [...productsRes1.items, ...productsRes2.items],
    total: Math.max(productsRes1.total, productsRes1.items.length + productsRes2.items.length),
  };

  const data: LandingBusinessData = {
    products: productsRes.items,
    productTotal: productsRes.total,
    brands,
    categories,
    ecatalogues,
    articles,
    companies,
    siteStats,
    partnerLogos,
  };

  return (
    <LandingPageRenderer
      config={config}
      data={data}
      sectionFilter={(block) => !TIER1_TYPES.has(block.type)}
    />
  );
}

export default async function HomePage() {
  const [config, siteStats] = await Promise.all([
    getLandingConfig(),
    getPublicSiteStats().catch(() => null),
  ]);
  const tier1Data: LandingBusinessData = {
    ...EMPTY_DATA,
    siteStats,
  };
  const tier1Blocks = [...config.sections]
    .filter((s) => s.enabled && TIER1_TYPES.has(s.type))
    .sort((a, b) => a.order - b.order);

  const faqItems = config.sections.flatMap((s) =>
    s.enabled && s.type === "f19"
      ? [...s.content.items]
          .filter((item) => item.enabled)
          .sort((a, b) => a.order - b.order)
          .map((item) => ({ question: item.question, answer: item.answer }))
      : [],
  );

  return (
    <div className="v39-landing-root">
      {tier1Blocks.map((block) => renderLandingSection(block, tier1Data))}

      <SectionErrorBoundary title="Nội dung danh mục và giải pháp FOOD2BIZ">
        <Suspense
          fallback={<LandingSkeleton label="Đang tải danh mục và giải pháp theo mô hình" />}
        >
          <LandingDynamicSections config={config} siteStats={siteStats} />
        </Suspense>
      </SectionErrorBoundary>

      {faqItems.length > 0 && <JsonLd data={faqPageLd(faqItems)} />}
    </div>
  );
}
