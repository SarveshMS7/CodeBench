# Assessment handoff

Capture installation and sign-in observations as you perform them. Keep credentials and personal details out of evidence. Use the public main branch and pin the tested SHA. Review generated cases against the selected revision and keep your answer notes outside the indexed repository.

## Development activities to perform with Code0

- Review change() and add a duplicate repository test.
- Trace the POST route and test stale writes from two browser tabs.
- Review database configuration and verify storage across restarts.
- Review the case editor and improve field-specific validation messages.
- Review compare() and extend tests for blocked transitions.

Document only work actually done. Commit verified changes before freezing the QA checkout. Publish from your signed-in GitHub account after reviewing tracked files. For a new repository use git init -b main, git add ., git status, git commit -m "Build CodeBench", then gh repo create codebench --public --source=. --push if GitHub CLI is configured. Verify anonymous access.

## Environment report

Tester / date / OS and version / VS Code version / extension ID and version / authentication status / AI provider and model / extension settings / repository URL / branch / SHA / indexing status / setup issues / evidence links.

## Execution

Execute at least 25 meaningful cases. Export the actual category counts from Overview for your selected revision. Supplement the generated drafts with a cross-file trace, a dependency check, and an indexing check. Compare meaning, not exact wording. Repeat suspicious outputs with the same commit and provider. Record frequency, uncertainty and any provider outage. Do not claim confirmed bugs from a single ambiguous answer.

## Individual report template

ID and title / description / linked run / environment / preconditions / numbered reproduction steps / expected and actual / source reference / frequency / severity and impact / priority and rationale / evidence path / classification / retest conditions and outcome / related regression checks.

## Product reflection

Use 3–5 real examples such as file discovery, declaration tracing, imports, follow-ups and recovery. For each record the action, expected facts, observed behaviour, source lines or UI verification, verdict and takeaway. If no fix was available, say so.

## Submit separately

Developer package includes public URL, completed README with genuine AI log, screenshot and test report. QA package includes environment report, public URL and SHA, exported case results and coverage, individual confirmed reports, redacted evidence, retests and product reflection. Open CSV exports in Excel and save as XLSX if desired. Verify recipient access to all private links.
