# Portfolio release verification

2 January 2027 · [Release tracker](https://github.com/andrew-findlay/website/issues/3) · [Baseline](website-audit.md)

## Visitor experience

The dashboard uses a build-time snapshot. Explorer loads a sample on demand
for each of 14 seed tables and 16 SQL models. Code shows the source and
Preview shows up to 20 rows. There is no SQL execution service. The static
PDF needs a separate editorial check whenever the CV changes.

A changed seed reached both generated outputs in the [generator check](https://github.com/andrew-findlay/website/issues/8).
The [cleanup release](https://github.com/andrew-findlay/website/issues/10)
passed a clean checkout rebuild and a live Chrome walkthrough of every
preview, dashboard content, mobile width and PDF. See the [final release
record](https://github.com/andrew-findlay/website/issues/12) for deployment
evidence and the verified revision.

## Measurements

Lighthouse 13 mobile, headless Chrome and local Vite production preview.
The baseline used one navigation at af0afbb. The release column uses the
median of three cold navigations. Each run scored 100 in all four categories.

| Measure | Baseline | Release |
| --- | ---: | ---: |
| Performance | 100 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 96 | 100 |
| SEO | 75 | 100 |
| Largest contentful paint | 1.5 s | 1.4 s |
| Total blocking time | 10 ms | 0 ms |
| Cumulative layout shift | 0.018 | 0.011 |
| Page transfer | 283 KiB | 222 KiB |
| JavaScript gzip (Vite) | 134.46 kB | 73.39 kB |

The baseline missed the delayed database failure. Browser tests cover
Explorer separately. These lab results cannot establish real-user INP
or accessibility with every assistive technology. The local release build
passed lint, type checking, nine unit and component tests and seven Chrome
tests including keyboard focus, reduced motion and 390 px navigation.

## Security and upkeep

Both npm audits returned zero findings after cleanup, down from 26 entries
overall and three in production dependencies. This is a point-in-time
dependency check. GitHub scans code and secrets and opens dependency update
PRs. Review those PRs and rerun CI before merging. See [maintenance](../../README.md#maintenance).

CI checks reproducible snapshots and verifies that dbt rejects an orphaned
role reference. The build rejects more than 90 KiB of gzipped JavaScript
and unexpected CSV, DuckDB or WASM files. Vercel owns deployment.
The header policy limits framing, base URLs, form submissions and device
permissions. It does not restrict script origins. Public samples and the
PDF are downloadable. Review new seed fields and PDF contents before release.
