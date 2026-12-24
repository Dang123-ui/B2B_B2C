// Schema CMS-Ready 13/13 Section cho trang Landing B2B — tái tạo 100% FOOD2BIZ v39.
// - Mỗi section là 1 block độc lập (`id`, `type`, `schemaVersion`, `enabled`, `order`, `content`)
//   được validate chặt bằng Zod.
// - 11 Dashboard theo mô hình (`/tai-khoan`) CHỈ hiển thị sau khi người dùng đăng nhập/đăng ký
//   đúng loại hình của mình (không bày công khai trên trang chủ).
// - Dữ liệu chuẩn lấy từ API thật; kèm fallback đúng 100% nội dung gốc FOOD2BIZ v39 để không bị
//   mất bất kỳ section nào khi chưa bật backend local.
// - Tuân thủ ADR-02 (0 giá bán công khai, 0 giỏ hàng/thanh toán) và chặn raw HTML/JS từ CMS.
import { z } from "zod";
import { safeHrefSchema, safeImageUrlSchema } from "./site-settings-schema";

export const LandingSectionTypeSchema = z.enum([
  "h25", // 1. Hero toàn khung ảnh (Nguồn hàng phù hợp. Kinh doanh hiệu quả.)
  "pp27s", // 2. Accordion 3 tab chọn mô hình kinh doanh (13 mô hình)
  "dl27", // 3. Sản phẩm nhập nhiều tuần này (0 giá công khai / 0 giỏ hàng)
  "br20", // 4. Thương hiệu uy tín (21 thương hiệu)
  "cl37", // 5. Những điểm bán đang nhập hàng cùng FOOD2BIZ (dải logo 2 chiều)
  "k19s", // 6. 13 ngành hàng nhập khẩu (Bento grid)
  "e19", // 7. 4 eCatalogue theo mô hình (bìa 3D)
  "s21", // 8. Đồng hành cùng anh/chị (Hỏi BIZZI · Gặp chuyên viên · Tạo tài khoản)
  "pa26", // 9. Cùng phát triển thị trường (3 thẻ đối tác 4:5)
  "g21", // 10. Mở gian hàng trên FOOD2BIZ (4 bước nhà cung cấp)
  "n32", // 11. Bản tin thị trường (bố cục báo chí Lora + crimson)
  "f19", // 12. Câu hỏi thường gặp
  "cta12", // 13. Liên hệ & nhà cung cấp trực tiếp
]);

export type LandingSectionType = z.infer<typeof LandingSectionTypeSchema>;

const BaseBlockFields = {
  id: z.string().min(1),
  schemaVersion: z.string().default("2.1"),
  enabled: z.boolean().default(true),
  order: z.number().int().nonnegative(),
};

const HeroMetricSchema = z.object({
  key: z.enum(["products", "imported", "origins", "brands", "suppliers", "customers"]),
  mode: z.enum(["auto", "override"]).optional(),
  overrideValue: z.number().int().nonnegative().optional(),
  fallbackValue: z.number().int().nonnegative(),
  label: z.string().min(1),
});

export const H25BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("h25"),
  content: z.object({
    ariaLabel: z.string().default("Giới thiệu FOOD2BIZ"),
    imageUrl: safeImageUrlSchema,
    imageAlt: z.string().min(1),
    titleLine1: z.string().min(1),
    titleAccent: z.string().min(1),
    description: z.string().min(1),
    primaryCtaLabel: z.string().min(1),
    secondaryCtaLabel: z.string().min(1),
    secondaryCtaHref: safeHrefSchema,
    metrics: z.array(HeroMetricSchema).min(1),
  }),
});

export const ModelCardSchema = z.object({
  code: z.string().min(1),
  number: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  activeHeadline: z.string().min(1).optional(),
  activeBody: z.string().min(1).optional(),
  primaryCtaLabel: z.string().min(1).optional(),
  secondaryCtaLabel: z.string().min(1).optional(),
  secondaryCtaHref: safeHrefSchema.optional(),
  href: safeHrefSchema,
  imageUrl: safeImageUrlSchema,
  imageAlt: z.string().min(1),
  objectPosition: z.string().default("center center"),
});

export const ModelTabSchema = z.object({
  id: z.enum(["ban-le", "quan-bep", "doi-tac"]),
  label: z.string().min(1),
  items: z.array(ModelCardSchema).min(1),
});

export const Pp27sBlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("pp27s"),
  content: z.object({
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    subtitle: z.string().min(1),
    ctaLabel: z.string().min(1),
    tabs: z.array(ModelTabSchema).min(1),
  }),
});

export const FallbackDealItemSchema = z.object({
  code: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  brand: z.string().min(1),
  origin: z.string().min(1),
  pack: z.string().min(1),
  shelfLife: z.string().min(1),
  supplier: z.string().min(1),
  rankLabel: z.string().min(1),
  imageUrl: safeImageUrlSchema.optional(),
});

export const Dl27BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("dl27"),
  content: z.object({
    title: z.string().min(1),
    periodBadge: z.string().min(1),
    subtitle: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    cardBadge: z.string().min(1),
    policyBadgeLabel: z.string().min(1),
    policyActionLabel: z.string().min(1),
    ctaLabel: z.string().min(1),
    productIds: z.array(z.string()).default([]),
    maxItems: z.number().int().min(1).max(24).default(6),
    fallbackItems: z.array(FallbackDealItemSchema).default([]),
  }),
});

export const FallbackBrandItemSchema = z.object({
  name: z.string().min(1),
  count: z.number().int().nonnegative(),
  origin: z.string().min(1),
  imageUrl: safeImageUrlSchema,
});

export const Br20BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("br20"),
  content: z.object({
    title: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    brandNames: z.array(z.string()).default([]),
    brandImageOverrides: z.record(z.string(), safeImageUrlSchema).default({}),
    fallbackBrands: z.array(FallbackBrandItemSchema).default([]),
    maxItems: z.number().int().min(1).max(30).default(21),
  }),
});

export const ClientLogoSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1),
  imageUrl: safeImageUrlSchema,
  darkBg: z.boolean().default(false),
  enabled: z.boolean().optional(),
  order: z.number().int().nonnegative().optional(),
  rightsApproved: z.boolean().optional(),
});

export const Cl37StatSchema = z.object({
  key: z.enum(["customers", "chains", "products", "suppliers", "custom"]).optional(),
  mode: z.enum(["auto", "override"]).optional(),
  value: z.number().int().nonnegative(),
  label: z.string().min(1),
});

export const Cl37BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("cl37"),
  content: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1),
    stats: z.array(Cl37StatSchema).min(1),
    row1Label: z.string().min(1),
    row1Logos: z.array(ClientLogoSchema).min(1),
    row2Label: z.string().min(1),
    row2Logos: z.array(ClientLogoSchema).min(1),
    primaryCtaLabel: z.string().min(1),
    primaryCtaHref: safeHrefSchema,
  }),
});

export const FallbackCategoryItemSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  count: z.number().int().nonnegative(),
  brands: z.string().min(1),
  leadProduct: z.string().optional(),
  imageUrl: safeImageUrlSchema,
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
    showFeaturedHeroCard: z.boolean().optional(),
    heroCategorySlug: z.string().optional(),
    categorySlugs: z.array(z.string()).default([]),
    categoryImageOverrides: z.record(z.string(), safeImageUrlSchema).default({}),
    fallbackCategories: z.array(FallbackCategoryItemSchema).default([]),
  }),
});

export const FallbackEcatalogueItemSchema = z.object({
  slug: z.string().min(1),
  shortTitle: z.string().min(1),
  subtitle: z.string().min(1),
  coverUrl: safeImageUrlSchema,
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
    ecatalogueSlugs: z.array(z.string()).default([]),
    coverOverrides: z.record(z.string(), safeImageUrlSchema).default({}),
    fallbackEcatalogues: z.array(FallbackEcatalogueItemSchema).default([]),
  }),
});

export const S21CardSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["bizzi", "human", "account"]),
  title: z.string().min(1),
  description: z.string().min(1),
  ctaLabel: z.string().min(1),
  href: safeHrefSchema,
});

export const S21BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("s21"),
  content: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    cards: z.array(S21CardSchema).min(1),
    bizziQuickPrompts: z.array(z.string().min(1)).default([]),
  }),
});

export const Pa26CardSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative().default(0),
  enabled: z.boolean().default(true),
  title: z.string().min(1),
  ctaLabel: z.string().min(1),
  href: safeHrefSchema,
  imageUrl: safeImageUrlSchema,
  imageAlt: z.string().min(1),
});

export const Pa26BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("pa26"),
  content: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1),
    cards: z.array(Pa26CardSchema).min(1),
  }),
});

export const G21BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("g21"),
  content: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1),
    ctaLabel: z.string().min(1),
    ctaHref: safeHrefSchema,
    steps: z
      .array(
        z.object({
          number: z.string().min(1),
          title: z.string().min(1),
        }),
      )
      .min(1),
  }),
});

export const NewsBriefItemSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  keyPoints: z.array(z.string()).default([]),
  takeaway: z.string().optional(),
  source: z.string().min(1),
  sourceUrl: safeHrefSchema.optional(),
  rewrittenBy: z.string().optional(),
  publishedAt: z.string().optional(),
  imageUrl: safeImageUrlSchema,
  href: safeHrefSchema,
});

export const N32BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("n32"),
  content: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    editorialNote: z.string().min(1),
    updatedLabel: z.string().min(1),
    viewAllLabel: z.string().min(1),
    viewAllHref: safeHrefSchema,
    featuredArticleSlug: z.string().optional(),
    pinnedArticleSlugs: z.array(z.string()).default([]),
    fallbackLead: NewsBriefItemSchema,
    fallbackSide: z.array(NewsBriefItemSchema).min(1),
    fallbackMore: z.array(NewsBriefItemSchema).min(1),
  }),
});

export const FaqItemSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative().default(0),
  enabled: z.boolean().default(true),
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const F19BlockSchema = z.object({
  ...BaseBlockFields,
  type: z.literal("f19"),
  content: z.object({
    eyebrow: z.string().min(1),
    titlePrefix: z.string().min(1),
    titleAccent: z.string().min(1),
    subtitle: z.string().min(1),
    policyLinkLabel: z.string().min(1),
    policyLinkHref: safeHrefSchema,
    items: z.array(FaqItemSchema).min(1),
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
    nameLabel: z.string().min(1),
    emailLabel: z.string().min(1),
    phoneLabel: z.string().min(1),
    pdpTitle: z.string().min(1),
    pdpSubtitle: z.string().min(1),
    pdpConsentText: z.string().min(1),
    marketingConsentText: z.string().min(1),
    submitLabel: z.string().min(1),
    successTitle: z.string().min(1),
    successDescription: z.string().min(1),
  }),
});

export const LandingSectionBlockSchema = z.discriminatedUnion("type", [
  H25BlockSchema,
  Pp27sBlockSchema,
  Dl27BlockSchema,
  Br20BlockSchema,
  Cl37BlockSchema,
  K19sBlockSchema,
  E19BlockSchema,
  S21BlockSchema,
  Pa26BlockSchema,
  G21BlockSchema,
  N32BlockSchema,
  F19BlockSchema,
  Cta12BlockSchema,
]);

export type LandingSectionBlock = z.infer<typeof LandingSectionBlockSchema>;

export const LandingPageConfigSchema = z.object({
  pageSlug: z.string().default("home"),
  schemaVersion: z.string().default("landing-v39-2.0"),
  sections: z.array(LandingSectionBlockSchema).min(1),
});

export type LandingPageConfig = z.infer<typeof LandingPageConfigSchema>;

const ROW1_CUSTOMER_LOGOS = [
  { name: "Đại Hưng Gia", imageUrl: "/images/v39/logo37/kh-i-hng-gia.png", darkBg: false },
  { name: "3F Fruits", imageUrl: "/images/v39/logo37/kh-3f-fruits.png", darkBg: false },
  { name: "4F Mart", imageUrl: "/images/v39/logo37/kh-4f-mart.png", darkBg: false },
  { name: "Bách Hóa Hạnh Lâm", imageUrl: "/images/v39/logo37/kh-bch-ha-hnh-lm.png", darkBg: false },
  {
    name: "Cà phê Trần Quang",
    imageUrl: "/images/v39/logo37/kh-c-ph-trn-quang.png",
    darkBg: false,
  },
  { name: "CQ Mart", imageUrl: "/images/v39/logo37/kh-cq-mart.png", darkBg: false },
  { name: "Diễm Phúc Sài Gòn", imageUrl: "/images/v39/logo37/kh-dim-phc-si-gn.png", darkBg: false },
  { name: "Don Chicken", imageUrl: "/images/v39/logo37/kh-don-chicken.png", darkBg: false },
  { name: "Four Leaf", imageUrl: "/images/v39/logo37/kh-four-leaf.png", darkBg: false },
  {
    name: "Hà SiSi - Havista",
    imageUrl: "/images/v39/logo37/kh-h-sisi-havista.png",
    darkBg: false,
  },
  { name: "Hương Xưa Mart", imageUrl: "/images/v39/logo37/kh-hng-xa-mart.png", darkBg: false },
  {
    name: "Hưng Long Minimart",
    imageUrl: "/images/v39/logo37/kh-hng-long-minimart.png",
    darkBg: false,
  },
  { name: "Hello Fruits", imageUrl: "/images/v39/logo37/kh-hello-fruits.png", darkBg: true },
  { name: "Hoàng Đức Mart", imageUrl: "/images/v39/logo37/kh-hong-c-mart.png", darkBg: false },
  { name: "Joly Mart", imageUrl: "/images/v39/logo37/kh-joly-mart.png", darkBg: false },
  {
    name: "King Kong Mart Phú Quốc",
    imageUrl: "/images/v39/logo37/kh-king-kong-mart-ph-quc.png",
    darkBg: false,
  },
  {
    name: "Long Beach Mart Phú Quốc",
    imageUrl: "/images/v39/logo37/kh-long-beach-mart-ph-quc.png",
    darkBg: false,
  },
  {
    name: "Miền Thực Phẩm - Foodland",
    imageUrl: "/images/v39/logo37/kh-min-thc-phm-foodland.png",
    darkBg: false,
  },
  {
    name: "Nhà phân phối Sen Việt",
    imageUrl: "/images/v39/logo37/kh-nh-phn-phi-sen-vit.png",
    darkBg: false,
  },
  { name: "Savor Cake", imageUrl: "/images/v39/logo37/kh-savor-cake.png", darkBg: false },
  {
    name: "Sunrise Care Foods",
    imageUrl: "/images/v39/logo37/kh-sunrise-care-foods.png",
    darkBg: false,
  },
  { name: "Talad Thai", imageUrl: "/images/v39/logo37/kh-talad-thai.png", darkBg: false },
  { name: "Thành Lộc Foods", imageUrl: "/images/v39/logo37/kh-thnh-lc-foods.png", darkBg: false },
  { name: "Thích Sữa", imageUrl: "/images/v39/logo37/kh-thch-sa.png", darkBg: false },
  {
    name: "Thương hiệu Quốc tế",
    imageUrl: "/images/v39/logo37/kh-thng-hiu-quc-t.png",
    darkBg: false,
  },
  {
    name: "Thực phẩm Đại Phát",
    imageUrl: "/images/v39/logo37/kh-thc-phm-i-pht.png",
    darkBg: false,
  },
  {
    name: "Thanh Bình Bến Tre",
    imageUrl: "/images/v39/logo37/kh-thanh-bnh-bn-tre.png",
    darkBg: false,
  },
  {
    name: "Trái cây nhập khẩu Hoa Biển",
    imageUrl: "/images/v39/logo37/kh-tri-cy-nhp-khu-hoa-bin.png",
    darkBg: false,
  },
  { name: "Tropia Mart", imageUrl: "/images/v39/logo37/kh-tropia-mart.png", darkBg: false },
  { name: "US Market 145", imageUrl: "/images/v39/logo37/kh-us-market-145.png", darkBg: false },
  {
    name: "Viet Healthy",
    imageUrl: "/images/v39/logo37/kh-viet-healthy-white-exact.png",
    darkBg: true,
  },
];

const ROW2_RETAIL_LOGOS = [
  {
    name: "Annam Gourmet",
    imageUrl: "/images/v39/logo37/cl-1650381424361-thit-k-cha-c-tn-25.png",
    darkBg: false,
  },
  { name: "7-Eleven", imageUrl: "/images/v39/logo37/cl-7-eleven.png", darkBg: false },
  {
    name: "AEON MaxValu Express",
    imageUrl: "/images/v39/logo37/cl-aeon-maxvalu-express.png",
    darkBg: false,
  },
  { name: "Bách Hóa Xanh", imageUrl: "/images/v39/logo37/cl-bch-ha-xanh.png", darkBg: false },
  { name: "Cheers", imageUrl: "/images/v39/logo37/cl-cheers.png", darkBg: false },
  { name: "Circle-K", imageUrl: "/images/v39/logo37/cl-circle-k.png", darkBg: false },
  { name: "Co.opXtra", imageUrl: "/images/v39/logo37/cl-co-opxtra.png", darkBg: false },
  { name: "Co.opmart Pro", imageUrl: "/images/v39/logo37/cl-co-opmart-pro.png", darkBg: false },
  { name: "Emart", imageUrl: "/images/v39/logo37/cl-emart.png", darkBg: false },
  { name: "FamilyMart", imageUrl: "/images/v39/logo37/cl-familymart.png", darkBg: false },
  { name: "Farmers Market", imageUrl: "/images/v39/logo37/cl-farmers-market.png", darkBg: false },
  { name: "Finelife", imageUrl: "/images/v39/logo37/cl-finelife.png", darkBg: false },
  { name: "FujiMart", imageUrl: "/images/v39/logo37/cl-fujimart.png", darkBg: false },
  { name: "GO! Đại siêu thị", imageUrl: "/images/v39/logo37/cl-go-i-siu-th.png", darkBg: false },
  { name: "GS25", imageUrl: "/images/v39/logo37/cl-gs25.png", darkBg: false },
  { name: "Kingfoodmart", imageUrl: "/images/v39/logo37/cl-kingfoodmart.png", darkBg: false },
  { name: "LOTTE Mart", imageUrl: "/images/v39/logo37/cl-lotte-mart.png", darkBg: false },
  { name: "Lan Chi Mart", imageUrl: "/images/v39/logo37/cl-lan-chi-mart.png", darkBg: false },
  { name: "MM Mega Market", imageUrl: "/images/v39/logo37/cl-mm-mega-market.png", darkBg: false },
  { name: "Nam An Market", imageUrl: "/images/v39/logo37/cl-nam-an-market.png", darkBg: false },
  { name: "Satrafoods", imageUrl: "/images/v39/logo37/cl-satrafoods.png", darkBg: false },
  { name: "Satramart", imageUrl: "/images/v39/logo37/cl-satramart.png", darkBg: false },
  {
    name: "Siêu thị Thành Đô",
    imageUrl: "/images/v39/logo37/cl-siu-th-thnh.png",
    darkBg: false,
  },
  { name: "TOMIBUN", imageUrl: "/images/v39/logo37/cl-tomibun.png", darkBg: false },
  { name: "Tops Market", imageUrl: "/images/v39/logo37/cl-tops-market.png", darkBg: false },
  { name: "WinMart+", imageUrl: "/images/v39/logo37/cl-winmart.png", darkBg: false },
  { name: "WinMart", imageUrl: "/images/v39/logo37/cl-winmart-2.png", darkBg: false },
  { name: "AEON", imageUrl: "/images/v39/logo37/cl-aeon-2.png", darkBg: false },
  { name: "K-Market", imageUrl: "/images/v39/logo37/cl-k-market.png", darkBg: false },
];

export const V39_FALLBACK_DEALS = [
  {
    code: "5762385161237",
    slug: "thit-heo-hop-pork-luncheon-meat-tulip-340-g",
    name: "Thịt Heo Hộp Pork Luncheon Meat Tulip 340 g",
    brand: "Tulip",
    origin: "Đan Mạch",
    pack: "24 hộp / thùng",
    shelfLife: "60 tháng",
    supplier: "Phát Kiến Gia",
    rankLabel: "Top 1 nhập hàng · Đồ hộp",
    imageUrl: "/images/v39/pc/5762385161237.webp",
  },
  {
    code: "9310155008433",
    slug: "mi-spaghetti-so-4-biondi-500-g",
    name: "Mì Spaghetti Số 4 Biondi 500 g",
    brand: "Biondi",
    origin: "Thái Lan",
    pack: "20 gói / thùng",
    shelfLife: "24 tháng",
    supplier: "Phát Kiến Gia",
    rankLabel: "Top 1 nhập hàng · Mì Ý & xốt mì Ý",
    imageUrl: "/images/v39/pc/9310155008433.jpg",
  },
  {
    code: "5201065013539",
    slug: "dao-cat-nua-trai-ngam-nuoc-duong-pavlides-820-g",
    name: "Đào Cắt Nửa Trái Ngâm Nước Đường Pavlides 820 g",
    brand: "Pavlides",
    origin: "Hy Lạp",
    pack: "12 hộp / thùng",
    shelfLife: "36 tháng",
    supplier: "Đồng Thắng",
    rankLabel: "Top 1 nhập hàng · Đồ ngọt",
    imageUrl: "/images/v39/pc/5201065013539.webp",
  },
  {
    code: "9556191062378",
    slug: "sup-kem-ga-campbell-s-300-g",
    name: "Súp Kem Gà Campbell's 300 g",
    brand: "Campbell's",
    origin: "Malaysia",
    pack: "24 hộp / thùng",
    shelfLife: "24 tháng",
    supplier: "Phát Kiến Gia",
    rankLabel: "Top 1 nhập hàng · Gia vị, xốt & dầu ăn",
    imageUrl: "/images/v39/pc/9556191062378.webp",
  },
  {
    code: "8853333017984",
    slug: "nuoc-ep-cherry-va-hon-hop-rau-qua-malee-1-l",
    name: "Nước Ép Cherry Và Hỗn Hợp Rau Quả Malee 1 L",
    brand: "Malee",
    origin: "Thái Lan",
    pack: "12 hộp / thùng",
    shelfLife: "12 tháng",
    supplier: "Đồng Thắng",
    rankLabel: "Top 1 nhập hàng · Nước giải khát",
    imageUrl: "/images/v39/pc/8853333017717.webp",
  },
  {
    code: "4001724818908",
    slug: "pizza-ristorante-4-pho-mai-dr-oetker-340-g",
    name: "Pizza Ristorante 4 Phô Mai Dr. Oetker 340 g",
    brand: "Dr. Oetker",
    origin: "Đức",
    pack: "7 hộp / thùng",
    shelfLife: "12 tháng",
    supplier: "Đồng Thắng",
    rankLabel: "Top 1 nhập hàng · Đông lạnh & bánh",
    imageUrl: "/images/v39/pc/4001724818908.webp",
  },
];

const V39_FALLBACK_BRANDS = [
  { name: "Tulip", count: 12, origin: "Đan Mạch", imageUrl: "/images/v39/pc/5762385161237.webp" },
  { name: "Biondi", count: 5, origin: "Thái Lan", imageUrl: "/images/v39/pc/9310155008433.jpg" },
  { name: "Pavlides", count: 1, origin: "Hy Lạp", imageUrl: "/images/v39/pc/5201065013539.webp" },
  {
    name: "Campbell's",
    count: 2,
    origin: "Malaysia",
    imageUrl: "/images/v39/pc/9556191062378.webp",
  },
  { name: "Malee", count: 20, origin: "Thái Lan", imageUrl: "/images/v39/pc/8853333017717.webp" },
  { name: "Dr. Oetker", count: 8, origin: "Đức", imageUrl: "/images/v39/pc/4001724818908.webp" },
  {
    name: "Nisshin Welna",
    count: 3,
    origin: "Việt Nam",
    imageUrl: "/images/v39/pc/8938554646028.jpg",
  },
  { name: "Pigeon", count: 4, origin: "Thái Lan", imageUrl: "/images/v39/pc/8850035200324.webp" },
  {
    name: "Hellmann's",
    count: 7,
    origin: "Thái Lan",
    imageUrl: "/images/v39/pc/8886467031311.webp",
  },
  { name: "Jif", count: 6, origin: "Mỹ", imageUrl: "/images/v39/pc/051500255162.webp" },
  { name: "Monini", count: 8, origin: "Ý", imageUrl: "/images/v39/pc/80053811.webp" },
  { name: "SPAM", count: 8, origin: "Mỹ", imageUrl: "/images/v39/pc/037600596633.webp" },
  { name: "Aroy-D", count: 9, origin: "Thái Lan", imageUrl: "/images/v39/pc/016229000561.webp" },
  { name: "Rivano", count: 1, origin: "Ý", imageUrl: "/images/v39/pc/8005510001334.webp" },
  { name: "Taste-T", count: 4, origin: "Thái Lan", imageUrl: "/images/v39/pc/8850015152803.webp" },
  { name: "Prego", count: 4, origin: "Malaysia", imageUrl: "/images/v39/pc/9556191070106.webp" },
  { name: "Smucker's", count: 4, origin: "Mỹ", imageUrl: "/images/v39/pc/051500000953.webp" },
  { name: "Sealect", count: 9, origin: "Thái Lan", imageUrl: "/images/v39/pc/8852021330039.webp" },
  {
    name: "Thanh Bình",
    count: 10,
    origin: "Việt Nam",
    imageUrl: "/images/v39/pc/8935133514808.webp",
  },
  { name: "Roi Thai", count: 3, origin: "Thái Lan", imageUrl: "/images/v39/pc/8850813507003.webp" },
  { name: "Ligo", count: 2, origin: "Thái Lan", imageUrl: "/images/v39/pc/072810203308.webp" },
];

const V39_FALLBACK_CATEGORIES = [
  {
    slug: "thit",
    name: "Thịt nguội & thịt hộp",
    count: 20,
    brands: "SPAM · Tulip",
    leadProduct: "Thịt Heo Hộp Pork Luncheon Meat Tulip 340 g",
    imageUrl: "/images/v39/pt/5762385161237.webp",
  },
  {
    slug: "nuocep",
    name: "Nước ép & nước dừa",
    count: 20,
    brands: "Malee",
    imageUrl: "/images/v39/pt/8853333017717.webp",
  },
  {
    slug: "xot",
    name: "Mayonnaise & xốt chấm",
    count: 10,
    brands: "Aroy-D · Hellmann's",
    imageUrl: "/images/v39/pt/8886467031311.webp",
  },
  {
    slug: "spread",
    name: "Bơ đậu phộng & mứt",
    count: 10,
    brands: "Jif · Smucker's",
    imageUrl: "/images/v39/pt/051500255162.webp",
  },
  {
    slug: "haisan",
    name: "Cá ngừ & hải sản hộp",
    count: 9,
    brands: "Sealect",
    imageUrl: "/images/v39/pt/8852021330039.webp",
  },
  {
    slug: "dau",
    name: "Dầu ô liu & giấm",
    count: 9,
    brands: "Monini · Rivano",
    imageUrl: "/images/v39/pt/8005510001334.webp",
  },
  {
    slug: "xotmy",
    name: "Xốt mì Ý & súp kem",
    count: 9,
    brands: "Campbell's · Nisshin Welna · Prego",
    imageUrl: "/images/v39/pt/9556191062378.webp",
  },
  {
    slug: "cotdua",
    name: "Nước cốt dừa & cốt me",
    count: 8,
    brands: "Aroy-D · Roi Thai · Thanh Bình",
    imageUrl: "/images/v39/pt/016229001711.webp",
  },
  {
    slug: "pizza",
    name: "Pizza đông lạnh",
    count: 8,
    brands: "Dr. Oetker",
    imageUrl: "/images/v39/pt/4001724818908.webp",
  },
  {
    slug: "phache",
    name: "Nguyên liệu pha chế & kẹo",
    count: 8,
    brands: "Thanh Bình",
    imageUrl: "/images/v39/pt/8935133514808.webp",
  },
  {
    slug: "rau",
    name: "Bắp & rau củ đóng hộp",
    count: 7,
    brands: "Ligo · Pigeon · Taste-T",
    imageUrl: "/images/v39/pt/8850015152803.webp",
  },
  {
    slug: "traicay",
    name: "Trái cây ngâm & topping",
    count: 7,
    brands: "Aroy-D · Pavlides · Pigeon",
    imageUrl: "/images/v39/pt/5201065013539.webp",
  },
  {
    slug: "pasta",
    name: "Mì Ý & nui",
    count: 5,
    brands: "Biondi",
    imageUrl: "/images/v39/pt/9310155008433.webp",
  },
];

const V39_FALLBACK_ECATALOGUES = [
  {
    slug: "global-selection",
    shortTitle: "Nhập khẩu",
    subtitle: "Siêu thị tư nhân · Bản in: Global Selection",
    coverUrl: "/images/v39/img/cover-global-selection.webp",
  },
  {
    slug: "ke-vang",
    shortTitle: "Mini Mart",
    subtitle: "Siêu thị mini · Bản in: Kệ Vàng",
    coverUrl: "/images/v39/img/cover-ke-vang.webp",
  },
  {
    slug: "hang-quen",
    shortTitle: "Tạp hóa",
    subtitle: "Tạp hóa truyền thống · Bản in: Hàng Quen",
    coverUrl: "/images/v39/img/cover-hang-quen.webp",
  },
  {
    slug: "nang-niu",
    shortTitle: "Mẹ thông thái",
    subtitle: "Mẹ thông thái · Bản in: Nâng Niu",
    coverUrl: "/images/v39/img/cover-nang-niu.webp",
  },
];

export const DEFAULT_LANDING_CONFIG: LandingPageConfig = {
  pageSlug: "home",
  schemaVersion: "landing-v39-2.0",
  sections: [
    {
      id: "sec-h25",
      type: "h25",
      schemaVersion: "2.1",
      enabled: true,
      order: 0,
      content: {
        ariaLabel: "Giới thiệu FOOD2BIZ",
        imageUrl: "/images/v39/img35/hero.jpg",
        imageAlt: "Hai đối tác bắt tay hợp tác",
        titleLine1: "Nguồn hàng phù hợp.",
        titleAccent: "Kinh doanh hiệu quả.",
        description:
          "Thực phẩm từ Phát Kiến Gia, Đồng Thắng và các nhà cung cấp trên FOOD2BIZ — cho tạp hóa, siêu thị mini, quán ăn, nhà hàng, khách sạn và đại lý.",
        primaryCtaLabel: "Bạn là ai? Chọn mô hình",
        secondaryCtaLabel: "Xem {count} sản phẩm",
        secondaryCtaHref: "/san-pham",
        metrics: [
          { key: "products", mode: "auto", fallbackValue: 130, label: "mã thực phẩm" },
          { key: "imported", mode: "auto", fallbackValue: 117, label: "mã nhập khẩu" },
          { key: "origins", mode: "auto", fallbackValue: 7, label: "quốc gia xuất xứ" },
          { key: "brands", mode: "auto", fallbackValue: 21, label: "thương hiệu" },
        ],
      },
    },
    {
      id: "sec-pp27s",
      type: "pp27s",
      schemaVersion: "2.1",
      enabled: true,
      order: 1,
      content: {
        titlePrefix: "Bạn kinh doanh",
        titleAccent: "mô hình nào?",
        subtitle:
          "Chọn mô hình của anh/chị — mỗi mô hình có một trang riêng với sản phẩm, công cụ và tài liệu đúng ngành.",
        ctaLabel: "Xem trang riêng",
        tabs: [
          {
            id: "ban-le",
            label: "Cửa hàng bán lẻ",
            items: [
              {
                code: "tap-hoa",
                number: "01",
                name: "Tạp hóa",
                description: "Nhập hàng gọn, bán đều tay",
                activeHeadline: "Thêm món mới lên kệ, không ôm vốn.",
                activeBody:
                  "Nhập thử lượng nhỏ, biết trước mỗi món lời bao nhiêu, vốn quay mấy vòng. Hỏi giá không cần ký hợp đồng, có hóa đơn từng nhà cung cấp.",
                href: "/giai-phap/tap-hoa",
                imageUrl: "/images/v39/img24/taphoa-hero.jpg",
                imageAlt: "Lối đi giữa các kệ hàng trong cửa hàng tạp hóa",
                objectPosition: "center 60%",
              },
              {
                code: "sieu-thi-mini",
                number: "02",
                name: "Siêu thị mini",
                description: "Danh mục và kệ hàng",
                activeHeadline: "Giải pháp cho Siêu thị mini",
                activeBody: "Chọn đúng hàng, kệ hút khách, vốn quay nhanh.",
                href: "/giai-phap/sieu-thi-mini",
                imageUrl: "/images/v39/img24/hero-stm.jpg",
                imageAlt: "Quầy thu ngân và kệ hàng trong siêu thị mini",
                objectPosition: "70% 50%",
              },
              {
                code: "nhap-khau",
                number: "03",
                name: "Siêu thị tư nhân & Cửa hàng nhập khẩu",
                description: "Thương hiệu thế giới",
                activeHeadline: "Kệ hàng ngoại có câu chuyện, khách có lý do quay lại.",
                activeBody:
                  "Chọn hướng cửa hàng: Âu – Mỹ, Thái, hay pha cả hai. FOOD2BIZ gợi ý nhóm còn thiếu, xếp kệ thử với ảnh từng mã và báo giá theo từng nhà nhập khẩu.",
                href: "/giai-phap/nhap-khau",
                imageUrl: "/images/v39/img24/hero-nk.jpg",
                imageAlt: "Kệ mì Ý, xốt và bột nhập khẩu trong cửa hàng",
                objectPosition: "center 45%",
              },
              {
                code: "me-be",
                number: "04",
                name: "Mẹ thông thái",
                description: "Bữa ăn gia đình",
                activeHeadline: "Bán bữa sáng đi học, không chỉ bán từng món.",
                activeBody:
                  "Phụ huynh tìm một bữa sáng xong trong 10 phút cho con. FOOD2BIZ gom sẵn combo từ hàng nhập khẩu chính ngạch của Phát Kiến Gia và Đồng Thắng: thịt hộp, mì Ý, xốt, bơ đậu phộng, nước ép và dầu ô liu. Cửa hàng chỉ cần chọn combo, nhập thử, xếp lên kệ.",
                href: "/giai-phap/me-be",
                imageUrl: "/images/v39/img24/hero-mebe.jpg",
                imageAlt: "Gia đình có con nhỏ chọn hàng trong siêu thị",
                objectPosition: "60% 35%",
              },
              {
                code: "dai-ly",
                number: "05",
                name: "Đại lý – NPP",
                description: "Thương hiệu cho hệ thống điểm bán",
                activeHeadline: "Thêm 130 mã nhập khẩu vào tuyến bán.",
                activeBody:
                  "Một đầu mối cho hai nhà nhập khẩu, 13 ngành hàng, hóa đơn VAT riêng từng nhà cung cấp. Chính sách đại lý trao đổi trực tiếp với chuyên viên.",
                href: "/giai-phap/dai-ly",
                imageUrl: "/images/v39/img24/hero-dl.jpg",
                imageAlt: "Kho hàng với kệ pallet và thùng hàng của nhà phân phối",
                objectPosition: "center 55%",
              },
            ],
          },
          {
            id: "quan-bep",
            label: "Quán ăn & bếp",
            items: [
              {
                code: "quan-an",
                number: "06",
                name: "Quán ăn",
                description: "Nguyên liệu cho giờ cao điểm",
                activeHeadline: "Mở quán, chạy quán: có người cùng tính từng con số.",
                activeBody:
                  "Tin thị trường ăn uống, cẩm nang mở quán từ A đến Z, trợ lý gợi ý thực đơn – giá vốn – điểm hòa vốn, và công thức có định lượng.",
                href: "/giai-phap/nha-hang",
                imageUrl: "/images/v39/img35/nha-hang.jpg",
                imageAlt: "Nhân viên phục vụ nhà hàng",
                objectPosition: "center center",
              },
              {
                code: "nha-hang",
                number: "07",
                name: "Nhà hàng",
                description: "Nguyên liệu bếp chuyên nghiệp",
                activeHeadline: "Món mới cho thực đơn, chuẩn định lượng và giá vốn.",
                activeBody:
                  "Thư viện công thức chuẩn bếp theo xu hướng Á – Âu – Nhật, bảng giá vốn theo giá anh/chị đang mua, trợ lý gợi ý giá bán và điểm hòa vốn.",
                href: "/giai-phap/nha-hang",
                imageUrl: "/images/v39/img24/horeca.jpg",
                imageAlt: "Đầu bếp nếm mì Ý trong bếp nhà hàng",
                objectPosition: "62% 40%",
              },
              {
                code: "cafe",
                number: "08",
                name: "Café – Trà",
                description: "Đồ uống và topping",
                activeHeadline: "Món mới cho quầy, biết giá vốn từng ly.",
                activeBody:
                  "Công thức đồ uống đang được khách trẻ chuộng, phiếu thử món tại quầy, giá vốn mỗi ly theo giá quán đang mua và gợi ý giá bán.",
                href: "/giai-phap/cafe",
                imageUrl: "/images/v39/img24/hero-cafe.jpg",
                imageAlt: "Quầy pha chế với máy xay và dụng cụ pha cà phê",
                objectPosition: "center 55%",
              },
              {
                code: "khach-san",
                number: "09",
                name: "Khách sạn – Resort",
                description: "Buffet, tiệc, gọi món",
                activeHeadline: "Giải pháp cho Khách sạn · Resort",
                activeBody: "Buffet sáng phong phú, room service & minibar trọn gói.",
                href: "/giai-phap/khach-san",
                imageUrl: "/images/v39/img24/hero-ks.jpg",
                imageAlt: "Quầy buffet bánh ngọt buổi sáng trong khách sạn",
                objectPosition: "center 50%",
              },
              {
                code: "bep-an",
                number: "10",
                name: "Bếp ăn công nghiệp",
                description: "Theo số suất mỗi ca",
                activeHeadline: "Giải pháp cho Bếp ăn công nghiệp",
                activeBody: "Định lượng chuẩn cho hàng trăm suất, tối ưu chi phí mỗi suất.",
                href: "/giai-phap/bep-an",
                imageUrl: "/images/v39/img24/hero-bep.jpg",
                imageAlt: "Nhân viên bếp ăn chia phần món ăn vào khay",
                objectPosition: "center 50%",
              },
            ],
          },
          {
            id: "doi-tac",
            label: "Đối tác",
            items: [
              {
                code: "chuyen-gia-khu-vuc",
                number: "11",
                name: "Chuyên gia Phát triển Khu vực",
                description: "Cùng phát triển thị trường",
                activeHeadline: "Anh/chị hiểu chợ, tiệm, quán trong khu vực của mình?",
                activeBody:
                  "Cùng FOOD2BIZ giới thiệu nguồn hàng đúng cho điểm bán quanh anh/chị — có danh mục, bản tin, eCatalogue và trợ lý BIZZI đi cùng mỗi buổi gặp khách.",
                href: "/dang-ky?loai=chuyen-gia-khu-vuc",
                imageUrl: "/images/v39/img24/hero-cg.jpg",
                imageAlt: "Chủ cửa hàng đứng giữa các kệ hàng",
                objectPosition: "center 30%",
              },
              {
                code: "nha-may",
                number: "12",
                name: "Nhà máy – Nhãn hàng",
                description: "Mở rộng kênh phân phối",
                activeHeadline: "Đưa sản phẩm của anh/chị tới đúng kênh bán.",
                activeBody:
                  "FOOD2BIZ kết nối nhà sản xuất với mạng lưới điểm bán truyền thống và HoReCa qua các nhà cung cấp trên sàn, dữ liệu nhập hàng theo kênh và đội ngũ phát triển khu vực.",
                href: "/dang-ky?loai=nha-may",
                imageUrl: "/images/v39/img24/hero-nm.jpg",
                imageAlt: "Dây chuyền phân loại thực phẩm trong nhà máy",
                objectPosition: "center 45%",
              },
              {
                code: "nha-cung-cap",
                number: "13",
                name: "Nhà cung cấp – Mở gian hàng",
                description: "Mở gian hàng trên sàn",
                activeHeadline: "Mở gian hàng, tự báo giá, tự xuất hóa đơn.",
                activeBody:
                  "Nhà nhập khẩu, nhà phân phối thực phẩm bán trực tiếp cho tạp hóa, siêu thị mini, quán ăn, khách sạn trên FOOD2BIZ — đơn về gian hàng của anh/chị, anh/chị xác nhận và giao.",
                primaryCtaLabel: "Đăng ký mở gian hàng",
                secondaryCtaLabel: "Quy trình 4 bước",
                secondaryCtaHref: "/#g21-supplier",
                href: "/#lien-he",
                imageUrl: "/images/v39/img24/hoptac.jpg",
                imageAlt: "Xe nâng xếp hàng trong kho",
                objectPosition: "center 55%",
              },
            ],
          },
        ],
      },
    },
    {
      id: "sec-dl27",
      type: "dl27",
      schemaVersion: "2.1",
      enabled: true,
      order: 2,
      content: {
        title: "Giá tốt tuần này",
        periodBadge: "Áp dụng 14/12 – 20/12",
        subtitle:
          "Mã nhập nhiều nhất của từng nhóm hàng. Chính sách ưu đãi tuần này hiện trong tài khoản sau khi đăng ký.",
        viewAllLabel: "Xem tất cả",
        viewAllHref: "/san-pham",
        cardBadge: "Giá tốt tuần này",
        policyBadgeLabel: "Chính sách B2B",
        policyActionLabel: "Gửi yêu cầu báo giá · không cần ký hợp đồng",
        ctaLabel: "Xem chi tiết & yêu cầu báo giá",
        productIds: [],
        maxItems: 6,
        fallbackItems: V39_FALLBACK_DEALS,
      },
    },
    {
      id: "sec-br20",
      type: "br20",
      schemaVersion: "2.1",
      enabled: true,
      order: 3,
      content: {
        title: "Thương hiệu uy tín",
        viewAllLabel: "Xem tất cả",
        viewAllHref: "/san-pham",
        brandNames: V39_FALLBACK_BRANDS.map((b) => b.name),
        brandImageOverrides: Object.fromEntries(
          V39_FALLBACK_BRANDS.map((b) => [b.name, b.imageUrl]),
        ),
        fallbackBrands: V39_FALLBACK_BRANDS,
        maxItems: 21,
      },
    },
    {
      id: "sec-cl37",
      type: "cl37",
      schemaVersion: "2.1",
      enabled: true,
      order: 4,
      content: {
        eyebrow: "Khách hàng & đối tác phân phối",
        title: "Những điểm bán đang nhập hàng cùng FOOD2BIZ",
        subtitle:
          "Từ minimart, cửa hàng trái cây nhập khẩu, quán café đến hệ thống bán lẻ toàn quốc: hàng nhập khẩu chính ngạch của Phát Kiến Gia và Đồng Thắng đang có mặt trên kệ của họ.",
        stats: [
          { key: "customers", mode: "auto", value: 31, label: "khách hàng nhập hàng tiêu biểu" },
          { key: "chains", mode: "auto", value: 29, label: "hệ thống bán lẻ & siêu thị" },
          { key: "products", mode: "auto", value: 130, label: "mã hàng nhập khẩu" },
        ],
        row1Label: "Khách hàng nhập hàng",
        row1Logos: ROW1_CUSTOMER_LOGOS,
        row2Label: "Hệ thống bán lẻ & siêu thị",
        row2Logos: ROW2_RETAIL_LOGOS,
        primaryCtaLabel: "Mở tài khoản B2B, xem chính sách riêng của anh/chị",
        primaryCtaHref: "/dang-ky",
      },
    },
    {
      id: "sec-k19s",
      type: "k19s",
      schemaVersion: "2.1",
      enabled: true,
      order: 5,
      content: {
        eyebrow: "Tìm nguồn hàng",
        titlePrefix: "{categoryCount} ngành hàng,",
        titleAccent: "sản phẩm từ các nhà cung cấp trên FOOD2BIZ.",
        viewAllLabel: "Xem toàn bộ {productCount} mã",
        viewAllHref: "/san-pham",
        showFeaturedHeroCard: true,
        heroCategorySlug: "thit",
        categorySlugs: [],
        categoryImageOverrides: Object.fromEntries(
          V39_FALLBACK_CATEGORIES.map((c) => [c.slug, c.imageUrl]),
        ),
        fallbackCategories: V39_FALLBACK_CATEGORIES,
      },
    },
    {
      id: "sec-e19",
      type: "e19",
      schemaVersion: "2.1",
      enabled: true,
      order: 6,
      content: {
        eyebrow: "{count} eCatalogue theo mô hình",
        titlePrefix: "Mở là có",
        titleAccent: "danh mục gợi ý.",
        subtitle:
          "Mỗi eCatalogue gom sẵn mã bán chạy, chính sách và cách trưng bày cho một mô hình — xem trên điện thoại, gửi cho nhân viên, hoặc chọn cả bộ gửi báo giá.",
        viewAllLabel: "Xem cả {count} eCatalogue",
        viewAllHref: "/ecatalogue",
        ecatalogueSlugs: [],
        coverOverrides: Object.fromEntries(
          V39_FALLBACK_ECATALOGUES.map((e) => [e.slug, e.coverUrl]),
        ),
        fallbackEcatalogues: V39_FALLBACK_ECATALOGUES,
      },
    },
    {
      id: "sec-s21",
      type: "s21",
      schemaVersion: "2.1",
      enabled: true,
      order: 7,
      content: {
        eyebrow: "Đồng hành cùng anh/chị",
        title: "Hỏi BIZZI hoặc gặp chuyên viên",
        cards: [
          {
            id: "s21-bizzi",
            kind: "bizzi",
            title: "Hỏi BIZZI",
            description:
              "Tìm sản phẩm, quy cách, nhà cung cấp và ý tưởng nhập hàng — hỏi bằng lời của anh/chị.",
            ctaLabel: "Mở BIZZI",
            href: "/san-pham",
          },
          {
            id: "s21-human",
            kind: "human",
            title: "Gặp chuyên viên kinh doanh",
            description: "Chọn khu vực để được chuyên viên phụ trách tư vấn trực tiếp.",
            ctaLabel: "Chọn khu vực",
            href: "/#lien-he",
          },
          {
            id: "s21-account",
            kind: "account",
            title: "Tạo tài khoản nhận báo giá",
            description:
              "Chính sách báo giá dành riêng cho từng cửa hàng, gửi về tài khoản của anh/chị.",
            ctaLabel: "Tạo tài khoản",
            href: "/dang-ky",
          },
        ],
        bizziQuickPrompts: [
          "Tìm 10 mã thịt hộp & nước ép bán chạy cho siêu thị mini",
          "Nguyên liệu mì Ý, xốt kem và dầu ô liu cho quán ăn",
          "Danh mục hàng nhập khẩu đủ hóa đơn VAT & công bố sản phẩm",
          "Gợi ý eCatalogue phù hợp với cửa hàng mẹ thông thái",
        ],
      },
    },
    {
      id: "sec-pa26",
      type: "pa26",
      schemaVersion: "2.1",
      enabled: true,
      order: 8,
      content: {
        eyebrow: "Dành cho đối tác",
        title: "Cùng phát triển thị trường",
        subtitle: "Bạn muốn bán cùng FOOD2BIZ chứ không chỉ mua hàng? Chọn cách hợp tác phù hợp.",
        cards: [
          {
            id: "pa26-chuyengia",
            order: 0,
            enabled: true,
            title: "Chuyên gia Phát triển Khu vực",
            ctaLabel: "Tìm hiểu chương trình",
            href: "/dang-ky?loai=chuyen-gia-khu-vuc",
            imageUrl: "/images/v39/img24/doitac-chuyengia.jpg",
            imageAlt: "Nhân viên cửa hàng đứng giữa quầy hàng",
          },
          {
            id: "pa26-daily",
            order: 1,
            enabled: true,
            title: "Đại lý, nhà phân phối cùng phân phối",
            ctaLabel: "Xem điều kiện hợp tác",
            href: "/giai-phap/dai-ly",
            imageUrl: "/images/v39/img24/doitac-dailynpp.jpg",
            imageAlt: "Người giao hàng xếp thùng trong xe",
          },
          {
            id: "pa26-nhamay",
            order: 2,
            enabled: true,
            title: "Nhà máy, nhãn hàng",
            ctaLabel: "Đưa sản phẩm lên FOOD2BIZ",
            href: "/dang-ky?loai=nha-may",
            imageUrl: "/images/v39/img24/doitac-nhamay.jpg",
            imageAlt: "Dây chuyền chia suất ăn trong bếp công nghiệp",
          },
        ],
      },
    },
    {
      id: "sec-g21",
      type: "g21",
      schemaVersion: "2.1",
      enabled: true,
      order: 9,
      content: {
        eyebrow: "Dành cho nhà cung cấp",
        title: "Mở gian hàng trên FOOD2BIZ",
        description:
          "Nhà nhập khẩu, nhà phân phối thực phẩm bán trực tiếp cho khách kinh doanh: tự giao hàng, tự xuất hóa đơn cho phần hàng của mình. FOOD2BIZ xác thực người bán và vận hành sàn.",
        ctaLabel: "Tìm hiểu mở gian hàng",
        ctaHref: "/#lien-he",
        steps: [
          { number: "01", title: "Đăng ký & xác thực" },
          { number: "02", title: "Đăng sản phẩm" },
          { number: "03", title: "Nhận đơn & giao hàng" },
          { number: "04", title: "Xuất hóa đơn cho khách" },
        ],
      },
    },
    {
      id: "sec-n32",
      type: "n32",
      schemaVersion: "2.1",
      enabled: true,
      order: 10,
      content: {
        eyebrow: "Bản tin thị trường",
        title: "Thị trường thực phẩm tuần này: sức mua, xu hướng ăn uống, quy định mới",
        editorialNote:
          "FOOD2BIZ đọc báo chí chính thống, viết lại bằng lời của mình và ghi nguồn dưới mỗi tin. Bấm vào tin để đọc bài đầy đủ trên FOOD2BIZ.",
        updatedLabel: "Cập nhật 21/12/2026",
        viewAllLabel: "Xem tất cả 24 bản tin",
        viewAllHref: "/goc-am-thuc",
        featuredArticleSlug: undefined,
        pinnedArticleSlugs: [],
        fallbackLead: {
          id: "n32-lead-1",
          category: "Sức mua",
          title: "Tiêu dùng 11 tháng tăng 13,9%, nhóm lưu trú – ăn uống tăng 17,3%",
          summary:
            "Số liệu của Cục Thống kê cho thấy người Việt chi khoảng 7.343 nghìn tỷ đồng cho hàng hóa và dịch vụ trong 11 tháng năm 2026. Loại trừ biến động giá, mức tăng thực vẫn đạt 8,4%, nhanh hơn cùng kỳ năm trước.",
          keyPoints: [
            "Tổng mức bán lẻ hàng hóa và doanh thu dịch vụ tiêu dùng 11 tháng năm 2026 ước 7.343 nghìn tỷ đồng, tăng 13,9% so với cùng kỳ.",
            "Trong cơ cấu, bán lẻ hàng hóa tăng 13,2%; dịch vụ lưu trú, ăn uống tăng 17,3%; du lịch lữ hành tăng 18,5%.",
            "Nếu trừ yếu tố giá, tổng mức vẫn tăng 8,4%, cao hơn mức 6,8% của cùng kỳ năm trước. Riêng tháng 11, doanh thu lưu trú, ăn uống tăng 21,2%.",
          ],
          takeaway:
            "Mùa cuối năm, giữ đủ hàng bán chạy trước khi thêm mã mới. Quán ăn nên chốt lượng nguyên liệu dài ngày cho tháng 12 và tháng 1.",
          source: "Tổng hợp từ: Việt Báo · Thời báo Tài chính Việt Nam · 06/12/2026",
          imageUrl: "/images/v39/img35/nhap-khau.jpg",
          href: "/goc-am-thuc",
        },
        fallbackSide: [
          {
            id: "n32-side-1",
            category: "Xu hướng ăn uống",
            title: "Future Menus 2026: bốn hướng đi của thực đơn, món bản địa đứng đầu",
            summary:
              "Unilever Food Solutions công bố bộ xu hướng Future Menus 2026 và giới thiệu tại TP.HCM. Bốn hướng chính xoay quanh món ăn gốc địa phương được làm mới, món đường phố nâng cấp, ẩm thực kết hợp không biên giới và thực đơn thiết kế theo khách.",
            keyPoints: [],
            takeaway:
              "Chọn một món bán chạy, thêm một nguyên liệu mới (cốt dừa, xốt Thái, phô mai) và bán thử hai tuần trước khi đưa vào thực đơn chính.",
            source: "Tổng hợp từ: Việt Báo · Food & Drink Business · PR Newswire · 2026",
            imageUrl: "/images/v39/img24/rc-com-chien-thit-hop.jpg",
            href: "/cong-thuc",
          },
          {
            id: "n32-side-2",
            category: "Bán lẻ hiện đại",
            title:
              "Siêu thị mini, cửa hàng tiện lợi vượt 9.700 điểm bán; hai chuỗi lớn cùng nhắm mở thêm khoảng 1.000 cửa hàng",
            summary:
              "Đầu năm 2026, cả nước có khoảng 685 siêu thị quy mô lớn, trong khi mô hình siêu thị mini và cửa hàng tiện lợi đã vượt 9.700 điểm bán. Bách Hóa Xanh và WinMart+ đều đặt kế hoạch mở mới khoảng 1.000 cửa hàng trong năm.",
            keyPoints: [],
            takeaway:
              "Cửa hàng độc lập nên giữ đủ hàng thiết yếu và thêm một nhóm hàng khác biệt mà chuỗi lớn ít bán.",
            source: "Tổng hợp từ: VnBusiness · Thương hiệu & Công luận · CafeF · 2026",
            imageUrl: "/images/v39/img35/sieu-thi-mini.jpg",
            href: "/giai-phap/sieu-thi-mini",
          },
          {
            id: "n32-side-3",
            category: "Kênh bán",
            title: "Thị trường giao đồ ăn qua ứng dụng năm 2025 đạt khoảng 2,1 tỷ USD, tăng 19%",
            summary:
              "Báo cáo thường niên của Momentum Works về các nền tảng giao đồ ăn Đông Nam Á cho thấy giá trị giao dịch tại Việt Nam tăng nhanh, dù quy mô vẫn nhỏ nhất trong sáu nước được khảo sát.",
            keyPoints: [],
            takeaway:
              "Chọn nguyên liệu ổn định (xốt đóng chai, đồ hộp, nước cốt dừa) cho các món bán qua ứng dụng để món ra đều tay.",
            source:
              "Tổng hợp từ: VnBusiness · Nhà Đầu tư · Vietnam Investment Review · VnExpress International · 01/2026",
            imageUrl: "/images/v39/img35/nha-hang.jpg",
            href: "/giai-phap/nha-hang",
          },
        ],
        fallbackMore: [
          {
            id: "n32-more-1",
            category: "Pháp lý",
            title:
              "Từ 1/7/2026, người bán online và người livestream bán hàng phải xác thực danh tính",
            summary:
              "Luật Thương mại điện tử số 122/2025/QH15 được Quốc hội thông qua ngày 10/12/2025 và có hiệu lực từ 1/7/2026. Luật đưa livestream bán hàng vào khung pháp lý ở cấp…",
            keyPoints: [],
            source:
              "Tổng hợp từ: Thư viện Pháp luật · Báo Văn hóa · Tiền Phong · hiệu lực 01/07/2026",
            imageUrl: "/images/v39/img24/home-hero.jpg",
            href: "/goc-am-thuc",
          },
          {
            id: "n32-more-2",
            category: "Thuế",
            title: "Giảm 2% thuế giá trị gia tăng tiếp tục áp dụng đến hết 31/12/2026",
            summary:
              "Nghị định 174/2025/NĐ-CP hướng dẫn Nghị quyết 204/2025/QH15, giảm 2% thuế suất thuế giá trị gia tăng cho nhóm hàng hóa, dịch vụ đang chịu mức 10%, áp dụng từ 1/7/2025…",
            keyPoints: [],
            source:
              "Tổng hợp từ: KPMG Việt Nam · Thời báo Tài chính Việt Nam · áp dụng đến 31/12/2026",
            imageUrl: "/images/v39/img35/dai-ly.jpg",
            href: "/giai-phap/dai-ly",
          },
          {
            id: "n32-more-3",
            category: "Mùa vụ",
            title: "Tết Đinh Mùi rơi vào 6/2/2027, sức mua dự kiến dồn vào tháng 1",
            summary:
              "Mùng 1 Tết Đinh Mùi là ngày 6/2/2027. Nhiều doanh nghiệp mở bán hàng Tết từ tháng 11, còn phần lớn nhu cầu được dự báo tập trung vào tháng…",
            keyPoints: [],
            source: "Tổng hợp từ: VnExpress · VnBusiness · FPT Shop · 11/2026",
            imageUrl: "/images/v39/img35/me-be.jpg",
            href: "/ecatalogue",
          },
        ],
      },
    },
    {
      id: "sec-f19",
      type: "f19",
      schemaVersion: "2.1",
      enabled: true,
      order: 11,
      content: {
        eyebrow: "Câu hỏi thường gặp",
        titlePrefix: "Chọn hàng tại một nơi,",
        titleAccent: "giao dịch rõ ràng với từng nhà cung cấp.",
        subtitle: "Chi tiết về hóa đơn, chứng từ và công nợ được giải thích ở trang chính sách.",
        policyLinkLabel: "Xem chính sách",
        policyLinkHref: "/lien-he",
        items: [
          {
            id: "faq-1",
            order: 0,
            enabled: true,
            question: "FOOD2BIZ là gì?",
            answer:
              "FOOD2BIZ là sàn B2B thực phẩm có nhiều nhà cung cấp. Phát Kiến Gia và Đồng Thắng là hai nhà cung cấp đầu tiên; mỗi sản phẩm ghi rõ nhà cung cấp.",
          },
          {
            id: "faq-2",
            order: 1,
            enabled: true,
            question: "Chọn hàng của nhiều nhà cung cấp cùng một lúc được không?",
            answer:
              "Được. Anh/chị chọn hàng tại một nơi; yêu cầu báo giá và đơn hàng tự tách theo từng nhà cung cấp, mỗi phần là một đơn riêng.",
          },
          {
            id: "faq-3",
            order: 2,
            enabled: true,
            question: "Ai xuất hóa đơn?",
            answer:
              "Mỗi nhà cung cấp tự xuất hóa đơn điện tử cho phần hàng của mình. FOOD2BIZ không xuất hóa đơn chung cho đơn hàng.",
          },
          {
            id: "faq-4",
            order: 3,
            enabled: true,
            question: "Có cần ký hợp đồng mới xem được sản phẩm không?",
            answer:
              "Không. Anh/chị xem sản phẩm, nội dung và gửi yêu cầu báo giá mà không cần hợp đồng. Tài khoản doanh nghiệp chỉ cần khi muốn nhận chính sách báo giá riêng hoặc giao dịch định kỳ với nhà cung cấp.",
          },
        ],
      },
    },
    {
      id: "sec-cta12",
      type: "cta12",
      schemaVersion: "2.1",
      enabled: true,
      order: 12,
      content: {
        eyebrow: "Liên hệ",
        titlePrefix: "Để lại thông tin,",
        titleAccent: "chuyên viên gọi lại trong giờ làm việc.",
        subtitle: "Hoặc liên hệ trực tiếp nhà cung cấp:",
        nameLabel: "Họ và tên",
        emailLabel: "Email công việc",
        phoneLabel: "Số điện thoại hoặc nhu cầu",
        pdpTitle: "Chính sách bảo vệ dữ liệu cá nhân",
        pdpSubtitle: "Đính kèm · 13 điều · áp dụng khi anh/chị gửi thông tin trên FOOD2BIZ",
        pdpConsentText:
          "Tôi đồng ý cho FOOD2BIZ dùng thông tin này để liên hệ tư vấn theo Chính Sách Bảo Vệ Dữ Liệu Cá Nhân (bắt buộc)",
        marketingConsentText:
          "Tôi đồng ý nhận thông tin sản phẩm mới qua Zalo, email (không bắt buộc)",
        submitLabel: "Gửi thông tin",
        successTitle: "Đã ghi nhận thông tin liên hệ",
        successDescription: "Chuyên viên FOOD2BIZ sẽ gọi lại cho anh/chị trong giờ làm việc.",
      },
    },
  ],
};
