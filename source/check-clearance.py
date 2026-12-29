"""Run from the project root with Node 22+, NumPy and Shapely 2 installed."""
import json
import multiprocessing
from pathlib import Path
import subprocess
import tempfile

import numpy as np
import shapely as shp


def clip(vertices, distances):
    """Clip a polygon to a half-space using signed distances at its vertices."""
    result = []
    for i, d in enumerate(distances):
        prev = distances[i - 1]
        if (d >= 0) != (prev >= 0):
            t = d / (d - prev)
            result.append(vertices[i] + t * (vertices[i - 1] - vertices[i]))
        if d >= 0:
            result.append(vertices[i])
    return np.asarray(result)


def obstruction(road, face):
    """Intersect a landmark face with the 4.5 m clearance above a road triangle."""
    a, b, c = road
    normal = np.cross(b - a, c - a)
    if abs(normal[1]) < 1e-6:
        return None
    normal /= normal[1]  # Plane distance measured vertically, including on slopes.
    for start, end, inside in [(a, b, c), (b, c, a), (c, a, b)]:
        edge = np.cross(end - start, [0., 1., 0.])
        if (inside - start) @ edge < 0:
            edge = -edge
        face = clip(face, (face - start) @ edge)
        if len(face) < 2:
            return None
    face = clip(face, (face - a) @ normal - .02)
    if len(face) < 2:
        return None
    face = clip(face, 4.5 - (face - a) @ normal)
    if len(face) >= 2 and np.ptp(face, axis=0).max() > .001:
        return face.mean(axis=0)
    return None


def check_landmarks(batch, triangles, index, faces, hits):
    # Include service streets. Vertical walls project to lines, so an area
    # threshold alone would miss walls across the full width of a street.
    cars = batch[:, 9] < 4
    a, b = index.query(triangles[cars], predicate="intersects")
    roads = batch[cars, :9].reshape(-1, 3, 3)
    mask = ((faces[b, :, 1].max(1) > roads[a, :, 1].min(1) + .02) &
            (faces[b, :, 1].min(1) < roads[a, :, 1].max(1) + 4.5))
    for i, j in zip(a[mask], b[mask]):
        point = obstruction(roads[i].astype(float), faces[j].astype(float))
        if point is not None:
            hits.add(tuple(np.round(point[[0, 2]], 1).tolist()))


def check_part_call(part):
    return check_part(part)  # defined below, before the processes are started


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
    faces = np.fromfile(Path(tmp) / "landmarks.bin", dtype="=f4").reshape(-1, 3, 3)
    index = shp.STRtree(shp.convex_hull(shp.multipoints(faces[:, :, [0, 2]])))
    surfaces = Path(tmp) / "surfaces.bin"

    def check_part(part):
        """Every third block of road triangles, so that three processes share the work."""
        hits, area = set(), np.zeros((3, len(buildings)))
        for start in range(part * 200000, surfaces.stat().st_size // 40, 600000):
            batch = np.fromfile(surfaces, dtype="=f4", count=2000000, offset=start * 40).reshape(-1, 10)
            tri = shp.polygons(batch[:, [0, 2, 3, 5, 6, 8]].reshape(-1, 3, 2))
            check_landmarks(batch, tri, index, faces, hits)
            a, b = tree.query(tri, predicate="intersects")
            # Match the original audit's 2.5 m passage clearance and 30 cm height tolerance.
            mask = (top[b] > batch[a][:, [1, 4, 7]].mean(1) - .3) & (base[b] < 2.5)
            a, b = a[mask], b[mask]
            overlap = shp.area(shp.intersection(tri[a], footprints[b]))
            np.add.at(area, (np.maximum(0, batch[a, 9].astype(int) - 3), b), overlap)
        return hits, area

    with multiprocessing.get_context("fork").Pool(3) as pool:
        parts = pool.map(check_part_call, range(3))
    hits = set().union(*(h for h, _ in parts))
    area = sum(a for _, a in parts)
    for key, values in zip(["Car roads", "Paths", "Rail"], area):
        print(key, "buildings over 0.001 square metres:", np.count_nonzero(values > .001))
        for j in np.argsort(-values)[:8]:
            if values[j] > .001:
                print("  ", np.round(footprints[j].centroid.coords[0], 1).tolist(), round(float(values[j]), 3))
    print("Landmark obstructions on car roads:", len(hits))
    # Shelters on Tsereteli Avenue stand on platforms between the bus road and the car lanes.
    islands = json.loads((Path(tmp) / "islands.json").read_text())
    own = {h for h in hits for x, z, a in islands
           if abs((h[0] - x) * np.cos(a) - (h[1] - z) * np.sin(a)) < 18.3 and abs((h[0] - x) * np.sin(a) + (h[1] - z) * np.cos(a)) < 1.7}
    hits -= own
    print("Of these on bus stop platforms in the street, as in reality:", len(own))
    if hits:
        print("Sample (x, z) positions:", sorted({(round(x), round(z)) for x, z in hits})[:20])
    if hits or np.any(area > .001):
        raise SystemExit("Check the street and building geometry.")
