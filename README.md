# ChronoAtlas

**[راهنمای فارسی](README.fa.md)** · **[Open the historical atlas](https://alinazariii.github.io/chronoatlas/)** · [Coverage](DATA_COVERAGE.md) · [Sources and licenses](docs/DATA_SOURCES.md) · [Methodology](docs/METHODOLOGY.md)

The application is in Persian, with a right-to-left interface, Persian-script map labels, Persian digits and Gregorian/BCE date entry. Explore a place across time, compare two dated maps and inspect the evidence behind each outline. ChronoAtlas opens over the Roman Mediterranean in 100 CE. All geometry, terrain, images and fonts are served from the repository’s GitHub Pages site. The searchable [Persian name register](https://alinazariii.github.io/chronoatlas/name-review.html) records the source or unresolved status of each of the 1,823 formerly transcribed names.

![ChronoAtlas showing the Roman Empire in 100 CE, the territorial field guide and the timeline](docs/screenshots/atlas-desktop.png)

## Try it

- **Trace independence in Accra.** Search for Accra and open its location history. Select 6 March 1957. The source retains the same national outline while the territory’s status changes from British colony to independent state.
- **Compare two maps.** Open Compare, select the two dates and drag the divider. Choose a shared entity to inspect added and lost map footprints. Quantitative area comparisons are available for matching modern CShapes records.
- **Investigate an uncertainty.** Search for Cusco and inspect 1492 CE. Two cultural observations overlap at this point. The Wari observation carries a chronology warning and an independent museum reference.
- **Follow a journey.** Seven guided itineraries include the Roman world, Persian courts, Abbasid capitals, Cairo, imperial Beijing, the Andes and Ghana. Stops can open an event year with no surviving territorial benchmark in the collection.
- **Inspect a point anywhere.** Choose **Layers → Trace a location**, then click the map. All intersecting features, empty observations and inclusive modern validity intervals appear in the field guide. A record export includes citations and applicable data licenses.

## Time and map controls

Use the timeline or **Browse dates** to choose a signed year, a BCE/CE year or an exact modern day such as `1957-03-06`. Play advances through available map dates. Left and right arrow keys step between snapshots. Shift with an arrow moves ten years. Space toggles playback and `/` opens search. Focus the map to pan with arrow keys. Use the date dialog for century jumps. A direct link retains the map dates, including both comparison dates.

The historical map has **39 benchmarks from 3000 BCE to 1880 CE**. From 1886 to 2019, **710 CShapes geometry intervals** support daily queries and **134 January presets**. The map explicitly displays coverage gaps. Source dates, area estimates, civil years and stable identity conventions are described in [the methodology](docs/METHODOLOGY.md).

## Run locally

Requires Node.js 22.12 or later and npm. The Python pipeline is optional for running the application. No account, external map key or database is required.

```sh
npm ci
npm run dev
```

Open the Local URL printed by Vite. For a production build and a project-path preview:

```sh
npm run build
npx vite preview --base=/chronoatlas/ --port 49128
```

## Verification

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

The browser tests start their own local server. To exercise a production build or the published site, set `ATLAS_URL` to its trailing-slash URL. Test screenshots land in `test-results/screenshots/`. Run with `UPDATE_SCREENSHOTS=1` to refresh the [gallery](docs/screenshots/). The [QA record](docs/VERIFICATION.md) includes measured performance, release checks and which cases were verified manually.

## Rebuild the geographic data

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r scripts/data/requirements.txt
.venv/bin/python scripts/data/acquire.py
.venv/bin/python scripts/data/build.py
.venv/bin/python scripts/data/test_data.py
npm run data:places
```

The raw source inputs are checked in. Acquisition verifies SHA-256 digests and downloads only missing originals. The transform emits coarse and detailed polygons, a cross-year search index, source dates, and a repair/overlap audit. The city-history builder uses the same point query as the browser worker. For the physical background, follow the [terrain build](scripts/terrain/README.md). [Geographic pipeline and source versions](scripts/data/README.md) · [Curated writing, coordinates and artwork](docs/CONTENT.md)

## Architecture and publication

Leaflet draws independent panes for each comparison date. The browser selects observations using civil years or inclusive ISO dates, switches geometry resolution by zoom, and loads historical slices on demand. A worker uses a bounding-box index and exact polygon tests, including holes, to trace arbitrary points. Precomputed lookups accelerate the 19 curated places. Polygon differences are measured using a spherical equal-area transform. Source-polygon areas in the data use EPSG:6933.

The live site uses GitHub Pages’ **Deploy from a branch** setting, with branch `gh-pages` and folder `/ (root)`. The source stays on `main`. After committing a tested change, run the following command using an account with push access:

```sh
npm run publish:pages
```

The publisher builds the site and pushes a fast-forward commit on `gh-pages`. The branch contains only the static distribution, the bundled notices, a `.nojekyll` marker and a `version.json` giving the source commit. The publishing script never force-pushes. The relative build base supports project Pages paths. [Optional workflow template for maintainers with Actions workflow permissions](docs/examples/pages.yml)


## Rights and historical scope

Historical Basemaps supplies its collection under GPL-3.0. CShapes data and derivatives carry **CC BY-NC-SA 4.0**, including the noncommercial restriction. Natural Earth geographic data is public domain. The six museum images are Open Access, and their individual records are linked in the content credits. Source-specific terms apply to mixed indexes and exports. The production build includes third-party software and font notices in `THIRD_PARTY.txt`. [Geographic notices](public/atlas/NOTICE.txt) · [Full registry](docs/DATA_SOURCES.md)

See the [coverage report](DATA_COVERAGE.md), [known limitations](KNOWN_LIMITATIONS.md), [research review](docs/RESEARCH.md), [historical QA](docs/HISTORICAL_QA.md), and [project progress](PROGRESS.md).
