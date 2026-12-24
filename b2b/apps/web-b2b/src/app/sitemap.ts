import type { IndexEntry } from "@fudii/api-client";
import type { MetadataRoute } from "next";
import { getPublicIndexEntries } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const PATH: Record<IndexEntry["type"], string> = {
  product: "/san-pham",
  category: "/danh-muc",
  solution: "/giai-phap",
  ecatalogue: "/ecatalogue",
  recipe: "/cong-thuc",
  article: "/goc-am-thuc",
};

/** Sitemap từ dữ liệu thật: chỉ trang đã xuất bản và không đánh dấu noindex. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getPublicIndexEntries().catch(() => []);
  const sections = ["", ...Object.values(PATH), "/lien-he"].map((p) => ({
    url: `${SITE_URL}${p || "/"}`,
  }));
  return [
    ...sections,
    ...entries.map((e) => ({
      url: `${SITE_URL}${PATH[e.type]}/${e.slug}`,
      lastModified: e.updated_at,
    })),
  ];
}
