"use client";

import { getSegments, type Segment } from "@fudii/api-client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useState } from "react";

/** 12 nhóm khách hàng doanh nghiệp — dữ liệu từ backend (app/modules/business/segments.py). */
export function SegmentGrid() {
  const [segments, setSegments] = useState<Segment[] | "error" | null>(null);

  useEffect(() => {
    getSegments().then(setSegments, () => setSegments("error"));
  }, []);

  if (segments === null) return <p className="muted">Đang tải nhóm khách hàng…</p>;
  if (segments === "error") return <p className="status-error">Không tải được nhóm khách hàng.</p>;
  return (
    <ul className="grid">
      {segments.map((s) => (
        <li key={s.code} className="card" style={{ "--accent": s.accent } as CSSProperties}>
          <Link href={`/portal/${s.code}`}>
            <strong>
              {s.icon} {s.name}
            </strong>
          </Link>
          <p className="muted">{s.tagline}</p>
        </li>
      ))}
    </ul>
  );
}
