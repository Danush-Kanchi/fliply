import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const w of [390, 1360, 320, 768]) {
    const page = await browser.newPage({
      viewport: { width: w, height: w > 1000 ? 930 : 844 },
      hasTouch: w < 620,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push([r.status(), r.url()]);
    });
    page.setDefaultTimeout(5000);
    const snap = async (label) => {
      await page.screenshot({
        path: "/tmp/fliply-" + w + label + ".png",
        animations: "disabled",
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
    console.log("Review flow", w);
    await click("Map");
    await snap("map");
    assert.equal(await page.locator(".market-pin").count(), 10);
    const pins = await page
      .locator(".market-pin")
      .evaluateAll((buttons) =>
        buttons.map((b) => b.getBoundingClientRect().toJSON()),
      );
    for (const [i, a] of pins.entries())
      for (const b of pins.slice(i + 1)) {
        assert.ok(
          a.right <= b.left ||
            a.left >= b.right ||
            a.bottom <= b.top ||
            a.top >= b.bottom,
          "overlapping market buttons",
        );
      }
    await click("Show St. Louis listings");
    await click("Analyze 6621 Silver Ferry Ave");
    await page.getByText(/all units combined/).waitFor();
    await click("Close");
    await click("Zoom in");
    await click("Reset map");
    await click("Show Dallas listings");
    await click("Save 754 Mesquite Dr");
    await click("Analyze 754 Mesquite Dr");
    await page.locator("dialog .journal-launch").click();
    await page
      .getByLabel("Decision notes")
      .fill("Two exit options. Compare repair quotes.");
    await page.getByLabel("Target offer ($)").fill("175000");
    await page
      .getByLabel("Questions for the agent")
      .fill("When was the roof replaced?");
    await page.getByLabel("Check plumbing and electrical").check();
    await snap("journal");
    await click("Save entry");
    await click("Close");
    await settled();
    await page.reload({ waitUntil: "networkidle" });
    await click("Decision journal");
    await page.locator(".journal-list button").first().click();
    assert.equal(
      await page.getByLabel("Target offer ($)").inputValue(),
      "175000",
    );
    assert.ok(
      await page.getByLabel("Check plumbing and electrical").isChecked(),
    );
    await page.getByLabel("Decision notes").fill("Changed");
    await page.keyboard.press("Escape");
    await click("Discard changes");
    await click("Grid");
    for (const address of ["1238 Ash Dr", "923 Birch Ave", "1264 Willow Blvd"])
      await click("Save " + address);
    await click("Compare");
    await click("What changed my top three?");
    await snap("changes");
    assert.match(
      await page.locator(".scenario-answer").innerText(),
      /1 new pick/,
    );
    await page
      .locator(".scenario-controls")
      .getByRole("button", { name: "Base" })
      .click();
    assert.match(
      await page.locator(".scenario-answer").innerText(),
      /unchanged/,
    );
    await click("Stress");
    await click("Apply 3 picks");
    assert.match(await page.locator(".compare").innerText(), /Willow/);
    await click("Undo scenario");
    assert.match(await page.locator(".compare").innerText(), /Birch/);
    await click("Discover");
    await click("Map");
    await page.getByLabel("Market", { exact: true }).selectOption("Houston");
    assert.equal(await page.locator(".market-pin").count(), 1);
    await click("Decision journal");
    await page.locator(".journal-list button").first().click();
    assert.match(
      await page.getByLabel("Decision notes").inputValue(),
      /Two exit/,
    );
    await click("Delete journal entry");
    await click("Delete entry");
    await settled();
    await click("Decision journal");
    await page.getByText("No entries yet").waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
