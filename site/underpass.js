// Railways that run below a street: a covered way, an open cutting with walls at both ends, and stone
// parapets above. The packed network leaves the covered part out, so the rails are joined here.
// Positions from satellite images, parapets from street photographs; the depth is an estimate that leaves
// room for a train. source/ground.py carries the cutting on along the rails.

export const CLEAR=5.1; // metres of headroom
const LIFT=.33,  stone=0xb5ab99, coping=0xc6bdac, inner=0x55514b, gravel=0x7d766c, paving=0xa8a298;

// tracks: the two loose rail ends that belong together. y: rail level at both mouths. half: clear half width.
// mouths: middle of both openings. ways: where the tracks head outside them. skew: slant of the openings, which
// run along the street, in metres along the rails for each metre to the side. open: length of the walled part.
export const underpasses=[
  {name:'Moscow Avenue at Mdivani Street',half:3.1,skew:-.25,open:[16,11],y:[405.7,405.2],mouths:[[4759,6038.5],[4746.5,6080.1]],ways:[[.387,-.922],[-.09,.996]],
    tracks:[[[4759,6038.5],[4746,6081.3]]]},
  {name:'Moscow Avenue at the Navtlughi sidings',half:7.8,skew:-.7,open:[38,16],y:[420.2,419.8],mouths:[[3787.3,5307.4],[3818.2,5371.8]],ways:[[-.605,-.796],[.3,.954]],
    tracks:[[[3785.3,5311.5],[3812.8,5371]],[[3789.3,5311.8],[3818.3,5370]],[[3793,5309.3],[3823.5,5373.5]]]},
];
for(const o of underpasses) {
  const [a,b]=o.mouths, l=o.length=Math.hypot(b[0]-a[0],b[1]-a[1]), n=v=>{ const s=Math.hypot(...v); return [v[0]/s,v[1]/s]; };
  o.dir=n([b[0]-a[0],b[1]-a[1]]); o.ends=[-o.open[0],l+o.open[1]];
  o.frames=[[a,n(o.ways[0].map(v=>-v)),0],[a,o.dir,0],[b,n(o.ways[1]),l]]; // before, inside and after the covered part
}
// Metres past the first mouth (negative before it), measured along its slant, and to the side of the axis.
const within=([p,[ex,ez],from],k,x,z)=>{ const dx=x-p[0], dz=z-p[1], u=dz*ex-dx*ez; return [from+dx*ex+dz*ez-k*u,u]; };
const place=(o,x,z)=>{ const m=within(o.frames[1],o.skew,x,z); return m[0]<0 ? within(o.frames[0],o.skew,x,z) : m[0]>o.length ? within(o.frames[2],o.skew,x,z) : m; };
const level=(o,v)=>o.y[0]+(o.y[1]-o.y[0])*Math.max(0,Math.min(1,v/o.length));

// The street on top lies on solid ground, so it is no longer a deck of its own.
export function groundStreets(roads) {
  for(const o of underpasses) for(const r of roads) if(r.k<5) for(let i=0;i<r.m;i++) if(r.br[i]===1) {
    const [v,u]=place(o,r.c[i*3],r.c[i*3+2]);
    if(v>-12 && v<o.length+12 && Math.abs(u)<45) r.br[i]=r.pier[i]=0;
  }
}
export function joinRails(roads) {
  for(const o of underpasses) for(const pair of o.tracks) {
    const found=pair.map(([x,z])=>{
      for(const r of roads) if(r.k===5 && !r.under) for(const i of [0,r.m-1]) if(Math.hypot(r.c[i*3]-x,r.c[i*3+2]-z)<1) return [r,i];
    });
    if(found.some(f=>!f)) throw new Error('No rail end at '+pair);
    for(const [r,i] of found) { // sunk between the walls
      if(i) r.t1=0; else r.t0=0;
      for(let j=i;j>=0 && j<r.m;j+=i ? -1 : 1) {
        const [v]=place(o,r.c[j*3],r.c[j*3+2]); if(v<o.ends[0] || v>o.ends[1]) break;
        r.br[j]=2; r.pier[j]=0; r.c[j*3+1]=level(o,v);
      }
    }
    const [[p,i],[q,j]]=found, m=5, c=new Float32Array(m*3), s=new Float32Array(m);
    for(let n=0;n<m;n++) {
      const t=n/(m-1), x=p.c[i*3]+(q.c[j*3]-p.c[i*3])*t, z=p.c[i*3+2]+(q.c[j*3+2]-p.c[i*3+2])*t;
      c.set([x,level(o,place(o,x,z)[0]),z],n*3); if(n) s[n]=s[n-1]+Math.hypot(x-c[n*3-3],z-c[n*3-1]);
    }
    roads.push({k:5,w:p.w,wv:new Uint8Array(m).fill(p.wv[i]),one:p.one,t0:0,t1:0,id:p.id,c,s,m,br:new Uint8Array(m).fill(2),pier:new Uint8Array(m),under:1});
  }
}
export const joinedRails=underpasses.reduce((n,o)=>n+o.tracks.length,0);

// Ground and paving are not drawn in the open cuttings, nor inside the covered way.
const f=v=>v.toFixed(3), vec=p=>`vec2(${p.map(f)})`;
export const UNDERPASS_TEST=floor=>underpasses.map(o=>{
  const mid=o.mouths[0].map((v,i)=>(v+o.mouths[1][i])/2), w=f(o.half+.25), L=o.length;
  return `if(abs(vG.x-${f(mid[0])})<${f(L/2+50)}&&abs(vG.z-${f(mid[1])})<${f(L/2+50)}){vec2 d;float u,v,h,m;\n`+[1,0,2].map(i=>{
    const [p,dir,from]=o.frames[i], [a,b]=[[o.ends[0],4],[0,L],[L-4,o.ends[1]]][i], side=['&&m<.05','',`&&m>${f(L-.05)}`][i], y=i===1 ? `mix(${f(o.y[0])},${f(o.y[1])},v/${f(L)})` : f(o.y[i/2]);
    return `d=vG.xz-${vec(p)};u=d.y*${f(dir[0])}-d.x*${f(dir[1])};v=dot(d,${vec(dir)})-u*${f(o.skew)}+${f(from)};${i===1 ? 'm=v;' : ''}if(abs(u)<${w}&&v>${f(a)}&&v<${f(b)}${side}){h=vG.y-${y};if(h>uFloor${i===1 ? `&&h<${f(CLEAR+.3)}` : ''})discard;}\n`;
  }).join('')+'}\n';
}).join('').replaceAll('+-','-').replaceAll('--','+').replaceAll('uFloor',f(floor ? .02 : LIFT+.12)); // grass goes entirely, rails stay
export function inUnderpass(x,z,margin=0) {
  return underpasses.some(o=>{ const [v,u]=place(o,x,z); return Math.abs(u)<o.half+.6+margin && (v>o.ends[0]-margin && v<margin || v>o.length-margin && v<o.ends[1]+margin); });
}
// Mapped walls and fences that these parapets and wing walls stand for.
export const underpassWall=(x,z)=>underpasses.some(o=>{ const [v,u]=place(o,x,z); return Math.abs(u)<o.half+6 && (v>o.ends[0]-1 && v<8 || v>o.length-8 && v<o.ends[1]+1); });
// The street above needs this much solid ground over the rails.
export const COVER=CLEAR+.45;
const spot=(o,v,u)=>{ const [p,[ex,ez],from]=o.frames[v<0 ? 0 : v>o.length ? 2 : 1], t=v-from+o.skew*u; return [p[0]+ex*t-ez*u,p[1]+ez*t+ex*u]; };
export const underpassClear=underpasses.flatMap(o=>{ const w=o.half+3.5; return [[o.ends[0]-3,4],[o.length-4,o.ends[1]+3]].map(([a,b])=>[spot(o,a,-w),spot(o,b,-w),spot(o,b,w),spot(o,a,w)]); });

export function buildUnderpasses(k) {
  const T=k.T;
  for(const o of underpasses) {
    const [X,Z]=o.mouths[0], L=o.length, w=o.half, at=(v,u,y)=>{ const [x,z]=spot(o,v,u); return [x-X,y,z-Z]; }, ground=(v,u)=>T.at(...spot(o,v,u));
    const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
    k.at(X,Z,0,0);
    k.quads([...steps(o.ends[0],-.01,4),...steps(0,L,8),...steps(L+.01,o.ends[1],4)].map(v=>[at(v,w+.3,level(o,v)+.12),at(v,-w-.3,level(o,v)+.12)]),gravel);
    for(const e of [-1,1]) k.quads(steps(0,L,8).map(v=>[at(v,e*w,level(o,v)+(e>0 ? CLEAR : -.4)),at(v,e*w,level(o,v)+(e>0 ? -.4 : CLEAR))]),inner);
    k.quads(steps(0,L,8).map(v=>[at(v,-w-.3,level(o,v)+CLEAR),at(v,w+.3,level(o,v)+CLEAR)]),inner);
    for(const [mouth,out,open] of [[0,-1,o.open[0]],[L,1,o.open[1]]]) {
      const y=level(o,mouth), top=Math.max(...[-w-3,0,w+3].map(u=>ground(mouth-out*4,u)))+.36;
      const block=(u0,u1,a,b,from,to,c)=>{ // a slanted box between two sides, `a` to `b` metres back from the opening
        const [v0,v1]=[mouth-out*a,mouth-out*b].sort((p,q)=>p-q), ring=h=>[at(v0,u0,h),at(v1,u0,h),at(v1,u1,h),at(v0,u1,h),at(v0,u0,h)];
        k.quads([ring(from),ring(to)],c); for(const h of [from,to]) { const r=ring(h); k.quads([[r[0],r[1]],[r[3],r[2]]],c); }
      };
      // Walls beside the cutting follow the ground down.
      for(const e of [-1,1]) {
        const rows=steps(.01,open,8).map(d=>{
          const v=mouth+out*d, g=ground(v,e*(w+1)), t=Math.max(y+1,Math.min(top+1,g+.7));
          return [at(v,e*w,y-.6),at(v,e*w,t),at(v,e*(w+.6),t),at(v,e*(w+.6),Math.min(g,y)-.6)];
        });
        k.quads(rows,stone); const end=rows.at(-1); k.quads([[end[0],end[1]],[end[3],end[2]]],stone);
      }
      block(-w-.6,w+.6,0,.8,y+CLEAR-.15,top+.1,stone);                                  // beam over the opening
      for(const e of [-1,1]) block(e*w,e*(w+5),0,.8,y-.6,top+.1,stone);                 // abutments
      for(const e of [-1,1]) block(e*w,e*(w+5),.8,4,y+1,top-.7,stone);
      k.quads(steps(0,7,7).map(d=>steps(-w-5,w+5,10).map(u=>{ const v=mouth-out*d; return at(v,out*u,Math.max(ground(v,out*u),level(o,v)+COVER)+.3); })),paving); // pavement behind the parapet
      block(-w-5,w+5,.05,.45,top-.8,top+.95,stone); block(-w-5.1,w+5.1,-.05,.55,top+.95,top+1.07,coping);
    }
  }
}
