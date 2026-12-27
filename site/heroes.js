// Heroes' Square: highway cuttings and tunnel, paved islands and footbridges. The carriageways
// themselves are in data/heroes.js; outlines here were measured on satellite images.
import {carriageways} from './data/heroes.js';

const CLEAR=4.9, LIFT=.44; // tunnel headroom; height of a main road's surface above its line
const concrete=0xb3aa9b, face=0x9d9588, dark=0x45413c, steel=0xc9c2ae;

// ---- cuttings and tunnels: [x, y, z, width, level] points with their left and right edges
const sunk=carriageways.map(([,,,p])=>{
  const pts=[]; for(let i=0;i<p.length;i+=6) pts.push(p.slice(i,i+5));
  return pts.map((q,i)=>{
    const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)], l=Math.hypot(b[0]-a[0],b[2]-a[2])||1;
    return {x:q[0],y:q[1],z:q[2],w:q[3],level:q[4],dx:(b[0]-a[0])/l,dz:(b[2]-a[2])/l};
  }).filter(q=>q.level>1);
}).filter(r=>r.length);
// How far a point lies inside a carriageway at ground level, with the shortest way out.
const street=carriageways.flatMap(([,,,p])=>{ const o=[]; for(let i=6;i<p.length;i+=6) if(!p[i+4] && !p[i-2]) o.push([p[i-6],p[i-4],p[i],p[i+2],p[i-3]/2,p[i+3]/2]); return o; });
function inLane(x,z) {
  let best=[0,0,0];
  for(const [ax,az,bx,bz,w0,w1] of street) {
    if(Math.abs(ax-x)>22 || Math.abs(az-z)>22) continue;
    const ex=bx-ax, ez=bz-az, n=ex*ex+ez*ez||1, t=((x-ax)*ex+(z-az)*ez)/n; if(t<0 || t>1) continue;
    const u=((x-ax)*-ez+(z-az)*ex)/Math.sqrt(n), deep=w0+(w1-w0)*t-Math.abs(u), e=Math.sign(u)||1;
    if(deep>best[0]) best=[deep,-ez/Math.sqrt(n)*e,ex/Math.sqrt(n)*e];
  }
  return best;
}
// Where two carriageways run side by side only a low wall stands between them.
for(const r of sunk) for(const q of r) q.gap=[-1,1].map(e=>{
  const X=q.x-q.dz*e*(q.w/2+1), Z=q.z+q.dx*e*(q.w/2+1);
  let best=99; for(const o of sunk) if(o!==r) for(let i=1;i<o.length;i++) {
    const a=o[i-1], b=o[i], ex=b.x-a.x, ez=b.z-a.z, n=ex*ex+ez*ez||1, t=Math.max(0,Math.min(1,((X-a.x)*ex+(Z-a.z)*ez)/n));
    best=Math.min(best,Math.hypot(a.x+ex*t-X,a.z+ez*t-Z)-a.w/2+1);
  }
  return best<5 ? Math.max(.4,best) : 0;
});
const reach=(q,s)=>q.w/2+(q.gap[s] ? q.gap[s]/2+.06 : .6);

// The ground above an open cutting is not drawn: [x, z, dx, dz, height, rise, left, right] for each piece.
export const cuttings=sunk.flatMap(r=>{
  const out=[]; let run=[];
  const close=()=>{ if(run.length>1) {
    const split=(a,b)=>{ // few straight pieces
      const p=run[a], q=run[b], l=Math.hypot(q.x-p.x,q.z-p.z); let best=.22, at=0;
      for(let i=a+1;i<b;i++) { const d=Math.abs((run[i].x-p.x)*(q.z-p.z)-(run[i].z-p.z)*(q.x-p.x))/l, t=((run[i].x-p.x)*(q.x-p.x)+(run[i].z-p.z)*(q.z-p.z))/l/l, e=Math.max(d,Math.abs(p.y+(q.y-p.y)*t-run[i].y)*4); if(e>best) { best=e; at=i; } }
      if(at) { split(a,at); split(at,b); } else out.push([p.x,p.z,q.x-p.x,q.z-p.z,p.y,q.y-p.y,Math.max(reach(p,0),reach(q,0)),Math.max(reach(p,1),reach(q,1))]);
    };
    split(0,run.length-1);
  } run=[]; };
  for(const [i,q] of r.entries()) {
    const mouth=q.level===3 && (r[i-1]?.level===2 || r[i+1]?.level===2);
    if(q.level===2 || mouth) { run.push(q); if(mouth && run.length>1) close(); } else close();
  }
  close(); return out;
});
const box=cuttings.reduce((b,[x,z,dx,dz])=>[Math.min(b[0],x,x+dx),Math.min(b[1],z,z+dz),Math.max(b[2],x,x+dx),Math.max(b[3],z,z+dz)],[1e9,1e9,-1e9,-1e9]).map((v,i)=>v+(i<2 ? -12 : 12));
const f=v=>v.toFixed(3), vec=(q,a)=>`vec4(${q.slice(a,a+4).map(f)})`;
// Shader text that drops ground and paving fragments above the cuttings.
export const CUTTING_ARRAYS=`const vec4 cutP[${cuttings.length}]=vec4[](${cuttings.map(q=>vec(q,0))});const vec4 cutH[${cuttings.length}]=vec4[](${cuttings.map(q=>vec(q,4))});`;
export const CUTTING_TEST=`if(vG.x>${f(box[0])}&&vG.z>${f(box[1])}&&vG.x<${f(box[2])}&&vG.z<${f(box[3])})for(int i=0;i<${cuttings.length};i++){vec2 e=cutP[i].zw,d=vG.xz-cutP[i].xy;float l=length(e),t=dot(d,e)/l/l,u=(d.y*e.x-d.x*e.y)/l;if(t*l>-.15&&t*l<l+.15&&u>-cutH[i].z&&u<cutH[i].w&&vG.y>cutH[i].x+cutH[i].y*t+${f(LIFT+.03)})discard;}\n`;
export function inCutting(x,z,margin=0) {
  if(x<box[0] || z<box[1] || x>box[2] || z>box[3]) return false;
  return cuttings.some(([px,pz,ex,ez,,,left,right])=>{
    const l=Math.hypot(ex,ez), t=((x-px)*ex+(z-pz)*ez)/l/l, u=((z-pz)*ex-(x-px)*ez)/l;
    return t*l>-.15 && t*l<l+.15 && u>-left-margin && u<right+margin;
  });
}

// ---- paving and lawns: 7 asphalt, 8 lawn, 9 stone, 14 red slabs
const H=[-3122,1869], round=r=>Array.from({length:40},(_,i)=>[H[0]+Math.cos(i/40*6.28319)*r,H[1]+Math.sin(i/40*6.28319)*r]);
const islands=[
  [[-3169,1811],[-3151,1812],[-3168,1829],[-3179.5,1849],[-3182.6,1869],[-3184.4,1869],[-3186,1857],[-3180,1845],[-3174,1830]],
  [[-3112,1819],[-3100,1823],[-3090,1828],[-3081,1836],[-3074,1846],[-3070.5,1858],[-3069.5,1872],[-3072,1884],[-3073,1869],[-3075,1856],[-3081,1843],[-3090,1832],[-3102,1823.5]],
  [[-3087,1807],[-3073,1808.5],[-3073,1816]],
  [[-3140,1928.5],[-3118,1929],[-3115.5,1932],[-3118,1934.5],[-3135,1930.6]],
  [[-3102.5,1927],[-3094,1924],[-3097,1931.5],[-3101.5,1937],[-3102.5,1945.5],[-3107,1942.5],[-3104.5,1938]],
  [[-3185,1920.4],[-3178.7,1919.8],[-3179.3,1923.5],[-3182,1925]],
  [[-3039.3,1846],[-3033,1851],[-3039.3,1854.2]],
];
export const surfaces=[
  [7,.335,[[-3186,1797],[-3135,1799],[-3100,1788],[-3079,1770],[-3052,1758],[-3050,1800],[-3030,1832],[-2990,1866],[-2990,1876],[-3028,1860],[-3038,1900],[-3036,1914],[-3060,1917],[-3080,1922],[-3092,1950],[-3100,1958],[-3128,1944],[-3165,1932],[-3190,1946],[-3203,1926],[-3196,1912],[-3196,1890],[-3190,1856],[-3176,1850],[-3172,1808],[-3186,1808]]],
  [8,.37,round(40)],[9,.41,round(14)],[9,.4,[[-9,9],[-28,23],[-26,26],[-7,12]].map(p=>[H[0]+p[0],H[1]+p[1]])],
  ...islands.map(p=>[8,.37,p]),
  [9,.39,[[-3167.5,1889],[-3145,1912],[-3152,1907],[-3165,1893]]],
  [9,.39,[[-3178.7,1808.6],[-3177,1810.3],[-3188.4,1842],[-3191,1843.5]]],
  [14,.39,[[-3026.5,1861.5],[-3006,1873.4],[-3026.5,1869.5]]],
  [14,.39,[[-3036.5,1894.3],[-3036.5,1899],[-3013.7,1901.5]]],
  [14,.39,[[-3215,1800.5],[-3189.2,1812.5],[-3185.9,1808],[-3202.6,1803]]],
  [14,.39,[[-3226,1829.5],[-3198.7,1840.2],[-3199.8,1844],[-3213.7,1837]]],
];
// No trees between the carriageways.
export const clearing=[[-3330,1758],[-3240,1778],[-3180,1794],[-3100,1782],[-3060,1752],[-3040,1800],[-2990,1858],[-2890,1902],[-2880,1955],[-2990,1926],[-3060,1922],[-3092,1962],[-3130,1945],[-3165,1934],[-3230,1992],[-3205,1960],[-3300,1996],[-3350,2002],[-3350,1986],[-3290,1972],[-3215,1925],[-3192,1890],[-3225,1852],[-3318,1796]];
const kerbLines=[...islands.map(p=>[...p,p[0]]),[...round(40.2),round(40.2)[0]],
  [[-3149,1905.4],[-3139,1910.4],[-3124,1915.6]],[[-3053.7,1849],[-3052.6,1862],[-3053.2,1875],[-3056.5,1887]],
  [[-3040,1857.5],[-3042,1867],[-3047,1879],[-3051,1889.5]],[[-3177,1809.5],[-3188.6,1842.5]]];

const pave=[[-3283,2043.2],[-3255.2,2053.5]]; // footbridge over Varaziskhevi Street
const cigarette=[[-3266,1949.5],[-3248,1969]]; // footbridge over the highway to the west

// The asphalt ends at a plain kerb wherever it meets the grass.
const rim=surfaces[0][2];

export function buildInterchange(k) {
  const T=k.T, ground=(x,z)=>T.at(x,z), X=H[0], Z=H[1];
  k.at(X,Z,0,0);
  const at=(q,u,y)=>[q.x-q.dz*u-X,y,q.z+q.dx*u-Z];
  for(const r of sunk) {
    for(const s of [0,1]) { // walls: inner face, top, outer face
      const e=s ? 1 : -1;
      const section=(q,tunnel)=>{
        const u=q.w/2+.2, wide=q.gap[s] ? Math.max(.08,q.gap[s]/2-.12) : .55, floor=q.y+LIFT-.7;
        const g=ground(q.x-q.dz*(u+wide)*e,q.z+q.dx*(u+wide)*e), top=tunnel ? q.y+LIFT+CLEAR+.2 : q.gap[s] ? q.y+LIFT+.95 : Math.max(g+1.25,q.y+LIFT+1);
        return [at(q,u*e,floor),at(q,u*e,top),...(tunnel ? [] : [at(q,(u+wide)*e,top),at(q,(u+wide)*e,q.gap[s] ? floor : Math.min(g,q.y)-.6)])];
      };
      const blocked=q=>[.2,.8].some(u=>inLane(q.x-q.dz*(q.w/2+u)*e,q.z+q.dx*(q.w/2+u)*e)[0]>0);
      for(let i=1;i<r.length;) {
        if(blocked(r[i-1]) || blocked(r[i])) { i++; continue; } // level with the street beside it
        const tunnel=r[i-1].level===3 && r[i].level===3, row=[section(r[i-1],tunnel)];
        while(i<r.length && !blocked(r[i]) && (r[i-1].level===3 && r[i].level===3)===tunnel) row.push(section(r[i++],tunnel));
        k.quads(row,tunnel ? dark : face);
      }
    }
    const lid=r.filter(q=>q.level===3).map(q=>[at(q,-q.w/2-.3,q.y+LIFT+CLEAR),at(q,q.w/2+.3,q.y+LIFT+CLEAR)]); k.quads(lid,dark);
  }
  // Portals: a concrete beam carries the street above, in one piece across both carriageways.
  const mouths=sunk.flatMap(r=>r.flatMap((q,i)=>q.level===3 && (r[i-1]?.level===2 || r[i+1]?.level===2) ? [{...q,out:r[i-1]?.level===2 ? -1 : 1}] : []));
  for(const q of mouths) for(const s of [0,1]) {
    const e=s ? 1 : -1, wide=q.gap[s] ? q.gap[s] : .9;
    k.sub(q.x-X,0,q.z-Z,Math.atan2(q.dx,q.dz),()=>k.box(q.gap[s] ? wide*.5 : wide-.3,CLEAR+.8,2.6,-e*(q.w/2+wide/2+.15),q.y-.3,-1.3*q.out,face));
  }
  for(const q of mouths) {
    const o=mouths.find(m=>m!==q && Math.hypot(m.x-q.x,m.z-q.z)<17); if(o && mouths.indexOf(o)<mouths.indexOf(q)) continue;
    let ax=-q.dz*q.out, az=q.dx*q.out; if(o) { const l=Math.hypot(o.x-q.x,o.z-q.z); ax=(o.x-q.x)/l; az=(o.z-q.z)/l; }
    const both=o ? [q,o] : [q], ends=both.flatMap(m=>[-1,1].map(e=>(m.x-q.x)*ax+(m.z-q.z)*az+e*(m.w/2+1.2))), from=Math.min(...ends), to=Math.max(...ends);
    let nx=az, nz=-ax; if(nx*q.dx*q.out+nz*q.dz*q.out<0) { nx=-nx; nz=-nz; } // towards the open road
    const lean=o ? 2.6 : .4, base=Math.max(...both.map(m=>m.y))+LIFT+CLEAR+.2, g=Math.max(...[0,.5,1].map(t=>ground(q.x+ax*(from+(to-from)*t),q.z+az*(from+(to-from)*t)))), mid=(from+to)/2;
    k.sub(q.x+ax*mid+nx*lean-X,0,q.z+az*mid+nz*lean-Z,Math.atan2(nx,nz),()=>{
      k.box(to-from,g+1.2-base,.6,0,base,0,concrete);
      k.box(to-from,Math.max(.3,g+.45-base),lean*2+1.6,0,base,-lean-.8,concrete);
    });
  }
  for(const line of kerbLines) { // black and white kerbs, a metre at a time
    let n=0; for(let i=1;i<line.length;i++) {
      const [ax,az]=line[i-1], [bx,bz]=line[i], l=Math.hypot(bx-ax,bz-az), m=Math.max(1,Math.round(l)), ang=Math.atan2(bx-ax,bz-az);
      for(let j=0;j<m;j++) {
        const t=(j+.5)/m; let x=ax+(bx-ax)*t, z=az+(bz-az)*t; n++;
        for(let step=0;step<3;step++) { const [deep,ox,oz]=inLane(x,z); if(deep>-.01 && deep<2.4 && ox*ox+oz*oz) { x+=ox*(deep+.6); z+=oz*(deep+.6); } }
        if([[.4,0],[-.4,0],[0,.4],[0,-.4]].some(([u,v])=>inLane(x+u,z+v)[0])) continue; // no room beside the lane
        k.sub(x-X,ground(x,z)+.15,z-Z,ang,()=>k.box(.26,.5,l/m,0,0,0,n%2 ? 0x2b2b2b : 0xe4e2da)); }
    }
  }
  for(const [i,p] of rim.entries()) {
    const q=rim[(i+1)%rim.length], l=Math.hypot(q[0]-p[0],q[1]-p[1]), m=Math.max(1,Math.round(l)), ang=Math.atan2(q[0]-p[0],q[1]-p[1]);
    for(let j=0;j<m;j++) { const t=(j+.5)/m, x=p[0]+(q[0]-p[0])*t, z=p[1]+(q[1]-p[1])*t; if(!inCutting(x,z,1) && Math.hypot(x+3052,z-1758)>4 && ![[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]].some(([u,v])=>inLane(x+u,z+v)[0])) k.sub(x-X,ground(x,z)+.1,z-Z,ang,()=>k.box(.3,.42,l/m,0,0,0,0xb4aea2)); }
  }
  const [a,b]=pave, l=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,(a[1]+b[1])/2], y=ground(...mid)+6.15, turn=Math.atan2(b[0]-a[0],b[1]-a[1]);
  k.sub(mid[0]-X,y,mid[1]-Z,turn,()=>{ // steel truss: local z runs across the street
    k.box(2.7,.22,l,0,0,0,0x8d867a);
    for(const s of [-1.35,1.35]) {
      for(const h of [.05,1.3,2.5]) k.box(h===1.3 ? .07 : .16,h===1.3 ? .07 : .16,l,s,h,0,steel);
      const n=Math.round(l/2); for(let i=0;i<=n;i++) {
        const z=-l/2+l*i/n; k.box(.1,2.5,.1,s,.1,z,steel);
        if(i) k.beam([s,.15,z-l/n*(i%2 ? 1 : 0)],[s,2.5,z-l/n*(i%2 ? 0 : 1)],.05,steel,4);
      }
    }
    for(const e of [-1,1]) {
      const z=e*(l/2+.6), foot=ground(mid[0]+Math.sin(turn)*z,mid[1]+Math.cos(turn)*z)-y;
      k.box(3,.3-foot+.5,1.1,0,foot-.5,z,concrete); // abutment with a flight of steps beside the pavement
      const steps=Math.max(4,Math.round((.2-foot)/.3)); for(let i=0;i<steps;i++) k.box(.36,.2-foot-i*.3+.3,1.8,1.6+i*.36,foot-.3,z,0xa59d90);
    }
  });
  const [c,d]=cigarette, n=Math.hypot(d[0]-c[0],d[1]-c[1]), m=[(c[0]+d[0])/2,(c[1]+d[1])/2], top=Math.max(ground(...m)+5.6,ground(...c)+.4,ground(...d)+.4);
  k.sub(m[0]-X,top,m[1]-Z,Math.atan2(d[0]-c[0],d[1]-c[1]),()=>{
    k.box(4,.6,n,0,-.4,0,concrete); for(const s of [-1.9,1.9]) k.box(.2,1,n,s,.2,0,concrete);
    for(const e of [-1,1]) k.box(3.4,8,1,0,-8.2,e*(n/2-.6),face);
  });
}
// Mapped crossings that would land on a carriageway without one.
export const noCrossing=(x,z)=>[[-3066.7,1759.8],[-3275.9,1764.9]].some(p=>Math.hypot(x-p[0],z-p[1])<1);
