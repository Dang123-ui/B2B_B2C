// Structured CMS Schema & Loader cho 10+ trang Giải pháp theo ngành (/giai-phap/[segment]).
// - Đọc nội dung đã xuất bản từ Backend API (`/api/v1/public/pages/solution-{segment}`), gắn Cache Tag để revalidate tức thì.
// - Cho phép Admin chỉnh sửa từng section (Heading, Description, Rich Text, Image, Video, CTA, Product References,
//   Related Solutions, Visibility, Ordering, SEO Metadata) hoặc tạo mới ngành mà không cần sửa JSON hay React component.
import { cache } from "react";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { PUBLIC_CACHE } from "@/lib/site";

export const SolutionSectionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["hero", "challenges", "editorial", "products", "video", "cta", "related"]),
  order: z.number().int().nonnegative().default(0),
  enabled: z.boolean().default(true),
  heading: z.string().default(""),
  description: z.string().default(""),
  richText: z.string().default(""),
  imageUrl: z.string().nullable().optional(),
  videoUrl: z.string().nullable().optional(),
  ctaLabel: z.string().nullable().optional(),
  ctaHref: z.string().nullable().optional(),
  productSlugs: z.array(z.string()).default([]),
  relatedSegments: z.array(z.string()).default([]),
});

export const SolutionCmsPayloadSchema = z.object({
  segment: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string().optional().nullable(),
  version: z.number().int().nonnegative().optional(),
  sections: z.array(SolutionSectionSchema).default([]),
  seo: z
    .object({
      seo_title: z.string().nullable().optional(),
      meta_description: z.string().nullable().optional(),
      social_image_url: z.string().nullable().optional(),
      noindex: z.boolean().optional(),
    })
    .optional(),
});

export type SolutionSection = z.infer<typeof SolutionSectionSchema>;
export type SolutionCmsPayload = z.infer<typeof SolutionCmsPayloadSchema>;

function resolveSolutionCmsUrl(segment: string): string | null {
  const apiBase = process.env.API_INTERNAL_URL?.trim();
  if (apiBase) {
    return `${apiBase.replace(/\/$/, "")}/api/v1/public/pages/solution-${encodeURIComponent(segment)}`;
  }
  if (process.env.VERCEL) return null;
  return `http://localhost:8000/api/v1/public/pages/solution-${encodeURIComponent(segment)}`;
}

export const getPublicSolutionCms = cache(
  async (segment: string): Promise<SolutionCmsPayload | null> => {
    const url = resolveSolutionCmsUrl(segment);
    if (!url) return null;
    try {
      const res = await fetch(url, {
        ...PUBLIC_CACHE,
        next: {
          revalidate: PUBLIC_CACHE.next.revalidate,
          tags: [CACHE_TAGS.solutions, `content:solution:${segment}`, `cms:page:solution-${segment}`],
        },
        signal:
          typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
            ? AbortSignal.timeout(1_500)
            : undefined,
      });
      if (!res.ok) return null;
      const json: unknown = await res.json();
      const candidate =
        json && typeof json === "object" && "content" in json
          ? (json as { content: unknown }).content
          : json;
      const parsed = SolutionCmsPayloadSchema.safeParse(candidate);
      return parsed.success && parsed.data.sections.length > 0 ? parsed.data : null;
    } catch {
      return null;
    }
  },
);
