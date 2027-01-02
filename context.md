# CareerOS project context

Analytics engineer portfolio built with React and Vite. The CV is a dbt data
product whose generated JSON snapshots feed the dashboard and Explorer.
DuckDB is used during the build, not in the browser.

## Data and build

- Authoritative CV content lives in `dbt_project/seeds/*.csv`.
- `scripts/build-snapshots.py` copies dbt inputs to a temporary project, runs
  seed, models and tests, validates the approved public schema, and writes
  dashboard and Explorer JSON to `.snapshots/`.
- `scripts/generate.sh` runs the build through `uv` using `.python-version`
  and `requirements.txt`. `npm run dev` and `npm run build` generate snapshots
  first.
- The browser reads the generated dashboard and loads samples on demand.
- The downloadable CV PDF at `docs/assets/Andrew-Findlay-CV.pdf` is maintained
  separately from the dbt snapshot pipeline.

## Model layers

`dbt_project/seeds/` → staging → intermediate → mart. The marts provide the
CV and Explorer data. `scripts/public-schema.json` defines the public
relations and full types, including nested fields; review it for intentional
schema changes.

## Development and release

Use Node.js 24, Python 3.12.16 and `uv`. Start with `npm ci`; run
`npm run dev` for development. Check with `npm run lint`, `npm run typecheck`,
`npm run test`, `npm run test:e2e` and `bash scripts/check-snapshots.sh`.
CI runs the snapshot repeatability check and site quality jobs. Preview a
production build with `npm run build && npm run preview`; production hosting
and deployment are handled by the Vercel project.

## Product decisions

- Skills are shown as category tags without proficiency percentages or bars.
- Keep the CV and separately maintained PDF aligned when content changes.
- Fonts: Sora and JetBrains Mono.
