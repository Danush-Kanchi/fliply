export type Listing = (typeof import("./data/properties.json"))[number];
export type Strategy = "Flip" | "Rent";

export type Stress = { repairs: number; downside: number };
export const base: Stress = { repairs: 0, downside: 0 };
export const buyingFee = (price: number) => Math.round(price * 0.02);
export const sellingFee = (sale: number) => Math.round(sale * 0.08);
export const annualNet = (gross: number) => Math.round(gross * 0.65);
// A cash purchase. Round dollar components once, then derive every display from them.
export function estimate(p: Listing, stress: Stress = base) {
  const repair = Math.round(p.repair_estimate * (1 + stress.repairs / 100));
  const buying = buyingFee(p.list_price);
  const cost = p.list_price + repair + buying;
  const sale = Math.round(p.arv_estimate * (1 - stress.downside / 100));
  const selling = sellingFee(sale);
  const profit = sale - selling - cost;
  const rent = Math.round(
    p.rent_estimate_monthly * (1 - stress.downside / 100),
  );
  const gross = rent * 12;
  const net = annualNet(gross);
  // Minimum whole-dollar sale with sale - round(sale * .08) >= cost.
  const breakEven = Math.ceil((100 * cost - 49) / 92);
  return {
    repair,
    buying,
    cost,
    sale,
    selling,
    profit,
    rent,
    gross,
    net,
    breakEven,
    roi: profit / cost,
    yieldOnCost: net / cost,
    grossYield: gross / p.list_price,
  };
}
export const rate = (e: ReturnType<typeof estimate>, strategy: Strategy) =>
  strategy === "Flip" ? e.roi : e.yieldOnCost;
export const money = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
export const percent = (n: number) => (n * 100).toFixed(1) + "%";
export const locationText = (p: Listing) => p.city + ", " + p.state;
// Max whole-dollar bid including rounded closing costs. Use the same cash-flow
// model as the card so the price immediately above the ceiling fails the target.
export function maxOffer(
  p: Listing,
  mode: Strategy,
  stress: Stress,
  target: number,
  caps?: { total: number | null; repairs: number | null } | null,
) {
  if (!Number.isInteger(target) || target < 1 || target > 100)
    throw new RangeError("Target must be 1–100%");
  const e = estimate(p, stress);
  const available = mode === "Flip" ? e.sale - e.selling : e.net;
  const divisor = mode === "Flip" ? 100 + target : target;
  const maxCost = Math.floor((available * 100) / divisor);
  if (caps?.repairs != null && e.repair > caps.repairs) return 0;
  const allowance = Math.min(maxCost, caps?.total ?? Infinity) - e.repair;
  if (allowance <= 0) return 0;
  // At the half-dollar boundary, Math.round rounds the fee up.
  return Math.floor((allowance * 100 + 49) / 102);
}
