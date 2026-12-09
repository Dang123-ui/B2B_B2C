import { getCategories, searchProducts } from "@fudii/api-client";
import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

const B2B_URL = (import.meta.env.VITE_B2B_URL ?? "http://localhost:8080").replace(/\/$/, "");

/** Danh mục đọc từ backend dùng chung. Chưa có API chỉnh sửa sản phẩm hoặc giá. */
export function ProductsPage() {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const products = useQuery({
    queryKey: ["admin-products", query, category, page],
    queryFn: () =>
      searchProducts({
        q: query || undefined,
        category: category || undefined,
        limit: 20,
        offset: (page - 1) * 20,
      }),
  });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(draft.trim());
    setPage(1);
  };

  return (
    <>
      <p className="text-xs font-bold uppercase tracking-widest text-[#1E3FA8]">Hàng hóa</p>
      <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Sản phẩm</h1>
      <p className="mt-2 max-w-3xl text-sm text-[#55618C]">
        Danh mục hiện có trong backend FUDII. Màn hình này chỉ tra cứu; giá và chỉnh sửa sản phẩm
        chưa có API.
      </p>
      <form
        role="search"
        onSubmit={search}
        className="mt-5 flex flex-wrap items-end gap-3 rounded-[14px] border border-[#E3E7F2] bg-white p-4"
      >
        <div className="min-w-52 flex-1">
          <label htmlFor="admin-product-search" className="block text-sm font-semibold">
            Tìm sản phẩm
          </label>
          <input
            id="admin-product-search"
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Tên, thương hiệu…"
            className="mt-1 w-full rounded-lg border border-[#E3E7F2] px-3 py-2 text-sm"
          />
        </div>
        <div className="min-w-48 flex-1">
          <label htmlFor="admin-product-category" className="block text-sm font-semibold">
            Danh mục
          </label>
          <select
            id="admin-product-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-[#E3E7F2] bg-white px-3 py-2 text-sm"
          >
            <option value="">Tất cả danh mục</option>
            {categories.data?.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="min-h-10 rounded-lg bg-[#1E3FA8] px-5 text-sm font-semibold text-white"
        >
          Tìm
        </button>
      </form>
      <section
        className="mt-5 rounded-[14px] border border-[#E3E7F2] bg-white p-4 sm:p-5"
        aria-labelledby="admin-product-list-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="admin-product-list-title" className="text-lg font-bold">
            Danh sách sản phẩm
          </h2>
          <span className="text-sm text-[#55618C]">
            {products.data ? `${products.data.total} sản phẩm` : "Đang tải…"}
          </span>
        </div>
        {products.isError && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            Không tải được danh mục: {products.error.message}
          </p>
        )}
        {products.isPending && <p className="mt-4 text-sm text-[#55618C]">Đang tải sản phẩm…</p>}
        {products.data && (
          <>
            <ul className="mt-4 divide-y divide-[#E3E7F2]">
              {products.data.items.map((item) => (
                <li
                  key={item.slug}
                  className="grid gap-2 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-xs text-[#55618C]">
                      {item.code} · {item.brand}
                    </p>
                  </div>
                  <p className="text-sm text-[#55618C]">
                    {[item.pack_size, item.origin].filter(Boolean).join(" · ") || "—"}
                  </p>
                  <a
                    href={`${B2B_URL}/san-pham/${encodeURIComponent(item.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-[#1E3FA8] hover:underline"
                  >
                    Xem trên Web B2B ↗
                  </a>
                </li>
              ))}
            </ul>
            {products.data.items.length === 0 && (
              <p className="mt-4 text-sm text-[#55618C]">Không có sản phẩm phù hợp.</p>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-[#E3E7F2] pt-4 text-sm">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 font-semibold disabled:opacity-40"
              >
                ← Trước
              </button>
              <span>
                Trang {page} / {Math.max(1, Math.ceil(products.data.total / 20))}
              </span>
              <button
                type="button"
                disabled={page * 20 >= products.data.total}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-[#E3E7F2] px-3 py-2 font-semibold disabled:opacity-40"
              >
                Sau →
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
