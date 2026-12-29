import {marketWall} from './market-grid.js';
import {squareWalls} from './data/freedom.js';
// Surface features only. Positions are in the same east/south frame as the city.
import {stationArt} from './monuments.js';
import * as THREE from 'three';
import {halls,fronts,doors,train,sector,metroLetter,rustaveliSquare} from './stations.js';
import {stations, platforms, buildings, shelters, plazas} from './data/metro.js';
import {yards} from './data/stationareas.js';
import {venueWalls} from './venues.js';
import {educationWalls} from './education.js';
import {embassyWalls} from './embassy.js';
import {mirtskhulavaWalls} from './mirtskhulava.js';
import {m2Walls} from './m2.js';
import {residenceWalls} from './residences.js';
import {sightWalls} from './sights.js';
import {bankWalls} from './banks.js';
import {buildAreas,didubeBridge,areaWalls,areaBoards,buildingSite,gardenOval} from './areas.js';

const aliases={
  'Liberty Square':'Freedom Square Tavisuplebis Moedani',
  'Station Square-1':'Station Square 1 Sadguris Moedani 1 Station Square I',
  'Station Square-2':'Station Square 2 Sadguris Moedani 2 Station Square II',
  'State University':'University Universiteti',
  'Technical University':'Polytechnic',
  'Ghrmaghele':'Grmagele Ghrmageli',
  '300 Aragveli':'300 Aragvians Samasi Aragveli',
  'Vazha-Pshavela':'Vazha Pshavela',
  'Nadzaladevi':'Nadzaledevi'
};
const lineName=['','Akhmeteli–Varketili','Saburtalo'];
export const metroPlaces=stations.map(st=>{
  const [,x,z,a,,,turn,distance]=st.entries[0], count=st.entries.length;
  const detail='Line '+st.line+' · '+lineName[st.line]+' · '+count+' street entrance'+(count>1?'s':'');
  return [st.name+' Metro',st.ka+'|Metro '+st.name+' მეტრო '+st.ka+' subway '+(aliases[st.name]||''),
    x,z,distance,detail,st.hall?8:4,a+turn,1400,st];
});

const offset=(x,z,a,u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v];
function rectangle(x,z,a,w,back,front) {
  return [[-w,back],[w,back],[w,front],[-w,front]].map(([u,v])=>offset(x,z,a,u,v));
}
const wells=stations.flatMap(s=>s.entries.filter(e=>e[4]==='stairs'||e[4]==='covered'));
// The two open courts also stop walkers and vegetation at their parapets.
const pits=[Array.from({length:24},(_,i)=>[-2680+17.2*Math.cos(i*Math.PI/12),328.4+17.2*Math.sin(i*Math.PI/12)]),rectangle(-3446,1176,.221,5.4,-18.2,18.2)];
const sides=wells.flatMap(([,x,z,a,,w])=>[-1,1].map(e=>[-6,.0].map(v=>offset(x,z,a,e*(w/2-.15)-.18,v)).concat([0,-6].map(v=>offset(x,z,a,e*(w/2-.15)+.18,v)))).concat([rectangle(x,z,a,w/2,-6.3,-5.7)]));
// Broad steps between raking walls at Ghrmaghele, open towards the street.
const RAMP=14.6, LANDING=3.6;
const ramps=stations.flatMap(s=>s.entries.filter(e=>e[4]==='ramp'));
const rampSides=ramps.flatMap(([,x,z,a,,w])=>[
  rectangle(x,z,a,w/2+.4,-.9,-.1),
  ...[-1,1].map(e=>[[w/2,-.5],[w/2+.8,-.5],[w/2+.8,RAMP],[w/2,RAMP]].map(([u,v])=>offset(x,z,a,e*u,v)))
]);
// Doors stop walkers at the street gates and along the station walls at Gotsiridze.
const gateWalls=stations.flatMap(s=>s.entries.filter(e=>e[4]==='gate' && s.name!=='Ghrmaghele').flatMap(([,x,z,a,,w])=>s.name==='Gotsiridze'
  ? [rectangle(x,z,a,w/2+1.7,-3.9,-3.2),...[-1,1].map(e=>rectangle(...offset(x,z,a,e*(w/2+.95),0),a,.75,-3.8,.1))]
  : [rectangle(x,z,a,w/2+.3,-1.95,-.1)])).concat([-1,1].map(e=>rectangle(...offset(-2983.9,-1427.55,.81,e*6.9,49),.81,2.2,-10.5,8.5)));
const footprints=[...squareWalls,...buildings.map(b=>b[2]),...stations.filter(s=>s.hall).map(s=>s.hall),...areaWalls,...venueWalls,...educationWalls,...embassyWalls,...mirtskhulavaWalls,...m2Walls,...residenceWalls,...sightWalls,...bankWalls,...pits,...sides,...rampSides,...gateWalls];
const solids=footprints.map(ring=>{
  const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
  return {ring,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
});

// The original packed buildings under these halls are hidden. Retain
// collision against the actual exterior for walking and roadside parking.
export function metroWall(x,z) {
  if(marketWall(x,z)) return true;
  for(const {ring,x0,x1,z0,z1} of solids) {
    if(x<x0 || x>x1 || z<z0 || z>z1) continue;
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [a,b]=ring[i], [c,d]=ring[j];
      if((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b)) inside=!inside;
    }
    if(inside) return true;
  }
  return false;
}

const kindDepth=kind=>kind==='ramp'?RAMP+3:3;
export const metroClear=[
  rectangle(-363.41,4236.17,0,4,-4,4),rectangle(-1619.43,667.96,0,1.5,-1.5,1.5),
  rectangle(1708.56,4819.32,0,1,-1,1),...plazas,
  ...stations.flatMap(st=>st.entries.map(([,x,z,a,,,turn,d])=>rectangle(x,z,a+turn,2,0,Math.min(d,14)))),
  ...footprints,...platforms,...yards.map(y=>y[1]),buildingSite,gardenOval,rectangle(-1829.45,821.7,2.077,55,0,8),
  ...stations.flatMap(st=>st.entries.map(([,x,z,a,kind,w])=>rectangle(x,z,a,w/2+.8,-8,kindDepth(kind)))),
  ...shelters.map(([,x,z,a])=>rectangle(x,z,a,3,-1.4,1.4))
];
const steel=0x343f46, pale=0xe3dfd1, glass=0x416276, brass=0xc2a16e, granite=0xa39d92, coping=0xc9c3b6;
const stripe=line=>line===1?0xd72738:0x008466;
const LENGTH=6, DROP=3.3, STEPS=18;
const below=type=>type==='stairs'||type==='covered';

// Openings in the ground. The shader in app.js drops terrain and paving inside
// the nearest few: [x, z, sin, cos, half width, back, front], or a circle whose
// half width is the radius and whose back is above its front.
const court=[-2680,328.4,17.15], garden=[-3446,1176,.221,5.2,18];
export const cuts=[
  ...stations.flatMap(st=>st.entries.filter(e=>below(e[4])).map(([,x,z,a,,w])=>[x,z,Math.sin(a),Math.cos(a),w/2-.16,-LENGTH-.1,.02])),
  ...ramps.map(([,x,z,a,,w])=>[x,z,Math.sin(a),Math.cos(a),w/2-.06,-.1,RAMP-.05]),
  [court[0],court[1],0,1,court[2],1,0],
  [garden[0],garden[1],Math.sin(garden[2]),Math.cos(garden[2]),garden[3],-garden[4],garden[4]]
];
export function nearestCuts(x,z,n) {
  return cuts.map(c=>[(c[0]-x)**2+(c[1]-z)**2,c]).sort((p,q)=>p[0]-q[0]).slice(0,n).filter(c=>c[0]<8e5).map(c=>c[1]);
}
// Walkers follow the steps down and stop at the mouth of the passage.
export function metroStep(x,z) {
  for(const [,X,Z,a,,w] of ramps) {
    const u=(x-X)*Math.cos(a)-(z-Z)*Math.sin(a), v=(x-X)*Math.sin(a)+(z-Z)*Math.cos(a);
    if(Math.abs(u)<w/2 && v>-.1 && v<RAMP) return [X,Z,DROP*Math.min(1,(RAMP-v)/(RAMP-LANDING))];
  }
  for(const [,X,Z,a,,w] of wells) {
    if(Math.abs(x-X)>12 || Math.abs(z-Z)>12) continue;
    const u=(x-X)*Math.cos(a)-(z-Z)*Math.sin(a), v=(x-X)*Math.sin(a)+(z-Z)*Math.cos(a);
    if(Math.abs(u)<w/2 && v<0 && v>-LENGTH) return [X,Z,-v*DROP/LENGTH];
  }
}

// Steps, side walls and the first metres of the passage, all below ground.
function stairwell(k,T,x,z,a,w,y,top=.95) {
  const h=d=>T.at(...offset(x,z,a,0,-d))+.3-y, run=LENGTH/STEPS, rise=DROP/STEPS, inner=w-.6;
  for(let i=0;i<STEPS;i++) k.box(inner+.02,.36,run+.02,0,-i*rise-.36,-(i+.5)*run,i%2?0xa9a59b:0x9d998f)
    .box(inner,.025,.07,0,-i*rise,-i*run-.05,i?0xd2cdbf:0xf4bb34);
  for(const e of [-1,1]) {
    const u=e*(w/2-.15);
    for(let j=0;j<3;j++) {
      const d=LENGTH*(j+.5)/3, t=h(d)+top;
      k.box(.3,t+DROP+.4,LENGTH/3+.01,u,-DROP-.4,-d,granite,1).box(.44,.1,LENGTH/3+.01,u,t,-d,coping);
    }
    k.beam([e*(w/2-.42),.9,0],[e*(w/2-.42),.9-DROP,-LENGTH],.035,brass).box(.3,2.9,4,u,-DROP-.4,-LENGTH-2,granite,1);
  }
  const t=h(LENGTH)+top, head=-DROP+2.4;
  k.box(w,t-head,.3,0,head,-LENGTH-.15,granite,1).box(w+.14,.1,.46,0,t,-LENGTH-.15,coping);
  k.box(w,.3,4.2,0,-DROP-.32,-LENGTH-2,0x8d8a83).box(w,.16,4,0,head,-LENGTH-2,0xcfcabd).box(inner*.6,.05,2.6,0,head-.06,-LENGTH-1.9,0xfff0cf,9);
  k.box(w,2.5,.12,0,-DROP,-LENGTH-4,0x2b3438);
  for(const u of [-.62,.62]) k.box(1.12,2.1,.08,u,-DROP,-LENGTH-3.9,glass,5);
}
// Freestanding red sign: two posts, the letter, the name box and an arrow.
function pylon(k,z,base) {
  for(const u of [-.62,.62]) k.box(.16,4.05-base,.16,u,base,z,0xb9bdbd);
  k.box(2.2,.68,.24,0,3.15,z,0xc5202c);
  metroLetter(k,0,3.86,z-.08,1.25);
  k.box(.18,.55,.12,0,2.45,z,0xc5202c).add(new THREE.CylinderGeometry(.32,0,.4,3).scale(1,1,.3).translate(0,2.3,z),0xc5202c);
}

// Round station sign on a single post, as at Sarajishvili and Ghrmaghele.
const badges=new Set(['Sarajishvili','Ghrmaghele']);
function roundel(k,u,z,base) {
  const disc=(r,d,c,m)=>k.add(new THREE.CylinderGeometry(r,r,d,28).rotateX(Math.PI/2).translate(u,3.7,z),c,m);
  k.cyl(.07,.09,3-base,u,base,z,0x7d8588,8); disc(1.02,.16,0xe9ecec); disc(.96,.2,0x1f5b93); disc(.66,.23,0xf3f4f2,9);
  for(const e of [0,Math.PI]) k.sub(u,3.27,z,e,q=>metroLetter(q,0,0,-.03,.86));
  k.box(1.96,.46,.22,u,2.66,z,0x1f5b93).box(2.04,.54,.16,u,2.62,z,0xe9ecec);
}
// The entrance lies under a wall of narrow grey slabs at the foot of the steps.
function ramp(k,T,x,z,a,w,y) {
  const h=(u,v)=>T.at(...offset(x,z,a,u,v))+.3-y, W=w/2, n=20, run=(RAMP-LANDING)/n, slate=[0x8d9091,0x9a9c9b,0x82878a,0xa3a4a1];
  const front=Math.min(h(-W+.3,RAMP),h(W-.3,RAMP),h(0,RAMP));
  k.box(w+.1,.3,LANDING+.6,0,-DROP-.3,LANDING/2-.3,0xa7a297,1);
  for(let i=0;i<n;i++) { const t=-DROP+(DROP+front)*(i+1)/n; k.box(w,.5,run+.02,0,t-.5,LANDING+(i+.5)*run,i%2?0xb1ab9f:0xa49f94).box(w-.1,.02,.06,0,t,LANDING+i*run+.05,0xd4cfc2); }
  for(const e of [-1,1]) for(let i=0;i<30;i++) {
    const p=RAMP*i/30, q=RAMP*(i+1)/30-.025, bottom=v=>-DROP-.3+Math.max(0,(v-LANDING)/(RAMP-LANDING))*(DROP+front), top=v=>h(e*(W+.45),v)+1.05*(v>RAMP-1.6?.7:1);
    const inner=e*W, outer=e*(W+.42);
    k.quads([[[inner,bottom(p),p],[inner,bottom(q),q]],[[outer,top(p),p],[outer,top(q),q]],[[outer+e*.4,top(p),p],[outer+e*.4,top(q),q]],[[outer+e*.4,h(e*(W+.8),p)-.6,p],[outer+e*.4,h(e*(W+.8),q)-.6,q]]],slate[(i*7+(e>0?2:0))%4]);
  }
  const head=-DROP+2.65, top=h(0,-.6)+1.1, count=30;
  for(let i=0;i<count;i++) k.box((w+1.2)/count-.02,top-head,.5,(i+.5-count/2)*(w+1.2)/count,head,-.38,slate[(i*5+(i>>2))%4]);
  k.box(w+1.3,.12,.7,0,top,-.4,0xb8b8b2).box(w,.14,2.4,0,head-.02,-1.4,0x54595b).box(w-1,.05,1.6,0,head-.08,-1.4,0xfff0cf,9).box(w,.25,2.6,0,-DROP-.25,-1.4,0x8d8a83);
  for(const e of [-1,1]) k.box(.3,3,2.4,e*W,-DROP-.2,-1.4,0x8f9190);
  k.box(w,2.8,.1,0,-DROP,-2.55,0x23292d); k.sub(0,-DROP,-2.45,0,q=>doors(q,6,1.3,2.5,0));
  roundel(k,-W-1.5,-1.1,h(-W-1.5,-1.1)-.4);
}
const signs={
  'Rustaveli':[4.7,.95,6.48,4.5,2.9],'Isani':[7.6,.72,3.12,.23],'Avlabari':[7.6,.89,5.6,1.6,.2],'300 Aragveli':[5.4,.95,4.45,1.03],
  'Gotsiridze':[9.2,.8,3.52,1.62],'Nadzaladevi':[6.4,.75,3.85,2.62],'Station Square-1':[11,1.15,4.28,3.96],'Liberty Square':[8,.95,4.28,2.03,.9],'Marjanishvili':[7.6,.8,5.75,3.6,0],'Akhmeteli Theatre':[12.6,1.5,4.45,.83]
};
function boardOf(st,[,,,,type,w]) {
  if(badges.has(st.name)) return type==='ramp' ? {badge:true,w:1.92,h:.42,y:2.68,v:-1.1+.12,u:-w/2-1.5} : {badge:true,w:1.92,h:.42,y:2.68,v:-LENGTH-.03};
  if(type==='bridge') return {red:true,w:2.12,h:.6,y:3.19,v:.53,u:3.9};
  if(below(type)||type==='court') return {red:true,w:2.12,h:.6,y:3.19,v:type==='court'?.13:-LENGTH-.02};
  const s=signs[st.name];
  return s ? {w:s[0],h:s[1],y:s[2],v:s[3],u:s[4]||0} : {red:true,w:Math.min(w-.2,3.4),h:.72,y:type==='gate'?3.73:3.11,v:type==='gate'?1.02:1.7};
}

function entrance(k,T,st,entry) {
  const [,x,z,a,type,w]=entry, y=T.at(x,z)+.3, line=stripe(st.line);
  k.at(x,z,a,y);
  if(type==='ramp') return ramp(k,T,x,z,a,w,y);
  if(type==='bridge') return k.sub(3.9,0,.4,0,q=>pylon(q,0,0));
  if(type==='court') { k.box(2,.5,.6,0,-.45,0,granite,1); return pylon(k,0,0); }
  if(below(type)) {
    stairwell(k,T,x,z,a,w,y,type==='covered'?.75:.95);
    if(badges.has(st.name)) return roundel(k,0,-LENGTH-.15,T.at(...offset(x,z,a,0,-LENGTH))+1.2-y);
    if(type==='stairs') return pylon(k,-LENGTH-.15,T.at(...offset(x,z,a,0,-LENGTH))+1.2-y);
    // Rounded glass shell on a sloped concrete base, open at the top step.
    const r=w/2-.1, foot=.75, arch=(d,s)=>Array.from({length:13},(_,i)=>{
      const t=i/12*Math.PI; return [r*s*Math.cos(t),foot+2.55*Math.sin(t)*(.35+.65*s),-d];
    });
    const rows=[0,1.4,2.8,4.2].map(d=>arch(d,1));
    for(let i=1;i<=6;i++) rows.push(arch(4.2+(LENGTH-3.9)*Math.sin(i/6*Math.PI/2),Math.max(.03,Math.cos(i/6*Math.PI/2))));
    k.quads(rows,0xffffff,0,true);
    for(const [i,row] of rows.entries()) if(i<9) for(let j=1;j<13;j++) k.beam(row[j-1],row[j],i?.05:.1,0xb9c0c0);
    for(const j of [3,6,9]) for(let i=1;i<rows.length;i++) k.beam(rows[i-1][j],rows[i][j],.045,0xb9c0c0);
    for(const e of [-1,1]) k.quads([[[e*(w/2+.55),-.5,.1],[e*(w/2+.55),-.5,-LENGTH-.3]],[[e*(w/2-.05),foot,.1],[e*(w/2-.05),foot,-LENGTH-.3]]],0xbdb9af,1);
    return pylon(k,-LENGTH-.15,.3);
  }
  if(type==='gate' && st.name==='Gotsiridze') { // Deep white porch in the long station wall.
    const plaster=0xe3e1da;
    for(const e of [-1,1]) k.box(1.5,4.3,3.9,e*(w/2+.95),-.7,-1.85,plaster);
    k.box(w+.6,3.6,.12,0,0,-3.3,0x27323a,5); doors(k,3,w/3-.1,2.7,-3.2);
    k.box(12.4,1,5.4,0,3.4,-1.1,0xd9d8d2).box(12.5,.08,5.45,0,3.36,-1.1,line);
    // Horizontal louvres to one side, pierced concrete blocks to the other.
    k.box(3.4,3.3,.2,-w/2-3.4,.1,-.6,0x3b4246);
    for(let h=.2;h<3.3;h+=.52) k.box(3.5,.2,.34,-w/2-3.4,h,-.5,plaster);
    k.box(3.4,3.3,.2,w/2+3.4,.1,-.6,0x4a4f50);
    for(let r=0;r<6;r++) { k.box(3.5,.14,.3,w/2+3.4,.1+r*.62,-.5,plaster); for(let i=0;i<6;i++) k.box(.16,.6,.3,w/2+1.85+i*.6+(r%2?.18:0),.12+r*.53,-.5,plaster); }
    return metroLetter(k,0,4.4,1.5,1.7);
  }
  if(type==='gate') { // Small stone pavilion over the escalator or footbridge.
    k.box(w+.6,4.1,1.9,0,-.7,-1,0xcfc7b7,1).box(w+1,.28,3.1,0,3.4,-.45,pale).box(w+1.05,.09,3.15,0,3.32,-.45,line);
    for(const e of [-1,1]) k.box(.22,4,.22,e*(w/2+.3),-.6,.85,steel);
    k.box(w,3,.1,0,0,-.02,0x1c262c); doors(k,2,w/2-.1,2.8,.06);
    k.box(Math.min(w-.1,3.5),.82,.2,0,3.68,.9,0xc5202c);
    return metroLetter(k,0,4.5,.82,1.2);
  }
  if(type==='portal' && !fronts[st.name] && st.name!=='Akhmeteli Theatre') {
    k.box(w+1,4.6,.5,0,-.7,.1,pale,1).box(w+1.4,.3,2.2,0,3.86,.9,0xd9d8d2).box(w,.8,.2,0,3.07,1.58,0xc5202c);
    doors(k,Math.max(2,Math.round(w/1.45)),(w-.3)/Math.max(2,Math.round(w/1.45)),3,.42); metroLetter(k,0,4.15,1.5,1.35);
  }
}

// The sunken round court at Tsereteli, with two stairs curving down inside it.
function roundCourt(k,T) {
  const [x,z,R]=court, y=T.at(x,z)+.3, deep=-3.5, full=Math.PI*2, rad=Math.PI/180;
  const flights=[[-166,-108,1],[-32,26,-1]], paving=0xcfc3ae;
  k.at(x,z,0,y); sector(k,.01,17,0,full,deep-.3,deep,0xb9b1a2,1);
  const wall=(from,to)=>{
    sector(k,12.8,13.2,from*rad,to*rad,deep,.95,granite,1); sector(k,12.7,13.3,from*rad,to*rad,.95,1.06,coping);
  };
  // Terraces between the flights, then the wall around the open middle.
  for(const [from,to] of [[-96,-44],[26,194]]) sector(k,13.2,17.1,from*rad,to*rad,deep,0,paving,1);
  wall(-166,-108); wall(-96,-44); wall(-32,26); wall(26,194);
  for(const [from,to,side] of flights) {
    for(let i=0;i<20;i++) {
      const s=(to-from)/20, b=side>0?from+i*s:to-(i+1)*s, top=deep*i/19;
      sector(k,13.2,16.9,b*rad,(b+s)*rad,Math.max(deep-.2,top-.6),top,i%2?0xbdb5a6:0xaea697,1);
    }
    const end=side>0?[to,to+12]:[from-12,from];
    sector(k,16.8,17.3,Math.min(from,end[0])*rad,Math.max(to,end[1])*rad,deep-.3,.95,granite,1);
    sector(k,16.7,17.4,Math.min(from,end[0])*rad,Math.max(to,end[1])*rad,.95,1.06,coping);
  }
  sector(k,16.8,17.35,-96*rad,-44*rad,-1.5,.95,granite,1); sector(k,16.8,17.35,50*rad,166*rad,-1.5,.95,granite,1);
  sector(k,.01,5.6,0,full,deep,-2.9,granite,1); sector(k,.01,4.6,0,full,-2.9,-2.4,coping,1);
  k.lathe([[4.1,0],[3.2,.5],[1.5,.8],[0,.9]],0,-2.4,0,0x66754e,20);
  k.sub(0,deep,12.72,Math.PI,q=>{q.box(9,3.1,.3,0,0,0,0x2b3338); doors(q,6,1.4,2.9,.2); metroLetter(q,0,3.2,.1,1.1);});
  // Small round basin beside the court.
  k.at(-2645,332.9,0,T.at(-2645,332.9)+.2); sector(k,5.4,6,0,full,-.6,.55,coping,1); sector(k,.01,5.4,0,full,-.6,.3,0x5f93a3,5);
  k.lathe([[0,0],[1.1,0],[.5,.5],[.35,1.2],[1.2,1.5],[0,1.5]],0,.3,0,granite,16,1);
}

// The planted court between the two subway stairs beside the Sports Palace.
function sunkenGarden(k,T) {
  const [x,z,a,W,L]=garden, y=T.at(x,z)+.3, deep=-3.4, h=(u,v)=>T.at(...offset(x,z,a,u,v))+.3-y;
  k.at(x,z,a,y).box(2*W,.3,2*L,0,deep-.3,0,0xaaa498,1).box(3.6,.35,24,2.6,deep,-1,0x64734c);
  for(const e of [-1,1]) for(let j=0;j<9;j++) {
    const v=(j-4)*4, t=h(e*W,v)+.9; k.box(.35,t-deep,4.02,e*W,deep,v,granite,1).box(.5,.1,4.02,e*W,t,v,coping);
  }
  for(const e of [-1,1]) {
    const t=h(0,e*L)+.9; k.box(2*W+.3,t-deep,.35,0,deep,e*L,granite,1).box(2*W+.5,.1,.5,0,t,e*L,coping);
    k.sub(0,deep,e*(L-.2),e>0?Math.PI:0,q=>{q.box(6.4,2.9,.1,0,0,0,0x2b3338); doors(q,4,1.45,2.7,.1);});
  }
  for(let i=0;i<7;i++) k.lathe([[0,0],[.75,.3],[.95,.9],[.6,1.6],[0,1.9]],2.4+(i%2)*.7,deep+.3,-11+i*3.4,i%3?0x4d7a35:0x6c8f3f,9);
}

function platform(k,T,f,y,didube) {
  const [x,z]=f[0];
  k.at(x,z,0,y).poly([f],.55,y-.55,0x999a96,0,didube?0x6d7173:0xb9b5a9,0);
  k.edges(f,(cx,cz,l,a)=>{
    if(l<10)return;
    k.at(cx,cz,a,y).box(l,.07,.35,0,0,-.35,0xb5713c).box(l,.08,.1,0,0,-.7,0xfbc138);
    const count=Math.ceil(l/11);
    for(let i=0;i<count;i++) {
      const u=((i+.5)/count-.5)*l, base=T.at(...offset(cx,cz,a,u,-.9))-y-.5;
      k.box(.6,-base-.5,.6,u,base,-.9,0x908c82);
    }
  });
}
// Folded concrete canopy on one row of brown tiled piers, above dark paving
// with scattered yellow squares.
function didubeCanopy(k,y) {
  const x=-3329.5, from=-2219, to=-2084, section=[[-5.6,4.75],[-5.4,4.3],[-1.1,3.35],[1.1,3.35],[5.4,4.3],[5.6,4.75],[0,4.35],[-5.6,4.75]];
  k.at(x,0,0,y).quads([from,to].map(z=>section.map(([u,h])=>[u,h,z])),0xcfc9ba,1);
  for(const z of [from,to]) k.quads([section.slice(0,4),[[-5.6,4.75],[0,4.35],[0,4.35],[5.6,4.75]]].map((r,i)=>i?r.map(p=>[...p,z]):[[-5.4,4.3,z],[-1.1,3.35,z],[1.1,3.35,z],[5.4,4.3,z]]),0xbdb7a9);
  for(let z=from+4;z<to;z+=8) k.box(.75,2.3,1.25,0,0,z,0x9a5836,3).box(.75,1.2,1.25,0,2.3,z,0xd9d3c4).box(.7,.45,2.6,0,0,z+4,0xd5d6d1);
  for(let i=0;i<150;i++) { const h=(i*7919)%97; if(h<52) k.box(.8,.025,.8,(i%2?1:-1)*(1.4+(h%3)*.8),0,from+4+(i/150)*(to-from-8),0xb9ae38); }
  for(const u of [-2.6,2.6]) for(let z=from+3;z<to;z+=6) k.box(.12,.06,2.4,u,3.62,z,0xfff3d8,9);
}
// One long blue roof spans both platforms and tracks at Gotsiridze.
function gotsiridzeRoof(k,T,y) {
  const L=61, W=9.5, a=.81, x=-2983.9, z=-1427.55, blue=0x2f64a3;
  k.at(x,z,a,y);
  const arc=(v,d=0)=>Array.from({length:9},(_,i)=>{const u=(i/8*2-1);return [u*W,6.5-1.1*u*u-d,v];});
  k.quads([arc(-L),arc(L)],blue,2).quads([arc(-L,.2),arc(L,.2)],0x57b3c4);
  for(let v=-L;v<=L;v+=3) { const p=arc(v,.1); for(let i=1;i<9;i++) k.beam(p[i-1],p[i],.08,0x8fd0da,4); }
  for(const e of [-1,1]) {
    k.box(.3,.5,2*L,e*W,5.05,0,0xe7ebea);
    for(let v=-L+6;v<=L-2;v+=6) {
      const ground=T.at(...offset(x,z,a,e*(W-.3),v))-y-.6;
      k.box(.32,5.4-ground,.32,e*(W-.3),ground,v,0xe7ebea);
      if(v<L-26) for(let h=.3;h<2.6;h+=.42) k.box(.12,.2,6,e*(W-.1),h,v+3,0xd8dfdf);
    }
    // White louvred ticket halls by the entrances, with rounded corners.
    k.box(4.4,6,17,e*(W-2.6),-1.3,L-12,0xe6e5de).cyl(2.2,2.2,6,e*(W-2.6),-1.3,L-20.5,0xe6e5de,18);
    for(let h=.2;h<3;h+=.55) k.box(.14,.26,5.4,e*(W-.35),h,L-6.4,0xf2f1ea);
  }
  for(const u of [-6.2,6.2]) for(let v=-L+4;v<L;v+=8) k.box(.12,.06,3,u,5.5,v,0xfff3d8,9);
}

// Two tracks run either side of the island at Didube and between the
// two side platforms at Gotsiridze. Use one elevation for each station.
function surfaceStations(k,T) {
  const level=fs=>Math.max(...fs.flat().map(p=>T.at(...p)))+2.4;
  const didube=level([platforms[0]]), gotsi=level(platforms.slice(1));
  platforms.forEach((f,i)=>platform(k,T,f,i?gotsi:didube,!i));
  didubeCanopy(k,didube); didubeBridge(k,T,didube); gotsiridzeRoof(k,T,gotsi);
  function track(x,z,X,Z,y) {
    const length=Math.hypot(X-x,Z-z), angle=Math.atan2(X-x,Z-z);
    k.at(x,z,angle,y);
    k.box(3.3,.52,length,0,-1.68,length/2,0x827e75,1);
    for(const sign of [-1,1]) k.box(.11,.16,length,.76*sign,-1.04,length/2,steel);
    for(let u=.4;u<length;u+=.85) k.box(2.48,.14,.22,0,-1.16,u,0x584e42);
    for(let u=5;u<length;u+=12) {
      const base=T.at(...offset(x,z,angle,0,u))-y-.45;
      k.box(1.3,-base-1.68,1.2,0,base,u,0x89867d);
    }
  }
  track(-3335.5,-2236.8,-3335.6,-2079.8,didube);
  track(-3324.13,-2236.96,-3324.29,-2079.8,didube);
  track(-3029.4,-1468.1,-2941.12,-1384.22,gotsi);
  track(-3026.5,-1471.13,-2938.19,-1387.26,gotsi);
  train(k,-3335.55,-2196,-.0006,didube+.05,4);
  train(k,-3024,-1463,Math.atan2(88.28,83.88),gotsi+.05,4);
}

export function buildMetro(k,T) {
  stationArt(k);
  for(const st of stations) {
    halls[st.name]?.(k,T,st); fronts[st.name]?.(k,T,st);
    for(const entry of st.entries) entrance(k,T,st,entry);
  }
  buildAreas(k,T); roundCourt(k,T); sunkenGarden(k,T); rustaveliSquare(k,T); surfaceStations(k,T);
  for(const [,height,f] of buildings) {
    const levels=f.map(p=>T.at(...p)), y=Math.min(...levels)-.6;
    k.at(...f[0],0,y).poly([f],Math.max(...levels)+height-y,y,0xc7bcac,1,0x888988);
    k.facade(f,Math.max(...levels),[{bay:3.3,w:1.85,h:1.9,y:.75,n:Math.round(height/3.6),fh:3.6,c:pale}],3.4);
  }
  for(const [,x,z,a] of shelters) {
    k.at(x,z,a).box(5,.18,1.9,0,2.83,0,steel).box(5,.14,.1,0,2.69,.9,0x338673)
      .box(4.7,2.3,.07,0,.42,-.81,glass,5).box(3.4,.14,.48,0,.76,-.32,brass);
    for(const u of [-2.36,0,2.36]) k.box(.11,3.6,.12,u,-.76,-.78,steel);
    for(const u of [-1.45,1.45]) k.box(.12,1.1,.42,u,-.34,-.32,steel);
  }
}

// One atlas and one draw call for all boards: white on red for street stairs,
// blue lettering without a panel for the station buildings.
export function metroBoards(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const ctx=canvas.getContext('2d'), pos=[], uv=[], drawn=new Map();
  ctx.textAlign='center'; ctx.textBaseline='middle';
  let small=0, large=0;
  function slot(st,board) {
    const key=st.name+(board.red||board.badge);
    if(drawn.has(key)) return drawn.get(key);
    let r;
    if(board.red || board.badge) {
      r=[(small%4)*512,Math.floor(small/4)*148,512,148]; small++;
      ctx.fillStyle=board.badge?'#1f5b93':'#c5202c'; ctx.fillRect(...r); ctx.fillStyle='#ffffff';
      ctx.font='bold 58px sans-serif'; ctx.fillText(st.ka,r[0]+256,r[1]+50,492);
      ctx.font='40px sans-serif'; ctx.fillText(st.name.toUpperCase(),r[0]+256,r[1]+114,492);
    } else {
      r=[(large%2)*1024,2048-124*(1+Math.floor(large/2)),1024,120]; large++;
      ctx.fillStyle=st.name==='Liberty Square'?'#ffffff':'#1f3fa8'; // White on the dark mall glass.
      ctx.font='bold 74px sans-serif';
      ctx.fillText(st.name==='Rustaveli'?st.ka:st.ka+'  '+st.name.toUpperCase(),r[0]+512,r[1]+62,1010);
    }
    drawn.set(key,r); return r;
  }
  for(const st of stations) for(const entry of st.entries) {
    const [,x,z,a]=entry, b=boardOf(st,entry), r=slot(st,b), y=T.at(x,z)+(st.hall||fronts[st.name]?.length?.25:.3);
    // Street signs can be read from both sides.
    for(const back of b.badge||b.red&&(below(entry[4])||['court','bridge'].includes(entry[4]))?[0,1]:[0]) for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      const [X,Z]=offset(x,z,a,(b.u||0)+(back?.5-s:s-.5)*b.w,b.v-(back?.26:0));
      pos.push(X,y+b.y+t*b.h,Z);
      uv.push((r[0]+2+s*(r[2]-4))/2048,1-(r[1]+r[3]-2-t*(r[3]-4))/2048);
    }
  }
  for(const [ka,en,x,z,a,up,w,colour,ground,v] of areaBoards) {
    const r=[(small%4)*512,Math.floor(small/4)*148,512,148], y=T.at(x,z)+up; small++;
    ctx.fillStyle=ground; ctx.fillRect(...r); ctx.fillStyle=colour;
    ctx.font='bold 62px sans-serif'; ctx.fillText(ka,r[0]+256,r[1]+48,492); ctx.font='bold 46px sans-serif'; ctx.fillText(en,r[0]+256,r[1]+110,492);
    for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      const [X,Z]=offset(x,z,a,(s-.5)*w,v);
      pos.push(X,y+t*w*.289,Z);
      uv.push((r[0]+2+s*508)/2048,1-(r[1]+146-t*144)/2048);
    }
  }
  const g=new THREE.BufferGeometry(), map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,toneMapped:false,transparent:true,depthWrite:false}));
}
