"""Grades the ground under the streets and along the Mtkvari and writes site/data/ground.txt and river.js.

Run from the project root with NumPy, SciPy, Shapely 2, Pillow and contourpy, after roads-tidy.py.
The terrain is a 30 m grid. Beside main roads, uneven streets and the river its cells are split into 7.5 m:
roads lie level across their width with an even gradient, embankment walls hold the pavement up,
and the river is a surface of its own that only falls downstream.
"""
import base64, collections, gzip, json, math, struct, subprocess, sys, tempfile
from pathlib import Path
import contourpy
import numpy as np
import shapely
from PIL import Image
from scipy.ndimage import gaussian_filter1d, maximum_filter
from scipy.sparse import coo_matrix, diags, vstack
from scipy.sparse.linalg import cg
from scipy.spatial import cKDTree

X0, Z0, G, NX, NZ, F = -17400., -12300., 30., 1111, 801, 4
D = G / F
HEROES = (-3560, -2820, 1660, 2420)   # surveyed on its own; see heroes.mjs
AVENUE = (-1861, -1611, 3485, 3815)   # regraded in geo.js
BEND = [60., 45., 30., 15.]           # metres over which a street of each class may bend
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["node", str(Path(__file__).with_name("ground-dump.mjs")), tmp], check=True)
    H = np.fromfile(tmp + "/terrain.f32", np.float32).reshape(NZ, NX).astype(float)
    R = json.loads(Path(tmp, "roads.json").read_text())
    CUTS = json.loads(Path(tmp, "cuttings.json").read_text())


def base(x, z):
    fx = np.clip((np.asarray(x, float) - X0) / G, 0, NX - 1.001)
    fz = np.clip((np.asarray(z, float) - Z0) / G, 0, NZ - 1.001)
    i, j = fx.astype(int), fz.astype(int)
    u, v = fx - i, fz - j
    a, b, c, e = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]
    return np.where(u + v <= 1, a + (b - a) * u + (c - a) * v, e + (c - e) * (1 - u) + (b - e) * (1 - v))


def within(x, z, box, margin=0):
    return (x > box[0] - margin) & (x < box[1] + margin) & (z > box[2] - margin) & (z < box[3] + margin)


ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))

# ---- the river as painted on the land cover: its two reaches, banks, middle line and level
paint = np.asarray(Image.open("site/data/cover.webp").convert("RGB"))[..., 0].astype(float)
PX, PZ = 32310. / paint.shape[1], 24000. / paint.shape[0]


def wet(x, z):
    """Metres inside painted water."""
    px = np.clip((np.asarray(x, float) - X0) / PX - .5, 0, paint.shape[1] - 1.001)
    pz = np.clip((np.asarray(z, float) - Z0) / PZ - .5, 0, paint.shape[0] - 1.001)
    i, j = px.astype(int), pz.astype(int)
    u, v = px - i, pz - j
    s = paint[j, i] * (1 - u) * (1 - v) + paint[j, i + 1] * u * (1 - v) + paint[j + 1, i] * (1 - u) * v + paint[j + 1, i + 1] * u * v
    return (s / 255 - .502) * 48


emb = json.loads(Path("research/road-surface/embankments.json").read_text())["stretches"]
walls = [(e, [np.array(p) for p in e["wall_top_edge"]]) for e in emb if e.get("wall_needed")]
field = (paint / 255 - .502) * 48
rings = [np.c_[X0 + (c[:, 0] + .5) * PX, Z0 + (c[:, 1] + .5) * PZ] for c in contourpy.contour_generator(z=field).lines(0) if len(c) > 250]
edge_points = np.concatenate([p for _, w in walls for p in w])
banks = [c for c in rings if (cKDTree(c).query(edge_points)[0] < 25).sum() > 8 and np.hypot(*np.diff(c, axis=0).T).sum() > 1500]
banks.sort(key=lambda c: c[:, 1].min())  # downstream


def middle(c):
    """Halfway points between the two sides of an outline, from its upstream tip to the other one."""
    a = int(np.argmin(c[:, 1])) if c is banks[0] else int(np.argmin(c[:, 0]))
    b = int(np.argmax(np.hypot(*(c - c[a]).T))) if c is not banks[0] else int(np.argmax(c[:, 1]))
    ring = np.roll(c[:-1], -a, axis=0)
    b = (b - a) % len(ring)
    one, two = ring[:b + 1], ring[b:][::-1]
    d, j = cKDTree(two).query(one)
    m = (one + two[j]) / 2
    return m[::5], d[::5] / 2


mids, levels = [], []
for c in banks:
    m, half = middle(c)
    n = np.gradient(m, axis=0)
    n = np.c_[-n[:, 1], n[:, 0]] / np.maximum(np.hypot(*n.T), .01)[:, None]
    low = np.percentile([base(*(m + n * (half * f)[:, None]).T) for f in (-.6, -.3, 0, .3, .6)], 40, axis=0)
    blocks = []  # a river only falls: merge every stretch that would run uphill
    for v in low:
        blocks.append([v, 1])
        while len(blocks) > 1 and blocks[-2][0] < blocks[-1][0]:
            v2, n2 = blocks.pop()
            v1, n1 = blocks.pop()
            blocks.append([(v1 * n1 + v2 * n2) / (n1 + n2), n1 + n2])
    mids.append(m)
    levels.append(gaussian_filter1d(np.concatenate([[v] * n for v, n in blocks]), 5, mode="nearest"))
    print("reach", len(m), "level", levels[-1][0].round(1), "to", levels[-1][-1].round(1))
mid_tree, level = cKDTree(np.concatenate(mids)), np.concatenate(levels)
middle_points = mid_tree.data
river = shapely.union_all([shapely.Polygon(c).buffer(0) for c in banks])
shapely.prepare(river)

# ---- streets as chains of stations about every 8 m, shared where streets meet
seq, index, X, Z, fixed = {}, {}, [], [], []


def station(x, z, shared=True):
    k = (round(x * 4), round(z * 4))
    if shared and k in index:
        return index[k]
    if shared:
        index[k] = len(X)
    X.append(x), Z.append(z), fixed.append(np.nan)
    return len(X) - 1


# ---- where a street and a railway cross on two levels; which one is on top comes from the map and satellite images
OVER_ROAD, OVER_RAIL, DIP = 5.35, 6.4, 1.  # metres from surface to surface, and how far a street dips below a railway bridge
BRIDGES = [(14047, 4264, 42, 52731), (8226, 7287, 26, 36601), (-13413, -12183, 21, 55815), (10957, 10040, 34, 36601), (13214, 4594, 13, 52731)]  # railway bridges the map lacks: x, z, half length, track
SUNK = [(-2957, -4346, 3.), (11080, 4788, 3.5), (9565, 4708, .5), (-4315, -10802, 4.), (-1242, 1809, 3.)]  # how deep a track lies below a street bridge; elsewhere:
CUTTING = 5.4
for x, z, reach, n in BRIDGES:
    q = np.array(R[n]["c"]).reshape(-1, 3)
    for j in np.where(np.hypot(q[:, 0] - x, q[:, 2] - z) < reach)[0]:
        R[n]["br"][j] = 1


def crossings():
    """Every place where the middle line of a track crosses a street or path: track, its point, street, its point and how far along both."""
    cells = collections.defaultdict(list)
    for i, r in enumerate(R):
        if r["k"] < 5:
            q = np.array(r["c"]).reshape(-1, 3)[:, [0, 2]]
            for j in range(1, len(q)):
                a, b = np.floor(np.minimum(q[j - 1], q[j]) / 40).astype(int), np.floor(np.maximum(q[j - 1], q[j]) / 40).astype(int)
                for u in range(a[0], b[0] + 1):
                    for v in range(a[1], b[1] + 1):
                        cells[u, v].append((i, j, q[j - 1], q[j]))
    out = {}
    for n, r in enumerate(R):
        if r["k"] != 5:
            continue
        q = np.array(r["c"]).reshape(-1, 3)[:, [0, 2]]
        for m in range(1, len(q)):
            a, d = q[m - 1], q[m] - q[m - 1]
            lo, hi = np.floor(np.minimum(a, q[m]) / 40).astype(int), np.floor(np.maximum(a, q[m]) / 40).astype(int)
            for u in range(lo[0], hi[0] + 1):
                for v in range(lo[1], hi[1] + 1):
                    for i, j, b, c in cells[u, v]:
                        e = c - b
                        D = d[0] * e[1] - d[1] * e[0]
                        if not D:
                            continue
                        f, g = ((b - a)[0] * e[1] - (b - a)[1] * e[0]) / D, ((b - a)[0] * d[1] - (b - a)[1] * d[0]) / D
                        if 0 <= f <= 1 and 0 <= g <= 1:
                            out[n, m, i, j] = (n, m, f, i, j, g, *(a + d * f))
    return list(out.values())


over_road, over_rail, foot, level_ = [], [], [], []
for c in crossings():
    n, m, f, i, j, g, x, z = c
    rb, sb = max(R[n]["br"][m - 1:m + 1]) == 1, max(R[i]["br"][j - 1:j + 1]) == 1
    if not rb and not sb and R[i]["k"] < 4 and not any(R[i]["br"][j - 1:j + 1]):
        level_.append(c)
    if rb == sb or 2 in R[n]["br"][m - 1:m + 1] or 2 in R[i]["br"][j - 1:j + 1] or 3 in R[i]["br"][j - 1:j + 1]:
        continue
    y = lambda r, j, f: R[r]["c"][j * 3 - 2] * (1 - f) + R[r]["c"][j * 3 + 1] * f
    gap = max(y(n, m, f), float(base(x, z))) - float(base(x, z)) if rb else y(i, j, g) - float(base(x, z))
    if gap >= 5.2:
        continue
    if rb:
        if R[i]["k"] < 4:
            over_road.append(c)
    else:
        if R[i]["k"] == 4:
            foot.append(c)
        cut = next((d for X_, Z_, d in SUNK if math.hypot(X_ - x, Z_ - z) < 40), CUTTING if R[i]["k"] < 4 else 0)
        if cut:
            over_rail.append((*c, cut))
print(len(over_road), "tracks over a street,", len(over_rail), "streets over a track,", len(foot), "footbridges")

points, decks = {}, collections.defaultdict(set)  # station of every mapped point; bridge stations and their neighbours
for i, r in enumerate(R):
    if r["k"] > 3 or len(r["br"]) < 2:
        continue
    p, br, wv, ns, ww = np.array(r["c"]).reshape(-1, 3), r["br"], np.array(r["wv"]) / 8, [], []
    points[i] = []
    for j in range(len(p)):
        if j and not (br[j] or br[j - 1]):
            for u in np.linspace(0, 1, int(math.dist(p[j, [0, 2]], p[j - 1, [0, 2]]) // 8) + 2)[1:-1]:
                ns.append(station(*(p[j - 1, [0, 2]] * (1 - u) + p[j, [0, 2]] * u), shared=False))
                ww.append(wv[j - 1] * (1 - u) + wv[j] * u)
        a = station(p[j, 0], p[j, 2])
        ns.append(a), ww.append(wv[j]), points[i].append(a)
        if j and br[j] == br[j - 1] == 1:
            decks[a].add(points[i][-2]), decks[points[i][-2]].add(a)
        if br[j]:
            fixed[a] = max(p[j, 1], float(base(p[j, 0], p[j, 2]))) if br[j] == 1 else p[j, 1]
        elif within(p[j, 0], p[j, 2], HEROES):
            fixed[a] = float(base(p[j, 0], p[j, 2]))
    seq[i] = np.array(ns), np.array(ww)
X, Z, fixed = np.array(X), np.array(Z), np.array(fixed)
held = ~np.isnan(fixed)
bridge = held.copy()
raw = np.where(held, fixed, base(X, Z))
N = len(X)
pull, risen = np.zeros(N), set()
for n, m, f, i, j, g, x, z, *cut in over_rail:  # a street bridge climbs until trains fit below
    if i not in points:
        continue
    todo = [a for a in points[i][j - 1:j + 1] if bridge[a]]
    while todo:
        a = todo.pop()
        if a not in risen:
            risen.add(a)
            todo += decks[a]
released = np.array(sorted(risen), int)
held[released] = False
print(len(released), "bridge stations released, span", np.ptp(X[released]).round(), np.ptp(Z[released]).round())
for rise, group in ((0, over_road), (1, over_rail)):
    for n, m, f, i, j, g, x, z, *cut in group:
        if i not in points:
            continue
        near_ = np.array(sorted({a for a in seq[i][0]}))
        d = np.hypot(X[near_] - x, Z[near_] - z)
        near_ = near_[(d < 11) | (d == d.min())]
        near_ = near_[~held[near_]]
        goal = float(base(x, z)) + (OVER_RAIL - cut[0] if rise else -DIP)
        raw[near_] = np.where(pull[near_] > 0, np.maximum(raw[near_], goal) if rise else np.minimum(raw[near_], goal), goal)
        pull[near_] = 40

# ---- join pieces end to end along the straightest continuation
tips = collections.defaultdict(list)
for i, (ns, _) in seq.items():
    for e in (0, 1):
        o = ns[::-1] if e else ns
        q = next((b for b in o[1:] if math.hypot(X[b] - X[o[0]], Z[b] - Z[o[0]]) > 6), o[-1])
        d = np.array([X[q] - X[o[0]], Z[q] - Z[o[0]]])
        tips[o[0]].append((i, e, d / (np.hypot(*d) or 1)))
link = {}
for L in tips.values():
    pairs = [(-(a[2] @ b[2]) + (.4 if R[a[0]]["id"] == R[b[0]]["id"] < 65535 else 0) + (.2 if R[a[0]]["k"] == R[b[0]]["k"] else 0), a[:2], b[:2])
             for m, a in enumerate(L) for b in L[:m] if a[0] != b[0] and -(a[2] @ b[2]) > .75 and abs(R[a[0]]["k"] - R[b[0]]["k"]) < 2]
    for _, a, b in sorted(pairs, key=lambda t: -t[0]):
        if a not in link and b not in link:
            link[a], link[b] = b, a
seen, chains = set(), []


def walk(i, e):
    while (i, e) in link:
        i, f = link[i, e]
        if i in seen:
            return
        seen.add(i)
        yield i, f == 1
        e = 1 - f


for i in seq:
    if i not in seen:
        seen.add(i)
        ahead, behind = list(walk(i, 1)), list(walk(i, 0))
        chains.append([(j, not back) for j, back in behind[::-1]] + [(i, False)] + ahead)

# ---- heights that stay near the ground but bend little; carriageways side by side share theirs
rows, cols, vals, count, near = [], [], [], 0, np.zeros(N)
for chain in chains:
    nn = []
    for i, back in chain:
        a = seq[i][0][::-1] if back else seq[i][0]
        nn.extend(a if not nn or nn[-1] != a[0] else a[1:])
    nn = np.array(nn)
    nn = nn[np.r_[True, np.hypot(np.diff(X[nn]), np.diff(Z[nn])) > 1]]
    if len(nn) < 3:
        continue
    d = np.maximum(1, np.hypot(np.diff(X[nn]), np.diff(Z[nn])))
    h1, h2 = d[:-1], d[1:]
    s = BEND[R[chain[0][0]]["k"]] ** 2 / math.sqrt(8) * np.sqrt((h1 + h2) / 2) * 2 / (h1 + h2) * .35
    q = np.arange(len(h1)) + count
    rows += [q, q, q]
    cols += [nn[:-2], nn[1:-1], nn[2:]]
    vals += [s / h1, -s * (1 / h1 + 1 / h2), s / h2]
    count += len(h1)
    np.add.at(near, nn[:-1], d / 2)
    np.add.at(near, nn[1:], d / 2)
A = coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(count, N))
half, rank = np.zeros(N), np.full(N, 9)
for i, (ns, ww) in seq.items():
    half[ns], rank[ns] = np.maximum(half[ns], ww / 2), np.minimum(rank[ns], R[i]["k"])
name = np.full(N, 65535)
for i, (ns, _) in seq.items():
    name[ns] = R[i]["id"]
a, b = cKDTree(np.c_[X, Z]).query_pairs(30, output_type="ndarray").T
d, step = np.hypot(X[a] - X[b], Z[a] - Z[b]), abs(raw[a] - raw[b])
verge, free = d - half[a] - half[b], ~held[a] & ~held[b]
# The coarse heights smear cliffs and the river bed across a road, so both carriageways of a street, and main roads beside it, share a level.
twin = free & (name[a] == name[b]) & (name[a] != 65535) & (verge < 14) & (step < 12)
main_pair = free & (np.maximum(rank[a], rank[b]) == 0) & (verge < 9) & (step < 14)
ok = ((verge < 5) & (step < np.where(free & (verge < 4), 12, 4)) | twin | main_pair) & ~(held[a] & held[b]) & (np.minimum(rank[a], rank[b]) < 2)
a, b, d = a[ok], b[ok], d[ok]
tie, q = 6 / np.maximum(d, 3), np.arange(len(a))
A = vstack([A, coo_matrix((np.r_[tie, -tie], (np.r_[q, q], np.r_[a, b])), shape=(len(a), N))]).tocsr()
w = np.where(held, 1e4, np.maximum(near, .5) / 8)
w[released] = .02
w = np.maximum(w, pull)
M = (A.T @ A + diags(w)).tocsr()
Y, info = cg(M, w * raw, x0=raw, rtol=1e-6, maxiter=4000, M=diags(1 / M.diagonal()))
print(N, "stations, solver", info, "moved p50/90/99/max", np.percentile(abs(Y - raw)[~held], [50, 90, 99, 100]).round(2))

# ---- points that shape the ground: every 3 m of street and wall with its height, half width, weight and strength
P = []
main = cKDTree(np.c_[X, Z][(rank < 2) & ~bridge])
for i, (ns, ww) in seq.items():
    k = R[i]["k"]
    if len(ns) < 2:
        continue
    d = np.hypot(np.diff(X[ns]), np.diff(Z[ns]))
    s = np.r_[0, np.cumsum(d)]
    q = np.arange(0, s[-1] + 1.5, 3)
    x, z, y, h = (np.interp(q, s, v) for v in (X[ns], Z[ns], Y[ns], ww / 2))
    j = np.clip(np.searchsorted(s, q, side="right") - 1, 0, len(ns) - 2)
    free = ~(bridge[ns[j]] | bridge[ns[j + 1]])
    if k < 2:
        force = np.ones(len(q))
    else:  # quiet streets only where they lean or buckle, and beside main roads
        tx, tz = (np.gradient(x), np.gradient(z)) if len(q) > 1 else (np.zeros(1), np.zeros(1))
        l = np.maximum(np.hypot(tx, tz), 1e-6)
        ex, ez = -tz / l * h, tx / l * h
        bad = np.max([abs(base(x + ex * e, z + ez * e) - y) for e in (-1, 0, 1)], axis=0)
        force = np.maximum(ease((bad - .4) / .3) * (k < 3), ease((45 - main.query(np.c_[x, z])[0]) / 20))
        force = gaussian_filter1d(maximum_filter(force, 9), 3, mode="nearest")
    tx, tz = (np.gradient(x), np.gradient(z)) if len(q) > 1 else (np.zeros(1), np.zeros(1))
    l = np.maximum(np.hypot(tx, tz), 1e-6)
    P.append(np.c_[x, z, y, h, np.full(len(q), [4, 3, 2, 1][k]), force, -tz / l, tx / l][free])
across = np.concatenate(P)
roads = across[:, :6]
road_tree = cKDTree(roads[roads[:, 4] > 2][:, :2])
road_main = roads[roads[:, 4] > 2]

# Walls in one run wherever the pieces continue one another; `gap` marks stairs and paths through the parapet.
KIND = dict.fromkeys(["uR20160", "uR22860", "uL23790", "lL0", "lL1455", "lL2800", "lR0"], 1) | {"lR2790": 2}  # solid parapet, railing
runs = []
for e, parts in walls:
    for p in parts:
        if runs and e["bank"] == runs[-1]["bank"] and math.dist(runs[-1]["p"][-1], p[0]) < 60:
            if math.dist(runs[-1]["p"][-1], p[0]) > 1:
                runs[-1]["gap"].append((runs[-1]["p"][-1], p[0]))
            runs[-1]["p"] += [list(q) for q in p]
        else:
            runs.append(dict(bank=e["bank"], p=[list(q) for q in p], gap=[]))
        runs[-1].setdefault("kinds", []).append((KIND.get(e["id"], 0), list(p[0])))
seg_a, seg_b, seg_run, seg_end = [], [], [], []
for n, r in enumerate(runs):
    line = shapely.LineString(r["p"]).simplify(.4)
    s = np.arange(0, line.length, 5)
    r["line"] = p = shapely.get_coordinates(shapely.line_interpolate_point(line, np.r_[s, line.length]))
    c = middle_points[mid_tree.query(p)[1]]
    t = np.gradient(p, axis=0)
    t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]
    toward = np.sign(np.median((c - p)[:, 0] * -t[:, 1] + (c - p)[:, 1] * t[:, 0]))
    r["land"] = np.c_[t[:, 1], -t[:, 0]] * toward
    L = level[mid_tree.query(p)[1]]
    d, j = road_tree.query(p)
    inland = base(*(p + r["land"] * 14).T)
    top = np.where(d < 45, road_main[j, 2], np.maximum(inland, L + 1.5))
    r["top"] = np.maximum(gaussian_filter1d(top, 5, mode="nearest"), L + 1.2)
    r["level"] = L
    seg_a.append(p[:-1]), seg_b.append(p[1:]), seg_run.append(np.full(len(p) - 1, toward))
    end = np.zeros((len(p) - 1, 2), bool)
    end[0, 0] = end[-1, 1] = True
    seg_end.append(end)
    print(r["bank"], len(p) * 5, "m, top above water", np.percentile(r["top"] - L, [5, 50, 95]).round(1), "gaps", len(r["gap"]))
seg_a, seg_b, seg_side, seg_end = map(np.concatenate, (seg_a, seg_b, seg_run, seg_end))
seg_tree = cKDTree((seg_a + seg_b) / 2)


def beside_wall(q):
    """Metres to the nearest wall, positive on land, 99 where there is none."""
    d, j = seg_tree.query(q, k=6, distance_upper_bound=60)
    out, best = np.full(len(q), 99.), np.full(len(q), 1e9)
    for c in range(6):
        ok = np.isfinite(d[:, c])
        jj = np.where(ok, j[:, c], 0)
        a, e = seg_a[jj], seg_b[jj] - seg_a[jj]
        t = ((q - a) * e).sum(1) / (e * e).sum(1)
        off = q - a - e * np.clip(t, 0, 1)[:, None]
        dist = np.where(ok, np.hypot(*off.T), 1e9)
        side = -np.sign((e[:, 0] * off[:, 1] - e[:, 1] * off[:, 0]) * seg_side[jj])
        past = (t < 0) & seg_end[jj, 0] | (t > 1) & seg_end[jj, 1]
        better = dist < best - 1e-6
        best = np.where(better, dist, best)
        out = np.where(better, np.where(past, 99., side * dist), out)
    return out


stones = np.concatenate([np.c_[r["line"], r["top"], np.full(len(r["line"]), 1.), np.full(len(r["line"]), 4), np.ones(len(r["line"]))] for r in runs])
P = np.concatenate([roads, stones])

# ---- railways that come out from under a street (site/underpass.js): a cutting that rises to the natural ground
GRADE, REACH = .022, 330.  # metres per metre, metres of track
rails = []
for m, c in enumerate(CUTS):
    for line in c["lines"]:
        p = np.array(line)
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        q = np.arange(0, min(REACH, s[-1]), 2.5)
        rails.append(np.c_[np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1]), c["y"] + np.maximum(0, q - c["open"]) * GRADE, np.full(len(q), m)])
rails = np.concatenate(rails)

# ---- the fine field
nx, nz = (NX - 1) * F + 1, (NZ - 1) * F + 1
want = np.zeros((nz, nx), bool)
tracks = np.concatenate([np.c_[np.interp(np.arange(0, s[-1] + 2.5, 5), s, q[:, 0]), np.interp(np.arange(0, s[-1] + 2.5, 5), s, q[:, 2])]
                         for r in R if r["k"] == 5 and len(r["br"]) > 1 for q in [np.array(r["c"]).reshape(-1, 3)] for s in [np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, [0, 2]], axis=0).T))]]])
tracks = tracks[cKDTree(np.array([c[6:8] for c in over_road + over_rail])).query(tracks)[0] < 490]  # room for banks and cuttings
for reach, pts in ((4, P[P[:, 5] > .02][:, :2]), (8, stones[:, :2]), (6, np.concatenate(banks)), (4, rails[:, :2]), (4, tracks)):
    i, j = np.round((pts[:, 0] - X0) / D).astype(int), np.round((pts[:, 1] - Z0) / D).astype(int)
    for a in range(-reach, reach + 1):
        for b in range(-reach, reach + 1):
            want[np.clip(j + b, 0, nz - 1), np.clip(i + a, 0, nx - 1)] = True
box = river.bounds
jj, ii = np.mgrid[int((box[1] - Z0) / D):min(nz, int((box[3] - Z0) / D) + 2), int((box[0] - X0) / D):min(nx, int((box[2] - X0) / D) + 2)]
inside = shapely.contains_xy(river, X0 + ii * D, Z0 + jj * D)
want[jj[inside], ii[inside]] = True
jj, ii = np.where(want)
Q = np.c_[X0 + ii * D, Z0 + jj * D]
ground = base(*Q.T)
P = P[P[:, 5] > .02]
d, q = cKDTree(P[:, :2]).query(Q, k=12, workers=4)
gap = np.maximum(d - P[q, 3], 0)
weight = P[q, 4] / (gap + .6) ** 4 / (d + 2)
weight /= weight.sum(1)[:, None]
blend = ease(1 - (gap.min(1) - D * 1.1) / 12) * (weight * P[q, 5]).sum(1)
s = beside_wall(Q)
road_gap = road_tree.query(Q)[0]
blend = np.maximum(blend, np.where((s > 0) & (s < 60), ease((62 - s - road_gap) / 14), 0))
fine = ground * (1 - blend) + (weight * P[q, 2]).sum(1) * blend
# Close to each other, streets at different heights would mix: fit the points so that every surface lies level.
slot = np.full((nz, nx), -1)
slot[jj, ii] = np.arange(len(Q))
S = across[across[:, 5] > .3]
e = np.repeat([-1., -.5, 0, .5, 1.], len(S)) * np.tile(S[:, 3], 5)
sx, sz = (np.tile(S[:, 0], 5) + e * np.tile(S[:, 6], 5) - X0) / D, (np.tile(S[:, 1], 5) + e * np.tile(S[:, 7], 5) - Z0) / D
i, j = np.floor(sx).astype(int), np.floor(sz).astype(int)
u, v = sx - i, sz - j
up = u + v > 1
corner = np.stack([slot[j + up, i + up], slot[j, i + 1], slot[j + 1, i]], 1)
share = np.stack([np.where(up, u + v - 1, 1 - u - v), np.where(up, 1 - v, u), np.where(up, 1 - u, v)], 1)
g = beside_wall(np.c_[X0 + sx * D, Z0 + sz * D])
ok = (corner >= 0).all(1) & ~((g < 0) & (g > -60))
force = (np.tile(S[:, 5] * S[:, 4] / 4, 5))[ok]
q = np.arange(ok.sum())
A = coo_matrix(((share[ok] * force[:, None]).ravel(), (np.repeat(q, 3), corner[ok].ravel())), shape=(len(q), len(Q))).tocsr()
M = (A.T @ A + diags(np.full(len(Q), .04))).tocsr()
fix, info = cg(M, A.T @ (force * np.tile(S[:, 2], 5)[ok] - A @ fine), rtol=1e-3, maxiter=600, M=diags(1 / M.diagonal()))
print("fit", info, "changed p50/99/max", np.percentile(abs(fix[abs(fix) > .01]), [50, 99, 100]).round(2))
fine += np.clip(fix, -4, 4)
calm = 1 - ease(1 - np.maximum.reduce([HEROES[0] - Q[:, 0], Q[:, 0] - HEROES[1], HEROES[2] - Q[:, 1], Q[:, 1] - HEROES[3]]) / 40)
calm *= 1 - ease(1 - np.maximum.reduce([AVENUE[0] - Q[:, 0], Q[:, 0] - AVENUE[1], AVENUE[2] - Q[:, 1], Q[:, 1] - AVENUE[3]]) / 40)
fine = ground + (fine - ground) * calm

# River bed, and banks that keep above the water.
L = level[mid_tree.query(Q)[1]]
wd, bank = wet(*Q.T), cKDTree(np.concatenate(banks)).query(Q)[0]
drawn = shapely.contains_xy(river, *Q.T)
water = (drawn & ~((s > 0) & (s < 60)) | (s < 0)) & ~((s == 99) & (gap.min(1) < 4))
fine = np.where(water & ~((s < 0) & (s > -12)), L - np.clip(.4 + .2 * np.where(drawn, bank, 6), .4, 2.2), fine)
fine = np.where(~water & (drawn | (bank < 50)), np.maximum(fine, L + .3 + np.minimum(bank, 25) * .02), fine)
zone = drawn | (bank < 14) | (s < 12)

# The railway cuttings: level under the tracks, then a grass bank that stops short of any street.
rd, rj = cKDTree(rails[:, :2]).query(Q, k=8)
floor = (rails[rj, 2] + np.maximum(0, rd - 8.5) * .85).min(1)
main_gap, mj = road_tree.query(Q)
floor = np.maximum(floor, fine - np.maximum(0, main_gap - roads[roads[:, 4] > 2][mj, 3] - 8.5) * 2)
lift = np.full(len(Q), -np.inf)
for m, c in enumerate(CUTS):  # solid ground above the covered part
    v = (Q - c["mouth"]) @ c["out"]
    u = (Q - c["mouth"]) @ [-c["out"][1], c["out"][0]]
    u *= -1 if m % 2 == 0 else 1  # sideways is measured the same way at both ends
    v -= c["skew"] * u * (-1 if m % 2 == 0 else 1)
    floor = np.where((v < min(5.5, c["open"] - 7)) & (v > -40) & (np.hypot(*(Q - c["mouth"]).T) < 60), np.inf, floor)
    top = c["cover"] - np.maximum(0, abs(u) - c["half"] - 8) * .8 - np.maximum(0, v - 1) * .8
    lift = np.where((v > -c["length"] / 2 - 4) & (v < 5.5) & (abs(u) < c["half"] + 16), np.maximum(lift, top), lift)
print("railway cuttings", int((floor < fine - .05).sum()), "points, deepest", round(float((fine - np.minimum(fine, floor)).max()), 1))
fine = np.maximum(np.minimum(fine, floor), lift)
scope = dict(globals())  # names of its own
exec(compile(Path(__file__).with_name("railbeds.py").read_text(), "railbeds.py", "exec"), scope)
fine = scope["fine"]

delta = np.zeros((nz, nx), np.int32)
delta[jj, ii] = np.round((fine - ground) * 25).astype(int)
strong = np.zeros((nz, nx), bool)
strong[jj, ii] = (abs(fine - ground) > .22) | zone
delta[~maximum_filter(strong, 3)] = 0
delta[0], delta[-1], delta[:, 0], delta[:, -1] = 0, 0, 0, 0
wall = np.full((nz, nx), 127, np.int32)
wall[jj, ii] = np.clip(np.round(s * 8), -126, 126)
grid = lambda mask: np.logical_or.reduce([mask[b:nz - F + b:F, a:nx - F + a:F] for a in range(F + 1) for b in range(F + 1)])
wetness, zones = np.zeros((nz, nx), bool), np.zeros((nz, nx), bool)
wetness[jj, ii], zones[jj, ii] = water, zone
cells_wall = maximum_filter(grid(wall <= 0), 3)
cells_wall &= ~np.logical_not(grid(abs(wall) < 126))
cells_river = grid(zones) | cells_wall
cells_water = grid(wetness)
cells = grid(delta != 0) | cells_river
flags = np.where(cells_wall, 2, 0) + cells_river + cells_water * 4
own = lambda f, cj, ci: np.stack([f[cj * F + b, ci * F + a] for b in range(F) for a in range(F)], 1)
cj, ci = np.where(cells)
number = cj * (NX - 1) + ci
cw = np.where(cells_wall)
nodes = np.zeros((NZ, NX), bool)
wj, wi = np.where(cells_water)
for a in (0, 1):
    for b in (0, 1):
        nodes[wj + a, wi + b] = True
nj, ni = np.where(nodes)
lev = np.round(level[mid_tree.query(np.c_[X0 + ni * G, Z0 + nj * G])[1]] * 100).astype(int)
h = own(delta, cj, ci)
h16 = np.diff(h, axis=1, prepend=0).astype("<i2")
blob = struct.pack("<III", len(number), len(cw[0]), len(ni)) + np.diff(number, prepend=0).astype("<u4").tobytes() + h16.T.tobytes() \
    + np.diff(nj * NX + ni, prepend=0).astype("<u4").tobytes() + lev.astype("<i4").tobytes() + own(wall, *cw).astype("<i1").tobytes() + flags[cj, ci].astype("u1").tobytes()
Path("site/data/ground.txt").write_bytes(base64.b64encode(gzip.compress(blob, 9)))
print(len(number), "fine cells,", len(cw[0]), "with a wall,", cells_water.sum(), "of water;", Path("site/data/ground.txt").stat().st_size, "bytes")

# ---- walls as drawn: [bank, x, z, top, water level, 0...] every few metres, with breaks in the parapet
out = []
for r in runs:
    p, L2 = r["line"], r["level"]
    keep = [0]
    for i in range(1, len(p) - 1):
        a, b = p[keep[-1]], p[i + 1]
        dev = abs((p[i] - a)[0] * (b - a)[1] - (p[i] - a)[1] * (b - a)[0]) / max(math.dist(a, b), .1)
        if dev > .12 or i - keep[-1] > 4:
            keep.append(i)
    keep.append(len(p) - 1)
    out.append([0 if r["bank"] == "left" else 1, int(np.sign((r["land"][5] @ [-(p[6] - p[5])[1], (p[6] - p[5])[0]]))),
                [round(float(v), 2) for i in keep for v in (*p[i], r["top"][i], L2[i], 0)],
                [round(float(v), 1) for g in r["gap"] for q in g for v in q], [[i, *(round(float(v), 1) for v in q)] for i, q in r["kinds"]]])
Path("site/data/river.js").write_text("// Generated by source/ground.py: [bank (0 left), land side, x, z, top, water level, 0..., gaps in the parapet, parapet kinds].\n"
                                      "export const walls=[\n" + ",\n".join(json.dumps(o, separators=(",", ":")) for o in out) + "\n];\n")

