// Schema CMS-Ready cho Website Settings tập trung (Header, Footer, Mega-Menu, Branding, SEO, Floating Contact Widget).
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
  group: z.enum(["retail", "horeca"]),
  imageUrl: safeImageUrlSchema,
  enabled: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

export const ContactChannelSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["phone", "zalo"]),
  label: z.string().min(1).max(80),
  subtitle: z.string().max(120).optional(),
  /** Với phone: số điện thoại (vd. "0344 340 044"). Với zalo: số điện thoại hoặc link https://zalo.me/... */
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
  panelTitle: z.string().min(1).max(80).default("Liên hệ nhanh"),
  panelSubtitle: z
    .string()
    .max(160)
    .default("Chọn gọi điện trực tiếp hoặc mở Zalo để trao đổi cùng chuyên viên."),
  channels: z.array(ContactChannelSchema),
});

export const SiteSettingsSchema = z.object({
  schemaVersion: z.string().default("site-settings-1.1"),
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
});

export type SiteSettingsConfig = z.infer<typeof SiteSettingsSchema>;
export type MegaSolutionItem = z.infer<typeof MegaSolutionItemSchema>;
export type ContactChannel = z.infer<typeof ContactChannelSchema>;
export type ContactWidgetConfig = z.infer<typeof ContactWidgetConfigSchema>;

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
  schemaVersion: "site-settings-1.1",
  branding: {
    siteName: SITE_NAME,
    logoMark: "F2B",
    logoUrl: "/images/v17/logo-food2biz.webp",
    footerLogoUrl: "/images/v17/logo-food2biz-w.webp",
    tagline: "THỰC PHẨM NHẬP KHẨU B2B",
    faviconPath: "/favicon.ico",
  },
  seo: {
    defaultTitle: `${SITE_NAME} — Thực phẩm nhập khẩu chính ngạch cho kinh doanh F&B`,
    defaultDescription: SITE_DESCRIPTION,
  },
  header: {
    searchPlaceholder: "Tìm theo tên sản phẩm, thương hiệu (Tulip, Monini, Malee...)",
    searchSuggestions: ["Tulip", "Monini", "Malee", "Biondi", "Jif"],
    accountLabel: "Tài khoản",
    loginHref: "/dang-nhap",
    registerLabel: "Đăng ký đối tác",
    registerHref: "/dang-ky",
    accountHref: "/tai-khoan",
    primaryCtaLabel: "Nhận tư vấn",
    primaryCtaHref: "/#dat-hang",
    megaSolutions: [
      {
        code: "tap-hoa",
        label: "Cửa hàng tạp hóa",
        summary: "Vốn gọn · dễ bán · đủ hóa đơn VAT",
        href: "/giai-phap/tap-hoa",
        group: "retail",
        imageUrl:
          "https://images.unsplash.com/photo-1759860002165-f059bfcee759?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 0,
      },
      {
        code: "sieu-thi-mini",
        label: "Siêu thị mini",
        summary: "Mã quay vòng ổn định · chuẩn dữ liệu POS",
        href: "/giai-phap/sieu-thi-mini",
        group: "retail",
        imageUrl:
          "https://images.unsplash.com/photo-1760776140488-32fcfab4066a?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 1,
      },
      {
        code: "me-be",
        label: "Mẹ & Bé",
        summary: "Dầu ô liu, nước ép, bơ đậu phộng cho gia đình",
        href: "/giai-phap/me-be",
        group: "retail",
        imageUrl:
          "https://images.unsplash.com/photo-1753354868403-bb9e04e74668?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 2,
      },
      {
        code: "nhap-khau",
        label: "Cửa hàng nhập khẩu",
        summary: "Hàng Âu – Mỹ · quà biếu · đủ hồ sơ công bố",
        href: "/giai-phap/nhap-khau",
        group: "retail",
        imageUrl:
          "https://images.unsplash.com/photo-1545601445-4d6a0a0565f0?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 3,
      },
      {
        code: "nha-hang",
        label: "Nhà hàng · Quán ăn",
        summary: "Quy cách lớn · tính giá vốn từng món",
        href: "/giai-phap/nha-hang",
        group: "horeca",
        imageUrl:
          "https://images.unsplash.com/photo-1785068540682-6917367db28e?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 4,
      },
      {
        code: "cafe",
        label: "Quán café · Trà",
        summary: "Nguyên liệu pha chế · định lượng từng ly",
        href: "/giai-phap/cafe",
        group: "horeca",
        imageUrl:
          "https://images.unsplash.com/photo-1595475038705-1af15f928681?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 5,
      },
      {
        code: "khach-san",
        label: "Khách sạn · Resort",
        summary: "Nguyên liệu buffet · truy xuất nguồn gốc",
        href: "/giai-phap/khach-san",
        group: "horeca",
        imageUrl:
          "https://images.unsplash.com/photo-1722477936580-84aa10762b0b?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 6,
      },
      {
        code: "bep-an",
        label: "Bếp ăn công nghiệp",
        summary: "Định lượng theo suất · cung ứng định kỳ",
        href: "/giai-phap/bep-an",
        group: "horeca",
        imageUrl:
          "https://images.unsplash.com/photo-1790156590687-67df79df68fa?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 7,
      },
      {
        code: "dai-ly",
        label: "Đại lý · Nhà phân phối",
        summary: "Độ phủ điểm bán · hỗ trợ chứng từ",
        href: "/giai-phap/dai-ly",
        group: "horeca",
        imageUrl:
          "https://images.unsplash.com/photo-1553413077-190dd305871c?w=720&q=72&auto=format&fit=crop",
        enabled: true,
        order: 8,
      },
    ],
    mobileNavLinks: [
      { id: "m-prod", label: "Sản phẩm nhập khẩu", href: "/san-pham", enabled: true, order: 0 },
      { id: "m-cat", label: "13 Ngành hàng", href: "/danh-muc", enabled: true, order: 1 },
      { id: "m-sol", label: "Giải pháp theo mô hình", href: "/giai-phap", enabled: true, order: 2 },
      {
        id: "m-ecat",
        label: "eCatalogue theo mô hình",
        href: "/ecatalogue",
        enabled: true,
        order: 3,
      },
      {
        id: "m-rec",
        label: "Công thức chuẩn định lượng",
        href: "/cong-thuc",
        enabled: true,
        order: 4,
      },
      { id: "m-art", label: "Góc Ẩm Thực", href: "/goc-am-thuc", enabled: true, order: 5 },
      {
        id: "m-contact",
        label: "Liên hệ 2 nhà nhập khẩu",
        href: "/lien-he",
        enabled: true,
        order: 6,
      },
      { id: "m-login", label: "Đăng nhập đối tác", href: "/dang-nhap", enabled: true, order: 7 },
      { id: "m-reg", label: "Đăng ký tài khoản B2B", href: "/dang-ky", enabled: true, order: 8 },
    ],
  },
  footer: {
    summaryPrefix:
      "Nền tảng thông tin thực phẩm nhập khẩu chính ngạch dành cho điểm bán lẻ, bếp chuyên nghiệp và đối tác phân phối từ",
    partnerCardTitle: "Hợp tác phân phối · Chuyên gia Phát triển Khu vực",
    partnerCardBody:
      "Thông tin hợp tác đại lý, nhà phân phối và nhà máy cung ứng thực phẩm nhập khẩu.",
    partnerCardCtaLabel: "Xem chương trình hợp tác",
    partnerCardCtaHref: "/lien-he",
    catalogLinks: [
      { id: "f-prod", label: "Danh mục sản phẩm", href: "/san-pham", enabled: true, order: 0 },
      { id: "f-cat", label: "13 Ngành hàng nhập khẩu", href: "/danh-muc", enabled: true, order: 1 },
      {
        id: "f-ecat",
        label: "eCatalogue theo mô hình",
        href: "/ecatalogue",
        enabled: true,
        order: 2,
      },
      {
        id: "f-rec",
        label: "Công thức chuẩn định lượng",
        href: "/cong-thuc",
        enabled: true,
        order: 3,
      },
      { id: "f-art", label: "Góc Ẩm Thực", href: "/goc-am-thuc", enabled: true, order: 4 },
      {
        id: "f-contact",
        label: "Thông tin liên hệ & hỗ trợ",
        href: "/lien-he",
        enabled: true,
        order: 5,
      },
    ],
    solutionLinks: [
      {
        id: "fs-th",
        label: "Cửa hàng tạp hóa",
        href: "/giai-phap/tap-hoa",
        enabled: true,
        order: 0,
      },
      {
        id: "fs-mm",
        label: "Siêu thị mini",
        href: "/giai-phap/sieu-thi-mini",
        enabled: true,
        order: 1,
      },
      {
        id: "fs-nk",
        label: "Cửa hàng nhập khẩu",
        href: "/giai-phap/nhap-khau",
        enabled: true,
        order: 2,
      },
      { id: "fs-mb", label: "Shop Mẹ & Bé", href: "/giai-phap/me-be", enabled: true, order: 3 },
      {
        id: "fs-nh",
        label: "Nhà hàng · Quán ăn",
        href: "/giai-phap/nha-hang",
        enabled: true,
        order: 4,
      },
      { id: "fs-cf", label: "Quán café · Trà", href: "/giai-phap/cafe", enabled: true, order: 5 },
      {
        id: "fs-ks",
        label: "Khách sạn · Resort",
        href: "/giai-phap/khach-san",
        enabled: true,
        order: 6,
      },
      {
        id: "fs-dl",
        label: "Đại lý · Nhà phân phối",
        href: "/giai-phap/dai-ly",
        enabled: true,
        order: 7,
      },
    ],
    legalNotice: "Thông tin sản phẩm nhập khẩu chính ngạch — không công khai giá bán trực tuyến.",
  },
  contactWidget: {
    enabled: true,
    position: "bottom-right",
    buttonLabel: "Liên hệ",
    panelTitle: "Liên hệ nhanh",
    panelSubtitle: "Gọi điện hoặc mở Zalo trực tiếp với đội ngũ nhập khẩu chính ngạch.",
    channels: [
      {
        id: "phone-pkg",
        type: "phone",
        label: "Gọi Phát Kiến Gia",
        subtitle: "0344 340 044 · Hotline giờ làm việc",
        value: "0344340044",
        enabled: true,
        order: 0,
      },
      {
        id: "zalo-pkg",
        type: "zalo",
        label: "Nhắn Zalo Phát Kiến Gia",
        subtitle: "Mở Zalo 0344 340 044",
        value: "https://zalo.me/0344340044",
        enabled: true,
        order: 1,
      },
      {
        id: "phone-dt",
        type: "phone",
        label: "Gọi Đồng Thắng",
        subtitle: "0353 325 353 · Hotline giờ làm việc",
        value: "0353325353",
        enabled: true,
        order: 2,
      },
      {
        id: "zalo-dt",
        type: "zalo",
        label: "Nhắn Zalo Đồng Thắng",
        subtitle: "Mở Zalo 0353 325 353",
        value: "https://zalo.me/0353325353",
        enabled: true,
        order: 3,
      },
    ],
  },
};
