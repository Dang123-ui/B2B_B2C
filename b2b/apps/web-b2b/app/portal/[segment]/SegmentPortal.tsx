"use client";

import { getSegments, type PortalTab, type Segment } from "@fudii/api-client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useState } from "react";

const TAB_LABELS: Record<PortalTab, string> = {
  overview: "Tổng quan",
  orders: "Đơn hàng",
  documents: "Chứng từ",
  profile: "Hồ sơ & xác minh",
  permissions: "Phân quyền",
};

/** Một giao diện cho cả 12 nhóm: màu, biểu tượng, mô tả và các tab lấy từ cấu hình của nhóm. */
export function SegmentPortal({ code }: { code: string }) {
  const [segment, setSegment] = useState<Segment | "missing" | null>(null);
  const [tab, setTab] = useState<PortalTab>("overview");

  useEffect(() => {
    getSegments().then(
      (all) => setSegment(all.find((s) => s.code === code) ?? "missing"),
      () => setSegment("missing"),
    );
  }, [code]);

  if (segment === null) return <p className="muted">Đang tải…</p>;
  if (segment === "missing") {
    return (
      <p className="status-error">
        Không tìm thấy nhóm khách hàng này. <Link href="/portal">Quay lại</Link>
      </p>
    );
  }
  return (
    <div style={{ "--accent": segment.accent } as CSSProperties}>
      <section className="card">
        <p className="muted">{segment.persona}</p>
        <h1>
          {segment.icon} {segment.name}
        </h1>
        <p>{segment.tagline}</p>
      </section>
      <div className="tabs" role="tablist" aria-label="Tài khoản">
        {segment.tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            onClick={() => setTab(t)}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>
      <section className="card" role="tabpanel">
        <h2>{TAB_LABELS[tab]}</h2>
        <p className="muted">Chưa triển khai — khung MVP.</p>
      </section>
    </div>
  );
}
