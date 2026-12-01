# Verification record

Release checks were run on 2 December 2026. The atlas was exercised in Chromium at 1440 × 900 and 390 × 844. The production files were served under the GitHub project path `/chronoatlas/` for the local browser tests.

The release passed 14 model and content tests, seven Python geographic integration tests, the Persian name coverage/rebuild check and all eleven Playwright scenarios on the production preview.

## Verified cases

- Model, spatial and content checks cover BCE arithmetic, solar/Gregorian day validation using Persian input, point hits on holes and shared edges, the antimeridian, equal-area differences, identity and source references, and equivalence of the Persian and original content records.
- Geographic integration tests verify preserved input and output checksums, every exported polygon, dates, source attribution and actual historical point queries. A second offline vector build reproduced the 86 generated files and the geographic audit byte for byte.
- Browser scenarios exercise the initial map and download, BCE navigation, an unmapped year, a comparison drag, a journey through an unmapped event date, data layers, mobile field-guide controls, keyboard playback and search, a prepared Tehran history, and an arbitrary point queried in a worker. Accra's status change on 6 March 1957 is checked through a shared URL.
- Independent source checks cover locations in several continents and dates, including disputed labels, overlaps, colonial status and changes that took effect after 1 January. [Historical QA](HISTORICAL_QA.md) · [Research cases](RESEARCH.md#historical-spot-checks)

## Review passes and changes

| Perspective | Finding and resulting change |
| --- | --- |
| Architecture | Repeated geometry across modern years would create duplicate requests. A shared dated interval store serves 134 presets and exact-day queries. A bounded browser cache and an indexed worker handle geometry. |
| Historical domain | Ghana has the same source name and geometry immediately before and after independence. The interface now preserves source status and owner, and exposes the actual transition date. Cusco's conflicting 1492 cultural attribution is flagged. |
| Critical code review | Rapid date changes could display old responses. Map loads use request generations, and location lookups guard the selected query. Related names are joined by reviewed identifiers. |
| QA | Desktop screenshots alone hid clipped mobile controls. A separate narrow viewport and an RTL ordering test now exercise mobile controls and Persian dates. |
| Product design | Coastline detail, Persian map fonts and the grayscale relief obscured readability in early previews. The release uses zoom-dependent resolution, a land-masked relief image, Persian typography and collision-aware label placement. |
| First-time user | An arbitrary geographic search originally had to read every historical map even for a known city. The nineteen curated city histories now open from a 102 KiB prepared asset. Trace mode remains available for any coordinate. |

## Local production performance

Five fresh Chromium contexts used the static production build on loopback. Measurements include scheduled browser actions and are specific to this machine and local transport. “Ready” measures navigation start through published dataset readiness. The switch goes from 100 CE to 200 CE. The location test measures selecting Accra through display of its history.

| Metric | Median |
| --- | ---: |
| Initial atlas ready | 165 ms |
| Switch historical snapshot | 88 ms |
| Open prepared city history | 68 ms |
| Encoded resource bodies observed at readiness | 3,162,680 bytes |

Run `node scripts/benchmark.js http://127.0.0.1:49128/chronoatlas/` against the production preview to repeat the measurements. The committed [screen gallery](screenshots/) includes the atlas, comparison divider, journey chooser and mobile map. Local timing is separate from network latency on the public deployment.

## Publication method

The connected GitHub OAuth credential can publish repository branches. It lacks the separate permission to introduce Actions workflows. This edition uses native GitHub Pages branch publication and a fast-forward-only release script. The CI template is available in `docs/examples/pages.yml` for maintainers who choose workflow-based publication later.

## Checks on GitHub Pages

All eleven browser scenarios also passed at the public project URL. A five-context public measurement returned medians of **1.56 s** for readiness, **172 ms** for the next snapshot and **209 ms** for a prepared city history, with 2,194,472 encoded resource bytes observed by readiness. The benchmark includes network latency on the testing connection.

A cold arbitrary-point scenario took about 15 s in the first public pass. Its sequential archive reads have been replaced with at most five concurrent reads and sharing of pending spatial-index requests. Older responses cannot replace a newer point selection. The prepared city path does not use this archive traversal.
