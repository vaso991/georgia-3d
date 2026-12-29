// Towers, churches and public buildings away from Rustaveli Avenue. See sights.js for the list and README.md for the
// photographs.
import * as THREE from 'three';
import {outlines as O} from './data/sights.js';
import {write} from './venues.js';
import {pane} from './mirtskhulava.js';
import {PI,TAU,STONE,ROOF,BRICK,BAND,GLASS,ink,glazing,concrete,white,steel,gold,top,foot,rect,disc,shape,prism,plate,around,row,posts,sheet,noise,bush,grow,slope,sides,ribs,bands,windows,hoop,onion,rounded} from './sightkit.js';

// ---- Nutsubidze Skybridge: three concrete blocks on a hillside joined by steel footbridges ----
const SKY=[-8399,420];
const blocks=[[-8408.8,427.7,.137,20.6,12.8,560,0],[-8396.3,395.7,.137,20.6,12.8,564.5,0],[-8393.8,465.5,-1.437,32.5,15.2,551,3.6]];
const spans=[[[-8397.3,449.6],[-8399.9,432.7],590],[[-8401.3,421],[-8403.4,402.8],591],[[-8405.4,390],[-8411,351],587.6]];
function skybridge(k,T,near) {
  const c=0xb1aba0, c2=0x9c968b, dark=0x33373a, S=2.9;
  for(const [x,z,a,L,W,B,cut] of blocks) {
    k.at(x,z,a,B); const H=16*S;
    if(!near) {
      k.box(L-cut,24.4,W,cut/2,-18,0,c2).box(L,H-6.4,W,0,6.4,0,c).box(L+.5,.7,W+.5,0,H-.1,0,c2).box(5,3,5,-L*.2,H+.5,0,c2);
      around(k,L,W,(q,l,d,i)=>{ for(let f=0;f<16;f++) row(l-1,i%2 ? 2.4 : 3.2,(u,j,s)=>{
        if(cut && f<2 && i!==1) return;
        if(i%2) { pane(q,.95,.95,u,f*S+1.2,d+.05,dark,0); return; }
        // Loggias with a half-round lower edge
        if((j+(cut ? 1 : 0))%4===3) pane(q,1.5,1.4,u,f*S+1,d+.05,glazing); else { pane(q,s*.8,.95,u,f*S+1.65,d+.05,dark,0); q.add(new THREE.CircleGeometry(s*.4,6,PI,PI).scale(1,.82,1).translate(u,f*S+1.65,d+.05),dark); }
      }); });
    } else {
      around(k,L,W,(q,l,d,i)=>{ for(let f=cut ? 3 : 1;f<16;f++) q.box(l,.1,.08,0,f*S,d+.02,c2); if(i%2===0) row(l-1,3.2,(u,j,s)=>{ for(let f=2;f<16;f++) { const h=(j*7+f*5+i*3)%9; if(h<2) q.box(s*.78,1.2,.12,u,f*S+1.35,d+.08,h ? 0xd2cfc7 : 0x8a7f73); else if(h===3) q.box(.8,.55,.4,u+s*.2,f*S+.7,d+.25,0xe4e4e0); else if(h===4) q.box(s*.7,.5,.05,u,f*S+1.4,d+.3,[0x9c4b45,0x4d6d8c,0xd9d4c4][f%3]); } }); });
    }
  }
  if(!near) { k.at(0,0,0,0).poly([O.sky4[0]],17,555,0xa39d92,0,0x8b867d,0); sides(k,O.sky4[0],558,(q,l)=>windows(q,l-1,3,0,[[4,1.6,1.7],[8.5,1.6,1.7]],glazing),6); }
  for(const [[x0,z0],[x1,z1],y] of spans) {
    const l=Math.hypot(x1-x0,z1-z0); k.at((x0+x1)/2,(z0+z1)/2,Math.atan2(-(z1-z0),x1-x0),y);
    if(near) { row(l,1.1,(u,i)=>k.box(.06,.06,2.2,u,.1,0,0x3b3e40)); for(const s of [-1,1]) k.box(l,.06,.06,0,1.15,s*1.05,0x3b3e40); continue; }
    k.box(l,.16,2.2,0,-.05,0,0x4a4c4d); for(const s of [-1,1]) { k.box(l,.2,.16,0,-.1,s*1.1,0x33373a).box(l,.18,.16,0,2.5,s*1.1,0x33373a); const n=Math.max(4,Math.round(l/2.6)), w=l/n; for(let i=0;i<n;i++) k.beam([(i-n/2)*w,i%2 ? 2.55 : 0,s*1.1],[(i+1-n/2)*w,i%2 ? 0 : 2.55,s*1.1],.08,0x33373a,4).box(.1,2.6,.1,(i-n/2)*w,0,s*1.1,0x33373a); }
    k.box(l,.1,2.4,0,2.65,0,0x565a5b);
  }
  if(!near) { const [x,z]=[-8410.2,356.5]; k.at(x,z,0,T.at(x,z)-2).box(1.2,587.6-T.at(x,z)+1.8,1.2,0,0,0,c2); }
}

// ---- Axis Towers: two square towers that turn as they rise, one white and one dark ----
const AXIS=[-5290,2016];
function axis(k,T,near) {
  const B=479, S=3.78, H0=16, L=27;
  const towers=[[-5280.6,2034.2,0xf0f0ec,0x4a5a64,1],[-5301.6,1996.3,0x33393e,0x222b31,-1]];
  if(near) {
    for(const [x,z,c] of towers) for(let f=5;f<37;f++) { k.at(x,z,-.317,B); k.sub(0,f*S,0,turnAt(f),q=>around(q,L,L,(s,l,d)=>row(l-1,4.4,u=>s.box(.14,S-1.3,.14,u,1.2,d-.6,0x8d9498)))); }
    sides(k,O.axisPod[0],B,(q,l,i)=>{ if(l<8) return; ribs(q,l,0,H0,1.6,.16,.35,.12,0x5c666b); for(let j=0;j<4;j++) q.box(l,.1,.3,0,(j+1)*3.9,.12,0x5c666b); });
    const m=O.axisPod[0]; k.at(-5274.75,2055.5,-.218+0,B+11.4).sub(0,0,.6,0,q=>write(q,'AXIS TOWERS','#ffffff','#2b3236',8,0,.35,16,2)); return;
  }
  for(const [x,z,c,g] of towers) {
    k.at(x,z,-.317,B); k.box(L-3,H0+10,L-3,0,-6,0,g,GLASS);
    for(let f=4;f<=37;f++) k.sub(0,f*S,0,turnAt(f),q=>{ q.box(L,1.25,L,0,0,0,c); if(f<37) q.box(L-1.4,S-1.2,L-1.4,0,1.2,0,g,GLASS); });
    k.sub(0,37*S+1.25,0,turnAt(37),q=>q.box(L-2,3.4,.5,0,0,L/2-1.2,c).box(L-2,3.4,.5,0,0,-L/2+1.2,c).box(.5,3.4,L-2,L/2-1.2,0,0,c).box(.5,3.4,L-2,-L/2+1.2,0,0,c).box(12,2.6,12,0,0,0,0x8d9090));
  }
  k.poly([O.axisPod[0]],H0+9,B-9,0x54666f,GLASS,0xc9c9c4,0); hoop(k,O.axisPod[0],B+H0-.8,1.6,.5,white);
  // Slanting white bands over the glass podium
  sides(k,O.axisPod[0],B,(q,l,i)=>{ if(l<20) return; for(let j=0;j<4;j++) { const y=1.2+j*3.9; q.quads([[[-l/2,y+3.2,.35],[l/2,y+1.1,.35]],[[-l/2,y+2.2,.35],[l/2,y+.3,.35]]],white); } });
  k.poly([[[-5241.9,2013.4],[-5230.5,2015.8],[-5224.7,1989.7],[-5236,1987.2]]],13,B-6,0xcfcdc6,0,0xb5b4ae,0);
}
const turnAt=f=>-(f-4)*.0415;

// ---- King David Residences and Business Center: two tapering glass towers with waves of white ----
const KING=[-2880,1458];
function king(k,T,near) {
  const glass=0x6f9db8, pale=0xe4e8e8, dark=0x3b444a, home=rounded(O.king[0]), biz=rounded(O.kingBiz[0]), B=432, S=3.55;
  const at=(r,y,H,by)=>grow(r,-by*y/H);
  if(near) {
    // The square grid of the lower glass
    sides(k,at(home,20,60,2.4),B,(q,l)=>row(l,2.2,u=>{ for(let f=3;f<17;f++) q.box(.95,2.5,.12,u,f*S+.6,.25,0x2c4657,GLASS); }),2);
    for(let f=1;f<18;f++) hoop(k,at(home,f*S,60,2.4),B+f*S-.2,.22,.18,0xcfdde2);
    return;
  }
  const wall=(a,y0,b,y1,c)=>slope(k,b,B+y1,a,B+y0,c,GLASS) && slope(k,a,B+y0,b,B+y1,c,GLASS);
  const stack=(r,y0,y1,by,c)=>slope(k,at(r,y0,60,by),B+y0,at(r,y1,60,by),B+y1,c,GLASS), lid=(r,y,h,c)=>k.at(0,0,0,0).poly([r],h,B+y,c,0,0xaeb2b2,0);
  // Residences: gridded glass, storeys with waving balconies, a neck and a drum with a broad rim
  stack(home,-10,18*S,2.4,glass); hoop(k,at(home,18*S,60,2.4),B+18*S-.3,.9,.6,pale);
  const mid=grow(home,-3.2); slope(k,mid,B+18*S,grow(mid,-1.4),B+27*S,glass,GLASS); lid(grow(home,-2.6),18*S-.2,.4,0xaeb2b2);
  for(let f=18;f<=27;f++) { const r=grow(mid,-(f-18)*.15), n=r.length; hoop(k,r.map((p,i)=>{ const o=grow(r,.35+.65*Math.max(0,Math.sin(i/n*TAU*4+f*1.1)))[i]; return o; }),B+f*S-.4,1.05,.35,pale); }
  const neck=grow(home,-7.4), rim=grow(home,-5); lid(neck,27*S,4*S,0x54656f); hoop(k,neck,B+28.6*S,.8,.5,pale); slope(k,neck,B+30*S,rim,B+31.4*S,0x9aa7ac,0); lid(rim,31.4*S,2.6,0x7f8d94); hoop(k,rim,B+31.4*S+1.9,.9,.8,0xcdd4d5); hoop(k,rim,B+31.4*S-.2,.7,.5,0xcdd4d5); lid(grow(home,-10),31.4*S+2.6,3,0x8d9698);
  // Business centre: rounded, every storey banded, a dark shell on top
  stack(biz,-10,19*S,3.4,0x5f87a0); for(let f=1;f<19;f++) hoop(k,at(biz,f*S,60,3.4),B+f*S-.4,1.1,.7,pale); const cap=at(biz,19*S,60,3.4); lid(grow(cap,1),19*S-.4,1.2,dark); lid(grow(cap,-1.5),19*S,4,0x56656d); lid(grow(cap,.4),19*S+3.6,1,dark);
  // Shared podium
  k.at(0,0,0,0).poly([O.kingPod[0]],23,B-12,0x7d98a5,GLASS,0xc3c5c2,0); for(const y of [3.4,7,10.4]) hoop(k,O.kingPod[0],B+y,.7,.5,pale);
}

// ---- Central Bus Terminal at Ortachala: glazed halls under one great coffered roof ----
const BUS=[1225.2,6097.9,.181];
function bus(k,T,near) {
  const B=389.2, c=0xb4b1a6, slate=0x6d7371, frame=0xa9adab, H=7.4; k.at(...BUS,B); // x runs east; the main front looks north (-z)
  if(near) {
    for(const [u,l] of [[22,60],[-39,22]]) k.sub(u,0,0,0,q=>around(q,l,18.4,(s,w,d,i)=>{ if(i===1 && u>0) return; row(w-.4,2.2,x=>s.box(.13,H-.3,.2,x-1.1,0,d+.08,frame)); for(const y of [2.4,4.9]) s.box(w,.13,.2,0,y,d+.08,frame); }));
    // Coffers with their lamps
    for(let i=0;i<26;i++) for(let j=0;j<7;j++) { const x=-56+i*4.45, z=(j-3)*3.5; if(Math.abs(z)<8 && !(x>-29 && x<-7) && x<50 && x>-51) continue; k.box(.4,.35,.4,x,H-.15,z,0xe2e0d6); }
    k.sub(52.35,0,0,PI/2,q=>{ // the relief of wheels and vehicles on the end wall
      const red=[0xa8372c,0xc4542e,0x7e2a28,0x3c3532,0x5b6a4c], cells=(u,i)=>1.9+(5.3-1.9)*0+Math.min(5,3+noise(i,3)*2.4);
      for(let i=0;i<13;i++) q.box(1.05,cells(0,i),.2,(i-6)*1.02,1.7,.06,red[i%3]);
      for(let i=0;i<26;i++) { const u=(noise(i,1)-.5)*12, y=2.3+noise(i,2)*3, r=.32+noise(i,4)*.5; q.add(new THREE.TorusGeometry(r,.09,5,14).translate(u,y,.24),red[(i*3)%5]).cyl(.1,.1,.12,u,y,.24,red[1],6); for(let s=0;s<3;s++) q.sub(u,y,.24,0,p=>p.add(new THREE.BoxGeometry(r*2,.07,.06).rotateZ(s*PI/3),red[(i*3)%5])); }
    });
    k.sub(18,H+1.7,-12.2,PI,q=>{ q.box(2.6,3.9,.3,0,.2,-.1,0x2a4a9c); write(q,'T','#d8322c','#2a4a9c',0,.6,.12,2.4,3); write(q,'TBILISI\nCENTRAL\nBUS TERMINAL','#2f4a94',null,-7.4,.1,.12,10.5,3.8); write(q,'თბილისის\nცენტრალური\nავტოსადგური','#c8323c',null,7.4,.1,.12,10.5,3.8); });
    return;
  }
  k.box(104,1.2,21,0,-1.1,0,c).box(100,8,18,0,-9,0,0x8b8a83); around(k,104,21,(q,l,d)=>q.box(l,.9,.25,0,.1,d-.15,c),[1,3]); for(const [u,l] of [[24,56],[-41,22]]) for(const s of [-1,1]) k.box(l,.9,.25,u,.1,s*10.35,c);
  k.box(60,H,18,22,0,0,0x7f9093,GLASS).box(22,H,18,-39,0,0,0x7f9093,GLASS); k.box(.6,H,18.4,52,0,0,0xe9e7df).box(60.2,.5,18.5,22,3.4,0,0xb9bcb8).box(22.2,.5,18.5,-39,3.4,0,0xb9bcb8);
  for(const x of [-25,-18,-11]) for(const z of [-9.4,-3,3,9.4]) k.box(.75,H,.75,x,0,z,0xc6c3ba);
  for(const x of [-6,6,18,30,42]) for(const z of [-9.4,9.4]) k.box(.55,H,.55,x,0,z,0xc6c3ba);
  k.box(116.6,1.5,25.7,0,H,0,slate).box(114.6,.2,23.7,0,H-.18,0,0x5b5f5e).box(115.6,.15,24.7,0,H+1.5,0,0x777a78);
  for(let i=0;i<27;i++) k.box(.22,.35,23.6,-57+i*4.4,H-.34,0,0xaaa99f); for(let j=0;j<8;j++) k.box(114,.35,.22,0,H-.34,(j-3.5)*3.3,0xaaa99f);
  k.box(9,2.2,6,-20,H+1.5,2,0x9b9b95).box(5,1.6,4,34,H+1.5,3,0x9b9b95);
}

// ---- Church of Alexander Nevsky ----
const NEVSKY=[-1579,2075.6,.537];
function nevsky(k,T,near) {
  const c=0xf0ede4, c2=0xdcd8cc, green=0x3f7a62, blue=0x5478a8, B=414.2, cs=k.cs; k.cs=5; k.at(...NEVSKY,B); // x east, +z the street
  if(near) {
    for(let i=0;i<8;i++) k.sub(-6.6,12.6,-.6,i*PI/4+PI/8,q=>q.frame(1.5,3.3,.25,.25,0,.5,3.5,c2));
    for(const s of [0,PI]) k.sub(4,0,0,s,q=>{ row(14,3.4,u=>q.frame(1.1,3.4,.28,.25,u,3.1,7.12,c2)); });
    // Fence with yellow piers along the street
    posts(31,3.9,(u,i)=>{ if(Math.abs(u-4.2)<2.6) return; k.box(.95,2.3,.95,u-.5,-1,11.15,0xe0b545).add(new THREE.CylinderGeometry(.1,.75,.45,4).rotateY(PI/4).translate(u-.5,1.5,11.15),0x8d9298); });
    for(const [a,b] of [[-16,1.6],[6.8,15]]) { k.box(b-a,.9,.4,(a+b)/2,-1,11.15,0x8d9298); row(b-a,.28,u=>k.box(.04,1.4,.04,(a+b)/2+u,-.1,11.15,ink)); }
    k.cs=cs; return;
  }
  k.box(28,1.4,14.6,-1.4,-1.2,0,0x8d9298);
  // Porch, bell tower, side room
  k.box(9.2,10.4,8.6,-6.6,0,-.6,c).box(10,.55,9.4,-6.6,9.6,-.6,c2).add(new THREE.CylinderGeometry(3.7,6.7,1.5,4).rotateY(PI/4).translate(-6.6,10.9,-.6),0x7a8a83,ROOF);
  k.cyl(3.55,3.6,5,-6.6,11.4,-.6,c,8).cyl(3.95,3.7,.5,-6.6,16.4,-.6,c2,8); for(let i=0;i<8;i++) k.sub(-6.6,12.6,-.6,i*PI/4+PI/8,q=>q.arch(1.5,3.3,0,.5,3.34,ink)); 
  k.lathe([[3.75,0],[3.95,.8],[3.8,1.8],[2.9,3],[1.2,3.7],[.35,4.5],[.12,5.6],[0,6]],-6.6,16.8,-.6,blue,16);
  k.sub(-6.6,22.5,-.6,0,q=>q.cross(0,1.7));
  k.box(8,6.6,12.4,-6.4,0,1.2,c).box(8.4,.35,12.8,-6.4,6.5,1.2,green,ROOF); for(const u of [-8.6,-5.2]) k.arch(1.1,1.8,u,3,7.47,ink);
  k.sub(-13,0,-2.5,-PI/2,q=>q.box(5,3.8,4.6,0,0,0,c).add(new THREE.CylinderGeometry(2.6,2.6,5,12,1,false,-PI/2,PI).rotateX(-PI/2).translate(0,3.8,0),green,ROOF).arch(1.8,3.6,0,0,2.35,ink));
  // Nave with rounded gables, five bays, central dome
  k.box(16,8.4,14.2,4.2,0,0,c).box(16.6,.4,14.8,4.2,8.2,0,c2).add(new THREE.CylinderGeometry(3.4,10.6,3,4).rotateY(PI/4).scale(1.05,1,.94).translate(4.2,10,0),0x8a9692,ROOF);
  for(const s of [0,PI]) k.sub(8.4,0,0,s,q=>{ q.box(6.4,7.8,16,0,0,0,c).add(new THREE.CylinderGeometry(3.2,3.2,16,16,1,false,-PI/2,PI).rotateX(-PI/2).translate(0,7.8,0),c).add(new THREE.CylinderGeometry(3.45,3.45,15.4,16,1,true,-PI/2,PI).rotateX(-PI/2).translate(0,7.9,0),green,ROOF).add(new THREE.CircleGeometry(.8,14).translate(0,7.6,8.06),ink).add(new THREE.RingGeometry(.8,1.15,14).translate(0,7.6,8.1),c2).arch(1.2,3.4,0,2.8,8.06,ink); });
  for(const s of [0,PI]) k.sub(4,0,0,s,q=>row(14,3.4,u=>q.arch(1.1,3.4,u,3.1,7.16,ink)));
  k.cyl(2.35,2.35,4.4,4.2,10.6,0,c,16).cyl(2.65,2.45,.4,4.2,14.8,0,c2,16); for(let i=0;i<8;i++) k.sub(4.2,11.3,0,i*PI/4,q=>q.arch(.75,2.3,0,.6,2.34,ink));
  k.lathe([[2.4,0],[2.65,.6],[2.6,1.3],[1.9,2.3],[.8,2.9],[.25,3.6],[.08,4.4],[0,4.7]],4.2,15.2,0,blue,16); k.sub(4.2,19.7,0,0,q=>q.cross(0,1.5));
  k.cyl(3.6,3.6,7,12.2,0,-1,c,14).cyl(.2,3.9,1.8,12.2,7,-1,green,14,ROOF);
  k.box(9,6.4,4,6,0,-9.2,c).box(9.4,.3,4.4,6,6.4,-9.2,green,ROOF);
  // Gate porch towards the street
  k.sub(4.2,0,9.6,0,q=>{ for(const s of [-1,1]) q.box(.8,4,3,s*1.9,-.6,0,c); q.add(new THREE.CylinderGeometry(2.4,2.4,3.4,14,1,false,-PI/2,PI).rotateX(-PI/2).translate(0,3.4,0),green,ROOF).add(new THREE.RingGeometry(1.5,2.4,14,1,0,PI).translate(0,3.4,1.74),0xe5cf8d); });
  // Corner chapel with a green tent roof
  k.sub(-23.5,-.6,8,0,q=>{ q.box(4.6,4.6,4.6,0,-.6,0,c); around(q,4.6,4.6,(s,l,d)=>s.add(new THREE.CircleGeometry(2.1,14,0,PI).translate(0,3.9,d+.05),c).add(new THREE.RingGeometry(1.75,2.2,14,1,0,PI).translate(0,3.9,d+.1),green).arch(1.6,3.2,0,0,d+.06,ink)); q.cyl(.55,2.7,6.2,0,4.6,0,green,8,ROOF); onion(q,0,10.8,0,.8,0x5f8f86); q.cross(12.4,1.5); });
  k.cs=cs;
}

// ---- Church of St Michael of Tver ----
const TVER=[-2577.1,3256.9,-.095];
function tver(k,T,near) {
  const c=0xe3dccb, c2=0xd2c7ae, grey=0x8f9b9d, B=490.2, cs=k.cs; k.cs=5; k.at(...TVER,B);
  if(near) {
    around(k,12.2,12.2,(q,l,d)=>{}); k.sub(2.2,0,0,0,q=>around(q,12.4,12.2,(s,l,d)=>{ row(l,4.1,u=>s.frame(1.1,3.6,.3,.25,u,3,d,c2)); s.box(l+.3,.3,.4,0,8.7,d,0xb5694c); row(l,.8,u=>s.box(.35,.45,.3,u,8.2,d+.05,c2)); }));
    k.sub(-10.4,0,0,0,q=>around(q,8.4,8.4,(s,l,d)=>{ s.frame(3,5.6,.4,.3,0,9.2,d,c2).box(l+.3,.3,.4,0,8.6,d,0xb5694c); row(l,.8,u=>s.box(.35,.45,.3,u,14.1,d+.05,c2)); }));
    k.cs=cs; return;
  }
  k.box(27,6,12,-1.5,-5.6,0,0xaaa495,STONE);
  // Tower: open arches under curved gables, then the tent
  k.sub(-10.4,0,0,0,q=>{
    q.box(8.4,14.6,8.4,0,0,0,c).box(9,.4,9,0,14.5,0,c2); around(q,8.4,8.4,(s,l,d)=>{ s.add(new THREE.CylinderGeometry(3.1,3.1,1.2,16,1,false,-PI/2,PI).rotateX(-PI/2).translate(0,13.6,d-.55),c).arch(3,5.6,0,9.2,d+.05,ink).arch(1.6,3.6,0,.2,d+.05,ink).add(new THREE.RingGeometry(3,3.45,16,1,0,PI).translate(0,13.6,d+.1),grey); });
    q.cyl(.75,4.9,10.6,0,14.9,0,grey,8,ROOF); for(let i=0;i<4;i++) q.sub(0,18.2,0,i*PI/2,s=>s.box(1.3,2.7,1.4,0,-.5,2.5,0xa9b2b3).arch(.7,2.2,0,-.3,3.22,ink).add(new THREE.CylinderGeometry(.75,.75,1.5,8,1,false,-PI/2,PI).rotateX(-PI/2).translate(0,2.2,2.5),0xa9b2b3));
    q.cyl(1.15,.8,.7,0,25.4,0,0xa9b2b3,8).cyl(.75,.75,2.6,0,26,0,0xa9b2b3,8).cyl(1,.8,.4,0,28.4,0,grey,8); onion(q,0,28.7,0,1.15,grey); q.add(new THREE.SphereGeometry(.36,8,6).translate(0,31.4,0),gold).cross(31.6,3.4);
  });
  k.box(4,8.4,8.2,-4.6,0,.2,c).box(4.2,.3,8.8,-4.6,8.3,.2,grey,ROOF);
  // Nave with two tiers of kokoshniks, hipped roof, small dome
  k.sub(2.2,0,0,0,q=>{
    q.box(12.4,9,12.2,0,0,0,c).box(13,.35,12.8,0,8.9,0,c2);
    around(q,12.4,12.2,(s,l,d)=>{ row(l,4.1,(u,i)=>{ s.arch(1.1,3.6,u,3,d+.05,ink); s.add(new THREE.CylinderGeometry(1.95,1.95,.8,12,1,false,-PI/2,PI).rotateX(-PI/2).translate(u,9.2,d-.4),c).add(new THREE.RingGeometry(1.3,1.6,12,1,0,PI).translate(u,9.3,d+.06),c2).add(new THREE.CircleGeometry(.8,10,0,PI).translate(u,9.4,d+.05),i===1 ? ink : c2); });
      row(l-2,3.4,u=>s.add(new THREE.CylinderGeometry(1.6,1.6,1,12,1,false,-PI/2,PI).rotateX(-PI/2).translate(u,11.2,d-1.5),c).add(new THREE.RingGeometry(1,1.3,12,1,0,PI).translate(u,11.3,d-.96),c2)); });
    q.box(9.6,3.2,9.4,0,9,0,c).add(new THREE.CylinderGeometry(1.9,7.4,3.4,4).rotateY(PI/4).translate(0,13.6,0),grey,ROOF).box(2.9,2.2,2.9,0,15,0,0xa9b2b3).box(3.3,.3,3.3,0,17.1,0,grey).cyl(1.15,1.15,2.6,0,17.3,0,0xa9b2b3,8).cyl(1.45,1.2,.35,0,19.7,0,grey,8); onion(q,0,20,0,1.75,grey); q.add(new THREE.SphereGeometry(.36,8,6).translate(0,23.9,0),gold).cross(24.1,2.8);
  });
  k.cyl(3.9,3.9,7.6,10.2,0,.2,c,14).cyl(.2,4.2,2,10.2,7.6,.2,grey,14,ROOF); for(const a of [-.8,0,.8]) k.sub(10.2,0,.2,PI/2+a,q=>q.arch(.9,3,0,2.6,3.95,ink));
  k.cs=cs;
}

// ---- Evangelical Lutheran Church of Reconciliation ----
const LUTHER=[-1117.9,2219.8,.276];
function luther(k,T,near) {
  const c=0xcfc6b4, c2=0xbcb2a0, tile=0x8a5844, B=433.3; k.at(...LUTHER,B);
  const stone=STONE;
  if(near) { k.sub(-8.1,0,-1.5,-PI/2,q=>{ for(let i=0;i<14;i++) q.box(1.1,.12,.2,0,9.2+i*.42,1.25,0x3a3d40); q.box(1.7,2.7,.12,3.6,.1,.45,0x4a3326).box(1,.7,.1,5.6,1.4,.45,0x5b4a35); }); k.sub(-4.4,0,16.05,0,q=>row(20,3.2,u=>q.box(1.5,1.6,.1,u,1.2,.02,glazing,GLASS))); return; }
  // Faceted hall around the altar, higher towards the tower
  const w=(pts,h)=>{ const [x,z,a]=LUTHER; k.poly([pts.map(([u,v])=>rect(x,z,a,u,v,u,v)[0])],h+3,B-3,c,stone,0x8f8b83,0); k.at(...LUTHER,B); };
  w([[-7.8,4.9],[-7.9,-8],[-2.1,-8.1],[-2.5,-12.4],[.5,-15.2],[6.9,-16.1],[10.8,-13.5],[16.1,-5],[15.6,-1.4],[6.7,.2],[6.9,5]],9.6);
  k.sub(-8,0,-1.5,-PI/2,q=>{ // the front looks west; stepped slabs climb to the tower
    for(const [u,l,h,d] of [[-4.6,3.4,10.8,.2],[4.6,3.4,10.8,.2],[-2.6,3.2,12.4,.5],[2.6,3.2,12.4,.5]]) plate(q,[[u-l/2,-2],[u+l/2,-2],[u+l/2,u>0 ? h-1 : h],[u-l/2,u>0 ? h : h-1]],3.4,d,c,stone);
    const back=[]; for(let i=0;i<=7;i++) back.push([-.4-5.4*(1-Math.cos(i/7*PI/2)),15+6*(1-i/7)**0*Math.cos(i/7*PI/2)]);
    prism(q,[[1,-2],[1,21],...back,[-5.8,-2]],2,0,c,stone); for(const s of [-1,1]) q.box(.5,16.6,2,s*1.15,4,.35,c2,stone);
    q.box(1.3,6.4,.1,0,9,1.02,ink); q.sub(0,21,.7,PI/2,p=>p.cross(0,1.9,0x3b3e40)); q.box(9,1.2,1.6,0,-.9,.6,0x77736b);
  });
  for(const s of [0,1,2]) k.sub(-5.4,11.3+s*.9,-1.5,PI,q=>q.box(3,.35,.2,0,0,1.05,ink));
  k.sub(4,0,-15,PI-.2,q=>q.box(6.4,5.4,.3,0,0,.6,0x3c3632).box(7,.4,1,0,5.4,.6,c2));
  // Low side hall with a tiled roof
  k.box(22.6,5.6,11,-4.5,-2,10.6,c2,stone).sub(-4.5,0,10.6,0,q=>q.hall(22.6,11.4,3.6,2.8,0,c2,tile)); k.sub(-15.8,0,8,-PI/2,q=>q.box(5,3,.2,0,0,.1,ink));
}

// ---- Church of the Virgin Mary in Didube ----
const DIDUBE=[-2842.4,33.4,.13];
function didube(k,T,near) {
  const c=0xf1efe8, c2=0xdedbd0, base=0xc9bfa8, roof=0x5d666b, B=413.6, cs=k.cs; k.cs=6; k.at(...DIDUBE,B);
  const side=(q,d)=>{ // a wall that ends in a curved gable, with rings of arches
    if(near) { for(const r of [1.5,2.05,2.6,3.15]) q.add(new THREE.RingGeometry(r,r+.22,18,1,0,PI).translate(0,7.6,d+.12),c2); q.frame(1.5,4.2,.3,.3,0,4.4,d,c2).box(.08,3.8,.1,0,4.4,d+.1,0x9aa0a0); for(const e of [-1,1]) row(1,.3,u=>q.box(.16,.4,.2,e*5+u,9.4,d,c2)); return; }
    q.add(new THREE.CylinderGeometry(4.1,4.1,1.6,20,1,false,-PI/2,PI).rotateX(-PI/2).scale(1,1.12,1).translate(0,7.6,d-.8),c).add(new THREE.CylinderGeometry(4.35,4.35,1.3,20,1,true,-PI/2,PI).rotateX(-PI/2).scale(1,1.14,1).translate(0,7.6,d-.85),roof,ROOF).add(new THREE.ConeGeometry(.7,1.1,4).translate(0,12.4,d-.8),c).arch(1.5,4.2,0,4.4,d+.05,ink);
  };
  if(!near) {
    k.box(13.8,2.8,13.6,-.6,-.6,0,base,STONE).box(13.4,10.3,13,-.6,0,0,c).box(13.8,.4,13.4,-.6,10,0,c2).box(9,1.4,9,-.6,10.4,0,c).add(new THREE.CylinderGeometry(3.6,8.4,1.8,4).rotateY(PI/4).translate(-.6,12,0),roof,ROOF);
    // Three round apses in the east
    for(const [x,z,r,h] of [[6.4,-3.9,2.6,6],[7.6,0,3.1,6.6],[6.4,3.9,2.6,6]]) { k.cyl(r,r,h,x,0,z,c,16).cyl(r+.08,r+.08,2.4,x,-.6,z,base,16).cyl(.3,r+.3,1,x,h,z,roof,16,ROOF); k.sub(x,0,z,PI/2+z*-.12,q=>q.arch(.75,2.4,0,2.9,r+.05,ink)); }
    k.cyl(3.5,3.6,4.8,-.6,12.4,0,c,20).cyl(3.8,3.55,.4,-.6,17.1,0,c2,20); for(let i=0;i<10;i++) k.sub(-.6,13.4,0,i*TAU/10,q=>q.arch(.8,2.6,0,0,3.6,ink));
    k.lathe([[3.7,0],[3.4,1.2],[2.5,2.3],[1.2,2.9],[.9,3]],-.6,17.5,0,0x4d565b,20,ROOF).cyl(.85,.9,1.2,-.6,20.4,0,c2,10); onion(k,-.6,21.6,0,1,0x8b9396); k.sub(-.6,23.6,0,PI/2,q=>q.cross(0,1.5,0x8f7a3c));
    k.sub(-8.4,0,0,-PI/2,q=>q.box(6.6,4.4,3.4,0,0,0,c).box(7,.3,3.8,0,4.4,0,roof,ROOF).arch(1.7,3.2,0,.1,1.76,0x5a4030));
  } else for(let i=0;i<10;i++) k.sub(-.6,13.4,0,i*TAU/10,q=>q.frame(.8,2.6,.2,.25,0,0,3.45,c2));
  k.sub(-.6,0,0,0,q=>{ around(q,13.4,13,(s,l,d)=>side(s,d)); for(const s of [0,PI]) q.sub(0,0,0,s,p=>{ if(!near) p.box(2.6,.35,1.6,0,3.5,7,c).arch(1.7,3.1,0,0,6.57,0x5a4030); }); });
  k.cs=cs;
}

export const list=[
  {id:'skybridge', name:'Nutsubidze Skybridge', ka:'ნუცუბიძის ცათამბჯენები ხიდით', also:'Nutsubidze Sky Bridge skybridge Nutsubidze plateau bridges ნუცუბიძის პლატო ხიდი საჰაერო ხიდი', at:SKY, far:150, up:47, yaw:-1.6,
    text:'Three sixteen-storey blocks of the 1970s on a hillside, linked by footbridges high above the ground.', walls:[...blocks.map(([x,z,a,L,W,,cut])=>rect(x,z,a,-L/2+cut,-W/2,L/2,W/2)),O.sky4[0]], build:skybridge},
  {id:'axis', name:'Axis Towers', ka:'აქსის თაუერსი', also:'Axis Towers Pullman Tbilisi აქსის თაუერს პულმანი ჭავჭავაძის 37 მ', at:AXIS, far:340, up:143, yaw:.35,
    text:'Two turning towers with a hotel and offices, 37M Chavchavadze Avenue.', walls:[O.axisPod[0],O.axisWest[0]], build:axis},
  {id:'king', name:'King David Residences', ka:'კინგ დევიდ რეზიდენსი', also:'King David Residence Business Center კინგ დევიდი მეფე დავითი', at:KING, far:300, up:117, yaw:.9,
    text:'Residential tower and business centre in glass above the Queen Tamar Bridge.', walls:[O.king[0],O.kingBiz[0],O.kingPod[0]], build:king},
  {id:'bus', name:'Tbilisi Central Bus Terminal', ka:'თბილისის ცენტრალური ავტოსადგური', also:'Ortachala bus station central bus terminal ორთაჭალის ავტოსადგური ორთაჭალა', at:BUS, far:105, up:13, yaw:2.75,
    text:'Soviet bus terminal in Ortachala under one broad coffered roof, with a relief of wheels on its end wall.', walls:[rect(...BUS,-50,-9.2,52.4,9.2)], clear:[O.bus[0]], build:bus},
  {id:'nevsky', name:'Church of Alexander Nevsky', ka:'წმინდა ალექსანდრე ნეველის ეკლესია', also:'St Alexander Nevsky Church Russian church Nevski ალექსანდრე ნეველი რუსული ეკლესია', at:NEVSKY, far:62, up:24, yaw:.15, lit:1,
    text:'Russian Orthodox church of 1864 with blue domes, near Marjanishvili Street.', walls:[O.nevsky[0],rect(...NEVSKY,-25.9,5.6,-21.1,10.4)], build:nevsky},
  {id:'tver', name:'Church of St Michael of Tver', ka:'წმინდა მიქაელ ტვერელის ეკლესია', also:'Mikhail Tverskoy church St Michael Tver მიხეილ ტვერელი', at:TVER, far:70, up:34, yaw:-2.5, lit:1,
    text:'Church above Vera with a tall tent-roofed belfry and silver domes.', walls:[O.tver[0]], build:tver},
  {id:'luther', name:'Lutheran Church of Reconciliation', ka:'ევანგელურ-ლუთერული შერიგების ეკლესია', also:'Evangelical Lutheran Church Tbilisi German church ლუთერანული ეკლესია კირხა', at:LUTHER, far:62, up:23, yaw:-1.7,
    text:'Pale stone church of 1997 with a slender tower, in the old German cemetery garden.', walls:[O.luther[0]], build:luther},
  {id:'didube', name:'Church of the Virgin Mary, Didube', ka:'დიდუბის ღვთისმშობლის ეკლესია', also:'Didube Church St Mary Didube Pantheon დიდუბის ეკლესია დიდუბის პანთეონი', at:DIDUBE, far:58, up:25, yaw:.75, lit:1,
    text:'White church of 1883 in the Didube Pantheon, with curved gables and a dark dome.', walls:[O.didube[0]], build:didube},
];
