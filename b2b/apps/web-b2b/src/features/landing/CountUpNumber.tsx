"use client";
// Hiệu ứng đếm số mượt khi vào khung nhìn (tương đương `data-cd34` trong FOOD2BIZ v39).
// - Render SSR luôn hiển thị đúng giá trị thật (không bao giờ render 0 cho crawler/SEO).
// - Khi người dùng cuộn vào khung nhìn, tự động chạy hiệu ứng count-up (tôn trọng reduced-motion).
import { useEffect, useRef, useState } from "react";

export function CountUpNumber({
  value,
  durationMs = 900,
  className = "",
}: {
  value: number;
  durationMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [display, setDisplay] = useState(value);
  const animatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || animatedRef.current) return;
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const runAnimation = () => {
      if (animatedRef.current) return;
      animatedRef.current = true;
      const start = performance.now();
      const from = Math.max(0, Math.round(value * 0.2));

      const step = (now: number) => {
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(from + (value - from) * eased);
        setDisplay(current);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          setDisplay(value);
        }
      };

      requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, durationMs]);

  return (
    <b ref={ref} className={className}>
      {display}
    </b>
  );
}
