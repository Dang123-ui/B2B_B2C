import { getRecipes } from "@fudii/api-client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo/metadata";
import { PUBLIC_CACHE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Công thức món ăn, đồ uống chuẩn định lượng",
  description:
    "Công thức chuẩn định lượng 10 suất cho nhà hàng, café, khách sạn, bếp ăn — nguyên liệu gắn sản phẩm nhập khẩu, có công cụ tính giá vốn.",
  path: "/cong-thuc",
});

export default async function RecipesPage() {
  const recipes = await getRecipes({}, PUBLIC_CACHE);
  return (
    <>
      <Breadcrumbs items={[{ name: "Công thức", path: "/cong-thuc" }]} />
      <h1 className="text-3xl font-bold">Công thức chuẩn định lượng</h1>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.map((r, i) => (
          <li key={r.slug} className="relative overflow-hidden rounded-lg border bg-card">
            {r.image_url && (
              <div className="relative aspect-[3/2]">
                <Image
                  src={r.image_url}
                  alt={r.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover"
                  priority={i < 3}
                />
              </div>
            )}
            <div className="p-3">
              <h2 className="font-semibold">
                <Link
                  href={`/cong-thuc/${r.slug}`}
                  className="after:absolute after:inset-0 hover:underline"
                >
                  {r.title}
                </Link>
              </h2>
              <p className="text-sm text-muted-foreground">
                {[r.dish_type, `${r.servings} suất`, r.time_minutes && `${r.time_minutes} phút`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
