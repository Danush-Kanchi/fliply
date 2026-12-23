import { validJournal, type Journal } from "./review.ts";
import { validAllocation, type Allocation } from "./planning.ts";
import { estimate, rate, type Strategy, type Listing } from "./investment.ts";
import { recommendations, validProfile, type Investor } from "./profile.ts";
export * from "./investment.ts";
export type Sort = "return" | "price" | "newest" | "income" | "match";
export const defaults = {
  strategy: "Flip" as Strategy,
  journal: {} as Journal,
  portfolio: null as Allocation | null,
  profile: null as Investor | null,
  personalized: false,
  city: "",
  budget: 0,
  beds: 0,
  kind: "",
  pending: false,
  sort: "return" as Sort,
  saved: [] as string[],
  passed: [] as string[],
  finalists: [] as string[],
};
export type Prefs = typeof defaults;

export function ranked(
  data: Listing[],
  prefs: Prefs,
  search = "",
  matches = recommendations(data, prefs),
) {
  const { city, budget, kind, pending, beds, sort, strategy } = prefs;
  const query = search.trim().toLowerCase();
  const score = (p: Listing) => {
    if (sort === "match") return matches.get(p.id)?.score ?? 0;
    if (sort === "price") return -p.list_price;
    if (sort === "newest") return -p.days_listed;
    const e = estimate(p);
    if (sort === "income") return strategy === "Flip" ? e.profit : e.net;
    return rate(e, strategy);
  };
  return data
    .filter(
      (p) =>
        (!prefs.personalized || matches.get(p.id)?.eligible) &&
        (pending || p.status !== "Pending") &&
        (!city || city === p.city) &&
        (!kind || kind === p.property_type) &&
        (!budget || p.list_price <= budget) &&
        p.beds >= beds &&
        !prefs.passed.includes(p.id) &&
        [p.address, p.city, p.state, p.zip]
          .join(" ")
          .toLowerCase()
          .includes(query),
    )
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
}
export function decide(
  p: Prefs,
  id: string,
  action: "pass" | "save" | "remove",
): Prefs {
  const saved = p.saved.filter((i) => i !== id);
  const passed = p.passed.filter((i) => i !== id);
  let finalists = p.finalists.filter((i) => i !== id);
  if (action === "save") {
    saved.push(id);
    if (finalists.length < 3) finalists.push(id);
  }
  if (action === "pass") passed.push(id);
  return { ...p, saved, passed, finalists };
}
export function validPrefs(v: unknown, data: Listing[]): v is Prefs {
  if (!v || typeof v !== "object") return false;
  const p = v as Prefs;
  const validList = (ids: string[]) =>
    Array.isArray(ids) &&
    ids.length <= data.length &&
    ids.length === new Set(ids).size &&
    ids.every((id) => data.some((r) => r.id === id));
  return (
    Object.keys(p).every((key) => Object.hasOwn(defaults, key)) &&
    ["Flip", "Rent"].includes(p.strategy) &&
    validAllocation(p.portfolio, data) &&
    validJournal(p.journal, data) &&
    (p.profile === null || validProfile(p.profile)) &&
    typeof p.personalized === "boolean" &&
    (!p.personalized || p.profile !== null) &&
    (["return", "price", "newest", "income"].includes(p.sort) ||
      (p.sort === "match" && p.personalized)) &&
    (p.city === "" || data.some((r) => r.city === p.city)) &&
    (p.kind === "" || data.some((r) => r.property_type === p.kind)) &&
    Number.isInteger(p.budget) &&
    p.budget >= 0 &&
    p.budget <= 10000000 &&
    Number.isInteger(p.beds) &&
    p.beds >= 0 &&
    p.beds <= 8 &&
    typeof p.pending === "boolean" &&
    validList(p.saved) &&
    validList(p.passed) &&
    validList(p.finalists) &&
    p.finalists.length <= 3 &&
    p.finalists.every((id) => p.saved.includes(id)) &&
    !p.passed.some((id) => p.saved.includes(id))
  );
}
