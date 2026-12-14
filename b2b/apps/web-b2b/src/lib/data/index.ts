// Tầng truy xuất dữ liệu tập trung cho Web B2B (B1a → bàn giao sạch cho B1b).
// - Dùng React.cache() khử trùng lặp trong cùng 1 SSR request (generateMetadata + Page).
// - Phân tầng timeout theo mức độ ưu tiên (critical / secondary / belowFold) để lỗi 1 vùng phụ không chặn stream.
// - Khi B1b kích hoạt fail-closed no-store & cache tags theo A0/B0, chỉ cần đổi cấu hình tập trung tại file này.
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

/** Giải quyết thực thể chính trước streaming boundary: 404 thật cho crawler (0 soft-404). */
export async function resolveOrNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export const getPublicCompanies = cache(() => getCompanies(publicFetchInit("critical")));
export const getPublicCategories = cache(() => getCategories(publicFetchInit("secondary")));
export const getPublicCategory = cache((slug: string) =>
  getCategory(slug, publicFetchInit("critical")),
);
export const getPublicBrands = cache(() => getBrands(publicFetchInit("secondary")));
export const getPublicProduct = cache((slug: string) =>
  getProduct(slug, publicFetchInit("critical")),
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
    return searchProducts(params, publicFetchInit(tier));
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

export const getPublicSolutions = cache(() => getSolutions(publicFetchInit("secondary")));
export const getPublicSolution = cache((segment: string) =>
  getSolution(segment, publicFetchInit("critical")),
);
export const getPublicEcatalogues = cache(() => getEcatalogues(publicFetchInit("belowFold")));
export const getPublicEcatalogue = cache((slug: string) =>
  getEcatalogue(slug, publicFetchInit("critical")),
);
export const getPublicRecipes = cache((product?: string) =>
  getRecipes(product ? { product } : {}, publicFetchInit("belowFold")),
);
export const getPublicRecipe = cache((slug: string) =>
  getRecipe(slug, publicFetchInit("critical")),
);
export const getPublicHubs = cache(() => getHubs(publicFetchInit("belowFold")));
export const getPublicArticles = cache((hub?: string) =>
  getArticles(hub ? { hub } : {}, publicFetchInit("belowFold")),
);
export const getPublicArticle = cache((slug: string) =>
  getArticle(slug, publicFetchInit("critical")),
);
export const getPublicIndexEntries = cache(() => getIndexEntries(publicFetchInit("critical")));
