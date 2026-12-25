// Tầng truy xuất dữ liệu tập trung cho Web B2B (Single Source of Truth = Backend API / PostgreSQL).
// - Dùng React.cache() khử trùng lặp trong cùng 1 SSR request (generateMetadata + Page).
// - Gắn Next.js Cache Tags + ISR 5 phút (PUBLIC_CACHE) để `/api/revalidate` làm mới tức thì khi Admin Publish/Unpublish.
// - Chính sách fallback có kiểm soát:
//   + Khi triển khai production có `API_INTERNAL_URL` → KHÔNG âm thầm dùng dữ liệu hardcode thay Backend.
//   + Chỉ fallback sang seed khi chạy preview Frontend-only (`VERCEL && !API_INTERNAL_URL`),
//     hoặc bật rõ `ALLOW_OFFLINE_FALLBACK=1`, hoặc môi trường development local khi Backend đang tắt.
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
import { CACHE_TAGS } from "@/lib/cache/tags";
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

function publicFetchInit(tier: DataTier, tags: string[] = []) {
  const signal =
    typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(TIER_TIMEOUT_MS[tier])
      : undefined;
  return {
    ...PUBLIC_CACHE,
    next: { revalidate: PUBLIC_CACHE.next.revalidate, tags },
    ...(signal ? { signal } : {}),
  };
}

/** Chỉ sử dụng preview fallback ngay lập tức khi deploy Vercel Frontend-only không có API_INTERNAL_URL. */
function isFrontendOnlyPreview(): boolean {
  return Boolean(process.env.VERCEL && !process.env.API_INTERNAL_URL);
}

/** Chỉ cho phép fallback khi Backend offline ở dev local hoặc bật cờ kiểm soát rõ ràng. */
function isControlledOfflineFallbackAllowed(): boolean {
  if (isFrontendOnlyPreview()) return true;
  if (process.env.ALLOW_OFFLINE_FALLBACK === "1") return true;
  // Khi production có API_INTERNAL_URL → fail-closed, không âm thầm dùng dữ liệu tĩnh thay API thật.
  if (process.env.NODE_ENV === "production" && process.env.API_INTERNAL_URL) return false;
  return process.env.NODE_ENV !== "production";
}

async function withControlledFallback<T>(fetcher: () => Promise<T>, fallback: () => T): Promise<T> {
  if (isFrontendOnlyPreview()) return fallback();
  try {
    return await fetcher();
  } catch (err) {
    // Luôn bảo toàn HTTP 4xx thật từ Backend (vd. 404 slug không tồn tại, 403 chưa publish).
    if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
      throw err;
    }
    if (isControlledOfflineFallbackAllowed()) {
      return fallback();
    }
    throw err;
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
  withControlledFallback(
    () => getCompanies(publicFetchInit("critical", [CACHE_TAGS.companies])),
    getFallbackCompanies,
  ),
);
export const getPublicCategories = cache(() =>
  withControlledFallback(
    () => getCategories(publicFetchInit("secondary", [CACHE_TAGS.categories])),
    getFallbackCategories,
  ),
);
export const getPublicCategory = cache((slug: string) =>
  withControlledFallback(
    () =>
      getCategory(
        slug,
        publicFetchInit("critical", [CACHE_TAGS.categories, `catalog:category:${slug}`]),
      ),
    () => getFallbackCategory(slug),
  ),
);
export const getPublicBrands = cache(() =>
  withControlledFallback(
    () => getBrands(publicFetchInit("secondary", [CACHE_TAGS.brands])),
    getFallbackBrands,
  ),
);
export const getPublicProduct = cache((slug: string) =>
  withControlledFallback(
    () =>
      getProduct(
        slug,
        publicFetchInit("critical", [CACHE_TAGS.products, `catalog:product:${slug}`]),
      ),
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
    const tags: string[] = [CACHE_TAGS.products];
    if (category) tags.push(`catalog:category:${category}`);
    if (ecatalogue) tags.push(`content:ecatalogue:${ecatalogue}`);
    return withControlledFallback(
      () => searchProducts(params, publicFetchInit(tier, tags)),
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
  withControlledFallback(
    () => getSolutions(publicFetchInit("secondary", [CACHE_TAGS.solutions])),
    getFallbackSolutions,
  ),
);
export const getPublicSolution = cache((segment: string) =>
  withControlledFallback(
    () =>
      getSolution(
        segment,
        publicFetchInit("critical", [CACHE_TAGS.solutions, `content:solution:${segment}`]),
      ),
    () => getFallbackSolution(segment),
  ),
);
export const getPublicEcatalogues = cache(() =>
  withControlledFallback(
    () => getEcatalogues(publicFetchInit("belowFold", [CACHE_TAGS.ecatalogues])),
    getFallbackEcatalogues,
  ),
);
export const getPublicEcatalogue = cache((slug: string) =>
  withControlledFallback(
    () =>
      getEcatalogue(
        slug,
        publicFetchInit("critical", [CACHE_TAGS.ecatalogues, `content:ecatalogue:${slug}`]),
      ),
    () => getFallbackEcatalogue(slug),
  ),
);
export const getPublicRecipes = cache((product?: string) =>
  withControlledFallback(
    () =>
      getRecipes(
        product ? { product } : {},
        publicFetchInit("belowFold", [CACHE_TAGS.recipes]),
      ),
    () => getFallbackRecipes(product),
  ),
);
export const getPublicRecipe = cache((slug: string) =>
  withControlledFallback(
    () =>
      getRecipe(
        slug,
        publicFetchInit("critical", [CACHE_TAGS.recipes, `content:recipe:${slug}`]),
      ),
    () => getFallbackRecipe(slug),
  ),
);
export const getPublicHubs = cache(() =>
  withControlledFallback(
    () => getHubs(publicFetchInit("belowFold", [CACHE_TAGS.hubs])),
    getFallbackHubs,
  ),
);
export const getPublicArticles = cache((hub?: string) =>
  withControlledFallback(
    () =>
      getArticles(hub ? { hub } : {}, publicFetchInit("belowFold", [CACHE_TAGS.articles])),
    () => getFallbackArticles(hub),
  ),
);
export const getPublicArticle = cache((slug: string) =>
  withControlledFallback(
    () =>
      getArticle(
        slug,
        publicFetchInit("critical", [CACHE_TAGS.articles, `content:article:${slug}`]),
      ),
    () => getFallbackArticle(slug),
  ),
);
export const getPublicIndexEntries = cache(() =>
  withControlledFallback(
    () => getIndexEntries(publicFetchInit("critical", [CACHE_TAGS.indexEntries])),
    getFallbackIndexEntries,
  ),
);
