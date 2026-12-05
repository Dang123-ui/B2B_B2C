import { describe, expect, it } from "vitest";
import { calculateCost } from "./food-cost";

describe("calculateCost", () => {
  it("tính giá vốn theo lượng dùng / quy cách mua", () => {
    const r = calculateCost({
      servings: 10,
      target_cost_percent: 30,
      ingredients: [
        { name: "Nước cốt dừa", quantity: 1200, purchase_quantity: 400, purchase_price: 30000 }, // 3 lon
        { name: "Gà", quantity: 1500, purchase_quantity: 1000, purchase_price: 100000 },
      ],
    });
    expect(r.lines).toEqual([
      { name: "Nước cốt dừa", cost: 90000 },
      { name: "Gà", cost: 150000 },
    ]);
    expect(r.total_cost).toBe(240000);
    expect(r.cost_per_serving).toBe(24000);
    expect(r.suggested_price_per_serving).toBe(80000);
  });

  it("không gợi ý giá bán khi không có tỷ lệ mục tiêu hợp lệ", () => {
    const base = {
      servings: 2,
      ingredients: [{ name: "x", quantity: 1, purchase_quantity: 1, purchase_price: 10 }],
    };
    expect(calculateCost(base).suggested_price_per_serving).toBeNull();
    expect(
      calculateCost({ ...base, target_cost_percent: 120 }).suggested_price_per_serving,
    ).toBeNull();
  });

  it("từ chối dữ liệu không hợp lệ", () => {
    expect(() => calculateCost({ servings: 0, ingredients: [] })).toThrow();
    expect(() =>
      calculateCost({
        servings: 1,
        ingredients: [{ name: "x", quantity: 1, purchase_quantity: 0, purchase_price: 1 }],
      }),
    ).toThrow();
  });
});
