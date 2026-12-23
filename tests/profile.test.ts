import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/data/properties.json" with { type: "json" };
import {
  estimate,
  defaults,
  ranked,
  validPrefs,
  maxOffer,
  base,
} from "../src/model.ts";
import {
  initial,
  preset,
  preferredMode,
  recommendations,
  assess,
  goals,
  horizons,
  risks,
  signals,
  validProfile,
  stressCase,
  stealDeals,
  type Investor,
} from "../src/profile.ts";

function personalized(profile: Investor) {
  return {
    ...defaults,
    profile,
    strategy: preferredMode(profile),
    personalized: true,
    sort: "match" as const,
  };
}
test("profile validation rejects invalid limits, out-of-range targets and unrecognized values", () => {
  assert.ok(validPrefs(personalized(initial), data));
  for (const patch of [
    { risk: "low" },
    { horizon: "" },
    { total: 0 },
    { total: 5.5 },
    { repairs: -1 },
    { total: Infinity },
    { learn: "false" },
    { extra: 1 },
    { flipTarget: 61 },
    { rentTarget: 0 },
  ]) {
    assert.equal(validProfile({ ...initial, ...patch }), false);
    assert.equal(
      validPrefs(personalized({ ...initial, ...patch } as Investor), data),
      false,
    );
  }
  assert.ok(!validPrefs({ ...defaults, personalized: true }, data));
  assert.ok(!validPrefs({ ...defaults, sort: "match" }, data));
});
test("total price includes buying and repairs. Zero repairs differs from no cap", () => {
  const p = data[0],
    cost = estimate(p).cost;
  const profile = { ...initial, total: cost, repairs: p.repair_estimate };
  assert.equal(ranked([p], personalized(profile)).length, 1);
  for (const patch of [
    { total: cost - 1 },
    { total: p.list_price },
    { repairs: p.repair_estimate - 1 },
    { repairs: 0 },
  ]) {
    const prefs = personalized({ ...profile, ...patch });
    assert.equal(ranked([p], prefs).length, 0);
    assert.equal(
      ranked([p], { ...prefs, personalized: false, sort: "return" }).length,
      1,
    );
  }
  assert.equal(ranked([p], personalized(initial)).length, 1);
});
test("risk changes order, landlord starts with rental numbers and horizons change emphasis", () => {
  const first = (p: Investor) => ranked(data, personalized(p))[0].id;
  assert.notEqual(
    first({ ...initial, risk: "Aggressive" }),
    first({ ...initial, risk: "Conservative" }),
  );
  assert.equal(preferredMode(preset("Landlord", initial)), "Rent");
  assert.equal(preferredMode({ ...initial, horizon: "Over 5 years" }), "Rent");
  const weights = horizons.map((h) =>
    assess(data[0], { ...initial, horizon: h }, "Flip").breakdown.map(
      (b) => b.weight,
    ),
  );
  assert.equal(new Set(weights.map((w) => w.join(","))).size, horizons.length);
});
test("every explanation adds up, and filtering never rescales scores", () => {
  for (const goal of goals)
    for (const risk of risks)
      for (const horizon of horizons) {
        const prefs = personalized({ ...initial, goal, risk, horizon });
        const scores = recommendations(data, prefs);
        for (const m of scores.values()) {
          assert.ok(m.score >= 0 && m.score <= 100);
          assert.ok(
            Math.abs(m.breakdown.reduce((s, f) => s + f.weight, 0) - 1) < 1e-10,
          );
          assert.ok(
            Math.abs(
              m.breakdown.reduce((s, f) => s + f.weight * f.value * 100, 0) -
                m.score,
            ) < 1e-10,
          );
        }
        const order = ranked(data, prefs);
        assert.deepEqual(
          order.filter((r) => r.city === "Dallas"),
          ranked(data, { ...prefs, city: "Dallas" }),
        );
        for (let i = 1; i < order.length; i++)
          assert.ok(
            scores.get(order[i - 1].id)!.score >=
              scores.get(order[i].id)!.score,
          );
      }
});
test("swipe feedback is opt-in, excludes self, and carries only five percent", () => {
  const p = data[0],
    twin = { ...p, id: "other" };
  const learn = { ...initial, learn: true };
  const liked = signals([p, twin], { saved: [twin.id], passed: [] });
  const pass = signals([p, twin], { saved: [], passed: [twin.id] });
  assert.deepEqual(
    assess(p, initial, "Flip", liked),
    assess(p, initial, "Flip", pass),
  );
  assert.deepEqual(
    assess(p, learn, "Flip", [{ listing: p, liked: true }]),
    assess(p, learn, "Flip"),
  );
  const good = assess(p, learn, "Flip", liked),
    bad = assess(p, learn, "Flip", pass);
  assert.equal(good.breakdown.at(-1)?.weight, 0.05);
  assert.ok(good.score > bad.score && good.score - bad.score <= 5);
});
test("budget and repair ceilings constrain the bid even after stress", () => {
  const p = data.find((r) => r.id === "P021")!;
  const profile = { ...initial, total: 200000, repairs: 30000 };
  const price = maxOffer(p, "Flip", base, 20, profile);
  assert.ok(price > 0 && price < p.list_price);
  assert.equal(estimate({ ...p, list_price: price }).cost, 200000);
  assert.ok(estimate({ ...p, list_price: price + 1 }).cost > 200000);
  assert.equal(maxOffer(p, "Flip", stressCase, 20, profile), 0);
  assert.ok(
    assess(p, profile, "Flip").stressIssues.includes(
      "$2,400 over repair limit",
    ),
  );
});

test("Steal Deal takes the top 5% before stress checks and never backfills", () => {
  const flips = stealDeals(data, "Flip", null);
  assert.deepEqual([...flips.keys()], ["P023"]);
  assert.equal(flips.get("P023")?.rank, 1);
  assert.equal(flips.has("P029"), false);
  assert.equal(flips.has("P024"), false);
  const rentals = stealDeals(data, "Rent", null);
  assert.deepEqual([...rentals.keys()], ["P021"]);
  assert.equal(rentals.get("P021")?.available, 25);
  assert.equal(
    stealDeals(data, "Flip", { ...initial, flipTarget: 36 }).size,
    0,
  );
  assert.equal(
    stealDeals(data, "Flip", { ...initial, flipTarget: 35 }).size,
    1,
  );
});

test("Steal Deal respects stressed budget limits and excludes pending listings", () => {
  const caps = { ...initial, total: 155880, repairs: 19200 };
  assert.ok(stealDeals(data, "Flip", caps).has("P023"));
  for (const patch of [{ total: 155879 }, { repairs: 19199 }]) {
    assert.ok(!stealDeals(data, "Flip", { ...caps, ...patch }).has("P023"));
  }
  const tied = Array.from({ length: 41 }, (_, i) => ({
    ...data[22],
    id: String(41 - i).padStart(2, "0"),
    status: i === 40 ? "Pending" : "Active",
  }));
  assert.deepEqual([...stealDeals(tied, "Flip", null).keys()], ["02", "03"]);
  assert.equal(stealDeals(tied.slice(0, 19), "Flip", null).size, 0);
});
