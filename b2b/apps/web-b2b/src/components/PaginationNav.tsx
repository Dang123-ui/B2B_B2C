import Link from "next/link";

export function PaginationNav({
  currentPage,
  totalPages,
  buildHref,
}: {
  currentPage: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <nav aria-label="Phân trang" className="mt-8 flex flex-wrap items-center gap-2">
      {currentPage > 1 && (
        <Link
          href={buildHref(currentPage - 1)}
          prefetch={false}
          rel="prev"
          className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          ← Trước
        </Link>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={buildHref(p)}
          prefetch={false}
          aria-current={p === currentPage ? "page" : undefined}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground hover:border-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {p}
        </Link>
      ))}
      {currentPage < totalPages && (
        <Link
          href={buildHref(currentPage + 1)}
          prefetch={false}
          rel="next"
          className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Sau →
        </Link>
      )}
    </nav>
  );
}
