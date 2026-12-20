import test from "node:test";
import assert from "node:assert/strict";
import { change, compare, fields } from "./logic.js";
const db = { Repositories: [], Cases: [], Runs: [], Findings: [] };
const repo = {
  Name: "Repo",
  URL: "https://github.com/test/project",
  Commit: "abcdef0",
  Branch: "main",
};
test("reject invalid URL", () =>
  assert.throws(() =>
    change(db, "Repositories", null, { ...repo, URL: "invalid" }),
  ));
test("relationships and immutable history", () => {
  change(db, "Repositories", null, repo);
  const data = {
    ...Object.fromEntries(fields.Cases.split(" ").map((k) => [k, "Sample"])),
    Priority: "High",
    Repository: db.Repositories[0].key,
  };
  change(db, "Cases", null, data);
  assert.throws(() => change(db, "Cases", null, data));
  assert.throws(() => change(db, "Repositories", data.Repository, null));
  const run = {
    ...Object.fromEntries(fields.Runs.split(" ").map((k) => [k, "Sample"])),
    Commit: repo.Commit,
    Case: db.Cases[0].key,
    Status: "Fail",
  };
  change(db, "Runs", null, run);
  assert.throws(() => change(db, "Runs", db.Runs[0].key, run));
  change(db, "Cases", run.Case, { ...data, Title: "Updated" });
  assert.equal(db.Runs[0].snapshot.Title, "Sample");
});
for (const [a, b, result] of [
  ["Pass", "Fail", "Possible regression"],
  ["Fail", "Pass", "Improved"],
  ["Fail", "Fail", "Persistent failure"],
  ["Blocked", "Pass", "Unblocked"],
])
  test(result, () =>
    assert.equal(
      compare({ Case: "1", Status: a }, { Case: "1", Status: b }),
      result,
    ),
  );
