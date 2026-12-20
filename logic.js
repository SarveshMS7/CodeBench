export const fields = {
  Repositories: "Name URL Branch Commit Description Languages",
  Cases:
    "Repository ID Title Category Preconditions Steps Prompt Expected References Priority",
  Runs: "Case Status Actual Verification Evidence Commit OS VSCode Code0 Provider Model",
  Findings:
    "Run Title Type Severity Priority Steps Expected Actual Evidence Attempts State",
};
export const options = {
  Status: ["Pass", "Fail", "Blocked"],
  Severity: ["Low", "Medium", "High", "Critical"],
  Priority: ["Medium", "High", "Low"],
  Type: ["Defect", "Usability", "Feature request"],
  State: ["Reported", "Confirmed", "Resolved", "Closed", "Reopened"],
};
export const parents = {
  Cases: "Repositories",
  Runs: "Cases",
  Findings: "Runs",
};
export function change(db, kind, id, input) {
  const rows = db[kind],
    old = rows.find((x) => x.key === id);
  if (id && !old) throw Error("Record missing");
  if (old && kind === "Runs") throw Error("Runs are immutable");
  if (!input) {
    if (
      Object.entries(parents).some(
        ([k, p]) =>
          p === kind && db[k].some((x) => x[fields[k].split(" ")[0]] === id),
      )
    )
      throw Error("Referenced record");
    db[kind] = rows.filter((x) => x !== old);
    return;
  }
  const row = {
    key: id || crypto.randomUUID(),
    date: new Date().toISOString(),
  };
  for (const name of fields[kind].split(" ")) {
    const v = typeof input[name] === "string" ? input[name].trim() : "";
    if (
      (!v &&
        !["Description", "Languages", "Evidence", "References"].includes(
          name,
        )) ||
      (options[name] && !options[name].includes(v))
    )
      throw Error("Check " + name);
    row[name] = v;
  }
  if (row.URL && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(row.URL))
    throw Error("Use a GitHub repository URL");
  if (row.Commit && !/^[a-f0-9]{7,40}$/i.test(row.Commit))
    throw Error("Enter Git SHA");
  if (row.Attempts && !/^[1-9]\d*$/.test(row.Attempts))
    throw Error("Enter positive attempts");
  if (
    row.ID &&
    rows.some(
      (x) => x.ID === row.ID && x.Repository === row.Repository && x !== old,
    )
  )
    throw Error("Duplicate ID");
  if (parents[kind]) {
    const field = fields[kind].split(" ")[0];
    const parent = db[parents[kind]].find((x) => x.key === row[field]);
    if (!parent || (old && old[field] !== row[field]))
      throw Error("Invalid parent");
    if (kind === "Runs") row.snapshot = { ...parent };
  }
  if (old) Object.assign(old, row);
  else rows.unshift(row);
}
export function compare(a, b) {
  if (!a || !b || a.Case !== b.Case) return "Select two runs of one case";
  if (a.Status === b.Status)
    return a.Status === "Pass"
      ? "Stable"
      : a.Status === "Fail"
        ? "Persistent failure"
        : "Still blocked";
  return b.Status === "Blocked"
    ? "Blocked"
    : a.Status === "Blocked"
      ? "Unblocked"
      : b.Status === "Fail"
        ? "Possible regression"
        : "Improved";
}
export function importSuite(db, { repo, cases }) {
  if (!Array.isArray(cases) || !cases.length || cases.length > 150)
    throw Error("Select 1–150 cases");
  let target = db.Repositories.find(
    (r) =>
      r.URL.replace(/\/$/, "").toLowerCase() === repo.URL.toLowerCase() &&
      r.Commit === repo.Commit,
  );
  if (!target) {
    change(db, "Repositories", null, repo);
    target = db.Repositories[0];
  }
  for (const c of [...cases].reverse()) {
    if (!db.Cases.some((x) => x.Repository === target.key && x.ID === c.ID))
      change(db, "Cases", null, { ...c, Repository: target.key });
  }
  return target.key;
}
