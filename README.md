# CodeBench

Track whether an AI coding assistant can explain a specific checkout. Save the expected answer before asking, compare the reply with the source, and preserve repeat runs for review.

![Overview with generated cases](overview.png)

## Docker Desktop on Windows

Start Docker Desktop with Linux containers. Export any important demo results before stopping the previous server on port 4100. Open PowerShell in the folder containing compose.yaml.

    docker compose up -d --build --wait
    docker compose ps

Open http://127.0.0.1:4100 and use Repositories to analyze your public GitHub URL. The app uses MongoDB automatically. No local Node install, .env or seed command is needed for the UI.

Optional persistence check (briefly interrupts the app, run when idle):

    node verify-db.mjs

This host-side check requires Node 22 or newer. It writes a unique marker to a separate collection, recreates both containers, verifies the API and marker, then deletes that marker. Alternatively add a repository through the UI, run docker compose down, start again and check the repository remains.

    docker compose logs --tail 100 app mongodb
    docker compose down

The named volume codebench_mongo_data survives normal shutdown. Avoid down -v, which removes data. This starts a separate database. Existing local MongoDB and demo records are not imported. MongoDB has no host port and uses an isolated internal network without authentication. Use only for local development on a trusted machine. Docker execution has not been verified in the build workspace.

## Run locally

Use Node 22 or 24, npm and a running MongoDB instance. From this directory run:

    npm ci
    npm run build
    npm test
    npm start

Open http://127.0.0.1:4100. The default connection uses the local codebench database. For a different database copy .env.example to .env and set MONGO_URI including the database name. Keep credentials private.

For a temporary walkthrough only, replace npm start with **node server.js --demo**. This mode loses all data on exit. Use the MongoDB mode for actual work. Before recording evidence, add a repository, restart the server and verify it remains. Check the workspace document in MongoDB Compass.

## Workflow

1. Open Repositories. Paste the public GitHub URL in Generate tests from GitHub. Optionally enter a branch or SHA. Click Analyze repository. Use the manual form only for offline records.
2. Inspect the file count, dependencies and drafts. Expand each draft to check its source, edit expectations or exclude it. Import creates a repository record at the resolved commit and selects it. Use the selector to switch suites. Repeating the same import skips existing case IDs and preserves edits. Old TC records are left untouched. If a legacy record shares the same URL and SHA, search Cases for CB- to export only generated cases. The CLI alternative node seed.js https://github.com/owner/project [revision] imports immediately without review. Bare node seed.js uses the default branch of the sole registered URL.
3. Open Cases → Details. Execute the steps in VS Code. Record actual results in Runs, including versions and source evidence. Use N/A where a provider was irrelevant. Store screenshots separately and enter their relative paths.
4. Add Findings for reproducible issues. The record key is the bug ID. Repeat a case to compare the newest two runs. Inspect run snapshots for changes in setup or expectations before calling a regression.
5. Export Cases for latest outcomes, Runs for historical evidence, Findings for reports and Overview for category counts. Clear search before exporting all records. The coverage matrix counts the latest run of each case. Pending means never attempted.

## Implementation

React and Vite render the workspace in main.jsx. Express serves dist and GET /api returns the workspace. POST /api/{Repositories,Cases,Runs,Findings} accepts JSON with version, optional id and data. Omit id for creation, supply complete data for an update, or null data for deletion. logic.js validates links, enums and duplicate case IDs. Runs preserve a snapshot and cannot be edited. The MongoDB Node driver uses a version-checked replaceOne on one workspaces document. A stale update returns 409. Reload before retrying.

Designed for one local user. No authentication, direct GitHub sync, file hosting or automated AI grading. Keep the server local. The full workspace must fit one MongoDB document. Keep evidence outside the database. Revisions to a case can affect comparisons. Use a new case ID for different acceptance criteria.

## Verification and demonstration

Six automated domain tests cover invalid URLs, links, uniqueness, historical snapshots and comparison outcomes. The Chromium smoke workflow analyzes sindresorhus/is and expressjs/express on GitHub, imports both suites, creates two runs and a finding, and checks for regression. To reproduce, install Chromium with npx playwright install chromium, start a fresh demo server, then run node smoke.mjs in another terminal. It creates synthetic data and replaces overview.png. Never run it on real records.

The production build and domain suite have passed. The Chromium smoke workflow passed using demo storage in the original build workspace. Docker and MongoDB persistence were independently verified on 2026-12-20 with healthy containers and a marker surviving container recreation. No live Code0 results are included.

To capture application workflows, start Docker Compose and run `node scripts/capture-screenshots.mjs` from the repository root. The script uses installed Chrome by default; set `CHROME` to its executable path if needed. It saves 1440 × 900 desktop captures and a 390 × 844 mobile capture in `docs/screenshots/`, then verifies each file and its dimensions. It imports two public repositories and creates clearly labelled illustrative Runs and Findings in the persistent workspace; it does not delete or overwrite existing records. These are not live Code0 results.

## Assessment evidence

Current assessment reports and the source-grounded Code0 QA plan are in [`assessment/`](assessment/PROGRESS_CHECKLIST.md). This checkout has a recorded passing 9-test suite, passing production build, healthy Docker services, and passing MongoDB container-recreation persistence check. Code0 activities and functional QA cases remain unexecuted until genuine Code0 interactions are recorded. Do not treat planned expectations as observed Code0 results.

## AI development log

ChatGPT generated this initial implementation. Code0 was unavailable during this build. Before submitting, use Code0 during real development and document 3–5 activities here. For each include the prompt, suggestion, decision, changed file or commit, independent check and outcome. See QA.md for suggested follow-up work.

## Analyzer limits

The server uses the public GitHub API, without credentials. It reads a recursive tree and up to eight small source or manifest blobs (100 KB each). Downloaded code is treated as text and never run. Unavailable blobs and partial trees are flagged. Rate limits can interrupt analysis. Language labels use extensions. Dependency and script extraction focuses on package.json. Patterns find selected declarations, imports and routes, not a complete dependency graph. Review generated expectations manually. Four setup checks are reused. Small repositories can produce fewer than 25 cases. Add meaningful cross-file or workflow checks for your chosen project as needed.

## Windows upgrade

Extract in a new folder. Export old demo data before closing the old server. Copy your local .env privately if using the same MongoDB workspace. Run npm ci and npm run build in the new folder. Stop the old process on port 4100 before starting this version. Reload the browser.
