# Data coverage

فرهنگ‌نامه، توضیح سال‌ها و مثال‌های فارسی در [راهنمای خواندن اطلس](docs/GUIDE.fa.md) آمده است.

| Layer | Dates | What can be queried |
| --- | --- | --- |
| Historical Basemaps | 39 benchmarks between 3000 BCE and 1880 CE | 8,438 named spatial observations. Years have independent geometry and mixed political, regional and cultural meanings. |
| CShapes 2.0, global GW coding | 1 January 1886–31 December 2019, inclusive | 710 validity intervals. All are reachable by exact day. The 134 January presets intersect 673 of those intervals. |
| City and event evidence | Selected dates in the seven journeys | 19 modern reference places, 19 sourced events and 27 journey stops. Ancient historical labels appear only during curated attested periods. |
| Physical context | Modern orientation layer | Natural Earth 1:50m land, lakes, rivers and terrain. |

There are 173 selectable benchmark/January maps and 8,621 indexed identifiers across the release. Numerous historical identifiers describe a single dated source observation. The index is unsuitable for counting distinct sovereign states. The geographic release records 6,030 unnamed source rows and retains them in the original inputs. [Snapshot index](public/atlas/index.json) · [Input and QA rules](scripts/data/README.md)

## Sample counts

| Date | Represented map units |
| --- | ---: |
| 3000 BCE | 25 |
| 500 BCE | 74 |
| 100 CE | 83 |
| 800 CE | 117 |
| 1492 CE | 1,307 |
| 1880 CE | 173 |
| 1 January 1886 | 128 |
| 1 January 1957 | 168 |
| 1 January 2019 | 181 |

## Regional evidence

The following counts use fixed representative points in the [coverage file](public/atlas/coverage.json). Out of 173 dates, at least one source polygon covers the Rome point on 171 dates, Baghdad on 171, Beijing on 172, Accra on 171, Cusco on 166, Mexico City on 169, Cairo on 172 and Sydney on 173. These are point samples. They measure availability, and a cultural observation counts as a match. They cannot establish the fraction of a region mapped accurately or the continuity of a state.

The app tests the user's chosen coordinate against detailed polygons. Its curated city coordinates can differ slightly from the rounded QA samples. Every matching observation is retained, including the disputed Wari attribution at Cusco in 1492. Blank dates and points remain explicit in the results.

## Quality review

The pipeline records ten geometry repairs, five dated chronology exclusions, eleven disagreements between the upstream index and its named geometry, and 8,304 substantial overlap pairs across audited layers or states. Each historical conflict remains traceable to its original source. See [the audit](data/manifests/quality.json), [chronology review](data/manifests/chronology-review.json) and [geographic reference tests](docs/HISTORICAL_QA.md).
