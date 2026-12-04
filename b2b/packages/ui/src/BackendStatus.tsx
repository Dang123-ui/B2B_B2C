"use client";

import { getReadiness, type Readiness } from "@fudii/api-client";
import { useEffect, useState } from "react";

const LABELS: Record<keyof Readiness["checks"], string> = {
  database: "Cơ sở dữ liệu (PostgreSQL)",
  redis: "Bộ nhớ đệm & hàng đợi (Redis)",
  worker: "Tác vụ nền (Celery worker + beat)",
};

/** Hiển thị web này có kết nối được backend dùng chung không, và từng thành phần còn chạy không. */
export function BackendStatus() {
  const [state, setState] = useState<Readiness | "loading" | "offline">("loading");

  useEffect(() => {
    getReadiness().then(setState, () => setState("offline"));
  }, []);

  if (state === "loading") return <p className="status">Đang kiểm tra kết nối backend…</p>;
  if (state === "offline") {
    return <p className="status status-error">Không kết nối được backend</p>;
  }
  return (
    <ul className="status-list" aria-label="Trạng thái hệ thống">
      <li data-ok="true">API backend: kết nối được</li>
      {(Object.keys(LABELS) as (keyof Readiness["checks"])[]).map((key) => (
        <li key={key} data-ok={String(state.checks[key] === "ok")}>
          {LABELS[key]}: {state.checks[key] === "ok" ? "hoạt động" : "lỗi"}
        </li>
      ))}
    </ul>
  );
}
