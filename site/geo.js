import {busWidths} from './data/buswidths.js';
import {holdsShop,marketWall,marketPaving} from './market-grid.js';
import {stores,forecourts} from './data/grocers.js';
import {parkPaving} from './data/freedom.js';
import {links, plazas, stations} from './data/metro.js';
import {yards as stationYards} from './data/stationareas.js';
import {yards as venueYards} from './data/venues.js';
import {yards as bankYards, branches} from './data/banks.js';
import {embassyYards,embassyWallAt} from './embassy.js';
import {mirtskhulavaYards,oldPitch} from './mirtskhulava.js';
import {m2Yards,m2Pitch} from './m2.js';
import {residenceYards} from './residences.js';
import {sightYards} from './sights.js';
import {forecourts as fuelYards} from './data/fuel.js';
// Turns the packed city data into plain vertex arrays. No rendering code in here.
import { marketBoundary } from './data/aisles.js';
import { attributes } from './data/mapped.js';
import { surfaces as interchange, noCrossing } from './heroes.js';
import { replaced, shortened, carriageways } from './data/heroes.js';
import { beds } from './data/railbeds.js';
import { groundStreets, joinRails, underpassWall } from './underpass.js';
import { oneways } from './data/oneways.js';
import { passages, passageLinks, passageWidths } from './data/passages.js';
import { corners, tapers, joins } from './data/roadfixes.js';
import { tight } from './data/kerbcorners.js';
import { ShapeUtils, Vector2 } from 'three';

const yards=[...forecourts,...parkPaving,...stationYards,...venueYards,...bankYards,...fuelYards,...embassyYards,...mirtskhulavaYards,...m2Yards,...residenceYards,...sightYards];
// Paving in the station yards needs a closer fit than open ground, because
// several nearly level surfaces lie on top of one another there.
const yardBoxes=yards.map(([,ring])=>[0,1].flatMap(i=>[Math.min(...ring.map(p=>p[i])),Math.max(...ring.map(p=>p[i]))]).concat([ring]));
// Every road point is tested, so the yards are looked up by 64 m cell instead of
// being searched one after another. A cell also lists yards within 4 m of it.
const yardCells=new Map(), yardMargin=4, yardCell=(x,z)=>x*100000+z;
for(const box of yardBoxes) {
  const [x0,x1,z0,z1]=box.map((v,i)=>i<4 ? Math.floor((v+(i%2 ? yardMargin : -yardMargin))/64) : v);
  for(let x=x0;x<=x1;x++) for(let z=z0;z<=z1;z++) {
    const key=yardCell(x,z), cell=yardCells.get(key);
    if(cell) cell.push(box); else yardCells.set(key,[box]);
  }
}
function inYard(x,z,margin=0) { // margin: up to 4 m
  const near=yardCells.get(yardCell(Math.floor(x/64),Math.floor(z/64)));
  if(!near) return false;
  return near.some(([x0,x1,z0,z1,ring])=>{
    if(x<x0-margin || x>x1+margin || z<z0-margin || z>z1+margin) return false;
    if(margin) return true;
    let odd=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [a,b]=ring[i], [c,d]=ring[j];
      if((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b)) odd=!odd;
    }
    return odd;
  });
}

// Cut a triangle along the elevation cells so that paving lies exactly on them.
function clipToTerrain(T,triangle,emit) {
  const g=T.split(triangle);
  const cut=(poly,side)=>{
    const out=[];
    poly.forEach((p,i)=>{
      const q=poly[(i+1)%poly.length], a=side(p), b=side(q);
      if(a>=0) out.push(p);
      if(a*b<0) { const t=a/(a-b); out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]); }
    });
    return out;
  };
  const xs=triangle.map(p=>(p[0]-T.x0)/g), zs=triangle.map(p=>(p[1]-T.z0)/g);
  for(let i=Math.floor(Math.min(...xs));i<Math.max(...xs);i++) for(let j=Math.floor(Math.min(...zs));j<Math.max(...zs);j++) {
    const x=T.x0+i*g, z=T.z0+j*g;
    let cell=triangle;
    for(const side of [p=>p[0]-x,p=>x+g-p[0],p=>p[1]-z,p=>z+g-p[1]]) if(cell.length) cell=cut(cell,side);
    if(cell.length<3) continue;
    for(const s of [1,-1]) {
      const part=cut(cell,p=>s*(p[0]-x+p[1]-z-g));
      if(part.length>2) emit(part);
    }
  }
}

export async function unpack(text) {
  const bin = atob(text.trim()), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

// Local coordinates along the straight section of Rustaveli at Parliament.
// The original 30 m elevation cells span both carriageways and the hillside.
function avenue(x,z) {
  const dx=x+1736.4, dz=z-3650;
  return [(dx*.515+dz)/1.12482, (dx-.515*dz)/1.12482];
}
function nearAvenue(x,z) {
  return Math.abs(x+1736)<125 && Math.abs(z-3650)<165;
}
const fade = t => t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);

export const BLOCK_CELLS = 48;
export class Terrain {
  // `fine` (data/ground.txt, from source/ground.py) splits cells beside streets and the river into 7.5 m.
  constructor(meta, buf, fine) {
    Object.assign(this, { x0: meta.x0, z0: meta.z0, g: meta.g, nx: meta.nx, nz: meta.nz });
    const d = new Int16Array(buf), h = this.h = new Float32Array(d.length);
    for (let j = 0, k = 0; j < this.nz; j++) { let v = 0; for (let i = 0; i < this.nx; i++, k++) { v = (v + d[k]) << 16 >> 16; h[k] = v / 10; } }
    this.x1 = this.x0 + (this.nx - 1) * this.g; this.z1 = this.z0 + (this.nz - 1) * this.g;
    if(fine) this.refine(fine);
  }
  refine(buf) {
    const [cells,walled,levels]=new Uint32Array(buf,0,3), nx=this.nx; let at=12;
    const take=(Type,n)=>{ const a=new Type(buf.slice(at,at+n*Type.BYTES_PER_ELEMENT)); at+=a.byteLength; return a; };
    const list=take(Uint32Array,cells), steps=take(Int16Array,cells*16), nodes=take(Uint32Array,levels), height=take(Int32Array,levels), side=take(Int8Array,walled*16), flags=take(Uint8Array,cells);
    this.cell=new Int32Array((nx-1)*(this.nz-1)).fill(-1); this.lift=new Int16Array(cells*16); this.flags=flags; this.side=side; this.wall=new Map(); this.cells=list;
    for(let i=0,c=0,w=0;i<cells;i++) {
      this.cell[c+=list[i]]=i; list[i]=c;
      for(let j=0,v=0;j<16;j++) this.lift[i*16+j]=v+=steps[j*cells+i];
      if(flags[i]&2) this.wall.set(i,w++);
    }
    this.level=new Map(); for(let i=0,n=0;i<levels;i++) this.level.set(n+=nodes[i],height[i]/100);
  }
  // Height of a corner of the 7.5 m grid above the coarse ground, and its metres from an embankment wall (negative over the river).
  corner(i,j) {
    const n=this.cell[(j>>2)*(this.nx-1)+(i>>2)]; return n<0 ? 0 : this.lift[n*16+(j&3)*4+(i&3)]/25;
  }
  shore(i,j) {
    const n=this.cell[(j>>2)*(this.nx-1)+(i>>2)], w=this.wall.get(n); if(w!==undefined) return this.side[w*16+(j&3)*4+(i&3)]/8;
    if(n===undefined || n<0 || !(this.flags[n]&4)) return 16;
    // Beyond the walled cells: land or water by height.
    const x=this.x0+i*this.g/4, z=this.z0+j*this.g/4; return this.flat(x,z)+this.corner(i,j)<this.river(x+.01,z+.01) ? -16 : 16;
  }
  river(x,z) { // level of the river at a point, or undefined
    const fx=(x-this.x0)/this.g, fz=(z-this.z0)/this.g, i=fx|0, j=fz|0, u=fx-i, v=fz-j, n=this.cell?.[j*(this.nx-1)+i] ?? -1;
    if(n<0 || !(this.flags[n]&4)) return;
    const [a,b,c,e]=[0,1,this.nx,this.nx+1].map(o=>this.level.get(j*this.nx+i+o));
    return u+v<=1 ? a+(b-a)*u+(c-a)*v : e+(c-e)*(1-u)+(b-e)*(1-v);
  }
  at(x,z) {
    const ground=this.base(x,z);
    if (!nearAvenue(x,z)) return ground;
    const [along,across]=avenue(x,z);
    const weight=fade((145-Math.abs(along))/40)*fade((24-Math.abs(across))/14);
    if(!weight) return ground;
    // Smooth longitudinal grade, with a gentle crown descending to both kerbs.
    const level = s => this.base(-1736.4+s*.515/1.12482,3650+s/1.12482);
    const y=(level(along-16)+2*level(along)+level(along+16))/4;
    return ground+weight*(y-.015*Math.abs(across)-ground);
  }
  flat(x, z) { return this.base(x, z, true); } // the 30 m ground alone
  base(x, z, coarse) {
    const { nx, nz, h } = this;
    const fx = Math.min(Math.max((x - this.x0) / this.g, 0), nx - 1.001), fz = Math.min(Math.max((z - this.z0) / this.g, 0), nz - 1.001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i, a = h[k], b = h[k + 1], c = h[k + nx], e = h[k + nx + 1];
    const y = u + v <= 1 ? a + (b - a) * u + (c - a) * v : e + (c - e) * (1 - u) + (b - e) * (1 - v), n = this.cell && !coarse ? this.cell[j * (nx - 1) + i] : -1;
    if (n < 0) return y;
    // The triangle of the finer grid around the point: three corners and their shares.
    const p = i * 4 + (u * 4 | 0), q = j * 4 + (v * 4 | 0), U = u * 4 % 1, V = v * 4 % 1, far = U + V > 1 ? 1 : 0;
    const A = far ? U + V - 1 : 1 - U - V, B = far ? 1 - V : U, C = far ? 1 - U : V;
    if (this.flags[n] & 2 && A * this.shore(p + far, q + far) + B * this.shore(p + 1, q) + C * this.shore(p, q + 1) < 0) return (this.river(x, z) ?? y) - 1.5; // river bed
    return y + A * this.corner(p + far, q + far) + B * this.corner(p + 1, q) + C * this.corner(p, q + 1);
  }
  // Distance between the folds of the ground under a triangle.
  split(points) {
    if(!this.cell) return this.g;
    let i0=1e9, i1=-1, j0=1e9, j1=-1;
    for(const p of points) { const i=(p[0]-this.x0)/this.g|0, j=(p[1]-this.z0)/this.g|0; if(i<i0) i0=i; if(i>i1) i1=i; if(j<j0) j0=j; if(j>j1) j1=j; }
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++) if(this.cell[j*(this.nx-1)+i]>=0) return this.g/4;
    return this.g;
  }
  // True over the river or on its bed.
  wet(x, z) { const y = this.river(x, z); return y !== undefined && this.base(x, z) < y; }
  // One block of the ground, with a skirt-free shared edge. `nor` holds the normal in 127ths and, fourth, 1 where the river is drawn on its own.
  block(bi, bj, n = BLOCK_CELLS) {
    const i0 = bi * n, j0 = bj * n, w = Math.min(n, this.nx - 1 - i0) + 1, d = Math.min(n, this.nz - 1 - j0) + 1;
    if (w < 2 || d < 2) return null;
    const pos = new Float32Array(w * d * 3), nor = new Float32Array(w * d * 3), H = (i, j) => this.h[Math.min(Math.max(j, 0), this.nz - 1) * this.nx + Math.min(Math.max(i, 0), this.nx - 1)];
    for (let j = 0, k = 0; j < d; j++) for (let i = 0; i < w; i++, k += 3) {
      const I = i0 + i, J = j0 + j;
      pos[k] = this.x0 + I * this.g; pos[k + 1] = H(I, J); pos[k + 2] = this.z0 + J * this.g;
      const dx = (H(I - 1, J) - H(I + 1, J)) / (2 * this.g), dz = (H(I, J - 1) - H(I, J + 1)) / (2 * this.g), l = Math.hypot(dx, 1, dz);
      nor[k] = dx / l; nor[k + 1] = 1 / l; nor[k + 2] = dz / l;
    }
    // Refine only cells intersecting the regraded strip. The outer boundary
    // samples the original triangles so the neighbouring cells still meet it.
    const extra=[], normals=[], faces=[], shores=[], made=new Map();
    const idx = new Uint16Array((w - 1) * (d - 1) * 6);
    let count=0;
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = j * w + i, b = a + 1, c = a + w, e = c + 1;
      const x=pos[3*a], z=pos[3*a+2];
      if (Math.abs(x+1736)<160 && Math.abs(z-3650)<200) {
        const [along,across]=avenue(x+this.g/2,z+this.g/2);
        if(Math.abs(along)<168 && Math.abs(across)<47) {
          const start=w*d+extra.length/3;
          for(let v=0;v<=10;v++) for(let u=0;u<=10;u++) {
            const X=x+u*this.g/10, Z=z+v*this.g/10;
            extra.push(X,this.at(X,Z),Z);
            const dx=this.at(X-1,Z)-this.at(X+1,Z), dz=this.at(X,Z-1)-this.at(X,Z+1);
            const length=Math.hypot(dx,2,dz);
            normals.push(dx/length,2/length,dz/length);
            const m=start+v*11+u;
            if(u && v) faces.push(m-12,m-1,m-11,m-11,m-1,m);
          }
          continue;
        }
      }
      const fine=this.cell ? this.cell[(j0+j)*(this.nx-1)+i0+i] : -1;
      if(fine>=0) { this.patch(i0+i,j0+j,fine,w*d,extra,normals,faces,shores,made); continue; }
      idx[count++] = a; idx[count++] = c; idx[count++] = b; idx[count++] = b; idx[count++] = c; idx[count++] = e;
    }
    const total=w*d+extra.length/3, all=new Float32Array(total*3), small=new Int8Array(total*4), index=new (total>65535 ? Uint32Array : Uint16Array)(count+faces.length);
    all.set(pos); all.set(extra,pos.length); index.set(idx.subarray(0,count)); index.set(faces,count);
    for(let k=0;k<total;k++) for(let e=0;e<3;e++) small[k*4+e]=Math.round((k<w*d ? nor[k*3+e] : normals[(k-w*d)*3+e])*127);
    for(const k of shores) small[k*4+3]=1;
    return {pos:all,nor:small,idx:index};
  }
  // A cell of 4 x 4 finer squares, cut off along an embankment wall. Neighbouring cells share their corners.
  patch(ci,cj,n,offset,pos,nor,faces,shores,made) {
    const s=this.g/4, walled=this.flags[n]&2, zone=this.flags[n]&1, y=[], side=[], at=[];
    const height=(i,j)=>this.flat(this.x0+i*s,this.z0+j*s)+this.corner(Math.min(i,(this.nx-1)*4-1),Math.min(j,(this.nz-1)*4-1));
    for(let v=-1;v<=5;v++) for(let u=-1;u<=5;u++) y.push(height(Math.max(0,ci*4+u),Math.max(0,cj*4+v)));
    // Nothing shows of a bed that lies wholly under the river.
    if(!walled && this.flags[n]&4) { let deep=true; for(let v=0;v<=4&&deep;v++) for(let u=0;u<=4;u++) if(y[(v+1)*7+u+1]>this.river(this.x0+Math.min(ci+u/4,ci+.999)*this.g,this.z0+Math.min(cj+v/4,cj+.999)*this.g)-.25) { deep=false; break; } if(deep) return; }
    for(let v=0;v<=4;v++) for(let u=0;u<=4;u++) {
      const I=ci*4+u, J=cj*4+v, key=(J*this.nx*4+I)*2+(zone ? 1 : 0), k=(v+1)*7+u+1; let m=made.get(key);
      if(m===undefined) {
        const dx=(y[k-1]-y[k+1])/(2*s), dz=(y[k-7]-y[k+7])/(2*s), l=Math.hypot(dx,1,dz);
        made.set(key,m=offset+pos.length/3); pos.push(this.x0+I*s,y[k],this.z0+J*s); nor.push(dx/l,1/l,dz/l); if(zone) shores.push(m);
      }
      at.push(m); if(walled) side.push(this.shore(I,J));
    }
    const face=(a,b,c)=>{
      if(!walled || side[a]>=0 && side[b]>=0 && side[c]>=0) return faces.push(at[a],at[b],at[c]);
      const out=[], t=[a,b,c];
      t.forEach((p,i)=>{
        const q=t[(i+1)%3]; if(side[p]>=0) out.push(at[p]);
        if(side[p]*side[q]<0) {
          const f=side[p]/(side[p]-side[q]), P=(at[p]-offset)*3, Q=(at[q]-offset)*3, m=offset+pos.length/3;
          for(const list of [pos,nor]) list.push(...[0,1,2].map(e=>list[P+e]+(list[Q+e]-list[P+e])*f)); out.push(m); if(zone) shores.push(m);
        }
      });
      for(let i=2;i<out.length;i++) faces.push(out[0],out[i-1],out[i]);
    };
    for(let v=0;v<4;v++) for(let u=0;u<4;u++) { const a=v*5+u; face(a,a+5,a+1); face(a+1,a+5,a+6); }
  }
  // The river's own surface.
  water() {
    const pos=[], idx=[], made=new Map(), nx=this.nx, node=(i,j)=>{ const k=j*nx+i; let n=made.get(k); if(n===undefined) { made.set(k,n=pos.length/3); pos.push(this.x0+i*this.g,this.level.get(k),this.z0+j*this.g); } return n; };
    this.cells.forEach((c,n)=>{ if(!(this.flags[n]&4)) return; const i=c%(nx-1), j=c/(nx-1)|0, a=node(i,j), b=node(i+1,j), d=node(i,j+1), e=node(i+1,j+1); idx.push(a,d,b,b,d,e); });
    return {pos:new Float32Array(pos),idx:new Uint32Array(idx)};
  }
}

const HOUSE = [[222,205,172],[232,220,196],[208,178,138],[214,190,176],[196,160,132],[226,212,188],[188,186,176],[205,198,180],[176,140,116],[230,226,214],[190,200,204],[216,196,150]];
const BLOCK = [[214,206,190],[222,216,204],[204,196,182],[226,212,188],[200,198,194],[218,202,178],[210,214,216],[230,224,214]];
const TOWER = [[120,138,152],[196,200,204],[214,210,202],[150,160,168],[178,168,156],[104,120,134]];
const SHEDS = [[186,190,192],[170,178,184],[196,188,176],[158,166,160]];
export const OLD = [[-1150, 4250, 900], [-1700, 4100, 600], [-900, 3200, 750], [-1900, 2400, 800], [-2300, 3000, 500]];
export const inOld = (x, z) => OLD.some(o => (x - o[0]) ** 2 + (z - o[1]) ** 2 < o[2] ** 2);

// Streets on the ground take its height.
export function settleRoads(T,roads) {
  for(const r of roads) for(let i=0;i<r.m;i++) if(!r.br[i]) r.c[i*3+1]=T.at(r.c[i*3],r.c[i*3+2]);
  if(T.cell) layBeds(T,roads);
  return roads;
}
// Tracks and streets that cross on two levels have heights of their own (source/railbeds.py): bridges with
// piers beside whatever runs below, banks that stand between walls where there is no room, and open cuttings.
function layBeds(T,roads) {
  const below=[];
  for(const [n,[from,state,y]] of Object.entries(beds)) {
    const r=roads[n]; if(!r || from+state.length>r.m) throw new Error('No road for the heights of '+n);
    r.solid=new Uint8Array(r.m);
    for(let i=0;i<state.length;i++) if(+state[i]) {
      const p=from+i, s=+state[i], x=r.c[p*3], z=r.c[p*3+2];
      if(s===4 && y[i]/10-T.at(x,z)<.35) continue; // as good as on the ground
      r.c[p*3+1]=Math.max(y[i]/10,T.at(x,z)); // never inside the ground
      r.br[p]=s===2 ? 2 : 1; r.solid[p]=s===4; r.pier[p]=0;
    }
  }
  const at=new Map, cell=v=>Math.floor(v/30);
  for(const n of Object.keys(beds)) for(let i=0;i<roads[n].m;i++) if(roads[n].br[i]) at.set(cell(roads[n].c[i*3])+','+cell(roads[n].c[i*3+2]),[]);
  for(const r of roads) if(r.k<6) for(let i=1;i<r.m;i++) if(!r.br[i] || !r.br[i-1] || r.br[i]===2) {
    const [ax,az,bx,bz]=[r.c[i*3-3],r.c[i*3-1],r.c[i*3],r.c[i*3+2]];
    for(let u=cell(Math.min(ax,bx)-9);u<=cell(Math.max(ax,bx)+9);u++) for(let v=cell(Math.min(az,bz)-9);v<=cell(Math.max(az,bz)+9);v++)
      at.get(u+','+v)?.push([ax,az,bx-ax,bz-az,Math.max(r.wv[i],r.wv[i-1])/16+1.3,r]);
  }
  T.spans=[];
  for(const n of Object.keys(beds)) {
    const r=roads[n]; let last=-99;
    if(r.k<4) for(let i=0;i<r.m;i++) if(r.br[i]===1 && r.c[i*3+1]-T.at(r.c[i*3],r.c[i*3+2])>2) T.spans.push([r.c[i*3],r.c[i*3+2],r.wv[i]/16+5]);
    for(let i=1;i<r.m-1;i++) if(r.br[i]===1 && !r.solid[i] && r.br[i-1]===1 && r.br[i+1]===1) {
      const x=r.c[i*3], z=r.c[i*3+2];
      if(r.c[i*3+1]-T.at(x,z)<3.4 || r.s[i]-last<14) continue;
      if(at.get(cell(x)+','+cell(z)).some(([ax,az,dx,dz,w,o])=>{ if(o===r) return; const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))); return Math.hypot(ax+dx*t-x,az+dz*t-z)<w; })) continue;
      r.pier[i]=1; last=r.s[i];
    }
  }
}
// Buildings keep their place on the regraded ground.
export function settle(T,c) {
  if(T.cell) for(const b of c.b) {
    let d=T.at(b.cx,b.cz)-T.flat(b.cx,b.cz), least=0, most=d, low=d;
    if(b.open) b.open={low:b.open.low,span:b.open.span.map(s=>{ const x=c.ox+s[0]/10, z=c.oz+s[1]/10; return Object.assign([...s],{4:s[4]+(T.at(x,z)-T.flat(x,z))*10}); })};
    if(T.wet(b.cx,b.cz)) { b.gd=T.river(b.cx,b.cz)+.5; b.lo=b.gd-.6; continue; } // a landing stage
    const r=b.rings[0], step=Math.max(2,r.length>>4<<1); for(let i=0;i<r.length;i+=step) { const x=c.ox+r[i]/10, z=c.oz+r[i+1]/10; if(T.wet(x,z)) continue; const e=T.at(x,z)-T.flat(x,z); least=Math.min(least,e); most=Math.max(most,e); low=Math.min(low,e); }
    if(b.mh>0) d=most; // stays clear of what passes under it
    else if(b.h<5) d=low; // sheds stand on their lower side
    if(Math.abs(d)>.05) b.gd+=d; b.lo+=Math.min(least,d);
    if(b.h<16 && !b.mh) clearRoof(T,c,b);
  }
  return c;
}

// The mapped height starts at the middle of the footprint. On a slope a low building would end up below
// the ground on its upper side, so there its roof is raised to stand clear: a storey more on the lower side.
export const ROOF=2.7;
// How far the edge of a pitched roof can lie below its ridge (see buildChunk).
export function eaveDrop(b) {
  const r=b.rings[0]; if(b.rings.length>1) return 0;
  if(r.length!==8) return Math.min(3.2,Math.sqrt(b.area)*.2)*.23;
  const side=i=>Math.hypot(r[(i*2+2)%8]-r[i*2],r[(i*2+3)%8]-r[i*2+1])/10, [a,c,d,e]=[0,1,2,3].map(side);
  return Math.min(2.8,Math.min(...(a+d>=c+e ? [c,e] : [a,d]))*.21)*.6;
}
function clearRoof(T,c,b) {
  const r=b.rings[0], n=r.length; let high=T.at(b.cx,b.cz);
  for(let i=0;i<n;i+=2) {
    const j=(i+2)%n, m=Math.max(1,Math.ceil(Math.hypot(r[j]-r[i],r[j+1]-r[i+1])/150));
    for(let k=0;k<m;k++) high=Math.max(high,T.at(c.ox+(r[i]+(r[j]-r[i])*k/m)/10,c.oz+(r[i+1]+(r[j+1]-r[i+1])*k/m)/10));
  }
  b.h=Math.max(b.h,high+Math.min(ROOF,b.h)+eaveDrop(b)-b.gd);
}

export function readChunks(buf, meta, open = true) {
  const dv = new DataView(buf), out = []; let p = 0;
  while (p < buf.byteLength) {
    const ci = dv.getUint8(p), cj = dv.getUint8(p + 1), n = dv.getUint32(p + 2, true); p += 6;
    const c = { ci, cj, ox: meta.x0 + ci * meta.chunk + 500, oz: meta.z0 + cj * meta.chunk + 500, b: [] };
    const mapped = attributes[ci + "," + cj], cut = open && passages[ci + "," + cj];
    for (let q = 0; q < n; q++) {
      const b = { e: dv.getUint8(p), lo: dv.getInt16(p + 2, true) / 10, gd: dv.getInt16(p + 4, true) / 10, h: dv.getUint16(p + 6, true) / 10, mh: dv.getUint16(p + 8, true) / 10, rings: [] };
      const nr = dv.getUint8(p + 1); p += 10;
      for (let r = 0; r < nr; r++) {
        const m = dv.getUint16(p, true), a = new Int16Array(m * 2); p += 2; let x = 0, z = 0;
        for (let i = 0; i < m; i++, p += 4) { x += dv.getInt16(p, true); z += dv.getInt16(p + 2, true); a[i * 2] = x; a[i * 2 + 1] = z; }
        b.rings.push(a);
      }
      b.corners = b.rings[0].length;
      if (cut?.[q]?.[2]) b.rings = cut[q][2].map(r => Int16Array.from(r));
      const o = b.rings[0]; let A = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) { A += o[j] * o[i + 1] - o[i] * o[j + 1]; x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); z0 = Math.min(z0, o[i + 1]); z1 = Math.max(z1, o[i + 1]); }
      b.area = Math.abs(A) / 200; b.sgn = Math.sign(A); b.box = [x0, z0, x1, z1]; b.cx = c.ox + (x0 + x1) / 20; b.cz = c.oz + (z0 + z1) / 20;
      if (mapped?.[q]) Object.assign(b, mapped[q]);
      if (cut?.[q]) b.open = { low: cut[q][0], span: cut[q][1] };
      c.b.push(b);
    }
    out.push(c);
  }
  return out;
}

export const inside = (o, x, z) => { let r = false; for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) if ((o[i + 1] > z) !== (o[j + 1] > z) && x < (o[j] - o[i]) * (z - o[i + 1]) / (o[j + 1] - o[i + 1]) + o[i]) r = !r; return r; };

// moves an outline outwards (or inwards when d < 0) by d decimetres; null when the outline is too tight for it
function offset(r, sgn, d) {
  const m = r.length / 2, o = new Array(r.length);
  for (let i = 0; i < m; i++) {
    const a = (i + m - 1) % m * 2, b = i * 2, c = (i + 1) % m * 2; let ax = r[b] - r[a], az = r[b + 1] - r[a + 1], bx = r[c] - r[b], bz = r[c + 1] - r[b + 1]; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
    const nx = az / la + bz / lb, nz = -ax / la - bx / lb, q = Math.max(.5, 1 + (ax * bx + az * bz) / la / lb); o[b] = r[b] + nx / q * d * sgn; o[b + 1] = r[b + 1] + nz / q * d * sgn;
  }
  if (d < 0) for (let i = 0; i < m; i++) { const b = i * 2, c = (i + 1) % m * 2; if ((o[c] - o[b]) * (r[c] - r[b]) + (o[c + 1] - o[b + 1]) * (r[c + 1] - r[b + 1]) <= 0) return null; }
  return o;
}
const ROOFS = [[.45, 1], [.66, 2], [.84, 8], [.89, 6], [.92, 7], [1, 0]]; // share of each roof kind, judged from satellite views

// Balconies start above the bank or grocery storefront: extra height in metres over the usual three.
const bankFronts=branches.filter(b=>!/^(totem|plate)/.test(b[1])).map(([,,x,z,a,w,h,o,,,ground])=>[x,z,a,w,ground+h+.3+(o.lift??0)+(o.two?2.8:0)]);
function overShop(x,z,half,ground) {
  if(marketWall(x,z,half+1)) return 3;
  for(const [id,,,,X,Z,deg,w] of stores) {
    const dx=x-X, dz=z-Z;
    if(Math.abs(dx)>30 || Math.abs(dz)>30) continue;
    const a=deg*Math.PI/180;
    if(Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<3.5 && Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<w/2+half)
      return id==="saburtalo" || id==="vake" ? 6 : 3;
  }
  for(const [X,Z,a,w,top] of bankFronts) {
    const dx=x-X, dz=z-Z;
    if(Math.abs(dx)<40 && Math.abs(dz)<40 && Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<3.5 && Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<w/2+half) return Math.max(0,Math.ceil((top-ground-3)/3)*3);
  }
  return 0;
}
// ---- openings where a street runs through a building
const crown = ([, , , , top], eave) => Math.min(top / 10, eave - .3);
// Height where the ordinary wall begins: just over the opening, or the next floor line so that no window is cut.
function passageTop(b, floor, eave) {
  const y = Math.max(...b.open.span.map(s => crown(s, eave))) + .12, n = (y - b.gd) / floor, part = n - Math.floor(n);
  return Math.min(part < .2 || part > .84 ? y : b.gd + Math.ceil(n) * floor, eave - .1);
}
// Extra height that keeps a balcony of the given half length clear of an opening below it.
function overPassage(b, x, z, half, floor) {
  let up = 0;
  for (const [X, Z, a, w, top, , ring] of b.open?.span ?? []) {
    const s = Math.sin(a / 1000), c = Math.cos(a / 1000);
    if (Math.abs((x - X) * s - (z - Z) * c) > w + half + 2) continue;
    let near = 1e9;
    for (let i = 0; i < ring.length; i += 3) near = Math.min(near, Math.hypot(ring[i] - x, ring[i + 1] - z));
    if (near < w * 2 + half + 15) up = Math.max(up, Math.ceil((top / 10 + .2 - b.gd - 3) / floor) * floor);
  }
  return up;
}
function passageWalls(b, { v, nv, X, col, t, H, seed, roof, bottom, Y, along, lite }) {
  const inner = col.map(c => c * .74 | 0), trim = col.map(c => Math.min(255, c * 1.1 + 12 | 0));
  const quad = (p, q, y0, y1, y2, y3, paint, type, k = 4) => { // p y0..y1, q y2..y3
    const f = v(p[0], y0, p[1], paint, type, along(y0), H, seed, k); v(p[0], y1, p[1], paint, type, along(y1), H, seed, k);
    v(q[0], y2, q[1], paint, type, along(y2), H, seed, k); v(q[0], y3, q[1], paint, type, along(y3), H, seed, k);
    X.push(f, f + 1, f + 2, f + 1, f + 3, f + 2);
  };
  for (const ring of b.open.low) for (let i = 0; i < ring.length; i += 3) {
    const j = (i + 3) % ring.length, own = ring[i + 2];
    quad([ring[i], ring[i + 1]], [ring[j], ring[j + 1]], bottom, Y, bottom, Y, own ? col : inner, own ? t : 9, own ? roof : 4);
  }
  for (const span of b.open.span) {
    const [cx, cz, angle, half, , arch, ring] = span, s = Math.sin(angle / 1000), c = Math.cos(angle / 1000), n = ring.length / 3, top = Math.min(span[4] / 10, Y - .1);
    const rise = arch === 1 ? Math.min(half / 10, top - b.gd - 1.2) : arch === 2 ? Math.min(half * .035, .8) : 0, steps = rise ? lite ? 6 : 16 : 1;
    // Position across the opening, -1 to 1, and the height of the ceiling there.
    const u = p => ((p[0] - cx) * s - (p[1] - cz) * c) / half, at = k => top - rise * (1 - Math.sqrt(Math.max(0, 1 - k * k)));
    const stops = Array.from({ length: steps + 1 }, (_, k) => -Math.cos(Math.PI * k / steps)), P = Array.from({ length: n }, (_, i) => [ring[i * 3], ring[i * 3 + 1]]);
    for (let i = 0; i < n; i++) if (ring[i * 3 + 2]) { // the wall over the opening
      const p = P[i], q = P[(i + 1) % n], up = u(p), uq = u(q), on = k => { const f = (k - up) / (uq - up); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
      if (Math.abs(uq - up) < .03) continue;
      const lo = Math.max(-1, Math.min(up, uq)), hi = Math.min(1, Math.max(up, uq)), l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l * 1.4, nz = (p[0] - q[0]) / l * 1.4;
      for (let k = 0; k < steps; k++) {
        const e = Math.max(lo, stops[k]), g = Math.min(hi, stops[k + 1]);
        if (g - e < 1e-4) continue;
        quad(on(e), on(g), at(e), Y, at(g), Y, col, 9);
        if (arch !== 1 || lite) continue;
        const wide = 1 + (half > 20 ? 5 : 3.2) / half, f = nv(); // stone surround
        for (const [t, r] of [[e, 1], [e, wide], [g, 1], [g, wide]]) { const w = on(t * r), y = top - rise + (at(t) - top + rise) * r; v(w[0] + nx, y, w[1] + nz, trim, 9, 5, H, seed, 4); }
        X.push(f, f + 1, f + 2, f + 1, f + 3, f + 2);
      }
    }
    for (let k = 0; k < steps; k++) { // ceiling, in strips along the road when it is vaulted
      let part = P;
      if (rise) for (const [m, sign] of [[stops[k], 1], [stops[k + 1], -1]]) part = part.flatMap((p, i) => {
        const o = part[(i + part.length - 1) % part.length], d = (u(p) - m) * sign, e = (u(o) - m) * sign, out = [];
        if (d >= 0 !== e >= 0) { const f = d / (d - e); out.push([p[0] + (o[0] - p[0]) * f, p[1] + (o[1] - p[1]) * f]); }
        if (d >= 0) out.push(p);
        return out;
      });
      if (part.length < 3) continue;
      let tri = []; try { tri = ShapeUtils.triangulateShape(part.map(p => new Vector2(...p)), []); } catch (e) { /* no ceiling */ }
      const type = Math.abs(at(stops[k + 1]) - at(stops[k])) > (stops[k + 1] - stops[k]) * half * .4 ? 9 : 7, f = nv();
      for (const p of part) v(p[0], at(Math.max(-1, Math.min(1, u(p)))), p[1], inner, type, 5, H, seed, 4);
      for (const [i, j, m] of tri) X.push(f + i, f + j, f + m);
    }
  }
}
// type: 0 house, 1 housing block, 2 tower, 3 big shed, 4 small shed, 5 old-town house, 6 church, 7 balcony stack, 8 timber gallery, 9 plain
// roof: 0 clay tile, 1 light metal, 2 dark red metal, 3 tower, 4 bitumen, 5 church, 6 bright red, 7 blue or green, 8 weathered
export function buildChunk(c, skip, churches, lite) {
  const P = [], C = [], I = [], X = [], O = [], start = []; let nv = 0, cx = 0, cz = 0;
  const v = (x, y, z, col, t, a, H, seed, roof) => { P.push(Math.round(x), Math.round(y * 10), Math.round(z), 0); C.push(col[0], col[1], col[2], t); I.push(Math.max(0, Math.min(65535, Math.round(a * 10))), Math.round(H * 10), seed, roof); O.push(cx, cz); return nv++; };
  const cap = (ring, base, step = 1) => { let tri = []; try { tri = ShapeUtils.triangulateShape(ring, []); } catch (e) { return; } for (const [a, d, g] of tri) { const A = ring[a], B = ring[d], D = ring[g], w = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x), p = base + a * step, q = base + d * step, r = base + g * step; w > 0 ? X.push(p, r, q) : X.push(p, q, r); } };
  const vec = r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new Vector2(r[i], r[i + 1])); return a; };
  // a box standing against a wall or on a roof: centre, direction along it, half length, half depth (decimetres)
  const box = (x, z, tx, tz, hl, hd, y0, y1, gd, col, t, seed) => { const ox = cx, oz = cz; cx = x | 0; cz = z | 0; const f = nv; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const y of [y0, y1]) v(x + tx * hl * a - tz * hd * b, y, z + tz * hl * a + tx * hd * b, col, t, y - gd, y1 - gd, seed, 4); for (let e = 0; e < 4; e++) { const p = f + e * 2, q = f + (e + 1) % 4 * 2; X.push(p, p + 1, q, q, p + 1, q + 1); } X.push(f + 1, f + 5, f + 3, f + 1, f + 7, f + 5, f, f + 2, f + 4, f, f + 4, f + 6); cx = ox; cz = oz; };
  for (const b of c.b) {
    start.push(nv); if (skip(b)) continue; cx = (b.box[0] + b.box[2]) >> 1; cz = (b.box[1] + b.box[3]) >> 1;
    let s = Math.abs(Math.imul(b.box[0] * 73 + b.box[1] * 31 + b.corners + c.ci * 911, 2654435761) ^ c.cj * 7919) >>> 0; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; rnd();
    const old = inOld(b.cx, b.cz), central = Math.hypot(b.cx + 1700, b.cz - 3200) < 2300, ch = churches && churches.find(q => Math.abs(q[0] - b.cx) < 60 && Math.abs(q[1] - b.cz) < 60 && inside(b.rings[0], (q[0] - c.ox) * 10, (q[1] - c.oz) * 10) && b.area < 1500 && b.h < 30);
    const t = ch ? 6 : b.area < 45 ? 4 : b.h >= 38 ? 2 : b.h < 14 && b.area > 1400 && !central ? 3 : b.h >= 14 && !(old && b.h < 19) && !(central && b.h < 30) ? 1 : old || central ? 5 : 0;
    // A pitched eave would cut across the sign of a low shop building.
    const shape = b.h < 6.2 && t !== 6 && holdsShop(b.cx, b.cz, (x, z) => inside(b.rings[0], (x - c.ox) * 10, (z - c.oz) * 10)) ? 'flat' : b.shape;
    const pal = t === 2 ? TOWER : t === 3 || t === 4 ? SHEDS : t === 1 ? BLOCK : HOUSE, k = .86 + rnd() * .2, col = b.color || (t === 6 ? [216, 192, 146] : pal[rnd() * pal.length | 0].map(q => Math.min(255, q * k | 0)));
    const seed = rnd() * 65535 | 0, rn = rnd(), low = t === 0 || t === 5 || t === 4, roof = shape === 'flat' ? 4 : t === 6 ? 5 : t === 3 ? (rn < .82 ? 1 : rn < .9 ? 7 : rn < .96 ? 6 : 8) : low ? b.area > 500 ? (rn < .45 ? 1 : rn < .8 ? 4 : rn < .9 ? 2 : 0) : ROOFS.find(q => rn < q[0])[1] : t === 2 ? 3 : rn < .16 ? 1 : 4;
    const bottom = b.mh > 0 ? b.gd + b.mh : b.lo - 1, top = Math.max(b.gd + b.h, b.lo + 2.2), H = top - b.gd, o = b.rings[0], sg = b.sgn || 1, n = o.length / 2, one = b.rings.length === 1 && !b.mh, pitched = one && shape !== 'flat' && (shape || low || t === 6 || t === 3 && n === 4 && b.area < 4000);
    const hip = pitched && n === 4, L4 = hip && (i => Math.hypot(o[(i * 2 + 2) % 8] - o[i * 2], o[(i * 2 + 3) % 8] - o[i * 2 + 1])); let e0 = 0, rise = 0, inn = null;
    if (hip) { e0 = L4(0) + L4(2) >= L4(1) + L4(3) ? 0 : 1; rise = Math.min(2.8, Math.min(L4(1 - e0), L4(3 - e0)) / 10 * (t === 4 ? .12 : t === 3 ? .1 : .21)); }
    else if (pitched && n < 24 && b.area > 30) for (const d of [.2, .13, .08]) { const w = Math.min(32, Math.sqrt(b.area) * 10 * d); inn = offset(o, sg, -w); if (inn) { rise = w / 10 * .38; break; } }
    const slope = hip || inn, eave = slope ? top - rise * .6 : top;
    // Above an opening the outer walls start at Y; passageWalls draws everything below it.
    const Y = b.open ? passageTop(b, t === 1 || t === 2 ? 3 : 3.3, eave) : bottom, along = y => (y - bottom) / (eave - bottom) * (eave - b.gd);
    if (b.open) passageWalls(b, { v, nv: () => nv, X, col, t, H, seed, roof, bottom, Y, along, lite });
    const f = nv;
    for (const r of b.rings) {
      const m = r.length / 2, f = nv, flip = sg < 0;
      for (let i = 0; i < m; i++) { v(r[i * 2], Y, r[i * 2 + 1], col, t, along(Y), H, seed, roof); v(r[i * 2], eave, r[i * 2 + 1], col, t, eave - b.gd, H, seed, roof); }
      for (let i = 0; i < m; i++) { const j = (i + 1) % m, A = f + i * 2, B = f + j * 2; flip ? X.push(A, B, A + 1, A + 1, B, B + 1) : X.push(A, A + 1, B, A + 1, B + 1, B); }
    }
    if (slope) {
      const out = lite || t === 4 ? null : offset(o, sg, t === 5 ? 5.5 : 4), er = out || o, g = nv, ey = eave - (out ? .1 : 0); // eaves
      if (out) { for (let i = 0; i < n; i++) v(er[i * 2], ey, er[i * 2 + 1], col, t, H, H, seed, roof); for (let i = 0; i < n; i++) { const j = (i + 1) % n; X.push(f + i * 2 + 1, g + i, f + j * 2 + 1, f + j * 2 + 1, g + i, g + j); } }
      const T = i => out ? g + i : f + i * 2 + 1;
      if (hip) {
        const q = i => (i + e0) % 4, mid = (a, b2) => [(er[a * 2] + er[b2 * 2]) / 2, (er[a * 2 + 1] + er[b2 * 2 + 1]) / 2], m1 = mid(q(1), q(2)), m0 = mid(q(3), q(0)), k1 = b.shape === 'hipped' ? .22 : b.shape === 'gabled' || t === 3 || t === 4 || rnd() < .35 ? 0 : .2, a = v(m0[0] + (m1[0] - m0[0]) * k1, eave + rise, m0[1] + (m1[1] - m0[1]) * k1, col, t, H, H, seed, roof), z = v(m1[0] + (m0[0] - m1[0]) * k1, eave + rise, m1[1] + (m0[1] - m1[1]) * k1, col, t, H, H, seed, roof);
        const F = sg > 0 ? (x, y, w) => X.push(x, w, y) : (x, y, w) => X.push(x, y, w); F(T(q(0)), T(q(1)), z); F(T(q(0)), z, a); F(T(q(1)), T(q(2)), z); F(T(q(2)), T(q(3)), a); F(T(q(2)), a, z); F(T(q(3)), T(q(0)), a);
      } else { const h = nv; for (let i = 0; i < n; i++) v(inn[i * 2], eave + rise, inn[i * 2 + 1], col, t, H, H, seed, roof); for (let i = 0; i < n; i++) { const j = (i + 1) % n; X.push(T(i), h + i, T(j), T(j), h + i, h + j); } cap(vec(inn), h); }
      if (!lite && low && t !== 4 && b.area > 70 && rnd() < .5) { const x = cx + (rnd() - .5) * 20, z = cz + (rnd() - .5) * 20; if (inside(o, x, z)) box(x, z, 1, 0, 3, 3, eave, eave + rise + .9, b.gd, [150, 96, 74], 9, seed); }
    } else {
      const wall = !lite && one && t !== 4 && n < 60 && offset(o, sg, -3.2);
      if (wall) { // parapet, with the roof deck set below it
        const g = nv, dy = top - (t === 2 ? 1.1 : .75); for (let i = 0; i < n; i++) { v(wall[i * 2], top, wall[i * 2 + 1], col, 9, H, H, seed, 4); v(wall[i * 2], dy, wall[i * 2 + 1], col, 9, H, H, seed, roof); }
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = f + i * 2 + 1, B = f + j * 2 + 1, D = g + i * 2, E = g + j * 2; X.push(A, D, B, B, D, E, D, D + 1, E, E, D + 1, E + 1); }
        cap(vec(wall), g + 1, 2);
        if (b.area > 110) { let bl = 0, tx = 1, tz = 0; for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) { const l = Math.hypot(o[i] - o[j], o[i + 1] - o[j + 1]); if (l > bl) { bl = l; tx = (o[i] - o[j]) / l; tz = (o[i + 1] - o[j + 1]) / l; } }
          const want = Math.min(7, 1 + b.area / 170 | 0); for (let k = 0, got = 0; k < want * 3 && got < want; k++) { const u = want < 2 ? 0 : (k / (want * 3 - 1) - .5) * bl * .86, w = (rnd() - .5) * 30, x = cx + tx * u - tz * w, z = cz + tz * u + tx * w, big = got % 2 === 0, hl = big ? 26 : 10, hd = big ? 17 : 8; if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(q => inside(wall, x + tx * hl * q[0] - tz * hd * q[1], z + tz * hl * q[0] + tx * hd * q[1]))) { box(x, z, tx, tz, hl, hd, dy, dy + (big ? 2.7 : 1.3), b.gd, big ? col : [150, 156, 160], 9, seed); got++; } } }
      } else { const all = b.rings.flatMap(vec); let tri = []; try { const vs = b.rings.map(vec); tri = ShapeUtils.triangulateShape(vs[0], vs.slice(1)); } catch (e) { /* unusable outline: walls only */ } for (const [a, d, g] of tri) { const A = all[a], B = all[d], D = all[g], w = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x), p = f + a * 2 + 1, q = f + d * 2 + 1, r = f + g * 2 + 1; w > 0 ? X.push(p, r, q) : X.push(p, q, r); } }
    }
    // Raised cornices and a stone string course on historic Rustaveli frontages.
    if (!lite && one && t===5 && H>8 && b.cz>2600 && b.cz<4020 &&
        Math.abs(b.cx+1540-(b.cz-4030)*.62)<95) {
      const trim=col.map(v=>Math.min(255,v+23));
      for(let j=0;j<n;j++) {
        const z=(j+1)%n, dx=o[z*2]-o[j*2], dz=o[z*2+1]-o[j*2+1], l=Math.hypot(dx,dz);
        if(l<50) continue;
        const x=o[j*2]+dx/2, y=o[j*2+1]+dz/2;
        for(const [h,d] of [[eave-.5,4],[eave-.92,2],...(b.open ? [] : [[b.gd+3.21,2.6]])])
          box(x,y,dx/l,dz/l,l/2+1,d,h,h+.22,b.gd,trim,9,seed);
      }
    }
    if (!lite && one && !b.bare && (t === 1 || t === 5 && b.h > 5.6)) for (let i = 0; i < n; i++) { // balconies
      const j = (i + 1) % n, dx = o[j * 2] - o[i * 2], dz = o[j * 2 + 1] - o[i * 2 + 1], l = Math.hypot(dx, dz), tx = dx / l, tz = dz / l, nx = tz * sg, nz = -tx * sg;
      if (t === 1) { if (l < 85) continue; const k = Math.max(1, Math.round(l / 66)), stp = l / k; for (let q = 0; q < k; q++) { if ((seed + q * 7 + i * 3) % 5 === 0) continue; const u = (q + .5) * stp, x = o[i * 2] + tx * u + nx * 5.5, z = o[i * 2 + 1] + tz * u + nz * 5.5, y0 = b.gd + 3 + Math.max(overShop(c.ox + x / 10, c.oz + z / 10, 1.6, b.gd), overPassage(b, x, z, 16, 3)), y1 = Math.min(top - .3, b.gd + 3 + Math.floor((H - 3.4) / 3) * 3); if (y1 - y0 > 2) box(x, z, tx, tz, 15.5, 5.6, y0, y1, b.gd, col, 7, seed); } }
      else if (l > 60 && b.h < 14 && rnd() < .5) { const hl = Math.min(l * .42, 62), y1 = Math.min(eave - .1, b.gd + 3.15 + Math.max(1, Math.floor((eave - b.gd - 3.1) / 3.3)) * 3.3); const y0 = b.gd + 3.15 + Math.max(overShop(c.ox + (o[i * 2] + dx / 2) / 10, c.oz + (o[i * 2 + 1] + dz / 2) / 10, hl / 10, b.gd) * 1.1, overPassage(b, o[i * 2] + dx / 2, o[i * 2 + 1] + dz / 2, hl, 3.3)); if (y1 - Math.max(y0, b.gd + 3) > 1.8) box(o[i * 2] + dx / 2 + nx * 6, o[i * 2 + 1] + dz / 2 + nz * 6, tx, tz, hl, 6, y0, y1, b.gd, [[104, 66, 42], [84, 58, 44], [92, 118, 112], [132, 108, 84]][seed % 4], 8, seed); }
    }
    if (ch) { // drum and cone, the outline every Georgian church shares
      const R = Math.min(4.5, Math.max(1.6, Math.sqrt(b.area) * .16)), x = cx, z = cz, n = 10, y1 = top + R * 2, y2 = y1 + R * 2.1, g = nv;
      for (let i = 0; i < n; i++) { const a = i / n * 6.2832, X1 = x + Math.cos(a) * R * 10, Z1 = z + Math.sin(a) * R * 10; v(X1, top - 1.5, Z1, col, 6, 0, H, seed, 5); v(X1, y1, Z1, col, 6, y1 - b.gd, H, seed, 5); }
      const tip = v(x, y2, z, col, 6, 0, H, seed, 5);
      for (let i = 0; i < n; i++) { const A = g + i * 2, B = g + (i + 1) % n * 2; X.push(A, A + 1, B, A + 1, B + 1, B, A + 1, tip, B + 1); }
    }
  }
  return { pos: new Int16Array(P), col: new Uint8Array(C), inf: new Uint16Array(I), ctr: new Int16Array(O), idx: nv > 65535 ? new Uint32Array(X) : new Uint16Array(X), start };
}

export function readRoads(buf, open = true) {
  const dv = new DataView(buf), n = dv.getUint32(0, true), out = []; let p = 4;
  for (let q = 0; q < n; q++) {
    const k = dv.getUint8(p), w = dv.getUint8(p + 1) / 8, f = dv.getUint8(p + 2), id = dv.getUint16(p + 3, true), m = dv.getUint16(p + 5, true); p += 7;
    const c = new Float32Array(m * 3), br = new Uint8Array(m), pier = new Uint8Array(m), s = new Float32Array(m); let x = dv.getInt32(p, true), z = dv.getInt32(p + 4, true), y = dv.getInt32(p + 8, true); p += 12;
    for (let i = 0; i < m; i++) { if (i) { x += dv.getInt16(p, true); z += dv.getInt16(p + 2, true); y += dv.getInt16(p + 4, true); p += 6; } c[i * 3] = x / 4; c[i * 3 + 1] = y / 10; c[i * 3 + 2] = z / 4; if (i) s[i] = s[i - 1] + Math.hypot(c[i * 3] - c[i * 3 - 3], c[i * 3 + 2] - c[i * 3 - 1]); }
    for (const a of [br, pier]) { for (let i = 0; i < m; i++) a[i] = dv.getUint8(p + (i >> 3)) >> (7 - (i & 7)) & 1; p += (m + 7) >> 3; }
    const wv = new Uint8Array(m); for (let i = 0; i < m; i++) wv[i] = (i ? wv[i - 1] : 0) + dv.getUint8(p++);
    out.push({ k, w, wv, one: f & 1, t0: f & 2, t1: f & 4, id, c, br, pier, s, m });
  }
  if(open==='packed') return out;
  setDirections(out);
  if(open==='directed') return out;
  heroesSquare(out);
  groundStreets(out);
  // Mapped surface approaches missing from the packed network. Use the
  // same draping, junction, occupancy and clearance logic as other streets.
  for(const [osm,k,w,points] of links) {
    const m=points.length, c=new Float32Array(m*3), s=new Float32Array(m);
    for(const [i,[x,z]] of points.entries()) {
      c[3*i]=x; c[3*i+2]=z;
      if(i) s[i]=s[i-1]+Math.hypot(x-points[i-1][0],z-points[i-1][1]);
    }
    out.push({osm,k,w,m,c,s,wv:new Uint8Array(m).fill(w*8),br:new Uint8Array(m),
      pier:new Uint8Array(m),one:0,t0:0,t1:0,id:65535});
  }
  if(open) joinPassages(out);
  if(open && open!=='narrow') widen(out);
  if(open && open!=='rough' && open!=='narrow') { tidyRoads(out); kerbs(out); roundCorners(out); }
  joinRails(out);
  return out;
}

// One-way roads run the way traffic does, and pieces that doubled back on themselves are separate roads.
function setDirections(roads) {
  for(const [i,...runs] of oneways) {
    const r=roads[i], parts=runs.map(([a,b,dir])=>{
      const m=b-a+1, back=dir<0, at=j=>back ? b-j : a+j, pick=list=>list.constructor.from({length:m},(_,j)=>list[at(j)]);
      const c=new Float32Array(m*3), s=new Float32Array(m), t0=a===0 && r.t0, t1=b===r.m-1 && r.t1;
      for(let j=0;j<m;j++) { for(let k=0;k<3;k++) c[j*3+k]=r.c[at(j)*3+k]; s[j]=Math.abs(r.s[at(j)]-r.s[at(0)]); }
      return {...r,one:dir ? 1 : 0,t0:back ? t1 : t0,t1:back ? t0 : t1,m,c,s,wv:pick(r.wv),br:pick(r.br),pier:pick(r.pier)};
    });
    roads[i]=parts[0]; roads.push(...parts.slice(1));
  }
}

// The interchange at Heroes' Square is drawn from its own survey.
function heroesSquare(roads) {
  const old=new Set(replaced); let n=0;
  for(const [i,a,b,...node] of shortened) { // the rest of these carries on from a new road
    const r=roads[i], P=[]; for(let j=a;j<=b;j++) P.push([r.c[j*3],r.c[j*3+1],r.c[j*3+2],r.wv[j],r.br[j],r.pier[j]]);
    if(!node.length) ; else if(a) P.unshift([...node,r.wv[a],0,0]); else P.push([...node,r.wv[b],0,0]);
    setPoints(r,P);
  }
  for(let i=0;i<roads.length;i++) if(!old.has(i)) roads[n++]=roads[i];
  roads.length=n;
  for(const [k,id,setts,p] of carriageways) {
    const m=p.length/6, c=new Float32Array(m*3), s=new Float32Array(m), column=(at,scale=1)=>Uint8Array.from({length:m},(_,i)=>Math.round(p[i*6+at]*scale));
    for(let i=0;i<m;i++) { c.set(p.slice(i*6,i*6+3),i*3); if(i) s[i]=s[i-1]+Math.hypot(p[i*6]-p[i*6-6],p[i*6+2]-p[i*6-4]); }
    const wv=column(3,8);
    roads.push({k,w:Math.max(...wv)/8,wv,one:1,t0:0,t1:0,id,c,s,m,br:column(4),pier:column(5),setts,surveyed:1});
  }
}

// The network stops at both ends of every tunnel. Where that is a gateway through a building,
// the road carries on at street level and its ends are no longer dark.
function joinPassages(roads) {
  for(const [i,...widths] of passageWidths) for(const [p,w] of widths) roads[i].wv[p]=w;
  const end=id=>{
    const r=roads[id>>1], a=id&1 ? r.m-1 : 0;
    if(id&1) r.t1=0; else r.t0=0;
    return {r,x:r.c[a*3],y:r.c[a*3+1],z:r.c[a*3+2],w:r.wv[a]};
  };
  for(const [from,to,width,k,X,Z] of passageLinks) {
    const a=end(from), b=to<0 ? {x:X,y:a.y,z:Z,w:width} : end(to), l=Math.hypot(b.x-a.x,b.z-a.z);
    if(a.r.one && !(from&1)) [a.x,b.x,a.y,b.y,a.z,b.z]=[b.x,a.x,b.y,a.y,b.z,a.z]; // one-way traffic enters here
    const wide=k<3 ? [a.w,width,width,b.w] : [a.w,b.w].map(w=>Math.min(w,width)), m=wide.length, t=m>2 ? [0,1/3,2/3,1] : [0,1];
    roads.push({k,w:Math.max(...wide)/8,wv:Uint8Array.from(wide),one:a.r.one,t0:0,t1:0,id:a.r.id,passage:1,m,
      c:Float32Array.from(t.flatMap(f=>[a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.z+(b.z-a.z)*f])),
      s:Float32Array.from(t,f=>f*l),br:new Uint8Array(m),pier:new Uint8Array(m)});
  }
}

function setPoints(r,points) { // [x,y,z,width,bridge,pier]
  const m=r.m=points.length; r.c=Float32Array.from(points.flatMap(p=>p.slice(0,3)));
  r.wv=Uint8Array.from(points,p=>p[3]); r.br=Uint8Array.from(points,p=>p[4]); r.pier=Uint8Array.from(points,p=>p[5]);
  r.s=new Float32Array(m); for(let i=1;i<m;i++) r.s[i]=r.s[i-1]+Math.hypot(r.c[i*3]-r.c[i*3-3],r.c[i*3+2]-r.c[i*3-1]);
}

// Streets with a bus lane get the width of their real number of lanes where there is room (source/buswidths.py).
function widen(roads) {
  for(const [i,...widths] of busWidths) for(const [p,w] of widths) roads[i].wv[p]=w;
  for(const [i] of busWidths) roads[i].w=Math.max(...roads[i].wv)/8;
}

// Corrections found by source/roads-tidy.py: ends that stop just short of a street, sudden changes of
// width, and bends that were drawn as a single corner.
function tidyRoads(roads) {
  for(const [i,...widths] of tapers) for(const [p,w] of widths) roads[i].wv[p]=w;
  const list=r=>Array.from({length:r.m},(_,i)=>[r.c[i*3],r.c[i*3+1],r.c[i*3+2],r.wv[i],r.br[i],r.pier[i]]);
  for(const [i,...bends] of corners) {
    const r=roads[i], P=list(r), cut=new Map(bends.map(([p,d])=>[p,d/10])), out=[];
    P.forEach((p,j)=>{
      const d=cut.get(j);
      if(d===undefined) return out.push(p);
      if(!d) return; // repeated point
      const near=q=>{ const f=d/(Math.hypot(q[0]-p[0],q[2]-p[2])||1); return [0,1,2,3].map(k=>p[k]+(q[k]-p[k])*f); };
      const a=near(P[j-1]), b=near(P[j+1]), turn=Math.abs(Math.atan2((p[0]-a[0])*(b[2]-p[2])-(p[2]-a[2])*(b[0]-p[0]),(p[0]-a[0])*(b[0]-p[0])+(p[2]-a[2])*(b[2]-p[2])));
      const n=Math.max(2,Math.min(9,Math.ceil(turn/.2)));
      for(let k=0;k<=n;k++) { const t=k/n; out.push([0,1,2,3].map(e=>(1-t)**2*a[e]+2*t*(1-t)*p[e]+t*t*b[e]).concat(p[4],k===n>>1 ? p[5] : 0)); }
    });
    setPoints(r,out);
  }
  for(const [id,x,z] of joins) {
    const r=roads[id>>1], P=list(r), e=P[id&1 ? r.m-1 : 0], p=[x,e[1],z,e[3],0,0];
    if(id&1) P.push(p); else P.unshift(p);
    setPoints(r,P);
  }
}

// Kerbs and lane lines stop where another street joins. For both edges of every point this keeps the
// distance to the nearest other carriageway: below zero is on it.
function kerbs(roads) {
  const size=32, cells=new Map(), key=(x,z)=>Math.floor(x/size)*100003+Math.floor(z/size);
  roads.forEach((r,id)=>{ if(r.k<4) for(let i=1;i<r.m;i++) {
    const a=i*3-3, x0=Math.min(r.c[a],r.c[a+3])-20, x1=Math.max(r.c[a],r.c[a+3])+20, z0=Math.min(r.c[a+2],r.c[a+5])-20, z1=Math.max(r.c[a+2],r.c[a+5])+20;
    for(let X=Math.floor(x0/size);X<=Math.floor(x1/size);X++) for(let Z=Math.floor(z0/size);Z<=Math.floor(z1/size);Z++) {
      const k=X*100003+Z; let list=cells.get(k); if(!list) cells.set(k,list=[]); list.push(id,i);
    }
  }});
  for(const [id,r] of roads.entries()) if(r.k<3) {
    r.kerb=new Float32Array(r.m*2);
    for(let i=0;i<r.m;i++) {
      const a=Math.max(0,i-1)*3, b=Math.min(r.m-1,i+1)*3, l=Math.hypot(r.c[b]-r.c[a],r.c[b+2]-r.c[a+2])||1, dx=(r.c[b]-r.c[a])/l, dz=(r.c[b+2]-r.c[a+2])/l, w=r.wv[i]/16;
      for(const e of [0,1]) {
        const x=r.c[i*3]-dz*w*(e*2-1), z=r.c[i*3+2]+dx*w*(e*2-1), list=cells.get(key(x,z))??[]; let best=12;
        for(let q=0;q<list.length;q+=2) if(list[q]!==id) {
          const o=roads[list[q]], j=list[q+1]*3, ox=o.c[j-3], oz=o.c[j-1], ex=o.c[j]-ox, ez=o.c[j+2]-oz, n=ex*ex+ez*ez;
          if(!n || Math.abs(o.c[j+1]-r.c[i*3+1])>1.5) continue;
          const t=((x-ox)*ex+(z-oz)*ez)/n;
          if(t<0 && list[q+1]===1 || t>1 && list[q+1]===o.m-1) continue; // past the end of that street
          const u=Math.max(0,Math.min(1,t));
          best=Math.min(best,Math.hypot(ox+ex*u-x,oz+ez*u-z)-o.wv[list[q+1]]/16);
        }
        r.kerb[i*2+e]=best;
      }
    }
  }
}

// Kerbs curve from one street into the next. Each corner is kept with a road that ends there:
// [point, asphalt outline, far side of the kerb, its width, number]. Corners beside a wall are tighter:
// source/corners.py lists them by number, with a tenth part of the usual radius.
export const kerbWidth=W=>W<5 ? .35 : W<8 ? .5 : .6; // as in the road shader
const narrow=new Map(tight);
export function roundCorners(roads,part=n=>(narrow.get(n) ?? 10)/10) {
  let count=0;
  const key=(x,z)=>Math.round(x*4)+','+Math.round(z*4), nodes=new Map(), usable=r=>r.k<3 && !r.setts;
  for(const r of roads) if(usable(r) && r.m>1) for(const i of [0,r.m-1]) if(!r.br[i]) { const k=key(r.c[i*3],r.c[i*3+2]); if(!nodes.has(k)) nodes.set(k,{r,i,arms:[]}); }
  for(const r of roads) if(usable(r)) for(let i=0;i<r.m;i++) {
    const node=nodes.get(key(r.c[i*3],r.c[i*3+2])); if(!node || r.br[i]) continue;
    for(const step of [-1,1]) {
      let j=i+step, long=0; if(j<0 || j>=r.m) continue;
      while(true) { long=Math.hypot(r.c[j*3]-r.c[i*3],r.c[j*3+2]-r.c[i*3+2]); if(long>9 || j+step<0 || j+step>=r.m) break; j+=step; }
      if(long<4) continue;
      const W=Math.min(r.wv[i],r.wv[j])/8;
      node.arms.push({dx:(r.c[j*3]-r.c[i*3])/long,dz:(r.c[j*3+2]-r.c[i*3+2])/long,half:W/2-kerbWidth(W),kb:kerbWidth(W),k:r.k,long});
    }
  }
  for(const {r,i,arms} of nodes.values()) if(arms.length>2) {
    const X=r.c[i*3], Z=r.c[i*3+2]; arms.sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx));
    arms.forEach((a,n)=>{
      const b=arms[(n+1)%arms.length], sin=a.dx*b.dz-a.dz*b.dx, cos=a.dx*b.dx+a.dz*b.dz, turn=Math.atan2(sin,cos);
      if(turn<.45 || turn>2.7) return;
      // Where the facing edges meet, as metres along either street.
      const meet=(p,q)=>[(q+p*cos)/sin,(p+q*cos)/sin], [u,v]=meet(a.half,b.half);
      const bulge=1/Math.sin(turn/2)-1, tan=Math.tan(turn/2);
      const full=Math.min(Math.max(a.k,b.k)>1 ? 5 : 8,2.6/bulge,(a.long*.9+4-u)*tan,(b.long*.9+4-v)*tan); if(full<1 || u<0 || v<0) return;
      const number=count++, R=full*part(number); if(R<.5) return;
            // A point s metres along a street and p metres to its side.
      const beside=(d,s,p,e)=>[X+d.dx*s-d.dz*p*e,Z+d.dz*s+d.dx*p*e];
      const t=R/tan, T1=beside(a,u+t,a.half,1), T2=beside(b,v+t,b.half,-1), nx=T1[0]-a.dz*R, nz=T1[1]+a.dx*R;
      const from=Math.atan2(T1[1]-nz,T1[0]-nx); let sweep=Math.atan2(T2[1]-nz,T2[0]-nx)-from; while(sweep>Math.PI) sweep-=2*Math.PI; while(sweep<-Math.PI) sweep+=2*Math.PI;
      const steps=Math.max(4,Math.round(R*Math.abs(sweep)/1.1)), kb=Math.max(a.kb,b.kb), arc=q=>Array.from({length:steps+1},(_,j)=>{ const g=from+sweep*j/steps; return [nx+Math.cos(g)*q,nz+Math.sin(g)*q]; });
      const [iu]=meet(Math.max(0,a.half-.45),Math.max(0,b.half-.45)), inner=beside(a,iu,Math.max(0,a.half-.45),1);
      (r.corners??=[]).push([i,[inner,beside(a,u+t,a.half-.45,1),...arc(R),beside(b,v+t,b.half-.45,-1)],arc(Math.max(.05,R-kb)),kb,number]);
    });
  }
}

// True inside an opening through the building; decimetres from the chunk centre.
export const inPassage=(b,x,z)=>!!b.open && b.open.span.some(([X,Z,angle,half,,,ring])=>{
  const c=Math.cos(angle/1000), s=Math.sin(angle/1000);
  if(Math.abs((x-X)*s-(z-Z)*c)>half) return false;
  return [0,2,-2].some(d=>{ // corners are rounded, so allow 20 cm along the road
    const px=x+c*d, pz=z+s*d;
    let r=false;
    for(let i=0,j=ring.length-3;i<ring.length;j=i,i+=3)
      if((ring[i+1]>pz)!==(ring[j+1]>pz) && px<(ring[j]-ring[i])*(pz-ring[i+1])/(ring[j+1]-ring[i+1])+ring[i]) r=!r;
    return r;
  });
});

// Split only where a straight triangle edge would cut through a hill or
// float over it. Adjacent faces test the same midpoint and agree on height.
function drape(T, P, I, S, indices, ox, oz) {
  function error(a,b,lift) {
    const i=a*3, j=b*3;
    const x=(P[i]+P[j])*.5+ox, z=(P[i+2]+P[j+2])*.5+oz;
    const gap=T.at(x,z)+lift-(P[i+1]+P[j+1])*.5;
    return Math.abs(gap)/(nearAvenue(x,z) ? .035 : inYard(x,z,4) ? .009 : .15);
  }
  function face(a,b,c,lift,depth=0) {
    if(depth<9) {
      const ab=error(a,b,lift), bc=error(b,c,lift), ca=error(c,a,lift);
      if(Math.max(ab,bc,ca)>1) {
        if(bc>ab && bc>=ca) [a,b,c]=[b,c,a];
        else if(ca>ab && ca>bc) [a,b,c]=[c,a,b];
        const m=P.length/3, x=(P[a*3]+P[b*3])*.5, z=(P[a*3+2]+P[b*3+2])*.5;
        P.push(x,T.at(x+ox,z+oz)+lift,z);
        for(let i=0;i<4;i++) I.push((I[a*4+i]+I[b*4+i])*.5);
        for(let i=0;i<2;i++) S.push((S[a*2+i]+S[b*2+i])*.5);
        face(a,m,c,lift,depth+1);
        face(m,b,c,lift,depth+1);
        return;
      }
      // A terrain peak can fall inside a long triangle without touching an edge.
      const x=(P[a*3]+P[b*3]+P[c*3])/3, z=(P[a*3+2]+P[b*3+2]+P[c*3+2])/3;
      const y=T.at(x+ox,z+oz)+lift;
      if(Math.abs(y-(P[a*3+1]+P[b*3+1]+P[c*3+1])/3)>.18) {
        const m=P.length/3;
        P.push(x,y,z);
        for(let i=0;i<4;i++) I.push((I[a*4+i]+I[b*4+i]+I[c*4+i])/3);
        for(let i=0;i<2;i++) S.push((S[a*2+i]+S[b*2+i]+S[c*2+i])/3);
        face(a,b,m,lift,depth+1);
        face(b,c,m,lift,depth+1);
        face(c,a,m,lift,depth+1);
        return;
      }
    }
    indices.push(a,b,c);
  }
  return face;
}

// Cuts triangles along the folds of the terrain, so that every surface laid on it keeps exactly
// its own height above the ground and overlapping streets never poke through each other.
function follow(T,P,I,S,indices,ox,oz) {
  const made=new Map(), value=(n,fold)=>{ const x=P[n*3]+ox-T.x0, z=P[n*3+2]+oz-T.z0; return fold===0 ? x : fold===1 ? z : x+z; };
  const cross=(a,b,fold,at,lift)=>{
    if(a>b) [a,b]=[b,a];
    const key=a+','+b+','+fold+','+at; let m=made.get(key); if(m!==undefined) return m;
    const va=value(a,fold), t=(at-va)/(value(b,fold)-va), mix=(list,n,k)=>list[a*n+k]+(list[b*n+k]-list[a*n+k])*t;
    m=P.length/3; const x=mix(P,3,0), z=mix(P,3,2);
    P.push(x,T.at(x+ox,z+oz)+lift,z); for(let k=0;k<4;k++) I.push(mix(I,4,k)); for(let k=0;k<2;k++) S.push(mix(S,2,k));
    made.set(key,m); return m;
  };
  // A fold of less than a centimetre needs no cut.
  const small=(part,k)=>{ const v=part.map(n=>P[n*3+k]); return Math.max(...v)-Math.min(...v)<T.g*.7; };
  const even=(part,d,lift)=>small(part,0) && small(part,2) && part.every((n,i)=>{
    const j=(i+1)%part.length, m=part[j]; if(d[i]*d[j]>=0) return true;
    const t=d[i]/(d[i]-d[j]), at=k=>P[n*3+k]+(P[m*3+k]-P[n*3+k])*t;
    return Math.abs(T.at(at(0)+ox,at(2)+oz)+lift-at(1))<near;
  }) && (step===T.g || part.every((n,i)=>{ // on the finer ground also halfway to the middle
    const m=part.length, mid=k=>(part.reduce((s,q)=>s+P[q*3+k],0)/m+P[n*3+k])/2;
    return Math.abs(T.at(mid(0)+ox,mid(2)+oz)+lift-mid(1))<near;
  }));
  let step, near;
  // Most small pieces on graded ground lie on it as they are.
  const off=(x,y,z,lift)=>Math.abs(T.at(x+ox,z+oz)+lift-y)>.02;
  const level=(a,b,c,lift)=>{
    const ax=P[a*3], ay=P[a*3+1], az=P[a*3+2], bx=P[b*3], by=P[b*3+1], bz=P[b*3+2], cx=P[c*3], cy=P[c*3+1], cz=P[c*3+2];
    if(Math.max(ax,bx,cx)-Math.min(ax,bx,cx)>13 || Math.max(az,bz,cz)-Math.min(az,bz,cz)>13) return false;
    return !(off((ax+bx)/2,(ay+by)/2,(az+bz)/2,lift) || off((bx+cx)/2,(by+cy)/2,(bz+cz)/2,lift) || off((ax+cx)/2,(ay+cy)/2,(az+cz)/2,lift) || off((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz)/3,lift));
  };
  return (a,b,c,lift)=>{
    let parts=[[a,b,c]]; step=T.split([a,b,c].map(n=>[P[n*3]+ox,P[n*3+2]+oz])); near=step===T.g ? .012 : .03;
    if(step<T.g && level(a,b,c,lift)) { indices.push(a,b,c); return; }
    for(let fold=0;fold<3;fold++) {
      const v=[a,b,c].map(n=>value(n,fold)/step), first=Math.floor(Math.min(...v)+1e-4)+1, last=Math.ceil(Math.max(...v)-1e-4)-1;
      for(let line=first;line<=last;line++) {
        const at=line*step, next=[];
        for(const part of parts) {
          const d=part.map(n=>{ const e=value(n,fold)-at; return Math.abs(e)<.002 ? 0 : e; });
          if(d.every(e=>e>=0) || d.every(e=>e<=0) || even(part,d,lift)) { next.push(part); continue; }
          const low=[], high=[];
          part.forEach((n,i)=>{
            const j=(i+1)%part.length; if(d[i]<=0) low.push(n); if(d[i]>=0) high.push(n);
            if(d[i]*d[j]<0) { const m=cross(n,part[j],fold,at,lift); low.push(m); high.push(m); }
          });
          next.push(low,high);
        }
        parts=next;
      }
    }
    for(const part of parts) for(let i=2;i<part.length;i++) indices.push(part[0],part[i-1],part[i]);
  };
}

// Ribbons that follow the ground, round ends that close every junction, and slabs, parapets and piers on bridges.
// inf: across (-1..1), kind, metres along, metres to the nearer end; siz: width (negative = one way), darkness of an underpass mouth
// Metres from a point in a tunnel to its nearer mouth.
function mouth(r,i) {
  let a=i, b=i; while(a>0 && r.br[a]===3) a--; while(b<r.m-1 && r.br[b]===3) b++;
  return Math.min(r.s[i]-r.s[a],r.s[b]-r.s[i]);
}
export function buildRoads(list, T, ox, oz, record) {
  const P = [], I = [], S = [], X = []; let nv = 0; const LIFT = [.44, .44, .44, .27, .3, .33], v = (x, y, z, e, k, s, r, w, d) => { P.push(x - ox, y, z - oz); I.push(e, k, s, r); S.push(w, d); return nv++; };
  const soft=drape(T,P,I,S,X,ox,oz), exact=follow(T,P,I,S,X,ox,oz);
  const lay=(a,b,c,lift)=>{ const x=P[a*3]+ox, z=P[a*3+2]+oz; (nearAvenue(x,z) || inYard(x,z,12) ? soft : exact)(a,b,c,lift); };
  // On a tight bend the inner edge of a wide lane runs backwards. Turn those
  // faces over so that their underside never shows.
  const surface=(a,b,c,lift)=>{
    const turn=(P[b*3]-P[a*3])*(P[c*3+2]-P[a*3+2])-(P[b*3+2]-P[a*3+2])*(P[c*3]-P[a*3]);
    if(turn>0) lay(a,c,b,lift); else lay(a,b,c,lift);
  };
  for (const [r, a, b] of list) {
    const c = r.c, L = r.s[r.m - 1], lift = LIFT[r.k], rows = [];
    for (let i = a; i <= b; i++) {
      const w = r.wv[i] / 16, W = r.one ? -w * 2 : w * 2;
      const i0 = Math.max(i - 1, 0), i1 = Math.min(i + 1, r.m - 1); let dx = c[i1 * 3] - c[i0 * 3], dz = c[i1 * 3 + 2] - c[i0 * 3 + 2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      let mi = 1; if (i > 0 && i < r.m - 1) { const ex = c[i1 * 3] - c[i * 3], ez = c[i1 * 3 + 2] - c[i * 3 + 2], el = Math.hypot(ex, ez) || 1; mi = 1 / Math.max(w < r.w / 2 - .2 ? .9 : .6, (ex * dx + ez * dz) / el); }
      const s = r.s[i], end = Math.min(s, L - s), dk = r.br[i]===3 ? Math.min(.8,mouth(r,i)/24) : Math.max(r.t0 ? 1 - s / 26 : 0, r.t1 ? 1 - (L - s) / 26 : 0, 0), row = [];
      const local=nearAvenue(c[i*3],c[i*3+2]);
      const divided=local && r.one && r.k===0 && Math.abs(avenue(c[i*3],c[i*3+2])[1])<7;
      for (const e of [-1, 1]) {
        // Overlap the inner kerbs by the sub-metre mapping tolerance.
        const offset=w*mi+(divided && e<0 ? .18 : 0);
        const x=c[i*3]-dz*offset*e, z=c[i*3+2]+dx*offset*e;
        const g=T.at(x,z), y=r.br[i]>1 ? c[i*3+1] : r.br[i] ? Math.max(c[i*3+1],g) : g;
        row.push(v(x,y+lift,z,e,r.setts ? 16 : r.k,s,end,W,dk));
      }
      rows.push(row);
    }
    for (let i = 1; i < rows.length; i++) {
      const [A,B]=rows[i-1], [C,D]=rows[i], start=X.length;
      // Lanes and footways are part of the paving inside a yard.
      const p=3*(a+i), foot=(r.k===3 || r.k===4) && inYard((c[p]+c[p-3])/2,(c[p+2]+c[p-1])/2);
      if(foot) ;
      else if(r.br[a+i-1] || r.br[a+i]) X.push(A,B,C,B,D,C);
      else {
        surface(A,B,C,lift);
        surface(B,D,C,lift);
        nv=P.length/3;
      }
      record?.(r,a+i-1,P,X,start,ox,oz);
    }
    if (r.k < 4 && !r.setts) for (const [i, on, cut] of [[a, a === 0, r.t0], [b, b === r.m - 1, r.t1]]) if (on && !cut && !(r.k===3 && inYard(c[i*3],c[i*3+2]))) { // junction cap
      const w=r.wv[i]/16, W=w*2, x=c[i*3], z=c[i*3+2], y=c[i*3+1], n=r.k<3 ? 14 : 8, kind=r.k<3 ? 17 : 18, high=(X1,Z1)=>(r.br[i] ? y : T.at(X1,Z1))+lift-.025;
      const o=v(x,high(x,z),z,0,kind,0,0,W,0), f=nv;
      for(let j=0;j<n;j++) { const t=j/n*6.28319, X1=x+Math.cos(t)*w, Z1=z+Math.sin(t)*w; v(X1,high(X1,Z1),Z1,1,kind,0,0,W,0); }
      for(let j=0;j<n;j++) if(r.br[i]) X.push(o,f+(j+1)%n,f+j); else surface(o,f+(j+1)%n,f+j,lift-.025);
      nv=P.length/3;
    }
    for(const [i,fill,back,kb] of r.corners ?? []) if(i===a && !i || i===b && i) {
      const put=([x,z],e)=>v(x,T.at(x,z)+lift,z,e,19,0,0,kb*2,0);
      const f=fill.map(p=>put(p,0)), g=f.slice(2,-1), h=back.map(p=>put(p,1));
      for(let j=2;j<f.length;j++) surface(f[0],f[j-1],f[j],lift);
      for(let j=1;j<g.length;j++) { surface(g[j-1],h[j-1],g[j],lift); surface(g[j],h[j-1],h[j],lift); }
      nv=P.length/3;
    }
    for (let i = a; i < b; i++) if (Math.max(r.br[i], r.br[i + 1]) === 1) { // sides of a deck
      const [A, B] = rows[i - a], [C, D] = rows[i - a + 1], W = r.wv[i] / 8, q = (n, d) => v(P[n * 3] + ox, P[n * 3 + 1] + d, P[n * 3 + 2] + oz, 0, 6, 0, 0, W, 0);
      const open = Math.min(r.s[i], L - r.s[i + 1]) > 22, above = n => P[n * 3 + 1] - T.at(P[n * 3] + ox, P[n * 3 + 2] + oz);
      for (const [e, m, n] of [[0, A, C], [1, B, D]]) {
        // No parapet across another carriageway that joins at this level.
        const joined = r.kerb && Math.min(r.kerb[i * 2 + e], r.kerb[i * 2 + 2 + e]) < .35, up = Math.min(above(m), above(n));
        const solid = r.solid && [i, i + 1].every(j => r.solid[j] || r.br[j] !== 1) && (r.solid[i] || r.solid[i + 1]);
        const free = joined ? -.08 : solid && r.k === 5 ? 0 : r.surveyed ? (up > .9 ? .95 : 0) : open ? (r.k === 4 ? 1 : .95) : 0;
        const dep = h => solid ? Math.max(.7, h + 1) : r.surveyed && up < 3.4 ? Math.max(1.5, h + .5) : r.k < 3 ? 1.5 : .7; // ramps stand on solid walls
        const a0 = q(m, free), a1 = q(m, -dep(above(m))), b0 = q(n, free), b1 = q(n, -dep(above(n)));
        X.push(a0, a1, b0, b0, a1, b1);
      }
      if (r.solid) for (const [j, on] of [[i, r.solid[i] && !r.solid[i + 1] || r.solid[i] && !i], [i + 1, r.solid[i + 1] && !r.solid[i]]]) if (on) { // the wall a bridge rests on
        const [m, n] = j === i ? [A, B] : [C, D], deep = -Math.max(.7, above(m) + 1, above(n) + 1), w0 = q(m, 0), w1 = q(m, deep), w2 = q(n, 0), w3 = q(n, deep);
        X.push(w0, w1, w2, w2, w1, w3, w0, w2, w1, w2, w3, w1);
      }
      const under = (r.surveyed || r.solid && !(r.solid[i] && r.solid[i + 1])) && [A, B, C, D].map(n => q(n, -1.5)); if (under) X.push(under[0], under[1], under[2], under[1], under[3], under[2]);
    }
    for (let i = a; i < b; i++) if (r.pier[i]) { const w = r.w / 2, W = r.w, x = c[i * 3], z = c[i * 3 + 2], g = T.at(x, z) - 1, t = c[i * 3 + 1] - 1.2, j = Math.min(i + 1, r.m - 1), h = Math.max(j - 1, 0); let dx = c[j * 3] - c[h * 3], dz = c[j * 3 + 2] - c[h * 3 + 2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const pw = Math.min(w * .55, 3), pt = .6, f = nv; for (const [m, n] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const y of [g, t]) v(x - dz * pw * m + dx * pt * n, y, z + dx * pw * m + dz * pt * n, 0, 6, 0, 0, W, 0); for (let e = 0; e < 4; e++) { const p = f + e * 2, q = f + (e + 1) % 4 * 2; X.push(p, p + 1, q, q, p + 1, q + 1); } }
  }
  return { pos: new Float32Array(P), inf: new Float32Array(I), siz: new Float32Array(S), idx: nv > 65535 ? new Uint32Array(X) : new Uint16Array(X) };
}

// Squares drawn from aerial photos: paving, lawns and islands laid over the ground. kind 7 asphalt, 8 lawn, 9 stone.
const F = [-1539.5, 4065.5], ring = (c, r) => Array.from({ length: 40 }, (_, i) => [c[0] + Math.cos(i / 40 * 6.28319) * r, c[1] + Math.sin(i / 40 * 6.28319) * r]);
export const SQUARES = [
  [9,.09,marketBoundary],
  [9,.1,[[-441,3589],[-437,3620],[-344,3625],[-339,3585]]],
  [7, .335, [[-38, -46], [-19, -62], [12, -62], [40, -62], [50, -50], [47, 31], [40, 42], [15, 36], [-34, 39], [-41, 22], [-41, -20]].map(p => [F[0] + p[0], F[1] + p[1]])],
  [9, .5, ring(F, 16.6)], [8, .54, ring(F, 15.4)], [9, .58, ring(F, 10.6)],
  ...interchange,
];
export function buildSquares(T) {
  const P = [], I = [], S = [], X = [];
  const lay=follow(T,P,I,S,X,0,0);
  for(const [k,up,ring] of SQUARES) for(const face of ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[])) {
    const t=face.map(i=>ring[i]), turn=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]), first=P.length/3;
    for(const p of turn>0 ? [t[0],t[2],t[1]] : t) { P.push(p[0],T.at(...p)+up,p[1]); I.push(0,k,0,0); S.push(8,0); }
    lay(first,first+1,first+2,up);
  }
  return { pos: new Float32Array(P), inf: new Float32Array(I), siz: new Float32Array(S), idx: new Uint32Array(X) };
}

// Yellow bus lane paint: strips laid on the street surface, or level on a deck. See site/transit.js.
export function buildPaint(T, strips) {
  const P=[], I=[], S=[], X=[], up=.485, soft=drape(T,P,I,S,X,0,0), exact=follow(T,P,I,S,X,0,0);
  for(const {p,w,kind=20} of strips) { // 21 and 22: a single or double line with asphalt beside it, which covers the white marks below
    let last=-1, along=0;
    p.forEach(([x,z,deck],i)=>{
      const a=p[Math.max(0,i-1)], b=p[Math.min(p.length-1,i+1)], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, dx=(b[0]-a[0])/l, dz=(b[1]-a[1])/l, n=P.length/3;
      if(i) along+=Math.hypot(x-p[i-1][0],z-p[i-1][1]);
      for(const e of [-1,1]) { const X1=x-dz*w/2*e, Z1=z+dx*w/2*e, g=T.at(X1,Z1); P.push(X1,(deck ? Math.max(deck,g) : g)+up,Z1); I.push(e,kind,along,0); S.push(w,0); }
      if(i) {
        if(deck || p[i-1][2]) X.push(last,last+1,n,last+1,n+1,n);
        else {
          const lay=nearAvenue(x,z) || inYard(x,z,4) ? soft : exact;
          for(const [a,b,c] of [[last,last+1,n],[last+1,n+1,n]]) { const turn=(P[b*3]-P[a*3])*(P[c*3+2]-P[a*3+2])-(P[b*3+2]-P[a*3+2])*(P[c*3]-P[a*3]); if(turn>0) lay(a,c,b,up); else lay(a,b,c,up); }
        }
      }
      last=n;
    });
  }
  return { pos: new Float32Array(P), inf: new Float32Array(I), siz: new Float32Array(S), idx: P.length/3 > 65535 ? new Uint32Array(X) : new Uint16Array(X) };
}

export function roadCells(roads, size = 1500) {
  const cells = new Map();
  for (const r of roads) for (let a = 0; a < r.m - 1; a += 40) {
    const b = Math.min(a + 40, r.m - 1), i = (a + b) >> 1, cx = Math.floor(r.c[i * 3] / size), cz = Math.floor(r.c[i * 3 + 2] / size), g = r.k < 3 || r.k === 5 ? 0 : 1, key = cx + ',' + cz + ',' + g;
    if (!cells.has(key)) cells.set(key, { ox: (cx + .5) * size, oz: (cz + .5) * size, minor: g, list: [] });
    cells.get(key).list.push([r, a, b]);
  }
  return [...cells.values()];
}

// Mapped street furniture. Flat things (crossings, pitches) use the road surface shader, upright things the landmark one.
export function buildFlat(T, X, crossingHeight) {
  const P = [], I = [], S = [], Q = []; let nv = 0; const v = (x, z, up, e, k) => { P.push(x, T.at(x, z) + up, z); I.push(e, k, 0, 0); S.push(8, 0); return nv++; };
  for(const [x,z,a,w] of X.cross) {
    if(noCrossing(x,z)) continue;
    const tx=Math.cos(a), tz=Math.sin(a), h=Math.max(1.6,w/2-.7), n=Math.ceil(2*h/1.5);
    for(let i=0;i<=n;i++) {
      const u=(i/n*2-1)*h;
      for(const l of [-1.8,0,1.8]) {
        const px=x+tx*l-tz*u, pz=z+tz*l+tx*u;
        const b=v(px,pz,.5,u,10);
        if(crossingHeight) P[3*b+1]=crossingHeight(x,z,px,pz,P[3*b+1]-.5);
        if(i && l>-1.8) Q.push(b-4,b-1,b-3,b-3,b-1,b);
      }
    }
  }
  for (const [n, p] of X.pitch.entries()) { if(oldPitch(p[0],p[1]) || m2Pitch(p.filter((_,i)=>i%2===0).reduce((s,v)=>s+v,0)/(p.length/2),p.filter((_,i)=>i%2).reduce((s,v)=>s+v,0)/(p.length/2))) continue; const r = []; for (let i = 0; i < p.length; i += 2) r.push(new Vector2(p[i], p[i + 1])); let A = 0; r.forEach((q, i) => { const o = r[(i + 1) % r.length]; A += q.x * o.y - o.x * q.y; }); A = Math.abs(A) / 2; let t = []; try { t = ShapeUtils.triangulateShape(r, []); } catch (e) { continue; } const f = nv; let m = -1e9; for (const q of r) m = Math.max(m, T.at(q.x, q.y)); for (const q of r) { P.push(q.x, m + .22, q.y); I.push(0, A > 1500 ? 11 : 12 + n % 3, 0, 0); S.push(8, 0); nv++; } for (const [a, b, c] of t) { const w = (r[b].x - r[a].x) * (r[c].y - r[a].y) - (r[b].y - r[a].y) * (r[c].x - r[a].x); w > 0 ? Q.push(f + a, f + c, f + b) : Q.push(f + a, f + b, f + c); } }
  const pavement=drape(T,P,I,S,Q,0,0);
  // Paved station approaches sit between the base paving and footways.
  if(X.pave) for(const [kind,ring] of [...yards,...marketPaving]) for(const face of ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[])) {
    clipToTerrain(T,face.map(i=>ring[i]),part=>{
      const first=nv, up=kind===9?.28:.255;
      for(const [x,z] of part) v(x,z,up,0,kind);
      for(let i=2;i<part.length;i++) {
        const [a,b,c]=[part[0],part[i-1],part[i]], turn=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
        if(turn>0) Q.push(first,first+i,first+i-1); else Q.push(first,first+i-1,first+i);
      }
    });
  }
  if(X.pave) for(const [kind,ring,up] of [...plazas.map(p=>[9,p,.285])]) {
    const outline=ring.map(([x,z])=>new Vector2(x,z)), first=nv;
    for(const [x,z] of ring) v(x,z,up,0,kind);
    for(const [a,b,c] of ShapeUtils.triangulateShape(outline,[]))
      pavement(first+a,first+c,first+b,up);
    nv=P.length/3;
  }
  // The plaza was tiled into narrow slivers. Use one continuous paving grid
  // between the two side streets, stopping at the western kerb of Rustaveli.
  if (X.pave?.length) {
    const point=(s,t)=>[-1784.1+49.1*s+22.3*t,3631.8+93.2*s-10.3*t];
    const start=nv;
    for(let i=0;i<=52;i++) for(let j=0;j<=12;j++) {
      const [x,z]=point(i/52,j/12);
      v(x,z,.21,0,9);
      const m=start+i*13+j;
      if(i && j) Q.push(m-14,m-1,m-13,m-13,m-1,m);
    }
  }
  for (const a of X.pave || []) {
    if(a[0]===9 && nearAvenue(a[1],a[2])) {
      let x=0,z=0;
      for(let i=1;i<a.length;i+=2) { x+=a[i]; z+=a[i+1]; }
      const n=(a.length-1)/2;
      const [along,across]=avenue(x/n,z/n);
      if(along>-45 && along<59 && across>-36 && across<-8) continue;
    }
    const r = []; let covered = true; for (let i = 1; i < a.length; i += 2) { r.push(new Vector2(a[i], a[i + 1])); covered &&= inYard(a[i], a[i + 1]); } if (covered) continue; let t = []; try { t = ShapeUtils.triangulateShape(r, []); } catch (e) { continue; } const f = nv; for (const q of r) v(q.x, q.y, .24, 0, a[0]); for (const [i, j, k] of t) { const w = (r[j].x - r[i].x) * (r[k].y - r[i].y) - (r[j].y - r[i].y) * (r[k].x - r[i].x); w > 0 ? pavement(f+i,f+k,f+j,.24) : pavement(f+i,f+j,f+k,.24); } nv=P.length/3; }
  return { pos: new Float32Array(P), inf: new Float32Array(I), siz: new Float32Array(S), idx: new Uint32Array(Q) };
}
// Reserve the first metres of each entrance for pedestrian access. Partition
// by neighbourhood so the citywide wall pass only checks nearby entrances.
const openings=new Map();
const cell=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
for(const st of stations) for(const [,x,z,a,kind,w] of st.entries) {
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    const id=cell(x+32*i,z+32*j);
    if(!openings.has(id)) openings.set(id,[]);
    openings.get(id).push([x,z,Math.sin(a),Math.cos(a),w/2+(kind==='ramp'?6:0),kind==='ramp'?20:4]);
  }
}
function acrossEntrance(x,z) {
  return openings.get(cell(x,z))?.some(([cx,cz,s,c,w,front])=>{
    const u=(x-cx)*c-(z-cz)*s, v=(x-cx)*s+(z-cz)*c;
    return Math.abs(u)<w+.5 && v>-1.5 && v<front;
  });
}
// Splits walls, fences and pylons into square cells, so that they can be built around the camera.
export function uprightCells(X, size) {
  const cells = new Map(), cellAt = (x, z) => { const key = Math.floor(x / size) + ',' + Math.floor(z / size); if (!cells.has(key)) cells.set(key, { walls: [], towers: [] }); return cells.get(key); };
  for (const [k, h, p] of X.walls) for (let i = 2; i < p.length; i += 2) {
    const { walls } = cellAt((p[i - 2] + p[i]) / 2, (p[i - 1] + p[i + 1]) / 2), last = walls.at(-1);
    if (last?.[2] === p && last[4] === i) last[4] = i + 2; else walls.push([k, h, p, i, i + 2]);
  }
  for (const t of X.towers) cellAt(t[0], t[1]).towers.push(t);
  return cells;
}
export function buildUpright(T, X) {
  const P = [], C = [], M = []; const quad = (a, b, c, d, col, mat, l) => { for (const [p, u, h] of [[a, 0, 0], [b, l, 0], [c, l, 2], [a, 0, 0], [c, l, 2], [d, 0, 2]]) { P.push(...p); C.push(...col); M.push(mat, u, h); } };
  const K = [[2.1, .13, [.52, .47, .4], 1], [1.6, .03, [.16, .19, .17], 0], [1.7, .2, [.5, .47, .42], 1], [1.3, .35, [.09, .16, .05], 0], [7, .9, [.5, .4, .28], 1]];
  for (const [k, hh, p, from = 2, to = p.length] of X.walls) { if (Math.hypot(p[0] + 950, p[1] - 4680) < 230) continue; const [h0, t, col, m] = K[k], h = Math.min(9, hh || h0); for (let i = from; i < to; i += 2) { const x0 = p[i - 2], z0 = p[i - 1], L = Math.hypot(p[i] - x0, p[i + 1] - z0); if (L < .2) continue; const n = Math.ceil(L / 5), dx = (p[i] - x0) / L, dz = (p[i + 1] - z0) / L, nx = -dz * t, nz = dx * t; for (let j = 0; j < n; j++) { const a = L * j / n, b = L * (j + 1) / n, A = [x0 + dx * a, z0 + dz * a], B = [x0 + dx * b, z0 + dz * b], ya = T.at(...A), yb = T.at(...B);
      if(T.spans?.some(([x,z,w])=>Math.hypot((A[0]+B[0])/2-x,(A[1]+B[1])/2-z)<w)) continue; // hedges end where a street bridge begins
      if(underpassWall((A[0]+B[0])/2,(A[1]+B[1])/2) || embassyWallAt(p,(A[1]+B[1])/2) || acrossEntrance((A[0]+B[0])/2,(A[1]+B[1])/2) || inYard((A[0]+B[0])/2,(A[1]+B[1])/2)) continue;
      for (const e of [-1, 1]) quad([A[0] + nx * e, ya - .4, A[1] + nz * e], [B[0] + nx * e, yb - .4, B[1] + nz * e], [B[0] + nx * e, yb + h, B[1] + nz * e], [A[0] + nx * e, ya + h, A[1] + nz * e], col, m, b - a); quad([A[0] - nx, ya + h, A[1] - nz], [B[0] - nx, yb + h, B[1] - nz], [B[0] + nx, yb + h, B[1] + nz], [A[0] + nx, ya + h, A[1] + nz], col, 0, b - a); } } }
  const g = [.42, .44, .45], bar = (a, b, w) => { quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], g, 0, 1); quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], g, 0, 1); };
  for (const [x, z] of X.towers) { const y = T.at(x, z), c = (e, f, r, h) => [x + e * r, y + h, z + f * r]; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { bar(c(e, f, 3, T.at(x+3*e,z+3*f)-y-.5), c(e, f, .7, 22), .11); bar(c(e, f, .7, 22), c(0, 0, 0, 30), .09); bar(c(e, f, 3, 0), c(-f, e, 1.7, 12), .06); bar(c(e, f, 1.7, 12), c(-f, e, .7, 22), .05); } for (const h of [18, 22.5, 26]) bar(c(-5, 0, 1, h), c(5, 0, 1, h + .01), .12); }
  return { pos: new Float32Array(P), col: new Float32Array(C), mat: new Float32Array(M) };
}
