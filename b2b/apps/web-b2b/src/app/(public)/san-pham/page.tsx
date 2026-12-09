import { getCategories, searchProducts } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { pageMetadata } from "@/lib/seo/metadata";
import { productListLd } from "@/lib/seo/structured-data";
import { PUBLIC_CACHE } from "@/lib/site";
import { AgentTools } from "@/lib/webmcp/AgentTools";

const PAGE_SIZE = 24;

type Search = Promise<{ q?: string; trang?: string }>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Search;
}): Promise<Metadata> {
  const { q, trang } = await searchParams;
  const page = Math.max(1, Number(trang) || 1);
  return pageMetadata({
    title: `Sản phẩm thực phẩm nhập khẩu giá sỉ${page > 1 ? ` — trang ${page}` : ""}`,
    description:
      "Danh mục thực phẩm nhập khẩu chính ngạch: đồ hộp, dầu ô liu, nước cốt dừa, xốt, mì Ý, nước ép, nguyên liệu pha chế — quy cách thùng, xuất xứ, hạn dùng.",
    // Phân trang: mỗi trang tự canonical (theo hướng dẫn Google, không gộp về trang 1) để crawler
    // đi hết danh sách. Kết quả tìm kiếm nội bộ (?q=) thì không index.
    path: page > 1 ? `/san-pham?trang=${page}` : "/san-pham",
    noindex: Boolean(q),
  });
}

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const { q, trang } = await searchParams;
  const page = Math.max(1, Number(trang) || 1);
  const [result, categories] = await Promise.all([
    searchProducts({ q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }, PUBLIC_CACHE),
    getCategories(PUBLIC_CACHE),
  ]);
  const pages = Math.ceil(result.total / PAGE_SIZE);
  const link = (p: number) =>
    `/san-pham?${new URLSearchParams({ ...(q ? { q } : {}), trang: String(p) })}`;
  return (
    <>
      <Breadcrumbs items={[{ name: "Sản phẩm", path: "/san-pham" }]} />
      <h1 className="text-3xl font-bold">Sản phẩm</h1>
      <form action="/san-pham" role="search" className="my-4 flex max-w-xl gap-2">
        <label htmlFor="q" className="sr-only">
          Tìm sản phẩm
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Tìm theo tên, thương hiệu… (vd. nuoc cot dua)"
          className="flex-1 rounded-md border bg-card px-3 py-2"
        />
        <button className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground">
          Tìm
        </button>
      </form>
      <nav aria-label="Danh mục" className="mb-6 flex flex-wrap gap-2 text-sm">
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/danh-muc/${c.slug}`}
            className="rounded-full border px-3 py-1 hover:border-primary"
          >
            {c.name}
          </Link>
        ))}
      </nav>
      <p className="mb-4 text-sm text-muted-foreground">
        {q ? `${result.total} kết quả cho “${q}”` : `${result.total} sản phẩm`} · Xem quy cách và
        nguồn gốc; đặt hàng trên website bán hàng của đơn vị phân phối khi có liên kết.
      </p>
      <h2 className="sr-only">Danh sách sản phẩm</h2>
      <ProductGrid items={result.items} />
      {pages > 1 && (
        <nav aria-label="Phân trang" className="mt-6 flex gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={link(p)}
              aria-current={p === page ? "page" : undefined}
              className="rounded border px-3 py-1 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
      <JsonLd data={productListLd("Sản phẩm", result.items)} />
      <AgentTools names={["get_product_details", "compare_products", "get_purchase_link"]} />
    </>
  );
}
