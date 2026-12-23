import assert from "node:assert/strict";
const origin = process.env.APP_URL || "http://127.0.0.1:5173";
const url = origin + "/api/workspace";
const first = await fetch(url);
assert.equal(first.status, 200);
const cookie = first.headers.get("set-cookie").split(";")[0];
const { prefs, revision, data } = await first.json();
assert.equal(data.length, 70);
assert.equal(data.filter((p) => p.status !== "Pending").length, 60);
const put = (p, from = origin) =>
  fetch(url, {
    method: "PUT",
    headers: { cookie, origin: from, "content-type": "application/json" },
    body: JSON.stringify({ prefs: p, revision }),
  });
assert.equal((await put({ ...prefs, saved: ["missing"] })).status, 400);
assert.equal((await put(prefs, "https://example.com")).status, 403);
const profile = {
  goal: "Landlord",
  risk: "Conservative",
  horizon: "Over 5 years",
  total: 240000,
  repairs: 25000,
  flipTarget: 20,
  rentTarget: 8,
  learn: true,
};
assert.equal(
  (await put({ ...prefs, profile: { ...profile, total: -100 } })).status,
  400,
);
assert.equal(
  (await put({ ...prefs, personalized: true, sort: "match" })).status,
  400,
);
const entry = {
  notes: "Roof quote ".repeat(54),
  questions: "Check permits",
  passed: "",
  checks: [1],
  offer: 140000,
  updated: Date.now(),
};
assert.equal(
  (await put({ ...prefs, journal: { P001: { ...entry, checks: [4] } } }))
    .status,
  400,
);
const journal = Object.fromEntries(
  Array.from({ length: 70 }, (_, i) => [
    "P" + String(i + 1).padStart(3, "0"),
    entry,
  ]),
);
const updated = {
  ...prefs,
  journal,
  saved: ["P001", "P070"],
  profile,
  personalized: true,
  sort: "match",
};
assert.equal((await put(updated)).status, 200);
assert.equal((await put(prefs)).status, 409);
const same = await (await fetch(url, { headers: { cookie } })).json();
const other = await (await fetch(url)).json();
assert.deepEqual(same.prefs, updated);
assert.deepEqual(other.prefs, prefs);
console.log(
  "Passed API validation, cross-origin rejection, conflict detection, persistence, and session isolation",
);
