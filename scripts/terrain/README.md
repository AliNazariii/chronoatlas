# Terrain relief

The background uses the public-domain Natural Earth 1:50m Shaded Relief Basic raster, release 3.2.0. Retrieved 2 December 2026. Its source is SRTM-derived modern terrain. This context layer remains fixed as historical observations change. [Publisher and version](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/) · [Archive](https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip) · [Rights](https://www.naturalearthdata.com/about/terms-of-use/).

The 11,380,369-byte source archive is preserved in `data/raw/SR_50M.zip`. Its SHA-256 is `ff810f5f2747463fd8ffa612b23e5f5e5d593a345218976872b6749610976ab7`. From the repository root, install Pillow 12.3.0 and run `python scripts/terrain/build.py`. The script verifies the archive, resamples the source in Web Mercator between 80°S and 80°N, and saves the compressed local overlay.
