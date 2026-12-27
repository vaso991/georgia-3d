# Schools and universities: fits the descriptions in research/education to the packed buildings and writes
# site/data/education.js, plus the heights and colours of buildings with a street through them in site/data/mapped.js.
# Usage: node source/education-dump.mjs <folder>, then python3 source/education.py <folder>. Needs Shapely 2.
import json, math, re, runpy, sys
from shapely.geometry import MultiPoint, Polygon, LineString, Point, box
from shapely.ops import linemerge, polygonize, unary_union, voronoi_diagram
from shapely.geometry.polygon import orient
from shapely.strtree import STRtree
from shapely import affinity
folder = sys.argv[1]
table = runpy.run_path('source/education-features.py'); SPEC, SKIP = table['MODELS'], table['SKIP']
listed = json.load(open('research/education/institutions.json'))['institutions']
described = {m['id']: m for m in json.load(open('research/education/models.json'))['models']}
buildings = json.load(open(folder + '/buildings.json')); streets = json.load(open(folder + '/streets.json'))
index = {(b['k'], b['q']): b for b in buildings}
def outline(b):
    p = Polygon(b['r'][0], b['r'][1:]); p = p if p.is_valid else p.buffer(0)
    return max(p.geoms, key=lambda g: g.area) if p.geom_type == 'MultiPolygon' else p
# Only what stands near a modelled building matters.
cell = lambda x, z: (int(x // 200), int(z // 200))
near = {(i + di, j + dj) for k in SPEC for b in [index[described[k]['building']['chunk'], described[k]['building']['index']]] for i, j in [cell(b['cx'], b['cz'])] for di in (-1, 0, 1) for dj in (-1, 0, 1)}
buildings = [b for b in buildings if cell(b['cx'], b['cz']) in near]
shapes = [Polygon(b['r'][0]).buffer(0) for b in buildings]
tree = STRtree(shapes)
lanes = [LineString([a[:2], b[:2]]).buffer(max(a[2], b[2]) + .4, 3) for s in streets for a, b in zip(s, s[1:]) if a[:2] != b[:2] and cell(*a[:2]) in near]; lane_tree = STRtree(lanes)
fronts = []
for f in ('markets', 'pharmacies', 'supermarkets', 'fastfood'):
    for m in re.finditer(r'\[[^\[\],]+,(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),([\d.]+),', open(f'site/data/{f}.js').read()):
        fronts.append(tuple(map(float, m.groups())))
assert len(fronts) > 2000, len(fronts)
ring = lambda r: [[round(x, 1), round(z, 1)] for x, z in list(r.coords)[:-1]]
pieces_of = lambda g: [p for p in ([g] if g.geom_type == 'Polygon' else getattr(g, 'geoms', [])) if p.geom_type == 'Polygon' and not p.is_empty]
polys = lambda g: [p for p in ([g] if g.geom_type == 'Polygon' else getattr(g, 'geoms', [])) if p.geom_type == 'Polygon' and p.area > 6]
def rings(p): p = orient(p, -1); return [ring(p.exterior), *(ring(r) for r in p.interiors)]  # walls on the right-hand side look out

def edges(p):
    p = orient(p, -1); out = []
    for r in (p.exterior,):
        c = list(r.coords)
        for (x0, z0), (x1, z1) in zip(c, c[1:]):
            l = math.hypot(x1 - x0, z1 - z0)
            if l > .5: out.append((x0, z0, x1, z1, l, -(z1 - z0) / l, (x1 - x0) / l))
    for e in out:  # check the side once
        mx, mz = (e[0] + e[2]) / 2 + e[5] * .3, (e[1] + e[3]) / 2 + e[6] * .3
        if e[4] > 3 and p.contains(Point(mx, mz)): return [(*q[:5], -q[5], -q[6]) for q in out]
    return out
def room(x, z, nx, nz, half, own):  # free depth in front of the entrance
    best = 14
    strip = Polygon([(x + nz * s * half + nx * d, z - nx * s * half + nz * d) for s, d in ((-1, .3), (1, .3), (1, 14), (-1, 14))])
    for i in lane_tree.query(strip):
        g = lanes[i].intersection(strip)
        for q in pieces_of(g): best = min(best, min((px - x) * nx + (pz - z) * nz for px, pz in q.exterior.coords) - .3)
    for i in tree.query(strip):
        if i == own: continue
        for q in pieces_of(shapes[i].intersection(strip)): best = min(best, min((px - x) * nx + (pz - z) * nz for px, pz in q.exterior.coords) - .3)
    return max(0, round(best, 1))
def street_side(p, es):  # for buildings without a known front: the long side nearest to a street
    def score(e):
        m = Point((e[0] + e[2]) / 2 + e[5], (e[1] + e[3]) / 2 + e[6]); i = lane_tree.nearest(m)
        return lanes[i].distance(m) - e[4] * .5
    return min((e for e in es if e[4] > 8), key=score)

def roof_planes(p, mansard):  # one sloping plane for every wall; the roof climbs with the distance to the nearest wall
    p = p.simplify(.3); deep, hi = 0, 60
    for _ in range(18):
        mid = (deep + hi) / 2; deep, hi = (deep, mid) if p.buffer(-mid).is_empty else (mid, hi)
    dots, wall = [], []
    for r in (p.exterior, *p.interiors):
        c = list(r.coords)
        for a, b in zip(c, c[1:]):
            l = math.dist(a, b); n = max(2, round(l / .7))
            for i in range(n): f = (i + .5) / n; dots.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)); wall.append((a, b))
    around = {}
    for g in voronoi_diagram(MultiPoint(dots), envelope=p.envelope.buffer(5)).geoms:
        for i in STRtree_dots(dots).query(g):
            if g.covers(Point(dots[i])): around.setdefault(wall[i], []).append(g); break
    lines = [p.boundary, *(unary_union(g).boundary for g in around.values())]
    if mansard and deep > 1.6: lines.append(p.buffer(-1.4, join_style='mitre').boundary)
    net = unary_union([g.intersection(p.buffer(.001)) for g in lines] + [p.boundary]); net = unary_union([net]); chains = linemerge(net)
    chains = [c.simplify(.45) for c in (chains.geoms if chains.geom_type == 'MultiLineString' else [chains])]
    out = [rings(q) for q in polygonize(unary_union(chains)) if q.area > .02 and p.buffer(.05).contains(q.representative_point())]
    return [round(deep, 1), out]
_tree = {}
def STRtree_dots(dots):
    if _tree.get('for') is not dots: _tree.update({'for': dots, 'tree': STRtree([Point(d) for d in dots])})
    return _tree['tree']

def tight(key, p):  # shops stand on the old wall line
    n = sum(p.buffer(1.2).contains(Point(x, z)) for x, z, *_ in fronts)
    if n: notes.append(f'{key}: set back 40 cm, {n} shops on its walls')
sites = {c['id']: (i, c) for i in listed for c in i['campuses']}
position = {id(b): n for n, b in enumerate(buildings)}
models, replaced, changed, notes = [], [], {}, []
for key, s in SPEC.items():
    m = described[key]; inst, campus = sites[key]; b = index[m['building']['chunk'], m['building']['index']]; p = outline(b); own = position[id(b)]
    if key in table['TIGHT']: p = max(polys(p.buffer(-.4, join_style='mitre')), key=lambda g: g.area); assert not b['open']; tight(key, p)
    H = s.get('h') or m['approx_height_m']; floors = s.get('fl') or m['floors']; es = edges(p)
    bearing = s.get('b', (m['main_front'] or {}).get('bearing_deg'))
    if bearing is None: e = street_side(p, es); nx, nz = e[5], e[6]; notes.append(f'{key}: front not known, side nearest to a street used')
    else: nx, nz = math.sin(math.radians(bearing)), -math.cos(math.radians(bearing))
    c = p.centroid; U = lambda x, z: (x - c.x) * nz - (z - c.y) * nx; V = lambda x, z: (x - c.x) * nx + (z - c.y) * nz
    facing = [e for e in es if e[5] * nx + e[6] * nz > .8]
    if 'u' in s:  # first wall met from outside
        u = s['u']; hit = [e for e in facing if min(U(*e[:2]), U(*e[2:4])) - .1 <= u <= max(U(*e[:2]), U(*e[2:4])) + .1]
        e = max(hit or facing, key=lambda e: V((e[0] + e[2]) / 2, (e[1] + e[3]) / 2))
        ua, ub = U(*e[:2]), U(*e[2:4]); t = min(.92, max(.08, (u - ua) / (ub - ua)))
    else:
        front = max(V((e[0] + e[2]) / 2, (e[1] + e[3]) / 2) for e in facing)
        e = max(facing, key=lambda e: e[4] - .35 * (front - V((e[0] + e[2]) / 2, (e[1] + e[3]) / 2))); t = .5
        if key != 'uni-sou-1' and e[4] > 70: t = .5
    # Keep the entrance away from shops on the same wall.
    nx, nz, L = e[5], e[6], e[4]; busy = []
    for fx, fz, fa, fw in fronts:
        d = (fx - e[0]) * nx + (fz - e[1]) * nz; q = ((fx - e[0]) * (e[2] - e[0]) + (fz - e[1]) * (e[3] - e[1])) / L
        if abs(d) < 1.2 and -fw / 2 < q < L + fw / 2: busy.append((q - fw / 2, q + fw / 2))
    spots = sorted((abs(q / L - t), q) for q in [t * L, *(i * .5 for i in range(4, int(L * 2) - 3))] if not any(a - 2.2 < q < z + 2.2 for a, z in busy))
    if busy: notes.append(f'{key}: {len(busy)} shops on the front, entrance moved {abs(spots[0][1] - t * L):.1f} m' if spots else f'{key}: shops fill the front, no entrance')
    q = spots[0][1] if spots else None; door = q if q is not None else t * L
    x, z = e[0] + (e[2] - e[0]) * door / L, e[1] + (e[3] - e[1]) * door / L
    left, right = door, L - door
    if (e[2] - e[0]) * nz - (e[3] - e[1]) * nx < 0: left, right = right, left  # as seen from the street
    if 'at' in s:  # a rounded front: the point and half its width are given
        x, z, left = s['at']; right = left; nx, nz = math.sin(math.radians(bearing)), -math.cos(math.radians(bearing))
    free = room(x, z, nx, nz, 1.8, own); wide = 1.8  # depth at the door, and the width over which most of it is free
    for half in (3, 4.5, 6, 8, 10, 13, 16):
        if room(x, z, nx, nz, half, own) >= min(free, 3.5) - .05: wide = half
        else: break
    if 'free' in s: free, wide = s['free'], left  # only the footpath to the door is in the way
    # Pieces of different height; each stands on the ground, or on the building when a street runs through it.
    a = math.atan2(nx, nz); fu, fv = math.sin(math.radians(bearing)) if bearing is not None else nx, -math.cos(math.radians(bearing)) if bearing is not None else nz
    rest, pieces = p, []
    for u0, u1, v0, v1, fl, h in s.get('parts', []):
        r = Polygon([(c.x + fv * u + fu * v, c.y - fu * u + fv * v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])
        for g in polys(p.intersection(r)): pieces.append((g, fl, h))
        rest = rest.difference(r)
    if not b['open']: pieces = [(g, floors, H) for g in polys(rest)] + pieces
    parts = []
    for g, fl, h in pieces:
        g = g.simplify(.12); rs = rings(g); blind = []; n = 0
        for r in rs:
            for i, (x0, z0) in enumerate(r):
                x1, z1 = r[(i + 1) % len(r)]; l = math.hypot(x1 - x0, z1 - z0) or 1; ox, oz = -(z1 - z0) / l, (x1 - x0) / l
                if g.contains(Point((x0 + x1) / 2 + ox * .3, (z0 + z1) / 2 + oz * .3)): ox, oz = -ox, -oz
                hits = 0
                for f in (.25, .5, .75):
                    pt = Point(x0 + (x1 - x0) * f + ox * .9, z0 + (z1 - z0) * f + oz * .9)
                    hits += any(j != own and buildings[j]['h'] > h * .6 and shapes[j].contains(pt) for j in tree.query(pt)) or any(o is not g and k >= h and o.contains(pt) for o, _, k in pieces)
                if hits >= 2: blind.append(n)
                n += 1
        part = dict(rings=rs, fl=fl, h=h)
        if blind: part['blind'] = blind
        if s['r'] != 'flat': part['roof'] = roof_planes(g, s['r'] == 'mansard')
        parts.append(part)
    row = {k: s[k] for k in ('w', 't', 'rc', 'cor', 'a', 'pan', 'band', 'frames', 'brick', 'cren', 'gothic', 'dormers', 'eave', 'strips', 'sy', 'sw', 'sv', 'su', 'sg', 'sc', 'top') if k in s}
    if s['r'] == 'flat' and s.get('rc') == 0x7b6d62: del row['rc']  # the brown of the pitched roofs
    colour = int(m['wall']['hex'][1:], 16)
    row.update(id=key, x=round(x, 2), z=round(z, 2), angle=round(a, 4), left=round(left, 1), right=round(right, 1), room=free, wide=wide * 2, wall=colour, lift=s['lift'], roof=s['r'], h=H, fl=floors, f=s['f'] if q is not None else [], parts=parts)
    if inst['category'] in ('public_school', 'private_school', 'vocational_college') or 'sign' in s:
        n = re.search(r'№\s*(\d+)', inst['name_en'])
        row['sign'] = s.get('sign', f'№{n[1]} საჯარო სკოლა' if n and 'Public' in inst['name_en'] else inst['name_ka'] or inst['name_en'])
    if row.get('sign') is False: del row['sign']
    if b['open']:
        row['top'], row['title'] = b['gd'], row.get('top'); row['open'] = 1; row['base'] = b['gd']; del row['top']
        if not row['title']: del row['title']
        rgb = [colour >> 16, colour >> 8 & 255, colour & 255]; grey = rgb[0] * .3 + rgb[1] * .59 + rgb[2] * .11; rgb = [round(v + (grey - v) * .2) for v in rgb]; changed.setdefault(b['k'], {})[str(b['q'])] = dict(shape='flat' if s['r'] == 'flat' else 'hipped', color=rgb, h=H)
    else: replaced.append([round(b['cx'], 2), round(b['cz'], 2)])
    models.append(row)

kinds = {'university': 0, 'public_school': 1, 'private_school': 2, 'vocational_college': 3}
places = []
at = {m['id']: m for m in models}
for i in listed:
    for c in i['campuses']:
        if c.get('x') is None: continue
        m = at.get(c['id']); extra = c['name_en'] if len(i['campuses']) > 1 and c['name_en'] else ''
        places.append([kinds[i['category']], i['name_en'], i['name_ka'] or '', extra or '', c['address_en'] or '', m['x'] if m else round(c['x'], 1), m['z'] if m else round(c['z'], 1), models.index(m) if m else -1])
dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
with open('site/data/education.js', 'w') as f:
    f.write('// Generated by source/education.py. Outlines: OpenStreetMap contributors (ODbL) and Overture.\n')
    f.write('// Outlines hidden in favour of a model.\nexport const replaced=' + dump(replaced) + ';\n')
    f.write('// Kind (0 university, 1 public, 2 private school, 3 college), names, building, address, x, z, model.\nexport const sites=[\n' + ',\n'.join(map(dump, places)) + '];\n')
    f.write('export const models=[\n' + ',\n'.join(map(dump, models)) + '];\n')
text = open('site/data/mapped.js').read(); m = re.search(r'export const attributes = (\{.*\});', text); data = json.loads(m[1])
for k, v in changed.items():
    for q, d in v.items(): data.setdefault(k, {})[q] = d
open('site/data/mapped.js', 'w').write(text[:m.start(1)] + json.dumps(data, separators=(',', ':')) + text[m.end(1):])
print(len(models), 'models', len(replaced), 'replaced', sum(map(len, changed.values())), 'with a street through them', len(places), 'sites'); print('\n'.join(notes))
print('little room:', [(m['id'], m['room']) for m in models if m['room'] < 2])
