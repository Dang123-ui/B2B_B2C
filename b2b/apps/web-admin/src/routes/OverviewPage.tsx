import { getAccounts, getReadiness } from "@fudii/api-client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

const CHECKS = {
  database: "Cơ sở dữ liệu",
  redis: "Redis (cache & hàng đợi)",
  worker: "Tác vụ nền (Celery)",
} as const;

export function OverviewPage() {
  const health = useQuery({
    queryKey: ["readiness"],
    queryFn: getReadiness,
    refetchInterval: 30_000,
  });
  const pending = useQuery({
    queryKey: ["accounts", "pending"],
    queryFn: () => getAccounts("pending"),
  });
  return (
    <>
      <h1 className="text-2xl font-bold">Tổng quan</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Tài khoản chờ duyệt</h2>
          <p className="mt-2 text-3xl font-bold">{pending.data?.length ?? "…"}</p>
          <Link to="/tai-khoan" className="mt-2 inline-block text-sm font-semibold text-primary">
            Xem và duyệt →
          </Link>
        </section>
        <section className="rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Trạng thái hệ thống</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {(Object.keys(CHECKS) as (keyof typeof CHECKS)[]).map((k) => (
              <li key={k}>
                {CHECKS[k]}:{" "}
                {health.data ? (
                  <strong
                    className={health.data.checks[k] === "ok" ? "text-success" : "text-destructive"}
                  >
                    {health.data.checks[k] === "ok" ? "hoạt động" : "lỗi"}
                  </strong>
                ) : (
                  "…"
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
