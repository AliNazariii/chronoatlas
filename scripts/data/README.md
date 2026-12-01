# Geographic data build

The checked-in static map runs without Python, an API key, external tiles or a database. This pipeline rebuilds the vector assets from preserved publisher inputs. Run it from the repository root with Python 3.11–3.13.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/data/requirements.txt
.venv/bin/python scripts/data/acquire.py
.venv/bin/python scripts/data/build.py
.venv/bin/python scripts/data/test_data.py
```

The acquisition step verifies each original file against the SHA-256 registry. It fetches missing files from the exact published URL and rejects a changed response. Historical GeoJSON and Natural Earth GeoJSON are stored in lossless gzip for transport. Their recorded checksums apply to the decompressed bytes. The two ETH package checksums apply to the complete downloaded archives. A complete checkout can rebuild the vector layers offline once the Python dependencies are installed. The build rechecks its inputs and writes the generated vector and index digests to [outputs.json](../../data/manifests/outputs.json). To audit the separate relief raster, see its own source notice and pipeline.

## Inputs and rights

The retrieval date was **2 December 2026**. Each file has an original byte count, download URL and SHA-256 in [the input registry](../../data/manifests/inputs.json). The public distribution includes a [notice](../../public/atlas/NOTICE.txt).

| Collection | Version and files | Interpretation and reuse |
| --- | --- | --- |
| André Ourednik and contributors, Historical Basemaps | [Commit 2bc211e](https://github.com/aourednik/historical-basemaps/tree/2bc211ee968eef5706857a171e68c199ae47c80f), 39 WGS84 GeoJSON snapshots, source index and GPL text | Selected world/continental benchmarks from 3000 BCE to 1880 CE. The collection mixes political, cultural and economic regions. Feature-level sources vary and its contributor guide notes positional shifts of about 20 km in some files. GNU GPL v3 as supplied in the repository. Redistributed with the original inputs, source license and complete transformation code. |
| CShapes 2.0, Schvitz et al. | [Global GW release](https://icr.ethz.ch/data/cshapes/), Shapefile ZIP with member dates of 20 May 2021 and associated version 2.0 R archive | The 710 published GW country-period rows run from 1 January 1886 through 31 December 2019. The 2018 [codebook](https://icr.ethz.ch/data/cshapes/CShapes-2.0_Codebook.pdf) describes an older endpoint. De jure historical boundaries include dependencies. Source data and derived CShapes records are CC BY-NC-SA 4.0. Commercial reuse requires separate permission. |
| Natural Earth vector | [Version 5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/f1890d9f152c896d250a77557a5751a93d494776), 1:50m land, lakes and river/lake centerlines | These public-domain, generalized modern features provide physical orientation. Coastlines, channels and shorelines can differ substantially from conditions at the selected date. [Terms of use](https://www.naturalearthdata.com/about/terms-of-use/) |

CShapes citation: Guy Schvitz, Seraina Rüegger, Luc Girardin, Lars-Erik Cederman, Nils Weidmann and Kristian Skrede Gleditsch (2022), *Mapping The International System, 1886–2017: The CShapes 2.0 Dataset*, Journal of Conflict Resolution 66(1), 144–161. The noncommercial and share-alike terms also cover CShapes-derived records in shared metadata and any exported selections. Geographic inputs retain their own licenses, independently of the application code license.

## Geometry and time

1. Inputs use WGS84 longitude, latitude. The pipeline reads polygon rings, holes and islands. Reviewed repairs use GEOS MakeValid and retain polygonal parts. The quality manifest lists source-row indices and the original validity issue. Line remnants from self-intersections have no territorial area.
2. Within each Ourednik snapshot, rows with matching normalized name, subject, cultural grouping, precision, source type and control become a single observation. Different source attribute combinations remain separate. Blank labels have no attributable identity and remain in the raw files. The [chronology review](../../data/manifests/chronology-review.json) lists dated conflicts and supporting authorities. Withheld rows remain recoverable by index. The Ourednik upstream index differs from actual named geometry in several years. The app builds its index directly from features.
3. The [identity crosswalk](../../data/manifests/identities.json) links reviewed historical labels across benchmarks, including deliberate name changes such as Eastern Roman Empire and Byzantine Empire. Unreviewed historical IDs are scoped to one snapshot and exact source name. This avoids inferring uninterrupted existence or a legal succession from two identical strings. Stable modern GW codes are scoped to CShapes conventions and do not imply continuity with similarly named ancient polities. Source labels for modern units can span changes in name and status.
4. The geometries in the CShapes shapefile join one-to-one to R package GW records on country code, start date and end date. The TopoJSON properties supply exact source status and owner, capital, and the border-defined flag. Categories distinguish independent, colony, protectorate, mandate and occupied. Two Morocco rows have source status N/A. Two special owner codes have no matching GW country row. Those codes stay explicitly unresolved. A code can carry different classifications in different periods. Some source dates use month/year defaults, and de jure boundaries omit many occupations, local changes and unrecognized claims.
5. Pre-modern snapshots have year precision and apply only to that benchmark. Modern intervals are inclusive at both ends. The year interface samples each 1 January. Midyear changes first appear on the following year's map. The original source interval dates remain attached to each feature. Missing records, source gaps, and blank coordinates do not establish that a place was uninhabited or politically independent.
6. Each full-size footprint is transformed into the WGS84 / NSIDC EASE-Grid 2.0 Global equal-area projection (EPSG:6933) to estimate the polygon's area in km². These figures measure a source reconstruction. Display tolerances start at 0.18° and 0.035° and halve until area deviates by no more than 2% for that measured footprint. Topology-preserving simplification runs separately per feature, then coordinates are rounded on a 0.00001° grid. Finer tolerances can preserve very small polygons. Sibling features may acquire small slivers. The area budget applies to a whole footprint and does not guarantee local boundary or island accuracy.
7. Display files follow RFC 7946 winding. Physical layers and both historical resolutions have coordinate range, validity, winding, area and antimeridian checks. At the South Pole an edge explicitly closes the world seam. Queries and area comparisons close to generalized borders depend on the resolution. A representative point on the largest polygon anchors each label.
8. The spatial audit uses a bounding-box tree to screen original full-resolution feature pairs. It records overlaps covering more than 1% of the smaller polygon's planar area and at least 100 equal-area km². CShapes checks run for each distinct January state. This flags cases for research, including intentional coexisting claims. It preserves those geometries. Smaller overlaps and modern changes that never intersect 1 January fall outside this report.

## Static interface

- `public/atlas/index.json` contains 173 temporal entries, their sources, original-data semantics, physical layer filenames and two resolutions per year. Paths in the index are relative to its directory.
- `snapshots/<signed year>.geojson` contains a single benchmark. Negative integers represent BCE civil years and zero has no entry.
- `intervals.geojson` and `intervals.detail.geojson` each contain all 710 modern rows. Load once at the desired resolution and select records where `validFrom <= YYYY-01-01 <= validTo`. These ISO strings use inclusive endpoints.
- Each territory feature includes a top-level bounding box, source identifier, one or more zero-based source rows, name, entity/observation identifier, category, confidence class, label position, and equal-area estimate. Source evidence dictates optional control, allegiance, cultural grouping, capital, and chronology notes. The type `region` includes cases whose political/cultural meaning remains unresolved. “Documented” reports an upstream border-precision or border-defined classification.
- `entities.json` records observed years by entity or snapshot-scoped observation ID. It supports search and deliberately leaves unattested years empty.
- `coverage.json` reports full-resolution point matches at eight fixed modern reference coordinates for each year. These are point samples. Their results cannot characterize entire cities or continents.
- [quality.json](../../data/manifests/quality.json) records repairs, comparable overlaps, differing source attributes, withheld records, and upstream index discrepancies. It is an audit of this import and does not certify every historical claim.

The release includes source-level quality checks and geographic integration tests at Persepolis, Rome, Baghdad, Cusco, Berlin and Fiji. The tests cover the 1957–58 change in Ghana's colonial status, 1990–91 German reunification, a blank ocean query and a disputed cultural observation in Peru.
