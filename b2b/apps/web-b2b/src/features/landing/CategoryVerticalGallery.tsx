"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { VerticalGalleryCategory } from "./category-gallery-data";
import "./category-vertical-gallery.css";

export interface CategoryVerticalGalleryProps {
  eyebrow: string;
  titlePrefix: string;
  titleAccent: string;
  viewAllLabel: string;
  viewAllHref: string;
  categories: VerticalGalleryCategory[];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const k = clamp01(t);
  return 1 - Math.pow(1 - k, 3);
}

/**
 * 5-slot food-advertising choreography relative to center of visual stage:
 *  slot 0: Hero product (center foreground, z=30)
 *  slot 1: Inner-left supporting product (mid depth, z=22)
 *  slot 2: Inner-right supporting product (mid depth, z=22)
 *  slot 3: Outer-left supporting product (back depth, z=14)
 *  slot 4: Outer-right supporting product (back depth, z=14)
 */
const SKU_SLOTS = [
  {
    role: "is-hero",
    startDelay: 0.0,
    xDesktop: 0,
    yDesktop: -4,
    xMobile: 0,
    yMobile: -4,
    rot: 0,
    baseScale: 0.64,
    activeScale: 1.18,
    parallax: 10,
  },
  {
    role: "is-mid",
    startDelay: 0.14,
    xDesktop: -116,
    yDesktop: 14,
    xMobile: -72,
    yMobile: 8,
    rot: -7.5,
    baseScale: 0.45,
    activeScale: 0.94,
    parallax: 5,
  },
  {
    role: "is-mid",
    startDelay: 0.22,
    xDesktop: 116,
    yDesktop: 12,
    xMobile: 72,
    yMobile: 6,
    rot: 7.5,
    baseScale: 0.45,
    activeScale: 0.94,
    parallax: 5,
  },
  {
    role: "is-outer",
    startDelay: 0.32,
    xDesktop: -206,
    yDesktop: 28,
    xMobile: -122,
    yMobile: 20,
    rot: -13,
    baseScale: 0.36,
    activeScale: 0.8,
    parallax: -5,
  },
  {
    role: "is-outer",
    startDelay: 0.4,
    xDesktop: 206,
    yDesktop: 26,
    xMobile: 122,
    yMobile: 18,
    rot: 13,
    baseScale: 0.36,
    activeScale: 0.8,
    parallax: -5,
  },
] as const;

export function CategoryVerticalGallery({
  eyebrow,
  titlePrefix,
  titleAccent,
  viewAllLabel,
  viewAllHref,
  categories,
}: CategoryVerticalGalleryProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const count = categories.length;

  // Mutable animation state for 60 FPS continuous GSAP/RAF updates (zero per-frame React re-renders)
  const animRef = useRef({
    targetPos: 0,
    currentPos: 0,
    reportedIndex: 0,
    pointerX: 0,
    pointerY: 0,
    smoothPx: 0,
    smoothPy: 0,
    dragging: false,
    dragStartY: 0,
    dragStartScrollY: 0,
    dragMovedPx: 0,
    inView: false,
  });

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Scroll smoothly to a specific category index in the vertical runway
  const jumpToCategory = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(count - 1, index));
      if (reducedMotion || count <= 1) {
        setActiveIndex(clamped);
        animRef.current.targetPos = clamped;
        animRef.current.currentPos = clamped;
        return;
      }
      const el = sectionRef.current;
      if (!el || typeof window === "undefined") {
        setActiveIndex(clamped);
        return;
      }
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const frac = clamped / (count - 1);
      window.scrollTo({
        top: top + maxScroll * frac,
        behavior: "smooth",
      });
    },
    [count, reducedMotion],
  );

  // Auto-keep active category chip visible in the compact top strip
  useEffect(() => {
    const tab = tabRefs.current[activeIndex];
    if (tab && typeof tab.scrollIntoView === "function") {
      tab.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeIndex]);

  // GSAP ScrollTrigger + continuous 60 FPS 3-Cards-Per-Viewport Vertical Gallery engine
  useEffect(() => {
    if (reducedMotion || count === 0) return;
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    if (!sectionEl || !stageEl) return;

    let cancelled = false;
    let rafId = 0;
    let cleanupTrigger: (() => void) | null = null;

    const applyLayoutFrame = (pos: number, px: number, py: number) => {
      const stageW = stageEl.clientWidth || 1200;
      const stageH = stageEl.clientHeight || 660;
      const isMobile = stageW < 768;

      // Calibrated directly to Framer CMS Vertical Gallery (3 cards clearly visible per viewport!):
      //  - Desktop: Center ~54% height / ~84% width; above & below ~27% height / ~54% width
      //  - Mobile: Sleek compact horizontal teaser strips (~82px) above & below + spacious editorial center (~360px)
      const gap = isMobile ? 10 : 16;
      const expandedH = isMobile
        ? Math.min(392, Math.max(336, stageH * 0.62))
        : Math.min(410, Math.max(300, stageH * 0.54));
      const collapsedH = isMobile
        ? Math.min(90, Math.max(76, stageH * 0.16))
        : Math.min(195, Math.max(142, stageH * 0.27));

      const expandedW = isMobile ? stageW * 0.94 : Math.min(1080, stageW * 0.84);
      const collapsedW = isMobile ? stageW * 0.84 : Math.min(690, stageW * 0.54);

      const heights: number[] = new Array(count);
      const focuses: number[] = new Array(count);

      for (let i = 0; i < count; i++) {
        const dist = Math.abs(i - pos);
        const f = smoothstep(1.0, 0.0, dist);
        focuses[i] = f;
        heights[i] = collapsedH + (expandedH - collapsedH) * f;
      }

      // Compute cumulative vertical centers so adjacent cards stay seamlessly locked with `gap`
      const centers: number[] = new Array(count);
      let cursorY = 0;
      for (let i = 0; i < count; i++) {
        centers[i] = cursorY + heights[i] / 2;
        cursorY += heights[i] + gap;
      }

      // Center active card cleanly at viewport middle (when pos=0 or pos=N-1, still frames neighbor cleanly!)
      const i0 = Math.max(0, Math.min(count - 1, Math.floor(pos)));
      const i1 = Math.max(0, Math.min(count - 1, Math.ceil(pos)));
      const frac = pos - i0;
      const focalY = centers[i0] + (centers[i1] - centers[i0]) * frac;

      for (let i = 0; i < count; i++) {
        const slotEl = slotRefs.current[i];
        if (!slotEl) continue;

        const d = i - pos;
        const absD = Math.abs(d);
        const f = focuses[i];

        if (absD > 2.8) {
          slotEl.style.visibility = "hidden";
          continue;
        }
        slotEl.style.visibility = "visible";

        const h = heights[i];
        const w = collapsedW + (expandedW - collapsedW) * f;
        const yOffset = centers[i] - focalY;

        slotEl.style.width = `${w.toFixed(1)}px`;
        slotEl.style.height = `${h.toFixed(1)}px`;
        slotEl.style.opacity = "1";
        slotEl.style.zIndex = `${Math.round(10 + f * 20)}`;
        slotEl.style.transform = `translate3d(-50%, calc(-50% + ${yOffset.toFixed(1)}px), 0)`;

        // Details panel (brands + lead SKU + CTA) fades & rises smoothly ONLY when expanding into center
        const detailsEl = slotEl.querySelector<HTMLElement>("[data-vg-details]");
        if (detailsEl) {
          const detailP = easeOutCubic(clamp01((f - 0.42) / 0.48));
          detailsEl.style.opacity = `${detailP.toFixed(3)}`;
          detailsEl.style.maxHeight = `${Math.round(detailP * (isMobile ? 150 : 240))}px`;
          detailsEl.style.transform = `translate3d(0, ${((1 - detailP) * 12).toFixed(1)}px, 0)`;
          detailsEl.style.pointerEvents = detailP > 0.55 ? "auto" : "none";
        }

        // Studio plinth shadow & spotlight intensity
        const shadowEl = slotEl.querySelector<HTMLElement>("[data-vg-shadow]");
        if (shadowEl) {
          const shScale = 0.52 + 0.54 * f;
          shadowEl.style.opacity = `${(isMobile ? 0.65 * f : 0.18 + 0.66 * f).toFixed(3)}`;
          shadowEl.style.transform = `translate3d(calc(-50% + ${(px * 6 * f).toFixed(1)}px), 0, 0) scaleX(${shScale.toFixed(3)})`;
        }

        const sheenEl = slotEl.querySelector<HTMLElement>("[data-vg-sheen]");
        if (sheenEl) {
          sheenEl.style.opacity = `${(0.45 + 0.55 * f).toFixed(3)}`;
        }

        // 5-Product depth-layered fan-out animation
        // On mobile: collapsed hero rests cleanly on the right of the horizontal teaser strip,
        // then glides down-center as the card expands so all 5 SKUs form a crisp ad-studio pyramid BELOW copy!
        const mobileStageCenterY = h * 0.22;
        const mobileCollapsedHeroX = Math.max(82, w * 0.34);
        const mobileMidSpread = Math.min(66, w * 0.2);
        const mobileOuterSpread = Math.min(114, w * 0.34);

        const skuNodes = slotEl.querySelectorAll<HTMLElement>("[data-vg-sku-slot]");
        skuNodes.forEach((node) => {
          const slotIdx = Number(node.dataset.vgSkuSlot ?? "0");
          const cfg = SKU_SLOTS[slotIdx] ?? SKU_SLOTS[0];

          if (slotIdx === 0) {
            const easedF = easeOutCubic(f);
            const heroScale = isMobile
              ? 0.58 + (1.06 - 0.58) * easedF
              : cfg.baseScale + (cfg.activeScale - cfg.baseScale) * easedF;
            const targetX = isMobile
              ? mobileCollapsedHeroX * (1 - easedF)
              : 24 * (1 - f) + px * cfg.parallax * f;
            const targetY = isMobile
              ? mobileStageCenterY * easedF
              : cfg.yDesktop * f + py * cfg.parallax * 0.55 * f;
            node.style.opacity = "1";
            node.style.transform = `translate3d(calc(-50% + ${targetX.toFixed(1)}px), calc(-50% + ${targetY.toFixed(1)}px), 0) scale(${heroScale.toFixed(3)})`;
          } else {
            const p = easeOutCubic(clamp01((f - cfg.startDelay) / (1 - cfg.startDelay)));
            const sign = slotIdx % 2 === 1 ? -1 : 1;
            const destX = isMobile
              ? sign * (slotIdx <= 2 ? mobileMidSpread : mobileOuterSpread)
              : cfg.xDesktop;
            const destY = isMobile
              ? mobileStageCenterY + (slotIdx <= 2 ? 12 : 22)
              : cfg.yDesktop;
            const curX = destX * p + (isMobile ? 0 : px * cfg.parallax * p);
            const curY = isMobile
              ? mobileStageCenterY + 18 * (1 - p) + (slotIdx <= 2 ? 12 : 22) * p
              : 20 * (1 - p) + destY * p + py * cfg.parallax * 0.5 * p;
            const curScale = isMobile
              ? (slotIdx <= 2 ? 0.5 + 0.44 * p : 0.42 + 0.42 * p)
              : cfg.baseScale + (cfg.activeScale - cfg.baseScale) * p;
            const curRot = cfg.rot * p;
            const maxOpacity = slotIdx >= 3 ? 0.94 : 1;

            node.style.opacity = `${(p * maxOpacity).toFixed(3)}`;
            node.style.transform = `translate3d(calc(-50% + ${curX.toFixed(1)}px), calc(-50% + ${curY.toFixed(1)}px), 0) rotate(${curRot.toFixed(2)}deg) scale(${curScale.toFixed(3)})`;
          }
        });
      }
    };

    // Initial paint immediately at index 0
    applyLayoutFrame(0, 0, 0);

    // Setup GSAP ScrollTrigger (scrubs native scroll cleanly with zero hijacking)
    void (async () => {
      try {
        const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);

        const trigger = ScrollTrigger.create({
          trigger: sectionEl,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => {
            animRef.current.targetPos = self.progress * Math.max(0, count - 1);
          },
        });

        animRef.current.targetPos = trigger.progress * Math.max(0, count - 1);
        animRef.current.currentPos = animRef.current.targetPos;

        cleanupTrigger = () => trigger.kill();
      } catch {
        const onScroll = () => {
          const rect = sectionEl.getBoundingClientRect();
          const max = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
          const progress = clamp01(-rect.top / max);
          animRef.current.targetPos = progress * Math.max(0, count - 1);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
        cleanupTrigger = () => window.removeEventListener("scroll", onScroll);
      }
    })();

    const observer = new IntersectionObserver(
      (entries) => {
        animRef.current.inView = Boolean(entries[0]?.isIntersecting);
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(sectionEl);

    const resizeObserver = new ResizeObserver(() => {
      applyLayoutFrame(
        animRef.current.currentPos,
        animRef.current.smoothPx,
        animRef.current.smoothPy,
      );
    });
    resizeObserver.observe(stageEl);

    let lastTime = performance.now();
    const tick = (now: number) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(tick);

      const st = animRef.current;
      if (!st.inView) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const posLerp = 1 - Math.exp(-dt * 12.5);
      st.currentPos += (st.targetPos - st.currentPos) * posLerp;

      const ptrLerp = 1 - Math.exp(-dt * 8.0);
      st.smoothPx += (st.pointerX - st.smoothPx) * ptrLerp;
      st.smoothPy += (st.pointerY - st.smoothPy) * ptrLerp;

      const nearest = Math.max(0, Math.min(count - 1, Math.round(st.currentPos)));
      if (nearest !== st.reportedIndex) {
        st.reportedIndex = nearest;
        setActiveIndex(nearest);
      }

      applyLayoutFrame(st.currentPos, st.smoothPx, st.smoothPy);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanupTrigger?.();
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, [count, reducedMotion]);

  // Keyboard navigation (ArrowUp / ArrowDown)
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        jumpToCategory(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        jumpToCategory(activeIndex - 1);
      }
    },
    [activeIndex, jumpToCategory],
  );

  // Pointer drag + parallax on gallery stage
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement)?.closest("a, button")) return;
    if (reducedMotion || count <= 1) return;
    const st = animRef.current;
    st.dragging = true;
    st.dragStartY = e.clientY;
    st.dragStartScrollY = window.scrollY;
    st.dragMovedPx = 0;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    animRef.current.pointerX = Math.max(-1, Math.min(1, nx));
    animRef.current.pointerY = Math.max(-1, Math.min(1, ny));

    const st = animRef.current;
    if (!st.dragging) return;
    const dy = e.clientY - st.dragStartY;
    st.dragMovedPx = Math.max(st.dragMovedPx, Math.abs(dy));
    window.scrollTo(0, st.dragStartScrollY - dy * 1.45);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = animRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }
    if (st.dragMovedPx > 18) {
      const snapped = Math.max(0, Math.min(count - 1, Math.round(st.targetPos)));
      jumpToCategory(snapped);
    }
  };

  const handleStagePointerLeave = () => {
    animRef.current.pointerX = 0;
    animRef.current.pointerY = 0;
  };

  if (count === 0) return null;

  const activeCategory = categories[activeIndex] ?? categories[0];
  const runwayStyle: CSSProperties | undefined = reducedMotion
    ? undefined
    : { height: `${100 + Math.max(1, count - 1) * 34}vh` };

  return (
    <section
      ref={sectionRef}
      id="giai-phap-san-pham"
      data-cms-section="k19s"
      aria-labelledby="h-k19"
      className={`f2b-vg-section ${reducedMotion ? "is-static" : ""}`}
      style={runwayStyle}
    >
      <div className="f2b-vg-sticky">
        <div className="f2b-vg-inner">
          {/* Editorial Header */}
          <div className="f2b-vg-header">
            <div>
              <span className="v17-eyebrow">{eyebrow}</span>
              <h2 id="h-k19" className="v39-fd f2b-vg-heading">
                {titlePrefix} <em className="not-italic text-[#0A35A6]">{titleAccent}</em>
              </h2>
            </div>

            <div className="f2b-vg-header-right">
              <Link href={viewAllHref} className="f2b-vg-viewall">
                {viewAllLabel}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Full-Width Vertical Gallery Stage (3 Sharp-Corner Cards Visible Per Viewport) */}
          {!reducedMotion ? (
            <div
              ref={stageRef}
              tabIndex={0}
              role="region"
              aria-label="Thư viện dọc 13 ngành hàng thực phẩm FOOD2BIZ"
              onKeyDown={handleKeyDown}
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerLeave={handleStagePointerLeave}
              className={`f2b-vg-stage ${isDragging ? "is-dragging" : ""}`}
            >
              <div className="f2b-vg-track">
                {categories.map((cat, idx) => {
                  const isCenter = idx === activeIndex;
                  const cardStyle = {
                    background: cat.palette.bgGradient,
                    "--vg-spotlight": cat.palette.spotlightColor,
                    "--vg-accent": cat.palette.accentColor,
                  } as CSSProperties;

                  return (
                    <div
                      key={cat.slug}
                      ref={(el) => {
                        slotRefs.current[idx] = el;
                      }}
                      className="f2b-vg-card-slot"
                    >
                      <div
                        data-vg-card={cat.slug}
                        data-vg-active={isCenter ? "true" : "false"}
                        onClick={() => {
                          if (!isCenter && animRef.current.dragMovedPx < 12) {
                            jumpToCategory(idx);
                          }
                        }}
                        className={`f2b-vg-card ${isCenter ? "is-center" : ""}`}
                        style={cardStyle}
                      >
                        <div className="f2b-vg-card-sheen" data-vg-sheen aria-hidden="true" />
                        <div className="f2b-vg-card-floor" aria-hidden="true" />

                        <div className="f2b-vg-card-content">
                          {/* Left Copy Block */}
                          <div className="f2b-vg-card-copy">
                            <span className="f2b-vg-card-meta-row">
                              <span>{String(idx + 1).padStart(2, "0")}</span>
                              <span aria-hidden="true">·</span>
                              <span>{cat.count} mã sản phẩm</span>
                            </span>
                            <h3 className="v39-fd f2b-vg-card-title">{cat.name}</h3>

                            <div className="f2b-vg-card-details" data-vg-details>
                              {cat.brands.length > 0 && (
                                <div className="f2b-vg-brand-chips">
                                  {cat.brands.map((brand) => (
                                    <span key={brand} className="f2b-vg-brand-chip">
                                      {brand}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {cat.leadProduct && (
                                <p className="f2b-vg-lead-sku">Nổi bật: {cat.leadProduct}</p>
                              )}
                              <Link
                                href={cat.href}
                                prefetch={false}
                                className="f2b-vg-cta"
                                onClick={(e) => e.stopPropagation()}
                              >
                                Khám phá sản phẩm
                                <span aria-hidden="true">→</span>
                              </Link>
                            </div>
                          </div>

                          {/* Right 5-Product Layered Advertising Showcase */}
                          <div className="f2b-vg-visual" aria-hidden="true">
                            <div className="f2b-vg-plinth-shadow" data-vg-shadow />
                            {cat.skus.map((sku, skuIdx) => {
                              const slot = SKU_SLOTS[skuIdx] ?? SKU_SLOTS[0];
                              return (
                                <div
                                  key={`${cat.slug}-${sku.code}`}
                                  data-vg-sku-slot={skuIdx}
                                  className={`f2b-vg-sku ${slot.role}`}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={sku.imageUrl}
                                    alt={sku.name}
                                    loading={idx < 3 ? "eager" : "lazy"}
                                    decoding="async"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Accessible Reduced-Motion Static 5-Product Showcase */
            <>
              <div
                className="f2b-vg-cat-strip"
                role="tablist"
                aria-label="13 ngành hàng FOOD2BIZ"
                onKeyDown={handleKeyDown}
              >
                {categories.map((cat, idx) => (
                  <button
                    key={cat.slug}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    onClick={() => jumpToCategory(idx)}
                    className={`f2b-vg-cat-tab ${idx === activeIndex ? "is-active" : ""}`}
                  >
                    <span>{cat.name}</span>
                    <span className="f2b-vg-cat-tab-count">{cat.count}</span>
                  </button>
                ))}
              </div>
              <div
                className="f2b-vg-static-showcase"
                style={
                  {
                    background: activeCategory.palette.bgGradient,
                    "--vg-spotlight": activeCategory.palette.spotlightColor,
                    "--vg-accent": activeCategory.palette.accentColor,
                  } as CSSProperties
                }
              >
                <div className="f2b-vg-card-sheen" aria-hidden="true" />
                <div className="f2b-vg-card-floor" aria-hidden="true" />
                <div className="f2b-vg-card-content" style={{ minHeight: 410 }}>
                  <div className="f2b-vg-card-copy">
                    <span className="f2b-vg-card-meta-row">
                      <span>{String(activeIndex + 1).padStart(2, "0")}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeCategory.count} mã sản phẩm</span>
                    </span>
                    <h3 className="v39-fd f2b-vg-card-title">{activeCategory.name}</h3>
                    <div className="f2b-vg-brand-chips">
                      {activeCategory.brands.map((brand) => (
                        <span key={brand} className="f2b-vg-brand-chip">
                          {brand}
                        </span>
                      ))}
                    </div>
                    {activeCategory.leadProduct && (
                      <p className="f2b-vg-lead-sku">Nổi bật: {activeCategory.leadProduct}</p>
                    )}
                    <Link href={activeCategory.href} prefetch={false} className="f2b-vg-cta">
                      Khám phá sản phẩm
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>

                  <div className="f2b-vg-visual" aria-hidden="true">
                    <div className="f2b-vg-plinth-shadow" />
                    {activeCategory.skus.map((sku, skuIdx) => {
                      const slot = SKU_SLOTS[skuIdx] ?? SKU_SLOTS[0];
                      return (
                        <div
                          key={sku.code}
                          className={`f2b-vg-sku ${slot.role}`}
                          style={{
                            transform: `translate3d(calc(-50% + ${slot.xDesktop}px), calc(-50% + ${slot.yDesktop}px), 0) rotate(${slot.rot}deg) scale(${slot.activeScale})`,
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={sku.imageUrl} alt={sku.name} loading="lazy" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Semantic SSR & Screen-Reader Catalog Links for all 13 categories */}
      <nav aria-label="Danh mục 13 ngành hàng FOOD2BIZ" className="sr-only">
        <ul>
          {categories.map((cat) => (
            <li key={cat.slug}>
              <Link href={cat.href} prefetch={false}>
                {cat.name} ({cat.count} mã) — {cat.brandsLabel}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
