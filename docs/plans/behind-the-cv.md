# Behind the CV — build plan

2 January 2027 · [Release tracker #25](https://github.com/andrew-findlay/website/issues/25)

## Release scope

Use the workshop’s six-branch diagram as the introduction to Data Explorer. Keep the CV first on the homepage. Include a small matching link from the CV. Preserve the full list of 30 tables and models, both themes, existing contact information and separate PDF. The map shows only the direct inputs of the final CV model. The wider editorial homepage and interactive career timeline are separate design decisions.

Select a branch to open its existing Preview. Select the centre to read the final model’s Code. Provide a visible route back to the diagram and an option to browse all models. Preserve keyboard focus when returning. On small screens prioritise readable labels and touch targets over the exact shape of the desktop curves.

## Delivery and estimates

Estimates are hands-on engineering hours for one developer, allowing one preview feedback pass. Build queues, review turnaround and major changes in direction are excluded. The parent tracks eight sub-issues with native dependencies. Base each branch on updated initial-commit and reference its ticket in the PR. Close each ticket after verifying its release.

| Stage and proposed branch | Work and acceptance | Hours |
| --- | --- | ---: |
| 1 · feat/cv-lineage | Read the build’s dbt manifest before the temporary project is deleted. Resolve the direct parents of mart__cv against the approved public relations. Add a small dependency field to the existing index. Test source and model resolution, deterministic ordering and unknown inputs. Keep the manifest private. | 2–3 |
| 2 · refactor/explorer-navigation | Extract the existing inspector and selection state from App.tsx. Define typed overview and detail states. Keep search and ordinary Code-first selection intact. Exercise all existing Explorer tests. | 2–3 |
| 3 · feat/behind-the-cv | Build the overview with native buttons and decorative SVG paths. Use the approved input names, explicit display labels and a stable fallback for new approved inputs. Add the CV link, return path, focus handling, both themes and responsive styles. Review as a Vercel preview before merging. | 5–8 |
| 4 · test/cv-release | Add cross-browser and visual regression coverage, verify contrast and reduced motion, run release measurements, address feedback and document the release. | 3–5 |
| **Core** | **One interactive Explorer overview** | **12–19** |

Stages 1 and 2 can start independently. Stage 3 depends on both. Include interaction tests in stage 3 before it goes live. Vercel deploys merged changes automatically. Stage 4 verifies the integrated result. Roll back the visible change by reverting stage 3, leaving the additive index and inspector refactor in place.

## Verification

- Confirm Profile, Experience, Skills, Education, Certifications and Projects map to the five corresponding marts and the certification source. Centre opens mart__cv. Generate labels and paths from the same ordered list.
- Exercise keyboard selection, focus return, both themes, reduced motion, retry, rapid switching and 320, 390, 768 and 1440 px widths. Check Chromium and WebKit. Review one real phone if available.
- Verify all 30 entries, Code and Preview, search, PDF and contact links. Confirm zero sample downloads on the CV or diagram until a selection. Keep the existing 90 KiB gzip JavaScript cap.
- Require the existing four CI checks, a Vercel preview and a production smoke test. Repeat three mobile Lighthouse runs and compare with the [last audit](../audit/final-verification.md).

## Independent work

- Allow 3–6 hours for a coordinated Vite 8 and compatible plugin update. [PR 23](https://github.com/andrew-findlay/website/pull/23) fails npm installation because @tailwindcss/vite 4.1.18 accepts Vite only through 7. Verify peer ranges, regenerate the lockfile normally and test the clean build, browser suite and deployment separately.
- Allow an additional 6–10 hours for the editorial homepage, portrait, typography, approved copy and theme treatment. Add 4–7 hours for the optional skill-filtered chronology. These estimates assume reuse of the existing assets and data.

References include the [dbt manifest parent map](https://docs.getdbt.com/reference/artifacts/manifest-json) and [Vite release support](https://vite.dev/releases).

## Staging

Track tooling in #26, dbt lineage in #27, navigation in #28 and the overview in #29. Review the visual design in Vercel before merging. Stage the editorial homepage in #30 and the skill timeline in #32. Verify the combined release in #33.

For #31, allow 11–18 hours for a build-time PDF generator, editorial and plain layouts, explicit selection of achievements, review against the existing PDF and tests for readable text, missing sections and pagination. Keep the generator out of the client bundle. Retain the previous PDF until the replacement passes review.
