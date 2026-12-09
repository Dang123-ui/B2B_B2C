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
      <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#081A33] via-[#0B2545] to-[#123E73] px-5 py-10 text-white sm:px-9 sm:py-14 lg:px-14 lg:py-16">
        <div
          className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#C9A24B]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-3xl">
          <p className="text-xs font-extrabold uppercase tracking-[.15em] text-[#F2D38A]">
            FOOD2BIZ · Giải pháp thực phẩm B2B
          </p>
          <h1 className="mt-5 font-serif text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            Thực phẩm nhập khẩu chính ngạch cho{" "}
            <span className="text-[#F2D38A]">cửa hàng, nhà hàng và đại lý</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#D9E2EF] sm:text-lg">
            {SITE_DESCRIPTION}
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link
              href="/giai-phap"
              className="flex min-h-24 items-center gap-4 rounded-[18px] border border-white/20 bg-white/10 p-4 hover:border-[#F2D38A] hover:bg-white/15"
            >
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#1F5A9E] text-xl"
              >
                ⌕
              </span>
              <span>
                <strong className="block">Tìm giải pháp cho bạn</strong>
                <small className="mt-1 block text-[#B8C6D8]">Theo mô hình kinh doanh</small>
              </span>
            </Link>
            <Link
              href="/dang-ky"
              className="flex min-h-24 items-center gap-4 rounded-[18px] border border-white/20 bg-white/10 p-4 hover:border-[#F2D38A] hover:bg-white/15"
            >
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-xl text-[#0B2545]"
              >
                ↗
              </span>
              <span>
                <strong className="block">Đăng ký đối tác</strong>
                <small className="mt-1 block text-[#B8C6D8]">Tạo tài khoản doanh nghiệp</small>
              </span>
            </Link>
          </div>
          <form
            action="/san-pham"
            role="search"
            className="mt-4 flex max-w-2xl gap-2 rounded-2xl bg-white p-2"
          >
            <label htmlFor="home-product-search" className="sr-only">
              Tìm sản phẩm
            </label>
            <input
              id="home-product-search"
              name="q"
              placeholder="Tìm sản phẩm, thương hiệu…"
              className="min-w-0 flex-1 bg-transparent px-3 text-sm text-[#0B1B30] outline-none"
            />
            <button className="rounded-xl bg-[#C9A24B] px-4 py-2 text-sm font-bold text-[#0B1B30]">
              Tìm
            </button>
          </form>
          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/20 pt-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-[#B8C6D8]">Danh mục</dt>
              <dd className="mt-1 font-serif text-2xl font-bold text-white">{categories.length}</dd>
            </div>
            <div>
              <dt className="text-[#B8C6D8]">Giải pháp</dt>
              <dd className="mt-1 font-serif text-2xl font-bold text-white">{solutions.length}</dd>
            </div>
            <div>
              <dt className="text-[#B8C6D8]">Công thức</dt>
              <dd className="mt-1 font-serif text-2xl font-bold text-white">{recipes.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="giai-phap">
        <p className="text-xs font-extrabold uppercase tracking-[.14em] text-[#123E73]">
          Phù hợp từng mô hình
        </p>
        <h2 id="giai-phap" className="text-2xl font-bold">
          Giải pháp theo mô hình kinh doanh
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {solutions.map((s) => (
            <li
              key={s.segment}
              className="rounded-[18px] border border-[#DDE4EE] bg-card p-5 shadow-sm transition-colors hover:border-[#C9A24B]"
            >
              <h3 className="font-semibold">
                <Link href={`/giai-phap/${s.segment}`} className="hover:underline">
                  {s.name}
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.tagline}</p>
              <Link
                href={`/giai-phap/${s.segment}`}
                className="mt-4 inline-block text-sm font-bold text-[#123E73] hover:underline"
              >
                Khám phá giải pháp →
              </Link>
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
