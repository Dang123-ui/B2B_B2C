"use client";
// Section 2: `pp27s` — Unified Circular 13-Card GSAP Scroll-driven 3D Coverflow Carousel + Active Center Card.
// - Hợp nhất cả 3 nhóm (Cửa hàng bán lẻ 5 · Quán ăn & bếp 5 · Đối tác 3 = 13 thẻ) thành 1 slider 3D vòng tròn liền mạch:
//   lướt qua thẻ cuối (13) sẽ tự vòng mượt về thẻ đầu (01), lùi qua thẻ đầu tự vòng về thẻ cuối; thanh 3 tab nhảy nhanh & tự đồng bộ.
// - Thẻ KHÔNG active: hiển thị text mặc định (bên trái căn lề trái, bên phải căn lề phải), sắc nét không mờ; nhấp vào để đưa về trung tâm.
// - Thẻ ĐANG active (trung tâm): hiển thị activeHeadline, activeBody & CTA; nhấp vào thẻ active (không kéo) sẽ chuyển hướng tới trang giải pháp theo ngành tương ứng.
// - Mọi thẻ đang hiện đặt ở z > 0 (trước mặt phẳng stage z = 0) để hit-test click chính xác; chặn overscroll-behavior-x + non-passive wheel preventDefault tránh rollback trình duyệt.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { z } from "zod";
import type { Pp27sBlockSchema } from "./landing-schema";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

type Pp27sContent = z.infer<typeof Pp27sBlockSchema>["content"];
type TabItem = Pp27sContent["tabs"][number];
type ModelItem = TabItem["items"][number];
type ViewportMode = "desktop" | "tablet" | "mobile";

interface UnifiedModelEntry {
  item: ModelItem;
  tabId: TabItem["id"];
  tabLabel: string;
  globalIndex: number;
  indexInTab: number;
  tabLength: number;
}

function subscribeViewport(cb: () => void) {
  window.addEventListener("resize", cb, { passive: true });
  return () => window.removeEventListener("resize", cb);
}

function getViewportSnapshot(): ViewportMode {
  const w = window.innerWidth;
  return w >= 1024 ? "desktop" : w >= 768 ? "tablet" : "mobile";
}

function getServerViewportSnapshot(): ViewportMode {
  return "desktop";
}

function ArrowIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dir === "left" ? <path d="M19 12H5M11 6l-6 6 6 6" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
    </svg>
  );
}

/**
 * Shortest signed circular offset so the 13 cards form a seamless balanced 3D loop:
 * sliding past card 13 wraps smoothly to card 01, and cards wrap symmetrically on left & right.
 */
function getCircularOffset(idx: number, activeIdx: number, total: number) {
  if (total <= 1) return 0;
  let diff = idx - activeIdx;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

/**
 * Non-linear 3D fan spacing for the unified circular 13-card slider.
 * All visible cards stay at positive z > 0 (strictly in front of stage z = 0)
 * so every exposed left & right card is 100% clickable across Chrome, Edge, Safari, Firefox.
 */
function computeCardTransform(offset: number, mode: "desktop" | "tablet") {
  const abs = Math.abs(offset);
  const sign = offset < 0 ? -1 : offset > 0 ? 1 : 0;

  if (mode === "tablet") {
    const maxVisible = 3;
    if (abs > maxVisible) {
      return {
        x: sign * 490,
        z: -20,
        rotateY: -sign * 25,
        scale: 0.6,
        opacity: 0,
        zIndex: 1,
        visible: false,
      };
    }
    const tabletX = [0, 205, 335, 430];
    const tabletZ = [90, 50, 22, 8];
    const tabletScale = [0.91, 0.84, 0.77, 0.7];
    return {
      x: sign * (tabletX[abs] ?? 430),
      z: tabletZ[abs] ?? 8,
      rotateY: sign === 0 ? 0 : -sign * Math.min(22, 12 + (abs - 1) * 5),
      scale: tabletScale[abs] ?? 0.7,
      opacity: offset === 0 ? 1 : abs === 1 ? 0.97 : abs === 2 ? 0.93 : 0.88,
      zIndex: 30 - abs * 4,
      visible: true,
    };
  }

  const maxVisible = 4;
  if (abs > maxVisible) {
    return {
      x: sign * 650,
      z: -20,
      rotateY: -sign * 32,
      scale: 0.56,
      opacity: 0,
      zIndex: 1,
      visible: false,
    };
  }

  const desktopX = [0, 255, 405, 515, 600];
  const desktopZ = [120, 70, 35, 15, 5];
  const desktopScale = [0.914, 0.845, 0.78, 0.71, 0.65];
  return {
    x: sign * (desktopX[abs] ?? 600),
    z: desktopZ[abs] ?? 5,
    rotateY: sign === 0 ? 0 : -sign * Math.min(30, 15 + (abs - 1) * 5),
    scale: desktopScale[abs] ?? 0.65,
    opacity: offset === 0 ? 1 : abs === 1 ? 0.97 : abs === 2 ? 0.94 : abs === 3 ? 0.9 : 0.86,
    zIndex: 30 - abs * 4,
    visible: true,
  };
}

export function ModelAccordionSection({ content }: { content: Pp27sContent }) {
  const router = useRouter();

  const { allEntries, tabStartIndices } = useMemo(() => {
    const entries: UnifiedModelEntry[] = [];
    const starts = new Map<TabItem["id"], number>();
    let cursor = 0;

    for (const tab of content.tabs) {
      starts.set(tab.id, cursor);
      tab.items.forEach((item, indexInTab) => {
        entries.push({
          item,
          tabId: tab.id,
          tabLabel: tab.label,
          globalIndex: cursor,
          indexInTab,
          tabLength: tab.items.length,
        });
        cursor += 1;
      });
    }

    return { allEntries: entries, tabStartIndices: starts };
  }, [content.tabs]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const viewportMode = useSyncExternalStore(
    subscribeViewport,
    getViewportSnapshot,
    getServerViewportSnapshot,
  );

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevOffsetsRef = useRef<number[]>([]);
  const progressRef = useRef<HTMLSpanElement>(null);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const manualOverrideRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const lastWheelAtRef = useRef(0);
  const safeIndexRef = useRef(0);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    deltaX: number;
    didDrag: boolean;
    pressedCardIndex: number | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    deltaX: 0,
    didDrag: false,
    pressedCardIndex: null,
  });

  const totalCount = allEntries.length;
  const safeIndex = totalCount > 0 ? ((activeIndex % totalCount) + totalCount) % totalCount : 0;
  const activeEntry = allEntries[safeIndex] ?? allEntries[0];
  const activeTabId = activeEntry?.tabId ?? content.tabs[0]?.id ?? "ban-le";

  useEffect(() => {
    safeIndexRef.current = safeIndex;
  }, [safeIndex]);

  const scrollMobileTo = useCallback(
    (index: number) => {
      if (viewportMode !== "mobile" || !mobileTrackRef.current) return;
      requestAnimationFrame(() => {
        const cardNode = mobileTrackRef.current?.children[index] as HTMLElement | undefined;
        cardNode?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      });
    },
    [viewportMode],
  );

  const goToIndex = useCallback(
    (nextIndex: number, fromUser = true) => {
      if (totalCount === 0) return;
      const wrapped = ((nextIndex % totalCount) + totalCount) % totalCount;
      if (fromUser) manualOverrideRef.current = true;
      setActiveIndex(wrapped);
      if (fromUser) scrollMobileTo(wrapped);
    },
    [totalCount, scrollMobileTo],
  );

  const handleSelectTab = (tabId: TabItem["id"]) => {
    const targetIdx = tabStartIndices.get(tabId) ?? 0;
    goToIndex(targetIdx, true);
  };

  // Seamless circular next/prev across all 13 models (13 -> 01 and 01 -> 13)
  const stepNext = useCallback(() => {
    if (totalCount <= 1) return;
    goToIndex(safeIndexRef.current + 1, true);
  }, [totalCount, goToIndex]);

  const stepPrev = useCallback(() => {
    if (totalCount <= 1) return;
    goToIndex(safeIndexRef.current - 1, true);
  }, [totalCount, goToIndex]);

  const animateCardsToIndex = useCallback(
    (targetIdx: number, mode: "desktop" | "tablet", duration?: number) => {
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const d = duration ?? (reducedMotion ? 0 : 0.54);
      const maxVis = mode === "tablet" ? 3 : 4;

      cardRefs.current.slice(0, totalCount).forEach((el, idx) => {
        if (!el) return;
        const nextOffset = getCircularOffset(idx, targetIdx, totalCount);
        const prevOffset = prevOffsetsRef.current[idx] ?? nextOffset;
        prevOffsetsRef.current[idx] = nextOffset;

        const t = computeCardTransform(nextOffset, mode);
        // If an off-screen card wraps around from far left <-> far right, snap instantaneously while invisible
        const wrappedAcrossHiddenEdge =
          Math.abs(nextOffset - prevOffset) > maxVis + 1 && !t.visible;

        if (wrappedAcrossHiddenEdge || reducedMotion) {
          gsap.set(el, {
            x: t.x,
            z: t.z,
            rotateY: reducedMotion ? 0 : t.rotateY,
            scale: t.scale,
            opacity: t.opacity,
            zIndex: t.zIndex,
          });
          return;
        }

        // If a card enters from the hidden edge on the opposite side of its previous hidden position, position it at its new hidden edge first
        if (Math.abs(nextOffset - prevOffset) > maxVis + 1 && t.visible) {
          const edgeSign = nextOffset > 0 ? 1 : -1;
          const hiddenEdge = computeCardTransform(edgeSign * (maxVis + 1), mode);
          gsap.set(el, {
            x: hiddenEdge.x,
            z: hiddenEdge.z,
            rotateY: hiddenEdge.rotateY,
            scale: hiddenEdge.scale,
            opacity: 0,
            zIndex: hiddenEdge.zIndex,
          });
        }

        gsap.to(el, {
          x: t.x,
          z: t.z,
          rotateY: t.rotateY,
          scale: t.scale,
          opacity: t.opacity,
          zIndex: t.zIndex,
          duration: d,
          ease: "power3.out",
          overwrite: "auto",
        });
      });
    },
    [totalCount],
  );

  // Native non-passive wheel listener: preventDefault() on horizontal swipe blocks browser Back/Forward rollback
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const handleNativeWheel = (e: globalThis.WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      const isHorizontalSwipe = absX > absY && absX > 2;
      const isShiftWheel = e.shiftKey && absY > 2;

      if (!isHorizontalSwipe && !isShiftWheel) return;

      e.preventDefault();

      const delta = isHorizontalSwipe ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 16) return;

      const now = e.timeStamp;
      if (now - lastWheelAtRef.current < 300) return;
      lastWheelAtRef.current = now;

      if (delta > 0) {
        stepNext();
      } else {
        stepPrev();
      }
    };

    stageEl.addEventListener("wheel", handleNativeWheel, { passive: false });
    return () => {
      stageEl.removeEventListener("wheel", handleNativeWheel);
    };
  }, [stepNext, stepPrev]);

  // 1. GSAP 3D Coverflow positioning, progress bar & active card content stagger
  useGSAP(
    () => {
      if (!sectionRef.current || totalCount === 0) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (viewportMode !== "mobile") {
        const mode = viewportMode === "tablet" ? "tablet" : "desktop";
        animateCardsToIndex(safeIndex, mode);
      }

      if (progressRef.current) {
        gsap.to(progressRef.current, {
          scaleX: (safeIndex + 1) / Math.max(1, totalCount),
          duration: reducedMotion ? 0 : 0.42,
          ease: "power2.out",
          overwrite: "auto",
        });
      }

      const activeCardEl = cardRefs.current[safeIndex];
      if (activeCardEl && !reducedMotion) {
        const staggerTargets = activeCardEl.querySelectorAll("[data-cf-active-stagger]");
        if (staggerTargets.length > 0) {
          gsap.fromTo(
            staggerTargets,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.36,
              stagger: 0.055,
              ease: "power2.out",
              overwrite: "auto",
            },
          );
        }
      }
    },
    {
      scope: sectionRef,
      dependencies: [safeIndex, viewportMode, totalCount, animateCardsToIndex],
    },
  );

  // 2. GSAP ScrollTrigger — Non-blocking desktop entrance + calm scroll-driven preview
  useGSAP(
    () => {
      if (!sectionRef.current || !stageRef.current || totalCount <= 1) return;
      const firstGroupEnd = Math.max(0, (content.tabs[0]?.items.length ?? 5) - 1);
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          stageRef.current,
          { opacity: 0.88, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: "power2.out",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 82%",
              once: true,
            },
          },
        );

        const st = ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top 75%",
          end: "bottom 25%",
          onUpdate: (self) => {
            if (manualOverrideRef.current || dragStateRef.current.active) return;
            const mapped = Math.round(self.progress * firstGroupEnd);
            setActiveIndex((prev) => (prev === mapped ? prev : mapped));
          },
          onLeave: () => {
            manualOverrideRef.current = false;
          },
          onLeaveBack: () => {
            manualOverrideRef.current = false;
          },
        });

        return () => {
          st.kill();
        };
      });

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [totalCount, content.tabs] },
  );

  // Mobile horizontal scroll sync across all 13 cards -> automatically syncs active tab & counter
  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || viewportMode !== "mobile") return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let minDist = Infinity;
    Array.from(track.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const childCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    if (closestIdx !== safeIndex) {
      setActiveIndex(closestIdx);
    }
  };

  // Activate a non-active card OR navigate to its solution page ONLY when already active
  const activateOrNavigateCard = useCallback(
    (idx: number) => {
      if (idx !== safeIndexRef.current) {
        goToIndex(idx, true);
        return;
      }
      const targetHref = allEntries[idx]?.item.href;
      if (targetHref) {
        router.push(targetHref);
      }
    },
    [allEntries, goToIndex, router],
  );

  // Interactive Mouse & Touch Drag + Guaranteed Click (non-active -> center; active -> navigate to solution page)
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button")) return;

    const cardNode = target?.closest<HTMLElement>("[data-cf-index]");
    const parsedIdx =
      cardNode?.dataset.cfIndex !== undefined ? Number(cardNode.dataset.cfIndex) : NaN;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      deltaX: 0,
      didDrag: false,
      pressedCardIndex: Number.isInteger(parsedIdx) ? parsedIdx : null,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.didDrag && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
      state.active = false;
      setIsDraggingUI(false);
      return;
    }

    if (!state.didDrag && Math.abs(dx) > 12) {
      state.didDrag = true;
      manualOverrideRef.current = true;
      setIsDraggingUI(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }

    if (!state.didDrag) return;
    state.deltaX = dx;

    const mode = viewportMode === "tablet" ? "tablet" : "desktop";
    const clampedDrag = Math.max(-180, Math.min(180, dx * 0.55));
    cardRefs.current.slice(0, totalCount).forEach((el, idx) => {
      if (!el) return;
      const base = computeCardTransform(getCircularOffset(idx, safeIndex, totalCount), mode);
      if (!base.visible) return;
      gsap.set(el, {
        x: base.x + clampedDrag,
        rotateY: Math.max(-34, Math.min(34, base.rotateY + clampedDrag * 0.04)),
      });
    });
  };

  const finishPointerDrag = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const { didDrag, deltaX, pressedCardIndex } = state;
    state.active = false;
    state.pointerId = null;
    state.deltaX = 0;
    state.didDrag = false;
    state.pressedCardIndex = null;
    setIsDraggingUI(false);

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Clean click (movement <= 12px): non-active -> center; active -> navigate to solution page
    if (!didDrag) {
      if (pressedCardIndex !== null) {
        suppressNextClickRef.current = true;
        requestAnimationFrame(() => {
          suppressNextClickRef.current = false;
        });
        activateOrNavigateCard(pressedCardIndex);
      }
      return;
    }

    suppressNextClickRef.current = true;
    requestAnimationFrame(() => {
      suppressNextClickRef.current = false;
    });

    if (deltaX < -42) {
      stepNext();
    } else if (deltaX > 42) {
      stepPrev();
    } else {
      const mode = viewportMode === "tablet" ? "tablet" : "desktop";
      animateCardsToIndex(safeIndex, mode, 0.35);
    }
  };

  // Fallback click handler (keyboard / mobile / assistive tech)
  const handleCardClick = (idx: number) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    activateOrNavigateCard(idx);
  };

  // Keyboard navigation (ArrowLeft / ArrowRight / Home / End)
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepPrev();
    } else if (e.key === "Home") {
      e.preventDefault();
      goToIndex(0, true);
    } else if (e.key === "End") {
      e.preventDefault();
      goToIndex(totalCount - 1, true);
    }
  };

  if (!activeEntry) return null;

  return (
    <section
      ref={sectionRef}
      id="ban-la-ai"
      data-cms-section="pp27s"
      aria-labelledby="pp27h"
      className="overflow-x-clip bg-white pb-14 pt-[72px]"
    >
      <div className="v17-wrap">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-6">
          <h2
            id="pp27h"
            className="v39-fd m-0 text-[clamp(30px,3.6vw,50px)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#0E1A33]"
          >
            {content.titlePrefix}{" "}
            <em className="not-italic text-[#0A35A6]">{content.titleAccent}</em>
          </h2>
          <p className="m-0 max-w-[420px] text-[15.5px] leading-[1.55] text-[#4A5568]">
            {content.subtitle}
          </p>
        </div>

        {/* 3-Tab Quick-Jump Category Switcher (Synced live with the unified 13-card circular slider) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#0E1A33]/12">
          <div
            className="flex gap-7 overflow-x-auto"
            role="tablist"
            aria-label="Nhóm mô hình kinh doanh"
          >
            {content.tabs.map((tab) => {
              const isSelected = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`pp27-t-${tab.id}`}
                  aria-controls="pp27-unified-panel"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`relative inline-flex shrink-0 cursor-pointer items-baseline gap-2 border-0 bg-transparent pb-3.5 pt-2 text-base font-bold transition ${
                    isSelected ? "text-[#0E1A33]" : "text-[#5B6474] hover:text-[#0E1A33]"
                  }`}
                >
                  {tab.label}
                  <small className="text-xs font-bold text-[#8A93A3]">{tab.items.length}</small>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-[#0A35A6]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <p className="hidden pb-3 text-xs font-semibold text-[#5B6474] lg:block">
            Kéo lướt bằng chuột, bấm thẻ hai bên để xoay vào giữa, bấm thẻ giữa để mở giải pháp
          </p>
        </div>

        {/* Unified Circular 13-Card Carousel Panel */}
        <div
          role="tabpanel"
          id="pp27-unified-panel"
          aria-labelledby={`pp27-t-${activeTabId}`}
          aria-roledescription="carousel"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0A35A6]"
        >
          {/* Desktop & Tablet: Unified Circular 3D Coverflow Stage */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointerDrag}
            onPointerCancel={finishPointerDrag}
            onDragStart={(e) => e.preventDefault()}
            className={`v39-cf-stage relative hidden select-none md:block ${
              isDraggingUI ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {/* 3D Perspective Track (All 13 cards seamlessly circular; visible cards strictly at z > 0) */}
            <div className="v39-cf-viewport relative mx-auto h-[480px] w-full overflow-visible lg:h-[520px]">
              {allEntries.map((entry, idx) => {
                const { item, tabLabel } = entry;
                const offset = getCircularOffset(idx, safeIndex, totalCount);
                const isActive = offset === 0;
                const isLeft = offset < 0;
                const isVisibleNow = computeCardTransform(
                  offset,
                  viewportMode === "tablet" ? "tablet" : "desktop",
                ).visible;
                // Deterministic SSR initial circular transform for activeIndex = 0 (constant per idx so React never clobbers GSAP)
                const ssrInitialT = computeCardTransform(
                  getCircularOffset(idx, 0, totalCount),
                  "desktop",
                );
                const primaryCta = item.primaryCtaLabel ?? content.ctaLabel;
                const headline = item.activeHeadline ?? item.name;
                const body = item.activeBody ?? item.description;

                return (
                  <div
                    key={item.code}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${tabLabel} — ${item.number} ${item.name}`}
                    aria-hidden={!isVisibleNow}
                    data-cf-index={idx}
                    data-cf-card={item.code}
                    data-cf-side={isActive ? "center" : isLeft ? "left" : "right"}
                    data-active={isActive ? "true" : "false"}
                    onClick={() => handleCardClick(idx)}
                    style={{
                      transform: `translate3d(${ssrInitialT.x}px, 0, ${ssrInitialT.z}px) rotateY(${ssrInitialT.rotateY}deg) scale(${ssrInitialT.scale})`,
                      opacity: ssrInitialT.opacity,
                      zIndex: ssrInitialT.zIndex,
                    }}
                    className={`v39-cf-card group absolute left-1/2 top-1/2 -ml-[200px] -mt-[230px] h-[460px] w-[400px] overflow-hidden rounded-[24px] bg-[#0B2545] text-white lg:-ml-[230px] lg:-mt-[250px] lg:h-[500px] lg:w-[460px] ${
                      !isVisibleNow
                        ? "pointer-events-none"
                        : isActive
                          ? "pointer-events-auto cursor-pointer shadow-[0_32px_68px_-20px_rgba(8,22,56,0.68)] ring-1 ring-white/30"
                          : "pointer-events-auto cursor-pointer shadow-[0_18px_40px_-22px_rgba(8,22,56,0.45)] ring-1 ring-white/15 hover:ring-white/45"
                    }`}
                  >
                    {/* Crisp Next.js Image — NEVER blurred on back cards */}
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      fill
                      draggable={false}
                      sizes="(max-width: 1024px) 400px, 460px"
                      style={{ objectPosition: item.objectPosition }}
                      className="pointer-events-none select-none object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />

                    {/* Readable Scrim */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                        isActive
                          ? "bg-gradient-to-t from-[#050E24]/96 via-[#071636]/78 to-[#071636]/18"
                          : "bg-gradient-to-t from-[#061126]/92 via-[#061126]/36 to-[#061126]/8"
                      }`}
                    />

                    {/* Card Content:
                        - Active center card: full activeHeadline, activeBody & CTAs (clicking card navigates to item.href)
                        - Inactive LEFT card (offset < 0): default text aligned LEFT (clicking card moves to center)
                        - Inactive RIGHT card (offset > 0): default text aligned RIGHT (clicking card moves to center) */}
                    {isActive ? (
                      <div className="absolute inset-x-0 bottom-0 z-10 p-6 text-left lg:p-7">
                        <div
                          data-cf-active-stagger
                          className="mb-2 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#CBD8F5]"
                        >
                          <span>{item.number}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans tracking-[0.06em]">{item.name}</span>
                        </div>

                        <h3
                          data-cf-active-stagger
                          className="v39-fd m-0 text-[21px] font-extrabold leading-[1.22] tracking-[-0.02em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] lg:text-[24px]"
                        >
                          {headline}
                        </h3>

                        <p
                          data-cf-active-stagger
                          className="mt-2.5 text-[13.5px] font-normal leading-[1.55] text-[#E6EEFA] lg:text-[14.5px]"
                        >
                          {body}
                        </p>

                        <div
                          data-cf-active-stagger
                          className="mt-4 flex flex-wrap items-center gap-2.5"
                        >
                          <Link
                            href={item.href}
                            prefetch={false}
                            draggable={false}
                            onClick={(e) => e.stopPropagation()}
                            className="v39-sheen inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-extrabold text-[#0A35A6] shadow-sm transition hover:bg-[#EEF3FF]"
                          >
                            {primaryCta}
                            <ArrowIcon dir="right" />
                          </Link>

                          {item.secondaryCtaLabel && item.secondaryCtaHref && (
                            <Link
                              href={item.secondaryCtaHref}
                              prefetch={false}
                              draggable={false}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex h-10 items-center rounded-full border border-white/50 bg-white/12 px-4 text-xs font-bold text-white transition hover:border-white hover:bg-white/22"
                            >
                              {item.secondaryCtaLabel}
                            </Link>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`absolute inset-x-0 bottom-0 z-10 p-5 ${
                          isLeft ? "text-left" : "text-right"
                        }`}
                      >
                        <div className={isLeft ? "mr-auto max-w-[230px]" : "ml-auto max-w-[230px]"}>
                          <span className="mb-1.5 block font-mono text-xs font-extrabold tracking-[0.14em] text-white/85">
                            {item.number}
                          </span>
                          <h3 className="v39-fd m-0 text-[21px] font-extrabold leading-[1.18] tracking-[-0.02em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] lg:text-[23px]">
                            {item.name}
                          </h3>
                          <p className="mt-1.5 text-[12.5px] font-medium leading-[1.42] text-[#E3E9F7]">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile: Seamless 13-Card Touch-Driven Horizontal Snap Carousel */}
          <div
            ref={mobileTrackRef}
            onScroll={handleMobileScroll}
            className="v39-cf-mobile-track flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-3 md:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {allEntries.map((entry, idx) => {
              const { item } = entry;
              const offset = getCircularOffset(idx, safeIndex, totalCount);
              const isActive = offset === 0;
              const isLeft = offset < 0;
              const primaryCta = item.primaryCtaLabel ?? content.ctaLabel;
              const headline = item.activeHeadline ?? item.name;
              const body = item.activeBody ?? item.description;

              return (
                <div
                  key={item.code}
                  onClick={() => handleCardClick(idx)}
                  className="relative h-[430px] w-[86vw] max-w-[360px] shrink-0 snap-center cursor-pointer overflow-hidden rounded-[22px] bg-[#0B2545] text-white shadow-lg ring-1 ring-white/20"
                >
                  <Image
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    fill
                    draggable={false}
                    sizes="86vw"
                    style={{ objectPosition: item.objectPosition }}
                    className="pointer-events-none object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${
                      isActive
                        ? "bg-gradient-to-t from-[#050E24]/96 via-[#071636]/78 to-[#071636]/18"
                        : "bg-gradient-to-t from-[#061126]/92 via-[#061126]/32 to-transparent"
                    }`}
                  />

                  {isActive ? (
                    <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-left">
                      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#CBD8F5]">
                        <span>{item.number}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{item.name}</span>
                      </div>
                      <h3 className="v39-fd m-0 text-[19px] font-extrabold leading-[1.22] text-white">
                        {headline}
                      </h3>
                      <p className="mt-2 text-[13px] leading-[1.52] text-[#E6EEFA]">{body}</p>
                      <div className="mt-3.5 flex flex-wrap items-center gap-2">
                        <Link
                          href={item.href}
                          prefetch={false}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#0A35A6]"
                        >
                          {primaryCta}
                          <ArrowIcon dir="right" />
                        </Link>
                        {item.secondaryCtaLabel && item.secondaryCtaHref && (
                          <Link
                            href={item.secondaryCtaHref}
                            prefetch={false}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex min-h-[40px] items-center rounded-full border border-white/50 bg-white/12 px-3.5 text-xs font-bold text-white"
                          >
                            {item.secondaryCtaLabel}
                          </Link>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`absolute inset-x-0 bottom-0 z-10 p-4 ${
                        isLeft ? "text-left" : "text-right"
                      }`}
                    >
                      <span className="mb-1 block font-mono text-xs font-bold text-white/85">
                        {item.number}
                      </span>
                      <h3 className="v39-fd m-0 text-[21px] font-extrabold leading-tight text-white">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-[#E3E9F7]">{item.description}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Unified Circular 13-Model Progress & Pagination Bar (Stable non-jumping layout on mobile & desktop) */}
          <div
            aria-live="polite"
            className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#DCE4F2] bg-[#F8FAFD] px-4 py-3.5 sm:px-5"
          >
            {/* Row 1: Fixed single-line counter + model label (truncate prevents layout jumps) */}
            <div className="flex min-w-0 items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="shrink-0 font-mono text-xs font-extrabold tabular-nums text-[#0E1A33]">
                  {String(safeIndex + 1).padStart(2, "0")}{" "}
                  <span className="text-[#8A93A3]">/ {String(totalCount).padStart(2, "0")}</span>
                </span>
                <span className="truncate text-xs font-bold text-[#4A5568]">
                  {activeEntry.tabLabel} — {activeEntry.item.name}
                </span>
              </div>

              {/* Single-line 13 Pagination Dots on desktop/tablet right side */}
              <div
                className="hidden shrink-0 flex-nowrap items-center gap-1.5 sm:flex"
                role="group"
                aria-label="Chọn nhanh trong 13 mô hình"
              >
                {allEntries.map((entry, idx) => {
                  const active = idx === safeIndex;
                  const isGroupBoundary = idx > 0 && entry.indexInTab === 0;
                  return (
                    <button
                      key={entry.item.code}
                      type="button"
                      onClick={() => goToIndex(idx, true)}
                      aria-label={`${entry.tabLabel}: ${entry.item.name}`}
                      aria-current={active ? "true" : undefined}
                      title={`${entry.tabLabel} · ${entry.item.name}`}
                      className={`h-2 shrink-0 cursor-pointer rounded-full transition-all ${
                        isGroupBoundary ? "ml-1.5" : ""
                      } ${
                        active
                          ? "w-6 bg-[#0A35A6]"
                          : entry.tabId === activeTabId
                            ? "w-2 bg-[#9BB4E3] hover:bg-[#0A35A6]/70"
                            : "w-2 bg-[#D0DAEB] hover:bg-[#0A35A6]/60"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Row 2: Full-width smooth GSAP Progress Bar (always visible & fixed position on mobile + desktop) */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4F2]"
            >
              <span
                ref={progressRef}
                style={{
                  transform: `scaleX(${1 / Math.max(1, totalCount)})`,
                }}
                className="block h-full w-full origin-left rounded-full bg-[#0A35A6]"
              />
            </div>

            {/* Row 3 (Mobile only): Single non-wrapping centered row of 13 dots — zero line-wrapping or jumping */}
            <div
              className="flex flex-nowrap items-center justify-center gap-1.5 sm:hidden"
              role="group"
              aria-label="Chọn nhanh trong 13 mô hình"
            >
              {allEntries.map((entry, idx) => {
                const active = idx === safeIndex;
                const isGroupBoundary = idx > 0 && entry.indexInTab === 0;
                return (
                  <button
                    key={entry.item.code}
                    type="button"
                    onClick={() => goToIndex(idx, true)}
                    aria-label={`${entry.tabLabel}: ${entry.item.name}`}
                    aria-current={active ? "true" : undefined}
                    className={`h-2 shrink-0 cursor-pointer rounded-full transition-all ${
                      isGroupBoundary ? "ml-1" : ""
                    } ${
                      active
                        ? "w-5 bg-[#0A35A6]"
                        : entry.tabId === activeTabId
                          ? "w-2 bg-[#9BB4E3]"
                          : "w-2 bg-[#D0DAEB]"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
