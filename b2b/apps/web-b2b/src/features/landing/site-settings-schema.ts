// Schema CMS-Ready cho Website Settings tập trung (Header v39, Footer v39, Mega-Menu,
// Branding, SEO, Floating Contact Widget Phone/Zalo & điểm vào Dashboard 11 mô hình).
// - Không nhúng raw HTML/JS từ CMS.
// - Validate URL an toàn (chặn javascript:, data:, vbscript:).
// - Giữ nguyên điểm vào đăng nhập (/dang-nhap), đăng ký (/dang-ky), tài khoản (/tai-khoan).
import { z } from "zod";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const safeHrefSchema = z
  .string()
  .min(1)
  .max(500)
  .refine((val) => {
    const trimmed = val.trim().toLowerCase();
    if (
      trimmed.startsWith("javascript:") ||
      trimmed.startsWith("data:") ||
      trimmed.startsWith("vbscript:")
    ) {
      return false;
    }
    return (
      trimmed.startsWith("/") ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("http://") ||
      trimmed.startsWith("tel:") ||
      trimmed.startsWith("mailto:")
    );
  }, "URL không hợp lệ hoặc không được phép.");

export const safeImageUrlSchema = z
  .string()
  .min(1)
  .max(1000)
  .refine((val) => {
    const trimmed = val.trim().toLowerCase();
    if (trimmed.startsWith("javascript:") || trimmed.startsWith("data:")) return false;
    return trimmed.startsWith("/") || trimmed.startsWith("https://");
  }, "Đường dẫn ảnh phải bắt đầu bằng / hoặc https://");

export const NavLinkItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(80),
  href: safeHrefSchema,
  description: z.string().max(180).optional(),
  enabled: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

export const MegaSolutionItemSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  summary: z.string().min(1),
  href: safeHrefSchema,
  group: z.enum(["retail", "horeca", "partner"]),
  imageUrl: safeImageUrlSchema,
  enabled: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

export const ContactChannelSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["phone", "zalo"]),
  label: z.string().min(1).max(80),
  subtitle: z.string().max(120).optional(),
  value: z
    .string()
    .min(3)
    .max(240)
    .refine((val) => {
      const lower = val.trim().toLowerCase();
      return (
        !lower.startsWith("javascript:") &&
        !lower.startsWith("data:") &&
        !lower.startsWith("vbscript:")
      );
    }, "Giá trị liên hệ không hợp lệ."),
  enabled: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

export const ContactWidgetConfigSchema = z.object({
  enabled: z.boolean().default(true),
  position: z.enum(["bottom-right", "bottom-left"]).default("bottom-right"),
  buttonLabel: z.string().min(1).max(40).default("Liên hệ"),
  panelTitle: z.string().min(1).max(80).default("Hotline hỗ trợ"),
  panelSubtitle: z
    .string()
    .max(160)
    .default("1 đầu mối liên hệ duy nhất (gọi điện hoặc nhắn Zalo)."),
  channels: z.array(ContactChannelSchema),
});

export const AiWidgetConfigSchema = z.object({
  enabled: z.boolean().default(true),
  name: z.string().min(1).max(40).default("BIZZI AI"),
  tagline: z.string().min(1).max(120).default("Trợ lý tìm nguồn hàng & quy cách B2B"),
  placeholder: z
    .string()
    .min(1)
    .max(160)
    .default("Hỏi BIZZI: thịt hộp, dầu ô-liu, nước ép, quy cách thùng…"),
  quickPrompts: z.array(z.string().min(1).max(160)).max(6),
});

export const SiteSettingsSchema = z.object({
  schemaVersion: z.string().default("site-settings-2.1"),
  branding: z.object({
    siteName: z.string().min(1).max(60),
    logoMark: z.string().min(1).max(8),
    logoUrl: safeImageUrlSchema.optional(),
    footerLogoUrl: safeImageUrlSchema.optional(),
    tagline: z.string().min(1).max(80),
    faviconPath: z.string().min(1).default("/favicon.ico"),
  }),
  seo: z.object({
    defaultTitle: z.string().min(1).max(120),
    defaultDescription: z.string().min(1).max(320),
  }),
  header: z.object({
    searchPlaceholder: z.string().min(1),
    searchSuggestions: z.array(z.string().min(1)).max(8),
    accountLabel: z.string().min(1),
    loginHref: safeHrefSchema,
    registerLabel: z.string().min(1),
    registerHref: safeHrefSchema,
    accountHref: safeHrefSchema,
    primaryCtaLabel: z.string().min(1),
    primaryCtaHref: safeHrefSchema,
    megaSolutions: z.array(MegaSolutionItemSchema).min(1),
    mobileNavLinks: z.array(NavLinkItemSchema).min(1),
  }),
  footer: z.object({
    summaryPrefix: z.string().min(1),
    partnerCardTitle: z.string().min(1),
    partnerCardBody: z.string().min(1),
    partnerCardCtaLabel: z.string().min(1),
    partnerCardCtaHref: safeHrefSchema,
    catalogLinks: z.array(NavLinkItemSchema).min(1),
    solutionLinks: z.array(NavLinkItemSchema).min(1),
    legalNotice: z.string().min(1),
  }),
  contactWidget: ContactWidgetConfigSchema,
  aiWidget: AiWidgetConfigSchema.default({
    enabled: true,
    name: "BIZZI AI",
    tagline: "Trợ lý tìm nguồn hàng & quy cách B2B",
    placeholder: "Hỏi BIZZI: thịt hộp, dầu ô-liu, nước ép, quy cách thùng…",
    quickPrompts: [
      "Tìm mã thịt hộp & đồ hộp bán chạy cho siêu thị mini",
      "Gợi ý danh mục dầu ô-liu & gia vị cho nhà hàng Âu",
      "Nước ép & nguyên liệu pha chế cho quán café",
      "Cách chọn sản phẩm chính ngạch có đủ hồ sơ công bố",
    ],
  }),
});

export type SiteSettingsConfig = z.infer<typeof SiteSettingsSchema>;
export type MegaSolutionItem = z.infer<typeof MegaSolutionItemSchema>;
export type ContactChannel = z.infer<typeof ContactChannelSchema>;
export type ContactWidgetConfig = z.infer<typeof ContactWidgetConfigSchema>;
export type AiWidgetConfig = z.infer<typeof AiWidgetConfigSchema>;

/** Chuẩn hóa href điều hướng an toàn cho kênh Phone (`tel:...`) và Zalo (`https://zalo.me/...`). */
export function resolveContactHref(channel: Pick<ContactChannel, "type" | "value">): string {
  const raw = channel.value.trim();
  if (channel.type === "phone") {
    const cleaned = raw.replace(/^tel:/i, "").replace(/[^\d+]/g, "");
    return `tel:${cleaned}`;
  }
  if (/^https:\/\/(?:oa\.)?zalo\.me\/.+/i.test(raw)) {
    return raw;
  }
  const digits = raw.replace(/[^\d]/g, "");
  return `https://zalo.me/${digits}`;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsConfig = {
  schemaVersion: "site-settings-2.0",
  branding: {
    siteName: SITE_NAME,
    logoMark: "F2B",
    logoUrl: "/images/v39/img/logo-food2biz.webp",
    footerLogoUrl: "/images/v39/img/logo-food2biz-w.webp",
    tagline: "SÀN B2B THỰC PHẨM",
    faviconPath: "/favicon.ico",
  },
  seo: {
    defaultTitle: `${SITE_NAME} — Sàn B2B thực phẩm cho cửa hàng, quán ăn, nhà hàng, khách sạn, đại lý`,
    defaultDescription: SITE_DESCRIPTION,
  },
  header: {
    searchPlaceholder: "Tìm theo tên sản phẩm, thương hiệu (Tulip, Monini, Malee...)",
    searchSuggestions: ["Tulip", "Monini", "Malee", "Biondi", "Jif"],
    accountLabel: "Tài khoản",
    loginHref: "/dang-nhap",
    registerLabel: "Đăng ký",
    registerHref: "/dang-ky",
    accountHref: "/tai-khoan",
    primaryCtaLabel: "Báo giá",
    primaryCtaHref: "/bao-gia",
    megaSolutions: [
      {
        code: "tap-hoa",
        label: "Cửa hàng tạp hóa",
        summary: "Vốn gọn · dễ bán · đủ hóa đơn VAT",
        href: "/giai-phap/tap-hoa",
        group: "retail",
        imageUrl: "/images/v39/img24/taphoa-hero.jpg",
        enabled: true,
        order: 0,
      },
      {
        code: "sieu-thi-mini",
        label: "Siêu thị mini",
        summary: "Danh mục và kệ hàng cho cửa hàng tiện lợi",
        href: "/giai-phap/sieu-thi-mini",
        group: "retail",
        imageUrl: "/images/v39/img24/hero-stm.jpg",
        enabled: true,
        order: 1,
      },
      {
        code: "me-be",
        label: "Mẹ thông thái",
        summary: "Dầu ô liu, nước ép, bơ đậu phộng cho gia đình",
        href: "/giai-phap/me-be",
        group: "retail",
        imageUrl: "/images/v39/img24/hero-mebe.jpg",
        enabled: true,
        order: 2,
      },
      {
        code: "nhap-khau",
        label: "Siêu thị tư nhân & Cửa hàng nhập khẩu",
        summary: "Hàng Âu – Mỹ · quà biếu · đủ hồ sơ công bố",
        href: "/giai-phap/nhap-khau",
        group: "retail",
        imageUrl: "/images/v39/img24/hero-nk.jpg",
        enabled: true,
        order: 3,
      },
      {
        code: "nha-hang",
        label: "Nhà hàng · Quán ăn",
        summary: "Quy cách lớn · định lượng từng món",
        href: "/giai-phap/nha-hang",
        group: "horeca",
        imageUrl: "/images/v39/img24/horeca.jpg",
        enabled: true,
        order: 4,
      },
      {
        code: "cafe",
        label: "Quán café · Trà",
        summary: "Nguyên liệu pha chế · món theo mùa",
        href: "/giai-phap/cafe",
        group: "horeca",
        imageUrl: "/images/v39/img24/hero-cafe.jpg",
        enabled: true,
        order: 5,
      },
      {
        code: "khach-san",
        label: "Khách sạn · Resort",
        summary: "Nguyên liệu buffet · truy xuất nguồn gốc",
        href: "/giai-phap/khach-san",
        group: "horeca",
        imageUrl: "/images/v39/img24/hero-ks.jpg",
        enabled: true,
        order: 6,
      },
      {
        code: "bep-an",
        label: "Bếp ăn công nghiệp",
        summary: "Định lượng theo suất · nhập theo tuần",
        href: "/giai-phap/bep-an",
        group: "horeca",
        imageUrl: "/images/v39/img24/hero-bep.jpg",
        enabled: true,
        order: 7,
      },
      {
        code: "dai-ly",
        label: "Đại lý · Nhà phân phối",
        summary: "Nhập theo sell-out · độ phủ điểm bán",
        href: "/giai-phap/dai-ly",
        group: "partner",
        imageUrl: "/images/v39/img24/hero-dl.jpg",
        enabled: true,
        order: 8,
      },
      {
        code: "chuyen-gia-khu-vuc",
        label: "Chuyên gia Phát triển Khu vực",
        summary: "Phát triển điểm bán khu vực · Đồng hành cùng FOOD2BIZ",
        href: "/dang-ky?loai=chuyen-gia-khu-vuc",
        group: "partner",
        imageUrl: "/images/v39/img24/hero-cg.jpg",
        enabled: true,
        order: 9,
      },
      {
        code: "nha-may",
        label: "Nhà máy · Nhãn hàng",
        summary: "Đưa sản phẩm lên FOOD2BIZ · mở rộng kênh phân phối",
        href: "/dang-ky?loai=nha-may",
        group: "partner",
        imageUrl: "/images/v39/img24/hero-nm.jpg",
        enabled: true,
        order: 10,
      },
    ],
    mobileNavLinks: [
      { id: "m-sp", label: "Sản phẩm (130 mã)", href: "/san-pham", enabled: true, order: 0 },
      { id: "m-dm", label: "13 Ngành hàng", href: "/danh-muc", enabled: true, order: 1 },
      { id: "m-gp", label: "Giải pháp theo ngành", href: "/giai-phap", enabled: true, order: 2 },
      {
        id: "m-ec",
        label: "eCatalogue theo mô hình",
        href: "/ecatalogue",
        enabled: true,
        order: 3,
      },
      { id: "m-ct", label: "Công thức tham khảo", href: "/cong-thuc", enabled: true, order: 4 },
      {
        id: "m-gat",
        label: "Góc Ẩm Thực & Bản tin",
        href: "/goc-am-thuc",
        enabled: true,
        order: 5,
      },
      {
        id: "m-tk",
        label: "Tài khoản",
        href: "/tai-khoan",
        enabled: true,
        order: 6,
      },
      { id: "m-lh", label: "Liên hệ tư vấn", href: "/lien-he", enabled: true, order: 7 },
    ],
  },
  footer: {
    summaryPrefix:
      "Sàn B2B thực phẩm cho cửa hàng, quán ăn, nhà hàng, khách sạn và đại lý. Nhà cung cấp đầu tiên:",
    partnerCardTitle: "Trở thành đối tác phân phối · Chuyên gia Phát triển Khu vực",
    partnerCardBody: "Chính sách đại lý, Chuyên gia Phát triển Khu vực và bộ công cụ bán hàng.",
    partnerCardCtaLabel: "Xem chương trình đối tác",
    partnerCardCtaHref: "/dang-ky",
    catalogLinks: [
      { id: "f-sp", label: "Danh mục sản phẩm", href: "/san-pham", enabled: true, order: 0 },
      {
        id: "f-rank",
        label: "Xếp hạng theo dữ liệu nhập hàng",
        href: "/san-pham",
        enabled: true,
        order: 1,
      },
      {
        id: "f-mgh",
        label: "Mở gian hàng trên FOOD2BIZ",
        href: "/#lien-he",
        enabled: true,
        order: 2,
      },
      {
        id: "f-ec",
        label: "eCatalogue theo mô hình",
        href: "/ecatalogue",
        enabled: true,
        order: 3,
      },
      {
        id: "f-ct",
        label: "Công thức tham khảo",
        href: "/cong-thuc",
        enabled: true,
        order: 4,
      },
      { id: "f-bg", label: "Yêu cầu báo giá", href: "/#lien-he", enabled: true, order: 5 },
      { id: "f-lh", label: "Chính sách & liên hệ B2B", href: "/lien-he", enabled: true, order: 6 },
    ],
    solutionLinks: [
      {
        id: "s-th",
        label: "Cửa hàng tạp hóa",
        href: "/giai-phap/tap-hoa",
        enabled: true,
        order: 0,
      },
      {
        id: "s-dl",
        label: "Đại lý · Nhà phân phối",
        href: "/giai-phap/dai-ly",
        enabled: true,
        order: 1,
      },
      {
        id: "s-nk",
        label: "Siêu thị tư nhân & Nhập khẩu",
        href: "/giai-phap/nhap-khau",
        enabled: true,
        order: 2,
      },
      {
        id: "s-stm",
        label: "Siêu thị mini",
        href: "/giai-phap/sieu-thi-mini",
        enabled: true,
        order: 3,
      },
      { id: "s-mb", label: "Mẹ thông thái", href: "/giai-phap/me-be", enabled: true, order: 4 },
      {
        id: "s-nh",
        label: "Nhà hàng · Quán ăn",
        href: "/giai-phap/nha-hang",
        enabled: true,
        order: 5,
      },
      {
        id: "s-ks",
        label: "Khách sạn · Resort",
        href: "/giai-phap/khach-san",
        enabled: true,
        order: 6,
      },
      { id: "s-cf", label: "Quán café · Trà", href: "/giai-phap/cafe", enabled: true, order: 7 },
      {
        id: "s-ba",
        label: "Bếp ăn công nghiệp",
        href: "/giai-phap/bep-an",
        enabled: true,
        order: 8,
      },
    ],
    legalNotice: "Thông tin công khai theo quy định — chính sách riêng hiện trong tài khoản B2B.",
  },
  contactWidget: {
    enabled: true,
    position: "bottom-right",
    buttonLabel: "Liên hệ",
    panelTitle: "Liên hệ Đồng Thắng",
    panelSubtitle: "Hotline & Zalo: 0353 325 353",
    channels: [
      {
        id: "dt-phone",
        type: "phone",
        label: "Gọi Đồng Thắng",
        subtitle: "0353 325 353 · Tư vấn & báo giá",
        value: "0353 325 353",
        enabled: true,
        order: 0,
      },
      {
        id: "dt-zalo",
        type: "zalo",
        label: "Zalo Đồng Thắng",
        subtitle: "Nhắn Zalo 0353 325 353",
        value: "0353 325 353",
        enabled: true,
        order: 1,
      },
    ],
  },
  aiWidget: {
    enabled: true,
    name: "BIZZI AI",
    tagline: "Trợ lý tìm nguồn hàng & quy cách B2B",
    placeholder: "Hỏi BIZZI: thịt hộp, dầu ô-liu, nước ép, quy cách thùng…",
    quickPrompts: [
      "Tìm mã thịt hộp & đồ hộp bán chạy cho siêu thị mini",
      "Gợi ý danh mục dầu ô-liu & gia vị cho nhà hàng Âu",
      "Nước ép & nguyên liệu pha chế cho quán café",
      "Cách chọn sản phẩm chính ngạch có đủ hồ sơ công bố",
    ],
  },
};
