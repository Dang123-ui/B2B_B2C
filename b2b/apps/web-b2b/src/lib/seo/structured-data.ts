// JSON-LD Schema.org, kiểu dữ liệu từ schema-dts. Chỉ khai báo dữ liệu có thật trên trang:
// KHÔNG có giá, tồn kho, đánh giá, rating — sản phẩm không công bố giá bán công khai.
import type {
  Article as ArticleLd,
  BreadcrumbList,
  FAQPage,
  ItemList,
  Organization,
  Product as ProductLd,
  Recipe as RecipeLd,
  WebSite,
  WithContext,
} from "schema-dts";
import type { Article, Company, Product, ProductSummary, Recipe } from "@fudii/api-client";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const absolute = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);
const ORG_ID = `${SITE_URL}/#organization`;

export function organizationLd(companies: Company[]): WithContext<Organization> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    // Đối tác cung cấp sản phẩm — thông tin liên hệ công khai của chính các công ty này.
    member: companies.map((c) => ({
      "@type": "Organization",
      name: c.full_name,
      url: c.website ?? undefined,
      telephone: c.hotline ?? c.phone ?? undefined,
      email: c.email ?? undefined,
      address: c.address ?? undefined,
    })),
  };
}

export function websiteLd(): WithContext<WebSite> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "vi-VN",
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): WithContext<BreadcrumbList> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absolute(it.path),
    })),
  };
}

export function productLd(p: Product): WithContext<ProductLd> {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    sku: p.code,
    gtin: p.gtin ?? undefined, // chỉ khi mã hợp lệ checksum GTIN
    brand: { "@type": "Brand", name: p.brand },
    category: p.category_name,
    countryOfOrigin: p.origin ?? undefined,
    image: p.image ? absolute(p.image) : undefined,
    url: absolute(`/san-pham/${p.slug}`),
  };
}

export function productListLd(name: string, items: ProductSummary[]): WithContext<ItemList> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absolute(`/san-pham/${p.slug}`),
      name: p.name,
    })),
  };
}

export function recipeLd(r: Recipe): WithContext<RecipeLd> {
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: r.title,
    description: r.lead ?? undefined,
    image: r.image_url ?? undefined,
    recipeCuisine: r.cuisine ?? undefined,
    recipeCategory: r.dish_type ?? undefined,
    recipeYield: `${r.servings} suất`,
    totalTime: r.time_minutes ? `PT${r.time_minutes}M` : undefined,
    recipeIngredient: r.ingredients.map((i) => `${i.quantity} ${i.unit} ${i.name}`),
    recipeInstructions: r.steps.map((text) => ({ "@type": "HowToStep", text })),
    author: { "@id": ORG_ID },
    dateModified: r.seo.updated_at,
  };
}

export function articleLd(a: Article): WithContext<ArticleLd> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.summary ?? undefined,
    image: a.image_url ?? undefined,
    dateModified: a.updated_at,
    // Chưa có tác giả cá nhân trong dữ liệu: ghi tổ chức xuất bản (không bịa chuyên gia).
    author: a.author_name ? { "@type": "Person", name: a.author_name } : { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    mainEntityOfPage: absolute(`/goc-am-thuc/${a.slug}`),
    inLanguage: "vi-VN",
  };
}

export function faqPageLd(items: { question: string; answer: string }[]): WithContext<FAQPage> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
