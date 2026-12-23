import type { D1Database } from "@cloudflare/workers-types";
import data, { review } from "./catalog";
import { defaults, validPrefs } from "./model";

export default {
  async fetch(request: Request, { DB }: { DB: D1Database }) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/workspace")
      return new Response("Not found", { status: 404 });
    const cookie = request.headers
      .get("Cookie")
      ?.match(/(?:^|; *)fliply=([a-f0-9-]{36})(?:;|$)/)?.[1];
    const headers = new Headers({ "Cache-Control": "private, no-store" });
    const respond = (body: unknown, status = 200) =>
      Response.json(body, { status, headers });
    if (request.method === "GET") {
      const row = cookie
        ? await DB.prepare(
            "SELECT revision, preferences FROM investors WHERE id = ?",
          )
            .bind(cookie)
            .first<{ revision: number; preferences: string }>()
        : null;
      if (!cookie)
        headers.set(
          "Set-Cookie",
          "fliply=" +
            crypto.randomUUID() +
            "; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000" +
            (url.protocol === "https:" ? "; Secure" : ""),
        );
      return respond({
        data,
        review,
        revision: row?.revision ?? 0,
        prefs: row ? { ...defaults, ...JSON.parse(row.preferences) } : defaults,
      });
    }
    if (request.method !== "PUT")
      return respond({ error: "Method not allowed" }, 405);
    if (!cookie || request.headers.get("Origin") !== url.origin)
      return respond({ error: "Refresh your session" }, 403);
    if (!request.headers.get("Content-Type")?.startsWith("application/json"))
      return respond({ error: "Expected JSON" }, 415);
    if (Number(request.headers.get("Content-Length")) > 512 * 1024)
      return respond({ error: "Too large" }, 413);
    const input: { prefs: unknown; revision: number } | null = await request
      .json()
      .catch(() => null);
    if (
      !input ||
      !validPrefs(input.prefs, data) ||
      !Number.isSafeInteger(input.revision) ||
      input.revision < 0
    )
      return respond({ error: "Invalid preferences" }, 400);
    const { revision, prefs } = input;
    // Compare-and-swap prevents a stale tab silently replacing newer picks.
    const result =
      revision === 0
        ? await DB.prepare(
            "INSERT OR IGNORE INTO investors(id,revision,preferences) VALUES(?,1,?)",
          )
            .bind(cookie, JSON.stringify(prefs))
            .run()
        : await DB.prepare(
            "UPDATE investors SET revision=revision+1, preferences=?, updated_at=unixepoch() WHERE id=? AND revision=?",
          )
            .bind(JSON.stringify(prefs), cookie, revision)
            .run();
    return result.meta.changes === 1
      ? respond({ revision: revision + 1 })
      : respond({ error: "Stale revision" }, 409);
  },
};
