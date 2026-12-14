"use client";

import Link from "next/link";

export default function PublicError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section
      role="alert"
      className="mx-auto my-12 max-w-xl rounded-2xl border border-border bg-card p-8 text-center"
    >
      <h1 className="text-2xl font-bold text-foreground">Tạm thời chưa tải được dữ liệu</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Hệ thống đang gặp gián đoạn kết nối. Vui lòng thử lại sau giây lát hoặc quay về trang chủ.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Thử tải lại
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg border border-border px-5 py-2 text-sm font-semibold text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
