"""Lays the collected bus lanes and bus stops onto the drawn streets and writes site/data/transit.js.

Run from the project root with NumPy and Shapely 2, last of all street scripts. Reads research/transit.
Lanes: painted lines follow our own kerbs and stop at junctions and crossings. Stops: each stands beside the
right-hand kerb for its bus, at the nearest spot clear of buildings, paths, streets, trees and models.
"""
import collections, json, math, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import shapely as sh
import shapely.ops

with tempfile.TemporaryDirectory() as tmp:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tmp)
    if not (folder / "transit.json").exists():  # a folder given by hand keeps the dump for another run
        subprocess.run(["node", str(Path(__file__).with_name("transit-dump.mjs")), str(folder)], check=True)
    D = json.loads((folder / "transit.json").read_text())
    low = np.fromfile(folder / "low.bin", "=f4").reshape(-1, 3, 2).astype(float)
R = D["roads"]
for r in R:
    c = np.array(r["c"]).reshape(-1, 3)
    r["p"], r["y"], r["wv"] = c[:, [0, 2]], c[:, 1], np.array(r["wv"]) / 8
    r["s"] = np.r_[0, np.cumsum(np.hypot(*np.diff(r["p"], axis=0).T))]
kerb = lambda w: .35 if w < 5 else .5 if w < 8 else .6
count = lambda w: max(1, int((w - 1.4) / 3.2 + .35))
stats = collections.Counter()
busways = json.loads(re.search(r"busWays=(.*);", Path("site/data/buswidths.js").read_text())[1])


def at(r, s):
    """Middle, direction and width of a street s metres along."""
    s = min(max(s, 0), r["s"][-1])
    j = min(max(int(np.searchsorted(r["s"], s, "right")) - 1, 0), len(r["s"]) - 2)
    while j and r["s"][j + 1] - r["s"][j] < .01:
        j -= 1
    l = r["s"][j + 1] - r["s"][j] or 1
    f = (s - r["s"][j]) / l
    u = (r["p"][j + 1] - r["p"][j]) / l
    return r["p"][j] + u * l * f, u, r["wv"][j] * (1 - f) + r["wv"][j + 1] * f, j


def outline(r, grow=0):
    """Surface of a street, with flat ends."""
    p = r["p"]
    d = np.gradient(p, axis=0) if len(p) > 2 else np.repeat(p[1:] - p[:1], 2, 0)
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    n = np.c_[-d[:, 1], d[:, 0]] * (r["wv"] / 2 + grow)[:, None]
    q = [np.stack([p[:-1] + n[:-1], p[1:] + n[1:], p[1:] - n[1:], p[:-1] - n[:-1]], 1)]
    return sh.polygons(np.concatenate(q))


pieces, owner, first = [], [], []
for i, r in enumerate(R):
    if r["k"] < 5 and len(r["p"]) > 1:
        q = outline(r)
        pieces.append(q), owner.append(np.full(len(q), i)), first.append(np.arange(len(q)))
pieces, owner, first = sh.make_valid(np.concatenate(pieces)), np.concatenate(owner), np.concatenate(first)
surface = sh.STRtree(pieces)
klass = np.array([r["k"] for r in R])
drawn = sh.STRtree(sh.polygons(np.fromfile(folder / "drawn.bin", "=f4").reshape(-1, 3, 2).astype(float)))
S1 = np.array([[*R[i]["p"][j], *R[i]["p"][j + 1]] for i, j in zip(owner, first)])
lines = sh.STRtree(sh.linestrings(S1.reshape(-1, 2, 2)))
zebra = []
for x, z, a, w in D["cross"]:
    t, h = np.array([math.cos(a), math.sin(a)]), max(1.6, w / 2 - .7)
    n = np.array([-t[1], t[0]])
    o = np.array([x, z])
    zebra.append(sh.Polygon([o + t * l + n * u for l, u in ((-2.4, -h), (2.4, -h), (2.4, h), (-2.4, h))]))
zebra = np.array(zebra, dtype=object)
crossings = sh.STRtree(zebra)

# ---- which piece of which street carries each bus lane
L = json.loads(Path("research/transit/buslanes.json").read_text())["lanes"]
runs = []  # [road, from, to, direction of travel, lane]
for lane in L:
    if lane["status"] != "in_use":
        continue
    path = sh.LineString(lane["path"])
    n = max(1, int(path.length / 3))
    hits = []
    for a in range(n + 1):
        s = path.length * a / n
        P, A, B = (path.interpolate(min(max(v, 0), path.length)) for v in (s, s - 2, s + 2))
        u = np.array([B.x - A.x, B.y - A.y])
        u /= np.hypot(*u) or 1
        best = None
        for t in lines.query(P.buffer(18)):
            i, j = owner[t], first[t]
            v = S1[t, 2:] - S1[t, :2]
            l = np.hypot(*v)
            if klass[i] > 3 or l < .05 or abs(u @ v / l) < .8:
                continue
            d = lines.geometries[t].distance(P) - R[i]["wv"][j] / 2
            wrong = R[i]["one"] and (u @ v > 0) != (lane["type"] == "with_flow")
            score = max(d, 0) + (3 if klass[i] == 3 else 0) + 4 * wrong - (.6 if hits and hits[-1] and hits[-1][0] == i else 0)
            if d < 3 and (best is None or score < best[0]):
                f = min(1, max(0, (np.array([P.x, P.y]) - S1[t, :2]) @ v / l / l))
                best = score, i, R[i]["s"][j] + f * (R[i]["s"][j + 1] - R[i]["s"][j]), 1 if u @ v > 0 else -1
        hits.append(best and best[1:])
        stats["bus lane, m"] += path.length / n
        stats["no street found, m"] += 0 if best else path.length / n
    group = []
    for h in hits + [None]:
        if group and (h is None or h[0] != group[-1][0] or h[2] != group[-1][2]):
            s = [g[1] for g in group]
            if max(s) - min(s) > 5:
                # A lane goes on to the end of its street piece.
                a, b, end = min(s), max(s), R[group[0][0]]["s"][-1]
                runs.append([int(group[0][0]), 0 if a < 6 else a, end if b > end - 6 else b, group[0][2], lane])
            group = []
        if h:
            group.append(h)

both = collections.defaultdict(set)
for i, a, b, d, lane in runs:
    both[i].add(d)

# ---- painted lines
paint, white, words, keep, starts, seen = [], [], [], [], [], set()
# Varaziskhevi Street, from satellite images, Street View and a local description: parking, two lanes, two bus lanes, two lanes, parking.
MIDDLE_PAIR = {"varaziskhevi-street-1": 2.9}  # width of a lane
for i, a, b, d, lane in runs:
    r, position, contra = R[i], lane["position"], lane["type"] == "contraflow"
    if (i, d, round(a / 20), round(b / 20)) in seen:
        continue
    seen.add((i, d, round(a / 20), round(b / 20)))
    s = np.unique(np.r_[a, r["s"][(r["s"] > a) & (r["s"] < b)], np.arange(a, b, 10), b])
    s = s[np.r_[True, np.diff(s) > .2]]
    rows = [at(r, v) for v in s]
    P, U, W = np.array([q[0] for q in rows]), np.array([q[1] for q in rows]), np.array([q[2] for q in rows])
    # Direction across the street, evened out at bends as the surface is.
    before, after = np.array([at(r, v - .5)[1] for v in s]), np.array([at(r, v + .5)[1] for v in s])
    m = before + after
    m /= np.maximum(np.hypot(*m.T), 1e-6)[:, None]
    mitre = 1 / np.maximum((m * after).sum(1), .6)
    N = np.c_[-m[:, 1], m[:, 0]] * mitre[:, None]
    kb = np.array([kerb(w) for w in W])
    number = np.array([count(w) for w in W])
    lw = np.convolve(np.pad((W - 2 * kb) / number, 2, "edge"), [.2] * 5, "valid")
    wide = lane["bus_lanes"]
    others = number - wide - (len(both[i]) > 1)
    ok = others >= (1 if r["one"] else 2) if not r["one"] else others >= 1
    if position == "whole carriageway":
        ok = ok & False
    out = d  # +1: to the right of the points
    half = W / 2 - kb
    pair = MIDDLE_PAIR.get(lane["id"])
    if pair:
        ok = W > 6 * pair + 1.5
        off, mid, out = [np.full(len(W), -pair), np.full(len(W), pair)], np.full(len(W), pair / 2), 0
        for q, o in enumerate((-3, -2, 0, 2, 3)):
            room = ok & (half > 3 * pair + 1.2) if abs(o) == 3 else ok
            line = sh.LineString((P + N * (o * pair))[room])
            line = line.difference(sh.union_all(zebra[crossings.query(line, predicate="intersects")]))
            for part in getattr(line, "geoms", [line]):
                step, dash = (12, 12) if abs(o) == 3 else (9, 3)
                for v in np.arange(1, part.length - 1, step):
                    white.append(sh.get_coordinates(sh.ops.substring(part, v, min(v + dash, part.length))).round(2).ravel().tolist())
    elif position.startswith("centre"):
        if r["one"]:
            off, mid = [-d * (half - lw)], -d * (half - lw / 2)
        else:
            off, mid = [d * lw], d * lw / 2
        out = -d
    elif position.startswith("one or more") and r["one"]:
        ok = ok & (number >= 3)
        off, mid = [d * (half - lw), d * (half - 2 * lw)], d * (half - 1.5 * lw)
    else:
        off, mid = [d * (half - lw * wide)], d * (half - lw / 2)
    steady = np.r_[True, abs(np.diff(W)) < .2 * np.diff(s)]
    ok &= steady & np.r_[steady[1:], True]
    stats["painted, m"] += float((np.diff(s) * (ok[1:] & ok[:-1])).sum())
    stats["street too narrow for a line, m"] += float((np.diff(s) * ~(ok[1:] & ok[:-1])).sum())
    # Cars keep to the other lanes: metres from the middle of the street to the line, on the side `out`.
    inner = float(np.min(abs(off[-1])[ok])) if ok.any() else 0
    if ok.any():
        keep.append([i, round(a, 1), round(b, 1), out, round(inner, 2)])
    for start in np.flatnonzero(ok & ~np.r_[False, ok[:-1]]):
        stop = start
        while stop + 1 < len(ok) and ok[stop + 1]:
            stop += 1
        if s[stop] - s[start] < 6:
            continue
        for q, o in enumerate(off + ([mid, -mid] if pair else [mid])):
            line = sh.LineString((P + N * np.asarray(o)[:, None])[start:stop + 1])
            block = []
            for t in surface.query(line, predicate="dwithin", distance=1.2):
                j = owner[t]
                if j == i or klass[j] > 2:
                    continue
                o2 = R[j]
                level = abs(o2["y"][first[t]] - r["y"][min(rows[start][3], len(r["y"]) - 1)])
                v = S1[t, 2:] - S1[t, :2]
                along = abs(U[(start + stop) // 2] @ v) / (np.hypot(*v) or 1) > .94
                if o2["br"][first[t]] and level > 3 or r["br"][rows[(start + stop) // 2][3]] and level > 3:
                    continue
                block.append(pieces[t].buffer(.1 if along else 1.2, cap_style="flat"))
            block += [zebra[t] for t in crossings.query(line, predicate="intersects")]
            rest = line.difference(sh.union_all(block)) if block else line
            for part in getattr(rest, "geoms", [rest]):
                if part.length < 5:
                    continue
                part = part.simplify(.03)
                xy = sh.get_coordinates(part)
                if d < 0:
                    xy = xy[::-1]
                rowsz = []
                for x, z in xy:
                    e = int(np.argmin(np.hypot(*(P - [x, z]).T)))
                    j = rows[e][3]
                    deck = r["br"][j] or r["br"][min(j + 1, len(r["br"]) - 1)]
                    h = 0
                    if deck:
                        f = (s[e] - r["s"][j]) / ((r["s"][j + 1] - r["s"][j]) or 1)
                        h = round(float(r["y"][j] * (1 - f) + r["y"][j + 1] * f), 2)
                    rowsz.append([round(float(x), 2), round(float(z), 2), h])
                if q < len(off):
                    paint.append([1 if contra else 0, *[v for p in rowsz for v in p]])
                elif part.length > 14:
                    length = part.length
                    line2 = part if d > 0 else sh.reverse(part)
                    spots = np.arange(6, length - 5, 110)
                    for v in spots:
                        A, B = line2.interpolate(v - .5), line2.interpolate(v + .5)
                        e = int(np.argmin(np.hypot(*(P - [A.x, A.y]).T)))
                        if r["br"][rows[e][3]] or any(klass[owner[t]] < 3 and owner[t] != i for t in surface.query(sh.Point((A.x + B.x) / 2, (A.y + B.y) / 2).buffer(1.5), predicate="intersects")):
                            continue
                        words.append([round((A.x + B.x) / 2, 2), round((A.y + B.y) / 2, 2), round(math.atan2(B.x - A.x, B.y - A.y), 3), 0])
        begin = start if d > 0 else stop
        side = 1 if out == d else -1
        starts.append([P[begin], U[begin] * d, W[begin] / 2, side if out else 1, contra, int(i)])

# ---- things a stop may not stand on
corner = [sh.Polygon(q) for r in R for q in (r.get("cut") or []) if len(q) > 2]
river = [sh.LineString(w) for w in D["river"]]
fences = [sh.LineString(np.array(f).reshape(-1, 2)) for f in D["fences"] if len(f) >= 4]
solid = np.concatenate([
    sh.buffer(sh.make_valid(np.array([sh.Polygon(w[0], w[1:]) for w in D["walls"]], dtype=object)), .35),
    sh.buffer(sh.convex_hull(sh.multipoints(low)), .3, quad_segs=2),
    sh.buffer(sh.make_valid(np.array(corner, dtype=object)), .4), sh.buffer(np.array(river, dtype=object), .5), sh.buffer(np.array(fences, dtype=object), .25),
    sh.buffer(sh.points(np.array([c[:2] for c in D["cars"]], float)), 2.4), sh.buffer(sh.points(np.array([c[:2] for c in D["cuts"]], float)), 5),
    sh.buffer(sh.points(np.array([t[:2] for t in D["trees"]], float)), .4), sh.buffer(zebra, .8)])
fixed = sh.STRtree(solid)
placed = []


def block(o, u, back, long, deep, forward=0):
    """Outline beside a kerb point: `back` metres behind it, `long` along the street, `deep` away from it."""
    n = np.array([-u[1], u[0]])
    a, b = o + u * (forward - long / 2), o + u * (forward + long / 2)
    return sh.Polygon([a + n * back, b + n * back, b + n * (back + deep), a + n * (back + deep)])


def clear(shape, paths=True):
    if len(fixed.query(shape, predicate="intersects")) or any(shape.intersects(p) for p in placed_near(shape)):
        return False
    if len(drawn.query(shape.buffer(.32), predicate="intersects")):
        return False
    hit = surface.query(shape, predicate="intersects")
    return not any(klass[owner[t]] < 4 or paths for t in hit)


grid = collections.defaultdict(list)


def placed_near(shape):
    x, z = (int(v // 40) for v in shape.centroid.coords[0])
    return [p for a in (-1, 0, 1) for b in (-1, 0, 1) for p in grid[x + a, z + b]]


def occupy(shape):
    x, z = (int(v // 40) for v in shape.centroid.coords[0])
    grid[x, z].append(shape)


# ---- stops
data = json.loads(Path("research/transit/stops.json").read_text())
# Shelter roofs seen on Google's satellite pictures in December 2026, where the map says nothing about a shelter.
ROOFS = {"3998", "3999", "3996", "4003", "3694", "1567", "1670", "1672", "2767", "3232"}
found = []
for q in data["stops"]:
    if not q["inside_model"] or not q["match"]:
        stats["stops without a street or outside"] += 1
        continue
    mt = q["match"]
    h = math.radians(mt["heading_deg"])
    u, K = np.array([math.sin(h), -math.cos(h)]), np.array(mt["kerb"])
    best = None
    for t in lines.query(sh.Point(K).buffer(16)):
        i, j = owner[t], first[t]
        v = S1[t, 2:] - S1[t, :2]
        l = np.hypot(*v)
        if klass[i] > 3 or l < .05 or abs(u @ v / l) < .8:
            continue
        d = 1 if u @ v > 0 else -1
        f = min(1, max(0, (K - S1[t, :2]) @ v / l / l))
        n = np.array([-v[1], v[0]]) / l * d
        E = S1[t, :2] + v * f + n * R[i]["wv"][j] / 2
        wrong = R[i]["one"] and (d > 0) == bool(mt["against_one_way"])
        # Which edge is nearest, allowing for streets that were widened since the stops were matched.
        off = abs((E - K) @ n) * .6 + abs((E - K) @ v / l) + 5 * wrong + (0 if klass[i] == mt["road_class"] else 1.5)
        if best is None or off < best[0]:
            best = off, i, R[i]["s"][j] + f * l, d
    if best is None or best[0] > 12:
        stats["stops whose street was not found again"] += 1
        continue
    if q["code"] in ROOFS and not q["equipment"]["type"]:
        q["equipment"]["type"] = "alma_curved"
        stats["shelters seen on satellite pictures"] += 1
    found.append((q, *best[1:]))

islands, stops, quiet, zig = [], [], [], []
houses = sh.STRtree(sh.make_valid(np.array([sh.Polygon(w[0], w[1:]) for w in D["walls"]], dtype=object)))


def view(c, a):
    """Turn and distance of a view from the street that no building blocks."""
    for far in (26, 18, 12):
        for turn in (.55, -.55, .2, -.2, 1, -1, 1.4, -1.4):
            e = np.array([math.sin(a + turn), math.cos(a + turn)])
            if not len(houses.query(sh.LineString([c + e * .6, c + e * (far + 1)]).buffer(.5), predicate="intersects")):
                return [turn, far]
    return [.55, 12]


onlane = lambda i, s, d: any(k[0] == i and k[1] - 5 < s < k[2] + 5 and k[3] == d for k in keep)
order = {"median_canopy": 0, "slim_glass_2026": 1, "terminal_canopy": 1, "alma_curved": 2}
names = D["names"]
for q, i, s, d in sorted(found, key=lambda f: order.get(f[0]["equipment"]["type"], 3)):
    r, kind = R[i], q["equipment"]["type"]
    routes = {v: sorted({x["number"] for x in q["routes"] if x["vehicle"] == v}, key=lambda n: (len(n), n)) for v in ("bus", "minibus")}
    info = [q["code"], q["name_en"] or q["name_ka"], q["name_ka"], " ".join(routes["bus"]), " ".join(routes["minibus"]), names[r["id"]][0] if r["id"] < 65535 else mt_street if (mt_street := q["match"]["street_en"]) else ""]

    def spot(v):
        p, u, w, _ = at(r, v)
        u = u * d
        return p + np.array([-u[1], u[0]]) * w / 2, u

    # Stops in the middle of Tsereteli Avenue: a platform between the bus road and the car lanes.
    if i in busways:
        s = min(max(s, 36), r["s"][-1] - 36)
        (o, u), room = spot(s), 9
        n = np.array([-u[1], u[0]])
        for f in range(-18, 19, 4):
            e, v = spot(s + f)
            room = min(room, next((g for g in np.arange(.3, 6, .1) if any(klass[owner[t]] < 3 for t in surface.query(sh.Point(e + np.array([-v[1], v[0]]) * g), predicate="intersects"))), 6))
        stats["platforms, narrowest found, cm"] = min(stats["platforms, narrowest found, cm"] or 999, room * 100)
        if room > 1.9:
            deep = min(3., room - .2)
            c = o + n * (.1 + deep / 2)
            a = math.atan2(-n[0], -n[1])
            occupy(block(o, u, .1, 36, deep))
            stops.append([round(float(c[0]), 2), round(float(c[1]), 2), round(a, 3), 6, round(float(deep), 1), 36, *info, *view(c, a)])
            stats["stops on a platform beside a bus road"] += 1
            e = spot(28)[0] - n * r["wv"][0] / 2
            words.append([round(float(e[0]), 2), round(float(e[1]), 2), round(math.atan2(u[0], u[1]), 3), 0])
            continue
    if kind == "median_canopy":
        # The canopy keeps clear of the crossings over the island and of its neighbours.
        for long, v in ((l, v) for l in (24, 19, 14) for v in sorted(range(-26, 27), key=abs)):
            o, u = spot(s + v)
            n = np.array([-u[1], u[0]])
            if not len(crossings.query(block(o, u, -3, long + 2, 12), predicate="intersects")) and not any(math.dist(p[0], o) < (long + p[3]) / 2 + 2.5 and math.dist(p[0], spot(s)[0]) > 14 for p in islands):
                break
        else:
            o = None
        if o is not None:
            gaps = [r2 for f in (-long / 2, -6, 0, 6, long / 2) for r2 in [next((g for g in np.arange(.2, 9, .1) if any(klass[owner[t]] < 4 for t in surface.query(sh.Point(o + u * f + n * g), predicate="intersects"))), 9)]]
        room = min(gaps) if o is not None else 0
        if 1.7 < room < 8:
            c = o + n * room / 2
            old = next((p for p in islands if math.dist(p[0], c) < 20 and abs(p[1] @ u) > .8), None)
            if old is None:
                islands.append([c, u, min(3., room - .3), long])
                shape = block(c, u, -min(3., room - .3) / 2, long, min(3., room - .3))
                occupy(shape)
                f = n  # the canopy is the same from both sides
                stops.append([round(float(c[0]), 2), round(float(c[1]), 2), round(math.atan2(f[0], f[1]), 3), 3, round(min(3., room - .3), 1), long, *info, *view(c, math.atan2(n[0], n[1]))])
            else:
                c, u0, depth, long = old
                stops.append([round(float(c[0]), 2), round(float(c[1]), 2), round(math.atan2(n[0], n[1]), 3), 9, round(float(depth), 1), long, *info, *view(c, math.atan2(n[0], n[1]))])
            stats["stops under a canopy on an island"] += 1
            if onlane(i, s, d):
                zig.append((i, s, d))
            continue
        # No room for a canopy of its own: the nearest one on this island serves the stop.
        o, u = spot(s)
        n = np.array([-u[1], u[0]])
        near = min(islands, key=lambda p: math.dist(p[0], o), default=None)
        if near and math.dist(near[0], o) < 60 and abs(near[1] @ u) > .8:
            c, _, depth, long = near
            stops.append([round(float(c[0]), 2), round(float(c[1]), 2), round(math.atan2(n[0], n[1]), 3), 9, round(float(depth), 1), long, *info, *view(c, math.atan2(n[0], n[1]))])
            stats["stops that share the next canopy"] += 1
            continue
        stats["islands not found"] += 1
        kind = "alma_curved"
    sizes = {"slim_glass_2026": [(4, 9., 1.5), (4, 4.5, 1.5)], "terminal_canopy": [(5, 14., 2.), (5, 8., 2.)], "alma_curved": [(2, 4.5, 1.4), (1, 3., 1.4)]}.get(kind, []) + [(0, .8, .5)]
    choice = None
    for form, long, deep in sizes:
        tries = sorted(((abs(t) + 1.5 * b, t, b) for t in range(-16, 17, 2) for b in (.7, 1, 1.4, 1.9, 2.5, 3.2, 4, 5)))
        for paths in (True,) if form else (True, False):
            for _, t, b in tries:
                v = s + t * d
                if not 1 < v < r["s"][-1] - 1 and abs(t) > 0:
                    continue
                o, u = spot(v)
                if clear(block(o, u, b, long, deep), paths):
                    choice = form, long, deep, o, u, b, v, t
                    break
            if choice:
                break
        if choice:
            break
    if not choice:
        stats["stops with no free spot"] += 1
        continue
    form, long, deep, o, u, b, v, t = choice
    n = np.array([-u[1], u[0]])
    occupy(block(o, u, b, long, deep))
    c = o + n * (b + deep / 2)
    # A pole of its own stands ahead of a shelter where the bus stops.
    head = 0
    if form:
        for e in (long / 2 + 1, long / 2 + 1.8, -long / 2 - 1):
            if clear(block(o, u, b, .7, .4, e)):
                head = round(e, 1)
                occupy(block(o, u, b, .7, .4, e))
                break
    stops.append([round(float(c[0]), 2), round(float(c[1]), 2), round(math.atan2(-n[0], -n[1]), 3), form, head, long, *info, *view(c, math.atan2(-n[0], -n[1]))])
    stats[["pole", "shelter 3 m", "shelter 4.5 m", "", "glass shelter", "terminal canopy"][form]] += 1
    if kind and kind != "pole_only" and not form:
        stats["shelter known, but only room for a pole"] += 1
    if not kind:
        stats["shelter unknown, pole only"] += 1
    quiet.append([i, round(max(0, v - 16), 1), round(v + 16, 1), d])
    if onlane(i, v, d):
        zig.append((i, v, d))

# ---- zigzag over the bus lane at stops, BUS STOP before it; blue sign where a lane begins
on_zebra = lambda x, z, far: len(crossings.query(sh.Point(x, z), predicate="dwithin", distance=far)) > 0
zigzags = []
for i, s, d in zig:
    r = R[i]
    pts = []
    for e, v in enumerate(np.arange(s - 12, s + 12.1, 2)):
        p, u, w, j = at(r, v)
        if not 0 < v < r["s"][-1] or r["br"][j]:
            pts = []
            break
        n = np.array([-u[1], u[0]]) * d
        lane_width = (w - 2 * kerb(w)) / count(w)
        pts.append(p + n * (w / 2 - kerb(w) - (min(2.7, lane_width - .6) if e % 2 else .3)))
    if len(pts) < 13 or any(klass[owner[t]] < 3 and owner[t] != i for t in surface.query(sh.LineString(pts), predicate="intersects")) or len(crossings.query(sh.LineString(pts), predicate="intersects")) \
            or any(math.dist(pts[6], z[6]) < 30 for z in zigzags):
        continue
    zigzags.append([np.round(p, 2).tolist() for p in pts])
    center = np.mean(pts, 0)
    words = [q for q in words if math.dist(q[:2], center) > 16]
    v = s - 16 * d
    if 6 < v < r["s"][-1] - 6:
        p, u, w, _ = at(r, v)
        n = np.array([-u[1], u[0]]) * d
        c = p + n * (w / 2 - kerb(w) - (w - 2 * kerb(w)) / count(w) / 2)
        if not on_zebra(*c, 5):
            words = [q for q in words if math.dist(q[:2], c) > 14]
            words.append([round(float(c[0]), 2), round(float(c[1]), 2), round(math.atan2(u[0] * d, u[1] * d), 3), 1])
words = [q for q in words if not on_zebra(*q[:2], 3.2)]
signs = []
for p, u, half, side, contra, i in starts:
    if any(math.dist(p, q[:2]) < 90 and math.cos(q[2] - math.atan2(-u[0], -u[1])) > .7 for q in signs):
        continue
    n = np.array([-u[1], u[0]]) * side
    for t, b in ((t, b) for b in (.6, 1, 1.5, 2.2) for t in (1, 3, 5, 8, 12)):
        c = p + u * t + n * (half + b)
        if clear(sh.Point(c).buffer(.35)):
            signs.append([round(float(c[0]), 2), round(float(c[1]), 2), round(math.atan2(-u[0], -u[1]), 3), 1 if contra else 0])
            occupy(sh.Point(c).buffer(.35))
            break
for i, a, b, side, _ in keep:
    if not side:  # room for parked cars only where the street is wide
        wide = R[i]["s"][R[i]["wv"] > 21.5]
        quiet += [[i, u, v, e] for e in (-1, 1) for u, v in ((0, round(float(wide[0]), 1)), (round(float(wide[-1]), 1), round(float(R[i]["s"][-1]), 1)))]
stops.sort(key=lambda q: math.dist(q[:2], (-1539.5, 4065.5)))
compact = lambda v: json.dumps(v, separators=(",", ":"), ensure_ascii=False)
rows = lambda v: "[\n" + ",\n".join(compact(q) for q in v) + "\n]"
num = lambda v: [[int(x) if float(x).is_integer() else x for x in q] for q in v]
Path("site/data/transit.js").write_text(
    "// Generated by source/transit.py. Stops: OpenStreetMap contributors (ODbL) and the Tbilisi timetable of 23 December 2026.\n"
    "// Yellow lines: [1 against the traffic, then x, z, height of a deck or 0 on the ground, ...] in the direction of the bus.\n"
    f"export const lines={compact(num(paint))};\n"
    "// Lettering on the road: [x, z, direction of travel, 0 BUS or 1 BUS STOP].\n"
    "// White lines between lanes of a street with setts: [x, z, ...].\n"
    f"export const laneMarks={compact(num(white))};\n"
    f"export const words={compact(num(words))};\n"
    f"export const zigzags={compact(zigzags)};\n"
    "// Kept clear of ordinary cars: [street, from, to metres along it, side (1 right of its points, 0 bus lanes in the middle), metres from its middle to the line].\n"
    f"export const busSides={compact(num(keep))};\n"
    "// No parking beside a stop: [street, from, to, side].\n"
    f"export const quiet={compact(num(quiet))};\n"
    "// Blue bus lane signs: [x, z, facing, 1 against the traffic].\n"
    f"export const laneSigns={compact(num(signs))};\n"
    "// [x, z, facing, form (0 pole, 1 and 2 curved shelter, 3 island canopy, 4 glass shelter, 5 terminal canopy, 6 platform beside a bus road, 9 shares the canopy), metres to its own pole or depth of an island canopy,\n"
    "//  length, number, name, Georgian name, buses, minibuses, street, turn and distance of the view].\n"
    f"export const stops={rows(stops)};\n")
print({k: round(v) for k, v in stats.items()})
print(len(paint), "lines", len(words), "words", len(zigzags), "zigzags", len(signs), "signs", len(stops), "stops", Path("site/data/transit.js").stat().st_size, "bytes")
