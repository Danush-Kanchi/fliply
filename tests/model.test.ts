import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/data/properties.json" with { type: "json" };
import {
  estimate,
  ranked,
  defaults,
  decide,
  validPrefs,
  rate,
  maxOffer,
  base,
} from "../src/model.ts";

const example = {
  ...data[0],
  list_price: 100000,
  arv_estimate: 180000,
  repair_estimate: 20000,
  rent_estimate_monthly: 1500,
};
test("cash flip deducts buying, rehab and sale costs exactly once", () => {
  const e = estimate(example);
  assert.equal(e.buying, 2000);
  assert.equal(e.cost, 122000);
  assert.equal(e.selling, 14400);
  assert.equal(e.profit, 43600);
  assert.equal(e.roi, 43600 / 122000);
  assert.equal(rate(e, "Flip"), e.roi);
});
test("rent uses net annual income on total cost and distinguishes gross price yield", () => {
  const e = estimate(example);
  assert.equal(e.net, 11700);
  assert.equal(e.grossYield, 0.18);
  assert.equal(rate(e, "Rent"), 11700 / 122000);
});
test("overruns and lower rents or sale prices affect both numerators and denominators", () => {
  const e = estimate(example, { repairs: 20, downside: 10 });
  assert.equal(e.cost, 126000);
  assert.equal(e.sale, 162000);
  assert.equal(e.selling, 12960);
  assert.equal(e.profit, 23040);
  assert.equal(e.net, 10530);
  assert.equal(e.roi, 23040 / 126000);
  assert.equal(e.yieldOnCost, 10530 / 126000);
  assert.equal(estimate(example).profit, 43600);
});
test("losses are shown, not rounded up to zero", () => {
  const e = estimate({ ...example, arv_estimate: 100000 });
  assert.equal(e.profit, -30000);
  assert.ok(e.roi < 0);
});
test("strategy changes ranking and tie breaks are stable", () => {
  const flip = {
    ...example,
    id: "P002",
    arv_estimate: 300000,
    rent_estimate_monthly: 1000,
  };
  assert.equal(ranked([example, flip], defaults)[0], flip);
  assert.equal(
    ranked([example, flip], { ...defaults, strategy: "Rent" })[0],
    example,
  );
  assert.equal(
    ranked([{ ...example, id: "P002" }, example], defaults)[0],
    example,
  );
});
test("filter pending, price boundary, market, beds and search together", () => {
  assert.equal(ranked(data, defaults).length, 25);
  assert.equal(ranked(data, { ...defaults, pending: true }).length, 30);
  assert.deepEqual(
    ranked(
      data,
      { ...defaults, budget: 147000, beds: 4, city: "Dallas" },
      " WALNUT ",
    ).map((p) => p.id),
    ["P004"],
  );
  assert.equal(
    ranked(data, { ...defaults, budget: 146999 }, "walnut dr").some(
      (p) => p.id === "P004",
    ),
    false,
  );
});
test("all seed records have unique IDs, positive amounts and finite base measures", () => {
  assert.equal(new Set(data.map((p) => p.id)).size, 30);
  for (const p of data) {
    assert.ok(
      p.list_price > 0 &&
        p.repair_estimate >= 0 &&
        p.arv_estimate > 0 &&
        p.rent_estimate_monthly > 0,
    );
    assert.ok(Object.values(estimate(p)).every(Number.isFinite));
  }
});
test("finalists are capped, removing a save also removes the finalist", () => {
  let p = defaults;
  for (const r of data.slice(0, 4)) p = decide(p, r.id, "save");
  assert.deepEqual(p.finalists, ["P001", "P002", "P003"]);
  assert.equal(p.saved.length, 4);
  p = decide(p, "P002", "remove");
  assert.deepEqual(p.finalists, ["P001", "P003"]);
  assert.equal(p.saved.includes("P002"), false);
  assert.ok(validPrefs(p, data));
});
test("inconsistent preferences and unknown IDs are rejected", () => {
  const p = decide(defaults, "P001", "pass");
  assert.equal(
    ranked(data, p).some((r) => r.id === "P001"),
    false,
  );
  assert.ok(validPrefs(p, data));
  for (const bad of [
    { saved: ["P001"] },
    { finalists: ["P002"] },
    { passed: ["P099"] },
    { saved: ["P002", "P002"] },
    { budget: -1 },
    { strategy: "unknown" },
    { revision: 4 },
  ]) {
    assert.equal(validPrefs({ ...p, ...bad }, data), false);
  }
});

test("maximum offer meets a target exactly at the whole-dollar boundary", () => {
  assert.equal(maxOffer(example, "Flip", base, 20), 115686);
  assert.equal(maxOffer(example, "Rent", base, 10), 95098);
  assert.equal(
    maxOffer({ ...example, repair_estimate: 200000 }, "Flip", base, 15),
    0,
  );
  assert.throws(() => maxOffer(example, "Rent", base, 0));
  for (const p of data)
    for (const mode of ["Flip", "Rent"] as const)
      for (const stress of [base, { repairs: 20, downside: 10 }])
        for (const t of [5, 10, 15, 20, 30]) {
          const bid = maxOffer(p, mode, stress, t);
          const at = (price: number) =>
            rate(estimate({ ...p, list_price: price }, stress), mode);
          if (bid > 0) assert.ok(at(bid) >= t / 100);
          assert.ok(at(bid + 1) < t / 100);
        }
});
test("break-even is the lowest resale price after the rounded selling fee", () => {
  for (let repairs = 0; repairs < 100; repairs++) {
    const p = { ...example, repair_estimate: repairs };
    const price = estimate(p).breakEven;
    assert.equal(estimate({ ...p, arv_estimate: price }).profit, 0);
    assert.ok(estimate({ ...p, arv_estimate: price - 1 }).profit < 0);
  }
});
