# Andrew Findlay’s portfolio

An analytics engineer portfolio built with React, Vite and DuckDB. The CV is
modeled in dbt and published to the site as generated JSON snapshots. The
browser reads these snapshots; it does not create or query a DuckDB database.

## Clean install

Use Node.js 24 with `uv` or Python 3 and pip. Install the JavaScript
dependencies with `npm ci`. The `dev` and `build` scripts run the snapshot
generator automatically. It uses `uv` to provision the pinned Python version
and dependencies from `requirements.txt` without changing the project
environment. On a machine without `uv`, `scripts/generate.sh` bootstraps it
into a temporary directory.

```sh
npm ci
npm run dev
```

For a production build and local preview:

```sh
npm run build
npm run preview
```

## Editing portfolio data

Edit the CSV files in `dbt_project/seeds/`. They are the source of truth for
the CV data. The generator builds and tests the dbt project in a temporary
directory, then writes the dashboard and Explorer snapshots to the ignored
`.snapshots/` directory. Do not edit generated snapshots as source data.
See [the dbt project guide](dbt_project/README.md) for the seed map and model
workflow.

The site generates editorial and plain A4 CVs from the same dashboard
snapshot before starting Vite or building for release. To rebuild just
the PDFs from an existing snapshot, run `npm run pdf`. The outputs in
`static/` are ignored by Git. Review both editions for pagination and
readability after content changes. The previous PDF in docs/assets is
archival and is no longer served.

## Checks

```sh
npm run check
npx playwright install chromium
npm run test:e2e
uv run --no-project --with-requirements requirements.txt bash scripts/check-snapshots.sh
```

The snapshot check builds twice with a fixed reference date, compares the
outputs and type-checks the dashboard snapshot. GitHub Actions runs this
check alongside the site build, lint, typecheck, unit/component tests and
Playwright tests on pull requests and configured branch pushes.

## Release

Before releasing, run the checks above and inspect the production build with
`npm run preview`. Review the updated seed data and both generated
PDF downloads before release. The repository CI verifies the
build and tests; hosting and production deployment are managed by the
Vercel project. Production tracks `initial-commit`.

## Maintenance

Pull requests run CI and dependency review. CI runs again on pushes to
`initial-commit` and can be started manually. The snapshot job also
checks that dbt rejects an orphaned role reference in a temporary copy.

Dependabot checks npm on Mondays, Python on Tuesdays and GitHub Actions
on Wednesdays at 09:00 London time. Minor and patch updates are grouped
by ecosystem. Review major updates separately and check the preview
before merging. Automatic merging is off.
