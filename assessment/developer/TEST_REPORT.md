# Developer test report

Date: 2026-12-20. Branch `main`; commit `54766dc95f0f2a1858b22271d3dd0c2c683cf5b8`.

| Check | Result | Notes |
|---|---|---|
| `node --version` | PASS | v24.13.1 |
| `npm --version` | PASS | 11.8.0 |
| `git --version` | PASS | 2.53.0.windows.1 |
| `npm test` | PASS | 9 tests, 9 pass, 0 fail |
| `npm run build` | PASS | Vite 6.4.6; production bundle generated |
| `docker compose config` | PASS | Valid configuration |
| `docker compose up -d --build --wait` | PASS | Both services healthy |
| `node verify-db.mjs` | PASS | Temporary marker survived container recreation; script removed it |
| API invalid host | PASS | HTTP 400 |
| API nonexistent repo | PASS | HTTP 400 |
| API stale version | PASS | HTTP 409 |

The suite has 9 domain/analyzer tests. Browser smoke tests and full UI workflows were not run. The documented smoke script writes synthetic data and replaces `overview.png`, so it requires a fresh demo workspace.

Saved terminal captures: `evidence/technical/11-unit-tests.txt` and `evidence/technical/12-production-build.txt`.

## Code0 development activities

All five activities are NOT EXECUTED in this report. Code0 is installed, but no genuine Code0 prompt/response was collected in this run. Do not attribute this report or its analysis to Code0. Complete DEV-001 through DEV-005 interactively and append the exact prompt, response, independent source check, change, rerun result and commit suggestion to `CODE0_USAGE.md`.
