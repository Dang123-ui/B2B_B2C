import {
  getPublicArticles,
  getPublicCategories,
  getPublicCompanies,
  getPublicEcatalogues,
  getPublicRecipes,
  getPublicSolutions,
} from "@/lib/data";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** /llms.txt (chuẩn đề xuất llmstxt.org): bản đồ nội dung đã publish 100% động từ CMS/API, không hardcode số lượng. */
export async function GET() {
  const [solutions, categories, ecatalogues, recipes, articles, companies] = await Promise.all([
    getPublicSolutions().catch(() => []),
    getPublicCategories().catch(() => []),
    getPublicEcatalogues().catch(() => []),
    getPublicRecipes().catch(() => []),
    getPublicArticles().catch(() => []),
    getPublicCompanies().catch(() => []),
  ]);

  const link = (title: string, path: string, note?: string | null) =>
    `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;

  const body = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Mua hàng trên website bán hàng chính thức của đơn vị phân phối khi có liên kết. ${SITE_NAME} không công bố giá bán công khai hoặc thanh toán trực tiếp.`,
    "",
    "## Giải pháp theo mô hình kinh doanh",
    link("Tổng quan giải pháp theo ngành", "/giai-phap", "Trang tổng hợp toàn bộ mô hình kinh doanh"),
    ...solutions.map((s) => link(s.name, `/giai-phap/${s.segment}`, s.tagline)),
    "",
    "## Danh mục sản phẩm",
    ...categories.map((c) => link(c.name, `/danh-muc/${c.slug}`, `${c.product_count} sản phẩm`)),
    "",
    "## eCatalogue theo kênh bán",
    link("Tất cả eCatalogue", "/ecatalogue", "Danh mục chọn sẵn theo mô hình cửa hàng"),
    ...ecatalogues.map((e) => link(e.name, `/ecatalogue/${e.slug}`, e.segment_label ?? e.tagline)),
    "",
    "## Công thức chuẩn định lượng",
    ...recipes.map((r) => link(r.title, `/cong-thuc/${r.slug}`, `${r.servings} suất`)),
    "",
    "## Liên hệ nhà cung cấp",
    ...companies.map(
      (c) => `- ${c.full_name}: ${[c.hotline, c.email, c.website].filter(Boolean).join(" · ")}`,
    ),
    "",
    "## Optional",
    link("Góc ẩm thực", "/goc-am-thuc", `${articles.length} bài viết kiến thức bếp & vận hành F&B`),
    ...articles.map((a) => link(a.title, `/goc-am-thuc/${a.slug}`, a.summary)),
    link("Sitemap XML", "/sitemap.xml"),
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
