import {educationPlaces,educationClear,educationShells,educationModels,buildEducation,educationDetails} from './education.js';
import {embassyPlaces,embassyClear,embassyShells,buildEmbassy} from './embassy.js';
import {m2Places,m2Clear,m2Shells,m2Parts,buildM2,detailM2} from './m2.js';
import {transitParts,transitClear} from './transit.js';
import {residencePlaces,residenceClear,residenceShells,residenceParts,buildResidences,detailResidences} from './residences.js';
import {sightPlaces,sightClear,sightShells,sightParts,buildSights,detailSights} from './sights.js';
import {mirtskhulavaPlaces,mirtskhulavaClear,mirtskhulavaShells,buildMirtskhulava} from './mirtskhulava.js';
import {fuelPlaces,fuelClear,buildFuel} from './fuel.js';
import {replaced as fuelShells, stations as fuelStations} from './data/fuel.js';
import {markets} from './data/markets.js';
import {pharmacies} from './data/pharmacies.js';
import {supermarkets} from './data/supermarkets.js';
import {fastfood} from './data/fastfood.js';
import {fastfoodPlaces,fastfoodClear,buildFastfood} from './fastfood.js';
import {supermarketPlaces,supermarketClear,buildSupermarkets} from './supermarkets.js';
import {pharmacyPlaces,pharmacyClear,buildPharmacies} from './pharmacies.js';
import {marketPlaces,marketClear,buildMarkets} from './markets.js';
import {groceryReplacements} from './data/grocers.js';
import {squareReplacements,parkClear} from './data/freedom.js';
import {buildSquare,squarePlaces} from './freedom.js';
// Landmarks modelled from photo references, on their mapped outlines.
import {replace} from './data/metro.js';
import {replaced} from './data/stationareas.js';
import {replaced as venueShells, yards as venueYards} from './data/venues.js';
import {replaced as bankShells, yards as bankYards, branches} from './data/banks.js';
import {buildBanks, bankPlaces, bankFronts, bankWalls} from './banks.js';
import {buildVenues, venuePlaces, venueWalls, venueFronts} from './venues.js';
import {buildMetro, metroPlaces, metroClear} from './metro.js';
import * as THREE from 'three';
import { buildInterchange, clearing as interchangeClear } from './heroes.js';
import { buildUnderpasses, underpassClear } from './underpass.js';
import { chronicle, heroes, freedom, davidTheBuilder, tigerAndYouth, tigerClear, tigerSpot } from './monuments.js';
import { places, replacements, clearings } from './places.js';
import { motherOfGeorgia } from './mother.js';
import { FOOT } from './foot.js';
import { more, PLACES2 } from './more.js';

// surface kinds, drawn by the landmark shader: 0 plain, 1 cut stone, 2 metal roof, 3 brick, 4 banded masonry, 5 curtain glass, 6 glazed tile, 7 pitch, 8 louvred glass
const S = 1, R = 2, B = 3, BAND = 4, GL = 5, TILE = 6, PITCH = 7, LOUV = 8;
const HONEY = 0xdcb680, HONEY2 = 0xe6c797, SLATE = 0x59646b, GOLD = 0xd9a62e, WHITE = 0xf0eee8, STEEL = 0xaab4ba, DARK = 0x222a30, WOOD = 0x5a3520, BRICK = 0xa4613f;
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;

export class Kit {
  // Vertices go into typed arrays that double when full: plain lists of numbers took several times the memory.
  constructor(T) { this.T = T; this.n = 0; this.P = new Float32Array(9e4); this.C = new Float32Array(9e4); this.M = new Float32Array(9e4); this.gpos = []; this.m = new THREE.Matrix4(); this.o = V(0, 0, 0); this.q = new THREE.Color(); }
  get pos() { return this.P.subarray(0, this.n); }
  get col() { return this.C.subarray(0, this.n); }
  get mat() { return this.M.subarray(0, this.n); }
  reserve(extra) {
    if (this.n + extra <= this.P.length) return;
    const size = Math.max(this.P.length * 2, this.n + extra);
    for (const key of ['P', 'C', 'M']) { const a = new Float32Array(size); a.set(this[key].subarray(0, this.n)); this[key] = a; }
  }
  at(x, z, rot = 0, y) { this.o.set(x, y ?? this.T.at(x, z), z); this.m.makeRotationY(rot).setPosition(this.o); return this; }
  sub(x, y, z, ry, fn) { const m = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(this); this.m.copy(m); return this; }
  add(g, c, mat = 0, glass) {
    g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(this.m); const a = g.attributes.position.array, q = this.q.set(c), o = this.o;
    if (glass) { for (let i = 0; i < a.length; i++) this.gpos.push(a[i]); return this; }
    this.reserve(a.length); const { P, C, M } = this, kind = this.dim ? mat + 20 : mat; let v = this.n; // +20: no floodlights at night
    for (let i = 0; i < a.length; i += 9) {
      const e = a[i + 3] - a[i], f = a[i + 4] - a[i + 1], h = a[i + 5] - a[i + 2], j = a[i + 6] - a[i], k = a[i + 7] - a[i + 1], l = a[i + 8] - a[i + 2], nx = f * l - h * k, ny = h * j - e * l, nz = e * k - f * j, n = Math.hypot(nx, ny, nz); if (n < 1e-7) continue;
      const flat = Math.abs(ny) > n * .93, w = Math.hypot(nx, nz) || 1, tx = flat ? 1 : -nz / w, tz = flat ? 0 : nx / w;
      for (let p = i; p < i + 9; p += 3) { const x = a[p] - o.x, z = a[p + 2] - o.z; P[v] = a[p]; P[v + 1] = a[p + 1]; P[v + 2] = a[p + 2]; C[v] = q.r; C[v + 1] = q.g; C[v + 2] = q.b; M[v] = kind; M[v + 1] = x * tx + z * tz; M[v + 2] = flat ? z : a[p + 1] - o.y; v += 3; }
    }
    this.n = v; return this;
  }
  box(w, h, d, x, y, z, c, m) { return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c, m); }
  cyl(r1, r0, h, x, y, z, c, n = 16, m) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c, m); }
  lathe(p, x, y, z, c, n = 20, m, glass) { return this.add(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n).translate(x, y, z), c, m, glass); }
  beam(a, b, r, c, n = 5) { const A = V(...a), W = V(...b), d = W.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return this.add(g.translate((A.x + W.x) / 2, (A.y + W.y) / 2, (A.z + W.z) / 2), c); }
  quads(rows, c, m, glass) { const p = []; for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) { const a = rows[i - 1][j - 1], b = rows[i][j - 1], e = rows[i][j], d = rows[i - 1][j]; p.push(...a, ...b, ...e, ...a, ...e, ...d); } return this.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), c, m, glass); }
  // openings: a dark reveal, with an optional raised surround. Faces +z.
  arch(w, h, x, y, z, c = DARK, m = 0, pt = false) { return this.add(new THREE.ShapeGeometry(archShape(w, h, pt), this.cs || 5).translate(x, y, z), c, m); }
  frame(w, h, t, d, x, y, z, c, m, pt = false) { const s = archShape(w + t * 2, h + t, pt); s.holes.push(archShape(w, h, pt)); return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: this.cs || 5 }).translate(x, y, z), c, m); }
  win(w, h, x, y, z, c, m, pt) { return this.arch(w, h, x, y, z + .05, DARK, 0, pt).frame(w, h, w * .18, .22, x, y, z, c, m, pt); }
  arcade(n, W, H, aw, ah, d, x, y, z, c, m, pt) { const s = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(p => new THREE.Vector2(...p))); for (let i = 0; i < n; i++) s.holes.push(archShape(aw, ah, pt, -W / 2 + (i + .5) * W / n, .02)); return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(x, y, z), c, m); }
  // a hall with gabled ends and an overhanging roof; the ridge runs along x
  hall(L, W, h, rise, y, c, rc, m = S) {
    const s = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, h], [0, h + rise], [-W / 2, h]].map(p => new THREE.Vector2(...p))); this.add(new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }).translate(0, y, -L / 2).rotateY(PI / 2), c, m);
    const a = Math.atan2(rise, W / 2), l = Math.hypot(W / 2, rise) + .7; for (const e of [-1, 1]) this.add(new THREE.BoxGeometry(L + 1, .35, l).translate(0, .2, l / 2).rotateX(a).rotateY(e < 0 ? PI : 0).translate(0, y + h + rise, 0), rc, R); return this;
  }
  poly(rings, h, y, c, m, top, tm = R) { // footprint in world coordinates
    const P = r => r.map(p => new THREE.Vector2(p[0], -p[1])), s = new THREE.Shape(P(rings[0])); for (const r of rings.slice(1)) s.holes.push(new THREE.Path(P(r)));
    const k = this.m.clone(); this.m.makeTranslation(0, y, 0); this.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), c, m); if (top) this.add(new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(0, h + .05, 0), top, tm); this.m.copy(k); return this;
  }
  edges(ring, fn) { let A = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; A += p[0] * q[1] - q[0] * p[1]; }); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), s = Math.sign(A), nx = dz / l * s, nz = -dx / l * s; fn((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, l, Math.atan2(nx, nz), i); }); return this; }
  facade(ring, y, spec, min = 5, edgeCount = ring.length) { return this.edges(ring, (x, z, l, r, edge) => { if (edge >= edgeCount || l < min) return; const k = this.m.clone(); this.m.makeRotationY(r).setPosition(x, y, z); for (const f of spec) { const n = Math.floor(l / f.bay); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * f.bay; for (let j = 0; j < (f.n || 1); j++) f.arch ? this.win(f.w, f.h, u, f.y + j * (f.fh || 0), 0, f.c, f.m, f.pt) : this.box(f.w, f.h, .12, u, f.y + j * (f.fh || 0), .03, DARK, 0).box(f.w + .5, .25, .4, u, f.y + j * (f.fh || 0) - .25, .1, f.c, 0); } } this.m.copy(k); }); }
  band(ring, y, h, out, c, m) { return this.edges(ring, (x, z, l, r) => { const k = this.m.clone(); this.m.makeRotationY(r).setPosition(x, y, z); this.box(l + out * 1.6, h, out * 2, 0, 0, 0, c, m); this.m.copy(k); }); }
  cross(y, h, c = GOLD) { return this.box(h * .08, h, h * .08, 0, y, 0, c).box(h * .08, h * .08, h * .55, 0, y + h * .62, 0, c); }
  drum(r, h, y, n, c, m, wh = .66) { this.cyl(r, r, h, 0, y, 0, c, 32, m); for (let i = 0; i < n; i++) this.sub(0, y, 0, i / n * TAU, k => { k.win(r * .15, h * wh, 0, h * .16, r + .02, c, m); const a = TAU / n / 2; k.cyl(r * .045, r * .045, h * .86, Math.sin(a) * (r + .1), h * .04, Math.cos(a) * (r + .1), c, 6); }); return this.cyl(r * 1.1, r * 1.03, h * .07, 0, y + h * .93, 0, c, 32).cyl(r * 1.06, r * 1.06, h * .05, 0, y - .1, 0, c, 32); }
}
// Runs a builder for its signs alone, without making any walls.
class SignKit extends Kit {}
for (const part of ['add', 'box', 'cyl', 'lathe', 'beam', 'quads', 'arch', 'frame', 'win', 'arcade', 'hall', 'poly']) SignKit.prototype[part] = function () { return this; };
// Fronts that the viewer builds only around the camera: rows, position of x and z in a row, builder.
// The TBC head office is a whole building and always stays.
const buildSchoolDetails = (k, T, rows) => { k.dim = true; educationDetails(k, T, rows.map(r => r.model)); k.dim = false; };
const always = row => row[1] === 'tbcHead';
const streamed = [[branches.filter(r => !always(r)), 2, buildBanks], [markets, 1, buildMarkets], [pharmacies, 1, buildPharmacies], [supermarkets, 1, buildSupermarkets], [fastfood, 1, buildFastfood], [fuelStations, 1, buildFuel], [educationModels.map(m => Object.assign([m.id, m.x, m.z], { model: m })), 1, buildSchoolDetails], [m2Parts, 1, detailM2], [residenceParts, 1, detailResidences], [sightParts, 1, detailSights], ...transitParts];
export function shopCells(size) {
  const cells = new Map();
  streamed.forEach(([rows, at, build], kind) => {
    for (const row of rows) {
      const key = Math.floor(row[at] / size) + ',' + Math.floor(row[at + 1] / size);
      if (!cells.has(key)) cells.set(key, []);
      const cell = cells.get(key);
      if (cell.at(-1)?.kind !== kind) cell.push({ kind, build, rows: [] });
      cell.at(-1).rows.push(row);
    }
  });
  return cells;
}
export function buildShops(T, cell) {
  const k = new Kit(T); k.unsigned = true; // The signs are already on the shared board.
  for (const { build, rows } of cell) build(k, T, rows);
  return k;
}
function archShape(w, h, pt, x = 0, y = 0) { const r = w / 2, s = new THREE.Shape(); s.moveTo(x - r, y); s.lineTo(x + r, y); if (pt) { s.lineTo(x + r, y + h - w * .72); s.quadraticCurveTo(x + r, y + h - w * .25, x, y + h); s.quadraticCurveTo(x - r, y + h - w * .25, x - r, y + h - w * .72); } else { s.lineTo(x + r, y + h - r); s.absarc(x, y + h - r, r, 0, PI, false); } s.lineTo(x - r, y); return s; }

// The historic cross-dome church: crossing halls, low corner bays, apses, drum and cone. East is +x.
function church(k, o) {
  const { L, W, h, rise, r, dh, ch, c, rc, dc = c, rm = R, apse = 1, n = 12, base = 3 } = o, a = W * .5, lw = h * .62;
  k.box(L * .9, lw + base, W * .86, 0, -base, 0, c, S); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(L * .92, .3, W * .235).rotateX(e * .4).translate(0, lw + W * .045, e * W * .345), rc, rm);
  k.hall(L, a, h + base, rise, -base, c, rc); k.sub(0, 0, 0, PI / 2, q => q.hall(W, a, h + base, rise, -base, c, rc));
  for (const [t, d, w] of [[0, W / 2, a], [PI, W / 2, a], [-PI / 2, L / 2, a]]) k.sub(0, 0, 0, t, q => { q.frame(w * .62, h * .92, w * .035, .3, 0, 0, d, c, S); q.win(w * .13, h * .32, 0, h * .42, d + .02, c, S); if (t) q.win(w * .3, h * .3, 0, 0, d + .03, c, S); else for (const e of [-1, 1]) q.win(w * .08, h * .22, e * w * .2, h * .4, d + .02, c, S); });
  if (apse) for (const z of apse === 3 ? [-W * .32, 0, W * .32] : [0]) { const R1 = z ? W * .13 : W * .2, H = z ? h * .7 : h * .86; k.cyl(R1, R1, H + base, L / 2 - R1 * .25, -base, z, c, 16, S).cyl(.1, R1 * 1.1, R1 * .8, L / 2 - R1 * .25, H, z, rc, 16, rm); k.sub(L / 2 - R1 * .25, 0, z, PI / 2, q => q.win(R1 * .3, H * .36, 0, H * .4, R1, c, S)); }
  if (o.porch) k.sub(0, 0, 0, o.porch, q => q.sub(0, 0, (o.porch % PI ? L : W) / 2 + W * .13, PI / 2, p => p.hall(W * .28, W * .32, h * .36, rise * .5, 0, c, rc)).arch(W * .17, h * .32, 0, 0, (o.porch % PI ? L : W) / 2 + W * .271, DARK).frame(W * .17, h * .32, W * .02, .25, 0, 0, (o.porch % PI ? L : W) / 2 + W * .27, c, S));
  const y = h + rise * .45; k.box(r * 2.1, rise * .7, r * 2.1, 0, h, 0, c, S); k.drum(r, dh, y, n, dc, S); k.cyl(.12, r * 1.2, ch, 0, y + dh, 0, rc, 16, rm).cross(y + dh + ch - .1, r * .55);
}

// Replace the sixteen mapped Chronicle piers and the two Aragvians footprints.
export const HIDE = [[-4272.05,-3506.2,.12], ...groceryReplacements, ...squareReplacements, ...replace, ...[...replaced,...venueShells,...bankShells,...fuelShells,...embassyShells,...mirtskhulavaShells,...m2Shells,...residenceShells,...sightShells,...educationShells].map(p=>[...p,.12]), ...replacements, [-463.6,3559.5,3], [-791.6, -4508, 23.5], [39, 4824, 3], [39, 4838, 3], [-1539.5, 4065.5, 2], [-288, 3605, 45], [-733, 4433, 24], [-1038, 4294, 16], [-2918, 3803, 42], [-2512, 768, 100], [-2898, 1745, 40], [-4086, -640, 45], [-1722, 3557, 15], [-1092, 3830, 8], [-907, 4679, 12], [-866, 3932, 40], [-994, 4112, 3], [-3122, 1869, 34], [-2081, 2404, 9], [-4071, -570, 5], [-4071, -537, 10], [-4080.5, -590, 2.5]];
HIDE.push(...[[-1059.7,4445.9,4],[-1367,4133.1,4],[-636.4,4265.8,4],[-608,4255,4],[-1124.2,4369,4],[-1120.6,4335.4,4],[-1007.5,4324.9,4],[-1113.1,3831.3,4],[-1122.3,3797.8,4],[-1243.8,4562.4,4],[-1198.5,4569.3,4],[-1283.7,4568,4],[-1333.7,4528.5,4],[-873,4570.1,4],[-1806.2,3424.8,4],[-1763.3,3520.2,4],[-1861.5,3370.6,4],[-2071.2,3401.8,4],[-2066.8,3154.2,4],[-1690.8,4415.1,4],[-1620.5,3759.2,4],[-1563,3714.7,4],[-1785.6,2413.4,4],[-1512.7,2226.4,4],[-2119.2,2348.3,4],[-1438.4,2274.6,4],[-824.4,4754.3,4],[-579,4926.6,4],[-2575.9,3805.2,4],[-2590.2,3795.3,4],[-2580.8,2452.6,4],[-2877.3,2487.7,4],[-1723.6,1006.2,4],[651.7,4996.4,4],[-3362.1,1156.7,4],[-2645.3,901.4,4],[-3552.3,2199.8,4]]);
for (const f of Object.values(FOOT)) { const x = f[0].map(p => p[0]), z = f[0].map(p => p[1]); HIDE.push([(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2, 5]); }

// With `shops: false` the streamed fronts only leave their signs; see buildShops.
// `take` receives the model in portions, so that the whole of it is never in memory at once.
export function buildLandmarks(T, meta, options) {
  const steps = landmarkSteps(T, meta, options); for (;;) { const { done, value } = steps.next(); if (done) return value; }
}
// The same in steps, so that a page can answer between them.
export function* landmarkSteps(T, meta, {includeBridges=true, shops=true, take}={}) {
  const portion = () => { if (take) { take(k); k.n = 0; } };
  const k = new Kit(T), low = ring => Math.min(...ring.map(p => T.at(p[0], p[1]))), high = ring => Math.max(...ring.map(p => T.at(p[0], p[1])));

  yield;
  // ---- Holy Trinity Cathedral: honey sandstone, three tiers of stepped gables, grey roofs, gold ribbed dome
  k.at(-289, 3605); k.box(84, 8, 92, -10, -6, 0, 0xa9a59b, S); k.box(88, .6, 96, -10, 2, 0, 0xc2beb4); for (const [w, d] of [[84, 0], [92, PI / 2]]) for (const e of [0, PI]) k.sub(0, 2.6, 0, d + e, q => { const D = d ? (e ? 52 : 32) : 46, mid = d ? 0 : (e ? 10 : -10); for (let i = 0; i < 40; i++) q.cyl(.16, .2, .9, mid + (i - 19.5) * w / 40, 0, D, 0xc9c4b6, 5); q.box(w, .25, .5, mid, .9, D, 0xc9c4b6); });
  { const y = 2.6, tier = (hl, w, h, r, ax, big) => k.sub(0, y, 0, ax, q => { q.hall(hl * 2, w, h, r, 0, HONEY, SLATE); for (const e of [PI / 2, -PI / 2]) q.sub(0, 0, 0, e, p => { p.frame(w * .56, h * .98, .5, .4, 0, 0, hl, HONEY2, S); p.frame(w * .44, h * .9, .35, .25, 0, 0, hl, HONEY2, S); for (const u of [-1, 0, 1]) p.win(w * .055, h * (u ? .2 : .26), u * w * .13, h * .62, hl + .04, HONEY2, S); if (big) for (const u of [-1, 1]) { p.frame(w * .15, h * .7, .3, .3, u * w * .39, 0, hl, HONEY2, S); p.win(w * .05, h * .3, u * w * .39, h * .28, hl + .04, HONEY2, S); } }); });
    k.box(54, 11, 52, 0, y, 0, HONEY, S); for (const e of [0, PI / 2, PI, -PI / 2]) k.sub(0, y, 0, e, q => { const D = Math.abs(e) === PI / 2 ? 27 : 26; for (let i = -5; i <= 5; i++) if (Math.abs(i) > 2) q.win(1.5, 5.5, i * 4.4, 2.6, D, HONEY2, S); q.box(54, .7, .8, 0, 10.6, D, HONEY2); });
    for (const ax of [0, PI / 2]) { tier(ax ? 31.5 : 33.5, 34, 12.5, 9, ax, 1); tier(ax ? 24 : 25.5, 25, 24, 7.5, ax, 0); tier(ax ? 16.5 : 17.5, 18, 35, 6, ax, 0); }
    k.sub(0, y, 0, 0, q => { q.cyl(8, 8, 27, 26, 0, 0, HONEY, 8, S).cyl(.3, 8.8, 5, 26, 27, 0, SLATE, 8, R); for (let i = -1; i <= 1; i++) q.sub(26, 0, 0, PI / 2 + i * PI / 4, p => p.win(1.4, 13, 0, 9, 7.42, HONEY2, S)); });
    for (const [x, z, e] of [[-35, 0, -PI / 2], [0, 33, 0], [0, -33, PI]]) k.sub(x, y, z, e, q => q.arcade(3, 15, 8, 3.6, 6.3, 1, 0, 0, 2.4, HONEY2, S).box(15, 8, 3.4, 0, 0, .6, HONEY, S).add(new THREE.BoxGeometry(16, .35, 5).rotateX(.28).translate(0, 8.8, 1.4), SLATE, R).arch(3, 5.6, 0, 0, 2.36, WOOD));
    k.box(21, 6, 21, 0, y + 36, 0, HONEY, S).drum(9.6, 19, y + 41, 16, HONEY, S, .72); k.lathe([[10.8, 0], [10.75, .6], [1.1, 13.8], [0, 14.8]], 0, y + 60, 0, GOLD, 16); for (let i = 0; i < 16; i++) k.sub(0, y + 60, 0, i / 16 * TAU, q => { let a = [0, 0, 10.9]; for (const [r, h] of [[10.86, .6], [1.2, 13.8]]) { q.beam(a, [0, h, r], .22, 0xe8bd52, 4); a = [0, h, r]; } }); k.cross(y + 74.4, 7.5); }

  // Sameba entrance stairs, carved gable crosses and the upper drum cornices.
  k.at(-289,3605);
  for(const a of [-PI/2,0,PI]) k.sub(0,2.6,0,a,q=>{
    const d=a===-PI/2?35:33;
    for(let j=0;j<14;j++) q.box(16+j*.32,4,.58,0,-4-j*.19,d+3.68+j*.54,0xd3c6ac,1);
    for(const x of [-5,0,5]) q.arch(3.3,5.8,x,0,d+2.43,WOOD).frame(3.3,5.8,.2,.19,x,0,d+2.44,HONEY2,1);
    for(const [depth,base] of [[a===-PI/2?25.5:24,24.6],[a===-PI/2?17.5:16.5,34.7]]) {
      for(const x of [-1.46,0,1.46]) q.win(.84,3.95-Math.abs(x)*.52,x,base,depth+.13,0xb49366,1);
      for(const side of [-1,1]) q.beam([side*4.1,base-.6,depth+.28],[side*4.1,base+3.2,depth+.28],.19,HONEY2,6);
    }
    const z=d-1.36;
    q.box(.54,4.85,.48,0,14,z,HONEY2).box(3.18,.55,.48,0,16.97,z,HONEY2);
    for(const s of [-1,1]) q.beam([0,21.23,z],[s*16.7,12.4,z],.24,HONEY2,6);
  });
  for(const h of [43.7,44.4,60.6,61.5]) k.cyl(10.24,10.07,.27,0,h,0,HONEY2,32);
  k.cyl(.56,.68,2.7,0,84.25,0,GOLD,12);
  // Detached belfry on the west side of the cathedral precinct.
  k.at(-463.6,3559.5,PI/2).box(21.5,6.2,6,0,-3,0,HONEY,1)
    .box(9.4,10,9.4,0,3.2,0,HONEY,1).box(10.2,.65,10.2,0,13.2,0,HONEY2);
  for(let j=0;j<4;j++) k.sub(0,0,0,j*PI/2,q=>{
    q.frame(3.6,7,.56,.38,0,4.3,4.74,HONEY2,1).arch(2.35,5,0,5,4.8,WOOD);
    q.arcade(3,9,6,2.35,5.3,.5,0,13.85,4,HONEY,1);
  });
  k.box(10,.6,10,0,19.85,0,HONEY2).cyl(3.82,4.4,3.3,0,20.45,0,HONEY,8,1)
    .cyl(.18,4.36,6,0,23.75,0,SLATE,8,2).cross(29.6,2.75);

  yield;
  // ---- churches
  k.at(-727.4, 4427, .1); church(k, { L: 21, W: 19, h: 15, rise: 4.8, r: 3.7, dh: 8, ch: 7, c: 0xbfa582, rc: 0x9b8371, rm: S, apse: 3, n: 12, porch: PI, base: 4 });
  k.at(-1037, 4295, .34); church(k, { L: 32, W: 25, h: 14.5, rise: 5, r: 4.9, dh: 9, ch: 8.6, c: 0xcbad78, rc: 0xaeb5b6, apse: 1, n: 16, porch: PI });
  k.at(-1062, 4322, .34); k.box(6, 14, 6, 0, -2, 0, 0xb09070, S).box(6.8, .6, 6.8, 0, 12, 0, 0xc9b28c); for (let i = 0; i < 8; i++) k.sub(0, 12.6, 0, i * PI / 4, q => q.cyl(.28, .3, 4, 0, 0, 2.3, 0xc9b28c, 7)); k.cyl(2.9, 2.9, .5, 0, 16.6, 0, 0xc9b28c, 12).cyl(.1, 3.1, 4.6, 0, 17.1, 0, 0x8c5a48, 12, R).cross(21.6, 1.4);
  k.at(-1725.5, 3559.2, .46); church(k, { L: 30, W: 18.5, h: 14.5, rise: 4.6, r: 4, dh: 8.6, ch: 6.6, c: 0xdccfa9, rc: 0xa39d8c, rm: S, apse: 1, n: 12, porch: -PI / 2 });
  k.at(-907, 4675, -.09); church(k, { L: 19, W: 14, h: 11, rise: 3.8, r: 3, dh: 6.4, ch: 5.6, c: 0xcfa969, rc: 0x79806f, apse: 1, n: 12, porch: PI, base: 6 });
  k.at(-1092, 3830); { const c = 0xc9ab7c; k.box(22, 9, 12.6, 0, -2, 0, c, S); k.hall(22, 6.4, 11.5, 2.4, -.6, 0xa9785a, 0xa0634b, B); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(22.8, .3, 4).rotateX(e * .5).translate(0, 7.9, e * 4.7), 0xa0634b, R); k.sub(0, 0, 0, -PI / 2, q => q.win(1, 2.6, 0, 7, 11.02, c, S).win(2, 3.4, 0, 0, 11.03, c, S)); for (const e of [0, PI]) k.sub(0, 0, 0, e, q => { for (const u of [-7, -2.4, 2.4, 7]) q.win(.7, 1.8, u, 3.4, 6.32, c, S).win(.6, 1.1, u, 8.6, 3.22, 0xa9785a, B); }); }

  yield;
  // ---- Narikala: battered rubble walls with crenellations, round towers and the tall ruined keep
  { const W = [[-877,4689],[-883,4680],[-883,4668],[-893,4661],[-910,4651],[-930,4641],[-939,4664],[-960,4666],[-976,4663],[-988,4660],[-998,4662],[-1010,4654],[-1021,4659],[-1026,4670],[-1028,4679],[-1009,4689],[-972,4701],[-917,4717],[-884,4715],[-866,4699],[-877,4689]], A = [[-1026,4670],[-1052,4673],[-1078,4668],[-1100,4664],[-1121,4669]], c = 0xbba585; let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (const L of [W, A]) for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 4.5)), w = l / n;
      for (let j = 0; j < n; j++) { const t = (j + .5) / n, h = 8 + rnd() * 1.4 - (rnd() < .12 ? 2.4 : 0), g = new THREE.CylinderGeometry(1, 1.75, h + 7, 4, 1).rotateY(PI / 4).scale(1, 1, 1); k.at(ax + (bx - ax) * t, az + (bz - az) * t, -Math.atan2(bz - az, bx - ax)); // Keep the two access passages through the south curtain wall open.
        const gate=L===W && ((i===18 && Math.abs(k.o.x+896)<6) || (i===20 && Math.abs(k.o.z-4692)<6));
        const bottom=gate ? Math.min(h-.6,6.5) : -5;
        k.box(w + .2, h-bottom, 1.7, 0, bottom, 0, c, B);
        if(!gate) k.box(w + .2, 5, 2.6, 0, -5, 0, c, B);
        for (const u of [-w / 4, w / 4]) if (rnd() < .85) k.box(w * .27, 1.1, .8, u, h, .45, c, B); }
      if (i % 3 === 0) { const h = 12 + rnd() * 3; k.at(bx, bz).cyl(3.7, 4.5, h + 8, 0, -8, 0, c, 14, B); for (let j = 0; j < 9; j++) k.sub(0, h, 0, j / 9 * TAU, q => q.box(1.3, 1.2, .7, 0, 0, 3.4, c, B)); } }
    k.at(-1020, 4674, .5).box(17, 24, 13, 0, -7, 0, 0xc4a37c, B).box(5, 4, 13, -6, 17, 0, 0xc4a37c, B).box(4, 2.4, 6, 5, 17, 3, 0xc4a37c, B).box(8, 13, 8, 12, -7, -4, 0xc4a37c, B); }

  yield;
  // ---- TV tower: tapering red and white lattice, pod, and the slanting truss legs
  k.at(-2926, 3787); { const RED = 0xc23a2c, W = 0xe9e6df, col = y => (Math.floor(y / 26) % 2 ? W : RED), lat = (y0, y1, r0, r1, n, t) => { for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, ra = r0 + (r1 - r0) * i / n, rb = r0 + (r1 - r0) * (i + 1) / n, p = (j, r, y) => [Math.cos(j * PI / 2 + PI / 4) * r, y, Math.sin(j * PI / 2 + PI / 4) * r]; for (let j = 0; j < 4; j++) k.beam(p(j, ra, a), p(j, rb, b), t, col(a), 5).beam(p(j, ra, a), p(j + 1, rb, b), t * .45, col(a), 3).beam(p(j + 1, ra, a), p(j, rb, b), t * .45, col(a), 3).beam(p(j, rb, b), p(j + 1, rb, b), t * .5, col(a), 3); } };
    lat(-3, 112, 13, 5, 11, .5); k.cyl(8.5, 6, 3, 0, 111, 0, W, 20).cyl(8.5, 8.5, 5, 0, 114, 0, 0x8fa7b0, 20, GL).cyl(6, 8.8, 1.4, 0, 119, 0, W, 20); lat(120, 176, 4.4, 2.6, 8, .36); k.cyl(4.4, 3.4, 3, 0, 176, 0, W, 14); lat(179, 226, 2.2, 1.1, 9, .24); k.cyl(.7, .9, 26, 0, 226, 0, RED, 8).cyl(.25, .5, 22.5, 0, 252, 0, W, 6);
    for (const z of [-5, 5]) { k.beam([52, -8, z * 2.4], [4, 78, z * .5], 1.1, W, 8); for (let i = 0; i < 9; i++) { const f = t => [52 - 48 * t, -8 + 86 * t, z * (2.4 - 1.9 * t)]; if (z > 0) k.beam(f(i / 9), [f((i + 1) / 9)[0], f((i + 1) / 9)[1], -f((i + 1) / 9)[2]], .35, W, 4).beam(f(i / 9), [f(i / 9)[0], f(i / 9)[1], -f(i / 9)[2]], .35, W, 4); } }
    k.quads([[[30, 34, -9], [30, 34, 9]], [[3, 44, -9], [3, 44, 9]]], 0xb9b5ab).quads([[[30, 38, -9], [30, 38, 9]], [[3, 48, -9], [3, 48, 9]]], 0xd6d2c8).quads([[[30, 34, 9], [30, 38, 9]], [[3, 44, 9], [3, 48, 9]]], 0x5f7680, GL).quads([[[30, 34, -9], [30, 38, -9]], [[3, 44, -9], [3, 48, -9]]], 0x5f7680, GL).quads([[[30, 34, -9], [30, 38, -9]], [[30, 34, 9], [30, 38, 9]]], 0x5f7680, GL); k.box(34, 8, 20, 16, -4, 6, 0xc8c2b4, S); }

  yield;
  // ---- Peace Bridge: a long eye-shaped glass canopy over a gently bowed deck
  if(includeBridges) { const A = [-1034, 4114.5], E = [-919.5, 4108.5], y0 = Math.max(T.at(-1045, 4113), T.at(-915, 4108)) + 1.5, n = 44, m = 10, F = 0xdfeae8; k.at(0, 0, 0, 0); const len = Math.hypot(E[0] - A[0], E[1] - A[1]), dx = (E[0] - A[0]) / len, dz = (E[1] - A[1]) / len, deck = t => y0 + 3.2 * Math.sin(PI * t), rows = [];
    for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(PI * t), cx = A[0] + dx * len * t, cz = A[1] + dz * len * t, w = .5 + 7.6 * s ** .75, edge = deck(t) + .3 + 3.4 * s ** 1.3, crown = 1.2 + 4.6 * s, r = []; for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1; r.push([cx - dz * w * u, edge + crown * (1 - u * u) ** .8, cz + dx * w * u]); } rows.push(r); }
    k.quads(rows, 0, 0, true); for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const a = rows[i - 1][j - 1], b = rows[i][j - 1], c = rows[i][j], d = rows[i - 1][j]; (i + j) % 2 ? k.beam(a, c, .09, F, 4) : k.beam(d, b, .09, F, 4); if (j === 1) k.beam(a, b, .34, F, 7); if (j === m) k.beam(d, c, .34, F, 7); }
    // Lattice ribs, illuminated handrails and transverse deck ties.
    for(let i=1;i<=n;i++) {
      for(const j of [2,5,8]) k.beam(rows[i-1][j],rows[i][j],.086,F,5);
      if(i%4===0) for(let j=1;j<=m;j++) k.beam(rows[i][j-1],rows[i][j],.105,F,5);
      for(const j of [0,m]) k.cyl(.14,.14,.13,rows[i][j][0],rows[i][j][1]+.25,rows[i][j][2],0xb8efff,6,9);
    }
    const dk = []; for (let i = -4; i <= n; i++) { const t = Math.max(0, i / n), o = Math.min(0, i) * 3, cx = A[0] + dx * (len * t + o), cz = A[1] + dz * (len * t + o); dk.push([deck(t), 0, cx, cz]); } for (let i = 1; i <= 20; i++) { const t = i / 20, x = E[0] + (-848 - E[0]) * t, z = E[1] + (4105 - E[1]) * t; dk.push([y0 + (Math.max(T.at(x, z), T.at(-848, 4105)) + .4 - y0) * t, 0, x, z]); }
    const row = (o, y) => dk.map(d => [d[2] - dz * o, d[0] + y, d[3] + dx * o]); for (const [a, b, ya, yb, c, mt] of [[-2.6, 2.6, 0, 0, 0xb7b2a6, 0], [-2.6, -1.8, 0, -1.1, F, 0], [2.6, 1.8, 0, -1.1, F, 0], [-1.8, 1.8, -1.1, -1.1, F, 0]]) { const p = row(a, ya), q = row(b, yb); k.quads(p.map((v, i) => [v, q[i]]), c, mt); } for (const e of [-2.5, 2.5]) { const p = row(e, 0), q = row(e, 1.1), opposite = row(-2.5,-.45); k.quads(p.map((v, i) => [v, q[i]]), 0, 0, true);
      for(let i=1;i<q.length;i++){
        k.beam(q[i-1],q[i],.079,F,5).beam(p[i],q[i],.051,F,5);
        if(e>0 && i%2===0) k.beam([p[i][0],p[i][1]-.45,p[i][2]],opposite[i],.13,F,5);
      } }
    for (const t of [.17, .83]) { const i = Math.round(t * n), c = [A[0] + dx * len * t, T.at(A[0] + dx * len * t, A[1] + dz * len * t) - 2, A[1] + dz * len * t]; k.at(c[0], c[2], 0, c[1]).cyl(1.2, 1.6, 2.6, 0, 0, 0, 0xb5b2aa, 12); k.at(0, 0, 0, 0); for (const j of [0, m]) k.beam([c[0], c[1] + 2, c[2]], rows[i][j], .32, F, 7); for (const o of [-5, 5]) k.beam([c[0], c[1] + 2, c[2]], [c[0] + dx * o, deck(t) - 1, c[2] + dz * o], .32, F, 7); } }

  yield;
  // ---- Rike concert hall: two steel tubes that flare open side by side
  { const y = T.at(-866, 3932), tube = (pts, r) => { const C = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 26, m = 28, rows = []; for (let i = 0; i <= n; i++) { const t = i / n, p = C.getPoint(t), d = C.getTangent(t), sx = -d.z, sz = d.x, l = Math.hypot(sx, sz), R1 = r(t), row = []; for (let j = 0; j <= m; j++) { const a = j / m * TAU, q = v => Math.sign(v) * Math.abs(v) ** .8; row.push([p.x + sx / l * R1 * 1.15 * q(Math.cos(a)), p.y + R1 * .92 * q(Math.sin(a)), p.z + sz / l * R1 * 1.15 * q(Math.cos(a))]); } rows.push(row); }
      k.at(0, 0, 0, 0).quads(rows, 0x9fabb2, 0); for (const i of [5, 9, 13, 17, 21]) for (let j = 1; j <= m; j++) k.beam(rows[i][j - 1], rows[i][j], .1, 0x77838a, 3); const e = rows[n], c = C.getPoint(1), b = C.getTangent(1), g = e.map(p => [p[0] - b.x * 3, p[1], p[2] - b.z * 3]); k.quads(g.map(p => [p, [c.x - b.x * 3, c.y, c.z - b.z * 3]]), 0x4f6872, GL); for (let j = 1; j <= m; j++) k.beam(e[j - 1], e[j], .45, 0xd5dadc, 5); };
    tube([[-838, y + 7, 3946], [-852, y + 8, 3938], [-868, y + 9, 3924], [-881, y + 11, 3903]], t => 7.5 + 4.5 * t ** 2); tube([[-832, y + 6, 3950], [-842, y + 8, 3956], [-856, y + 9, 3966], [-874, y + 11, 3978]], t => 6.5 + 6 * t ** 2); }

  yield;
  // ---- Presidential residence: long white palace, portico and egg-shaped glass dome, facing the river
  k.at(-741, 3815, -1.2); { const c = 0xeeeae0, y = 1; k.box(74, 7, 30, 0, -6, 0, 0xc9c2b2, S).box(70, 15, 19, 0, y, 0, c).box(26, 15.4, 26, 0, y, 0, c).box(71.4, .9, 20.4, 0, y + 14.6, 0, 0xd2cdc2).box(69, .5, 18, 0, y + 15.5, 0, 0x8f9698, R); for (const u of [-31, 31]) k.box(9, 16.4, 22, u, y, 0, c).box(10, .8, 23, u, y + 16.2, 0, 0xd2cdc2);
    for (const [e, D] of [[0, 9.5], [PI, 9.5]]) k.sub(0, y, 0, e, q => { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const u = s * (15 + i * 2.6); if (Math.abs(u) > 26.4) continue; q.box(.55, 13.6, .5, u + 1.3, .6, D + .2, WHITE); for (const h of [1, 6, 10.6]) q.box(1.25, h === 6 ? 3.4 : 2.6, .1, u, h, D + .03, 0x3a4a54); } for (const s of [-31, 31]) for (const o of [-2.6, 0, 2.6]) for (const h of [1, 6, 11]) q.box(1.3, 3, .1, s + o, h, 11.04, 0x3a4a54); });
    k.sub(0, y, 13, 0, q => { for (let i = 0; i < 8; i++) q.cyl(.62, .72, 12.4, (i - 3.5) * 3.1, .8, 4, WHITE, 12).box(1.7, .5, 1.7, (i - 3.5) * 3.1, 13.2, 4, WHITE); q.box(25.4, .8, 6, 0, 0, 2.4, 0xd8d3c8).box(25.4, 1.7, 5.4, 0, 13.7, 2.4, WHITE).sub(0, 15.4, 2.4, PI / 2, p => p.hall(5.4, 26, .05, 4, 0, WHITE, 0x9aa1a3, 0)); for (let i = -2; i <= 2; i++) q.arch(2, 5, i * 4.4, .8, .06, 0x3a4a54).box(1.7, 3.4, .1, i * 4.4, 7.4, .06, 0x3a4a54); });
    k.cyl(9.6, 10, 3.4, 0, y + 15.4, -2, WHITE, 28); const P = []; for (let i = 0; i <= 9; i++) { const a = i / 9 * PI / 2; P.push([Math.cos(a) * 9 + .02, Math.sin(a) * 13]); } k.lathe(P, 0, y + 18.8, -2, 0x86b2cc, 28, GL); for (let i = 0; i < 14; i++) k.sub(0, y + 18.8, -2, i / 14 * TAU, q => { for (let j = 1; j < P.length; j++) q.beam([0, P[j - 1][1], P[j - 1][0] + .06], [0, P[j][1], P[j][0] + .06], .11, WHITE, 4); }); k.sub(0, y + 31.4, -2, 0, q => q.beam([0, 0, 0], [0, 7, 0], .1, WHITE, 5)); }

  yield;
  // ---- Public Service Hall: louvred green-glass blocks under overlapping white leaf canopies on branching columns
  { const f = FOOT.psh, y = low(f[0]) - 1; k.at(-1110, 3440, 0, y); k.poly(f, 18, y, 0xa8cdb6, LOUV, 0xb9bdb8); k.band(f[0], y + 5.6, .5, .5, WHITE).band(f[0], y + 11.4, .5, .5, WHITE).band(f[0], y + 17.6, .7, .8, WHITE);
    const L = [[-22, -48, 21, 26, .3], [6, -56, 20, 31, -.5], [27, -36, 20, 27, 1.1], [-33, -20, 21, 31, -.3], [-2, -27, 23, 36, .6], [33, -6, 21, 30, 1.4], [-30, 13, 21, 28, .2], [3, 5, 23, 38, -.7], [-8, 36, 22, 31, .5], [27, 26, 21, 34, .9], [17, 55, 19, 27, .1]];
    for (const [x, z, r, h, a] of L) { k.sub(x, h, z, a, q => { const up = [], dn = [], N = 28; for (let i = 0; i <= 6; i++) { const p = i / 6, u = [], d = []; for (let j = 0; j <= N; j++) { const t = j / N * TAU, C = Math.cos(t), D = Math.sin(t), X = C * r * p * (1 + .18 * Math.max(0, C) ** 3), Z = D * r * .62 * p * (1 - .28 * Math.max(0, C)), Y = 3 * (1 - (Z / (r * .62)) ** 2) - 3.4 * (X / r) ** 2 + X * .1; u.push([X, Y, Z]); d.push([X, Y - .35 - .7 * (1 - p), Z]); } up.push(u); dn.push(d); } q.quads(up, 0xd9d8d3, R).quads(dn, 0xc2c0b9).quads([up[6], dn[6]], 0xaeb0ae); }); for (let i = 0; i < 3; i++) { const t = a + i * TAU / 3; k.beam([x * .96, -1, z * .96], [x * .96, h * .56, z * .96], .55, WHITE, 8).beam([x * .96, h * .55, z * .96], [x + Math.cos(t) * r * .42, h + .8, z + Math.sin(t) * r * .28], .34, WHITE, 6); } } }

  yield;
  // ---- Parliament: tall stone arcade of slim piers with the raised centre and pediment
  { const f = FOOT.parl, y = low(f[0]) - 1, c = 0xd6bd90; k.at(-1836, 3703, 0, y).poly(f, 24, y, c, S, 0x8c8a80).band(f[0], y + 23, 1.4, .7, 0xd8bb88); k.facade(f[0], y, [{ bay: 4.6, w: 1.7, h: 2.6, y: 5, n: 4, fh: 4.7, c }], 12); const yf = T.at(-1772, 3673);
    k.at(-1776, 3671, 2.055, yf); // Both side streets meet the portico about 43.5 m from its centre.
    k.box(84, 5, 13, 0, -4, 3, 0xb39a70, S); for (let i = 0; i < 5; i++) k.box(40 + i * 2, .5, 1.2, 0, .5 - i * .5, 10 + i * 1.1, 0xbfb6a4); k.arcade(16, 82, 20, 3.5, 16.6, 2, 0, 1, 7.4, c, S).box(84, 2.6, 10, 0, 21, 4, 0xd8bb88, S).box(82, 20, 1, 0, 1, 1.6, 0x9d8156, S); for (let i = 0; i < 16; i++) for (const h of [3, 8.4, 13]) k.box(1.7, 3, .1, (i - 7.5) * 5.125, h, 2.15, DARK);
    k.arcade(6, 34, 21.5, 3.9, 18.4, 1.6, 0, 1, 9.6, 0xd2b27d, S).box(36, 2.4, 11, 0, 22.5, 5.6, 0xdcc08e, S).sub(0, 24.9, 5.6, PI / 2, q => q.hall(11, 36, .1, 5.4, 0, 0xd2b27d, 0x9b968a)); }

  yield;
  // ---- Opera: banded Moorish front, tall iwan between twin domed towers
  { const f = FOOT.opera, y = low(f[0]) - 1, c = 0xe2bd74; k.at(-1974, 3206, 0, y).poly(f, 17, y, c, BAND, 0x8d8a82).band(f[0], y + 8.2, .5, .5, 0xe9d5a6).band(f[0], y + 16.4, 1, .7, 0xe9d5a6); k.facade(f[0], y, [{ bay: 4.2, w: 1.9, h: 4.6, y: 2.2, n: 2, fh: 7.4, c: 0xe9d5a6, arch: 1, pt: 1 }], 7); k.edges(f[0], (x, z, l, r) => { const m = k.m.clone(); k.m.makeRotationY(r).setPosition(x, y + 17.4, z); const n = Math.floor(l / 1.6); for (let i = 0; i < n; i++) k.box(.8, 1.1, .5, (i - (n - 1) / 2) * 1.6, 0, 0, 0xe9d5a6); k.m.copy(m); }); k.at(-1964, 3203, -.8, y).box(34, 11, 26, 0, 17, 0, c, BAND).box(35, .8, 27, 0, 27.6, 0, 0xe9d5a6); for (const e of [0, PI]) for (let i = -3; i <= 3; i++) k.sub(0, 0, 0, e, q => q.win(1.7, 4.4, i * 4.6, 20, 13, 0xe9d5a6, 0, true)); k.add(new THREE.CylinderGeometry(13.4, 13.4, 34, 14, 1, false, 0, PI).rotateZ(PI / 2).scale(1, .3, 1).rotateX(0).translate(0, 28.2, 0), 0x7f8a8c, R);
    k.at(-2005, 3235, -.8, y); k.box(25, 25, 9, 0, 0, -2, c, BAND); for (const s of [-1, 1]) { k.box(5.2, 28, 5.2, s * 10.6, 0, 2, c, BAND).box(6, .8, 6, s * 10.6, 28, 2, 0xe9d5a6); for (const h of [4, 11.5, 19]) k.win(1.7, 4.8, s * 10.6, h, 4.62, 0xe9d5a6, 0, true); for (let i = 0; i < 8; i++) k.sub(s * 10.6, 28.8, 2, i * PI / 4, q => q.cyl(.22, .22, 2.4, 0, 0, 1.9, 0xe9d5a6, 6)); k.cyl(2.5, 2.5, .5, s * 10.6, 31.2, 2, 0xe9d5a6, 16).lathe([[2.3, 0], [2.6, 1], [2.1, 2.4], [.9, 3.5], [.12, 4.3], [0, 5.8]], s * 10.6, 31.6, 2, 0x8d999c, 16, R); }
    k.arcade(1, 16, 26, 9.4, 20, 1.6, 0, 0, 2.6, c, BAND, true).box(17, 1, 3.4, 0, 26, 2.6, 0xe9d5a6).frame(9.4, 20, .9, .5, 0, 0, 4.2, 0xefe0b8, 0, true).arch(9.6, 20, 0, 0, 2.56, 0x4d3a2c, 0, true).box(9.4, .6, 2.2, 0, 9, 3, 0xe9d5a6); for (const u of [-3, 0, 3]) k.win(1.7, 5, u, 1, 2.7, 0xe9d5a6, 0, true).win(1.7, 5.4, u, 10, 2.7, 0xe9d5a6, 0, true); for (let i = 0; i < 4; i++) k.box(22 + i * 1.4, .4, 1, 0, .9 - i * .4, 5.2 + i, 0xbcb4a4); }

  yield;
  // ---- City Hall on Freedom Square: striped grey and cream palazzo with the stepped clock tower
  { const f = FOOT.city, y = low(f[0]) - 1, c = 0xd9cfc0, t = 0xece5d8; k.at(-1535, 4148, 0, y).poly(f, 17.5, y, c, BAND, 0x8a8b88).band(f[0], y + 5.6, .5, .45, t).band(f[0], y + 11.6, .4, .4, t).band(f[0], y + 16.8, 1.2, .8, t); k.facade(f[0], y, [{ bay: 4, w: 1.9, h: 3.7, y: 1.5, c: t, arch: 1 }, { bay: 4, w: 1.8, h: 4, y: 7, c: t, arch: 1 }, { bay: 4, w: 1.5, h: 2.8, y: 12.9, c: t, arch: 1 }], 9);
    k.at(-1537, 4129, PI, y); k.box(17, 18.5, 3, 0, 0, 1.4, c, BAND).box(18, 1.2, 4, 0, 18.4, 1.4, t); for (const u of [-5, 0, 5]) k.win(2.1, 4.4, u, 7, 2.95, t).win(1.8, 3, u, 13, 2.95, t); k.arch(3.4, 5.4, 0, .4, 2.96, WOOD).box(12, .4, 1.8, 0, 6.3, 3.6, t);
    k.box(9.5, 7, 9.5, 0, 17.5, -3, c, S).box(10.6, .7, 10.6, 0, 24.5, -3, t); for (let e = 0; e < 4; e++) k.sub(0, 25.2, -3, e * PI / 2, q => { q.box(7.6, 6.4, 7.6, 0, 0, 0, c, S); q.cyl(1.7, 1.7, .25, 0, 0, 0, t, 24); q.add(new THREE.CylinderGeometry(1.9, 1.9, .3, 24).rotateX(PI / 2).translate(0, 3.2, 3.85), 0x4a4d50).add(new THREE.CylinderGeometry(1.6, 1.6, .3, 24).rotateX(PI / 2).translate(0, 3.2, 3.95), WHITE).box(.14, 1.3, .1, 0, 3.2, 4.12, DARK).box(.9, .14, .1, .4, 3.14, 4.12, DARK); }); k.box(8.6, .6, 8.6, 0, 31.6, -3, t); for (let i = 0; i < 8; i++) k.sub(0, 32.2, -3, i * PI / 4 + PI / 8, q => q.cyl(.3, .34, 5, 0, 0, 2.7, t, 8)); k.cyl(1.5, 1.5, 5, 0, 32.2, -3, c, 12).cyl(3.3, 3.3, .6, 0, 37.2, -3, t, 16).lathe([[2.9, 0], [2.7, 1.4], [1.6, 2.8], [.9, 3.2], [.8, 5], [.2, 5.8], [.1, 8]], 0, 37.8, -3, 0x7f8788, 16, R).beam([0, 45, -3], [0, 53, -3], .09, WHITE, 5).box(2.8, 1.8, .08, 1.45, 51, -3, WHITE); }
  freedom(k.at(-1539.5, 4065.5, Math.PI));
  heroes(k.at(-3122, 1869)); buildInterchange(k); buildUnderpasses(k);
  chronicle(k.at(-791.6, -4508, .19));

  yield;
  // ---- Academy of Sciences: seven-floor stone block on a street arcade, corner tower with loggia and spire
  { const f = FOOT.acad, y = low(f[0]) - 1, c = 0xd3b078, t = 0xe2c796; k.at(-2446, 2980, 0, y).poly(f, 27, y, c, S, 0x8d877a).band(f[0], y + 7.6, .7, .5, t).band(f[0], y + 26, 1.3, 1, t); k.facade(f[0], y, [{ bay: 5.4, w: 3.9, h: 6.4, y: .4, c: t, arch: 1, m: S }, { bay: 2.7, w: 1.2, h: 1.9, y: 9.4, n: 5, fh: 3.35, c: t }], 9);
    k.at(-2481, 2980, -.89, y); k.box(12, 41, 12, 0, 0, 0, c, S).box(13.2, .9, 13.2, 0, 33, 0, t); for (let e = 0; e < 4; e++) k.sub(0, 0, 0, e * PI / 2, q => { q.arcade(5, 11.4, 6.4, 1.5, 5.6, .5, 0, 34, 6, t, S); for (let i = 0; i < 5; i++) q.arch(1.5, 5.6, (i - 2) * 2.28, 34, 6.08, 0x3a3026); for (const h of [10, 15, 20, 25]) for (const u of [-3, 0, 3]) q.box(1.1, 2.4, .1, u, h, 6.03, DARK); }); k.box(14, 1.1, 14, 0, 41, 0, t).box(9, 2.6, 9, 0, 42.1, 0, c, S); for (let i = 0; i < 10; i++) k.sub(0, 44.7, 0, i / 10 * TAU, q => q.cyl(.3, .32, 4, 0, 0, 3, t, 7)); k.cyl(1.8, 1.8, 4, 0, 44.7, 0, c, 14).cyl(3.7, 3.7, .6, 0, 48.7, 0, t, 18).lathe([[3.2, 0], [2.4, 1.6], [1, 2.8], [.8, 4], [.35, 6], [.1, 12.5]], 0, 49.3, 0, 0x8a7a58, 14).cyl(.6, .6, .5, 0, 61.4, 0, GOLD, 8); }

  yield;
  // ---- Biltmore: faceted blue-glass tower rising from the podium
  { const f = FOOT.bilt, y = low(f[0]) - 1; k.at(-2083, 3041, 0, y).poly(f, 11, y, 0xc7b48e, S, 0x8b8d8c); k.facade(f[0], y, [{ bay: 4, w: 2.4, h: 3, y: 2, n: 2, fh: 4.4, c: 0xd9c8a4 }], 8); k.at(-2080, 3040, -.82, y); const P = [[0, 21, 12, 0, 0], [16, 21, 12, 0, 0], [34, 17, 12, 1.5, 1.5], [58, 20, 11, -.5, 1], [84, 16.5, 10.5, 1, 0], [112, 15, 10, 2, .5], [139, 12.5, 8.5, 3, 0]]; const rows = P.map(([h, a, b, x, z]) => { const v = [[a, b], [-a, b], [-a, -b], [a, -b], [a, b]]; return v.map(([q, r], i) => [q * (i === 1 || i === 2 ? 1 : .94) + x, h, r + z]); }); k.quads(rows.map(r => [...r].reverse()), 0x6fa3bd, GL); const t = rows[rows.length - 1]; k.quads([[t[0], t[1]], [t[3], t[2]]], 0x5a7c8c); for (let j = 0; j < 4; j++) for (let i = 1; i < rows.length; i++) k.beam(rows[i - 1][j], rows[i][j], .3, 0xa9c4cf, 4); }

  yield;
  // ---- Dinamo Arena: concrete V-ribs carrying the bowl, roof ring, seats, track and pitch
  k.at(-2512, 768, 0, Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => T.at(-2512 + Math.cos(i * .785) * 45, 768 + Math.sin(i * .785) * 52))) - 1); { const n = 72, q = (r, y) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * TAU; o.push([Math.cos(t) * r * .9, y, Math.sin(t) * r * 1.03]); } return o; };
    k.quads([q(80, -9), q(80, 10), q(104, 25)], 0xb5afa2, S).quads([q(104, 25), q(105, 29)], 0xd9d5cb).quads([q(105, 29), q(70, 26)], 0xc6ccce, R).quads([q(70, 26), q(70, 24.6)], 0x8b9296).quads([q(70, 24.6), q(103, 27)], 0x8f959a).quads([q(98, 24), q(80, 13)], 0x33694f, PITCH).quads([q(80, 13), q(79, 11)], 0xb9b4a8).quads([q(79, 11), q(59, 2.4)], 0x3f6d8f, PITCH).quads([q(59, 2.4), q(58.6, 1.4)], 0xc9c5bb).quads([q(58.6, 1.4), q(1, 1.45)], 0x9c4a35);
    k.box(74, .5, 108, 0, 1.2, 0, 0x4f8f3a, PITCH); const l = (w, d, x, z) => k.box(w, .06, d, x, 1.72, z, WHITE); l(68, .3, 0, -52); l(68, .3, 0, 52); l(.3, 104, -34, 0); l(.3, 104, 34, 0); l(68, .3, 0, 0); for (const s of [-1, 1]) { l(40, .3, 0, s * 35.5); l(.3, 16.5, -20, s * 43.7); l(.3, 16.5, 20, s * 43.7); k.box(7.3, 2.4, .2, 0, 1.7, s * 52.2, WHITE); }
    for (let i = 0; i < 44; i++) { const t = i / 44 * TAU, p = (r, y, d = 0) => [Math.cos(t + d) * r * .9, y, Math.sin(t + d) * r * 1.03]; k.beam(p(88, -9), p(104, 25, .035), .75, 0xc2bbad, 5).beam(p(88, -9), p(104, 25, -.035), .75, 0xc2bbad, 5); if (i % 2) k.beam(p(72, 26.5), p(71, 28.6), .3, 0xe8e8e2, 5); } }

  yield;
  // ---- Circus: colonnaded white rotunda, stepped conical roof and lantern, grand stair to Heroes Square
  k.at(-2906, 1749); { const c = 0xe9ddd3; k.cyl(36, 38, 9, 0, -9, 0, 0xc7bdaa, 48, S).cyl(29, 29, 15, 0, 0, 0, 0xdcc4b8, 48).cyl(36, 36, 2.4, 0, 12.6, 0, c, 48).cyl(36.6, 36.6, .5, 0, 15, 0, WHITE, 48); for (let i = 0; i < 32; i++) k.sub(0, 0, 0, i / 32 * TAU, q => { q.cyl(.95, 1.08, 11, 0, .7, 34, WHITE, 12).box(2.5, .7, 2.5, 0, 0, 34, WHITE).box(2.4, .8, 2.4, 0, 11.8, 34, WHITE); q.win(1.9, 7, 0, 1.4, 29, c); }); k.cyl(30, 30, 3.4, 0, 15, 0, c, 48).cyl(14, 30.8, 7.5, 0, 18.4, 0, 0xa6a39d, 48, R).cyl(9, 9, 3.4, 0, 25.4, 0, c, 32); for (let i = 0; i < 16; i++) k.sub(0, 25.6, 0, i / 16 * TAU, q => q.box(1.7, 2, .1, 0, .5, 9, DARK)); k.cyl(.3, 9.8, 4, 0, 28.8, 0, 0xa6a39d, 32, R).beam([0, 32, 0], [0, 41, 0], .15, WHITE, 5);
    const a = Math.atan2(-.87, .48); for (let i = 0; i < 26; i++) { const d = 38 + i * 3, x = -2906 + Math.sin(a) * d, z = 1749 + Math.cos(a) * d; if (d>46 && d<60) continue; // Leave the access lane open between flights.
      k.at(x, z, a).box(20, 1.6, 3.1, 0, -.9, 0, 0xc9c1b0).box(1.6, 2.6, 3.1, -10.8, -.9, 0, 0xd9d2c4).box(1.6, 2.6, 3.1, 10.8, -.9, 0, 0xd9d2c4); } }

  yield;
  // ---- ITower, 77-79 Shartava Street: pale side walls, staggered window grid, a deep orange corner recess. Its neighbour is a slab, a tower and low terraces.
  { const y0 = 444, c = 0xd6d1c6, pan = 0xa8947a, win = 0x33404a, or = 0xe59a1c, H = 28.2;
    k.at(-4071.4, -569.7, .1223, y0);
    k.box(27, H + 12, 16.3, -2.5, -12, 0, c).box(5, H + 12, 10.75, 13.5, -12, -2.78, c).box(5, H - 16.6, 5.55, 13.5, 16.6, 5.38, c).box(5, 13.2, 5.55, 13.5, -12, 5.38, c);
    k.box(.12, 15.4, 5.5, 11.1, 1.2, 5.4, or).box(5, 15.4, .12, 13.5, 1.2, 2.68, or).box(5, .12, 5.5, 13.5, 16.45, 5.4, or).box(5, .1, 5.5, 13.5, 1.2, 5.4, 0xc9c4b8);
    for (let j = 0; j < 4; j++) { k.box(.1, 1.9, 1.5, 11.2, 2.4 + j * 3.4, 4.6, win).box(1.6, 1.9, .1, 13.4, 2.4 + j * 3.4, 2.78, win); if (j) k.box(5, .22, 1.2, 13.5, 1.1 + j * 3.4, 3.3, or); }
    // staggered grid: every bay is half window, half panel, and they swap on each floor
    const grid = (t, dist, y1, rows, skip) => k.sub(0, 0, 0, t, q => { const n = 6, bw = 15.7 / n; for (let j = 0; j < rows; j++) { const y = y1 + j * 3.4; for (let i = 0; i < n; i++) { const x = (i - 2.5) * bw, e = j % 2 ? 1 : -1; if (skip && skip(x, y)) continue; q.box(bw * .47, 2.75, .14, x + e * bw * .25, y, dist, win).box(bw * .47, 2.75, .2, x - e * bw * .25, y, dist, pan).box(bw * .47, .08, .18, x + e * bw * .25, y + .8, dist, 0xe8e4da); } q.box(15.9, .5, .26, 0, y - .58, dist, 0xe6e2d8); } });
    const rec = (x, y) => x < -2.4 && y < 16; // local x runs north on the river side
    grid(PI / 2, 16, 1.9, 8, rec); grid(-PI / 2, 16, 1.2, 8);
    for (const e of [-1, 1]) k.box(32, 1.1, .3, 0, H, e * 8, c).box(.3, 1.1, 16.3, e * 15.9, H, 0, c); k.box(8, 3, 6, -10, H, -.5, 0xc4c0b6).box(8.5, .08, 15, 11.3, H, 0, 0xc27a4e); for (let i = 0; i < 8; i++) k.box(.25, .3, 15.6, -4 + i * 1.5, H + 2.4, 0, 0xe6e2d8); for (const e of [-1, 1]) k.box(11, .3, .3, 1.2, H + 2.4, e * 7.6, 0xe6e2d8).box(.3, 2.4, .3, -4, H, e * 7.6, 0xe6e2d8).box(.3, 2.4, .3, 6.5, H, e * 7.6, 0xe6e2d8);
    const wh = 0xe9e6df, dk = 0x4b4e52, br = 0x54413d, block = (f, a, b, col, fh, out) => { k.at(-4071, -537, 0, y0).poly(f, b - a, y0 + a, col, 0, 0xbdb9b0, 0).band(f[0], y0 + b, 1, .2, wh); const n = Math.floor((b - Math.max(a, 0)) / fh), s = Math.max(a, 0); k.facade(f[0], y0 + s, [{ bay: 3.1, w: 2.1, h: 2.1, y: .7, n, fh, c: 0x71818b, m: 0 }], 10); for (let j = 0; j <= n; j++) k.band(f[0], y0 + s + j * fh - .15, j ? .75 : .3, out, wh); };
    block(FOOT.nsl, -4, 41, dk, 3.15, .3); block(FOOT.ntw, -8, 45, dk, 3.2, .35); block(FOOT.npd, -12, 9.4, br, 3.1, .5); block(FOOT.nmd, 9, 16.5, dk, 3.5, .4);
    for (const f of [FOOT.nsl, FOOT.ntw]) k.edges(f[0], (x, z, l, r) => { const h = f === FOOT.nsl ? 42 : 46; k.at(x, z, r, y0); if (l < 17 && f === FOOT.nsl) k.box(l + .9, h + 4, .9, 0, -4, 0, wh); else for (let i = 0, n = Math.round(l / 9.3); i <= n; i++) k.box(i % n ? .9 : 1.3, h + 4, 1, (i / n - .5) * l, -4, 0, wh); });
    k.at(-4050, -545, .13, y0); for (const y of [-3.2, -6.4]) k.box(4.5, 1.1, 40, 1.8, y, 0, wh).box(4, 2.1, 39, 1.6, y - 2.1, 0, 0x3b3f44);
  }
  yield;
  // ---- TBC Bank, 7 Marjanishvili Street (A. Rogoisky, 1912): domed corner bay between two street fronts. Carved ornament is left as plain blocks.
  { const c = 0xcdbea2, c2 = 0xdccfb5, lead = 0x84919a, pane = 0x46565f, H = 14, gy = Math.max(...[[-2110, 2398], [-2087, 2384], [-2078, 2381], [-2066, 2385], [-2050, 2416]].map(p => T.at(p[0], p[1])));
    k.at(-2081, 2404, 0, gy); k.poly(FOOT.tbm, H + 3, gy - 3, c, S, 0x9aa4aa, R); const F = FOOT.tbm[0]; k.band(F, gy - 2, 2.7, .12, 0x6d6860, S).band(F, gy + 4.3, .35, .2, c2).band(F, gy + H - .9, .45, .35, c2).band(F, gy + H - .45, .45, .65, c2).band(F, gy + H, .9, .12, c);
    k.facade(F, gy, [{ bay: 4, w: 1.5, h: 2.3, y: 1.5, n: 3, fh: 4.2, c: 0x2a3238, m: 0 }], 4, 19);
    // three-light window: stone surround, dark sashes, two mullions
    const tri = (q, w, h, x, y, r, z = 0) => { const sh = (a, b, t) => { const s = new THREE.Shape(); s.moveTo(-a / 2, 0); s.lineTo(a / 2, 0); s.lineTo(a / 2, b - t); if (t) s.absarc(a / 2 - t, b - t, t, 0, PI / 2, false); else s.lineTo(a / 2, b); if (t) { s.lineTo(-a / 2 + t, b); s.absarc(-a / 2 + t, b - t, t, PI / 2, PI, false); } else s.lineTo(-a / 2, b); s.lineTo(-a / 2, 0); return s; };
      const f = sh(w + .5, h + .28, r ? r + .2 : 0); f.holes.push(sh(w, h, r)); q.add(new THREE.ShapeGeometry(sh(w, h, r), 5).translate(x, y, z + .04), pane).add(new THREE.ExtrudeGeometry(f, { depth: .22, bevelEnabled: false, curveSegments: 5 }).translate(x, y, z), c2);
      for (const e of [-1, 1]) q.box(.2, h, .2, x + e * w * .2, y, z + .06, c2); q.box(w, .09, .12, x, y + h * .66, z + .06, 0x17191c).box(w + .7, .2, .34, x, y - .2, z + .14, c2); for (const u of [-.35, 0, .35]) q.box(.07, h * .66, .1, x + u * w, y, z + .06, 0x17191c); };
    const front = (x0, z0, x1, z1, bays, r0, r1) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L; k.at((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-dz, dx), gy); // +z faces the street, local x runs along it
      const mid = L - r0 - r1, bw = mid / bays, bay = (x, w, rz) => { const ww = Math.min(2.9, w * .66); k.box(ww + .5, 3.5, .14, x, .55, rz, c2).box(ww, 3, .16, x, .75, rz + .03, 0x38454d).box(ww, .1, .22, x, 2.9, rz + .03, 0x17191c); tri(k, ww, 2.75, x, 5.35, 0, rz); tri(k, ww, 2.6, x, 9.6, .75, rz); k.box(ww * .7, .7, .16, x, 8.45, rz, c2); };
      const pil = (x, rz) => { k.box(.75, H - 5.7, .36, x, 4.6, rz, c).box(1, 1.1, .55, x, H - 2.1, rz, c2).cyl(.36, .36, .5, x, 8.2, rz + .1, c2, 12).box(1, 4.3, .3, x, .1, rz, c, S).box(.5, 1.5, .5, x, H, rz - .4, c2); };
      for (let i = 0; i < bays; i++) bay(-L / 2 + r0 + (i + .5) * bw, bw, 0); for (let i = 1; i < bays; i++) pil(-L / 2 + r0 + i * bw, 0);
      for (const [x, w] of [[-L / 2 + r0 / 2, r0], [L / 2 - r1 / 2, r1]]) { k.box(w, H + .5, .7, x, 0, 0, c, S).box(w + .5, .45, 1.2, x, H - .45, .2, c2).box(w + .1, 4.2, .76, x, .1, 0, c, S); bay(x, Math.min(w, 4.4), .36); for (const e of [-1, 1]) pil(x + e * 1.85, .36);
        const s = new THREE.Shape(); s.absellipse(0, 0, 2.1, 1.9, 0, PI, false); k.add(new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 10 }).translate(x, H, .1), c2).cyl(.62, .62, .9, x, H + .8, .35, c, 14); } };
    front(-2087.1, 2384.5, -2113.4, 2400, 4, 6.6, 5.4); front(-2049.3, 2417.1, -2067, 2386, 5, 5.4, 6.6);
    // corner bay
    k.at(-2078.6, 2387.6, Math.atan2(.18, -.98), gy); const Rb = 6.3; k.cyl(Rb, Rb, H + 3, 0, -3, 0, c, 40, S).cyl(Rb + .12, Rb + .12, 4.2, 0, .1, 0, c, 40, S);
    for (const y of [4.75, 9]) { k.cyl(Rb + 1, Rb + .7, .35, 0, y - .3, 0, c2, 40).cyl(Rb + 1.02, Rb + 1.02, .14, 0, y + .92, 0, c2, 40); for (let i = -13; i <= 13; i++) k.sub(0, 0, 0, i * .075, q => q.cyl(.09, .12, .9, 0, y + .05, Rb + .88, c2, 6)); }
    for (let i = -2; i <= 2; i++) k.sub(0, 0, 0, i * .44, q => { tri(q, i ? 1.7 : 2.3, 2.7, 0, 5.4, 0, Rb - .06); tri(q, i ? 1.7 : 2.3, 2.6, 0, 9.65, .6, Rb - .06); q.box(i ? 1.7 : 2.4, 3.1, .2, 0, .3, Rb + .02, 0x38454d); });
    for (let i = -3; i < 3; i++) k.sub(0, 0, 0, (i + .5) * .44, q => { q.cyl(.3, .36, 3.7, 0, .5, Rb + .75, c2, 12).box(.95, .5, .95, 0, 0, Rb + .75, 0x6d6860, S).box(.9, .3, .9, 0, 4.15, Rb + .75, c2).box(.42, 4.3, .3, 0, 9.1, Rb, c); });
    k.cyl(Rb + .7, Rb + .4, .8, 0, H - .9, 0, c2, 40).cyl(Rb + .1, Rb + .1, 1.7, 0, H - .1, 0, c, 40, S).cyl(Rb + .35, Rb + .3, .3, 0, H + 1.6, 0, c2, 40);
    k.sub(0, 0, 0, 0, q => { const s = new THREE.Shape(); s.moveTo(-3, 0); s.lineTo(3, 0); s.lineTo(2.2, 1.6); s.absellipse(0, 1.6, 2, 1.9, 0, PI, false); s.lineTo(-3, 0); q.add(new THREE.ExtrudeGeometry(s, { depth: .6, bevelEnabled: false, curveSegments: 10 }).translate(0, H + .9, Rb - .5), c2); q.add(new THREE.CylinderGeometry(.72, .72, .2, 20).rotateX(PI / 2).translate(0, H + 3, Rb + .16), 0xf2efe6).add(new THREE.TorusGeometry(.78, .13, 6, 20).translate(0, H + 3, Rb + .2), c); });
    const dome = (r, h, y, n) => { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI / 2; p.push([Math.max(.12 * r, Math.cos(a) * r), Math.pow(Math.sin(a), .92) * h]); } k.cyl(r * 1.02, r * 1.14, r * .2, 0, y, 0, lead, n * 2, R).lathe(p, 0, y + r * .2, 0, lead, 32); for (let i = 0; i < n; i++) k.sub(0, y + r * .2, 0, (i + .5) / n * TAU, q => { for (let j = 1; j < 11; j++) q.beam([0, p[j - 1][1], p[j - 1][0] + .03], [0, p[j][1], p[j][0] + .03], r * .028, 0x6b767d, 4); }); return y + r * .2 + h; };
    let y = dome(4.8, 5.4, H + 1.7, 12); k.cyl(1.3, 1.5, .4, 0, y - .3, 0, lead, 16); for (let i = 0; i < 8; i++) k.sub(0, 0, 0, i / 8 * TAU, q => q.cyl(.11, .11, 1.7, 0, y, .95, 0x6b767d, 6)); k.cyl(.62, .62, 1.7, 0, y, 0, pane, 10).cyl(1.25, 1.25, .2, 0, y + 1.7, 0, lead, 16).lathe([[1.1, 0], [1, .5], [.6, 1], [.22, 1.5], [.1, 2.2]], 0, y + 1.9, 0, lead, 14).cyl(.04, .07, 3.4, 0, y + 4, 0, 0x5c6468, 6);
    for (const [x, z] of [[-2088, 2388.7], [-2068.4, 2390.2]]) { k.at(x, z, 0, gy); k.cyl(2.7, 2.7, 1.7, 0, H - .2, 0, c, 20, S); const t = dome(2.4, 2.5, H + 1.5, 8); k.cyl(.45, .6, .7, 0, t - .1, 0, lead, 10).lathe([[.5, 0], [.55, .3], [.2, .8], [.08, 1.2]], 0, t + .6, 0, lead, 10).cyl(.03, .06, 3.2, 0, t + 1.6, 0, 0x5c6468, 5); }
  }
  yield;
  // ---- TBC Bank HQ by Lisi Lake: stacked glass volumes with silver fins and roof gardens round a raised plaza
  { const py = 614.2, sil = 0xc9ced1, br = 0xb27c46, gl = 0x2f4652, vols = [[-36.5,-25.5,22,22,52],[-11.7,-45.5,24,25,33],[-17.9,-12.6,25,24,19],[32.8,-62.7,24,23,13],[23.5,-45.1,27,26,24],[21.3,-24.9,21,20,10],[-12.0,55.3,24,25,12],[2.8,42.6,23,25,17],[17.8,60.4,28,25,8]];
    const rr = (w, d, r) => { const s = new THREE.Shape(), a = w / 2, b = d / 2; s.moveTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0, false); s.absarc(a - r, b - r, r, 0, PI / 2, false); s.absarc(-a + r, b - r, r, PI / 2, PI, false); s.absarc(-a + r, -b + r, r, PI, PI * 1.5, false); return s; };
    const ex = (s, h, y) => new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 3 }).rotateX(-PI / 2).translate(0, y, 0);
    k.at(-5037, -1458, -.598, 584); k.poly(FOOT.tbc, py - 584, 584, gl, GL, 0xd9d5cb, S); for (let y = 587; y < py; y += 2.1) k.band(FOOT.tbc[0], y, .3, .45, sil); k.band(FOOT.tbc[0], py, 1, .2, 0xe4e2dc);
    k.at(-5037, -1458, -.598, py);
    const bush = (x, y, z, r) => k.add(new THREE.IcosahedronGeometry(r, 1).scale(1, .8, 1).translate(x, y, z), r > 1.6 ? 0x4c6b2c : 0x5f7d38);
    vols.forEach(([x, z, w, d, h], n) => k.sub(x, 0, z, 0, q => {
      q.add(ex(rr(w - .8, d - .8, 2.4), h, 0), gl, GL);
      for (let y = 1, i = 0; y < h; y += 1.3, i++) { const o = .5 + .3 * Math.sin(i * 1.7 + n * 2), s = rr(w + o, d + o, 2.8); s.holes.push(rr(w - .9, d - .9, 2.4)); q.add(ex(s, .24, y), i % 5 === 2 ? 0x9fa6aa : sil); }
      const p = rr(w + .5, d + .5, 2.8); p.holes.push(rr(w - .7, d - .7, 2.4)); q.add(ex(p, 1.1, h), sil).add(ex(rr(w - 1, d - 1, 2.4), .12, h), 0x6f8f45);
      q.box(w * .34, 2.6, d * .3, w * .08, h, -d * .05, 0xb9bdbe); for (let i = 0; i < 9; i++) { const a = i * 2.4 + n; bush(x * 0 + Math.cos(a) * w * .36, h + .9, Math.sin(a) * d * .36, .9 + (i * 7 % 5) * .16); }
      // large framed windows
      const win = (t, W, H, y) => q.sub(0, 0, 0, t, u => { const f = (t % PI ? w : d) / 2, s = rr(W + 1.6, H + 1.6, 2.2); s.holes.push(rr(W, H, 1.7)); u.add(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false, curveSegments: 4 }).translate(0, y + H / 2, f - .5), br).add(new THREE.ShapeGeometry(rr(W, H, 1.7), 4).translate(0, y + H / 2, f + .45), 0x54707d, GL); for (let i = 1; i < H / 3.6; i++) u.box(W, .25, .2, 0, y + i * 3.6, f + .45, 0xe8e4da); });
      if (h > 40) { win(0, w * .5, 11, h - 15); win(PI / 2, w * .5, 11, h - 15); win(-PI / 2, w * .34, 8, h - 32); win(PI, w * .45, 9, h - 24); } else if (h > 9) { win(n % 2 ? 0 : PI / 2, w * .46, Math.min(8, h * .6), h * .2); if (h > 18) win(PI / 2 * (n % 2 ? 1 : 2), w * .4, 7, h * .45); }
    }));
    for (const [x, z, w, d] of [[-16, 2, 9, 5], [2, 18, 12, 5], [14, 34, 5, 11], [-6, 42, 8, 4], [-24, 26, 4, 12]]) { k.box(w, .6, d, x, 0, z, 0x6f8f45); for (let i = 0; i < 4; i++) bush(x + ((i * 5 % 4) / 3 - .5) * w * .7, 2.6, z + (i / 3 - .5) * d * .7, 1.9); }
  }
  yield;
  // ---- Bank of Georgia HQ: two-storey bars stacked crosswise on concrete cores over the slope
  // Reference the uphill service lane for the height of the suspended wings.
  k.at(-4086, -640, .25, T.at(-4086,-640)+8.5); { const c = 0xc3bcae, bar = (w, d, x, y, z) => { k.box(w, 7.4, d, x, y, z, c, S); for (const o of [1.2, 4.6]) { const nx = Math.floor(w / 3), nz = Math.floor(d / 3); for (const e of [-1, 1]) { k.box(w - 1.6, 1.7, .12, x, y + o, z + e * d / 2, DARK, 0).box(.12, 1.7, d - 1.6, x + e * w / 2, y + o, z, DARK, 0); for (let i = 1; i < nx; i++) k.box(.55, 1.9, .5, x - w / 2 + i * w / nx, y + o - .1, z + e * d / 2, c); for (let i = 1; i < nz; i++) k.box(.5, 1.9, .55, x + e * w / 2, y + o - .1, z - d / 2 + i * d / nz, c); } } };
    k.box(8, 71, 9, -3, -25, -4, 0xb5ae9f, S).box(7.4, 59, 7.4, 17, -25, 6, 0xb5ae9f, S).box(7, 47, 7, -26, -25, -5, 0xb5ae9f, S).box(6.4, 39, 6.4, 0, -25, 24, 0xb5ae9f, S); bar(12, 44, 16, 2, 8); bar(50, 12, -8, 9.4, 18); bar(12, 50, -2, 16.8, 6); bar(58, 12, -14, 24.2, -5); bar(12, 40, 14, 31.6, 0); bar(34, 12, 4, 39, -4); k.box(9, 3, 9, -3, 46.4, -4, 0xb5ae9f, S); k.box(16, 18, 12, 20, -13, 34, 0x9cc2b4, GL); }

  yield;
  // ---- Sulphur baths: brick walls and tall brick domes, each with a windowed lantern
  { const y = Math.min(T.at(-745, 4660), T.at(-735, 4680)), D = [[-746,4645,5.2],[-738.6,4655,3.4],[-751,4655,3.4],[-741,4663,3],[-752,4663,3],[-750,4676,4.2],[-743,4685,3.4],[-752,4689,3.4],[-722,4675,5.4],[-733,4684,4],[-718,4687,3.4],[-706,4672,4.2],[-712,4661,3.4],[-727,4688,3]]; for (const n of ['b1', 'b2', 'b3']) { const b = low(FOOT[n][0]) - 1; k.at(FOOT[n][0][0][0], FOOT[n][0][0][1], 0, b).poly(FOOT[n], 5, b, 0x977257, B, 0xb08a6c, B).band(FOOT[n][0], b + 4.7, .7, .35, 0x86604c, B); k.facade(FOOT[n][0], b, [{ bay: 4.5, w: 1.3, h: 2.3, y: 1.6, c: 0x86604c, arch: 1, m: B }], 6); } for (const [x, z, r] of D) { const g = T.at(x, z); k.at(x, z, 0, g + 3.6).cyl(r * 1.12, r * 1.2, 1.3, 0, -.6, 0, BRICK, 20, B); const p = []; for (let i = 0; i <= 7; i++) { const a = i / 7 * PI / 2; p.push([Math.cos(a) * r + .02, .6 + Math.sin(a) * r * .74]); } k.lathe(p, 0, 0, 0, 0xb07a57, 20, B); for(const a of [.22,.54,.86,1.16]) {
      const radius=r*Math.cos(a), rise=.6+r*.74*Math.sin(a);
      k.add(new THREE.TorusGeometry(radius,.066,4,24).rotateX(PI/2).translate(0,rise,0),0x87492e);
    }
    const h = .5 + r * .72; k.cyl(r * .2, r * .24, r * .36, 0, h, 0, BRICK, 8, B); for (let i = 0; i < 4; i++) k.sub(0, h, 0, i * PI / 2 + PI / 8, q => q.arch(r * .13, r * .26, 0, r * .04, r * .225, DARK)); k.lathe([[r * .25, 0], [r * .2, r * .13], [0, r * .22]], 0, h + r * .35, 0, 0xb07a57, 8, B); } }
  // Orbeliani (Blue) baths: tiled portal with pointed arch and two slim turrets
  { const f = FOOT.orb, y = low(f[0]) - 1; k.at(-767, 4735, 0, y).poly(f, 8.5, y, 0xd9d3c6, 0, 0x8a6250); k.at(-771.5, 4709.6, PI - .12, T.at(-771, 4706) - .4); const c = 0x3f7fb0, t = 0xd7a77e; k.box(12.6, 13.4, 2.6, 0, 0, -1, t, B).arcade(1, 9.4, 11.4, 6.8, 9.6, .7, 0, 0, .3, c, TILE, true).frame(6.8, 9.6, .4, .25, 0, 0, 1, 0x58b0a6, 0, true).arch(7, 9.7, 0, 0, .34, 0x4b8fc0, TILE, true); for (const u of [-2.1, 0, 2.1]) k.win(1.15, 2.9, u, .4, .42, t, 0, true).arch(1, 2.7, u, .4, .52, WOOD, 0, true).win(1.15, 3, u, 4.8, .42, t, 0, true).arch(1, 2.8, u, 4.8, .52, WOOD, 0, true); k.box(6.4, .3, 1.5, 0, 4.4, .9, 0x7fb4d6).box(6.4, .1, .1, 0, 5.4, 1.6, 0x3a5a70); for (let i = 0; i < 22; i++) k.box(.05, .9, .05, (i - 10.5) * .3, 4.6, 1.6, 0x3a5a70);
    for (const s of [-1, 1]) { k.box(1.6, 13.6, .9, s * 5.5, 0, .3, t, B); for (let i = 0; i < 6; i++) k.arch(.75, 1.7, s * 5.5, .6 + i * 2.1, .78, c, TILE, true); k.cyl(.8, .8, 2.2, s * 5.9, 13.4, -.3, t, 12, B).cyl(1, 1, .25, s * 5.9, 15.6, -.3, t, 12).lathe([[.75, 0], [.86, .4], [.5, 1], [0, 1.5]], s * 5.9, 15.8, -.3, 0x2f9c9c, 12); } for (let i = 0; i < 9; i++) k.arch(.8, 1.5, (i - 4) * 1.04, 11.6, .38, c, TILE, true); k.box(13, .4, 3, 0, 13.4, -1, 0xe3c39c); }
  // Juma Mosque: red-brick octagonal minaret with balcony and chequered dome
  k.at(-820, 4756); { const c = 0xa9553a; k.cyl(2.7, 3, 19, 0, -2, -3, c, 8, B); for (let i = 0; i < 8; i++) k.sub(0, 0, -3, i * PI / 4 + PI / 8, q => q.win(.9, 3, 0, 11, 2.52, 0xc77a58, B, true)); k.cyl(3.2, 2.7, 1.2, 0, 17, -3, c, 8, B).cyl(3.4, 3.4, .3, 0, 18.2, -3, 0xcfd6d8, 8); for (let i = 0; i < 8; i++) k.sub(0, 18.5, -3, i * PI / 4, q => q.cyl(.08, .08, 2.6, 0, 0, 3.2, 0xb8cbd6, 5)); k.cyl(3.3, 3.3, .08, 0, 19.4, -3, 0xb8cbd6, 8).cyl(1.3, 1.3, 2.7, 0, 18.4, -3, WHITE, 12).cyl(1.3, 4, 1.1, 0, 21.1, -3, 0xb4583f, 8, R).lathe([[1.25, 0], [1.4, .8], [1.2, 1.9], [.6, 2.9], [0, 3.6]], 0, 22.1, -3, 0xb9cfc8, 14).beam([0, 25.6, -3], [0, 26.8, -3], .06, GOLD, 4); }

  yield;
  // ---- Funicular upper station: cream three-storey pavilion with a tall white arcaded loggia facing the city
  { const f = FOOT.funi, y = low(f[0]) - 1, c = 0xe6d9bb; k.at(-2776, 3899, 0, y).poly(f, 14, y, c, 0, 0x9a968c).band(f[0], y + 5, .5, .5, WHITE).band(f[0], y + 13.4, .9, .8, WHITE); k.facade(f[0], y, [{ bay: 4.4, w: 1.7, h: 3.2, y: 1, c: WHITE }, { bay: 4.4, w: 1.7, h: 4.6, y: 6.4, c: WHITE, arch: 1 }], 8); k.at(-2757, 3899, PI / 2 + .08, y); k.box(62, 6, 9, 0, 0, 2, 0xcfc4a8, S).arcade(13, 60, 11, 3.6, 9.8, .8, 0, 6, 5.4, WHITE, 0).box(62, 1, 10, 0, 17, 2.2, WHITE).box(60, .15, .15, 0, 7.1, 6.3, WHITE); for (const s of [-1, 1]) k.sub(s * 30, 6, 2, PI / 2, q => q.arcade(2, 8, 11, 3, 9.8, .6, 0, 0, 0, WHITE, 0)); for (let i = 0; i < 13; i++) k.arch(2.8, 4.2, (i - 6) * 4.6, .6, 6.55, DARK); }
  for (const L of meta.fun) for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 5)); k.at(0, 0, 0, 0); const nx = -(bz - az) / l, nz = (bx - ax) / l, f = (t, o) => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; return [x + nx * o, T.at(x, z) + 1.5, z + nz * o]; }; for (let j = 0; j < n; j++) { for (const o of [-.7, .7]) k.beam(f(j / n, o), f((j + 1) / n, o), .12, 0x6d6a66, 4); k.beam(f((j + .5) / n, -1.3), f((j + .5) / n, 1.3), .17, 0x7a6a58, 4); if (j % 2 === 0) { const p = f(j / n, 0); k.beam(p, [p[0], p[1] - 3.5, p[2]], .5, 0xb7b0a2, 5); } } }
  for (const [t, c] of [[.3, 0xb5232e], [.72, 0xb5232e]]) { const L = meta.fun[1] || meta.fun[0]; const x = -2343 + (-2752 + 2343) * t, z = 3855 + 42 * t, g = T.at(x, z); const s = Math.atan2(T.at(x - 6, z + .6) - T.at(x + 6, z - .6), 12); k.at(x, z, .1, g + 1.7).add(new THREE.BoxGeometry(11, 2.9, 2.7).translate(0, 1.6, 0).rotateZ(-s), c).add(new THREE.BoxGeometry(10.4, 1.1, 2.8).translate(0, 2, 0).rotateZ(-s), DARK); }

  yield;
  // ---- Ferris wheel: yellow lattice on blue legs, enclosed cabins
  { k.at(-3233, 3822, .3); const Y = 0xd8b340, BL = 0x3f7fa6, R0 = 32, cy = 37, n = 40; for (const z of [-7, 7]) for (const x of [-17, 17]) k.beam([x, -3, z * 1.3], [0, cy, z * .45], .85, BL, 8); for (const z of [-7, 7]) for (const h of [.25, .5, .72]) k.beam([-17 * (1 - h), -3 + (cy + 3) * h, z * (1.3 - .85 * h)], [17 * (1 - h), -3 + (cy + 3) * h, z * (1.3 - .85 * h)], .35, BL, 5); k.add(new THREE.CylinderGeometry(1.5, 1.5, 7, 14).rotateX(PI / 2).translate(0, cy, 0), BL);
    const p = (i, r, z) => { const a = i / n * TAU; return [Math.cos(a) * r, cy + Math.sin(a) * r, z]; }; for (let i = 0; i < n; i++) { for (const z of [-1.7, 1.7]) { k.beam(p(i, R0, z), p(i + 1, R0, z), .24, Y, 4); if (i % 2 === 0) { k.beam([0, cy, z], p(i, R0, z), .12, Y, 3); for (const r of [10, 18, 25]) k.beam(p(i, r, z), p(i + 2, r, z), .1, Y, 3); k.beam(p(i, 18, z), p(i + 2, 25, z), .08, Y, 3).beam(p(i, 25, z), p(i + 1, R0, z), .08, Y, 3); } } k.beam(p(i, R0, -1.7), p(i, R0, 1.7), .14, Y, 3); const c = p(i, R0 + .3, 0); k.box(1.7, 2, 1.9, c[0], c[1] - 2.7, 0, i % 2 ? 0xe9ecec : 0x2f62a8).box(1.75, .9, 1.95, c[0], c[1] - 1.9, 0, 0x37454d); } k.at(-3233, 3822, .3).box(26, 2.4, 16, 0, -1.6, 0, WHITE); }

  motherOfGeorgia(k.at(-1271, 4651, 2.9));
  places(k,T);
  portion(); yield; more(k, T, church, includeBridges); portion(); yield;
  buildMetro(k,T); portion(); yield; buildVenues(k,T); portion(); yield;
  const f = shops ? k : new SignKit(T);
  for (const row of branches) buildBanks(always(row) ? k : f, T, [row]);
  buildSquare(k,T); buildMarkets(f,T); buildPharmacies(f,T); buildSupermarkets(f,T); buildFastfood(f,T); buildFuel(f,T); buildEmbassy(k,T);
  portion(); yield; k.dim=true; buildMirtskhulava(k,T); portion(); yield; buildM2(k,T); portion(); yield; detailM2(f,T,m2Parts); portion(); yield; buildResidences(k,T); portion(); yield; detailResidences(f,T,residenceParts); portion(); yield; buildSights(k,T); portion(); yield; detailSights(f,T,sightParts); portion(); yield; buildEducation(k,T); portion(); yield; educationDetails(f,T,educationModels); k.dim=false;
  davidTheBuilder(k.at(-4272.05,-3506.2,-.04)); tigerAndYouth(k,T);
  portion(); yield;
  for (const [rows, , build] of transitParts) build(f,T,rows);
  portion(); yield;
  return { pos: k.pos, col: k.col, mat: k.mat, glass: new Float32Array(k.gpos) };
}

export const PLACES = [
  ['Lilo Mall', 'ლილო მოლი|Lilo Market Lilo Bazaar ლილოს ბაზრობა', 15126, 4054, 930, 'Mapped warehouses and footpaths with illustrative market canopies between the aisles.', 15, .27],
  ['Narikala Cable Car Station', 'ნარიყალას საბაგირო|Rike Sololaki Cableway', -1063, 4665, 67, 'Upper terminal and the ridge walk to Kartlis Deda.', 14, 2.55],
  ['Tropical Greenhouse', 'ტროპიკული მცენარეების სათბური|Botanical Garden Greenhouse', -1167, 4870, 82, 'A glasshouse with a planted interior and central aisle.', 16, -.43],
  ['Mtatsminda Drop Tower', 'მთაწმინდა|Mega Drop Ride', -3112,3936,95,'Drop tower on the amusement park plateau.',51,.6],
  ['Holy Trinity Cathedral', 'სამება|Holy Trinity Cathedral (Sameba)', -288, 3605, 230, 'Sameba. Honey sandstone, stepped gables and a gold dome, 87 m high.', 88, -1.25],
  ['Narikala Fortress', 'ნარიყალა|Narikala Fortress', -950, 4680, 190, 'Ruined walls and keep on the ridge above the baths, with St Nicholas Church inside.', 34, 0.35],
  ['Peace Bridge', 'მშვიდობის ხიდი|Bridge of Peace', -977, 4111, 170, 'Glass canopy over a footbridge from the Old Town to Rike Park.', 16],
  ['Rike Concert Hall', 'რიყის საკონცერტო დარბაზი', -860, 3938, 150, 'Twin steel tubes in Rike Park.', 26],
  ['Metekhi Church', 'მეტეხი|Metekhi Church', -729, 4427, 110, 'On the cliff over the Mtkvari.', 32],
  ['Sioni Cathedral', 'სიონი|Sioni Cathedral', -1037, 4295, 110, 'Yellow tuff cathedral in the Old Town.', 38],
  ['Anchiskhati Basilica', 'ანჩისხატი|Anchiskhati Basilica', -1092, 3830, 80, 'The oldest surviving church in the city.', 15],
  ['Sulphur baths', 'აბანოთუბანი|Abanotubani Sulfur Baths', -735, 4668, 100, 'Brick domes of Abanotubani, each with a small lantern.', 10],
  ['Orbeliani Baths', 'ჭრელი აბანო|Orbeliani Bathhouse', -771, 4709, 60, 'The Blue Baths, with a tiled portal.', 18, 2.75],
  ['Juma Mosque', 'ჯუმა მეჩეთი|Juma Mosque', -820, 4754, 80, 'Red-brick octagonal minaret below Narikala. Position approximate.', 27],
  ['Freedom Square and City Hall', 'თავისუფლების მოედანი|Freedom Square Tbilisi City Assembly Building Freedom Monument Saint George St George თავისუფლების მონუმენტი', -1539.5, 4065.5, 72, 'The gilded Saint George slaying the dragon stands on a column in front of City Hall.', 44, 2.78],
  ['Parliament', 'პარლამენტი|Georgian Parliament Building', -1790, 3680, 190, 'Tall stone arcade on Rustaveli Avenue.', 34, 2.05],
  ['Kashveti Church', 'ქაშვეთი|Kashveti Church', -1722, 3557, 110, 'Opposite Parliament.', 36],
  ['Opera and Ballet Theatre', 'ოპერისა და ბალეტის თეატრი|Tbilisi Opera and Ballet Theatre', -1985, 3217, 150, 'Banded Moorish Revival front on Rustaveli Avenue.', 38, -.8],
  ['Academy of Sciences', 'მეცნიერებათა აკადემია', -2455, 2985, 170, 'Arcaded block with a spired corner tower.', 62, -.4],
  ['Biltmore Hotel', 'ბილტმორი|Biltmore Hotel Building', -2080, 3040, 260, 'Faceted blue-glass tower, the tallest in the centre.', 140],
  ['Mtatsminda and TV tower', 'მთაწმინდა|Tbilisi TV Tower', -2926, 3787, 480, 'The mast is 274.5 m tall, on a ridge above the city.', 276],
  ['Funicular station', 'ფუნიკულიორი|Tbilisi Funicular', -2765, 3899, 160, 'Arcaded pavilion at the top of the line.', 20, 1.65],
  ['Mtatsminda Ferris wheel', 'ეშმაკის ბორბალი', -3233, 3822, 150, 'At the edge of the amusement park.', 72],
  ['Presidential Palace', 'ავლაბრის რეზიდენცია|Presidential Palace of Avlabari', -741, 3815, 150, 'The Avlabari residence with its glass dome.', 36, -1.2],
  ['Public Service Hall', 'იუსტიციის სახლი|Public Service Hall', -1110, 3440, 230, 'White leaf-shaped canopies on the river bank.', 40],
  ['Dinamo Arena', 'დინამო არენა|Boris Paichadze Dinamo Arena', -2512, 768, 340, 'The city’s largest stadium.', 34],
  ['Tbilisi Circus', 'ცირკი|Tbilisi Circus', -2906, 1749, 200, 'Colonnaded rotunda above Heroes Square.', 42, -1.1],
  ['Heroes Square', 'გმირთა მოედანი|Heroes Square Heroes Memorial Heroes Monument გმირთა მემორიალი', -3122, 1869, 96, 'A twisting memorial tower rises from the circular lawn between the flyovers.', 54, .5],
  ['TBC Bank HQ', 'თიბისი ბანკის სათავო ოფისი, მარჯანიშვილის 7|TBC head office', -2077, 2391, 62, 'Kote Marjanishvili 7, corner of Uznadze Street. Built in 1912 by Alexander Rogoisky for the Caucasian Officers\' Economic Society.', 30, 2.75],
  ['TBC Forum, Lisi', 'თიბისის ახალი სათავო ოფისი ლისი|TBC Bank new HQ Lisi UNStudio', -5037, -1458, 260, 'TBC Forum near Lisi Lake. This model shows the proposed design by UNStudio.', 72],
  ['ITower', 'აითაუერი|Shartava შარტავას 77-79 office', -4066, -570, 105, 'Office building at 77-79 Zhiuli Shartava Street, beside the Bank of Georgia.', 30, 1.35],
  ['Bank of Georgia HQ', 'საქართველოს ბანკი|Bank of Georgia Headquarters', -4086, -640, 170, 'Crossed concrete bars, the former Ministry of Highways.', 50, 1.9],
  ['Chronicle of Georgia', 'საქართველოს მატიანე|Chronicle of Georgia Chronicles of Georgia History of Georgia Tbilisi Reservoir Memorial Tbilisi Sea Memorial თბილისის ზღვის მემორიალი', -791.6, -4508, 112, 'Sixteen relief-covered pillars overlook the Tbilisi Sea.', 38, .74],
  ['Rustaveli Avenue', 'რუსთაველის გამზირი|Rustaveli Avenue', -2050, 3230, 420, 'Opera, theatre and museums on one street.', 60],
  ['Turtle Lake', 'კუს ტბა|Turtle Lake', -5700, 3300, 650, 'Lake above Vake, reached by cable car.', 20],
  ['Lisi Lake', 'ლისის ტბა|Lisi Lake', -7114, -1545, 1100, 'Lake on the north-west plateau.', 20],
  ['Tbilisi Sea', 'თბილისის ზღვა|Tbilisi Sea', 2600, -2700, 3600, 'The big reservoir north-east of the centre.', 20],
];
for (const p of PLACES2) { p[8] = p[0] === 'Mother of Georgia' ? 9000 : 2300; PLACES.push(p); } // their labels show only from nearby
PLACES.push(...squarePlaces, ...metroPlaces, ...venuePlaces, ...embassyPlaces, ...mirtskhulavaPlaces, ...m2Places, ...residencePlaces, ...sightPlaces, ...bankPlaces, ...marketPlaces, ...pharmacyPlaces, ...supermarketPlaces, ...fastfoodPlaces, ...fuelPlaces, ...educationPlaces,
  ['David the Builder Statue','დავით აღმაშენებლის ძეგლი|დავით აღმაშენებელი David Aghmashenebeli Statue David Agmashenebeli King David IV Dighomi Digomi',-4272.05,-3506.2,22,'King David IV on horseback above the traffic island on Marshal Gelovani Avenue in Dighomi.',15,-.72,750,{low:true}],
  ['The Tiger and the Youth','ვეფხი და მოყმე|ვეფხვი და მოყმე ვეფხისა და მოყმის ძეგლი Vepkhi da Mokme Vepkhvi da Moqme Tiger and the Knight Tiger and Youth statue',...tigerSpot,26,'Sculpture of 1969 by Elguja Amashukeli after the folk ballad, on a sandstone block beside Marshal Gelovani Avenue.',7,2.88,900,{low:true}],
  ['Shota Rustaveli Monument','შოთა რუსთაველის ძეგლი|Rustaveli statue square',-2502.8,2895.5,32,'Monument to the poet in front of Rustaveli Metro.',9,.95,600],
  ['Mimino Memorial','მიმინო|Avlabari Square',-363.41,4236.17,19,'Bronze group near Avlabari Metro.',5,-2.6,380],
  ['Seated Woman','მჯდომარე ქალი|Station Square',-1619.43,667.96,16,'Sculpture near Station Square Metro.',2.3,-1.7,280]);
// most important first
const TOP = 'Narikala Fortress;Holy Trinity Cathedral;Mother of Georgia;Peace Bridge;Chronicle of Georgia;Sulphur baths;Mtatsminda Park;Metekhi Church;Freedom Square and City Hall;Old Tbilisi;Rustaveli Avenue;Opera and Ballet Theatre;Gabriadze Clock Tower;National Botanical Garden;Funicular station;Vakhtang Gorgasali Statue;David the Builder Statue;The Tiger and the Youth;Rike Park;Orbeliani Baths;Leghvtakhevi Waterfall;Mtatsminda and TV tower;Sioni Cathedral;Anchiskhati Basilica;Mtatsminda Pantheon;Georgian National Museum;Dry Bridge Market;Shardeni Street;Meidan Square;Orbeliani Square;David Agmashenebeli Avenue;Fabrika;Parliament;Rustaveli Theatre;Kashveti Church;Presidential Palace;National Gallery;Turtle Lake;Lisi Lake;Tbilisi Sea;Vake Park;Museum of Ethnography;Tbilisi State University;Tbilisi Circus;Tbilisi Concert Hall'.split(';'), rank = p => { const i = TOP.indexOf(p[0]); return i < 0 ? 99 : i; }; PLACES.sort((a, b) => rank(a) - rank(b));
// ground kept free of trees so ruins and terraces stay visible
export const CLEAR = [...transitClear, interchangeClear, ...underpassClear, tigerClear, [[-4278,-3512],[-4266,-3512],[-4266,-3500],[-4278,-3500]], ...marketClear, ...pharmacyClear, ...supermarketClear, ...fastfoodClear, ...fuelClear, ...embassyClear, ...mirtskhulavaClear, ...m2Clear, ...residenceClear, ...sightClear, ...educationClear, ...parkClear, ...metroClear, ...venueWalls, ...venueFronts, ...venueYards.map(y=>y[1]), ...bankWalls, ...bankFronts, ...bankYards.map(y=>y[1]), ...clearings, [[23,4810],[55,4810],[55,4846],[23,4846]], [[-823,-4540],[-760,-4540],[-760,-4475],[-823,-4475]], [[-1034, 4650], [-1012, 4640], [-930, 4628], [-900, 4640], [-868, 4660], [-856, 4700], [-880, 4730], [-930, 4730], [-1012, 4702], [-1040, 4690]], [[-1130, 4655], [-1030, 4655], [-1030, 4685], [-1130, 4685]], [[-1330, 4640], [-1262, 4632], [-1258, 4664], [-1330, 4668]], [[-800, 4398], [-690, 4398], [-690, 4460], [-800, 4460]], [[-930, 4775], [-890, 4775], [-890, 4815], [-930, 4815]], [[-5650, 2494], [-5626, 2506], [-5672, 2606], [-5704, 2592]], [[-10700, 9905], [-10580, 9905], [-10580, 9965], [-10700, 9965]], [[-2612, 3780], [-2545, 3780], [-2545, 3832], [-2612, 3832]]];
