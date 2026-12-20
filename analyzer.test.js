import test from "node:test";
import assert from "node:assert/strict";
import { analyze, generate } from "./analyzer.js";
import { importSuite, change } from "./logic.js";
function fixture(name, symbol) {
  const repo = {
    Name: name,
    URL: "https://github.com/example/" + name,
    Branch: "main",
    Commit: "a".repeat(40),
  };
  const p = name + ".py";
  return { repo, ...generate(repo, [p], [[p, "def " + symbol + "():"]]) };
}
test("suites use actual declarations and pinned references", () => {
  const a = fixture("alpha", "get_alpha");
  assert.ok(
    a.cases.some(
      (c) =>
        c.Expected.includes("get_alpha") &&
        c.References.endsWith("alpha.py#L1"),
    ),
  );
  assert.ok(!JSON.stringify(a).includes("main.jsx"));
});
test("repeat imports retain local edits and separate projects", () => {
  const db = { Repositories: [], Cases: [], Runs: [], Findings: [] };
  const a = fixture("alpha", "get_alpha"),
    b = fixture("beta", "get_beta");
  const key = importSuite(db, a);
  change(db, "Cases", db.Cases[0].key, { ...db.Cases[0], Title: "Reviewed" });
  importSuite(db, a);
  importSuite(db, b);
  assert.equal(db.Repositories.length, 2);
  assert.equal(
    db.Cases.filter((c) => c.Repository === key).length,
    a.cases.length,
  );
  assert.ok(db.Cases.some((c) => c.Title === "Reviewed"));
});
test("reject non-GitHub addresses and handle missing repos", async () => {
  await assert.rejects(analyze("https://example.com/a/b"), /github.com/);
  await assert.rejects(
    analyze("https://github.com/a/b", "", async () => ({ status: 404 })),
    /404/,
  );
});
