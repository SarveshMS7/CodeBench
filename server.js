import "dotenv/config";
import express from "express";
import { MongoClient } from "mongodb";
import { analyze } from "./analyzer.js";
import { fields, change, importSuite } from "./logic.js";
const empty = {
  _id: "workspace",
  version: 0,
  ...Object.fromEntries(Object.keys(fields).map((k) => [k, []])),
};
let memory = empty,
  collection;
if (!process.argv.includes("--demo")) {
  const client = await MongoClient.connect(
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/codebench",
  );
  collection = client.db().collection("workspaces");
  await collection.updateOne(
    { _id: "workspace" },
    { $setOnInsert: empty },
    { upsert: true },
  );
}
const read = () =>
  collection
    ? collection.findOne({ _id: "workspace" })
    : structuredClone(memory);
const app = express();
app.use(express.json({ limit: "256kb" }), express.static("dist"));
app.get("/api", async (req, res) => res.json(await read()));
app.post("/api/analyze", async (req, res) => {
  try {
    res.json(await analyze(req.body.url, req.body.ref));
  } catch (e) {
    res.status(400).send(e.message);
  }
});
app.post("/api/:kind", async (req, res) => {
  const kind = req.params.kind;
  if (kind !== "import" && !Object.hasOwn(fields, kind))
    return res.sendStatus(404);
  const db = await read();
  const { version, id, data } = req.body || {};
  if (version !== db.version)
    return res.status(409).send("Refresh and try again");
  try {
    if (kind === "import") importSuite(db, data);
    else change(db, kind, id, data);
  } catch (e) {
    return res.status(400).send(e.message);
  }
  db.version++;
  if (collection) {
    const r = await collection.replaceOne({ _id: "workspace", version }, db);
    if (!r.matchedCount) return res.status(409).send("Reload first");
  } else memory = db;
  res.json(db);
});
app.use((err, req, res, next) =>
  res.status(err.status || 500).send("Check request or database connection"),
);
app.listen(4100, process.env.BIND_HOST || "127.0.0.1", () => console.log("http://127.0.0.1:4100"));
