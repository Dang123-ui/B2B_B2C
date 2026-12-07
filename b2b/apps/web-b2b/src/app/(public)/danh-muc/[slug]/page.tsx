import { getCategory, searchProducts } from "@fudii/api-client";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { orNotFound } from "@/lib/api";
import { pageMetadata } from "@/lib/seo/metadata";
import { productListLd } from "@/lib/seo/structured-data";
import { PUBLIC_CACHE } from "@/lib/site";
import { AgentTools } from "@/lib/webmcp/AgentTools";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const c = await orNotFound(getCategory((await params).slug, PUBLIC_CACHE));
  return pageMetadata({
    title: `${c.name} nhập khẩu giá sỉ`,
    description: c.description ?? `${c.name}: ${c.product_count} sản phẩm nhập khẩu chính ngạch.`,
    path: `/danh-muc/${c.slug}`,
    seo: c.seo,
  });
}

export default async function CategoryPage({ params }: { params: Params }) {
  const c = await orNotFound(getCategory((await params).slug, PUBLIC_CACHE));
  const products = await searchProducts({ category: c.slug, limit: 100 }, PUBLIC_CACHE);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Danh mục", path: "/danh-muc" },
          { name: c.name, path: `/danh-muc/${c.slug}` },
        ]}
      />
      <h1 className="text-3xl font-bold">{c.name}</h1>
      <p className="mt-2 max-w-3xl text-muted-foreground">{c.description}</p>
      {c.uses.length > 0 && (
        <p className="mt-2 text-sm">
          <span className="font-semibold">Phù hợp cho:</span> {c.uses.join(" · ")}
        </p>
      )}
      <div className="mt-6">
        <h2 className="sr-only">Danh sách sản phẩm</h2>
        <ProductGrid items={products.items} />
      </div>
      <JsonLd data={productListLd(c.name, products.items)} />
      <AgentTools names={["get_product_details", "compare_products", "get_purchase_link"]} />
    </>
  );
}
