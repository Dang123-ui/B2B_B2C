// Loaders chuẩn hóa không chồng chéo cho dữ liệu CMS công khai bổ sung từ Backend:
// 1. `GET /api/v1/public/stats` (`PUBLIC_STATS_CMS_URL`) — số liệu tổng hợp động (không static).
// 2. `GET /api/v1/public/partner-logos` (`PARTNER_LOGOS_CMS_URL`) — danh sách logo khách hàng & chuỗi bán lẻ (CRUD từ CMS).
// Khi backend chưa bật endpoint tương ứng, trả `null` fail-safe để Web B2B tự tính từ API danh mục hoặc cấu hình CMS mặc định.
import { cache } from "react";
import { z } from "zod";
import { ClientLogoSchema } from "@/features/landing/landing-schema";

export const PublicSiteStatsSchema = z.object({
  products: z.number().int().nonnegative().optional(),
  imported: z.number().int().nonnegative().optional(),
  origins: z.number().int().nonnegative().optional(),
  brands: z.number().int().nonnegative().optional(),
  categories: z.number().int().nonnegative().optional(),
  suppliers: z.number().int().nonnegative().optional(),
  customers: z.number().int().nonnegative().optional(),
  chains: z.number().int().nonnegative().optional(),
});

export type PublicSiteStats = z.infer<typeof PublicSiteStatsSchema>;

export const PartnerLogosPayloadSchema = z.object({
  customers: z.array(ClientLogoSchema),
  chains: z.array(ClientLogoSchema),
});

export type PartnerLogosPayload = z.infer<typeof PartnerLogosPayloadSchema>;

async function fetchJsonSafe(url: string, timeoutMs = 1_500): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal:
        typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(timeoutMs)
          : undefined,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export const getPublicSiteStats = cache(async (): Promise<PublicSiteStats | null> => {
  const url = process.env.PUBLIC_STATS_CMS_URL?.trim();
  if (!url) return null;
  const raw = await fetchJsonSafe(url);
  const parsed = PublicSiteStatsSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
});

export const getPublicPartnerLogos = cache(async (): Promise<PartnerLogosPayload | null> => {
  const url = process.env.PARTNER_LOGOS_CMS_URL?.trim();
  if (!url) return null;
  const raw = await fetchJsonSafe(url);
  const parsed = PartnerLogosPayloadSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
});
