// Tool WebMCP công khai của Web B2B: lớp mỏng gọi API có sẵn (không backend WebMCP riêng).
// Chỉ đọc + tính toán; không có thanh toán, đổi quyền, xóa dữ liệu, SQL/HTTP tùy ý.
// Dữ liệu tài khoản không bao giờ đi qua tool công khai; backend vẫn tự kiểm tra quyền.
import {
  getCompanies,
  getCategories,
  getProduct,
  getRecipe,
  getSolution,
  searchKnowledge,
  searchProducts,
  type Product,
} from "@fudii/api-client";
import { z } from "zod";
import { calculateCost } from "@/lib/food-cost";

export interface AgentTool<S extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  schema: S;
  execute: (args: z.infer<S>, ctx: { signal?: AbortSignal }) => Promise<unknown> | unknown;
}

const tool = <S extends z.ZodType>(t: AgentTool<S>) => t;
const pageUrl = (path: string) =>
  new URL(path, globalThis.location?.origin ?? "http://localhost").toString();

/** Danh sách loại hình có trang giải pháp (/giai-phap/<mã>). */
export const SOLUTION_SEGMENTS = [
  "tap-hoa",
  "dai-ly",
  "nhap-khau",
  "sieu-thi-mini",
  "me-be",
  "nha-hang",
  "khach-san",
  "cafe",
  "bep-an",
] as const; // fmt: skip

const productFacts = (p: Product) => ({
  name: p.name,
  brand: p.brand,
  category: p.category_name,
  pack_size: p.pack_size,
  unit: p.unit,
  origin: p.origin,
  shelf_life: p.shelf_life,
  gtin: p.gtin,
  distributor: p.company.full_name,
  url: pageUrl(`/san-pham/${p.slug}`),
  purchase_url: p.purchase_url,
});

const costInput = z.object({
  servings: z.number().positive().describe("Số suất (món ăn) hoặc số ly (đồ uống) của mẻ"),
  target_cost_percent: z
    .number()
    .gt(0)
    .lt(100)
    .optional()
    .describe("Tỷ lệ giá vốn mong muốn trên giá bán (%), vd. 30. Có thì trả giá bán gợi ý"),
  ingredients: z
    .array(
      z.object({
        name: z.string().min(1).max(200),
        quantity: z.number().min(0).describe("Lượng dùng cho cả mẻ"),
        purchase_quantity: z
          .number()
          .positive()
          .describe("Lượng của một đơn vị mua, cùng đơn vị với quantity"),
        purchase_price: z
          .number()
          .min(0)
          .describe("Giá mua một đơn vị đó (đồng) do người dùng cung cấp"),
      }),
    )
    .min(1)
    .max(50),
});

export const TOOLS = {
  search_products: tool({
    name: "search_products",
    description:
      "Tìm sản phẩm thực phẩm nhập khẩu FUDII theo từ khóa (có dấu hoặc không dấu), danh mục hoặc thương hiệu. Không trả giá: giá sỉ chỉ hiển thị cho tài khoản doanh nghiệp.",
    schema: z.object({
      query: z.string().max(100).optional().describe("Từ khóa, vd. 'nước cốt dừa', 'mì ý'"),
      category: z.string().max(60).optional().describe("Mã danh mục từ list_categories"),
      brand: z.string().max(120).optional(),
      limit: z.number().int().min(1).max(20).default(10),
    }),
    async execute({ query, category, brand, limit }, { signal }) {
      const page = await searchProducts({ q: query, category, brand, limit }, { signal });
      return {
        total: page.total,
        products: page.items.map((p) => ({
          slug: p.slug,
          name: p.name,
          brand: p.brand,
          pack_size: p.pack_size,
          origin: p.origin,
          url: pageUrl(`/san-pham/${p.slug}`),
        })), // fmt: skip
      };
    },
  }),
  list_categories: tool({
    name: "list_categories",
    description: "Liệt kê danh mục sản phẩm (mã, tên, số sản phẩm, công dụng).",
    schema: z.object({}),
    async execute(_args, { signal }) {
      const cats = await getCategories({ signal });
      return cats.map((c) => ({
        slug: c.slug,
        name: c.name,
        product_count: c.product_count,
        uses: c.uses,
        url: pageUrl(`/danh-muc/${c.slug}`),
      })); // fmt: skip
    },
  }),
  get_product_details: tool({
    name: "get_product_details",
    description:
      "Xem chi tiết một sản phẩm: quy cách, xuất xứ, hạn dùng, thương hiệu, đơn vị phân phối.",
    schema: z.object({
      slug: z.string().min(1).max(160).describe("slug sản phẩm từ search_products"),
    }),
    async execute({ slug }, { signal }) {
      return productFacts(await getProduct(slug, { signal }));
    },
  }),
  compare_products: tool({
    name: "compare_products",
    description: "So sánh 2–4 sản phẩm theo quy cách, xuất xứ, hạn dùng, thương hiệu.",
    schema: z.object({ slugs: z.array(z.string().min(1).max(160)).min(2).max(4) }),
    async execute({ slugs }, { signal }) {
      const items = await Promise.all(slugs.map((s) => getProduct(s, { signal })));
      return items.map(productFacts);
    },
  }),
  get_purchase_link: tool({
    name: "get_purchase_link",
    description:
      "Lấy link mua sản phẩm trên website bán hàng chính thức của đối tác (FUDII không bán/thanh toán trực tiếp).",
    schema: z.object({ slug: z.string().min(1).max(160) }),
    async execute({ slug }, { signal }) {
      const p = await getProduct(slug, { signal });
      if (!p.purchase_url) {
        throw new Error(
          `"${p.name}" chưa có link mua trên website bán hàng chính thức. Liên hệ: get_business_contact.`,
        );
      }
      return { product: p.name, purchase_url: p.purchase_url, seller_website: p.company.website };
    },
  }),
  get_business_solution: tool({
    name: "get_business_solution",
    description:
      "Xem giải pháp FUDII cho một loại hình kinh doanh: vấn đề thường gặp, cách FUDII hỗ trợ, công cụ.",
    schema: z.object({ business_type: z.enum(SOLUTION_SEGMENTS) }),
    async execute({ business_type }, { signal }) {
      const s = await getSolution(business_type, { signal });
      return {
        name: s.name,
        tagline: s.tagline,
        tool: s.tool,
        challenges: s.challenges.map((c) => ({
          problem: c.title,
          context: c.context,
          solution: c.text,
        })),
        url: pageUrl(`/giai-phap/${s.segment}`),
      }; // fmt: skip
    },
  }),
  search_knowledge: tool({
    name: "search_knowledge",
    description: "Tìm bài viết kiến thức vận hành F&B và công thức món theo từ khóa.",
    schema: z.object({ query: z.string().min(2).max(100) }),
    async execute({ query }, { signal }) {
      const hits = await searchKnowledge(query, 10, { signal });
      return hits.map((h) => ({
        ...h,
        url: pageUrl(h.type === "recipe" ? `/cong-thuc/${h.slug}` : `/goc-am-thuc/${h.slug}`),
      }));
    },
  }),
  get_recipe: tool({
    name: "get_recipe",
    description:
      "Xem công thức chuẩn định lượng: số suất, nguyên liệu (kèm sản phẩm FUDII nếu có), các bước.",
    schema: z.object({ slug: z.string().min(1).max(120) }),
    async execute({ slug }, { signal }) {
      const r = await getRecipe(slug, { signal });
      return {
        title: r.title,
        servings: r.servings,
        time_minutes: r.time_minutes,
        steps: r.steps,
        ingredients: r.ingredients.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          unit: i.unit,
          product_url: i.product_slug ? pageUrl(`/san-pham/${i.product_slug}`) : null,
        })),
        url: pageUrl(`/cong-thuc/${r.slug}`),
      }; // fmt: skip
    },
  }),
  calculate_food_cost: tool({
    name: "calculate_food_cost",
    description:
      "Tính giá vốn món ăn: tổng chi phí, chi phí mỗi suất và giá bán gợi ý từ giá nhập nguyên liệu do người dùng cung cấp. Dùng get_recipe để lấy định lượng.",
    schema: costInput,
    execute: (args) => calculateCost(args),
  }),
  calculate_drink_cost: tool({
    name: "calculate_drink_cost",
    description:
      "Tính giá vốn mỗi ly đồ uống (café, trà, mocktail) từ định lượng và giá nhập nguyên liệu do người dùng cung cấp; servings = số ly.",
    schema: costInput,
    execute: (args) => calculateCost(args),
  }),
  get_business_contact: tool({
    name: "get_business_contact",
    description:
      "Thông tin liên hệ công khai của các công ty phân phối sản phẩm trên FUDII (hotline, email, địa chỉ, website).",
    schema: z.object({}),
    async execute(_args, { signal }) {
      const companies = await getCompanies({ signal });
      return companies.map(({ full_name, website, hotline, phone, email, address, zalo }) => ({
        company: full_name,
        website,
        hotline,
        phone,
        email,
        address,
        zalo,
      })); // fmt: skip
    },
  }),
} satisfies Record<string, AgentTool>;

export type ToolName = keyof typeof TOOLS;

/** Kiểm tra tham số bằng Zod trước khi chạy (không tin dữ liệu agent gửi). */
export async function runTool(name: ToolName, args: unknown, ctx: { signal?: AbortSignal } = {}) {
  const t = TOOLS[name] as AgentTool;
  const parsed = t.schema.safeParse(args ?? {});
  if (!parsed.success) throw new Error(`Tham số không hợp lệ: ${z.prettifyError(parsed.error)}`);
  return t.execute(parsed.data, ctx);
}

export const inputSchemaOf = (name: ToolName) =>
  z.toJSONSchema(TOOLS[name].schema, { io: "input" });
