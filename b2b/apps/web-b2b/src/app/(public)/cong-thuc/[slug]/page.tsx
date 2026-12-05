import { getRecipe } from "@fudii/api-client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { FoodCostCalculator } from "@/features/knowledge/FoodCostCalculator";
import { orNotFound } from "@/lib/api";
import { pageMetadata } from "@/lib/seo/metadata";
import { recipeLd } from "@/lib/seo/structured-data";
import { PUBLIC_CACHE } from "@/lib/site";
import { AgentTools } from "@/lib/webmcp/AgentTools";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const r = await orNotFound(getRecipe((await params).slug, PUBLIC_CACHE));
  return pageMetadata({
    title: `${r.title} — công thức ${r.servings} suất`,
    description: r.lead ?? `Công thức ${r.title} chuẩn định lượng ${r.servings} suất.`,
    path: `/cong-thuc/${r.slug}`,
    image: r.image_url,
    seo: r.seo,
    type: "article",
  });
}

export default async function RecipePage({ params }: { params: Params }) {
  const r = await orNotFound(getRecipe((await params).slug, PUBLIC_CACHE));
  const isDrink = /đồ uống|thức uống/i.test(r.dish_type ?? "") || r.segments.includes("Café");
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Công thức", path: "/cong-thuc" },
          { name: r.title, path: `/cong-thuc/${r.slug}` },
        ]}
      />
      <article>
        <h1 className="text-3xl font-bold">{r.title}</h1>
        <p className="mt-2 max-w-3xl text-lg text-muted-foreground">{r.lead}</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <li>
            <strong>{r.servings}</strong> suất
          </li>
          {r.time_minutes && (
            <li>
              <strong>{r.time_minutes}</strong> phút
            </li>
          )}
          {r.level && <li>Độ khó: {r.level}</li>}
          {r.cuisine && <li>Ẩm thực: {r.cuisine}</li>}
          {r.segments.length > 0 && <li>Phù hợp: {r.segments.join(", ")}</li>}
        </ul>
        {r.image_url && (
          <div className="relative mt-6 aspect-[2/1] overflow-hidden rounded-lg">
            <Image
              src={r.image_url}
              alt={r.title}
              fill
              priority
              sizes="(max-width: 1152px) 100vw, 1152px"
              className="object-cover"
            />
          </div>
        )}
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <section>
            <h2 className="text-2xl font-bold">Nguyên liệu ({r.servings} suất)</h2>
            <ul className="mt-3 space-y-1">
              {r.ingredients.map((i, idx) => (
                <li key={idx}>
                  <span className="font-medium">
                    {i.quantity} {i.unit}
                  </span>{" "}
                  {i.product_slug ? (
                    <Link href={`/san-pham/${i.product_slug}`} className="underline">
                      {i.name}
                    </Link>
                  ) : (
                    i.name
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-2xl font-bold">Cách làm</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              {r.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
            {r.tips.length > 0 && (
              <>
                <h3 className="mt-4 font-semibold">Mẹo từ bếp</h3>
                <ul className="mt-1 list-disc pl-5">
                  {r.tips.map((t, idx) => (
                    <li key={idx}>{t}</li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </article>
      <FoodCostCalculator ingredients={r.ingredients} servings={r.servings} />
      <JsonLd data={recipeLd(r)} />
      <AgentTools
        names={["get_recipe", isDrink ? "calculate_drink_cost" : "calculate_food_cost"]}
      />
    </>
  );
}
