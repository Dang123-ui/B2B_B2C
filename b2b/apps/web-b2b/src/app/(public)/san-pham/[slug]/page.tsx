import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { SectionErrorBoundary, SectionSkeleton } from "@/components/SectionErrorBoundary";
import { ProductGrid } from "@/features/catalog/ProductCard";
import {
  getPublicProduct,
  getPublicRecipes,
  queryPublicProducts,
  resolveOrNotFound,
} from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { productLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await resolveOrNotFound(getPublicProduct((await params).slug));
  return pageMetadata({
    title: `${p.name} — ${p.pack_size ?? p.brand}`,
    description: p.description,
    path: `/san-pham/${p.slug}`,
    image: p.image,
    seo: p.seo,
  });
}

async function RelatedRecipesSection({ productSlug }: { productSlug: string }) {
  const recipes = await getPublicRecipes(productSlug);
  if (!recipes.length) return null;
  return (
    <section className="mt-10" aria-labelledby="cong-thuc-lien-quan">
      <h2 id="cong-thuc-lien-quan" className="text-2xl font-bold text-foreground">
        Công thức dùng sản phẩm này
      </h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5">
        {recipes.map((r) => (
          <li key={r.slug}>
            <Link
              href={`/cong-thuc/${r.slug}`}
              className="font-medium text-primary hover:underline"
            >
              {r.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function RelatedProductsSection({
  categorySlug,
  categoryName,
  currentSlug,
}: {
  categorySlug: string;
  categoryName: string;
  currentSlug: string;
}) {
  const related = await queryPublicProducts({ category: categorySlug, limit: 9 }, "belowFold");
  const items = related.items.filter((x) => x.slug !== currentSlug).slice(0, 8);
  if (!items.length) return null;
  return (
    <section className="mt-10" aria-labelledby="san-pham-cung-danh-muc">
      <h2 id="san-pham-cung-danh-muc" className="mb-4 text-2xl font-bold text-foreground">
        Cùng danh mục {categoryName}
      </h2>
      <ProductGrid items={items} prioritizeFirst={0} />
    </section>
  );
}

export default async function ProductPage({ params }: { params: Params }) {
  // Tier 0: giải quyết thực thể chính trước mọi streaming boundary (HTTP 404 thật, dedup React.cache).
  const p = await resolveOrNotFound(getPublicProduct((await params).slug));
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
        <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-card">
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
              Chưa có ảnh sản phẩm
            </span>
          )}
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">{p.brand}</p>
          <h1 className="mt-1 text-3xl font-bold text-foreground">{p.name}</h1>
          <p className="mt-2 leading-relaxed text-muted-foreground">{p.description}</p>
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium text-foreground">{v}</dd>
                </div>
              ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {p.purchase_url ? (
              <a
                href={p.purchase_url}
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-navy"
              >
                Mua trên website {new URL(p.purchase_url).host}
              </a>
            ) : (
              <Link
                href="/lien-he"
                className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-navy"
              >
                Liên hệ đơn vị phân phối
              </Link>
            )}
            <Link
              href="/dang-nhap"
              className="inline-flex min-h-11 items-center rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary"
            >
              Vào tài khoản doanh nghiệp
            </Link>
          </div>
        </div>
      </article>

      <SectionErrorBoundary title="Công thức liên quan tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải công thức liên quan" cards={2} />}>
          <RelatedRecipesSection productSlug={p.slug} />
        </Suspense>
      </SectionErrorBoundary>

      <SectionErrorBoundary title="Sản phẩm cùng danh mục tạm thời gián đoạn">
        <Suspense fallback={<SectionSkeleton title="Đang tải sản phẩm cùng danh mục" cards={4} />}>
          <RelatedProductsSection
            categorySlug={p.category_slug}
            categoryName={p.category_name}
            currentSlug={p.slug}
          />
        </Suspense>
      </SectionErrorBoundary>

      <JsonLd data={productLd(p)} />
      <AgentTools names={["get_product_details", "compare_products", "get_purchase_link"]} />
    </>
  );
}
