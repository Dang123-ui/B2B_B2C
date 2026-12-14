// Loader cấu hình Landing Page (CMS-Ready):
// - Bọc React.cache() để khử trùng lặp trong cùng 1 SSR request.
// - Khi Admin CMS Landing Editor (W2/W3) kích hoạt endpoint cấu hình (LANDING_CMS_URL),
//   hàm tự động fetch JSON cấu hình + validate bằng LandingPageConfigSchema (Zod).
// - Nếu chưa bật CMS endpoint hoặc payload lỗi, fail-safe về DEFAULT_LANDING_CONFIG.
import { cache } from "react";
import {
  DEFAULT_LANDING_CONFIG,
  LandingPageConfigSchema,
  type LandingPageConfig,
} from "@/features/landing/landing-schema";

export function parseLandingConfig(raw: unknown): LandingPageConfig {
  const parsed = LandingPageConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_LANDING_CONFIG;
}

export const getLandingConfig = cache(async (): Promise<LandingPageConfig> => {
  const cmsUrl = process.env.LANDING_CMS_URL?.trim();
  if (!cmsUrl) {
    return DEFAULT_LANDING_CONFIG;
  }

  try {
    const res = await fetch(cmsUrl, {
      cache: "no-store",
      signal:
        typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(1_500)
          : undefined,
    });
    if (!res.ok) return DEFAULT_LANDING_CONFIG;
    const json: unknown = await res.json();
    return parseLandingConfig(json);
  } catch {
    return DEFAULT_LANDING_CONFIG;
  }
});
