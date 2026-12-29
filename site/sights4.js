// Hotels, sports buildings, the airport and the business complex above Sololaki. See sights.js for the list and
// README.md for the photographs.
import * as THREE from 'three';
import {outlines as O} from './data/sights.js';
import {write} from './venues.js';
import {pane} from './mirtskhulava.js';
import {PI,TAU,STONE,ROOF,BRICK,BAND,GLASS,ink,glazing,concrete,white,steel,gold,top,foot,rect,disc,shape,prism,plate,around,row,posts,sheet,noise,bush,grow,slope,sides,ribs,bands,windows,hoop,onion,rounded} from './sightkit.js';

// ---- Business complex of Bidzina Ivanishvili above Sololaki (Shin Takamatsu) ----
// The mapped low building stays below, because streets run under it; the towers and halls stand on and around it.
const IVAN=[-1868,4696];
function ivanishvili(k,T,near) {
  const B=520, metal=0xc3cacd, pale=0xe4e8e8, green=0x5b9d98, dark=0x5a6468;
  const drum=(x,z,r,h,cap,c=metal)=>{ k.at(x,z,0,B);
    if(near) { for(let y=1.2;y<h;y+=1.2) k.add(new THREE.CylinderGeometry(r+.07,r+.07,.14,22,1,true).translate(0,y,0),0x99a3a7); if(cap) for(let i=0;i<14;i++) k.sub(0,h,0,i*TAU/14,q=>q.box(.16,cap,.16,0,0,r*.86,pale)); return; }
    k.cyl(r,r,h+6,0,-6,0,c,26); if(cap) { k.cyl(r*.8,r*.8,cap,0,h,0,0x8fb4b8,18,GLASS).cyl(r*.95,r*.95,.5,0,h,0,pale,24).cyl(r*.95,r*.95,.5,0,h+cap,0,pale,24).cyl(r*.9,r*.9,.35,0,h+cap*.55,0,pale,24); for(let i=0;i<8;i++) k.sub(0,h,0,i*PI/4,q=>q.box(.45,cap,.45,0,0,r*.86,pale)); }
  };
  drum(-1917.5,4702.5,8.2,31,11.5); drum(-1911.5,4685.5,6,25.5,6); drum(-1861.5,4683,3.4,27,6,pale); drum(-1853.5,4684,2.5,22,5); drum(-1925.5,4711,4.6,11);
  const H=(u,v)=>[-1909.5+u*24.5,B+20+6.6*Math.sin(PI*(.12+.72*(1-v)))+(v<.02 ? .3 : 0),4670.5+v*52];
  if(near) {
    for(let i=0;i<=8;i++) k.at(0,0,0,0).beam([-1909.5+i*24.5/8,B+22.6,4671],[-1909.5+i*24.5/8,B+27,4690],.09,0x8f999d,4);
    k.at(-1896.5,4674.4,0,B); k.sub(0,0,0,PI,q=>{ ribs(q,20,9.5,14,1.7,.13,.3,.1,pale); for(let f=0;f<5;f++) q.box(20.4,.13,.3,0,9.5+f*3,.1,pale); });
    for(let i=0;i<30;i++) k.at(-1827,4692,i*TAU/30,B).box(.13,16.6,.13,0,9,15.6,0x3f7a77);
    for(let i=0;i<32;i++) k.at(-1766.7,4705.7,i*TAU/32,B).beam([0,1.6,9.2],[0,8.6,15.6],.09,0x7ea9a6,4);
    return;
  }
  // Steel panels over the walls of the low building; the streets keep their openings
  sides(k,grow(O.ivanLow[0],1.15),B,(q,l,i)=>{ if(l<1) return; const lane=[[-1913.3,4671.5],[-1915,4683],[-1875,4673.3],[-1846.5,4675]].some(([x,z])=>Math.hypot(q.o.x-x,q.o.z-z)<6.5), y=lane ? 5.4 : Math.max(-9,T.at(q.o.x,q.o.z)-B-1), t=8.9; q.box(l>30 ? l-4 : l+.3,t-y,.25,0,y,0,metal); if(!lane) pane(q,l*.88,1.7,0,5.2,.14,0x4f7078); q.box(l+.4,.5,.6,0,t-.3,.1,pale); });
  // Main hall under a vaulted roof of white ribs; its glass front leans over the city
  k.at(0,0,0,0).quads(Array.from({length:15},(_,j)=>[0,1].map(u=>H(u,j/14))),0xe9ecec,ROOF); k.quads(Array.from({length:15},(_,j)=>[1,0].map(u=>{ const p=H(u,j/14); return [p[0],p[1]-.7,p[2]]; })),0x9aa4a8);
  for(let i=0;i<=12;i++) { const a=H(0,i/12), b=H(1,i/12); k.beam([a[0],a[1]+.15,a[2]],[b[0],b[1]+.15,b[2]],.2,pale,4); }
  k.at(-1897.2,4697,0,B); k.box(20.5,15,45,0,8,0,0x7fa3a8,GLASS); prism(k,[[-26,24],[-22.2,8],[-20,8],[-20,24]],20.5,0,0x7fb0b0,GLASS); k.box(19,4,40,0,22,-1,0x7fa3a8,GLASS);
  for(let f=0;f<4;f++) k.box(23,.9,47,0,9+f*3.9,1,pale); k.box(3,28,3,8.5,-4,22,green,GLASS);
  // Lower wing with open galleries, reaching towards the glass cylinder
  k.at(-1866,4693,0,B); k.box(40,11,20,0,8.5,0,0x6f7f85,GLASS); for(let f=0;f<4;f++) k.box(43,1.1,23.5,0,8.6+f*3.6,0,pale); posts(41,4.1,u=>{ for(const s of [-1,1]) k.box(.4,11,.4,u,8.6,s*11,metal); });
  k.box(13,3.2,13,-2,19.5,-3,0x7c9298,GLASS); for(let i=-2;i<=2;i++) k.box(.4,5,13.6,-2+i*3.1,19.5,-3,pale);
  // Green glass cylinder with the sphere inside
  k.at(-1827,4692,0,B); k.lathe([[15.6,9],[15.6,25.6]],0,0,0,0,32,0,true); k.add(new THREE.SphereGeometry(6.3,18,12).translate(1,15.6,4),0x9fc7c4); for(const y of [9,14.4,20,25.4]) k.add(new THREE.CylinderGeometry(15.75,15.75,.45,32,1,true).translate(0,y,0),pale); k.cyl(15.6,15.6,.4,0,8.7,0,0xb9c0c0,32); k.add(new THREE.RingGeometry(9,15.7,32).rotateX(-PI/2).translate(0,25.9,0),0xd2d8d8);
  for(let i=0;i<8;i++) k.sub(0,0,0,i*PI/4+.2,q=>q.box(.35,16.8,.35,0,9,15.5,pale));
  k.cyl(.9,.9,15,-9,-6,14,metal,10).cyl(.9,.9,15,8,-6,14,metal,10);
  // Helicopter pad: a glass saucer
  k.at(-1766.7,4705.7,0,B); k.cyl(8.4,8.4,8,0,-6,0,0xd7dbda,24).lathe([[8.6,1.2],[9.4,1.5],[16,8.8]],0,0,0,green,28,GLASS).cyl(17.4,16.2,.9,0,8.7,0,pale,36).cyl(17,17,.12,0,9.6,0,0xb4babb,36);
  k.add(new THREE.RingGeometry(7.4,8,36).rotateX(-PI/2).translate(0,9.76,0),0xf5f5f0).box(.7,.04,6,-1.8,9.72,0,0xf5f5f0).box(.7,.04,6,1.8,9.72,0,0xf5f5f0).box(3.6,.04,.7,0,9.72,0,0xf5f5f0);
}

// ---- Chess Palace in Vera Park: two storeys between broad white slabs ----
const CHESS=[-2690.1,2426.8,-.2136];
function chess(k,T,near) {
  const c=0xeeebe2, c2=0xd9d3c4, B=440.4; k.at(...CHESS,B); // the entrance looks west (-x)
  // Screens of the long and short sides: from u to u+l, on both storeys
  const screens={0:[[-7.5,14]],1:[[-14,20],[14,18]],2:[[7.5,14]],3:[[-14.5,17]]};
  if(near) { around(k,30.2,49.4,(q,l,d,i)=>{ for(const [u,w] of screens[i]) for(const y of [.2,4.7]) for(let r=0;r<6;r++) row(w-.6,.62,(x,j)=>{ if((r+j)%2) pane(q,.4,.36,u+x,y+.35+r*.52,d+.3,0x2a2c2c,0); });
      row(l-.6,2.6,u=>{ for(const y of [.2,4.7]) q.box(.1,3.5,.14,u,y,d-.05,0x3a4043); }); });
    k.sub(-18.4,0,0,-PI/2,q=>{ for(let r=0;r<3;r++) q.box(55,.05,.05,0,5+r*.32,0,ink); posts(55,2.2,u=>q.box(.06,1,.06,u,4.7,0,ink)); }); k.sub(-15.2,0,4.5,-PI/2,q=>{ q.box(2.4,2.5,.12,0,.1,.05,0xe6e8e6).box(1,2.2,.14,-.55,.2,.06,glazing).box(1,2.2,.14,.55,.2,.06,glazing); write(q,'ჭადრაკის სასახლე','#4b4437',null,0,3.1,.15,6,.55); });
    return;
  }
  k.box(30,3,49.2,0,-2.9,0,c2).box(33,.5,52.6,0,-.4,0,0xbdb8ac); k.box(29.8,8.6,49,0,0,0,0x5b6d74,GLASS);
  around(k,30.2,49.4,(q,l,d,i)=>{ for(const [u,w] of screens[i]) for(const y of [.2,4.7]) q.box(w,3.5,.5,u,y,d,c); posts(l-1,8,u=>q.box(.6,8.6,.6,u,0,d+.05,c)); });
  k.box(36.8,.85,56,0,3.85,0,c).box(36.6,1.3,56.5,0,8.3,0,c).box(35,.1,55,0,9.6,0,0xa19d94);
  k.poly([O.chessTop[0]],4.6,B+8.6,0xd8d3c6,0,0x8f8c86,0); hoop(k,O.chessTop[0],B+12.5,.8,.35,c);
}

// ---- Stamba Hotel, a former publishing house on Kostava Street ----
const STAMBA=[-2676,2689,-.7];
function stamba(k,T,near) {
  const c=0xe6e1d3, dark=0x3c4447, brick=0x8f5342, B=446.6, H=23.4;
  const fronts=[[[-2700,2665.4],[-2653.4,2704.7]],[[-2653.4,2704.7],[-2617.1,2735.8]]];
  for(const [a,b] of fronts) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]), rot=Math.atan2(-(b[1]-a[1]),b[0]-a[0])+PI; k.at((a[0]+b[0])/2,(a[1]+b[1])/2,rot,B); // +z looks at the street
    const n=Math.round(l/5.1), s=l/n;
    for(let i=0;i<n;i++) { const u=(i+.5-n/2)*s;
      if(near) { for(let f=0;f<5;f++) { for(const x of [-1.3,0,1.3]) k.box(.08,3.1,.1,u+x,4.3+f*3.85,-.12,dark); k.box(s-1,.08,.1,u,5.9+f*3.85,-.12,dark); }
        const ivy=noise(i,l)*13; for(let j=0;j<ivy*2;j++) k.add(new THREE.IcosahedronGeometry(.4+noise(j,i)*.35,0).scale(1,1,.55).translate(u+s/2+(noise(i,j)-.5)*1.7,.6+j*.5,.3),j%3 ? 0x5f7a3f : 0x7d8d45); }
      else { pane(k,s-1,3.5,u,.1,-.28,ink); for(let f=0;f<5;f++) pane(k,s-1,3.1,u,4.3+f*3.85,-.28,0x6f93a8); }
    }
    if(!near) { k.box(l,H,.6,0,-3,-.62,dark); posts(l-1,s,u=>k.box(1.15,H+3,.9,u,-3,-.3,c)); k.box(l+.6,1.6,1.6,0,H-.6,-.4,c).box(l+.8,.4,2,0,H+.9,-.3,c); }
    else if(a===fronts[0][0]) { k.box(13,.35,1.9,2,4.95,.95,0x7a3a2f); for(const x of [-3.5,2,7.5]) k.beam([x,5.2,1.8],[x,7.4,0],.06,ink); write(k,'STAMBA','#f2efe6',null,2,5.35,1.6,8,1.3); }
  }
  if(!near) { const inward=ring=>ring.map(p=>fronts.some(f=>f.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<.3)) ? [p[0]-.84,p[1]+1] : p);
    k.poly([inward(O.stamba1[0])],H+4,B-4,brick,BRICK,0x8c8a84,0); k.poly([inward(O.stamba2[0])],H+4,B-4,brick,BRICK,0x9a978f,0);
    // Red framed glass roofs over the western wing
    k.at(-2726,2719,-.7+PI/2,B+H).box(66,.5,10,0,0,0,0x7d3b31); row(66,5.5,u=>k.box(4.3,1.4,7,u,.4,0,0x9fb6bd,GLASS)); k.at(-2684,2697,-.7,B+H).box(24,2.6,7,0,0,0,0x77858a,GLASS); }
  for(const ring of [O.stamba1[0],O.stamba2[0]]) sides(k,ring,B,(q,l)=>{ // courtyard walls in brick with steel windows
    const x=q.o.x, z=q.o.z, street=fronts.some(([a,b])=>Math.abs((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1])<1); if(street) return;
    row(l,4.4,u=>{ for(let f=0;f<5;f++) if(near) q.box(.08,2.2,.1,u,2.2+f*4.1,.05,ink).box(2.8,.08,.1,u,3.4+f*4.1,.05,ink).box(3.1,.22,.3,u,1.9+f*4.1,.1,0x6f4236); else pane(q,2.8,2.3,u,2.2+f*4.1,.04,0x6f93a0); });
  },8);
}

// ---- Sheraton Grand Tbilisi Metechi Palace ----
const METECHI=[268,4572];
function metechi(k,T,near) {
  const c=0xe4dac4, c2=0xf1ebdd, B=436, S=3.35, H=9*S+4; const main=O.met1[0], low=O.met2[0];
  if(!near) {
    k.poly([main],H+8,B-8,c,0,0xb9b3a6,0); k.poly([low],8+7.4,B-8,c,0,0xb7b2a7,0); hoop(k,low,B+6.6,1.2,1.3,c2); hoop(k,main,B+H-.6,1.5,1.7,c2);
    k.poly([O.met3[0]],10,B+H-.5,0x9ab0b6,GLASS,0xc6cfd0,0); k.at(262.7,4582.3,0,B+H).cyl(4.4,4.4,10,0,0,0,c2,18).cyl(5.4,5.4,.8,0,10,0,c2,18).cyl(3,4.6,1.2,0,10.8,0,0x9ab0b6,18,GLASS);
    // Solar panels on the low block
    const [px,pz]=[300,4562]; k.at(px,pz,-.785,B+7.5); for(let i=0;i<5;i++) for(let j=0;j<4;j++) k.add(new THREE.BoxGeometry(6.2,.12,4.2).rotateX(.16).translate((i-2)*6.9,.7,(j-1.5)*5.4),0x2c3b52,GLASS);
    k.at(300,4614,-.785,B-1.6).box(20,.6,12,-4,5.2,2,c2); for(const u of [-12,4]) k.box(.7,5.6,.7,u,-.4,6,c2);
  }
  sides(k,main,B,(q,l,i)=>{ if(l<7) return;
    row(l-1.4,3.7,(u,j)=>{ for(let f=0;f<9;f++) { const y=3.6+f*S; if(!near) pane(q,2.1,1.9,u,y+.55,.06,0x5f7f92); else { q.box(2.9,.95,1.1,u,y-.2,.5,c2); if((j+f)%5===2) q.box(.9,1.5,.5,u+.5,y+.8,.35,0x9c8f7c); q.box(.1,1.9,.1,u,y+.55,.07,0xdcdcd4); } } });
    if(!near) { for(let f=0;f<=9;f+=3) q.box(l+.4,.45,.7,0,3+f*S,.2,c2); for(const s of [-1,1]) q.box(1.1,H,1.3,s*(l/2-.55),0,.3,c2); }
  });
  sides(k,low,B,(q,l,i)=>{ if(l<8) return; if(!near) pane(q,l-1.6,3.6,0,.4,.05,0x50666f); else { ribs(q,l-1.6,.4,3.6,2.6,.2,.3,.1,c2); } });
  if(near) { k.at(247,4610.2,-.01,B+H-4.6); write(k,'Sheraton Grand','#ffffff','#5a2f3c',0,0,1.5,15,2.4); }
}

// ---- Tbilisi International Airport: departures and arrivals under white curved roofs ----
const DEP=[12030.2,6725.4,-.758], ARR=[11946.3,6644.4,-.758]; // -z is the road side, +z the apron
const shell=(k,L,W,y,rise,over,c)=>{ // an arched roof with a thick white edge
  const f=(u,v,d)=>[(u-.5)*(L+over),y+rise*Math.sin(PI*(.18+.6*v))-d,(v-.5)*W], P=(d,flip)=>Array.from({length:13},(_,j)=>[0,.5,1].map(u=>f(flip ? 1-u : u,j/12,d)));
  k.quads(P(0),c,ROOF).quads(P(1.6,true),0xc9cdcc); for(const s of [0,1]) k.quads([0,1.6].map(d=>Array.from({length:13},(_,j)=>f(s,s ? 1-j/12 : j/12,d))),0xf4f4f0);
  for(const v of [0,1]) k.quads([0,1.6].map(d=>[0,.5,1].map(u=>f(v ? u : 1-u,v,d))),0xf4f4f0); return (x,z)=>f(x/(L+over)+.5,z/W+.5,0)[1];
};
function airport(k,T,near) {
  const glass=0x7fa7a0, pale=0xf0f1ee, red=0xa8262e;
  for(const [at,L,W,B,H,rise,name] of [[DEP,127,80,477.4,10.6,5.4,0],[ARR,86,84,477.4,8.6,3.6,1]]) {
    k.at(...at,B);
    if(near) {
      k.sub(0,0,-W/2-1.2,PI,q=>{ ribs(q,L-4,0,H,2.1,.13,.45,.55,pale); for(let y=2.6;y<H;y+=2.6) q.box(L-4,.12,.3,0,y,.5,pale); });
      k.sub(0,0,W/2-.4,0,q=>{ ribs(q,L-4,4,H-3,2.7,.13,.3,.4,0x788285); q.box(L-3,.14,.3,0,7,.4,0x788285); });
      if(!name) k.sub(0,H+2.5,-W/2-5.8,PI,q=>{ write(q,'TBILISI INTERNATIONAL AIRPORT','#c22b30',null,0,2,.2,58,2.5); write(q,'თბილისის საერთაშორისო აეროპორტი','#5a3b32',null,0,.3,.2,44,1.6); }); else k.sub(0,H+1.4,-W/2-5.4,PI,q=>write(q,'ARRIVALS · ჩამოფრენა','#c22b30',null,0,1,.2,26,1.8));
      for(const u of name ? [-22,22] : [-38,0,38]) k.sub(u,0,-W/2-3.4,PI,q=>{ for(const x of [-1.5,1.5]) q.box(2.8,2.7,.1,x,.1,1.95,0x8fa9ad,GLASS); q.box(.12,2.7,.14,0,.1,1.98,ink); });
      continue;
    }
    k.box(L,H+4,W-2,0,-5,0,0xd9dcd9).box(L-2,H-2,W,0,0,0,glass,GLASS); prism(k,[[-W/2-.8,-1],[-W/2-2.4,H+.6],[-W/2+2,H+.6],[-W/2+2,-1]],L-2,0,glass,GLASS);
    const y=shell(k,L,W+(name ? 11 : 12),H-.4,rise,4,0xe9ebe9);
    if(!name) for(const [x,z] of [[-20,-6],[2,-3],[24,0]]) { const n=12, a=[], b=[]; for(let i=0;i<=n;i++) { const t=i/n, w=2.6*Math.sin(PI*t), v=z+(t-.5)*36, u=x+(t-.5)*13; a.push([u-w,y(u,v)+.12,v]); b.push([u+w,y(u,v)+.12,v]); } k.quads(a.map((p,i)=>[p,[(p[0]+b[i][0])/2,p[1]+.9*Math.sin(PI*i/n),p[2]],b[i]]),0x4a6470,GLASS); }
    else for(let i=0;i<4;i++) k.box(9,1.4,6,-27+i*18,y(0,6)-.4,6,0xc4c8c7);
    for(const u of name ? [-22,22] : [-38,0,38]) k.box(9.5,5.6,4,u,0,-W/2-3.2,red).box(7,3.2,4.1,u,0,-W/2-3.2,0x3c4a4e);
    k.box(L-10,.35,5,0,4.6,-W/2-3,pale); posts(L-14,(L-14)/(name ? 5 : 8),u=>k.cyl(.3,.3,H+1.2,u,0,-W/2-4.6,pale,8));
  }
  // Air bridges on the apron side of departures, well above the ground
  for(const u of [-54,-9,42]) { k.at(...DEP,474.6).sub(u,0,49.5,0,q=>{ if(near) { for(const s of [-1,1]) row(18,1.8,v=>q.box(.08,1.5,1.3,s*1.72,6.1,v,0x5b7a86)); return; } q.box(3.4,3.2,19,0,5.2,0,0xe3e5e3).box(5,4,4.6,0,4.8,10.4,0xd4d7d6); q.cyl(.45,.45,6,2.9,-.6,7,0x8a9092,8).cyl(.45,.45,6,-2.9,-.6,7,0x8a9092,8).box(7,.6,.8,0,4.7,7,0x8a9092); }); }
}

// ---- Old airport building of 1952: arcades, a pedimented portico and a golden lantern ----
const OLD=[11518.3,6210.7,-.745]; // -z looks at the forecourt
function oldAirport(k,T,near) {
  const c=0xd6c7a6, c2=0xe4d8bb, glass=0xd3b13f, B=481.6, cs=k.cs; k.cs=6; k.at(...OLD,B);
  // walls: [middle u, face v, turned, length, arches, arch width, arch height]
  const arcades=[[-36,-4.6,PI,36,10,2.5,6.3],[37,-2.6,PI,35,10,2.5,6.3],[1,-17.65,PI,35,9,2.9,7.6],[-39.5,13,0,31,9,2.6,6.3],[37.5,15.2,0,34,10,2.6,6.3],[-17.25,-11,-PI/2,12,3,2.9,7.6],[19.25,-10,PI/2,13,3,2.9,7.6],[1.5,16.45,0,20,5,2.8,7.4]];
  for(const [u,v,a,l,n,w,h] of arcades) k.sub(u,0,v,a,q=>{ const s=l/n, open=v===-17.65 || Math.abs(a)===PI/2; for(let i=0;i<n;i++) { const x=(i+.5-n/2)*s;
    if(near) { q.frame(w,h,.32,.3,x,.9-(open ? .8 : 0),0,c2).box(s-w-.7,.35,.5,x+s/2,h-w/2+.6-(open ? .8 : 0),.05,c2); if(!open) { q.box(.07,h-.5,.08,x-w/6,.9,.1,0x4c4632).box(.07,h-.5,.08,x+w/6,.9,.1,0x4c4632); for(let y=2.2;y<h;y+=1.4) q.box(w-.2,.06,.08,x,y,.1,0x4c4632); } }
    else q.arch(w,h,x,open ? .1 : .9,.06,open ? 0x55492f : glass,0); } });
  if(near) { for(const [u,v,l] of [[-37,-4.4,37],[37,-2.4,36],[-39,12.8,32],[38,15,36]]) row(l,.55,x=>k.box(.22,.8,.22,u+x,10.3,v,c2)); for(const s of [-1,1]) k.sub(s*13,14.4,-9,0,q=>row(3,.5,x=>q.box(.2,.7,.2,x,0,0,c2))); k.cs=cs; return; }
  k.box(38.4,12,17.4,-37,-2,4.3,c).box(38,12,17.6,37.6,-2,6.4,c).box(36.4,13.6,34,1,-2,-.6,c);
  for(const [u,v] of [[-54.2,4.9],[53.9,5.7]]) { k.cyl(6.2,6.2,12,u,-2,v,c,8).cyl(6.7,6.7,.5,u,9.8,v,c2,8); for(let i=0;i<8;i++) k.sub(u,0,v,i*PI/4+PI/8,q=>q.arch(2.4,6.3,0,.9,5.8,glass,0)); }
  for(const [u,v,w,d] of [[-37,4.3,39,18],[37.6,6.4,38.6,18.2]]) { k.box(w,.5,d,u,9.7,v,c2); for(const s of [-1,1]) k.box(w,.18,.4,u,11.1,v+s*(d/2-.3),c2); k.box(w-3,.6,d-3,u,10.1,v,0x9b9c98); }
  // Portico roof with its low pediment
  k.sub(1,0,-.6,PI/2,q=>q.hall(35,37.5,.2,3.4,11.6,c2,0xa7a69d,0)); k.box(37.6,.55,35.4,1,11.4,-.6,c2);
  // Steps, tower and the glazed lantern with a flag
  k.box(17,3,17,-2,12.6,1.8,c).box(17.8,.4,17.8,-2,15.5,1.8,c2).box(10.4,2.6,10.4,-2,15.8,1.8,c).box(11,.4,11,-2,18.3,1.8,c2);
  k.cyl(3.75,3.9,7.4,-2,18.7,1.8,glass,8,0); for(let i=0;i<8;i++) k.sub(-2,18.7,1.8,i*PI/4,q=>q.box(.5,7.4,.5,0,0,3.85,c2)); for(const y of [18.7,22.4,25.9]) k.cyl(4.3,4.2,.4,-2,y,1.8,c2,8); k.cyl(.4,4.1,1.2,-2,26.3,1.8,0xa7a69d,8).cyl(.07,.1,7,-2,27.3,1.8,0x55595a,6).box(2.2,1.3,.05,-.85,32.7,1.8,0xf2f2ee).box(2.2,.26,.07,-.85,33.2,1.8,0xc8202c).box(.26,1.3,.07,-.85,32.7,1.8,0xc8202c);
  k.cs=cs;
}

// ---- Old airport terminal of 1968: one long hall whose roof sweeps up to a raked glass front ----
const T68=[11664.5,6347,-.756]; // -z looks at the forecourt
function terminal68(k,T,near) {
  const c=0xcdbf9f, c2=0xdcd2b8, B=481.5; k.at(...T68,B); const x0=-20, x1=94, L=x1-x0, m=(x0+x1)/2;
  if(near) { k.sub(m,0,-17.6,PI,q=>{ for(let i=0;i<=57;i++) { const u=(i/57-.5)*(L-3); q.beam([u,4,.05],[u,12.6,1.85],.09,0x6b6f6c,4); } for(let j=1;j<4;j++) q.box(L-3,.1,.14,0,4+j*2.15,.1+j*.45,0x6b6f6c); row(L-3,4.2,u=>q.box(2.8,2.6,.1,u,.3,.12,0x46545a,GLASS)); });
    row(50,3.4,u=>k.sub(-62,0,-13,PI,q=>q.box(1.9,.2,.3,u,3.8,.1,c2))); return; }
  // The end walls show the curved line of the roof
  const roof=[]; for(let i=0;i<=8;i++) { const t=i/8; roof.push([-19.2+t*36.6,13.9-6.2*Math.sin(t*PI/2*.98)+(t>.8 ? (t-.8)*3 : 0)]); }
  prism(k,[[17.4,-3],[-17,-3],...roof],L-2.4,m,c,STONE); for(const s of [x0+.6,x1-.6]) prism(k,[[17.8,-3],[-17.4,-3],[-19.7,14.5],...roof.slice(1).map(([z,y])=>[z,y+.6])],1.2,s,c2,STONE);
  prism(k,[[-17.3,.2],[-17.55,3.7],[-15,3.7],[-15,.2]],L-3,m,0x46545a,GLASS); prism(k,[[-17.5,4],[-19.35,12.8],[-15,12.8],[-15,4]],L-3,m,0x5d6c70,GLASS); k.box(L-1,.5,2.6,m,3.6,-17.3,c2).box(L,1.5,2,m,12.6,-18.9,c2);
  k.box(65,9.5,31,-62,-2,2.8,c,STONE).box(66,.5,32,-62,7.4,2.8,c2); for(const s of [0,PI]) k.sub(-62,0,s ? -12.8 : 18.4,s,q=>row(62,3.4,u=>pane(q,1.9,2.6,u,4,.06,0x55666c)));
  k.box(9,6,20,-25.4,-1,4.5,c2); for(let i=0;i<5;i++) k.box(6,1.4,3,10+i*18,8.2,6,0xa9a79c);
}

// ---- Mikheil Meskhi Stadium ----
const MESKHI=[-6135,2246,.285];
const ray=(ring,x,z,a)=>{ const dx=Math.cos(a), dz=Math.sin(a); let best=0; ring.forEach((p,i)=>{ const q=ring[(i+1)%ring.length], ex=q[0]-p[0], ez=q[1]-p[1], d=dx*ez-dz*ex; if(Math.abs(d)<1e-9) return; const t=((p[0]-x)*ez-(p[1]-z)*ex)/d, s=((p[0]-x)*dz-(p[1]-z)*dx)/d; if(t>0 && s>=-1e-6 && s<=1+1e-6) best=Math.max(best,t); }); return best; };
function meskhi(k,T,near) {
  const [cx,cz]=MESKHI, G=480.2, R=492.4, N=80, seat=0xd2583a, seat2=0xc24c31, grey=0xb8b4aa;
  const at=(i,t)=>{ const a=i/N*TAU, p=ray(O.meskhi[1],cx,cz,a)+.5, q=ray(O.meskhi[0],cx,cz,a)-1.2, r=p+(q-p)*t; return [cx+Math.cos(a)*r,cz+Math.sin(a)*r]; };
  const up=(i,t)=>{ const p=at(i,t); return [p[0],Math.max(G+1.2+(R-G-1.2)*t,T.at(...p)+.35),p[1]]; };
  if(near) { // rows of seats and stairs
    k.at(0,0,0,0); for(let i=0;i<N;i++) { if(i%4===0) { for(let j=0;j<14;j++) { const a=up(i,j/14), b=up(i,(j+1)/14); k.beam([a[0],a[1]+.12,a[2]],[b[0],b[1]+.12,b[2]],.42,0xd9d6cd,4); } continue; } }
    for(let j=1;j<11;j++) for(let i=0;i<N;i++) { const a=up(i,j/11), b=up(i+1,j/11); k.beam([a[0],a[1]+.12,a[2]],[b[0],b[1]+.12,b[2]],.13,j%2 ? 0xe0785a : 0xa8402a,3); }
    k.at(...MESKHI,G); for(const s of [-1,1]) k.sub(0,0,s*51.5,s>0 ? PI : 0,q=>{ for(const u of [-3.66,3.66]) q.box(.12,2.44,.12,u,0,0,0xffffff); q.box(7.4,.12,.12,0,2.44,0,0xffffff); });
    k.sub(-52.8,13.7,0,PI/2,q=>write(q,'MIKHEIL MESKHI STADIUM','#d2583a',null,0,0,.2,26,1.8)); return;
  }
  k.at(0,0,0,0);
  for(let i=0;i<N;i++) { const c=i%8<4 ? seat : seat2, col=j=>[up(i,j/6),up(i+1,j/6)]; k.quads(Array.from({length:7},(_,j)=>col(6-j)).map(r=>r.reverse()),c); 
    const a=up(i,1), b=up(i+1,1), f=p=>Math.min(T.at(p[0],p[2]),p[1])-1; k.quads([[a,b].reverse().map(p=>[p[0],p[1]+1.1,p[2]]),[a,b].reverse().map(p=>[p[0],f(p),p[2]])].map(r=>r.reverse()),grey).quads([[a,b].map(p=>[p[0],p[1]+1.1,p[2]]).reverse(),[a,b].reverse()],0xa39f96);
    const d=up(i,0), e=up(i+1,0); k.quads([[e,d],[[e[0],G-.5,e[2]],[d[0],G-.5,d[2]]]],0xd8d5cc); }
  for(let i=2;i<N;i+=4) { const [x,z]=at(i,.48), y=up(i,.48)[1]; k.at(x,z,-i/N*TAU-PI/2,y).box(3.2,2.3,4,0,-.6,0,0xd9d5ca).box(1.7,1.9,.1,0,-.2,2.02,ink).at(0,0,0,0); }
  // Pitch, mown in stripes, with its lines
  k.at(...MESKHI,Math.max(G-.55,479.55)); k.box(72,.5,109,0,0,0,0x4f8340); for(let i=0;i<10;i+=2) k.box(68,.03,10.5,0,.5,-47.25+i*10.5,0x5d9448);
  const line=(w,d,x,z)=>k.box(w,.03,d,x,.53,z,0xf2f4ee); line(68,.16,0,0); for(const s of [-1,1]) { line(68,.16,0,s*52.5); line(.16,105,s*34,0); line(40.3,.16,0,s*36); for(const e of [-1,1]) line(.16,16.5,e*20.15,s*44.25); } k.add(new THREE.RingGeometry(9.05,9.25,32).rotateX(-PI/2).translate(0,.56,0),0xf2f4ee);
  // West stand under a white canopy
  k.at(...MESKHI,R).box(3,6,42,-64.5,-3,0,0xe7e5de); for(let i=0;i<8;i++) k.beam([-66,3,-18.4+i*5.25],[-47,5.4,-18.4+i*5.25],.18,0xdfe2e2,5).box(.35,6,.35,-64,-1,-18.4+i*5.25,0xdfe2e2); k.quads([[[-67,3.4,-21.5],[-46.5,5.9,-21.5]],[[-67,3.4,21.5],[-46.5,5.9,21.5]]],0xf3f3ef).quads([[[-46.5,5.7,-21.5],[-67,3.2,-21.5]],[[-46.5,5.7,21.5],[-67,3.2,21.5]]],0xcfd2d0); row(38,9.5,u=>k.box(3,2.4,7,-61,-1.6,u,0x5e7580,GLASS));
}

// ---- Olympic Palace with the training hall, and Tbilisi Arena beside it ----
const OLYMP=[-7634.7,1312.5,.347];
const redFrame=(q,l,H,near)=>{ // a glass wall behind leaning red posts
  if(near) { ribs(q,l,0,H,2.2,.1,.2,.05,0x9aa3a6); for(let y=3;y<H;y+=3) q.box(l,.12,.2,0,y,.05,0x9aa3a6); return; }
  q.box(l,H,.3,0,0,-.2,0x5d747c,GLASS); posts(l-1,l/Math.round(l/5.4),(u,i)=>q.beam([u,0,.9],[u+(i%2 ? -1.1 : 1.1),H+.3,2],.2,0xc6402f,6)); q.box(l,.3,.4,0,H*.52,1.4,0xc6402f).box(l+1,.45,3,0,H+.1,.9,0xe4e4df);
};
function olympic(k,T,near) {
  const c=0xe9e9e5, B=523.6; k.at(...OLYMP,B);
  if(near) { k.sub(-39,0,0,0,q=>redFrame(q,48,11.6,true)); k.sub(24.5,-3.6,45.4,0,q=>redFrame(q,77,12.6,true)); for(const s of [-1,1]) k.sub(s<0 ? -14.6 : 63.9,0,13,s*PI/2,q=>{ for(let i=-2;i<=2;i++) q.box(.08,12,.1,i*12,-3,.05,0xb9bab6); q.box(58,.08,.1,0,2.6,.05,0xb9bab6).box(58,.08,.1,0,6,.05,0xb9bab6); });
    k.sub(-39,8.4,2.4,0,q=>write(q,'OLYMPIC PALACE','#ffffff','#23303a',0,0,.1,17,1.9)); return; }
  k.box(48,24,45,-39.8,-12,-23,c).box(49,.5,46,-39.8,11.8,-23,0xbfc2bf); k.sub(-39,0,.1,0,q=>redFrame(q,48,11.6,false));
  // Hall with a roof that dips in the middle
  const pts=[]; for(let i=0;i<=10;i++) { const t=i/10; pts.push([-19.2+t*64.6,9.6+3.4*(2*t-1)**2+t*1.4]); } prism(k,[[45.4,-8],[-19.2,-8],...pts],77.6,24.6,c); prism(k,[...pts.map(([z,y])=>[z,y+.55]),...[...pts].reverse()],78.8,24.6,0xf4f4f1,0);
  k.sub(24.5,-3.6,45.5,0,q=>redFrame(q,77,12.6,false)); for(const s of [-1,1]) k.sub(s<0 ? -14.4 : 63.5,0,13,s*PI/2,q=>{ for(const [u,y,w] of [[-16,7,15],[8,7,15],[-6,1.2,12],[17,1.2,9]]) pane(q,w,1.3,u*s,y,.1,glazing); });
}
const ARENA=[-7757.8,1328];
const arenaRing=[[-7804.9,1303.6],[-7788.9,1289.9],[-7727.3,1289],[-7711.6,1303.2],[-7710.7,1352.1],[-7722.8,1366.4],[-7792.2,1367],[-7804.9,1352.8]];
function arena(k,T,near) {
  const c=0xe6e4de, B=528.4, H=25; const at=d=>grow(arenaRing,-d), levels=[[0,0],[9,.9],[16,2.8],[21.5,6.4],[H,12]];
  if(!near) { k.poly([arenaRing],9,B-9,c); for(let i=1;i<levels.length;i++) slope(k,at(levels[i-1][1]),B+levels[i-1][0],at(levels[i][1]),B+levels[i][0],i===4 ? 0xb9bdbc : c,i===4 ? ROOF : 0); k.poly([at(12)],.4,B+H-.35,0xc3c6c4,0,0xc3c6c4,0); }
  sides(k,arenaRing,B,(q,l,i)=>{ // dark glazed slots that climb the whole wall
    const n=l>30 ? Math.round(l/15) : 1, s=l/n, w=l>30 ? 6.4 : l*.32; for(let j=0;j<n;j++) { const u=(j+.5-n/2)*s;
      for(let a=1;a<4;a++) { const [y0,d0]=levels[a-1], [y1,d1]=levels[a]; if(!near) q.quads([[[u-w/2,y1,-d1+.14],[u+w/2,y1,-d1+.14]],[[u-w/2,y0,-d0+.14],[u+w/2,y0,-d0+.14]]],0x323c42,0); }
      if(near) { for(let f=0;f<5;f++) { const y=3+f*3.6, d=y<9 ? y*.1 : y<16 ? .9+(y-9)*.27 : 2.8+(y-16)*.65; q.box(w,.9,.6,u,y,-d+.1,0xcfd0cc); } for(const e of [-1,1]) q.box(.3,9,.5,u+e*w/2,0,-.2,0xf4f3ef); if(l>30) for(let f=0;f<5;f++) q.box(1.4,.8,.12,u+s/2-1+(f%2),2.4+f*1.3,-.1-(f*1.3+2.4)*.1+.12,ink); }
      else if(l>30) q.box(3.8,2.8,.4,u,0,.1,0x27405c); } },8);
  if(near) { k.at(-7757,1366.7,0,B).sub(0,10.6,-1.2,0,q=>write(q,'TBILISI ARENA','#ffffff','#b5262e',0,0,.6,18,2.3)); }
}

// ---- Laguna Vere: an abandoned open-air pool with a wall of mosaic ----
const LAGUNA=[-2733.5,2033.2,-.474]; // -z looks at the road along the Vere
const tiles=[0x24508c,0x3f7fb8,0x8cc3d6,0xefe8d6,0xe2b45c,0xd8742c,0xa83f2c,0x3f7f55];
const mosaic=(k,n,m,z)=>k.sub(0,0,-5.4,PI,q=>{ for(let i=0;i<n;i++) for(let j=0;j<m;j++) { // currents of colour that curl round one another
  const x=(i+.5)/n*22, y=(j+.5)/m*1.45, cx=x%4.4-2.2, cy=y-.72, r=Math.hypot(cx,cy*1.35), flow=Math.sin(r*4.2-Math.atan2(cy,cx)*1.5+Math.floor(x/4.4)*1.9)+Math.sin(x*1.1+y*2.6)*.55;
  pane(q,70.6/n+.01,4.5/m+.01,((i+.5)/n-.5)*70.6,3.6+j*4.5/m,z,tiles[Math.max(0,Math.min(7,Math.floor((flow+1.6)*2.5)))],0); } });
function laguna(k,T,near) {
  const c=0xc9c3b5, c2=0xa9a497, B=400.4; k.at(...LAGUNA,B);
  if(near) { mosaic(k,176,14,.12); k.sub(0,0,-6.4,PI,q=>{ ribs(q,69,.1,3.2,2.9,.16,.25,.25,0xd6d2c6); q.box(69,.1,.2,0,2.4,.25,0xd6d2c6); });
    for(let r=0;r<8;r++) { const v=41.5+r*2.9, y=3.4+r*1.35; k.box(100-r*2,.12,.5,0,y+1.25,v,r%2 ? 0x6a6358 : 0x7a7265); } return; }
  // Road front: glass below, the mosaic wall above
  k.box(70.4,3.8,11,0,-.5,.2,0x4d5c61,GLASS).box(71,.4,13,0,3.3,0,c).box(71,4.7,11.4,0,3.5,.3,c).box(71.4,.4,13,0,8.2,0,c2); posts(69,5.8,u=>k.box(.55,4,.55,u,-.6,-6.2,c));
  mosaic(k,70,6,.05);
  // Basin with its cracked floor and the deep end
  k.box(54,1.2,25,0,-.9,24.4,c2).box(50,.1,21,0,.32,24.4,0x5f8d8c); for(const s of [-1,1]) k.box(54,.5,1.8,0,.1,24.4+s*11.6,c).box(1.8,.5,25,s*26.2,.1,24.4,c); for(let i=1;i<8;i++) k.box(.25,.06,21,-25+i*6.25,.42,24.4,0x3c5f66);
  k.sub(24,0,24.4,0,q=>q.box(1.2,5.2,1.2,3.6,0,0,c).box(4.4,.3,1.6,1.8,5.2,0,c).box(4,.3,1.6,2,3,0,c));
  // Tribunes on the slope, open at the back over raking frames
  for(let r=0;r<8;r++) { const v=41.5+r*2.9, y=3.4+r*1.35; k.box(100-r*2,.45,3,0,y,v,r%2 ? 0x8f887b : 0x9b9486).box(100-r*2,1.2,.35,0,y-.8,v-1.35,0x7d776b); } posts(96,8,u=>k.beam([u,1.2,40.4],[u,12.6,64],.45,c2,4).box(.7,14,.7,u,-1.4,63.4,c2)); k.box(100,2.4,1.2,0,1.2,40,c);
  k.box(86,1.4,.5,0,13.4,63.6,c); for(const s of [-1,1]) k.box(.6,6,20,s*50.6,-1.6,33,c2);
}

export const list=[
  {id:'ivan', name:'Ivanishvili Business Centre', ka:'ივანიშვილის ბიზნეს ცენტრი', also:'Glass Palace Bidzina Ivanishvili residence Shin Takamatsu ივანიშვილის რეზიდენცია სოლოლაკის მინის სახლი შუშის სასახლე', at:IVAN, eye:[-1855,4698], far:175, up:42, yaw:2.75, range:3200,
    text:'Steel and glass complex of cylinders and vaults by Shin Takamatsu on the ridge above Sololaki. Closed to visitors.', walls:[disc(-1766.7,4705.7,8.6)], clear:[disc(-1766.7,4705.7,17.5),O.heli2[0]], build:ivanishvili},
  {id:'chess', name:'Tbilisi Chess Palace', ka:'ჭადრაკის სასახლე', also:'Nona Gaprindashvili Chess Palace and Alpine Club ნონა გაფრინდაშვილის ჭადრაკის სასახლე ვერის პარკი', at:CHESS, far:78, up:13, yaw:-1.75,
    text:'Chess palace of 1973 in Vera Park, named after Nona Gaprindashvili.', walls:[O.chess[0]], clear:[grow(O.chess[0],3.2)], build:chess},
  {id:'stamba', name:'Stamba Hotel', ka:'სასტუმრო სტამბა', also:'Stamba former publishing house სტამბა გამომცემლობის შენობა კოსტავას 14', at:STAMBA, far:105, up:25, yaw:2.45,
    text:'Hotel in a former Soviet publishing house, 14 Merab Kostava Street.', walls:[O.stamba1[0],O.stamba2[0]], build:stamba},
  {id:'metechi', name:'Sheraton Grand Metechi Palace', ka:'შერატონ გრანდ მეტეხი პალასი', also:'Sheraton Metechi Palace hotel Avlabari სასტუმრო შერატონი მეტეხი', at:METECHI, far:150, up:44, yaw:.75,
    text:'Large hotel of 1991 in Avlabari, 20 Telavi Street.', walls:[O.met0[0]], build:metechi},
  {id:'airport', name:'Tbilisi International Airport', ka:'თბილისის საერთაშორისო აეროპორტი', also:'Shota Rustaveli Tbilisi International Airport TBS terminal departures arrivals აეროპორტი შოთა რუსთაველის აეროპორტი ტერმინალი', at:DEP, eye:[11995,6690], far:185, up:17, yaw:PI-.758, range:4500,
    text:'Departures and arrivals terminals of the city’s airport, opened in 2007 and extended in 2017.', walls:[rect(...DEP,-63.5,-41,63.5,40),rect(...ARR,-43,-43,43,42)], clear:[O.dep[0],O.arr[0]], build:airport},
  {id:'airport52', name:'Old Airport Building of 1952', ka:'აეროპორტის ძველი შენობა (1952)', also:'old airport terminal VIP lounge government terminal ძველი აეროპორტი', at:OLD, far:110, up:30, yaw:2.75, range:3000,
    text:'Arcaded Stalin-era terminal with a golden lantern, used today for official guests.', walls:[O.old[0]], build:oldAirport},
  {id:'airport68', name:'Old Airport Terminal of 1968', ka:'აეროპორტის ძველი ტერმინალი (1968)', also:'old airport terminal 1968 Soviet modernist ძველი აეროპორტი', at:T68, far:135, up:15, yaw:2.9, range:3000,
    text:'Former passenger hall with a sweeping roof and a leaning glass front.', walls:[O.term68[0]], build:terminal68},
  {id:'meskhi', name:'Mikheil Meskhi Stadium', ka:'მიხეილ მესხის სტადიონი', also:'Meskhi Stadium Lokomotivi ლოკომოტივის სტადიონი მესხის სტადიონი', at:MESKHI, far:230, up:18, yaw:.5, range:3500,
    text:'Football and rugby stadium beside Vake Park, built in 1952 and named after the footballer Mikheil Meskhi.', walls:[], clear:[O.meskhi[0]], build:meskhi},
  {id:'olymp', name:'Olympic Palace', ka:'ოლიმპიური სასახლე', also:'New Sports Palace ახალი სპორტის სასახლე ოლიმპიური სასახლე', at:OLYMP, far:125, up:15, yaw:.2,
    text:'Sports halls behind red-braced glass on University Street.', walls:[O.olymp[0]], build:olympic},
  {id:'arena', name:'Tbilisi Arena', ka:'თბილისის არენა', also:'Tbilisi Arena basketball EuroBasket თბილისი არენა კალათბურთი', at:ARENA, far:135, up:26, yaw:.25,
    text:'Indoor arena beside the Olympic Palace, built for EuroBasket 2022.', walls:[arenaRing], build:arena},
  {id:'laguna', name:'Laguna Vere', ka:'ლაგუნა ვერე', also:'Laguna Vere swimming pool abandoned აუზი ლაგუნა ვერე საცურაო აუზი', at:LAGUNA, eye:[-2740,2045], far:100, up:14, yaw:2.6,
    text:'Abandoned open-air swimming pool of 1978, with a long mosaic by Koka Ignatov on its road front.', walls:[O.lagLow[0]], clear:[O.lagUp[0],rect(...LAGUNA,-27,11,27,37)], build:laguna},
];
