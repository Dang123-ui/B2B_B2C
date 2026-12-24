import { describe, expect, it } from "vitest";
import {
  FIXTURE_ARTICLE_DETAIL,
  FIXTURE_COMPANIES,
  FIXTURE_PRODUCTS,
  FIXTURE_PRODUCT_DETAIL,
  FIXTURE_RECIPE_DETAIL,
} from "@/__fixtures__/b1a";
import { pageMetadata } from "./metadata";
import {
  articleLd,
  breadcrumbLd,
  faqPageLd,
  organizationLd,
  productLd,
  productListLd,
  recipeLd,
  websiteLd,
} from "./structured-data";

describe("SEO metadata & structured data", () => {
  it("pageMetadata tạo canonical, cắt mô tả <= 160 ký tự, hỗ trợ noindex và ghi đè seo", () => {
    const longDesc = "Mô tả sản phẩm ".repeat(30);
    const meta = pageMetadata({
      title: "Sản phẩm nhập khẩu",
      description: longDesc,
      path: "/san-pham",
      noindex: true,
    });
    expect(meta.alternates).toEqual({ canonical: "/san-pham" });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(String(meta.description).length).toBeLessThanOrEqual(160);

    const overridden = pageMetadata({
      title: "Gốc",
      description: "Gốc",
      path: "/san-pham/a",
      seo: {
        seo_title: "Tiêu đề CMS",
        meta_description: "Mô tả CMS",
        social_image_url: "/images/og.webp",
        noindex: false,
        updated_at: "2026-12-14T00:00:00Z",
      },
    });
    expect(overridden.title).toBe("Tiêu đề CMS");
    expect(overridden.description).toBe("Mô tả CMS");
    expect(overridden.robots).toBeUndefined();
  });

  it("toàn bộ JSON-LD hợp lệ, giữ nhất quán @id Organization và tuyệt đối 0 offers/price/rating", () => {
    const payloads = [
      organizationLd(FIXTURE_COMPANIES),
      websiteLd(),
      breadcrumbLd([{ name: "Sản phẩm", path: "/san-pham" }]),
      productLd(FIXTURE_PRODUCT_DETAIL),
      productListLd("Sản phẩm", FIXTURE_PRODUCTS),
      recipeLd(FIXTURE_RECIPE_DETAIL),
      articleLd(FIXTURE_ARTICLE_DETAIL),
      faqPageLd([
        {
          question: "FOOD2BIZ là gì?",
          answer: "FOOD2BIZ là sàn B2B thực phẩm kết nối nhiều nhà cung cấp chính ngạch.",
        },
      ]),
    ];
    for (const ld of payloads) {
      const json = JSON.stringify(ld);
      expect(json).not.toMatch(/"offers"|"price"|"priceCurrency"|"aggregateRating"|"review"/i);
      expect(JSON.parse(json)).toHaveProperty("@context", "https://schema.org");
    }

    const org = JSON.parse(JSON.stringify(organizationLd(FIXTURE_COMPANIES))) as Record<
      string,
      unknown
    >;
    const site = JSON.parse(JSON.stringify(websiteLd())) as Record<string, unknown>;
    expect(String(org["@id"])).toContain("/#organization");
    expect(site.publisher).toEqual({ "@id": org["@id"] });
  });
});
