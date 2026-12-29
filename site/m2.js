// The other residential complexes of m² (m2 Real Estate) in Tbilisi. Outlines are mapped (OpenStreetMap
// contributors, ODbL); fronts, storeys and courtyards follow the developer's photographs and site plans and
// satellite pictures. Heights come from counted storeys and are approximate. m² at Mirtskhulava has its own file.
import {rings,shells} from './data/m2.js';
import {sign} from './venues.js';
import {mix,turning,pane,patch,strip,bench,lamp,playSet,swing} from './mirtskhulava.js';

// Daylight in the viewer deepens strong colours, so they start paler than in the photographs.
export const soft=(c,by=.38)=>{ const q=[c>>16,c>>8&255,c&255], g=q[0]*.3+q[1]*.59+q[2]*.11; return q.reduce((s,v)=>s*256+Math.round(Math.min(246,(v+(g-v)*by)*.93+16)),0); };
const PI=Math.PI, FLOOR=3.05, DEEP=1.05;
const white=0xeceae4, cream=0xddd3bd, beige=0xcbbfa6, pale=0xbdbcb7, grey=0x85878a, slate=0x55595e, dark=0x2b3238, black=0x25282b, red=soft(0xb8573a), rust=soft(0xb4583c), terracotta=soft(0xb0644a), tan=soft(0xb98d5c), wood=0x9a6b43, coral=soft(0xb9535a), rail=0x4a5054, clear=0x9fb3b5, glazing=0x36454e, kerb=0x9a978f, steel=0xb8bdbf;

// ---- Fronts ----
// A front is a row of columns about 3.3 m wide, written as letters and mirrored about the middle:
// w window, W wide window, n narrow window, . plain wall, b small balcony, m balcony with a solid front,
// B balcony over the full column, v dark glazed strip, s open staircase, f glass behind shifting white slats,
// g glass wall. A digit before a letter puts the column on a coloured panel (tints[digit]).
const read=text=>[...text.matchAll(/(\d?)([a-zA-Z.])/g)].map(m=>({tint:m[1],kind:m[2]}));
const cached=new Map(), columns=text=>{ if(!cached.has(text)) cached.set(text,read(text)); return cached.get(text); };

function front(k,o,l,text,fine) {
  const list=columns(text), wide=o.bay??3.3, n=Math.max(1,Math.round((l-.5)/wide)), step=(l-.5)/n, F=o.storey??FLOOR, from=o.y1, floors=o.levels, H=floors*F;
  const at=i=>list[Math.min(i,n-1-i)%list.length], x=i=>(i+.5-n/2)*step;
  for(let i=0;i<n;i++) {
    const {tint,kind}=at(i), u=x(i);
    if(!fine) {
      if(tint) pane(k,step+.02,H,u,from,.05,o.tints[tint],o.kind??0);
      if(kind==='v') pane(k,Math.min(1.5,step*.6),H-.8,u,from+.3,.09,dark);
      else if(kind==='s') pane(k,step*.8,H-.4,u,from+.2,.09,0x3a3c3d,0);
      else if(kind==='f') pane(k,step,H-.3,u,from+.1,.07,0x3b4247);
      else if(kind!=='.') for(let f=0;f<floors;f++) {
        const y=from+f*F;
        if(kind==='w') pane(k,Math.min(1.45,step*.5),1.6,u,y+.85,.09);
        else if(kind==='W') pane(k,Math.min(2.2,step*.72),1.75,u,y+.75,.09);
        else if(kind==='n') pane(k,.75,1.75,u,y+.7,.09);
        else if(kind==='g') pane(k,step*.94,F-.55,u,y+.3,.09,glazing);
        else pane(k,kind==='B' ? step*.86 : Math.min(1.75,step*.6),2.3,u,y+.15,.09);
      }
      continue;
    }
    if(kind==='s') for(let f=0;f<floors;f++) { const y=from+f*F+.2, a=step*.4, e=f%2 ? 1 : -1; k.quads([[[u-a*e,y+.5,.2],[u+a*e,y+F-.35,.2]],[[u-a*e,y,.2],[u+a*e,y+F-.85,.2]]],o.stair ?? white,0); k.box(step*.84,.22,.3,u,y-.2,.1,o.stair ?? white); }
    if(kind==='f') for(let y=0,b=0;y<floors;b++) { const h=Math.min(floors-y,3+(b+(o.shift??0))%2), s=(b%2 ? .22 : -.22)*step; for(const e of [-.25,.25]) k.box(step*.17,h*F-.12,.38,u+e*step+s*.5,from+y*F,.2,o.slat ?? white); y+=h; }
  }
  if(!fine) return;
  // Neighbouring balconies join into one slab.
  for(let i=0;i<n;) {
    const {kind}=at(i); let j=i+1; if(!'bBm'.includes(kind)) { i=j; continue; }
    if(kind==='B') while(j<n && at(j).kind==='B') j++;
    const w=kind==='B' ? (j-i)*step-.12 : Math.min(2.9,step*.82), u=(x(i)+x(j-1))/2, D=kind==='B' ? DEEP+.15 : DEEP;
    for(let f=0;f<floors;f++) {
      const y=from+f*F;
      if(kind==='m' || o.solid) k.box(w,1.02,D,u,y-.12,D/2,o.balcony ?? white);
      else k.box(w,.17,D,u,y-.1,D/2,o.balcony ?? white).box(w,.95,.05,u,y+.07,D-.04,o.rail ?? rail);
    }
    i=j;
  }
  // White piers and beams in front of the balconies.
  if(o.maze) for(let y=0,b=0;y<floors;b++) {
    const h=Math.min(floors-y,2+(b*7+(o.shift??0))%3); k.box(l,.42,DEEP+.45,0,from+y*F-.3,(DEEP+.45)/2,o.maze);
    for(let i=b%2;i<=n;i+=2) k.box(.42,h*F,DEEP+.45,Math.max(.21-l/2,Math.min(l/2-.21,(i-n/2)*step)),from+y*F-.1,(DEEP+.45)/2,o.maze); y+=h;
  }
  if(o.grid) {
    const low=o.lower ?? 0; // the red-brown part climbs in steps towards one corner
    for(let f=0;f<=floors;f++) { const cut=f<low ? l*(1-f/low)*.8 : 0; if(cut) k.box(cut,.75,DEEP+.2,cut/2-l/2,from+f*F-.6,(DEEP+.2)/2,rust); if(l-cut>.5) k.box(l-cut,.75,DEEP+.2,cut/2,from+f*F-.6,(DEEP+.2)/2,o.grid); }
    for(let i=0;i<=n;i++) { const u=Math.max(.25-l/2,Math.min(l/2-.25,(i-n/2)*step)), t=(i/n)*l, h=low && t<l*.8 ? Math.ceil(low*(1-t/l/.8))*F : 0; if(h) k.box(.5,h,DEEP+.2,u,from-.3,(DEEP+.2)/2,rust); k.box(.5,H-h,DEEP+.2,u,from+h-.3,(DEEP+.2)/2,o.grid); }
  }
}

// ---- One building ----
// ring, floors; base: height of the ground part, bc its colour, shop: glass fronts in it; wall, tints, long, short:
// fronts for long and short walls; faces: fronts by wall; open: the packed building stays below `base`.
export function settle(T,o) {
  if(o.y0!==undefined) return o;
  const g=o.ring.map(p=>T.at(...p)); o.low=Math.min(...g)-1.2; o.y0=(o.floor!==undefined ? T.at(...o.floor) : Math.max(...g))+.15+(o.up??0);
  const storey=o.storey ?? FLOOR; o.base??=4.1; o.y1=o.from!==undefined ? o.base+(o.from-1)*storey : o.base; o.levels=o.floors-1-(o.from!==undefined ? o.from-1 : 0); o.H=o.y1+o.levels*storey; return o;
}
const face=(o,l,i)=>o.faces?.[i] ?? (l>(o.cut??17) ? o.long : l>4.4 ? o.short ?? o.long : '.');
export function body(k,T,o) {
  settle(T,o); const {ring,y0,y1,H}=o, S=o.kind ?? 0, skip=i=>o.shared?.[i]!==undefined;
  if(o.from===undefined && !o.open) k.at(...ring[0],0,y0).poly([ring],y0+y1-.02-o.low,o.low,o.bc ?? o.wall,o.bk ?? 0,grey,0);
  k.at(...ring[0],0,y0).poly([ring],H-y1+.9,y0+y1-(o.open ? .3 : 0),o.wall,S,o.roof ?? 0x97989a,0);
  k.edges(ring,(x,z,l,a,i)=>{
    if(skip(i)) return; k.at(x,z,a,y0);
    if(o.shop && l>4) { const n=Math.max(1,Math.round(l/5)), s=l/n; for(let j=0;j<n;j++) pane(k,s*.84,y1-1.3,(j+.5-n/2)*s,.35,.06,glazing); }
    else if(!o.open && o.from===undefined && l>4) { const n=Math.max(1,Math.round(l/4.6)), s=l/n; for(let j=0;j<n;j++) if(j%4!==2) pane(k,1.5,1.7,(j+.5-n/2)*s,y1-3.05,.06); }
    front(k,o,l,face(o,l,i),false);
  });
}
export function trimmings(k,T,o) {
  settle(T,o); const {ring,y0,y1,H}=o, n=ring.length, s=turning(ring);
  k.edges(ring,(x,z,l,a,i)=>{
    if(o.shared?.[i]!==undefined) return; k.at(x,z,a,y0); front(k,o,l,face(o,l,i),true);
    if(!o.plain) k.box(l+.1,.45,.3,0,H+.62,0,o.trim ?? o.wall);
    if(o.shop && o.canopy && l>8) k.box(l,.35,1.2,0,y1-.55,.6,o.canopy);
    if(o.frame && l>24) { // Tall white frame round the middle balconies.
      const w=l*.56, h=H-y1-1.6; k.box(w,1,DEEP+.35,0,y1+h-.6,(DEEP+.35)/2,o.frame); for(const e of [-1,1]) k.box(1,h,DEEP+.35,e*(w/2-.5),y1,(DEEP+.35)/2,o.frame);
    }
  });
  // Steel frames, stair heads and ventilation boxes on the roof.
  const long=ring.map((p,i)=>[Math.hypot(ring[(i+1)%n][0]-p[0],ring[(i+1)%n][1]-p[1]),i]).filter(([,i])=>o.shared?.[i]===undefined).sort((p,q)=>q[0]-p[0]).slice(0,n>5 ? 2 : 1);
  for(const [l,i] of long) {
    const p=ring[i], q=ring[(i+1)%n], v=[(q[0]-p[0])/l,(q[1]-p[1])/l], m=[-v[1]*s,v[0]*s], a=Math.atan2(-v[1],v[0]), on=(u,w)=>[p[0]+v[0]*u+m[0]*w,p[1]+v[1]*u+m[1]*w], y=y0+H+.9;
    for(const t of l>40 ? [.27,.72] : [.5]) k.at(...on(l*t,6.6),a,y).box(5.2,2.9,4.2,0,0,0,o.trim ?? o.wall).box(5.5,.2,4.5,0,2.9,0,grey);
    for(let j=1;j<l/6;j++) if(j%4) k.at(...on(j*6,j%2 ? 4 : 8.5),a,y).box(1.8,.8,.9,0,0,0,0xb9bbbb);
    if(o.steel) { const w=l-3, c=Math.max(3,Math.round(w/4.5)); k.at(...on(l/2,1.6),a,y); for(const d of [0,4]) { k.box(w,.16,.16,0,3,d*(turningSide(a,m)),steel); for(let j=0;j<=c;j++) k.box(.12,3,.12,(j/c-.5)*w,0,d*turningSide(a,m),steel); } for(let j=0;j<=c;j++) k.box(.1,.12,4,(j/c-.5)*w,3,2*turningSide(a,m),steel); }
  }
}
// Whether the local z axis of a model turned by `a` points along m.
const turningSide=(a,m)=>Math.sign(Math.sin(a)*m[0]+Math.cos(a)*m[1]) || 1;

// ---- Rings that are not mapped ----
export const quad=(c,w,l,a)=>[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]].map(([x,z])=>[c[0]+x*Math.cos(a)+z*Math.sin(a),c[1]-x*Math.sin(a)+z*Math.cos(a)]);
const cutX=(ring,x,left)=>{ const out=[]; ring.forEach((p,i)=>{ const q=ring[(i+1)%ring.length], a=left ? p[0]<=x : p[0]>=x, b=left ? q[0]<=x : q[0]>=x; if(a) out.push(p); if(a!==b) out.push(mix(p,q,(x-p[0])/(q[0]-p[0]))); }); return out; };
const sharedAt=(ring,...xs)=>Object.fromEntries(ring.flatMap((p,i)=>{ const q=ring[(i+1)%ring.length]; return xs.some(x=>Math.abs(p[0]-x)<.02 && Math.abs(q[0]-x)<.02) ? [[i,1]] : []; }));
// Tower on the corner of the L-shaped building at 25 Kazbegi Avenue.
const kazTower=(()=>{ const o=[-5354.6,520.6], u=[.988,-.152], v=[-.155,-.988]; return [[0,0],[22,0],[22,24],[-.4,24]].map(([a,b])=>[o[0]+u[0]*a+v[0]*b,o[1]+u[1]*a+v[1]*b]); })();
const nutWest=cutX(rings.nut,-7521,true), nutMid=cutX(cutX(rings.nut,-7521,false),-7486.5,true), nutEast=cutX(rings.nut,-7486.5,false);
// 23 Marshal Gelovani: plan pixels of the developer's site plan, turned and scaled onto the satellite picture.
const H1=(x,y)=>{ const u=(x-565)*.271, v=(y-290)*.271, c=.6101, s=.7923; return [-4061+u*c-v*s,-2083+u*s+v*c]; };
const oval=(c,w,l,a,n=44)=>Array.from({length:n},(_,i)=>{ const t=i/n*2*PI, f=v=>Math.sign(v)*Math.abs(v)**.62, x=f(Math.cos(t))*w/2, z=f(Math.sin(t))*l/2; return [c[0]+x*Math.cos(a)+z*Math.sin(a),c[1]-x*Math.sin(a)+z*Math.cos(a)]; });
const highlights=[{ring:oval(H1(565,292),43,31,-.914-.12),floors:36,gap:21},{ring:oval(H1(722,528),42,31,-.914-.2),floors:26}];
const highPodium=[[432,205],[482,184],[545,232],[610,250],[648,300],[640,335],[668,400],[705,465],[772,480],[800,530],[812,570],[752,602],[690,575],[640,520],[625,455],[628,405],[590,358],[530,345],[486,300]].map(p=>H1(...p));
// 25 Gobronidze Street: plan pixels, fitted to the lane between the plots and the streets around them. Block I
// stands ten metres further from the avenue than on the plan, because a service street still ends there today.
const G=(x,y)=>{ const c=.22191, s=.18358, u=x-672, v=y-112; return [287+u*c-v*s,-6075+u*s+v*c]; };
const plan=list=>list.map(p=>G(...p));
const gobI=plan([[314,183],[602,183],[602,251],[385,251],[385,317],[314,317]]), gobII=plan([[765,157],[888,157],[888,374],[815,374],[815,230],[765,230]]), gobIII=plan([[812,374],[888,374],[888,587],[812,587]]);
const gobBase=[plan([[282,181],[604,181],[604,275],[388,275],[388,319],[282,319]]),plan([[725,155],[890,155],[890,588],[778,588],[778,250],[725,250]])];

// ---- Complexes ----
const chkGrey={wall:0xb9b8b3,tints:{1:0xb49a78,2:coral,3:0x4b4e52,4:white},balcony:white,rail:0xc9cdcc,bc:0x8f908e};
const chk=(ring,more)=>({ring,floors:11,long:'w1bw4b3bww1b',short:'w3w',...chkGrey,...more});
const m3=(ring,more)=>({ring,floors:11,wall:white,tints:{1:0x7d4a3c,2:slate,3:soft(0xc7a25c),4:pale},rail:clear,shop:1,base:4.4,bc:slate,long:'w1BBw2BBw',short:'wWw',...more});
const mta=(ring,k)=>({ring,floors:4,base:3.4,storey:3.2,wall:[white,0x3c3f44,0xa3937c][k],bc:[white,0x3c3f44,0xa3937c][k],tints:{1:wood},long:'1BB4BB'.replace(/4/g,''),short:'w1Bw',balcony:white,rail:clear,villa:k,cut:30,plain:1});
const hippo={wall:white,tints:{1:red},long:'1w1bbb1bsbb1b1bb',short:'.n.',balcony:white,rail:0x2f3437,steel:1,bc:0xd6d2c8,stair:0xd9d6ce,base:4.2};
export const complexes=[
  {id:'chub', x:-1945, z:1140, place:['m² at Chubinashvili','m² ჩუბინაშვილზე|m2 Chubinashvili m2 ჩუბინაშვილზე m2 chubinashvilze ჩუბინაშვილის 68',120,'Residential building of 2012 round a yard at 68 Giorgi Chubinashvili Street. Which of the blocks belong to it is uncertain.',24,2.2],
    towers:[{ring:rings.chub,open:1,floors:9,base:3,wall:white,tints:{1:0xc9bfa8},long:'bww',short:'b',faces:{14:'1w1b'},balcony:0x55585a,rail:0x33373a,street:1}],
    pitches:[{ring:[[-1986,1151.5],[-1981,1149.1],[-1975.8,1160],[-1980.8,1162.4]],c:0x4f8a55,basket:1}], plays:[[-1969.6,1163.2,3.4,0x6e6a66]], lamps:[[-1973,1149.5]], trees:[[-1945,1162,-1944,1169,2,.7]]},
  {id:'chav', x:-4690, z:2230, place:['m² at Chavchavadze','m² ჭავჭავაძეზე|m2 Chavchavadze m2 ჭავჭავაძეზე m2 chavchavadzeze ჭავჭავაძის 50',120,'Residential building of 2018 with shifted stone frames over dark glass, 50 Chavchavadze Avenue, Vake.',30,.1],
    custom:'chav', walls:[rings.chav], plays:[[-4704,2270,4.2,0x6b3f3a]], benches:[[-4709,2264,1.6],[-4698,2276,-1.4]], lamps:[[-4698,2259]], trees:[[-4707,2280,-4693,2283,4,.95],[-4694,2263,-4692.5,2270,2,.9]]},
  {id:'hip', x:-5835, z:845, place:['m² Hippodrome','m² იპოდრომთან|m2 Hippodrome m2 იპოდრომთან m2 ipodromtan გივი კარტოზიას 8',230,'Residential complex of 2014 with orange and white fronts and a green yard, 8 Givi Kartozia Street, Saburtalo.',46,.3],
    towers:[
      {ring:rings.h104,open:1,floors:13,...hippo,base:5.1},{ring:rings.h128,open:1,floors:13,...hippo,base:5.1,short:'1b'},{ring:rings.h129,floors:14,...hippo,short:'1b.'},{ring:rings.h131,floors:14,...hippo,short:'1b.'},
      {ring:rings.h170,floors:15,...hippo,base:4.9,long:'bbsbbb1bb'},{ring:rings.h281,floors:12,...hippo,base:4.9},{ring:rings.h295,floors:13,...hippo},{ring:rings.h298,floors:10,...hippo,shared:{}},{ring:rings.h299,floors:10,...hippo,base:4.9},{ring:rings.h300,floors:11,...hippo,steel:0}],
    pitches:[{ring:[[-5827.8,818.5],[-5841.5,820.5],[-5838.5,842.3],[-5824.6,840.2]],c:soft(0xb0543f),basket:1}],
    plays:[[-5813.5,830,4.6,0x4f8a4a]], benches:[[-5820,836,1.2],[-5807.5,826,-1.4]], lamps:[[-5822,823],[-5806.5,836]], cars:[[-5899,857.6,-5853,850.4]],
    trees:[[-5898,850,-5856,844.6,7,.45],[-5811,822.5,-5808,837.5,3,.6]]},
  {id:'hip2', x:-5852, z:752, place:['m² at Hippodrome 2','m² იპოდრომთან 2|m2 Hippodrome 2 m2 იპოდრომთან 2 m2 ipodromtan 2 გივი კარტოზიას 10',230,'Residential complex of 2019 with 801 flats, a kindergarten and a football pitch, 10 Givi Kartozia Street, Saburtalo.',70,1.1],
    towers:[{ring:rings.e174,floors:22,wall:beige,tints:{1:grey},long:'bb1bbs1bb',short:'n.n',balcony:cream,rail:0x5b5f61,stair:cream,base:4.4,shop:1},{ring:rings.e178,floors:24,wall:beige,tints:{1:0x77777d},long:'1bb1bwbbsb',short:'.n.',balcony:cream,rail:0xcfc8b6,stair:cream},
      {ring:rings.e162,open:1,floors:18,base:5.3,wall:beige,tints:{1:0x8d8a86},long:'B',short:'.',balcony:cream,rail:clear,brace:1}],
    custom:'kinder', walls:[rings.e135],
    pitches:[{ring:[[-5837.1,728.8],[-5815.5,725.8],[-5814,736.5],[-5835.6,739.5]],c:soft(0x3f8a52)}], plays:[[-5831.2,757,2.4,0x7a3f3c]], benches:[[-5832.5,749,1.5]], lamps:[[-5833.3,744],[-5831,762.6]],
    cars:[[-5891.3,738,-5881.9,802],[-5880.8,736,-5874,784]], trees:[[-5830.5,764.5,-5830,770,2,.5]]},
  {id:'kaz', x:-5337, z:478, place:['m² at Kazbegi','m² ყაზბეგზე|m2 Kazbegi m2 ყაზბეგზე m2 kazbegze ყაზბეგის 25',150,'Residential building of 2016 with a corner tower and white vertical slats, 25 Alexander Kazbegi Avenue, Saburtalo.',62,-.4],
    towers:[{ring:rings.kaz,open:1,floors:14,base:5.8,wall:0x6d6058,long:'fffB',short:'f',balcony:0x7a6c62,rail:0x33373a,steel:1,cut:12},{ring:kazTower,from:14,floors:22,base:5.8,wall:0x6d6058,long:'f',short:'f',shift:1,steel:1}],
    trees:[[-5333,474,-5331,489,3,1],[-5324,489,-5317,491.5,2,.9]], benches:[[-5331,482,1.4]], lamps:[[-5327,484]]},
  {id:'kaz2', x:-4775, z:420, place:['m² at Kazbegi 2','m² ყაზბეგზე 2|m2 Kazbegi 2 m2 ყაზბეგზე 2 m2 kazbegze 2 ყაზბეგის 15',170,'Residential complex of 2019 with cream frames and terracotta panels, 15 Alexander Kazbegi Avenue, Saburtalo.',64,.2],
    towers:[{ring:rings.k740,floors:13},{ring:rings.k741,floors:22,shift:1},{ring:rings.k753,floors:22,shift:2}].map(o=>({wall:cream,tints:{1:terracotta},long:'1wBBBBBB',short:'n1w1w.',cut:20,balcony:0x6d716f,rail:0x6f8584,maze:cream,bc:cream,base:5.4,...o})).concat([{ring:rings.k742,floors:3,wall:cream,long:'W',short:'W',bc:cream,shop:1}]),
    plays:[[-4722,430.5,5,0x2f6d73,1]], benches:[[-4752,438,.3],[-4762,440,.3],[-4772,441,.3],[-4781,442,.3]], lamps:[[-4748,435],[-4767,438],[-4786,441]], lawns:[[[-4787,436.5],[-4737,429.8],[-4735.5,439.5],[-4785.5,446.5]]],
    trees:[[-4784,445,-4738,438.5,7,.9],[-4776,437.5,-4760,435.5,3,.45]]},
  {id:'chk', x:-2437, z:-1165, place:['m² at Chkondideli','m² ჭყონდიდელზე|m2 Chkondideli m2 ჭყონდიდელზე m2 chkondidelze ჭყონდიდელის 36',300,'Residential complex of twelve buildings, up to 25 storeys, round a football pitch, 36 Giorgi Chkondideli Street, Didube. Which of the neighbouring blocks belong to it is uncertain.',60,-.5],
    towers:[chk(rings.c69),chk(rings.c70,{long:'w2bw4b3bww2b'}),chk(rings.c72,{frame:white}),chk(rings.c84,{long:'w2bw4b3bww2b'}),chk(rings.c2527,{frame:white}),chk(rings.c149,{base:4.6,shop:1,long:'W3BBw1W',short:'1W'}),chk(rings.c2528,{base:4.6,shop:1,long:'W3BBw1W',short:'1W'}),
      chk(rings.c85,{floors:25,long:'1bw3bBBw3b1b'}),chk(rings.c87,{floors:10}),chk(rings.c89,{floors:25,long:'1bw3bBBw3b1b',base:4.6,shop:1})],
    pitches:[{ring:[[-2455.7,-1158.6],[-2441.2,-1166.3],[-2426.7,-1139],[-2441.2,-1131.3]],c:soft(0x4c8f58)}], plays:[[-2432.5,-1129.5,3.6,soft(0xa4483f)]], benches:[[-2438,-1127.5,.5]], lamps:[[-2455.4,-1155.4],[-2424.5,-1136],[-2439,-1129]],
    cars:[[-2434.6,-1163.2,-2422.5,-1140.5],[-2462.5,-1152.5,-2449.5,-1128]], trees:[[-2451,-1119.5,-2454,-1109,0,.6],[-2424,-1118.5,-2416,-1123,2,.6]]},
  {id:'m3', x:-4030, z:-2290, place:['m³ Saburtalo','m³ საბურთალო|m3 Saburtalo m3 საბურთალო m2 Saburtalo მ3 საბურთალო გელოვანის 23',430,'Residential quarter with its own park, 23 Marshal Gelovani Avenue. The block beside the park is still being built and is shown finished.',60,-.35],
    towers:[
      m3(rings.s101,{long:'W1B1B1BW4BBw2BB2B'}),m3(rings.s107,{open:1,base:5.2,shop:0,long:'w1B1Bw2B2BW'}),m3(rings.s108,{floors:10,long:'w2B2B1B1Bw4BB'}),m3(rings.s109,{open:1,base:4.2,shop:0,long:'w4BBw1B1Bw2B2B'}),
      m3(rings.s332,{floors:10,long:'W1B1BwBB'}),m3(rings.s333,{floors:12,wall:0xd9d6cd}),m3(rings.s423,{floors:10,wall:slate,tints:{1:0x7d4a3c,2:white},long:'BBw2BBW',balcony:pale}),
      m3(rings.s342,{floors:25,wall:white,tints:{2:0x3d4146},long:'w2v2Bv',short:'w2v',base:8.6}),m3(rings.s343,{floors:31,wall:0x3d4146,tints:{4:white},long:'4wv4.vB',short:'4wv',base:8.6,balcony:slate}),
      m3(rings.s447,{wall:cream,tints:{3:soft(0xb99a5e),2:slate},long:'3wm3wm2w',short:'2wb'}),m3(rings.s445,{long:'2BB4BBw',tints:{2:slate,4:pale},wall:slate})],
    pitches:[{c0:[-4011,-2543.5],w:14,l:25,a:1.92,c:soft(0x4c9a58)}],
    plays:[[-3988,-2546,6,0x8a5a45],[-4037,-2534.5,4.6,0x3f8d92]],
    lawns:[[[-4066,-2517],[-4014,-2519],[-3992,-2503.5],[-3974.5,-2503],[-3968,-2414],[-3990,-2406],[-4031,-2466]]],
    paths:[[[-4044,-2488],[-4000,-2478],2.4],[[-4000,-2478],[-3973,-2440],2.4],[[-4000,-2478],[-3984,-2503],2.4],[[-4012,-2447],[-3990,-2461],2.2]], pond:[-3990,-2434,8,5.5],
    benches:[[-4022,-2485.5,.2],[-4008,-2482.5,.2],[-3989,-2466,1],[-3981,-2549,-1.5],[-3995.5,-2550,1.5]], lamps:[[-4035,-2488],[-4015,-2484],[-3997,-2473],[-3981,-2447],[-3990,-2493],[-3996,-2531]],
    trees:[[-4050,-2511,-4020,-2512,5,1.1],[-4040,-2500,-4028,-2480,3,1.3],[-4030,-2458,-3998,-2414,7,1],[-3980,-2495,-3976,-2460,5,1.1],[-4010,-2505,-4002,-2490,3,1.3],[-4008,-2466,-4002,-2430,4,1.2],[-4023,-2560,-3999,-2568,4,.8]]},
  {id:'high', x:-4072, z:-2048, place:['m² Highlight','m² ჰაილაითი|m2 Highlight m2 ჰაილაითი გელოვანის 23',330,'Two rounded towers of 36 and 26 storeys at 23 Marshal Gelovani Avenue. Under construction, shown as designed.',90,-.7],
    custom:'high', walls:[highPodium,...highlights.map(h=>h.ring)], lawns:[[[-4047,-2116],[-4031,-2090],[-4040,-2050],[-4055,-2055],[-4041,-2084],[-4050,-2108]]], trees:[[-4030,-2088,-4040,-2052,5,1],[-4050,-2040,-4066,-1998,6,1]]},
  {id:'mta', x:-4120, z:4508, place:['m² at Mtatsminda Park','m² მთაწმინდის პარკთან|m2 Mtatsminda Park m2 მთაწმინდის პარკთან m2 mtatsmindis parktan ინოვაციების 20',210,'Six low residential buildings among pines at 20 Innovation Street, Okrokana. Partly under construction, shown as designed.',14,.2],
    towers:[mta(rings.p50,1),mta(rings.p55,0),mta(rings.p49,2),mta(rings.p54,1),mta(rings.p160,0),mta(rings.p187,2)].filter(o=>o.ring),
    plays:[[-4121,4484,4,0xc0a060]], benches:[[-4126.5,4482,1.3],[-4118,4491,3]], lamps:[[-4125,4489],[-4123,4470],[-4098,4504]], trees:[[-4190,4470,-4140,4467,0,1],[-4180,4517.5,-4134,4503.5,6,.9],[-4170,4567,-4126,4552,6,1.1],[-4100,4538,-4060,4525,5,1],[-4193,4425,-4146,4411.5,6,1],[-4122,4440,-4119,4452,2,.9],[-4117,4512,-4116,4520,2,1]]},
  {id:'nut', x:-7492, z:402, place:['m² at Nutsubidze','m² ნუცუბიძეზე|m2 Nutsubidze m2 ნუცუბიძეზე m2 nutsubidzeze ნუცუბიძის 82',150,'Residential building of 2015 in brick red and dark grey with an open stair behind louvres, 82 Shalva Nutsubidze Street.',50,.4],
    towers:[{ring:nutWest,open:1,floors:8,base:4.4,floor:[-7555.8,400.6],wall:soft(0xb8604a),long:'bwbb',short:'b',balcony:0x55585a,shared:sharedAt(nutWest,-7521)},{ring:nutMid,open:1,floors:13,base:4.4,floor:[-7555.8,400.6],wall:0x5c5d60,long:'BBwb',short:'b',balcony:0x44474a,shared:sharedAt(nutMid,-7486.5),cut:9},{ring:nutEast,open:1,floors:17,base:4.4,floor:[-7555.8,400.6],wall:soft(0xb8604a),long:'bwbbw',short:'B',balcony:0x55585a}],
    custom:'louvres', pitches:[{ring:[[-7479.3,417.6],[-7480.6,408.3],[-7461.4,405.7],[-7460.1,414.9]],c:soft(0x5a9d4c),basket:1}], trees:[[-7511,413,-7510.5,418,2,.6]]},
  {id:'nut2', x:-7145, z:250, place:['m² at Nutsubidze 2','m² ნუცუბიძეზე 2|m2 Nutsubidze 2 m2 ნუცუბიძეზე 2 m2 nutsubidzeze 2',250,'Residential complex of three blocks of 14 to 29 storeys in white and dark grey, between Nutsubidze and Chkhikvadze Streets.',80,.4],
    towers:[{ring:rings.n231,floors:29,wall:white,tints:{1:tan,2:0x46484c},long:'bw1bBb2bw',short:'2w'},{ring:rings.n200,floors:22,wall:white,tints:{1:tan,2:0x46484c},long:'2nbw1bwb',short:'2n'},
      {ring:rings.n184,floors:14,wall:white,tints:{2:0x46484c},long:'bwBBw',short:'bw',shop:1},{ring:rings.n150,floors:14,wall:white,tints:{2:0x46484c},long:'BwBw',short:'2n',shop:1},{ring:rings.n185,floors:14,wall:white,tints:{2:0x46484c},long:'BwBw',short:'2b',shop:1}].map(o=>({balcony:white,rail:0x3a3f42,trim:0x46484c,bc:pale,...o})),
    pitches:[{c0:[-7121,229],w:13,l:23,a:-.36,c:soft(0x4c9a58)},{c0:[-7181,277.5],w:8,l:14,a:1.71,c:soft(0xa4483f),basket:1}], plays:[[-7146,235,4.6,soft(0xa83f38)]], benches:[[-7139.5,236,-1.5],[-7147,242,3.1]], lamps:[[-7138,230],[-7106,234],[-7171,284]],
    cars:[[-7101,224,-7088,229]], trees:[[-7153,228,-7141,226,3,.8],[-7130,245,-7112,250,4,1],[-7150,248,-7140,250,2,.9]]},
  {id:'mel', x:-2983, z:2526, place:['m² at Melikishvili','m² მელიქიშვილზე|m2 Melikishvili m2 მელიქიშვილზე m2 melikishvilze მელიქიშვილის 10 Mercure Tbilisi Philharmonic',110,'A stone building of 1930 restored in 2020, with new storeys behind red and dark slats, 10 Petre Melikishvili Avenue. The Tbilisi Philharmonic by Mercure hotel is here.',32,.45],
    custom:'mel', walls:[rings.mel,rings.mel2], trees:[]},
  {id:'opt', x:4378, z:5593, place:['Optima Isani','ოპტიმა ისანი|Optima Isani m2 Isani m2 ისანი მოსკოვის გამზირი 14ა',140,'Two residential buildings of 2016 by m², 14a Moscow Avenue, Isani.',55,.9],
    towers:[{ring:rings.o574,floors:11,wall:0x9da3a8,tints:{1:soft(0xd9b48f)},long:'b1w1wb1w1w',short:'.b',balcony:0x8a9096,rail:0x4a5054,shop:1,bc:0x9da3a8,base:4.2},{ring:rings.o582,floors:20,wall:0x8b939b,tints:{1:0x9da3a8},long:'b1wbw',short:'wb',balcony:0x7d848b,rail:0x4a5054}],
    pitches:[{ring:[[4333.6,5566.5],[4343.5,5569.7],[4338.8,5584.3],[4328.9,5581.2]],c:0x8f4a40,play:1}], benches:[[4345,5577,-1.9],[4343,5583,-1.9]], lamps:[[4346,5571]], cars:[[4389,5609.5,4397,5613.7]], trees:[[4350,5571,4347,5586,3,.6],[4341,5598,4348,5606,0,.9]]},
  {id:'pal', x:-3851, z:2464, place:['m² Outline','m² აუტლაინი|m2 Outline m2 ფალიაშვილზე m2 paliashvili ფალიაშვილის 22',85,'Twelve-storey building with a slanted white concrete grid, 22 Zakaria Paliashvili Street, Vake. Under construction, shown as designed.',36,.5],
    custom:'outline', walls:[rings.pal], trees:[]},
  {id:'sky', x:-2331, z:4670, place:['Skyline Residence','სქაილაინ რეზიდენსი|Skyline Residence m2 სკაილაინ მაყაშვილის 3',130,'Residential building of 2018 by m² on the slope of Mtatsminda, with concrete frames and a red portal over the pool, 3 Makashvili Dead End.',12,3.3],
    custom:'sky', walls:[rings.sky], trees:[]},
  {id:'tam', x:-6303, z:900, place:['m² at Tamarashvili','m² თამარაშვილზე|m2 Tamarashvili m2 თამარაშვილზე m2 tamarashvilze თამარაშვილის 20',160,'Two orange-red residential buildings of 2016, 20 Mikheil Tamarashvili Street, Saburtalo.',52,1.2],
    towers:[rings.t100,rings.t296].map(ring=>({ring,floors:18,wall:soft(0xb9563a),tints:{1:soft(0xa84c33)},long:'bbw1Bbbw',short:'.',balcony:soft(0xb9563a),rail:0x8fa0a4,bc:soft(0xa84c33)})), plays:[[-6241,895,3.6,0x6b5a48]], benches:[[-6246,893,1.5]], trees:[]},
  {id:'gob', x:262, z:-6045, place:['m² at Gobronidze','m² გობრონიძეზე|m2 Gobronidze m2 გობრონიძეზე m2 gobronidzeze გობრონიძის 25ა მუხიანი',300,'Three residential blocks planned for 2029 at 25a Aleko Gobronidze Street, Mukhiani. Not built yet: shown as designed on ground that is mostly open today.',50,-.6],
    towers:[{ring:gobI,floors:16,lower:7},{ring:gobII,floors:21},{ring:gobIII,floors:12,shared:{0:1}}].map(o=>({wall:0x4a4a4c,long:'g',short:'g',grid:0xded8cd,up:1.2,base:5,bc:0x35363a,shop:1,rail:clear,trim:0xded8cd,cut:4,bay:3.9,...o})),
    custom:'gobase', extra:gobBase, pitches:[{ring:plan([[470,290],[563,290],[563,340],[470,340]]),c:soft(0x5a9d3c)},{ring:plan([[712,598],[772,598],[772,636],[712,636]]),c:soft(0x3a55a8),padel:1},{ring:plan([[782,598],[850,598],[850,636],[782,636]]),c:soft(0x3a55a8),padel:1}],
    plays:[[...G(598,315),4.6,soft(0xb0543f)]], lawns:[plan([[286,125],[440,125],[440,172],[286,172]]),plan([[626,152],[654,152],[654,248],[626,248]]),plan([[684,405],[745,405],[745,488],[684,488]])],
    benches:[[...G(580,345),.7]], lamps:[G(460,300),G(690,390),G(700,592),G(860,596)], cars:[[...G(700,270),...G(700,360)],[...G(740,270),...G(740,360)]],
    trees:[[...G(690,415),...G(738,480),5,.8],[...G(690,510),...G(690,580),4,.8],[...G(908,170),...G(908,580),14,.8],[...G(455,350),...G(640,352),6,.6],[...G(262,130),...G(262,330),7,.7]]}
];
export const within=(r,x,z)=>r.reduce((c,p,i)=>{ const q=r[(i+r.length-1)%r.length]; return (p[1]>z)!==(q[1]>z) && x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0] ? !c : c; },false);
export function link(list) {
for(const c of list) for(const o of c.towers ?? []) { // Walls against a taller neighbour are left out, those above a lower one stay plain.
  const s=turning(o.ring); o.faces={...o.faces}; o.shared={...o.shared};
  o.ring.forEach((p,i)=>{ const q=o.ring[(i+1)%o.ring.length], l=Math.hypot(q[0]-p[0],q[1]-p[1]), m=mix(p,q,.5), x=m[0]+(q[1]-p[1])/l*s*.7, z=m[1]-(q[0]-p[0])/l*s*.7;
    for(const t of c.towers) if(t!==o && t.from===undefined && o.from===undefined && within(t.ring,x,z)) { if(t.floors>=o.floors) o.shared[i]=1; else o.faces[i]??='.'; } });
}
for(const c of list) { c.towers??=[]; for(const l of c.pitches ?? []) l.ring??=quad(l.c0,l.w,l.l,l.a); }
return list;
}
link(complexes);

export const m2Shells=shells;
// What the rest of the city needs to know about a list of complexes.
export function lists(complexes) {
  const everything=f=>complexes.flatMap(f), pitched=everything(c=>(c.pitches ?? []).map(p=>p.ring));
  return {
    // Buildings with a passage keep their packed walls, so walkers are stopped there already.
    walls:everything(c=>[...c.towers.filter(o=>!o.open && o.from===undefined).map(o=>o.ring),...(c.walls ?? []),...(c.extra ?? [])]),
    yards:everything(c=>[...(c.lawns ?? []).map(r=>[8,r]),...(c.paving ?? []).map(r=>[9,r]),...(c.paths ?? []).map(([a,b,w])=>[9,strip(a,b,w)])]),
    // The mapped pitches that the models draw again with lines, goals and a fence.
    pitch:(x,z)=>pitched.some(r=>within(r,x,z)),
    clear:everything(c=>[...c.towers.map(o=>o.ring),...(c.walls ?? []),...(c.extra ?? []),...(c.pitches ?? []).map(p=>p.ring),...(c.plays ?? []).map(([x,z,r])=>quad([x,z],r*2,r*2,0))]),
    places:complexes.filter(c=>c.place).map(({x,z,place:[name,names,far,text,up,yaw]})=>[name,names,x,z,far,text,up,yaw,1500]),
    trees:everything(c=>c.trees ?? []).filter(t=>t[4]),
    cars:everything(c=>(c.cars ?? []).flatMap(([x0,z0,x1,z1])=>{
      const l=Math.hypot(x1-x0,z1-z0), n=Math.floor(l/2.8), a=Math.atan2(-(z1-z0),x1-x0);
      return Array.from({length:n},(_,i)=>[x0+(x1-x0)*(i+.5)/n,z0+(z1-z0)*(i+.5)/n,a+(i%3===1 ? PI : 0),i]).filter(p=>(Math.abs(Math.floor(p[0]*7.3))+p[3]*5)%4).map(p=>p.slice(0,3));
    })),
    parts:everything(c=>[...c.towers.map((o,i)=>[c.id+i,o.ring[0][0],o.ring[0][1],o,null]),[c.id,c.x,c.z,null,c]])
  };
}
export const {walls:m2Walls,yards:m2Yards,pitch:m2Pitch,clear:m2Clear,places:m2Places,trees:m2Trees,cars:m2Cars,parts:m2Parts}=lists(complexes);

// ---- Buildings with their own shapes ----
export const high=(T,ring)=>Math.max(...ring.map(p=>T.at(...p))), low=(T,ring)=>Math.min(...ring.map(p=>T.at(...p)));
const own={
  // Three stone frames of two storeys, shifted sideways one above another, over dark glass.
  chav(k,T,fine) {
    const ring=rings.chav, y=high(T,ring)+.15, H=32, stone=0xd8cfbf;
    if(!fine) { k.at(...ring[0],0,y).poly([ring],y+H-low(T,ring)+1,low(T,ring)-1,0x3b3f42,0,0x8d8e8c,0); k.edges(ring,(x,z,l,a)=>{ if(l<3) return; k.at(x,z,a,y); const n=Math.max(1,Math.round(l/3.4)), s=(l-.4)/n; for(let f=0;f<9;f++) for(let i=0;i<n;i++) pane(k,s*.86,f ? 2.5 : 3.8,(i+.5-n/2)*s,f ? 1.5+f*3.35 : .3,.06,glazing); }); return; }
    k.edges(ring,(x,z,l,a)=>{
      if(l<6) return; k.at(x,z,a,y);
      const street=a>PI/2 || a<-PI/2; // the avenue lies to the north
      for(const [f,h,s] of [[3,2,-1],[5,1,0],[6,3,1]]) {
        const y0=1.3+f*3.35, H0=h*3.35, D=1.5;
        if(f===5) { k.box(l,.3,1.2,0,y0,.6,stone).box(l,.9,.05,0,y0+.3,1.15,clear); continue; }
        const w=l-(l>12 ? 2.4 : 0), u=(l>12 ? 1.2 : 0)*s; k.box(w,.75,D,u,y0-.3,D/2,stone,1).box(w,.75,D,u,y0+H0-.55,D/2,stone,1);
        const n=Math.max(2,Math.round(w/(street ? 1.75 : 2.6))); for(let i=0;i<=n;i++) { if(l>25 && i>n*.62 && i<n*.78 && f===6) continue; k.box(.55,H0,D*.8,u+(i/n-.5)*(w-.55),y0,D*.4,stone,1); }
      }
      if(l>25) { for(let f=1;f<3;f++) k.box(l,.2,1,0,1.4+f*3.35,.5,0x3b3f42).box(l,.9,.05,0,1.6+f*3.35,.95,clear); }
    });
    k.edges(ring,(x,z,l,a)=>{ if(l>11 && l<17 && (a>PI/2 || a<-PI/2)) { k.at(x,z,a,y); sign(k,'m2-chavchavadze',(c,w,h)=>{ c.fillStyle='#d8cfbf'; c.fillRect(0,0,w,h); c.fillStyle='#3b3f42'; c.textAlign='center'; c.textBaseline='middle'; c.font=`700 ${h*.62}px Arial`; c.fillText('m²',w*.16,h*.5); c.font=`400 ${h*.42}px Arial`; c.fillText('ჭავჭავაძეზე',w*.62,h*.55); },0,H-2.35,1.56,6,.8); } });
  },
  // Two-storey kindergarten in orange-yellow and grey panels behind a coloured fence.
  kinder(k,T,fine) {
    const ring=rings.e135, y=high(T,ring)+.15, H=7.4, yellow=soft(0xd59a35);
    if(!fine) { k.at(...ring[0],0,y).poly([ring],y+H-low(T,ring)+1,low(T,ring)-1,yellow,0,0xcbbda0,0); k.edges(ring,(x,z,l,a,i)=>{ k.at(x,z,a,y); if(i%2) pane(k,l*.62,H-.1,l*.17,.05,.04,0x7d8087,0); for(const f of [.9,4.5]) pane(k,l*.55,1.7,l*(i%2 ? .17 : -.1),f,.08); }); return; }
    k.band(ring,y+H-.15,.3,.12,0x7d8087); k.at((ring[0][0]+ring[2][0])/2,(ring[0][1]+ring[2][1])/2,0,y+H).box(4,2,4,0,0,2,0x8c8f92).box(1.6,1.2,1.6,0,0,-6,0xd9d9d6);
    // Glass rail round the roof terrace.
    k.edges(ring,(x,z,l,a)=>{ k.at(x,z,a,y); k.box(l-.6,1.1,.05,0,H+.1,-.35,clear); });
  },
  // Open stair tower behind red louvres on Nutsubidze Street.
  louvres(k,T,fine) {
    if(!fine) return; const p=[-7527.4,387.2], q=[-7517.6,391.4], a=Math.atan2(-(q[1]-p[1]),q[0]-p[0])+PI, y=T.at(-7521,385)+.2, c=mix(p,q,.5), H=26.5;
    k.at(...c,a,y); for(let f=0;f<8;f++) { const e=f%2 ? 1 : -1; k.quads([[[-2.6*e,4+f*2.7,.5],[2.6*e,6.5+f*2.7,.5]],[[-2.6*e,3.6+f*2.7,.5],[2.6*e,6.1+f*2.7,.5]]],0xb7b2ab,0); }
    for(let i=0;i<=16;i++) k.box(.12,H-4,.3,(i/16-.5)*9.4,4.4,1.3,soft(0x9c3f2f)); for(let i=0;i<6;i++) k.box(9.6,.2,1.4,0,4.4+i*4.4,.65,soft(0x9c3f2f));
  },
  // Two rounded towers behind white fins, on a curved glass podium.
  high(k,T,fine) {
    const y=high(T,highPodium)+.1, base=low(T,highPodium)-1.2, P=9.2;
    if(!fine) { k.at(...highPodium[0],0,y).poly([highPodium],y+P-base,base,glazing,5,0x7f9360,0);
      for(const t of highlights) { const c=t.ring[0], H=P+(t.floors-2)*3.25; k.at(...c,0,y).poly([t.ring],H,y,0x3c4b57,5,0xd9dbd9,0); for(let f=0;f<t.floors-2;f++) if(f!==t.gap && f!==t.gap+1) skirt(k,t.ring,y+P+f*3.25+2.65,.6,.3,white); skirt(k,t.ring,y+H-.4,1.5,.3,white); } return; }
    k.band(highPodium,y+P-.2,.5,.5,white).band(highPodium,y+4.4,.35,.25,white); k.edges(highPodium,(x,z,l,a)=>{ k.at(x,z,a,y); const n=Math.max(1,Math.round(l/2.6)); for(let i=0;i<n;i++) k.box(.12,P,.14,(i/n-.5)*l,0,.08,0xd5d9da); });
    for(const t of highlights) { const H=(t.floors-2)*3.25; k.edges(t.ring,(x,z,l,a,i)=>{ k.at(x,z,a,y+P); const g=t.gap ? t.gap*3.25 : 0; if(g) k.box(.32,g,.75,0,0,.38,white).box(.32,H-g-6.5,.75,0,g+6.5,.38,white); else k.box(.32,H,.75,0,0,.38,white); }); }
  },
  // Stone building of 1930 with arched openings, and new volumes behind steel slats above it.
  mel(k,T,fine) {
    const stone=0xe4dfd3, y=high(T,rings.mel)+.1, d=[-.8928,.4505], n=[-.4505,-.8928]; // along the avenue to the west; towards the avenue
    const at=(u,v)=>[-2957.8+d[0]*u-n[0]*v,2522.6+d[1]*u-n[1]*v+0], a=Math.atan2(n[0],n[1]);
    const blocks=[[0,14,2,14,16.4,28.5,black,0],[5,20,12,17,28.5,36,soft(0x9c4a3c),0],[17,14.5,3,12,16.4,22,black,0],[31.5,15,1,17,17.6,27.5,soft(0x9c4a3c),5.6]]; // from, width, back, depth, bottom, top, slats, gable
    if(!fine) {
      for(const r of [rings.mel,rings.mel2]) k.at(...r[0],0,y).poly([r],y+16.5-low(T,r)+1,low(T,r)-1,stone,1,0xa9a59b,0);
      for(const [u,w,b,D,h0,h1,,gable] of blocks) { const c=[at(u,b),at(u+w,b),at(u+w,b+D),at(u,b+D)]; k.at(...c[0],0,y).poly([c],h1-h0,y+h0,0x39444c,5,0x5a5d5f,0); if(gable) k.at(...at(u+w/2,b),a,y+h1).quads([[[-w/2,0,0],[0,gable,0],[0,gable,0],[w/2,0,0]],[[-w/2,-.01,0],[-.01,0,0],[.01,0,0],[w/2,-.01,0]]],0x39444c,5).quads([[[-w/2,0,.2],[-w/2,0,-D]],[[0,gable,.2],[0,gable,-D]],[[w/2,0,.2],[w/2,0,-D]]],soft(0x9c4a3c),2); }
      return;
    }
    k.edges(rings.mel,(x,z,l,r)=>{ if(l<5) return; k.at(x,z,r,y); const c=Math.max(1,Math.round(l/3.7)), s=l/c; for(let i=0;i<c;i++) { const u=(i+.5-c/2)*s; k.arch(1.9,3.4,u,.4,.06,dark,5).frame(1.9,3.4,.22,.15,u,.4,0,0xcfc8b8,1); k.arch(1.1,2.5,u,6,.06,dark,5); pane(k,1.1,1.9,u,9.9,.06); pane(k,1.1,1.9,u,13.2,.06); if(i%2===0) { k.box(2.3,.25,1,u,5.5,.5,0xcfc8b8,1).box(2.3,.85,.14,u,5.75,.93,0xcfc8b8,1); for(const e of [-.8,.8]) k.box(.25,.7,.7,u+e,4.85,.35,0xcfc8b8,1); } } k.box(l+.3,.4,.5,0,16.3,.1,0xcfc8b8,1); });
    for(const [u,w,b,D,h0,h1,c,gable] of blocks) for(const [p,l,r] of [[at(u+w/2,b),w,a],[at(u,b+D/2),D,a+PI/2],[at(u+w,b+D/2),D,a-PI/2]]) {
      k.at(...p,r,y); const m=Math.round(l/.62); for(let i=0;i<=m;i++) { const x=(i/m-.5)*l, top=h1+(gable && l===w ? gable*(1-Math.abs(x)/(w/2)) : 0); k.box(.2,top-h0,.32,x,h0,.35,c); } for(let h=h0;h<h1;h+=3.2) k.box(l,.22,.4,0,h,.3,c);
    }
  },
  // Slanted white concrete grid: every storey steps back a little on the street side.
  outline(k,T,fine) {
    const ring=rings.pal, y=high(T,ring)+.1, n=12, F=3.35, top=[mix(ring[0],ring[1],.02),mix(ring[1],ring[0],.3),mix(ring[2],ring[3],.42),mix(ring[3],ring[2],.02)];
    const at=f=>{ const t=Math.max(0,(f-3)/(n-3)); return ring.map((p,i)=>mix(p,top[i],t**1.25)); }, H=f=>f ? 1.6+f*F : 0;
    const centre=ring.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]), inner=(r,d)=>r.map(p=>mix(p,centre,d));
    if(!fine) { k.at(...ring[0],0,y).poly([ring],y+.2-low(T,ring)+1,low(T,ring)-1,white,0); for(let f=0;f<n;f++) k.poly([inner(at(f+1),.13)],H(f+1)-H(f),y+H(f),glazing,5); for(let f=1;f<=n;f++) k.poly([at(f)],.62,y+H(f)-.5,white,0,f===n ? 0xc9c8c2 : white,0); return; }
    for(let f=0;f<n;f++) { const a=at(f), b=at(f+1); for(let i=0;i<4;i++) { const p=[a[i],a[(i+1)%4]], q=[b[i],b[(i+1)%4]], m=5; k.at(0,0,0,0); for(let j=0;j<m;j++) { const u=mix(p[0],p[1],.015+j/m*.97), v=mix(q[0],q[1],.015+(f%2 ? j : j+(i%2 ? .35 : 0))/m*.97); k.beam([u[0],y+H(f),u[1]],[v[0],y+H(f+1),v[1]],.3,white,4); } if(f) { const h=y+H(f)+.95; k.beam([p[0][0],h,p[0][1]],[p[1][0],h,p[1][1]],.05,0x8d9192,4); } } }
    // Perforated panels at one corner.
    k.edges(ring,(x,z,l,a,i)=>{ if(i!==2) return; k.at(x,z,a,y); for(const f of [3,5,6]) { k.box(3.4,F-.6,.18,l/2-2.2,H(f)+.1,-.12,white); for(let u=0;u<4;u++) for(let v=0;v<4;v++) k.box(.34,.34,.04,l/2-3.4+u*.78,H(f)+.35+v*.6,-.01,0x4a4f52); } });
  },
  // Concrete frames, wooden louvres and glass on the slope; a red portal holds the pool.
  sky(k,T,fine) {
    const ring=rings.sky, concrete=0x9b9891, y=T.at(-2331,4659)+.6, base=low(T,ring)-1, F=3.4, H=4*F+1, portal=[-2331,-2319.5];
    if(!fine) { k.at(...ring[0],0,y).poly([ring],y+H-base,base,concrete,1,0x8c8b87,0);

      k.edges(ring,(x,z,l,a)=>{ if(l<6) return; k.at(x,z,a,y); const n=Math.max(1,Math.round(l/4.6)), s=(l-.4)/n; for(let i=0;i<n;i++) for(let f=0;f<4;f++) pane(k,s*.88,F-.55,(i+.5-n/2)*s,f*F+.3,.06,(i*3+f*2)%5===1 ? wood : glazing,(i*3+f*2)%5===1 ? 0 : 5); }); return; }
    k.edges(ring,(x,z,l,a)=>{
      if(l<6) return; k.at(x,z,a,y); const n=Math.max(1,Math.round(l/4.6)), s=(l-.4)/n, D=1.5, from=x>-2345 && a>-.5 && a<.5 ? 9 : 0; for(let f=0;f<=4;f++) if(f>=from) k.box(l,.38,D,0,f*F-.15,D/2,concrete,1);
      if(!from) for(let i=0;i<=n;i+=2) k.box(.38,H-.8,D,(i/n-.5)*(l-.4),0,D/2,concrete,1);
      for(let i=0;i<n;i++) for(let f=from;f<4;f++) { if((i*3+f*2)%5===1) for(let j=0;j<9;j++) k.box(.1,F-.4,.16,(i+.1+j*.1-n/2)*s,f*F+.22,D-.1,wood); else if(f) k.box(s*.94,.95,.05,(i+.5-n/2)*s,f*F+.24,D-.05,clear); }
    });
    { // Portal: red walls and ceiling round the terrace with the pool.
      const [p,q]=skyFront(), t=x=>(x-p[0])/(q[0]-p[0]), A=mix(p,q,t(portal[0])), B=mix(p,q,t(portal[1])), c=mix(A,B,.5), w=Math.hypot(A[0]-B[0],A[1]-B[1]), a=Math.atan2(-(q[1]-p[1]),q[0]-p[0])+(q[0]>p[0] ? PI : 0), h=H+3.2, r=soft(0xa6392f);
      k.at(...c,a,y); for(const e of [-1,1]) k.box(.6,h,5,e*(w/2-.3),-.3,1.2,concrete,1).box(.1,h-1,4.6,e*(w/2-.66),0,1.2,r); k.box(w,.7,5,0,h-.6,1.2,concrete,1).box(w-1.3,.1,4.6,0,h-.72,1.2,wood).box(w-1.3,h-1,.1,0,0,.12,r).box(w,.8,5.4,0,-.6,1.4,concrete,1).box(w-2.2,.08,3.2,0,.22,2,0x3aa6c4,5).box(w-1.3,F-.6,3.4,0,F*2+.4,1.6,glazing,5);
    }
  },
  gobase(k,T,fine) { // Glass ground floor under a dark canopy.
    for(const ring of gobBase) { const y=high(T,ring)+.15, b=low(T,ring)-1; if(!fine) { k.at(...ring[0],0,y).poly([ring],y+4.7-b,b,0x3a3b3f,0,0x8f8f8c,0); k.edges(ring,(x,z,l,a)=>{ if(l<4) return; k.at(x,z,a,y); const n=Math.max(1,Math.round(l/5)), s=l/n; for(let i=0;i<n;i++) pane(k,s*.86,3.2,(i+.5-n/2)*s,.2,.06,glazing); }); } else k.band(ring,y+3.7,1.05,.45,0x3a3b3f); }
  }
};
const skyFront=()=>{ let best=null; rings.sky.forEach((p,i)=>{ const q=rings.sky[(i+1)%rings.sky.length], l=Math.hypot(q[0]-p[0],q[1]-p[1]); if(!best || l>best[2]) best=[p,q,l]; }); return best; };
// White band round a tower, seen from outside and from above.
export function skirt(k,ring,y,h,out,c) {
  const s=turning(ring), n=ring.length, o=ring.map((p,i)=>{ const a=ring[(i+n-1)%n], b=ring[(i+1)%n], l=Math.hypot(b[0]-a[0],b[1]-a[1]); return [p[0]+(b[1]-a[1])/l*s*out,p[1]-(b[0]-a[0])/l*s*out]; });
  const row=(r,t)=>[...r,r[0]].map(p=>[p[0],t,p[1]]), order=s>0 ? r=>r.reverse() : r=>r; k.at(0,0,0,0).quads([order(row(ring,y+h)),order(row(o,y+h)),order(row(o,y))],c,0);
}
// The sloping lines behind the balconies of the street block on Kartozia Street, and the glass street front on Chubinashvili Street.
function special(k,T,o) {
  settle(T,o);
  if(o.brace) k.edges(o.ring,(x,z,l,a)=>{ if(l<40) return; k.at(x,z,a,o.y0); const n=Math.round((l-.5)/6.6), s=(l-.5)/n; for(let i=0;i<=n;i++) k.box(.22,o.H-o.y1,.22,(i-n/2)*s,o.y1,DEEP+.2,0xb7ab94); for(let f=0;f<o.levels;f++) for(let i=0;i<n;i++) { const e=(i+f)%2 ? 1 : -1, y=o.y1+f*FLOOR; k.quads([[[(i+.5-n/2)*s-e*s/2,y+.35,DEEP+.25],[(i+.5-n/2)*s+e*s/2,y+1.35,DEEP+.25]],[[(i+.5-n/2)*s-e*s/2,y+.1,DEEP+.25],[(i+.5-n/2)*s+e*s/2,y+1.1,DEEP+.25]]],0xe6ddc8,0); } });
  if(o.villa!==undefined) { const r=o.ring, c=[(r[0][0]+r[2][0])/2,(r[0][1]+r[2][1])/2], top=r.map(p=>mix(p,c,.2)), wide=r.map(p=>mix(p,c,.1)), y=o.y0+o.H+.9; k.at(...c,0,y).poly([top],3,y,o.villa===1 ? 0x3c3f44 : glazing,o.villa===1 ? 0 : 5).poly([wide],.75,y+3,o.villa===2 ? 0xb98d62 : white,0,0xa9aaa8,0); }
}

// ---- Yards ----
export function grounds(k,T,c) {
  for(const p of c.pitches ?? []) {
    const r=p.ring, hs=r.map(q=>T.at(...q)), y=Math.max(...hs)+.3, b=Math.min(...hs)-.4, m=mix(r[0],r[2],.5), W=Math.hypot(r[1][0]-r[0][0],r[1][1]-r[0][1]), L=Math.hypot(r[2][0]-r[1][0],r[2][1]-r[1][1]), a=Math.atan2(-(r[1][1]-r[0][1]),r[1][0]-r[0][0]);
    k.at(...r[0],0,y).poly([r],y-b,b,kerb,0,p.c,0); k.at(...m,a,y+.06); const line=(w,d,x,z)=>k.box(w,.03,d,x,0,z,0xf0f2ec);
    if(p.play) { k.sub(0,0,2,0,swing).sub(0,0,-3,0,playSet); }
    else {
      for(const e of [-1,1]) { line(W-.9,.1,0,e*(L/2-.5)); line(.1,L-.9,e*(W/2-.5),0); }
      const along=L>=W; k.sub(0,0,0,along ? 0 : PI/2,q=>{ const w=along ? W : L, l=along ? L : W; q.box(w-1,.03,.1,0,0,0,0xf0f2ec); for(const e of [-1,1]) {
        if(p.padel) { q.box(w-1,1,.05,0,0,0,0xdfe4e4); continue; }
        if(p.basket) q.box(.14,3.2,.14,0,0,e*(l/2-.5),0x3a4a44).box(1.6,1,.08,0,2.7,e*(l/2-.9),0xf0f0ee);
        for(const u of [-1.5,1.5]) q.box(.1,2,.1,u,0,e*(l/2-.6),0xf0f0ee); q.box(3.1,.1,.1,0,2,e*(l/2-.6),0xf0f0ee); } });
    }
    const h=p.play ? 1.1 : 3.6, post=p.play ? 0x3f7a52 : 0x3a4a44, nx=Math.max(2,Math.round(W/3.5)), nz=Math.max(2,Math.round(L/3.5));
    for(const e of [-1,1]) { for(let i=0;i<=nx;i++) k.box(.08,h,.08,(i/nx-.5)*W,0,e*L/2,post); for(let i=1;i<nz;i++) k.box(.08,h,.08,e*W/2,0,(i/nz-.5)*L,post); for(const t of [.3,.65,.98]) k.box(W,.04,.04,0,h*t,e*L/2,post).box(.04,.04,L,e*W/2,h*t,0,post); }
  }
  for(const [x,z,r,colour,fenced] of c.plays ?? []) {
    const ring=Array.from({length:22},(_,i)=>[x+Math.cos(i*PI/11)*r,z+Math.sin(i*PI/11)*r]), hs=ring.map(p=>T.at(...p)), y=Math.max(...hs)+.3, b=Math.min(...hs)-.4;
    k.at(x,z,0,y).poly([ring],y-b,b,kerb,0,colour,0); k.at(x-r*.2,z-r*.15,.6+x%2,y); playSet(k); if(r>4.4) k.sub(-1.6,0,-r*.55,.3,swing);
    if(fenced) k.edges(ring,(X,Z,l,a,i)=>{ k.at(X,Z,a,y); for(let j=0;j<4;j++) k.box(l/5,.95,.05,(j/4-.38)*l,.1,0,[0x2f8d8f,0xe2c33d,0x3d6fae][(i+j)%3]); });
  }
  if(c.pond) { const [x,z,w,d]=c.pond, r=Array.from({length:26},(_,i)=>[x+Math.cos(i*PI/13)*w*(1+.12*Math.sin(i*.9)),z+Math.sin(i*PI/13)*d]), y=Math.max(...r.map(p=>T.at(...p)))+.24, b=Math.min(...r.map(p=>T.at(...p)))-.4; k.at(x,z,0,y).poly([r],y-b,b,0x8e8b82,1,0x4d7f86,5).band(r,y-.05,.2,.25,0xa9a59b,1); }
  for(const [x,z,a] of c.benches ?? []) bench(k,T,[x,z],a);
  for(const p of c.lamps ?? []) lamp(k,T,p);
}

// Walls, windows and roofs always stand. Balconies, slats, roof details and yards are built round the camera.
export function buildM2(k,T) { for(const [,,,o,c] of m2Parts) if(o) body(k,T,o); else if(c.custom) own[c.custom](k,T,false); }
export function detailM2(k,T,rows) { const dim=k.dim; k.dim=true; for(const [,,,o,c] of rows) if(o) { trimmings(k,T,o); special(k,T,o); } else { if(c.custom) own[c.custom](k,T,true); grounds(k,T,c); } k.dim=dim; }
