import { chromium } from "playwright";

import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(3000);
  await p.goto("http://127.0.0.1:4100");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  async function add(page, values) {
    await click(page);
    await click("+ Add record");
    for (const [key, v] of Object.entries(values)) {
      const el = p.locator('[name="' + key + '"]');
      if (typeof v === "number") await el.selectOption({ index: v });
      else await el.fill(v);
    }
    await click("Save record");
    await p.locator("form").waitFor({ state: "hidden" });
  }
  for (const slug of ["sindresorhus/is", "expressjs/express"]) {
    await click("Repositories");
    await p.fill("[name=url]", "https://github.com/" + slug);
    await click("Analyze repository");
    await p.locator("details").first().waitFor({ timeout: 190000 });
    console.log(slug, await p.locator("details").count());
    await p.getByRole("button", { name: /Import .* cases/ }).click();
    await p.locator("h1").filter({ hasText: "Cases" }).waitFor();
    assert.match(
      await p.locator("select[aria-label] option:checked").innerText(),
      new RegExp(slug),
    );
  }
  await click("Overview");
  await p.screenshot({ path: "overview.png", fullPage: true });
  for (const Status of [0, 1])
    await add("Runs", {
      Case: 1,
      Status,
      Actual: "Synthetic",
      Verification: "Fixture",
      Commit: "abcdef0",
      OS: "Test",
      VSCode: "Fixture",
      Code0: "Fixture",
      Provider: "None",
      Model: "None",
    });
  await add("Findings", {
    Run: 1,
    Title: "Synthetic",
    Steps: "Fixture",
    Expected: "Fixture",
    Actual: "Fixture",
    Attempts: "1",
  });
  await click("Overview");
  assert.match(await p.locator("body").innerText(), /Possible regression/);
  console.log("Browser smoke passed");
} finally {
  await browser.close();
}
