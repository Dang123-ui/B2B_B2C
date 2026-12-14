import type { Metadata } from "next";
import { Suspense } from "react";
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
import { getLandingConfig } from "@/lib/data/landing-config";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: `${SITE_NAME} — Thực phẩm nhập khẩu chính ngạch cho kinh doanh F&B`,
  description: SITE_DESCRIPTION,
  path: "/",
});

const TIER1_TYPES = new Set(["bn17", "us20"]);

const EMPTY_DATA: LandingBusinessData = {
  products: [],
  productTotal: 0,
  brands: [],
  categories: [],
  ecatalogues: [],
  articles: [],
  companies: [],
};

/**
 * Tier 2/3 Streamed Band: tải song song toàn bộ dữ liệu thực thể thật từ API 0.2.0
 * và render các section CMS còn lại (`pp20s`, `dl20`, `br20`, `c19`, `m19`, `b19`,
 * `for16`, `ch10`, `n19`, `k19s`, `e19`, `cta12`, `pa18`, `f19`) trong 1 PersonaProvider chung.
 */
async function LandingDynamicSections({ config }: { config: LandingPageConfig }) {
  const [productsRes, brands, categories, ecatalogues, articles, companies] = await Promise.all([
    queryPublicProducts({ limit: 40, offset: 0 }).catch(() => ({
      items: [],
      total: 0,
    })),
    getPublicBrands().catch(() => []),
    getPublicCategories().catch(() => []),
    getPublicEcatalogues().catch(() => []),
    getPublicArticles().catch(() => []),
    getPublicCompanies().catch(() => []),
  ]);

  const data: LandingBusinessData = {
    products: productsRes.items,
    productTotal: productsRes.total,
    brands,
    categories,
    ecatalogues,
    articles,
    companies,
  };

  return (
    <LandingPageRenderer
      config={config}
      data={data}
      sectionFilter={(block) => !TIER1_TYPES.has(block.type)}
    />
  );
}

/**
 * Trang chủ B2B — Phục dựng đủ 16/16 section FOOD2BIZ v17 theo kiến trúc CMS-Ready & Streaming SSR:
 * - Tier 1 (`bn17` 6-slide Hero + `us20` USP bar) flush tức thì không bị chặn bởi catalog API (LCP nhanh).
 * - Tier 2/3 stream độc lập qua `<Suspense>` + `<SectionErrorBoundary>` với dữ liệu thật từ API 0.2.0.
 * - Tôn trọng 100% thứ tự & ẩn/hiện section từ `getLandingConfig()`, 0 giá công khai / 0 giỏ hàng.
 */
export default async function HomePage() {
  const config = await getLandingConfig();
  const tier1Blocks = [...config.sections]
    .filter((s) => s.enabled && TIER1_TYPES.has(s.type))
    .sort((a, b) => a.order - b.order);

  return (
    <div className="v17-landing-root">
      {tier1Blocks.map((block) => renderLandingSection(block, EMPTY_DATA))}

      <SectionErrorBoundary title="Nội dung danh mục và giải pháp FUDII">
        <Suspense
          fallback={<LandingSkeleton label="Đang tải danh mục và giải pháp theo mô hình" />}
        >
          <LandingDynamicSections config={config} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
