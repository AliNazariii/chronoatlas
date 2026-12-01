# Historical and geographic methodology

[راهنمای فارسی](GUIDE.fa.md) · [Sources](DATA_SOURCES.md) · [Historical QA](HISTORICAL_QA.md)

## Dates and interpretation

The UI uses Persian numerals with historical BCE/CE numbering and the Gregorian calendar for the modern record. It skips year zero. Internally, signed civil years convert to contiguous ordinals for duration arithmetic and slider movement. Real ISO calendar days select CShapes intervals inclusively. An exact input must fall in the published coverage. A modern year without a day selects 1 January.

An existence period belongs to an entity dossier. A geometry observation has a source year or an independent validity interval. These are separate records. An uncertain event date can have an approximate central year, earliest/latest year bounds, precision and citations. Unspecified uncertainty stays open. For example, the circa 518 BCE event at Persepolis retains approximate year precision, with no numerical error margin invented by the app. Chronology conventions such as the Roman imperial division in 395 CE are described in the dossier. Mixed or competing map observations retain separate provenance. [Content and sources](CONTENT.md) · [Date assertions](../src/chronology.js)

## Identity, claims and place histories

Modern units use the publisher’s stable GW code, including records that changed status. Historical units are linked across dates only through the reviewed [identity crosswalk](../data/manifests/identities.json). Other earlier identifiers describe dated source observations. The underlying data distinguishes control, dependency and subject, cultural grouping, political unit, named region and uncertain precision. Political succession in a dossier is an editorial historical claim and does not automatically transfer geometry.

A marker uses a representative coordinate with citations. The attested span governs which historical name appears on the map. A place-history request queries every intersecting polygon, including holes and global seam handling, and lists missing observations. The modern list splits on actual changes to source intervals, preserving same-name status changes such as independence in Ghana. A gap cannot establish that an area was empty.

## Geometry and analytics

Map rendering uses Web Mercator with independent clipping panes for synchronized comparison. Analytical geometry stays in geographic coordinates. Offline area estimates use the equal-area EPSG:6933 projection. The transform emits coarse and detailed polygons and reduces simplification where a footprint's area deviates by more than 2%. The visual shape of a boundary can still differ locally. Leaflet chooses the detailed file at zoom 4 and above.

The comparison first unions each selected source footprint and computes the two polygon differences. For a common modern entity and source, it integrates those footprints on a sphere with radius 6371.0088 km. This corresponds to cylindrical equal-area coordinates proportional to longitude and the sine of latitude. It gives an estimate from the observed map polygons. For early sources, only the geographic overlay is shown. Unmatched records are never treated as zero-area states.

The data source, resolution, ownership categories, repairs, chronology exclusions and overlaps are auditable. Exported JSON preserves observations and citations. The Persian display names are a presentation layer and do not determine identities or alter source geometries. [Geographic build](../scripts/data/README.md) · [Quality audit](../data/manifests/quality.json) · [Terrain](../scripts/terrain/README.md)

The reviewed transition links for Rome and the replacement of the Parthian dynasty carry their event years and source references. Opening a linked polity selects its closest *available* benchmark and displays the actual map year. The link never invents geometry on the transition date.
