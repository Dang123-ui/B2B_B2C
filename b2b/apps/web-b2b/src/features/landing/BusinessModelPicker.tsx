"use client";

import type { Solution } from "@fudii/api-client";
import Link from "next/link";
import { useState } from "react";

type GroupKey = "all" | "horeca" | "retail" | "channel";

const GROUPS: { key: GroupKey; label: string; segments?: string[] }[] = [
  { key: "all", label: "Tất cả (9 mô hình)" },
  {
    key: "horeca",
    label: "HoReCa & Bếp ăn",
    segments: ["nha-hang", "cafe", "khach-san", "bep-an"],
  },
  {
    key: "retail",
    label: "Siêu thị & Cửa hàng",
    segments: ["sieu-thi-mini", "tap-hoa", "nhap-khau", "me-be"],
  },
  { key: "channel", label: "Đại lý & Phân phối", segments: ["dai-ly"] },
];

/**
 * Phục dựng cụm chọn mô hình kinh doanh `bm20` của FOOD2BIZ v17.
 * Mặc định hiển thị toàn bộ 9 liên kết `<a href="/giai-phap/...">` trong SSR HTML để crawler đọc 100%.
 */
export function BusinessModelPicker({ solutions }: { solutions: Solution[] }) {
  const [group, setGroup] = useState<GroupKey>("all");
  const activeGroup = GROUPS.find((g) => g.key === group);
  const visible =
    !activeGroup?.segments || group === "all"
      ? solutions
      : solutions.filter((s) => activeGroup.segments?.includes(s.segment));

  return (
    <section className="mt-12" aria-labelledby="giai-phap-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">
            Phù hợp từng mô hình
          </p>
          <h2 id="giai-phap-heading" className="mt-1 text-2xl font-bold text-foreground">
            Giải pháp theo mô hình kinh doanh
          </h2>
        </div>
        <Link
          href="/giai-phap"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
        >
          Xem tất cả giải pháp →
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="Lọc theo nhóm mô hình kinh doanh"
        className="mt-4 flex flex-wrap gap-2"
      >
        {GROUPS.map((g) => {
          const selected = group === g.key;
          return (
            <button
              key={g.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setGroup(g.key)}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-primary"
              }`}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((s) => (
          <li
            key={s.segment}
            className="flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary"
          >
            <h3 className="text-base font-bold text-foreground">
              <Link href={`/giai-phap/${s.segment}`} className="hover:text-primary hover:underline">
                {s.name}
              </Link>
            </h3>
            {s.tagline && <p className="mt-2 text-sm text-muted-foreground">{s.tagline}</p>}
            {s.tool && (
              <p className="mt-3 text-xs font-semibold text-primary">Công cụ: {s.tool.name}</p>
            )}
            <Link
              href={`/giai-phap/${s.segment}`}
              className="mt-auto inline-flex min-h-11 items-center pt-3 text-sm font-bold text-primary hover:underline"
            >
              Khám phá giải pháp →
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
