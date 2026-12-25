"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import {
  APPROVED_EXHIBITION_BRANDS,
  getTourPhase,
  LEFT_CORRIDOR_BRAND_INDICES,
  RIGHT_CORRIDOR_BRAND_INDICES,
  type ExhibitionBrandItem,
} from "./brand-exhibition-data";
import "./brand-exhibition.css";

export interface BrandExhibition3DProps {
  title: string;
  viewAllLabel: string;
  viewAllHref: string;
  /** Optional live brand counts/origins merged from CMS & API without losing the 21 approved artworks */
  liveBrands?: Array<{
    name: string;
    product_count: number;
    origin?: string | null;
  }>;
}

interface CameraKeyframe {
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}

/**
 * 7-phase continuous cinematic camera spline inside one unified 3D Trade Center world:
 *  0–15%  : Full establishing view of FOOD2BIZ glass facade (zero bottom crop!)
 * 15–30%  : Glide through opening glass entrance doors into the warm travertine lobby
 * 30–45%  : Slow forward motion + pan & yaw LEFT across left-wall framed artworks
 * 45–60%  : Continue forward + sweep & yaw RIGHT across right-wall framed artworks
 * 60–75%  : Smoothly rotate back to center & advance into main exhibition hall
 * 75–90%  : Full architectural panorama of main "Thương hiệu uy tín" travertine wall
 * 90–100% : Optimal 5-painting Focus Reel framing matching reference composition
 */
const CAMERA_KEYFRAMES: readonly CameraKeyframe[] = [
  { p: 0.0, pos: [0.0, 5.25, 62.2], look: [0.0, 5.25, 26.0], fov: 41.5 },
  { p: 0.14, pos: [0.0, 1.3, 41.5], look: [0.0, 0.85, 24.0], fov: 43.5 },
  { p: 0.24, pos: [0.0, 0.25, 26.4], look: [0.0, 0.25, 10.0], fov: 47.0 },
  { p: 0.3, pos: [0.7, 0.25, 19.2], look: [-2.8, 0.35, 9.5], fov: 48.0 },
  { p: 0.38, pos: [3.2, 0.35, 11.4], look: [-9.8, 0.45, 7.8], fov: 49.0 },
  { p: 0.45, pos: [2.8, 0.35, 5.8], look: [-9.6, 0.42, 1.4], fov: 49.0 },
  { p: 0.52, pos: [-3.1, 0.35, 2.0], look: [9.8, 0.45, 0.4], fov: 49.0 },
  { p: 0.6, pos: [-2.7, 0.32, -3.4], look: [9.6, 0.42, -5.8], fov: 48.0 },
  { p: 0.68, pos: [-0.9, 0.4, -7.2], look: [0.8, 0.55, -25.8], fov: 45.0 },
  { p: 0.76, pos: [0.0, 0.36, -10.8], look: [0.0, 0.34, -25.8], fov: 43.0 },
  { p: 0.89, pos: [0.0, 0.3, -13.6], look: [0.0, 0.28, -25.8], fov: 42.0 },
  { p: 1.0, pos: [0.0, 0.28, -14.1], look: [0.0, 0.26, -25.6], fov: 42.0 },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function evaluateCamera(
  progress: number,
  aspect: number,
): { pos: [number, number, number]; look: [number, number, number]; fov: number } {
  const p = Math.max(0, Math.min(1, progress));
  const kf = CAMERA_KEYFRAMES;

  let i = 0;
  while (i < kf.length - 2 && p > kf[i + 1].p) {
    i++;
  }

  const k0 = kf[Math.max(0, i - 1)];
  const k1 = kf[i];
  const k2 = kf[Math.min(kf.length - 1, i + 1)];
  const k3 = kf[Math.min(kf.length - 1, i + 2)];

  const span = Math.max(0.0001, k2.p - k1.p);
  const localT = Math.max(0, Math.min(1, (p - k1.p) / span));

  const pos: [number, number, number] = [
    catmullRom(k0.pos[0], k1.pos[0], k2.pos[0], k3.pos[0], localT),
    catmullRom(k0.pos[1], k1.pos[1], k2.pos[1], k3.pos[1], localT),
    catmullRom(k0.pos[2], k1.pos[2], k2.pos[2], k3.pos[2], localT),
  ];

  const look: [number, number, number] = [
    catmullRom(k0.look[0], k1.look[0], k2.look[0], k3.look[0], localT),
    catmullRom(k0.look[1], k1.look[1], k2.look[1], k3.look[1], localT),
    catmullRom(k0.look[2], k1.look[2], k2.look[2], k3.look[2], localT),
  ];

  let fov = catmullRom(k0.fov, k1.fov, k2.fov, k3.fov, localT);

  // Portrait / mobile adaptation so facade signage and Focus Reel center+neighbors frame cleanly
  if (aspect < 1.15) {
    const portraitStrength = Math.max(0, Math.min(1, (1.15 - aspect) / 0.72));
    fov += portraitStrength * 14;
    if (p > 0.72) {
      const endBlend = smoothstep(0.72, 0.94, p);
      pos[2] += portraitStrength * 2.2 * endBlend;
    }
    if (p < 0.2) {
      const facadeBlend = 1 - smoothstep(0.05, 0.2, p);
      // Slight closer framing on portrait mobile so facade fills vertical screen cleanly without bands
      pos[2] -= portraitStrength * 11.0 * facadeBlend;
    }
  }

  return { pos, look, fov };
}

function wrapSignedDelta(index: number, current: number, total: number): number {
  let d = index - current;
  const half = total / 2;
  while (d > half) d -= total;
  while (d < -half) d += total;
  return d;
}

/**
 * Architectural header painted cleanly on the travertine end wall matching the reference video:
 *   F O O D 2 B I Z
 *   ———— ◆  Thương hiệu uy tín  ◆ ————
 */
function createWallPlaqueTexture(three: typeof THREE): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 300;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle 4 warm recessed ceiling light slots at very top of wall
    ctx.fillStyle = "rgba(255, 240, 200, 0.92)";
    for (const sx of [290, 725, 1323, 1758]) {
      ctx.fillRect(sx - 44, 14, 88, 12);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Spaced uppercase eyebrow "F O O D 2 B I Z"
    ctx.fillStyle = "#6c553b";
    ctx.font = '600 32px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText("F  O  O  D  2  B  I  Z", 1024, 92);

    // Classic architectural serif heading "Thương hiệu uy tín"
    ctx.fillStyle = "#2f2316";
    ctx.font = '500 96px Georgia, "Times New Roman", serif';
    ctx.fillText("Thương hiệu uy tín", 1024, 198);

    // Left & right hairline rules with tiny diamond ornaments
    ctx.strokeStyle = "rgba(138, 108, 68, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(310, 198);
    ctx.lineTo(548, 198);
    ctx.moveTo(1500, 198);
    ctx.lineTo(1738, 198);
    ctx.stroke();

    ctx.fillStyle = "rgba(138, 108, 68, 0.85)";
    for (const dx of [556, 1492]) {
      ctx.save();
      ctx.translate(dx, 198);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
  }
  const tex = new three.CanvasTexture(canvas);
  tex.colorSpace = three.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftShadowTexture(three: typeof THREE): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(32, 21, 10, 0.42)";
    ctx.shadowColor = "rgba(24, 15, 7, 0.65)";
    ctx.shadowBlur = 22;
    ctx.fillRect(28, 28, 200, 200);
  }
  const tex = new three.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createPlaceholderPosterTexture(
  three: typeof THREE,
  brand: ExhibitionBrandItem,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 480);
    bg.addColorStop(0, "#463524");
    bg.addColorStop(1, "#261c12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 384, 480);

    ctx.strokeStyle = "#c9a45c";
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 356, 452);

    ctx.fillStyle = "#f7efe0";
    ctx.textAlign = "center";
    ctx.font = "700 36px Georgia, serif";
    ctx.fillText(brand.name, 192, 232);

    ctx.fillStyle = "#d9b468";
    ctx.font = '500 20px "Inter", system-ui, sans-serif';
    ctx.fillText(brand.origin, 192, 274);
  }
  const tex = new three.CanvasTexture(canvas);
  tex.colorSpace = three.SRGBColorSpace;
  return tex;
}

function isLowSpecCpu(): boolean {
  if (typeof navigator === "undefined") return false;
  const cores = navigator.hardwareConcurrency || 4;
  return cores <= 2;
}

export function BrandExhibition3D({
  title,
  viewAllLabel,
  viewAllHref,
  liveBrands,
}: BrandExhibition3DProps) {
  const navigateToBrand = useCallback((href: string) => {
    if (typeof window !== "undefined") {
      window.location.assign(href);
    }
  }, []);

  // Merge live API/CMS counts & origins into the 21 approved brand artworks
  const brands = useMemo<ExhibitionBrandItem[]>(() => {
    const liveMap = new Map<string, { product_count: number; origin?: string | null }>();
    if (liveBrands) {
      for (const item of liveBrands) {
        liveMap.set(item.name.toLowerCase(), item);
      }
    }
    return APPROVED_EXHIBITION_BRANDS.map((item) => {
      const live = liveMap.get(item.name.toLowerCase());
      return {
        ...item,
        count: live && live.product_count > 0 ? live.product_count : item.count,
        origin: live?.origin || item.origin,
      };
    });
  }, [liveBrands]);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [tourProgress, setTourProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Mutable animation state — zero per-frame React re-renders
  const animRef = useRef({
    // Unified progress 0..1 driven BOTH by automatic cinema tour & user scrolling
    targetProgress: 0,
    currentProgress: 0,
    scrollProgress: 0,
    lastScrollAt: 0,
    autoPlayEnabled: true,
    hasEnteredView: false,
    carouselBlend: 0,
    targetReelIndex: 0,
    currentReelPos: 0,
    lastInteractionAt: 0,
    pointerHovering: false,
    dragging: false,
    dragStartX: 0,
    dragStartReel: 0,
    dragMovedPx: 0,
    inViewport: false,
    activeIndexReported: 0,
    progressReported: -1,
  });

  // Detect prefers-reduced-motion & low-end/no-WebGL on client mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyMq = () => {
      const prefersReduce = mq.matches;
      setReducedMotion(prefersReduce);
      if (prefersReduce) {
        animRef.current.targetProgress = 1;
        animRef.current.currentProgress = 1;
        animRef.current.autoPlayEnabled = false;
        setTourProgress(1);
      }
    };
    applyMq();
    mq.addEventListener("change", applyMq);

    return () => mq.removeEventListener("change", applyMq);
  }, []);

  const stepReel = useCallback(
    (delta: number) => {
      const st = animRef.current;
      st.targetReelIndex = Math.round(st.targetReelIndex) + delta;
      st.lastInteractionAt = performance.now();
      const normalized = ((st.targetReelIndex % brands.length) + brands.length) % brands.length;
      st.activeIndexReported = normalized;
      setActiveIndex(normalized);
    },
    [brands.length],
  );

  const jumpToBrand = useCallback(
    (index: number) => {
      const st = animRef.current;
      const cur = Math.round(st.targetReelIndex);
      const curMod = ((cur % brands.length) + brands.length) % brands.length;
      const diff = wrapSignedDelta(index, curMod, brands.length);
      st.targetReelIndex = cur + diff;
      st.lastInteractionAt = performance.now();
      st.activeIndexReported = index;
      setActiveIndex(index);
    },
    [brands.length],
  );

  const replayCinemaTour = useCallback(() => {
    const st = animRef.current;
    st.targetProgress = 0;
    st.currentProgress = 0;
    st.autoPlayEnabled = true;
    st.lastScrollAt = 0;
    st.progressReported = 0;
    setTourProgress(0);
  }, []);

  // GSAP ScrollTrigger — bidirectional scroll sync (scroll up reverses journey; stopping lets cinema auto-play finish!)
  useEffect(() => {
    if (reducedMotion || fallbackMode) return;
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    let cancelled = false;
    let cleanupTrigger: (() => void) | null = null;
    let lastObservedScrollY = typeof window !== "undefined" ? window.scrollY : 0;

    const applyScrollProgress = (progress: number) => {
      const st = animRef.current;
      const currentY = window.scrollY;
      const deltaY = Math.abs(currentY - lastObservedScrollY);
      lastObservedScrollY = currentY;
      const rect = sectionEl.getBoundingClientRect();
      const headerAllowance = window.innerWidth < 768 ? 64 : 78;

      // Strictly lock at 0% until the 3D section fills the viewport from the top
      if (rect.top > headerAllowance) {
        st.scrollProgress = 0;
        st.targetProgress = 0;
        st.hasEnteredView = false;
        return;
      }

      st.scrollProgress = progress;
      st.hasEnteredView = true;

      // Only override auto-play when user actively scrolls the page inside the full-viewport runway
      if (deltaY > 2) {
        st.lastScrollAt = performance.now();
        st.targetProgress = progress;
      }
    };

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
          start: "top top+=72",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => applyScrollProgress(self.progress),
        });

        cleanupTrigger = () => {
          trigger.kill();
        };
      } catch {
        const onScroll = () => {
          const rect = sectionEl.getBoundingClientRect();
          const max = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
          applyScrollProgress(Math.max(0, Math.min(1, -rect.top / max)));
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        cleanupTrigger = () => window.removeEventListener("scroll", onScroll);
      }
    })();

    return () => {
      cancelled = true;
      cleanupTrigger?.();
    };
  }, [reducedMotion, fallbackMode]);

  // Focus Reel stays still until the user drags, clicks arrows/dots, or uses keyboard arrows (no dizzy auto-slide)

  // Keyboard navigation (ArrowLeft / ArrowRight) when Focus Reel is visible
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const st = animRef.current;
      const inReel = reducedMotion || fallbackMode || st.carouselBlend > 0.45;
      if (!inReel || !st.inViewport) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepReel(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepReel(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reducedMotion, fallbackMode, stepReel]);

  // Main Three.js 3D Trade Center Exhibition Engine (lazy-initialized when scrolling within 900px so initial load TBT/LCP stays fast)
  useEffect(() => {
    if (fallbackMode || reducedMotion) return;
    const container = canvasWrapRef.current;
    const sectionEl = sectionRef.current;
    if (!container || !sectionEl) return;

    let disposed = false;
    let started = false;
    let rafId = 0;
    let proximityObserver: IntersectionObserver | null = null;
    let observer: IntersectionObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let renderer: THREE.WebGLRenderer | null = null;
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];
    const texturesToDispose: THREE.Texture[] = [];
    let removePointerEvents: (() => void) | null = null;

    const bootThreeEngine = async () => {
      if (started || disposed) return;
      started = true;
      proximityObserver?.disconnect();
      proximityObserver = null;
      try {
        if (isLowSpecCpu()) {
          if (!disposed) setFallbackMode(true);
          return;
        }
        const THREE_MOD = await import("three");
        if (disposed) return;

        const T = THREE_MOD;
        const width = Math.max(1, container.clientWidth);
        const height = Math.max(1, container.clientHeight);

        // Create and verify a single WebGL context BEFORE instantiating Three.WebGLRenderer
        // so blocked/exhausted WebGL tabs fall back silently without triggering Three.js console errors.
        const canvasEl = document.createElement("canvas");
        const glAttrs: WebGLContextAttributes = {
          antialias: true,
          alpha: false,
          depth: true,
          stencil: false,
          powerPreference: "default",
          failIfMajorPerformanceCaveat: false,
        };
        const gl =
          (canvasEl.getContext("webgl2", glAttrs) as WebGL2RenderingContext | null) ||
          (canvasEl.getContext("webgl", glAttrs) as WebGLRenderingContext | null);

        if (!gl) {
          if (!disposed) setFallbackMode(true);
          return;
        }

        const onContextLost = (ev: Event) => {
          ev.preventDefault();
          if (!disposed) setFallbackMode(true);
        };
        canvasEl.addEventListener("webglcontextlost", onContextLost, false);

        renderer = new T.WebGLRenderer({
          canvas: canvasEl,
          context: gl,
          antialias: true,
          alpha: false,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.setSize(width, height);
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.NoToneMapping;

        container.replaceChildren(renderer.domElement);

        const scene = new T.Scene();
        scene.background = new T.Color("#18253d");

        const camera = new T.PerspectiveCamera(41.5, width / height, 0.2, 180);

        const trackGeo = <G extends THREE.BufferGeometry>(g: G): G => {
          geometriesToDispose.push(g);
          return g;
        };
        const trackMat = <M extends THREE.Material>(m: M): M => {
          materialsToDispose.push(m);
          return m;
        };
        const trackTex = <X extends THREE.Texture>(x: X): X => {
          texturesToDispose.push(x);
          return x;
        };

        const loader = new T.TextureLoader();
        const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

        const loadTex = (url: string, repeatX = 1, repeatY = 1) => {
          const tex = loader.load(url);
          tex.colorSpace = T.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          if (repeatX > 1 || repeatY > 1) {
            tex.wrapS = T.RepeatWrapping;
            tex.wrapT = T.RepeatWrapping;
            tex.repeat.set(repeatX, repeatY);
          }
          return trackTex(tex);
        };

        // ─── Balanced Architectural Lighting (NEVER washes out painting colors!) ─
        const hemiLight = new T.HemisphereLight("#fff8ec", "#8c7456", 1.15);
        scene.add(hemiLight);

        const ambientLight = new T.AmbientLight("#fff5e6", 0.58);
        scene.add(ambientLight);

        // Gentle warm ceiling downlights for stone walls & brass pilasters only
        for (const lz of [18, 8, -2, -12, -21]) {
          const pl = new T.PointLight("#ffe9c6", 10, 22, 1.5);
          pl.position.set(0, 4.3, lz);
          scene.add(pl);
        }

        // ─── 1. EXTERIOR FACADE + SLIDING GLASS ENTRANCE DOORS (z = +26.0) ───────
        // No black plaza plane clipping the lower half — full 16:9 atrium-facade.webp visible!
        const facadeTex = loadTex("/food2biz/atrium-facade.webp");
        const doorLeftTex = loadTex("/food2biz/atrium-door-left.webp");
        const doorRightTex = loadTex("/food2biz/atrium-door-right.webp");

        const FACADE_Z = 26.0;
        const facadePlane = new T.Mesh(
          trackGeo(new T.PlaneGeometry(52.0, 29.25)),
          trackMat(
            new T.MeshBasicMaterial({
              map: facadeTex,
              transparent: true,
              alphaTest: 0.05,
              side: T.DoubleSide,
            }),
          ),
        );
        facadePlane.position.set(0, 5.25, FACADE_Z);
        scene.add(facadePlane);

        // Sliding Glass Entrance Doors (physically part open left/right during p = 0.08..0.24)
        const DOOR_HALF_W = 3.65;
        const DOOR_H = 5.95;
        const doorLeftMat = trackMat(
          new T.MeshBasicMaterial({
            map: doorLeftTex,
            transparent: true,
            opacity: 0.94,
            side: T.DoubleSide,
          }),
        );
        const doorRightMat = trackMat(
          new T.MeshBasicMaterial({
            map: doorRightTex,
            transparent: true,
            opacity: 0.94,
            side: T.DoubleSide,
          }),
        );

        const doorLeftMesh = new T.Mesh(
          trackGeo(new T.PlaneGeometry(DOOR_HALF_W, DOOR_H)),
          doorLeftMat,
        );
        doorLeftMesh.position.set(-DOOR_HALF_W / 2, 0.01, FACADE_Z - 0.08);
        scene.add(doorLeftMesh);

        const doorRightMesh = new T.Mesh(
          trackGeo(new T.PlaneGeometry(DOOR_HALF_W, DOOR_H)),
          doorRightMat,
        );
        doorRightMesh.position.set(DOOR_HALF_W / 2, 0.01, FACADE_Z - 0.08);
        scene.add(doorRightMesh);

        // ─── 2. UNIFIED TRAVERTINE EXHIBITION HALL (z = +25.85 -> -26.0) ─────────
        // Spacious 20.4m width x 8.6m height so all 5 Focus Reel frames fit majestically on the end wall
        const HALL_W = 20.4;
        const HALL_H = 8.6;
        const HALL_FLOOR_Y = -2.95;
        const HALL_CEIL_Y = HALL_FLOOR_Y + HALL_H; // +5.65
        const HALL_MID_Y = (HALL_FLOOR_Y + HALL_CEIL_Y) / 2; // +1.35
        const HALL_Z_START = 25.85;
        const HALL_Z_END = -26.0;
        const HALL_LEN = HALL_Z_START - HALL_Z_END; // 51.85m
        const HALL_MID_Z = (HALL_Z_START + HALL_Z_END) / 2;

        const wallTexSide = loadTex("/food2biz/travertine-wall.webp", 6, 1);
        const wallTexEnd = loadTex("/food2biz/travertine-wall.webp", 2.4, 1);
        const floorTex = loadTex("/food2biz/travertine-floor.webp", 7, 16);

        const travertineWallMat = trackMat(
          new T.MeshStandardMaterial({
            map: wallTexSide,
            roughness: 0.78,
            metalness: 0.02,
            color: "#f3e7d5",
          }),
        );
        // Clean, even-lit travertine end wall so Focus Reel matches the reference travertine backdrop
        const travertineEndMat = trackMat(
          new T.MeshBasicMaterial({
            map: wallTexEnd,
            color: "#f4e7d4",
          }),
        );
        const brassMat = trackMat(
          new T.MeshStandardMaterial({
            color: "#bfa062",
            roughness: 0.34,
            metalness: 0.72,
          }),
        );
        const darkBronzeMat = trackMat(
          new T.MeshStandardMaterial({
            color: "#433424",
            roughness: 0.45,
            metalness: 0.58,
          }),
        );
        const ledEmissiveMat = trackMat(
          new T.MeshBasicMaterial({
            color: "#fff0cf",
          }),
        );
        const ceilingDeckMat = trackMat(
          new T.MeshStandardMaterial({
            color: "#e6d8c3",
            roughness: 0.82,
            metalness: 0.04,
          }),
        );

        // Left & Right Travertine Walls
        const sideWallGeo = trackGeo(new T.PlaneGeometry(HALL_LEN, HALL_H));
        const leftWall = new T.Mesh(sideWallGeo, travertineWallMat);
        leftWall.position.set(-HALL_W / 2, HALL_MID_Y, HALL_MID_Z);
        leftWall.rotation.y = Math.PI / 2;
        scene.add(leftWall);

        const rightWall = new T.Mesh(sideWallGeo, travertineWallMat);
        rightWall.position.set(HALL_W / 2, HALL_MID_Y, HALL_MID_Z);
        rightWall.rotation.y = -Math.PI / 2;
        scene.add(rightWall);

        // Main Exhibition End Wall (z = -26.0)
        const endWall = new T.Mesh(trackGeo(new T.PlaneGeometry(HALL_W, HALL_H)), travertineEndMat);
        endWall.position.set(0, HALL_MID_Y, HALL_Z_END);
        scene.add(endWall);

        // Classic Architectural Header directly on the End Wall ("FOOD2BIZ / Thương hiệu uy tín")
        // Positioned clearly below sticky site navbar and closely above the 5 larger Focus Reel frames
        const plaqueTex = trackTex(createWallPlaqueTexture(T));
        const plaqueMesh = new T.Mesh(
          trackGeo(new T.PlaneGeometry(11.6, 1.7)),
          trackMat(
            new T.MeshBasicMaterial({
              map: plaqueTex,
              transparent: true,
              depthWrite: false,
            }),
          ),
        );
        plaqueMesh.position.set(0, 2.74, HALL_Z_END + 0.04);
        scene.add(plaqueMesh);

        // Watertight Interior Entrance Return Walls around doorway (z = +25.78)
        const returnSideW = (HALL_W - 7.3) / 2;
        const returnSideGeo = trackGeo(new T.PlaneGeometry(returnSideW, HALL_H));
        const returnLeft = new T.Mesh(returnSideGeo, travertineWallMat);
        returnLeft.position.set(-HALL_W / 2 + returnSideW / 2, HALL_MID_Y, HALL_Z_START - 0.05);
        returnLeft.rotation.y = Math.PI;
        scene.add(returnLeft);

        const returnRight = new T.Mesh(returnSideGeo, travertineWallMat);
        returnRight.position.set(HALL_W / 2 - returnSideW / 2, HALL_MID_Y, HALL_Z_START - 0.05);
        returnRight.rotation.y = Math.PI;
        scene.add(returnRight);

        const headerH = HALL_CEIL_Y - 2.98;
        const returnTop = new T.Mesh(
          trackGeo(new T.PlaneGeometry(7.35, headerH)),
          travertineWallMat,
        );
        returnTop.position.set(0, 2.98 + headerH / 2, HALL_Z_START - 0.05);
        returnTop.rotation.y = Math.PI;
        scene.add(returnTop);

        // Polished Travertine Floor (semi-transparent surface over mirror reflection underlayer)
        const floorUnder = new T.Mesh(
          trackGeo(new T.PlaneGeometry(HALL_W, HALL_LEN)),
          trackMat(new T.MeshBasicMaterial({ color: "#cbb390" })),
        );
        floorUnder.rotation.x = -Math.PI / 2;
        floorUnder.position.set(0, HALL_FLOOR_Y - 0.04, HALL_MID_Z);
        scene.add(floorUnder);

        const floorSurface = new T.Mesh(
          trackGeo(new T.PlaneGeometry(HALL_W, HALL_LEN)),
          trackMat(
            new T.MeshStandardMaterial({
              map: floorTex,
              roughness: 0.28,
              metalness: 0.1,
              transparent: true,
              opacity: 0.86,
            }),
          ),
        );
        floorSurface.rotation.x = -Math.PI / 2;
        floorSurface.position.set(0, HALL_FLOOR_Y, HALL_MID_Z);
        floorSurface.renderOrder = 2;
        scene.add(floorSurface);

        // Coffered Ceiling + Bronze Grid Beams + Warm Linear LEDs
        const ceilMesh = new T.Mesh(
          trackGeo(new T.PlaneGeometry(HALL_W, HALL_LEN)),
          ceilingDeckMat,
        );
        ceilMesh.rotation.x = Math.PI / 2;
        ceilMesh.position.set(0, HALL_CEIL_Y, HALL_MID_Z);
        scene.add(ceilMesh);

        const longBeamGeo = trackGeo(new T.BoxGeometry(0.14, 0.16, HALL_LEN));
        const longLedGeo = trackGeo(new T.PlaneGeometry(0.1, HALL_LEN - 0.4));
        for (const bx of [-6.8, -2.2, 2.2, 6.8]) {
          const beam = new T.Mesh(longBeamGeo, darkBronzeMat);
          beam.position.set(bx, HALL_CEIL_Y - 0.08, HALL_MID_Z);
          scene.add(beam);
        }
        for (const lx of [-4.5, 0, 4.5]) {
          const led = new T.Mesh(longLedGeo, ledEmissiveMat);
          led.rotation.x = Math.PI / 2;
          led.position.set(lx, HALL_CEIL_Y - 0.03, HALL_MID_Z);
          scene.add(led);
        }

        const crossBeamGeo = trackGeo(new T.BoxGeometry(HALL_W, 0.15, 0.14));
        const pilasterGeo = trackGeo(new T.BoxGeometry(0.08, HALL_H, 0.12));
        for (let z = 22; z >= -24; z -= 6.4) {
          const cb = new T.Mesh(crossBeamGeo, darkBronzeMat);
          cb.position.set(0, HALL_CEIL_Y - 0.08, z);
          scene.add(cb);

          const pLeft = new T.Mesh(pilasterGeo, brassMat);
          pLeft.position.set(-HALL_W / 2 + 0.04, HALL_MID_Y, z);
          scene.add(pLeft);

          const pRight = new T.Mesh(pilasterGeo, brassMat);
          pRight.position.set(HALL_W / 2 - 0.04, HALL_MID_Y, z);
          scene.add(pRight);
        }

        // Brass baseboards along walls
        const baseGeo = trackGeo(new T.BoxGeometry(0.06, 0.12, HALL_LEN));
        for (const side of [-1, 1]) {
          const base = new T.Mesh(baseGeo, brassMat);
          base.position.set(side * (HALL_W / 2 - 0.03), HALL_FLOOR_Y + 0.06, HALL_MID_Z);
          scene.add(base);
        }
        const endBase = new T.Mesh(trackGeo(new T.BoxGeometry(HALL_W, 0.12, 0.08)), brassMat);
        endBase.position.set(0, HALL_FLOOR_Y + 0.06, HALL_Z_END + 0.04);
        scene.add(endBase);

        // ─── Shared Painting Geometries & Crisp True-Color Materials (NO GLARE!) ─
        const shadowTex = trackTex(createSoftShadowTexture(T));
        const frameEdgeMat = trackMat(
          new T.MeshStandardMaterial({
            color: "#523b25",
            roughness: 0.45,
            metalness: 0.25,
          }),
        );
        const shadowMat = trackMat(
          new T.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            opacity: 0.54,
            depthWrite: false,
          }),
        );

        // Progressive true-color MeshBasicMaterial for all 21 approved artworks (zero overexposure!)
        const posterMaterials: THREE.MeshBasicMaterial[] = [];
        const reflectionMaterials: THREE.MeshBasicMaterial[] = [];

        const priorityIndices = new Set<number>([
          ...LEFT_CORRIDOR_BRAND_INDICES,
          ...RIGHT_CORRIDOR_BRAND_INDICES,
          0,
          1,
          2,
          3,
          18,
          19,
          20,
        ]);

        const loadBrandPosterIntoMaterials = (idx: number) => {
          const item = brands[idx];
          if (!item) return;
          loader.load(item.poster, (tex) => {
            if (disposed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = T.SRGBColorSpace;
            tex.anisotropy = maxAniso;
            trackTex(tex);
            const mat = posterMaterials[idx];
            if (mat) {
              mat.map = tex;
              mat.needsUpdate = true;
            }
            const refMat = reflectionMaterials[idx];
            if (refMat) {
              refMat.map = tex;
              refMat.needsUpdate = true;
            }
          });
        };

        for (let i = 0; i < brands.length; i++) {
          const placeholder = trackTex(createPlaceholderPosterTexture(T, brands[i]));
          const artMat = trackMat(
            new T.MeshBasicMaterial({
              map: placeholder,
            }),
          );
          const refMat = trackMat(
            new T.MeshBasicMaterial({
              map: placeholder,
              transparent: true,
              opacity: 0.16,
              depthWrite: false,
            }),
          );
          posterMaterials.push(artMat);
          reflectionMaterials.push(refMat);

          if (priorityIndices.has(i)) {
            loadBrandPosterIntoMaterials(i);
          }
        }

        const deferredTimer = window.setTimeout(() => {
          if (disposed) return;
          for (let i = 0; i < brands.length; i++) {
            if (!priorityIndices.has(i)) {
              loadBrandPosterIntoMaterials(i);
            }
          }
        }, 300);

        // Helper: Sleek 3D gallery canvas frame (thin physical rim so built-in artwork frames shine cleanly!)
        const buildFramedPainting = (
          brandIdx: number,
          artW: number,
          artH: number,
          withLampBar: boolean,
          cloneArtMaterial = false,
        ) => {
          const group = new T.Group();
          const frameDepth = 0.11;

          // Soft drop shadow on stone wall
          const shadowPlane = new T.Mesh(
            trackGeo(new T.PlaneGeometry(artW + 0.42, artH + 0.42)),
            shadowMat,
          );
          shadowPlane.position.set(0, -0.07, -frameDepth * 0.55);
          group.add(shadowPlane);

          // Slim 3D wood/bronze depth box backing (matches artwork perimeter without doubling frames)
          const outerBox = new T.Mesh(
            trackGeo(new T.BoxGeometry(artW + 0.04, artH + 0.04, frameDepth)),
            frameEdgeMat,
          );
          group.add(outerBox);

          // True-color artwork face (MeshBasicMaterial -> NEVER washed out by lights!)
          const baseMat = posterMaterials[brandIdx];
          const artMat = cloneArtMaterial
            ? trackMat(
                new T.MeshBasicMaterial({
                  map: baseMat.map,
                }),
              )
            : baseMat;

          const artMesh = new T.Mesh(trackGeo(new T.PlaneGeometry(artW, artH)), artMat);
          artMesh.position.set(0, 0, frameDepth / 2 + 0.008);
          artMesh.userData = { brandIndex: brandIdx };
          group.add(artMesh);

          // Subtle brass architectural lamp bar on corridor paintings (fixture only, zero glare wash!)
          if (withLampBar) {
            const lampBar = new T.Mesh(
              trackGeo(new T.CylinderGeometry(0.026, 0.026, artW * 0.46, 10)),
              brassMat,
            );
            lampBar.rotation.z = Math.PI / 2;
            lampBar.position.set(0, artH / 2 + 0.36, 0.28);
            group.add(lampBar);
          }

          return { group, artMesh, artMat };
        };

        // ─── 3. LEFT & RIGHT CORRIDOR GALLERY WALLS (Showcased at 30–60%) ────────
        const clickableMeshes: THREE.Object3D[] = [];
        const CORRIDOR_W = 2.68;
        const CORRIDOR_H = 3.35; // exact 4:5 portrait ratio
        const CORRIDOR_Y = 0.55;

        const leftZs = [15.4, 10.2, 5.0, -0.2, -5.4];
        LEFT_CORRIDOR_BRAND_INDICES.forEach((brandIdx, i) => {
          const { group, artMesh } = buildFramedPainting(brandIdx, CORRIDOR_W, CORRIDOR_H, true);
          group.position.set(-HALL_W / 2 + 0.1, CORRIDOR_Y, leftZs[i]);
          group.rotation.y = Math.PI / 2;
          scene.add(group);
          clickableMeshes.push(artMesh);

          const refl = new T.Mesh(
            trackGeo(new T.PlaneGeometry(CORRIDOR_W, CORRIDOR_H)),
            reflectionMaterials[brandIdx],
          );
          refl.position.set(
            -HALL_W / 2 + 0.16,
            HALL_FLOOR_Y - (CORRIDOR_Y - HALL_FLOOR_Y) + 0.4,
            leftZs[i],
          );
          refl.rotation.y = Math.PI / 2;
          refl.scale.y = -0.78;
          scene.add(refl);
        });

        const rightZs = [12.8, 7.6, 2.4, -2.8, -8.0];
        RIGHT_CORRIDOR_BRAND_INDICES.forEach((brandIdx, i) => {
          const { group, artMesh } = buildFramedPainting(brandIdx, CORRIDOR_W, CORRIDOR_H, true);
          group.position.set(HALL_W / 2 - 0.1, CORRIDOR_Y, rightZs[i]);
          group.rotation.y = -Math.PI / 2;
          scene.add(group);
          clickableMeshes.push(artMesh);

          const refl = new T.Mesh(
            trackGeo(new T.PlaneGeometry(CORRIDOR_W, CORRIDOR_H)),
            reflectionMaterials[brandIdx],
          );
          refl.position.set(
            HALL_W / 2 - 0.16,
            HALL_FLOOR_Y - (CORRIDOR_Y - HALL_FLOOR_Y) + 0.4,
            rightZs[i],
          );
          refl.rotation.y = -Math.PI / 2;
          refl.scale.y = -0.78;
          scene.add(refl);
        });

        // ─── 4. MAIN EXHIBITION END WALL -> 5-FRAME FOCUS REEL CAROUSEL (21) ─────
        const END_ART_W = 2.18;
        const END_ART_H = 2.725; // exact 4:5 portrait ratio
        const END_WALL_Z = HALL_Z_END + 0.36; // -25.64 (always safely in front of end wall at -26.0!)
        const END_WALL_Y = -0.06;

        interface WallReelItem {
          index: number;
          group: THREE.Group;
          artMesh: THREE.Mesh;
          artMat: THREE.MeshBasicMaterial;
          reflMesh: THREE.Mesh;
          reflMat: THREE.MeshBasicMaterial;
        }

        const wallReelItems: WallReelItem[] = [];

        for (let i = 0; i < brands.length; i++) {
          const { group, artMesh, artMat } = buildFramedPainting(
            i,
            END_ART_W,
            END_ART_H,
            false,
            true,
          );
          artMesh.userData = { brandIndex: i, isReelItem: true };

          scene.add(group);
          clickableMeshes.push(artMesh);

          const reflMat = trackMat(
            new T.MeshBasicMaterial({
              map: posterMaterials[i].map,
              transparent: true,
              opacity: 0.14,
              depthWrite: false,
            }),
          );
          const reflMesh = new T.Mesh(trackGeo(new T.PlaneGeometry(END_ART_W, END_ART_H)), reflMat);
          reflMesh.scale.y = -0.75;
          scene.add(reflMesh);

          wallReelItems.push({
            index: i,
            group,
            artMesh,
            artMat,
            reflMesh,
            reflMat,
          });
        }

        // ─── Pointer Drag / Touch Swipe / Raycast Click Interaction ──────────────
        const raycaster = new T.Raycaster();
        const pointerNdc = new T.Vector2();
        const domEl = renderer.domElement;

        const onPointerEnter = () => {
          animRef.current.pointerHovering = true;
        };
        const onPointerLeave = () => {
          animRef.current.pointerHovering = false;
          if (animRef.current.dragging) {
            animRef.current.dragging = false;
            animRef.current.targetReelIndex = Math.round(animRef.current.targetReelIndex);
            setIsDragging(false);
          }
        };

        const onPointerDown = (e: PointerEvent) => {
          const st = animRef.current;
          st.dragStartX = e.clientX;
          st.dragStartReel = st.targetReelIndex;
          st.dragMovedPx = 0;
          if (st.carouselBlend > 0.3) {
            st.dragging = true;
            st.lastInteractionAt = performance.now();
            setIsDragging(true);
            try {
              domEl.setPointerCapture(e.pointerId);
            } catch {
              // Ignore synthetic events
            }
          }
        };

        const onPointerMove = (e: PointerEvent) => {
          const st = animRef.current;
          if (!st.dragging) return;
          const dx = e.clientX - st.dragStartX;
          st.dragMovedPx = Math.max(st.dragMovedPx, Math.abs(dx));
          const sensitivity = window.innerWidth < 768 ? 145 : 195;
          st.targetReelIndex = st.dragStartReel - dx / sensitivity;
          st.lastInteractionAt = performance.now();
        };

        const onPointerUp = (e: PointerEvent) => {
          const st = animRef.current;
          const wasMoved = st.dragMovedPx > 12;

          if (st.dragging) {
            st.dragging = false;
            setIsDragging(false);
            st.targetReelIndex = Math.round(st.targetReelIndex);
            const normalized =
              ((st.targetReelIndex % brands.length) + brands.length) % brands.length;
            st.activeIndexReported = normalized;
            setActiveIndex(normalized);
            try {
              domEl.releasePointerCapture(e.pointerId);
            } catch {
              // Ignore if not captured
            }
          }

          // Click (not drag) -> Raycast artwork
          if (!wasMoved) {
            const rect = domEl.getBoundingClientRect();
            pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNdc, camera);
            const hits = raycaster.intersectObjects(clickableMeshes, false);
            if (hits.length > 0) {
              const hit = hits[0].object;
              const hitIdx = hit.userData?.brandIndex as number | undefined;
              const isReel = Boolean(hit.userData?.isReelItem);
              if (typeof hitIdx === "number" && brands[hitIdx]) {
                if (isReel && st.carouselBlend > 0.3) {
                  const curMod =
                    ((Math.round(st.targetReelIndex) % brands.length) + brands.length) %
                    brands.length;
                  if (hitIdx === curMod) {
                    navigateToBrand(brands[hitIdx].href);
                  } else {
                    jumpToBrand(hitIdx);
                  }
                } else {
                  navigateToBrand(brands[hitIdx].href);
                }
              }
            }
          }
        };

        domEl.addEventListener("pointerenter", onPointerEnter);
        domEl.addEventListener("pointerleave", onPointerLeave);
        domEl.addEventListener("pointerdown", onPointerDown);
        domEl.addEventListener("pointermove", onPointerMove);
        domEl.addEventListener("pointerup", onPointerUp);

        removePointerEvents = () => {
          domEl.removeEventListener("pointerenter", onPointerEnter);
          domEl.removeEventListener("pointerleave", onPointerLeave);
          domEl.removeEventListener("pointerdown", onPointerDown);
          domEl.removeEventListener("pointermove", onPointerMove);
          domEl.removeEventListener("pointerup", onPointerUp);
          canvasEl.removeEventListener("webglcontextlost", onContextLost);
          window.clearTimeout(deferredTimer);
        };

        // ─── Resize & Viewport Entry Observers ───────────────────────────────────
        const handleResize = () => {
          if (!renderer || !container) return;
          const w = Math.max(1, container.clientWidth);
          const h = Math.max(1, container.clientHeight);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };

        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(container);

        observer = new IntersectionObserver(
          (entries) => {
            const visible = Boolean(entries[0]?.isIntersecting);
            animRef.current.inViewport = visible;
          },
          { threshold: 0.01, rootMargin: "120px 0px" },
        );
        observer.observe(sectionEl);

        // ─── Main 60 FPS Cinema Render Loop (Full-Viewport Gate + Auto-Play + Scroll Sync) ──
        const lookVec = new T.Vector3();
        let lastTime = performance.now();

        const animate = (now: number) => {
          if (disposed || !renderer) return;
          rafId = requestAnimationFrame(animate);

          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          const st = animRef.current;
          if (!st.inViewport) return;

          // Gate: NEVER start the 3D tour while scrolling down from above until the section
          // occupies the full viewport (rect.top reaches the sticky header threshold).
          const rect = sectionEl.getBoundingClientRect();
          const headerAllowance = window.innerWidth < 768 ? 64 : 78;
          const isAboveSection = rect.top > headerAllowance;
          const isFillingViewport =
            rect.top <= headerAllowance && rect.bottom >= window.innerHeight * 0.65;

          if (isAboveSection) {
            st.hasEnteredView = false;
            st.targetProgress = 0;
            st.currentProgress = 0;
            if (st.progressReported !== 0) {
              st.progressReported = 0;
              setTourProgress(0);
            }
          } else if (isFillingViewport) {
            if (!st.hasEnteredView) {
              st.hasEnteredView = true;
              // Reset scroll timestamp briefly so tour starts smoothly from 0% right when full-viewport locks
              st.lastScrollAt = 0;
            }
          }

          // Automatic cinema tour: advances smoothly 0 -> 1 (~9.5s full tour) ONLY once
          // the section fills the viewport and user isn't actively scrubbing back/forth!
          const msSinceScroll = now - st.lastScrollAt;
          if (
            isFillingViewport &&
            st.autoPlayEnabled &&
            st.hasEnteredView &&
            msSinceScroll > 650 &&
            st.targetProgress < 1
          ) {
            // Slightly slower during facade establishing shot & wall pans, crisp overall (~9.5s)
            const speed = st.targetProgress < 0.12 ? 0.085 : 0.11;
            st.targetProgress = Math.min(1, st.targetProgress + dt * speed);
          }

          // Smooth camera progress damping
          const scrollLerp = 1 - Math.exp(-dt * 8.5);
          st.currentProgress += (st.targetProgress - st.currentProgress) * scrollLerp;
          const p = Math.max(0, Math.min(1, st.currentProgress));

          // Smooth Focus Reel blend at 85% -> 98%
          const blend = smoothstep(0.85, 0.98, p);
          st.carouselBlend = blend;

          // Snappy Focus Reel spring interpolation
          const reelLerp = st.dragging ? 1 - Math.exp(-dt * 26) : 1 - Math.exp(-dt * 11.5);
          st.currentReelPos += (st.targetReelIndex - st.currentReelPos) * reelLerp;

          // Update React HUD state sparsely
          if (Math.abs(p - st.progressReported) > 0.01) {
            st.progressReported = p;
            setTourProgress(p);
          }

          // 1. Update Camera along 7-phase architectural spline
          const aspect = camera.aspect || 16 / 9;
          const camState = evaluateCamera(p, aspect);
          camera.position.set(camState.pos[0], camState.pos[1], camState.pos[2]);
          lookVec.set(camState.look[0], camState.look[1], camState.look[2]);
          camera.lookAt(lookVec);
          if (Math.abs(camera.fov - camState.fov) > 0.05) {
            camera.fov = camState.fov;
            camera.updateProjectionMatrix();
          }

          // 2. Animate Physical Sliding Glass Entrance Doors (8% -> 22%) tucked cleanly into steel mullions
          const doorOpen = smoothstep(0.08, 0.22, p);
          const slideDist = doorOpen * 2.35;
          doorLeftMesh.position.x = -DOOR_HALF_W / 2 - slideDist;
          doorRightMesh.position.x = DOOR_HALF_W / 2 + slideDist;
          const doorOpacity = Math.max(0, 0.94 * (1 - smoothstep(0.11, 0.21, p)));
          doorLeftMat.opacity = doorOpacity;
          doorRightMat.opacity = doorOpacity;
          doorLeftMesh.visible = doorOpacity > 0.01;
          doorRightMesh.visible = doorOpacity > 0.01;

          // 3. Seamless 5-Frame Focus Reel Carousel on the Main Travertine Wall
          //    Tight golden-ratio 5-frame composition matching the reference video (zero edge clipping!):
          //      d = 0   : Hero center frame (1.42x, forward +0.78m)
          //      d = ±1  : Flanking frames at ±2.92m (0.95x, balanced museum gap)
          //      d = ±2  : Outer frames at ±5.36m (0.91x, 100% visible inside 16:9 viewport!)
          const total = wallReelItems.length;
          const reelPos = st.currentReelPos;

          for (let i = 0; i < total; i++) {
            const item = wallReelItems[i];
            const srcMap = posterMaterials[i].map;
            if (srcMap && item.artMat.map !== srcMap) {
              item.artMat.map = srcMap;
              item.artMat.needsUpdate = true;
              item.reflMat.map = srcMap;
              item.reflMat.needsUpdate = true;
            }

            const d = wrapSignedDelta(i, reelPos, total);
            const absD = Math.abs(d);

            if (absD > 3.2) {
              item.group.visible = false;
              item.reflMesh.visible = false;
              continue;
            }
            item.group.visible = true;
            item.reflMesh.visible = true;

            // --- Wall-hung exhibition state (blend = 0) ---
            const wallX = d * 2.52;
            const wallY = END_WALL_Y;
            const wallZ = END_WALL_Z;
            const wallScale = 0.94;
            const wallRotY = 0;

            // --- 5-Painting Focus Reel Carousel state (blend = 1) ---
            const sign = d < 0 ? -1 : d > 0 ? 1 : 0;
            const centerLift = Math.exp(-1.45 * d * d);
            // Piecewise spacing: ±1 at ±2.62m, ±2 at ±4.84m — all 5 large frames close & unclipped!
            const reelX = sign * (absD <= 1 ? absD * 2.62 : 2.62 + (absD - 1) * 2.22);
            const reelY = END_WALL_Y + 0.02 * centerLift;
            // All 5 frames stay strictly in front of END_WALL (-26.0) — zero stone-wall clipping!
            const reelZ = END_WALL_Z + 0.92 * centerLift + Math.max(0, 0.14 - 0.07 * absD);
            const reelScale =
              absD <= 1 ? 1.38 - 0.44 * absD : Math.max(0.86, 0.94 - 0.04 * (absD - 1));
            const reelRotY = -Math.tanh(d * 0.4) * 0.045;

            const x = wallX + (reelX - wallX) * blend;
            const y = wallY + (reelY - wallY) * blend;
            const z = wallZ + (reelZ - wallZ) * blend;
            const sc = wallScale + (reelScale - wallScale) * blend;
            const ry = wallRotY + (reelRotY - wallRotY) * blend;

            item.group.position.set(x, y, z);
            item.group.rotation.y = ry;
            item.group.scale.setScalar(sc);

            // Fade frames beyond ±2 cleanly so exactly 5 crisp frames fill the exhibition wall
            const edgeFade = 1 - smoothstep(2.18, 2.85, absD);
            const reelShade = (0.89 + 0.11 * centerLift) * (0.12 + 0.88 * edgeFade);
            const shade = 0.96 + (reelShade - 0.96) * blend;
            item.artMat.color.setRGB(shade, shade, shade);
            item.group.visible = edgeFade > 0.03;

            // Subtle floor reflection
            item.reflMesh.position.set(x, HALL_FLOOR_Y - (y - HALL_FLOOR_Y) + 0.35, z);
            item.reflMesh.rotation.y = ry;
            item.reflMesh.scale.set(sc, -sc * 0.72, 1);
            item.reflMat.opacity = 0.14 * edgeFade;
            item.reflMesh.visible = edgeFade > 0.03;
          }

          renderer.render(scene, camera);
        };

        rafId = requestAnimationFrame(animate);
      } catch {
        if (!disposed) {
          setFallbackMode(true);
        }
      }
    };

    if (typeof IntersectionObserver !== "undefined") {
      proximityObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            void bootThreeEngine();
          }
        },
        { rootMargin: "900px 0px" },
      );
      proximityObserver.observe(sectionEl);
    } else {
      void bootThreeEngine();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      proximityObserver?.disconnect();
      observer?.disconnect();
      resizeObserver?.disconnect();
      removePointerEvents?.();
      for (const g of geometriesToDispose) g.dispose();
      for (const m of materialsToDispose) m.dispose();
      for (const t of texturesToDispose) t.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, [brands, fallbackMode, reducedMotion, jumpToBrand, navigateToBrand]);

  const currentPhase = getTourPhase(tourProgress);
  const isStaticOrFallback = reducedMotion || fallbackMode;
  const isOnLightWall = isStaticOrFallback || tourProgress >= 0.82;
  const isReelVisible = isStaticOrFallback || tourProgress >= 0.87;
  const activeBrand = brands[activeIndex] ?? brands[0];

  const fallbackTouchStart = useRef<number | null>(null);

  return (
    <section
      ref={sectionRef}
      id="thuong-hieu-uy-tin"
      data-cms-section="br20"
      aria-labelledby="br20h"
      className={`f2b-exhibit-section ${isStaticOrFallback ? "is-static-mode" : ""}`}
    >
      <div className="f2b-exhibit-sticky">
        {/* Three.js 3D Exhibition Stage OR Lightweight CSS 3D 5-Frame Focus Reel Fallback */}
        {!isStaticOrFallback ? (
          <div
            ref={canvasWrapRef}
            role="region"
            className={`f2b-exhibit-canvas-wrap ${isReelVisible ? "is-reel-interactive" : ""} ${
              isDragging ? "is-dragging" : ""
            }`}
            aria-label="Không gian triển lãm 3D Trung tâm Giao thương Quốc tế FOOD2BIZ"
          />
        ) : (
          <div
            className="f2b-fallback-stage"
            onTouchStart={(e) => {
              fallbackTouchStart.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (fallbackTouchStart.current === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - fallbackTouchStart.current;
              fallbackTouchStart.current = null;
              if (Math.abs(dx) > 36) stepReel(dx < 0 ? 1 : -1);
            }}
          >
            <div className="f2b-fallback-wall-title">
              <div className="f2b-fallback-wall-brand">FOOD2BIZ</div>
              <div className="f2b-fallback-wall-heading">{title}</div>
            </div>
            <div className="f2b-fallback-carousel">
              {brands.map((brand, idx) => {
                const d = wrapSignedDelta(idx, activeIndex, brands.length);
                const absD = Math.abs(d);
                if (absD > 2) return null;
                const sign = d < 0 ? -1 : d > 0 ? 1 : 0;
                const tx = sign * (absD === 1 ? 255 : absD === 2 ? 465 : 0);
                const tz = -absD * 60;
                const ry = -d * 6;
                const sc = absD === 0 ? 1.18 : absD === 1 ? 0.84 : 0.78;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => {
                      if (idx === activeIndex) {
                        navigateToBrand(brand.href);
                      } else {
                        jumpToBrand(idx);
                      }
                    }}
                    className={`f2b-fallback-card ${idx === activeIndex ? "is-center" : ""}`}
                    style={{
                      transform: `translate3d(${tx}px, 16px, ${tz}px) rotateY(${ry}deg) scale(${sc})`,
                      opacity: 1,
                      zIndex: 10 - absD,
                    }}
                    aria-label={`${brand.name} — ${brand.origin}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={brand.poster}
                      alt={`${brand.name} — ${brand.origin}`}
                      loading="lazy"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div
          className={`f2b-exhibit-vignette ${isOnLightWall ? "is-wall-clean" : ""}`}
          aria-hidden="true"
        />

        {/* Minimal Top Header (cleanly yields to the architectural wall title once inside main wall) */}
        <div className="f2b-exhibit-topbar">
          <div className={`f2b-exhibit-title-group ${isOnLightWall ? "is-hidden-on-wall" : ""}`}>
            <span className="f2b-exhibit-eyebrow">Trung tâm Giao thương Quốc tế FOOD2BIZ</span>
            <h2 id="br20h" className="v39-fd f2b-exhibit-heading">
              {title}
            </h2>
          </div>

          <div className="f2b-exhibit-actions">
            {!isStaticOrFallback && isReelVisible && (
              <button
                type="button"
                onClick={replayCinemaTour}
                className={`f2b-exhibit-pill-btn ${isOnLightWall ? "is-on-light-wall" : ""}`}
              >
                ↺ Xem lại hành trình
              </button>
            )}
            <Link
              href={viewAllHref}
              className={`f2b-exhibit-pill-btn ${isOnLightWall ? "is-on-light-wall" : ""}`}
            >
              {viewAllLabel} →
            </Link>
          </div>
        </div>

        {/* Minimal Tour Phase Progress (only during 0–85% corridor flight) */}
        {!isStaticOrFallback && (
          <div
            className={`f2b-exhibit-tour-hud ${isReelVisible ? "is-hidden" : ""}`}
            aria-live="polite"
          >
            <div className="f2b-exhibit-phase-row">
              <span>
                0{currentPhase.id} / 07 · {currentPhase.label}
              </span>
              <span>{Math.round(tourProgress * 100)}%</span>
            </div>
            <div className="f2b-exhibit-progress-track">
              <div
                className="f2b-exhibit-progress-fill"
                style={{ width: `${Math.max(3, Math.round(tourProgress * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* Subtle Left / Right Focus Reel Arrows */}
        <button
          type="button"
          className={`f2b-reel-side-arrow is-left ${isReelVisible ? "" : "is-hidden"}`}
          onClick={() => stepReel(-1)}
          aria-label="Thương hiệu trước"
        >
          ‹
        </button>
        <button
          type="button"
          className={`f2b-reel-side-arrow is-right ${isReelVisible ? "" : "is-hidden"}`}
          onClick={() => stepReel(1)}
          aria-label="Thương hiệu tiếp theo"
        >
          ›
        </button>

        {/* Clean Demo-Style Inline Caption Directly Beneath Center Painting (NO dark bar!) */}
        <div
          className={`f2b-reel-caption-wrap ${isReelVisible ? "" : "is-hidden"}`}
          onMouseEnter={() => {
            animRef.current.pointerHovering = true;
          }}
          onMouseLeave={() => {
            animRef.current.pointerHovering = false;
          }}
        >
          <Link href={activeBrand.href} prefetch={false} className="f2b-reel-inline-caption">
            <span>{activeBrand.name}</span>
            <span className="f2b-reel-inline-sep" aria-hidden="true">
              ·
            </span>
            <span>{activeBrand.origin}</span>
            <span className="f2b-reel-inline-sep" aria-hidden="true">
              ·
            </span>
            <span>{activeBrand.count > 0 ? `${activeBrand.count} mã` : "Chính ngạch"}</span>
          </Link>

          <div className="f2b-reel-dashes" role="tablist" aria-label="Chọn thương hiệu uy tín">
            {brands.map((brand, idx) => (
              <button
                key={brand.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Xem thương hiệu ${brand.name}`}
                title={`${brand.name} · ${brand.origin}`}
                onClick={() => jumpToBrand(idx)}
                className={`f2b-reel-dash ${idx === activeIndex ? "is-active" : ""}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Semantic SSR & Screen-Reader Catalog Index of all 21 brands (SEO + Zero-JS fallback) */}
      <nav aria-label="Danh sách 21 thương hiệu uy tín trên FOOD2BIZ" className="sr-only">
        <ul>
          {brands.map((brand) => (
            <li key={brand.id}>
              <Link href={brand.href} prefetch={false}>
                {brand.name} — {brand.origin} ({brand.count} mã)
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
