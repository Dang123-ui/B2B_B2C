import type { ProductSummary } from "@fudii/api-client";
import Image from "next/image";
import Link from "next/link";

export function ProductCard({ p, priority = false }: { p: ProductSummary; priority?: boolean }) {
  return (
    <li className="relative flex flex-col rounded-lg border bg-card p-3">
      <div className="relative mb-3 aspect-square overflow-hidden rounded-md bg-muted">
        {p.image ? (
          <Image
            src={p.image}
            alt={p.name}
            fill
            sizes="(max-width: 640px) 50vw, 220px"
            className="object-contain p-2"
            priority={priority}
          />
        ) : (
          <span className="flex h-full items-center justify-center text-xs text-muted-foreground">
            Chưa có ảnh
          </span>
        )}
      </div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{p.brand}</p>
      <h3 className="text-sm font-semibold leading-snug">
        <Link href={`/san-pham/${p.slug}`} className="after:absolute after:inset-0 hover:underline">
          {p.name}
        </Link>
      </h3>
      <p className="mt-auto pt-2 text-xs text-muted-foreground">
        {[p.pack_size, p.origin].filter(Boolean).join(" · ")}
      </p>
    </li>
  );
}

export function ProductGrid({ items }: { items: ProductSummary[] }) {
  if (!items.length) return <p className="text-muted-foreground">Không có sản phẩm phù hợp.</p>;
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p, i) => (
        <ProductCard key={p.slug} p={p} priority={i < 4} />
      ))}
    </ul>
  );
}
