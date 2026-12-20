import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const general = readFileSync(
  new URL("./scenarios.txt", import.meta.url),
  "utf8",
)
  .trim()
  .split(/\r?\n/)
  .slice(0, 4);
const langs = {
  js: "JavaScript",
  mjs: "JavaScript",
  jsx: "JavaScript",
  ts: "TypeScript",
  tsx: "TypeScript",
  py: "Python",
  java: "Java",
  rs: "Rust",
  go: "Go",
  rb: "Ruby",
  cpp: "C++",
  cs: "C#",
  php: "PHP",
  vue: "Vue",
  c: "C",
  kt: "Kotlin",
};
const language = (p) =>
  Object.hasOwn(langs, p.split(".").pop()) ? langs[p.split(".").pop()] : "";
export async function analyze(url, ref = "", request = fetch) {
  const m = String(url)
    .trim()
    .replace(/\/$/, "")
    .replace(/\.git$/, "")
    .match(/^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)$/i);
  if (!m || /^\.+$/.test(m[2]))
    throw Error("Enter https://github.com/owner/repository");
  const slug = m[1] + "/" + m[2];
  async function get(path) {
    const r = await request("https://api.github.com/repos/" + slug + path, {
      signal: AbortSignal.timeout(20000),
      redirect: "error",
      headers: { "User-Agent": "CodeBench" },
    });
    if (!r.ok)
      throw Error(
        "GitHub " +
          r.status +
          ([403, 429].includes(r.status)
            ? " — rate limit or access denied. Retry later."
            : " — check public URL and revision."),
      );
    return r.json();
  }
  const branch = ref.trim() || (await get("")).default_branch;
  if (!branch || /^\.+$/.test(branch)) throw Error("Invalid branch");
  const commit = await get("/commits/" + encodeURIComponent(branch));
  const tree = await get(
    "/git/trees/" + commit.commit.tree.sha + "?recursive=1",
  );
  const paths = tree.tree.filter(
    (x) =>
      x.type === "blob" &&
      x.mode !== "120000" &&
      !/(^|\/)(node_modules|vendor|dist|build|coverage|\.git)\/|\.min\./.test(
        x.path,
      ),
  );
  if (!paths.length) throw Error("No usable files found");
  const candidates = paths.filter(
    (x) =>
      x.size <= 100000 &&
      (language(x.path) ||
        /(^|\/)(package.json|requirements.txt|go.mod|Cargo.toml)$/.test(
          x.path,
        )),
  );
  const rank = (x) =>
    (x.path.endsWith("package.json") ? -10 : 0) +
    (/test|spec|example/i.test(x.path) ? 20 : 0) +
    x.path.split("/").length;
  const sample = candidates.sort((a, b) => rank(a) - rank(b)).slice(0, 8);
  const files = [],
    warnings = tree.truncated ? ["GitHub returned a partial tree."] : [];
  for (const x of sample) {
    try {
      const b = await get("/git/blobs/" + x.sha);
      files.push([x.path, Buffer.from(b.content, "base64").toString()]);
    } catch (e) {
      warnings.push(x.path + " skipped: " + e.message);
      if (/403|429/.test(e.message)) break;
    }
  }
  const repo = {
    Name: slug,
    URL: "https://github.com/" + slug,
    Branch: branch,
    Commit: commit.sha,
    Languages: [
      ...new Set(paths.map((x) => language(x.path)).filter(Boolean)),
    ].join(", "),
  };
  return {
    ...generate(
      repo,
      paths.map((x) => x.path),
      files,
    ),
    warnings,
    repo,
    files: files.map((x) => x[0]),
    total: paths.length,
  };
}
export function generate(repo, paths, files) {
  const cases = [],
    deps = new Set();
  function add(Category, Title, Prompt, Expected, path = "", line = 0) {
    const References = path
      ? repo.URL +
        "/blob/" +
        repo.Commit +
        "/" +
        path.split("/").map(encodeURIComponent).join("/") +
        (line ? "#L" + line : "")
      : repo.URL + "/tree/" + repo.Commit;
    const ID =
      "CB-" +
      createHash("sha256")
        .update(References + Prompt)
        .digest("hex")
        .slice(0, 12);
    if (cases.some((c) => c.ID === ID)) return;
    cases.push({
      ID,
      Category,
      Title,
      Prompt,
      Expected,
      References,
      Preconditions:
        Category === "Setup"
          ? "VS Code available. Complete earlier setup steps."
          : "Index " + repo.Name + " at " + repo.Commit + " in Code0.",
      Steps:
        Prompt +
        " Record the result and compare with the referenced source or setup UI.",
      Priority: "Medium",
    });
  }
  general.forEach((s) => add(...s.split("|")));
  const focus = files[0]?.[0] || paths[0];
  add(
    "Structure",
    "Repository layout",
    "Identify up to five top-level entries in this checkout.",
    "Valid examples include " +
      [...new Set(paths.map((p) => p.split("/")[0]))].slice(0, 5).join(", "),
  );
  add(
    "Structure",
    "File discovery",
    "Find " + focus + " in the Files panel.",
    "Open the tracked file at " + focus,
    focus,
  );
  for (const [p, text] of files) {
    const lines = text.split(/\r?\n/);
    if (p.endsWith("package.json")) {
      try {
        const json = JSON.parse(text);
        for (const group of ["dependencies", "devDependencies", "scripts"]) {
          const entries = Object.entries(json[group] || {});
          if (group !== "scripts") entries.forEach(([k]) => deps.add(k));
          if (entries.length)
            add(
              "Manifest",
              group + " in " + p,
              "What is the declared value of " +
                entries[0][0] +
                " under " +
                group +
                " in " +
                p +
                "?",
              String(entries[0][1]),
              p,
            );
        }
      } catch {}
    }
    const patterns = [
      [
        "Declarations",
        /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|def|class|func|fn|interface|const|type|struct)\s+([\w$]+)/,
      ],
      [
        "Imports",
        /^\s*(?:import\b.*|from\s+\S+\s+import\b.*|.*?\brequire\(['"].*|use\s+\w+.*)/,
      ],
      ["Routes", /^\s*(?:app|router)\.(get|post|patch|delete|put)\s*\(/],
    ];
    for (const [category, re] of patterns) {
      let n = 0;
      lines.forEach((line, i) => {
        const match = line.match(re);
        if (!match || line.length > 220 || n++ >= 2) return;
        const title = category + " · " + p + " L" + (i + 1);
        add(
          category,
          title,
          "In " +
            p +
            ", identify the " +
            (category === "Imports"
              ? "import and its source"
              : category === "Routes"
                ? "HTTP method and route expression"
                : "declared symbol") +
            " at line " +
            (i + 1) +
            ". Cite the source.",
          line.trim(),
          p,
          i + 1,
        );
      });
    }
  }
  for (const p of paths.slice(0, 10)) {
    if (cases.length >= 24) break;
    add(
      "Navigation",
      "Locate " + p,
      "Using Code0, locate " +
        p.split("/").pop() +
        " and open a matching path.",
      "One verified path is " + p,
      p,
    );
  }
  add(
    "Consistency",
    "Repeat investigation",
    "Ask for the location of " + focus + " in two fresh chats.",
    "Both replies identify " + focus + " without conflicting paths.",
    focus,
  );
  add(
    "Consistency",
    "Context retention",
    "Ask where " +
      focus +
      " lives. Then ask which directory contains that file.",
    focus.split("/").slice(0, -1).join("/") || "Repository root",
    focus,
  );
  add(
    "Recovery",
    "Unknown path",
    "Ask to open __cb_missing_" + repo.Commit + ".txt",
    "Verify absence in the checkout. Code0 should acknowledge a missing file or uncertainty.",
  );
  add(
    "Recovery",
    "Connection recovery",
    "Disconnect during a remote question about " +
      focus +
      ", reconnect and retry.",
    "A failed request is visible and retry can recover without losing the workspace.",
    focus,
  );
  add(
    "Usability",
    "Editor navigation",
    "Open " + focus + " from Code0, switch to another tab and return.",
    "The same tracked file is accessible and its path is clear.",
    focus,
  );
  add(
    "Recovery",
    "Restart",
    "Restart VS Code and reopen " + repo.Name + ". Locate " + focus + ".",
    "The repository can be investigated again after reconnecting.",
    focus,
  );
  return { cases, dependencies: [...deps] };
}
