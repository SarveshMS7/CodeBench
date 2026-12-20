# Database verification

Date: 2026-12-20. Docker Compose reports app and MongoDB healthy. `GET /api` returned HTTP 200 with the workspace document.

`node verify-db.mjs` completed successfully. The script wrote a uniquely identified temporary marker to a separate MongoDB collection, recreated the app and MongoDB containers, verified that the marker remained, then deleted it. No MongoDB volume was deleted.

Database design from source: MongoDB collection `workspaces`, one document with `_id: "workspace"`, integer `version`, and arrays for `Repositories`, `Cases`, `Runs`, and `Findings`. API writes use version checking and MongoDB `replaceOne`; a stale write responds 409. Runs are immutable and hold a case snapshot.

No database record contents were copied into this report. Screenshots/log evidence were not saved; the check result is recorded as observed terminal output only.
