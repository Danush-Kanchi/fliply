import seed from "./data/properties.json" with { type: "json" };
import additions from "./data/additional.json" with { type: "json" };
import { screen, type Candidate } from "./quality.ts";

// Exercise the same intake checks with deliberately imperfect synthetic cases.
const cases: Candidate[] = [
  { ...seed[0], address: "410 Mockingbird Way", rent_estimate_monthly: null },
  { ...seed[1], address: "28 Violet Circle", arv_estimate: null },
  { ...seed[2], address: "809 Magnolia Hill", repair_estimate: null },
  { ...seed[3], address: "32 Orchard Mews", list_price: -1000 },
  { ...seed[4], address: "15 Juniper Terrace", sqft: 0 },
  { ...seed[5], address: "604 Summer Way", arv_estimate: 950000 },
  { ...seed[0] },
].map((row, i) => ({ ...row, id: "Q00" + (i + 1), source: "Quality demo" }));
const { data, review } = screen([...seed, ...additions, ...cases]);
export { review };
export default data;
