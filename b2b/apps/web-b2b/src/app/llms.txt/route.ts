import { getCategories, getCompanies, getRecipes, getSolutions } from "@fudii/api-client";
import { PUBLIC_CACHE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** /llms.txt (đề xuất llmstxt.org): tóm tắt website cho AI agent. Không phải yếu tố xếp hạng. */
export async function GET() {
  const [solutions, categories, recipes, companies] = await Promise.all([
    getSolutions(PUBLIC_CACHE),
    getCategories(PUBLIC_CACHE),
    getRecipes({}, PUBLIC_CACHE),
    getCompanies(PUBLIC_CACHE),
  ]);
  const link = (title: string, path: string, note?: string | null) =>
    `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;
  const body = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "Mua hàng trên website bán hàng chính thức của đơn vị phân phối khi có liên kết. FUDII hiện không công bố giá sỉ hoặc đồng bộ đơn hàng.",
    "",
    "## Giải pháp theo mô hình kinh doanh",
    ...solutions.map((s) => link(s.name, `/giai-phap/${s.segment}`, s.tagline)),
    "",
    "## Danh mục sản phẩm",
    ...categories.map((c) => link(c.name, `/danh-muc/${c.slug}`, `${c.product_count} sản phẩm`)),
    "",
    "## Công thức chuẩn định lượng",
    ...recipes.map((r) => link(r.title, `/cong-thuc/${r.slug}`, `${r.servings} suất`)),
    "",
    "## Liên hệ",
    ...companies.map(
      (c) => `- ${c.full_name}: ${[c.hotline, c.email, c.website].filter(Boolean).join(" · ")}`,
    ),
    "",
    "## Optional",
    link("Góc ẩm thực", "/goc-am-thuc", "kiến thức bếp & vận hành F&B"),
    link("Sitemap", "/sitemap.xml"),
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
