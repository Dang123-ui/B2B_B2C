// Schema CMS-Ready 16/16 Section cho trang Landing B2B (FOOD2BIZ v17 Feedback 8.12).
// - Mỗi section là 1 block độc lập có: `id` (ổn định), `type` (1 trong 16 loại), `schemaVersion`,
//   `enabled`, `order` và `content` được validate chặt bằng Zod.
// - CMS chỉ lưu ID tham chiếu tới dữ liệu chuẩn (productIds, brandNames, categorySlugs,
//   ecatalogueSlugs, articleSlugs); không sao chép dữ liệu SKU hay giá vào CMS.
// - Tuân thủ tuyệt đối ADR-02 (ẩn 100% giá công khai, không chiết khấu, không giỏ/thanh toán),
//   Q4 (chặn ảnh siêu thị bên thứ ba & deal-poster.webp) và chặn raw HTML/JS từ CMS.
import { z } from "zod";
import { safeHrefSchema, safeImageUrlSchema } from "./site-settings-schema";

export const LandingSectionTypeSchema = z.enum([
  "bn17", // 1. Hero carousel (đủ 6 slide gốc)
  "us20", // 2. USP / Cam kết dịch vụ
  "pp20s", // 3. Chọn mô hình kinh doanh (accordion 5 ảnh)
  "dl20", // 4. Sản phẩm nổi bật (tham chiếu productIds, 0 giá)
  "br20", // 5. Thương hiệu nổi bật (tham chiếu brandNames + thứ tự)
  "c19", // 6. Cam kết theo persona
  "m19", // 7. Sản phẩm chủ lực theo persona (tham chiếu productIds/categories, 0 giá)
  "b19", // 8. Trợ lý Bizzy hỏi nhanh một chạm theo persona
  "for16", // 9. Đề xuất cá nhân hóa theo persona (public persona không cấp quyền dashboard)
  "ch10", // 10. Tư vấn AI vs Chuyên gia Sales (liên hệ từ API companies)
  "n19", // 11. Bản tin thị trường / Góc Ẩm Thực (ghim bài bằng slug)
  "k19s", // 12. 13 ngành hàng nhập khẩu (tham chiếu categorySlugs)
  "e19", // 13. 4 eCatalogue theo mô hình (tham chiếu ecatalogueSlugs)
  "cta12", // 14. Form đăng ký tư vấn & liên hệ trực tiếp
  "pa18", // 15. Chương trình hợp tác (Chuyên gia khu vực / Đại lý NPP / Nhà máy)
  "f19", // 16. FAQ CRUD (câu hỏi, câu trả lời, thứ tự)
]);

export type LandingSectionType = z.infer<typeof LandingSectionTypeSchema>;

const HeroStatSchema = z.object({
  key: z.enum(["products", "brands", "origins", "vat"]),
  fallbackValue: z.number().int().nonnegative(),
  suffix: z.string().default(""),
  label: z.string().min(1),
});

const HeroChatLineSchema = z.object({
  sender: z.enum(["me", "agent"]),
  text: z.string().min(1),
});

const HeroPillarSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().min(1),
});

export const HeroSlideSchema = z.object({
  id: z.string().min(1),
  tabLabel: z.string().min(1),
  order: z.number().int().nonnegative().default(0),
  enabled: z.boolean().default(true),
  durationMs: z.number().int().min(3000).max(20000).default(7000),
  eyebrow: z.string().min(1),
  titlePrefix: z.string().min(1),
  titleAccent: z.string().min(1),
  titleSuffix: z.string().default("."),
  description: z.string().min(1),
  desktopImageUrl: safeImageUrlSchema,
  mobileImageUrl: safeImageUrlSchema,
  imageAlt: z.string().default(""),
  primaryCta: z.object({ label: z.string().min(1), href: safeHrefSchema }),
  secondaryCta: z.object({ label: z.string().min(1), href: safeHrefSchema }),
  visualKind: z.enum(["stats", "bizzy_chat", "pillars", "campaign", "artwork"]),
  campaignBadge: z.string().optional(),
  campaignHighlights: z.array(z.string()).optional(),
  stats: z.array(HeroStatSchema).optional(),
  chatLines: z.array(HeroChatLineSchema).optional(),
  pillars: z.array(HeroPillarSchema).optional(),
});

export const ServicePillarSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative().default(0),
  enabled: z.boolean().default(true),
  icon: z.enum(["vat", "check", "catalog", "importers", "support"]),
  title: z.string().min(1),
  subtitle: z.string().min(1),
});

export const PersonaCommitmentItemSchema = z.object({
  number: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  statusLabel: z.string().min(1),
  statusTone: z.enum(["active", "request"]).default("active"),
  actionLabel: z.string().optional(),
  actionHref: safeHrefSchema.optional(),
});

export const PersonaProfileSchema = z.object({
  code: z.string().min(1),
  number: z.string().min(1),
  label: z.string().min(1),
  shortLabel: z.string().min(1),
  href: safeHrefSchema,
  imageUrl: safeImageUrlSchema,
  commitmentImageUrl: safeImageUrlSchema.optional(),
  imageAlt: z.string().min(1),
  commitmentEyebrow: z.string().min(1),
  commitmentHeadline: z.string().min(1),
  commitments: z.array(PersonaCommitmentItemSchema).min(1),
  proofNote: z.string().min(1),
  skuEyebrow: z.string().min(1),
  skuHeadlinePrefix: z.string().min(1),
  skuHeadlineAccent: z.string().min(1),
  skuNote: z.string().min(1),
  /** Tham chiếu ID sản phẩm ưu tiên từ CMS (không lưu bản sao SKU) */
  featuredProductIds: z.array(z.string()).default([]),
  /** Hoặc lọc động theo category slug chuẩn từ API */
  preferredCategories: z.array(z.string()).default([]),
  quickPrompts: z.array(z.string().min(1)).min(1),
  /** Nội dung đề xuất cá nhân hóa cho block `for16` */
  for16: z.object({
    headline: z.string().min(1),
    description: z.string().min(1),
    primaryCtaLabel: z.string().min(1),
    primaryCtaHref: safeHrefSchema,
    secondaryCtaLabel: z.string().min(1),
    secondaryCtaHref: safeHrefSchema,
  }),
});

export const PartnerTrackSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative().default(0),
  enabled: z.boolean().default(true),
  number: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  ctaLabel: z.string().min(1),
  href: safeHrefSchema,
  imageUrl: safeImageUrlSchema,
  commitmentImageUrl: safeImageUrlSchema.optional(),
  imageAlt: z.string().min(1),
});

export const FaqItemSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative().default(0),
  enabled: z.boolean().default(true),
  question: z.string().min(1),
  answer: z.string().min(1),
});

const BaseBlockFields = {
  id: z.string().min(1),
  schemaVersion: z.string().default("1.0"),
  enabled: z.boolean().default(true),
  order: z.number().int().nonnegative(),
};

export const Bn17BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("bn17"),
  content: z.object({
    ariaLabel: z.string().default("Giới thiệu FUDII B2B"),
    slides: z.array(HeroSlideSchema).min(1),
  }),
});

export const Us20BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("us20"),
  content: z.object({
    ariaLabel: z.string().default("Cam kết dịch vụ"),
    items: z.array(ServicePillarSchema).min(1),
  }),
});

export const Pp20sBlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("pp20s"),
  content: z.object({
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    subtitle: z.string().min(1),
    ctaLabel: z.string().min(1),
    personaCodes: z.array(z.string().min(1)).default([]),
  }),
});

export const Dl20BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("dl20"),
  content: z.object({
    title: z.string().min(1),
    badge: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    spotlightEyebrow: z.string().min(1),
    spotlightTitle: z.string().min(1),
    spotlightSubtitle: z.string().min(1),
    spotlightCta: z.string().min(1),
    spotlightImageUrl: safeImageUrlSchema.optional(),
    /** Tham chiếu product ID / slug từ CMS (dữ liệu chuẩn lấy từ API thật, 0 giá công khai) */
    productIds: z.array(z.string()).default([]),
    maxItems: z.number().int().min(1).max(24).default(10),
  }),
});

export const Br20BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("br20"),
  content: z.object({
    title: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    /** Thứ tự ưu tiên tên/mã thương hiệu từ CMS (lấy dữ liệu thật từ API /brands) */
    brandNames: z.array(z.string()).default([]),
    maxItems: z.number().int().min(1).max(30).default(16),
  }),
});

export const C19BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("c19"),
  content: z.object({
    tabPrefix: z.string().default("Cam kết cho:"),
    primaryCtaLabel: z.string().default("Đăng ký tư vấn danh mục"),
    primaryCtaHref: safeHrefSchema.default("#dat-hang"),
  }),
});

export const M19BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("m19"),
  content: z.object({
    viewAllLabel: z.string().default("Xem toàn bộ danh mục"),
    viewAllHref: safeHrefSchema.default("/san-pham"),
    maxItemsPerPersona: z.number().int().min(1).max(16).default(8),
  }),
});

export const B19BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("b19"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    subtitle: z.string().min(1),
    moreLinkLabel: z.string().min(1),
    moreLinkHref: safeHrefSchema,
  }),
});

export const For16BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("for16"),
  content: z.object({
    eyebrowPrefix: z.string().default("Đề xuất riêng cho"),
    /** Ghi rõ phạm vi công khai: chọn persona chỉ cá nhân hóa nội dung đọc, không cấp quyền dashboard */
    publicScopeNote: z
      .string()
      .default(
        "Gợi ý nội dung theo mô hình đang chọn · quyền tài khoản do hệ thống xác thực quyết định.",
      ),
  }),
});

export const Ch10BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("ch10"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    aiCard: z.object({
      badge: z.string().min(1),
      title: z.string().min(1),
      description: z.string().min(1),
      sampleBubbles: z.array(z.object({ kind: z.enum(["me", "ai", "plan"]), text: z.string() })),
      ctaLabel: z.string().min(1),
      ctaHref: safeHrefSchema.default("#bizzy-nhanh"),
    }),
    humanCard: z.object({
      badge: z.string().min(1),
      title: z.string().min(1),
      description: z.string().min(1),
      regions: z.array(
        z.object({
          name: z.string(),
          ratio: z.number().min(0.1).max(1),
          detail: z.string(),
        }),
      ),
      ctaLabel: z.string().min(1),
      ctaHref: safeHrefSchema,
    }),
  }),
});

export const N19BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("n19"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    subtitle: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    /** Tham chiếu slug bài nổi bật & bài ghim từ CMS (dữ liệu chuẩn từ API /content/articles) */
    featuredArticleSlug: z.string().optional(),
    pinnedArticleSlugs: z.array(z.string()).default([]),
    maxSecondaryItems: z.number().int().min(1).max(6).default(3),
  }),
});

export const K19sBlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("k19s"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    /** Tham chiếu category slug nổi bật & danh sách slug ưu tiên */
    heroCategorySlug: z.string().optional(),
    categorySlugs: z.array(z.string()).default([]),
    categoryImageOverrides: z.record(z.string(), safeImageUrlSchema).default({}),
  }),
});

export const E19BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("e19"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    subtitle: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    /** Tham chiếu slug eCatalogue từ API + ảnh bìa tùy chọn */
    ecatalogueSlugs: z.array(z.string()).default([]),
    coverOverrides: z.record(z.string(), safeImageUrlSchema).default({}),
  }),
});

export const Cta12BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("cta12"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    subtitle: z.string().min(1),
    nameLabel: z.string().default("Họ và tên"),
    emailLabel: z.string().default("Email công việc (không bắt buộc)"),
    phoneLabel: z.string().default("Số điện thoại & mô hình kinh doanh"),
    submitLabel: z.string().min(1),
    pdpConsentText: z.string().min(1),
    marketingConsentText: z.string().min(1),
    successTitle: z.string().default("Đã ghi nhận thông tin nháp trên phiên làm việc của bạn."),
    successDetail: z
      .string()
      .default(
        "Cổng tiếp nhận tự động CRM sẽ kích hoạt ở bản W2; để được phản hồi ngay, vui lòng gọi hoặc nhắn Zalo trực tiếp cho Phát Kiến Gia hoặc Đồng Thắng.",
      ),
  }),
});

export const Pa18BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("pa18"),
  content: z.object({
    title: z.string().min(1),
    subtitle: z.string().min(1),
    tracks: z.array(PartnerTrackSchema).min(1),
  }),
});

export const F19BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("f19"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    titleSuffix: z.string().min(1),
    subtitle: z.string().min(1),
    policyLinkLabel: z.string().min(1),
    policyLinkHref: safeHrefSchema,
    items: z.array(FaqItemSchema).min(1),
  }),
});

export const LandingSectionBlockSchema = z.discriminatedUnion("type", [
  Bn17BlockSchema,
  Us20BlockSchema,
  Pp20sBlockSchema,
  Dl20BlockSchema,
  Br20BlockSchema,
  C19BlockSchema,
  M19BlockSchema,
  B19BlockSchema,
  For16BlockSchema,
  Ch10BlockSchema,
  N19BlockSchema,
  K19sBlockSchema,
  E19BlockSchema,
  Cta12BlockSchema,
  Pa18BlockSchema,
  F19BlockSchema,
]);

export type LandingSectionBlock = z.infer<typeof LandingSectionBlockSchema>;
export type HeroSlideConfig = z.infer<typeof HeroSlideSchema>;
export type PersonaProfile = z.infer<typeof PersonaProfileSchema>;

export const LandingPageConfigSchema = z.object({
  schemaVersion: z.string().default("v17-cms-2.0"),
  pageSlug: z.string().default("home"),
  updatedAt: z.string().optional(),
  defaultPersonaCode: z.string().default("sieu-thi-mini"),
  personas: z.array(PersonaProfileSchema).min(1),
  sections: z.array(LandingSectionBlockSchema).min(1),
});

export type LandingPageConfig = z.infer<typeof LandingPageConfigSchema>;

/** Cấu hình chuẩn đủ 16/16 section & 6/6 slide Hero của FOOD2BIZ v17 (0 giá công khai, 0 ảnh cấm Q4). */
export const DEFAULT_LANDING_CONFIG: LandingPageConfig = {
  schemaVersion: "v17-cms-2.0",
  pageSlug: "home",
  defaultPersonaCode: "sieu-thi-mini",
  personas: [
    {
      code: "sieu-thi-mini",
      number: "01",
      label: "Mini Mart",
      shortLabel: "Mini Mart",
      href: "/giai-phap/sieu-thi-mini",
      imageUrl: "/images/v17/per-sieu-thi-mini.webp",
      commitmentImageUrl:
        "https://images.unsplash.com/photo-1765100213678-5cb8dfb91e41?w=1200&q=75&auto=format&fit=crop",
      imageAlt: "Mini Mart",
      commitmentEyebrow: "3 cam kết cho mini mart",
      commitmentHeadline:
        "Kệ trưng bày gọn: mã nào cũng cần quay vòng ổn định và có đủ dữ liệu chuẩn để lên POS.",
      commitments: [
        {
          number: "01",
          title: "Chuẩn mã vạch EAN/UPC & thông tin quy cách",
          description:
            "Mỗi SKU đều có mã vạch quốc tế, trọng lượng tịnh, quy cách thùng và xuất xứ minh bạch để nhập nhanh lên hệ thống POS.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "02",
          title: "Bộ mã thiết yếu dễ phối kệ theo nhóm hàng",
          description:
            "Cơ cấu sẵn các nhóm đồ hộp, pasta, dầu ô liu, nước ép và bơ mứt phù hợp tệp khách gia đình đô thị.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "03",
          title: "Hồ sơ công bố & hóa đơn VAT điện tử sẵn sàng kiểm tra",
          description:
            "Tách bạch chứng từ theo từng pháp nhân nhập khẩu để bộ phận kế toán đối chiếu thuận tiện.",
          statusLabel: "Hỗ trợ qua chuyên viên",
          statusTone: "request",
          actionLabel: "Xem eCatalogue Mini Mart",
          actionHref: "/ecatalogue",
        },
      ],
      proofNote:
        "Danh mục gợi ý được tổng hợp từ dữ liệu nhóm hàng nhập khẩu chính ngạch tại FUDII.",
      skuEyebrow: "eCatalogue Mini Mart",
      skuHeadlinePrefix: "Mã chủ lực cho",
      skuHeadlineAccent: "mini mart",
      skuNote:
        "Các mã nhập khẩu đóng gói tiện lợi, dễ trưng bày theo nhóm kệ siêu thị mini. Liên hệ chuyên viên để nhận chính sách thương mại riêng theo đối tác.",
      featuredProductIds: [],
      preferredCategories: ["thit", "nuocep", "spread", "pasta"],
      quickPrompts: [
        "Gợi ý nhóm mã nhập khẩu thiết yếu cho mini mart 80 m²",
        "So sánh quy cách đóng gói nhóm thịt hộp & đồ hộp",
        "Cần chuẩn bị hồ sơ chứng từ gì khi đưa hàng nhập khẩu lên kệ?",
      ],
      for16: {
        headline: "Danh mục chọn lọc theo mét kệ & nhóm hàng Mini Mart",
        description:
          "Tổng hợp các mã quay vòng ổn định, đủ mã vạch EAN/UPC và hóa đơn VAT điện tử để đưa ngay vào kế hoạch trưng bày của cửa hàng.",
        primaryCtaLabel: "Xem giải pháp Mini Mart",
        primaryCtaHref: "/giai-phap/sieu-thi-mini",
        secondaryCtaLabel: "Nhận tư vấn chính sách riêng",
        secondaryCtaHref: "#dat-hang",
      },
    },
    {
      code: "tap-hoa",
      number: "02",
      label: "Tạp hóa",
      shortLabel: "Tạp hóa",
      href: "/giai-phap/tap-hoa",
      imageUrl:
        "https://images.unsplash.com/photo-1790523895653-532b2b797174?w=1100&q=75&auto=format&fit=crop",
      commitmentImageUrl:
        "https://images.unsplash.com/photo-1790523895653-532b2b797174?w=1200&q=75&auto=format&fit=crop",
      imageAlt: "Tạp hóa",
      commitmentEyebrow: "3 cam kết cho tạp hóa",
      commitmentHeadline:
        "Vốn gọn, ưu tiên hàng dễ bán quanh năm và đầy đủ hóa đơn đầu vào để kê khai.",
      commitments: [
        {
          number: "01",
          title: "Hóa đơn VAT điện tử cho mọi đơn hàng",
          description:
            "Phù hợp quy định kê khai hóa đơn đầu vào cho hộ kinh doanh — chứng từ rõ ràng theo từng công ty cung cấp.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "02",
          title: "Danh mục quen thuộc, hạn sử dụng dài",
          description:
            "Tập trung các dòng sản phẩm đồ hộp, mì Ý, nước ép, bơ đậu phộng dễ bảo quản ở nhiệt độ thường.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "03",
          title: "Tư vấn cơ cấu nhập thử linh hoạt qua chuyên viên khu vực",
          description:
            "Chuyên viên phụ trách tuyến hỗ trợ trao đổi quy cách phù hợp diện tích cửa hàng.",
          statusLabel: "Chuyên viên xác nhận",
          statusTone: "request",
          actionLabel: "Để lại thông tin tư vấn",
          actionHref: "#dat-hang",
        },
      ],
      proofNote:
        "Tra cứu trực tiếp quy cách thùng, xuất xứ và đơn vị phân phối ngay trên từng trang sản phẩm.",
      skuEyebrow: "eCatalogue Tạp hóa",
      skuHeadlinePrefix: "Mã chủ lực cho",
      skuHeadlineAccent: "tạp hóa",
      skuNote:
        "Những mã dễ bán quanh năm, bảo quản thuận tiện cho cửa hàng tạp hóa. Chính sách thương mại trao đổi trực tiếp theo từng đối tác.",
      featuredProductIds: [],
      preferredCategories: ["thit", "haisan", "pasta", "xot"],
      quickPrompts: [
        "Gợi ý bộ mã đồ hộp dễ bán cho cửa hàng tạp hóa khu dân cư",
        "Quy định hóa đơn VAT đầu vào cho hộ kinh doanh từ 2026",
        "Nhóm sản phẩm nào bảo quản nhiệt độ thường, hạn sử dụng dài?",
      ],
      for16: {
        headline: "Bộ mã nhập thử gọn vốn cho cửa hàng tạp hóa",
        description:
          "Ưu tiên các dòng đồ hộp, mì Ý và xốt quen thuộc, hạn sử dụng dài, có đủ hóa đơn VAT điện tử để chủ tiệm yên tâm kê khai.",
        primaryCtaLabel: "Xem giải pháp Tạp hóa",
        primaryCtaHref: "/giai-phap/tap-hoa",
        secondaryCtaLabel: "Nhận tư vấn theo khu vực",
        secondaryCtaHref: "#dat-hang",
      },
    },
    {
      code: "nhap-khau",
      number: "03",
      label: "Cửa hàng nhập khẩu",
      shortLabel: "Cửa hàng nhập khẩu",
      href: "/giai-phap/nhap-khau",
      imageUrl: "/images/v17/per-nhap-khau.webp",
      commitmentImageUrl:
        "https://images.unsplash.com/photo-1793268840027-0688873c2af0?w=1200&q=75&auto=format&fit=crop",
      imageAlt: "Cửa hàng nhập khẩu",
      commitmentEyebrow: "3 cam kết cho cửa hàng nhập khẩu",
      commitmentHeadline:
        "Cần nguồn hàng Âu – Mỹ chọn lọc, khác biệt và đầy đủ hồ sơ khi cơ quan quản lý kiểm tra.",
      commitments: [
        {
          number: "01",
          title: "Thương hiệu Âu – Mỹ có nhận diện cao",
          description:
            "Monini, Tulip, SPAM, Jif, Dr. Oetker, Campbell's, Hellmann's… nhập khẩu chính ngạch với tem phụ tiếng Việt đầy đủ.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "02",
          title: "Đầy đủ hồ sơ tự công bố & truy xuất nguồn gốc",
          description:
            "Minh bạch xuất xứ từng quốc gia và đơn vị nhập khẩu trực tiếp (Phát Kiến Gia / Đồng Thắng).",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "03",
          title: "Hỗ trợ chọn bộ mã quà biếu & mùa vụ cao điểm",
          description:
            "Chuyên viên gợi ý phối nhóm sản phẩm dầu ô liu, mứt, đồ hộp cao cấp cho mùa lễ Tết.",
          statusLabel: "Đăng ký tư vấn mùa vụ",
          statusTone: "request",
          actionLabel: "Xem eCatalogue Nhập khẩu",
          actionHref: "/ecatalogue",
        },
      ],
      proofNote: "Đáp ứng tiêu chuẩn hồ sơ và bao bì của chuỗi cửa hàng thực phẩm nhập khẩu.",
      skuEyebrow: "eCatalogue Nhập khẩu",
      skuHeadlinePrefix: "Mã chủ lực cho",
      skuHeadlineAccent: "cửa hàng nhập khẩu",
      skuNote: "Các dòng hàng Âu – Mỹ đặc trưng, phù hợp kệ thực phẩm cao cấp và set quà biếu.",
      featuredProductIds: [],
      preferredCategories: ["dau", "spread", "pizza", "xotmy"],
      quickPrompts: [
        "Gợi ý nhóm hàng Âu – Mỹ phù hợp phối set quà biếu cao cấp",
        "Những thương hiệu dầu ô liu & bơ mứt nào đang có sẵn hồ sơ công bố?",
        "Xem danh mục eCatalogue Global Selection dành cho cửa hàng nhập khẩu",
      ],
      for16: {
        headline: "Danh mục Âu – Mỹ chọn lọc & đủ hồ sơ công bố",
        description:
          "Tập trung thương hiệu nhập khẩu có độ nhận diện cao, phù hợp định vị kệ chuyên biệt và giỏ quà mùa lễ Tết.",
        primaryCtaLabel: "Xem giải pháp Cửa hàng nhập khẩu",
        primaryCtaHref: "/giai-phap/nhap-khau",
        secondaryCtaLabel: "Xem eCatalogue Global Selection",
        secondaryCtaHref: "/ecatalogue",
      },
    },
    {
      code: "me-be",
      number: "04",
      label: "Shop Mẹ & Bé",
      shortLabel: "Shop Mẹ & Bé",
      href: "/giai-phap/me-be",
      imageUrl: "/images/v17/per-me-be.webp",
      commitmentImageUrl:
        "https://images.unsplash.com/photo-1753354868403-bb9e04e74668?w=1200&q=75&auto=format&fit=crop",
      imageAlt: "Shop Mẹ & Bé",
      commitmentEyebrow: "3 cam kết cho shop mẹ & bé",
      commitmentHeadline:
        "Khách hàng soi kỹ từng dòng thành phần — shop cần nguồn gốc rõ ràng và thông tin minh bạch.",
      commitments: [
        {
          number: "01",
          title: "Nguồn gốc minh bạch từ châu Âu, Mỹ & Thái Lan",
          description:
            "Tập trung dầu ô liu nguyên chất, nước ép trái cây, mì Ý, bơ đậu phộng phục vụ bữa ăn gia đình.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "02",
          title: "Thông tin quy cách & tem nhãn phụ tiếng Việt chuẩn",
          description:
            "Giúp nhân viên tư vấn dễ giải thích thành phần, cách dùng và bảo quản cho phụ huynh.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "03",
          title: "Kho công thức món gia đình & Góc Ẩm Thực đi kèm",
          description:
            "Gợi ý cách chế biến món ăn dặm, bữa sáng nhanh từ các sản phẩm có mặt trên kệ.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
          actionLabel: "Xem Góc Ẩm Thực",
          actionHref: "/goc-am-thuc",
        },
      ],
      proofNote: "Tối ưu cho cửa hàng Sữa – Tã và thực phẩm gia đình có trẻ nhỏ.",
      skuEyebrow: "eCatalogue Mẹ & Bé",
      skuHeadlinePrefix: "Mã chủ lực cho",
      skuHeadlineAccent: "shop mẹ & bé",
      skuNote: "Nhóm dầu ô liu, nước ép, mì Ý và thực phẩm gia đình nguồn gốc rõ ràng.",
      featuredProductIds: [],
      preferredCategories: ["dau", "nuocep", "pasta", "spread"],
      quickPrompts: [
        "Lọc các mã dầu ô liu & nước ép phù hợp gia đình có trẻ nhỏ",
        "Các dòng mì Ý và xốt dễ chế biến bữa sáng cho bé",
        "Cách tra cứu xuất xứ và chứng từ sản phẩm trên FUDII",
      ],
      for16: {
        headline: "Thực phẩm gia đình có hồ sơ & xuất xứ rõ ràng",
        description:
          "Nước ép, dầu ô liu, mì Ý và bơ đậu phộng nhập khẩu chính ngạch — kèm thông tin tem phụ và công thức chế biến bữa ăn cho gia đình.",
        primaryCtaLabel: "Xem giải pháp Mẹ & Bé",
        primaryCtaHref: "/giai-phap/me-be",
        secondaryCtaLabel: "Khám phá Góc Ẩm Thực",
        secondaryCtaHref: "/goc-am-thuc",
      },
    },
    {
      code: "nha-hang",
      number: "05",
      label: "Nhà hàng · Café",
      shortLabel: "Nhà hàng · Café",
      href: "/giai-phap/nha-hang",
      imageUrl: "/images/v17/per-nha-hang.webp",
      commitmentImageUrl:
        "https://images.unsplash.com/photo-1622021142947-da7dedc7c39a?w=1200&q=75&auto=format&fit=crop",
      imageAlt: "Nhà hàng · Café",
      commitmentEyebrow: "3 cam kết cho nhà hàng · café · bếp ăn",
      commitmentHeadline:
        "Bếp cần quy cách phù hợp vận hành, chất lượng đồng nhất giữa các lô và định lượng rõ từng món.",
      commitments: [
        {
          number: "01",
          title: "Đa dạng quy cách cho bếp nóng & quầy bar",
          description:
            "Nước cốt dừa, mayonnaise, xốt mì Ý, trái cây ngâm topping, dầu ô liu và nguyên liệu pha chế đồng nhất chất lượng.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
        },
        {
          number: "02",
          title: "Công thức chuẩn định lượng & tính food-cost tự nhập",
          description:
            "Thư viện công thức định lượng rõ từng gram/ml giúp chủ quán tự nhập chi phí thực tế để tính chi phí phần ăn.",
          statusLabel: "Đang áp dụng",
          statusTone: "active",
          actionLabel: "Mở kho Công thức",
          actionHref: "/cong-thuc",
        },
        {
          number: "03",
          title: "Chuyên viên HORECA đồng hành theo khu vực",
          description:
            "Tư vấn kế hoạch cung ứng định kỳ theo tuần và đối chiếu chứng từ hóa đơn đầu vào.",
          statusLabel: "Chuyên viên xác nhận",
          statusTone: "request",
          actionLabel: "Đăng ký tư vấn HORECA",
          actionHref: "#dat-hang",
        },
      ],
      proofNote: "Áp dụng cho Nhà hàng, Quán café, Khách sạn & Bếp ăn công nghiệp.",
      skuEyebrow: "Giải pháp HORECA",
      skuHeadlinePrefix: "Mã chủ lực cho",
      skuHeadlineAccent: "nhà hàng · café",
      skuNote:
        "Nguyên liệu nấu bếp và pha chế nhập khẩu, kết hợp kho công thức định lượng trên FUDII.",
      featuredProductIds: [],
      preferredCategories: ["cotdua", "xot", "traicay", "phache"],
      quickPrompts: [
        "Tìm công thức định lượng trà trái cây & món bếp Á – Âu",
        "Nhóm nguyên liệu nước cốt dừa, xốt chấm và topping cho quán café",
        "Cách dùng công cụ tự nhập định lượng food-cost theo từng món",
      ],
      for16: {
        headline: "Công thức chuẩn định lượng & nguyên liệu cho bếp HORECA",
        description:
          "Tra cứu nguyên liệu quy cách lớn và mở ngay thư viện công thức định lượng để tự nhập chi phí thực tế của quán.",
        primaryCtaLabel: "Mở kho Công thức định lượng",
        primaryCtaHref: "/cong-thuc",
        secondaryCtaLabel: "Xem giải pháp Nhà hàng · Café",
        secondaryCtaHref: "/giai-phap/nha-hang",
      },
    },
  ],
  sections: [
    // 1. bn17 — Hero Carousel (đủ 6/6 slide gốc từ FOOD2BIZ v17)
    {
      id: "hero-carousel",
      type: "bn17",
      schemaVersion: "1.0",
      enabled: true,
      order: 0,
      content: {
        ariaLabel: "Giới thiệu FUDII B2B",
        slides: [
          {
            id: "slide-1-nguon-hang",
            tabLabel: "Nguồn hàng chính ngạch",
            order: 0,
            enabled: true,
            durationMs: 7000,
            eyebrow: "Nguồn hàng nhập khẩu chính ngạch",
            titlePrefix: "Chọn đúng hàng, đúng quy cách",
            titleAccent: "cho mô hình của bạn",
            titleSuffix: ".",
            description:
              "Hàng Mỹ, Âu, Thái, Hàn — nhập khẩu chính ngạch, giao tận nơi, đồng kiểm khi nhận và đầy đủ hóa đơn VAT điện tử.",
            desktopImageUrl:
              "https://images.unsplash.com/photo-1791359677724-c18b1f76feb0?w=1800&q=75&auto=format&fit=crop",
            mobileImageUrl:
              "https://images.unsplash.com/photo-1791359677724-c18b1f76feb0?w=900&q=72&auto=format&fit=crop",
            imageAlt: "Lối đi siêu thị thực phẩm nhập khẩu",
            primaryCta: { label: "Chọn mô hình của bạn", href: "#ban-la-ai" },
            secondaryCta: { label: "Xem danh mục sản phẩm", href: "/san-pham" },
            visualKind: "stats",
            stats: [
              { key: "products", fallbackValue: 130, suffix: "+", label: "mã hàng nhập khẩu" },
              { key: "brands", fallbackValue: 21, suffix: "", label: "thương hiệu quốc tế" },
              { key: "origins", fallbackValue: 8, suffix: "", label: "quốc gia xuất xứ" },
              { key: "vat", fallbackValue: 100, suffix: "%", label: "đơn có hóa đơn VAT điện tử" },
            ],
          },
          {
            id: "slide-2-giai-phap",
            tabLabel: "Giải pháp nhập hàng",
            order: 1,
            enabled: true,
            durationMs: 6000,
            eyebrow: "Giải pháp B2B toàn diện",
            titlePrefix: "FOOD2BIZ —",
            titleAccent: "Giải pháp nhập hàng toàn diện cho quán, cửa hàng, HORECA",
            titleSuffix: "",
            description:
              "Giải pháp nhập hàng toàn diện cho quán, cửa hàng, HORECA — một nơi đặt hàng, hai nhà nhập khẩu chính ngạch.",
            desktopImageUrl: "/images/v17/bn-food2biz.webp",
            mobileImageUrl: "/images/v17/bn-food2biz-m.webp",
            imageAlt: "FOOD2BIZ — Giải pháp nhập hàng toàn diện cho quán, cửa hàng, HORECA",
            primaryCta: { label: "Xem ngay", href: "/san-pham" },
            secondaryCta: { label: "Xem 4 eCatalogue", href: "/ecatalogue" },
            visualKind: "artwork",
          },
          {
            id: "slide-3-bizzy",
            tabLabel: "Trợ lý Bizzy",
            order: 2,
            enabled: true,
            durationMs: 11000,
            eyebrow: "Trợ lý Bizzy · Lộ trình AI Workspace",
            titlePrefix: "Kể nhu cầu — Bizzy",
            titleAccent: "gợi ý danh mục theo mô hình",
            titleSuffix: ".",
            description:
              "Mô tả mô hình cửa hàng hoặc thực đơn của bạn. Hệ thống phân loại mã hàng phù hợp, quy cách đóng gói và tài liệu hồ sơ công bố.",
            desktopImageUrl:
              "https://images.unsplash.com/photo-1705948354262-5a9d09badcb2?w=1800&q=75&auto=format&fit=crop",
            mobileImageUrl:
              "https://images.unsplash.com/photo-1705948354262-5a9d09badcb2?w=900&q=72&auto=format&fit=crop",
            imageAlt: "Trợ lý AI gợi ý danh mục thực phẩm B2B",
            primaryCta: { label: "Thử câu hỏi mẫu", href: "#bizzy-nhanh" },
            secondaryCta: { label: "Liên hệ chuyên viên", href: "#dat-hang" },
            visualKind: "bizzy_chat",
            chatLines: [
              {
                sender: "me",
                text: "Cửa hàng 20 m², cần nhóm đồ hộp dễ bán và đầy đủ hóa đơn VAT để kê khai",
              },
              {
                sender: "agent",
                text: "Đề xuất nhóm thịt hộp Tulip/SPAM, mì Ý Biondi và nước ép Malee — đủ tem phụ tiếng Việt & hóa đơn VAT điện tử theo từng nhà nhập khẩu.",
              },
              {
                sender: "me",
                text: "Kết nối chuyên viên khu vực để trao đổi quy cách & chính sách đối tác giúp mình",
              },
              {
                sender: "agent",
                text: "Đã chuyển danh sách mã tham khảo sang mục tư vấn để chuyên viên khu vực liên hệ trực tiếp.",
              },
            ],
          },
          {
            id: "slide-4-da-dang",
            tabLabel: "Nhập hàng đa dạng",
            order: 3,
            enabled: true,
            durationMs: 6000,
            eyebrow: "Một nền tảng · Hai nhà nhập khẩu",
            titlePrefix: "Nhập hàng đa dạng,",
            titleAccent: "kinh doanh linh hoạt",
            titleSuffix: "",
            description:
              "Một nơi đặt hàng, hai nhà nhập khẩu chính ngạch Phát Kiến Gia và Đồng Thắng.",
            desktopImageUrl: "/images/v17/bn-da-dang.webp",
            mobileImageUrl: "/images/v17/bn-da-dang-m.webp",
            imageAlt:
              "Nhập hàng đa dạng, kinh doanh linh hoạt — một nơi đặt hàng, hai nhà nhập khẩu chính ngạch",
            primaryCta: { label: "Xem ngay", href: "/san-pham" },
            secondaryCta: { label: "Xem 13 ngành hàng", href: "#giai-phap-san-pham" },
            visualKind: "artwork",
          },
          {
            id: "slide-5-phat-kien-gia",
            tabLabel: "Phát Kiến Gia",
            order: 4,
            enabled: true,
            durationMs: 6000,
            eyebrow: "Nhà nhập khẩu chính ngạch · PKG",
            titlePrefix: "Phát Kiến Gia —",
            titleAccent: "mang tinh hoa ẩm thực thế giới đến bàn ăn nhà bạn",
            titleSuffix: "",
            description:
              "Mang tinh hoa ẩm thực thế giới đến bàn ăn nhà bạn — đầy đủ chứng từ & hóa đơn VAT điện tử.",
            desktopImageUrl: "/images/v17/bn-pkg.webp",
            mobileImageUrl: "/images/v17/bn-pkg-m.webp",
            imageAlt: "Phát Kiến Gia — mang tinh hoa ẩm thực thế giới đến bàn ăn nhà bạn",
            primaryCta: { label: "Xem ngay", href: "/san-pham" },
            secondaryCta: { label: "Liên hệ Phát Kiến Gia", href: "/lien-he" },
            visualKind: "artwork",
          },
          {
            id: "slide-6-dong-thang",
            tabLabel: "Đồng Thắng",
            order: 5,
            enabled: true,
            durationMs: 6000,
            eyebrow: "Nhà nhập khẩu chính ngạch · ĐT",
            titlePrefix: "Đồng Thắng —",
            titleAccent: "giải pháp ẩm thực: ngon, tiện lợi, chất lượng, dinh dưỡng",
            titleSuffix: "",
            description:
              "Giải pháp ẩm thực: ngon, tiện lợi, chất lượng, dinh dưỡng cho cửa hàng và bếp chuyên nghiệp.",
            desktopImageUrl: "/images/v17/bn-dt.webp",
            mobileImageUrl: "/images/v17/bn-dt-m.webp",
            imageAlt: "Đồng Thắng — giải pháp ẩm thực: ngon, tiện lợi, chất lượng, dinh dưỡng",
            primaryCta: { label: "Xem ngay", href: "/san-pham" },
            secondaryCta: { label: "Liên hệ Đồng Thắng", href: "/lien-he" },
            visualKind: "artwork",
          },
        ],
      },
    },
    // 2. us20 — Cam kết dịch vụ
    {
      id: "usp-bar",
      type: "us20",
      schemaVersion: "1.0",
      enabled: true,
      order: 1,
      content: {
        ariaLabel: "Cam kết dịch vụ",
        items: [
          {
            id: "vat",
            order: 0,
            enabled: true,
            icon: "vat",
            title: "Hóa đơn VAT điện tử",
            subtitle: "Đầy đủ cho mọi đơn hàng",
          },
          {
            id: "dong-kiem",
            order: 1,
            enabled: true,
            icon: "check",
            title: "Đồng kiểm khi nhận",
            subtitle: "Kiểm hàng trước khi ký nhận",
          },
          {
            id: "chinh-ngach",
            order: 2,
            enabled: true,
            icon: "catalog",
            title: "130+ mã chính ngạch",
            subtitle: "21 thương hiệu · tem phụ tiếng Việt",
          },
          {
            id: "hai-cong-ty",
            order: 3,
            enabled: true,
            icon: "importers",
            title: "1 nền tảng · 2 nhà nhập khẩu",
            subtitle: "Phát Kiến Gia & Đồng Thắng",
          },
          {
            id: "ho-tro",
            order: 4,
            enabled: true,
            icon: "support",
            title: "Hỗ trợ tận tâm",
            subtitle: "Chuyên viên khu vực · Hotline & Zalo",
          },
        ],
      },
    },
    // 3. pp20s — Chọn mô hình kinh doanh
    {
      id: "persona-picker",
      type: "pp20s",
      schemaVersion: "1.0",
      enabled: true,
      order: 2,
      content: {
        titlePrefix: "Bạn kinh doanh",
        titleAccent: "mô hình nào?",
        subtitle:
          "Chọn mô hình kinh doanh để xem cam kết dịch vụ, danh mục mã chủ lực và gợi ý giải pháp phù hợp từng điểm bán.",
        ctaLabel: "Xem gợi ý",
        personaCodes: ["sieu-thi-mini", "tap-hoa", "nhap-khau", "me-be", "nha-hang"],
      },
    },
    // 4. dl20 — Sản phẩm nổi bật (0 giá công khai, 0 chiết khấu, 0 giỏ hàng)
    {
      id: "featured-products",
      type: "dl20",
      schemaVersion: "1.0",
      enabled: true,
      order: 3,
      content: {
        title: "Sản phẩm nhập khẩu tiêu biểu",
        badge: "Chính ngạch · Chính sách theo đối tác",
        viewAllLabel: "Xem tất cả",
        viewAllHref: "/san-pham",
        spotlightEyebrow: "DANH MỤC CHỌN LỌC",
        spotlightTitle: "130+ SKU",
        spotlightSubtitle:
          "Nguồn hàng Mỹ, Âu, Thái, Hàn minh bạch quy cách, xuất xứ và đơn vị nhập khẩu chính ngạch.",
        spotlightCta: "Khám phá toàn bộ",
        spotlightImageUrl: "/images/v17/banner-mix.webp",
        productIds: [],
        maxItems: 10,
      },
    },
    // 5. br20 — Thương hiệu nổi bật
    {
      id: "featured-brands",
      type: "br20",
      schemaVersion: "1.0",
      enabled: true,
      order: 4,
      content: {
        title: "Thương hiệu uy tín",
        viewAllLabel: "Xem tất cả",
        viewAllHref: "/san-pham",
        brandNames: [],
        maxItems: 16,
      },
    },
    // 6. c19 — Cam kết theo persona
    {
      id: "persona-commitments",
      type: "c19",
      schemaVersion: "1.0",
      enabled: true,
      order: 5,
      content: {
        tabPrefix: "Cam kết cho:",
        primaryCtaLabel: "Đăng ký tư vấn danh mục",
        primaryCtaHref: "#dat-hang",
      },
    },
    // 7. m19 — Sản phẩm chủ lực theo persona
    {
      id: "persona-hero-skus",
      type: "m19",
      schemaVersion: "1.0",
      enabled: true,
      order: 6,
      content: {
        viewAllLabel: "Xem toàn bộ danh mục",
        viewAllHref: "/san-pham",
        maxItemsPerPersona: 8,
      },
    },
    // 8. b19 — Trợ lý Bizzy theo persona
    {
      id: "bizzy-quick-ask",
      type: "b19",
      schemaVersion: "1.0",
      enabled: true,
      order: 7,
      content: {
        eyebrow: "Trợ lý Bizzy",
        titlePrefix: "Hỏi nhanh",
        titleAccent: "một chạm",
        subtitle:
          "Gợi ý câu hỏi tự động cập nhật theo mô hình bạn vừa chọn ở trên. Bấm một gợi ý để mở khung hướng dẫn nhanh hoặc gửi trực tiếp cho chuyên viên.",
        moreLinkLabel: "Xem tất cả giải pháp theo mô hình",
        moreLinkHref: "/giai-phap",
      },
    },
    // 9. for16 — Đề xuất cá nhân hóa theo persona
    {
      id: "persona-offer-banner",
      type: "for16",
      schemaVersion: "1.0",
      enabled: true,
      order: 8,
      content: {
        eyebrowPrefix: "Đề xuất riêng cho",
        publicScopeNote:
          "Gợi ý nội dung theo mô hình đang chọn · chính sách thương mại & quyền tài khoản do hệ thống xác thực quyết định.",
      },
    },
    // 10. ch10 — Tư vấn AI vs Chuyên gia Sales
    {
      id: "consult-split",
      type: "ch10",
      schemaVersion: "1.0",
      enabled: true,
      order: 9,
      content: {
        eyebrow: "Cần người tư vấn?",
        titlePrefix: "Trò chuyện với AI,",
        titleAccent: "hay gặp người thật?",
        aiCard: {
          badge: "Bản xem trước · Nâng cấp đầy đủ W3",
          title: "Tư vấn cùng Trợ lý Bizzy AI",
          description:
            "Chọn tình huống thực tế của cửa hàng hoặc bếp. Bizzy định hướng nhóm ngành hàng, công thức định lượng và chuyển tiếp yêu cầu tới đúng đội ngũ phụ trách.",
          sampleBubbles: [
            { kind: "me", text: "Quán café cần bổ sung nhóm trà trái cây & topping nhập khẩu" },
            {
              kind: "ai",
              text: "Bạn có thể xem nhóm Trái cây ngâm, Nước ép Malee và bộ công thức định lượng theo ly.",
            },
            { kind: "plan", text: "Đề xuất 6 mã nguyên liệu + công thức chuẩn định lượng" },
          ],
          ctaLabel: "Mở gợi ý nhanh cùng Bizzy",
          ctaHref: "#bizzy-nhanh",
        },
        humanCard: {
          badge: "Toàn quốc · 3 miền",
          title: "Gặp Chuyên gia Sales theo khu vực",
          description:
            "Kết nối trực tiếp đội ngũ Phát Kiến Gia và Đồng Thắng am hiểu tuyến bán hàng, quy cách đóng gói và chính sách riêng cho từng đối tác.",
          regions: [
            { name: "Miền Bắc", ratio: 0.82, detail: "Đội ngũ phụ trách tuyến miền Bắc" },
            { name: "Miền Trung", ratio: 0.68, detail: "Đội ngũ phụ trách tuyến miền Trung" },
            { name: "Miền Nam", ratio: 1.0, detail: "Trụ sở TP.HCM & các tỉnh phía Nam" },
          ],
          ctaLabel: "Để lại thông tin nhận liên hệ",
          ctaHref: "#dat-hang",
        },
      },
    },
    // 11. n19 — Bản tin thị trường / Góc Ẩm Thực
    {
      id: "market-news",
      type: "n19",
      schemaVersion: "1.0",
      enabled: true,
      order: 10,
      content: {
        eyebrow: "Bán món ngon, hiểu vận hành",
        titlePrefix: "Góc Ẩm Thực &",
        titleAccent: "kinh nghiệm chọn hàng nhập khẩu",
        subtitle:
          "Kiến thức bảo quản, kiểm soát định lượng food-cost và cách ứng dụng thực phẩm nhập khẩu cho quán và cửa hàng.",
        viewAllLabel: "Xem tất cả bài viết",
        viewAllHref: "/goc-am-thuc",
        pinnedArticleSlugs: [],
        maxSecondaryItems: 3,
      },
    },
    // 12. k19s — 13 Ngành hàng nhập khẩu
    {
      id: "category-bento",
      type: "k19s",
      schemaVersion: "1.0",
      enabled: true,
      order: 11,
      content: {
        eyebrow: "Ngành hàng",
        titlePrefix: "13 ngành hàng nhập khẩu,",
        titleAccent: "chọn sẵn cho từng mô hình.",
        viewAllLabel: "Xem toàn bộ danh mục",
        viewAllHref: "/san-pham",
        categorySlugs: [],
        categoryImageOverrides: {
          thit: "/images/v17/pt/5762385161237.webp",
          nuocep: "/images/v17/pt/8853333017717.webp",
          xot: "/images/v17/pt/8886467031311.webp",
          spread: "/images/v17/pt/051500255162.webp",
          haisan: "/images/v17/pt/8852021330039.webp",
          dau: "/images/v17/pt/8005510001334.webp",
          xotmy: "/images/v17/pt/9556191062378.webp",
          cotdua: "/images/v17/pt/016229001711.webp",
          pizza: "/images/v17/pt/4001724818908.webp",
          phache: "/images/v17/pt/8935133514808.webp",
          rau: "/images/v17/pt/8850015152803.webp",
          traicay: "/images/v17/pt/5201065013539.webp",
          pasta: "/images/v17/pt/9310155008433.webp",
        },
      },
    },
    // 13. e19 — 4 eCatalogue theo mô hình
    {
      id: "ecatalogue-showcase",
      type: "e19",
      schemaVersion: "1.0",
      enabled: true,
      order: 12,
      content: {
        eyebrow: "eCatalogue theo mô hình",
        titlePrefix: "Mở là có",
        titleAccent: "bộ sản phẩm chọn lọc.",
        subtitle:
          "Mỗi eCatalogue tổng hợp sẵn các mã tiêu biểu, quy cách đóng gói và nhóm trưng bày riêng cho từng loại hình điểm bán — dễ xem trên điện thoại và chia sẻ cho đội ngũ.",
        viewAllLabel: "Xem tất cả eCatalogue",
        viewAllHref: "/ecatalogue",
        ecatalogueSlugs: [],
        coverOverrides: {
          "global-selection": "/images/v17/cover-global-selection.webp",
          "ke-vang": "/images/v17/cover-ke-vang.webp",
          "hang-quen": "/images/v17/cover-hang-quen.webp",
          "nang-niu": "/images/v17/cover-nang-niu.webp",
        },
      },
    },
    // 14. cta12 — Form đăng ký tư vấn & liên hệ
    {
      id: "lead-consultation",
      type: "cta12",
      schemaVersion: "1.0",
      enabled: true,
      order: 13,
      content: {
        eyebrow: "Bắt đầu cùng FUDII",
        titlePrefix: "Để lại thông tin,",
        titleAccent: "chuyên viên liên hệ trong giờ làm việc.",
        subtitle: "Hoặc liên hệ trực tiếp hai nhà nhập khẩu chính ngạch:",
        nameLabel: "Họ và tên",
        emailLabel: "Email công việc (không bắt buộc)",
        phoneLabel: "Số điện thoại & mô hình kinh doanh",
        submitLabel: "Gửi yêu cầu tư vấn",
        pdpConsentText:
          "Tôi đồng ý cung cấp thông tin liên hệ để chuyên viên FUDII tư vấn danh mục sản phẩm và chính sách đối tác phù hợp mô hình kinh doanh (bắt buộc).",
        marketingConsentText:
          "Tôi muốn nhận thông tin sản phẩm nhập khẩu mới và tài liệu eCatalogue qua Zalo hoặc email (không bắt buộc).",
        successTitle: "Đã ghi nhận thông tin nháp trên phiên làm việc của bạn.",
        successDetail:
          "Cổng tiếp nhận tự động CRM sẽ kích hoạt ở bản W2; để được phản hồi ngay hôm nay, vui lòng gọi hoặc nhắn Zalo trực tiếp cho Phát Kiến Gia hoặc Đồng Thắng.",
      },
    },
    // 15. pa18 — Chương trình hợp tác
    {
      id: "partner-programs",
      type: "pa18",
      schemaVersion: "1.0",
      enabled: true,
      order: 14,
      content: {
        title: "Cùng phát triển thị trường",
        subtitle:
          "Bạn muốn đồng hành phân phối hoặc cung ứng cùng hệ sinh thái FUDII? Chọn hình thức hợp tác phù hợp.",
        tracks: [
          {
            id: "partner-area",
            order: 0,
            enabled: true,
            number: "01",
            title: "Chuyên gia Phát triển Khu vực",
            description:
              "Kết nối, tư vấn danh mục thực phẩm nhập khẩu chính ngạch và chăm sóc điểm bán tại địa bàn của bạn.",
            ctaLabel: "Liên hệ tìm hiểu vai trò",
            href: "/lien-he?chu-de=chuyen-gia-khu-vuc",
            imageUrl:
              "https://images.unsplash.com/photo-1753354868616-544973e405c9?w=900&q=75&auto=format&fit=crop",
            imageAlt: "Nhân sự tư vấn tại cửa hàng bán lẻ",
          },
          {
            id: "partner-dist",
            order: 1,
            enabled: true,
            number: "02",
            title: "Đại lý, NPP muốn cùng phân phối",
            description:
              "Trao đổi về địa bàn phụ trách, kênh bán hàng và năng lực phân phối khu vực.",
            ctaLabel: "Đăng ký hợp tác phân phối",
            href: "/giai-phap/dai-ly",
            imageUrl:
              "https://images.unsplash.com/photo-1620455800201-7f00aeef12ed?w=900&q=75&auto=format&fit=crop",
            imageAlt: "Hoạt động giao nhận phân phối thùng hàng",
          },
          {
            id: "partner-factory",
            order: 2,
            enabled: true,
            number: "03",
            title: "Nhà máy, nhãn hàng cung ứng",
            description:
              "Giới thiệu ngành hàng, năng lực cung ứng và tiêu chuẩn chứng từ để hợp tác phân phối B2B.",
            ctaLabel: "Đăng ký hợp tác cung ứng",
            href: "/lien-he?chu-de=nha-may",
            imageUrl:
              "https://images.unsplash.com/photo-1762330018258-2cf9b8f80618?w=900&q=75&auto=format&fit=crop",
            imageAlt: "Dây chuyền sản xuất và đóng gói thực phẩm",
          },
        ],
      },
    },
    // 16. f19 — FAQ CRUD
    {
      id: "faq-accordion",
      type: "f19",
      schemaVersion: "1.0",
      enabled: true,
      order: 15,
      content: {
        eyebrow: "Câu hỏi thường gặp",
        titlePrefix: "Một nền tảng,",
        titleAccent: "hai nhà nhập khẩu",
        titleSuffix: "— hoạt động thế nào?",
        subtitle:
          "Phát Kiến Gia và Đồng Thắng cùng vận hành danh mục thực phẩm nhập khẩu chính ngạch. Chứng từ và hóa đơn đi đúng về từng pháp nhân phân phối.",
        policyLinkLabel: "Xem thông tin liên hệ & hỗ trợ",
        policyLinkHref: "/lien-he",
        items: [
          {
            id: "faq-1",
            order: 0,
            enabled: true,
            question: "FUDII cung cấp sản phẩm của những đơn vị nhập khẩu nào?",
            answer:
              "Danh mục trên FUDII quy tụ sản phẩm nhập khẩu chính ngạch từ hai công ty: Công ty TNHH Phát Kiến Gia và Công ty TNHH TMDV Tiếp thị Đồng Thắng. Mỗi trang sản phẩm đều hiển thị rõ đơn vị nhập khẩu và quy cách đóng gói.",
          },
          {
            id: "faq-2",
            order: 1,
            enabled: true,
            question: "Hóa đơn VAT và chứng từ công bố sản phẩm được cung cấp ra sao?",
            answer:
              "Mỗi pháp nhân xuất hóa đơn VAT điện tử riêng tương ứng phần hàng đơn vị đó cung cấp, kèm thông tin hồ sơ tự công bố và tem phụ tiếng Việt theo quy định hiện hành.",
          },
          {
            id: "faq-3",
            order: 2,
            enabled: true,
            question:
              "Vì sao website không hiển thị giá công khai và làm sao nhận chính sách đối tác?",
            answer:
              "Vì đây là nền tảng B2B, mỗi mô hình kinh doanh, tuyến giao hàng và mức hợp tác có chính sách thương mại riêng. Bạn có thể gọi điện hoặc nhắn Zalo trực tiếp qua widget liên hệ, hoặc gửi thông tin tại mục tư vấn để chuyên viên trao đổi riêng.",
          },
          {
            id: "faq-4",
            order: 3,
            enabled: true,
            question:
              "Quán ăn, nhà hàng có thể tính chi phí nguyên liệu từng món trên website không?",
            answer:
              "Có. Trong mục Công thức chuẩn định lượng, bạn có thể tự nhập chi phí nguyên liệu thực tế của quán để hệ thống tính toán định lượng food-cost cho từng khẩu phần ngay trên trình duyệt.",
          },
        ],
      },
    },
  ],
};
