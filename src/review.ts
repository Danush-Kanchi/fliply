import {
  estimate,
  rate,
  percent,
  type Listing,
  type Strategy,
  type Stress,
} from "./investment.ts";
import { initial, limits, type Investor } from "./profile.ts";

export const checklist = [
  "Inspect roof and foundation",
  "Check plumbing and electrical",
  "Confirm repair quote",
  "Check recent sales and rents",
];
export type Entry = {
  notes: string;
  questions: string;
  passed: string;
  offer: number | null;
  checks: number[];
  updated: number;
};
export type Journal = Record<string, Entry>;
export const emptyEntry: Entry = {
  notes: "",
  questions: "",
  passed: "",
  offer: null,
  checks: [],
  updated: 0,
};
export function hasContent(e: Entry) {
  return !!(
    e.notes.trim() ||
    e.questions.trim() ||
    e.passed.trim() ||
    e.offer !== null ||
    e.checks.length
  );
}
export function validJournal(
  value: unknown,
  data: Listing[],
): value is Journal {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.entries(value).every(([id, v]) => {
    if (!data.some((p) => p.id === id) || !v || typeof v !== "object")
      return false;
    const e = v as Entry;
    return (
      Object.keys(e).every((k) => Object.hasOwn(emptyEntry, k)) &&
      typeof e.notes === "string" &&
      e.notes.length <= 600 &&
      typeof e.questions === "string" &&
      e.questions.length <= 300 &&
      typeof e.passed === "string" &&
      e.passed.length <= 200 &&
      (e.offer === null ||
        (Number.isInteger(e.offer) && e.offer > 0 && e.offer <= 10000000)) &&
      Number.isSafeInteger(e.updated) &&
      e.updated > 0 &&
      e.updated <= 8640000000000000 &&
      Array.isArray(e.checks) &&
      e.checks.length <= checklist.length &&
      new Set(e.checks).size === e.checks.length &&
      e.checks.every(
        (n) => Number.isInteger(n) && n >= 0 && n < checklist.length,
      ) &&
      hasContent(e)
    );
  });
}
export function scenario(
  saved: Listing[],
  mode: Strategy,
  profile: Investor | null,
  stress: Stress,
) {
  const investor = profile ?? initial;
  const target =
    (mode === "Flip" ? investor.flipTarget : investor.rentTarget) / 100;
  const ranked = saved
    .map((p) => {
      const e = estimate(p, stress);
      const value = rate(e, mode);
      const reasons = limits(e, investor);
      if (p.status === "Pending") reasons.push("pending listing");
      if (value < target) reasons.push("below " + percent(target) + " target");
      return { p, value, reasons };
    })
    .sort((a, b) => b.value - a.value || a.p.id.localeCompare(b.p.id));
  return {
    ranked,
    top: ranked.filter((r) => !r.reasons.length).slice(0, 3),
    target,
  };
}
export function compareScenario(
  saved: Listing[],
  picks: Listing[],
  mode: Strategy,
  profile: Investor | null,
  stress: Stress,
) {
  const baseline = scenario(saved, mode, profile, { repairs: 0, downside: 0 });
  const after = scenario(saved, mode, profile, stress);
  const next = after.top.map((r) => r.p.id);
  const baseIds = baseline.top.map((r) => r.p.id);
  const removed = picks.filter((p) => !next.includes(p.id));
  const added = after.top.filter((r) => !picks.some((p) => p.id === r.p.id));
  const affected = new Set([...picks.map((p) => p.id), ...next, ...baseIds]);
  const changes = [...affected].map((id) => {
    const p = saved.find((r) => r.id === id)!;
    const before = baseline.ranked.find((r) => r.p.id === p.id)!;
    const result = after.ranked.find((r) => r.p.id === p.id)!;
    const rank = next.indexOf(p.id) + 1,
      was = baseIds.indexOf(p.id) + 1;
    const fromPick = picks.some((r) => r.id === p.id);
    const status = !rank ? "Out" : fromPick ? "Keep" : "Add";
    const reason = result.reasons.length
      ? result.reasons.join(" · ")
      : rank
        ? "#" + rank + " among qualifying saves"
        : "Other qualifying saves rank higher";
    return {
      p,
      status,
      was,
      rank,
      before: before.value,
      after: result.value,
      reason,
    };
  });
  return { next, baseIds, removed, added, changes, target: after.target };
}
export function marketStats(rows: Listing[], mode: Strategy) {
  const groups = new Map<string, Listing[]>();
  for (const p of rows) {
    if (!groups.has(p.city)) groups.set(p.city, []);
    groups.get(p.city)!.push(p);
  }
  return [...groups]
    .map(([city, items]) => {
      const rates = items
        .map((p) => rate(estimate(p), mode))
        .sort((a, b) => a - b);
      const mid = Math.floor(items.length / 2);
      return {
        city,
        items,
        median:
          items.length % 2 ? rates[mid] : (rates[mid - 1] + rates[mid]) / 2,
        min: Math.min(...items.map((p) => p.list_price)),
      };
    })
    .sort((a, b) => b.median - a.median || a.city.localeCompare(b.city));
}
