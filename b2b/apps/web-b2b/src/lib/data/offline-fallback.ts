// Dữ liệu demo chuẩn hóa từ seed FOOD2BIZ (130 SKU · 13 ngành hàng · 21 thương hiệu · 4 eCatalogue ·
// 16 công thức · 9 bài viết · 9 giải pháp) dùng khi triển khai preview Frontend thuần (chưa có backend API)
// hoặc khi backend tạm thời không truy cập được.
import {
  ApiError,
  type Article,
  type ArticleBlock,
  type ArticleSummary,
  type Category,
  type Company,
  type Ecatalogue,
  type IndexEntry,
  type KnowledgeHub,
  type Product,
  type ProductPage,
  type ProductQuery,
  type ProductSummary,
  type Recipe,
  type RecipeSummary,
  type Seo,
  type Solution,
} from "@fudii/api-client";
import rawSeed from "./demo-seed.json";

const SEED_UPDATED_AT = "2026-12-20T00:00:00Z";

const EMPTY_SEO: Seo = {
  seo_title: null,
  meta_description: null,
  social_image_url: null,
  noindex: false,
  updated_at: SEED_UPDATED_AT,
};

interface RawCompany {
  code: string;
  name: string;
  full_name: string;
  website?: string | null;
  hotline?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  zalo?: string | null;
}

interface RawCategory {
  slug: string;
  name: string;
  brands_summary?: string | null;
  uses?: string[];
  description?: string | null;
  group?: string | null;
}

interface RawProduct {
  code: string;
  gtin?: string | null;
  slug: string;
  name: string;
  brand: string;
  company: string;
  category: string;
  unit?: string | null;
  pack_size?: string | null;
  origin?: string | null;
  shelf_life?: string | null;
  purchase_url?: string | null;
  image?: string | null;
  ecatalogues?: string[];
}

interface RawEcatalogue {
  slug: string;
  name: string;
  segment_label?: string | null;
  tagline?: string | null;
  audience?: string[];
  benefits?: string[];
}

interface RawRecipe {
  slug: string;
  title: string;
  cuisine?: string | null;
  dish_type?: string | null;
  station?: string | null;
  segments?: string[];
  time_minutes?: number | null;
  level?: string | null;
  servings?: number;
  image_url?: string | null;
  lead?: string | null;
  ingredients?: {
    name: string;
    quantity: number;
    unit: string;
    product_code?: string | null;
  }[];
  steps?: string[];
  tips?: string[];
}

interface RawArticle {
  slug: string;
  title: string;
  summary?: string | null;
  image_url?: string | null;
  read_minutes?: number | null;
  body?: unknown[];
  products?: string[];
  recipes?: string[];
  hub?: string | null;
  topic?: string | null;
  author_name?: string | null;
  source_note?: string | null;
}

interface RawHub {
  slug: string;
  name: string;
  description?: string | null;
  image_url?: string | null;
  topics?: { slug: string; name: string; articles: string[] }[];
}

interface RawSolution {
  segment: string;
  name: string;
  ecatalogue_brand?: string | null;
  tagline?: string | null;
  image_url?: string | null;
  pains?: { title: string; pillar?: string | null; text: string }[];
  challenges?: { title: string; context: string; pillar?: string | null; text: string }[];
  tool?: { name: string; description: string } | null;
}

interface RawSeed {
  companies: RawCompany[];
  categories: RawCategory[];
  products: RawProduct[];
  ecatalogues: RawEcatalogue[];
  recipes: RawRecipe[];
  articles: RawArticle[];
  knowledge_hubs: RawHub[];
  solutions: RawSolution[];
}

const seed = rawSeed as RawSeed;

function norm(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

const COMPANIES: Company[] = seed.companies.map((c) => ({
  code: c.code,
  name: c.name,
  full_name: c.full_name,
  website: c.website ?? null,
  hotline: c.hotline ?? null,
  phone: c.phone ?? null,
  email: c.email ?? null,
  address: c.address ?? null,
  zalo: c.zalo ?? null,
}));

const COMPANY_BY_CODE = new Map(COMPANIES.map((c) => [c.code, c]));
const DEFAULT_COMPANY: Company = COMPANIES[0] ?? {
  code: "PKG",
  name: "Phát Kiến Gia",
  full_name: "Công ty TNHH Phát Kiến Gia",
  website: null,
  hotline: null,
  phone: null,
  email: null,
  address: null,
  zalo: null,
};

const PRODUCT_COUNT_BY_CAT = new Map<string, number>();
for (const p of seed.products) {
  PRODUCT_COUNT_BY_CAT.set(p.category, (PRODUCT_COUNT_BY_CAT.get(p.category) ?? 0) + 1);
}

const CATEGORIES: Category[] = seed.categories.map((c) => ({
  slug: c.slug,
  name: c.name,
  description: c.description ?? null,
  group_name: c.group ?? null,
  brands_summary: c.brands_summary ?? null,
  uses: c.uses ?? [],
  product_count: PRODUCT_COUNT_BY_CAT.get(c.slug) ?? 0,
  seo: EMPTY_SEO,
}));

const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

const PRODUCTS: Product[] = seed.products.map((p) => {
  const cat = CATEGORY_BY_SLUG.get(p.category);
  const comp = COMPANY_BY_CODE.get(p.company) ?? DEFAULT_COMPANY;
  const img = p.image && p.image.trim().length > 0 ? p.image.trim() : null;
  const descParts = [
    `${p.name} — thương hiệu ${p.brand}`,
    p.origin ? `xuất xứ ${p.origin}` : null,
    p.pack_size ? `quy cách ${p.pack_size}` : null,
    p.shelf_life ? `hạn dùng ${p.shelf_life}` : null,
    `phân phối chính ngạch bởi ${comp.full_name}.`,
  ].filter(Boolean);

  return {
    code: p.code,
    gtin: p.gtin ?? null,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category_slug: p.category,
    category_name: cat?.name ?? p.category,
    pack_size: p.pack_size ?? null,
    unit: p.unit ?? null,
    origin: p.origin ?? null,
    shelf_life: p.shelf_life ?? null,
    image: img,
    description: descParts.join(", "),
    company: comp,
    ecatalogues: p.ecatalogues ?? [],
    purchase_url: p.purchase_url ?? null,
    seo: EMPTY_SEO,
  };
});

const PRODUCT_BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
const PRODUCT_BY_CODE = new Map(PRODUCTS.map((p) => [p.code, p]));

const BRAND_COUNT = new Map<string, number>();
for (const p of PRODUCTS) {
  if (p.brand) BRAND_COUNT.set(p.brand, (BRAND_COUNT.get(p.brand) ?? 0) + 1);
}
const BRANDS: { name: string; product_count: number }[] = [...BRAND_COUNT.entries()]
  .map(([name, product_count]) => ({ name, product_count }))
  .sort((a, b) => b.product_count - a.product_count || a.name.localeCompare(b.name, "vi"));

const ECATALOGUES: Ecatalogue[] = seed.ecatalogues.map((e) => ({
  slug: e.slug,
  name: e.name,
  segment_label: e.segment_label ?? null,
  tagline: e.tagline ?? null,
  audience: e.audience ?? [],
  benefits: e.benefits ?? [],
}));

const ECATALOGUE_BY_SLUG = new Map(ECATALOGUES.map((e) => [e.slug, e]));

const RECIPES: Recipe[] = seed.recipes.map((r) => ({
  slug: r.slug,
  title: r.title,
  cuisine: r.cuisine ?? null,
  dish_type: r.dish_type ?? null,
  station: r.station ?? null,
  segments: r.segments ?? [],
  time_minutes: r.time_minutes ?? null,
  level: r.level ?? null,
  servings: r.servings ?? 4,
  image_url: r.image_url ?? null,
  lead: r.lead ?? null,
  ingredients: (r.ingredients ?? []).map((i) => ({
    name: i.name,
    quantity: i.quantity,
    unit: i.unit,
    product_code: i.product_code ?? null,
    product_slug: i.product_code ? (PRODUCT_BY_CODE.get(i.product_code)?.slug ?? null) : null,
  })),
  steps: r.steps ?? [],
  tips: r.tips ?? [],
  seo: EMPTY_SEO,
}));

const RECIPE_BY_SLUG = new Map(RECIPES.map((r) => [r.slug, r]));

const HUBS: KnowledgeHub[] = seed.knowledge_hubs.map((h) => ({
  slug: h.slug,
  name: h.name,
  description: h.description ?? null,
  image_url: h.image_url ?? null,
  topics: h.topics ?? [],
}));

const ARTICLES: Article[] = seed.articles.map((a) => {
  const blocks: ArticleBlock[] = (a.body ?? [])
    .filter((b): b is [string, string | string[]] => Array.isArray(b) && b.length >= 2)
    .map((b) => [String(b[0]), Array.isArray(b[1]) ? b[1].map(String) : String(b[1])]);
  const firstPara = blocks.find(([k]) => k === "p");
  const fallbackSummary =
    firstPara && typeof firstPara[1] === "string" ? firstPara[1].slice(0, 180) : null;
  const productSlugs = (a.products ?? [])
    .map((code) => PRODUCT_BY_CODE.get(code)?.slug ?? code)
    .filter(Boolean);

  return {
    slug: a.slug,
    title: a.title,
    summary: a.summary ?? fallbackSummary,
    image_url: a.image_url ?? null,
    read_minutes: a.read_minutes ?? null,
    hub_slug: a.hub ?? null,
    topic_slug: a.topic ?? null,
    updated_at: SEED_UPDATED_AT,
    body: blocks,
    product_slugs: productSlugs,
    recipe_slugs: a.recipes ?? [],
    author_name: a.author_name ?? "Ban biên tập FOOD2BIZ",
    source_note: a.source_note ?? null,
    seo: EMPTY_SEO,
  };
});

const ARTICLE_BY_SLUG = new Map(ARTICLES.map((a) => [a.slug, a]));

const SOLUTIONS: Solution[] = seed.solutions.map((s) => ({
  segment: s.segment,
  name: s.name,
  ecatalogue_brand: s.ecatalogue_brand ?? null,
  tagline: s.tagline ?? null,
  image_url: s.image_url ?? null,
  pains: (s.pains ?? []).map((p) => ({
    title: p.title,
    pillar: p.pillar ?? null,
    text: p.text,
  })),
  challenges: (s.challenges ?? []).map((c) => ({
    title: c.title,
    context: c.context,
    pillar: c.pillar ?? null,
    text: c.text,
  })),
  tool: s.tool ?? null,
  seo: EMPTY_SEO,
}));

const SOLUTION_BY_SEGMENT = new Map(SOLUTIONS.map((s) => [s.segment, s]));

function toProductSummary(p: Product): ProductSummary {
  return {
    code: p.code,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category_slug: p.category_slug,
    pack_size: p.pack_size,
    unit: p.unit,
    origin: p.origin,
    image: p.image,
  };
}

export function getFallbackCompanies(): Company[] {
  return COMPANIES;
}

export function getFallbackCategories(): Category[] {
  return CATEGORIES;
}

export function getFallbackCategory(slug: string): Category {
  const cat = CATEGORY_BY_SLUG.get(slug);
  if (!cat) throw new ApiError(404, "Không tìm thấy danh mục");
  return cat;
}

export function getFallbackBrands(): { name: string; product_count: number }[] {
  return BRANDS;
}

export function getFallbackProduct(slug: string): Product {
  const p = PRODUCT_BY_SLUG.get(slug) ?? PRODUCT_BY_CODE.get(slug);
  if (!p) throw new ApiError(404, "Không tìm thấy sản phẩm");
  return p;
}

export function queryFallbackProducts(params: ProductQuery = {}): ProductPage {
  let list = PRODUCTS;

  if (params.category) {
    const c = params.category.trim().toLowerCase();
    list = list.filter((p) => p.category_slug.toLowerCase() === c);
  }
  if (params.brand) {
    const b = norm(params.brand);
    list = list.filter((p) => norm(p.brand) === b || norm(p.brand).includes(b));
  }
  if (params.origin) {
    const o = norm(params.origin);
    list = list.filter((p) => norm(p.origin).includes(o));
  }
  if (params.ecatalogue) {
    const ec = params.ecatalogue.trim().toLowerCase();
    list = list.filter((p) => p.ecatalogues.includes(ec));
  }
  if (params.q) {
    const needle = norm(params.q);
    if (needle) {
      list = list.filter((p) => {
        const hay = norm(`${p.name} ${p.brand} ${p.code} ${p.origin ?? ""} ${p.category_name}`);
        return hay.includes(needle);
      });
    }
  }

  const total = list.length;
  const offset = Math.max(0, params.offset ?? 0);
  const limit = Math.max(1, params.limit ?? 24);
  const items = list.slice(offset, offset + limit).map(toProductSummary);
  return { total, items };
}

export function getFallbackEcatalogues(): Ecatalogue[] {
  return ECATALOGUES;
}

export function getFallbackEcatalogue(slug: string): Ecatalogue {
  const ec = ECATALOGUE_BY_SLUG.get(slug);
  if (!ec) throw new ApiError(404, "Không tìm thấy eCatalogue");
  return ec;
}

export function getFallbackRecipes(productSlug?: string): RecipeSummary[] {
  let list = RECIPES;
  if (productSlug) {
    const prod = PRODUCT_BY_SLUG.get(productSlug) ?? PRODUCT_BY_CODE.get(productSlug);
    list = list.filter((r) =>
      r.ingredients.some(
        (i) =>
          (i.product_slug && i.product_slug === productSlug) ||
          (prod && i.product_code === prod.code),
      ),
    );
  }
  return list.map(({ slug, title, cuisine, dish_type, segments, time_minutes, servings, image_url, lead }) => ({
    slug,
    title,
    cuisine,
    dish_type,
    segments,
    time_minutes,
    servings,
    image_url,
    lead,
  }));
}

export function getFallbackRecipe(slug: string): Recipe {
  const r = RECIPE_BY_SLUG.get(slug);
  if (!r) throw new ApiError(404, "Không tìm thấy công thức");
  return r;
}

export function getFallbackHubs(): KnowledgeHub[] {
  return HUBS;
}

export function getFallbackArticles(hub?: string): ArticleSummary[] {
  const list = hub ? ARTICLES.filter((a) => a.hub_slug === hub) : ARTICLES;
  return list.map(({ slug, title, summary, image_url, read_minutes, hub_slug, updated_at }) => ({
    slug,
    title,
    summary,
    image_url,
    read_minutes,
    hub_slug,
    updated_at,
  }));
}

export function getFallbackArticle(slug: string): Article {
  const a = ARTICLE_BY_SLUG.get(slug);
  if (!a) throw new ApiError(404, "Không tìm thấy bài viết");
  return a;
}

export function getFallbackSolutions(): Solution[] {
  return SOLUTIONS;
}

export function getFallbackSolution(segment: string): Solution {
  const s = SOLUTION_BY_SEGMENT.get(segment);
  if (!s) throw new ApiError(404, "Không tìm thấy giải pháp");
  return s;
}

export function getFallbackIndexEntries(): IndexEntry[] {
  return [
    ...CATEGORIES.map((c) => ({ type: "category" as const, slug: c.slug, updated_at: SEED_UPDATED_AT })),
    ...PRODUCTS.map((p) => ({ type: "product" as const, slug: p.slug, updated_at: SEED_UPDATED_AT })),
    ...ECATALOGUES.map((e) => ({ type: "ecatalogue" as const, slug: e.slug, updated_at: SEED_UPDATED_AT })),
    ...RECIPES.map((r) => ({ type: "recipe" as const, slug: r.slug, updated_at: SEED_UPDATED_AT })),
    ...ARTICLES.map((a) => ({ type: "article" as const, slug: a.slug, updated_at: SEED_UPDATED_AT })),
    ...SOLUTIONS.map((s) => ({ type: "solution" as const, slug: s.segment, updated_at: SEED_UPDATED_AT })),
  ];
}
