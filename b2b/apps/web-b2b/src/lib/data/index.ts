// Tầng truy xuất dữ liệu tập trung cho Web B2B (B1a → bàn giao sạch cho B1b).
// - Dùng React.cache() khử trùng lặp trong cùng 1 SSR request (generateMetadata + Page).
// - Phân tầng timeout theo mức độ ưu tiên (critical / secondary / belowFold) để lỗi 1 vùng phụ không chặn stream.
// - Khi deploy preview Frontend thuần trên Vercel (không có API_INTERNAL_URL) hoặc khi backend offline,
//   tự động nối sang bộ dữ liệu seed FOOD2BIZ đầy đủ (130 SKU · 13 ngành hàng · 4 eCatalogue · 16 công thức · 9 bài viết)
//   để mọi trang sản phẩm, danh mục, eCatalogue, giải pháp, công thức chạy demo mượt 100%.
import {
  ApiError,
  getArticle,
  getArticles,
  getBrands,
  getCategories,
  getCategory,
  getCompanies,
  getEcatalogue,
  getEcatalogues,
  getHubs,
  getIndexEntries,
  getProduct,
  getRecipe,
  getRecipes,
  getSolution,
  getSolutions,
  searchProducts,
  type ProductQuery,
} from "@fudii/api-client";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PUBLIC_CACHE } from "@/lib/site";
import {
  getFallbackArticle,
  getFallbackArticles,
  getFallbackBrands,
  getFallbackCategories,
  getFallbackCategory,
  getFallbackCompanies,
  getFallbackEcatalogue,
  getFallbackEcatalogues,
  getFallbackHubs,
  getFallbackIndexEntries,
  getFallbackProduct,
  getFallbackRecipe,
  getFallbackRecipes,
  getFallbackSolution,
  getFallbackSolutions,
  queryFallbackProducts,
} from "./offline-fallback";

export const TIER_TIMEOUT_MS = {
  critical: 2_500,
  secondary: 1_800,
  belowFold: 1_500,
} as const;

export type DataTier = keyof typeof TIER_TIMEOUT_MS;

function publicFetchInit(tier: DataTier) {
  const signal =
    typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(TIER_TIMEOUT_MS[tier])
      : undefined;
  return { ...PUBLIC_CACHE, ...(signal ? { signal } : {}) };
}

/** Trên Vercel chưa khai báo API_INTERNAL_URL thì dùng ngay bộ dữ liệu demo (0ms latency). */
const IS_FRONTEND_ONLY_PREVIEW = Boolean(process.env.VERCEL && !process.env.API_INTERNAL_URL);

async function withDemoFallback<T>(fetcher: () => Promise<T>, fallback: () => T): Promise<T> {
  if (IS_FRONTEND_ONLY_PREVIEW) return fallback();
  try {
    return await fetcher();
  } catch (err) {
    // Giữ nguyên HTTP 4xx thật (vd. 404 slug không tồn tại) khi backend đang sống.
    if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
      throw err;
    }
    return fallback();
  }
}

/** Giải quyết thực thể chính trước streaming boundary: 404 thật cho crawler (0 soft-404). */
export async function resolveOrNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export const getPublicCompanies = cache(() =>
  withDemoFallback(() => getCompanies(publicFetchInit("critical")), getFallbackCompanies),
);
export const getPublicCategories = cache(() =>
  withDemoFallback(() => getCategories(publicFetchInit("secondary")), getFallbackCategories),
);
export const getPublicCategory = cache((slug: string) =>
  withDemoFallback(
    () => getCategory(slug, publicFetchInit("critical")),
    () => getFallbackCategory(slug),
  ),
);
export const getPublicBrands = cache(() =>
  withDemoFallback(() => getBrands(publicFetchInit("secondary")), getFallbackBrands),
);
export const getPublicProduct = cache((slug: string) =>
  withDemoFallback(
    () => getProduct(slug, publicFetchInit("critical")),
    () => getFallbackProduct(slug),
  ),
);
export const getPublicProducts = cache(
  (
    q: string | undefined,
    category: string | undefined,
    brand: string | undefined,
    origin: string | undefined,
    ecatalogue: string | undefined,
    limit: number | undefined,
    offset: number | undefined,
    tier: DataTier = "secondary",
  ) => {
    const params: ProductQuery = { q, category, brand, origin, ecatalogue, limit, offset };
    return withDemoFallback(
      () => searchProducts(params, publicFetchInit(tier)),
      () => queryFallbackProducts(params),
    );
  },
);

export function queryPublicProducts(params: ProductQuery = {}, tier: DataTier = "secondary") {
  return getPublicProducts(
    params.q,
    params.category,
    params.brand,
    params.origin,
    params.ecatalogue,
    params.limit,
    params.offset,
    tier,
  );
}

export const getPublicSolutions = cache(() =>
  withDemoFallback(() => getSolutions(publicFetchInit("secondary")), getFallbackSolutions),
);
export const getPublicSolution = cache((segment: string) =>
  withDemoFallback(
    () => getSolution(segment, publicFetchInit("critical")),
    () => getFallbackSolution(segment),
  ),
);
export const getPublicEcatalogues = cache(() =>
  withDemoFallback(() => getEcatalogues(publicFetchInit("belowFold")), getFallbackEcatalogues),
);
export const getPublicEcatalogue = cache((slug: string) =>
  withDemoFallback(
    () => getEcatalogue(slug, publicFetchInit("critical")),
    () => getFallbackEcatalogue(slug),
  ),
);
export const getPublicRecipes = cache((product?: string) =>
  withDemoFallback(
    () => getRecipes(product ? { product } : {}, publicFetchInit("belowFold")),
    () => getFallbackRecipes(product),
  ),
);
export const getPublicRecipe = cache((slug: string) =>
  withDemoFallback(
    () => getRecipe(slug, publicFetchInit("critical")),
    () => getFallbackRecipe(slug),
  ),
);
export const getPublicHubs = cache(() =>
  withDemoFallback(() => getHubs(publicFetchInit("belowFold")), getFallbackHubs),
);
export const getPublicArticles = cache((hub?: string) =>
  withDemoFallback(
    () => getArticles(hub ? { hub } : {}, publicFetchInit("belowFold")),
    () => getFallbackArticles(hub),
  ),
);
export const getPublicArticle = cache((slug: string) =>
  withDemoFallback(
    () => getArticle(slug, publicFetchInit("critical")),
    () => getFallbackArticle(slug),
  ),
);
export const getPublicIndexEntries = cache(() =>
  withDemoFallback(() => getIndexEntries(publicFetchInit("critical")), getFallbackIndexEntries),
);
