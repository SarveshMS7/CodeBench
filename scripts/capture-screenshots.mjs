import assert from "node:assert/strict";
import { mkdir, readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const baseUrl = process.env.CODEBENCH_URL || "http://localhost:4100";
const outputDir = resolve("docs", "screenshots");
const chromePath =
  process.env.CHROME ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const desktop = { width: 1440, height: 900 };
const demoVerification =
  "Screenshot demo only; not executed in Code0 or against a live assistant.";
const demoEnvironment = {
  OS: "Windows 11 (screenshot demo)",
  VSCode: "VS Code (screenshot demo)",
  Code0: "Not run (screenshot demo)",
  Provider: "N/A (screenshot demo)",
  Model: "N/A (screenshot demo)",
};

await mkdir(outputDir, { recursive: true });

async function getWorkspace() {
  const response = await fetch(`${baseUrl}/api`);
  assert.equal(response.status, 200, "CodeBench API must be healthy");
  return response.json();
}

async function save(page, filename) {
  await page.screenshot({
    path: resolve(outputDir, filename),
    animations: "disabled",
  });
  console.log(`Saved ${resolve(outputDir, filename)}`);
}

async function openSection(page, name) {
  await page.getByRole("button", { name, exact: true }).click();
  await page
    .getByRole("heading", {
      name: name === "Overview" ? "Test overview" : name,
      exact: true,
    })
    .waitFor();
}

async function submitForm(page) {
  await page.getByRole("button", { name: "Save record" }).click();
  await page.locator("form").waitFor({ state: "hidden" });
}

async function analyzeRepository(page, url) {
  await openSection(page, "Repositories");
  await page.locator('[name="url"]').fill(url);
  await page.getByRole("button", { name: "Analyze repository" }).click();
  await page.getByRole("button", { name: /^Import \d+ cases$/ }).waitFor({
    timeout: 240_000,
  });
  await page.waitForLoadState("networkidle");
}

async function importRepository(page, repoName) {
  const button = page.getByRole("button", { name: /^Import \d+ cases$/ });
  await button.click();
  await page.getByRole("heading", { name: "Cases", exact: true }).waitFor();
  await page.waitForFunction(
    (name) =>
      document
        .querySelector('select[aria-label="Repository filter"]')
        ?.selectedOptions[0]?.textContent?.includes(name),
    repoName,
  );
}

async function addRun(page, testCase, status, actual, commit) {
  await openSection(page, "Runs");
  await page.getByRole("button", { name: "+ Add record" }).click();
  await page.locator('[name="Case"]').selectOption(testCase.key);
  await page.locator('[name="Status"]').selectOption(status);
  await page
    .locator('[name="Actual"]')
    .fill(`DEMO ONLY - ${actual} (illustrative, not a live test result).`);
  await page.locator('[name="Verification"]').fill(demoVerification);
  await page
    .locator('[name="Evidence"]')
    .fill("docs/screenshots/06-test-execution.png");
  await page.locator('[name="Commit"]').fill(commit);
  await page.locator('[name="OS"]').fill(demoEnvironment.OS);
  await page.locator('[name="VSCode"]').fill(demoEnvironment.VSCode);
  await page.locator('[name="Code0"]').fill(demoEnvironment.Code0);
  await page.locator('[name="Provider"]').fill(demoEnvironment.Provider);
  await page.locator('[name="Model"]').fill(demoEnvironment.Model);
  await submitForm(page);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ["--no-sandbox"],
  });

  try {
    const context = await browser.newContext({
      viewport: desktop,
      acceptDownloads: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "Test overview" }).waitFor();

    const expressUrl = "https://github.com/expressjs/express";
    await openSection(page, "Repositories");
    await page.locator('[name="url"]').fill(expressUrl);
    await save(page, "02-repository-registration.png");
    await page.getByRole("button", { name: "Analyze repository" }).click();
    await page.getByRole("button", { name: /^Import \d+ cases$/ }).waitFor({
      timeout: 240_000,
    });
    await page.waitForLoadState("networkidle");
    await save(page, "03-repository-analysis.png");

    const drafts = page.locator("details");
    assert.ok((await drafts.count()) > 0, "Analysis should generate test cases");
    await drafts.first().locator("summary").click();
    await save(page, "04-generated-test-cases.png");
    await importRepository(page, "expressjs/express");

    await analyzeRepository(page, "https://github.com/sindresorhus/is");
    await importRepository(page, "sindresorhus/is");

    let db = await getWorkspace();
    const expressRepo = db.Repositories.find((repo) =>
      repo.URL.toLowerCase().endsWith("/expressjs/express"),
    );
    const isRepo = db.Repositories.find((repo) =>
      repo.URL.toLowerCase().endsWith("/sindresorhus/is"),
    );
    assert.ok(expressRepo && isRepo, "Both public repositories must be imported");

    await openSection(page, "Cases");
    await page.locator('select[aria-label="Repository filter"]').selectOption(expressRepo.key);
    const expressCase = db.Cases.find(
      (item) =>
        item.Repository === expressRepo.key &&
        item.Category === "Structure" &&
        item.Title === "Repository layout",
    );
    assert.ok(expressCase, "Express analysis should include a layout case");
    await page.locator('[placeholder="Search records"]').fill(expressCase.ID);
    const expressCaseCard = page.locator("main article").filter({
      hasText: expressCase.ID,
    });
    await expressCaseCard.getByRole("button", { name: "Details" }).click();
    await save(page, "05-test-case-management.png");

    const existingDemoRuns = db.Runs.filter(
      (run) =>
        run.Case === expressCase.key &&
        run.Verification === demoVerification,
    );
    let passRun = existingDemoRuns.find((run) => run.Status === "Pass");
    let failRun = existingDemoRuns.find((run) => run.Status === "Fail");
    if (!passRun || !failRun) {
      await addRun(
        page,
        expressCase,
        "Pass",
        "the listed top-level entries match the generated repository examples",
        expressRepo.Commit,
      );
      db = await getWorkspace();
      passRun = db.Runs.find(
        (run) =>
          run.Case === expressCase.key &&
          run.Status === "Pass" &&
          run.Verification === demoVerification,
      );
      assert.ok(passRun, "The demonstration pass run should be saved");
    }

    await openSection(page, "Runs");
    const passCard = page.locator("main article").filter({
      hasText: passRun.snapshot.ID,
    }).filter({ hasText: passRun.Status });
    await passCard.getByRole("button", { name: "Details" }).click();
    await save(page, "06-test-execution.png");

    if (!failRun) {
      await addRun(
        page,
        expressCase,
        "Fail",
        "an intentionally mismatched example was entered to demonstrate defect tracking",
        expressRepo.Commit,
      );
      db = await getWorkspace();
      failRun = db.Runs.find(
        (run) =>
          run.Case === expressCase.key &&
          run.Status === "Fail" &&
          run.Verification === demoVerification,
      );
      assert.ok(failRun, "The demonstration fail run should be saved");
    }

    db = await getWorkspace();
    const discoveryCase = db.Cases.find(
      (item) =>
        item.Repository === expressRepo.key &&
        item.Category === "Structure" &&
        item.Title === "File discovery",
    );
    assert.ok(discoveryCase, "Express analysis should include a file case");
    if (
      !db.Runs.some(
        (run) =>
          run.Case === discoveryCase.key &&
          run.Status === "Pass" &&
          run.Verification === demoVerification,
      )
    ) {
      await addRun(
        page,
        discoveryCase,
        "Pass",
        "the generated file path was found in the repository examples",
        expressRepo.Commit,
      );
    }

    db = await getWorkspace();
    if (!db.Findings.some((item) => item.Run === failRun.key)) {
      await openSection(page, "Findings");
      await page.getByRole("button", { name: "+ Add record" }).click();
      await page.locator('[name="Run"]').selectOption(failRun.key);
      await page
        .locator('[name="Title"]')
        .fill("DEMO ONLY - illustrative repository layout discrepancy");
      await page.locator('[name="Type"]').selectOption("Defect");
      await page.locator('[name="Severity"]').selectOption("High");
      await page.locator('[name="Priority"]').selectOption("High");
      await page
        .locator('[name="Steps"]')
        .fill("Screenshot demonstration only; no live test was performed.");
      await page.locator('[name="Expected"]').fill(expressCase.Expected);
      await page
        .locator('[name="Actual"]')
        .fill("DEMO ONLY - intentionally mismatched illustrative value.");
      await page.locator('[name="Evidence"]').fill("");
      await page.locator('[name="Attempts"]').fill("1");
      await page.locator('[name="State"]').selectOption("Reported");
      await submitForm(page);
    }

    await openSection(page, "Findings");
    const findingCard = page.locator("main article").filter({
      hasText: "DEMO ONLY - illustrative repository layout discrepancy",
    });
    await findingCard.getByRole("button", { name: "Details" }).click();
    await save(page, "07-defect-management.png");

    await openSection(page, "Overview");
    await page.getByRole("heading", { name: "Regression review" }).scrollIntoViewIfNeeded();
    await page.getByText("Possible regression", { exact: false }).waitFor();
    await save(page, "08-regression-comparison.png");
    await page.evaluate(() => window.scrollTo(0, 0));
    await save(page, "09-coverage-matrix.png");

    await openSection(page, "Cases");
    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const download = await downloadEvent;
    assert.match(download.suggestedFilename(), /Cases\.csv$/);
    await save(page, "10-report-export.png");

    await openSection(page, "Repositories");
    await page.locator('[name="url"]').fill("https://github.com/not-a-real-account-zzz/repo-404-demo");
    await page.getByRole("button", { name: "Analyze repository" }).click();
    const alert = page.getByRole("alert");
    await alert.waitFor({ timeout: 60_000 });
    await save(page, "11-error-handling.png");

    await openSection(page, "Cases");
    await page.locator('select[aria-label="Repository filter"]').selectOption("");
    await page.locator('[placeholder="Search records"]').fill("Repository layout");
    const matchingLayoutCases = page.locator("main article").filter({
      hasText: /CB-/,
    });
    assert.ok((await matchingLayoutCases.count()) >= 2);
    await page.addStyleTag({
      content:
        "pre { max-height: 150px; overflow: auto; font-size: 10px; line-height: 1; }",
    });
    const isCase = db.Cases.find(
      (item) =>
        item.Repository === isRepo.key &&
        item.Category === "Structure" &&
        item.Title === "Repository layout",
    );
    assert.ok(isCase, "is analysis should include a layout case");
    for (const testCase of [isCase, expressCase]) {
      await page
        .locator("main article")
        .filter({ hasText: testCase.ID })
        .getByRole("button", { name: "Details" })
        .click();
    }
    for (const card of await matchingLayoutCases.all()) {
      const text = await card.innerText();
      if (!text.includes(expressCase.ID) && !text.includes(isCase.ID)) {
        await card.evaluate((element) => {
          element.style.display = "none";
        });
      }
    }
    await save(page, "12-multiple-repositories.png");

    await openSection(page, "Cases");
    await page
      .locator('select[aria-label="Repository filter"]')
      .selectOption(expressRepo.key);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await save(page, "13-responsive-layout.png");
    await page.setViewportSize(desktop);
    await openSection(page, "Overview");
    await page.evaluate(() => window.scrollTo(0, 0));
    await save(page, "01-dashboard.png");

    const expected = [
      "01-dashboard.png",
      "02-repository-registration.png",
      "03-repository-analysis.png",
      "04-generated-test-cases.png",
      "05-test-case-management.png",
      "06-test-execution.png",
      "07-defect-management.png",
      "08-regression-comparison.png",
      "09-coverage-matrix.png",
      "10-report-export.png",
      "11-error-handling.png",
      "12-multiple-repositories.png",
      "13-responsive-layout.png",
    ];
    for (const [index, filename] of expected.entries()) {
      const path = resolve(outputDir, filename);
      assert.ok((await stat(path)).size > 0, `${filename} must not be empty`);
      const image = await readFile(path);
      const expectedSize = index === 12 ? [390, 844] : [1440, 900];
      assert.deepEqual(
        [image.readUInt32BE(16), image.readUInt32BE(20)],
        expectedSize,
        `${filename} must use the requested viewport`,
      );
    }
    console.log(`Verified ${expected.length} screenshots in ${outputDir}`);
    await context.close();
  } finally {
    await browser.close();
  }
}

await main();
