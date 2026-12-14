"use client";
// Hero Banner Carousel chuẩn FOOD2BIZ v17 (`bn17`) — hỗ trợ đủ 6 slide cấu hình từ CMS:
// - Responsive <picture> (desktopImageUrl / mobileImageUrl), thứ tự, bật/tắt, durationMs theo từng slide
// - Auto-rotating slides với thanh tiến độ rAF mượt + Play/Pause + pause khi hover + phím mũi tên + touch swipe
// - Ken Burns background zoom (`bnkb`), Count-Up cubic ease-out số liệu thật từ API, Typewriter Bizzy chat,
//   Pillars slide-in (`sl17`) và Campaign highlight cards (Slides 2/5/6 — 0 giá công khai)
// - Đúng 1 thẻ <h1> duy nhất trên slide đầu (an toàn tuyệt đối cho SEO)
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HeroSlideConfig } from "./landing-schema";

export interface HeroLiveMetrics {
  products: number;
  brands: number;
  origins: number;
  vat: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function AnimatedCounter({
  target,
  suffix,
  active,
}: {
  target: number;
  suffix: string;
  active: boolean;
}) {
  const [val, setVal] = useState(target);

  useEffect(() => {
    if (!active || prefersReducedMotion()) return;
    let raf = 0;
    const start = performance.now();
    const duration = 1100;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      setVal(Math.round(target * eased));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);

  const displayVal = active ? val : target;

  return (
    <b className="font-mono text-[clamp(36px,4.2vw,58px)] font-extrabold leading-none tracking-tight tabular-nums">
      {displayVal}
      {suffix}
    </b>
  );
}

function TypewriterBizzyChat({
  lines,
  active,
}: {
  lines: NonNullable<HeroSlideConfig["chatLines"]>;
  active: boolean;
}) {
  const [visibleCount, setVisibleCount] = useState(lines.length);
  const [typedText, setTypedText] = useState<string[]>(() => lines.map((l) => l.text));
  const [thinkingIdx, setThinkingIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!active || prefersReducedMotion()) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const runLine = (idx: number) => {
      if (cancelled || idx >= lines.length) return;
      const line = lines[idx];
      if (line.sender === "agent") {
        setThinkingIdx(idx);
        setVisibleCount(idx + 1);
        timers.push(
          setTimeout(() => {
            if (cancelled) return;
            setThinkingIdx(null);
            let k = 0;
            const typeStep = () => {
              if (cancelled) return;
              k = Math.min(line.text.length, k + 3);
              setTypedText((prev) => {
                const next = [...prev];
                next[idx] = line.text.slice(0, k);
                return next;
              });
              if (k < line.text.length) {
                timers.push(setTimeout(typeStep, 22));
              } else {
                timers.push(setTimeout(() => runLine(idx + 1), 500));
              }
            };
            typeStep();
          }, 650),
        );
      } else {
        setVisibleCount(idx + 1);
        let k = 0;
        const typeStep = () => {
          if (cancelled) return;
          k = Math.min(line.text.length, k + 2);
          setTypedText((prev) => {
            const next = [...prev];
            next[idx] = line.text.slice(0, k);
            return next;
          });
          if (k < line.text.length) {
            timers.push(setTimeout(typeStep, 32));
          } else {
            timers.push(setTimeout(() => runLine(idx + 1), 400));
          }
        };
        typeStep();
      }
    };

    timers.push(
      setTimeout(() => {
        if (cancelled) return;
        setVisibleCount(0);
        setTypedText(lines.map(() => ""));
        setThinkingIdx(null);
        timers.push(setTimeout(() => runLine(0), 250));
      }, 0),
    );
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [active, lines]);

  return (
    <div className="ml-auto grid w-full max-w-[460px] gap-2.5" aria-hidden="true">
      {lines.slice(0, visibleCount).map((line, i) => {
        const isThinking = thinkingIdx === i;
        const isLastActive = i === visibleCount - 1 && !isThinking;
        if (line.sender === "me") {
          return (
            <p
              key={i}
              className="justify-self-end max-w-[86%] rounded-2xl rounded-br-sm bg-[#0A4BD6] px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
            >
              <span className={isLastActive ? "v17-tw-cursor" : ""}>{typedText[i]}</span>
            </p>
          );
        }
        return (
          <p
            key={i}
            className="justify-self-start max-w-[92%] rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-sm text-[#0B1B33] shadow-lg"
          >
            {isThinking ? (
              <span className="v17-typing-dots text-xs font-bold text-[#5E6B85]">● ● ●</span>
            ) : (
              <>
                <b className="mb-0.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#0A4BD6]">
                  Bizzy
                </b>
                <span className={isLastActive ? "v17-tw-cursor" : ""}>{typedText[i]}</span>
              </>
            )}
          </p>
        );
      })}
    </div>
  );
}

export function HeroCarousel({
  slides: rawSlides,
  metrics,
  ariaLabel = "Giới thiệu FUDII B2B",
}: {
  slides: HeroSlideConfig[];
  metrics: HeroLiveMetrics;
  ariaLabel?: string;
}) {
  const slides = useMemo(
    () => rawSlides.filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [rawSlides],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const isPaused = userPaused || hoverPaused;
  const currentSlide = slides[safeIndex];

  const goTo = useCallback(
    (idx: number) => {
      if (slides.length === 0) return;
      const next = (idx + slides.length) % slides.length;
      elapsedRef.current = 0;
      setProgress(0);
      setActiveIndex(next);
    },
    [slides.length],
  );

  useEffect(() => {
    if (slides.length <= 1 || isPaused || prefersReducedMotion()) return;
    let raf = 0;
    let last = performance.now();
    const duration = currentSlide?.durationMs ?? 7000;

    const tick = (now: number) => {
      elapsedRef.current += now - last;
      last = now;
      const ratio = Math.min(1, elapsedRef.current / duration);
      setProgress(ratio);
      if (ratio >= 1) {
        goTo(safeIndex + 1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [currentSlide?.durationMs, goTo, isPaused, safeIndex, slides.length]);

  if (slides.length === 0) return null;

  const resolveStatValue = (stat: NonNullable<HeroSlideConfig["stats"]>[number]): number => {
    const live = metrics[stat.key];
    return live > 0 ? live : stat.fallbackValue;
  };

  return (
    <section
      data-cms-section="bn17"
      aria-label={ariaLabel}
      tabIndex={0}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") goTo(safeIndex + 1);
        if (e.key === "ArrowLeft") goTo(safeIndex - 1);
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (Math.abs(dx) > 40) goTo(safeIndex + (dx < 0 ? 1 : -1));
        touchStartX.current = null;
      }}
      className="v17-bn17 focus-visible:outline-none"
    >
      {slides.map((slide, idx) => {
        const isActive = idx === safeIndex;
        const HeadingTag = idx === 0 ? "h1" : "h2";

        if (slide.visualKind === "artwork") {
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="trang chiếu"
              aria-label={`${idx + 1}/${slides.length}: ${slide.tabLabel}`}
              aria-hidden={!isActive}
              className={`v17-bn17-slide v17-bn20-artwork ${isActive ? "is-active" : ""}`}
            >
              <Link
                href={slide.primaryCta.href}
                tabIndex={isActive ? 0 : -1}
                className="relative z-10 flex h-full w-full flex-col items-center justify-center bg-[#0B2545] px-4 pb-16 pt-4 md:block md:bg-white md:p-0"
              >
                <HeadingTag className="sr-only">
                  {slide.titlePrefix} {slide.titleAccent}
                </HeadingTag>
                <picture className="block h-auto w-full overflow-hidden rounded-2xl shadow-xl md:h-full md:rounded-none md:shadow-none">
                  <source media="(max-width: 700px)" srcSet={slide.mobileImageUrl} />
                  <img
                    src={slide.desktopImageUrl}
                    alt={slide.imageAlt || slide.tabLabel}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="block h-auto w-full object-contain md:h-full md:object-cover md:object-center"
                  />
                </picture>
                <span className="mt-4 grid w-full gap-1.5 text-left text-white md:hidden">
                  <b className="text-xl font-extrabold leading-tight">
                    {slide.titlePrefix} {slide.titleAccent}
                  </b>
                  <small className="text-sm text-white/80">{slide.description}</small>
                  <em className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-white px-4 py-2 text-xs font-extrabold not-italic text-[#0B2545]">
                    {slide.primaryCta.label} →
                  </em>
                </span>
              </Link>
            </div>
          );
        }

        return (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="trang chiếu"
            aria-label={`${idx + 1}/${slides.length}: ${slide.tabLabel}`}
            aria-hidden={!isActive}
            className={`v17-bn17-slide ${isActive ? "is-active" : ""}`}
          >
            <picture>
              <source media="(max-width: 700px)" srcSet={slide.mobileImageUrl} />
              <img
                src={slide.desktopImageUrl}
                alt={slide.imageAlt}
                aria-hidden={slide.imageAlt === "" ? true : undefined}
                fetchPriority={idx === 0 ? "high" : "low"}
                loading={idx === 0 ? "eager" : "lazy"}
                className="v17-bn17-bg"
              />
            </picture>

            <div className="v17-wrap relative z-10 grid h-full min-h-[470px] items-center gap-8 pb-20 pt-10 lg:min-h-[540px] lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
              {/* Left Copy */}
              <div>
                <span className="v17-bn17-anim-k inline-flex items-center gap-2 rounded-full border border-[#9DBBFF]/35 bg-[#9DBBFF]/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#9DBBFF]">
                  {slide.eyebrow}
                </span>
                <HeadingTag className="v17-bn17-anim-h mt-4 max-w-[19ch] text-[clamp(30px,3.6vw,48px)] font-extrabold leading-[1.1] tracking-tight text-white">
                  {slide.titlePrefix}{" "}
                  <em className="not-italic text-[#7FB0FF]">{slide.titleAccent}</em>
                  {slide.titleSuffix}
                </HeadingTag>
                <p className="v17-bn17-anim-p mt-4 max-w-[52ch] text-base leading-relaxed text-white/85">
                  {slide.description}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={slide.primaryCta.href}
                    tabIndex={isActive ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0A4BD6] px-6 text-sm font-bold text-white shadow-lg transition hover:bg-[#0839A8]"
                  >
                    {slide.primaryCta.label} →
                  </Link>
                  <Link
                    href={slide.secondaryCta.href}
                    tabIndex={isActive ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                  >
                    {slide.secondaryCta.label}
                  </Link>
                </div>
              </div>

              {/* Right Visual */}
              <div className="relative flex items-center justify-end">
                {slide.visualKind === "stats" && slide.stats && (
                  <ul
                    aria-label="Số liệu danh mục chính"
                    className="grid w-full max-w-[460px] grid-cols-2 gap-y-5"
                  >
                    {slide.stats.map((st, sIdx) => (
                      <li
                        key={st.key}
                        style={{ animationDelay: `${0.18 + sIdx * 0.1}s` }}
                        className="v17-bn17-stat grid gap-1 border-l-2 border-white/25 pl-5"
                      >
                        <span className={sIdx === 3 ? "text-[#9DBBFF]" : "text-white"}>
                          <AnimatedCounter
                            target={resolveStatValue(st)}
                            suffix={st.suffix}
                            active={isActive}
                          />
                        </span>
                        <span className="text-sm text-white/80">{st.label}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {slide.visualKind === "bizzy_chat" && slide.chatLines && (
                  <TypewriterBizzyChat lines={slide.chatLines} active={isActive} />
                )}

                {slide.visualKind === "pillars" && slide.pillars && (
                  <ul className="grid w-full max-w-[460px] gap-3">
                    {slide.pillars.map((pl, pIdx) => (
                      <li
                        key={pl.title}
                        style={{ animationDelay: `${0.15 + pIdx * 0.1}s` }}
                        className="v17-bn17-pillar flex items-start gap-3.5 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md"
                      >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0A4BD6] text-sm font-extrabold text-white">
                          0{pIdx + 1}
                        </span>
                        <div>
                          <b className="block text-sm font-bold text-white">{pl.title}</b>
                          <p className="mt-0.5 text-xs leading-relaxed text-white/80">
                            {pl.subtitle}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {slide.visualKind === "campaign" && (
                  <div className="v17-bn17-pillar w-full max-w-[460px] rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-md">
                    {slide.campaignBadge && (
                      <span className="inline-flex items-center rounded-full bg-[#F7A800] px-3 py-1 text-xs font-extrabold text-[#0A1F4D]">
                        {slide.campaignBadge}
                      </span>
                    )}
                    {slide.campaignHighlights && slide.campaignHighlights.length > 0 && (
                      <ul className="mt-4 space-y-3 text-sm text-white/90">
                        {slide.campaignHighlights.map((item, hIdx) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#0A4BD6] text-[11px] font-bold text-white">
                              {hIdx + 1}
                            </span>
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Bottom 6-Slide Progress Bars & Play/Pause Controls */}
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 z-20">
          <div className="v17-wrap flex items-center gap-3">
            <div
              className="grid flex-1 gap-2.5"
              style={{ gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))` }}
            >
              {slides.map((s, idx) => {
                const isDone = idx < safeIndex;
                const isCur = idx === safeIndex;
                const scale = isDone ? 1 : isCur ? progress : 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    aria-label={`Xem trang ${idx + 1}: ${s.tabLabel}`}
                    className={`grid gap-1.5 text-left text-[11.5px] font-semibold transition ${
                      isCur || isDone ? "text-white" : "text-white/65 hover:text-white"
                    }`}
                  >
                    <span className="hidden truncate drop-shadow-sm md:block">{s.tabLabel}</span>
                    <em className="block h-[3px] w-full overflow-hidden rounded-full bg-white/25 not-italic">
                      <i
                        className="block h-full origin-left bg-[#F7A800]"
                        style={{ transform: `scaleX(${scale})` }}
                      />
                    </em>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? "Phát tiếp banner" : "Tạm dừng banner"}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 bg-white/15 text-xs text-white backdrop-blur-sm transition hover:bg-white/25"
            >
              {userPaused ? "▶" : "❚❚"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
