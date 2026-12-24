import type { ProductSummary } from "@fudii/api-client";
import { resolveCutoutImageUrl } from "@/features/catalog/product-color";

export interface GallerySkuItem {
  code: string;
  slug: string;
  name: string;
  brand: string;
  imageUrl: string;
}

export interface CategoryPalette {
  /** Rich multi-stop studio background gradient tailored for packaging contrast */
  bgGradient: string;
  /** Warm radial spotlight directly behind the 5-product hero cluster */
  spotlightColor: string;
  /** Subtle accent color for SKU count pill & active highlights */
  accentColor: string;
  /** Subtle card border highlight on center expansion */
  borderColor: string;
}

export interface VerticalGalleryCategory {
  slug: string;
  name: string;
  count: number;
  brands: string[];
  brandsLabel: string;
  leadProduct: string | null;
  href: string;
  palette: CategoryPalette;
  skus: GallerySkuItem[];
}

/**
 * Curated luxury food-advertising studio backdrop palettes per category slug.
 * Each palette is calibrated to contrast crisply against real SKU packaging colors.
 */
export const CATEGORY_STUDIO_PALETTES: Record<string, CategoryPalette> = {
  thit: {
    bgGradient: "linear-gradient(135deg, #281018 0%, #581D2B 52%, #862B3A 100%)",
    spotlightColor: "rgba(255, 206, 128, 0.42)",
    accentColor: "#FCD34D",
    borderColor: "rgba(252, 211, 77, 0.34)",
  },
  nuocep: {
    bgGradient: "linear-gradient(135deg, #092B27 0%, #135147 52%, #1D7564 100%)",
    spotlightColor: "rgba(255, 232, 163, 0.38)",
    accentColor: "#6EE7B7",
    borderColor: "rgba(110, 231, 183, 0.34)",
  },
  xot: {
    bgGradient: "linear-gradient(135deg, #0B1B3E 0%, #153573 52%, #204E9F 100%)",
    spotlightColor: "rgba(255, 241, 198, 0.4)",
    accentColor: "#93C5FD",
    borderColor: "rgba(147, 197, 253, 0.36)",
  },
  spread: {
    bgGradient: "linear-gradient(135deg, #2D180C 0%, #5E3318 52%, #8B4E24 100%)",
    spotlightColor: "rgba(255, 222, 166, 0.4)",
    accentColor: "#FDBA74",
    borderColor: "rgba(253, 186, 116, 0.34)",
  },
  haisan: {
    bgGradient: "linear-gradient(135deg, #082338 0%, #0F4466 52%, #186892 100%)",
    spotlightColor: "rgba(186, 236, 255, 0.36)",
    accentColor: "#7DD3FC",
    borderColor: "rgba(125, 211, 252, 0.34)",
  },
  dau: {
    bgGradient: "linear-gradient(135deg, #232A16 0%, #435027 52%, #637338 100%)",
    spotlightColor: "rgba(255, 238, 178, 0.4)",
    accentColor: "#D9F99D",
    borderColor: "rgba(217, 249, 157, 0.34)",
  },
  xotmy: {
    bgGradient: "linear-gradient(135deg, #321218 0%, #652129 52%, #92323A 100%)",
    spotlightColor: "rgba(255, 224, 182, 0.4)",
    accentColor: "#FCA5A5",
    borderColor: "rgba(252, 165, 165, 0.34)",
  },
  cotdua: {
    bgGradient: "linear-gradient(135deg, #0C281F 0%, #184C3A 52%, #246E53 100%)",
    spotlightColor: "rgba(255, 248, 224, 0.42)",
    accentColor: "#A7F3D0",
    borderColor: "rgba(167, 243, 208, 0.34)",
  },
  pizza: {
    bgGradient: "linear-gradient(135deg, #181A24 0%, #2C3042 52%, #444A64 100%)",
    spotlightColor: "rgba(255, 198, 134, 0.38)",
    accentColor: "#FDE68A",
    borderColor: "rgba(253, 230, 138, 0.32)",
  },
  phache: {
    bgGradient: "linear-gradient(135deg, #2D1B0D 0%, #5B3817 52%, #875622 100%)",
    spotlightColor: "rgba(255, 232, 168, 0.42)",
    accentColor: "#FDE047",
    borderColor: "rgba(253, 224, 71, 0.34)",
  },
  rau: {
    bgGradient: "linear-gradient(135deg, #102916 0%, #1E4D29 52%, #2C703B 100%)",
    spotlightColor: "rgba(255, 236, 160, 0.4)",
    accentColor: "#BEF264",
    borderColor: "rgba(190, 242, 100, 0.34)",
  },
  traicay: {
    bgGradient: "linear-gradient(135deg, #2B122A 0%, #54204E 52%, #7D3070 100%)",
    spotlightColor: "rgba(255, 219, 178, 0.42)",
    accentColor: "#F9A8D4",
    borderColor: "rgba(249, 168, 212, 0.34)",
  },
  pasta: {
    bgGradient: "linear-gradient(135deg, #0E2046 0%, #1B3B7B 52%, #2656AC 100%)",
    spotlightColor: "rgba(255, 229, 158, 0.42)",
    accentColor: "#FCD34D",
    borderColor: "rgba(252, 211, 77, 0.36)",
  },
};

const DEFAULT_PALETTE: CategoryPalette = {
  bgGradient: "linear-gradient(135deg, #0D1E42 0%, #183675 55%, #2350A8 100%)",
  spotlightColor: "rgba(255, 232, 180, 0.38)",
  accentColor: "#93C5FD",
  borderColor: "rgba(147, 197, 253, 0.34)",
};

/** Preferred iconic hero SKU code per category for center spotlight consistency */
const PREFERRED_HERO_CODE: Record<string, string> = {
  thit: "5762385161237",
  nuocep: "8853333017717",
  xot: "8886467031311",
  spread: "051500255162",
  haisan: "8852021330039",
  dau: "80053828",
  xotmy: "9556191062378",
  cotdua: "016229001711",
  pizza: "4001724818908",
  phache: "8935133514808",
  rau: "072810203308",
  traicay: "5201065013539",
  pasta: "9310155008433",
};

/**
 * Curated fallback 5 transparent-cutout SKUs per category (used when backend API is offline
 * or in SSR unit tests). Every single image path maps to a real verified transparent WebP cutout.
 */
const FALLBACK_CATEGORY_SKUS: Record<string, readonly GallerySkuItem[]> = {
  thit: [
    {
      code: "5762385161237",
      slug: "thit-heo-hop-pork-luncheon-meat-tulip-340-g",
      name: "Thịt Heo Hộp Pork Luncheon Meat Tulip 340 g",
      brand: "Tulip",
      imageUrl: "/images/products-cutout/5762385161237.webp",
    },
    {
      code: "037600596626",
      slug: "thit-heo-hop-classic-spam-340-g",
      name: "Thịt Heo Hộp Classic SPAM 340 g",
      brand: "SPAM",
      imageUrl: "/images/products-cutout/037600596626.webp",
    },
    {
      code: "5707196180251",
      slug: "thit-ga-hop-tulip-340-g",
      name: "Thịt Gà Hộp Tulip 340 g",
      brand: "Tulip",
      imageUrl: "/images/products-cutout/5707196180251.webp",
    },
    {
      code: "037600596633",
      slug: "thit-heo-hop-less-sodium-spam-340-g",
      name: "Thịt Heo Hộp Less Sodium SPAM 340 g",
      brand: "SPAM",
      imageUrl: "/images/products-cutout/037600596633.webp",
    },
    {
      code: "5762385062022",
      slug: "pate-heo-hop-tulip-125-g",
      name: "Pate Heo Hộp Tulip 125 g",
      brand: "Tulip",
      imageUrl: "/images/products-cutout/5762385062022.webp",
    },
  ],
  nuocep: [
    {
      code: "8853333017717",
      slug: "nuoc-ep-hon-hop-dau-tay-va-nho-trang-malee-tropical-1-l",
      name: "Nước Ép Dâu Tây & Nho Trắng Malee 1 L",
      brand: "Malee",
      imageUrl: "/images/products-cutout/8853333017717.webp",
    },
    {
      code: "8853333014945",
      slug: "nuoc-ep-cam-hon-hop-co-tep-cam-malee-1-l",
      name: "Nước Ép Cam Có Tép Cam Malee 1 L",
      brand: "Malee",
      imageUrl: "/images/products-cutout/8853333014945.webp",
    },
    {
      code: "8853333000047",
      slug: "nuoc-ep-hon-hop-dua-va-le-malee-premium-1-l",
      name: "Nước Ép Dứa & Lê Malee Premium 1 L",
      brand: "Malee",
      imageUrl: "/images/products-cutout/8853333000047.webp",
    },
    {
      code: "8853333017779",
      slug: "nuoc-ep-hon-hop-vai-va-nho-trang-malee-tropical-1-l",
      name: "Nước Ép Vải & Nho Trắng Malee 1 L",
      brand: "Malee",
      imageUrl: "/images/products-cutout/8853333017779.webp",
    },
    {
      code: "8853333000016",
      slug: "nuoc-ep-cam-tep-cam-rau-qua-malee-signature-1-l",
      name: "Nước Ép Cam Rau Quả Malee Signature 1 L",
      brand: "Malee",
      imageUrl: "/images/products-cutout/8853333000016.webp",
    },
  ],
  xot: [
    {
      code: "8886467031311",
      slug: "xot-mayonnaise-vi-nguyen-ban-hellmann-s-220-ml",
      name: "Xốt Mayonnaise Nguyên Bản Hellmann's 220 ml",
      brand: "Hellmann's",
      imageUrl: "/images/products-cutout/8886467031311.webp",
    },
    {
      code: "016229905248",
      slug: "xot-ot-chua-ngot-aroy-d-350-g",
      name: "Xốt Ớt Chua Ngọt Aroy-D 350 g",
      brand: "Aroy-D",
      imageUrl: "/images/products-cutout/016229905248.webp",
    },
    {
      code: "4800888209795",
      slug: "xot-salad-me-rang-hellmann-s-250-ml",
      name: "Xốt Salad Mè Rang Hellmann's 250 ml",
      brand: "Hellmann's",
      imageUrl: "/images/products-cutout/4800888209795.webp",
    },
    {
      code: "4800888209801",
      slug: "xot-salad-thousand-island-hellmann-s-250-ml",
      name: "Xốt Salad Thousand Island Hellmann's 250 ml",
      brand: "Hellmann's",
      imageUrl: "/images/products-cutout/4800888209801.webp",
    },
    {
      code: "8886467031328",
      slug: "xot-mayonnaise-vi-nguyen-ban-hellmann-s-460-ml",
      name: "Xốt Mayonnaise Nguyên Bản Hellmann's 460 ml",
      brand: "Hellmann's",
      imageUrl: "/images/products-cutout/8886467031328.webp",
    },
  ],
  spread: [
    {
      code: "051500255162",
      slug: "bo-dau-phong-min-jif-454-g",
      name: "Bơ Đậu Phộng Mịn Jif 454 g",
      brand: "Jif",
      imageUrl: "/images/products-cutout/051500255162.webp",
    },
    {
      code: "051500000953",
      slug: "mut-dau-smucker-s-340-g",
      name: "Mứt Dâu Smucker's 340 g",
      brand: "Smucker's",
      imageUrl: "/images/products-cutout/051500000953.webp",
    },
    {
      code: "051500255377",
      slug: "bo-dau-phong-hat-jif-454-g",
      name: "Bơ Đậu Phộng Hạt Jif 454 g",
      brand: "Jif",
      imageUrl: "/images/products-cutout/051500255377.webp",
    },
    {
      code: "051500000847",
      slug: "mut-cam-ngot-smucker-s-340-g",
      name: "Mứt Cam Ngọt Smucker's 340 g",
      brand: "Smucker's",
      imageUrl: "/images/products-cutout/051500000847.webp",
    },
    {
      code: "051500000892",
      slug: "mut-nho-smucker-s-340-g",
      name: "Mứt Nho Smucker's 340 g",
      brand: "Smucker's",
      imageUrl: "/images/products-cutout/051500000892.webp",
    },
  ],
  haisan: [
    {
      code: "8852021330039",
      slug: "ca-ngu-sot-ca-ri-do-sealect-185-g",
      name: "Cá Ngừ Sốt Cà Ri Đỏ Sealect 185 g",
      brand: "Sealect",
      imageUrl: "/images/products-cutout/8852021330039.webp",
    },
    {
      code: "8852021330077",
      slug: "ca-ngu-sot-ca-ri-xanh-sealect-185-g",
      name: "Cá Ngừ Sốt Cà Ri Xanh Sealect 185 g",
      brand: "Sealect",
      imageUrl: "/images/products-cutout/8852021330077.webp",
    },
    {
      code: "8852021330053",
      slug: "ca-ngu-sot-ca-ri-vang-sealect-185-g",
      name: "Cá Ngừ Sốt Cà Ri Vàng Sealect 185 g",
      brand: "Sealect",
      imageUrl: "/images/products-cutout/8852021330053.webp",
    },
    {
      code: "8852021708081",
      slug: "ca-ngu-xat-khuc-ngam-dau-o-liu-sealect-150-g",
      name: "Cá Ngừ Ngâm Dầu Ô Liu Sealect 150 g",
      brand: "Sealect",
      imageUrl: "/images/products-cutout/8852021708081.webp",
    },
    {
      code: "8852021707923",
      slug: "ca-ngu-sot-ot-sealect-85-g",
      name: "Cá Ngừ Sốt Ớt Sealect 85 g",
      brand: "Sealect",
      imageUrl: "/images/products-cutout/8852021707923.webp",
    },
  ],
  dau: [
    {
      code: "80053828",
      slug: "dau-o-liu-monini-extra-virgin-500-ml",
      name: "Dầu Ô Liu Monini Extra Virgin 500 ml",
      brand: "Monini",
      imageUrl: "/images/products-cutout/80053828.webp",
    },
    {
      code: "8005510001334",
      slug: "dau-ba-oliu-pomace-olive-oil-rivano-1-l",
      name: "Dầu Bã Ôliu Pomace Rivano 1 L",
      brand: "Rivano",
      imageUrl: "/images/products-cutout/8005510001334.webp",
    },
    {
      code: "80110910",
      slug: "dau-hat-nho-monini-500-ml",
      name: "Dầu Hạt Nho Monini 500 ml",
      brand: "Monini",
      imageUrl: "/images/products-cutout/80110910.webp",
    },
    {
      code: "8005510007534",
      slug: "dau-o-liu-monini-il-mini-extra-virgin-250-ml",
      name: "Dầu Ô Liu Monini il Mini 250 ml",
      brand: "Monini",
      imageUrl: "/images/products-cutout/8005510007534.webp",
    },
    {
      code: "80053835",
      slug: "dau-o-liu-monini-extra-virgin-1-l",
      name: "Dầu Ô Liu Monini Extra Virgin 1 L",
      brand: "Monini",
      imageUrl: "/images/products-cutout/80053835.webp",
    },
  ],
  xotmy: [
    {
      code: "9556191062378",
      slug: "sup-kem-ga-campbell-s-300-g",
      name: "Súp Kem Gà Campbell's 300 g",
      brand: "Campbell's",
      imageUrl: "/images/products-cutout/9556191062378.webp",
    },
    {
      code: "9556191070106",
      slug: "sot-mi-y-ca-chua-truyen-thong-prego-300-g",
      name: "Sốt Mì Ý Cà Chua Truyền Thống Prego 300 g",
      brand: "Prego",
      imageUrl: "/images/products-cutout/9556191070106.webp",
    },
    {
      code: "8938554646035",
      slug: "xot-mi-y-pho-mai-nam-nisshin-seifun-welna-240-g",
      name: "Xốt Mì Ý Phô Mai Nấm Nisshin Welna 240 g",
      brand: "Nisshin Welna",
      imageUrl: "/images/products-cutout/8938554646035.webp",
    },
    {
      code: "9556191071035",
      slug: "sot-mi-y-carbonara-nam-prego-295-g",
      name: "Sốt Mì Ý Carbonara Nấm Prego 295 g",
      brand: "Prego",
      imageUrl: "/images/products-cutout/9556191071035.webp",
    },
    {
      code: "9556191062361",
      slug: "sup-kem-nam-campbell-s-290-g",
      name: "Súp Kem Nấm Campbell's 290 g",
      brand: "Campbell's",
      imageUrl: "/images/products-cutout/9556191062361.webp",
    },
  ],
  cotdua: [
    {
      code: "016229001711",
      slug: "nuoc-cot-dua-aroy-d-400-ml",
      name: "Nước Cốt Dừa Aroy-D 400 ml",
      brand: "Aroy-D",
      imageUrl: "/images/products-cutout/016229001711.webp",
    },
    {
      code: "8850813507003",
      slug: "nuoc-cot-dua-roi-thai-250-ml",
      name: "Nước Cốt Dừa Roi Thai 250 ml",
      brand: "Roi Thai",
      imageUrl: "/images/products-cutout/8850813507003.webp",
    },
    {
      code: "8935133519902",
      slug: "nuoc-cot-me-thanh-binh-1-2-kg",
      name: "Nước Cốt Me Thanh Bình 1,2 kg",
      brand: "Thanh Bình",
      imageUrl: "/images/products-cutout/8935133519902.webp",
    },
    {
      code: "016229906221",
      slug: "nuoc-cot-dua-aroy-d-560-ml",
      name: "Nước Cốt Dừa Aroy-D 560 ml",
      brand: "Aroy-D",
      imageUrl: "/images/products-cutout/016229906221.webp",
    },
    {
      code: "8850813507010",
      slug: "nuoc-cot-dua-roi-thai-1-l",
      name: "Nước Cốt Dừa Roi Thai 1 L",
      brand: "Roi Thai",
      imageUrl: "/images/products-cutout/8850813507010.webp",
    },
  ],
  pizza: [
    {
      code: "4001724818908",
      slug: "pizza-ristorante-4-pho-mai-dr-oetker-340-g",
      name: "Pizza Ristorante 4 Phô Mai Dr. Oetker 340 g",
      brand: "Dr. Oetker",
      imageUrl: "/images/products-cutout/4001724818908.webp",
    },
    {
      code: "4001724015451",
      slug: "pizza-ristorante-hawaii-dr-oetker-355-g",
      name: "Pizza Ristorante Hawaii Dr. Oetker 355 g",
      brand: "Dr. Oetker",
      imageUrl: "/images/products-cutout/4001724015451.webp",
    },
    {
      code: "4001724036975",
      slug: "pizza-ristorante-ca-ngu-dr-oetker-355-g",
      name: "Pizza Ristorante Cá Ngừ Dr. Oetker 355 g",
      brand: "Dr. Oetker",
      imageUrl: "/images/products-cutout/4001724036975.webp",
    },
    {
      code: "4001724041023",
      slug: "pizza-ristorante-mozzarella-dr-oetker-355-g",
      name: "Pizza Ristorante Mozzarella Dr. Oetker 355 g",
      brand: "Dr. Oetker",
      imageUrl: "/images/products-cutout/4001724041023.webp",
    },
    {
      code: "4001724040996",
      slug: "pizza-ristorante-nam-dr-oetker-365-g",
      name: "Pizza Ristorante Nấm Dr. Oetker 365 g",
      brand: "Dr. Oetker",
      imageUrl: "/images/products-cutout/4001724040996.webp",
    },
  ],
  phache: [
    {
      code: "8935133514808",
      slug: "tac-xi-muoi-thanh-binh-900-g",
      name: "Tắc Xí Muội Thanh Bình 900 g",
      brand: "Thanh Bình",
      imageUrl: "/images/products-cutout/8935133514808.webp",
    },
    {
      code: "8935133514914",
      slug: "chanh-muoi-thanh-binh-1-2-kg",
      name: "Chanh Muối Thanh Bình 1,2 kg",
      brand: "Thanh Bình",
      imageUrl: "/images/products-cutout/8935133514914.webp",
    },
    {
      code: "8935133514853",
      slug: "da-me-hat-mem-thanh-binh-900-g",
      name: "Đá Me Hạt Mềm Thanh Bình 900 g",
      brand: "Thanh Bình",
      imageUrl: "/images/products-cutout/8935133514853.webp",
    },
    {
      code: "8935133516666",
      slug: "keo-dua-la-dua-thanh-binh-300-g",
      name: "Kẹo Dừa Lá Dứa Thanh Bình 300 g",
      brand: "Thanh Bình",
      imageUrl: "/images/products-cutout/8935133516666.webp",
    },
    {
      code: "8935133513474",
      slug: "keo-dua-sau-rieng-thanh-binh-300-g",
      name: "Kẹo Dừa Sầu Riêng Thanh Bình 300 g",
      brand: "Thanh Bình",
      imageUrl: "/images/products-cutout/8935133513474.webp",
    },
  ],
  rau: [
    {
      code: "072810203308",
      slug: "bap-ngo-hat-dong-hop-ligo-410-g",
      name: "Bắp Hạt Đóng Hộp Ligo 410 g",
      brand: "Ligo",
      imageUrl: "/images/products-cutout/072810203308.webp",
    },
    {
      code: "8850035103083",
      slug: "bap-non-ngam-nuoc-muoi-pigeon-425-g",
      name: "Bắp Non Ngâm Nước Muối Pigeon 425 g",
      brand: "Pigeon",
      imageUrl: "/images/products-cutout/8850035103083.webp",
    },
    {
      code: "8850015152803",
      slug: "bap-ngo-hat-dong-hop-taste-t-420-g",
      name: "Bắp Hạt Đóng Hộp Taste-T 420 g",
      brand: "Taste-T",
      imageUrl: "/images/products-cutout/8850015152803.webp",
    },
    {
      code: "072810204251",
      slug: "bap-ngo-kem-dong-hop-ligo-410-g",
      name: "Bắp Kem Đóng Hộp Ligo 410 g",
      brand: "Ligo",
      imageUrl: "/images/products-cutout/072810204251.webp",
    },
    {
      code: "8850015152810",
      slug: "bap-ngo-kem-dong-hop-taste-t-425-g",
      name: "Bắp Kem Đóng Hộp Taste-T 425 g",
      brand: "Taste-T",
      imageUrl: "/images/products-cutout/8850015152810.webp",
    },
  ],
  traicay: [
    {
      code: "5201065013539",
      slug: "dao-cat-nua-trai-ngam-nuoc-duong-pavlides-820-g",
      name: "Đào Ngâm Nước Đường Pavlides 820 g",
      brand: "Pavlides",
      imageUrl: "/images/products-cutout/5201065013539.webp",
    },
    {
      code: "016229000561",
      slug: "trai-vai-ngam-nuoc-duong-aroy-d-565-g",
      name: "Trái Vải Ngâm Aroy-D 565 g",
      brand: "Aroy-D",
      imageUrl: "/images/products-cutout/016229000561.webp",
    },
    {
      code: "8850035220339",
      slug: "trai-chom-chom-ngam-nuoc-duong-pigeon-565-g",
      name: "Chôm Chôm Ngâm Pigeon 565 g",
      brand: "Pigeon",
      imageUrl: "/images/products-cutout/8850035220339.webp",
    },
    {
      code: "016229000608",
      slug: "trai-dua-nuoc-ngam-nuoc-duong-aroy-d-625-g",
      name: "Dừa Nước Ngâm Aroy-D 625 g",
      brand: "Aroy-D",
      imageUrl: "/images/products-cutout/016229000608.webp",
    },
    {
      code: "8850035210316",
      slug: "trai-nhan-ngam-nuoc-duong-pigeon-565-g",
      name: "Trái Nhãn Ngâm Pigeon 565 g",
      brand: "Pigeon",
      imageUrl: "/images/products-cutout/8850035210316.webp",
    },
  ],
  pasta: [
    {
      code: "9310155008433",
      slug: "mi-spaghetti-so-4-biondi-500-g",
      name: "Mì Spaghetti Số 4 Biondi 500 g",
      brand: "Biondi",
      imageUrl: "/images/products-cutout/9310155008433.webp",
    },
    {
      code: "9310155008488",
      slug: "nui-ong-penne-rigate-so-18-biondi-500-g",
      name: "Nui Ống Penne Rigate Biondi 500 g",
      brand: "Biondi",
      imageUrl: "/images/products-cutout/9310155008488.webp",
    },
    {
      code: "9310155008471",
      slug: "nui-xoan-trivelle-so-17-biondi-500-g",
      name: "Nui Xoắn Trivelle Biondi 500 g",
      brand: "Biondi",
      imageUrl: "/images/products-cutout/9310155008471.webp",
    },
    {
      code: "9310155008495",
      slug: "nui-elbows-so-35-biondi-500-g",
      name: "Nui Elbows Số 35 Biondi 500 g",
      brand: "Biondi",
      imageUrl: "/images/products-cutout/9310155008495.webp",
    },
    {
      code: "9310155008426",
      slug: "mi-vermicelli-so-2-biondi-500-g",
      name: "Mì Vermicelli Số 2 Biondi 500 g",
      brand: "Biondi",
      imageUrl: "/images/products-cutout/9310155008426.webp",
    },
  ],
};

export function getCategoryPalette(slug: string): CategoryPalette {
  return CATEGORY_STUDIO_PALETTES[slug] ?? DEFAULT_PALETTE;
}

/**
 * Selects up to `maxCount` (default 5) real representative SKUs for a category:
 * - Prioritizes verified background-removed transparent cutouts (`resolveCutoutImageUrl`).
 * - Leads with the category's signature flagship SKU when present.
 * - Maximizes brand & product-variety diversity via round-robin brand selection.
 * - Falls back gracefully to curated real cutout SKUs if the live product list is partial/offline,
 *   while strictly respecting real category counts (< 5 SKUs -> displays actual count).
 */
export function selectRepresentativeCategorySkus(
  slug: string,
  allProducts: ProductSummary[],
  declaredCount: number,
  overrideHeroImage?: string | null,
  maxCount = 5,
): GallerySkuItem[] {
  const cap = declaredCount > 0 ? Math.min(maxCount, declaredCount) : maxCount;
  const inCat = allProducts.filter((p) => p.category_slug === slug);

  // Map live SKUs to cutout-resolved items
  const mapped: Array<GallerySkuItem & { isCutout: boolean }> = [];
  for (const p of inCat) {
    const cutout = resolveCutoutImageUrl(p.code, p.image);
    if (!cutout) continue;
    mapped.push({
      code: p.code,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      imageUrl: cutout,
      isCutout: cutout.includes("/images/products-cutout/"),
    });
  }

  // Prefer cutout items first, then remaining items with images
  const sortedPool = [...mapped.filter((m) => m.isCutout), ...mapped.filter((m) => !m.isCutout)];

  const chosen: GallerySkuItem[] = [];
  const usedCodes = new Set<string>();

  if (sortedPool.length > 0) {
    // 1. Pick flagship hero first if available in this category
    const preferredCode = PREFERRED_HERO_CODE[slug];
    const heroHit = preferredCode
      ? sortedPool.find((item) => item.code === preferredCode)
      : sortedPool[0];
    const first = heroHit ?? sortedPool[0];
    if (first) {
      chosen.push({
        code: first.code,
        slug: first.slug,
        name: first.name,
        brand: first.brand,
        imageUrl: overrideHeroImage && !first.isCutout ? overrideHeroImage : first.imageUrl,
      });
      usedCodes.add(first.code);
    }

    // 2. Group remaining items by brand to ensure cross-brand diversity
    const byBrand = new Map<string, typeof sortedPool>();
    for (const item of sortedPool) {
      if (usedCodes.has(item.code)) continue;
      const arr = byBrand.get(item.brand) ?? [];
      arr.push(item);
      byBrand.set(item.brand, arr);
    }

    // Round-robin across brands (prefer brands different from hero brand first!)
    const brandKeys = [...byBrand.keys()].sort((a, b) => {
      const aSame = a === chosen[0]?.brand ? 1 : 0;
      const bSame = b === chosen[0]?.brand ? 1 : 0;
      return aSame - bSame;
    });

    let round = 0;
    while (chosen.length < cap && brandKeys.length > 0) {
      let pickedAny = false;
      for (const bKey of brandKeys) {
        if (chosen.length >= cap) break;
        const bucket = byBrand.get(bKey);
        if (!bucket || round >= bucket.length) continue;
        const item = bucket[round];
        if (!item || usedCodes.has(item.code)) continue;
        chosen.push({
          code: item.code,
          slug: item.slug,
          name: item.name,
          brand: item.brand,
          imageUrl: item.imageUrl,
        });
        usedCodes.add(item.code);
        pickedAny = true;
      }
      if (!pickedAny) break;
      round++;
    }
  }

  // If live product payload was truncated/offline, top up from verified real cutout fallback SKUs
  if (chosen.length < cap) {
    const fbList = FALLBACK_CATEGORY_SKUS[slug] ?? [];
    for (const fb of fbList) {
      if (chosen.length >= cap) break;
      if (usedCodes.has(fb.code)) continue;
      chosen.push(fb);
      usedCodes.add(fb.code);
    }
  }

  return chosen.slice(0, cap);
}
