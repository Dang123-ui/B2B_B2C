import { getArticles, getHubs } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo/metadata";
import { PUBLIC_CACHE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Góc ẩm thực — kiến thức bếp & vận hành F&B",
  description:
    "Kiến thức thực tế cho chủ quán, bếp trưởng: tính food cost, chuẩn hóa công thức, quản lý kho FEFO, dùng nguyên liệu nhập khẩu đúng cách.",
  path: "/goc-am-thuc",
});

export default async function KnowledgePage() {
  const [hubs, articles] = await Promise.all([
    getHubs(PUBLIC_CACHE),
    getArticles({}, PUBLIC_CACHE),
  ]);
  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  return (
    <>
      <Breadcrumbs items={[{ name: "Góc ẩm thực", path: "/goc-am-thuc" }]} />
      <h1 className="text-3xl font-bold">Góc ẩm thực & vận hành</h1>
      {hubs.map((h) => (
        <section key={h.slug} className="mt-8">
          <h2 className="text-2xl font-bold">{h.name}</h2>
          <p className="text-muted-foreground">{h.description}</p>
          {h.topics.map((t) => (
            <div key={t.slug} className="mt-4">
              <h3 className="font-semibold">{t.name}</h3>
              <ul className="mt-2 space-y-2">
                {t.articles
                  .map((slug) => bySlug.get(slug))
                  .filter((a) => a !== undefined)
                  .map((a) => (
                    <li key={a.slug}>
                      <Link href={`/goc-am-thuc/${a.slug}`} className="font-medium hover:underline">
                        {a.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">{a.summary}</p>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
