import { getProduct, getRecipes, searchProducts } from "@fudii/api-client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { orNotFound } from "@/lib/api";
import { pageMetadata } from "@/lib/seo/metadata";
import { productLd } from "@/lib/seo/structured-data";
import { PUBLIC_CACHE } from "@/lib/site";
import { AgentTools } from "@/lib/webmcp/AgentTools";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await orNotFound(getProduct((await params).slug, PUBLIC_CACHE));
  return pageMetadata({
    title: `${p.name} — ${p.pack_size ?? p.brand}`,
    description: p.description,
    path: `/san-pham/${p.slug}`,
    image: p.image,
    seo: p.seo,
  });
}

export default async function ProductPage({ params }: { params: Params }) {
  const p = await orNotFound(getProduct((await params).slug, PUBLIC_CACHE));
  const [recipes, related] = await Promise.all([
    getRecipes({ product: p.slug }, PUBLIC_CACHE),
    searchProducts({ category: p.category_slug, limit: 9 }, PUBLIC_CACHE),
  ]);
  const facts: [string, string | null][] = [
    ["Thương hiệu", p.brand],
    ["Quy cách", p.pack_size],
    ["Đơn vị bán", p.unit],
    ["Xuất xứ", p.origin],
    ["Hạn dùng", p.shelf_life],
    ["Mã vạch (GTIN)", p.gtin],
    ["Đơn vị phân phối", p.company.full_name],
  ];
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Sản phẩm", path: "/san-pham" },
          { name: p.category_name, path: `/danh-muc/${p.category_slug}` },
          { name: p.name, path: `/san-pham/${p.slug}` },
        ]}
      />
      <article className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="relative aspect-square overflow-hidden rounded-lg border bg-card">
          {p.image ? (
            <Image
              src={p.image}
              alt={p.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 40vw"
              className="object-contain p-6"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-muted-foreground">
              Chưa có ảnh
            </span>
          )}
        </div>
        <div>
          <h1 className="text-3xl font-bold">{p.name}</h1>
          <p className="mt-2 text-muted-foreground">{p.description}</p>
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {p.purchase_url ? (
              <a
                href={p.purchase_url}
                rel="noopener"
                className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground"
              >
                Mua trên website {new URL(p.purchase_url).host}
              </a>
            ) : (
              <Link
                href="/lien-he"
                className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground"
              >
                Liên hệ đặt hàng
              </Link>
            )}
            <Link href="/dang-nhap" className="rounded-md border px-4 py-2 font-semibold">
              Vào tài khoản doanh nghiệp
            </Link>
          </div>
        </div>
      </article>

      {recipes.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">Công thức dùng sản phẩm này</h2>
          <ul className="mt-3 list-disc pl-5">
            {recipes.map((r) => (
              <li key={r.slug}>
                <Link href={`/cong-thuc/${r.slug}`} className="hover:underline">
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-bold">Cùng danh mục {p.category_name}</h2>
        <ProductGrid items={related.items.filter((x) => x.slug !== p.slug).slice(0, 8)} />
      </section>
      <JsonLd data={productLd(p)} />
      <AgentTools names={["get_product_details", "compare_products", "get_purchase_link"]} />
    </>
  );
}
