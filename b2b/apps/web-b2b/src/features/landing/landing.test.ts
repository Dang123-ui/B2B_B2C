// Kiểm thử SSR, CMS-Ready 13/13 section chuẩn 100% FOOD2BIZ v39 (cả online lẫn offline fallback),
// ContactWidget (Phone + Zalo), đột biến nội dung/thứ tự/ẩn-hiện/tham chiếu ID,
// Preview guardrail và chính sách 0 giá công khai (ADR-02).
// Đảm bảo 11 Dashboard không bày công khai trên trang chủ (chỉ hiện trong /tai-khoan sau khi đăng nhập).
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
  usePathname: () => "/",
}));

import { BizziAiWidget } from "@/components/BizziAiWidget";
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

const EMPTY_DATA: LandingBusinessData = {
  products: [],
  productTotal: 0,
  brands: [],
  categories: [],
  ecatalogues: [],
  articles: [],
  companies: [],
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

describe("FOOD2BIZ v39 100% Exact Landing & SiteSettings", () => {
  it("render đủ 13/13 section v39 cả khi API có dữ liệu lẫn khi backend offline, đúng 1 <h1>, không bày dashboard công khai và 0 giá công khai", () => {
    expect(REGISTERED_SECTION_TYPES).toHaveLength(13);
    expect(LandingPageConfigSchema.safeParse(DEFAULT_LANDING_CONFIG).success).toBe(true);

    for (const dataset of [FIXTURE_DATA, EMPTY_DATA]) {
      const html = renderToStaticMarkup(
        createElement(LandingPageRenderer, {
          config: DEFAULT_LANDING_CONFIG,
          data: dataset,
        }),
      );

      // Đủ 13/13 section không bao giờ bị lược bỏ
      for (const type of REGISTERED_SECTION_TYPES) {
        expect(html, `Thiếu section ${type}`).toContain(`data-cms-section="${type}"`);
      }

      // Đúng 1 <h1>
      expect(html.match(/<h1\b/g)?.length).toBe(1);
      expect(html).toContain("Nguồn hàng phù hợp.");
      expect(html).toContain("Kinh doanh hiệu quả.");

      // Không bày khung 11 dashboard công khai ngoài landing (chỉ mở trong /tai-khoan sau khi đăng nhập)
      expect(html).not.toContain('data-dashboard-dock="11-models"');

      // Đủ nội dung v39 cốt lõi
      expect(html).toContain("Phát Kiến Gia");
      expect(html).toContain("Đồng Thắng");
      expect(html).toContain("/images/v39/img35/hero.jpg");
      expect(html).toContain("Hỏi BIZZI hoặc gặp chuyên viên");
      expect(html).toContain("Mở gian hàng trên FOOD2BIZ");

      // 0 giá công khai / 0 giỏ hàng / 0 thanh toán / 0 ảnh cấm
      for (const pattern of FORBIDDEN_PATTERNS) {
        expect(html, `Vi phạm chính sách không giá: ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("hỗ trợ CMS chỉnh sửa nội dung, đảo thứ tự, ẩn/hiện section, override media và tham chiếu ID thật", () => {
    const mutated: LandingPageConfig = structuredClone(DEFAULT_LANDING_CONFIG);

    const h25 = mutated.sections.find((s) => s.type === "h25");
    if (h25?.type === "h25") {
      h25.content.titleLine1 = "Tiêu đề CMS chỉnh trực tiếp";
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

    const br20 = mutated.sections.find((s) => s.type === "br20");
    if (br20) br20.enabled = false;
    const cl37 = mutated.sections.find((s) => s.type === "cl37");
    if (cl37) cl37.enabled = false;

    const g21 = mutated.sections.find((s) => s.type === "g21");
    if (f19 && g21) {
      f19.order = 8;
      g21.order = 11;
    }

    const dl27 = mutated.sections.find((s) => s.type === "dl27");
    if (dl27?.type === "dl27") {
      dl27.content.productIds = [FIXTURE_PRODUCTS[1].code];
    }
    const e19 = mutated.sections.find((s) => s.type === "e19");
    if (e19?.type === "e19") {
      e19.content.coverOverrides = {
        [FIXTURE_ECATALOGUES[0].slug]: "/images/v39/img/cover-global-selection.webp",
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
    expect(html).not.toContain('data-cms-section="cl37"');
    expect(html.indexOf('data-cms-section="f19"')).toBeLessThan(
      html.indexOf('data-cms-section="g21"'),
    );
    expect(html).toContain(FIXTURE_PRODUCTS[1].name);
    expect(html).toContain("/images/v39/img/cover-global-selection.webp");
  });

  it("chặn URL javascript:/data: từ CMS trong Preview validator và SiteSettingsSchema", () => {
    const malicious = structuredClone(DEFAULT_LANDING_CONFIG);
    const h25 = malicious.sections.find((s) => s.type === "h25");
    if (h25?.type === "h25") {
      h25.content.secondaryCtaHref = "javascript:alert(1)";
    }
    const res = validateCmsPreviewPayload(malicious);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
    expect(res.config.sections[0].id).toBe(DEFAULT_LANDING_CONFIG.sections[0].id);

    const badSettings = structuredClone(DEFAULT_SITE_SETTINGS);
    badSettings.contactWidget.channels[0].value = "javascript:alert(1)";
    expect(SiteSettingsSchema.safeParse(badSettings).success).toBe(false);
  });

  it("ContactWidget gọn 1 số Đồng Thắng (rung gây chú ý) & BizziAiWidget linh vật gốc v39", () => {
    expect(resolveContactHref({ type: "phone", value: "0353 325 353" })).toBe("tel:0353325353");
    expect(resolveContactHref({ type: "zalo", value: "0353 325 353" })).toBe(
      "https://zalo.me/0353325353",
    );
    expect(resolveContactHref({ type: "zalo", value: "https://zalo.me/0353325353" })).toBe(
      "https://zalo.me/0353325353",
    );

    expect(DEFAULT_SITE_SETTINGS.contactWidget.channels).toHaveLength(2);
    expect(DEFAULT_SITE_SETTINGS.contactWidget.channels[0].value).toBe("0353 325 353");
    expect(DEFAULT_SITE_SETTINGS.contactWidget.channels[1].value).toBe("0353 325 353");

    const enabledHtml = renderToStaticMarkup(
      createElement(ContactWidget, {
        config: DEFAULT_SITE_SETTINGS.contactWidget,
        companies: FIXTURE_COMPANIES,
      }),
    );
    expect(enabledHtml).toContain('data-cms-widget="contact-floating"');
    expect(enabledHtml).toContain("v39-phone-ring");
    expect(enabledHtml).toContain("v39-phone-pulse");

    const disabledHtml = renderToStaticMarkup(
      createElement(ContactWidget, {
        config: { ...DEFAULT_SITE_SETTINGS.contactWidget, enabled: false },
        companies: FIXTURE_COMPANIES,
      }),
    );
    expect(disabledHtml).toBe("");

    const aiHtml = renderToStaticMarkup(
      createElement(BizziAiWidget, {
        config: DEFAULT_SITE_SETTINGS.aiWidget,
      }),
    );
    expect(aiHtml).toContain('data-cms-widget="ai-floating"');
    expect(aiHtml).toContain('data-lottie-widget="bizzi-ai"');
    expect(aiHtml).toContain("BIZZI AI");

    const aiDisabledHtml = renderToStaticMarkup(
      createElement(BizziAiWidget, {
        config: { ...DEFAULT_SITE_SETTINGS.aiWidget, enabled: false },
      }),
    );
    expect(aiDisabledHtml).toBe("");
  });

  it("số liệu động, ngành hàng chủ lực linh hoạt (không cố định 13) và logo khách hàng từ API hoạt động chính xác", () => {
    const customConfig = structuredClone(DEFAULT_LANDING_CONFIG);
    const h25 = customConfig.sections.find((s) => s.type === "h25");
    if (h25?.type === "h25") {
      h25.content.metrics[0] = {
        key: "products",
        mode: "override",
        overrideValue: 250,
        fallbackValue: 130,
        label: "mã thực phẩm",
      };
    }
    const k19s = customConfig.sections.find((s) => s.type === "k19s");
    if (k19s?.type === "k19s") {
      k19s.content.heroCategorySlug = FIXTURE_CATEGORIES[1].slug;
    }

    const html = renderToStaticMarkup(
      createElement(LandingPageRenderer, {
        config: customConfig,
        data: {
          ...FIXTURE_DATA,
          siteStats: { products: 188, imported: 150, origins: 9, brands: 28, suppliers: 5 },
          partnerLogos: {
            customers: [
              {
                id: "c1",
                name: "Khách hàng CMS Mới",
                imageUrl: "/images/v39/logo37/cust-annam.png",
                darkBg: false,
              },
            ],
            chains: [
              {
                id: "ch1",
                name: "Chuỗi Siêu Thị Mới",
                imageUrl: "/images/v39/logo37/chain-aeon.png",
                darkBg: false,
              },
            ],
          },
        },
      }),
    );

    expect(html).toContain("Xem 250 sản phẩm");
    expect(html).toContain(`${FIXTURE_CATEGORIES.length} ngành hàng,`);
    expect(html).toContain("Khách hàng CMS Mới");
    expect(html).toContain("Chuỗi Siêu Thị Mới");
  });

  it("SiteHeader & SiteFooter dùng SiteSettings v39, luôn đủ 13 ngành hàng & 2 nhà cung cấp kể cả offline, giữ /tai-khoan & /dang-ky", () => {
    expect(SiteSettingsSchema.safeParse(DEFAULT_SITE_SETTINGS).success).toBe(true);

    const headerHtml = renderToStaticMarkup(
      createElement(SiteHeader, {
        categories: [],
        ecatalogues: [],
        settings: DEFAULT_SITE_SETTINGS,
      }),
    );
    expect(headerHtml).toContain("Bạn là ai?");
    expect(headerHtml).toContain('href="/tai-khoan"');
    expect(headerHtml).toContain('href="/dang-ky"');
    expect(headerHtml).toContain("/danh-muc/thit");
    expect(headerHtml).toContain("v39-hdr is-over-hero");

    const footerOfflineHtml = renderToStaticMarkup(
      createElement(SiteFooter, {
        companies: [],
        settings: DEFAULT_SITE_SETTINGS,
      }),
    );
    expect(footerOfflineHtml).toContain("0344 340 044");
    expect(footerOfflineHtml).toContain("0353 325 353");
    expect(footerOfflineHtml).toContain('href="/tai-khoan"');
    expect(footerOfflineHtml).toContain('href="/sitemap.xml"');
    expect(footerOfflineHtml).toContain('href="/llms.txt"');

    const gridHtml = renderToStaticMarkup(createElement(ProductGrid, { items: FIXTURE_PRODUCTS }));
    expect(gridHtml).toContain('data-prefetch="false"');
    for (const pattern of FORBIDDEN_PATTERNS) {
      expect(gridHtml).not.toMatch(pattern);
    }
  });

  it("ModelAccordionSection 3D Coverflow giữ đủ 3 tab, 13 nội dung active chuẩn xác, không làm mờ thẻ sau và đủ CTA thẻ Nhà cung cấp", () => {
    const pp27s = DEFAULT_LANDING_CONFIG.sections.find((s) => s.type === "pp27s");
    expect(pp27s?.type).toBe("pp27s");
    if (pp27s?.type !== "pp27s") return;

    expect(pp27s.content.tabs).toHaveLength(3);
    const allModels = pp27s.content.tabs.flatMap((t) => t.items);
    expect(allModels).toHaveLength(13);

    for (const model of allModels) {
      expect(model.activeHeadline, `Thiếu activeHeadline cho ${model.code}`).toBeTruthy();
      expect(model.activeBody, `Thiếu activeBody cho ${model.code}`).toBeTruthy();
    }

    const byCode = new Map(allModels.map((m) => [m.code, m]));
    expect(byCode.get("tap-hoa")?.activeHeadline).toBe("Thêm món mới lên kệ, không ôm vốn.");
    expect(byCode.get("sieu-thi-mini")?.activeHeadline).toBe("Giải pháp cho Siêu thị mini");
    expect(byCode.get("nhap-khau")?.activeHeadline).toContain("Kệ hàng ngoại có câu chuyện");
    expect(byCode.get("me-be")?.activeHeadline).toContain("Bán bữa sáng đi học");
    expect(byCode.get("dai-ly")?.activeHeadline).toContain("Thêm 130 mã nhập khẩu vào tuyến bán.");
    expect(byCode.get("quan-an")?.activeHeadline).toContain("Mở quán, chạy quán");
    expect(byCode.get("nha-hang")?.activeHeadline).toContain("Món mới cho thực đơn");
    expect(byCode.get("cafe")?.activeHeadline).toContain("Món mới cho quầy");
    expect(byCode.get("khach-san")?.activeHeadline).toBe("Giải pháp cho Khách sạn · Resort");
    expect(byCode.get("bep-an")?.activeHeadline).toBe("Giải pháp cho Bếp ăn công nghiệp");
    expect(byCode.get("chuyen-gia-khu-vuc")?.activeHeadline).toContain("hiểu chợ, tiệm, quán");
    expect(byCode.get("nha-may")?.activeHeadline).toContain("đúng kênh bán");

    const supplier = byCode.get("nha-cung-cap");
    expect(supplier?.activeHeadline).toContain("Mở gian hàng, tự báo giá, tự xuất hóa đơn.");
    expect(supplier?.primaryCtaLabel).toBe("Đăng ký mở gian hàng");
    expect(supplier?.secondaryCtaLabel).toBe("Quy trình 4 bước");
    expect(supplier?.secondaryCtaHref).toBe("/#g21-supplier");

    const html = renderToStaticMarkup(
      createElement(LandingPageRenderer, {
        config: DEFAULT_LANDING_CONFIG,
        data: FIXTURE_DATA,
      }),
    );

    // 1 slider thống nhất render đủ cả 13/13 card liền mạch xuyên suốt 3 nhóm, thẻ bên phải căn lề phải, thẻ active hiện nội dung chi tiết
    for (const model of allModels) {
      expect(html, `Thiếu card ${model.code} trong unified slider`).toContain(
        `data-cf-card="${model.code}"`,
      );
    }
    expect(html).toContain('data-cf-card="tap-hoa" data-cf-side="center"');
    expect(html).toContain('data-cf-card="sieu-thi-mini" data-cf-side="right"');
    expect(html).toContain('data-cf-card="nha-cung-cap" data-cf-side="left"');
    expect(html).toContain("text-left");
    expect(html).toContain("text-right");
    expect(html).toContain("Thêm món mới lên kệ, không ôm vốn.");
    expect(html).toContain("Nhập thử lượng nhỏ, biết trước mỗi món lời bao nhiêu");
    expect(html).toContain(byCode.get("sieu-thi-mini")!.description);
    expect(html).toContain('id="g21-supplier"');

    // Không dùng CSS blur, không có viền vàng và không có nhãn "Đang xem" / "Chọn xem" trong carousel
    const pp27Section = html.slice(
      html.indexOf('data-cms-section="pp27s"'),
      html.indexOf('data-cms-section="k19s"'),
    );
    expect(pp27Section).not.toMatch(/blur\(|backdrop-blur/);
    expect(pp27Section).not.toContain("ring-[#F7A800]");
    expect(pp27Section).not.toContain("Đang xem");
    expect(pp27Section).not.toContain("Chọn xem");

    // Hero 2.5D cinematic scene: dùng ảnh gốc + 5 layer WebP cắt thật (không layer sky rời), giữ đủ text semantic trong 1 <h1>
    expect(html).toContain('data-hero-scene="cinematic-25d"');
    expect(html).toContain('data-hero-layer="base-hero"');
    expect(html).toContain('data-hero-layer="building-left"');
    expect(html).toContain('data-hero-layer="building-bottom"');
    expect(html).toContain('data-hero-layer="person-left"');
    expect(html).toContain('data-hero-layer="person-right"');
    expect(html).toContain('data-hero-layer="handshake"');
    expect(html).toContain('data-hero-handshake-zoom="true"');
    expect(html).toContain('data-hero-primary-headline="true"');
    expect(html).not.toContain("00-sky.webp");
  });
});
