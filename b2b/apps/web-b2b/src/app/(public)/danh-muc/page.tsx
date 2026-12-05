import { getCategories } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo/metadata";
import { PUBLIC_CACHE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Danh mục thực phẩm nhập khẩu",
  description:
    "13 danh mục thực phẩm nhập khẩu cho nhà hàng, café, khách sạn, siêu thị mini: thịt hộp, hải sản hộp, dầu ô liu, nước cốt dừa, xốt, mì Ý, nước ép, nguyên liệu pha chế.",
  path: "/danh-muc",
});

export default async function CategoriesPage() {
  const categories = await getCategories(PUBLIC_CACHE);
  const groups = [...new Set(categories.map((c) => c.group_name ?? "Khác"))];
  return (
    <>
      <Breadcrumbs items={[{ name: "Danh mục", path: "/danh-muc" }]} />
      <h1 className="text-3xl font-bold">Danh mục sản phẩm</h1>
      {groups.map((g) => (
        <section key={g} className="mt-8">
          <h2 className="text-xl font-bold">{g}</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {categories
              .filter((c) => (c.group_name ?? "Khác") === g)
              .map((c) => (
                <li key={c.slug} className="rounded-lg border bg-card p-4">
                  <h3 className="font-semibold">
                    <Link href={`/danh-muc/${c.slug}`} className="hover:underline">
                      {c.name}
                    </Link>{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      ({c.product_count})
                    </span>
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}
