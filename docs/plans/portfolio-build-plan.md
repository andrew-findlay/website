# CareerOS build and release plan

Baseline `af0afbb` on `initial-commit`. Based on the [website audit](../audit/website-audit.md), [data investigation](../audit/data-architecture.md), [automation review](../audit/github-automation.md) and [remediation backlog](../audit/remediation-plan.md).

## Release strategy

Keep `initial-commit` as the integration branch. It tracks `origin/initial-commit` and is the GitHub default. Confirm the actual Vercel production branch, preview settings, build environment and last recoverable deployment before merging. Treat every merge as potentially public. Avoid a branch rename during the migration.

Use short-lived branches and one squash-merged PR per row below. Start each from the updated default branch after its prerequisite merges. Use the PR deployment as staging. If preview deployments are unavailable, serve the production build locally and verify the hosting path before cutover. No permanent staging branch is needed.

**Two visitor-facing milestones** are a working Explorer on the current site, then a single dbt-backed CV and Explorer. The first release still has the known dashboard fallback. Keep it brief. Skip a second implementation of the dashboard in browser SQL.

## Stage 0 — GitHub Issues before branches

Track the specification in [parent issue #3](https://github.com/andrew-findlay/website/issues/3). The nine sub-issues and their native dependencies were verified on GitHub. GitHub holds live status, decisions and acceptance evidence. This plan records the intended sequence. The numbers 00–08 are plan IDs, independent of GitHub issue and PR numbers.

For any follow-up work, reuse the existing tickets and apply these setup steps only where needed.

1. Verify `gh repo view --json nameWithOwner,hasIssuesEnabled` returns `andrew-findlay/website` with issues enabled. Search open and closed issues for equivalent work before creating anything. Reuse matching tickets and record prior resolutions.
2. Use `gh issue create` for the missing parent and children. Give the parent the two release milestones, scope, release gates and a link to the plan once merged. Create one native sub-issue per row below. Include the observed problem, expected outcome, branch, scope exclusions, acceptance checklist from the matching PR row, test steps and rollback. Keep personal data and sensitive findings out of public issues.
3. Add native blocking relationships using the real issue numbers. If unavailable, use the tracker’s Part of and Blocked by conventions. Verify the graph and record actual links alongside the plan IDs in the parent. Add a separate blocker for the conditional build PR only if PR 04 proves it necessary.

| ID | Sub-issue title | Blocked by plan IDs |
| --- | --- | --- |
| 00 [#4](https://github.com/andrew-findlay/website/issues/4) | Publish the reviewed audit and build plan | None |
| 01 [#5](https://github.com/andrew-findlay/website/issues/5) | Restore passing quality checks and test the production build | None |
| 02 [#6](https://github.com/andrew-findlay/website/issues/6) | Address dependency and public data risks | None |
| 03 [#7](https://github.com/andrew-findlay/website/issues/7) | Restore Preview and simplify Explorer to Code and Preview | 01 |
| 04 [#8](https://github.com/andrew-findlay/website/issues/8) | Generate and validate dashboard data and Explorer samples from dbt | 01 |
| 05 [#9](https://github.com/andrew-findlay/website/issues/9) | Switch the live portfolio to verified static data | 02, 03, 04 |
| 06 [#10](https://github.com/andrew-findlay/website/issues/10) | Remove superseded pipelines and generated repository files | 05 |
| 07 [#11](https://github.com/andrew-findlay/website/issues/11) | Automate dependency updates and release checks | 06 |
| 08 [#12](https://github.com/andrew-findlay/website/issues/12) | Improve mobile usability, SEO and performance and repeat the audit | 05 |

## Issue lifecycle for every PR

- **Before branching** — Read the issue and comments with `gh issue view`, confirm zero open blockers and record the branch on the issue. Use the PR order below when several tickets are ready. Urgent privacy work can start immediately.
- **During development** — Record scope changes and blockers on the issue. Give separate work its own linked ticket. Open the PR against `initial-commit` with `Refs #<issue>` and a checklist mapping test results to the issue. Avoid automatic closure at merge because deployment verification follows.
- **After merge** — Verify the deployed change or the merged documentation/workflow as applicable. Use `gh issue comment` to explain the outcome with the PR, commit and verification evidence, then `gh issue close`. Keep failed checks open and reopen a reverted issue. Recheck downstream blockers.
- **Finish** — Reconcile the parent against all children, the final audit and release checks. Document any separately agreed follow-up issues, post the completion summary and close the parent last.

## PR sequence

| Order and branch | Work I will stage | Required evidence before merge |
| --- | --- | --- |
| 00 · `docs/portfolio-audit` | This plan and the four audit reports only. Check public suitability of internal findings before publishing. | Relative links resolve. No setup files, raw contact values, logs or generated databases in the diff. Documentation is independent of code releases. |
| 01 · `fix/quality-baseline` | Fix the three lint and four type errors in App.tsx. Separate contact, social and skill mapping. Update stale component and browser assertions to exercise current navigation and PDF access. Run Playwright against built dist. | Clean install, npm run check and npm run test:e2e pass on the selected Node version. Check the PDF response and dashboard navigation. Record the existing Preview failure separately. A green shell test does not establish data correctness. |
| 02 · `chore/security-baseline` | Review the public contact fields and tracked CV artefacts. Bind Vite locally. Patch retained tools and lockfile in small groups. Document remaining advisories, including dependencies scheduled for removal. | Owner confirms intended public fields before any new publication. Re-run full and production npm audits, check for regressions and verify the build. Address unintended disclosure immediately if found. No history rewrite in this PR. |
| 03 · `fix/explorer-preview` | Add the failing browser regression first. Load CSV columns by name, explicitly handle missing source, updated_at and highlighted values without inventing freshness. Surface failures and retry, ignore stale results, remove simulated success. Replace Schema and SQL with Code plus Preview, show source definitions, remove editor-only code and Monaco. Fix narrow-screen layout. | Run the Explorer matrix below on real data. Confirm retry after a failed load and no Monaco requests. Ship this repair independently. Do not claim the fallback dashboard is fixed. |
| 04 · `feat/dbt-snapshot-build` | Pin Python/dbt, build in a clean temporary directory from dbt_project/seeds, add data tests and generate a typed dashboard, Explorer index, SQL definitions and ordered samples. Add CI parity checks. Keep candidate output outside public and dist. | The build contract below passes twice from clean state. Verify the chosen deployment path in a disposable preview with approved data before starting the switch. Existing UI still passes. |
| 05 · `feat/static-portfolio` | Wire the verified generator into the release build. Switch dashboard and Explorer together. Remove hardcoded CV fallback, stale saved-query execution and live database imports. Exclude legacy public seeds and the database from dist. Retire the binary write-back workflow in the same PR. Keep the PDF link and correct Export wording. | All release checks below pass against the actual hosted candidate. Demonstrate one seed edit reaching both views, then revert the fixture. Compare the visible CV to the approved content. This is the atomic data cutover. |
| 06 · `chore/remove-legacy-data` | After production smoke tests, remove unreachable loaders, duplicated SQL, unused dependencies, tracked dbt target files and obsolete review outputs. Update ignore rules, README and context.md. Preserve intentional assets and useful dbt transformations. | Search for consumers first. Clean checkout reproduces dist, tests pass, regeneration leaves Git clean, both dependency audits repeated. |
| 07 · `ci/portfolio-maintenance` | Configure grouped weekly npm, pip and Actions updates. Add dependency review and scanning where available, minimal workflow permissions and pinned actions. Exercise the actual default branch. Keep automatic merging off. | Confirm required checks run on a PR. An orphaned-key fixture fails validation. No workflow writes binaries or duplicate deployments. Enable branch requirements only after successful runs. |
| 08 · `perf/portfolio-polish` | Improve metadata, robots, favicon, link labels, focus and reduced motion. Test hosting headers before enforcement. Add lightweight performance and accessibility monitoring. | Repeat lab and manual checks below. Record before/after results, unresolved risks and final production smoke test. |

## Build contract and staging

1. Keep the current npm ci → npm run build → dist interface for Vercel where possible. Prove Python and pinned dbt can run there in PR 04. Use the same generator and versions in CI. Avoid two independent build paths.
2. If hosting cannot run dbt, stage a separate prerequisite PR on `build/verified-snapshots`. Have CI regenerate and compare small, reviewed, versioned JSON snapshots. Vercel then consumes the verified files. Require that check before merging. Never commit the binary or rely on a GitHub runner's filesystem being shared with Vercel.
3. Explicitly seed before building models that use source references. Test unique keys, relationships, current role, dates, required fields and output contracts. Use stable ordering and a fixed comparison date for tenure. Compare all 14 source counts with the baseline and explain deliberate changes. Do not make historical counts permanent constraints.
4. Allowlist published fields including nested values. Review the PDF independently. Hiding source rows in the UI does not make a public repository private. Keep full dbt manifests, local paths and unapproved fields out of the deployable output.
5. Preserve the dbt layers that explain useful transformations. Map the 32 existing entries to the 30 dbt relations. Explicitly account for empty talk_or_article and browser-only stg__achievements. Check education and certification separately. Document any further omissions.

## Release checks

- **Every code PR** — Run npm ci, npm run check and npm run test:e2e with the candidate build. Ensure PLAYWRIGHT_BASE_URL resolves to the PR under test. Inspect the staged diff and deployment output. Include commands, results and rollback commit in the PR description.
- **Explorer** — Open every retained source and model on desktop. Exactly Code and Preview should be available. Check definitions, expected columns and representative values, nested JSON, empty results, a maximum of 20 rows, failed load, retry and rapid switching. At 390 × 844 verify keyboard access, focus and table-local scrolling without page overflow.
- **Cutover** — Compare roles, dates, achievements, contact links, skills, education, certificates and projects against approved seeds. Test the PDF separately. Verify the dashboard loads without a timer or DB, Explorer samples load on demand and no DuckDB, Monaco, raw CSV or database downloads occur. Check the actual dist inventory as well as network traffic.
- **After deployment** — Verify the deployed revision, homepage, one source, one nested mart, contact links and PDF. Check console errors. Repeat three cold mobile Lighthouse runs and compare medians with the audit. Target performance ≥90, accessibility ≥95, best practices ≥95, SEO ≥95, LCP ≤2.5 s and CLS ≤0.1. Record first usable CV and Preview times separately.

## Git hygiene and rollback

The initial working tree includes untracked skill installation and agent configuration. Keep .agents/, AGENTS.md, docs/agents/ and skills-lock.json out of these PRs. For PR 00 stage only docs/audit/ and this plan. For subsequent branches use explicit paths or git add -p, inspect git diff --cached and run git diff --cached --check. Keep dependency manifests with their lockfile. Do not stage unrelated working changes.

Save the previous deployment identifier and commit before each release. Stop the sequence if a gate fails. If the cutover fails, restore the last verified deployment with its matching data and revert the squash commit through a recovery PR. Verify the prior workflow state before allowing a rebuild. For a privacy incident, deploy a sanitised build and avoid restoring exposed data. Defer destructive cleanup until the replacement is verified.
