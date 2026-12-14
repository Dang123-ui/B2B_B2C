import type { ArticleBlock } from "@fudii/api-client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getPublicArticle, resolveOrNotFound } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { articleLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const a = await resolveOrNotFound(getPublicArticle((await params).slug));
  return pageMetadata({
    title: a.title,
    description: a.summary ?? a.title,
    path: `/goc-am-thuc/${a.slug}`,
    image: a.image_url,
    seo: a.seo,
    type: "article",
  });
}

/** Khối nội dung có cấu trúc → HTML ngữ nghĩa (không render HTML thô từ dữ liệu). */
function Block({ block }: { block: ArticleBlock }) {
  const [kind, value] = block;
  if (kind === "h") return <h2 className="mt-6 text-xl font-bold">{value as string}</h2>;
  if (kind === "tip")
    return (
      <div className="mt-4 rounded-xl border border-border bg-secondary p-4 text-sm text-foreground">
        {Array.isArray(value) ? value.join(" ") : value}
      </div>
    );
  if (kind === "ul" || kind === "ol") {
    const List = kind;
    return (
      <List className={`mt-3 space-y-1 pl-5 ${kind === "ul" ? "list-disc" : "list-decimal"}`}>
        {(value as string[]).map((v, i) => (
          <li key={i}>{v}</li>
        ))}
      </List>
    );
  }
  if (kind === "q")
    return (
      <blockquote className="mt-3 border-l-4 border-gold pl-4 italic">{value as string}</blockquote>
    );
  return <p className="mt-3 leading-relaxed">{Array.isArray(value) ? value.join(" ") : value}</p>;
}

export default async function ArticlePage({ params }: { params: Params }) {
  const a = await resolveOrNotFound(getPublicArticle((await params).slug));
  const updated = new Date(a.updated_at);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Góc ẩm thực", path: "/goc-am-thuc" },
          { name: a.title, path: `/goc-am-thuc/${a.slug}` },
        ]}
      />
      <article className="max-w-3xl">
        <h1 className="text-3xl font-bold leading-tight">{a.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {a.read_minutes && `${a.read_minutes} phút đọc · `}Cập nhật{" "}
          <time dateTime={updated.toISOString()}>{updated.toLocaleDateString("vi-VN")}</time>
          {a.author_name && ` · ${a.author_name}`}
        </p>
        {a.image_url && (
          <div className="relative mt-6 aspect-[2/1] overflow-hidden rounded-lg">
            <Image
              src={a.image_url}
              alt={a.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}
        <div className="mt-4">
          {a.body.map((b, i) => (
            <Block key={i} block={b} />
          ))}
        </div>
        {(a.product_slugs.length > 0 || a.recipe_slugs.length > 0) && (
          <aside className="mt-8 rounded-lg border bg-card p-4">
            <h2 className="font-semibold">Liên quan</h2>
            <ul className="mt-2 list-disc pl-5">
              {a.recipe_slugs.map((s) => (
                <li key={s}>
                  <Link href={`/cong-thuc/${s}`} className="underline">
                    Công thức: {s.replace(/-/g, " ")}
                  </Link>
                </li>
              ))}
              {a.product_slugs.map((s) => (
                <li key={s}>
                  <Link href={`/san-pham/${s}`} className="underline">
                    Sản phẩm: {s.replace(/-/g, " ")}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
        {a.source_note && (
          <p className="mt-6 text-xs text-muted-foreground">Nguồn: {a.source_note}</p>
        )}
      </article>
      <JsonLd data={articleLd(a)} />
      <AgentTools
        names={a.slug === "food-cost" ? ["calculate_food_cost", "get_recipe"] : ["get_recipe"]}
      />
    </>
  );
}
