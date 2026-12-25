// Loader cấu hình Landing Page (CMS-Ready, Single Source of Truth từ Backend API):
// - Ưu tiên đọc từ `LANDING_CMS_URL` hoặc `${API_INTERNAL_URL}/api/v1/public/pages/home`.
// - Gắn Next.js Cache Tag `cms:page:home` + ISR 5 phút để On-Demand Revalidation cập nhật tức thì khi Admin Publish.
// - Chỉ fallback sang DEFAULT_LANDING_CONFIG có kiểm soát (preview không có Backend / CMS endpoint chưa triển khai).
import { cache } from "react";
import {
  DEFAULT_LANDING_CONFIG,
  LandingPageConfigSchema,
  type LandingPageConfig,
} from "@/features/landing/landing-schema";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { PUBLIC_CACHE } from "@/lib/site";

export function parseLandingConfig(raw: unknown): LandingPageConfig {
  const parsed = LandingPageConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_LANDING_CONFIG;
}

function resolveLandingCmsUrl(): string | null {
  const explicit = process.env.LANDING_CMS_URL?.trim();
  if (explicit) return explicit;
  const apiBase = process.env.API_INTERNAL_URL?.trim();
  if (apiBase) return `${apiBase.replace(/\/$/, "")}/api/v1/public/pages/home`;
  if (process.env.VERCEL) return null;
  return "http://localhost:8000/api/v1/public/pages/home";
}

export const getLandingConfig = cache(async (): Promise<LandingPageConfig> => {
  const cmsUrl = resolveLandingCmsUrl();
  if (!cmsUrl) {
    return DEFAULT_LANDING_CONFIG;
  }

  try {
    const res = await fetch(cmsUrl, {
      ...PUBLIC_CACHE,
      next: { revalidate: PUBLIC_CACHE.next.revalidate, tags: [CACHE_TAGS.cmsHome] },
      signal:
        typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(1_500)
          : undefined,
    });
    if (!res.ok) return DEFAULT_LANDING_CONFIG;
    const json: unknown = await res.json();
    // Hỗ trợ cả envelope `{ data, content, payload }` hoặc object LandingPageConfig trực tiếp.
    const candidate =
      json && typeof json === "object" && "content" in json
        ? (json as { content: unknown }).content
        : json;
    return parseLandingConfig(candidate);
  } catch {
    return DEFAULT_LANDING_CONFIG;
  }
});
