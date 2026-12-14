"use client";

import { Component, type ReactNode } from "react";

interface Props {
  title?: string;
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Cô lập lỗi từng khối Streaming SSR (Tier 2/3): khi một dịch vụ phụ gặp sự cố,
 * chỉ khối đó hiển thị trạng thái dự phòng, không làm sập trang chính.
 */
export class SectionErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          role="status"
          className="mt-10 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground"
        >
          <p className="font-semibold text-foreground">
            {this.props.title ?? "Không thể tải mục này lúc này"}
          </p>
          <p className="mt-1">
            Dữ liệu tạm thời gián đoạn. Bạn vẫn có thể tiếp tục xem các mục khác hoặc thử tải lại.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-border px-4 py-2 font-semibold text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Thử tải lại mục này
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

export function SectionSkeleton({ title, cards = 4 }: { title?: string; cards?: number }) {
  return (
    <section className="mt-12" aria-busy="true" aria-label={title ?? "Đang tải nội dung"}>
      <div className="h-4 w-32 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-7 w-64 animate-pulse rounded bg-muted" />
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-xl border border-border bg-card p-4" />
        ))}
      </div>
    </section>
  );
}
