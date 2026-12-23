import {
  estimate,
  money,
  percent,
  rate,
  type Listing,
  type Strategy,
} from "./investment.ts";
import { limits, stressCase, type Investor } from "./profile.ts";

export type Scenario = {
  appreciation: number;
  growth: number;
  vacancy: number;
};
export const scenarios: Record<string, Scenario> = {
  Downside: { appreciation: -2, growth: 0, vacancy: 12 },
  Base: { appreciation: 3, growth: 2, vacancy: 5 },
  Upside: { appreciation: 5, growth: 4, vacancy: 2 },
};

// Year zero is the repaired home. Rent starts in year one, with no reinvestment.
export function project(p: Listing, years: number, s: Scenario) {
  if (
    !Number.isInteger(years) ||
    years < 1 ||
    years > 10 ||
    ![s.appreciation, s.growth, s.vacancy].every(Number.isFinite) ||
    s.vacancy < 0 ||
    s.vacancy > 70 ||
    s.growth < -100 ||
    s.appreciation < -100
  )
    throw RangeError("Invalid hold scenario");
  const e = estimate(p);
  let cumulative = 0;
  return Array.from({ length: years + 1 }, (_, year) => {
    const value = Math.round(e.sale * (1 + s.appreciation / 100) ** year);
    const net =
      year === 0
        ? 0
        : Math.round(
            (e.gross * (1 + s.growth / 100) ** (year - 1) * (70 - s.vacancy)) /
              100,
          );
    cumulative += net;
    const proceeds = value - Math.round(value * 0.08);
    const gain = proceeds + cumulative - e.cost;
    return { year, value, net, cumulative, proceeds, gain, roi: gain / e.cost };
  });
}

export const objectives = [
  "Flip profit",
  "Rental income",
  "Stress resilience",
  "City diversity",
] as const;
export type Objective = (typeof objectives)[number];
export type Allocation = {
  budget: number;
  goal: Objective;
  shortlist: boolean;
  ids: string[];
};
export function validAllocation(v: unknown, data: Listing[]) {
  if (v === null) return true;
  if (!v || typeof v !== "object") return false;
  const a = v as Allocation;
  if (
    !Object.keys(a).every((k) =>
      ["goal", "budget", "shortlist", "ids"].includes(k),
    ) ||
    !Number.isInteger(a.budget) ||
    a.budget <= 0 ||
    a.budget > 10000000 ||
    !objectives.includes(a.goal) ||
    typeof a.shortlist !== "boolean" ||
    !Array.isArray(a.ids) ||
    a.ids.length === 0 ||
    a.ids.length > data.length
  )
    return false;
  const picks = data.filter(
    (p) => a.ids.includes(p.id) && p.status !== "Pending",
  );
  if (picks.length !== a.ids.length) return false;
  const sum = totals(picks, a.goal);
  return (
    sum.cost <= a.budget &&
    (a.goal !== "City diversity" || sum.cities === picks.length)
  );
}

export function position(p: Listing, goal: Objective) {
  const e = estimate(p),
    stressed = estimate(p, stressCase);
  const cost = goal === "Stress resilience" ? stressed.cost : e.cost;
  const value =
    goal === "Flip profit"
      ? e.profit
      : goal === "Stress resilience"
        ? stressed.profit
        : e.net;
  return { p, cost, value };
}
export function totals(rows: Listing[], goal: Objective) {
  const positions = rows.map((r) => position(r, goal));
  return {
    positions,
    cities: new Set(rows.map((r) => r.city)).size,
    value: positions.reduce((n, x) => n + x.value, 0),
    cost: positions.reduce((n, x) => n + x.cost, 0),
  };
}

type Mix = { rows: Listing[]; cost: number; value: number };
// Each group contributes at most one selection. For diversity a group is a
// city, otherwise it is a single property. Later groups are disjoint, so
// a more expensive partial solution with no better objective is dominated.
export function optimize(
  rows: Listing[],
  budget: number,
  goal: Objective,
  profile: Investor | null,
) {
  if (!Number.isInteger(budget) || budget < 0 || budget > 10000000)
    throw RangeError("Invalid budget");
  const diverse = goal === "City diversity";
  const groups = new Map<string, ReturnType<typeof position>[]>();
  const used = new Set<string>();
  for (const p of rows) {
    if (p.status === "Pending" || used.has(p.id)) continue;
    used.add(p.id);
    if (
      profile &&
      limits(
        estimate(p, goal === "Stress resilience" ? stressCase : undefined),
        profile,
      ).length
    )
      continue;
    const item = position(p, goal);
    if (item.cost > budget || item.value <= 0) continue;
    const key = diverse ? p.city : p.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }
  const better = (a: Mix, b: Mix) =>
    (diverse ? a.rows.length - b.rows.length : 0) || a.value - b.value;
  let frontier: Mix[] = [{ rows: [], cost: 0, value: 0 }];
  for (const choices of groups.values()) {
    const candidates = frontier.slice();
    for (const item of choices)
      for (const mix of frontier) {
        const cost = mix.cost + item.cost;
        if (cost <= budget)
          candidates.push({
            rows: [...mix.rows, item.p],
            cost,
            value: mix.value + item.value,
          });
      }
    candidates.sort((a, b) => a.cost - b.cost || better(b, a));
    frontier = [];
    for (const m of candidates)
      if (!frontier.length || better(m, frontier.at(-1)!) > 0) frontier.push(m);
  }
  return totals(frontier.at(-1)!.rows, goal);
}

export function recap(
  data: Listing[],
  savedIds: string[],
  passedIds: string[],
  ids: string[],
  mode: Strategy,
) {
  const saved = data.filter((p) => savedIds.includes(p.id));
  const passes = data.filter(
    (p) => passedIds.includes(p.id) && !savedIds.includes(p.id),
  ).length;
  const finalists = ids
    .map((id) => saved.find((p) => p.id === id))
    .filter((p): p is Listing => !!p);
  const counts = new Map<string, number>();
  for (const p of saved) counts.set(p.city, 1 + (counts.get(p.city) ?? 0));
  const top = Math.max(0, ...counts.values());
  const markets = [...counts]
    .filter(([, n]) => n === top)
    .map(([city]) => city)
    .sort();
  const best = [...saved].sort(
    (a, b) => rate(estimate(b), mode) - rate(estimate(a), mode),
  )[0];
  return {
    saved,
    passes,
    decisions: saved.length + passes,
    finalists,
    markets,
    top,
    best,
  };
}

function median(values: number[]) {
  const ordered = values.sort((a, b) => a - b);
  const i = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[i] : (ordered[i - 1] + ordered[i]) / 2;
}
export function highlights(
  p: Listing,
  mode: Strategy,
  profile: Investor | null,
  sample: Listing[],
) {
  const e = estimate(p),
    bad = estimate(p, stressCase),
    flip = mode === "Flip";
  const primary = rate(e, mode),
    stress = rate(bad, mode);
  const target = flip
    ? (profile?.flipTarget ?? 20)
    : (profile?.rentTarget ?? 8);
  const metric = flip ? "flip ROI" : "net yield";
  const positives: string[] = [];
  if (primary >= target / 100)
    positives.push(
      percent(primary) + " " + metric + " meets the " + target + "% target.",
    );
  else if (flip && e.profit > 0)
    positives.push(
      money(e.profit) +
        " projected resale profit after closing, repairs and selling costs.",
    );
  if (flip && bad.profit > 0)
    positives.push(
      money(bad.profit) + " of flip profit remains in the stress test.",
    );
  if (!flip && stress >= target / 100)
    positives.push("Net yield holds at " + percent(stress) + " under stress.");
  if (!flip && e.profit > 0)
    positives.push(
      "Selling after repairs offers a second option with " +
        money(e.profit) +
        " estimated profit.",
    );
  if (
    profile?.total != null &&
    e.cost < profile.total &&
    (profile.repairs === null || e.repair <= profile.repairs)
  )
    positives.push(
      money(profile.total - e.cost) +
        " left in your budget after buying and repairs.",
    );
  const typicalRepair = median(sample.map((r) => r.repair_estimate));
  const typicalUnit = median(sample.map((r) => r.list_price / r.sqft));
  const unit = p.list_price / p.sqft;
  if (e.repair < typicalRepair)
    positives.push(
      "Repairs are " +
        money(typicalRepair - e.repair) +
        " below the median for these " +
        sample.length +
        " listings.",
    );
  if (unit < typicalUnit * 0.95)
    positives.push(
      "At " +
        money(unit) +
        " per sq ft, the asking price is " +
        percent(1 - unit / typicalUnit) +
        " below the sample median.",
    );
  if (flip || primary < target / 100)
    positives.push(
      money(e.net) +
        " estimated annual net rent after the 35% expense allowance.",
    );
  if (p.beds >= 4)
    positives.push(
      p.beds + " bedrooms give larger households more sleeping space.",
    );
  if (p.baths >= 2)
    positives.push(
      p.baths + " bathrooms give occupants more flexibility to share the home.",
    );
  if (p.lot_sqft >= 10000)
    positives.push(
      p.lot_sqft.toLocaleString("en-US") +
        " sq ft of land gives this listing a large lot.",
    );
  if (p.sqft >= 2000)
    positives.push(
      p.sqft.toLocaleString("en-US") +
        " sq ft of interior space across " +
        p.beds +
        " bedrooms.",
    );
  if (["Duplex", "Triplex", "Fourplex"].includes(p.property_type))
    positives.push(
      "A " +
        p.property_type.toLowerCase() +
        " can generate rent from multiple units. Verify each lease.",
    );
  if (p.list_price < 150000)
    positives.push(
      "A " +
        money(p.list_price) +
        " list price keeps the purchase below $150,000.",
    );
  if (p.year_built >= 2000)
    positives.push(
      "Built in " + p.year_built + ", a newer option in this sample.",
    );
  if (p.sqft < 2000)
    positives.push(
      "A compact " +
        p.sqft.toLocaleString("en-US") +
        " sq ft footprint limits the area to renovate.",
    );
  if (primary >= target / 100 && !flip)
    positives.push(
      money(e.net) +
        " estimated net rent per year after operating costs and vacancy.",
    );
  const issues = profile ? limits(e, profile) : [],
    stressed = profile ? limits(bad, profile) : [];
  let caution: string;
  if (p.status === "Pending")
    caution =
      "Already pending. Confirm the seller will consider a backup offer.";
  else if (issues.length)
    caution = "At list price this is " + issues.join(" and ") + ".";
  else if (flip && e.profit === 0)
    caution = "No resale margin remains at the estimated sale price.";
  else if (flip && e.profit < 0)
    caution =
      "The base flip loses " +
      money(-e.profit) +
      ". Break-even resale is " +
      money(e.breakEven) +
      ".";
  else if (flip && bad.profit < 0)
    caution =
      "A 10% lower resale and 20% higher repairs turn the flip into a " +
      money(-bad.profit) +
      " loss.";
  else if (primary < target / 100)
    caution =
      "Estimated " +
      metric +
      " of " +
      percent(primary) +
      " falls short of the " +
      target +
      "% target.";
  else if (stressed.length)
    caution = "A 20% repair overrun puts this " + stressed.join(" and ") + ".";
  else if (stress < target / 100)
    caution =
      "Stress reduces " +
      metric +
      " to " +
      percent(stress) +
      ", below the " +
      target +
      "% target.";
  else if (!flip && e.profit < 0)
    caution =
      "Selling right after renovation would lose an estimated " +
      money(-e.profit) +
      ".";
  else if (p.days_listed >= 60)
    caution =
      "Listed for " +
      p.days_listed +
      " days. Check the pricing history and inspection reports.";
  else if (p.beds >= 4 && p.baths < 2)
    caution =
      "Only " +
      p.baths +
      " baths for " +
      p.beds +
      " bedrooms. Check whether the layout suits local demand.";
  else
    caution =
      "A 20% overrun adds " +
      money(bad.repair - e.repair) +
      " to repairs. Verify the scope with a contractor.";
  return { strengths: positives.slice(0, 3), caution };
}
