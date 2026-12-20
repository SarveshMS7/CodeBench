# Known limitations and unverified areas

- The application is designed for one local user and has no authentication.
- MongoDB is configured without authentication on an internal Docker network; keep this setup local and trusted.
- The workspace is stored in one MongoDB document and must remain within MongoDB document size limits.
- GitHub analysis uses unauthenticated public API requests; rate limits and partial trees can reduce results.
- Analysis samples at most eight source/manifest blobs of up to 100 KB; generated cases require manual review.
- Dependency and route extraction are pattern-based and not a complete semantic graph.
- Browser UI workflows, responsive behavior, and CSV contents were not executed in this assessment run.
- Code0 behavior, responses, defects, and QA test outcomes are unverified pending genuine extension use.
