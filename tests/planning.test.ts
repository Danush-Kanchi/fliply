import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/catalog.ts";
import { defaults, estimate, validPrefs } from "../src/model.ts";
import { initial, stressCase } from "../src/profile.ts";
import {
  optimize,
  objectives,
  project,
  recap,
  scenarios,
  highlights,
  type Objective,
} from "../src/planning.ts";

test("a hold counts each rent year and one exit, with no value double count", () => {
  const p = {
    ...data[0],
    list_price: 100000,
    repair_estimate: 18000,
    arv_estimate: 150000,
    rent_estimate_monthly: 1000,
  };
  const [start, year1, year2] = project(p, 2, {
    appreciation: 10,
    growth: 5,
    vacancy: 5,
  });
  assert.equal(start.value, 150000);
  assert.equal(start.cumulative, 0);
  assert.equal(start.gain, 18000);
  assert.equal(year1.net, 7800);
  assert.equal(year1.net, estimate(p).net);
  assert.equal(year2.value, 181500);
  assert.equal(year2.cumulative, 15990);
  assert.equal(year2.proceeds, 166980);
  assert.equal(year2.gain, 62970);
  assert.equal(year2.roi, 62970 / 120000);
});
test("downside, upside, invalid horizons and vacancy limits", () => {
  const p = data[0];
  for (const n of [1, 3, 5, 10]) {
    const gains = Object.values(scenarios).map(
      (s) => project(p, n, s).at(-1)!.gain,
    );
    assert.ok(gains[0] < gains[1] && gains[1] < gains[2]);
  }
  assert.equal(project(p, 1, { ...scenarios.Base, vacancy: 70 })[1].net, 0);
  assert.throws(() => project(p, 0, scenarios.Base));
  assert.throws(() => project(p, 11, scenarios.Base));
  assert.throws(() => project(p, 5, { ...scenarios.Base, vacancy: -1 }));
});

// Independently enumerate every affordable subset. No shared optimizer or
// estimate calls here, so a pricing or pruning error can't confirm itself.
function bruteForce(budget: number, goal: Objective) {
  const stress = goal === "Stress resilience";
  const diverse = goal === "City diversity";
  const items = data
    .filter((p) => p.status !== "Pending")
    .map((p) => {
      const cost =
        p.list_price +
        Math.round(p.list_price / 50) +
        Math.round(p.repair_estimate * (stress ? 1.2 : 1));
      const resale = Math.round(p.arv_estimate * (stress ? 0.9 : 1));
      const gain =
        goal === "Rental income" || diverse
          ? Math.round((p.rent_estimate_monthly * 12 * 65) / 100)
          : resale - Math.round((resale * 8) / 100) - cost;
      return { cost, city: p.city, gain };
    });
  let best = [0, 0, 0];
  function visit(
    start: number,
    spent: number,
    value: number,
    cities: string[],
  ) {
    const count = diverse ? cities.length : 0;
    if (
      count > best[0] ||
      (count === best[0] &&
        (value > best[1] || (value === best[1] && spent < best[2])))
    )
      best = [count, value, spent];
    for (let i = start; i < items.length; i++) {
      const p = items[i];
      if (spent + p.cost > budget || (diverse && cities.includes(p.city)))
        continue;
      visit(i + 1, spent + p.cost, value + p.gain, [...cities, p.city]);
    }
  }
  visit(0, 0, 0, []);
  return best;
}
for (const goal of objectives)
  test("optimal mix matches exhaustive search for " + goal, () => {
    for (const budget of [1000, 108900, 200000, 408930, 500000, 750000]) {
      const p = optimize(data, budget, goal, null);
      const ids = p.positions.map((item) => item.p.id);
      assert.equal(new Set(ids).size, ids.length);
      assert.ok(p.cost <= budget);
      assert.deepEqual(
        [goal === "City diversity" ? p.cities : 0, p.value, p.cost],
        bruteForce(budget, goal),
      );
    }
  });
test("optimizer enforces spending caps, availability, uniqueness and positive contribution", () => {
  const p = data.find((x) => x.id === "P021")!;
  const profile = { ...initial, total: 220000, repairs: 30000 };
  assert.equal(
    optimize([p, p], 999999, "Flip profit", profile).positions.length,
    1,
  );
  assert.equal(
    optimize([p], 999999, "Stress resilience", profile).positions.length,
    0,
  );
  assert.equal(
    optimize([{ ...p, status: "Pending" }], 999999, "Flip profit", profile)
      .positions.length,
    0,
  );
  assert.equal(
    optimize([{ ...p, arv_estimate: 10 }], 999999, "Flip profit", profile)
      .positions.length,
    0,
  );
  assert.throws(() => optimize(data, -50, "Flip profit", null));
});
test("invalid saved allocations cannot be persisted", () => {
  const prefs = {
    ...defaults,
    portfolio: {
      budget: 500000,
      goal: "Flip profit",
      shortlist: false,
      ids: ["P001"],
    },
  };
  assert.ok(validPrefs(prefs, data));
  for (const change of [
    { budget: 1 },
    { ids: ["P001", "P001"] },
    { ids: ["P022"] },
    { ids: [] },
    { goal: "Unknown" },
    { ids: ["P999"] },
    { shortlist: 4 },
    { budget: Infinity },
  ]) {
    assert.ok(
      !validPrefs(
        { ...prefs, portfolio: { ...prefs.portfolio, ...change } },
        data,
      ),
    );
  }
});
test("recap uses decisions, respects tied markets and keeps the finalist order", () => {
  const x = recap(data, ["P001", "P021"], ["P004"], ["P021", "P001"], "Rent");
  assert.equal(x.decisions, 3);
  assert.deepEqual(x.markets, ["Dallas", "Fort Worth"]);
  assert.equal(x.best?.id, "P021");
  assert.equal(x.finalists[0].id, "P021");
  assert.equal(recap(data, [], [], [], "Flip").best, undefined);
});
test("every listing has three distinct strengths and one specific caution, even for losses", () => {
  for (const p of data)
    for (const strategy of ["Flip", "Rent"] as const)
      for (const profile of [
        null,
        initial,
        { ...initial, repairs: 0, flipTarget: 60, rentTarget: 25 },
      ]) {
        const h = highlights(p, strategy, profile, data);
        assert.equal(new Set(h.strengths).size, 3, p.id);
        assert.equal(h.strengths.length, 3);
        assert.ok(h.caution.length > 20);
        assert.ok(
          h.strengths.every(
            (x) => !x.includes("NaN") && !x.includes("undefined"),
          ),
        );
      }
  const p = data.find((x) => x.id === "P010")!;
  assert.match(highlights(p, "Flip", null, data).caution, /loses \$49,120/);
  assert.match(
    highlights(data[0], "Flip", { ...initial, repairs: 20000 }, data).caution,
    /over repair limit/,
  );
  assert.ok(estimate(p, stressCase).profit < estimate(p).profit);
});
