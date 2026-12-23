import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import seed from "../src/data/properties.json" with { type: "json" };
import catalog from "../src/catalog.ts";
import { defaults, estimate, ranked, validPrefs } from "../src/model.ts";
import { stealDeals } from "../src/profile.ts";

test("catalog preserves seed IDs and supplies a distinct photo for every listing", () => {
  assert.deepEqual(catalog.slice(0, seed.length), seed);
  assert.equal(catalog.length, 70);
  for (const field of ["address", "id"] as const)
    assert.equal(new Set(catalog.map((p) => p[field])).size, catalog.length);
  const photos = new Set<string>();
  for (const p of catalog) {
    const photo = readFileSync(
      new URL("../public/homes/" + p.id + ".jpg", import.meta.url),
    );
    assert.equal(photo.readUInt16BE(0), 0xffd8);
    photos.add(photo.toString("base64"));
    assert.ok(
      p.list_price > 0 &&
        p.sqft > 0 &&
        p.repair_estimate >= 0 &&
        p.arv_estimate > 0 &&
        p.rent_estimate_monthly > 0,
    );
    assert.ok(Object.values(estimate(p)).every(Number.isFinite));
  }
  assert.equal(photos.size, catalog.length);
});

test("expanded catalog offers new combinations of type, market, budget and size", () => {
  const rows = ranked(catalog, defaults);
  assert.equal(rows.length, 60);
  assert.equal(new Set(rows.map((p) => p.city)).size, 10);
  assert.equal(new Set(rows.map((p) => p.property_type)).size, 6);
  const prefs = {
    ...defaults,
    city: "St. Louis",
    kind: "Fourplex",
    beds: 8,
    budget: 250000,
  };
  assert.ok(validPrefs(prefs, catalog));
  assert.deepEqual(
    ranked(catalog, prefs).map((p) => p.id),
    ["P043"],
  );
  const deals = rows
    .slice()
    .filter((p) => p.source === "Fliply demo")
    .map((p) => estimate(p));
  assert.ok(deals.some((e) => e.roi < 0 && e.yieldOnCost >= 0.08));
  assert.ok(deals.some((e) => e.roi >= 0.2 && e.yieldOnCost < 0.08));
  assert.ok(deals.some((e) => e.repair === 0));
});

test("Steal Deal stays limited to the top 5% of 60 available homes across the full inventory", () => {
  for (const mode of ["Flip", "Rent"] as const) {
    const top = ranked(catalog, { ...defaults, strategy: mode })
      .slice(0, 3)
      .map((p) => p.id);
    const flagged = stealDeals(catalog, mode, null);
    assert.deepEqual([...flagged.keys()], top);
    for (const deal of flagged.values()) assert.equal(deal.available, 60);
  }
});
