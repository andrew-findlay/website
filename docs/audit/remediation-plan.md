# Prioritised remediation plan

[Website evidence](website-audit.md) · [Data model](data-architecture.md) · [Automation](github-automation.md)

S means a localised change, M spans multiple files and tests, L changes the build or deployment path. Priorities reflect visitor impact and exposure. These are proposed changes.

| Order | Priority / effort | Change and affected files | Acceptance |
| --- | --- | --- | --- |
| 1 | High / S | Review contact_method, public assets, old PDF images and tracked database copies with the owner | Approved public-field list recorded, unwanted disclosures handled across site and repository |
| 2 | High / M | Update affected tooling and dependencies in package.json and lockfile. Restrict vite.config.ts dev binding | Clean install works. Repeat both npm audits. Resolve or document remaining affected paths and owners |
| 3 | High / S | Reproduce the boot failure in tests/e2e/home.spec.ts. In App.tsx expose load errors and retry. Remove simulated success and hardcoded totals | A failed asset produces an actionable state. CV remains readable. No indefinite spinner |
| 4 | High / M | If shipping an interim release, fix lib/seedLoader.ts and data/schema.ts with named columns and explicit missing-field policy. Replace stale saved queries and telemetry with typed mart reads. Otherwise go directly to step 5 | One changed seed reaches the actual dashboard and sample. Contact/social arrays retain fields. No missing relation or fallback-only success |
| 5 | High / L | Generate typed dashboard and samples from dbt_project. Wire the same generator into the actual deployment. Keep the old path until parity is proven | Fresh build works from one CSV tree. Sample and dashboard values agree with model outputs. No full DB or WASM needed to view CV |
| 6 | High / M | Simplify App.tsx inspector. Replace Monaco with selectable Code. Show source columns there. Keep Preview only alongside Code | Every listed entry opens, maximum 20 rows, nested values readable, empty and error states distinct. Rapid switches never show stale results. Keyboard and 390 px viewport pass |
| 7 | High / M | Update tests/component/App.test.tsx and tests/e2e/home.spec.ts alongside steps 3–6. Fix unused values and row types | npm run check and production-build Playwright pass. Test checks data from a fixture distinct from fallback text and verifies PDF content type |
| 8 | Medium / M | Remove obsolete loaders, saved SQL, unconsumed models, generated files and dependencies after confirming consumers. Update .gitignore, README.md and context.md | Clean checkout rebuilds, no second editable CSV tree, no accidental generated Git changes. Confirm PDF parity |
| 9 | Medium / M | Apply the workflow recommendations. Start with branch alignment, data checks and grouped updates | Green PR and default-branch checks, deliberate bad fixture blocked, no write-back commits, update PRs reviewed |
| 10 | Medium / S | Correct index.html metadata, robots, favicon, link text and Export wording. Verify deployed headers and loading on mobile | Three cold runs after repair. Target median performance ≥90, accessibility ≥95, best practices ≥95 and SEO ≥95. Record time to usable preview separately |

## Release boundary

Keep the current deployment available until a preview passes the data and browser checks. Prefer the direct migration if no interim release is needed. If an immediate repair ships, keep its scope narrow and avoid maintaining two permanent data pipelines. Roll back the site and generated data together on mismatch.
