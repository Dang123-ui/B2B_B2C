import { getRecipes, getSolution } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { orNotFound } from "@/lib/api";
import { pageMetadata } from "@/lib/seo/metadata";
import { PUBLIC_CACHE } from "@/lib/site";
import { AgentTools } from "@/lib/webmcp/AgentTools";

type Params = Promise<{ segment: string }>;

// Công thức trong dữ liệu gắn loại hình bằng tên ngắn ("Nhà hàng", "Café"…).
const RECIPE_SEGMENT: Record<string, string> = {
  "nha-hang": "Nhà hàng",
  "khach-san": "Khách sạn",
  cafe: "Café",
  "bep-an": "Bếp ăn",
}; // fmt: skip

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const s = await orNotFound(getSolution((await params).segment, PUBLIC_CACHE));
  return pageMetadata({
    title: `Giải pháp cho ${s.name}`,
    description: `${s.tagline ?? ""} ${s.challenges.map((c) => c.title).join(", ")}.`,
    path: `/giai-phap/${s.segment}`,
    image: s.image_url,
    seo: s.seo,
  });
}

export default async function SolutionPage({ params }: { params: Params }) {
  const s = await orNotFound(getSolution((await params).segment, PUBLIC_CACHE));
  const label = RECIPE_SEGMENT[s.segment];
  const recipes = label
    ? (await getRecipes({}, PUBLIC_CACHE)).filter((r) => r.segments.includes(label))
    : [];
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Giải pháp", path: "/giai-phap" },
          { name: s.name, path: `/giai-phap/${s.segment}` },
        ]}
      />
      <h1 className="text-3xl font-bold">Giải pháp cho {s.name}</h1>
      <p className="mt-2 max-w-3xl text-lg text-muted-foreground">{s.tagline}</p>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">Vấn đề thường gặp và cách giải quyết</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Vấn đề và giải pháp cho {s.name}</caption>
            <thead>
              <tr className="border-b">
                <th scope="col" className="py-2 pr-4">
                  Vấn đề
                </th>
                <th scope="col" className="py-2 pr-4">
                  Bối cảnh
                </th>
                <th scope="col" className="py-2">
                  Cách {`hỗ trợ`}
                </th>
              </tr>
            </thead>
            <tbody>
              {s.challenges.map((c) => (
                <tr key={c.title} className="border-b align-top">
                  <th scope="row" className="py-2 pr-4 font-semibold">
                    {c.title}
                  </th>
                  <td className="py-2 pr-4 text-muted-foreground">{c.context}</td>
                  <td className="py-2">{c.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {s.tool && (
        <section className="mt-8 rounded-lg border bg-card p-4">
          <h2 className="text-xl font-bold">{s.tool.name}</h2>
          <p className="text-muted-foreground">{s.tool.description}</p>
          <p className="mt-2 text-sm">
            Công cụ dùng trong tài khoản doanh nghiệp.{" "}
            <Link href="/dang-ky" className="font-semibold text-primary">
              Đăng ký
            </Link>
          </p>
        </section>
      )}

      {recipes.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold">Công thức gợi ý cho {s.name}</h2>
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
      <AgentTools
        names={s.segment === "cafe" ? ["calculate_drink_cost", "get_recipe"] : ["get_recipe"]}
      />
    </>
  );
}
