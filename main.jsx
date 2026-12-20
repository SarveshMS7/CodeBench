import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { fields, options, parents, compare } from "./logic";
import "./style.css";
function download(rows, title) {
  const keys = Object.keys(rows[0]);
  const cell = (x) =>
    '"' +
    String(typeof x === "object" ? JSON.stringify(x) : (x ?? ""))
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          [keys, ...rows.map((r) => keys.map((k) => r[k]))]
            .map((r) => r.map(cell).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = title + ".csv";
  a.click();
}
function Analyzer({ db, done }) {
  const [preview, view] = useState(),
    [busy, wait] = useState(false),
    [error, message] = useState("");
  async function call(endpoint, data) {
    wait(true);
    message("");
    try {
      const r = await fetch("/api/" + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!r.ok) throw Error(await r.text());
      const result = await r.json();
      if (endpoint === "analyze") view(result);
      else done(result, preview.repo);
    } catch (e) {
      message(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <article>
      <h2>Generate tests from GitHub</h2>
      <p>
        Analyze a public repository. Leave the revision blank to use its default
        branch.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          view();
          call("analyze", Object.fromEntries(new FormData(e.target)));
        }}
      >
        <label>
          GitHub URL
          <input
            type="url"
            required
            name="url"
            placeholder="https://github.com/owner/project"
          />
        </label>
        <label>
          Branch or commit
          <input name="ref" placeholder="Default branch" />
        </label>
        <button disabled={busy} className="primary">
          {busy ? "Working…" : "Analyze repository"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {preview && (
        <>
          <h3>
            {preview.repo.Name} · {preview.repo.Commit.slice(0, 10)}
          </h3>
          <p>
            {preview.total} files listed · {preview.files.length} sampled ·{" "}
            {preview.repo.Languages || "No recognized languages"}
          </p>
          <p>
            Sampled package dependencies:{" "}
            {preview.dependencies.join(", ") || "None detected"}
          </p>
          {preview.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
          <p>
            Review each draft. Existing IDs at this revision are skipped. Runs
            remain pending until you test in Code0.
          </p>
          <button
            className="primary"
            disabled={busy || !preview.cases.length}
            onClick={() =>
              call("import", { version: db.version, data: preview })
            }
          >
            Import {preview.cases.length} cases
          </button>
          {preview.cases.map((c) => (
            <details key={c.ID}>
              <summary>
                {c.Category} · {c.Title}
              </summary>
              <p>{c.Prompt}</p>
              <label>
                Expected result
                <textarea
                  value={c.Expected}
                  onChange={(e) => {
                    c.Expected = e.target.value;
                    view({ ...preview });
                  }}
                />
              </label>
              <a href={c.References} target="_blank" rel="noreferrer">
                Check source
              </a>{" "}
              <button
                onClick={() =>
                  view({
                    ...preview,
                    cases: preview.cases.filter((x) => x !== c),
                  })
                }
              >
                Exclude
              </button>
            </details>
          ))}
        </>
      )}
    </article>
  );
}
function App({ initial }) {
  const [all, set] = useState(initial),
    [scope, select] = useState(""),
    [page, go] = useState("Overview"),
    [form, edit] = useState(),
    [q, search] = useState(""),
    [detail, show] = useState();
  const db = { ...all };
  if (scope) {
    db.Cases = all.Cases.filter((c) => c.Repository === scope);
    db.Runs = all.Runs.filter((r) => db.Cases.some((c) => c.key === r.Case));
    db.Findings = all.Findings.filter((f) =>
      db.Runs.some((r) => r.key === f.Run),
    );
  }
  const cases = db.Cases.map((c) => ({
    ...c,
    Actual: db.Runs.find((r) => r.Case === c.key)?.Actual || "",
    Evidence: db.Runs.find((r) => r.Case === c.key)?.Evidence || "",
    Verification: db.Runs.find((r) => r.Case === c.key)?.Verification || "",
    Result: db.Runs.find((r) => r.Case === c.key)?.Status || "Pending",
  }));
  const groups = ["All categories", ...new Set(cases.map((c) => c.Category))];
  const counts = groups.map((Category, i) => {
    const list = cases.filter((c) => !i || c.Category === Category);
    return {
      Category,
      Total: list.length,
      ...Object.fromEntries(
        [...options.Status, "Pending"].map((s) => [
          s,
          list.filter((c) => c.Result === s).length,
        ]),
      ),
    };
  });
  const { Pass, Fail, Total, Pending } = counts[0];
  const label = (r) =>
    r.Name || r.Title || r.snapshot.ID + " · " + r.Status + " · " + r.date;
  const rows = (page === "Cases" ? cases : db[page] || []).filter((r) =>
    JSON.stringify(r).toLowerCase().includes(q.toLowerCase()),
  );
  async function save(data, id) {
    try {
      const res = await fetch("/api/" + page, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, id, version: db.version }),
      });
      if (!res.ok) throw Error(await res.text());
      set(await res.json());
      if (id === scope && !data) select("");
      edit();
      show();
      search("");
    } catch (e) {
      alert(e.message);
    }
  }
  return (
    <>
      <header>
        <b>◈ CodeBench</b>
        {["Overview", ...Object.keys(fields)].map((k) => (
          <button
            className={page === k ? "active" : ""}
            key={k}
            onClick={() => {
              go(k);
              edit();
              show();
              search("");
            }}
          >
            {k}
          </button>
        ))}
      </header>
      <main>
        <small>QUALITY LAB / LOCAL WORKSPACE</small>
        <h1>{page === "Overview" ? "Test overview" : page}</h1>
        {page === "Repositories" ? (
          <Analyzer
            db={all}
            done={(newDb, repo) => {
              set(newDb);
              select(
                newDb.Repositories.find(
                  (r) =>
                    r.URL.toLowerCase().replace(/\/$/, "") ===
                      repo.URL.toLowerCase() && r.Commit === repo.Commit,
                ).key,
              );
              go("Cases");
              edit();
              show();
              search("");
            }}
          />
        ) : (
          <select
            aria-label="Repository filter"
            value={scope}
            onChange={(e) => {
              select(e.target.value);
              edit();
              show();
              search("");
            }}
          >
            <option value="">All repositories</option>
            {all.Repositories.map((r) => (
              <option key={r.key} value={r.key}>
                {r.Name} · {r.Commit.slice(0, 10)}
              </option>
            ))}
          </select>
        )}
        {page === "Overview" ? (
          <>
            <section>
              {Object.entries({
                "Test cases": Total,
                Executed: Total - Pending,
                "Pass rate":
                  Pass + Fail
                    ? Math.round((100 * Pass) / (Pass + Fail)) + "%"
                    : "—",
                Findings: db.Findings.length,
              }).map(([k, v]) => (
                <article key={k}>
                  {k}
                  <strong>{v}</strong>
                </article>
              ))}
            </section>
            <article>
              <button onClick={() => download(counts, "coverage")}>
                Export coverage
              </button>
              <h2>Latest result by category</h2>
              <table>
                <thead>
                  <tr>
                    {Object.keys(counts[0]).map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {counts.map((r, i) => (
                    <tr key={i}>
                      {Object.values(r).map((x, j) => (
                        <td key={j}>{x}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>Pass rate excludes blocked and pending cases.</p>
            </article>
            <article>
              <h2>Regression review</h2>
              {!cases.length &&
                "Start by adding a repository, then create a case and record two runs."}
              {cases.map((c) => {
                const [b, a] = db.Runs.filter((r) => r.Case === c.key);
                return (
                  <p key={c.key}>
                    {c.ID} · {c.Title} —{" "}
                    {a
                      ? a.Status + " → " + b.Status + " / " + compare(a, b)
                      : "Needs two runs"}
                  </p>
                );
              })}
            </article>
          </>
        ) : (
          <>
            <section>
              <input
                placeholder="Search records"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
              <button
                disabled={!rows.length}
                onClick={() => download(rows, page)}
              >
                Export CSV
              </button>
              <button className="primary" onClick={() => edit({})}>
                + Add record
              </button>
            </section>
            {form && (
              <form
                key={form.key || "new"}
                onSubmit={(e) => {
                  e.preventDefault();
                  save(Object.fromEntries(new FormData(e.target)), form.key);
                }}
              >
                {fields[page].split(" ").map((name, i) => {
                  const parent = i === 0 && parents[page];
                  const props = {
                    name,
                    defaultValue:
                      form[name] ?? (name === "Repository" ? scope : undefined),
                    required: ![
                      "Description",
                      "Languages",
                      "Evidence",
                      "References",
                    ].includes(name),
                  };
                  return (
                    <label key={name}>
                      {name}
                      {props.required ? " *" : ""}
                      {parent ? (
                        <select {...props}>
                          <option value="">Select existing {name}</option>
                          {db[parent]
                            .filter(
                              (r) =>
                                parent !== "Repositories" ||
                                !scope ||
                                r.key === scope,
                            )
                            .map((r) => (
                              <option key={r.key} value={r.key}>
                                {r.ID || ""} {label(r)} {r.Commit?.slice(0, 10)}
                              </option>
                            ))}
                        </select>
                      ) : options[name] ? (
                        <select {...props}>
                          {options[name].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      ) : [
                          "Steps",
                          "Prompt",
                          "Expected",
                          "Actual",
                          "Verification",
                        ].includes(name) ? (
                        <textarea {...props} />
                      ) : (
                        <input {...props} />
                      )}
                    </label>
                  );
                })}
                <button className="primary">Save record</button>
                <button type="button" onClick={() => edit()}>
                  Cancel
                </button>
              </form>
            )}
            {!rows.length && <article>No matching records</article>}
            {rows.map((r) => (
              <article key={r.key}>
                <button onClick={() => show(detail === r.key ? null : r.key)}>
                  Details
                </button>{" "}
                <b>
                  {r.ID} {label(r)}
                </b>{" "}
                {r.Result || r.State || r.Branch}
                {detail === r.key && (
                  <>
                    {r.References?.startsWith("https://github.com/") && (
                      <a href={r.References} target="_blank" rel="noreferrer">
                        Check source
                      </a>
                    )}
                    <pre>{JSON.stringify(r, null, 2)}</pre>
                    {page !== "Runs" && (
                      <>
                        <button
                          onClick={() => {
                            edit(r);
                            scrollTo(0, 0);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() =>
                            confirm("Delete this record?") && save(null, r.key)
                          }
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </>
                )}
              </article>
            ))}
          </>
        )}
      </main>
    </>
  );
}
fetch("/api")
  .then((r) => r.json())
  .then((initial) =>
    createRoot(document.querySelector("#root")).render(
      <App initial={initial} />,
    ),
  )
  .catch(
    () =>
      (document.querySelector("#root").textContent =
        "Database unavailable. Check the server and reload."),
  );
