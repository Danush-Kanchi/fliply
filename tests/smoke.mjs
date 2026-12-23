import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const w of [1360, 390, 768, 320]) {
    const page = await browser.newPage({
      viewport: { width: w, height: w === 1360 ? 910 : 844 },
      hasTouch: w < 620,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push([r.status(), r.url()]);
    });
    page.setDefaultTimeout(4500);
    await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/", {
      waitUntil: "networkidle",
    });
    const snap = async (label) =>
      page.screenshot({ path: "/tmp/fliply-" + w + label + ".png" });
    await snap("home");
    console.log("Testing width", w);
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const click = async (name) => btn(name).click();
    const noOverflow = async () =>
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await noOverflow();
    if (w <= 620) {
      assert.equal(await page.locator(".deck .steal-tag").count(), 1);
      await click("Grid");
    }
    assert.equal(await page.locator(".grid .steal-tag").count(), 3);
    const badge = await page.locator(".steal-tag").first().boundingBox();
    await page.mouse.click(
      badge.x + badge.width / 2,
      badge.y + badge.height / 2,
    );
    await page.locator(".steal-note").waitFor();
    assert.match(
      await page.locator(".steal-note").innerText(),
      /#1 of 60.*top 5%/,
    );
    await page.screenshot({
      path: "/tmp/fliply-" + w + "deal.png",
      animations: "disabled",
    });
    await click("Close");
    await page.getByLabel("Market", { exact: true }).selectOption("Houston");
    assert.equal(await page.locator(".steal-tag").count(), 0);
    await page.getByLabel("Market", { exact: true }).selectOption("");
    await click("Rent");
    assert.equal(await page.locator(".steal-tag").count(), 3);
    await click("Flip");
    for (const i of [0, 1, 2, 3]) await page.locator(".heart").nth(i).click();
    await page.getByText("Saving…").waitFor({ state: "hidden" });
    await page.reload({ waitUntil: "networkidle" });
    if (w <= 620) await click("Grid");
    assert.equal(await page.locator(".heart[aria-pressed=true]").count(), 4);
    await click("Compare");
    await snap("compare");
    await noOverflow();
    await click("Head to head");
    await page.locator(".battle button").first().click();
    await page.locator(".candidate").first().waitFor();
    await page.locator(".candidate .link").first().click();
    await page.getByLabel("repairs", { exact: true }).fill("20");
    await page.getByLabel("downside", { exact: true }).fill("10");
    await page.waitForTimeout(300);
    await snap("analysis");
    await page.getByLabel("Target return").fill("35");
    await page.locator(".offer strong").waitFor();
    await click("Close");
    await click("Discover");
    await click("Swipe");
    const before = await page.locator(".address").innerText();
    const drag = await page.locator(".drag").boundingBox();
    const x = drag.x + drag.width / 2,
      y = drag.y + 80;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 108, y, { steps: 8 });
    await page.mouse.up();
    await page.getByText("Saving…").waitFor({ state: "hidden" });
    assert.notEqual(await page.locator(".address").innerText(), before);
    await click("Undo");
    assert.equal(await page.locator(".address").innerText(), before);
    if (w < 620) {
      const cdp = await page.context().newCDPSession(page);
      await page.waitForTimeout(300);
      const touch = (type, offset) =>
        cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x: x + offset, y }],
        });
      await touch("touchStart", 0);
      await touch("touchMove", 50);
      await touch("touchMove", 104);
      await touch("touchEnd", 0);
      await page.locator("nav .counter", { hasText: "5" }).waitFor();
      assert.notEqual(await page.locator(".address").innerText(), before);
    }
    await click("Rent");
    await click("Filters");
    await click("3+");
    await click("Close");
    await page.getByLabel("Market", { exact: true }).selectOption("Dallas");
    await click("Grid");
    await page.getByText("Saving…").waitFor({ state: "hidden" });
    await noOverflow();
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
