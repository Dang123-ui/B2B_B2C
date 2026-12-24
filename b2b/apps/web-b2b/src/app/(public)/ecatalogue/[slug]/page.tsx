import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PaginationNav } from "@/components/PaginationNav";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { getPublicEcatalogue, queryPublicProducts, resolveOrNotFound } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { productListLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

const PAGE_SIZE = 24;

const V39_FLIPBOOK_SLUGS = new Set(["global-selection", "hang-quen", "ke-vang", "nang-niu"]);

const ECAT_TABS = [
  { slug: "global-selection", label: "Global Selection · Nhập khẩu" },
  { slug: "ke-vang", label: "Kệ Vàng · Mini Mart" },
  { slug: "hang-quen", label: "Hàng Quen · Tạp hóa" },
  { slug: "nang-niu", label: "Nâng Niu · Mẹ thông thái" },
] as const;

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
  const hasFlipbook = V39_FLIPBOOK_SLUGS.has(e.slug);

  return (
    <div className="v39-full-bleed">
      {hasFlipbook && (
        <section
          aria-label={`Trình xem lật trang eCatalogue ${e.name}`}
          className="relative w-full bg-[#091d17] pt-[72px]"
        >
          {/* Thanh chuyển nhanh 4 cuốn eCatalogue + mở toàn màn hình */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#081640] px-4 py-2 text-xs text-white/90">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href="/ecatalogue"
                className="mr-1 inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 font-semibold text-white/85 transition hover:border-white/50 hover:text-white"
              >
                ← Tất cả 4 cuốn
              </Link>
              {ECAT_TABS.map((tab) => {
                const active = tab.slug === e.slug;
                return (
                  <Link
                    key={tab.slug}
                    href={`/ecatalogue/${tab.slug}`}
                    className={`rounded-full px-3 py-1 font-semibold transition ${
                      active
                        ? "bg-[#F7A800] text-[#0E1A33]"
                        : "bg-white/10 text-white/85 hover:bg-white/20 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <a
                href="#danh-sach-san-pham"
                className="rounded-full border border-white/20 px-3 py-1 font-semibold text-white/85 transition hover:border-white/50 hover:text-white"
              >
                Xem lưới {products.total} mã ↓
              </a>
              <a
                href={`/v39-ecat/${e.slug}.html`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#1452F0] px-3 py-1 font-semibold text-white transition hover:bg-[#0A35A6]"
              >
                Mở toàn màn hình ↗
              </a>
            </div>
          </div>

          <iframe
            src={`/v39-ecat/${e.slug}.html`}
            title={`eCatalogue ${e.name} — ${e.segment_label ?? "FOOD2BIZ"}`}
            className="block h-[calc(100vh-116px)] min-h-[640px] w-full border-0"
            allow="autoplay; fullscreen"
          />
        </section>
      )}

      <div
        id="danh-sach-san-pham"
        className={`mx-auto max-w-6xl px-4 ${hasFlipbook ? "py-10" : "pb-8 pt-[96px]"}`}
      >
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
      </div>
    </div>
  );
}
