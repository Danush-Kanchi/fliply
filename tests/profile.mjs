import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const w of [390, 1360, 320, 768]) {
    const page = await browser.newPage({
      viewport: { width: w, height: w > 1000 ? 910 : 844 },
      hasTouch: w < 620,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push([r.status(), r.url()]);
    });
    page.setDefaultTimeout(5000);
    const snap = async (label) => {
      await page.waitForTimeout(260);
      await page.screenshot({ path: "/tmp/fliply-" + w + label + ".png" });
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog")].every(
              (d) => d.scrollWidth <= d.clientWidth,
            ),
        ),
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
    console.log("Profile flow", w);
    await click(/Personalize/);
    await snap("setup");
    await click("Skip for now");
    await click(/Personalize/);
    await click(/^Landlord/);
    await click("Continue");
    await click(/^Conservative/);
    await page.getByLabel("Rental yield target").fill("9");
    await click("Continue");
    await page.getByLabel("Total investment budget").fill("250000");
    await page.getByLabel("Maximum repairs").fill("30000");
    await snap("limits");
    await click("Continue");
    await page.getByRole("checkbox").check();
    await click("Show my deals");
    await settled();
    await page.reload({ waitUntil: "networkidle" });
    await snap("feed");
    assert.equal(await btn("For you").getAttribute("aria-pressed"), "true");
    assert.equal(await btn("Rent").getAttribute("aria-pressed"), "true");
    await page.locator(".fit-badge").first().click();
    await page.getByLabel("View as").waitFor();
    assert.ok(
      (await page.locator(".match-info").innerText()).includes(
        "Landlord · Conservative",
      ),
    );
    await page.getByLabel("View as").selectOption("Opportunist");
    assert.ok(
      (await page.locator(".match-info").innerText()).includes(
        "Opportunist · Aggressive",
      ),
    );
    await snap("match");
    await page.locator(".match-info > summary").click();
    await page.getByLabel("repairs", { exact: true }).fill("20");
    await page.getByLabel("downside", { exact: true }).fill("10");
    await click("Switch");
    assert.equal(
      await page.getByLabel("downside", { exact: true }).inputValue(),
      "10",
    );
    await page
      .locator(".plan")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    assert.match(await page.locator(".plan").innerText(), /9% target/);
    assert.match(await page.locator(".plan").innerText(), /over repair limit/);
    assert.equal(
      await page.locator(".offer strong").innerText(),
      "No viable bid",
    );
    await snap("fallback");
    await click("Save to shortlist");
    await click("Close");
    await click("Edit profile");
    await click("Budget");
    await page.getByLabel("Maximum repairs").fill("0");
    await click("Save now");
    await btn("Analyze 902 Juniper Row Unit 304").waitFor();
    assert.equal(await page.locator(".address").count(), 1);
    await page.getByLabel("Market", { exact: true }).selectOption("Dallas");
    await page.getByText("No more matches in this view").waitFor();
    await click("Explore");
    await page.locator(".outside").first().waitFor();
    await click(/Shortlist/);
    assert.equal(await page.locator(".outside").count(), 1);
    await click("Discover");
    await click("Edit profile");
    await click("Remove profile");
    await click("Remove profile only");
    await settled();
    await page.reload({ waitUntil: "networkidle" });
    await btn(/Personalize/).waitFor();
    await click(/Shortlist/);
    assert.equal(await page.locator(".heart").count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
