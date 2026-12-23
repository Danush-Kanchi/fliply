import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const w of [390, 1360, 320, 768]) {
    const page = await browser.newPage({
      viewport: { width: w, height: w === 1360 ? 910 : 844 },
      hasTouch: w < 620,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push([r.status(), r.url()]);
    });
    page.setDefaultTimeout(6000);
    const snap = async (label) => {
      await page.waitForTimeout(260);
      await page.screenshot({
        animations: "disabled",
        path: "/tmp/fliply-" + w + label + ".png",
      });
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog")].every(
              (d) => d.scrollWidth <= d.clientWidth,
            ),
        ),
        label + " overflow",
      );
    };
    const btn = (name) =>
      page.getByRole("button", { name, exact: typeof name === "string" });
    const click = (name) => btn(name).click();
    const settled = () =>
      page.getByText("Saving…").waitFor({ state: "hidden" });
    await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/", {
      waitUntil: "networkidle",
    });
    console.log("Planning flow", w);
    await page.locator(".address").first().click();
    assert.equal(await page.locator(".brief li").count(), 3);
    assert.equal(await page.locator(".caution").count(), 1);
    await page
      .locator(".brief")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await snap("brief");
    await click("Time Machine");
    await click("10 years");
    await click("Downside");
    const before = await page.locator(".projected-gain").innerText();
    await page.getByLabel("Annual home value change").fill("4");
    assert.notEqual(await page.locator(".projected-gain").innerText(), before);
    await page
      .locator(".projection")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await snap("machine");
    await page.getByText("Year by year", { exact: true }).click();
    assert.equal(await page.locator("tbody tr").count(), 10);
    await click("Close");
    await click("Portfolio");
    assert.match(await page.locator(".allocated-stats").innerText(), /247,120/);
    await snap("portfolio");
    await click(/^City diversity/);
    assert.match(await page.locator(".allocation").innerText(), /4 cities/);
    await click(/^Stress resilience/);
    assert.match(await page.locator(".allocated-stats").innerText(), /149,340/);
    await page.locator(".positions button").first().click();
    assert.equal(
      await page.getByLabel("repairs", { exact: true }).inputValue(),
      "20",
    );
    assert.equal(
      await page.getByLabel("downside", { exact: true }).inputValue(),
      "10",
    );
    await click("Close");
    await click(/^Rental income/);
    await page.locator(".positions button").first().click();
    assert.equal(
      await page
        .locator(".analysis-tabs button[aria-pressed=true]")
        .innerText(),
      "Rent",
    );
    await click("Close");
    await page.getByLabel("Portfolio budget").fill("1000");
    await page.getByText("No eligible mix").waitFor();
    await click("$500k");
    await click("Save portfolio");
    await settled();
    await page.reload({ waitUntil: "networkidle" });
    await click("Portfolio");
    await btn("Portfolio saved").waitFor();
    await click("Saved only");
    await page.getByText("Save a few listings first").waitFor();
    await click("Discover");
    await click("Grid");
    for (let i = 0; i < 3; i++) await page.locator(".heart").nth(i).click();
    await click(/Shortlist/);
    await click(/^Fliply Wrapped/);
    await snap("story");
    await click("Next");
    await page.keyboard.press("ArrowRight");
    await click("Next");
    assert.equal(await page.locator(".story-home").count(), 3);
    await snap("wrapped");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      click("Save recap"),
    ]);
    const bytes = await readFile(await download.path());
    assert.equal(bytes.toString("ascii", 1, 4), "PNG");
    assert.equal(bytes.readUInt32BE(16), 1080);
    if (w === 390) await download.saveAs("/tmp/fliply-recap.png");
    await click("Replay");
    await click("Close");
    await click("Portfolio");
    await click("Remove");
    await settled();
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
