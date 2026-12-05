"use client";

import type { Ingredient } from "@fudii/api-client";
import { useMemo, useState } from "react";
import { calculateCost } from "@/lib/food-cost";

const money = (n: number) => `${n.toLocaleString("vi-VN")} đ`;

/** Tính giá vốn công thức: người dùng nhập giá mua & quy cách mua cho từng nguyên liệu. */
export function FoodCostCalculator({
  ingredients,
  servings,
}: {
  ingredients: Ingredient[];
  servings: number;
}) {
  const [prices, setPrices] = useState<Record<number, { qty: string; price: string }>>({});
  const [target, setTarget] = useState("30");

  const result = useMemo(() => {
    const lines = ingredients.flatMap((ing, i) => {
      const qty = Number(prices[i]?.qty);
      const price = Number(prices[i]?.price);
      return qty > 0 && price >= 0 && prices[i]?.price
        ? [
            {
              name: ing.name,
              quantity: ing.quantity,
              purchase_quantity: qty,
              purchase_price: price,
            },
          ]
        : [];
    });
    if (!lines.length) return null;
    return {
      ...calculateCost({
        servings,
        target_cost_percent: Number(target) || undefined,
        ingredients: lines,
      }),
      filled: lines.length,
    };
  }, [ingredients, prices, servings, target]);

  const set = (i: number, key: "qty" | "price", value: string) =>
    setPrices((p) => ({
      ...p,
      [i]: { qty: p[i]?.qty ?? "", price: p[i]?.price ?? "", [key]: value },
    }));

  return (
    <section className="mt-10 rounded-lg border bg-card p-4" aria-labelledby="tinh-gia-von">
      <h2 id="tinh-gia-von" className="text-xl font-bold">
        Tính giá vốn công thức
      </h2>
      <p className="text-sm text-muted-foreground">
        Nhập giá mua và quy cách mua (cùng đơn vị với định lượng) của từng nguyên liệu. Dữ liệu chỉ
        tính trên máy bạn.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th scope="col" className="py-2 pr-2">
                Nguyên liệu
              </th>
              <th scope="col" className="py-2 pr-2">
                Dùng
              </th>
              <th scope="col" className="py-2 pr-2">
                Quy cách mua
              </th>
              <th scope="col" className="py-2">
                Giá mua (đ)
              </th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map((ing, i) => (
              <tr key={i} className="border-b">
                <th scope="row" className="py-1 pr-2 text-left font-normal">
                  {ing.name}
                </th>
                <td className="py-1 pr-2 whitespace-nowrap">
                  {ing.quantity} {ing.unit}
                </td>
                <td className="py-1 pr-2">
                  <input
                    type="number"
                    min="0"
                    inputMode="decimal"
                    aria-label={`Quy cách mua ${ing.name} (${ing.unit})`}
                    className="w-24 rounded border px-2 py-1"
                    value={prices[i]?.qty ?? ""}
                    onChange={(e) => set(i, "qty", e.target.value)}
                    placeholder={ing.unit}
                  />
                </td>
                <td className="py-1">
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    aria-label={`Giá mua ${ing.name}`}
                    className="w-28 rounded border px-2 py-1"
                    value={prices[i]?.price ?? ""}
                    onChange={(e) => set(i, "price", e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        Tỷ lệ giá vốn mục tiêu (%)
        <input
          type="number"
          min="1"
          max="99"
          className="w-20 rounded border px-2 py-1"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        />
      </label>
      <output className="mt-3 block" aria-live="polite">
        {result ? (
          <>
            Tổng giá vốn ({result.filled}/{ingredients.length} nguyên liệu):{" "}
            <strong>{money(result.total_cost)}</strong> · Mỗi suất:{" "}
            <strong>{money(result.cost_per_serving)}</strong>
            {result.suggested_price_per_serving && (
              <>
                {" "}
                · Giá bán gợi ý: <strong>{money(result.suggested_price_per_serving)}</strong>
              </>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">Nhập giá ít nhất một nguyên liệu để tính.</span>
        )}
      </output>
    </section>
  );
}
