# CareerOS dbt project

This dbt project turns versioned CSV seeds into the portfolio's dashboard and
Explorer snapshots. The website build runs dbt in a temporary directory and
does not ship or query the generated DuckDB database in the browser.

## Stack and model layers

- Adapter: `dbt-duckdb`; no remote warehouse is needed.
- Python: version in the repository-root `.python-version` (3.12.16).
- Pinned packages: repository-root `requirements.txt`.
- Data source: `seeds/*.csv`.
- Models: `staging` → `intermediate` → `mart`.
- Data tests: `tests/*.sql`.

The seed tables are loaded into the `main_raw` schema. Staging models clean and
type source values, intermediate models add relationships and context, and
mart models provide profile, timeline, skills, education, projects and the
stable `mart__cv` JSON contract.

## Clean setup and local dbt commands

From the repository root, install Node dependencies with `npm ci`. Snapshot
generation is invoked automatically by `npm run dev` and `npm run build`;
`scripts/generate.sh` uses `uv` with the pinned Python version and package
requirements. To run dbt commands directly, enter this directory and use an
environment with the requirements installed:

```sh
dbt seed --profiles-dir .
dbt run --profiles-dir .
dbt test --profiles-dir .
```

Direct dbt commands create a local `careeros.duckdb` and dbt build artifacts
here. The website snapshot generator instead builds in a disposable temporary
directory so those files are not part of the web output.

## Editing CV content

Make day-to-day content changes in the seed CSVs, not generated snapshots.

| Content | Seed file |
| --- | --- |
| Name, headline and summary | `seeds/person.csv` |
| Employers | `seeds/employer.csv` |
| Roles and dates | `seeds/role.csv` |
| Role achievements | `seeds/role_achievement.csv` |
| Skill definitions and categories | `seeds/skill.csv`, `seeds/skill_category.csv` |
| Skills linked to a person or role | `seeds/person_skill.csv`, `seeds/role_skill.csv` |
| Education and certifications | `seeds/education.csv`, `seeds/certification.csv` |
| Projects and project skills | `seeds/project.csv`, `seeds/project_skill.csv` |
| Contact and social profiles | `seeds/contact_method.csv`, `seeds/social_profile.csv` |

After editing, run `npm run dev` to regenerate snapshots while developing, or
`npm run build` to regenerate and build the site. Both commands invoke the
same validated snapshot pipeline.

## Snapshot generation and checks

From the repository root:

```sh
python scripts/build-snapshots.py
bash scripts/check-snapshots.sh
```

The first command expects the pinned requirements and Python version to be
available. For the project-managed workflow, use `npm run snapshots`, which
invokes `scripts/generate.sh` and provisions dependencies through `uv`.

The generator copies only dbt models, seeds, tests and configuration into a
temporary project, then runs `dbt seed`, `dbt run` and `dbt test`. It checks
relations and complete column types against `scripts/public-schema.json` and
writes `dashboard.json`, `index.json`, and up to 20 ordered rows per relation
to the ignored `.snapshots/` directory. Model SQL is included for the Explorer
to display as source. Keep secrets out of SQL and comments.

The repeatability check builds twice with the same `--as-of` date, compares
the JSON outputs and type-checks the dashboard snapshot. When a public
relation or field changes intentionally, update `scripts/public-schema.json`
and review nested struct and list fields as well.

## PDF and release

The downloadable CV PDF at `docs/assets/Andrew-Findlay-CV.pdf` is a separate
website asset and is not generated from dbt. Review it independently when
updating CV content. CI checks snapshot repeatability, build, lint, types,
unit/component tests and browser tests. Preview the production build locally
with `npm run build && npm run preview`; hosting and deployment are handled
by the Vercel project.
