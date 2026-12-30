# CareerOS website audit

30 December 2026 · initial-commit · af0afbb

**Fix the data path first.** Chrome rendered a plausible CV while the database failed to initialise. The boot animation reported success before the first CSV loaded. A visitor can therefore see stale information even when the homepage looks healthy.

See the [data investigation](data-architecture.md), [GitHub automation review](github-automation.md) and [prioritised work](remediation-plan.md).

## Reproduction and baseline

Used the locked dependencies (npm ci with install scripts disabled), Node 26.15.1, Vite production preview on loopback, headless Chrome via Playwright and one Lighthouse 13 mobile navigation. CI specifies Node 20. Repeat on the chosen CI runtime and hosted preview before release.

| Check | Result |
| --- | --- |
| npm run build | Pass. 477.05 kB JS (134.46 gzip), 46.77 kB CSS (8.95 gzip), 238.20 kB PDF |
| npm run lint | 3 errors in App.tsx. Unused Folder, parseYear, exportRows |
| npm run typecheck | 4 errors in App.tsx at 634–635, 659 and 675. Contact/social mapping, tenure and skills types |
| npm test | 5 passed, 2 failed in tests/component/App.test.tsx on CareerOS v2.4 and File Explorer |
| Browser walkthrough | Open Data Explorer → person → Preview. Still waiting after DB failure. See diagnostic in data report |
| Lighthouse | Performance 100, Accessibility 100, Best Practices 96, SEO 75 |
| Lab timings | LCP 1.5 s, CLS 0.018, total blocking time 10 ms, reported transfer 283 KiB |

The scores cover the initial page only. The simulated terminal delays DB startup for roughly three seconds. The report misses much of the later worker/editor activity and the failed load prevents normal use. No field INP measurement. The existing E2E spec was inspected, not run. It still expects stg__profile_overview.sql, Run Query and the old download labels. The browser walkthrough used separate diagnostics.

## Security and privacy

| Priority | Evidence and action |
| --- | --- |
| High | GitHub reports a public repository. Both CSV trees, two databases, PDF and review images are available to readers. Confirm the approved public fields before the next deploy. Review old CV images, PDF metadata and Git history separately. Removing a current file leaves historical copies. |
| High | npm audit reported 26 affected package entries (4 critical, 15 high, 6 moderate, 1 low). npm audit --omit=dev reported 3 (high dompurify and lodash, moderate monaco-editor). These include transitive effects. Reachability and exploitability in the site are unconfirmed. Update tooling promptly and keep Vite local. vite.config.ts currently binds the dev server to all interfaces. |
| Medium | npm ls traces DOMPurify through Monaco and lodash through DuckDB → Arrow → command-line-usage. The browser also requests Monaco assets from jsDelivr. Replacing Monaco and retiring runtime SQL could remove both dependency paths. Recheck the built app and lockfile after changes. |
| Medium | lib/db.ts loads a worker via a blob and imports CDN code. index.html uses Google Fonts. Prefer local assets where retained. vercel.json sets nosniff and a referrer policy. Test a report-only content security policy before enforcement, including workers, WASM, fonts and PDF navigation. Verify actual response headers on deployment. |
| Medium | SQL runs in the visitor's browser. Removing arbitrary execution reduces accidental expensive queries and local state changes. A 20-row display limit provides no privacy boundary. Publish only approved fields. |
| Medium | Build automation uses write access alongside unpinned Python tooling. See the workflow review for reducing permissions. |

No tracked .env, .pem or .key filenames surfaced in the inventory. This was a defensive configuration and dependency review. Secret history, provider settings, live headers, PDF metadata and Python advisories remain unverified.

## Performance, accessibility and maintenance

- Render the CV immediately. App.tsx gates initialisation on a timer and claims 19 skills while the seed has 12. Make any terminal animation optional, respect reduced motion and derive counts from the displayed content.
- At a 390 × 844 viewport after opening a model, the diagnostic measured a 458 px body and a table starting at x=289. Collapse the sidebar on narrow screens, constrain horizontal scrolling to the table and verify keyboard navigation and focus. The homepage accessibility score does not cover the inspector.
- The 7.5 MiB public database ships in dist but the active loader builds tables from CSV. Removing the file saves deployment storage. No initial transfer saving is assumed. The installed EH WASM alone is about 17 MiB uncompressed. Measure worker traffic separately.
- Replace the read-only editor with selectable preformatted code. Defer Explorer assets until first use. Repeat three cold mobile runs and compare medians plus time to readable CV and first preview. Target LCP ≤2.5 s, CLS ≤0.1 and field INP ≤200 ms when sufficient data exists.
- Lighthouse flagged a missing description, URL-only link text, console errors and HTML served for robots.txt locally. Add descriptive metadata and link text, supply a valid robots file, fix the favicon 404 and verify the hosted response.
- Export offers a static PDF and LinkedIn while promising raw data. Correct the copy. Verify the separate PDF against the canonical content on release.
- Update README.md and context.md together after choosing the data path. Separate the inspector and typed data adapters from App.tsx. Remove generated files only after a clean build reproduces the desired outputs.
