import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 320, 768, 1360]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const snap = async (name) => {
      await page.screenshot({
        path: "/tmp/fliply-" + width + name + ".png",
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
        name,
      );
    };
    console.log(width);
    await page.route("**/homes/P023.jpg", (r) => r.abort());
    await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/", {
      waitUntil: "networkidle",
    });
    await page.locator('img[src="/fallback.svg"]').first().waitFor();
    await snap("qualityhome");
    if (await btn("Search").isVisible()) {
      await btn("Search").click();
      await page.locator("dialog input[type=search]").focus();
      await snap("search");
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector("dialog .find").getBoundingClientRect().top -
              document.querySelector(".modal-top").getBoundingClientRect()
                .bottom >=
            4,
        ),
      );
      await btn("Show results").click();
    }
    await btn("Needs review (7)").click();
    await snap("quality");
    const review = page.getByLabel("Review listing");
    assert.match(await page.locator(".quality").innerText(), /Unavailable/);
    await page.getByLabel("Monthly rent estimate").fill("1700");
    assert.doesNotMatch(
      await page.locator(".quality").innerText(),
      /Unavailable/,
    );
    await review.selectOption("2");
    assert.equal(
      await page.getByText("Unavailable", { exact: true }).count(),
      2,
    );
    await review.selectOption("6");
    await page.getByText(/Possible duplicate of P001/).waitFor();
    await btn("Close").click();
    await btn("Grid").click();
    await btn("Analyze 1238 Ash Dr").click();
    await page.locator(".quality summary").click();
    await page.getByLabel("Repairs estimate").fill("-1");
    assert.ok(await btn("Apply estimates").isDisabled());
    await page.getByLabel("Repairs estimate").fill("30000");
    await btn("Apply estimates").click();
    await snap("estimates");
    assert.match(await page.locator("dialog .summary").innerText(), /68,840/);
    await btn("Reset estimates").click();
    assert.match(await page.locator("dialog .summary").innerText(), /82,840/);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
