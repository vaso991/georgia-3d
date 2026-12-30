"""Part of ground.py: railways that cross a street on another level, with the banks and cuttings that take them there.

Uses the street heights Y and the ground `fine` at the points Q; changes `fine` and writes site/data/railbeds.js.
"""
from scipy.sparse.csgraph import dijkstra

REACH_, STEEP = 420., .9  # metres of track that may leave the ground; metres down for each metre out on a bank
FINE = np.full((nz, nx), np.nan)
FINE[jj, ii] = fine


def surface(x, z, field=FINE):
    """The ground as drawn: fine cells where they exist, the coarse terrain elsewhere."""
    u, v = (np.asarray(x) - X0) / D, (np.asarray(z) - Z0) / D
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    u, v = u - i, v - j
    a, b, c, e = field[j, i], field[j, i + 1], field[j + 1, i], field[j + 1, i + 1]
    y = np.where(u + v <= 1, a + (b - a) * u + (c - a) * v, e + (c - e) * (1 - u) + (b - e) * (1 - v))
    return np.where(np.isnan(y), base(x, z), y)


# ---- track stations, shared where tracks meet
rail_at, own_ = {}, {}
rx, rz, rdeck, redge = [], [], [], []
for n, r in enumerate(R):
    if r["k"] == 5 and len(r["br"]) > 1:
        q = np.array(r["c"]).reshape(-1, 3)
        own_[n] = []
        for j in range(len(q)):
            k = (round(q[j, 0] * 4), round(q[j, 2] * 4))
            if k not in rail_at:
                rail_at[k] = len(rx)
                rx.append(q[j, 0]), rz.append(q[j, 2]), rdeck.append(0.)
            a = rail_at[k]
            if r["br"][j] == 1:
                rdeck[a] = max(rdeck[a], q[j, 1])
            if own_[n] and own_[n][-1] != a:
                redge.append((own_[n][-1], a))
            own_[n].append(a)
rx, rz, rdeck, redge = map(np.array, (rx, rz, rdeck, redge))
M_, XY = len(rx), np.c_[rx, rz]
length = np.maximum(.5, np.hypot(*(XY[redge[:, 0]] - XY[redge[:, 1]]).T))
now = np.maximum(surface(rx, rz), rdeck)

# What has to pass where: each crossing pins the track, between its two stations.
pins = []
street = lambda i, j, g: Y[points[i][j - 1]] * (1 - g) + Y[points[i][j]] * g
for n, m, f, i, j, g, x, z in over_road:
    pins.append((own_[n][m - 1], own_[n][m], f, street(i, j, g) + OVER_ROAD))
for n, m, f, i, j, g, x, z, cut in over_rail:
    pins.append((own_[n][m - 1], own_[n][m], f, street(i, j, g) - OVER_RAIL if i in points else float(base(x, z)) - cut))
apart = cKDTree(np.array([c[6:8] for c in over_road + over_rail]))
flat = [(own_[n][m - 1], own_[n][m], f, street(i, j, g) if i in points else float(surface(x, z))) for n, m, f, i, j, g, x, z in level_ if i in points and apart.query([x, z])[0] > 60]
under = np.unique([[c[0] for c in pins], [c[1] for c in pins]])

near_pairs = cKDTree(XY).query_pairs(6.5, output_type="ndarray")
gap_ = np.hypot(*(XY[near_pairs[:, 0]] - XY[near_pairs[:, 1]]).T)
graph = coo_matrix((np.r_[length, gap_ + .1], (np.r_[redge[:, 0], near_pairs[:, 0]], np.r_[redge[:, 1], near_pairs[:, 1]])), shape=(M_, M_)).tocsr()
along = dijkstra(graph, directed=False, indices=under, min_only=True, limit=REACH_ + 200)

# The same tension as in the streets, but railways bend far less; neighbouring tracks lie level.
rows_, cols_, vals_, count_ = [], [], [], 0
near_ = np.zeros(M_)
np.add.at(near_, redge.ravel(), np.repeat(length / 2, 2))
links_ = collections.defaultdict(list)
for (a, b), l in zip(redge, length):
    links_[a].append((b, l)), links_[b].append((a, l))
for a, L_ in links_.items():
    for s_, (b, h1) in enumerate(L_):
        for c, h2 in L_[:s_]:
            if (XY[b] - XY[a]) @ (XY[c] - XY[a]) < -.8 * h1 * h2:
                s = 110 ** 2 / math.sqrt(8) * math.sqrt((h1 + h2) / 2) * 2 / (h1 + h2) * .35
                rows_ += [count_] * 3
                cols_ += [b, a, c]
                vals_ += [s / h1, -s * (1 / h1 + 1 / h2), s / h2]
                count_ += 1
for (a, b), d_ in zip(near_pairs, gap_):
    if along[a] < REACH_ + 100:
        rows_ += [count_] * 2
        cols_ += [a, b]
        vals_ += [30 / max(d_, 2), -30 / max(d_, 2)]
        count_ += 1
goal_ = [0.] * count_
for a, b, f, y in pins:
    rows_ += [count_] * 2
    cols_ += [a, b]
    vals_ += [200 * (1 - f), 200 * f]
    goal_.append(200 * y)
    count_ += 1
for a, b, f, y in flat:  # level crossings stay level
    if along[a] < REACH_:
        rows_ += [count_] * 2
        cols_ += [a, b]
        vals_ += [12 * (1 - f), 12 * f]
        goal_.append(12 * y)
        count_ += 1
A = coo_matrix((vals_, (rows_, cols_)), shape=(count_, M_)).tocsr()
weight_ = np.maximum(near_, .5) / 8 * np.where(along < REACH_, .03 + ease((along - 120) / (REACH_ - 120)), 300)
in_cut = np.zeros(M_, bool)  # tracks already placed by the underpasses keep their level
dc, jc = cKDTree(rails[:, :2]).query(XY)
in_cut = (dc < 1.5) & (rails[jc, 2] < base(rx, rz) + .3)
weight_[in_cut] = 300
want_y = np.where(in_cut, rails[jc, 2], now)
before, raise_ = fine.copy(), {}
for turn in range(4):
    B_ = vstack([A, coo_matrix((np.full(len(raise_), 25.), (np.arange(len(raise_)), list(raise_))), shape=(len(raise_), M_))]).tocsr() if raise_ else A
    M = (B_.T @ B_ + diags(weight_)).tocsr()
    high, info = cg(M, B_.T @ np.r_[goal_, [25 * v for v in raise_.values()]] + weight_ * want_y, x0=want_y, rtol=1e-8, maxiter=20000, M=diags(1 / M.diagonal()))
    high = now + (high - now) * ease((REACH_ + 60 - np.minimum(along, REACH_ + 60)) / 120)
    high[in_cut] = now[in_cut]
    grade = abs(high[redge[:, 0]] - high[redge[:, 1]]) / length
    g_old = abs(now[redge[:, 0]] - now[redge[:, 1]]) / length
    sel = (along[redge] < REACH_).all(1) & (length > 2)
    print("tracks", info, "pins off by", np.round(max(abs(high[a] * (1 - f) + high[b] * f - y) for a, b, f, y in pins), 2),
          "grade p50/95/max", np.percentile(grade[sel], [50, 95, 100]).round(3), "was", np.percentile(g_old[sel], [50, 95, 100]).round(3))
    moved = (along < REACH_ + 60) & (abs(high - now) > .12) & ~in_cut

    # ---- samples every 2.5 m: open decks where a street or a mapped bridge is below, solid banks elsewhere
    beds, samples = {}, []
    street_tree, street_half = cKDTree(across[:, :2]), across[:, 3]
    for n, ns in own_.items():
        ns = np.array(ns)
        if not moved[ns].any():
            continue
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(XY[ns], axis=0).T))]
        q = np.arange(0, s[-1] + 1, 2.5)
        x, z, y, m = (np.interp(q, s, v) for v in (rx[ns], rz[ns], high[ns], moved[ns].astype(float)))
        open_ = np.interp(q, s, np.array(R[n]["br"], float) == 1) > .5
        samples.append(np.c_[x, z, y, open_, q, np.full(len(q), n)][m > .01])
    samples = np.concatenate(samples)

    # Banks and cuttings stay clear of every street; where there is no room the track stands between walls.
    tree_ = cKDTree(samples[:, :2])
    covered = cKDTree([c["mouth"] for c in CUTS]).query(Q)[0] < 62  # ground.py has shaped the ground at the underpasses
    local_ = np.where((tree_.query(Q, distance_upper_bound=40, workers=4)[0] < 40) & ~covered)[0]
    Q_, fine_ = Q[local_], before[local_]
    d1, j1 = tree_.query(Q_, k=10)
    sd, sj = street_tree.query(Q_)
    room = sd - street_half[sj]
    crest = np.where(samples[j1, 3] > .5, -np.inf, samples[j1, 2] - .12 - np.maximum(0, d1 - 2) * STEEP).max(1)
    crest = np.minimum(crest, across[sj, 2] + np.maximum(0, room - 7.6) * STEEP)
    other = np.array([a for a in range(M_) if not moved[a] and not (along[a] < 1e9 and in_cut[a])])
    od, oj = cKDTree(XY[other]).query(Q_)
    crest = np.minimum(crest, now[other[oj]] + np.maximum(0, od - 8) * STEEP)
    bed = (samples[j1, 2] + np.where(samples[j1, 3] > .5, np.inf, np.maximum(0, d1 - 7.6) * 1.3)).min(1)
    ramp = set()   # street points beside a raised bridge: they keep their own level above the cutting
    for i in points:
        b_ = [a in risen for a in points[i]]
        if any(b_):
            p_ = np.array([[X[a], Z[a]] for a in points[i]])
            s_ = np.r_[0, np.cumsum(np.hypot(*np.diff(p_, axis=0).T))]
            for j in range(len(b_)):
                if not b_[j] and min(abs(s_[j] - s_[k]) for k in range(len(b_)) if b_[k]) < 30 and not bridge[points[i][j]]:
                    ramp.add((i, j))
    ramp_xy = np.array([[X[points[i][j]], Z[points[i][j]]] for i, j in ramp])
    keep_ = cKDTree(ramp_xy).query(roads[roads[:, 4] > 1][:, :2])[0] > 7 if len(ramp_xy) else slice(None)
    kept = roads[roads[:, 4] > 1][keep_]
    kd, kj = cKDTree(kept[:, :2]).query(Q_)
    bed = np.maximum(bed, fine_ - np.maximum(0, kd - kept[kj, 3] - np.where(kept[kj, 4] > 2, 4, 2)) * 4)
    fine = before.copy()
    fine[local_] = np.minimum(np.maximum(fine_, crest), np.maximum(bed, crest))
    FINE[jj, ii] = fine
    low_ = moved & (rdeck == 0) & (surface(rx, rz) > np.maximum(high, -1e9) + .08)
    print("  still below the ground:", low_.sum(), "deepest", round(float((surface(rx, rz) - high)[low_].max()), 2) if low_.any() else 0)
    if not low_.any():
        break
    for a in np.where(low_)[0]:  # a street close by holds the ground up, so the track climbs over
        raise_[a] = float(surface(rx[a], rz[a])) + .12
print("banks up to", (fine - before).max().round(1), "cuttings down to", (fine - before).min().round(1))

# ---- what the page needs: track and street heights that differ from the ground
last_ = {n: np.array([surface(rx[a], rz[a]) for a in ns]) for n, ns in own_.items() if moved[ns].any()}
for n, g_ in last_.items():
    ns = np.array(own_[n])
    y = np.maximum(high[ns], -1e9)
    state = np.where(np.array(R[n]["br"]) == 1, 1, np.where(y > g_ + .1, 4, np.where(y < g_ - .02, 2, 0)))
    state = np.where(moved[ns], state, 0)
    beds[n] = state, y
for i, ns in points.items():
    state = np.array([1 if a in risen else 4 if (i, j) in ramp and Y[a] > surface(X[a], Z[a]) + .1 else 0 for j, a in enumerate(ns)])
    if state.any():
        beds[i] = state, Y[ns]
track_y = lambda n, m, f: high[own_[n][m - 1]] * (1 - f) + high[own_[n][m]] * f
for i in sorted({c[3] for c in foot}):  # footbridges: level above the tracks, stairs down to the ends of the bridge
    q = np.array(R[i]["c"]).reshape(-1, 3)
    br = np.array(R[i]["br"]) == 1
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, [0, 2]], axis=0).T))]
    hits = [(s[c[4] - 1] + (s[c[4]] - s[c[4] - 1]) * c[5], track_y(c[0], c[1], c[2]) + 6.3) for c in foot if c[3] == i]
    top = max(h for _, h in hits)
    a, b = s[br][0], s[br][-1]
    y = np.where(br, np.maximum(q[:, 1], np.minimum(top, surface(q[:, 0], q[:, 2]) + .1 + np.minimum(s - a + (a == 0) * 0, b - s) * 1.1)), q[:, 1])
    beds[i] = np.where(br, 1, 0), y
    print("footbridge", i, "top", round(top, 1), "clear", [round(float(np.interp(t, s, y)) - h + 6.3, 1) for t, h in hits])
sunk_ = [(n, j) for n, (st, y) in beds.items() for j in np.where(st == 2)[0]]
print("track points still below the ground", len(sunk_), "deepest", max([round(float(last_[n][j] - beds[n][1][j]), 2) for n, j in sunk_ if n in last_] or [0]))
out = {}
for n, (state, y) in sorted(beds.items()):
    on = np.where(state > 0)[0]
    if len(on):
        a, b = on[0], on[-1]
        out[int(n)] = [int(a), "".join(map(str, state[a:b + 1])), [round(float(v) * 10) for v in y[a:b + 1]]]
Path("site/data/railbeds.js").write_text("// Generated by source/ground.py: road number -> [first point, one digit a point (0 on the ground, 1 bridge, 2 below ground, 4 between walls), heights in dm].\n"
                                         "export const beds={\n" + ",\n".join(f"{n}:{json.dumps(v, separators=(',', ':'))}" for n, v in out.items()) + "\n};\n")
print(len(out), "tracks and streets with heights of their own")
