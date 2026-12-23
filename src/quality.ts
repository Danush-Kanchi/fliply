import {
  buyingFee,
  sellingFee,
  annualNet,
  type Listing,
} from "./investment.ts";

export const fields = [
  "repair_estimate",
  "arv_estimate",
  "rent_estimate_monthly",
] as const;
export type Field = (typeof fields)[number];
export const labels: Record<Field, string> = {
  repair_estimate: "Repairs",
  arv_estimate: "After-repair value",
  rent_estimate_monthly: "Monthly rent",
};
export type Candidate = Omit<Listing, Field> & Record<Field, number | null>;
export type ReviewItem = { row: Candidate; duplicate?: string };
export function validAmount(n: unknown, allowZero = false): n is number {
  return (
    typeof n === "number" &&
    Number.isFinite(n) &&
    n <= Number.MAX_SAFE_INTEGER / 100 &&
    (allowZero ? n >= 0 : n > 0)
  );
}
export function evaluate(row: Candidate) {
  const {
    list_price: price,
    repair_estimate: repairs,
    arv_estimate: arv,
    rent_estimate_monthly: rent,
  } = row;
  const issues: string[] = [];
  if (!validAmount(price))
    issues.push("Invalid asking price. Both strategies blocked.");
  for (const key of fields)
    if (!validAmount(row[key], key === "repair_estimate"))
      issues.push(labels[key] + (row[key] == null ? " missing." : " invalid."));
  if (!validAmount(row.sqft))
    issues.push("Floor area unavailable. Price per square foot hidden.");
  const cost =
    validAmount(price) && validAmount(repairs, true)
      ? price + buyingFee(price) + Math.round(repairs)
      : null;
  const roi =
    cost !== null && validAmount(arv)
      ? (Math.round(arv) - sellingFee(Math.round(arv)) - cost) / cost
      : null;
  const yieldRate =
    cost !== null && validAmount(rent)
      ? annualNet(Math.round(rent) * 12) / cost
      : null;
  if (roi !== null && roi >= 0.75)
    issues.push(
      "Flip ROI of 75% or more. Check resale comparables and repair quotes.",
    );
  if (yieldRate !== null && yieldRate >= 0.2)
    issues.push("Net yield of 20% or more. Verify rent and unit count.");
  return { issues, roi, yieldRate };
}
export function screen(rows: Candidate[]) {
  const data: Listing[] = [],
    review: ReviewItem[] = [];
  const addresses = new Map<string, string>(),
    ids = new Set<string>();
  for (const row of rows) {
    const address = [row.address, row.city, row.state, row.zip]
      .map((s) =>
        s.trim().toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " "),
      )
      .join("|");
    const duplicate = ids.has(row.id) ? row.id : addresses.get(address);
    if (duplicate || evaluate(row).issues.length) {
      review.push({ row, duplicate });
      continue;
    }
    addresses.set(address, row.id);
    ids.add(row.id);
    data.push(row as Listing);
  }
  return { data, review };
}
