"""Finds drawing faults in the packed streets and writes site/data/roadfixes.js.

Run from the project root with NumPy and Shapely 2, after passages.py. Nothing is moved onto a building.
"""
import collections, json, math, subprocess, tempfile
from pathlib import Path
import numpy as np
import shapely as sh

BEND = [8, 9, 14, 22]       # degrees: smaller bends stay as they are (major, secondary, street, lane)
KEEP = [(-1673, -5946)]      # a post at the metro station stands right beside this bend
RADIUS = [45, 30, 16, 8]    # metres, where the neighbouring points leave room
# Buildings (by centre) that a flared bend would graze: streets that bend beside them stay as they are.
TIGHT = [(1161.6, 4792.9), (-3705.9, -2232.4), (-3056.4, 2912.1), (1191.4, 6334.7), (5902.5, 3248.3), (2482.6, 2507.8), (-8238.7, 2598.4)]

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["node", str(Path(__file__).with_name("roads-dump.mjs")), tmp], check=True)
    data = json.loads((Path(tmp) / "tidy.json").read_text())
roads = data["roads"]
for r in roads:
    r["p"] = np.array(r["c"]).reshape(-1, 3)[:, [0, 2]]
walls = sh.make_valid(np.array([sh.Polygon(w[0], w[1:]) for w in data["walls"]], dtype=object))
tree = sh.STRtree(walls)
fences = sh.STRtree(np.array([sh.LineString(np.array(f).reshape(-1, 2)) for f in data["fences"] if len(f) >= 4], dtype=object))
stats = collections.Counter()
at = collections.defaultdict(list)
for i, r in enumerate(roads):
    if r["k"] < 4:
        for j, p in enumerate(r["p"]):
            at[round(p[0] * 4), round(p[1] * 4)].append((i, j))


centres = sh.centroid(walls)
tight = [walls[int(np.argmin(sh.distance(centres, sh.Point(q))))] for q in TIGHT]


def clear(line, half):
    """No wall under a strip of road, apart from walls the unchanged road already touches."""
    if any(w.distance(line) < half + 2 for w in tight):
        return False
    return not len(tree.query(line.buffer(half + .2, cap_style="flat"), predicate="intersects"))


# --- bends
corners, tests = [], []
for i, r in enumerate(roads):
    k, p, n = r["k"], r["p"], len(r["p"])
    if k > 3 or n < 3:
        continue
    line = sh.LineString(p)
    if any(abs(p - q).sum(1).min() < 90 and w.distance(line) < r["w"] / 2 + 1 for q, w in zip(TIGHT, tight)):
        stats["streets left beside a tight wall"] += 1
        continue
    row = []
    legs = np.hypot(*np.diff(p, axis=0).T)
    for j in range(1, n - 1):
        if legs[j - 1] < .05:
            if len(at[round(p[j][0] * 4), round(p[j][1] * 4)]) <= 2:
                row.append([j, 0])
                stats["repeated points"] += 1
            continue
        if legs[j] < .05:
            continue
        a, b = (p[j] - p[j - 1]) / legs[j - 1], (p[j + 1] - p[j]) / legs[j]
        turn = math.acos(max(-1, min(1, a @ b)))
        if math.degrees(turn) < BEND[k] or any(math.dist(p[j], q) < 15 for q in KEEP):
            continue
        stats["bends"] += 1
        d = min(legs[j - 1] * .47, legs[j] * .47, RADIUS[k] * math.tan(min(turn, 2.6) / 2))
        # A street that joins at this very point must still reach the road.
        if len(at[round(p[j][0] * 4), round(p[j][1] * 4)]) > 1:
            d = min(d, .7 / max(math.sin(turn / 2), .05))
        half = max(r["wv"][j - 1:j + 2]) / 16
        while d > .4:
            u, v = p[j] - a * d, p[j] + b * d
            t = np.linspace(0, 1, 9)[:, None]
            curve = sh.LineString((1 - t) ** 2 * u + 2 * t * (1 - t) * p[j] + t * t * v)
            if clear(curve, half):
                break
            d *= .6
        if d > .4:
            row.append([j, int(d * 10)])
            stats["bends rounded"] += 1
        else:
            stats["bends left beside walls"] += 1
    if row:
        corners.append([i, *row])

# --- sudden changes of width between two pieces of one carriageway
ends = collections.defaultdict(list)
for i, r in enumerate(roads):
    if r["k"] < 4:
        for e in (0, 1):
            p = r["p"][-e]
            ends[round(p[0] * 4), round(p[1] * 4)].append((i, e))
tapers = collections.defaultdict(dict)
# Footpaths that squeeze past the corner of a house: width in eighths of a metre at these points.
tapers[2215].update({6: 12, 7: 7, 8: 7, 9: 7, 10: 10})
tapers[11392].update({25: 4, 26: 4})


def taper(i, start, step, w):
    r = roads[i]
    dist, j = 0., start
    while 0 <= j < len(r["wv"]):
        most = int(w + dist * 8 / 5)  # one metre of width in five metres of road
        if most >= r["wv"][j]:
            break
        tapers[i][j] = min(most, tapers[i].get(j, 255))
        q = j + step
        if 0 <= q < len(r["wv"]):
            dist += math.dist(r["p"][j], r["p"][q])
        j = q


for key, group in ends.items():
    if len(group) != 2 or len(at[key]) != 2 or group[0][0] == group[1][0]:
        continue
    (a, ea), (b, eb) = group
    A, B = roads[a], roads[b]
    wa, wb = A["wv"][-ea], B["wv"][-eb]
    if A["k"] > 2 or B["k"] > 2 or abs(wa - wb) < 8 or A["one"] != B["one"]:
        continue
    i, e, w = (a, ea, wb) if wa > wb else (b, eb, wa)
    taper(i, len(roads[i]["wv"]) - 1 if e else 0, -1 if e else 1, w)
    stats["widths tapered at joins"] += 1
for i, r in enumerate(roads):
    if r["k"] < 3 and "passage" not in r:
        for j in range(1, len(r["wv"])):
            step = math.dist(r["p"][j - 1], r["p"][j])
            if abs(r["wv"][j] - r["wv"][j - 1]) > 8 * max(1., step / 4):
                lo, hi = (j - 1, j) if r["wv"][j - 1] < r["wv"][j] else (j, j - 1)
                taper(i, hi, 1 if hi > lo else -1, r["wv"][lo] + step * 8 / 5)
                stats["widths tapered inside a street"] += 1

# --- ends that stop short of a street with nothing in between
lines = np.array([sh.LineString(r["p"]) if r["k"] < 4 and len(r["p"]) > 1 else sh.Point(-9e4, -9e4) for r in roads], dtype=object)
index = sh.STRtree(lines)
joins = []
for i, r in enumerate(roads):
    if r["k"] > 3 or len(r["p"]) < 2:
        continue
    for e in (0, 1):
        p, q = (r["p"][-1], r["p"][-2]) if e else (r["p"][0], r["p"][1])
        if r["t"][e] or r["br"][-e] or len(at[round(p[0] * 4), round(p[1] * 4)]) > 1:
            continue
        P = sh.Point(p)
        near = [(lines[j].distance(P), int(j)) for j in index.query(P, predicate="dwithin", distance=6) if j != i]
        if not near:
            continue
        gap, j = min(near)
        if gap < .05:
            continue
        o = roads[j]
        x = lines[j].interpolate(lines[j].project(P))
        x = np.array([x.x, x.y])
        n = int(np.argmin(np.hypot(*(o["p"] - x).T)))
        forward = (p - q) @ (x - p) / (math.dist(p, q) or 1) / gap
        if gap <= r["wv"][-e] / 16 * .5:
            stats["ends within the other street, already hidden"] += 1
        elif o["br"][n] or abs(o["c"][n * 3 + 1] - r["c"][-2 if e else 1]) > 1.5:
            stats["gaps left: different level"] += 1
        elif forward < .3:
            stats["gaps left: street runs alongside"] += 1
        elif not clear(sh.LineString([p, x]), r["wv"][-e] / 16) or len(fences.query(sh.LineString([p, x]), predicate="intersects")):
            stats["gaps left: wall between"] += 1
        else:
            joins.append([i * 2 + e, round(float(x[0]), 2), round(float(x[1]), 2)])
            stats["gaps joined"] += 1

compact = lambda v: json.dumps(v, separators=(",", ":"))
Path("site/data/roadfixes.js").write_text(
    "// Generated by source/roads-tidy.py. Points are counted after passages.js has been applied.\n"
    "// Rounded bends: [road, [point, decimetres cut from each side, 0 to drop a repeated point]...].\n"
    f"export const corners={compact(corners)};\n"
    "// Gradual widths: [road, [point, width*8]...].\n"
    f"export const tapers={compact([[i, *sorted(map(list, v.items()))] for i, v in tapers.items()])};\n"
    "// Road ends carried on to the street they stopped short of: [road*2+end, x, z].\n"
    f"export const joins={compact(joins)};\n")
print(json.dumps(stats, indent=1))
