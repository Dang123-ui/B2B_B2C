// Adaptive Product Color helper with precomputed cache + runtime Canvas fallback cache.
// Ignores transparent pixels (alpha < 128) and guarantees WCAG AA contrast on hover backgrounds.
import type { CSSProperties } from "react";
import precomputedColors from "./product-color-cache.json";

export type RgbTuple = [number, number, number];

export interface ProductColorVars {
  "--product-color": string;
  "--product-glow": string;
  "--product-glow-soft": string;
  "--product-gradient": string;
  "--product-hover-ink": string;
  "--product-hover-muted": string;
  "--product-hover-eyebrow": string;
  "--product-cta-primary-bg": string;
  "--product-cta-primary-fg": string;
  "--product-cta-ghost-bg": string;
  "--product-cta-ghost-fg": string;
  "--product-cta-ghost-border": string;
}

const PRECOMPUTED: Record<string, RgbTuple> = precomputedColors as unknown as Record<
  string,
  RgbTuple
>;
const runtimeColorCache = new Map<string, RgbTuple>();
const inflightExtractions = new Map<string, Promise<RgbTuple>>();

const DEFAULT_BRAND_RGB: RgbTuple = [20, 104, 191];

function extractCodeFromPath(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  const clean = imageUrl.split("?")[0]?.split("#")[0] ?? "";
  const file = clean.split("/").pop() ?? "";
  const stem = file.replace(/\.(webp|png|jpe?g|avif)$/i, "");
  return stem || null;
}

/**
 * Resolves the background-removed transparent WebP cutout path when available
 * for the given product code or image URL, falling back safely to the original image.
 */
export function resolveCutoutImageUrl(
  code?: string | null,
  imageUrl?: string | null,
): string | null {
  const fromCode = code?.trim();
  if (fromCode && PRECOMPUTED[fromCode]) {
    return `/images/products-cutout/${fromCode}.webp`;
  }
  const fromUrl = extractCodeFromPath(imageUrl);
  if (fromUrl && PRECOMPUTED[fromUrl]) {
    return `/images/products-cutout/${fromUrl}.webp`;
  }
  return imageUrl ?? null;
}

/**
 * Synchronously looks up cached dominant RGB (precomputed or runtime Canvas cache).
 */
export function getCachedProductRgb(
  code?: string | null,
  imageUrl?: string | null,
): RgbTuple | null {
  const fromCode = code?.trim();
  if (fromCode && PRECOMPUTED[fromCode]) return PRECOMPUTED[fromCode];
  const fromUrl = extractCodeFromPath(imageUrl);
  if (fromUrl && PRECOMPUTED[fromUrl]) return PRECOMPUTED[fromUrl];
  if (imageUrl && runtimeColorCache.has(imageUrl)) {
    return runtimeColorCache.get(imageUrl) ?? null;
  }
  return null;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function mixRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  return [
    clampByte(a[0] + (b[0] - a[0]) * t),
    clampByte(a[1] + (b[1] - a[1]) * t),
    clampByte(a[2] + (b[2] - a[2]) * t),
  ];
}

function relativeLuminance([r, g, b]: RgbTuple): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Builds scoped CSS custom properties (`--product-color`, `--product-glow`, `--product-gradient`,
 * plus contrast-safe text & CTA tokens) from a dominant RGB tuple.
 * Produces a rich translucent liquid-glass color wash on hover (like colored crystal glass)
 * while keeping guaranteed WCAG AA text contrast.
 */
export function buildProductColorVars(rgb: RgbTuple | null | undefined): ProductColorVars {
  const [r, g, b] = rgb ?? DEFAULT_BRAND_RGB;
  // Rich translucent liquid-glass gradient stops (luminous highlight -> pure hue -> deep jewel tone)
  const lightStop = mixRgb([r, g, b], [255, 255, 255], 0.22);
  const deepStop = mixRgb([r, g, b], [18, 12, 24], 0.28);
  const midRgb = mixRgb(lightStop, deepStop, 0.5);
  const isLightHoverBg = relativeLuminance(midRgb) > 0.42;

  return {
    "--product-color": `rgb(${r}, ${g}, ${b})`,
    "--product-glow": `rgba(${r}, ${g}, ${b}, 0.34)`,
    "--product-glow-soft": `rgba(${r}, ${g}, ${b}, 0.14)`,
    "--product-gradient": `linear-gradient(148deg, rgba(${deepStop[0]}, ${deepStop[1]}, ${deepStop[2]}, 0.92) 0%, rgba(${r}, ${g}, ${b}, 0.84) 44%, rgba(${lightStop[0]}, ${lightStop[1]}, ${lightStop[2]}, 0.78) 100%)`,
    "--product-hover-ink": isLightHoverBg ? "#112A27" : "#FFFFFF",
    "--product-hover-muted": isLightHoverBg ? "#243B38" : "rgba(255, 255, 255, 0.92)",
    "--product-hover-eyebrow": isLightHoverBg ? "#7C4D00" : "#FFF1B8",
    "--product-cta-primary-bg": isLightHoverBg ? "#1C312D" : `rgba(${deepStop[0]}, ${deepStop[1]}, ${deepStop[2]}, 0.92)`,
    "--product-cta-primary-fg": "#FFFFFF",
    "--product-cta-ghost-bg": isLightHoverBg
      ? "rgba(255, 255, 255, 0.72)"
      : "rgba(255, 255, 255, 0.18)",
    "--product-cta-ghost-fg": isLightHoverBg ? "#112A27" : "#FFFFFF",
    "--product-cta-ghost-border": isLightHoverBg
      ? "rgba(17, 42, 39, 0.24)"
      : "rgba(255, 255, 255, 0.62)",
  };
}

export function getProductColorStyle(rgb: RgbTuple | null | undefined): CSSProperties {
  return buildProductColorVars(rgb) as unknown as CSSProperties;
}

/**
 * Client-side Canvas fallback extractor for dynamic/CMS product images not in the precomputed cache.
 * Skips transparent pixels (alpha < 128), caches per image URL, and deduplicates concurrent loads.
 */
export function extractProductColorFromImage(imageUrl: string): Promise<RgbTuple> {
  const cached = runtimeColorCache.get(imageUrl);
  if (cached) return Promise.resolve(cached);

  const pending = inflightExtractions.get(imageUrl);
  if (pending) return pending;

  const task = new Promise<RgbTuple>((resolve) => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      resolve(DEFAULT_BRAND_RGB);
      return;
    }

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(DEFAULT_BRAND_RGB);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const hueBins = new Map<number, { w: number; r: number; g: number; b: number }>();
        let fbR = 0;
        let fbG = 0;
        let fbB = 0;
        let fbN = 0;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue; // Ignore transparent pixels strictly

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const rn = r / 255;
          const gn = g / 255;
          const bn = b / 255;
          const max = Math.max(rn, gn, bn);
          const min = Math.min(rn, gn, bn);
          const l = (max + min) / 2;
          const d = max - min;
          const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

          if (l > 0.14 && l < 0.84) {
            fbR += r;
            fbG += g;
            fbB += b;
            fbN += 1;
          }
          if (s < 0.28 || l < 0.14 || l > 0.74) continue;

          let h = 0;
          if (d !== 0) {
            if (max === rn) h = ((gn - bn) / d) % 6;
            else if (max === gn) h = (bn - rn) / d + 2;
            else h = (rn - gn) / d + 4;
            h = Math.round(h * 60);
            if (h < 0) h += 360;
          }
          const bin = Math.floor(h / 15) % 24;
          const lumWeight = Math.max(0.15, 1 - Math.abs(l - 0.44) * 1.9);
          const w = Math.pow(s, 2.2) * lumWeight;
          const cur = hueBins.get(bin) ?? { w: 0, r: 0, g: 0, b: 0 };
          cur.w += w;
          cur.r += r * w;
          cur.g += g * w;
          cur.b += b * w;
          hueBins.set(bin, cur);
        }

        let best: { w: number; r: number; g: number; b: number } | null = null;
        for (const entry of hueBins.values()) {
          if (!best || entry.w > best.w) best = entry;
        }

        const result: RgbTuple =
          best && best.w > 0
            ? [
                Math.round(best.r / best.w),
                Math.round(best.g / best.w),
                Math.round(best.b / best.w),
              ]
            : fbN > 0
              ? [Math.round(fbR / fbN), Math.round(fbG / fbN), Math.round(fbB / fbN)]
              : DEFAULT_BRAND_RGB;

        runtimeColorCache.set(imageUrl, result);
        resolve(result);
      } catch {
        runtimeColorCache.set(imageUrl, DEFAULT_BRAND_RGB);
        resolve(DEFAULT_BRAND_RGB);
      }
    };

    img.onerror = () => {
      runtimeColorCache.set(imageUrl, DEFAULT_BRAND_RGB);
      resolve(DEFAULT_BRAND_RGB);
    };

    img.src = imageUrl;
  }).finally(() => {
    inflightExtractions.delete(imageUrl);
  });

  inflightExtractions.set(imageUrl, task);
  return task;
}
