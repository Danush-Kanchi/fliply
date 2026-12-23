import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  // Hold the first PUT response body while a second local edit arrives.
  await page.addInitScript(() => {
    const parse = Response.prototype.json;
    Response.prototype.json = async function () {
      const result = await parse.call(this);
      if (
        this.url.endsWith("/api/workspace") &&
        result.revision === 1 &&
        !result.data
      ) {
        await new Promise((resolve) => (window.releaseSave = resolve));
      }
      return result;
    };
  });
  const statuses = [];
  page.on("response", (resp) => {
    if (resp.request().method() === "PUT") statuses.push(resp.status());
  });
  await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/", {
    waitUntil: "networkidle",
  });
  const hearts = page.locator(".heart");
  await hearts.first().click();
  await page.waitForFunction(() => window.releaseSave !== undefined);
  await hearts.nth(1).click();
  await page.evaluate(() => window.releaseSave());
  await page.getByText("Saving…").waitFor({ state: "hidden" });
  assert.deepEqual(statuses, [200, 200]);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.locator(".heart[aria-pressed=true]").count(), 2);
  console.log("Both queued saves survived reload");
} finally {
  await browser.close();
}
