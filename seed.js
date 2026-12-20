const root = "http://127.0.0.1:4100/api";
async function api(path = "", data) {
  const res = await fetch(
    root + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : undefined,
  );
  if (!res.ok) throw Error(await res.text());
  return res.json();
}
try {
  const db = await api();
  const url =
    process.argv[2] ||
    (db.Repositories.length === 1 ? db.Repositories[0].URL : "");
  if (!url)
    throw Error(
      "Specify a public URL: node seed.js https://github.com/owner/project [revision]",
    );
  const data = await api("/analyze", { url, ref: process.argv[3] || "" });
  const result = await api("/import", { data, version: db.version });
  console.log(
    data.repo.Name,
    data.repo.Commit,
    result.Cases.length - db.Cases.length,
    "new cases",
    data.warnings,
  );
} catch (e) {
  console.error(
    e.cause?.code === "ECONNREFUSED"
      ? "Start CodeBench on port 4100 first."
      : e.message,
  );
  process.exitCode = 1;
}
