import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PaginationNav } from "@/components/PaginationNav";
import { CatalogFilters } from "@/features/catalog/CatalogFilters";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { getPublicBrands, getPublicCategories, queryPublicProducts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { productListLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

const PAGE_SIZE = 24;

type Search = Promise<{ q?: string; brand?: string; origin?: string; trang?: string }>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Search;
}): Promise<Metadata> {
  const { q, brand, origin, trang } = await searchParams;
  const page = Math.max(1, Number(trang) || 1);
  const hasFilter = Boolean(q || brand || origin);
  return pageMetadata({
    title: `Sản phẩm thực phẩm nhập khẩu chính ngạch${page > 1 ? ` — trang ${page}` : ""}`,
    description:
      "Danh mục thực phẩm nhập khẩu chính ngạch: đồ hộp, dầu ô liu, nước cốt dừa, xốt, mì Ý, nước ép, nguyên liệu pha chế — quy cách thùng, xuất xứ, hạn dùng.",
    // Phân trang sạch tự canonical; mọi tổ hợp tìm kiếm/lọc (?q=, ?brand=, ?origin=) đặt noindex + canonical sạch.
    path: !hasFilter && page > 1 ? `/san-pham?trang=${page}` : "/san-pham",
    noindex: hasFilter,
  });
}

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const { q, brand, origin, trang } = await searchParams;
  const page = Math.max(1, Number(trang) || 1);
  const [result, categories, brands] = await Promise.all([
    queryPublicProducts(
      { q, brand, origin, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
      "critical",
    ).catch(() => ({ items: [], total: 0 })),
    getPublicCategories().catch(() => []),
    getPublicBrands().catch(() => []),
  ]);
  const pages = Math.ceil(result.total / PAGE_SIZE);
  const buildHref = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (brand) sp.set("brand", brand);
    if (origin) sp.set("origin", origin);
    if (p > 1) sp.set("trang", String(p));
    const qs = sp.toString();
    return qs ? `/san-pham?${qs}` : "/san-pham";
  };

  const activeFilters = [
    q && `từ khóa “${q}”`,
    brand && `thương hiệu “${brand}”`,
    origin && `xuất xứ “${origin}”`,
  ].filter(Boolean);

  return (
    <>
      <Breadcrumbs items={[{ name: "Sản phẩm", path: "/san-pham" }]} />
      <h1 className="text-3xl font-bold text-foreground">Sản phẩm thực phẩm nhập khẩu</h1>
      <CatalogFilters q={q} brand={brand} origin={origin} brands={brands} />
      <nav aria-label="Danh mục" className="mb-6 flex flex-wrap gap-2 text-sm">
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/danh-muc/${c.slug}`}
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3.5 py-1.5 font-medium text-foreground hover:border-primary hover:text-primary"
          >
            {c.name}
          </Link>
        ))}
      </nav>
      <p className="mb-4 text-sm text-muted-foreground">
        {activeFilters.length > 0
          ? `${result.total} kết quả cho ${activeFilters.join(", ")}`
          : `${result.total} sản phẩm`}{" "}
        · Xem quy cách và nguồn gốc; đặt mua trên website bán hàng chính thức của đơn vị phân phối
        khi có liên kết.
      </p>
      <h2 className="sr-only">Danh sách sản phẩm</h2>
      <ProductGrid
        items={result.items}
        prioritizeFirst={4}
        resetHref={activeFilters.length > 0 ? "/san-pham" : undefined}
      />
      <PaginationNav currentPage={page} totalPages={pages} buildHref={buildHref} />
      <JsonLd data={productListLd("Sản phẩm", result.items)} />
      <AgentTools names={["get_product_details", "compare_products", "get_purchase_link"]} />
    </>
  );
}
