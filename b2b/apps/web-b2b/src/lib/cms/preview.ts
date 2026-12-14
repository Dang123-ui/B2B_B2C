// Guardrail cho CMS Preview / Draft Mode (B1a chuẩn bị sẵn, B1b nối auth + draft API):
// - Bảo vệ preview bằng header `Cache-Control: no-store` & `X-Robots-Tag: noindex, nofollow`.
// - Fail-closed: nếu chưa xác thực admin/editor, tuyệt đối không trả draft config ra public.
import {
  DEFAULT_LANDING_CONFIG,
  LandingPageConfigSchema,
  type LandingPageConfig,
} from "@/features/landing/landing-schema";

export const CMS_PREVIEW_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

export interface PreviewValidationResult {
  ok: boolean;
  config: LandingPageConfig;
  errors: string[];
}

/** Validate bản nháp CMS trước khi đưa vào cùng renderer preview với website công khai. */
export function validateCmsPreviewPayload(raw: unknown): PreviewValidationResult {
  const parsed = LandingPageConfigSchema.safeParse(raw);
  if (parsed.success) {
    return { ok: true, config: parsed.data, errors: [] };
  }
  return {
    ok: false,
    config: DEFAULT_LANDING_CONFIG,
    errors: parsed.error.issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`),
  };
}
