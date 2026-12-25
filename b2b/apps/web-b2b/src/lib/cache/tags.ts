// Danh sách cache tags chuẩn hóa cho On-Demand Revalidation giữa Backend/Relay (Agent A/C) và Web B2B (Agent B).
export const CACHE_TAGS = {
  companies: "catalog:companies",
  categories: "catalog:categories",
  brands: "catalog:brands",
  products: "catalog:products",
  solutions: "content:solutions",
  ecatalogues: "content:ecatalogues",
  recipes: "content:recipes",
  articles: "content:articles",
  hubs: "content:hubs",
  indexEntries: "seo:index-entries",
  cmsHome: "cms:page:home",
  cmsSettings: "cms:site-settings",
  cmsStats: "cms:public-stats",
  cmsPartnerLogos: "cms:partner-logos",
} as const;

export const ALLOWED_EXACT_TAGS = new Set<string>(Object.values(CACHE_TAGS));

/** Cho phép tag dạng chi tiết entity đã hợp lệ, vd. `product:spam-198g`, `solution:tap-hoa`, `ecatalogue:ke-vang`. */
const ALLOWED_TAG_PREFIXES = [
  "catalog:product:",
  "catalog:category:",
  "content:solution:",
  "content:ecatalogue:",
  "content:recipe:",
  "content:article:",
  "cms:page:",
] as const;

const SLUG_RE = /^[a-z0-9][a-z0-9-_]{0,160}$/i;

export function isAllowedCacheTag(tag: string): boolean {
  if (ALLOWED_EXACT_TAGS.has(tag)) return true;
  for (const prefix of ALLOWED_TAG_PREFIXES) {
    if (tag.startsWith(prefix)) {
      const suffix = tag.slice(prefix.length);
      return SLUG_RE.test(suffix);
    }
  }
  return false;
}

const ALLOWED_EXACT_PATHS = new Set<string>([
  "/",
  "/san-pham",
  "/danh-muc",
  "/giai-phap",
  "/ecatalogue",
  "/cong-thuc",
  "/goc-am-thuc",
  "/lien-he",
  "/sitemap.xml",
  "/llms.txt",
]);

const ALLOWED_PATH_PREFIXES = [
  "/san-pham/",
  "/danh-muc/",
  "/giai-phap/",
  "/ecatalogue/",
  "/cong-thuc/",
  "/goc-am-thuc/",
] as const;

export function isAllowedRevalidatePath(path: string): boolean {
  if (!path.startsWith("/") || path.includes("..") || path.includes("?") || path.includes("#")) {
    return false;
  }
  if (ALLOWED_EXACT_PATHS.has(path)) return true;
  for (const prefix of ALLOWED_PATH_PREFIXES) {
    if (path.startsWith(prefix)) {
      const slug = path.slice(prefix.length);
      return SLUG_RE.test(slug);
    }
  }
  return false;
}
