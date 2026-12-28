// m² at Mirtskhulava: ten residential buildings around two courtyards in Didube, and the warehouse next door.
// Outlines are mapped (OpenStreetMap contributors, ODbL). The courtyards follow the developer's site plan,
// fronts and roofs follow aerial and street photographs. Heights come from counted storeys and are approximate.
import {sign,write} from './venues.js';

const PI=Math.PI;
const white=0xe9e8e3, brown=0x6b5047, grey=0x6c6f73, dark=0x2b3238, solid=0xf1f0ec, rail=0xa3aaa6, brick=0x96483c, grass=0x6d7a4c, stone=0xc3bfb4;
const FLOOR=3.05, PODIUM=7.7;
// Site plan pixels to local metres, fitted to the corners of the mapped buildings (about 2 m either way).
const A=.236568, B=-.047161;
let shift=[0,0];
const P=(x,y)=>[A*x-B*y+shift[0],B*x+A*y+shift[1]];
{ // The fit passes through the middle of these pairs.
  const pairs=[[388,582,-3908.8,-1676.7],[655,582,-3841.9,-1690.4],[70,582,-3985.4,-1662.5],[558,458,-3871.8,-1716.4],[640,458,-3853.3,-1720.1],[640,262,-3862.6,-1766.8],[865,600,-3797,-1696.7],[945,600,-3778.9,-1700.6]];
  let u=0, v=0; for(const [x,y,X,Z] of pairs) { const p=P(x,y); u+=(X-p[0])/pairs.length; v+=(Z-p[1])/pairs.length; } shift=[u,v];
}
const plan=(...list)=>list.map(p=>P(...p));
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// Mapped outlines, split where one building meets the next.
const r34=[[-3981.8,-1661.5],[-3920,-1673.5],[-3923.6,-1692.1],[-3985.4,-1680.1]];
const r12=[[-3908.8,-1676.7],[-3841.9,-1690.4],[-3845.4,-1708.8],[-3912.3,-1695.2]];
const half=(r,t)=>[[r[0],mix(r[0],r[1],t),mix(r[3],r[2],t),r[3]],[mix(r[0],r[1],t),r[1],r[2],mix(r[3],r[2],t)]];
const [b4,b3]=half(r34,.47), [b2,b1]=half(r12,.49);
const b5=[[-3953,-1706.1],[-3934.3,-1750.6],[-3951.9,-1757.9],[-3970.7,-1713.5]].reverse();
const cut6=mix([-3930.4,-1801.8],[-3871.8,-1813.7],.58), cut6b=mix([-3917.3,-1785.7],[-3886.5,-1791.9],.79);
const b6=[[-3926.7,-1761.9],[-3917.3,-1785.7],cut6b,cut6,[-3930.4,-1801.8],[-3943.4,-1768.5]];
const b7=[cut6b,[-3886.5,-1791.9],[-3882.3,-1771],[-3864,-1774.8],[-3871.8,-1813.7],cut6];
const b8=[[-3871.8,-1716.4],[-3853.3,-1720.1],[-3862.6,-1766.8],[-3881.2,-1763.3]];
const cut9=[-3807.5,-1740.4], cut9b=mix([-3778.9,-1700.6],[-3797.2,-1787],.485);
const b10=[[-3824.2,-1691],[-3778.9,-1700.6],cut9b,cut9,[-3802.4,-1716.4],[-3828.5,-1711]];
const b9=[cut9,cut9b,[-3797.2,-1787],[-3841.2,-1777.9],[-3837.4,-1759.3],[-3812.6,-1764.6]];
// Outline, storeys, solid white balconies, shared edges with the neighbour's storeys, white frames round the balconies.
const towers=[
  {n:4,ring:b4,floors:14,solid:1,shared:{1:16}},{n:3,ring:b3,floors:16,solid:1,shared:{3:14}},
  {n:2,ring:b2,floors:16,solid:1,shared:{1:14}},{n:1,ring:b1,floors:14,solid:1,shared:{3:16}},
  {n:5,ring:b5,floors:22},
  {n:6,ring:b6,floors:24,shared:{2:24}},{n:7,ring:b7,floors:24,shared:{5:24},frame:1},
  {n:8,ring:b8,floors:18,frame:1},
  {n:9,ring:b9,floors:24,shared:{0:25},frame:1},{n:10,ring:b10,floors:25,shared:{2:24},frame:1}
];
// Long warehouse with a metal roof north of building 9, missing from the mapped data.
const shed=[[-3844.4,-1874],[-3828.5,-1873],[-3836.5,-1828],[-3852.4,-1828]];

export const mirtskhulavaWalls=[...towers.map(t=>t.ring),shed];
// Packed buildings that these replace, and four that were demolished for the site.
export const mirtskhulavaShells=[[-3952.7,-1676.8],[-3877.1,-1692.95],[-3952.5,-1732],[-3867.25,-1741.6],[-3903.85,-1787.8],[-3810.05,-1739],[-3901.7,-1713.4],[-3906.7,-1735.4],[-3848.55,-1769.9],[-3958.2,-1766.15]];
const lot=plan([112,598],[118,468],[205,330],[310,178],[380,52],[668,52],[684,190],[684,598]);
const eastLot=plan([684,225],[870,225],[870,600],[684,600]);
// Storage yard east of building 9, between the lane and the open field.
const storage=[[-3777,-1779],[-3759,-1782],[-3752,-1742],[-3761,-1735],[-3769,-1735]];
export const mirtskhulavaYards=[[7,lot],[7,eastLot],[7,storage]];
// The mapped pitch in the courtyard was a smaller, older one.
export const oldPitch=(x,z)=>x>-3930 && x<-3882 && z>-1762 && z<-1700;
const field=[[-3777,-1786],[-3718,-1822],[-3690,-1716],[-3762,-1700]];
export const mirtskhulavaClear=[lot,eastLot,shed,field,...towers.map(t=>t.ring)];
export const mirtskhulavaPlaces=[
  ['m² at Mirtskhulava','m² მირცხულავაზე|m2 Mirtskhulava m2 მირცხულავაზე m2 mirtskhulavaze m2 მირცხულავა emkvadrati ემკვადრატი მირცხულავას 9 მირცხულავას 11 9/11 Mirtskhulava',-3880,-1735,250,'Ten residential buildings of 14 to 25 storeys around two courtyards, 9/11 Alio Mirtskhulava Street, Didube.',40,.4,1500],
  ['Mega Didube','მეგა დიდუბე|Mega Didube residential building',-3892,-1855,150,'Residential building behind Kosmonavtebi Embankment. Height approximate.',28,.9,900]
];

// Parked cars [x, z, angle] and trees [x0, z0, x1, z1, count, size].
export const mirtskhulavaCars=[], mirtskhulavaTrees=[];
const skip=(i,x)=>(Math.abs(Math.floor(x*7.3))+i*5)%4===0;
function parked(a,b,face) { // Bays side by side from a to b; the cars stand along `face`.
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.floor(L/2.75);
  for(let i=0;i<n;i++) { const p=mix(a,b,(i+.5)/n); if(!skip(i,p[0])) mirtskhulavaCars.push([...p,face+(i%3===1?PI:0)]); }
}
// Yaw of a model whose x axis follows a plan direction, and heading of a car that faces it.
const along=(x,y)=>{ const p=P(0,0), q=P(x,y); return Math.atan2(-(q[1]-p[1]),q[0]-p[0]); };
const facing=(x,y)=>along(x,y)+PI/2;
const bays=[ // Brick bays of the courtyards: corner, corner, corner, corner.
  [[404,273],[494,273],[494,292],[404,292]],[[494,300],[514,300],[514,434],[494,434]],[[388,434],[514,434],[514,455],[388,455]],
  [[380,291],[397,302],[318,421],[299,409]],[[316,434],[365,434],[365,455],[316,455]],
  [[396,232],[535,232],[535,249],[384,249]],[[678,318],[698,318],[698,485],[678,485]]
];
parked(P(406,282),P(492,282),facing(0,1)); parked(P(504,302),P(504,452),facing(1,0)); parked(P(390,445),P(492,445),facing(0,1));
parked(P(388,297),P(309,415),facing(17,11)); parked(P(400,240),P(533,240),facing(0,1)); parked(P(688,320),P(688,484),facing(1,0));
// Bays between the shops and the street.
const out=(r,o)=>{ const [a,b]=[r[0],r[1]], L=Math.hypot(b[0]-a[0],b[1]-a[1]); return p=>[p[0]-(b[1]-a[1])/L*o,p[1]+(b[0]-a[0])/L*o]; };
for(const r of [r34,r12]) parked(...[mix(r[0],r[1],.04),mix(r[0],r[1],.97)].map(out(r,4.6)),facing(0,1));
for(const [a,b,n,s] of [
  [[330,436],[345,420],2,.8],[[362,418],[402,421],3,.95],[[401,337],[409,307],3,1],[[418,196],[424,214],2,.75],[[444,186],[500,186],3,.7],[[452,222],[520,220],3,.75],
  [[545,285],[545,440],7,.45],[[325,290],[262,408],6,.5],[[705,320],[780,320],4,.6],[[705,356],[780,356],4,.6],[[705,381],[780,381],4,.6],[[705,411],[780,411],4,.6],
  [[358,492],[358,556],4,.8],[[142,470],[212,470],3,1],[[60,470],[40,560],5,1.1],[[92,455],[70,540],4,1]
]) mirtskhulavaTrees.push([...P(...a),...P(...b),n,s]);
// Planes along the street in front of building 10.
mirtskhulavaTrees.push([-3823,-1685.6,-3782,-1694.4,6,1.35]);

// ---- Buildings ----
export const turning=ring=>{ let s=0; ring.forEach((p,i)=>{ const q=ring[(i+1)%ring.length]; s+=p[0]*q[1]-q[0]*p[1]; }); return Math.sign(s); };
// Moves every wall inwards, except those shared with a neighbour.
function inset(ring,d,shared={}) {
  const s=turning(ring), n=ring.length, wall=ring.map((p,i)=>{ const q=ring[(i+1)%n], l=Math.hypot(q[0]-p[0],q[1]-p[1]), o=i in shared ? 0 : d; return {p:[p[0]-(q[1]-p[1])/l*s*o,p[1]+(q[0]-p[0])/l*s*o],v:[(q[0]-p[0])/l,(q[1]-p[1])/l]}; });
  return ring.map((_,i)=>{ const a=wall[(i+n-1)%n], b=wall[i], c=a.v[0]*b.v[1]-a.v[1]*b.v[0]; if(Math.abs(c)<.05) return b.p;
    const t=((b.p[0]-a.p[0])*b.v[1]-(b.p[1]-a.p[1])*b.v[0])/c; return [a.p[0]+a.v[0]*t,a.p[1]+a.v[1]*t]; });
}
export const pane=(k,w,h,x,y,z,c=dark,m=5)=>k.quads([[[x-w/2,y+h,z],[x+w/2,y+h,z]],[[x-w/2,y,z],[x+w/2,y,z]]],c,m);
const DEEP=1.25;

function facade(k,o,len,left,right) {
  // `left` and `right` say whether the balconies turn the corner there.
  const {floors,frame}=o, n=floors-2, H=n*FLOOR, wide=len>30 ? 6.2 : Math.min(5.2,len*.3), side=(left?DEEP:0), other=(right?DEEP:0);
  const slab=(w,x,y,full)=>{
    if(full && o.solid) k.box(w,1.12,DEEP,x,y-.12,DEEP/2,solid);
    else k.box(w,.18,DEEP,x,y-.12,DEEP/2,solid).box(w,.95,.05,x,y+.1,DEEP-.05,rail);
  };
  const corner=(e,extra)=>{ // e -1 at the left end, 1 at the right
    const x=e*(len/2-wide/2), w=wide+extra, mid=x+e*extra/2, inner=e*(len/2-wide-.45);
    for(let f=0;f<n;f++) { slab(w,mid,PODIUM+f*FLOOR,true); pane(k,1.5,2.35,x-1.05,PODIUM+f*FLOOR+.12,.03); pane(k,1.1,2.35,x+1.1,PODIUM+f*FLOOR+.12,.03); }
    // Brown fin beside the balconies and brown panel over them.
    k.box(.9,H+1.3,DEEP+.12,inner,PODIUM,DEEP/2,brown).box(w,1.5,DEEP+.12,mid,PODIUM+H-.2,DEEP/2,brown);
    if(frame && len>16) { // White frame round a group of balconies, as on buildings 7 and 8.
      const lo=PODIUM+Math.round(n*(e<0?.5:.42))*FLOOR, hi=PODIUM+Math.round(n*(e<0?.8:.78))*FLOOR;
      for(const y of [lo,hi]) k.box(w,1.3,DEEP+.2,mid,y-.2,DEEP/2+.05,solid);
      k.box(.8,hi-lo+1.3,DEEP+.2,x-e*(wide/2-.4),lo-.2,DEEP/2+.05,solid);
    }
  };
  corner(-1,side); corner(1,other);
  const from=-len/2+wide+.9, span=len-2*wide-1.8;
  if(span<1.6) return;
  // Between the corners: narrow windows, small balconies and white piers.
  const kinds=span<7 ? (span<3.4 ? 'w' : 'ww') : span<11 ? 'wpw' : null, count=kinds ? kinds.length : Math.max(4,Math.round(span/2.7)), step=span/count;
  for(let i=0;i<count;i++) {
    const x=from+(i+.5)*step, kind=kinds ? kinds[i] : count%2 && i===(count-1)/2 ? 'p' : 'wbbwpbb'[Math.min(i,count-1-i)%7];
    if(kind==='p') { k.box(Math.min(2.1,step*.8),H+1.2,.75,x,PODIUM,.37,solid); continue; }
    for(let f=0;f<n;f++) {
      const y=PODIUM+f*FLOOR;
      if(kind==='w') pane(k,.75,1.75,x,y+.75,.03);
      else { slab(step*.86,x,y,false); pane(k,1.55,2.35,x,y+.12,.03); }
    }
  }
}
function shops(k,len) { // Two storeys of dark gridded windows under the brown band.
  const n=Math.max(1,Math.round(len/6.6)), step=len/n, w=step*.66;
  for(let i=0;i<n;i++) for(const [y,h] of [[.25,3],[4,2.35]]) {
    const x=(i+.5-n/2)*step; pane(k,w,h,x,y,.04,0x39444c);
    for(let j=0;j<=4;j++) k.box(.09,h,.08,x+(j/4-.5)*w,y,.05,0x31363a);
    for(const v of [0,.5,1]) k.box(w,.09,.08,x,y+v*(h-.09),.05,0x31363a);
  }
}
function tower(k,T,o) {
  const {ring,floors,shared={}}=o, levels=ring.map(p=>T.at(...p)), y=Math.max(...levels)+.15, low=Math.min(...levels)-1, H=PODIUM+(floors-2)*FLOOR;
  const body=inset(ring,DEEP+.15,shared), n=ring.length, s=turning(ring);
  k.at(...ring[0],0,y).poly([ring],y+PODIUM-.1-low,low,white,0,grey,0);
  k.at(...ring[0],0,y).poly([body],H-PODIUM+.6,y+PODIUM-.2,white,0,grey,0);
  k.edges(ring,(x,z,l,a,i)=>{ if(i in shared) return; k.at(x,z,a,y); shops(k,l); k.box(l+.5,1.55,.5,0,PODIUM-1.35,.05,brown); });
  const bend=i=>{ const a=body[(i+n-1)%n], b=body[i], c=body[(i+1)%n]; return ((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))*s>0; };
  k.edges(body,(x,z,l,a,i)=>{
    k.at(x,z,a,y);
    if(i in shared) { // The taller neighbour shows a brown wall above the lower roof.
      const under=PODIUM+(shared[i]-2)*FLOOR; if(H>under+.5) k.box(l,H-under+1.2,.16,0,under,.06,brown); return;
    }
    k.box(l+.2,1.05,.24,0,H-.1,-.05,i%2 ? solid : brown);
    if(l<5) { for(let f=0;f<floors-2;f++) pane(k,.75,1.75,0,PODIUM+f*FLOOR+.75,.03); return; }
    // Seen from outside, the left end of a wall is its start or its end depending on how the outline turns.
    const p=body[i], u=(p[0]-x)*Math.cos(a)-(p[1]-z)*Math.sin(a), first=bend(i) && !(((i+n-1)%n) in shared), last=bend((i+1)%n) && !(((i+1)%n) in shared);
    facade(k,o,l,u<0 ? first : last,u<0 ? last : first);
  });
  // Stair heads and ventilation boxes along the middle of the roof.
  const long=ring.map((p,i)=>[Math.hypot(ring[(i+1)%n][0]-p[0],ring[(i+1)%n][1]-p[1]),i]).filter(([,i])=>!(i in shared)).sort((p,q)=>q[0]-p[0]).slice(0,ring.length>4 ? 2 : 1);
  for(const [l,i] of long) {
    const p=ring[i], q=ring[(i+1)%n], v=[(q[0]-p[0])/l,(q[1]-p[1])/l], m=[-v[1]*s,v[0]*s], a=Math.atan2(-v[1],v[0]), on=(u,w)=>[p[0]+v[0]*u+m[0]*w,p[1]+v[1]*u+m[1]*w];
    for(const t of l>40 ? [.27,.72] : [.45]) k.at(...on(l*t,8.6),a,y+H).box(5.4,3.3,4.4,0,.4,0,solid).box(5.7,.2,4.7,0,3.7,0,grey);
    for(let j=1;j<l/5;j++) if(j%4) k.at(...on(j*5,j%2 ? 6 : 12),a,y+H).box(2,.7,.8,0,.4,0,0xb9bbbb).box(2.2,.12,1,0,1.1,0,0x8f9396);
  }
}

// ---- Courtyards ----
// A four-cornered patch laid over the ground in small pieces.
export function patch(k,T,c,up,colour) {
  const L=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(Math.max(L(c[0],c[1]),L(c[3],c[2]))/2.5)), m=Math.max(1,Math.ceil(Math.max(L(c[1],c[2]),L(c[0],c[3]))/2.5));
  const rows=[]; for(let j=0;j<=m;j++) { const a=mix(c[0],c[3],j/m), b=mix(c[1],c[2],j/m); rows.push(Array.from({length:n+1},(_,i)=>{ const p=mix(a,b,i/n); return [p[0],T.at(...p)+up,p[1]]; })); }
  k.at(0,0,0,0).quads(rows,colour,0);
}
export const strip=(a,b,w)=>{ const l=Math.hypot(b[0]-a[0],b[1]-a[1]), u=-(b[1]-a[1])/l*w/2, v=(b[0]-a[0])/l*w/2; return [[a[0]-u,a[1]-v],[b[0]-u,b[1]-v],[b[0]+u,b[1]+v],[a[0]+u,a[1]+v]]; };
export function bench(k,T,p,a) { k.at(...p,a,T.at(...p)+.4).box(1.7,.09,.45,0,.42,0,0xb5803f).box(1.7,.4,.07,0,.55,-.22,0xb5803f); for(const u of [-.7,.7]) k.box(.08,.42,.42,u,0,0,0x2c2f31); }
export function lamp(k,T,p) { k.at(...p,0,T.at(...p)+.2).cyl(.05,.08,5.6,0,0,0,0x3a3d40,6).box(.9,.08,.2,.35,5.6,0,0x3a3d40).box(.5,.05,.16,.5,5.55,0,0xfff2d0,9); }
function courtyards(k,T) {
  const lay=(list,up,c)=>patch(k,T,plan(...list),up,c), yaw=along(1,0);
  // Paving first, then lawns, bays and play areas over it.
  lay([[400,292],[494,292],[494,434],[318,434]],.37,stone); lay([[432,176],[540,176],[540,232],[400,232]],.37,stone); lay([[698,306],[790,306],[790,490],[698,490]],.37,stone); lay([[684,486],[790,486],[790,494],[684,494]],.36,stone);
  for(const b of bays) lay(b,.41,brick);
  for(const b of bays) { // Yellow lines between the bays
    const [a,c,d,e]=plan(...b), flip=Math.hypot(c[0]-a[0],c[1]-a[1])<Math.hypot(d[0]-c[0],d[1]-c[1]), q=flip ? [c,d,e,a] : [a,c,d,e], L=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]), n=Math.floor(L/2.75);
    for(let i=0;i<=n;i++) patch(k,T,strip(mix(q[0],q[1],i/n),mix(q[3],q[2],i/n),.12),.44,0xd8b23c);
  }
  for(const l of [ [[392,300],[412,300],[405,345],[364,345]],[[330,412],[362,412],[352,432],[318,432]],[[368,405],[404,405],[412,430],[360,430]], [[541,268],[551,268],[551,456],[541,456]],
    [[702,310],[784,310],[784,364],[702,364]],[[702,374],[784,374],[784,418],[702,418]],[[702,428],[712,428],[712,486],[702,486]], [[404,178],[430,178],[424,228],[396,228]],
    [[134,471],[190,462],[232,474],[134,476]],[[348,482],[370,482],[370,560],[348,560]] ]) lay(l,.43,grass);
  const flat=(ring,up,c)=>{ const y=Math.max(...ring.map(p=>T.at(...p)))+up; k.at(...ring[0],0,y).poly([ring],.7,y-.7,c,0,c,0); return y; };
  { // Football pitch with a mesh fence.
    const c=plan([426,313],[480,313],[480,417],[426,417]), y=flat(c,.45,0x5d9460), W=Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1]), L=Math.hypot(c[2][0]-c[1][0],c[2][1]-c[1][1]);
    k.at(...mix(c[0],c[2],.5),yaw,y+.06); const line=(w,d,x,z)=>k.box(w,.03,d,x,0,z,0xf0f2ec);
    for(const e of [-1,1]) { line(W-1,.12,0,e*(L/2-.6)); line(.12,L-1.2,e*(W/2-.55),0); line(6,.12,0,e*(L/2-3.6)); for(const u of [-3,3]) line(.12,3,u,e*(L/2-2.1)); for(const u of [-1.5,1.5]) k.cyl(.05,.05,2,u,0,e*(L/2-.5),0xf0f0ee,6); k.box(3.1,.1,.1,0,2,e*(L/2-.5),0xf0f0ee); }
    line(W-1,.12,0,0); for(let i=0;i<20;i++) k.sub(Math.sin(i*PI/10)*2.2,0,Math.cos(i*PI/10)*2.2,i*PI/10,q=>q.box(.72,.03,.12,0,0,0,0xf0f2ec));
    for(const e of [-1,1]) { for(let i=0;i<=8;i++) k.box(.08,3.6,.08,e*W/2,0,(i/8-.5)*L,0x3a4a44); for(let i=0;i<=4;i++) k.box(.08,3.6,.08,(i/4-.5)*W,0,e*L/2,0x3a4a44); for(const h of [1.1,2.3,3.5]) k.box(W,.04,.04,0,h,e*L/2,0x3a4a44).box(.04,.04,L,e*W/2,h,0,0x3a4a44); }
  }
  { // Round playground
    const o=P(388,375), r=6.3, y=flat(Array.from({length:28},(_,i)=>[o[0]+Math.cos(i*PI/14)*r,o[1]+Math.sin(i*PI/14)*r]),.4,0x2f7050); k.at(...o,yaw,y);
    playSet(k); for(const [x,z] of [[-3.6,2.4],[-3.6,-2.2]]) k.sub(x,0,z,.5,swing);
  }
  { // Second playground, in the court of buildings 9 and 10
    const c=plan([716,434],[784,434],[784,484],[716,484]), y=flat(c,.4,0x2b6a4c); k.at(...mix(c[0],c[2],.5),yaw+.4,y); playSet(k); k.sub(-5,0,1,.2,swing);
  }
  for(const [x,y,a] of [[420,335,PI/2],[420,395,PI/2],[486,330,-PI/2],[486,372,-PI/2],[486,408,-PI/2],[362,352,.8],[410,412,2.6],[452,200,0],[500,200,PI],[475,215,0],[720,369,0],[760,369,PI],[720,423,0],[760,423,PI]]) bench(k,T,P(x,y),yaw+a);
  for(const [x,y] of [[400,296],[418,364],[490,296],[490,425],[330,425],[440,180],[530,226],[546,300],[546,400],[700,308],[700,369],[700,423],[788,369],[788,480],[375,470],[300,300]]) lamp(k,T,P(x,y));
  // Entrance steps with canopies on the courtyard side.
  for(const [x,y,a] of [[551,300,-PI/2],[551,420,-PI/2],[452,488,PI],[590,488,PI],[230,488,PI],[790,360,-PI/2],[790,455,-PI/2]]) { const p=P(x,y); k.at(...p,yaw+a,T.at(...p)).box(3.4,.18,2,0,3.1,-.4,brown); for(const u of [-1.5,1.5]) k.box(.12,3.1,.12,u,0,.4,0x3a3d40); }
}
export function playSet(k) {
  const y=0xe0b63a, w=0xe9e9e4;
  for(const [x,z] of [[0,0],[2.6,.4]]) { for(const u of [-.6,.6]) for(const v of [-.6,.6]) k.box(.1,2.8,.1,x+u,0,z+v,y); k.box(1.4,.1,1.4,x,1.25,z,0xb5803f).box(1.6,.12,1.6,x,2.8,z,0x4c8f5a).box(1.3,.6,.06,x,1.35,z-.65,w); }
  k.box(1.3,.08,.8,1.3,1.25,.2,0xb5803f); k.beam([0,1.3,.7],[0,.1,2.9],.22,y,4).beam([2.6,1.3,1.1],[2.6,.1,3.2],.22,w,4);
}
export function swing(k) { for(const u of [-1.5,1.5]) k.beam([u,0,-.8],[u,2.3,0],.05,0x4d6a8a,5).beam([u,0,.8],[u,2.3,0],.05,0x4d6a8a,5); k.beam([-1.5,2.3,0],[1.5,2.3,0],.05,0x4d6a8a,5); for(const u of [-.7,.7]) k.box(.03,1.7,.03,u-.2,.6,0,0x444444).box(.03,1.7,.03,u+.2,.6,0,0x444444).box(.5,.05,.25,u,.55,0,0xb5803f); }

export function buildMirtskhulava(k,T) {
  for(const o of towers) tower(k,T,o);
  courtyards(k,T);
  { // Sales sign and gym on the shop floors, as photographed in 2024.
    const [a,b]=[b4[0],b4[1]], r=Math.atan2(-(b[1]-a[1]),b[0]-a[0]), y=Math.max(...b4.map(p=>T.at(...p)))+.15;
    k.at(...mix(a,b,.36),r,y); sign(k,'m2-mirtskhulava',(c,w,h)=>{ c.fillStyle='#ef7d22'; c.fillRect(0,0,w,h); c.fillStyle='#ffffff'; c.textAlign='center'; c.textBaseline='middle'; c.font=`700 ${h*.5}px Arial`; c.fillText('m²',w*.2,h*.5); c.font=`400 ${h*.27}px Arial`; c.fillText('მირცხულავაზე',w*.63,h*.52); },0,4.2,.16,5,1.9);
    k.at(...mix(a,b,.13),r,y); write(k,'GYM','#e8b62c','',0,4.8,.16,2.6,1);
  }
  { // Warehouse
    const y=Math.max(...shed.map(p=>T.at(...p))), low=Math.min(...shed.map(p=>T.at(...p)))-.8; k.at(...shed[0],0,y).poly([shed],y+6.2-low,low,0xa7a59d,0,0x6d757b,2).band(shed,y+5.9,.35,.2,0x59626a);
    k.edges(shed,(x,z,l,a)=>{ k.at(x,z,a,y); const n=Math.floor(l/6); for(let i=0;i<n;i++) pane(k,3.4,1.1,(i+.5-n/2)*l/n,4,.03); if(l<20) k.box(4.2,4,.1,0,0,.03,0x66707a,2); });
  }
  // Stacks of building materials in the storage yard, in white, blue and yellow wrapping.
  const [p,q]=[[-3764.5,-1777],[-3756.5,-1741]], a=Math.atan2(-(q[1]-p[1]),q[0]-p[0]);
  for(let i=0;i<13;i++) for(const o of [-3.4,.6]) { if((i*5+(o>0?2:0))%7===3) continue; const c=mix(p,q,i/12), g=[c[0]+o,c[1]+o*.2]; k.at(...g,a,T.at(...g)+.2).box(1.5,.8+((i*7)%4)*.35,2.3,0,0,0,[0xdfe3e4,0x5f8fb8,0xdfe3e4,0xc9a14a][(i+(o>0?1:0))%4]); }
}
