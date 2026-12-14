// Loader Website Settings tập trung (CMS-Ready, React.cache, Zod-validated).
import { cache } from "react";
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettingsSchema,
  type SiteSettingsConfig,
} from "@/features/landing/site-settings-schema";

export function parseSiteSettings(raw: unknown): SiteSettingsConfig {
  const parsed = SiteSettingsSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_SITE_SETTINGS;
}

export const getSiteSettings = cache(async (): Promise<SiteSettingsConfig> => {
  const endpoint = process.env.SITE_SETTINGS_CMS_URL?.trim();
  if (!endpoint) return DEFAULT_SITE_SETTINGS;
  try {
    const res = await fetch(endpoint, {
      cache: "no-store",
      signal:
        typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(1_500)
          : undefined,
    });
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    return parseSiteSettings(await res.json());
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
});
