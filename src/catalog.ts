import seed from "./data/properties.json" with { type: "json" };
import additions from "./data/additional.json" with { type: "json" };
import type { Listing } from "./investment.ts";

// Keep the challenge's original IDs and records stable for existing workspaces.
const catalog: Listing[] = [...seed, ...additions];
export default catalog;
