"use client";
// Thanh cuộn ngang mượt kèm nút mũi tên trái/phải chuẩn FOOD2BIZ v17 (`sx20-rail`).
import { useRef, type ReactNode } from "react";

export function HorizontalRail({
  children,
  trackClassName,
  ariaLabel,
}: {
  children: ReactNode;
  trackClassName: string;
  ariaLabel: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  return (
    <div className="relative min-w-0">
      <button
        type="button"
        onClick={() => scrollByStep(-1)}
        aria-label={`Cuộn trái — ${ariaLabel}`}
        className="absolute -left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#DCE4F2] bg-white text-[#0B1B33] shadow-md transition hover:border-[#0A35A6] hover:text-[#0A35A6] md:grid"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 5l-5 5 5 5" />
        </svg>
      </button>

      <div ref={trackRef} className={`v17-rail-track overflow-x-auto ${trackClassName}`}>
        {children}
      </div>

      <button
        type="button"
        onClick={() => scrollByStep(1)}
        aria-label={`Cuộn phải — ${ariaLabel}`}
        className="absolute -right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#DCE4F2] bg-white text-[#0B1B33] shadow-md transition hover:border-[#0A35A6] hover:text-[#0A35A6] md:grid"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 5l5 5-5 5" />
        </svg>
      </button>
    </div>
  );
}
