import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PaginationNav } from "@/components/PaginationNav";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { getPublicCategory, queryPublicProducts, resolveOrNotFound } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { productListLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

const PAGE_SIZE = 24;

type Params = Promise<{ slug: string }>;
type Search = Promise<{ trang?: string }>;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}): Promise<Metadata> {
  const [{ slug }, { trang }] = await Promise.all([params, searchParams]);
  const c = await resolveOrNotFound(getPublicCategory(slug));
  const page = Math.max(1, Number(trang) || 1);
  return pageMetadata({
    title: `${c.name} nhập khẩu chính ngạch${page > 1 ? ` — trang ${page}` : ""}`,
    description: c.description ?? `${c.name}: ${c.product_count} sản phẩm nhập khẩu chính ngạch.`,
    path: page > 1 ? `/danh-muc/${c.slug}?trang=${page}` : `/danh-muc/${c.slug}`,
    seo: c.seo,
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ slug }, { trang }] = await Promise.all([params, searchParams]);
  const page = Math.max(1, Number(trang) || 1);
  // Tier 0: giải quyết danh mục trước để bảo đảm HTTP 404 thật cho slug sai.
  const c = await resolveOrNotFound(getPublicCategory(slug));
  const products = await queryPublicProducts(
    { category: c.slug, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
    "secondary",
  );
  const totalPages = Math.ceil(products.total / PAGE_SIZE);
  const buildHref = (p: number) =>
    p > 1 ? `/danh-muc/${c.slug}?trang=${p}` : `/danh-muc/${c.slug}`;

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Danh mục", path: "/danh-muc" },
          { name: c.name, path: `/danh-muc/${c.slug}` },
        ]}
      />
      <h1 className="text-3xl font-bold text-foreground">{c.name}</h1>
      <p className="mt-2 max-w-3xl text-muted-foreground">{c.description}</p>
      {c.uses.length > 0 && (
        <p className="mt-2 text-sm text-foreground">
          <span className="font-semibold">Phù hợp cho:</span> {c.uses.join(" · ")}
        </p>
      )}
      <div className="mt-6">
        <h2 className="sr-only">Danh sách sản phẩm</h2>
        <ProductGrid items={products.items} prioritizeFirst={4} resetHref="/san-pham" />
      </div>
      <PaginationNav currentPage={page} totalPages={totalPages} buildHref={buildHref} />
      <JsonLd data={productListLd(c.name, products.items)} />
      <AgentTools names={["get_product_details", "compare_products", "get_purchase_link"]} />
    </>
  );
}
