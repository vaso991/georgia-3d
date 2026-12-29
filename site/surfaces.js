// Photographed surfaces and leafy trees. The pictures live in one array texture of 16 layers
// (source/surfaces.py makes them, README lists sources and licences), so each shader spends a
// single texture unit on them. A surface layer holds brightness, relief sideways, relief upwards
// and warmth, all relative to the average: it varies the colour a wall or road already has and
// never replaces it. Smaller mip levels run towards "no change", and every use also fades with
// distance, so from the air the city looks as it does without them.
import * as THREE from 'three';

const N = 512, LAYERS = 16;
const blank = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, 1); blank.needsUpdate = true;
export const SURF = { uSurf: { value: blank }, uSurfOn: { value: 0 }, uEye: { value: null } };

// One layer at a time, so that only a small canvas and one array are held while loading.
export async function loadSurfaces(R) {
  const data = new Uint8Array(N * N * 4 * LAYERS), cv = document.createElement('canvas'); cv.width = N * 4; cv.height = N;
  const c = cv.getContext('2d', { willReadFrequently: true });
  const files = Array.from({ length: LAYERS }, (_, i) => fetch(`./data/surf${i}.webp`).then(r => { if (!r.ok) throw new Error('surf' + i + ' ' + r.status); return r.blob(); }));
  files.forEach(f => f.catch(() => {}));
  for (let l = 0; l < LAYERS; l++) {
    const im = await createImageBitmap(await files[l]); c.drawImage(im, 0, 0); im.close();
    const d = c.getImageData(0, 0, N * 4, N).data;
    for (let y = 0; y < N; y++) for (let x = 0, o = ((l * N) + N - 1 - y) * N * 4, i = y * N * 16; x < N; x++, i += 4, o += 4) {
      data[o] = d[i]; data[o + 1] = d[i + N * 4]; data[o + 2] = d[i + N * 8]; data[o + 3] = d[i + N * 12];
    }
    await new Promise(r => setTimeout(r));
  }
  cv.width = cv.height = 0;
  const t = new THREE.DataArrayTexture(data, N, N, LAYERS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
  R.initTexture(t); t.source.data = { data: null, width: N, height: N, depth: LAYERS };
  SURF.uSurf.value = t; SURF.uSurfOn.value = 1;
}

// ---------- surfaces ----------
// layers: 0 asphalt, 1 slabs, 2 plaster, 3 brick, 4 concrete, 5 rubble stone, 6 stone blocks,
// 7 roof tiles, 8 bark, 9 bare ground, 10 turf, 11 plane, 12 lime, 13 poplar, 14 cypress, 15 pine
export const SURF_GLSL = `
uniform sampler2DArray uSurf;uniform float uSurfOn;
vec3 bump=vec3(0.);
// brightness and warmth of a layer as a factor for the colour; its relief goes to bump along s and t
vec3 surf(float l,vec2 p,float k,float rl,vec3 s,vec3 t){vec4 v=texture(uSurf,vec3(p,l))*2.-1.;bump+=(s*v.g+t*v.b)*rl;float w=v.a*k*.55;return max(vec3(0.),1.+v.r*k+vec3(w,0.,-w));}
// the same for surfaces without a pattern: a second, larger and turned copy hides the repeats
vec3 surf2(float l,vec2 p,float k,float rl,vec3 s,vec3 t){float b=texture(uSurf,vec3(mat2(.29,.17,-.17,.29)*p+.37,l)).r*2.-1.;return surf(l,p,k,rl,s,t)*(1.+b*k*.7);}
const vec3 EX=vec3(1.,0.,0.),EY=vec3(0.,1.,0.),EZ=vec3(0.,0.,-1.);
vec3 surfRoad(float k,bool plain,float W,float m,vec4 r,vec3 p,float d){
 float f=uSurfOn*(1.-smoothstep(60.,170.,d));if(f<=0.)return vec3(1.);vec2 q=vec2(p.x,-p.z);
 if(k==6.)return surf(4.,vec2(p.x+p.z,p.y)*.36,.7*f,0.,EX,EY);
 if(k==19.||(k<2.5||plain)&&m>W*.5-(W<5.?.35:W<8.?.5:.6))return surf(4.,q*.8,.5*f,.25*f,EX,EZ);
 if(k==3.&&r.w>.6)return surf(1.,vec2(m*sign(r.x),r.z)*.36,1.25*f,.7*f,EX,EZ);
 if(k==3.||plain)return surf(4.,q*.5,.5*f,.2*f,EX,EZ);
 if(k==9.)return surf(1.,q*.3,1.15*f,.6*f,EX,EZ);
 if(k==4.)return surf2(0.,q*.5,.75*f,.4*f,EX,EZ);
 if(k==5.||k==15.)return surf2(9.,q*.5,.7*f,.8*f,EX,EZ);
 if(k==8.)return surf2(10.,q*.62,.75*f,.8*f,EX,EZ);
 if(k==10.||k>10.&&k<15.)return surf(0.,q*.5,.4*f,.2*f,EX,EZ);
 return surf2(0.,q*.42,.8*f,.55*f,EX,EZ);
}
vec3 surfGround(vec2 p,float turf,float hard,float d){
 float f=uSurfOn*(1.-smoothstep(45.,150.,d));if(f<=0.)return vec3(1.);vec2 q=vec2(p.x,-p.y);
 vec3 g=turf>.02?surf2(10.,q*.55,.8*f*turf,.9*f*turf,EX,EZ):vec3(1.);
 return turf<.98?g*surf2(9.,q*.4,.75*f*(1.-turf),.9*f*(1.-turf),EX,EZ):g;
}
`;
// Relief tilts the surface normal; bump is in world directions.
export const SURF_NORMAL = '#include <normal_fragment_maps>\nif(dot(bump,bump)>1e-6)normal=normalize(normal+mat3(viewMatrix)*bump);';

// ---------- trees ----------
// The nearest trees carry leaf cards: photographed leaves on twigs, set around a smaller, darker
// crown. Each card shrinks away at its own distance between 60 and 165 m while the crown grows back
// to full size, so the change to the simpler trees has no visible step. aC is the point a vertex
// shrinks to; its w is 0 wood, 1 crown, 2 leaf card.
const FADE = `
float eyeD=distance(uEye,instanceMatrix[3].xyz),kin=fract(sin(dot(floor(instanceMatrix[3].xz*2.),vec2(12.9898,78.233)))*43758.547);
float close=uSurfOn*(1.-smoothstep(80.,165.,eyeD));
if(aC.w>1.5){float q=fract(aC.x*7.31+aC.z*3.77+aC.y*5.13);transformed=mix(aC.xyz,position,uSurfOn*(1.-smoothstep(60.+q*70.,95.+q*70.,eyeD)));}
else if(aC.w>.5)transformed=mix(aC.xyz,position,1.-.24*close);`;
// Two kinds share each shape: plane or lime, cypress or poplar, pine or a small broadleaf.
const LAYER = 'vLeaf=vec4(uv,aC.w<1.5?0.:uKind<.5?(kin<.45?11.:12.):uKind<1.5?(kin<.6?14.:13.):(kin<.35?15.:kin<.7?12.:13.),close);';
const tintOf = `
vec3 tint=uKind<.5?(kin<.45?vec3(1.02,.98,.82):vec3(.8,.92,.84)):uKind<1.5?(kin<.6?vec3(.8,.9,1.):vec3(1.2,1.18,.86)):(kin<.35?vec3(.78,.86,1.05):kin<.7?vec3(.96,.94,.86):vec3(1.05,1.02,.9));`;
const KIN = 'float kin=fract(sin(dot(floor(instanceMatrix[3].xz*2.),vec2(12.9898,78.233)))*43758.547);';
const GAPS = 'if(h<mix(.12,.5,nr)*(1.-smoothstep(.1,.75,e))+.17*nr)discard;'; // holes between leaves

// far: no leaf gaps and no cards, which lets the graphics card skip hidden crowns early
function treeMaterial(patch, kind, far) {
  const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: far ? THREE.FrontSide : THREE.DoubleSide, alphaToCoverage: !far }), {
    key: far ? 'treefar' : 'tree', uniforms: { uKind: { value: kind } },
    vh: 'uniform float uKind;varying vec3 vT,vTint;varying float isLeaf;' + (far ? '' : 'attribute vec4 aC;uniform float uSurfOn;uniform vec3 uEye;varying vec4 vLeaf;'),
    vb: `isLeaf=step(color.r,color.g);${far ? KIN : FADE + LAYER}${tintOf}vTint=tint;vT=mat3(instanceMatrix)*position+mod(instanceMatrix[3].xyz,37.);`,
    fh: 'varying vec3 vT,vTint;varying float isLeaf;' + (far ? '' : 'varying vec4 vLeaf;'),
    fb: `
float d=length(vViewPosition),leaf=isLeaf,nr=1.-smoothstep(60.,420.,d);
${far ? '' : `if(vLeaf.z>1.){
  vec2 q=vLeaf.xy;vec4 s=texture(uSurf,vec3(q,floor(vLeaf.z+.5)));
  vec3 nf=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
  float a=s.a*smoothstep(.08,.3,abs(dot(nf,normalize(vViewPosition))))*(1.+.35*max(0.,log2(max(length(dFdx(q)),length(dFdy(q)))*512.)));
  diffuseColor.a=clamp((a-.5)/max(fwidth(a),.001)+.5,0.,1.);if(diffuseColor.a<.02)discard;
  diffuseColor.rgb*=vTint*(.32+.75*s.r*2.)*mix(vec3(.72,.8,.8),vec3(1.22,1.14,.9),s.g);
  diffuseColor.rgb*=.66+.42*smoothstep(1.7,8.,vL.y);
  float bk=pow(max(dot(-normalize(vViewPosition)*mat3(viewMatrix),uSun),0.),3.);glow+=diffuseColor.rgb*uSunC*bk*.42;
} else `}if(leaf<.5){
  diffuseColor.rgb*=.68+.58*vn(vec2(vT.x+vT.z,vT.y*.11)*16.);
  ${far ? '' : 'if(vLeaf.w>0.){vec3 up=normalize(vNormal)*mat3(viewMatrix);diffuseColor.rgb*=surf(8.,vLeaf.xy,.9*vLeaf.w,1.1*vLeaf.w,normalize(vec3(up.z,0.,-up.x)+1e-5),EY)*(1.+.5*vLeaf.w);}'}
} else { vec3 p=vT*2.6; float l1=vn(p.xz+p.y*.8),l2=vn(p.xy*2.3+p.z*1.9),l3=vn(p.zy*5.1+p.x*4.); float e=abs(dot(normalize(vNormal),normalize(vViewPosition))),h=l1*.4+l2*.35+l3*.25; ${far ? '' : GAPS.replace('if(h<', 'if(vLeaf.w<.5&&h<')}
  diffuseColor.rgb*=vTint;diffuseColor.rgb*=mix(1.,.45+1.15*h,.35+.65*nr); diffuseColor.rgb*=.62+.5*smoothstep(1.7,8.,vL.y); float speck=vn(p.xz*3.4+p.y*1.7);
  diffuseColor.rgb*=mix(vec3(.74,.86,.78),vec3(1.23,1.15,.88),speck);${far ? '' : 'if(vLeaf.w>0.){vec4 s=texture(uSurf,vec3(vec2(vT.x+vT.z,vT.y+vT.z*.4)*.55,12.));diffuseColor.rgb*=mix(1.,(.2+.8*s.r*s.a+.4*s.g*s.a),vLeaf.w);}'}
  float bk=pow(max(dot(normalize(-vViewPosition*mat3(1.))*mat3(viewMatrix),uSun),0.),3.); glow+=diffuseColor.rgb*uSunC*bk*.5; }` });
  if (far) return m;
  // A card is lit by the way the crown faces there, whichever of its sides is seen.
  const base = m.onBeforeCompile;
  m.onBeforeCompile = s => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vLeaf.z>1.)normal*=faceDirection;'); };
  return m;
}
// Shadows of the leaves themselves, in place of those of whole cards.
function shadowMaterial(kind) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, SURF, { uKind: { value: kind } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;uniform float uSurfOn,uKind;uniform vec3 uEye;varying vec4 vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FADE + LAYER);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2DArray uSurf;varying vec4 vLeaf;').replace('#include <map_fragment>', 'if(vLeaf.z>1.&&textureLod(uSurf,vec3(vLeaf.xy,floor(vLeaf.z+.5)),2.5).a<.42)discard;');
  }; m.customProgramCacheKey = () => 'treeshadow'; return m;
}
export const treeMaterials = patch => [0, 1, 2].map(kind => ({ near: treeMaterial(patch, kind, false), far: treeMaterial(patch, kind, true), shadow: shadowMaterial(kind) }));

// Shapes of the three crowns, each at three levels: leaves on branches, one rough ball, one plain ball.
const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const SHAPES = [
  { blobs: [[0, 5.4, 0, 2.3, 2], [1.5, 4.6, .6, 1.7, 1.4], [-1.3, 4.8, .9, 1.7, 1.5], [.2, 4.5, -1.6, 1.7, 1.4], [-.5, 6.6, -.3, 1.5, 1.3]], tint: 0x6b7d3c, h: 4.4, r: .24, low: [0, 5.1, 0, 2.9, 2.5], cards: 230, size: 1.5 },
  { blobs: [[0, 4.2, 0, 1.05, 2.4], [.1, 7.2, 0, .95, 2.5], [0, 10, .1, .6, 2.1]], tint: 0x4e6138, h: 2.6, r: .18, low: [0, 6.8, 0, 1.15, 4.9], cards: 170, size: 1.35, upright: 1 },
  { blobs: [[0, 4.6, 0, 1.9, 1.8], [.9, 3.8, .7, 1.4, 1.2], [-1, 4, -.5, 1.4, 1.3]], tint: 0x7f8a45, h: 3.4, r: .16, low: [0, 4.2, 0, 2.2, 1.9], cards: 170, size: 1.3 }];
export function treeShapes(small) {
  const R3 = p => { const q = Math.sin(p[0] * 12.99 + p[1] * 78.23 + p[2] * 37.7) * 43758.5; return q - Math.floor(q); };
  class Parts {
    constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.A = []; this.I = []; }
    v(p, n, c, u, a) { this.P.push(...p); this.N.push(...n); this.C.push(c.r, c.g, c.b); this.U.push(...u); this.A.push(...a); return this.P.length / 3 - 1; }
    // Rough balls. Shared corners keep them light.
    crown(blobs, det, col) {
      for (const [x, y, z, a, b] of blobs) {
        const p = new THREE.IcosahedronGeometry(1, det).attributes.position.array, seen = new Map();
        for (let i = 0; i < p.length; i += 3) {
          const q = [p[i], p[i + 1], p[i + 2]], key = q.map(t => t.toFixed(3) * 1 + 0).join();
          if (!seen.has(key)) { const k = det ? .86 + .28 * R3([q[0].toFixed(2) * 1, q[1].toFixed(2) * 1, q[2].toFixed(2) * 1 + x]) : 1;
            seen.set(key, this.v([x + q[0] * a * k, y + q[1] * b * k, z + q[2] * a * k], new V3(q[0] * .8 + x * .22, q[1] + .35 + (y - 5) * .1, q[2] * .8 + z * .22).normalize().toArray(), col, [0, 0], [x, y, z, 1])); }
          this.I.push(seen.get(key));
        }
      } return this;
    }
    limb(a, b, r0, r1, seg, col) {
      const d = b.clone().sub(a), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), at = this.P.length / 3, round = Math.max(1, Math.round(r0 * 6.3 / .75)) * .5;
      for (const e of [0, 1]) for (let i = 0; i <= seg; i++) { const t = i / seg * 6.28319, n = new V3(Math.sin(t), 0, Math.cos(t)).applyQuaternion(q), p = a.clone().lerp(b, e).addScaledVector(n, e ? r1 : r0); this.v(p.toArray(), n.toArray(), col, [i / seg * round, e * len * .55], [...p.toArray(), 0]); }
      for (let i = 0; i < seg; i++) this.I.push(at + i, at + i + 1, at + seg + 1 + i, at + i + 1, at + seg + 2 + i, at + seg + 1 + i); return this;
    }
    cards(blobs, count, size, col, upright) {
      const area = blobs.map(b => b[3] * b[4]), sum = area.reduce((a, b) => a + b), out = [];
      let s = 11; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
      blobs.forEach(([x, y, z, a, b], bi) => {
        const n = Math.round(count * area[bi] / sum);
        for (let i = 0; i < n; i++) {
          const t = i * 2.39996 + bi, h = 1 - 2 * (i + .5) / n, w = Math.sqrt(1 - h * h), o = new V3(Math.sin(t) * w, h, Math.cos(t) * w), p = new V3(x + o.x * a * .84, y + o.y * b * .84, z + o.z * a * .84);
          if (blobs.some((q, j) => j !== bi && Math.hypot((p.x - q[0]) / q[3], (p.y - q[1]) / q[4], (p.z - q[2]) / q[3]) < .62)) continue; // hidden inside
          // twigs lean out from the crown and lie half along its surface
          const side = new V3(rnd() - .5, upright ? 1.2 : rnd() - .3, rnd() - .5).normalize(), along = side.addScaledVector(o, .5 - side.dot(o)).normalize();
          const face = o.clone().addScaledVector(along, -o.dot(along)).normalize(), across = new V3().crossVectors(along, face), k = size * (.75 + rnd() * .45) * Math.min(1, .55 + a * .3), foot = p.clone().addScaledVector(along, -k * .42), flip = rnd() < .5 ? 1 : 0;
          const centre = p.toArray(), nr = new V3(o.x * .85 + x * .16, o.y + .35, o.z * .85 + z * .16).normalize(), v = [];
          for (const [u, e] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const c = foot.clone().addScaledVector(across, (u - .5) * k).addScaledVector(along, e * k).addScaledVector(face, (e - .3) * k * -.12); v.push(this.v(c.toArray(), nr.clone().addScaledVector(across, (u - .5) * .5).normalize().toArray(), col, [flip ? 1 - u : u, e], [...centre, 2])); }
          this.I.push(v[0], v[1], v[2], v[0], v[2], v[3]);
        }
      }); return this;
    }
    done(plain) {
      const g = new THREE.BufferGeometry(); for (const [k, n, w] of plain ? [['P', 'position', 3], ['N', 'normal', 3], ['C', 'color', 3]] : [['P', 'position', 3], ['N', 'normal', 3], ['C', 'color', 3], ['U', 'uv', 2], ['A', 'aC', 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(this[k], w));
      g.setIndex(this.I); return g;
    }
  }
  const bark = new THREE.Color(0x5b4a3a), twig = new THREE.Color(.16, .115, .075), foot = new V3(0, -.6, 0);
  return SHAPES.map(({ blobs, tint, h, r, low, cards, size, upright }) => {
    const col = new THREE.Color(tint), full = blobs.slice(), top = new V3(0, h, 0), fork = new V3(0, h * .54, 0);
    if (!small) for (let j = 0; j < 7; j++) { const a = j * 2.4, q = upright ? .64 : h > 4 ? 2.05 : 1.45; full.push([Math.sin(a) * q, h + (.2 + j % 3) * .67, Math.cos(a) * q, q * .45, q * .52]); }
    const close = new Parts().crown(full, 1, col).limb(foot, top, r, r * .6, 9, bark); for (const [x, y, z] of blobs.slice(1)) close.limb(fork, new V3(x, y, z), r * .68, r * .2, 5, twig);
    return [close.cards(full, small ? cards >> 1 : cards, size, col, upright).done(), new Parts().crown([low], 1, col).limb(foot, top, r, r * .6, 5, bark).done(), new Parts().crown([[...low.slice(0, 3), low[3] * 1.06, low[4] * 1.06]], 0, col).done(true)];
  });
}
