// Schools and universities on their mapped outlines. Floors, colours and entrances follow the descriptions in
// research/education/models.json; source/education.py fits them to the city and writes data/education.js.
import * as THREE from 'three';
import {models,sites,replaced} from './data/education.js';
import {sign,word,offset} from './venues.js';
import {marketWall} from './market-grid.js';

const PI=Math.PI, glass=0x3d5566, dark=0x2b3033, pale=0xc9c5bb;
export const educationShells=replaced;
// Daylight in the viewer deepens plain colours, so walls and frames start a little paler than in the photographs.
const soften=(c,by=.42)=>{ const q=[c>>16,c>>8&255,c&255], grey=q[0]*.3+q[1]*.59+q[2]*.11; return q.reduce((s,v)=>s*256+Math.round(Math.min(246,(v+(grey-v)*by)*.93+16)),0); };
for(const m of models) { m.wall=soften(m.wall); m.t=soften(m.t); if(m.band) m.band=soften(m.band); if(m.rc) m.rc=soften(m.rc,.45); m.f=m.f.map(f=>f.map(v=>typeof v==='number' && v>1e5 ? soften(v,.25) : v)); }

// ---- Measures shared by the walls, the windows and the details of one building ----
const cache=new Map();
function measure(T,m) {
  if(cache.has(m.id)) return cache.get(m.id);
  const street=T.at(...offset(m.x,m.z,m.angle,0,1)), y0=m.base===undefined ? street : m.base+T.at(m.x,m.z)-(T.flat?.(m.x,m.z)??T.at(m.x,m.z));
  // The steps must end before the nearest street or wall.
  const lift=Math.min(m.lift,.16*Math.max(1,Math.floor((m.room-.9)/.32)));
  const o={wide:m.wide,y0,lift,floor:street+lift,top:y0+m.h}; o.H=o.top-o.floor; o.reach=d=>Math.max(.2,Math.min(d,m.room-.2));
  o.busy=m.f.flatMap(([name,...a])=>taken[name]?.(a,o,m) ?? []);
  cache.set(m.id,o); return o;
}
// Parts of the front where a feature takes the place of the windows: from, to, bottom, top.
const mid=(w,y0,y1,u=0)=>[[u-w/2,u+w/2,y0,y1]];
const taken={
  door:([w,h])=>mid(w+.6,-1,h+.2), doors:([,w,h])=>mid(w+.4,-1,h+.2), surround:([w,h])=>mid(w+1.6,-1,h+1), glass:([w,y,h])=>mid(w,y-1,h),
  portal:([w,h])=>mid(w,-1,h), void:([w,h])=>mid(w,-1,h), box:([w,y,h,,,,u],o)=>mid(w,y-1,h>0?y+h:o.H+h,u), projbox:([w,y,h])=>mid(w,y-1,y+h),
  projglass:([w,y,h])=>mid(w,y-1,h), panel:([w,y,h,,,u=0],o,m)=>mid(w,y,y+h,within(m,u,w)), window:([w,y,h,,u])=>mid(w+.6,y-.4,y+h+.6,u), arcade:([,w,h,,u,y=0])=>mid(w,y-1,y+h+1,u),
  arches:([,w,y,,h])=>mid(w,y-.6,y+h+.6), rounds:([,w,y])=>mid(w,y-1.4,y+1.4), rotunda:([r])=>mid(r*2.4,-3,40), roundbox:([w,y,h])=>mid(w,y,h),
  louvre:([w,y,h])=>mid(w,y-.5,y+h), prism:([w])=>mid(w,-1,40), bigarch:([w])=>mid(w-1.6,-1,3.2), shops:([w])=>mid(w,-1,3.4), rust:([w,h])=>mid(w,-1,h),
  frame:([w,h,t])=>[...mid(t+.6,-1,h,-w/2),...mid(t+.6,-1,h,w/2),...mid(w,h-t-.2,h+.4)], turret:([u,,r],o,m)=>mid(r*2.2,-9,60,Math.max(-m.left,Math.min(m.right,u))),
  battens:([w,y,h,,u],o,m)=>mid(w,y-.4,h,within(m,u,w)), endwall:([w],o,m)=>[[m.right-w,m.right+1,-1,40]], shield:([w,y,,,u=0],o,m)=>mid(w+.6,y-w/2,y+w,within(m,u,w)), stack:([w])=>mid(w,-1,3.4),
  mural:([w,h,y,u,side])=>side?[]:mid(w,y,y+h,u), balconies:()=>[], lattice:([u])=>mid(2,-1,40,u), beam:([w,y,h])=>mid(w,y,y+h)
};

// ---- Windows: bay, width, height and sill as parts of a storey, and the number of panes ----
const styles={
  reg:[3.2,1.75,.55,.24,2], wide:[3.6,2.7,.56,.24,3], tall:[2.95,1.3,.66,.16,2], grid:[2.7,1.85,.56,.24,2], ribs:[2.6,1.95,.56,.24,2], fins:[2.5,1.7,.8,.1,1],
  slim:[2.1,.95,.68,.14,1], pair:[3.3,2.3,.54,.25,4], pairarch:[3.4,2.1,.6,.2,2], small:[3.4,1.05,.38,.34,1], arch:[3.4,1.6,.72,.12,2], ribbon:[0,0,.5,.28,0], slot:[0,0,.22,.5,0], curtain:[0,0,.92,.04,0]
};
// Visits every window of a building with the kit standing at the foot of its wall.
function windows(k,T,m,o,fn,wall) {
  const [bay,width,tall,sill]=styles[m.w], sin=Math.sin(m.angle), cos=Math.cos(m.angle);
  for(const p of m.parts) {
    let n=0; const from=o.y0+o.lift, storey=p.fl ? (p.h-o.lift-(m.roof==='flat'?.8:.45))/p.fl : 0;
    for(const [r,ring] of p.rings.entries()) {
      let area=0; ring.forEach(([x,z],i)=>{ const [X,Z]=ring[(i+1)%ring.length]; area+=x*Z-X*z; });
      const e=Math.sign(area)*(r?-1:1);
      for(let i=0;i<ring.length;i++,n++) {
        const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length], l=Math.hypot(bx-ax,bz-az);
        if(l<1.6 || p.blind?.includes(n)) continue;
        const a=Math.atan2((bz-az)*e,-(bx-ax)*e), x=(ax+bx)/2, z=(az+bz)/2; k.at(x,z,a,from);
        const du=(x-m.x)*cos-(z-m.z)*sin, dv=(x-m.x)*sin+(z-m.z)*cos, front=Math.cos(a-m.angle)>.9 && Math.abs(dv)<2.5;
        wall?.(l,p,storey,from);
        if(!storey) continue;
        const edge=[-l/2+.1,0,l/2-.1].map(u=>T.at(...offset(x,z,a,u,.6))), low=Math.min(...edge);
        const count=bay ? Math.max(1,Math.floor((l-.5)/bay)) : 1, step=bay ? Math.min(bay*1.25,(l-.3)/count) : l;
        const w=bay ? Math.min(width,l-.5) : l-(m.w==='curtain'?.3:1);
        const first=m.open && p.h>m.h ? Math.ceil((m.h-o.lift)/storey) : low<from-storey-.6 ? -Math.min(4,Math.floor((from-low-.4)/storey)) : 0;
        for(let j=first;j<p.fl;j++) for(let c=0;c<count;c++) {
          const u=(c-(count-1)/2)*step; let y=j*storey+storey*sill, h=storey*tall;
          if(j<=0 || p.h<9) {
            const [X,Z]=offset(x,z,a,u,.6), g=T.at(X,Z)-from+.3; if(y+h*.5<g) continue; if(y<g) { h-=g-y; y=g; }
            if(j<=0 && marketWall(...offset(x,z,a,u,.1),w/2+.2)) continue;
          }
          const Y=y+from-o.floor;
          if(!bay && front && !m.open) { // A long band stops beside the entrance.
            let spans=[[u-w/2,u+w/2]];
            for(const [q0,q1,v0,v1] of o.busy) if(Y<v1 && Y+h>v0) spans=spans.flatMap(([s,t])=>[[s,Math.min(t,q0-du)],[Math.max(s,q1-du),t]].filter(([s,t])=>t-s>.8));
            for(const [s,t] of spans) fn((s+t)/2,y,t-s,h,j,c,storey,step);
          } else if(!(front && o.busy.some(([q0,q1,v0,v1])=>u+du+w/2>q0 && u+du-w/2<q1 && Y<v1 && Y+h>v0))) fn(u,y,w,h,j,c,storey,step);
        }
      }
    }
  }
}
const flat=(k,u,y,w,h,v,c,mat=0)=>k.quads([[[u-w/2,y,v],[u+w/2,y,v]],[[u-w/2,y+h,v],[u+w/2,y+h,v]]],c,mat);
const arched=(m,j)=>m.w==='arch' || m.w==='pairarch' && m.a?.includes(j) || m.w!=='pairarch' && m.a?.includes(j);

// ---- Walls, roof and glass: always there ----
function cap(k,rings,y,c,mat,height) { // A roof surface; `height` lifts each corner.
  const s=new THREE.Shape(rings[0].map(p=>new THREE.Vector2(p[0],-p[1]))); for(const r of rings.slice(1)) s.holes.push(new THREE.Path(r.map(p=>new THREE.Vector2(p[0],-p[1]))));
  const g=new THREE.ShapeGeometry(s).rotateX(-PI/2), q=g.attributes.position; for(let i=0;i<q.count;i++) q.setY(i,y+(height?.(q.getX(i),q.getZ(i)) ?? 0));
  const before=k.m.clone(); k.m.identity(); k.add(g,c,mat); k.m.copy(before);
}
function depth(rings,x,z) { // Distance from a point to the nearest wall.
  let best=1e9;
  for(const r of rings) for(let i=0;i<r.length;i++) {
    const [ax,az]=r[i], [bx,bz]=r[(i+1)%r.length], ex=bx-ax, ez=bz-az, t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1)));
    best=Math.min(best,Math.hypot(ax+ex*t-x,az+ez*t-z));
  }
  return best;
}
export function buildEducation(k,T) {
  for(const m of models) {
    const o=measure(T,m), skin=m.brick?3:0, trim=m.t;
    for(const p of m.parts) {
      const top=o.y0+p.h, over=m.open;
      k.at(m.x,m.z,0,o.y0);
      const ground=over ? o.y0+m.h-1 : Math.min(...p.rings[0].map(q=>T.at(...q)))-.8, before=k.m.clone();
      k.m.identity();
      for(const ring of p.rings) { const line=[...ring,ring[0]]; k.quads([line.map(([x,z])=>[x,ground,z]),line.map(([x,z])=>[x,top,z])],m.wall,skin); }
      k.m.copy(before);
      if(m.roof==='flat') {
        cap(k,p.rings,top-.45,m.rc??0x86837d,0);
        for(const r of p.rings) k.band(r,top-.08,.16,m.eave??.2,m.cor?trim:m.wall,0);
      } else {
        const [deep,planes]=p.roof, slope=Math.min(.42,3.8/deep), d1=1.4; // a plane rises from every wall
        const rise=m.roof==='mansard' ? d=>d<d1 ? d/d1*2.7 : 2.7+(d-d1)*.12 : d=>d*slope;
        for(const s of planes) cap(k,s,top+.12,m.rc,2,(x,z)=>rise(depth(p.rings,x,z)));
        for(const r of p.rings) k.band(r,top-.1,.22,.45,m.cor?trim:m.wall,0);
      }
      if(m.cor) for(const r of p.rings) k.band(r,top-.75,.3,.24,trim,0);
    }
    const colours=m.pan, [,,tall,sill]=styles[m.w];
    windows(k,T,m,o,(u,y,w,h,j,c,storey,step)=>{
      if(m.frames && colours) flat(k,u,y-.28,w+.56,h+.56,.05,colours[(m.frames && m.w==='wide' && colours.length===3 ? j : c+j)%colours.length]||m.wall);
      else if(colours && step-w>.5) { const c1=colours[(c+j)%colours.length]; if(c1) flat(k,u+w/2+(step-w)/2,y,step-w-.1,h,.05,c1); }
      if(m.strips) for(let i=0,n=Math.floor(w/3);i<n;i++) { const q=Math.abs(Math.sin(i*12.99+j*78.2))*43758.5%1; if(q<.7) flat(k,u+(i+.5-n/2)*w/n,y+h+storey*.06+q*storey*.3,w/n*(.5+q*.5),storey*.09,.05,[0xe0b32c,0x2fa7a0,0xd9dde0,0xc0563a,0x5f9fc4][Math.floor(q*71)%5]); }
      if(arched(m,j) && w<3) { if(m.w==='pairarch') for(const e of [-1,1]) k.arch(w*.4,h,u+e*w*.27,y,.09,glass,5); else k.arch(w,h,u,y,.09,glass,5,!!m.gothic); }
      else flat(k,u,y,w,h,.09,glass,5);
    },(l,p,storey,from)=>{ // Bands between the storeys.
      if(m.band && storey) for(let j=0;j<p.fl;j++) flat(k,0,j*storey+storey*sill,l,storey*tall,.04,m.band);
    });
    // Large volumes at the entrance are seen from far away.
    k.at(m.x,m.z,m.angle,o.floor);
    for(const [name,...a] of m.f) if(far.has(name)) features[name](k,a,o,m,T);
  }
}

// ---- Details: built only near the camera ----
function plate(k,m,o) {
  if(!m.sign) return;
  const canopy=m.f.find(f=>/canopy|wing/.test(f[0])), out=canopy ? o.reach(canopy[2]) : 0, lines=m.sign.split('\n'), longest=Math.max(...lines.map(s=>s.length));
  const wide=Math.max(1.6,Math.min(m.sw??5.4,m.left+m.right-.6,longest*.42)), high=Math.max(.28,Math.min(.95,wide/longest*1.75))*lines.length;
  const y=m.sy===undefined ? (canopy ? canopy[3]+.36 : 3.5) : m.sy<0 ? o.H+m.sy : m.sy, v=m.sv==='canopy' ? out+.05 : m.sv!==undefined ? Math.max(m.f.some(f=>f[0]==='portal')?.5:0,Math.min(m.sv,m.room>.6?m.sv:.2))+.02 : m.sy===undefined && canopy ? out-.05 : .24;
  const open=m.sy!==undefined && !m.sg, ground=m.sg ?? (open ? '' : /^№/.test(m.sign) ? '#2456a6' : '#f4f3ee'), colour=m.sc ?? (ground==='#2456a6' ? '#ffffff' : '#2e3438');
  const u=Math.max(-m.left+wide/2,Math.min(m.right-wide/2,m.su??0));
  if(ground) k.box(wide+.12,high+.1,.07,u,y-.05,v-.05,parseInt(ground.slice(1),16));
  sign(k,'school-'+m.id,word(m.sign,colour,ground),u,y,v+.02,wide,high);
}
export function educationDetails(k,T,rows) {
  for(const m of rows) {
    const o=measure(T,m), t=m.t, panes=styles[m.w][4], plain=m.open; // the city draws the windows of buildings with a street through them
    windows(k,T,m,o,(u,y,w,h,j,c,storey,step)=>{
      if(plain && !(m.parts.length)) return;
      const f=.09, v=.13;
      if(m.w==='curtain') { flat(k,u,y+h-.1,w,storey*.1,v,t); return; }
      if(m.w==='ribbon' || m.w==='slot') { flat(k,u,y-.1,w,.12,v,t); flat(k,u,y+h,w,.12,v,t); for(let i=1,n=Math.round(w/1.7);i<n;i++) flat(k,u+(i/n-.5)*w,y,.09,h,v,t); return; }
      if(arched(m,j) && w<3) { if(m.w!=='pairarch') k.frame(w,h,.16,.16,u,y,.02,t,0,!!m.gothic); flat(k,u,y,.08,h-.1,v,t); flat(k,u,y+h*.62,w,.08,v,t); }
      else {
        for(const e of [-1,1]) flat(k,u+e*(w/2-f/2),y,f,h,v,t);
        flat(k,u,y,w,f,v,t); flat(k,u,y+h-f,w,f,v,t); for(let i=1;i<panes;i++) flat(k,u+(i/panes-.5)*w,y,.07,h,v,t);
        if(m.cor) k.box(w+.5,.16,.3,u,y+h+.14,.1,t);
      }
      k.box(w+.3,.1,.26,u,y-.12,.09,t);
      if(m.w==='ribs' || m.w==='fins') k.box(.32,storey,.5,u+step/2,y-storey*.24,.2,t);
    });
    k.at(m.x,m.z,m.angle,o.floor);
    if(m.f.length) {
      if(!m.f.some(f=>f[0]==='steps')) features.steps(k,[Math.max(3,...m.f.filter(f=>f[0]==='doors').map(f=>f[2]+1))],o,m,T);
      for(const [name,...a] of m.f) if(!far.has(name)) features[name](k,a,o,m,T);
      plate(k,m,o);
    }
    if(m.cren) for(const p of m.parts.length?m.parts:[]) k.edges(p.rings[0],(x,z,l,r)=>{ k.at(x,z,r,o.y0+p.h); const n=Math.floor(l/1.6); for(let i=0;i<n;i++) k.box(.8,.8,.35,(i-(n-1)/2)*1.6,.05,-.1,m.wall); });
    if(m.dormers) for(const p of m.parts) k.edges(p.rings[0],(x,z,l,r)=>{ if(l<9) return; k.at(x,z,r,o.y0+p.h); const n=Math.floor(l/6); for(let i=0;i<n;i++) { const u=(i-(n-1)/2)*6; k.box(1.3,1.3,2.2,u,.5,-1.9,m.t).box(.9,.9,.06,u,.7,-.78,glass,5).box(1.6,.12,2.5,u,1.8,-1.85,m.rc,2); } });
    if(m.title ?? m.top) { // Letters standing on the roof.
      const [text,w,colour]=m.title ?? m.top, h=w/text.length*1.6; k.at(m.x,m.z,m.angle,o.top);
      sign(k,'roof-'+m.id,word(text,colour,''),0,.35,-.2,w,h); for(let i=0;i<5;i++) k.box(.07,.5+h*.6,.07,(i/4-.5)*w*.9,0,-.28,dark);
    }
  }
}

const far=new Set(['rotunda','turret','gable','bell','projbox','projglass','giant','portal','portico','beam','glass','roundbox','louvre','prism','box','bigarch']);
const spread=(n,w,pairs)=>Array.from({length:n},(_,i)=>pairs ? ((Math.floor(i/2)+.5)/(n/2)-.5)*w+(i%2?.55:-.55) : n===1 ? 0 : (i/(n-1)-.5)*w);
function flag(k,u,y,v,i) { // White with a red cross, or plain colours in a row.
  const c=[0xf4f4f2,0x27508c,0xc8202f,0xe0b32c,0x2f7d4f][i%5]; k.box(1.5,.95,.03,u+.78,y,v,c); if(!(i%5)) k.box(1.5,.18,.05,u+.78,y+.39,v,0xc8202f).box(.18,.95,.05,u+.78,y,v,0xc8202f);
  if(!(i%5)) for(const a of [-1,1]) for(const b of [-1,1]) k.box(.22,.07,.05,u+.78+a*.42,y+.44+b*.28,v,0xc8202f).box(.07,.22,.05,u+.78+a*.42,y+.365+b*.28,v,0xc8202f);
}
const under=(T,m,u,v,o)=>T.at(...offset(m.x,m.z,m.angle,u,v))-o.floor;
const within=(m,u,w)=>Math.max(-m.left+w/2+.2,Math.min(m.right-w/2-.2,u));
const column=(k,u,v,y,h,r,c)=>k.cyl(r*.86,r,h-.5,u,y+.2,v,c,14).box(r*2.5,.24,r*2.5,u,y,v,c).box(r*2.5,.3,r*2.5,u,y+h-.32,v,c);
const features={
  steps(k,[w,from=0],o,m,T) {
    w=Math.min(w,m.left+m.right,o.wide); from=o.reach(from); if(from<=.2) from=0;
    const deep=Math.min(1.5,Math.max(.6,m.room-from-o.lift/.16*.32)); k.box(w,1.2,deep,0,-1.2,from+deep/2,0xa9a59c,1);
    for(let i=1;i<40;i++) { const v=from+deep+(i-.5)*.32, y=-i*.16; if(v+.2>m.room || y<under(T,m,0,v,o)-.02) break; k.box(w,.9,.34,0,y-.9,v,i%2?0xb3afa5:0xaaa69c,1); }
  },
  door(k,[w,h,c,v=0],o) {
    if(v>.2) v=o.reach(v+.2)+.1;
    k.box(w,h,.14,0,0,v+.06,c); const n=w>2.2?Math.round(w/1.1):2, wood=c<0x7fffff && (c>>16)>(c&255)+30;
    for(let i=0;i<n;i++) { const u=(i+.5-n/2)*w/n; k.box(w/n-.16,wood?h*.42:h-.3,.18,u,wood?h*.48:.12,v+.06,glass,5); if(wood) k.box(w/n-.3,h*.34,.18,u,h*.08,v+.06,c-0x0a0806); }
    for(const e of [-1,1]) k.box(.05,.7,.26,e*.12,.9,v+.08,0xc9cccd,2);
  },
  doors(k,[n,w,h,c,v=0],o,m,T) { for(const u of spread(n,w-w/n)) k.sub(u,0,0,0,q=>features.door(q,[Math.min(2.3,w/n-.35),h,c,v],o,m,T)); },
  canopy(k,[w,d,y,c,posts=0,t=.3,pc=0x8d9396],o,m,T) {
    d=o.reach(d); w=Math.min(w,m.left+m.right,o.wide); k.box(w,t,d,0,y,d/2,c).box(w-.3,.05,d-.2,0,y-.05,d/2,0xe6e4de);
    if(posts && d>.9) for(const u of spread(posts,w-.7)) { const g=under(T,m,u,d-.3,o)-.3; k.cyl(.13,.13,y-g,u,g,d-.3,pc,10); }
  },
  vcanopy(k,[w,d,y,c],o,m,T) { // Sloping slab on pairs of thin V posts.
    d=o.reach(d); k.quads([[[-w/2,y+.2,0],[w/2,y+.2,0]],[[-w/2,y+1.1,d],[w/2,y+1.1,d]],[[-w/2,y+.75,d],[w/2,y+.75,d]],[[-w/2,y-.1,0],[w/2,y-.1,0]]],c);
    if(d>1) for(const u of [-w*.32,w*.32]) for(const e of [-1,1]) k.beam([u,under(T,m,u,d*.6,o)-.2,d*.6],[u+e*1.1,y+.4,d*.6],.07,0xd8dcde,6);
  },
  wing(k,[w,d,y,c,blue],o,m,T) { d=o.reach(d); k.quads([[[-w/2,y+.9,0],[0,y+.2,0],[w/2,y+.9,0]],[[-w/2,y+1.2,d],[0,y+.3,d],[w/2,y+1.2,d]]],c); k.box(w*.8,.8,.2,0,y-.1,d-.1,blue); if(d>1) for(const e of [-1,1]) { const g=under(T,m,e*w*.3,d*.7,o)-.3; k.box(.9,y+.6-g,.9,e*w*.3,g,d*.7,0xb9b2a4,1); } },
  curved(k,[w,d,y,c],o) { d=o.reach(d); const row=v=>Array.from({length:13},(_,i)=>{ const s=i/6-1; return [s*w/2,y+.7*(1-s*s),v]; }); k.quads([row(0),row(d)],c,2); k.quads([row(d),row(d).map(([x,Y,z])=>[x,Y-.2,z])],c); },
  surround(k,[w,h,c,kind=0]) { if(kind) k.frame(w,h,.45,.3,0,0,0,c,1,kind===2); else { for(const e of [-1,1]) k.box(.45,h,.3,e*(w/2+.2),0,.1,c); k.box(w+1.5,.4,.5,0,h,.15,c).box(w+1,.3,.36,0,h-.3,.12,c); } k.box(w,h-(kind?w/2:0),.06,0,0,.02,dark); },
  frame(k,[w,h,t,d,c],o) { d=o.reach(d); for(const e of [-1,1]) k.box(t,h+1.2,d,e*(w/2-t/2),-1.2,d/2,c); k.box(w,t,d,0,h-t,d/2,c); },
  portal(k,[w,h,d,c,iw,ih],o) { d=Math.max(.5,o.reach(d)); const s=(w-iw)/2; for(const e of [-1,1]) k.box(s,h+.6,d,e*(iw+s)/2,-.6,d/2,c); k.box(iw,h-ih,d,0,ih,d/2,c).box(iw,ih,.1,0,0,.2,0x2f3c42,5); for(const e of [-1,1]) k.box(.4,ih*.82,.4,e*iw*.38,0,d-.1,c); k.box(iw*.76+.4,.4,.4,0,ih*.82,d-.1,c); },
  glass(k,[w,y,h,c,d=.1]) { k.box(w,h-y,d+.1,0,y,d/2,c,5); for(const e of [-1,1]) k.box(.14,h-y,d+.2,e*w/2,y,d/2,dark); k.box(w,.14,d+.2,0,h-.1,d/2,dark); },
  box(k,[w,y,h,d,c,mat=0,u=0],o) { d=o.reach(d); k.box(w,h>0?h:o.H+h-y,d,u,y,d/2,c,mat); },
  projbox(k,[w,y,h,d,c,n],o,m,T) { d=o.reach(d); const b=y>0?y:under(T,m,0,d,o)-.6; k.box(w,y+h-b,d,0,b,d/2,c); if(n) for(const u of spread(n,w*.82)) k.box(w*.62/n,h*.46,.1,u,y+h*.28,d+.02,glass,5); },
  projglass(k,[w,y,h,d,c,edge,u=0],o,m,T) { d=o.reach(d); u=Math.min(u,m.right-w/2); const g=under(T,m,u,d,o)-.6; k.box(w,h-y,d,u,y,d/2,c,5).box(w+.3,.4,d+.3,u,h,d/2,edge).box(w,.1-g+y,d,u,g,d/2,edge); for(const s of spread(Math.max(2,Math.round(w/3)+1),w)) k.box(.13,h-y,.13,u+s,y,d+.02,edge); },
  panel(k,[w,y,h,d,c,u=0],o,m) { u=within(m,u,w); d=o.reach(d); k.box(w,h,.16,u,y,d,c); },
  portico(k,[n,w,h,d,c,pairs=0,kind='flat'],o,m,T) {
    d=o.reach(d); if(d>.8) for(const u of spread(n,w-.8,pairs)) { const g=Math.min(0,under(T,m,u,d-.4,o))-.2; kind==='square' ? k.box(.9,h-g,.9,u,g,d-.45,c,1) : column(k,u,d-.45,g,h-g,h>5?.42:.24,c); }
    k.box(w+.6,.6,d+.2,0,h,d/2,c); if(kind==='tri') { const s=new THREE.Shape([[-w/2-.4,0],[w/2+.4,0],[0,w*.17]].map(p=>new THREE.Vector2(...p))); k.add(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,h+.6,0),c); }
  },
  giant(k,[n,w,y,top,d,c,pairs],o,m,T) { d=o.reach(d); const g=y||Math.min(0,under(T,m,0,d,o))-.2; for(const u of spread(n,w,pairs)) column(k,u,d-.65,g,top-g,.52,c); if(y) k.box(w+2,.4,d+.3,0,y-.3,d/2,c); },
  beam(k,[w,y,h,d,c],o) { d=o.reach(d); k.box(w,h,d,0,y,d/2,c).box(w+.4,.25,d+.4,0,y+h,d/2,c); },
  rust(k,[w,h,c]) { k.box(w,h+1.6,.12,0,-1.6,0,c,1); },
  arches(k,[n,span,y,w,h,c]) { for(const u of spread(n,span*.8)) k.box(w+1.2,h+1,.08,u,y-.5,.05,c).arch(w,h,u,y,.14,glass,5).frame(w,h,.2,.14,u,y,.08,0xffffff); },
  arcade(k,[n,w,h,c,u0=0,y=0]) { const b=w/n; for(const u of spread(n,w-b)) k.arch(b*.72,h,u+u0,y,.12,glass,5).frame(b*.72,h,b*.1,.26,u+u0,y,.04,c); k.box(w+.4,.3,.4,u0,y+h+.35,.12,c); },
  rounds(k,[n,w,y,c]) { for(const u of spread(n,w*.67)) k.add(new THREE.CylinderGeometry(.95,.95,.12,20).rotateX(PI/2).translate(u,y,.1),glass,5).add(new THREE.TorusGeometry(1,.14,6,20).translate(u,y,.16),c); },
  pil(k,[span,n,c,y=0,giant=0],o,m) { span=Math.min(span,Math.min(m.left,m.right)*2-.5); for(const u of spread(n,span)) if(Math.abs(u)>1.9) giant ? k.cyl(.42,.48,o.H-1.6-y,u,y,.25,c,12).box(1.2,.35,.7,u,o.H-1.6,.2,c) : k.box(.62,o.H-1.2-y,.24,u,y,.08,c).box(.9,.3,.36,u,o.H-1.2,.1,c); },
  pilasters(k,[n,w,h,c]) { for(const u of spread(n,w)) k.box(.6,h,.26,u,0,.08,c); },
  gable(k,[w,h,kind,c,u=0],o) {
    const P=kind==='tri' ? [[-w/2,0],[w/2,0],[0,h]] : kind==='step' ? [[-w/2,0],[w/2,0],[w/2,h*.35],[w*.32,h*.35],[w*.32,h*.7],[w*.14,h*.7],[w*.14,h],[-w*.14,h],[-w*.14,h*.7],[-w*.32,h*.7],[-w*.32,h*.35],[-w/2,h*.35]]
      : [[-w/2,0],[w/2,0],...Array.from({length:13},(_,i)=>{ const s=1-i/6; return [s*w/2,h*Math.sqrt(1-s*s*.9)]; })];
    k.add(new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p=>new THREE.Vector2(...p))),{depth:kind==='tri'?3:.6,bevelEnabled:false}).translate(u,o.H-.15,kind==='tri'?-2.85:-.45),c);
    if(h>2.6) k.add(new THREE.CylinderGeometry(h*.14,h*.14,.1,18).rotateX(PI/2).translate(u,o.H+h*.4,.2),glass,5);
  },
  bigarch(k,[w,h,t,d,c],o) { d=o.reach(d); k.frame(w-t*2,h-t,t,d,0,-.4,0,c); },
  turret(k,[u,v,r,c,rc],o,m,T) { u=Math.max(-m.left+r*.3,Math.min(m.right-r*.3,u)); const g=under(T,m,u,0,o)-1, h=o.H+2.2-g; k.cyl(r,r,h,u,g,-r*.55,c,rc?8:16).cyl(r*1.12,r*1.06,.35,u,g+h,-r*.55,c,rc?8:16); if(rc) k.cyl(.05,r*1.15,r*2.3,u,g+h+.35,-r*.55,rc,8,2); for(let y=1.6;y<o.H+.5;y+=4) for(const a of [-.6,0,.6]) k.sub(u,y,-r*.55,a,q=>q.box(r*.42,1.9,.08,0,0,r*.98,glass,5)); },
  bell(k,[r,h,c,rc],o) { const y=o.H+2; k.cyl(r,r,h,0,y-2,-7,c,8).cyl(.08,r*1.2,r*1.7,0,y+h-2,-7,rc,8,2); for(let i=0;i<8;i++) k.sub(0,y,-7,i*PI/4,q=>q.arch(r*.4,h*.4,0,.4,r*.95,dark)); },
  rotunda(k,[r,h,c,n],o,m,T) { // Drum with tall arched windows over a dark porch.
    k.sub(0,0,-r+o.reach(1.4),0,q=>{
      const g=under(T,m,0,2,o)-1.5; q.cyl(r,r,h-g,0,g,0,c,40).cyl(r+.9,r+.7,.9,0,h,0,c,40).cyl(r*.9,r*.9,1.2,0,h+.9,0,c,40).cyl(r+.5,r+.5,.5,0,5.4,0,c,40);
      for(let i=0;i<n;i++) { const a=(i-(n-1)/2)*.23; q.sub(0,0,0,a,s=>{ s.arch(2.1,6.4,0,6.8,r+.12,glass,5).frame(2.1,6.4,.25,.2,0,6.8,r+.02,0xffffff); if(Math.abs(a)<.75) s.box(2.5,4.4,.2,0,0,r+.05,dark,5); });
        q.sub(0,0,0,a+.115,s=>{ s.cyl(.3,.34,7.2,0,6.1,r+.35,0xffffff,10); if(Math.abs(a)<.75) s.box(.9,5.2,.8,0,0,r+.15,0x8b9299,1); }); }
    });
  },
  roundbox(k,[w,y,h,d,c,n],o,m,T) { d=o.reach(d); k.box(w,h,d,0,y,d/2,c,2); for(const e of [-1,1]) k.cyl(d/2,d/2,h,e*w/2,y,d/2,c,16,2); if(d>1) for(const u of spread(n,w*.8)) k.beam([u-.5,under(T,m,u,d*.6,o)-.2,d*.6],[u+.5,y,d*.6],.16,0x1f2326,8); },
  louvre(k,[w,y,h,d,c,post],o,m,T) { w=Math.min(w,m.left+m.right,o.wide); d=o.reach(d); k.box(w,h,d,0,y,d/2,c); for(let i=0;i<Math.floor(h/.7);i++) k.box(w+.1,.16,.3,0,y+.5+i*.7,d+.1,0xd2d6d8); if(d>1) for(const u of spread(8,w*.86)) k.beam([u-.7,under(T,m,u,d*.7,o)-.3,d*.7],[u+.7,y,d*.7],.17,post,8); },
  prism(k,[w,d,h,c],o,m,T) { d=o.reach(d); const g=under(T,m,0,d,o)-.4, row=y=>[[-w/2,y,0],[0,y,d],[w/2,y,0]]; k.quads([row(g),row(Math.min(h,o.H)+.4)],c,5).quads([row(Math.min(h,o.H)+.4),[[0,Math.min(h,o.H)+.4,0],[0,Math.min(h,o.H)+.4,0],[0,Math.min(h,o.H)+.4,0]]],dark); },
  void(k,[w,h,c,n=0,arch=0],o,m) { w=Math.min(w,m.left+m.right-.4); if(arch) k.arch(w,h,0,-o.lift,.1,c); else k.box(w,h+o.lift,.12,0,-o.lift,.05,c); for(const u of n?spread(n,w-.6):[]) k.box(.45,h+o.lift+.2,.5,u,-o.lift-.2,.25,m.wall); },
  window(k,[w,y,h,c,u=0],o,m) { if(m.left+m.right<w+1) return; u=within(m,u,w+.6); k.box(w,h,.1,u,y,.06,glass,5); for(const e of [-1,1]) k.box(.3,h+.3,.3,u+e*w/2,y,.1,c); k.box(w+.6,.35,.4,u,y+h,.12,c).box(w+.6,.25,.4,u,y-.25,.12,c); for(let i=1;i<4;i++) k.box(w,.08,.16,u,y+h*i/4,.08,c); k.box(.08,h,.16,u,y,.08,c); },
  balcony(k,[w,j,c],o,m) { const y=o.H/m.fl*j, d=o.reach(1.3); k.box(w,.22,d,0,y,d/2,0xb9b4a8); railing(k,w,d,y+.22,c); },
  balconies(k,[n,w,span,c,levels=1],o,m) { const d=o.reach(1.1); span=Math.min(span,Math.min(m.left,m.right)*2-w); for(let j=1;j<=Math.min(levels,m.fl-1);j++) for(const u of spread(n,span)) k.sub(u,o.H/m.fl*j,0,0,q=>{ q.box(w,.18,d,0,0,d/2,0xb9b4a8); railing(q,w,d,.18,c); }); },
  stack(k,[w,n,c],o,m) { const d=o.reach(1.2); for(let j=1;j<=n && j<m.fl;j++) k.box(w,.2,d,0,o.H/m.fl*j,d/2,c).box(w,.9,.1,0,o.H/m.fl*j+.2,d,c); },
  balustrade(k,[w,j,c],o,m) { const y=o.H/m.fl*j, d=o.reach(1.6); k.box(w,.4,d,0,y,d/2,c,1).box(w,.18,.3,0,y+1.2,d-.15,c); for(const u of spread(Math.round(w/.42),w-.3)) k.cyl(.07,.1,.8,u,y+.4,d-.15,c,6); },
  roundbalcony(k,[u,r,c],o,m) { u=Math.max(-m.left+.4,Math.min(m.right-.4,u)); r=o.reach(r)*.8; for(let j=1;j<m.fl;j++) { const y=o.H/m.fl*j; k.cyl(r,r,.25,u,y,0,0xe9dedd,20); for(const h of [.35,.6,.85,1.1]) k.add(new THREE.TorusGeometry(r-.05,.04,4,20,PI).rotateX(PI/2).translate(u,y+h,0),c); } },
  flags(k,[n,w,y=5,pole=0],o,m,T) {
    const v=Math.min(m.room-.8,5); if(pole && v<1) return;
    spread(n,w).forEach((u,i)=>{ if(pole) { if(Math.abs(u)<1.8 && n>1) u+=1.9*(Math.sign(u)||1); if(Math.abs(u)>Math.max(m.left,m.right)+4) return; const g=under(T,m,u,v,o); k.cyl(.04,.07,pole,u,g-.1,v,0xd8dad8,8); flag(k,u,g+pole-1.2,v,i); } else { k.beam([u,y,.1],[u,y+1.6,o.reach(1.2)],.04,0xd8dad8,5); flag(k,u-.4,y+.6,o.reach(1.2)-.1,i); } });
  },
  lamps(k,[w]) { for(const e of [-1,1]) k.box(.12,.3,.4,e*w/2,2.7,.2,dark).box(.3,.5,.3,e*w/2,2.4,.4,0xffe2a8,9); },
  mosaic(k,[w,h],o) { const c=[0xc99a2e,0x3f6f9c,0xa8402f,0xe6d3a0]; for(let i=0;i<40;i++) k.box(w/10,h/4,.05,(i%10-4.5)*w/10,o.H-h-.3+Math.floor(i/10)*h/4,.1,c[(i*7+Math.floor(i/10)*3)%4]); },
  mural(k,[w,h,y,u=0,side],o,m) { // Loose fields of colour, not a copy of the painting.
    const c=[0x3f6f9c,0xd98b5f,0xe6d3a0,0x5f8f6a,0xa8402f,0x2b3a4a], draw=q=>{ q.box(w,h,.06,0,y,.04,c[2]); for(let i=0;i<14;i++) { const r=Math.abs(Math.sin(i*7.3)), s=Math.abs(Math.sin(i*3.1)); q.box(w*(.15+r*.25),h*(.08+s*.2),.08+i*.002,(s-.5)*w*.6,y+r*h*.7,.05,c[i%6]); } };
    if(side) k.sub(m.right,0,-m.side/2||-6,PI/2,draw); else if(Math.abs(u)<Math.max(m.left,m.right)) k.sub(u,0,0,0,draw);
  },
  bust(k,[u,v],o,m,T) { v=Math.min(v,m.room-1); if(v<2) return; k.sub(u,under(T,m,u,v,o)-.1,v,0,q=>q.box(1.1,1.9,1.1,0,0,0,0x9c9890,1).box(.7,.5,.45,0,1.9,0,0x4c4a44).cyl(.2,.24,.5,0,2.35,0,0x4c4a44,10)); },
  double(k,[w,h],o) { const d=o.reach(1.6); for(const e of [-1,1]) for(let i=0;i<6;i++) k.box(.36,h*(1-i/6),d*.8,e*(1.6+i*.36),-h,d*.5,0xb3afa5,1); },
  escape(k,[c],o,m,T) { const u=m.right-1.6, d=o.reach(1.2); if(d<.6) return; for(let y=3;y<o.H-1;y+=3) { k.box(3,.1,d,u,y,d/2,c); railing(k,3,d,y+.1,c,u); k.beam([u-1.3,y-3,d*.6],[u+1.3,y,d*.6],.08,c,4); } },
  screens(k,[n,w,c],o,m) { for(const u of spread(n,Math.min(w,m.left+m.right-2))) if(Math.abs(u)>2.4) for(let j=1;j<m.fl;j++) k.box(1,.9,.5,u,o.H/m.fl*j-.4,.3,c,2); },
  battens(k,[w,y,h,c,u],o,m) { u=within(m,u,w); for(const s of spread(Math.round(w/.4),w)) k.box(.14,h-y,.22,u+s,y,.12,c); },
  shield(k,[w,y,c,round=0,u=0],o,m) { u=within(m,u,w); if(round) k.add(new THREE.CylinderGeometry(w/2,w/2,.12,24).rotateX(PI/2).translate(u,y+w/2,.1),c).add(new THREE.CylinderGeometry(w*.34,w*.34,.14,24).rotateX(PI/2).translate(u,y+w/2,.11),0xe0c04a); else k.box(w,w*.7,.12,u,y+w*.3,.08,c).add(new THREE.CylinderGeometry(w/2,w/2,.12,20,1,false,-PI/2,PI).rotateX(PI/2).translate(u,y+w*.32,.08),c); },
  holes(k,[n,w,y0,y1,v],o) { v=o.reach(v); for(const u of spread(n,w*.78)) for(let y=y0;y<y1-1;y+=3.1) k.box(1,1.3,.08,u,y,v+.02,glass,5); },
  roofframe(k,[w,h,c],o) { for(const e of [-1,1]) for(const v of [-1.5,-5.5]) k.box(.3,h,.3,e*w/2,o.H,v,c); for(const v of [-1.5,-5.5]) k.box(w+.3,.3,.3,0,o.H+h-.3,v,c); for(const e of [-1,1]) k.box(.3,.3,4,e*w/2,o.H+h-.3,-3.5,c); },
  ribs(k,a,o,m) { for(const p of m.parts.filter(p=>!p.fl)) k.edges(p.rings[0],(x,z,l,r)=>{ if(l<6) return; k.at(x,z,r,o.y0+m.h-1); const n=Math.round(l/5.2); for(let i=0;i<=n;i++) k.box(.5,p.h-m.h+1.4,.7,(i/n-.5)*(l-.5),0,.3,m.t); }); k.at(m.x,m.z,m.angle,o.floor); },
  endwall(k,[w,c],o,m) { k.box(w,o.H+.5,.14,m.right-w/2,-.4,.06,c,1); },
  lattice(k,[u,h,c],o,m,T) { u=Math.min(u,m.right-.6); const d=o.reach(1), g=under(T,m,u,d,o)-.2; for(const [a,b] of [[-.5,.1],[.5,.1],[-.5,d],[.5,d]]) k.beam([u+a,g,b],[u+a,h,b],.07,c,5); for(let y=g+.6;y<h-1;y+=1.1) k.beam([u-.5,y,d],[u+.5,y+1.1,d],.05,c,4).beam([u+.5,y,d],[u-.5,y+1.1,d],.05,c,4); },
  fan(k,[n,w,c],o,m) { for(const u of spread(n,Math.min(w,m.left+m.right-1))) if(Math.abs(u)>1.9) k.quads([[[u-.2,0,.05],[u+.5,0,.9]],[[u-.2,o.H,.05],[u+.5,o.H+1.2,.9]]],c,3); },
  pinnacles(k,[n,w,c],o,m) { for(const u of spread(n,Math.min(w,m.left+m.right-.8))) { if(Math.abs(u)>1.8) k.box(.6,o.H,.4,u,0,.15,c); k.box(.7,1.1,.7,u,o.H,0,c).cyl(.03,.42,1.9,u,o.H+1.1,0,c,4); } },
  shops(k,[w],o,m) { w=Math.min(w,m.left+m.right-.6); const n=Math.max(2,Math.round(w/4)); for(let i=0;i<n;i++) { const u=(i+.5-n/2)*w/n; if(Math.abs(u)>1.6) k.box(w/n-.5,2.3,.1,u,.2,.05,glass,5).box(w/n-.3,.5,.25,u,2.6,.1,[0x34618c,0x3f7557,0xa8362f,0xc29238][i%4]); } },
  fountain(k,[v],o,m,T) { v=Math.min(v,m.room-2.2); if(v<2) return; k.sub(0,under(T,m,0,v,o),v,0,q=>q.cyl(1.6,1.7,.5,0,-.05,0,0xb9b4a8,20).cyl(1.4,1.4,.05,0,.42,0,0x6f97a3,20,5).cyl(.12,.2,.9,0,.4,0,0xb9b4a8,8)); },
  helicopter(k,[u,v],o,m,T) { // On its white pedestal in front of the school.
    v=Math.min(v,m.room-3); if(v<4) return; const c=0x2f6fa8;
    k.sub(u,under(T,m,u,v,o),v,.6,q=>{ q.box(1.2,2.4,3,0,-.2,0,0xf0f0ec).add(new THREE.SphereGeometry(1.2,14,10).scale(.85,.95,1.7).translate(0,3.6,.4),c).add(new THREE.SphereGeometry(.95,12,8).scale(.9,.8,1).translate(0,3.8,1.6),glass,5);
      q.beam([0,3.9,-1],[0,4.3,-6.2],.2,c,8).box(.1,1.4,.8,0,4,-6.2,c).box(.3,.5,1,0,4.6,.2,c).cyl(.06,.06,.6,0,5,.2,dark,6); for(const a of [.3,1.87]) q.sub(0,5.6,.2,a,r=>r.box(.2,.05,10,0,0,0,dark)); for(const e of [-1,1]) q.beam([e*.9,2.3,-1.2],[e*.9,2.3,2],.06,0xb9bcbd,5); });
  },
  picket(k,[w,v],o,m,T) { v=Math.min(v,m.room-.5); if(v<2) return; for(const u of spread(Math.round(w/.4),w)) if(Math.abs(u)>1.1) k.box(.12,1.1,.05,u,under(T,m,u,v,o)-.1,v,0xa87a4c); },
  flowers(k,[w],o,m,T) { const v=Math.min(4,m.room-1); if(v<1.6) return; for(const e of [-1,1]) k.sub(e*w*.32,under(T,m,e*w*.32,v,o),v,0,q=>{ q.box(w*.3,.4,1.3,0,-.1,0,0xb9b4a8,1).box(w*.28,.25,1.1,0,.28,0,0x4e6b3a); for(let i=0;i<8;i++) q.box(.2,.2,.2,(i/7-.5)*w*.25,.5,(i%3-1)*.3,[0xc0392f,0xe0b32c,0xf0f0ec][i%3]); }); },
  planters(k,a,o,m,T) { features.flowers(k,a,o,m,T); }
};
function railing(k,w,d,y,c,u=0) {
  k.box(w,.06,.06,u,y+.95,d-.04,c); for(const e of [-1,1]) k.box(.05,.05,d,u+e*w/2,y+.95,d/2,c);
  for(let i=0,n=Math.round(w/.3);i<=n;i++) k.box(.03,.95,.03,u+(i/n-.5)*w,y,d-.04,c);
}

export const educationModels=models;
// Outlines that stop a walking visitor, and places where no tree may stand.
export const educationWalls=models.filter(m=>!m.open).flatMap(m=>m.parts.map(p=>p.rings[0]));
export const educationClear=models.filter(m=>m.f.length && m.room>1).map(m=>{ const w=Math.min(9,Math.max(3,m.left)), W=Math.min(9,Math.max(3,m.right)), d=Math.min(m.room,14); return [[-w,0],[W,0],[W,d],[-w,d]].map(p=>offset(m.x,m.z,m.angle,...p)); });

// ---- Search ----
const words=['university უნივერსიტეტი','public school საჯარო სკოლა','private school კერძო სკოლა','college კოლეჯი'], label=[' · University',' · Public school',' · Private school',' · College'];
const kind=label.map(kind=>({kind,education:true}));
export const educationPlaces=sites.map(([type,name,ka,part,address,x,z,at])=>{
  const m=models[at], h=m?.h ?? 10, wide=m ? m.left+m.right : 40;
  const title=name+(part && part!=='Main building' && part!=='Main site' ? ' · '+part : '');
  return [title,(ka||name)+'|'+words[type]+' '+(name.match(/№\s*(\d+)/)?.[1]??'')+' '+address,x,z,Math.max(42,Math.min(170,wide*.9+h)),
    (address ? address+'. ' : '')+(m ? 'Modelled from pictures; details are approximate.' : 'Position checked; the building keeps its general shape.'),h,m ? m.angle+.35 : .6,type ? 260 : 700,kind[type]];
});
const groups=[
  [['university','universities','უნივერსიტეტი','უნივერსიტეტები'],[0]],[['school','schools','სკოლა','სკოლები'],[1,2]],[['public school','public schools','საჯარო სკოლა','საჯარო სკოლები'],[1]],
  [['private school','private schools','international school','კერძო სკოლა'],[2]],[['college','colleges','კოლეჯი'],[3]]
];
export function educationList(query) {
  const group=groups.find(([w])=>w.includes(query)); if(group) return educationPlaces.filter((p,i)=>group[1].includes(sites[i][0]));
  // "school 51" and "№51" mean the public school with that number.
  const n=query.match(/^(?:(?:public |საჯარო )?(?:school|სკოლა)\s*)?(?:n|no\.?|№|#)?\s*(\d{1,3})(?:\s*(?:public )?(?:school|(?:საჯარო )?სკოლა))?$/)?.[1];
  return n && /\D/.test(query) ? educationPlaces.filter((p,i)=>sites[i][0]===1 && sites[i][1].match(/№\s*(\d+)/)?.[1]===n) : [];
}
// Older map entries for the same places, and three that point to former or wrong addresses.
const wrong=[[-8538,168],[-4520,540],[10907,4471]];
export const superseded=(type,x,z)=>/^(school|university|college)$/.test(type) && (wrong.some(p=>Math.hypot(p[0]-x,p[1]-z)<2) || sites.some(s=>Math.hypot(s[5]-x,s[6]-z)<130));
