"""Restore pinned inputs and verify SHA-256 against the committed manifest."""
import gzip
import hashlib
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw"
MANIFEST = ROOT / "data/manifests/inputs.json"
HB = "2bc211ee968eef5706857a171e68c199ae47c80f"
NE = "f1890d9f152c896d250a77557a5751a93d494776"
HISTORICAL = f"https://raw.githubusercontent.com/aourednik/historical-basemaps/{HB}/"
NATURAL = f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{NE}/geojson/"
YEARS = [-3000, -2000, -1500, -1000, -700, -500, -400, -323, -300, -200, -100, -1,
         100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1279, 1300,
         1400, 1492, 1500, 1530, 1600, 1650, 1700, 1715, 1783, 1800, 1815, 1878, 1880]
PHYSICAL = {
    "land": "ne_50m_land",
    "rivers": "ne_50m_rivers_lake_centerlines",
    "lakes": "ne_50m_lakes",
}


def hb_name(year):
    return f"world_{'bc' if year < 0 else ''}{abs(year)}.geojson"


def sources():
    yield "ourednik/LICENSE", HISTORICAL + "LICENSE"
    yield "ourednik/index.json", HISTORICAL + "index.json"
    for year in YEARS:
        name = hb_name(year)
        yield "ourednik/" + name + ".gz", HISTORICAL + "geojson/" + name
    for name in PHYSICAL.values():
        yield "natural-earth/" + name + ".geojson.gz", NATURAL + name + ".geojson"
    yield "cshapes/CShapes-2.0.zip", "https://icr.ethz.ch/data/cshapes/CShapes-2.0.zip"
    yield "cshapes/cshapes_2.0.tar.gz", "https://icr.ethz.ch/data/cshapes/cshapes_2.0.tar.gz"


def read_raw(path):
    return gzip.decompress(path.read_bytes()) if path.name.endswith(".geojson.gz") else path.read_bytes()


def fetch(source, expected):
    rel, url = source
    path = RAW / rel
    if path.exists():
        body = read_raw(path)
    else:
        request = Request(url, headers={"User-Agent": "ChronoAtlas dataset builder"})
        with urlopen(request, timeout=90) as response:
            body = response.read()
    digest = hashlib.sha256(body).hexdigest()
    if expected and (expected["sha256"] != digest or expected["url"] != url):
        raise ValueError(f"{rel}: source changed; inspect it before updating the registry")
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.name.endswith(".geojson.gz"):
            out = io.BytesIO()
            with gzip.GzipFile(fileobj=out, mode="wb", mtime=0) as compressed:
                compressed.write(body)
            path.write_bytes(out.getvalue())
        else:
            path.write_bytes(body)
    return dict(file=rel, url=url, sha256=digest, bytes=len(body))


def main():
    current = {r["file"]: r for r in json.loads(MANIFEST.read_text())["inputs"]} if MANIFEST.exists() else {}
    with ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(lambda item: fetch(item, current.get(item[0])), sources()))
    if current and set(current) != {r["file"] for r in results}:
        raise ValueError("Manifest and acquisition list disagree")
    if not current:
        MANIFEST.write_text(json.dumps({"retrieved": "2026-12-02", "checksumOf": "original downloaded bytes", "inputs": results}, indent=2) + "\n")
    print(f"Verified {len(results)} inputs")


if __name__ == "__main__":
    main()
