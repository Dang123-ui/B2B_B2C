"use client";
// Widget Trợ lý AI nổi BIZZI chuẩn FOOD2BIZ v39 (`.bzw24`):
// - Icon Lottie động (`bizzi-ai-lottie.json`) render bằng `lottie-web` (SVG) đặt trong nút tròn trắng nổi góc dưới phải & header hộp chat.
// - Khi nhấp mở hộp chat FLOATING (`position: absolute; bottom: calc(100% + 12px); right: 0`) — hoàn toàn nổi gọn góc màn hình,
//   KHÔNG chiếm màn hình và KHÔNG đẩy các nút khác hay làm lệch bố cục trang.
// - Điều khiển qua CMS (`SiteSettingsConfig.aiWidget`) & nghe sự kiện `f2b:open-bizzi`.
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { AiWidgetConfig } from "@/features/landing/site-settings-schema";

function BizziLottieIcon({
  className = "h-[88px] w-[88px]",
  immediate = false,
}: {
  className?: string;
  immediate?: boolean;
}) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let anim: { destroy: () => void } | null = null;
    let started = false;
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const startLottie = () => {
      if (started || cancelled) return;
      started = true;
      Promise.all([import("lottie-web"), import("./bizzi-ai-lottie.json")])
        .then(([mod, jsonMod]) => {
          if (cancelled || !container) return;
          const lottie = mod.default;
          const data = jsonMod.default;
          container.innerHTML = "";
          anim = lottie.loadAnimation({
            container,
            renderer: "svg",
            loop: !prefersReducedMotion,
            autoplay: !prefersReducedMotion,
            animationData: structuredClone(data),
            rendererSettings: {
              preserveAspectRatio: "xMidYMid meet",
            },
          });
          // Tightly frame the visible robot (bbox ~349,196 312x415 inside 952x784 canvas) with ample motion margin
          const svg = container.querySelector("svg");
          if (svg) {
            svg.setAttribute("viewBox", "265 125 480 545");
          }
          setLoaded(true);
        })
        .catch(() => {
          // Non-blocking if Lottie runtime fails to load
        });
    };

    if (immediate) {
      startLottie();
      return () => {
        cancelled = true;
        anim?.destroy();
      };
    }

    // Hoãn tải lottie-web (298 kB) cho tới sau khi main thread rảnh hoặc có tương tác đầu tiên để tránh chặn TBT/LCP
    const onInteract = () => startLottie();
    window.addEventListener("pointermove", onInteract, { once: true, passive: true });
    window.addEventListener("scroll", onInteract, { once: true, passive: true });
    window.addEventListener("keydown", onInteract, { once: true });

    const idleId =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(() => startLottie(), { timeout: 3_500 })
        : null;
    const fallbackTimer =
      idleId === null ? window.setTimeout(() => startLottie(), 2_500) : null;

    return () => {
      cancelled = true;
      window.removeEventListener("pointermove", onInteract);
      window.removeEventListener("scroll", onInteract);
      window.removeEventListener("keydown", onInteract);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      anim?.destroy();
    };
  }, [immediate]);

  return (
    <span
      data-lottie-widget="bizzi-ai"
      aria-hidden="true"
      className={`pointer-events-none relative inline-flex items-center justify-center overflow-visible ${className}`}
    >
      {!loaded && (
        <svg viewBox="0 0 64 64" className="h-[70%] w-[70%]" fill="none" aria-hidden="true">
          <circle cx="32" cy="34" r="22" fill="#1452F0" />
          <rect x="18" y="24" width="28" height="18" rx="9" fill="#081640" />
          <circle cx="26" cy="33" r="3" fill="#68E1FF" />
          <circle cx="38" cy="33" r="3" fill="#68E1FF" />
          <path d="M32 6v6" stroke="#1452F0" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="32" cy="6" r="3" fill="#F7A800" />
        </svg>
      )}
      <span
        ref={containerRef}
        className={`absolute inset-0 inline-flex items-center justify-center [&>svg]:h-full [&>svg]:w-full ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </span>
  );
}

export function BizziAiWidget({
  config,
  embedded = false,
}: {
  config: AiWidgetConfig;
  embedded?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpenBizzi = () => setOpen(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (open && rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("f2b:open-bizzi", onOpenBizzi);
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("f2b:open-bizzi", onOpenBizzi);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  if (!config.enabled) return null;

  const submitQuery = (raw: string) => {
    const q = raw.trim();
    setOpen(false);
    setQuery("");
    router.push(q ? `/san-pham?q=${encodeURIComponent(q)}` : "/san-pham");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuery(query);
  };

  return (
    <div
      ref={rootRef}
      data-cms-widget="ai-floating"
      className={embedded ? "relative" : "fixed bottom-5 right-5 z-[76]"}
    >
      {/* Floating Chat Box — position: absolute nổi gọn bên trái/trên bong bóng, không đẩy bố cục hay che màn hình */}
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={config.name}
          className="v17-mega absolute bottom-[calc(100%+12px)] right-0 z-[85] w-[min(370px,calc(100vw-28px))] overflow-hidden rounded-[20px] border border-[#0A4BD6]/15 bg-white shadow-[0_30px_70px_-20px_rgba(10,31,77,0.5)]"
        >
          <div className="flex items-center gap-3 bg-gradient-to-br from-[#0A1F4D] to-[#0E2F78] px-4 py-3.5 text-white">
            <span className="grid h-12 w-12 shrink-0 place-items-center bg-transparent">
              <BizziLottieIcon className="h-12 w-12" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-extrabold leading-tight">{config.name}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#C9D6F2]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#4ADE80]" />
                <span className="truncate">{config.tagline}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng trợ lý BIZZI"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 text-xs font-bold text-white transition hover:bg-white/25"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3 bg-white p-4">
            <div className="rounded-[4px_14px_14px_14px] bg-[#EEF3FF] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#0E1A33]">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[#0A35A6]">
                <span>Xin chào anh/chị!</span>
                <span className="v39-ty27" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <p>
                Hỏi BIZZI về sản phẩm, quy cách thùng, thương hiệu hoặc chọn nhanh một gợi ý bên
                dưới.
              </p>
            </div>

            {config.quickPrompts.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {config.quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitQuery(prompt)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#DCE4F2] bg-white px-3 py-2 text-left text-[12.5px] font-medium text-[#1B2B4B] transition hover:border-[#0A4BD6] hover:bg-[#EEF3FF] hover:text-[#0A35A6]"
                  >
                    <span className="line-clamp-1">{prompt}</span>
                    <span aria-hidden="true" className="shrink-0 font-bold text-[#0A4BD6]">
                      →
                    </span>
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-2 pt-1">
              <label htmlFor={`${panelId}-input`} className="sr-only">
                Nhập câu hỏi cho BIZZI AI
              </label>
              <input
                id={`${panelId}-input`}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={config.placeholder}
                className="h-11 min-w-0 flex-1 rounded-xl border border-[#C7D3E8] bg-white px-3.5 text-[13px] text-[#0E1A33] outline-none focus:border-[#0A4BD6]"
              />
              <button
                type="submit"
                aria-label="Gửi câu hỏi cho BIZZI"
                className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#0A4BD6] px-4 text-xs font-bold text-white transition hover:bg-[#082B8A]"
              >
                Gửi
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Nút bong bóng trợ lý AI BIZZI với icon Lottie lớn, không viền, nền trong suốt */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? `Đóng ${config.name}` : `Mở trợ lý ${config.name}`}
        title={`Hỏi ${config.name}`}
        className="group relative inline-flex h-[88px] w-[88px] cursor-pointer items-center justify-center border-0 bg-transparent p-0 transition-transform duration-200 hover:-translate-y-1 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A4BD6]"
      >
        <BizziLottieIcon className="h-[88px] w-[88px] [filter:drop-shadow(0_10px_20px_rgba(10,31,77,0.34))]" />
      </button>
    </div>
  );
}
