import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SOLUTION_VISUAL_BY_SEGMENT } from "@/features/solutions/solution-catalog";
import v39Pages from "@/features/solutions/v39-solution-pages.json";
import { V39SolutionRuntime } from "@/features/solutions/V39SolutionRuntime";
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

function resolveV39Segment(segment: string): V39PageEntry {
  const canonical = SEGMENT_ALIASES[segment] ?? segment;
  if (canonical === "index") notFound();
  const entry = PAGES_MAP[canonical];
  if (!entry) notFound();
  return entry;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { segment } = await params;
  const page = resolveV39Segment(segment);
  const meta = SOLUTION_VISUAL_BY_SEGMENT.get(page.slug);
  return pageMetadata({
    title: page.title.replace(/\s*[—–-]\s*FOOD2BIZ$/i, "") || `Giải pháp cho ${page.slug}`,
    description: page.description || meta?.fallbackSolution.tagline || "",
    path: `/giai-phap/${page.slug}`,
    image: meta?.imageUrl,
  });
}

export default async function SolutionPage({ params }: { params: Params }) {
  const { segment } = await params;
  const page = resolveV39Segment(segment);
  const meta = SOLUTION_VISUAL_BY_SEGMENT.get(page.slug);

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Giải pháp theo ngành", path: "/giai-phap" },
          { name: meta?.fallbackSolution.name ?? page.slug, path: `/giai-phap/${page.slug}` },
        ])}
      />
      <V39SolutionRuntime
        slug={page.slug}
        model={page.model}
        t32={page.t32}
        html={page.html}
        enableInteractiveTools
      />
      <AgentTools
        names={page.slug === "cafe" ? ["calculate_drink_cost", "get_recipe"] : ["get_recipe"]}
      />
    </>
  );
}
