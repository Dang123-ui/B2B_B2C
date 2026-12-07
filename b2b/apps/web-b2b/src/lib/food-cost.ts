// Tính giá vốn món ăn / đồ uống từ giá nhập do người dùng nhập. Không dùng giá giả của hệ thống.
export interface CostLine {
  name: string;
  quantity: number; // lượng dùng cho cả mẻ (cùng đơn vị với purchase_quantity)
  purchase_quantity: number; // lượng của một đơn vị mua (vd. lon 400 ml → 400)
  purchase_price: number; // giá mua đơn vị đó (đồng)
}

export interface CostInput {
  servings: number; // số suất / số ly của mẻ
  target_cost_percent?: number; // tỷ lệ giá vốn mong muốn trên giá bán, vd. 30
  ingredients: CostLine[];
}

export interface CostResult {
  total_cost: number;
  cost_per_serving: number;
  suggested_price_per_serving: number | null;
  lines: { name: string; cost: number }[];
}

const round = (n: number) => Math.round(n);

export function calculateCost(input: CostInput): CostResult {
  if (!(input.servings > 0)) throw new Error("Số suất phải lớn hơn 0");
  const lines = input.ingredients.map((i) => {
    if (!(i.purchase_quantity > 0))
      throw new Error(`"${i.name}": lượng của đơn vị mua phải lớn hơn 0`);
    if (i.quantity < 0 || i.purchase_price < 0)
      throw new Error(`"${i.name}": số lượng và giá không được âm`);
    return { name: i.name, cost: (i.quantity / i.purchase_quantity) * i.purchase_price };
  });
  const total = lines.reduce((s, l) => s + l.cost, 0);
  const perServing = total / input.servings;
  const pct = input.target_cost_percent;
  return {
    total_cost: round(total),
    cost_per_serving: round(perServing),
    suggested_price_per_serving:
      pct && pct > 0 && pct < 100 ? round(perServing / (pct / 100)) : null,
    lines: lines.map((l) => ({ name: l.name, cost: round(l.cost) })),
  };
}
