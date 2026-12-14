import Link from "next/link";

export function CatalogFilters({
  q,
  brand,
  origin,
  brands,
  action = "/san-pham",
}: {
  q?: string;
  brand?: string;
  origin?: string;
  brands: { name: string; product_count: number }[];
  action?: string;
}) {
  const hasFilters = Boolean(q || brand || origin);
  return (
    <form
      action={action}
      role="search"
      aria-label="Tìm kiếm và lọc sản phẩm"
      className="my-4 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <div>
        <label htmlFor="catalog-q" className="block text-xs font-semibold text-muted-foreground">
          Từ khóa (có dấu hoặc không dấu)
        </label>
        <input
          id="catalog-q"
          name="q"
          defaultValue={q}
          placeholder="vd. nước cốt dừa, mì Ý, dầu ô liu…"
          className="mt-1 min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
      </div>
      <div>
        <label
          htmlFor="catalog-brand"
          className="block text-xs font-semibold text-muted-foreground"
        >
          Thương hiệu
        </label>
        <select
          id="catalog-brand"
          name="brand"
          defaultValue={brand ?? ""}
          className="mt-1 min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <option value="">Tất cả thương hiệu</option>
          {brands.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name} ({b.product_count})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="catalog-origin"
          className="block text-xs font-semibold text-muted-foreground"
        >
          Xuất xứ
        </label>
        <input
          id="catalog-origin"
          name="origin"
          defaultValue={origin}
          placeholder="vd. Thái Lan, Ý, Tây Ban Nha"
          className="mt-1 min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
      </div>
      <div className="flex items-end gap-2">
        <button
          type="submit"
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Lọc
        </button>
        {hasFilters && (
          <Link
            href={action}
            prefetch={false}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-3 py-2 text-sm font-semibold text-foreground hover:bg-secondary"
          >
            Xóa lọc
          </Link>
        )}
      </div>
    </form>
  );
}
