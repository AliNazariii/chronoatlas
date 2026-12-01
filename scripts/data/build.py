"""Compile offline map layers from checksum-verified source records."""
import hashlib
import json
import lzma
import tarfile
import re
from collections import Counter, defaultdict
from datetime import date

import shapefile
import shapely
from pyproj import Transformer
from shapely.geometry import Point, shape

from acquire import HB, NE, PHYSICAL, RAW, ROOT, YEARS, hb_name, main as verify_inputs, read_raw

OUT = ROOT / "public/atlas"
MAN = ROOT / "data/manifests"
REGISTRY = json.loads((MAN / "identities.json").read_text())
ALIASES = {alias: key for key, names in REGISTRY.items() for alias in names}
REVIEWS = json.loads((MAN / "chronology-review.json").read_text())
PROJECTION = Transformer.from_crs("EPSG:4326", "EPSG:6933", always_xy=True)
TOLERANCES = {"general": 0.18, "detail": 0.035}
SOURCES = [
    dict(id="historical-basemaps", title="Historical Basemaps", author="André Ourednik and contributors",
         url=f"https://github.com/aourednik/historical-basemaps/tree/{HB}", license="GPL-3.0",
         licenseUrl=f"https://github.com/aourednik/historical-basemaps/blob/{HB}/LICENSE", version=HB),
    dict(id="cshapes", title="CShapes 2.0", author="Guy Schvitz, Seraina Rüegger, Luc Girardin, Lars-Erik Cederman, Nils Weidmann and Kristian Skrede Gleditsch",
         url="https://icr.ethz.ch/data/cshapes/", version="2.0 (global GW shapefile, 2021-05-20)",
         license="CC BY-NC-SA 4.0", licenseUrl="https://creativecommons.org/licenses/by-nc-sa/4.0/"),
    dict(id="natural-earth", title="Natural Earth", author="Natural Earth contributors", url="https://www.naturalearthdata.com/",
         license="Public domain", licenseUrl="https://www.naturalearthdata.com/about/terms-of-use/", version=f"5.1.2 ({NE})"),
]
metrics = Counter()
quarantine = []
overlaps = []
repairs = []
conflicts = []
catalog = {}
index_disagreements = []
upstream_index = {row["year"]: {name.strip() for name in row["countries"] if name.strip()}
                  for row in json.loads((RAW / "ourednik/index.json").read_text())["years"]}
# Rounded, modern reference coordinates for coverage sampling at continental scale.
# These characterize exactly eight coordinates; they are not national or regional averages.
SAMPLES = {"Rome": [12.5, 41.9], "Baghdad": [44.4, 33.3], "Beijing": [116.4, 39.9],
           "Accra": [-0.2, 5.55], "Cusco": [-71.98, -13.52], "Mexico City": [-99.1, 19.4],
           "Cairo": [31.24, 30.04], "Sydney": [151.2, -33.87]}
sample_coverage = {}


def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")


def text(value):
    return str(value or "").strip()


def area_km2(geom):
    projected = shapely.transform(geom, PROJECTION.transform, interleaved=False)
    return projected.area / 1e6


def polygon_parts(geom):
    if geom.geom_type == "Polygon":
        return [geom] if not geom.is_empty else []
    if geom.geom_type in {"GeometryCollection", "MultiPolygon"}:
        return [p for child in geom.geoms for p in polygon_parts(child)]
    return []


def fix_polygons(geom, key):
    if geom.is_valid and geom.geom_type in {"Polygon", "MultiPolygon"}:
        return geom
    reason = shapely.is_valid_reason(geom)
    repaired = shapely.make_valid(geom)
    parts = polygon_parts(repaired)
    result = shapely.union_all(parts)
    repairs.append(dict(record=key, reason=reason, result=result.geom_type))
    return result


def display_geom(geom, tolerance, area):
    # Preserve topology and progressively tighten the tolerance for small/slender features.
    while True:
        candidate = geom.simplify(tolerance, preserve_topology=True)
        candidate = shapely.set_precision(candidate, 0.00001)
        if not candidate.is_empty and abs(area_km2(candidate) - area) <= area * 0.02:
            break
        tolerance /= 2
        if tolerance < 0.0001:
            candidate = geom
            break
    return shapely.orient_polygons(candidate)


def feature(geom, props):
    return {"type": "Feature", "bbox": list(geom.bounds), "properties": props,
            "geometry": json.loads(shapely.to_geojson(geom))}


def pair(geom, props, record_id):
    area = area_km2(geom)
    if area <= 0:
        raise ValueError(f"{record_id}: non-positive polygon area")
    largest = max(polygon_parts(geom), key=lambda p: p.area)
    label = largest.representative_point()
    props.update(label=[round(label.x, 5), round(label.y, 5)], areaKm2=round(area, 4))
    return [feature(display_geom(geom, t, area), props) for t in TOLERANCES.values()]


def collection(features):
    return {"type": "FeatureCollection", "features": features}


def write_pair(stem, pairs):
    names = [stem + ".geojson", stem + ".detail.geojson"]
    for i, name in enumerate(names):
        write(OUT / name, collection([f[i] for f in pairs]))
    return dict(file=names[0], detailFile=names[1])


def remember(props, year):
    entry = catalog.setdefault(props["id"], dict(id=props["id"], name=props["name"], aliases=set(), years=set()))
    entry["aliases"].add(props["name"])
    entry["years"].add(year)


def source_kind(name, source_type):
    name_lower = name.lower()
    if name in ALIASES or source_type in ("kingdom", "state society") or re.search(r"\b(empire|sultanate|republic|caliphate|khanate|duchy|kingdom)\b", name_lower):
        return "polity"
    if re.search(r"\b(colony|protectorate|dependency)\b", name_lower):
        return "dependency"
    if source_type or re.search(r"\b(cultures?|peoples?|tribes?|foragers?|farmers?|hunters?|gatherers?|complex)\b", name_lower):
        return "cultural"
    return "region"


def check_overlap(geoms, props, snapshot):
    tree = shapely.STRtree(geoms)
    for i, g in enumerate(geoms):
        for j in sorted(tree.query(g, predicate="intersects")):
            if j <= i:
                continue
            # A cheap planar test removes coincident borders and tiny digitizing slivers.
            common = g.intersection(geoms[j])
            if common.area <= min(g.area, geoms[j].area) * 0.01:
                continue
            a = area_km2(common)
            if a >= 100:
                overlaps.append(dict(snapshot=snapshot, first=props[i]["id"], second=props[j]["id"], areaKm2=round(a)))


def sample_locations(year, geoms, records):
    tree = shapely.STRtree(geoms)
    sample_coverage[year] = {
        site: sorted(records[i]["id"] for i in tree.query(Point(xy), predicate="intersects"))
        for site, xy in SAMPLES.items()
    }


def historical(year):
    filename = hb_name(year)
    raw = json.loads(read_raw(RAW / "ourednik" / (filename + ".gz")))
    observed_names = {text(f["properties"].get("NAME")) for f in raw["features"]} - {""}
    expected_names = upstream_index[year]
    if observed_names != expected_names:
        index_disagreements.append(dict(year=year, indexOnly=sorted(expected_names-observed_names),
                                        geometryOnly=sorted(observed_names-expected_names)))
    groups = defaultdict(list)
    for i, f in enumerate(raw["features"]):
        p = f["properties"]
        name = text(p.get("NAME"))
        if not name:
            metrics["unnamedHistoricalRows"] += 1
            continue
        flags = [r for r in REVIEWS if name in r["names"] and (year < r.get("before", -1000000) or year > r.get("after", 1000000))]
        if flags:
            quarantine.append(dict(year=year, sourceFile=filename, sourceRow=i, name=name, reason=flags[0]["reason"], url=flags[0]["url"]))
            continue
        key = (name, text(p.get("SUBJECTO")), text(p.get("PARTOF")), p.get("BORDERPRECISION") or 0,
               text(p.get("type") or p.get("TYPE")), text(p.get("CONTROL")))
        geom = fix_polygons(shape(f["geometry"]), f"{filename}#{i}")
        if geom.is_empty:
            quarantine.append(dict(year=year, sourceFile=filename, sourceRow=i, name=name, reason="Geometry has no polygonal area"))
            continue
        groups[key].append((i, geom))

    geoms, records, pairs = [], [], []
    names = Counter(key[0] for key in groups)
    for key, rows in groups.items():
        name, subject, part_of, precision, source_type, control = key
        token = hashlib.sha256(f"{year}|{name}".encode()).hexdigest()[:14]
        entity_id = ALIASES.get(name, "hb-" + token)
        if names[name] > 1:
            # Distinct claims or classifications in a snapshot get distinct records.
            suffix = hashlib.sha256(json.dumps(key).encode()).hexdigest()[:6]
            conflicts.append(dict(year=year, name=name, attributes=list(key), entityId=entity_id))
            entity_id += "-" + suffix
        geom = shapely.union_all([g for _, g in rows]) if len(rows) > 1 else rows[0][1]
        props = dict(id=entity_id, name=name, kind=source_kind(name, source_type),
                     confidence={1:"approximate",2:"moderate",3:"documented"}.get(precision,"unrated"),
                     sourceId="historical-basemaps", precision=precision or None, year=year,
                     sourceRows=[i for i, _ in rows])
        for k, v in (("subject", subject), ("partOf", part_of), ("sourceType", source_type), ("control", control)):
            if v and v != name:
                props[k] = v
        if year == 1492 and name in ("Quechua", "Wari"):
            props["kind"] = "cultural"
            if name == "Wari":
                props.update(review="At Cusco this label overlaps Quechua. The Wari imperial period is centuries earlier; this source polygon cannot establish Wari rule in 1492.",
                             reviewUrl="https://www.metmuseum.org/exhibitions/listings/2013/feathered-walls")
        geoms.append(geom)
        records.append(props)
        pairs.append(pair(geom, props, name))
        remember(props, year)
    sample_locations(year, geoms, records)
    check_overlap(geoms, records, year)
    files = write_pair(f"snapshots/{year}", pairs)
    return dict(year=year, count=len(pairs), sourceId="historical-basemaps", **files)


def modern():
    # ISO-8859-1 DBF encoding preserves diacritics in capital names.
    reader = shapefile.Reader(str(RAW / "cshapes/CShapes-2.0.zip"), encoding="latin1")
    # The publisher omits status and owner from its shapefile but supplies both in the R package.
    with tarfile.open(RAW / "cshapes/cshapes_2.0.tar.gz") as package:
        member = package.extractfile("cshapes/inst/extdata/cshapes_2_gw.topojson.xz")
        topology = json.loads(lzma.decompress(member.read()))
    attributes = {}
    owners = {}
    for geometry in topology["objects"]["cshapes_2_gw"]["geometries"]:
        attrs = geometry["properties"]
        key = (attrs["gwcode"], attrs["start"], attrs["end"])
        if key in attributes:
            raise ValueError(f"Duplicate CShapes source tuple {key}")
        attributes[key] = attrs
        owners[attrs["gwcode"]] = attrs["country_name"]
    if len(attributes) != len(reader):
        raise ValueError("The two CShapes GW data editions differ in record count")
    pairs, geoms, props_list = [], [], []
    for i, sr in enumerate(reader.iterShapeRecords()):
        r = sr.record
        geom = fix_polygons(shape(sr.shape.__geo_interface__), f"CShapes#{i}")
        props = dict(id=f"gw-{r.gwcode}", name=r.cntry_name, kind="region", confidence="unrated",
                     sourceId="cshapes", validFrom=r.gwsdate.isoformat(), validTo=r.gwedate.isoformat(),
                     sourceRows=[i], capital=r.capname)
        attrs = attributes[(r.gwcode, props["validFrom"], props["validTo"])]
        status = attrs["status"]
        props.update(control=status, kind="polity" if status == "independent" else "region" if status == "N/A" else "dependency",
                     confidence="documented" if attrs["b_def"] == 1 else "approximate", sourceFid=attrs["fid"])
        owner = int(attrs["owner"])
        if owner != r.gwcode:
            props["ownerCode"] = owner
            if owner in owners:
                props.update(subjectId=f"gw-{owner}", subject=owners[owner])
            else:
                props["subject"] = f"CShapes owner code {owner} (unresolved)"
        if r.caplong is not None and r.caplat is not None and -180 <= r.caplong <= 180 and -90 <= r.caplat <= 90:
            props["capitalLocation"] = [round(r.caplong,5), round(r.caplat,5)]
        pairs.append(pair(geom, props, str(i)))
        geoms.append(geom)
        props_list.append(props)
    files = write_pair("intervals", pairs)
    results, seen = [], set()
    for year in range(1886, 2020):
        day = date(year, 1, 1).isoformat()
        active = [i for i, p in enumerate(props_list) if p["validFrom"] <= day <= p["validTo"]]
        for i in active:
            remember(props_list[i], year)
        sample_locations(year, [geoms[i] for i in active], [props_list[i] for i in active])
        # Once per distinct January 1 state, on the full-resolution geometry.
        if tuple(active) not in seen:
            check_overlap([geoms[i] for i in active], [props_list[i] for i in active], year)
            seen.add(tuple(active))
        results.append(dict(year=year, count=len(active), asOf=day, sourceId="cshapes", **files))
    metrics["modernIntervalRecords"] = len(pairs)
    return results


def physical():
    for layer, slug in PHYSICAL.items():
        path = RAW / "natural-earth" / (slug + ".geojson.gz")
        raw = json.loads(read_raw(path))
        result = []
        for i, f in enumerate(raw["features"]):
            props = f["properties"]
            geom = shape(f["geometry"])
            if layer == "rivers":
                rank = props.get("scalerank", props.get("SCALERANK", 0))
                geom = shapely.set_precision(geom.simplify(0.055), 0.0001)
                if geom.is_empty:
                    continue
                metadata = dict(name=props.get("name"), rank=rank, sourceId="natural-earth")
            else:
                geom = fix_polygons(geom, f"{slug}#{i}")
                geom = display_geom(geom, 0.065, area_km2(geom))
                metadata = dict(sourceId="natural-earth")
                if layer == "lakes":
                    metadata["name"] = props.get("name")
            result.append(feature(geom, metadata))
        write(OUT / (layer + ".geojson"), collection(result))


def main():
    verify_inputs()
    physical()
    # Export the default snapshot first for development previews.
    order = [100] + [y for y in YEARS if y != 100]
    snapshots = []
    for year in order:
        snapshots.append(historical(year))
        print(f"Compiled {year}", flush=True)
    snapshots += modern()
    snapshots.sort(key=lambda s: s["year"])
    index = dict(defaultYear=100, snapshots=snapshots, sources=SOURCES, land="land.geojson", rivers="rivers.geojson", lakes="lakes.geojson")
    write(OUT / "index.json", index)
    entities = []
    for row in sorted(catalog.values(), key=lambda r: r["id"]):
        entities.append(dict(id=row["id"], name=row["name"], aliases=sorted(row["aliases"] - {row["name"]}), years=sorted(row["years"])))
    write(OUT / "entities.json", entities)
    write(OUT / "coverage.json", dict(points=SAMPLES, observations={k: sample_coverage[k] for k in sorted(sample_coverage)}))
    metrics.update(snapshots=len(snapshots), registeredEntityIds=len(entities), repairedSourceRows=len(repairs), observedSignificantOverlaps=len(overlaps), quarantinedSourceRows=len(quarantine))
    write(MAN / "quality.json", dict(metrics=metrics, repairs=repairs, upstreamIndexDifferences=index_disagreements, withheld=quarantine, attributeConflicts=conflicts, overlaps=overlaps))
    generated = sorted([OUT / name for name in ("index.json", "entities.json", "coverage.json")] + list(OUT.rglob("*.geojson")))
    checksums = {str(f.relative_to(OUT)): hashlib.sha256(f.read_bytes()).hexdigest() for f in generated}
    write(MAN / "outputs.json", checksums)
    print(dict(metrics))


if __name__ == "__main__":
    main()
