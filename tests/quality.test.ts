import test from "node:test";
import assert from "node:assert/strict";
import data, { review } from "../src/catalog.ts";
import { estimate } from "../src/investment.ts";
import { evaluate, screen } from "../src/quality.ts";
test("complete intake previews agree with the full financial model", () => {
  for (const p of data) {
    const result = evaluate(p),
      e = estimate(p);
    assert.equal(result.roi, e.roi);
    assert.equal(result.yieldRate, e.yieldOnCost);
    assert.deepEqual(result.issues, []);
  }
});
test("missing estimates block only dependent metrics and preserve explicit zero repairs", () => {
  const p = data[0];
  for (const n of [null, 0, -1, Infinity, NaN]) {
    const noRent = evaluate({ ...p, rent_estimate_monthly: n });
    assert.equal(noRent.yieldRate, null);
    assert.equal(noRent.roi, estimate(p).roi);
    const noSale = evaluate({ ...p, arv_estimate: n });
    assert.equal(noSale.roi, null);
    assert.equal(noSale.yieldRate, estimate(p).yieldOnCost);
  }
  for (const n of [null, -1, NaN]) {
    const r = evaluate({ ...p, repair_estimate: n });
    assert.equal(r.roi, null);
    assert.equal(r.yieldRate, null);
  }
  assert.ok(evaluate({ ...p, repair_estimate: 0 }).roi !== null);
});
test("flagged and duplicate rows never enter the ranked catalog", () => {
  assert.equal(review.length, 7);
  const p = data[0];
  const result = screen([
    p,
    { ...p, id: "copy", address: " " + p.address.toUpperCase() + ". " },
    { ...p, id: "x", address: "other", sqft: 0 },
  ]);
  assert.deepEqual(result.data, [p]);
  assert.equal(result.review[0].duplicate, p.id);
  assert.ok(evaluate({ ...p, arv_estimate: 1000000 }).issues.length);
  assert.equal(evaluate({ ...p, list_price: -1 }).roi, null);
});
