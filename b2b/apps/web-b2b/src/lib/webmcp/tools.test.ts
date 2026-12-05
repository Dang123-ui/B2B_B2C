import { afterEach, describe, expect, it, vi } from "vitest";
import { inputSchemaOf, runTool, TOOLS, type ToolName } from "./tools";

const product = {
  code: "016229001711",
  slug: "nuoc-cot-dua-aroy-d-400-ml",
  name: "Nước Cốt Dừa Aroy-D 400 ml",
  brand: "Aroy-D",
  category_slug: "cotdua",
  category_name: "Nước cốt dừa & cốt me",
  pack_size: "24 Lon/thùng",
  unit: "Lon",
  origin: "Thái Lan",
  image: null,
  gtin: "0016229001711",
  shelf_life: "24 tháng",
  description: "",
  ecatalogues: [],
  seo: {},
  company: {
    code: "PKG",
    full_name: "Công ty TNHH Phát Kiến Gia",
    website: "https://phatkiengia.com",
  },
  purchase_url: "https://phatkiengia.com/products/x",
}; // fmt: skip

function mockApi(routes: Record<string, unknown>) {
  const fn = vi.fn(async (url: string) => {
    const path = new URL(url, "http://localhost").pathname.replace("/api/v1", "");
    if (!(path in routes))
      return new Response(JSON.stringify({ detail: "Không tìm thấy" }), { status: 404 });
    return new Response(JSON.stringify(routes[path]), { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("WebMCP tools", () => {
  it("mỗi tool có tên, mô tả và JSON Schema dạng object", () => {
    for (const name of Object.keys(TOOLS) as ToolName[]) {
      expect(TOOLS[name].name).toBe(name);
      expect(TOOLS[name].description.length).toBeGreaterThan(20);
      expect(inputSchemaOf(name)).toMatchObject({ type: "object" });
    }
  });

  it("search_products gọi API tìm kiếm và trả URL trang sản phẩm, không có giá", async () => {
    const fn = mockApi({ "/catalog/products": { total: 1, items: [product] } });
    const out = (await runTool("search_products", { query: "nuoc cot dua" })) as {
      products: object[];
    };
    expect(String(fn.mock.calls[0][0])).toContain("q=nuoc+cot+dua");
    expect(out.products[0]).toMatchObject({
      slug: product.slug,
      url: expect.stringContaining("/san-pham/"),
    });
    expect(JSON.stringify(out)).not.toMatch(/price/i);
  });

  it("từ chối tham số sai trước khi gọi API", async () => {
    const fn = mockApi({});
    await expect(runTool("search_products", { limit: 999 })).rejects.toThrow(
      "Tham số không hợp lệ",
    );
    await expect(runTool("compare_products", { slugs: ["a"] })).rejects.toThrow(
      "Tham số không hợp lệ",
    );
    await expect(
      runTool("get_business_solution", { business_type: "dieu-hanh" }),
    ).rejects.toThrow();
    await expect(
      runTool("calculate_food_cost", { servings: -1, ingredients: [] }),
    ).rejects.toThrow();
    expect(fn).not.toHaveBeenCalled();
  });

  it("get_purchase_link trả link website bán hàng, báo lỗi rõ khi chưa có", async () => {
    mockApi({
      [`/catalog/products/${product.slug}`]: product,
      "/catalog/products/khong-link": { ...product, purchase_url: null },
    });
    await expect(runTool("get_purchase_link", { slug: product.slug })).resolves.toMatchObject({
      purchase_url: "https://phatkiengia.com/products/x",
    });
    await expect(runTool("get_purchase_link", { slug: "khong-link" })).rejects.toThrow(
      "chưa có link mua",
    );
  });

  it("sản phẩm không tồn tại → lỗi từ API", async () => {
    mockApi({});
    await expect(runTool("get_product_details", { slug: "khong-co" })).rejects.toThrow(
      "Không tìm thấy",
    );
  });

  it("calculate_drink_cost tính giá vốn mỗi ly", async () => {
    const out = await runTool("calculate_drink_cost", {
      servings: 20,
      target_cost_percent: 25,
      ingredients: [
        { name: "Trái vải ngâm", quantity: 2, purchase_quantity: 1, purchase_price: 50000 },
      ],
    });
    expect(out).toMatchObject({
      total_cost: 100000,
      cost_per_serving: 5000,
      suggested_price_per_serving: 20000,
    });
  });

  it("hủy giữa chừng (AbortSignal) được chuyển xuống fetch", async () => {
    const fn = mockApi({ "/catalog/categories": [] });
    const ctrl = new AbortController();
    await runTool("list_categories", {}, { signal: ctrl.signal });
    expect((fn.mock.calls[0] as unknown as [string, RequestInit])[1].signal).toBe(ctrl.signal);
  });
});
