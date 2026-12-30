# GitHub automation review

## What is connected

GitHub CLI reported a public repository, default branch initial-commit and two active workflows. The recent run query returned no entries, so successful execution remains unverified. No remote settings were changed.

- .github/workflows/ci.yml runs on PRs and pushes to main, dev and initial-commit. It installs Node 20, runs quality checks and then Chromium. Current local lint failures would stop the quality job. tests/e2e/home.spec.ts asserts obsolete UI. playwright.config.ts starts a dev server locally and can target PLAYWRIGHT_BASE_URL in CI. Verify that variable targets the candidate build, or leave it unset and serve the built dist locally.
- .github/workflows/build-db.yml watches pushes to main only and permits manual runs. Merging into the actual default branch misses the push trigger. Its paths omit seed/model YAML, profiles and dependency changes. It installs unpinned dbt-duckdb, runs seed and run without tests, invokes a duckdb CLI without explicitly provisioning it and exports Parquet that is never staged. It commits only the public binary. The application reads neither that binary nor the edited dbt CSVs.
- No .github/dependabot.yml was present. npm outdated returned 27 entries, 16 with a different wanted version. Review major upgrades separately and avoid following prerelease tags automatically.

## Recommended order

| Priority | Trigger | Check or action |
| --- | --- | --- |
| 1 | Pull requests and default branch | Restore green lint, types, unit and component tests. Build and serve the exact dist for Playwright. Verify the dashboard uses real data, all previews resolve and the PDF returns a PDF |
| 1 | Weekly | Configure Dependabot for npm, pip and github-actions at /. Group routine updates by ecosystem, keep majors separate, cap open PRs and keep security alerts prompt. Pin the tested Python dependencies first |
| 1 | Each build | Use a temporary file-backed DuckDB, seed, run models, test, generate approved JSON, then run Vite. Include YAML and generator changes. Use a single build command locally and in CI |
| 2 | Pull requests | Add dependency review where available. Record the existing advisory baseline and block new high/critical issues. Track existing findings to closure |
| 2 | Weekly and PRs | Check existing CodeQL and secret scanning settings before adding duplicate workflows. Enable suitable repository protections where available |
| 2 | PRs affecting the UI | Run keyboard and axe checks on each tab. Track compressed JS size and median mobile Lighthouse scores. Begin with warnings until a healthy baseline exists |
| 3 | Monthly or after deployment | Check external links monthly. After deployment verify the CV, a model sample and PDF. Avoid frequent scheduled builds unless time-dependent data requires them |

## Build and deployment decisions

Prefer a read-only CI token with contents read, pinned actions and a supported Node version shared with local development. Keep secrets away from untrusted PR jobs. Separate privileged publication from validation. Require checks only after one successful PR verifies the exact job names. Leave automatic merging off initially.

Vercel currently runs npm run build. A GitHub job generating files on its own runner does not feed an independent Vercel build. Either generate in the configured deployment build with a verified Python environment or publish the tested dist through a dedicated trusted deployment job. Choose one deployment owner. Verify the production branch in Vercel before changing triggers. Retire the binary write-back workflow after this path is proven.

For database checks, add unique/non-null IDs, relationships, role date consistency, one current role for this CV and expected output columns. Validate nonempty dashboard sections, bounded previews and public fields. Use a temporary database shared across commands. The :memory: target cannot preserve tables across separate processes. Since models reference seeds via source('raw', …), explicitly seed before model execution or introduce ref dependencies. Run twice from clean state and compare outputs allowing documented time-dependent fields.

**Acceptance test:** change one seed in a test branch. The PR preview must reflect the value in the CV and the matching sample, fail on an orphaned key, and build without writing back to the branch. Revert the fixture. Confirm default-branch deployment parity and no duplicate workflow runs.
