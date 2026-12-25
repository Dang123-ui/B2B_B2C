import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PaginationNav } from "@/components/PaginationNav";
import { ProductGrid } from "@/features/catalog/ProductCard";
import { FlipbookEngine } from "@/features/ecatalogue/FlipbookEngine";
import {
  getPublicEcatalogue,
  getPublicEcatalogues,
  queryPublicProducts,
  resolveOrNotFound,
} from "@/lib/data";
import { getPublicEcatalogueManifest } from "@/lib/data/cms-public";
import { pageMetadata } from "@/lib/seo/metadata";
import { productListLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

const PAGE_SIZE = 24;

const V39_PRESERVED_FLIPBOOK_SLUGS = new Set([
  "global-selection",
  "hang-quen",
  "ke-vang",
  "nang-niu",
]);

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
  const [e, manifest] = await Promise.all([
    resolveOrNotFound(getPublicEcatalogue(slug)),
    getPublicEcatalogueManifest(slug),
  ]);
  const page = Math.max(1, Number(trang) || 1);
  return pageMetadata({
    title: `eCatalogue ${e.name}${e.segment_label ? ` — ${e.segment_label}` : ""}${page > 1 ? ` (trang ${page})` : ""}`,
    description: e.tagline ?? `Danh mục ${e.name}.`,
    path: page > 1 ? `/ecatalogue/${e.slug}?trang=${page}` : `/ecatalogue/${e.slug}`,
    image: manifest?.thumbnailUrl,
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
  const [products, allEcatalogues, manifest] = await Promise.all([
    queryPublicProducts(
      { ecatalogue: e.slug, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
      "secondary",
    ),
    getPublicEcatalogues().catch(() => []),
    getPublicEcatalogueManifest(e.slug),
  ]);
  const totalPages = Math.ceil(products.total / PAGE_SIZE);
  const buildHref = (p: number) =>
    p > 1 ? `/ecatalogue/${e.slug}?trang=${p}` : `/ecatalogue/${e.slug}`;

  const legacyFlipbookUrl = V39_PRESERVED_FLIPBOOK_SLUGS.has(e.slug)
    ? `/v39-ecat/${e.slug}.html`
    : null;
  const hasFlipbook = Boolean(
    (manifest && (manifest.pages.length > 0 || manifest.pdfUrl)) || legacyFlipbookUrl,
  );
  const fullscreenHref = manifest?.pdfUrl || legacyFlipbookUrl;

  return (
    <div className="v39-full-bleed">
      {hasFlipbook && (
        <section
          aria-label={`Trình xem lật trang eCatalogue ${e.name}`}
          className="relative w-full bg-[#091d17] pt-[72px]"
        >
          {/* Thanh chuyển nhanh động giữa toàn bộ eCatalogue đang xuất bản (không hardcode số lượng) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#081640] px-4 py-2 text-xs text-white/90">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href="/ecatalogue"
                className="mr-1 inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 font-semibold text-white/85 transition hover:border-white/50 hover:text-white"
              >
                ← Tất cả eCatalogue ({allEcatalogues.length || 1})
              </Link>
              {allEcatalogues.map((tab) => {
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
                    {tab.name}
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
              {fullscreenHref && (
                <a
                  href={fullscreenHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#1452F0] px-3 py-1 font-semibold text-white transition hover:bg-[#0A35A6]"
                >
                  Mở toàn màn hình ↗
                </a>
              )}
            </div>
          </div>

          <FlipbookEngine
            slug={e.slug}
            title={e.name}
            subtitle={e.segment_label}
            manifest={manifest}
            legacyFlipbookUrl={legacyFlipbookUrl}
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
