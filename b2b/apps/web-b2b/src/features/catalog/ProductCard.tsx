"use client";
/*
From Uiverse.io by sahilxkhadka
https://uiverse.io/sahilxkhadka/rotten-sloth-50
MIT License, Copyright (c) sahilxkhadka (Sahil Khadka)

From Uiverse.io by mrhyddenn
https://uiverse.io/mrhyddenn/massive-earwig-94
MIT License, Copyright (c) mrhyddenn

From Uiverse.io by Javierrocadev
https://uiverse.io/Javierrocadev/terrible-stingray-70
MIT License, Copyright (c) Javierrocadev (Javier Roca)

From Uiverse.io by dylanharriscameron
https://uiverse.io/dylanharriscameron/stupid-mole-90
MIT License, Copyright (c) dylanharriscameron (Dylan)
*/
import "./product-card.css";
import type { ProductSummary } from "@fudii/api-client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { EmptyState } from "@/components/EmptyState";
import {
  extractProductColorFromImage,
  getCachedProductRgb,
  getProductColorStyle,
  resolveCutoutImageUrl,
  type RgbTuple,
} from "./product-color";

const DEFAULT_SVG_PATH =
  "M 4,42 Q 4,8 38,16 L 266,70 Q 296,78 296,108 L 296,238 Q 296,264 270,264 L 30,264 Q 4,264 4,238 Z";

const DEFAULT_CLIP_PATH =
  "M 0.0133,0.1567 Q 0.0133,0.0299 0.1267,0.0597 L 0.8867,0.2612 Q 0.9867,0.291 0.9867,0.403 L 0.9867,0.8881 Q 0.9867,0.9851 0.9,0.9851 L 0.1,0.9851 Q 0.0133,0.9851 0.0133,0.8881 Z";

const HOVER_CLIP_PATH =
  "M 0.0133,0.1119 Q 0.0133,0.0149 0.1,0.0149 L 0.9,0.0149 Q 0.9867,0.0149 0.9867,0.1119 L 0.9867,0.8881 Q 0.9867,0.9851 0.9,0.9851 L 0.1,0.9851 Q 0.0133,0.9851 0.0133,0.8881 Z";

export interface ProductCardData {
  code: string;
  slug: string;
  name: string;
  brand: string;
  origin?: string | null;
  pack_size?: string | null;
  unit?: string | null;
  image?: string | null;
  shelfLife?: string | null;
  supplier?: string | null;
  rankLabel?: string | null;
}

export interface ProductCardProps {
  p: ProductSummary | ProductCardData;
  priority?: boolean;
  /** `"default"` for standard catalog cards; `"deal"` adds Diagonal Ribbon + Animated Red Border */
  variant?: "default" | "deal";
  /** Render wrapper tag (`"li"` inside `<ul>` grids, `"article"` inside rails) */
  as?: "li" | "article";
  /** Optional 1-based rank index for metallic Top nhập hàng display */
  rankIndex?: number;
  /** Deal ribbon text (only shown when `variant="deal"`) */
  ribbonLabel?: string;
  /** Quote policy CTA link */
  policyHref?: string;
  /** Optional extra className on outer wrapper (e.g. `snap-start`) */
  className?: string;
}

function parseRankDisplay(rankLabel?: string | null, rankIndex?: number) {
  const numMatch = rankLabel?.match(/Top\s*(\d+)/i);
  const rankNumber = numMatch ? Number(numMatch[1]) : (rankIndex ?? 1);
  const formattedNum = `#${String(rankNumber).padStart(2, "0")}`;

  if (rankLabel) {
    const parts = rankLabel.split("·").map((s) => s.trim());
    const sub = parts[1] || "Chính ngạch";
    return { formattedNum, kicker: "TOP NHẬP HÀNG", sub };
  }

  return {
    formattedNum,
    kicker: "TOP NHẬP HÀNG",
    sub: "Chính ngạch B2B",
  };
}

// Shared timestamp so a user's manual tap on touch devices isn't overridden immediately by scroll auto-morph
let lastManualTouchAt = 0;

export function ProductCard({
  p,
  priority = false,
  variant = "default",
  as = "li",
  rankIndex = 1,
  ribbonLabel = "GIÁ TỐT TUẦN NÀY",
  policyHref = "/#lien-he",
  className = "",
}: ProductCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `f2b-pc-clip-${uid}`;
  const refractId = `f2b-pc-refract-${uid}`;
  const shadowFilterId = `f2b-pc-shadow-${uid}`;
  const glass3dFilterId = `f2b-pc-g3d-${uid}`;
  const rimGradId = `f2b-pc-rim-${uid}`;
  const dealGradId = `f2b-pc-deal-${uid}`;

  const rootRef = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [addedToQuote, setAddedToQuote] = useState(false);

  const isActive = hovered || expanded;

  const extra = p as ProductCardData;
  const resolvedImage = resolveCutoutImageUrl(p.code, p.image);
  const initialRgb = getCachedProductRgb(p.code, p.image);
  const [dynamicRgb, setDynamicRgb] = useState<RgbTuple | null>(null);
  const activeRgb = initialRgb ?? dynamicRgb;

  // Dynamic Canvas color fallback ONLY for product images not already in the precomputed cache
  useEffect(() => {
    if (initialRgb || !resolvedImage) return;
    let active = true;
    extractProductColorFromImage(resolvedImage)
      .then((rgb) => {
        if (active) setDynamicRgb(rgb);
      })
      .catch(() => {
        // Fallback color stays active
      });
    return () => {
      active = false;
    };
  }, [initialRgb, resolvedImage]);

  // Coordinate single active expanded card across touch devices (so tapping card B collapses card A)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onActiveChange = (e: Event) => {
      const activeUid = (e as CustomEvent<{ uid: string | null }>).detail?.uid;
      if (activeUid !== uid) {
        setExpanded(false);
      }
    };
    window.addEventListener("f2b:pc-active", onActiveChange);
    return () => window.removeEventListener("f2b:pc-active", onActiveChange);
  }, [uid]);

  // Touch / Mobile Hover Solution:
  // On coarse-pointer / hover-less devices (phones & tablets), automatically morph the card centered
  // in the viewport so users experience the full Liquid Glass -> Product Color morphing animation
  // and 2 CTA pills smoothly while scrolling, without needing a mouse cursor.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = rootRef.current;
    if (!el) return;
    const isTouch = window.matchMedia?.("(hover: none), (pointer: coarse)").matches;
    const prefersReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!isTouch || prefersReduce || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
          if (Date.now() - lastManualTouchAt > 1200) {
            window.dispatchEvent(new CustomEvent("f2b:pc-active", { detail: { uid } }));
            setExpanded(true);
          }
        } else if (!entry.isIntersecting) {
          setExpanded((prev) => (prev ? false : prev));
        }
      },
      {
        rootMargin: "-30% 0px -30% 0px",
        threshold: [0, 0.55, 0.75],
      },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [uid]);

  // Collapse touch-expanded card when tapping outside or pressing Escape
  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        lastManualTouchAt = Date.now();
        setExpanded(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  const handleCardLinkClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (typeof window === "undefined") return;
    const isTouchDevice = window.matchMedia?.("(hover: none), (pointer: coarse)").matches;
    if (isTouchDevice && !expanded) {
      e.preventDefault();
      lastManualTouchAt = Date.now();
      window.dispatchEvent(new CustomEvent("f2b:pc-active", { detail: { uid } }));
      setExpanded(true);
    }
  };

  const handleAddQuote = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("f2b:add-quote", {
          detail: {
            code: p.code,
            slug: p.slug,
            name: p.name,
            pack: p.pack_size || "Quy cách chuẩn B2B",
            supplier: extra.supplier || "FOOD2BIZ",
            imageUrl: resolvedImage ?? p.image ?? null,
            qty: 1,
          },
        }),
      );
    }
    setAddedToQuote(true);
    window.setTimeout(() => setAddedToQuote(false), 1800);
  };

  const isDeal = variant === "deal";
  const rank = parseRankDisplay(extra.rankLabel, rankIndex);
  const brandOrigin = [p.brand, p.origin].filter(Boolean).join(" · ");
  const packLabel = p.pack_size ? `Quy cách: ${p.pack_size}` : null;
  const shelfOrUnit = extra.shelfLife
    ? extra.shelfLife.includes("Đơn vị")
      ? extra.shelfLife
      : `HSD tiêu chuẩn ${extra.shelfLife}`
    : p.unit
      ? `Đơn vị: ${p.unit}`
      : null;

  const Wrapper = as;

  return (
    <Wrapper
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={rootRef as any}
      data-product-card={isDeal ? "deal" : "standard"}
      data-product-code={p.code}
      data-expanded={expanded ? "true" : "false"}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={getProductColorStyle(activeRgb)}
      className={`f2b-pc ${isDeal ? "f2b-pc--deal" : ""} ${className}`}
    >
      {/* Hidden SVG definitions (unique IDs per card):
          1. objectBoundingBox clipPath (attribute-driven d so Chromium ALWAYS clips 100% cleanly — ZERO rectangular bleed!)
          2. Convex water-drop feDisplacementMap optical lens refraction
          3. External-only soft 3D shadow filter
          4. Real 3D Poured Liquid Glass Specular Bevel Lighting filter (feSpecularLighting on blurred SourceAlpha dome!) */}
      <svg className="f2b-pc-clip-defs" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={isActive ? HOVER_CLIP_PATH : DEFAULT_CLIP_PATH} />
          </clipPath>

          {/* Convex water-drop optical refraction filter */}
          <filter
            id={refractId}
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href="/images/liquid-lens-map.png"
              preserveAspectRatio="none"
              x="0"
              y="0"
              width="100%"
              height="100%"
              result="lensMap"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lensMap"
              scale={28}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          {/* External-only 3D shadow: punches out card interior so Liquid Glass stays 100% transparent */}
          <filter id={shadowFilterId} x="-22%" y="-18%" width="144%" height="148%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="11" result="blur" />
            <feOffset dx="0" dy="12" result="offsetBlur" />
            <feFlood floodColor="#18141E" floodOpacity="0.22" result="shadowColor" />
            <feComposite in="shadowColor" in2="offsetBlur" operator="in" result="softShadow" />
            <feComposite in="softShadow" in2="SourceAlpha" operator="out" />
          </filter>

          {/* True 3D Poured Crystal Liquid-Glass Bevel & Specular Mirror Lighting (100% clipped to exact morphing shape!) */}
          <filter
            id={glass3dFilterId}
            x="-6%"
            y="-6%"
            width="112%"
            height="112%"
            colorInterpolationFilters="sRGB"
          >
            {/* Create thick 3D rounded glass dome height-map from SourceAlpha */}
            <feGaussianBlur in="SourceAlpha" stdDeviation="6.5" result="dome" />

            {/* Overhead Top-Left Studio Mirror Light */}
            <feSpecularLighting
              in="dome"
              surfaceScale={8}
              specularConstant={1.85}
              specularExponent={26}
              lightingColor="#FFFFFF"
              result="specTL"
            >
              <fePointLight x={-60} y={-80} z={170} />
            </feSpecularLighting>
            <feComposite in="specTL" in2="SourceAlpha" operator="in" result="specTLClipped" />

            {/* Bottom-Right Caustic Bounce Light */}
            <feSpecularLighting
              in="dome"
              surfaceScale={7}
              specularConstant={1.5}
              specularExponent={22}
              lightingColor="#FFFFFF"
              result="specBR"
            >
              <fePointLight x={360} y={340} z={150} />
            </feSpecularLighting>
            <feComposite in="specBR" in2="SourceAlpha" operator="in" result="specBRClipped" />

            {/* Dark internal glass refractive wall thickness (inner shadow bevel along edges) */}
            <feMorphology in="SourceAlpha" operator="erode" radius="4.5" result="eroded" />
            <feGaussianBlur in="eroded" stdDeviation="3.2" result="erodedBlur" />
            <feComposite in="SourceAlpha" in2="erodedBlur" operator="out" result="innerRing" />
            <feFlood floodColor="#1A1624" floodOpacity="0.34" result="darkGlass" />
            <feComposite in="darkGlass" in2="innerRing" operator="in" result="darkEdge" />

            {/* Merge dark glass thickness + bright top-left & bottom-right liquid mirror highlights */}
            <feMerge>
              <feMergeNode in="darkEdge" />
              <feMergeNode in="specTLClipped" />
              <feMergeNode in="specBRClipped" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* LAYER 1 (z:1) — External-Only 3D Shadow (interior 100% transparent) */}
      <div className="f2b-pc-shadow" aria-hidden="true">
        <svg
          className="f2b-pc-shadow-svg"
          viewBox="0 0 300 268"
          preserveAspectRatio="none"
          focusable="false"
        >
          <path
            className="f2b-pc-morph-path"
            d={DEFAULT_SVG_PATH}
            fill="#000000"
            filter={`url(#${shadowFilterId})`}
          />
        </svg>
      </div>

      {/* LAYER 2 + 3 CLIPPED CONTAINER — Outer wrapper holds clip-path ONLY (zero box-shadow/backdrop-filter conflict -> ZERO bleed!) */}
      <div
        className="f2b-pc-surface-clip"
        style={{ clipPath: `url(#${clipId})`, WebkitClipPath: `url(#${clipId})` }}
        aria-hidden="true"
      >
        {/* LAYER 2 (z:2) — Crystal-Clear Liquid Glass surface + SVG feDisplacementMap refraction */}
        <div
          className="f2b-pc-glass"
          style={{
            backdropFilter: `url(#${refractId}) saturate(175%) brightness(1.05)`,
            WebkitBackdropFilter: `url(#${refractId}) saturate(175%) brightness(1.05)`,
          }}
        />

        {/* LAYER 3 (z:3) — Adaptive Product Color (localized aura default -> rich translucent liquid-glass color hover) */}
        <div className="f2b-pc-adaptive-bg">
          <div className="f2b-pc-local-aura" />
          <div className="f2b-pc-hover-gradient" />
        </div>
      </div>

      {/* LAYER 4 (z:4) — 3D Poured Crystal Liquid-Glass Bevel Specular Lighting + Crisp Mirror Rim + Animated Red Border */}
      <svg
        className="f2b-pc-svg-frame"
        viewBox="0 0 300 268"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 1)" />
            <stop offset="28%" stopColor="rgba(255, 255, 255, 0.88)" />
            <stop offset="52%" stopColor="rgba(255, 255, 255, 0.25)" />
            <stop offset="78%" stopColor="rgba(255, 255, 255, 0.9)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 1)" />
          </linearGradient>
          {isDeal && (
            <linearGradient id={dealGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff7a7a" />
              <stop offset="50%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
          )}
        </defs>

        {/* True 3D poured crystal bevel + dual-light liquid mirror specular highlights (100% clipped to exact shape!) */}
        <path
          className="f2b-pc-morph-path f2b-pc-glass-3d-bevel"
          d={DEFAULT_SVG_PATH}
          fill="#FFFFFF"
          filter={`url(#${glass3dFilterId})`}
        />

        {/* Crisp outer mirror rim hugging the exact curved perimeter */}
        <path
          className="f2b-pc-morph-path f2b-pc-glass-rim"
          d={DEFAULT_SVG_PATH}
          stroke={`url(#${rimGradId})`}
          vectorEffect="non-scaling-stroke"
        />

        {isDeal && (
          <>
            <path
              className="f2b-pc-morph-path f2b-pc-deal-base-stroke"
              d={DEFAULT_SVG_PATH}
              vectorEffect="non-scaling-stroke"
            />
            <path
              className="f2b-pc-morph-path f2b-pc-deal-glow-stroke"
              d={DEFAULT_SVG_PATH}
              pathLength={100}
              vectorEffect="non-scaling-stroke"
            />
            <path
              className="f2b-pc-morph-path f2b-pc-deal-runner-stroke"
              d={DEFAULT_SVG_PATH}
              stroke={`url(#${dealGradId})`}
              pathLength={100}
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </svg>

      {/* LAYER 5 (z:5) — Stacked Top nhập hàng Metallic Cluster & Product Information */}
      <div className="f2b-pc-content">
        <div className="f2b-pc-rank" data-pc-rank="true">
          <span className="f2b-pc-rank-kicker">
            <svg
              className="f2b-pc-rank-crown"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M5 18h14v2H5v-2zm14-2H5L3 7l5.5 4L12 5l3.5 6L21 7l-2 9z" />
            </svg>
            {rank.kicker}
          </span>
          <span className="f2b-pc-rank-num" aria-hidden="true">
            {rank.formattedNum}
          </span>
          <span className="f2b-pc-rank-sub">{rank.sub}</span>
        </div>

        <div className="f2b-pc-info" data-pc-info="true">
          <span className="f2b-pc-brand">{brandOrigin}</span>
          <h3 className="f2b-pc-title">{p.name}</h3>
          <ul className="f2b-pc-meta-list">
            {packLabel && (
              <li className="f2b-pc-meta-row">
                <svg
                  className="f2b-pc-meta-ico"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                  <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
                </svg>
                <span>{packLabel}</span>
              </li>
            )}
            {shelfOrUnit && (
              <li className="f2b-pc-meta-row">
                <svg
                  className="f2b-pc-meta-ico"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span>{shelfOrUnit}</span>
              </li>
            )}
            {extra.supplier && (
              <li className="f2b-pc-meta-row">
                <svg
                  className="f2b-pc-meta-ico"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
                <span>{extra.supplier}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* LAYER 6 (z:6) — Full-Card Link to Product Detail + 90x90 Hover Circle + Floating 3D Transparent Cutout */}
      <Link
        href={`/san-pham/${p.slug}`}
        prefetch={false}
        onClick={handleCardLinkClick}
        aria-label={`Xem chi tiết ${p.name}`}
        className="f2b-pc-card-link"
      />
      <div className="f2b-pc-media" aria-hidden="true">
        <div className="f2b-pc-circle" data-pc-circle="true" />
        <div className="f2b-pc-img-wrap" data-pc-image="true">
          {resolvedImage ? (
            <picture className="block h-full w-full">
              <img
                src={resolvedImage}
                alt={p.name}
                loading={priority ? "eager" : "lazy"}
                decoding="async"
                width={240}
                height={240}
                className="f2b-pc-img"
              />
            </picture>
          ) : (
            <span className="f2b-pc-img-fallback">{p.brand || "FOOD2BIZ"}</span>
          )}
        </div>
      </div>

      {/* LAYER 7 (z:7) — Two Slide-Up Liquid Glass CTA Pills (Hidden by Default) */}
      <div className="f2b-pc-actions" data-pc-actions="true">
        <Link href={policyHref} className="f2b-pc-btn f2b-pc-btn--ghost">
          Nhận báo giá
        </Link>
        <button
          type="button"
          onClick={handleAddQuote}
          className={`f2b-pc-btn f2b-pc-btn--primary ${addedToQuote ? "f2b-pc-btn--added" : ""}`}
        >
          {addedToQuote ? "Đã thêm ✓" : "+ Thêm báo giá"}
        </button>
      </div>

      {/* LAYER 8 (z:8) — Sleek Diagonal Red Ribbon (Deal Variant ONLY, Always Topmost) */}
      {isDeal && (
        <div className="f2b-pc-ribbon" data-pc-ribbon="true" aria-label={ribbonLabel}>
          <span className="f2b-pc-ribbon-text">{ribbonLabel}</span>
        </div>
      )}
    </Wrapper>
  );
}

/**
 * Lưới sản phẩm tái sử dụng:
 * - `prioritizeFirst` mặc định `0` để KHÔNG preload ảnh dưới fold.
 * - Chỉ truyền `prioritizeFirst={4}` ở lưới chính đầu trang danh mục/sản phẩm.
 */
export function ProductGrid({
  items,
  prioritizeFirst = 0,
  emptyTitle = "Không có sản phẩm phù hợp",
  emptyDescription = "Hãy thử bỏ bớt điều kiện lọc hoặc tìm theo từ khóa khác.",
  resetHref,
}: {
  items: ProductSummary[];
  prioritizeFirst?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  resetHref?: string;
}) {
  if (!items.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionHref={resetHref}
        actionLabel={resetHref ? "Xem tất cả sản phẩm" : undefined}
      />
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 pt-6 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p, i) => (
        <ProductCard key={p.slug} p={p} rankIndex={i + 1} priority={i < prioritizeFirst} />
      ))}
    </ul>
  );
}
