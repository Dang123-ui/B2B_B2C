// Loaders chuẩn hóa không chồng chéo cho dữ liệu CMS công khai từ Backend:
// 1. `GET /api/v1/public/stats` (`PUBLIC_STATS_CMS_URL`) — số liệu tổng hợp động (không static).
// 2. `GET /api/v1/public/partner-logos` (`PARTNER_LOGOS_CMS_URL`) — danh sách logo khách hàng & chuỗi bán lẻ (CRUD từ CMS).
// 3. `GET /api/v1/public/pages/solution-{segment}` — nội dung structured CMS cho từng trang giải pháp.
// 4. `GET /api/v1/public/ecatalogues/{slug}/manifest` — metadata PDF/page assets từ MinIO cho Flipbook Engine.
// Gắn Next.js Cache Tags + ISR 5 phút để On-Demand Revalidation làm mới tức thì khi Admin Publish.
import { cache } from "react";
import { z } from "zod";
import { ClientLogoSchema } from "@/features/landing/landing-schema";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { PUBLIC_CACHE } from "@/lib/site";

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

export const EcatalogueFlipbookManifestSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional().nullable(),
  thumbnailUrl: z.string().optional().nullable(),
  pdfUrl: z.string().optional().nullable(),
  theme: z
    .object({
      bg: z.string().optional(),
      accent: z.string().optional(),
    })
    .optional(),
  pages: z
    .array(
      z.object({
        pageNumber: z.number().int().positive(),
        label: z.string().optional(),
        imageUrl: z.string().min(1),
        thumbnailUrl: z.string().optional(),
        width: z.number().int().positive().optional(),
        height: z.number().int().positive().optional(),
        alt: z.string().optional(),
      }),
    )
    .default([]),
  relatedProductSlugs: z.array(z.string()).default([]),
  version: z.number().int().nonnegative().optional(),
});

export type EcatalogueFlipbookManifest = z.infer<typeof EcatalogueFlipbookManifestSchema>;

function resolveBackendPublicUrl(explicitEnv: string | undefined, path: string): string | null {
  const explicit = explicitEnv?.trim();
  if (explicit) return explicit;
  const apiBase = process.env.API_INTERNAL_URL?.trim();
  if (apiBase) return `${apiBase.replace(/\/$/, "")}${path}`;
  if (process.env.VERCEL) return null;
  return `http://localhost:8000${path}`;
}

async function fetchJsonTagged(
  url: string,
  tags: string[],
  timeoutMs = 1_500,
): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      ...PUBLIC_CACHE,
      next: { revalidate: PUBLIC_CACHE.next.revalidate, tags },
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
  const url = resolveBackendPublicUrl(process.env.PUBLIC_STATS_CMS_URL, "/api/v1/public/stats");
  if (!url) return null;
  const raw = await fetchJsonTagged(url, [CACHE_TAGS.cmsStats]);
  const parsed = PublicSiteStatsSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
});

export const getPublicPartnerLogos = cache(async (): Promise<PartnerLogosPayload | null> => {
  const url = resolveBackendPublicUrl(
    process.env.PARTNER_LOGOS_CMS_URL,
    "/api/v1/public/partner-logos",
  );
  if (!url) return null;
  const raw = await fetchJsonTagged(url, [CACHE_TAGS.cmsPartnerLogos]);
  const parsed = PartnerLogosPayloadSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
});

export const getPublicEcatalogueManifest = cache(
  async (slug: string): Promise<EcatalogueFlipbookManifest | null> => {
    const url = resolveBackendPublicUrl(
      undefined,
      `/api/v1/public/ecatalogues/${encodeURIComponent(slug)}/manifest`,
    );
    if (!url) return null;
    const raw = await fetchJsonTagged(url, [
      CACHE_TAGS.ecatalogues,
      `content:ecatalogue:${slug}`,
    ]);
    const parsed = EcatalogueFlipbookManifestSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },
);
