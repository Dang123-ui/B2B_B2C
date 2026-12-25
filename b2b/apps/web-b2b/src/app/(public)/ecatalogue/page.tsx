import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getPublicEcatalogues, queryPublicProducts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";

const COVER_BY_SLUG: Record<string, string> = {
  "global-selection": "/images/v39/img/cover-global-selection.webp",
  "ke-vang": "/images/v39/img/cover-ke-vang.webp",
  "hang-quen": "/images/v39/img/cover-hang-quen.webp",
  "nang-niu": "/images/v39/img/cover-nang-niu.webp",
};

export const metadata: Metadata = pageMetadata({
  title: "eCatalogue thực phẩm nhập khẩu theo kênh bán",
  description:
    "eCatalogue theo kênh bán: Global Selection, Hàng Quen, Kệ Vàng, Nâng Niu — danh mục chọn sẵn cho từng loại cửa hàng.",
  path: "/ecatalogue",
});

export default async function EcataloguesPage() {
  const items = await getPublicEcatalogues().catch(() => []);
  const counts = await Promise.all(
    items.map((e) =>
      queryPublicProducts({ ecatalogue: e.slug, limit: 1 }, "belowFold")
        .then((r) => r.total)
        .catch(() => 0),
    ),
  );

  return (
    <>
      <Breadcrumbs items={[{ name: "eCatalogue", path: "/ecatalogue" }]} />
      <h1 className="text-3xl font-bold text-foreground">eCatalogue theo kênh bán</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        {items.length > 0 ? `${items.length} bộ` : "Bộ"} danh mục chọn sẵn theo đúng tệp khách và mô
        hình cửa hàng — xem quy cách thùng, xuất xứ, thương hiệu và thêm nhanh vào danh sách báo
        giá.
      </p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2">
        {items.map((e, idx) => {
          const cover = COVER_BY_SLUG[e.slug];
          const count = counts[idx] ?? 0;
          return (
            <li
              key={e.slug}
              className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:border-primary hover:shadow-md"
            >
              <Link href={`/ecatalogue/${e.slug}`} className="flex h-full flex-col">
                {cover && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0A1F4D]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cover}
                      alt={`Bìa eCatalogue ${e.name}`}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {count > 0 && (
                      <span className="absolute right-3 top-3 rounded-full bg-[#0A1F4D]/85 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
                        {count} mã sản phẩm
                      </span>
                    )}
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    {e.segment_label}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-foreground group-hover:text-primary">
                    {e.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{e.tagline}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary">
                    Mở bộ eCatalogue →
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
