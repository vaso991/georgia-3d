// Well-known buildings and monuments of Tbilisi that were plain boxes before. Outlines are mapped (OpenStreetMap
// contributors, ODbL); fronts, storeys and roofs follow photographs listed in README.md. Heights are approximate.
import * as THREE from 'three';
import {outlines as O,shells} from './data/sights.js';
import {write} from './venues.js';
import {pane} from './mirtskhulava.js';
import {PI,TAU,STONE,ROOF,BRICK,BAND,GLASS,ink,glazing,concrete,white,steel,gold,top,foot,rect,disc,shape,prism,plate,around,row,posts,sheet,noise,bush,grow,slope,sides,ribs,bands,windows} from './sightkit.js';
import * as two from './sights2.js';
import * as three from './sights3.js';
import * as four from './sights4.js';

// ---- Former power control centre above Gelovani Avenue: storeys carried on tall columns over a terrace ----
const POWER=[-4259.9,-975.1,.025];
function power(k,T,near) {
  const c=0xcdc1aa, c2=0xbdb09a, D=427;
  k.at(...POWER,D); // x runs east, towards the avenue
  const ribbon=(x0,x1,W,y,h,step)=>k.sub((x0+x1)/2,y,0,0,q=>{
    if(!near) return q.box(x1-x0-1.2,h,W-1.2,0,0,0,glazing,GLASS);
    around(q,x1-x0,W,(s,l,d)=>posts(l-.6,step,u=>s.box(.42,h,1.1,u,0,d-.45,c)));
    around(q,x1-x0,W,(s,l,d)=>s.box(l-1,.1,.12,0,h*.68,d-.55,0x4a4f52));
  });
  ribbon(-40,27,23,-4,3,2.7); ribbon(-40,20,21.4,1.4,2.5,2.7); ribbon(-40,20,21.4,6.4,2.4,2.7); ribbon(-39.8,39.8,24,12.4,2.6,1.9);
  if(near) {
    k.sub(40,17.1,0,PI/2,q=>write(q,'რადიო ფორტუნა\nFORTUNA','#9c2430','#efeee9',0,0,.32,21,3.9));
    k.sub(0,17,-12.2,PI,q=>{ write(q,'FM 95.1','#f4f4f2','#22405c',-22,0,.32,14,3.8); write(q,'106.9 ფორტუნა +','#27356b','#efeee9',-34,0,.32,9.4,3.8); });
    k.sub(10.7,0,-24,PI/2,q=>{ // relief on the lower block
      for(let i=0;i<9;i++) { const r=.9+noise(i,2)*.9, x=-8+i*2; q.add(new THREE.TorusGeometry(r,.17,5,12,PI*(1.1+noise(i,5)*.7)).rotateZ(noise(i,8)*TAU).translate(x,.2+noise(i,3)*.8,7.6),c2); }
      for(let i=0;i<6;i++) q.box(.22,2.6,.3,-9+i*3.6,-1.1,7.6,c2);
    });
    return;
  }
  k.box(68,12,22,-6,-13,0,c2);
  k.box(81.6,1.3,26,0,-1.2,0,c).box(81.8,.9,.35,0,.1,-12.9,c).box(81.8,.9,.35,0,.1,12.9,c).box(.35,.9,26,40.7,.1,0,c);
  k.box(59,1.4,20.6,-10.4,0,0,c2);
  k.box(69,1.5,24,-5.4,4.5,0,c).box(69,.9,.35,-5.4,6,-11.9,c).box(69,.9,.35,-5.4,6,11.9,c).box(.35,.9,24,29,6,0,c);
  k.box(60.5,2.4,22,-9.8,9,0,c);
  k.box(81,1.3,25.4,0,11.1,0,c).box(80.6,1.2,25,0,15,0,c).box(80,5.4,24.4,0,16.2,0,c).box(79,.2,23.4,0,21.55,0,0x8d8a83);
  for(const x of [22,30.5,38.6]) for(const z of [-10.8,0,10.8]) if(z || x>30) k.box(1.35,11.4,1.35,x,0,z,c).box(1.35,8,1.35,x,-9,z,c2);
  k.box(5,3,6,-25,21.6,2,c2).box(7,2.4,5,6,21.6,-3,c2);
  k.box(15,11,23,10.7,-9,-24,c).box(15.6,.5,23.8,10.7,2,-24,c2).box(3.4,12.4,.9,19.4,-9,-31,c2);
}

// ---- Former Archaeological Museum: a round hall in the hilltop with fans of stone and a hanging relief ----
const ARCH=[-4430.2,-3750,.54];
function archaeology(k,T,near) {
  const c=0xd6b27c, c2=0xc7a06b, pale=0xdedace, B=474.5; k.at(...ARCH,B);
  if(near) { // the relief: folds that wind around a face
    sheet(k,(u,v)=>{
      const x=(u-.5)*2, y=(.5-v)*2, d=Math.hypot((x-.12)*1.5,y+.05);
      const flow=x*7+Math.sin(y*3.4+x*1.3)*3.2+Math.cos(x*2.6-y*2.1)*2.4, fold=(.5-Math.abs(((flow/PI)%1+1)%1-.5)*2)*.62*Math.min(1,.2+d*1.5), face=d<.4 ? .75*Math.sqrt(1-(d/.4)**2) : 0;
      return [x*5.6,12.2+y*4.7,36.75-y*.52+.2+fold+face-(Math.abs(x)>.97 || Math.abs(y)>.97 ? .35 : 0)];
    },44,38,pale,0);
    for(const s of [-1,1]) for(let i=0;i<11;i++) k.box(.09,.5+noise(i,s+3)*.4,2.2,s*7.05,.6+i*.95,31.5-i*.95,c2);
    return;
  }
  // Hall and roof
  k.cyl(20.6,20.9,9,0,-3.5,0,c,36,STONE).cyl(21.2,21.2,.5,0,5.4,0,c2,36).cyl(3,20.6,1.7,0,5.9,0,0x62646b,24,ROOF).cyl(2.6,2.6,.5,0,7.5,0,0x55575e,16);
  for(let i=0;i<12;i++) k.sub(0,0,0,i*TAU/12+.13,q=>q.box(.7,.45,.7,0,6.5,14,0x45474c));
  // The middle block, its two leaning walls and the relief in its concrete frame
  for(const s of [-1,1]) {
    prism(k,[[15,-4],[38.6,-5],[26,11.8],[15,9.5]],1.5,s*6.3,c,STONE);
    prism(k,[[16,-4],[37,-4.6],[24.4,12.9],[16,11]],.7,s*5.3,c2,STONE);
  }
  prism(k,[[14,9.2],[27,7.4],[35.8,6.2],[36.9,7.2],[36.1,17],[21,11.7],[14,9.8]],12,0,c,STONE);
  prism(k,[[35.6,6.4],[37.3,7.1],[36.3,17.15],[35.2,16.9]],12.3,0,pale); k.box(12.3,.9,2.4,0,6.1,36.1,pale);
  for(let i=0;i<7;i++) k.box(.5,.5,7,(i-3)*1.45,6.6,31.5,c2);
  k.box(10.4,14,1,0,-4,22,ink); for(let i=0;i<12;i++) k.box(.12,3.2,.12,(i-5.5)*.85,.6,25.4,0x2c2f33);
  // Side fans, lower and turned away step by step
  for(const s of [-1,1]) for(let j=1;j<4;j++) k.sub(0,0,0,s*.33*j,q=>{
    const e=33-j*3.2, h=11.6-j*1.5;
    prism(q,[[13,-4],[e+1.8,-5],[e-5,h+.4],[13,h-1]],1.3,s*4.6,c2,STONE);
    prism(q,[[13,3.1],[e-3,2.4],[e-1.6,3.3],[e-3.6,h],[13,h-1.6]],8.4,0,c,STONE);
    prism(q,[[13,-4],[e-5.4,-4],[e-5.4,3],[13,3]],7.6,0,0x7b6b53,STONE); q.box(3.4,2.2,.1,0,.1,e-5.32,ink);
  });
  // Stairs down to the round plaza, on the slope as it is
  const at=v=>{ const [p]=rect(...ARCH,0,v,0,v); return T.at(...p)-B; };
  for(let i=0;i<34;i++) { const v=36.5+i*.56; k.box(7,1.2,.58,0,at(v)-.8,v,i%2 ? 0xb9b2a4 : 0xaaa396); }
  for(const s of [-1,1]) { for(let i=0;i<6;i++) { const v=38.2+i*3.2; k.box(1.2,3,3.3,s*4.4,at(v)-1.7,v,0xc3bcae,STONE); } k.box(3.4,2.6,3,s*5.6,at(57)-1.5,57,0xc3bcae,STONE); }
}

// ---- Man and the Sun ----
const SUN=[11045.5,4247.5];
function sunColumn(k,T,near) {
  const bronze=0x5c584c, B=T.at(...SUN); k.at(...SUN,0,B);
  const r=y=>2.75-y*.0155;
  if(!near) {
    // Relief all over the shaft: broken folds in dark bronze
    for(const [n,m,c] of [[18,62,bronze]]) sheet(k,(u,v)=>{ const y=65*(1-v)+.8, a=u*TAU, i=Math.round(u*n)%n, j=Math.round(v*m), q=r(y)+(noise(i,j)-.35)*.62; return [Math.sin(a)*q,y,Math.cos(a)*q]; },n,m,c);
    k.cyl(4.1,4.4,.8,0,0,0,0x6e6a60,24).cyl(3.2,3.6,.6,0,.8,0,0x59564c,24);
    k.add(new THREE.TorusGeometry(2.75,.42,7,28).rotateX(PI/2).translate(0,65.6,0),gold).cyl(2.3,2.1,1,0,65.1,0,bronze,18);
    k.cyl(1.05,1.45,6.6,0,66,0,bronze,12);
    // The figure holds the sun over its head
    k.lathe([[.95,72.4],[.75,73.6],[1.15,75.6],[1.05,76.3],[.35,76.7]],0,0,0,0x3f3d37,10); k.cyl(.42,.45,.95,0,76.5,0,0x3f3d37,10);
    for(const s of [-1,1]) k.beam([s*.95,76,0],[s*1.35,77.3,0],.27,0x3f3d37,6).beam([s*1.35,77.3,0],[s*.35,78.6,0],.23,0x3f3d37,6);
    k.add(new THREE.IcosahedronGeometry(.62,1).translate(0,79,0),gold);
    for(let i=0;i<34;i++) { const y=1-2*(i+.5)/34, q=Math.sqrt(1-y*y), a=i*2.4, l=1.7+noise(i,1)*1.3; k.beam([0,79,0],[Math.cos(a)*q*l,79+y*l*.75,Math.sin(a)*q*l],.045,gold,3); }
    for(let i=0;i<16;i++) k.sub(0,0,0,i*TAU/16,q=>bush(q,0,0,7.4,1.45,i%2 ? 0x56703f : 0x4a6337));
    return;
  }
  for(let i=0;i<70;i++) { const y=2+i*.9, a=noise(i,4)*TAU, l=1+noise(i,6)*1.6; k.sub(0,y,0,a,q=>q.box(.35+noise(i,7)*.6,l,.45,0,0,r(y)+.12,i%3 ? 0x3c3a34 : 0x65604f)); }
  for(let i=0;i<8;i++) k.sub(0,0,0,i*PI/4,q=>q.box(.35,.3,8,0,.05,13,0xbdb7aa));
}

// ---- Cathedral of the Iveron Icon on Makhata ----
const MAKHATA=[1745.5,1772.1];
// Walls with a pitched roof whose ridge runs along x.
const nave=(k,x0,x1,w,h,rise,y,c,rc)=>k.sub((x0+x1)/2,0,0,0,q=>q.hall(x1-x0,w,h,rise,y,c,rc));
// A row of blind arches with a window in some of them.
const blind=(k,n,l,y,h,z,c,open=1)=>{ const s=l/n; for(let i=0;i<n;i++) { const x=(i+.5-n/2)*s; k.frame(s*.62,h,s*.1,.28,x,y,z,c,STONE); if(i%open===0) k.arch(s*.24,h*.72,x,y+h*.1,z+.06,ink); } };
function makhata(k,T,near) {
  const c=0xe2d2ae, c2=0xefe2c4, rc=0x666a6d, cs=k.cs; k.cs=4; const B=641; k.at(...MAKHATA,0,B); // west is -x
  if(near) {
    for(const s of [0,PI]) k.sub(0,0,0,s,q=>{ const f=s ? -1 : 1; q.sub(-11.5*f,0,0,0,p=>{ blind(p,8,26,1.8,6,12.55,c2,2); blind(p,8,25,12.9,2.9,8.75,c2,1); blind(p,6,16,18.3,4,6.35,c2,1); }); q.sub(20*f,0,0,0,p=>blind(p,5,11,2.2,4,17.25,c2,2)); });
    for(let i=0;i<20;i++) k.sub(8,31,0,(i+.5)*TAU/20,q=>q.cyl(.17,.17,7.4,0,.2,6.15,c2,6));
    k.cs=cs; return;
  }
  k.box(57,3.2,24,-1.5,-2.2,0,0x5d7068,STONE).box(5.4,3,10.6,-29.2,-2.2,0,0x5d7068,STONE).box(13,3,34.6,20.2,-2.2,0,0x5d7068,STONE);
  // Narthex and aisles, then the nave in two steps
  nave(k,-31,-22,9.6,6.2,3.2,0,c,rc); k.sub(-31,0,0,-PI/2,q=>q.frame(4.6,6.6,.5,.4,0,0,0,c2,STONE).arch(4.6,6.6,0,0,.1,ink).frame(6.4,7.4,.25,.25,0,0,0,c2,STONE));
  k.box(28,11,25,-11.6,0,0,c,STONE); for(const s of [-1,1]) k.add(new THREE.BoxGeometry(28.8,.35,7.6).rotateX(s*.42).translate(-11.6,12.4,s*9.5),rc,ROOF);
  nave(k,-25.6,4,17.4,16.2,5,0,c,rc);
  nave(k,-17.5,27,12.6,22.6,5.2,0,c,rc);
  for(const [x,w,h] of [[-25.6,6.6,17],[-17.5,5,23.8]]) k.sub(x,0,0,-PI/2,q=>{ const y=w<6 ? 18 : 9.8; q.frame(w,w<6 ? 7 : 8.6,.5,.5,0,y,0,c2,STONE).frame(w*.55,5,.3,.35,0,y+.8,0,c2,STONE).arch(w*.34,4.2,0,y+1,.12,ink); });
  k.sub(-25.6,0,0,-PI/2,q=>{ for(const s of [-1,1]) for(const u of [9.2,11]) q.frame(1.1,4.8,.18,.25,s*u,2,0,c2,STONE).arch(.5,3.4,s*u,2.6,.06,ink); });
  // Faceted cross arms
  for(const s of [0,PI]) k.sub(8,0,0,s,q=>{
    q.sub(0,0,0,PI/2,p=>p.hall(26,10.8,22.4,4.6,0,c,rc)); q.cyl(5.4,5.4,21.4,0,0,11.6,c,8,STONE).cyl(.2,6,3.4,0,21.4,11.6,rc,8,ROOF);
    for(const a of [-PI/4,0,PI/4]) q.sub(0,0,11.6,a,p=>{ p.frame(2.6,17,.3,.35,0,2.4,4.95,c2,STONE).arch(.8,8,0,8,5.12,ink); });
  });
  // Side chapels and the apse
  k.box(13,8.2,33.8,20,0,0,c,STONE); for(const s of [-1,1]) k.add(new THREE.BoxGeometry(13.8,.35,11).rotateX(s*.36).translate(20,9.7,s*12.3),rc,ROOF);
  k.cyl(6.2,6.2,17,25.2,0,0,c,10,STONE).cyl(.2,6.8,3.8,25.2,17,0,rc,10,ROOF); for(const a of [-.63,0,.63]) k.sub(25.2,0,0,PI/2+a,q=>q.frame(1.6,9,.3,.3,0,4,5.95,c2,STONE).arch(.8,7,0,4.8,6.05,ink));
  // Drum
  k.box(13,4.5,13,8,26,0,c,STONE).cyl(6.7,6.9,1,8,30.2,0,c2,32).cyl(6,6,8.4,8,31,0,c,32,STONE);
  for(let i=0;i<20;i++) k.sub(8,31,0,i*TAU/20,q=>{ q.frame(1,6.4,.16,.25,0,.6,5.98,c2,STONE).arch(.62,5.8,0,.8,6.05,ink); });
  k.cyl(6.75,6.3,.9,8,38.9,0,c2,32).cyl(.15,7,5.6,8,39.8,0,rc,24,ROOF); k.sub(8,0,0,PI/2,q=>q.cross(45.2,3,0x3f4346));
  k.cs=cs;
}

// ---- The list ----
// id, names, far (viewing distance), up (height looked at), yaw (0 looks north), lit at night, walls that stop walkers.
export const sights=[
  {id:'power', name:'Former Power Control Centre', ka:'ყოფილი ენერგოსისტემის დისპეტჩერიზაციის ცენტრი', also:'Transcaucasia power control centre Radio Fortuna ფორტუნა ენერგოსისტემა dispatch centre Radio Computing Centre', at:POWER, far:135, up:22, yaw:2.25,
    text:'Soviet modernist offices raised on tall columns above Gelovani Avenue; radio stations use it today.', walls:[O.power[0]], build:power},
  {id:'arch', name:'Former Archaeological Museum', ka:'არქეოლოგიური მუზეუმი', also:'Archaeology Museum Dighomi abandoned ყოფილი არქეოლოგიის მუზეუმი დიღომი', at:ARCH, far:95, up:17, yaw:.75,
    text:'Abandoned museum on a hill over Dighomi, with a hanging stone relief above its entrance.', walls:[O.arch[0],rect(...ARCH,-7.2,18,-5,38),rect(...ARCH,5,18,7.2,38)], clear:[rect(...ARCH,-14,18,14,40),rect(...ARCH,-6.5,38,6.5,58)], build:archaeology},
  {id:'sun', name:'Man and the Sun', ka:'ადამიანი და მზე', also:'Man and Sun monument Zurab Tsereteli airport ზურაბ წერეთელი მონუმენტი', at:SUN, far:230, up:81, yaw:.5,
    text:'Bronze column by Zurab Tsereteli on the road to the airport: a figure lifts a golden sun.', walls:[disc(...SUN,4.4,12)], yards:[[9,disc(...SUN,18,36)],[8,Array.from({length:32},(_,i)=>{ const a=i*TAU/32, r=12.6+2.6*Math.cos(a*8); return [SUN[0]+Math.cos(a)*r,SUN[1]+Math.sin(a)*r]; })]], clear:[disc(...SUN,9.5)], build:sunColumn},
  {id:'makhata', name:'Makhata Iveron Cathedral', ka:'მახათას ივერიის ღვთისმშობლის ტაძარი', also:'Makhata church Iveria Icon of the Mother of God მახათა ტაძარი ივერია', at:MAKHATA, far:115, up:46, yaw:-.9, lit:1,
    text:'Large cathedral on Makhata hill, dedicated to the Iveron Icon of the Mother of God.', walls:[O.makhata[0]], build:makhata},
  ...two.list,
  ...three.list,
  ...four.list,
];

// ---- What the city needs from here ----
export const sightShells=shells;
export const sightYards=sights.flatMap(s=>s.yards ?? []);
export const sightWalls=sights.flatMap(s=>s.walls ?? []);
export const sightClear=sights.flatMap(s=>[...(s.walls ?? []),...(s.clear ?? [])]);
export const sightPlaces=sights.map(s=>[s.name,s.ka+'|'+s.also,...(s.eye ?? s.at).slice(0,2),s.far,s.text,s.up,s.yaw,s.range ?? 2300]);
export const sightParts=sights.map(s=>[s.id,s.at[0],s.at[1],s]);
const make=(k,T,s,near)=>{ const dim=k.dim; k.dim=!s.lit; s.build(k,T,near); k.dim=dim; };
export function buildSights(k,T) { for(const s of sights) make(k,T,s,false); }
export function detailSights(k,T,rows) { for(const [,,,s] of rows) make(k,T,s,true); }
