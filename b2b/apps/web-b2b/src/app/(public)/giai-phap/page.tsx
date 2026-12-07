import { getSolutions } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo/metadata";
import { PUBLIC_CACHE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Giải pháp theo mô hình kinh doanh",
  description:
    "Giải pháp nhập hàng và vận hành cho tạp hóa, siêu thị mini, cửa hàng nhập khẩu, mẹ & bé, nhà hàng, café, khách sạn, bếp ăn công nghiệp và đại lý.",
  path: "/giai-phap",
});

export default async function SolutionsPage() {
  const solutions = await getSolutions(PUBLIC_CACHE);
  return (
    <>
      <Breadcrumbs items={[{ name: "Giải pháp", path: "/giai-phap" }]} />
      <h1 className="text-3xl font-bold">Giải pháp theo mô hình kinh doanh</h1>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {solutions.map((s) => (
          <li key={s.segment} className="rounded-lg border bg-card p-4">
            <h2 className="text-lg font-semibold">
              <Link href={`/giai-phap/${s.segment}`} className="hover:underline">
                {s.name}
              </Link>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{s.tagline}</p>
            {s.tool && <p className="mt-2 text-sm">Công cụ: {s.tool.name}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
