"""Run from the project root with Node 22+, NumPy and Shapely 2 installed."""
import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np
import shapely as shp

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["node", str(Path(__file__).with_name("verify-city.mjs")), tmp], check=True)
    buildings = json.loads((Path(tmp) / "footprints.json").read_text())
    footprints = shp.make_valid([
        shp.Polygon(np.array(b[2]).reshape(-1, 2),
                    [np.array(h).reshape(-1, 2) for h in b[3:]])
        for b in buildings
    ])
    top = np.array([b[0] for b in buildings])
    base = np.array([b[1] for b in buildings])
    tree = shp.STRtree(footprints)
    area = np.zeros((3, len(buildings)))
    # Match the original audit's 2.5 m passage clearance and 30 cm height tolerance.
    with open(Path(tmp) / "surfaces.bin", "rb") as f:
        while True:
            batch = np.fromfile(f, dtype="=f4", count=600000).reshape(-1, 10)
            if not len(batch):
                break
            tri = shp.polygons(batch[:, [0, 2, 3, 5, 6, 8]].reshape(-1, 3, 2))
            a, b = tree.query(tri, predicate="intersects")
            mask = (top[b] > batch[a][:, [1, 4, 7]].mean(1) - .3) & (base[b] < 2.5)
            a, b = a[mask], b[mask]
            overlap = shp.area(shp.intersection(tri[a], footprints[b]))
            np.add.at(area, (np.maximum(0, batch[a, 9].astype(int) - 3), b), overlap)
    for key, values in zip(["Car roads", "Paths", "Rail"], area):
        print(key, "buildings over 0.001 square metres:", np.count_nonzero(values > .001))
    if np.any(area > .001):
        raise SystemExit("Check the street and building geometry.")
