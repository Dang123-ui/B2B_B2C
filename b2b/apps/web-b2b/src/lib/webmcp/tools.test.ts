import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FIXTURE_COMPANIES,
  FIXTURE_PRODUCT_DETAIL,
  FIXTURE_RECIPE_DETAIL,
  FIXTURE_SOLUTIONS,
} from "@/__fixtures__/b1a";
import { inputSchemaOf, runTool, TOOLS, type ToolName } from "./tools";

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

describe("WebMCP tools (11/11)", () => {
  it("đủ đúng 11 tool, mỗi tool có tên, mô tả hợp chuẩn không hứa giá sỉ và JSON Schema dạng object", () => {
    const names = Object.keys(TOOLS) as ToolName[];
    expect(names).toHaveLength(11);
    for (const name of names) {
      expect(TOOLS[name].name).toBe(name);
      expect(TOOLS[name].description.length).toBeGreaterThan(20);
      expect(TOOLS[name].description).not.toMatch(/giá sỉ chỉ hiển thị/i);
      expect(inputSchemaOf(name)).toMatchObject({ type: "object" });
    }
  });

  it("search_products gọi API tìm kiếm và trả URL trang sản phẩm, không có giá", async () => {
    const fn = mockApi({ "/catalog/products": { total: 1, items: [FIXTURE_PRODUCT_DETAIL] } });
    const out = (await runTool("search_products", { query: "nuoc cot dua" })) as {
      products: object[];
    };
    expect(String(fn.mock.calls[0]?.[0])).toContain("q=nuoc+cot+dua");
    expect(out.products[0]).toMatchObject({
      slug: FIXTURE_PRODUCT_DETAIL.slug,
      url: expect.stringContaining("/san-pham/"),
    });
    expect(JSON.stringify(out)).not.toMatch(/price/i);
  });

  it("list_categories & get_business_contact & get_business_solution & search_knowledge hoạt động đúng", async () => {
    mockApi({
      "/catalog/categories": [
        { slug: "cotdua", name: "Nước cốt dừa", product_count: 12, uses: ["Nhà hàng"] },
      ],
      "/catalog/companies": FIXTURE_COMPANIES,
      "/content/solutions/cafe": FIXTURE_SOLUTIONS[1],
      "/content/search": [
        { type: "article", slug: "food-cost", title: "Food cost", snippet: null },
      ],
    });

    const cats = (await runTool("list_categories", {})) as { url: string }[];
    expect(cats[0]?.url).toContain("/danh-muc/cotdua");

    const contacts = (await runTool("get_business_contact", {})) as { company: string }[];
    expect(contacts[0]?.company).toBe(FIXTURE_COMPANIES[0]!.full_name);

    const sol = (await runTool("get_business_solution", { business_type: "cafe" })) as {
      url: string;
    };
    expect(sol.url).toContain("/giai-phap/cafe");

    const hits = (await runTool("search_knowledge", { query: "food cost" })) as { url: string }[];
    expect(hits[0]?.url).toContain("/goc-am-thuc/food-cost");
  });

  it("compare_products & get_recipe trả kết quả chuẩn hóa, ẩn product_url khi đích null", async () => {
    mockApi({
      [`/catalog/products/${FIXTURE_PRODUCT_DETAIL.slug}`]: FIXTURE_PRODUCT_DETAIL,
      "/catalog/products/sp-2": { ...FIXTURE_PRODUCT_DETAIL, slug: "sp-2", name: "SP 2" },
      [`/content/recipes/${FIXTURE_RECIPE_DETAIL.slug}`]: {
        ...FIXTURE_RECIPE_DETAIL,
        ingredients: [
          ...FIXTURE_RECIPE_DETAIL.ingredients,
          { name: "Muối", quantity: 5, unit: "g", product_code: null, product_slug: null },
        ],
      },
    });

    const cmp = (await runTool("compare_products", {
      slugs: [FIXTURE_PRODUCT_DETAIL.slug, "sp-2"],
    })) as { name: string }[];
    expect(cmp).toHaveLength(2);
    expect(JSON.stringify(cmp)).not.toMatch(/price/i);

    const rec = (await runTool("get_recipe", { slug: FIXTURE_RECIPE_DETAIL.slug })) as {
      ingredients: { product_url: string | null }[];
    };
    expect(rec.ingredients[0]?.product_url).toContain("/san-pham/");
    expect(rec.ingredients[1]?.product_url).toBeNull();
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
    await expect(runTool("search_knowledge", { query: "a" })).rejects.toThrow(
      "Tham số không hợp lệ",
    );
    expect(fn).not.toHaveBeenCalled();
  });

  it("get_purchase_link trả link website bán hàng, báo lỗi rõ khi chưa có", async () => {
    mockApi({
      [`/catalog/products/${FIXTURE_PRODUCT_DETAIL.slug}`]: FIXTURE_PRODUCT_DETAIL,
      "/catalog/products/khong-link": { ...FIXTURE_PRODUCT_DETAIL, purchase_url: null },
    });
    await expect(
      runTool("get_purchase_link", { slug: FIXTURE_PRODUCT_DETAIL.slug }),
    ).resolves.toMatchObject({
      purchase_url: FIXTURE_PRODUCT_DETAIL.purchase_url,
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

  it("calculate_food_cost & calculate_drink_cost tính đúng trên giá người dùng nhập", async () => {
    const food = await runTool("calculate_food_cost", {
      servings: 10,
      target_cost_percent: 30,
      ingredients: [
        { name: "Gà", quantity: 1.5, purchase_quantity: 1, purchase_price: 100000 },
        { name: "Nước cốt dừa", quantity: 1200, purchase_quantity: 400, purchase_price: 30000 },
      ],
    });
    expect(food).toMatchObject({
      total_cost: 240000,
      cost_per_serving: 24000,
      suggested_price_per_serving: 80000,
    });

    const drink = await runTool("calculate_drink_cost", {
      servings: 20,
      target_cost_percent: 25,
      ingredients: [
        { name: "Trái vải ngâm", quantity: 2, purchase_quantity: 1, purchase_price: 50000 },
      ],
    });
    expect(drink).toMatchObject({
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
