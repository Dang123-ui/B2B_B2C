/**
 * TEST-ONLY FIXTURES (B1a).
 * TUYỆT ĐỐI KHÔNG import vào mã production (`app/**`, `components/**`, `features/**`, `lib/**`).
 * Chỉ sử dụng trong các tệp `*.test.ts` để kiểm thử cô lập UI, SEO, Data layer và WebMCP.
 */
import type {
  Article,
  ArticleSummary,
  Category,
  Company,
  Ecatalogue,
  Product,
  ProductSummary,
  Recipe,
  RecipeSummary,
  Solution,
} from "@fudii/api-client";

const BASE_SEO = {
  seo_title: null,
  meta_description: null,
  social_image_url: null,
  noindex: false,
  updated_at: "2026-12-14T00:00:00Z",
};

export const FIXTURE_COMPANIES: Company[] = [
  {
    code: "PKG",
    name: "Phát Kiến Gia",
    full_name: "Công ty TNHH Phát Kiến Gia",
    website: "https://phatkiengia.com",
    hotline: "0901 234 567",
    phone: null,
    email: "info@phatkiengia.com",
    address: "TP. Hồ Chí Minh",
    zalo: null,
  },
];

export const FIXTURE_CATEGORIES: Category[] = [
  {
    slug: "cotdua",
    name: "Nước cốt dừa & cốt me",
    description: "Nước cốt dừa đóng lon, hộp nhập khẩu chính ngạch.",
    group_name: "Nguyên liệu nấu ăn",
    brands_summary: "Aroy-D",
    uses: ["Nhà hàng", "Café", "Tạp hóa"],
    product_count: 12,
    seo: BASE_SEO,
  },
  {
    slug: "pasta",
    name: "Mì Ý & Nui",
    description: "Mì Ý sợi dài và nui nhập khẩu từ Ý.",
    group_name: "Thực phẩm khô",
    brands_summary: "Divella",
    uses: ["Nhà hàng", "Khách sạn"],
    product_count: 15,
    seo: BASE_SEO,
  },
];

export const FIXTURE_BRANDS = [
  { name: "Aroy-D", product_count: 12 },
  { name: "Divella", product_count: 15 },
  { name: "Malee", product_count: 8 },
];

export const FIXTURE_PRODUCTS: ProductSummary[] = Array.from({ length: 6 }, (_, i) => ({
  code: `SKU-00${i + 1}`,
  slug: `san-pham-mau-${i + 1}`,
  name: `Nước Cốt Dừa Aroy-D Mẫu ${i + 1}`,
  brand: i % 2 === 0 ? "Aroy-D" : "Divella",
  category_slug: i % 2 === 0 ? "cotdua" : "pasta",
  pack_size: "24 Lon/thùng",
  unit: "Lon",
  origin: i % 2 === 0 ? "Thái Lan" : "Ý",
  image: i === 0 ? "/images/products/sample.webp" : null,
}));

export const FIXTURE_PRODUCT_DETAIL: Product = {
  ...FIXTURE_PRODUCTS[0]!,
  gtin: "0016229001711",
  shelf_life: "24 tháng",
  description: "Nước cốt dừa nhập khẩu chính ngạch cho bếp nhà hàng và pha chế.",
  category_name: "Nước cốt dừa & cốt me",
  company: FIXTURE_COMPANIES[0]!,
  ecatalogues: ["global-selection"],
  purchase_url: "https://phatkiengia.com/products/aroy-d-400ml",
  seo: BASE_SEO,
};

export const FIXTURE_SOLUTIONS: Solution[] = [
  {
    segment: "nha-hang",
    name: "Nhà hàng",
    ecatalogue_brand: "Global Selection",
    tagline: "Nguyên liệu chuẩn vị, ổn định nguồn cung và định lượng món.",
    image_url: null,
    pains: [],
    challenges: [
      {
        title: "Chênh lệch định lượng",
        context: "Bếp nhiều ca",
        pillar: "Chuẩn hóa",
        text: "Áp công thức chuẩn 10 suất và quy đổi thùng.",
      },
    ],
    tool: { name: "Tính giá vốn món ăn", description: "Ước tính food cost theo giá khách nhập." },
    seo: BASE_SEO,
  },
  {
    segment: "cafe",
    name: "Café & Đồ uống",
    ecatalogue_brand: "Global Selection",
    tagline: "Nguyên liệu pha chế trái cây, cốt dừa và nước ép ổn định.",
    image_url: null,
    pains: [],
    challenges: [],
    tool: { name: "Tính giá vốn đồ uống", description: "Ước tính chi phí mỗi ly." },
    seo: BASE_SEO,
  },
  {
    segment: "sieu-thi-mini",
    name: "Siêu thị mini",
    ecatalogue_brand: "Kệ Vàng",
    tagline: "Danh mục nhập khẩu dễ trưng bày, quay vòng đều.",
    image_url: null,
    pains: [],
    challenges: [],
    tool: null,
    seo: BASE_SEO,
  },
  {
    segment: "dai-ly",
    name: "Đại lý & Nhà phân phối",
    ecatalogue_brand: "Hàng Quen",
    tagline: "Phân bổ nguồn hàng nhập khẩu chính ngạch theo khu vực.",
    image_url: null,
    pains: [],
    challenges: [],
    tool: null,
    seo: BASE_SEO,
  },
];

export const FIXTURE_ECATALOGUES: Ecatalogue[] = [
  {
    slug: "global-selection",
    name: "Global Selection",
    segment_label: "HoReCa & Bếp chuyên nghiệp",
    tagline: "Bộ nguyên liệu nhập khẩu chọn sẵn cho nhà hàng, café, khách sạn.",
    audience: ["Nhà hàng", "Khách sạn"],
    benefits: ["Quy cách thùng tối ưu cho bếp"],
  },
  {
    slug: "ke-vang",
    name: "Kệ Vàng",
    segment_label: "Siêu thị mini & Cửa hàng nhập khẩu",
    tagline: "Danh mục hàng nhập khẩu dễ bán trên kệ bán lẻ.",
    audience: ["Siêu thị mini"],
    benefits: ["Bao bì bắt mắt, hạn dùng rõ ràng"],
  },
];

export const FIXTURE_RECIPES: RecipeSummary[] = [
  {
    slug: "ca-ri-do-vai",
    title: "Cà ri đỏ vải vịt quay",
    cuisine: "Thái",
    dish_type: "Món chính",
    segments: ["Nhà hàng"],
    time_minutes: 35,
    servings: 10,
    image_url: null,
    lead: "Công thức chuẩn 10 suất dùng nước cốt dừa và vải ngâm.",
  },
];

export const FIXTURE_RECIPE_DETAIL: Recipe = {
  ...FIXTURE_RECIPES[0]!,
  station: "Bếp nóng",
  level: "Trung bình",
  ingredients: [
    {
      name: "Nước cốt dừa Aroy-D",
      quantity: 1200,
      unit: "ml",
      product_code: "SKU-001",
      product_slug: "san-pham-mau-1",
    },
  ],
  steps: ["Phi thơm xốt cà ri", "Thêm nước cốt dừa và nấu sôi nhẹ"],
  tips: ["Không đun lửa quá lớn để tránh tách dầu"],
  seo: BASE_SEO,
};

export const FIXTURE_ARTICLES: ArticleSummary[] = [
  {
    slug: "food-cost",
    title: "Cách tính food cost chuẩn cho nhà hàng",
    summary: "Hướng dẫn tính giá vốn món ăn từ định lượng nguyên liệu thực tế.",
    image_url: null,
    read_minutes: 6,
    hub_slug: "van-hanh",
    updated_at: "2026-12-14T00:00:00Z",
  },
];

export const FIXTURE_ARTICLE_DETAIL: Article = {
  ...FIXTURE_ARTICLES[0]!,
  body: [
    ["p", "Kiểm soát giá vốn giúp quán ổn định biên lợi nhuận."],
    ["h", "Các bước thiết lập định lượng"],
    ["ul", ["Cân đo nguyên liệu thực tế", "Cập nhật giá nhập theo từng lô"]],
  ],
  product_slugs: ["san-pham-mau-1"],
  recipe_slugs: ["ca-ri-do-vai"],
  topic_slug: "tai-chinh-bep",
  author_name: null,
  source_note: "Tài liệu nội bộ đã duyệt",
  seo: BASE_SEO,
};
