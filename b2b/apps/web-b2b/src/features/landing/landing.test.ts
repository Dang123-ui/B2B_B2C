// Kiểm thử SSR, CMS-Ready 16/16 section, 6-slide Hero, ContactWidget (Phone + Zalo),
// đột biến nội dung/thứ tự/ẩn-hiện/tham chiếu ID, Preview guardrail và chính sách 0 giá (ADR-02).
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  FIXTURE_ARTICLES,
  FIXTURE_BRANDS,
  FIXTURE_CATEGORIES,
  FIXTURE_COMPANIES,
  FIXTURE_ECATALOGUES,
  FIXTURE_PRODUCTS,
} from "@/__fixtures__/b1a";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch,
    ...rest
  }: {
    href: string;
    children?: ReactNode;
    prefetch?: boolean;
    [k: string]: unknown;
  }) =>
    createElement(
      "a",
      { href, "data-prefetch": prefetch === false ? "false" : undefined, ...rest },
      children,
    ),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    priority,
    ...rest
  }: {
    src: string;
    alt: string;
    priority?: boolean;
    fill?: boolean;
    [k: string]: unknown;
  }) => {
    const props = { ...rest };
    delete props.fill;
    return createElement("img", {
      src,
      alt,
      "data-priority": priority ? "true" : "false",
      ...props,
    });
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

import { ContactWidget } from "@/components/ContactWidget";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ProductGrid } from "@/features/catalog/ProductCard";
import {
  DEFAULT_LANDING_CONFIG,
  LandingPageConfigSchema,
  type LandingPageConfig,
} from "@/features/landing/landing-schema";
import {
  LandingPageRenderer,
  REGISTERED_SECTION_TYPES,
  type LandingBusinessData,
} from "@/features/landing/section-registry";
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettingsSchema,
  resolveContactHref,
} from "@/features/landing/site-settings-schema";
import { CMS_PREVIEW_HEADERS, validateCmsPreviewPayload } from "@/lib/cms/preview";

const FIXTURE_DATA: LandingBusinessData = {
  products: FIXTURE_PRODUCTS,
  productTotal: 130,
  brands: FIXTURE_BRANDS,
  categories: FIXTURE_CATEGORIES,
  ecatalogues: FIXTURE_ECATALOGUES,
  articles: FIXTURE_ARTICLES,
  companies: FIXTURE_COMPANIES,
};

const FORBIDDEN_PATTERNS = [
  /giá sỉ/i,
  /báo giá theo tài khoản/i,
  /thêm vào giỏ/i,
  /thanh toán/i,
  /checkout/i,
  /deal-poster\.webp/i,
  /50\.900đ/i,
  /57\.800đ/i,
];

describe("FOOD2BIZ v17 CMS-Ready Landing & SiteSettings", () => {
  it("render đủ 16/16 section từ registry, đủ 6 slide bn17, đúng 1 <h1> và 0 giá công khai", () => {
    expect(REGISTERED_SECTION_TYPES).toHaveLength(16);
    expect(LandingPageConfigSchema.safeParse(DEFAULT_LANDING_CONFIG).success).toBe(true);

    const html = renderToStaticMarkup(
      createElement(LandingPageRenderer, {
        config: DEFAULT_LANDING_CONFIG,
        data: FIXTURE_DATA,
      }),
    );

    // 16/16 sections present
    for (const type of REGISTERED_SECTION_TYPES) {
      expect(html, `Thiếu section ${type}`).toContain(`data-cms-section="${type}"`);
    }

    // Đúng 1 <h1> trên toàn bộ landing page
    expect(html.match(/<h1\b/g)?.length).toBe(1);

    // Đủ 6 slide trong bn17 với ảnh responsive <picture>
    expect(html.match(/aria-roledescription="trang chiếu"/g)?.length).toBe(6);
    expect(html).toContain("<picture>");
    expect(html).toContain("Phát Kiến Gia");
    expect(html).toContain("Đồng Thắng");

    // Kiểm tra for16 persona recommendation & public scope guardrail
    expect(html).toContain('data-cms-section="for16"');
    expect(html).toContain("Đề xuất riêng cho");

    // 0 giá công khai / 0 giỏ hàng / 0 thanh toán / 0 ảnh cấm
    for (const pattern of FORBIDDEN_PATTERNS) {
      expect(html, `Vi phạm chính sách không giá: ${pattern}`).not.toMatch(pattern);
    }
  });

  it("hỗ trợ CMS chỉnh sửa nội dung, đảo thứ tự, ẩn/hiện section, override media và tham chiếu ID thật", () => {
    const mutated: LandingPageConfig = structuredClone(DEFAULT_LANDING_CONFIG);

    // 1. Chỉnh nội dung banner slide 1 & thêm FAQ mới
    const bn17 = mutated.sections.find((s) => s.type === "bn17");
    if (bn17?.type === "bn17") {
      bn17.content.slides[0].titlePrefix = "Tiêu đề CMS chỉnh trực tiếp";
    }
    const f19 = mutated.sections.find((s) => s.type === "f19");
    if (f19?.type === "f19") {
      f19.content.items.push({
        id: "faq-cms-new",
        order: 99,
        enabled: true,
        question: "Câu hỏi mới thêm từ Admin CMS?",
        answer: "Hiển thị ngay không cần sửa code.",
      });
    }

    // 2. Ẩn br20 và for16
    const br20 = mutated.sections.find((s) => s.type === "br20");
    if (br20) br20.enabled = false;
    const for16 = mutated.sections.find((s) => s.type === "for16");
    if (for16) for16.enabled = false;

    // 3. Đảo thứ tự: đưa f19 (order 14) lên trước pa18 (order 15)
    const pa18 = mutated.sections.find((s) => s.type === "pa18");
    if (f19 && pa18) {
      f19.order = 14;
      pa18.order = 15;
    }

    // 4. Tham chiếu product ID tường minh ở dl20 + media override ở e19
    const dl20 = mutated.sections.find((s) => s.type === "dl20");
    if (dl20?.type === "dl20") {
      dl20.content.productIds = [FIXTURE_PRODUCTS[1].code];
    }
    const e19 = mutated.sections.find((s) => s.type === "e19");
    if (e19?.type === "e19") {
      e19.content.coverOverrides = {
        [FIXTURE_ECATALOGUES[0].slug]:
          "https://images.unsplash.com/photo-1545601445-4d6a0a0565f0?w=700",
      };
    }

    const previewCheck = validateCmsPreviewPayload(mutated);
    expect(previewCheck.ok).toBe(true);
    expect(CMS_PREVIEW_HEADERS["X-Robots-Tag"]).toBe("noindex, nofollow");
    expect(CMS_PREVIEW_HEADERS["Cache-Control"]).toContain("no-store");

    const html = renderToStaticMarkup(
      createElement(LandingPageRenderer, {
        config: previewCheck.config,
        data: FIXTURE_DATA,
      }),
    );

    expect(html).toContain("Tiêu đề CMS chỉnh trực tiếp");
    expect(html).toContain("Câu hỏi mới thêm từ Admin CMS?");
    expect(html).not.toContain('data-cms-section="br20"');
    expect(html).not.toContain('data-cms-section="for16"');
    expect(html.indexOf('data-cms-section="f19"')).toBeLessThan(
      html.indexOf('data-cms-section="pa18"'),
    );
    expect(html).toContain(FIXTURE_PRODUCTS[1].name);
    expect(html).toContain("https://images.unsplash.com/photo-1545601445-4d6a0a0565f0?w=700");
  });

  it("chặn URL javascript:/data: từ CMS trong Preview validator và SiteSettingsSchema", () => {
    const malicious = structuredClone(DEFAULT_LANDING_CONFIG);
    const bn17 = malicious.sections.find((s) => s.type === "bn17");
    if (bn17?.type === "bn17") {
      bn17.content.slides[0].primaryCta.href = "javascript:alert(1)";
    }
    const res = validateCmsPreviewPayload(malicious);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
    // Fail-safe về cấu hình an toàn mặc định
    expect(res.config.sections[0].id).toBe(DEFAULT_LANDING_CONFIG.sections[0].id);

    const badSettings = structuredClone(DEFAULT_SITE_SETTINGS);
    badSettings.contactWidget.channels[0].value = "javascript:alert(1)";
    expect(SiteSettingsSchema.safeParse(badSettings).success).toBe(false);
  });

  it("ContactWidget điều khiển qua CMS và tự điều hướng tel:/https://zalo.me/ chính xác", () => {
    expect(resolveContactHref({ type: "phone", value: "0344 340 044" })).toBe("tel:0344340044");
    expect(resolveContactHref({ type: "zalo", value: "0344 340 044" })).toBe(
      "https://zalo.me/0344340044",
    );
    expect(resolveContactHref({ type: "zalo", value: "https://zalo.me/0353325353" })).toBe(
      "https://zalo.me/0353325353",
    );

    const enabledHtml = renderToStaticMarkup(
      createElement(ContactWidget, {
        config: DEFAULT_SITE_SETTINGS.contactWidget,
        companies: FIXTURE_COMPANIES,
      }),
    );
    expect(enabledHtml).toContain('data-cms-widget="contact-floating"');
    expect(enabledHtml).toContain("Liên hệ");

    const disabledHtml = renderToStaticMarkup(
      createElement(ContactWidget, {
        config: { ...DEFAULT_SITE_SETTINGS.contactWidget, enabled: false },
        companies: FIXTURE_COMPANIES,
      }),
    );
    expect(disabledHtml).toBe("");
  });

  it("SiteHeader & SiteFooter dùng cấu hình tập trung, giữ điểm vào auth và 0 giá công khai", () => {
    const headerHtml = renderToStaticMarkup(
      createElement(SiteHeader, {
        categories: FIXTURE_CATEGORIES,
        ecatalogues: FIXTURE_ECATALOGUES,
        settings: DEFAULT_SITE_SETTINGS,
      }),
    );
    const footerHtml = renderToStaticMarkup(
      createElement(SiteFooter, {
        companies: FIXTURE_COMPANIES,
        settings: DEFAULT_SITE_SETTINGS,
      }),
    );

    expect(headerHtml).toContain("/dang-nhap");
    expect(headerHtml).toContain("/dang-ky");
    expect(headerHtml).toContain("/tai-khoan");
    expect(footerHtml).toContain("Phát Kiến Gia");
    expect(footerHtml).toContain("Đồng Thắng");

    for (const pattern of FORBIDDEN_PATTERNS) {
      expect(headerHtml).not.toMatch(pattern);
      expect(footerHtml).not.toMatch(pattern);
    }
  });

  it("ProductGrid tôn trọng prioritizeFirst=0 mặc định và prefetch=false (chống preload dưới fold)", () => {
    const defaultGrid = renderToStaticMarkup(
      createElement(ProductGrid, { items: FIXTURE_PRODUCTS }),
    );
    expect(defaultGrid).not.toContain('data-priority="true"');
    expect(defaultGrid).toContain('data-prefetch="false"');

    const primaryGrid = renderToStaticMarkup(
      createElement(ProductGrid, { items: FIXTURE_PRODUCTS, prioritizeFirst: 1 }),
    );
    expect(primaryGrid.match(/data-priority="true"/g)?.length).toBe(1);
  });
});
