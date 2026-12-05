// Client gọi backend FUDII, dùng chung cho 3 web. Kiểu dữ liệu khớp OpenAPI: /api/v1/openapi.json.
// Trình duyệt: đường dẫn tương đối "/api/v1" (cùng origin qua NGINX / proxy dev) → cookie phiên tự gửi.
// Server (Next.js RSC): API_INTERNAL_URL (vd. http://api:8000 trong Docker).

export type Role = "admin" | "staff" | "business" | "kol" | "koc" | "ctv";
export type AccountStatus = "pending" | "active" | "rejected" | "suspended";
export type HomeApp = "b2b" | "admin" | "creator";
export type PortalTab = "overview" | "orders" | "documents" | "profile" | "permissions";

export interface Seo {
  seo_title: string | null;
  meta_description: string | null;
  social_image_url: string | null;
  noindex: boolean;
  updated_at: string;
}
export interface Organization {
  id: string;
  name: string;
  business_type: string;
  status: AccountStatus;
}
export interface Me {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  status: AccountStatus;
  permissions: string[];
  home_app: HomeApp;
  home_url: string;
  organization: Organization | null;
}
export interface BusinessType {
  code: string;
  name: string;
  icon: string;
  persona: string;
  tagline: string;
  accent: string;
  tabs: PortalTab[];
  data_scope: string;
}
export interface Company {
  code: string;
  name: string;
  full_name: string;
  website: string | null;
  hotline: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  zalo: string | null;
}
export interface Category {
  slug: string;
  name: string;
  description: string | null;
  group_name: string | null;
  brands_summary: string | null;
  uses: string[];
  product_count: number;
  seo: Seo;
}
export interface ProductSummary {
  code: string;
  slug: string;
  name: string;
  brand: string;
  category_slug: string;
  pack_size: string | null;
  unit: string | null;
  origin: string | null;
  image: string | null;
}
export interface Product extends ProductSummary {
  gtin: string | null;
  shelf_life: string | null;
  description: string;
  category_name: string;
  company: Company;
  ecatalogues: string[];
  purchase_url: string | null;
  seo: Seo;
}
export interface ProductPage {
  total: number;
  items: ProductSummary[];
}
export interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
  product_code: string | null;
  product_slug: string | null;
}
export interface RecipeSummary {
  slug: string;
  title: string;
  cuisine: string | null;
  dish_type: string | null;
  segments: string[];
  time_minutes: number | null;
  servings: number;
  image_url: string | null;
  lead: string | null;
}
export interface Recipe extends RecipeSummary {
  station: string | null;
  level: string | null;
  ingredients: Ingredient[];
  steps: string[];
  tips: string[];
  seo: Seo;
}
export type ArticleBlock = [string, string | string[]];
export interface ArticleSummary {
  slug: string;
  title: string;
  summary: string | null;
  image_url: string | null;
  read_minutes: number | null;
  hub_slug: string | null;
  updated_at: string;
}
export interface Article extends ArticleSummary {
  body: ArticleBlock[];
  product_slugs: string[];
  recipe_slugs: string[];
  topic_slug: string | null;
  author_name: string | null;
  source_note: string | null;
  seo: Seo;
}
export interface KnowledgeHub {
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  topics: { slug: string; name: string; articles: string[] }[];
}
export interface Ecatalogue {
  slug: string;
  name: string;
  segment_label: string | null;
  tagline: string | null;
  audience: string[];
  benefits: string[];
}
export interface Solution {
  segment: string;
  name: string;
  ecatalogue_brand: string | null;
  tagline: string | null;
  image_url: string | null;
  pains: { title: string; pillar: string | null; text: string }[];
  challenges: { title: string; context: string; pillar: string | null; text: string }[];
  tool: { name: string; description: string } | null;
  seo: Seo;
}
export interface SearchHit {
  type: "article" | "recipe";
  slug: string;
  title: string;
  snippet: string | null;
}
export interface IndexEntry {
  type: "category" | "product" | "article" | "recipe" | "ecatalogue" | "solution";
  slug: string;
  updated_at: string;
}
export interface Account {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: Role;
  status: AccountStatus;
  created_at: string;
  organization: Organization | null;
}
export interface Readiness {
  status: "ok" | "unavailable";
  checks: { database: "ok" | "error"; redis: "ok" | "error"; worker: "ok" | "error" };
}
export interface RegisterInput {
  account_type: "business" | "kol" | "koc" | "ctv";
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  business_type?: string;
  organization_name?: string;
  tax_code?: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Header chống CSRF mà backend bắt buộc cho mọi request ghi (xem backend/app/core/middleware.py). */
export const CSRF_HEADER = "x-fudii-csrf";

type FetchInit = RequestInit & { next?: { revalidate?: number | false; tags?: string[] } };

function baseUrl(): string {
  if (typeof window !== "undefined") return "/api/v1";
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  return `${env?.API_INTERNAL_URL ?? "http://localhost:8000"}/api/v1`;
}

function errorMessage(body: unknown, fallback: string): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  return fallback;
}

export async function apiFetch<T>(path: string, init: FetchInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  if (method !== "GET" && method !== "HEAD") headers.set(CSRF_HEADER, "1");
  const res = await fetch(`${baseUrl()}${path}`, { credentials: "same-origin", ...init, headers });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, errorMessage(body, res.statusText));
  return body as T;
}

const post = <T>(path: string, data?: unknown) =>
  apiFetch<T>(path, {
    method: "POST",
    body: data === undefined ? undefined : JSON.stringify(data),
  });

function query(params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
}

// ---- Đăng nhập & tài khoản
export const register = (input: RegisterInput) =>
  post<{ status: string; message: string }>("/auth/register", input);
export const login = (email: string, password: string) =>
  post<Me>("/auth/login", { email, password });
export const logout = () => post<null>("/auth/logout");
export const getMe = () => apiFetch<Me>("/auth/me");
export const getPortal = () =>
  apiFetch<{ organization: Organization; business_type: BusinessType }>("/portal");
export const getBusinessTypes = (init?: FetchInit) =>
  apiFetch<BusinessType[]>("/business-types", init);

// ---- Sản phẩm (công khai, không có giá)
export interface ProductQuery {
  q?: string;
  category?: string;
  brand?: string;
  origin?: string;
  ecatalogue?: string;
  limit?: number;
  offset?: number;
}
export const searchProducts = (params: ProductQuery = {}, init?: FetchInit) =>
  apiFetch<ProductPage>(`/catalog/products${query({ ...params })}`, init);
export const getProduct = (slug: string, init?: FetchInit) =>
  apiFetch<Product>(`/catalog/products/${encodeURIComponent(slug)}`, init);
export const getCategories = (init?: FetchInit) =>
  apiFetch<Category[]>("/catalog/categories", init);
export const getCategory = (slug: string, init?: FetchInit) =>
  apiFetch<Category>(`/catalog/categories/${encodeURIComponent(slug)}`, init);
export const getBrands = (init?: FetchInit) =>
  apiFetch<{ name: string; product_count: number }[]>("/catalog/brands", init);
export const getCompanies = (init?: FetchInit) => apiFetch<Company[]>("/catalog/companies", init);

// ---- Nội dung
export const getRecipes = (params: { product?: string } = {}, init?: FetchInit) =>
  apiFetch<RecipeSummary[]>(`/content/recipes${query(params)}`, init);
export const getRecipe = (slug: string, init?: FetchInit) =>
  apiFetch<Recipe>(`/content/recipes/${encodeURIComponent(slug)}`, init);
export const getArticles = (params: { hub?: string } = {}, init?: FetchInit) =>
  apiFetch<ArticleSummary[]>(`/content/articles${query(params)}`, init);
export const getArticle = (slug: string, init?: FetchInit) =>
  apiFetch<Article>(`/content/articles/${encodeURIComponent(slug)}`, init);
export const getHubs = (init?: FetchInit) => apiFetch<KnowledgeHub[]>("/content/hubs", init);
export const getEcatalogues = (init?: FetchInit) =>
  apiFetch<Ecatalogue[]>("/content/ecatalogues", init);
export const getEcatalogue = (slug: string, init?: FetchInit) =>
  apiFetch<Ecatalogue>(`/content/ecatalogues/${encodeURIComponent(slug)}`, init);
export const getSolutions = (init?: FetchInit) => apiFetch<Solution[]>("/content/solutions", init);
export const getSolution = (segment: string, init?: FetchInit) =>
  apiFetch<Solution>(`/content/solutions/${encodeURIComponent(segment)}`, init);
export const searchKnowledge = (q: string, limit = 10, init?: FetchInit) =>
  apiFetch<SearchHit[]>(`/content/search${query({ q, limit })}`, init);
export const getIndexEntries = async (init?: FetchInit) => [
  ...(await apiFetch<IndexEntry[]>("/catalog/index-entries", init)),
  ...(await apiFetch<IndexEntry[]>("/content/index-entries", init)),
];

// ---- Quản trị
export const getAccounts = (status?: AccountStatus) =>
  apiFetch<Account[]>(`/admin/accounts${query({ status })}`);
export const approveAccount = (id: string) => post<Account>(`/admin/accounts/${id}/approve`);
export const rejectAccount = (id: string) => post<Account>(`/admin/accounts/${id}/reject`);
export const getIntegrations = () =>
  apiFetch<{ code: string; name: string; purpose: string; configured: boolean }[]>(
    "/admin/integrations",
  );

// ---- Trạng thái hệ thống (trả cả khi 503 để biết phần nào lỗi)
export async function getReadiness(): Promise<Readiness> {
  const res = await fetch(`${baseUrl()}/health/ready`, { cache: "no-store" });
  return res.json();
}
