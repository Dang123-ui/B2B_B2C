import { getEcatalogues } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo/metadata";
import { PUBLIC_CACHE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "eCatalogue thực phẩm nhập khẩu theo kênh bán",
  description:
    "eCatalogue theo kênh bán: Global Selection, Hàng Quen, Kệ Vàng, Nâng Niu — danh mục chọn sẵn cho từng loại cửa hàng.",
  path: "/ecatalogue",
});

export default async function EcataloguesPage() {
  const items = await getEcatalogues(PUBLIC_CACHE);
  return (
    <>
      <Breadcrumbs items={[{ name: "eCatalogue", path: "/ecatalogue" }]} />
      <h1 className="text-3xl font-bold">eCatalogue theo kênh bán</h1>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {items.map((e) => (
          <li key={e.slug} className="rounded-lg border bg-card p-4">
            <h2 className="text-lg font-semibold">
              <Link href={`/ecatalogue/${e.slug}`} className="hover:underline">
                {e.name}
              </Link>
            </h2>
            <p className="text-sm text-muted-foreground">{e.segment_label}</p>
            <p className="mt-2">{e.tagline}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
