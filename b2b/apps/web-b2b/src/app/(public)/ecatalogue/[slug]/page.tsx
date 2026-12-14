import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PaginationNav } from "@/components/PaginationNav";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { getPublicEcatalogue, queryPublicProducts, resolveOrNotFound } from "@/lib/data";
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
  const e = await resolveOrNotFound(getPublicEcatalogue(slug));
  const page = Math.max(1, Number(trang) || 1);
  return pageMetadata({
    title: `eCatalogue ${e.name}${e.segment_label ? ` — ${e.segment_label}` : ""}${page > 1 ? ` (trang ${page})` : ""}`,
    description: e.tagline ?? `Danh mục ${e.name}.`,
    path: page > 1 ? `/ecatalogue/${e.slug}?trang=${page}` : `/ecatalogue/${e.slug}`,
  });
}

export default async function EcataloguePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ slug }, { trang }] = await Promise.all([params, searchParams]);
  const page = Math.max(1, Number(trang) || 1);
  // Tier 0: giải quyết eCatalogue trước để bảo đảm HTTP 404 thật cho slug sai.
  const e = await resolveOrNotFound(getPublicEcatalogue(slug));
  const products = await queryPublicProducts(
    { ecatalogue: e.slug, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
    "secondary",
  );
  const totalPages = Math.ceil(products.total / PAGE_SIZE);
  const buildHref = (p: number) =>
    p > 1 ? `/ecatalogue/${e.slug}?trang=${p}` : `/ecatalogue/${e.slug}`;

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "eCatalogue", path: "/ecatalogue" },
          { name: e.name, path: `/ecatalogue/${e.slug}` },
        ]}
      />
      <h1 className="text-3xl font-bold text-foreground">{e.name}</h1>
      <p className="text-muted-foreground">{e.segment_label}</p>
      <p className="mt-2 max-w-3xl text-lg text-foreground">{e.tagline}</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">Dành cho</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {e.audience.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">Vì sao chọn</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {e.benefits.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
      </div>
      <h2 className="mb-4 mt-8 text-2xl font-bold text-foreground">
        {products.total} sản phẩm trong {e.name}
      </h2>
      <ProductGrid items={products.items} prioritizeFirst={4} resetHref="/san-pham" />
      <PaginationNav currentPage={page} totalPages={totalPages} buildHref={buildHref} />
      <JsonLd data={productListLd(e.name, products.items)} />
      <AgentTools names={["get_product_details", "compare_products", "get_purchase_link"]} />
    </>
  );
}
