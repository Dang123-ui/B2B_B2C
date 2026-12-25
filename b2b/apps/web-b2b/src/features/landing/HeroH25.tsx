"use client";
// Section 1: `h25` — Interactive Cinematic 2.5D Hero (FOOD2BIZ).
// Kiến trúc layer tự nhiên bằng pixel thật (nền sâu nhất = ảnh hero gốc, không layer sky rời):
// - z:1  Base Hero gốc (`hero.webp` / `hero.jpg`) + `01-building-left` + `02-building-bottom`
// - z:5  Navy readability scrim
// - z:10 Description — giữ nguyên 100% vị trí baseline, nằm DƯỚI `03-person-left`; hover vào để làm mờ lớp tay/áo và đọc rõ 100%
// - z:12 Layer `03-person-left.webp` (full alpha thật)
// - z:15 PrimaryHeadline ("Nguồn hàng phù hợp.") dịch sang phải — nằm DƯỚI `04-person-right`; hover vào để làm mờ tay áo và đọc rõ 100%
// - z:18 Layer `04-person-right.webp` (full alpha thật)
// - z:20 Layer `05-handshake.webp` (full alpha thật — GSAP ScrollTrigger zoom to 2.15x & giữ nổi bật giữa khung khi cuộn xuống)
// - z:22 Cinematic rim lighting & soft vignette
// - z:26 SecondaryHeadline ("Kinh doanh hiệu quả.") màu vàng thương hiệu, 100% foreground
// - z:30 ForegroundUI (CTA & 4 chỉ số, nằm ngoài CameraRig, 0px parallax)
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { z } from "zod";
import { CountUpNumber } from "./CountUpNumber";
import type { H25BlockSchema } from "./landing-schema";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

type H25Content = z.infer<typeof H25BlockSchema>["content"];

export interface HeroLiveMetrics {
  products: number;
  imported: number;
  origins: number;
  brands: number;
  suppliers: number;
  customers: number;
}

const PERSPECTIVE = 1200;
const IMG_W = 1600;
const IMG_H = 900;
// Exact normalized coordinates of the two clasping hands (05-handshake.webp) inside the 1600x900 master frame
const HANDSHAKE_IMG_X = 0.48;
const HANDSHAKE_IMG_Y = 0.517;

const HERO_LAYERS = {
  baseWebp: "/images/v39/hero/hero.webp",
  buildingLeft: "/images/v39/hero/layers/01-building-left.webp",
  buildingBottom: "/images/v39/hero/layers/02-building-bottom.webp",
  personLeft: "/images/v39/hero/layers/03-person-left.webp",
  personRight: "/images/v39/hero/layers/04-person-right.webp",
  handshake: "/images/v39/hero/layers/05-handshake.webp",
} as const;

const SCALE_BASE = ((PERSPECTIVE - -400) / PERSPECTIVE) * 1.05;
const SCALE_BLDG_LEFT = ((PERSPECTIVE - -240) / PERSPECTIVE) * 1.03;
const SCALE_BLDG_BOTTOM = ((PERSPECTIVE - -160) / PERSPECTIVE) * 1.025;
const SCALE_HUMAN = (PERSPECTIVE - 100) / PERSPECTIVE;

/**
 * Computes cover geometry for the 1600x900 multi-layer scene so the central handshake
 * (48%, 51.7%) stays dead-centered on EVERY viewport (mobile portrait, tablet, laptop, desktop)
 * while still covering 100% of the container with zero edge gaps.
 */
function computeCoverRect(containerW: number, containerH: number) {
  const scale = Math.max(containerW / IMG_W, containerH / IMG_H);
  const w = IMG_W * scale;
  const h = IMG_H * scale;

  const rawLeft = containerW * 0.5 - w * HANDSHAKE_IMG_X;
  const rawTop = containerH * 0.48 - h * HANDSHAKE_IMG_Y;

  const left = Math.max(containerW - w, Math.min(0, rawLeft));
  const top = Math.max(containerH - h, Math.min(0, rawTop));

  return { left, top, width: w, height: h, scale };
}

/** Clean sleeve silhouette bounds of 04-person-right.webp (in 1600x900 px) at image Y. */
function rightPersonSleeveRangeAtImageY(yImg: number): { left: number; right: number } {
  const clampedY = Math.max(210, Math.min(420, yImg));
  const left = 1270 - (clampedY - 220) * 1.82;
  const right = 1482 - (clampedY - 220) * 1.24;
  return { left, right };
}

/** Measures the exact bounding rect of the "p" glyph in "hợp" via Range API without splitting semantic text nodes. */
function measureTargetPGlyphRect(container: HTMLElement): DOMRect | null {
  const textNode = container.firstChild;
  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return null;
  const text = textNode.textContent ?? "";
  const match = /hợp/i.exec(text);
  if (!match) return null;
  const pIndex = match.index + 2;
  const range = document.createRange();
  range.setStart(textNode, pIndex);
  range.setEnd(textNode, pIndex + 1);
  return range.getBoundingClientRect();
}

export function HeroH25({ content, metrics }: { content: H25Content; metrics: HeroLiveMetrics }) {
  const sectionRef = useRef<HTMLElement>(null);

  // Outer opacity containers for smooth hover X-ray reveal of occluded typography
  const leftPersonLayerRef = useRef<HTMLDivElement>(null);
  const rightPersonLayerRef = useRef<HTMLDivElement>(null);
  const handshakeLayerRef = useRef<HTMLDivElement>(null);
  const handshakeScrimRef = useRef<HTMLDivElement>(null);

  // Synchronized Dolly & CameraRig refs across layered planes
  const bgDollyRef = useRef<HTMLDivElement>(null);
  const bgCameraRef = useRef<HTMLDivElement>(null);
  const leftPersonDollyRef = useRef<HTMLDivElement>(null);
  const leftPersonCameraRef = useRef<HTMLDivElement>(null);
  const rightPersonDollyRef = useRef<HTMLDivElement>(null);
  const rightPersonCameraRef = useRef<HTMLDivElement>(null);
  const handshakeDollyRef = useRef<HTMLDivElement>(null);
  const handshakeCameraRef = useRef<HTMLDivElement>(null);

  // Dedicated entrance wrappers (zero conflict with mouse quickTo & ScrollTrigger!)
  const baseEnterRef = useRef<HTMLDivElement>(null);
  const buildingLeftEnterRef = useRef<HTMLDivElement>(null);
  const buildingBottomEnterRef = useRef<HTMLDivElement>(null);
  const leftPersonEnterRef = useRef<HTMLDivElement>(null);
  const rightPersonEnterRef = useRef<HTMLDivElement>(null);
  const handshakeEnterRef = useRef<HTMLDivElement>(null);

  // Inner GSAP mouse/scroll parallax wrappers
  const baseMotionRef = useRef<HTMLDivElement>(null);
  const buildingLeftMotionRef = useRef<HTMLDivElement>(null);
  const buildingBottomMotionRef = useRef<HTMLDivElement>(null);
  const leftPersonMotionRef = useRef<HTMLDivElement>(null);
  const rightPersonMotionRef = useRef<HTMLDivElement>(null);
  const handshakeMotionRef = useRef<HTMLDivElement>(null);
  const handshakeScrollZoomRef = useRef<HTMLDivElement>(null);

  const primaryLineRef = useRef<HTMLSpanElement>(null);
  const secondaryLineRef = useRef<HTMLElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const foregroundUiRef = useRef<HTMLDivElement>(null);
  const debugOverlayRef = useRef<HTMLDivElement>(null);

  const resolveMetric = (m: H25Content["metrics"][number]) => {
    if (m.mode === "override" && typeof m.overrideValue === "number") {
      return m.overrideValue;
    }
    const val = metrics[m.key];
    return val > 0 ? val : m.fallbackValue;
  };

  const productMetric = content.metrics.find((m) => m.key === "products");
  const resolvedProductCount = productMetric
    ? resolveMetric(productMetric)
    : metrics.products > 0
      ? metrics.products
      : 130;
  const secondaryCtaText = content.secondaryCtaLabel.replace(
    /\{count\}/g,
    String(resolvedProductCount),
  );

  const handleOpenWho = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("f2b:open-who"));
    }
  };

  const primaryRevealTimerRef = useRef<number | null>(null);
  const descRevealTimerRef = useRef<number | null>(null);
  const primaryRevealedRef = useRef(false);
  const descRevealedRef = useRef(false);

  // Interactive hover/tap X-ray reveal: hovering (desktop) or tapping (mobile) occluded text softly fades the overlapping person layer
  const handleRevealPrimary = (revealed: boolean) => {
    primaryRevealedRef.current = revealed;
    if (primaryRevealTimerRef.current !== null) {
      window.clearTimeout(primaryRevealTimerRef.current);
      primaryRevealTimerRef.current = null;
    }
    if (!rightPersonLayerRef.current) return;
    gsap.to(rightPersonLayerRef.current, {
      opacity: revealed ? 0.18 : 1,
      duration: 0.34,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const handleTogglePrimaryTap = () => {
    if (typeof window === "undefined") return;
    const isTouch = window.matchMedia?.("(hover: none), (pointer: coarse)").matches;
    if (!isTouch) return;
    const next = !primaryRevealedRef.current;
    handleRevealPrimary(next);
    if (next) {
      primaryRevealTimerRef.current = window.setTimeout(() => handleRevealPrimary(false), 2800);
    }
  };

  const handleRevealDescription = (revealed: boolean) => {
    descRevealedRef.current = revealed;
    if (descRevealTimerRef.current !== null) {
      window.clearTimeout(descRevealTimerRef.current);
      descRevealTimerRef.current = null;
    }
    const targets = [leftPersonLayerRef.current, handshakeLayerRef.current].filter(
      (el): el is HTMLDivElement => Boolean(el),
    );
    if (targets.length === 0) return;
    gsap.to(targets, {
      opacity: revealed ? 0.14 : 1,
      duration: 0.34,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const handleToggleDescriptionTap = () => {
    if (typeof window === "undefined") return;
    const isTouch = window.matchMedia?.("(hover: none), (pointer: coarse)").matches;
    if (!isTouch) return;
    const next = !descRevealedRef.current;
    handleRevealDescription(next);
    if (next) {
      descRevealTimerRef.current = window.setTimeout(() => handleRevealDescription(false), 2800);
    }
  };

  useEffect(() => {
    return () => {
      if (primaryRevealTimerRef.current !== null) {
        window.clearTimeout(primaryRevealTimerRef.current);
      }
      if (descRevealTimerRef.current !== null) {
        window.clearTimeout(descRevealTimerRef.current);
      }
    };
  }, []);

  // Sync unified 1600x900 cover geometry + desktop right-shift for Primary & Secondary Headline
  // so "p" in "hợp." sits naturally behind the real diagonal sleeve edge of 04-person-right.webp.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const isDevDebug =
      process.env.NODE_ENV !== "production" &&
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("heroDebug") === "1";

    const updateGeometry = () => {
      const rect = section.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) return;

      const cover = computeCoverRect(w, h);
      section.style.setProperty("--hero-cover-left", `${cover.left.toFixed(2)}px`);
      section.style.setProperty("--hero-cover-top", `${cover.top.toFixed(2)}px`);
      section.style.setProperty("--hero-cover-w", `${cover.width.toFixed(2)}px`);
      section.style.setProperty("--hero-cover-h", `${cover.height.toFixed(2)}px`);
      // Match Z-plane transform-origin exactly to viewport perspective-origin (50%, 50%)
      // so translateZ(z) * scale((P-z)/P) produces 0.00px layer drift on every aspect ratio!
      section.style.setProperty("--hero-origin-x", `${(w * 0.5 - cover.left).toFixed(2)}px`);
      section.style.setProperty("--hero-origin-y", `${(h * 0.5 - cover.top).toFixed(2)}px`);

      const isDesktop = w >= 1024;
      const isTablet = w >= 768 && w < 1024;
      const primaryEl = primaryLineRef.current;
      const secondaryEl = secondaryLineRef.current;

      if (!isDesktop && !isTablet) {
        section.style.setProperty("--hero-headline-shift-x", "0px");
        return;
      }

      if (primaryEl && secondaryEl) {
        section.style.setProperty("--hero-headline-shift-x", "0px");
        const pNeutral = measureTargetPGlyphRect(primaryEl);
        if (!pNeutral || pNeutral.width <= 0) return;
        const line1Neutral = primaryEl.getBoundingClientRect();
        const line2Neutral = secondaryEl.getBoundingClientRect();
        const maxLineRight = Math.max(line1Neutral.right, line2Neutral.right);

        const pTopHero = pNeutral.top - rect.top;
        const pBotHero = pNeutral.bottom - rect.top;
        const pTopImgY = (pTopHero - cover.top) / cover.scale;
        const pBotImgY = (pBotHero - cover.top) / cover.scale;

        // Align diagonal sleeve edge cleanly over "p" while keeping "h" & "ợ" clear in open sky
        const topSleeve = rightPersonSleeveRangeAtImageY(pTopImgY + 4);
        const botSleeve = rightPersonSleeveRangeAtImageY(pBotImgY - 6);
        const sleeveMidImg = (topSleeve.left + botSleeve.left) * 0.5;
        const sleeveLeftHero = cover.left + sleeveMidImg * cover.scale;
        const sleeveRightHero =
          cover.left + (Math.min(topSleeve.right, botSleeve.right) - 12) * cover.scale;

        const desiredPLeftHero = Math.min(
          sleeveLeftHero - (isDesktop ? 4 : 2),
          Math.max(sleeveLeftHero - 12, sleeveRightHero - pNeutral.width - 6),
        );
        const currentPLeftHero = pNeutral.left - rect.left;
        let shiftX = desiredPLeftHero - currentPLeftHero;

        const maxShiftRight = Math.max(0, w - (maxLineRight - rect.left) - 24);
        shiftX = Math.max(0, Math.min(shiftX, maxShiftRight));
        if (isTablet) {
          shiftX = Math.min(shiftX, 120);
        }

        section.style.setProperty("--hero-headline-shift-x", `${shiftX.toFixed(1)}px`);

        if (isDevDebug && debugOverlayRef.current && descRef.current) {
          const pFinal = measureTargetPGlyphRect(primaryEl);
          const dFinal = descRef.current.getBoundingClientRect();
          debugOverlayRef.current.classList.remove("hidden");
          debugOverlayRef.current.textContent = `HERO DEBUG | ${Math.round(w)}x${Math.round(h)} | shiftX=${shiftX.toFixed(1)}px | p=[${pFinal ? Math.round(pFinal.left - rect.left) : "?"},${pFinal ? Math.round(pFinal.top - rect.top) : "?"}] | desc=[${Math.round(dFinal.left - rect.left)},${Math.round(dFinal.top - rect.top)}]`;
        }
      }
    };

    updateGeometry();
    const ro = new ResizeObserver(() => updateGeometry());
    ro.observe(section);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => updateGeometry()).catch(() => {});
    }

    return () => {
      ro.disconnect();
    };
  }, [content.titleLine1, content.titleAccent]);

  // GSAP Motion System:
  // 1. Impressive Staggered Layer Entrance (Buildings rise -> Two Partners reach in -> Handshake locks in -> Typography cascades)
  // 2. Interactive 3D Mouse Camera + Differential Z Parallax
  // 3. Prominent GSAP Scroll Zoom on layer 05-handshake (2.15x counter-drift zoom staying boldly centered)
  useGSAP(
    () => {
      const section = sectionRef.current;
      const dollyNodes = [
        bgDollyRef.current,
        leftPersonDollyRef.current,
        rightPersonDollyRef.current,
        handshakeDollyRef.current,
      ].filter((n): n is HTMLDivElement => Boolean(n));

      const cameraNodes = [
        bgCameraRef.current,
        leftPersonCameraRef.current,
        rightPersonCameraRef.current,
        handshakeCameraRef.current,
      ].filter((n): n is HTMLDivElement => Boolean(n));

      const humanMotionNodes = [
        leftPersonMotionRef.current,
        rightPersonMotionRef.current,
        handshakeMotionRef.current,
      ].filter((n): n is HTMLDivElement => Boolean(n));

      if (!section || dollyNodes.length === 0 || cameraNodes.length === 0) return;

      const mm = gsap.matchMedia();

      // Unified GSAP Motion System (Desktop + Tablet + Mobile):
      // - Dedicated `*EnterRef` wrappers handle choreographed layer entrance (ZERO conflict with `dollyNodes` ScrollTrigger!)
      // - `dollyNodes` & `handshakeScrollZoomRef` are owned exclusively by ScrollTrigger for rock-solid scroll zoom.
      // - Pointer 3D camera parallax runs only on >=768px non-touch devices.
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const vw = window.innerWidth;
        const isDesktop = vw >= 1024;
        const isTablet = vw >= 768 && vw < 1024;
        const enterScale = isDesktop ? 1 : isTablet ? 0.68 : 0.42;
        const scrollFactor = isDesktop ? 1 : isTablet ? 0.65 : 0.48;

        // 1. Choreographed 6-Layer Entrance (~2.4s, pure GPU transforms on dedicated wrappers)
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        // Beat 1: Architecture glides into frame cleanly
        if (buildingLeftEnterRef.current) {
          tl.fromTo(
            buildingLeftEnterRef.current,
            { x: -190 * enterScale, y: -125 * enterScale, scale: 1.08, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.25, ease: "power3.out" },
            0.06,
          );
        }
        if (buildingBottomEnterRef.current) {
          tl.fromTo(
            buildingBottomEnterRef.current,
            { x: 65 * enterScale, y: 185 * enterScale, scale: 1.08, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.3, ease: "power3.out" },
            0.2,
          );
        }

        // Beat 2: Two partners reach in symmetrically from opposite corners (zero ghosting behind them)
        if (leftPersonEnterRef.current) {
          tl.fromTo(
            leftPersonEnterRef.current,
            { x: -240 * enterScale, y: 165 * enterScale, scale: 0.94, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.25, ease: "power3.out" },
            0.52,
          );
        }
        if (rightPersonEnterRef.current) {
          tl.fromTo(
            rightPersonEnterRef.current,
            { x: 240 * enterScale, y: -165 * enterScale, scale: 0.94, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.25, ease: "power3.out" },
            0.52,
          );
        }

        // Beat 3: Handshake locks in naturally at the center meeting point (48% 51.7%)
        if (handshakeEnterRef.current) {
          tl.fromTo(
            handshakeEnterRef.current,
            { scale: 0.82, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.85, ease: "power3.out" },
            1.18,
          );
        }

        // Beat 4: Base hero sky illuminates smoothly AFTER layers are locked at final coordinates -> 0 ghosting!
        if (baseEnterRef.current) {
          tl.fromTo(
            baseEnterRef.current,
            { scale: 1.04, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.95, ease: "power2.inOut" },
            1.55,
          );
        }

        // LCP-safe typography & ForegroundUI cascade (never starts at opacity 0 on SSR!)
        if (primaryLineRef.current) {
          tl.fromTo(
            primaryLineRef.current,
            { y: 20 * enterScale, opacity: 0.88 },
            { y: 0, opacity: 1, duration: 0.95, ease: "power3.out" },
            0.3,
          );
        }
        if (secondaryLineRef.current) {
          tl.fromTo(
            secondaryLineRef.current,
            { y: 24 * enterScale, opacity: 0.88 },
            { y: 0, opacity: 1, duration: 1.0, ease: "power3.out" },
            0.5,
          );
        }
        if (descRef.current) {
          tl.fromTo(
            descRef.current,
            { y: 14 * enterScale, opacity: 0.88 },
            { y: 0, opacity: 1, duration: 0.95, ease: "power3.out" },
            0.72,
          );
        }
        if (foregroundUiRef.current) {
          tl.fromTo(
            foregroundUiRef.current,
            { y: 16 * enterScale, opacity: 0.88 },
            { y: 0, opacity: 1, duration: 0.95, ease: "power3.out" },
            0.9,
          );
        }

        // 2. Interactive 3D Camera + Differential Z Parallax
        //    - Desktop / fine pointer: responds directly to pointer movement
        //    - Mobile / touch (no mouse cursor): smooth autonomous cinematic 3D camera drift (Lissajous orbit)
        const isTouchOrMobile =
          vw < 768 || window.matchMedia("(hover: none), (pointer: coarse)").matches;
        const factor = isDesktop ? 1 : isTablet ? 0.65 : 0.88;

        const camRotXList = cameraNodes.map((n) =>
          gsap.quickTo(n, "rotationX", { duration: 0.78, ease: "power3.out" }),
        );
        const camRotYList = cameraNodes.map((n) =>
          gsap.quickTo(n, "rotationY", { duration: 0.78, ease: "power3.out" }),
        );

        const baseX = baseMotionRef.current
          ? gsap.quickTo(baseMotionRef.current, "x", { duration: 0.86, ease: "power3.out" })
          : null;
        const baseY = baseMotionRef.current
          ? gsap.quickTo(baseMotionRef.current, "y", { duration: 0.86, ease: "power3.out" })
          : null;
        const blX = buildingLeftMotionRef.current
          ? gsap.quickTo(buildingLeftMotionRef.current, "x", {
              duration: 0.8,
              ease: "power3.out",
            })
          : null;
        const blY = buildingLeftMotionRef.current
          ? gsap.quickTo(buildingLeftMotionRef.current, "y", {
              duration: 0.8,
              ease: "power3.out",
            })
          : null;
        const bbX = buildingBottomMotionRef.current
          ? gsap.quickTo(buildingBottomMotionRef.current, "x", {
              duration: 0.78,
              ease: "power3.out",
            })
          : null;
        const bbY = buildingBottomMotionRef.current
          ? gsap.quickTo(buildingBottomMotionRef.current, "y", {
              duration: 0.78,
              ease: "power3.out",
            })
          : null;

        // Lockstep human parallax across 03-person-left + 04-person-right + 05-handshake -> 0 wrist disconnect
        const humanXList = humanMotionNodes.map((n) =>
          gsap.quickTo(n, "x", { duration: 0.72, ease: "power3.out" }),
        );
        const humanYList = humanMotionNodes.map((n) =>
          gsap.quickTo(n, "y", { duration: 0.72, ease: "power3.out" }),
        );

        const h1PrimaryX = primaryLineRef.current
          ? gsap.quickTo(primaryLineRef.current, "x", { duration: 0.76, ease: "power3.out" })
          : null;
        const h1PrimaryY = primaryLineRef.current
          ? gsap.quickTo(primaryLineRef.current, "y", { duration: 0.76, ease: "power3.out" })
          : null;
        const h1SecX = secondaryLineRef.current
          ? gsap.quickTo(secondaryLineRef.current, "x", { duration: 0.74, ease: "power3.out" })
          : null;
        const h1SecY = secondaryLineRef.current
          ? gsap.quickTo(secondaryLineRef.current, "y", { duration: 0.74, ease: "power3.out" })
          : null;
        const descX = descRef.current
          ? gsap.quickTo(descRef.current, "x", { duration: 0.8, ease: "power3.out" })
          : null;
        const descY = descRef.current
          ? gsap.quickTo(descRef.current, "y", { duration: 0.8, ease: "power3.out" })
          : null;

        const applyPointer = (nx: number, ny: number) => {
          const rotY = nx * 2.5 * factor;
          const rotX = -ny * 1.7 * factor;
          for (const fn of camRotYList) fn(rotY);
          for (const fn of camRotXList) fn(rotX);

          baseX?.(-nx * 3.5 * factor);
          baseY?.(-ny * 2.5 * factor);

          blX?.(-nx * 9 * factor);
          blY?.(-ny * 6.5 * factor);

          bbX?.(-nx * 13 * factor);
          bbY?.(-ny * 9.5 * factor);

          const hDx = nx * 16 * factor;
          const hDy = ny * 11 * factor;
          for (const fn of humanXList) fn(hDx);
          for (const fn of humanYList) fn(hDy);

          h1PrimaryX?.(nx * 4.5 * factor);
          h1PrimaryY?.(ny * 3 * factor);
          h1SecX?.(nx * 6.5 * factor);
          h1SecY?.(ny * 4 * factor);

          descX?.(nx * 2.5 * factor);
          descY?.(ny * 1.8 * factor);
        };

        let cleanupMotion: (() => void) | null = null;
        if (isTouchOrMobile) {
          // Autonomous floating 3D camera drift on mobile/touch (pauses when hero scrolls offscreen!)
          let inView = true;
          let elapsed = 0;
          const startAt = performance.now();

          const io =
            typeof IntersectionObserver !== "undefined"
              ? new IntersectionObserver(
                  (entries) => {
                    inView = Boolean(entries[0]?.isIntersecting);
                  },
                  { threshold: 0.05 },
                )
              : null;
          io?.observe(section);

          const onTick = () => {
            if (!inView) return;
            elapsed = (performance.now() - startAt) / 1000;
            // Smoothly ramp in as the entrance finishes (~1.2s -> 2.6s)
            const ramp = Math.min(1, Math.max(0, (elapsed - 1.1) / 1.4));
            if (ramp <= 0) return;
            const t = elapsed - 1.1;
            const nx = Math.sin(t * 0.78) * 0.92 * ramp;
            const ny = Math.cos(t * 0.52) * 0.78 * ramp;
            applyPointer(nx, ny);
          };

          gsap.ticker.add(onTick);
          cleanupMotion = () => {
            gsap.ticker.remove(onTick);
            io?.disconnect();
          };
        } else {
          const onPointerMove = (e: PointerEvent) => {
            if (e.pointerType === "touch") return;
            const r = section.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) return;
            const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
            const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
            applyPointer(nx, ny);
          };

          const onPointerLeave = () => {
            applyPointer(0, 0);
          };

          section.addEventListener("pointermove", onPointerMove, { passive: true });
          section.addEventListener("pointerleave", onPointerLeave, { passive: true });
          cleanupMotion = () => {
            section.removeEventListener("pointermove", onPointerMove);
            section.removeEventListener("pointerleave", onPointerLeave);
          };
        }

        // 3. ScrollTrigger: subtle scene dolly + BOLD GSAP zoom on layer 05-handshake (Desktop + Mobile!)
        // Counter-drifts downward so the zoomed handshake stays prominently framed as user scrolls!
        const scrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom top",
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        });

        scrollTl.to(
          dollyNodes,
          {
            scale: 1 + 0.06 * scrollFactor,
            y: -14 * scrollFactor,
            ease: "none",
          },
          0,
        );

        if (buildingLeftMotionRef.current) {
          scrollTl.to(
            buildingLeftMotionRef.current,
            { yPercent: -3.2 * scrollFactor, ease: "none" },
            0,
          );
        }
        if (buildingBottomMotionRef.current) {
          scrollTl.to(
            buildingBottomMotionRef.current,
            { yPercent: 3.4 * scrollFactor, ease: "none" },
            0,
          );
        }

        if (handshakeScrollZoomRef.current) {
          scrollTl.to(
            handshakeScrollZoomRef.current,
            {
              scale: 1 + 1.15 * scrollFactor,
              y: 205 * scrollFactor,
              ease: "none",
            },
            0,
          );
        }
        if (handshakeScrimRef.current) {
          scrollTl.to(handshakeScrimRef.current, { opacity: 0, ease: "none" }, 0);
        }

        const refreshTimer = window.setTimeout(() => {
          ScrollTrigger.refresh();
        }, 250);

        return () => {
          window.clearTimeout(refreshTimer);
          cleanupMotion?.();
          tl.kill();
          scrollTl.kill();
        };
      });

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      data-cms-section="h25"
      data-hero-scene="cinematic-25d"
      aria-labelledby="h25t"
      className="v39-h25 v39-h25-3d"
    >
      {/* LAYER 1 (z:1) — Deepest Background: Original Hero Photo + Left Building + Bottom Building */}
      <div
        className="v39-h25-viewport pointer-events-none absolute inset-0 z-[1] overflow-hidden"
        aria-hidden="true"
      >
        <div ref={bgDollyRef} className="v39-h25-dolly absolute inset-0">
          <div ref={bgCameraRef} className="v39-h25-camera-rig absolute inset-0">
            <div className="v39-h25-scene-frame">
              {/* Deepest Base Layer (Z = -400px): Original Hero Image */}
              <div
                data-hero-layer="base-hero"
                className="pointer-events-none absolute inset-0"
                style={{
                  transform: `translateZ(-400px) scale(${SCALE_BASE.toFixed(4)})`,
                  transformOrigin: "var(--hero-origin-x, 50%) var(--hero-origin-y, 50%)",
                  zIndex: 1,
                }}
              >
                <div
                  ref={baseEnterRef}
                  className="v39-h25-enter-layer absolute inset-0 will-change-transform"
                >
                  <div ref={baseMotionRef} className="absolute inset-0 will-change-transform">
                    <picture className="block h-full w-full">
                      <source srcSet={HERO_LAYERS.baseWebp} type="image/webp" />
                      <img
                        src={content.imageUrl}
                        alt={content.imageAlt}
                        fetchPriority="high"
                        decoding="async"
                        width={IMG_W}
                        height={IMG_H}
                        className="h-full w-full object-fill"
                      />
                    </picture>
                  </div>
                </div>
              </div>

              {/* Left Skyscraper (Z = -240px) */}
              <div
                data-hero-layer="building-left"
                className="pointer-events-none absolute inset-0"
                style={{
                  transform: `translateZ(-240px) scale(${SCALE_BLDG_LEFT.toFixed(4)})`,
                  transformOrigin: "var(--hero-origin-x, 50%) var(--hero-origin-y, 50%)",
                  zIndex: 3,
                }}
              >
                <div
                  ref={buildingLeftEnterRef}
                  className="v39-h25-enter-layer absolute inset-0 will-change-transform"
                >
                  <div
                    ref={buildingLeftMotionRef}
                    className="absolute inset-0 will-change-transform"
                  >
                    <picture className="block h-full w-full">
                      <img
                        src={HERO_LAYERS.buildingLeft}
                        alt=""
                        decoding="async"
                        width={IMG_W}
                        height={IMG_H}
                        className="h-full w-full object-fill"
                      />
                    </picture>
                  </div>
                </div>
              </div>

              {/* Bottom Skyscraper (Z = -160px) */}
              <div
                data-hero-layer="building-bottom"
                className="pointer-events-none absolute inset-0"
                style={{
                  transform: `translateZ(-160px) scale(${SCALE_BLDG_BOTTOM.toFixed(4)})`,
                  transformOrigin: "var(--hero-origin-x, 50%) var(--hero-origin-y, 50%)",
                  zIndex: 4,
                }}
              >
                <div
                  ref={buildingBottomEnterRef}
                  className="v39-h25-enter-layer absolute inset-0 will-change-transform"
                >
                  <div
                    ref={buildingBottomMotionRef}
                    className="absolute inset-0 will-change-transform"
                  >
                    <picture className="block h-full w-full">
                      <img
                        src={HERO_LAYERS.buildingBottom}
                        alt=""
                        decoding="async"
                        width={IMG_W}
                        height={IMG_H}
                        className="h-full w-full object-fill"
                      />
                    </picture>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LAYER 2 (z:12) — 03-person-left.webp: sits ABOVE Description (z:10); fades smoothly on Description hover */}
      <div
        ref={leftPersonLayerRef}
        className="v39-h25-viewport pointer-events-none absolute inset-0 z-[12] overflow-hidden"
        aria-hidden="true"
      >
        <div ref={leftPersonDollyRef} className="v39-h25-dolly absolute inset-0">
          <div ref={leftPersonCameraRef} className="v39-h25-camera-rig absolute inset-0">
            <div className="v39-h25-scene-frame">
              <div
                data-hero-layer="person-left"
                className="pointer-events-none absolute inset-0"
                style={{
                  transform: `translateZ(100px) scale(${SCALE_HUMAN.toFixed(4)})`,
                  transformOrigin: "var(--hero-origin-x, 50%) var(--hero-origin-y, 50%)",
                }}
              >
                <div
                  ref={leftPersonEnterRef}
                  className="v39-h25-enter-layer absolute inset-0 will-change-transform"
                >
                  <div ref={leftPersonMotionRef} className="absolute inset-0 will-change-transform">
                    <picture className="absolute inset-0 block h-full w-full">
                      <img
                        src={HERO_LAYERS.personLeft}
                        alt=""
                        decoding="async"
                        width={IMG_W}
                        height={IMG_H}
                        className="h-full w-full object-fill"
                      />
                    </picture>
                    <div
                      className="v39-h25-scrim-match absolute inset-0 opacity-70"
                      style={{
                        WebkitMaskImage: `url('${HERO_LAYERS.personLeft}')`,
                        maskImage: `url('${HERO_LAYERS.personLeft}')`,
                        WebkitMaskSize: "100% 100%",
                        maskSize: "100% 100%",
                        WebkitMaskRepeat: "no-repeat",
                        maskRepeat: "no-repeat",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LAYER 3 (z:18) — 04-person-right.webp: sits ABOVE PrimaryHeadline (z:15); fades smoothly on PrimaryHeadline hover */}
      <div
        ref={rightPersonLayerRef}
        className="v39-h25-viewport pointer-events-none absolute inset-0 z-[18] overflow-hidden"
        aria-hidden="true"
      >
        <div ref={rightPersonDollyRef} className="v39-h25-dolly absolute inset-0">
          <div ref={rightPersonCameraRef} className="v39-h25-camera-rig absolute inset-0">
            <div className="v39-h25-scene-frame">
              <div
                data-hero-layer="person-right"
                className="pointer-events-none absolute inset-0"
                style={{
                  transform: `translateZ(100px) scale(${SCALE_HUMAN.toFixed(4)})`,
                  transformOrigin: "var(--hero-origin-x, 50%) var(--hero-origin-y, 50%)",
                }}
              >
                <div
                  ref={rightPersonEnterRef}
                  className="v39-h25-enter-layer absolute inset-0 will-change-transform"
                >
                  <div
                    ref={rightPersonMotionRef}
                    className="absolute inset-0 will-change-transform"
                  >
                    <picture className="absolute inset-0 block h-full w-full">
                      <img
                        src={HERO_LAYERS.personRight}
                        alt=""
                        fetchPriority="high"
                        decoding="async"
                        width={IMG_W}
                        height={IMG_H}
                        className="h-full w-full object-fill"
                      />
                    </picture>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LAYER 4 (z:20) — 05-handshake.webp: heroic focal pop on entrance + bold 2.15x GSAP ScrollTrigger zoom */}
      <div
        ref={handshakeLayerRef}
        className="v39-h25-viewport pointer-events-none absolute inset-0 z-[20] overflow-hidden"
        aria-hidden="true"
      >
        <div ref={handshakeDollyRef} className="v39-h25-dolly absolute inset-0">
          <div ref={handshakeCameraRef} className="v39-h25-camera-rig absolute inset-0">
            <div className="v39-h25-scene-frame">
              <div
                data-hero-layer="handshake"
                className="pointer-events-none absolute inset-0"
                style={{
                  transform: `translateZ(100px) scale(${SCALE_HUMAN.toFixed(4)})`,
                  transformOrigin: "var(--hero-origin-x, 50%) var(--hero-origin-y, 50%)",
                }}
              >
                <div
                  ref={handshakeEnterRef}
                  className="v39-h25-enter-layer absolute inset-0 will-change-transform"
                  style={{ transformOrigin: "48% 51.7%" }}
                >
                  <div ref={handshakeMotionRef} className="absolute inset-0 will-change-transform">
                    <div
                      ref={handshakeScrollZoomRef}
                      data-hero-handshake-zoom="true"
                      className="absolute inset-0 will-change-transform [filter:drop-shadow(0_20px_38px_rgba(8,22,64,0.42))]"
                      style={{ transformOrigin: "48% 51.7%" }}
                    >
                      <picture className="absolute inset-0 block h-full w-full">
                        <img
                          src={HERO_LAYERS.handshake}
                          alt=""
                          fetchPriority="high"
                          decoding="async"
                          width={IMG_W}
                          height={IMG_H}
                          className="h-full w-full object-fill"
                        />
                      </picture>
                      <div
                        ref={handshakeScrimRef}
                        className="v39-h25-scrim-match absolute inset-0 opacity-65"
                        style={{
                          WebkitMaskImage: `url('${HERO_LAYERS.handshake}')`,
                          maskImage: `url('${HERO_LAYERS.handshake}')`,
                          WebkitMaskSize: "100% 100%",
                          maskSize: "100% 100%",
                          WebkitMaskRepeat: "no-repeat",
                          maskRepeat: "no-repeat",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cinematic Rim Light, Soft Vignette & Seamless Bottom Readability Fade (z:22 — zero box edges!) */}
      <div
        className="v39-h25-lighting pointer-events-none absolute inset-0 z-[22]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[23] h-[42%] bg-gradient-to-t from-[#061238]/90 via-[#081640]/52 to-transparent"
        aria-hidden="true"
      />

      {/* CONTENT FLOW (NO z-index on .v17-wrap so children interleave directly at z:10 / z:15 / z:26 / z:30!) */}
      <div className="v17-wrap w-full pt-[72px]">
        <div className="max-w-[640px]">
          <h1
            id="h25t"
            className="v39-fd m-0 mb-[18px] text-[clamp(36px,4.6vw,64px)] font-extrabold leading-[1.04] tracking-[-0.03em] text-white"
          >
            {/* z:15 — Primary Headline: sits BELOW 04-person-right (z:18) on both Desktop & Mobile; hover/tap smoothly reveals full text */}
            <span
              className="v39-h25-headline-shift relative z-[15] inline-block cursor-pointer md:cursor-default"
              onClick={handleTogglePrimaryTap}
              onMouseEnter={() => handleRevealPrimary(true)}
              onMouseLeave={() => handleRevealPrimary(false)}
              onFocus={() => handleRevealPrimary(true)}
              onBlur={() => handleRevealPrimary(false)}
            >
              <span
                ref={primaryLineRef}
                data-hero-primary-headline="true"
                className="v39-h25-primary-line inline-block md:whitespace-nowrap"
              >
                {content.titleLine1}
              </span>
            </span>
            <br />
            {/* z:26 — Secondary Headline: sits ABOVE 04-person-right (z:18) & 05-handshake (z:20) */}
            <span className="v39-h25-headline-shift relative z-[26] inline-block">
              <em
                ref={secondaryLineRef}
                data-hero-secondary-headline="true"
                className="v39-h25-secondary-line inline-block not-italic text-[#F7A800] md:whitespace-nowrap"
              >
                {content.titleAccent}
              </em>
            </span>
          </h1>

          {/* z:10 — Description: EXACT baseline position, sits BELOW 03-person-left (z:12) on both Desktop & Mobile; hover/tap reveals full paragraph crisply */}
          <p
            ref={descRef}
            data-hero-description="true"
            onClick={handleToggleDescriptionTap}
            onMouseEnter={() => handleRevealDescription(true)}
            onMouseLeave={() => handleRevealDescription(false)}
            className="relative z-[10] m-0 mb-[30px] max-w-[500px] cursor-pointer text-[clamp(16px,1.35vw,19px)] leading-[1.55] text-[#E3E9F7] transition-all duration-300 hover:text-white hover:[text-shadow:0_2px_18px_rgba(8,22,64,0.95)] md:cursor-default"
          >
            {content.description}
          </p>
        </div>

        {/* z:30 — Foreground UI (CTA & Centered Statistics): outside CameraRig, 0px parallax */}
        <div ref={foregroundUiRef} data-hero-foreground-ui="true" className="relative z-[30]">
          <div className="flex max-w-[640px] flex-wrap items-center gap-x-6 gap-y-3.5">
            <button
              type="button"
              onClick={handleOpenWho}
              className="v39-sheen inline-flex min-h-[54px] cursor-pointer items-center justify-center gap-2.5 rounded-[6px] border border-[#F7A800] bg-[#F7A800] px-7 text-base font-bold text-[#0E1A33] transition hover:-translate-y-0.5 hover:border-[#FFB61F] hover:bg-[#FFB61F] max-sm:w-full"
            >
              {content.primaryCtaLabel}
              <svg
                className="h-[18px] w-[18px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>

            <Link
              href={content.secondaryCtaHref}
              className="group inline-flex items-center gap-2 border-b-2 border-transparent py-1 text-[15px] font-bold text-white transition hover:border-white"
            >
              {secondaryCtaText}
              <svg
                className="h-[17px] w-[17px] transition-transform group-hover:translate-x-1"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>

          <ul className="mx-auto mt-8 grid w-full max-w-[820px] grid-cols-2 gap-x-6 gap-y-4 border-t border-white/30 pt-5 text-center sm:grid-cols-4 sm:gap-x-8">
            {content.metrics.map((m) => (
              <li key={m.key} className="text-center">
                <CountUpNumber
                  value={resolveMetric(m)}
                  className="v39-fd block text-[clamp(26px,2.6vw,34px)] font-extrabold leading-none text-white [text-shadow:0_3px_18px_rgba(4,12,38,0.95),0_1px_4px_rgba(4,12,38,0.95)]"
                />
                <span className="mt-1.5 block text-[13.5px] font-semibold text-[#F1F5FF] [text-shadow:0_2px_12px_rgba(4,12,38,0.95)]">
                  {m.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Dev-only debug bar (?heroDebug=1 in development only; never rendered in production) */}
      {process.env.NODE_ENV !== "production" && (
        <div
          ref={debugOverlayRef}
          className="pointer-events-none fixed bottom-2 left-2 z-[999] hidden rounded bg-black/85 px-2.5 py-1 font-mono text-[11px] text-[#7CFF6B]"
        />
      )}
    </section>
  );
}
