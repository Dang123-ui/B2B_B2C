import { getArticles, getRecipes, searchProducts } from "@fudii/api-client";
import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

const B2B_URL = (import.meta.env.VITE_B2B_URL ?? "http://localhost:8080").replace(/\/$/, "");

/** Tài nguyên từ API công khai; không phải link affiliate hoặc dữ liệu hoa hồng. */
export function ResourcesPage() {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const products = useQuery({
    queryKey: ["creator-products", query],
    queryFn: () => searchProducts({ q: query || undefined, limit: 24 }),
  });
  const recipes = useQuery({ queryKey: ["creator-recipes"], queryFn: () => getRecipes() });
  const articles = useQuery({ queryKey: ["creator-articles"], queryFn: () => getArticles() });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(draft.trim());
  };

  return (
    <>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-widest text-[#1E3FA8]">
          Hỗ trợ bán hàng
        </p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Tài nguyên bán hàng</h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55618C]">
          Tra cứu sản phẩm, công thức và bài viết từ Web B2B để chuẩn bị nội dung. Đây là liên kết
          công khai, chưa gắn mã giới thiệu hoặc hoa hồng.
        </p>
      </div>
      <section
        className="rounded-[14px] border border-[#E3E7F2] bg-white p-4 shadow-sm sm:p-5"
        aria-labelledby="creator-products-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="creator-products-title" className="text-lg font-bold">
              Sản phẩm
            </h2>
            <p className="text-sm text-[#55618C]">Danh mục và quy cách đang có trên Web B2B.</p>
          </div>
          <a
            href={`${B2B_URL}/san-pham`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-[#1E3FA8] hover:underline"
          >
            Xem toàn bộ ↗
          </a>
        </div>
        <form onSubmit={submit} role="search" className="mt-4 flex flex-wrap gap-2">
          <label htmlFor="creator-product-search" className="sr-only">
            Tìm sản phẩm
          </label>
          <input
            id="creator-product-search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Tìm theo tên, thương hiệu…"
            className="min-w-0 flex-1 rounded-lg border border-[#E3E7F2] bg-[#F7F9FD] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#1E3FA8] px-4 py-2 text-sm font-semibold text-white"
          >
            Tìm
          </button>
        </form>
        {products.isPending && <p className="mt-4 text-sm text-[#55618C]">Đang tải sản phẩm…</p>}
        {products.isError && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            Không tải được sản phẩm: {products.error.message}
          </p>
        )}
        {products.data && (
          <>
            <p className="mt-4 text-xs text-[#55618C]">
              {products.data.total} sản phẩm{query ? ` khớp “${query}”` : ""}; hiển thị tối đa 24.
            </p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {products.data.items.map((product) => (
                <li key={product.slug} className="min-w-0 rounded-xl border border-[#E3E7F2] p-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#1E3FA8]">
                    {product.brand}
                  </p>
                  <h3 className="mt-1 line-clamp-2 font-semibold">{product.name}</h3>
                  <p className="mt-1 text-xs text-[#55618C]">
                    {[product.pack_size, product.origin].filter(Boolean).join(" · ")}
                  </p>
                  <a
                    href={`${B2B_URL}/san-pham/${encodeURIComponent(product.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-[#1E3FA8] hover:underline"
                  >
                    Xem sản phẩm ↗
                  </a>
                </li>
              ))}
            </ul>
            {products.data.items.length === 0 && (
              <p className="mt-4 text-sm text-[#55618C]">
                Không tìm thấy sản phẩm. Thử tên hoặc thương hiệu khác.
              </p>
            )}
          </>
        )}
      </section>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section
          className="rounded-[14px] border border-[#E3E7F2] bg-white p-4 shadow-sm sm:p-5"
          aria-labelledby="creator-recipes-title"
        >
          <h2 id="creator-recipes-title" className="text-lg font-bold">
            Công thức
          </h2>
          <p className="text-sm text-[#55618C]">Ý tưởng ứng dụng sản phẩm trong món ăn.</p>
          {recipes.isPending && <p className="mt-4 text-sm">Đang tải…</p>}
          {recipes.isError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              Không tải được công thức: {recipes.error.message}
            </p>
          )}
          {recipes.data && (
            <ul className="mt-3 divide-y divide-[#E3E7F2]">
              {recipes.data.slice(0, 6).map((item) => (
                <li key={item.slug} className="py-2">
                  <a
                    href={`${B2B_URL}/cong-thuc/${encodeURIComponent(item.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#1E3FA8] hover:underline"
                  >
                    {item.title} ↗
                  </a>
                  <p className="text-xs text-[#55618C]">
                    {item.cuisine || item.dish_type || "Công thức"}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {recipes.data?.length === 0 && (
            <p className="mt-4 text-sm text-[#55618C]">Chưa có công thức.</p>
          )}
        </section>
        <section
          className="rounded-[14px] border border-[#E3E7F2] bg-white p-4 shadow-sm sm:p-5"
          aria-labelledby="creator-articles-title"
        >
          <h2 id="creator-articles-title" className="text-lg font-bold">
            Kiến thức
          </h2>
          <p className="text-sm text-[#55618C]">Bài viết công khai để tham khảo khi tư vấn.</p>
          {articles.isPending && <p className="mt-4 text-sm">Đang tải…</p>}
          {articles.isError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              Không tải được bài viết: {articles.error.message}
            </p>
          )}
          {articles.data && (
            <ul className="mt-3 divide-y divide-[#E3E7F2]">
              {articles.data.slice(0, 6).map((item) => (
                <li key={item.slug} className="py-2">
                  <a
                    href={`${B2B_URL}/goc-am-thuc/${encodeURIComponent(item.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#1E3FA8] hover:underline"
                  >
                    {item.title} ↗
                  </a>
                  <p className="line-clamp-2 text-xs text-[#55618C]">{item.summary}</p>
                </li>
              ))}
            </ul>
          )}
          {articles.data?.length === 0 && (
            <p className="mt-4 text-sm text-[#55618C]">Chưa có bài viết.</p>
          )}
        </section>
      </div>
    </>
  );
}
