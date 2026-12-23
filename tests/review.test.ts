import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/catalog.ts";
import locations from "../src/data/markets.json" with { type: "json" };
import {
  decide,
  defaults,
  validPrefs,
  base,
  rate,
  estimate,
} from "../src/model.ts";
import { initial, stressCase } from "../src/profile.ts";
import {
  emptyEntry,
  validJournal,
  marketStats,
  compareScenario,
  scenario,
} from "../src/review.ts";

const entry = {
  ...emptyEntry,
  updated: 123,
  notes: "Needs inspection",
  checks: [0, 1],
};
test("journal content is bounded and belongs to a known property", () => {
  assert.equal(validJournal({ P001: entry }, data), true);
  assert.equal(validJournal({ unknown: entry }, data), false);
  for (const change of [
    { notes: "x".repeat(601) },
    { questions: "x".repeat(301) },
    { passed: "x".repeat(201) },
    { checks: [1, 1] },
    { checks: [4] },
    { offer: 0 },
    { offer: 1.5 },
    { updated: -1 },
    { unknown: true },
    { notes: " ", checks: [] },
  ]) {
    assert.equal(validJournal({ P001: { ...entry, ...change } }, data), false);
  }
});
test("passing, restoring and removing do not discard a property's notes", () => {
  const journal = { P001: entry };
  let prefs: typeof defaults = { ...defaults, journal };
  for (const action of ["pass", "save", "remove"] as const) {
    const next = decide(prefs, "P001", action);
    assert.deepEqual(next.journal, journal);
    assert.ok(validPrefs(next, data));
    prefs = next;
  }
});
const saved = [
  "754 Mesquite Dr",
  "1238 Ash Dr",
  "923 Birch Ave",
  "1264 Willow Blvd",
].map((address) => data.find((p) => p.address === address)!);
test("scenario preview identifies the outgoing base deal even if handpicked finalists differ", () => {
  const picks = saved.slice(0, 3);
  const result = compareScenario(saved, picks, "Flip", null, stressCase);
  assert.deepEqual(result.removed, [saved[2]]);
  assert.equal(result.added[0].p, saved[3]);
  assert.deepEqual(picks, saved.slice(0, 3));
  const manual = compareScenario(saved, [saved[3]], "Flip", null, stressCase);
  assert.deepEqual(manual.next, result.next);
  assert.deepEqual(manual.baseIds, result.baseIds);
  assert.match(
    manual.changes.find((c) => c.p === saved[2])!.reason,
    /below 20/,
  );
});
test("pending, repair caps, total cost and yield targets can leave fewer than three choices", () => {
  const rental = { ...saved[0], rent_estimate_monthly: 5000 };
  assert.equal(scenario([rental], "Rent", initial, base).top.length, 1);
  const result = scenario(
    [
      { ...rental, status: "Pending" },
      { ...saved[1], rent_estimate_monthly: 100 },
    ],
    "Rent",
    null,
    base,
  );
  assert.equal(result.top.length, 0);
  assert.equal(result.ranked[0].reasons[0], "pending listing");
  assert.match(result.ranked[1].reasons[0], /below 8/);
  const limited = compareScenario(
    saved,
    saved.slice(0, 3),
    "Flip",
    { ...initial, repairs: 0, total: 1000 },
    stressCase,
  );
  assert.deepEqual(limited.next, []);
  assert.match(limited.changes[0].reason, /total budget.*repair limit/);
});
test("all markets are mapped and medians use only supplied rows and the active strategy", () => {
  assert.deepEqual(
    new Set(data.map((p) => p.city)),
    new Set(Object.keys(locations)),
  );
  for (const [x, y] of Object.values(locations))
    assert.ok(x > 0 && x < 780 && y > 0 && y < 620);
  const rows = saved.map((p) => ({ ...p, city: "Dallas" }));
  for (const mode of ["Flip", "Rent"] as const) {
    for (const n of [3, 4]) {
      const subset = rows.slice(0, n);
      const values = subset
        .map((p) => rate(estimate(p), mode))
        .sort((a, b) => a - b);
      const [group] = marketStats(subset, mode);
      assert.equal(
        group.median,
        n === 3 ? values[1] : (values[1] + values[2]) / 2,
      );
      assert.equal(group.min, Math.min(...subset.map((p) => p.list_price)));
    }
  }
});
