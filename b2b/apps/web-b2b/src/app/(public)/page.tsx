import { getArticles, getCategories, getRecipes, getSolutions } from "@fudii/api-client";
import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { PUBLIC_CACHE, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: `${SITE_NAME} — Thực phẩm nhập khẩu chính ngạch cho kinh doanh F&B`,
  description: SITE_DESCRIPTION,
  path: "/",
});

export default async function HomePage() {
  const [solutions, categories, recipes, articles] = await Promise.all([
    getSolutions(PUBLIC_CACHE),
    getCategories(PUBLIC_CACHE),
    getRecipes({}, PUBLIC_CACHE),
    getArticles({}, PUBLIC_CACHE),
  ]);
  return (
    <>
      <section className="py-6">
        <h1 className="text-3xl font-bold leading-tight text-navy md:text-4xl">
          Thực phẩm nhập khẩu chính ngạch cho cửa hàng, nhà hàng và đại lý
        </h1>
        <p className="mt-3 max-w-3xl text-lg text-muted-foreground">{SITE_DESCRIPTION}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/san-pham"
            className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground"
          >
            Xem sản phẩm
          </Link>
          <Link href="/dang-ky" className="rounded-md border px-4 py-2 font-semibold">
            Đăng ký tài khoản doanh nghiệp
          </Link>
        </div>
      </section>

      <section className="mt-10" aria-labelledby="giai-phap">
        <h2 id="giai-phap" className="text-2xl font-bold">
          Giải pháp theo mô hình kinh doanh
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {solutions.map((s) => (
            <li key={s.segment} className="rounded-lg border bg-card p-4">
              <h3 className="font-semibold">
                <Link href={`/giai-phap/${s.segment}`} className="hover:underline">
                  {s.name}
                </Link>
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.tagline}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="danh-muc">
        <h2 id="danh-muc" className="text-2xl font-bold">
          Danh mục sản phẩm
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/danh-muc/${c.slug}`}
                className="block rounded-lg border bg-card p-3 hover:border-primary"
              >
                <span className="font-semibold">{c.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {c.product_count} sản phẩm
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">Công thức chuẩn định lượng</h2>
          <ul className="mt-3 space-y-2">
            {recipes.slice(0, 6).map((r) => (
              <li key={r.slug}>
                <Link href={`/cong-thuc/${r.slug}`} className="hover:underline">
                  {r.title}
                </Link>{" "}
                <span className="text-sm text-muted-foreground">· {r.servings} suất</span>
              </li>
            ))}
          </ul>
          <Link href="/cong-thuc" className="mt-3 inline-block font-semibold text-primary">
            Tất cả công thức →
          </Link>
        </div>
        <div>
          <h2 className="text-2xl font-bold">Góc ẩm thực & vận hành</h2>
          <ul className="mt-3 space-y-2">
            {articles.slice(0, 6).map((a) => (
              <li key={a.slug}>
                <Link href={`/goc-am-thuc/${a.slug}`} className="hover:underline">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/goc-am-thuc" className="mt-3 inline-block font-semibold text-primary">
            Tất cả bài viết →
          </Link>
        </div>
      </section>
    </>
  );
}
