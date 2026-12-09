import { getEcatalogue, searchProducts } from "@fudii/api-client";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { orNotFound } from "@/lib/api";
import { pageMetadata } from "@/lib/seo/metadata";
import { productListLd } from "@/lib/seo/structured-data";
import { PUBLIC_CACHE } from "@/lib/site";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const e = await orNotFound(getEcatalogue((await params).slug, PUBLIC_CACHE));
  return pageMetadata({
    title: `eCatalogue ${e.name} — ${e.segment_label ?? ""}`,
    description: e.tagline ?? `Danh mục ${e.name}.`,
    path: `/ecatalogue/${e.slug}`,
  });
}

export default async function EcataloguePage({ params }: { params: Params }) {
  const e = await orNotFound(getEcatalogue((await params).slug, PUBLIC_CACHE));
  const products = await searchProducts({ ecatalogue: e.slug, limit: 100 }, PUBLIC_CACHE);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "eCatalogue", path: "/ecatalogue" },
          { name: e.name, path: `/ecatalogue/${e.slug}` },
        ]}
      />
      <h1 className="text-3xl font-bold">{e.name}</h1>
      <p className="text-muted-foreground">{e.segment_label}</p>
      <p className="mt-2 max-w-3xl text-lg">{e.tagline}</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="font-semibold">Dành cho</h2>
          <ul className="mt-2 list-disc pl-5">
            {e.audience.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-semibold">Vì sao chọn</h2>
          <ul className="mt-2 list-disc pl-5">
            {e.benefits.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
      </div>
      <h2 className="mb-4 mt-8 text-2xl font-bold">
        {products.total} sản phẩm trong {e.name}
      </h2>
      <ProductGrid items={products.items} />
      <JsonLd data={productListLd(e.name, products.items)} />
    </>
  );
}
