"""Integration checks against the actual distribution. Run after build.py."""
import hashlib
import json
import unittest
from collections import Counter, defaultdict
from datetime import date
from functools import lru_cache

import numpy as np
import shapely
from shapely.geometry import Point, shape

from acquire import MANIFEST, RAW, ROOT, YEARS, read_raw
from build import area_km2

OUT = ROOT / "public/atlas"


@lru_cache(maxsize=3)
def features(file):
    return json.loads((OUT / file).read_text())["features"]


def active(year):
    if year in YEARS:
        return features(f"snapshots/{year}.geojson")
    day = date(year, 1, 1).isoformat()
    return [f for f in features("intervals.geojson") if f["properties"]["validFrom"] <= day <= f["properties"]["validTo"]]


def at(year, lon, lat):
    return [f["properties"] for f in active(year) if shape(f["geometry"]).covers(Point(lon, lat))]


class GeoData(unittest.TestCase):
    def test_pinned_input_digests(self):
        for row in json.loads(MANIFEST.read_text())["inputs"]:
            self.assertEqual(hashlib.sha256(read_raw(RAW / row["file"])).hexdigest(), row["sha256"])

    def test_export_checksums(self):
        manifest = json.loads((ROOT / "data/manifests/outputs.json").read_text())
        for name, digest in manifest.items():
            self.assertEqual(hashlib.sha256((OUT / name).read_bytes()).hexdigest(), digest)

    def test_sources_time_coverage_and_catalog(self):
        index = json.loads((OUT / "index.json").read_text())
        rows = index["snapshots"]
        self.assertEqual([r["year"] for r in rows], YEARS + list(range(1886, 2020)))
        self.assertNotIn(0, YEARS)
        sources = {s["id"] for s in index["sources"] if s["url"].startswith("https://") and s["license"]}
        catalog = {e["id"]: set(e["years"]) for e in json.loads((OUT / "entities.json").read_text())}
        observed = defaultdict(set)
        for row in rows:
            year = row["year"]
            fs = active(year)
            self.assertEqual(len(fs), row["count"])
            self.assertEqual(len({f["properties"]["id"] for f in fs}), len(fs))
            for f in fs:
                p = f["properties"]
                self.assertIn(p["sourceId"], sources)
                self.assertTrue(p["name"].strip() and p["sourceRows"])
                observed[p["id"]].add(year)
        self.assertEqual(observed, catalog)

    def test_geometry_and_generalization(self):
        paths = sorted(OUT.rglob("*.geojson"))
        self.assertTrue(paths)
        for path in paths:
            for f in json.loads(path.read_text())["features"]:
                with self.subTest(path=path.name, record=f["properties"].get("id")):
                    g = shape(f["geometry"])
                    self.assertTrue(g.is_valid and not g.is_empty)
                    self.assertEqual(list(g.bounds), f["bbox"])
                    coords = shapely.get_coordinates(g)
                    self.assertTrue(np.isfinite(coords).all())
                    self.assertLessEqual(np.abs(coords[:, 0]).max(), 180.000001)
                    self.assertLessEqual(np.abs(coords[:, 1]).max(), 90.000001)
                    if g.geom_type in ("Polygon", "MultiPolygon"):
                        for polygon in shapely.get_parts(g):
                            self.assertTrue(polygon.exterior.is_ccw)
                            self.assertFalse(any(h.is_ccw for h in polygon.interiors))
                            for ring in [polygon.exterior, *polygon.interiors]:
                                arr = np.asarray(ring.coords)
                                jumps = np.abs(np.diff(arr[:, 0])) > 180.00001
                                # The closing segment along the South Pole is the world's map seam.
                                if jumps.any():
                                    self.assertTrue(np.all(arr[:-1,1][jumps] < -89.99) and np.all(arr[1:,1][jumps] < -89.99))
                        if "areaKm2" in f["properties"]:
                            source_area = f["properties"]["areaKm2"]
                            self.assertLessEqual(abs(area_km2(g)-source_area), source_area * .02001 + .0001)

    def test_validity_intervals_and_control(self):
        units = defaultdict(list)
        counts = Counter()
        for f in features("intervals.geojson"):
            p = f["properties"]
            start, end = date.fromisoformat(p["validFrom"]), date.fromisoformat(p["validTo"])
            self.assertLessEqual(start, end)
            counts[p["control"]] += 1
            units[p["id"]].append((start, end))
        for periods in units.values():
            periods.sort()
            for (_, end), (start, _) in zip(periods, periods[1:]):
                self.assertLess(end, start)
        self.assertEqual(counts["independent"], 365)
        self.assertEqual(counts["occupied"], 39)
        self.assertEqual(counts["N/A"], 2)

    def test_temporal_and_geographic_reference_cases(self):
        self.assertIn("roman-empire", [r["id"] for r in at(100, 12.5, 41.9)])
        self.assertIn("achaemenid-empire", [r["id"] for r in at(-500, 52.89, 29.94)])
        self.assertIn("abbasid-caliphate", [r["id"] for r in at(800, 44.36, 33.31)])
        self.assertEqual(at(100, 0, 0), [])
        cusco = at(1492, -71.98, -13.52)
        self.assertTrue({"Quechua", "Wari"}.issubset({r["name"] for r in cusco}))
        self.assertTrue(next(r for r in cusco if r["name"] == "Wari")["reviewUrl"])
        self.assertIn("gw-265", [r["id"] for r in at(1990, 13.4, 52.52)])
        self.assertIn("gw-260", [r["id"] for r in at(1991, 13.4, 52.52)])
        ghana57 = next(p for p in active(1957) if p["properties"]["id"] == "gw-452")["properties"]
        ghana58 = next(p for p in active(1958) if p["properties"]["id"] == "gw-452")["properties"]
        self.assertEqual((ghana57["control"],ghana57["subject"]), ("colony","United Kingdom"))
        self.assertEqual(ghana58["control"], "independent")
        self.assertIn("gw-950", [r["id"] for r in at(2019, 179.1, -16.6)])

    def test_conflicts_and_quarantine(self):
        quality = json.loads((ROOT / "data/manifests/quality.json").read_text())
        self.assertTrue(quality["overlaps"])
        exclusions = {(r["year"], r["name"]) for r in quality["withheld"]}
        self.assertIn("Inca Empire", next(g for g in quality["upstreamIndexDifferences"] if g["year"] == 1600)["indexOnly"])
        self.assertEqual(len(json.loads((OUT / "coverage.json").read_text())["observations"]), 173)
        for case in [(300,"Parthian Empire"), (700,"Sasanian Empire"), (1200,"Fatimid Caliphate"), (1200,"Mongol Empire")]:
            self.assertIn(case, exclusions)
            self.assertNotIn(case[1], {f["properties"]["name"] for f in active(case[0])})


if __name__ == "__main__":
    unittest.main()
