# Progress

| Checkpoint | Shipped and verified |
| --- | --- |
| Interactive atlas | Static map, benchmark timeline, source-aware field guide, search, draggable comparison and seven historical journeys. |
| Geographic release | Pinned and archived publisher sources, 173 annual/benchmark views, two map resolutions, overlap audit and seven geographic integration tests. A second offline build reproduced all 86 vector outputs and the quality audit. |
| First browser review | Fixed mobile viewport clipping and checked the visible label inside its zero-size map anchor. Added higher-resolution regional maps and collision spacing. |
| Historical and performance review | Added exact-day navigation for all 710 CShapes intervals and retained political status changes in place histories. Precomputed the 19 curated place histories with the same spatial query used by the worker. |

## Prioritized backlog

1. Completed regression checks for exact-day independence, overlapping cultural observations and narrow-screen map controls.
2. Measured the production build under the project subpath. The verification record contains the timing method and results.
3. Next release: expand reviewed entity identities and dossiers beyond the current core. Preserve the raw-source record wherever chronology or classification is disputed.

## Persian edition

The user's language update is implemented in the interface, layout, Gregorian date formatter, search normalizer, keyboard form inputs and map labels. All 27 journey stops, 19 place records, 19 events, 11 dossiers, 50 editorial source titles and six image captions have Persian editions that preserve source identifiers and dates. The English README has a companion Persian edition. The release includes 3,293 Persian map and attribute labels. The dictionary coverage check passed, along with the RTL browser tests and Persian production preview. The release script uses native GitHub Pages branch hosting.

## Release verification

Local checks passed for all 14 model and content tests, seven Python geographic integration tests, the Persian dictionary reproducibility check, and eleven browser scenarios. Static output and screenshots were generated for the Persian interface. Publication is configured for the root of the gh-pages branch.

The public Pages build succeeded. All eleven browser scenarios passed on the live site. A second performance pass addressed the cold arbitrary-point path observed on the network by issuing bounded concurrent archive reads. The [verification record](docs/VERIFICATION.md) separates local and public timings.
