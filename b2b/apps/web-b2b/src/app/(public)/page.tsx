import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionErrorBoundary, SectionSkeleton } from "@/components/SectionErrorBoundary";
import { BusinessModelPicker } from "@/features/landing/BusinessModelPicker";
import { HeroSection } from "@/features/landing/HeroSection";
import {
  BrandStripView,
  CategoryGridView,
  EcatalogueShowcaseView,
  FaqSectionView,
  FeaturedProductsView,
  KnowledgeHighlightView,
  PartnerCalloutView,
} from "@/features/landing/LandingSections";
import {
  getPublicArticles,
  getPublicBrands,
  getPublicCategories,
  getPublicEcatalogues,
  getPublicRecipes,
  getPublicSolutions,
  queryPublicProducts,
} from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: `${SITE_NAME} — Thực phẩm nhập khẩu chính ngạch cho kinh doanh F&B`,
  description: SITE_DESCRIPTION,
  path: "/",
});

async function SolutionsBand() {
  const solutions = await getPublicSolutions();
  return <BusinessModelPicker solutions={solutions} />;
}

async function FeaturedProductsBand() {
  const page = await queryPublicProducts({ limit: 8 }, "secondary");
  return <FeaturedProductsView items={page.items} />;
}

async function BrandsBand() {
  const brands = await getPublicBrands();
  return <BrandStripView brands={brands} />;
}

async function CategoriesBand() {
  const categories = await getPublicCategories();
  return <CategoryGridView categories={categories} />;
}

async function EcataloguesBand() {
  const ecatalogues = await getPublicEcatalogues();
  return <EcatalogueShowcaseView ecatalogues={ecatalogues} />;
}

async function KnowledgeBand() {
  const [recipes, articles] = await Promise.all([getPublicRecipes(), getPublicArticles()]);
  return <KnowledgeHighlightView recipes={recipes} articles={articles} />;
}

/**
 * Trang chủ áp dụng kiến trúc 3 tầng Streaming SSR (B0 §6.4):
 * - KHÔNG `await Promise.all()` ở top-level làm chặn TTFB & LCP.
 * - Tier 1 (HeroSection + USP bar) flush tức thì với đúng 1 `<h1>`.
 * - Tier 2 & Tier 3 stream độc lập qua `<Suspense>` + `<SectionErrorBoundary>`,
 *   crawler vẫn nhận 100% HTML đầy đủ trong chính response HTTP ban đầu.
 */
export default function HomePage() {
  return (
    <>
      <HeroSection />

      <SectionErrorBoundary title="Giải pháp theo mô hình kinh doanh tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải giải pháp" cards={3} />}>
          <SolutionsBand />
        </Suspense>
      </SectionErrorBoundary>

      <SectionErrorBoundary title="Sản phẩm nhập khẩu tiêu biểu tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải sản phẩm tiêu biểu" cards={4} />}>
          <FeaturedProductsBand />
        </Suspense>
      </SectionErrorBoundary>

      <SectionErrorBoundary title="Danh sách thương hiệu tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải thương hiệu" cards={4} />}>
          <BrandsBand />
        </Suspense>
      </SectionErrorBoundary>

      <SectionErrorBoundary title="Danh mục sản phẩm tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải danh mục" cards={4} />}>
          <CategoriesBand />
        </Suspense>
      </SectionErrorBoundary>

      <SectionErrorBoundary title="eCatalogue theo kênh bán tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải eCatalogue" cards={4} />}>
          <EcataloguesBand />
        </Suspense>
      </SectionErrorBoundary>

      <SectionErrorBoundary title="Công thức & kiến thức tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải công thức và bài viết" cards={2} />}>
          <KnowledgeBand />
        </Suspense>
      </SectionErrorBoundary>

      <PartnerCalloutView />
      <FaqSectionView />
    </>
  );
}
