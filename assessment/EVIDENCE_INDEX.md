# Evidence index

All terminal results below were observed on 2026-12-20 in the current workspace. Raw terminal screenshots/log files have not been saved yet.

| Evidence | Result | Related activity | File |
|---|---|---|---|
| Unit/domain tests log | PASS: 9/9 | Developer validation | `developer/evidence/technical/11-unit-tests.txt` |
| Production build | PASS | Developer validation | `developer/evidence/technical/12-production-build.txt` |
| Compose config | PASS | Environment validation | Terminal output not captured |
| Docker services | PASS: app and mongodb healthy | Environment/database | Terminal output not captured |
| MongoDB persistence check | PASS across container recreation | Database verification | Terminal output not captured |
| API invalid host | HTTP 400 | API negative check | Terminal output not captured |
| API nonexistent repository | HTTP 400 | API negative check | Terminal output not captured |
| API stale version | HTTP 409 | API concurrency check | Terminal output not captured |
| App UI screenshots 01-10 | NOT EXECUTED | Browser workflows | To capture manually or in writable browser session |
| Code0 evidence | NOT EXECUTED | Developer and QA activities | Requires genuine Code0 interaction |

No screenshot or test output is represented as a saved artifact unless a real file is listed here.
