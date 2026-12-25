import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { DynamicSolutionSections } from "@/features/solutions/DynamicSolutionSections";
import { SOLUTION_VISUAL_BY_SEGMENT } from "@/features/solutions/solution-catalog";
import { getPublicSolutionCms } from "@/features/solutions/solution-cms";
import v39Pages from "@/features/solutions/v39-solution-pages.json";
import { V39SolutionRuntime } from "@/features/solutions/V39SolutionRuntime";
import { getPublicSolution, queryPublicProducts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbLd } from "@/lib/seo/structured-data";
import { AgentTools } from "@/lib/webmcp/AgentTools";

type Params = Promise<{ segment: string }>;

type V39PageEntry = {
  slug: string;
  model: string;
  t32: string;
  title: string;
  description: string;
  html: string;
};

const PAGES_MAP = v39Pages as Record<string, V39PageEntry>;

const SEGMENT_ALIASES: Record<string, string> = {
  "quan-an": "nha-hang",
};

function resolveCanonicalSegment(segment: string): string {
  const canonical = SEGMENT_ALIASES[segment] ?? segment;
  if (canonical === "index") notFound();
  return canonical;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { segment } = await params;
  const canonical = resolveCanonicalSegment(segment);
  const [cms, liveSolution] = await Promise.all([
    getPublicSolutionCms(canonical),
    getPublicSolution(canonical).catch(() => null),
  ]);
  const v39 = PAGES_MAP[canonical];
  if (!cms && !liveSolution && !v39) notFound();

  const meta = SOLUTION_VISUAL_BY_SEGMENT.get(canonical);
  const title =
    cms?.seo?.seo_title ||
    liveSolution?.seo?.seo_title ||
    v39?.title.replace(/\s*[—–-]\s*FOOD2BIZ$/i, "") ||
    liveSolution?.name ||
    cms?.name ||
    `Giải pháp cho ${canonical}`;
  const description =
    cms?.seo?.meta_description ||
    liveSolution?.seo?.meta_description ||
    v39?.description ||
    liveSolution?.tagline ||
    cms?.tagline ||
    meta?.fallbackSolution.tagline ||
    "";

  return pageMetadata({
    title,
    description,
    path: `/giai-phap/${canonical}`,
    image: cms?.seo?.social_image_url || liveSolution?.image_url || meta?.imageUrl,
    seo: liveSolution?.seo,
    noindex: cms?.seo?.noindex ?? liveSolution?.seo?.noindex,
  });
}

export default async function SolutionPage({ params }: { params: Params }) {
  const { segment } = await params;
  const canonical = resolveCanonicalSegment(segment);

  // 1. Đọc dữ liệu động từ CMS & Backend API trước (Single Source of Truth)
  const [cms, liveSolution] = await Promise.all([
    getPublicSolutionCms(canonical),
    getPublicSolution(canonical).catch(() => null),
  ]);
  const v39 = PAGES_MAP[canonical];
  if (!cms && !liveSolution && !v39) notFound();

  const meta = SOLUTION_VISUAL_BY_SEGMENT.get(canonical);
  const displayName = cms?.name ?? liveSolution?.name ?? meta?.fallbackSolution.name ?? canonical;

  // 2. Nếu Admin đã xuất bản các section cấu trúc trong CMS → render DynamicSolutionSections
  if (cms && cms.sections.length > 0) {
    const productSlugs = cms.sections.flatMap((s) => s.productSlugs);
    const productsRes =
      productSlugs.length > 0
        ? await queryPublicProducts({ limit: 100 }, "secondary").catch(() => ({
            items: [],
            total: 0,
          }))
        : { items: [], total: 0 };

    return (
      <>
        <JsonLd
          data={breadcrumbLd([
            { name: "Giải pháp theo ngành", path: "/giai-phap" },
            { name: displayName, path: `/giai-phap/${canonical}` },
          ])}
        />
        <DynamicSolutionSections cms={cms} products={productsRes.items} />
        <AgentTools
          names={canonical === "cafe" ? ["calculate_drink_cost", "get_recipe"] : ["get_recipe"]}
        />
      </>
    );
  }

  // 3. Nếu chưa có bản CMS sections mới → bảo toàn 100% layout & công cụ tương tác v39 đã phục dựng
  if (v39) {
    return (
      <>
        <JsonLd
          data={breadcrumbLd([
            { name: "Giải pháp theo ngành", path: "/giai-phap" },
            { name: displayName, path: `/giai-phap/${canonical}` },
          ])}
        />
        <V39SolutionRuntime
          slug={v39.slug}
          model={v39.model}
          t32={v39.t32}
          html={v39.html}
          enableInteractiveTools
        />
        <AgentTools
          names={canonical === "cafe" ? ["calculate_drink_cost", "get_recipe"] : ["get_recipe"]}
        />
      </>
    );
  }

  // 4. Ngành giải pháp hoàn toàn mới tạo từ Backend API (chưa có file v39) → render từ Solution API
  const synthesizedCms = {
    segment: canonical,
    name: liveSolution!.name,
    tagline: liveSolution!.tagline,
    sections: [
      {
        id: "api-hero",
        type: "hero" as const,
        order: 0,
        enabled: true,
        heading: liveSolution!.name,
        description: liveSolution!.tagline ?? "",
        richText: "",
        imageUrl: liveSolution!.image_url,
        videoUrl: null,
        ctaLabel: "Nhận tư vấn & báo giá",
        ctaHref: "/bao-gia",
        productSlugs: [],
        relatedSegments: [],
      },
      {
        id: "api-challenges",
        type: "challenges" as const,
        order: 1,
        enabled: liveSolution!.challenges.length > 0,
        heading: "Bài toán thực tế & giải pháp FOOD2BIZ",
        description: "",
        richText: liveSolution!.challenges
          .map((c) => `${c.title} | ${c.context} | ${c.text}`)
          .join("\n"),
        imageUrl: null,
        videoUrl: null,
        ctaLabel: null,
        ctaHref: null,
        productSlugs: [],
        relatedSegments: [],
      },
    ],
  };

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Giải pháp theo ngành", path: "/giai-phap" },
          { name: displayName, path: `/giai-phap/${canonical}` },
        ])}
      />
      <DynamicSolutionSections cms={synthesizedCms} products={[]} />
      <AgentTools
        names={canonical === "cafe" ? ["calculate_drink_cost", "get_recipe"] : ["get_recipe"]}
      />
    </>
  );
}
