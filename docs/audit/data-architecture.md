# Data Explorer and data model investigation

## Why Preview hangs

1. App.tsx waits for the simulated boot, then calls lib/db.ts. That module creates the tables and views from data/schema.ts and calls lib/seedLoader.ts.
2. The loader uses positional INSERT INTO … SELECT * from CSV. Chrome reported “Binder Error: table person has 7 columns but 5 values were supplied”. The missing fields are source and updated_at. The latter is required without a default. person_skill also omits highlighted.
3. The initialisation catch logs the error. dbReady stays false, so the Preview effect never runs its SELECT and the visitor sees “Waiting for DB…” indefinitely.

**Diagnostic evidence.** In a disposable Playwright session only, intercepted the local production JS response to use INSERT BY NAME and a temporary timestamp default. All 32 selections rendered a table with 0–20 rows. Person returned one row. No application files changed. A synthetic current timestamp would misrepresent content freshness. Prefer an explicit source date or remove the field. The check counted rendered rows and did not validate every cell.

**Separate dashboard failure.** lib/queryRunner.ts calls ensureQueryCatalogSnapshot before running a saved query. It writes query_catalog, which data/schema.ts removed along with query_run_event. The six SQL templates imported by lib/queryRepository.ts still select from absent prs__ views. App.tsx ignores rejected promises in Promise.allSettled and uses handwritten fallback data. Even renaming views leaves column differences such as proficiency and updated_at. Also, toObjArray strips contact and social fields by mapping every item to skill/category. Fixing the initial insert alone cannot restore this path.

## Inventory and disposition

| Asset | Observed role | Recommendation |
| --- | --- | --- |
| dbt_project/seeds and public/seeds | All 14 CSV pairs byte-identical. The browser reads the public set | Edit dbt seeds only. Generate the presentation outputs automatically |
| data/schema.ts, lib/db.ts, lib/seedLoader.ts | Live browser path, 15 tables and 17 views | Retain only until generated data passes parity tests |
| dbt_project/models | 6 staging, 4 intermediate, 6 marts | Keep as the single SQL implementation. Review thin views below |
| dbt_project/careeros.duckdb and public/db/careeros.duckdb | Byte-identical snapshots. Native DuckDB 1.4.3 read all 30 relations | Generate a temporary build database. Avoid committing or deploying it for static previews |
| lib/db.prebuilt.ts | No active app import. Returns row arrays instead of QueryResult | Retire if static. Switching imports alone fails. A live version needs schema-qualified names, browser compatibility and read-only query support |
| queries/manifest.json, six prs__ files, queryRepository, queryRunner | Active, incompatible saved queries and logging | Replace with a typed read model. Migrate tests before deletion |
| queries/dmn__* (4), stg__profile_overview.sql, semantic_layer/sp_joined_cv_snapshot.sql | Earlier model names, no active app import located | Remove after checking external consumers |
| App.tsx DASHBOARD_FALLBACK, docs/assets PDF | Independent content copies | Generate dashboard data. Keep intentional downloadable PDF with parity check |
| dbt_project/target, tmp/pdfs, output/pdf | 52 tracked dbt target files plus review material | Ignore reproducible files. Review public content before removing |

## Relation-level checks

The 14 seeds contain 134 rows. A CSV scan found consistent row widths, unique IDs per file and no missing references among matching *_id columns. Six roles have one current record with a blank end date. Each native main_raw table matched its seed row count. Counts do not establish full value parity.

| Source groups | Rows in order |
| --- | --- |
| person, contact_method, social_profile | 1, 3, 2 |
| employer, role, role_achievement, role_skill | 4, 6, 29, 29 |
| skill_category, skill, person_skill | 6, 12, 12 |
| education, certification, project, project_skill | 4, 1, 5, 20 |

| dbt layer | Relations and row counts | Decision |
| --- | --- | --- |
| main_staging | stg__profile 1, roles 6, role_skills 29, skills 12, education 4, projects 5 (same prefix) | Keep transformations that join, rename or establish ordering |
| main_intermediate | int__roles_with_achievements 6, roles_with_skills 6, skills_with_context 12, projects_with_skills 5 (same prefix) | Keep the useful aggregations. These demonstrate the engineering work |
| main_mart | mart__profile 1, timeline 6, skills 12, education 4, projects 5, cv 1 (same prefix) | Keep stable consumer interfaces where useful. Hide thin pass-throughs from Explorer if repetitive. Retain cv only if consumed |

Browser-only talk_or_article is empty. Hide it. Browser-only stg__achievements can be folded into the dbt aggregation. The browser education mart joins education and certification by person, risking row multiplication. dbt keeps them separate. Keep that separation. Previews should use stable ordering before LIMIT 20.

## Recommended design

For Code and Preview alone, **build once with dbt and serve static samples**. Keep the playful SQL model browser. No live engine is required to read twenty rows.

1. In a clean build, load the seeds, build models and run data tests. Generate a typed dashboard JSON and a small Explorer index from the same run.
2. For each approved relation, emit its readable SQL or source column definition plus an ordered sample capped at 20 rows. Use a public-field allowlist. Avoid shipping full dbt manifests, absolute paths or private fields. Format arrays and objects as readable JSON. Mark samples as snapshots.
3. Render the dashboard directly. Load samples on demand. Show only Code and Preview for all entries. Put source schemas under Code. Remove SQL editor state and Monaco. Handle empty, failed, retry and rapid switching explicitly.
4. Compare all retained relations, dashboard content and PDF before retiring the old path. Validate a seed edit in a fresh checkout. If live SQL is itself a portfolio goal, keep DuckDB behind Explorer only and test the binary with the pinned WASM reader first.

This revises the preliminary preference for a prebuilt browser database. The two requested tabs only read data, and the stored dbt schema differs from both browser code paths.
