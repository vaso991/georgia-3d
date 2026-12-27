"""Openings where streets run through buildings. Run from the project root with NumPy and Shapely 2.

The packed road network leaves out every piece that the map marks as a tunnel. Most of those are gateways
and archways through a building. This pairs the loose ends, rejoins the road and cuts the building over it.
Writes site/data/passages.js.
"""
import collections, json, math, subprocess, tempfile
from pathlib import Path
import numpy as np
import shapely as sh

# Measured from street photographs, by the position of one loose end: arch (0 flat, 1 round, 2 shallow),
# half width, height, and extra side openings as (sideways offset, half width, height).
SEEN = {
    (-3510, -1744): (1, 3.4, 5.7, [(-6.2, 1.3, 3.8), (6.2, 1.3, 3.8)]),  # Mirtskhulava Street at Tsereteli Avenue
    (-1177, 3667): (1, 4.6, 7.2, []),                                    # Gogcha Street
    (-3140, 2245): (0, 2.8, 4.7, []),                                    # Sophiko Chiaureli Street
    (-1300, 3674): (0, 2.6, 4.7, []),                                    # Niko Sulkhanishvili Street
}
NARROW = {(-2139, 2364): 1.7}  # the lane beside the Marjanishvili Theatre
HEIGHT = [4.9, 4.9, 4.7, 3.7, 3.0]
SIDE = [.6, .6, .55, .5, .45]          # wall clearance beside the road
REACH, LONGEST, DEAD_END = 90, 40, 5.  # metres

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["node", str(Path(__file__).with_name("passages-dump.mjs")), tmp], check=True)
    roads, buildings, ground = (json.loads((Path(tmp) / f).read_text()) for f in ("roads.json", "buildings.json", "ground.json"))

shapes = np.array([sh.make_valid(sh.Polygon(np.add(np.array(b["rings"][0]) / 10, b["o"]),
                                            [np.add(np.array(r) / 10, b["o"]) for r in b["rings"][1:]])) for b in buildings], dtype=object)
tree = sh.STRtree(shapes)
solid = [not b["hidden"] and b["mh"] < 2.5 for b in buildings]
lines = np.array([sh.LineString(r["xz"]) for r in roads], dtype=object)
road_tree = sh.STRtree(lines)

ends = []
for i, r in enumerate(roads):
    for e, on in enumerate((r["t0"], r["t1"])):
        if not on or r["k"] > 4:
            continue
        c = np.array(r["xz"][::-1] if e else r["xz"])
        n = next((j for j in range(1, len(c)) if math.dist(c[0], c[j]) >= 1.5), len(c) - 1)
        d = (c[0] - c[n]) / (math.dist(c[0], c[n]) or 1)
        ends.append(dict(id=i * 2 + e, k=r["k"], w=r["wv"][-1 if e else 0] / 8, full=r["w"], p=c[0], d=d))
pts = sh.points([m["p"] for m in ends])
near = sh.STRtree(pts)


def through(line):
    return [int(j) for j in tree.query(line, predicate="intersects") if solid[j] and shapes[j].intersection(line).length > .5]


# --- opposite ends of the same tunnel
found = []
for a, m in enumerate(ends):
    for b in near.query(pts[a], predicate="dwithin", distance=REACH):
        if b <= a or m["id"] // 2 == ends[b]["id"] // 2 and math.dist(m["p"], ends[b]["p"]) < 3:
            continue
        v = ends[b]["p"] - m["p"]
        l = np.hypot(*v)
        if l < .4:
            continue
        fa, fb = v @ m["d"] / l, -(v @ ends[b]["d"]) / l
        if min(fa, fb) > .6:
            found.append((l * (1 + 3 * (2 - fa - fb)) + (8 if m["k"] != ends[b]["k"] else 0), a, int(b), l))
used, links, stats = set(), [], collections.Counter()
for _, a, b, l in sorted(found):
    if a in used or b in used:
        continue
    used |= {a, b}
    A, B = ends[a], ends[b]
    line = sh.LineString([A["p"], B["p"]])
    over = through(line)
    above = [roads[j]["k"] for j in road_tree.query(line, predicate="crosses")]
    if any(buildings[int(j)]["hidden"] for j in tree.query(line, predicate="intersects")):
        stats["left: under a modelled landmark"] += 1
    elif l > LONGEST or any(k != 4 for k in above):
        stats["left: real tunnel or underpass"] += 1
    else:
        links.append(dict(a=A, to=B["id"], q=B["p"], k=min(A["k"], B["k"]), w=max(A["w"], B["w"]), full=min(A["full"], B["full"]), over=over))
        stats["passages" if over else "gaps with nothing above"] += 1

# --- branches that meet a passage or each other inside a building, and entrances to garages
rest = [m for i, m in enumerate(ends) if i not in used and through(sh.LineString([m["p"], m["p"] + m["d"] * 5]))]


def meet(p, d, q, v):
    """Distance along p+d to the crossing with q+v, and the position along v."""
    c = d[0] * v[1] - d[1] * v[0]
    if abs(c) < .2:
        return None
    r = q - p
    return (r[0] * v[1] - r[1] * v[0]) / c, (r[0] * d[1] - r[1] * d[0]) / c


done = set()
main = [(l["a"]["p"], np.array(l["q"])) for l in links if l["over"]]
for i, m in enumerate(rest):
    if i in done:
        continue
    best = None
    for p, q in main:
        hit = meet(m["p"], m["d"], p, q - p)
        if hit and 0 < hit[0] < 30 and 0 <= hit[1] <= 1 and (not best or hit[0] < best[0]):
            best = (hit[0], None)
    for j, o in enumerate(rest):
        if j > i and j not in done:
            hit = meet(m["p"], m["d"], o["p"], o["d"])
            if hit and 0 < hit[0] < 30 and 0 < hit[1] < 30 and (not best or hit[0] < best[0]):
                best = (hit[0], j)
    if best:
        t = m["p"] + m["d"] * best[0]
        for o, n in ((m, i),) + (((rest[best[1]], best[1]),) if best[1] is not None else ()):
            line = sh.LineString([o["p"], t])
            links.append(dict(a=o, to=None, q=t, k=o["k"], w=o["w"], full=o["full"], over=through(line)))
            done.add(n)
            stats["branches"] += 1
    else:
        # The road goes on below ground: a dark entrance in the wall.
        line = sh.LineString([m["p"], m["p"] + m["d"] * 12])
        wall = min((shapes[j].intersection(line).distance(sh.Point(m["p"])) for j in through(line)), default=None)
        t = m["p"] + m["d"] * (wall + DEAD_END)
        links.append(dict(a=m, to=None, q=t, k=m["k"], w=m["w"], full=m["full"], over=through(sh.LineString([m["p"], t])), dead=1))
        done.add(i)
        stats["entrances"] += 1


def height(x, z):
    return ground.get(f"{round(x / 2)},{round(z / 2)}", -1e9)


def mend(j, strip, half):
    """Fill the notch that an earlier build cut into the wall, full height, where the loose road end touched it."""
    around = strip.buffer(1.2, join_style="mitre")
    r = half + .6
    local = shapes[j].intersection(strip.buffer(r * 3))
    fill = local.buffer(r, join_style="mitre").buffer(-r, join_style="mitre").difference(shapes[j]).intersection(around)
    fill = fill.difference(sh.unary_union([shapes[int(k)] for k in tree.query(fill) if k != j]) if not fill.is_empty else fill)
    if not fill.is_empty:  # never build over another street
        streets = [lines[int(i)].buffer(max(roads[int(i)]["wv"]) / 16 + .35, join_style="mitre", mitre_limit=2) for i in road_tree.query(fill, predicate="dwithin", distance=8) if roads[int(i)]["k"] < 6]
        fill = fill.difference(sh.unary_union(streets).difference(strip))
        fill = sh.unary_union([x for x in getattr(fill, "geoms", [fill]) if x.area > .1])
    if fill.area > .15:
        whole = shapes[j].union(fill.buffer(.05, join_style="mitre")).buffer(.05, join_style="mitre").buffer(-.05, join_style="mitre")
        if whole.geom_type == "Polygon":
            shapes[j] = whole.simplify(.08)
            mended.add(j)


# --- the opening each road needs
mended, jobs = set(), []
cuts = collections.defaultdict(list)
for l in links:
    p, q, k = np.array(l["a"]["p"]), np.array(l["q"]), l["k"]
    v = q - p
    n = np.hypot(*v)
    v = v / n
    s = np.array([-v[1], v[0]])
    seen = next((o for at, o in SEEN.items() if min(math.dist(at, p), math.dist(at, q)) < 2), None)
    l["w"] = next((w for at, w in NARROW.items() if min(math.dist(at, p), math.dist(at, q)) < 2), l["w"])
    if k < 3:
        l["w"] = max(l["w"], min(l["full"], 6.)) if not seen else min(l["full"], 2 * seen[1] - .8)
    arch, half, tall, sides = seen or (None, l["w"] / 2 + SIDE[k], HEIGHT[k], [])
    if not l["over"]:
        continue
    floor = max(height(*(p + v * t)) for t in np.linspace(0, n, max(2, int(n / 2) + 1)))
    past = l["w"] / 2 + .15 if l["to"] is None else 3.
    road = sh.LineString([p, q]).buffer(l["w"] / 2 + .05)
    hit = [int(j) for j in tree.query(road, predicate="intersects") if solid[j] and shapes[j].intersection(road).area > .001]
    for off, hw, top in [(0, half, tall), *sides]:
        a, b = p + s * off - v * 3, q + s * off + v * past
        strip = sh.LineString([a, b]).buffer(hw, cap_style="flat")
        jobs.append((road, strip, (a + b) / 2, math.atan2(v[1], v[0]), hw, floor + top, arch))
        for j in hit:
            mend(j, strip, hw)
# Every wall is whole again before the first opening is cut.
tree = sh.STRtree(shapes)
for road, strip, *rest_ in jobs:
    for j in map(int, tree.query(road, predicate="intersects")):
        if solid[j] and shapes[j].intersection(road).area > .001 and (piece := shapes[j].intersection(strip)).area > .001:
            cuts[j].append((piece, *rest_, strip))

polys = lambda g: [x for x in getattr(g, "geoms", [g]) if x.geom_type == "Polygon" and not x.is_empty]


def lanes(shape):
    """Every street surface that touches this building, with a few centimetres to spare."""
    found = [sh.Point(-9e4, -9e4)]
    for i in road_tree.query(shape, predicate="dwithin", distance=6):
        r = roads[int(i)]
        for n in range(len(r["xz"]) - 1) if r["k"] < 6 else ():
            line = sh.LineString(r["xz"][n:n + 2])
            if not (r["br"][n] or r["br"][n + 1]) and line.distance(shape) < 6:
                found.append(line.buffer(max(r["wv"][n:n + 2]) / 16 * 1.04 + .1, cap_style="square" if r["k"] < 4 else "flat"))
    return sh.unary_union(found)


data, left = collections.defaultdict(dict), {}
for j, list_ in cuts.items():
    b = buildings[j]
    o = np.array(b["o"])
    edge = shapes[j].boundary

    def ring(coords, shift):
        """Corners in decimetres, each with 1 when the wall that follows is part of the building's own outline."""
        c = np.round((np.array(coords)[:-1] - o) * 10).astype(int)
        c = c[np.any(c != np.roll(c, 1, 0), 1)]
        w = c / 10 + o
        if len(c) < 3:
            return None
        mid = (w + np.roll(w, -1, 0)) / 2
        return [int(v) for p, m in zip(c, mid) for v in (*p, int(edge.distance(sh.Point(m)) < .12))]

    rest_ = shapes[j].difference(sh.unary_union([c[6] for c in list_]))
    keep = [x for x in polys(sh.make_valid(rest_.difference(lanes(shapes[j])))) if x.area > .3]
    left[j] = keep
    low = [r for x in map(sh.geometry.polygon.orient, keep) for part in (x.exterior, *x.interiors) if (r := ring(part.coords, 0))]
    span = []
    central = math.hypot(shapes[j].centroid.x + 1700, shapes[j].centroid.y - 3200) < 2300
    for piece, mid, angle, hw, top, arch, _ in list_:
        shape = arch if arch is not None else 2 if central and b["h"] < 14 else 0
        for x in polys(piece):
            if x.area > .02 and (r := ring(sh.geometry.polygon.orient(x).exterior.coords, 0)):
                m = np.round((mid - o) * 10).astype(int)
                span.append([int(m[0]), int(m[1]), round(angle * 1000), round(hw * 10), round(top * 10), shape, r])
    if span:
        data[b["key"]][b["q"]] = [low, span]
        if j in mended:
            data[b["key"]][b["q"]].append([[v for i, v in enumerate(ring(p.coords, 0)) if i % 3 < 2]
                                           for p in (shapes[j].exterior, *shapes[j].interiors)])

# --- streets were narrowed beside the solid building; give them their width back up to the opening
now = [x for j, keep in left.items() for x in keep] + [x for j, x in enumerate(shapes) if solid[j] and j not in left]
now_tree = sh.STRtree(now)
wider = {}
for l in links:
    if l["k"] > 2:
        continue
    for id_ in (l["a"]["id"], l["to"]):
        if id_ is None:
            continue
        r = roads[id_ // 2]
        c, m = np.array(r["xz"]), len(r["xz"])
        at = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
        far = at[-1] - at if id_ % 2 else at
        for i in np.where(far < 45)[0]:
            around = sh.LineString(c[max(0, i - 1):i + 2])
            js = now_tree.query(around, predicate="dwithin", distance=r["w"] / 2 + .4)
            room = min([r["w"] / 2] + [now[k].distance(around) - .3 for k in js])
            limit = l["w"] / 2 + far[i] * .09
            v = int(min(room, limit) * 16)
            if v > r["wv"][i]:
                wider.setdefault(id_ // 2, {})[int(i)] = v

compact = lambda v: json.dumps(v, separators=(",", ":"))
rows = [[l["a"]["id"], l["to"] if l["to"] is not None else -1, round(l["w"] * 8), l["k"]] +
        ([round(float(v), 2) for v in l["q"]] if l["to"] is None else []) for l in links]
Path("site/data/passages.js").write_text(
    "// Generated by source/passages.py. OpenStreetMap contributors (ODbL).\n"
    "// Buildings by packed chunk and index: [walls beside the opening, openings [x,z,angle,half width,top,arch,outline]].\n"
    "// A third entry is the mended outline of a building that had been notched for the road.\n"
    "// Corners are x,z,1 when the next wall is the building's own outline. Lengths in decimetres, angles in thousandths.\n"
    f"export const passages={compact(data)};\n"
    "// Rejoined road ends: [road*2+end, other road*2+end or -1, width*8, kind, x, z when it stops inside].\n"
    f"export const passageLinks={compact(rows)};\n"
    "// Restored street widths: [road, [point, width*8]...].\n"
    f"export const passageWidths={compact([[i, *map(list, v.items())] for i, v in wider.items()])};\n")
print(dict(stats), "buildings cut", sum(map(len, data.values())), "openings", sum(len(v[1]) for d in data.values() for v in d.values()), "mended", len(mended))
