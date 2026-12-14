import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  FIXTURE_ARTICLES,
  FIXTURE_BRANDS,
  FIXTURE_CATEGORIES,
  FIXTURE_COMPANIES,
  FIXTURE_ECATALOGUES,
  FIXTURE_PRODUCTS,
  FIXTURE_RECIPES,
  FIXTURE_SOLUTIONS,
} from "@/__fixtures__/b1a";
import { EmptyState } from "@/components/EmptyState";
import { PaginationNav } from "@/components/PaginationNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CatalogFilters } from "@/features/catalog/CatalogFilters";
import { ProductGrid } from "@/features/catalog/ProductCard";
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

vi.mock("next/link", () => ({
  default: ({
    href,
    prefetch,
    children,
    ...rest
  }: {
    href: string;
    prefetch?: boolean;
    children: ReactNode;
    [key: string]: unknown;
  }) =>
    createElement(
      "a",
      { href, "data-prefetch": prefetch === false ? "false" : undefined, ...rest },
      children,
    ),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    priority,
  }: {
    src: string;
    alt: string;
    priority?: boolean;
    [key: string]: unknown;
  }) =>
    createElement("img", {
      src,
      alt,
      "data-priority": priority ? "true" : "false",
    }),
}));

describe("B1a Isolated UI & Prototype Parity Components", () => {
  it("HeroSection render đúng 1 <h1>, ô tìm kiếm, CTA và không có giá hay giỏ hàng", () => {
    const html = renderToStaticMarkup(createElement(HeroSection));
    expect(html.match(/<h1\b/g)?.length).toBe(1);
    expect(html).toContain('role="search"');
    expect(html).toContain('href="/giai-phap"');
    expect(html).toContain('href="/dang-ky"');
    expect(html).not.toMatch(/giá sỉ|giỏ hàng|thanh toán|checkout/i);
  });

  it("BusinessModelPicker render đủ toàn bộ liên kết /giai-phap/* trong SSR HTML cho crawler", () => {
    const html = renderToStaticMarkup(
      createElement(BusinessModelPicker, { solutions: FIXTURE_SOLUTIONS }),
    );
    for (const s of FIXTURE_SOLUTIONS) {
      expect(html).toContain(`href="/giai-phap/${s.segment}"`);
    }
    expect(html).toContain('role="tablist"');
  });

  it("ProductGrid mặc định không preload ảnh dưới fold (prioritizeFirst=0) và tắt prefetch", () => {
    const belowFold = renderToStaticMarkup(createElement(ProductGrid, { items: FIXTURE_PRODUCTS }));
    expect(belowFold).not.toContain('data-priority="true"');
    expect(belowFold).toContain('data-prefetch="false"');

    const aboveFold = renderToStaticMarkup(
      createElement(ProductGrid, { items: FIXTURE_PRODUCTS, prioritizeFirst: 4 }),
    );
    expect(aboveFold).toContain('data-priority="true"');

    const empty = renderToStaticMarkup(
      createElement(ProductGrid, { items: [], resetHref: "/san-pham" }),
    );
    expect(empty).toContain('role="status"');
    expect(empty).toContain('href="/san-pham"');
  });

  it("toàn bộ section Landing & Shell tuân thủ chính sách không giá / không giỏ hàng / không checkout", () => {
    const html = [
      renderToStaticMarkup(createElement(SiteHeader)),
      renderToStaticMarkup(createElement(FeaturedProductsView, { items: FIXTURE_PRODUCTS })),
      renderToStaticMarkup(createElement(BrandStripView, { brands: FIXTURE_BRANDS })),
      renderToStaticMarkup(createElement(CategoryGridView, { categories: FIXTURE_CATEGORIES })),
      renderToStaticMarkup(
        createElement(EcatalogueShowcaseView, { ecatalogues: FIXTURE_ECATALOGUES }),
      ),
      renderToStaticMarkup(
        createElement(KnowledgeHighlightView, {
          recipes: FIXTURE_RECIPES,
          articles: FIXTURE_ARTICLES,
        }),
      ),
      renderToStaticMarkup(createElement(PartnerCalloutView)),
      renderToStaticMarkup(createElement(FaqSectionView)),
      renderToStaticMarkup(createElement(SiteFooter, { companies: FIXTURE_COMPANIES })),
    ].join("\n");

    expect(html).not.toMatch(/giá sỉ|báo giá theo tài khoản|giỏ hàng|checkout/i);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('href="/ecatalogue/global-selection"');
    expect(html).toContain('href="/danh-muc/cotdua"');
  });

  it("CatalogFilters, PaginationNav & EmptyState render đúng thuộc tính A11y", () => {
    const filters = renderToStaticMarkup(
      createElement(CatalogFilters, {
        q: "dua",
        brand: "Aroy-D",
        brands: FIXTURE_BRANDS,
      }),
    );
    expect(filters).toContain('role="search"');
    expect(filters).toContain("Xóa lọc");

    const pager = renderToStaticMarkup(
      createElement(PaginationNav, {
        currentPage: 2,
        totalPages: 4,
        buildHref: (p) => `/san-pham?trang=${p}`,
      }),
    );
    expect(pager).toContain('aria-current="page"');
    expect(pager).toContain('rel="prev"');
    expect(pager).toContain('rel="next"');

    const empty = renderToStaticMarkup(
      createElement(EmptyState, {
        title: "Trống",
        description: "Chưa có dữ liệu",
        actionHref: "/",
        actionLabel: "Về trang chủ",
      }),
    );
    expect(empty).toContain('role="status"');
  });
});
