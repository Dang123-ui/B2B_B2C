// Loader Website Settings tập trung (CMS-Ready, React.cache, Zod-validated, Next Cache Tags).
// - Đọc trực tiếp từ `SITE_SETTINGS_CMS_URL` hoặc `${API_INTERNAL_URL}/api/v1/public/site-settings`.
// - Gắn tag `cms:site-settings` để khi Admin Publish Site Settings, cache tự làm mới ngay lập tức.
import { cache } from "react";
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettingsSchema,
  type SiteSettingsConfig,
} from "@/features/landing/site-settings-schema";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { PUBLIC_CACHE } from "@/lib/site";

export function parseSiteSettings(raw: unknown): SiteSettingsConfig {
  const parsed = SiteSettingsSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_SITE_SETTINGS;
}

function resolveSiteSettingsUrl(): string | null {
  const explicit = process.env.SITE_SETTINGS_CMS_URL?.trim();
  if (explicit) return explicit;
  const apiBase = process.env.API_INTERNAL_URL?.trim();
  if (apiBase) return `${apiBase.replace(/\/$/, "")}/api/v1/public/site-settings`;
  if (process.env.VERCEL) return null;
  return "http://localhost:8000/api/v1/public/site-settings";
}

export const getSiteSettings = cache(async (): Promise<SiteSettingsConfig> => {
  const endpoint = resolveSiteSettingsUrl();
  if (!endpoint) return DEFAULT_SITE_SETTINGS;
  try {
    const res = await fetch(endpoint, {
      ...PUBLIC_CACHE,
      next: { revalidate: PUBLIC_CACHE.next.revalidate, tags: [CACHE_TAGS.cmsSettings] },
      signal:
        typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(1_500)
          : undefined,
    });
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const raw: unknown = await res.json();
    const candidate =
      raw && typeof raw === "object" && "settings" in raw
        ? (raw as { settings: unknown }).settings
        : raw;
    return parseSiteSettings(candidate);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
});
