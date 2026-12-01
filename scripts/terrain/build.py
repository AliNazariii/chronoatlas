"""Reproject Natural Earth's public-domain 3.2.0 shaded relief for Leaflet."""
import hashlib
import io
import math
import sys
import zipfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
archive = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data/raw/SR_50M.zip"
assert hashlib.sha256(archive.read_bytes()).hexdigest() == "ff810f5f2747463fd8ffa612b23e5f5e5d593a345218976872b6749610976ab7"
with zipfile.ZipFile(archive) as source:
    image = Image.open(io.BytesIO(source.read("SR_50M.tif"))).convert("L")
width = 6144
image = image.resize((width, width // 2), Image.Resampling.LANCZOS)
height = 4096
limit = math.asinh(math.tan(math.radians(80)))
def row(y):
    lat = math.degrees(math.atan(math.sinh(limit * (1 - 2 * y / height))))
    return (90 - lat) / 180 * image.height
mesh = []
for y in range(0, height, 8):
    a, b = row(y), row(y + 8)
    mesh.append(((0, y, width, y+8), (0, a, 0, b, width, b, width, a)))
projected = image.transform((width, height), Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)
projected.save(ROOT / "public/images/terrain.webp", quality=83, method=6)
