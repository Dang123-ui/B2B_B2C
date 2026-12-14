import type { ProductSummary } from "@fudii/api-client";
import Image from "next/image";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";

export function ProductCard({ p, priority = false }: { p: ProductSummary; priority?: boolean }) {
  return (
    <li className="group relative flex flex-col rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary">
      <div className="relative mb-3 aspect-square overflow-hidden rounded-lg bg-muted">
        {p.image ? (
          <Image
            src={p.image}
            alt={p.name}
            fill
            sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 260px"
            className="object-contain p-2 transition-transform group-hover:scale-[1.02]"
            priority={priority}
          />
        ) : (
          <span className="flex h-full items-center justify-center px-2 text-center text-xs text-muted-foreground">
            Chưa có ảnh sản phẩm
          </span>
        )}
      </div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {p.brand}
      </p>
      <h3 className="mt-0.5 text-sm font-semibold leading-snug text-foreground">
        <Link
          href={`/san-pham/${p.slug}`}
          prefetch={false}
          className="after:absolute after:inset-0 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {p.name}
        </Link>
      </h3>
      <p className="mt-auto pt-2 text-xs text-muted-foreground">
        {[p.pack_size, p.origin].filter(Boolean).join(" · ")}
      </p>
    </li>
  );
}

/**
 * Lưới sản phẩm tái sử dụng:
 * - `prioritizeFirst` mặc định `0` để KHÔNG preload ảnh dưới fold (khắc phục P1-1).
 * - Chỉ truyền `prioritizeFirst={4}` ở lưới chính đầu trang danh mục/sản phẩm.
 */
export function ProductGrid({
  items,
  prioritizeFirst = 0,
  emptyTitle = "Không có sản phẩm phù hợp",
  emptyDescription = "Hãy thử bỏ bớt điều kiện lọc hoặc tìm theo từ khóa khác.",
  resetHref,
}: {
  items: ProductSummary[];
  prioritizeFirst?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  resetHref?: string;
}) {
  if (!items.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionHref={resetHref}
        actionLabel={resetHref ? "Xem tất cả sản phẩm" : undefined}
      />
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p, i) => (
        <ProductCard key={p.slug} p={p} priority={i < prioritizeFirst} />
      ))}
    </ul>
  );
}
