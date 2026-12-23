import {
  estimate,
  money,
  percent,
  rate,
  type Listing,
  type Strategy,
} from "./investment.ts";

export const goals = [
  "Flipper",
  "Landlord",
  "Conservative",
  "Opportunist",
  "Balanced",
] as const;
export const risks = ["Conservative", "Balanced", "Aggressive"] as const;
export const horizons = [
  "Under 1 year",
  "1–5 years",
  "Over 5 years",
  "Exploring",
] as const;
export type Investor = {
  goal: (typeof goals)[number];
  risk: (typeof risks)[number];
  horizon: (typeof horizons)[number];
  total: number | null;
  repairs: number | null;
  flipTarget: number;
  rentTarget: number;
  learn: boolean;
};
export const initial: Investor = {
  goal: "Balanced",
  risk: "Balanced",
  horizon: "Exploring",
  total: null,
  repairs: null,
  flipTarget: 20,
  rentTarget: 8,
  learn: false,
};
const int = (v: number, min: number, max: number) =>
  Number.isInteger(v) && v >= min && v <= max;
export function validProfile(v: unknown): v is Investor {
  if (!v || typeof v !== "object") return false;
  const p = v as Investor;
  return (
    Object.keys(p).every((k) => Object.hasOwn(initial, k)) &&
    goals.includes(p.goal) &&
    risks.includes(p.risk) &&
    horizons.includes(p.horizon) &&
    (p.total === null || int(p.total, 1, 10000000)) &&
    (p.repairs === null || int(p.repairs, 0, 10000000)) &&
    int(p.flipTarget, 1, 60) &&
    int(p.rentTarget, 1, 25) &&
    typeof p.learn === "boolean"
  );
}

export function preset(goal: Investor["goal"], current: Investor): Investor {
  const risk =
    goal === "Conservative"
      ? "Conservative"
      : goal === "Opportunist"
        ? "Aggressive"
        : "Balanced";
  return {
    ...current,
    goal,
    risk,
    horizon:
      goal === "Flipper"
        ? "Under 1 year"
        : goal === "Landlord"
          ? "Over 5 years"
          : "Exploring",
  };
}
export function preferredMode(p: Investor): Strategy {
  if (p.goal === "Landlord") return "Rent";
  if (p.goal === "Flipper") return "Flip";
  return p.horizon === "Over 5 years" ? "Rent" : "Flip";
}
export const stressCase = { repairs: 20, downside: 10 };

type History = { saved: string[]; passed: string[] };
export function signals(data: Listing[], history: History) {
  return data
    .filter(
      (p) => history.saved.includes(p.id) || history.passed.includes(p.id),
    )
    .map((p) => ({ listing: p, liked: history.saved.includes(p.id) }));
}
export type Signals = ReturnType<typeof signals>;
export function limits(e: ReturnType<typeof estimate>, profile: Investor) {
  const issues: string[] = [];
  if (profile.total !== null && e.cost > profile.total)
    issues.push(money(e.cost - profile.total) + " over total budget");
  if (profile.repairs !== null && e.repair > profile.repairs)
    issues.push(money(e.repair - profile.repairs) + " over repair limit");
  return issues;
}

// Factor order: return, dollars, downside, repair exposure, alternate strategy.
const weights = {
  Conservative: [10, 5, 40, 30, 15],
  Balanced: [25, 20, 25, 15, 15],
  Aggressive: [35, 35, 10, 5, 15],
};
function priorities(profile: Investor, mode: Strategy) {
  const w = [...weights[profile.risk]];
  const goalIndex = {
    Flipper: mode === "Flip" ? 0 : 4,
    Landlord: mode === "Rent" ? 0 : 4,
    Opportunist: 1,
    Conservative: 3,
    Balanced: 4,
  };
  w[goalIndex[profile.goal]] += 10;
  switch (profile.horizon) {
    case "Under 1 year":
      w[mode === "Flip" ? 1 : 4] += 10;
      break;
    case "1–5 years":
      w[2] += 10;
      break;
    case "Over 5 years":
      w[mode === "Rent" ? 0 : 4] += 10;
      break;
  }
  return w;
}
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function assess(
  p: Listing,
  profile: Investor,
  mode: Strategy,
  history: Signals = [],
) {
  const e = estimate(p),
    stress = estimate(p, stressCase);
  const flip = mode === "Flip";
  const target = (flip ? profile.flipTarget : profile.rentTarget) / 100;
  const otherTarget = (flip ? profile.rentTarget : profile.flipTarget) / 100;
  const primary = rate(e, mode),
    alternative = rate(e, flip ? "Rent" : "Flip"),
    downside = rate(stress, mode);
  const income = flip ? e.profit : e.net;
  const exposure = e.repair / p.list_price;
  const w = priorities(profile, mode);
  const factors = [
    {
      label: flip ? "Flip ROI" : "Net yield",
      detail: percent(primary) + " vs " + percent(target) + " target",
      value: clamp(primary / (1.5 * target)),
    },
    {
      label: flip ? "Profit" : "Yearly net rent",
      detail: money(income),
      value: clamp(income / (flip ? 100000 : 30000)),
    },
    {
      label: "Stressed return",
      detail: percent(downside),
      value: clamp(downside / target),
    },
    {
      label: "Lower repair costs",
      detail: percent(exposure) + " of price",
      value: clamp(1 - exposure / 0.25),
    },
    {
      label: flip ? "Rental fallback" : "Resale fallback",
      detail: percent(alternative) + " vs " + percent(otherTarget),
      value: clamp(alternative / otherTarget),
    },
  ];
  // A property's own save/pass never counts as evidence of its appeal.
  const relevant = history.filter((s) => s.listing.id !== p.id);
  if (profile.learn && relevant.length) {
    let hits = 0,
      misses = 0;
    for (const { listing, liked } of relevant) {
      const weight =
        Number(listing.city === p.city) +
        Number(listing.property_type === p.property_type);
      if (liked) hits += weight;
      else misses += weight;
    }
    // Neutral prior keeps one swipe from dominating. Reserve 5% of total weight.
    factors.push({
      label: "Swipe history",
      detail: hits + " positive · " + misses + " negative",
      value: (1 + hits) / (2 + hits + misses),
    });
    w.push(w.reduce((a, b) => a + b, 0) / 19);
  }
  const total = w.reduce((a, b) => a + b, 0);
  const breakdown = factors.map((f, i) => ({
    ...f,
    weight: w[i] / total,
    points: (100 * f.value * w[i]) / total,
  }));
  const score = breakdown.reduce((sum, b) => sum + b.points, 0);
  const issues = limits(e, profile);
  return {
    score,
    breakdown,
    issues,
    eligible: !issues.length,
    primary,
    alternative,
    downside,
    meetsPrimary: primary >= target,
    meetsBackup: alternative >= otherTarget,
    stressIssues: limits(stress, profile),
  };
}
export type Match = ReturnType<typeof assess>;
export function recommendations(
  data: Listing[],
  prefs: History & { profile: Investor | null; strategy: Strategy },
) {
  const matches = new Map<string, Match>();
  if (prefs.profile) {
    const recent = signals(data, prefs);
    for (const p of data)
      matches.set(p.id, assess(p, prefs.profile, prefs.strategy, recent));
  }
  return matches;
}

export const stealDealPercent = 5;

export type StealDeal = {
  rank: number;
  available: number;
  stressedReturn: number;
  target: number;
};

// Rank once against the entire active inventory. Filters, saves and passes
// must never promote a lower-ranked property into a vacant spot.
export function stealDeals(
  data: Listing[],
  mode: Strategy,
  profile: Investor | null,
) {
  const investor = profile ?? initial;
  const target =
    (mode === "Flip" ? investor.flipTarget : investor.rentTarget) / 100;
  const ranked = data
    .filter((p) => p.status !== "Pending")
    .map((p) => ({ p, value: rate(estimate(p), mode) }))
    .sort((a, b) => b.value - a.value || a.p.id.localeCompare(b.p.id));
  const deals = new Map<string, StealDeal>();
  const cutoff = Math.floor((ranked.length * stealDealPercent) / 100);
  for (let i = 0; i < cutoff; i++) {
    const { p } = ranked[i];
    const stressed = estimate(p, stressCase);
    const stressedReturn = rate(stressed, mode);
    if (stressedReturn >= target && !limits(stressed, investor).length) {
      deals.set(p.id, {
        rank: i + 1,
        available: ranked.length,
        stressedReturn,
        target,
      });
    }
  }
  return deals;
}
