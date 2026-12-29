"""Widens streets with a bus lane to their real number of lanes and writes site/data/buswidths.js.

    python source/buswidths.py ways.json        (NumPy and Shapely 2; ways.json comes from ways-extract.py)

Run after passages.py and before roads-tidy.py. A street only grows where it stays clear of buildings, models,
walls, parked cars and the other carriageway; bridges, tunnels and Heroes' Square keep their width.
Service roads of one lane that were drawn 10 metres wide or more get their real width. Those between the two
carriageways of Tsereteli Avenue are the bus roads at its stops, and the platforms beside them are left free.
"""
import collections, json, math, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import shapely as sh

LANE, SPARE = 3.2, 1.25          # metres a lane and beside the lanes, matching the lane rule in site/app.js
STEP = .25
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["node", str(Path(__file__).with_name("transit-dump.mjs")), tmp, "narrow"], check=True)
    D = json.loads(Path(tmp, "transit.json").read_text())
    low = np.fromfile(Path(tmp, "low.bin"), "=f4").reshape(-1, 3, 2).astype(float)
R = D["roads"]
for r in R:
    r["p"] = np.array(r["c"]).reshape(-1, 3)[:, [0, 2]]
    r["wv"] = np.array(r["wv"]) / 8
lanes = [l for l in json.loads(Path("research/transit/buslanes.json").read_text())["lanes"]]
ids = {i for l in lanes for i in l["osm_ways"]}
ways = json.loads(Path(sys.argv[1]).read_text())
tags = {w[0]: w for w in ways if w[0] in ids}

# ---- segments of all car streets, and the mapped lanes beside each one that carries a bus lane
A, B, own = [], [], []
for i, r in enumerate(R):
    if r["k"] < 4:
        for j in range(len(r["p"]) - 1):
            if math.dist(r["p"][j], r["p"][j + 1]) > .3:
                A.append(r["p"][j]), B.append(r["p"][j + 1]), own.append((i, j))
A, B, own = np.array(A), np.array(B), np.array(own)
U = (B - A) / np.hypot(*(B - A).T)[:, None]
lines = sh.linestrings(np.stack([A, B], 1))
tree = sh.STRtree(lines)
want = collections.defaultdict(list)
for w in tags.values():
    n = int(str(w[1].get("lanes", "0")).split(";")[0] or 0)
    p = np.array(w[2])
    for a, b in zip(p[:-1], p[1:]):
        l = math.dist(a, b)
        if l < .3:
            continue
        u, seg = (b - a) / l, sh.LineString([a, b])
        for s in tree.query(seg.buffer(4)):
            i, j = own[s]
            if abs(U[s] @ u) < .93 or R[i]["k"] == 3 or R[i]["own"]:
                continue
            mid = (A[s] + B[s]) / 2
            for q in (A[s], mid, B[s]):
                if seg.distance(sh.Point(q)) < 3.5:
                    want[i, j].append(n)
target = {}
for (i, j), n in want.items():
    n = max(n)
    if n < 2:
        n = 2
    for q in (j, j + 1):
        ends = [math.dist(R[i]["p"][q], R[i]["p"][-e]) for e in (0, 1) if R[i]["t"][e]]
        if not R[i]["br"][q] and min(ends, default=99) > 30:
            target[i, q] = max(target.get((i, q), 0), n * LANE + SPARE)
print(len(target), "points on streets with bus lanes")

# ---- one-lane service roads drawn far too wide, and the bus roads among them
BUSWAY, PLATFORM = 3.5, 2.4
original = [r["wv"].copy() for r in R]
service = [w for w in ways if w[1].get("highway") == "service" and w[1].get("oneway") == "yes" and "tunnel" not in w[1]
           and w[1].get("junction") != "roundabout" and w[1].get("lanes", "1") == "1"]
roads2 = [w for w in ways if w[1].get("highway") in ("primary", "secondary", "tertiary") and w[1].get("lanes", "").isdigit()]
stree, rtree = (sh.STRtree([sh.LineString(w[2]) if len(w[2]) > 1 else sh.Point(w[2][0]) for w in l]) for l in (service, roads2))
busways, slim = [], 0
for i, r in enumerate(R):
    if r["k"] != 3 or not r["one"] or r["wv"].max() < 10 or r["own"] or max(r["br"]):
        continue
    mid = sh.Point(r["p"][len(r["p"]) // 2])
    if stree.geometries[stree.nearest(mid)].distance(mid) > 1:
        continue
    sides, line = {}, sh.LineString(r["p"])
    for s in tree.query(mid.buffer(16)):
        o, q = own[s]
        u = r["p"][-1] - r["p"][0]
        u = u / np.hypot(*u)
        off = ((A[s] + B[s]) / 2 - [mid.x, mid.y]) @ np.array([-u[1], u[0]])
        if R[o]["k"] == 1 and abs(U[s] @ u) > .95 and 4 < abs(off) < 12:
            sides[off > 0] = U[s] @ u > 0
    bus = sides == {True: True, False: False}
    r["wv"][:] = BUSWAY if bus else 5.5
    slim += 1
    if not bus:
        continue
    busways.append(i)
    for o, q in {(int(own[s][0]), int(own[s][1]) + e) for s in tree.query(line.buffer(14)) for e in (0, 1)}:
        if R[o]["k"] != 1:
            continue
        x = R[o]["p"][q]
        along = line.project(sh.Point(x))
        if not 14 < along < line.length - 14:
            continue
        v = np.array(line.interpolate(along + 1).coords[0]) - np.array(line.interpolate(along - 1).coords[0])
        right = (x - np.array(line.interpolate(along).coords[0])) @ np.array([-v[1], v[0]]) > 0
        lanes2 = int(roads2[rtree.nearest(sh.Point(x))][1]["lanes"])
        room = 2 * (line.distance(sh.Point(x)) - BUSWAY / 2 - (PLATFORM if right else .4))
        width = min(room, lanes2 * LANE + SPARE)
        target[o, q] = width
        R[o]["wv"][q] = min(R[o]["wv"][q], width)
# From Varaziskhevi to Chavchavadze Avenue four lanes turn right.
turn = [i for i, r in enumerate(R) if r["one"] and r["k"] == 1 and math.dist(r["p"][0], (-3360.4, 2285.2)) < 1.5 and math.dist(r["p"][-1], (-3375.2, 2310.6)) < 3]
assert len(turn) == 1
R[turn[0]]["wv"][:] = np.linspace(13.6, 12, len(R[turn[0]]["wv"]))
print(slim, "one-lane service roads made narrower,", len(busways), "of them bus roads in Tsereteli Avenue")

# ---- what a street may not touch, near these streets only
corridor = sh.STRtree(lines[[s for s, (i, j) in enumerate(own) if (i, j) in target or (i, j + 1) in target]])


def near(shapes, far=16):
    return shapes[np.unique(corridor.query(shapes, predicate="dwithin", distance=far)[0])]


points = lambda rows: near(sh.points(np.array([c[:2] for c in rows], dtype=float)))
solid = np.concatenate([
    sh.buffer(near(sh.make_valid(np.array([sh.Polygon(w[0], w[1:]) for w in D["walls"]], dtype=object))), 1.1),
    sh.buffer(near(sh.convex_hull(sh.multipoints(low))), .7, quad_segs=2),
    sh.buffer(near(np.array([sh.LineString(w) for w in D["river"]], dtype=object)), 1.2),
    sh.buffer(near(np.array([sh.LineString(np.array(f).reshape(-1, 2)) for f in D["fences"] if len(f) >= 4], dtype=object)), .4),
    sh.buffer(points(D["cars"]), 1.4), sh.buffer(points(D["cuts"]), 5)])
print(len(solid), "things to stay clear of", flush=True)
walls = sh.STRtree(solid)
W = [r["wv"].copy() for r in R]
start = [w.copy() for w in W]
mine = sorted({(i, j + d) for i, j in target for d in (-1, 0) if 0 <= j + d < len(R[i]["p"]) - 1})
number = {(int(i), int(j)): s for s, (i, j) in enumerate(own)}


def strip(i, j):
    """Outline of one piece of street at its present width."""
    a, b = R[i]["p"][j], R[i]["p"][j + 1]
    u = (b - a) / (math.dist(a, b) or 1)
    n = np.array([-u[1], u[0]])
    return sh.Polygon([a + n * W[i][j] / 2, b + n * W[i][j + 1] / 2, b - n * W[i][j + 1] / 2, a - n * W[i][j] / 2])


# Other carriageways that run beside a piece: distance between the middles, and where along each.
beside = {}
for i, j in mine:
    s = number.get((i, j))
    if s is None:
        continue
    L = []
    for t in tree.query(lines[s].buffer(26)):
        o, q = own[t]
        if o == i and abs(q - j) < 3 or abs(U[s] @ U[t]) < .9:
            continue
        for f in (0, .25, .5, .75, 1):
            x = A[s] + (B[s] - A[s]) * f
            g = (x - A[t]) @ U[t] / math.dist(A[t], B[t])
            if 0 <= g <= 1:
                L.append((f, int(o), int(q), g, abs((x - A[t]) @ [-U[t][1], U[t][0]])))
    beside[i, j] = L


def free(i, j, before):
    # Walls the street already comes near to only stop it from coming nearer.
    now = strip(i, j)
    hit = walls.query(now, predicate="intersects")
    if len(hit) and any(not before.intersects(solid[h]) for h in hit):
        return False
    for f, o, q, g, d in beside.get((i, j), []):
        a = W[i][j] * (1 - f) + W[i][j + 1] * f + W[o][q] * (1 - g) + W[o][q + 1] * g
        if a / 2 + .9 > d:
            return False
    return True


first = {m: strip(*m) for m in mine}
blocked = {m for m in mine if len(walls.query(first[m], predicate="intersects"))}
done = {k for k in target if (k in blocked or (k[0], k[1] - 1) in blocked)}
print(len(done), "of them already beside a wall")
for k in range(80):
    grown = 0
    for i, j in target:
        if (i, j) in done:
            continue
        if W[i][j] + STEP > target[i, j]:
            done.add((i, j))
            continue
        W[i][j] += STEP
        if all(free(i, q, first[i, q]) for q in (j - 1, j) if (i, q) in first):
            grown += 1
        else:
            W[i][j] -= STEP
            done.add((i, j))
    if not grown:
        break

# ---- gentle changes of width: a metre in six along the street
for i in {i for i, _ in target}:
    r, w = R[i], W[i]
    d = np.hypot(*np.diff(r["p"], axis=0).T)
    for order in (range(1, len(w)), range(len(w) - 2, -1, -1)):
        for j in order:
            q = j - 1 if order.step > 0 else j + 1
            w[j] = max(start[i][j], min(w[j], w[q] + max(d[min(j, q)] / 6, .0)))
out, length = [], collections.Counter()
for i in range(len(R)):
    row = [[j, int(round(w * 8))] for j, (w, o) in enumerate(zip(W[i], original[i])) if abs(w - o) > .1]
    if row:
        out.append([int(i), *row])
lane = lambda w: max(1, int((w - 1.4) / 3.2 + .35))
for i, j in mine:
    goal = lane(max(target.get((i, j), 0), target.get((i, j + 1), 0)))
    had, has = lane(min(start[i][j:j + 2])), lane(min(W[i][j:j + 2]))
    length["already wide enough" if had >= goal else "now wide enough" if has >= goal else "wider, but still short of lanes" if has > had else "left narrow"] += math.dist(R[i]["p"][j], R[i]["p"][j + 1]) / 1000
print({k: round(v, 1) for k, v in length.items()}, "km")
Path("site/data/buswidths.js").write_text(
    "// Generated by source/buswidths.py: [road, [point, width*8]...]. Points are counted after passages.js has been applied.\n"
    f"export const busWidths={json.dumps(out, separators=(',', ':'))};\n"
    "// Roads that are only for buses, with a platform on their right.\n"
    f"export const busWays={json.dumps(busways)};\n")
