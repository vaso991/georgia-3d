// Surroundings of the metro stations: market halls, shops, kiosks and yards.
// Shaped from aerial views, street panoramas and public photographs. Heights are approximate.
import * as THREE from 'three';
import {shops, outlines, rows, kiosks, stalls, lamps, fronts, oval, vazhaSite, vents} from './data/stationareas.js';
import {fronts as venueFronts} from './data/venues.js';
import {branches} from './data/banks.js';
import {markets} from './data/markets.js';
import {pharmacies} from './data/pharmacies.js';
import {supermarkets} from './data/supermarkets.js';
import {fastfood} from './data/fastfood.js';

const PI=Math.PI, glass=0x35505f, steel=0x4b555b, white=0xecebe5, stone=0xcfc7b7, concrete=0xa3a4a1, asphaltTop=.27;
const paints=[0xa8362f,0x34618c,0xc29238,0x3f7557,0x5f4e78,0xc9c6bc,0x2b3238,0xae5f36];
const offset=(x,z,a,u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v];
const rectangle=(x,z,a,u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(p=>offset(x,z,a,...p));
// Repeatable choice, so every visit shows the same market.
const pick=(x,z,n)=>Math.floor(Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1*n);

// Named restaurants, banks and chain stores bring their own shop front.
const named=[...venueFronts.map(([,x,z,a,w])=>[x,z,a,w]),...branches.filter(b=>!b[1].startsWith('totem')).map(b=>b.slice(2,6)),...markets.map(r=>r.slice(1,5)),...pharmacies.map(r=>r.slice(1,5)),...[...supermarkets,...fastfood].map(r=>r.slice(1,5))];
const atDoor=(x,z)=>named.some(([X,Z,A,w])=>{ const dx=x-X, dz=z-Z, v=dx*Math.sin(A)+dz*Math.cos(A); return v>0 && v<4 && Math.abs(dx*Math.cos(A)-dz*Math.sin(A))<w/2; });
const taken=(x,z,a,l)=>named.some(([X,Z,A,w])=>{ const dx=x-X, dz=z-Z; return Math.cos(a-A)>.9 && Math.abs(dx*Math.sin(A)+dz*Math.cos(A))<2 && Math.abs(dx*Math.cos(A)-dz*Math.sin(A))<(w+l)/2; });
// One glazed shop bay with its fascia, standing on the pavement at its foot.
function shopBay(k,T,x,z,a,u,bay,awning) {
  const [X,Z]=offset(x,z,a,u,.6), c=paints[pick(X,Z,paints.length)], kind=pick(Z,X,5);
  k.at(...offset(x,z,a,u,0),a,T.at(X,Z)+.28);
  if(taken(...offset(x,z,a,u,0),a,bay)) return [u,-1];
  if(kind===4) k.box(bay-.7,2.4,.09,0,0,.04,0x9ea3a4,8); // Closed shutter.
  else k.box(bay-.5,2.45,.08,0,.12,.03,glass,5).box(bay-.4,.12,.14,0,.02,.06,steel).box(.07,2.45,.14,0,.12,.06,white).box(.95,2.1,.12,bay*.27,.05,.06,0x22303a,5);
  k.box(bay-.16,.6,.18,0,2.68,.08,c);
  if(kind===2 && awning) k.quads([[[-bay/2+.2,2.68,.1],[bay/2-.2,2.68,.1]],[[-bay/2+.2,2.25,1.35],[bay/2-.2,2.25,1.35]]],c);
  return [u,kind];
}
// Low commercial building: glazed bays, coloured fascias and rooftop units.
function shop(k,T,[ring,h,wall,roof,narrow]) {
  const levels=ring.map(p=>T.at(...p)), y=Math.max(...levels)+.2, base=Math.min(...levels)-.7;
  k.at(...ring[0],0,y).poly([ring],y+h-base,base,wall,0,roof,2).band(ring,y+h-.12,.42,.12,0x8f9190);
  let widest=0;
  k.edges(ring,(x,z,l,a)=>{
    if(l<2.6) return;
    const n=Math.max(1,Math.round(l/4.3)), bay=l/n;
    for(let i=0;i<n;i++) {
      const [u,kind]=shopBay(k,T,x,z,a,(i+.5-n/2)*bay,bay,!narrow);
      if(h>5.8) for(const e of bay>3?[-1,1]:[0]) k.box(1.35,1.45,.08,e*bay/4,4.15,.03,glass,5).box(1.5,.1,.2,e*bay/4,4.03,.06,white);
      if(h>5.8 && kind===1) k.box(.8,.55,.35,0,3.5,.2,0xd8dad8);
    }
    widest=Math.max(widest,l);
  });
  if(widest>14) for(let i=0;i<Math.min(5,widest/9);i++) {
    const p=ring[i%ring.length], c=ring.reduce((s,q)=>[s[0]+q[0]/ring.length,s[1]+q[1]/ring.length],[0,0]);
    k.at(p[0]+(c[0]-p[0])/2,p[1]+(c[1]-p[1])/2,.4,y+h).box(1.5,.9,1,0,0,0,0xc7cac9);
  }
}
function kiosk(k,T,x,z,a,c=0xc8362f,w=2.7) {
  const y=T.at(x,z)+asphaltTop;
  k.at(x,z,a,y).box(w,2.5,2.1,0,-.25,0,0xd8d8d2).box(w-.25,1.25,.08,0,.95,1.04,glass,5).box(w+.3,.5,2.7,0,2.25,.1,c).box(w-.1,.75,.5,0,.05,1.2,0x8b7a62);
  for(let i=0;i<5;i++) k.box(w/6,.22,.36,(i-2)*w/5.4,.8,1.22,paints[(i+pick(x,z,8))%8]);
}
// A market umbrella over a table of goods.
function stall(k,T,x,z,a,c,umbrella=true) {
  const y=T.at(x,z)+asphaltTop;
  k.at(x,z,a,y).box(1.9,.07,1,0,.72,0,0x8d7a5c);
  for(const u of [-.85,.85]) k.box(.07,.95,.9,u,-.2,0,steel);
  for(let i=0;i<4;i++) k.box(.4,.1+.05*pick(x+i,z,4),.7,(i-1.5)*.46,.79,0,paints[pick(x+i,z-i,8)]);
  if(umbrella) k.cyl(.03,.03,2.5,0,-.2,-.35,steel,6).lathe([[1.55,0],[1.5,.1],[0,.62]],0,2,-.35,c,8);
}
function lamp(k,T,x,z,h=6) {
  k.at(x,z,0,T.at(x,z)).cyl(.07,.12,h,0,0,0,0x2d3437,8).box(1.6,.08,.12,0,h-.05,0,0x2d3437);
  for(const u of [-.75,.75]) k.lathe([[0,0],[.2,.1],[.24,.32],[0,.5]],u,h-.35,0,0xf6efdc,8,9);
}
function minibus(k,T,x,z,a,coach) {
  const L=coach?11.4:5.6, W=coach?2.5:2, H=coach?2.75:1.95, c=coach?coach==='bus'?0x57a83c:[0xf1f0ea,0xe7e5dc,0xf3c33b][pick(x,z,3)]:[0xf2f1ec,0xf2f1ec,0xe9e8e2,0xf2f1ec,0xc9cccb,0xf2f1ec,0xf0c23c,0x33537d][pick(x,z,8)];
  const at=d=>T.at(x+Math.sin(a)*d,z+Math.cos(a)*d), y=(at(L/2)+at(-L/2))/2+asphaltTop, tilt=(at(L/2)-at(-L/2))/L;
  k.at(x,z,a,y);
  const part=(w,h,d,u,v,s,colour,m=0)=>k.add(new THREE.BoxGeometry(w,h,d).translate(u,v+h/2,s).rotateX(-Math.atan(tilt)),colour,m);
  part(W,H*.45,L,0,.38,0,c); part(W-.1,H*.5,L-(coach?.1:.95),0,.38+H*.45,coach?0:-.42,coach==='bus'?0x23292c:c);
  part(W+.02,H*.3,L-(coach?1.1:2.1),0,.45+H*.5,coach?-.2:-.55,glass,5);
  k.add(new THREE.BoxGeometry(W-.18,H*.42,.08).rotateX(coach?-.08:-.62).translate(0,.4+H*.68,L/2-(coach?0:.62)).rotateX(-Math.atan(tilt)),glass,5);
  part(W-.2,.16,.06,0,.62,L/2,0xe9edee,9); part(W-.1,.2,.1,0,.34,-L/2,0x3a3f42);
  for(const e of [-1,1]) for(const v of [-.31,.33]) k.add(new THREE.CylinderGeometry(.36,.36,.24,10).rotateZ(PI/2).translate(e*(W/2-.1),.36,v*L).rotateX(-Math.atan(tilt)),0x17191b);
}
// Painted panels, optionally under scaffold netting, along an open line.
function hoarding(k,T,fence,net) {
  fence.forEach((p,i)=>{
    if(i===fence.length-1) return;
    const q=fence[i+1], l=Math.hypot(q[0]-p[0],q[1]-p[1]), n=Math.ceil(l/3);
    for(let j=0;j<n;j++) {
      const X=p[0]+(q[0]-p[0])*(j+.5)/n, Z=p[1]+(q[1]-p[1])*(j+.5)/n;
      k.at(X,Z,Math.atan2(-(q[1]-p[1]),q[0]-p[0]),T.at(X,Z)).box(l/n+.02,2.3,.08,0,-.3,0,j%2?0x5f8f6c:0x6b9a78,2);
      if(net) k.box(l/n+.02,1.7,.05,0,2.1,-.25,j%3?0x7fae8c:0x8dbb99).box(.08,4.4,.08,-l/n/2,-.3,-.3,steel);
    }
  });
}
const each=([,x0,z0,x1,z1,,n],fn)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;fn(x0+(x1-x0)*t,z0+(z1-z0)*t,i);}};
// Positions of ordinary parked cars, drawn by the instanced car mesh in app.js.
export const parkedCars=[];
for(const row of rows) if(row[0]==='car') each(row,(x,z,i)=>{ if(pick(x,z,9)) parkedCars.push([x,z,row[5]+(pick(z,x,2)&&i%3===0?PI:0)]); });

// ---- Akhmeteli Theatre: concrete station hall, bazaar and Gldani Mall ----
const akh=[-364.04,-6841.65,1.76278];
const akhHall=rectangle(...akh,-13,20,-20,-.05), akhWing=rectangle(...akh,-16.4,-13,-.05,16.5);
const bazaar=[[-415.5,-6817.5],[-391.5,-6846.5],[-382.6,-6826.2],[-362,-6823.6],[-345.5,-6826.2],[-339.5,-6823],[-353.6,-6812.4],[-356.9,-6813.7],[-382.8,-6797.3],[-387.7,-6799.9],[-408,-6788.8],[-411.4,-6792.8],[-425,-6801]];
function mallFront(k,T,ring,h,floors,wall,roof,flush) {
  const levels=ring.map(p=>T.at(...p)), y=Math.max(...levels)+.2, base=Math.min(...levels)-.7;
  k.at(...ring[0],0,y).poly([ring],y+h-base,base,wall,0,roof,0).band(ring,y+h-.2,.7,.18,0xd0d2d1);
  k.edges(ring,(x,z,l,a,i)=>{
    if(l<4.5) return;
    const g=T.at(...offset(x,z,a,0,1))+.28, top=y+h-g, fh=(top-4.6)/(floors-1), n=Math.max(1,Math.round(l/5.2)), bay=l/n;
    k.at(x,z,a,g).box(l-.4,3.3,.14,0,.1,.04,glass,5).box(l+.1,.85,flush?.16:.5,0,3.45,flush?.02:.2,white);
    for(let j=0;j<=n;j++) k.box(.34,3.4,flush?.2:.34,(j-n/2)*(bay-.06),0,flush?.03:.14,0xb9bcbb);
    for(let j=0;j<n;j++) {
      const u=(j+.5-n/2)*bay;
      k.box(bay-.5,.5,flush?.04:.1,u,3.62,flush?.1:.48,paints[pick(x+j*3,z,8)]);
      for(let f=0;f<floors-1;f++) (i+j+f)%3===0
        ? k.box(bay-.22,fh-.25,.12,u,4.7+f*fh,.05,0xb4babb,2)
        : k.box(bay-.6,fh*.52,.1,u,4.9+f*fh+fh*.2,.04,glass,5).box(bay-.5,.12,.22,u,4.82+f*fh+fh*.2,.08,white);
      k.box(.07,top-4.6,.1,u-bay/2,4.5,.04,0x9ea2a2);
    }
  });
  return y+h;
}
function akhmeteli(k,T) {
  const [x,z,a]=akh, y=T.at(x,z)+.3;
  const low=Math.min(...akhHall.concat(akhWing).map(p=>T.at(...p)))-.7;
  // Station hall: grey concrete slabs above a dark entrance recess.
  k.at(x,z,a,y).poly([akhHall],y+9.2-low,low,concrete,0,0x8b8d8c,0).poly([akhWing],y+7-low,low,0x999a96,0,0x8b8d8c,0);
  for(let i=0;i<22;i++) k.box(1.46,4.1,.16,-12.25+i*1.5,5.05,.02,i%5===3?0xb3b4b0:0xaaaba7);
  k.box(33.2,.35,.6,3.5,9.1,-.05,0xbcbdb9).box(33,.14,.5,3.5,5,.1,0x7f8280);
  k.box(13.4,2.15,.7,0,4.15,.45,0xd7d8d4).box(13,.12,.8,0,4.1,.5,0x6d7274);
  k.box(12.6,4,.12,0,0,.02,0x39424a);
  for(let i=0;i<8;i++) k.box(1.42,2.75,.08,-5.4+i*1.54,.02,.12,glass,5).box(.1,3.95,.2,-6.2+i*1.54,0,.12,0x8c9396);
  k.box(12.6,.12,.2,0,2.78,.14,0x8c9396).box(12.4,.05,2.3,0,3.98,1,0xfff4da,9);
  // Shop units under posters on either side of the entrance.
  for(const [u,n] of [[-10,2],[8.6,1],[12.4,1],[16.2,1]]) {
    k.box(n===2?5.4:3.6,2.6,.1,u,.05,.06,pick(u,n,2)?glass:0x9aa0a0,5).box(n===2?5.6:3.7,1,.16,u,2.75,.1,[0xe7cf2f,0xe9e5d8,0x2f6fae,0xe7cf2f][Math.round(u+10)%4]);
  }
  for(let i=0;i<5;i++) k.box(1.5,.9,.1,7+i*2.6,3.95,.08,[0xe7cf2f,0xd8d6cc,0x3a8a5c,0xe7cf2f,0xc8362f][i]);
  // Raised row of shops along the southern side.
  k.sub(-13,0,8.2,PI/2,q=>{
    q.box(16.2,.3,1.2,0,0,.5,0xb4ada0,1).box(16.2,.15,1.7,0,0,.8,0xb4ada0,1);
    for(let i=0;i<4;i++) q.box(3.5,2.6,.1,-6+i*4,.35,.05,glass,5).box(3.8,.7,.2,-6+i*4,3,.1,paints[i+2]);
    q.box(16.4,2.6,.12,0,4.1,.04,0xa9aaa6);
  });
  // Round stone planter, and stalls around the edge of the square.
  k.sub(12,0,14.5,0,q=>q.cyl(3,3.15,.55,0,-.2,0,0xb0a99b,24,1).cyl(2.65,2.65,.1,0,.32,0,0x5f7a3b,20));
  for(let i=0;i<6;i++) stall(k,T,...offset(x,z,a,-7.2-(i%2)*2.6,4+Math.floor(i/2)*4.4),a+PI/2,[0xc8362f,0x2f6fae,0xe7e4da][i%3]);
  for(let i=0;i<5;i++) stall(k,T,...offset(x,z,a,6.8+(i%2)*2.4,4.2+i*2.6),a-PI/2,[0x2f6fae,0xe7e4da,0xc8362f][i%3],i%3!==1);
  kiosk(k,T,...offset(x,z,a,16.6,3.2),a,0xe0a32e);
  shop(k,T,[bazaar,6.9,0xb9b3a4,0xe3ddcc]);
  // Ridged roof lights along the market hall.
  const roof=Math.max(...bazaar.map(p=>T.at(...p)))+7.2;
  for(const [X,Z,L] of [[-386,-6812,42],[-372,-6815,24],[-401,-6809,26]]) k.at(X,Z,-.58,roof).hall(L,3.4,.5,.7,0,0xd8d2c1,0xf0eadb,0);
  // The mall: several joined volumes with plant on the roof.
  const top=mallFront(k,T,outlines.gldani,14.6,4,0xcfd0cd,0x8f9495);
  k.at(0,0,0,0).poly([[[-352,-6911],[-343,-6918],[-339.5,-6903],[-350,-6894]]],3.4,top,0xb9bebf,2,0x9da3a4,0).poly([[[-366,-6897],[-352,-6890],[-347,-6874],[-362,-6871]]],1.4,top,0xb3b7b7,0,0xa8adad,2);
  for(let i=0;i<16;i++) k.at(-362+(i%4)*5.4,-6889+Math.floor(i/4)*7+(i%2)*2,.25,top+(i<8?1.4:0)).box(2.6,1.1,1.6,0,0,0,0xdadcda).cyl(.5,.5,.12,-.6,1.1,0,steel,10);
  const east=mallFront(k,T,outlines.gldaniEast,12.4,4,0xd9d2bf,0xdad7cd);
  for(const v of [-7,3,13]) k.at(-306,-6880-v,1.4,east).hall(20,7,.25,1.1,0,0xd8d5cb,0xe9e6dd,0);
  for(const [X,Z,A] of [[-318,-6843.5,1.2],[-309,-6857.6,1.45]]) kiosk(k,T,X,Z,A,0x2f6fae);
  for(const p of [[-300,-6915],[-326,-6929],[-343,-6940]]) lamp(k,T,...p,8);
}

// ---- Sarajishvili: small shops and the curved row above the wood ----
function sarajishvili(k,T) {
  shop(k,T,[outlines.viking,4.6,0xb3bcc4,0xb9cdda]);
  for(const [x,z,a,c] of [[-1720,-5955.3,-.95,0xc8362f],[-1731.8,-5944.1,-.95,0x3a8a5c],[-1725.6,-5949.8,-.95,0x2b3238],[-1714.4,-5960.2,-.95,0xe0a32e]]) kiosk(k,T,x,z,a,c);
  for(const [i,p] of [[-1711.5,-5939.8],[-1708,-5938.6],[-1698.2,-5942.5],[-1694.9,-5941.6],[-1715.9,-5941.4],[-1699,-5946.8]].entries()) stall(k,T,...p,i*.6,paints[i]);
  // Planted strip beside the shops.
  for(const [x,z,w,d,a] of [[-1711.2,-5934.4,9,1.8,.18]]) k.at(x,z,a,T.at(x,z)).box(w,.95,d,0,-.4,0,0xa9a294,1).box(w-.5,.1,d-.5,0,.5,0,0x5f7a3b);
  // Attendant's hut and barrier of the large car park.
  k.at(-1688,-5979,.7,T.at(-1688,-5979)+.26).box(2.4,2.5,2.2,0,-.2,0,0xd7d5cb).box(2,1,.06,0,1,1.1,glass,5).box(3,.18,2.8,0,2.3,0,0x2f6fae).box(.2,1.1,.2,2.4,-.1,1,0xd0672b).box(4,.1,.08,4.4,.85,1,0xc8362f);
  for(const p of [[-1663,-5999],[-1648,-6009],[-1716,-5952],[-1729,-5984]]) lamp(k,T,...p,8);
}

// ---- Ghrmaghele: round food pavilion, park circle and kiosks ----
export const park=[-2471.2,-3897.8,9.4];
function ghrmaghele(k,T) {
  const ring=outlines.noste, y=Math.max(...ring.map(p=>T.at(...p)))+.2;
  k.at(...ring[0],0,y).poly([ring],y+3.4-Math.min(...ring.map(p=>T.at(...p)))+.6,Math.min(...ring.map(p=>T.at(...p)))-.6,0xe9e6dc,0,0xb9a98a,0).band(ring,y+3.1,.5,.25,0xb89a62);
  k.edges(ring,(x,z,l,a)=>{
    if(l<1.4) return;
    const n=Math.max(1,Math.round(l/1.7)), w=l/n;
    k.at(x,z,a,y);
    for(let i=0;i<n;i++) { const u=(i+.5-n/2)*w; k.box(w-.1,2.7,.06,u,.25,.04,0xf3f0e6).box(.08,2.9,.1,u-w/2,.15,.05,0x24282b).cyl(.34,.34,.06,u,1,.06,0xd49a45,12); k.box(w*.55,.32,.05,u,2.2,.06,0xc8362f); }
  });
  const [x,z,a]=[-2476.87,-3943.75,2.80765];
  // On the street above the entrance.
  for(const [i,[u,v]] of [[-3.2,-2.6],[-.2,-3],[2.7,-2.5],[5.8,-1.4],[7.2,2.2]].entries()) stall(k,T,...offset(x,z,a,u,v),a,[0x3a8a5c,0xc8362f,0xc8362f,0x2f6fae,0xd0672b][i]);
  kiosk(k,T,...offset(x,z,a,7.4,6.6),a-1.4,0x2b3238,3.4); kiosk(k,T,...offset(x,z,a,7.3,11.6),a-1.4,0xc8362f,3);
  k.at(...offset(x,z,a,-6.6,-4.6),0,T.at(...offset(x,z,a,-6.6,-4.6))+.27).cyl(1.05,1.05,2.4,0,-.2,0,0x2c3331,10).cyl(1.35,1.25,.3,0,2.2,0,0x23292b,10).lathe([[1.1,0],[.7,.5],[0,.75]],0,2.5,0,0x3a4243,10);
  // Sanzona Park: paved circle, small basin, benches and lamps.
  const [X,Z,R]=park, h=T.at(X,Z)+.27;
  k.at(X,Z,0,h).cyl(2.7,2.8,.75,0,-.25,0,0xb7b0a2,24,1).cyl(2.35,2.35,.06,0,.45,0,0x5f93a3,20,5).lathe([[.45,0],[.3,.8],[1,1.2],[1.05,1.3],[0,1.3]],0,.3,0,0xb7b0a2,14,1);
  for(let i=0;i<8;i++) { const t=i*PI/4+.2; k.sub(Math.sin(t)*(R-1.5),0,Math.cos(t)*(R-1.5),t+PI,q=>q.box(1.8,.08,.45,0,.45,0,0x8a6a43).box(1.8,.45,.07,0,.6,-.22,0x8a6a43).box(.1,.6,.4,-.7,-.15,0,0x2d3437).box(.1,.6,.4,.7,-.15,0,0x2d3437)); }
  for(const p of [[-2480.5,-3904],[-2462,-3891],[-2475.8,-3920],[-2459.2,-3951.5]]) lamp(k,T,...p,4.6);
}

// ---- Didube: vaulted bus hall, stalls between the sheds and taxi yard ----
function didube(k,T) {
  const f=outlines.vaults, [A,B,C]=f, len=Math.hypot(B[0]-A[0],B[1]-A[1]), W=Math.hypot(C[0]-B[0],C[1]-B[1]);
  const x=(A[0]+C[0])/2, z=(A[1]+C[1])/2, a=Math.atan2(-(A[1]-B[1]),A[0]-B[0]), y=Math.max(...f.map(p=>T.at(...p)))+.25, low=Math.min(...f.map(p=>T.at(...p)))-.7;
  const n=13, w=len/n, wall=3.1;
  k.at(x,z,a,y).poly([f],y+wall-low,low,0xd9cdb9,0,0x8d8a83,0);
  const arc=(r,v,m=10)=>Array.from({length:m+1},(_,j)=>[-Math.cos(j/m*PI)*r,wall+Math.sin(j/m*PI)*r*.94,v]);
  for(let i=0;i<n;i++) k.sub((i+.5-n/2)*w,0,0,0,q=>{
    const r=w/2-.06, v=W/2+.35;
    q.quads([arc(r,-v),arc(r,v)],0xb04a2e,2).quads([arc(r-.16,-v),arc(r-.16,v)],0x8f3a24);
    q.quads([arc(r+.04,-v).slice(4,7),arc(r+.04,v).slice(4,7)],0x7f9489,2);
    for(const e of [-1,1]) {
      const fan=arc(r-.3,e*(W/2+.02)); q.quads([fan,fan.map(()=>[0,wall,e*(W/2+.02)])],0x51656c,5);
      const rim=arc(r,e*v), inner=arc(r-.42,e*v); q.quads([rim,inner],0xb8432a);
      for(const u of [-r*.42,0,r*.42]) q.box(.1,r*.8,.1,u,wall,e*(W/2+.08),0xb8432a);
      q.box(w-.9,2.5,.1,0,0,e*(W/2+.03),i%4===1?0x9aa0a0:glass,5).box(w-.5,.55,.24,0,2.55,e*(W/2+.1),paints[(i*3)%8]).box(.4,wall,.3,w/2,0,e*(W/2+.05),0xc9bda8);
    }
  });
  for(const f of [outlines.shelterEast,outlines.shelterSouth]) {
    const y=Math.max(...f.map(p=>T.at(...p)))+3.7;
    k.at(...f[0],0,y).poly([f],.25,y,0x6d757c,0,0x767f87,2);
    k.edges(f,(x,z,l,a)=>{ for(let i=0,n=Math.max(1,Math.round(l/6));i<n;i++) { const p=offset(x,z,a,(i+.5-n/2)*l/n,-.5), g=T.at(...p); k.at(...p,0,g).cyl(.1,.1,y-g+.05,0,0,0,steel,8); } });
  }
  // Continuous rows of sheet-metal stalls behind the long market building.
  const sheet=[0x9c6f5b,0xa9a39a,0x8d8f8e,0xb08a78,0x7c8b96,0xb8b3a8];
  for(let i=0;i<6;i++) for(let j=0;j<9;j++) {
    const X=-3396+i*4.6, Z=-2300+j*8+(i%2)*1.2, g=T.at(X,Z)+.26, c=sheet[pick(X,Z,6)];
    k.at(X,Z,0,g).box(2.9,.09,7.6,0,2.55+.2*(j%2),0,c,2).box(1.5,.8,7,0,-.05,0,0x7f705c);
    for(const e of [-1,1]) k.box(.08,2.8,.08,1.3,-.2,e*3.5,steel).box(.08,2.8,.08,-1.3,-.2,e*3.5,steel);
    for(let m=0;m<5;m++) k.box(1.3,.2,1.1,0,.75,-2.7+m*1.35,paints[pick(X+m,Z,8)]);
  }
  // The busy passage that leads from Transporti Street to the underpass.
  for(let i=0;i<13;i++) if(i!==12) stall(k,T,-3421+i*3.4,-2202.4-(i%2)*.8,0,[0xc8362f,0x2f6fae,0xe7e4da,0xe0a32e][i%4]);
  for(const [X,Z,A,c] of [[-3386,-2194.6,PI/2,0x3a8a5c],[-3405,-2195.4,PI,0xc8362f],[-3416,-2195.8,PI,0xe0a32e]]) kiosk(k,T,X,Z,A,c);
  for(const p of [[-3424,-2176],[-3402,-2158],[-3491,-2228],[-3463,-2262],[-3290,-2235],[-3271,-2212]]) lamp(k,T,...p,9);
  for(const [X,Z] of [[-3311.8,-2229.6],[-3311.8,-2217.4]]) kiosk(k,T,X,Z,PI/2,Z<-2220?0xc8362f:0x2f6fae);
}
// Enclosed footbridge from the platform, across the eastern track to the street.
const bridge={x0:-3333.2,x1:-3316.6,foot:-3304.2,z:-2223.4};
export const bridgeWalls=[[[bridge.x0,-2232.6],[-3326.2,-2232.6],[-3326.2,-2220.7],[bridge.x0,-2220.7]],[[-3318.8,-2226],[-3306.4,-2226],[-3306.4,-2220.8],[-3318.8,-2220.8]]];
export function didubeBridge(k,T,y) {
  const {x0,x1,foot,z}=bridge, deck=y+3.55, cream=0xe3dfd3;
  const roof=(xa,ya,xb,yb)=>{
    const arc=(x,h)=>Array.from({length:9},(_,j)=>[x,h+2.45+Math.sin(j/8*PI)*1.15,z-Math.cos(j/8*PI)*2.75]);
    k.at(0,0,0,0).quads([arc(xa,ya),arc(xb,yb)],0xe9eae6,2).quads([arc(xa,ya-.1),arc(xb,yb-.1)],0xd5d6d0);
    for(let i=0;i<=6;i++) { const t=i/6, p=arc(xa+(xb-xa)*t,ya+(yb-ya)*t-.04); for(let j=1;j<9;j++) k.beam(p[j-1],p[j],.05,0x9aa3a5,4); }
  };
  // Stair hall at the northern end of the platform.
  const [hall]=bridgeWalls;
  k.at(-3329.7,-2226.6,0,y).box(7,7.2,11.9,0,-.05,0,cream).box(7.6,.35,12.5,0,7.1,0,0x8f9596).box(7.1,.5,12,0,3.2,0,0xc5202c);
  for(const e of [-1,1]) for(let i=0;i<4;i++) k.box(.1,2.1,1.9,e*3.52,.7,-4.3+i*2.7,glass,5).box(.1,2.1,1.9,e*3.52,4.1,-4.3+i*2.7,glass,5);
  k.box(5.6,2.9,.12,0,0,6,0x26323a,5).box(6.2,.3,1.6,0,2.95,6.6,cream);
  // Gallery across the track, on a pier outside the fence.
  k.at((hall[1][0]+x1)/2,z,0,deck);
  const L=x1-hall[1][0];
  k.box(L,.35,5.3,0,-.35,0,0xa9a9a4);
  for(const e of [-1,1]) k.box(L,1.05,.12,0,0,e*2.6,0xc9cbc6).box(L,1.35,.06,0,1.05,e*2.6,glass,5).box(L,.1,.16,0,2.4,e*2.6,0x9aa3a5);
  roof(-3326.4,deck,x1,deck);
  const ground=T.at(x1,z)-.6;
  for(const e of [-1,1]) k.at(x1-.5,z+e*2.1,0,ground).box(.7,deck-ground-.3,.7,0,0,0,0xb6b5af);
  // Roofed flight down to the street.
  const end=T.at(foot,z)+.28, n=Math.ceil((deck-end)/.165), run=(foot-x1-.3)/n;
  for(let i=0;i<n;i++) { const top=deck-(i+1)*(deck-end)/n; k.at(x1+(i+.5)*run,z,0,top).box(run+.02,.34,4.9,0,-.34,0,i%2?0xbbb7ac:0xb1ada2); }
  for(const e of [-1,1]) {
    const w=z+e*2.55, s=T.at(foot,w)-.5;
    k.at(0,0,0,0).quads([[[x1,ground,w],[foot,s,w]],[[x1,deck+1,w],[foot,end+1,w]]],0xc9c5b9,1)
      .quads([[[x1,deck+1,w],[foot,end+1,w]],[[x1,deck+2.45,w],[foot,end+2.45,w]]],glass,5);
    for(let i=0;i<=5;i++) { const t=i/5, X=x1+(foot-x1)*t, h=deck+(end-deck)*t; k.at(X,w,0,h).box(.12,2.5,.12,0,0,0,0x9aa3a5); }
  }
  roof(x1,deck,foot+.8,end);
}

// ---- Marjanishvili: arcaded block with a corner tower and the square ----
const front=outlines.marjanishvili;
function marjanishvili(k,T) {
  // Ground floor level with the square; the street behind climbs past it.
  const f=front, y=T.at(-1869.1,2240.91)+.25, low=Math.min(...f.map(p=>T.at(...p)))-.7;
  const cream=0xe0d2b1, trim=0xf0ead9, rough=0x8f8a7f, h=20.2, floor=3.35, first=6;
  k.at(...f[0],0,y).poly([f],y-low,low,rough,1).poly([f],h,y,cream,0,0x9a9d9c,2).band(f,y+h-.55,.4,.45,trim).band(f,y+5.35,.35,.16,trim);
  const window=(q,u,v,z,balcony)=>{
    q.box(1.5,2.25,.14,u,v,z+.02,trim).box(1.12,1.95,.1,u,v+.14,z+.08,0x35434a,5).box(.07,1.95,.05,u,v+.14,z+.14,0xe9e4d6).box(1.12,.07,.05,u,v+1.42,z+.14,0xe9e4d6).box(1.8,.14,.3,u,v+2.32,z+.1,trim);
    if(balcony) { q.box(2.3,.14,.95,u,v-.16,z+.45,trim); for(let i=0;i<9;i++) q.box(.05,.85,.05,u-1.1+i*.275,v,z+.88,0x3a3d3c); q.box(2.3,.06,.07,u,v+.85,z+.88,0x3a3d3c); }
  };
  const rail=(q,l,v,z)=>{ q.box(l,.14,.3,0,v+.75,z,trim).box(l,.1,.3,0,v,z,trim); for(let i=0,n=Math.round(l/.55);i<n;i++) q.box(.16,.68,.16,(i+.5-n/2)*l/n,v+.08,z,trim); };
  k.edges(f,(x,z,l,a,i)=>{
    if(l<7) return;
    k.at(x,z,a,y).box(l,5.3,.16,0,-.5,.04,rough,1);
    const n=Math.round(l/3.05);
    for(let j=0;j<n;j++) {
      const u=(j+.5-n/2)*l/n;
      k.box(1.7,2.9,.1,u,.9,.12,0x2f3b42,5).box(1.95,.2,.2,u,3.85,.14,0xb0a998);
      for(let v=0;v<4;v++) window(k,u,first+.35+v*floor,0,(j+v*2+i)%5===1);
    }
    rail(k,l-.2,h,.0);
    for(let j=0;j<=Math.floor(l/9);j++) k.box(.5,1.1,.5,-l/2+.3+j*(l-.6)/Math.max(1,Math.floor(l/9)),h,0,trim);
  });
  // Portico of round arches along the two sides of the recessed court.
  const arcade=(p,q,n)=>{
    const l=Math.hypot(q[0]-p[0],q[1]-p[1]), d=3.3, a=Math.atan2(-(q[1]-p[1]),q[0]-p[0]);
    const at=[(p[0]+q[0])/2,(p[1]+q[1])/2]; k.at(...at,a,y);
    const w=l/n;
    k.arcade(n,l,5.35,w-.75,4.85,.6,0,0,d-.6,trim).box(l,1.6,d,0,-1.62,d/2,0xb9b2a2,1).box(l,.35,d,0,5.3,d/2,trim).box(l,.1,d-.2,0,5.2,d/2,0xcfc5ab);
    for(let i=0;i<=n;i++) { const u=(i-n/2)*w*(1-.4/l); k.box(.95,.55,.95,u,-.35,d-.3,0xb9b2a2,1).box(1,.22,1,u,2.95,d-.3,trim).box(.5,2.4,.7,u,.2,d-.3,trim); }
    k.sub(0,0,0,0,r=>rail(r,l,5.65,d-.25));
  };
  // Edge 7 ends at the square's corner; edge 8 is the short return.
  const corner=f[7], inner=f[8], wing=f[9];
  arcade(inner,corner,8); 
  const dir=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[0]-p[0])/l,(q[1]-p[1])/l];};
  const back=dir(inner,wing), shift=[inner[0]+back[0]*3.3,inner[1]+back[1]*3.3]; arcade(wing,shift,3);
  // Corner tower: tall pilasters, two arched loggias and an open belvedere.
  const [ux,uz]=dir(corner,inner), [vx,vz]=dir(corner,f[6]), S=8.6;
  const cx=corner[0]+ux*S/2+vx*S/2, cz=corner[1]+uz*S/2+vz*S/2, ta=Math.atan2(-uz,ux);
  const turret=(X,Z,A,w,b,t,bays)=>{
    k.at(X,Z,A,y).box(w,t-b,w,0,b,0,cream).box(w+.7,.4,w+.7,0,t-.1,0,trim);
    for(let s=0;s<4;s++) k.sub(0,t+.3,0,s*PI/2,q=>{ q.arcade(bays,w,3.5,w/bays-.6,3,.35,0,0,w/2-.35,trim); rail(q,w-.2,0,w/2-.5); });
    k.box(w+.8,.45,w+.8,0,t+3.75,0,trim).box(w-.6,.3,w-.6,0,t+4.2,0,0xa7a59b);
    for(let s=0;s<4;s++) k.sub(0,t+4.2,0,s*PI/2,q=>{ rail(q,w,0,w/2); for(let j=0;j<=bays;j++) q.lathe([[.22,0],[.24,.8],[.12,1],[.16,1.3],[.05,2],[0,2.1]],(j/bays-.5)*w,.1,w/2,trim,7); });
  };
  turret(cx,cz,ta,S,h,h+5.6,2);
  for(let s=0;s<4;s++) k.sub(0,0,0,s*PI/2,q=>{
    for(let v=0;v<2;v++) for(const u of [-2.1,2.1]) window(q,u,h+.3+v*2.75,S/2);
  });
  // The two decorated faces of the tower.
  const faces=[[corner,inner,1],[f[6],corner,-1]];
  for(const [p,q] of faces) {
    const [dx,dz]=dir(p===corner?corner:corner,p===corner?q:p), X=corner[0]+dx*S/2, Z=corner[1]+dz*S/2;
    const other=p===corner?[vx,vz]:[ux,uz], A=Math.atan2(-other[0],-other[1]);
    k.at(X,Z,A,y);
    for(const u of [-S/2+.35,0,S/2-.35]) k.box(.72,h-.1,.5,u,5.7,.3,trim);
    for(const u of [-S/4,S/4]) { k.arch(2.7,3.1,u,first+.3+2*floor,.24,0x4a4a44).frame(2.7,3.1,.22,.28,u,first+.3+2*floor,.2,trim,0); k.sub(u,0,0,0,r=>rail(r,2.7,first+2*floor,.62)); k.sub(u,0,0,0,r=>rail(r,2.7,first,.62)); }
  }
  // Smaller turret and a double loggia on the western wing.
  const e=dir(wing,f[0]), wx=wing[0]+e[0]*3.4+back[0]*-3.4, wz=wing[1]+e[1]*3.4+back[1]*-3.4;
  turret(wx,wz,ta,6.2,h-.2,h+.4,2);
  const wa=Math.atan2(back[0],back[1]), lx=wing[0]+e[0]*11, lz=wing[1]+e[1]*11;
  k.at(lx,lz,wa,y).box(5.6,.3,1.3,0,first+2*floor-.1,.6,trim);
  for(const u of [-1.35,1.35]) k.arch(2.1,5,u,first+2*floor+.4,.24,0x4a4a44).frame(2.1,5,.25,.7,u,first+2*floor+.4,.2,trim,0);
  k.sub(0,0,0,0,q=>rail(q,5.6,first+2*floor+.1,1.15));
  square(k,T);
}
// Tapered green island with railings and lamps in the middle of the square.
export const island=[-1874.7,2287,-.5];
function square(k,T) {
  const [x,z,a]=island, L=14.6, W=5.2, y=T.at(x,z)+.24;
  const ring=(d,n=40)=>Array.from({length:n},(_,i)=>{ const t=i/n*2*PI, r=Math.pow(Math.pow(Math.abs(Math.cos(t)),2.6)+Math.pow(Math.abs(Math.sin(t)),2.6),-1/2.6); return offset(x,z,-a,Math.cos(t)*r*(W-d),Math.sin(t)*r*(L-d)); });
  const outer=ring(0), level=Math.max(...outer.map(p=>T.at(...p)));
  k.at(x,z,0,y).poly([outer],level-y+1.1,y-.6,0xc9c3b5,1,0xb7b0a0,1).poly([ring(1.2)],.12,level+.5,0x55702f,0,0x56752f,0);
  for(let i=0;i<18;i++) { const r=i%3===2?.35:.72, t=i*2.4, p=offset(x,z,-a,Math.cos(t)*(W-2)*r,Math.sin(t)*(L-2.4)*r); k.at(...p,0,level+.55).lathe(i%4===0?[[0,0],[.75,.4],[.6,2.4],[0,4.2]]:[[0,0],[.8,.2],[1,.8],[.6,1.4],[0,1.6]],0,0,0,[0x3f6430,0x5d7b36,0x79923f][i%3],8); }
  const fence=ring(.7,28); fence.forEach((p,i)=>{ const q=fence[(i+1)%28]; k.at(0,0,0,0).beam([p[0],level+1.25,p[1]],[q[0],level+1.25,q[1]],.03,0x2d3437,4).beam([p[0],level+.75,p[1]],[q[0],level+.75,q[1]],.025,0x2d3437,4).beam([p[0],level+.4,p[1]],[p[0],level+1.3,p[1]],.035,0x2d3437,4); });
  for(const v of [-10,0,10]) { const p=offset(x,z,-a,0,v); k.at(...p,0,level+.5).cyl(.08,.14,6.4,0,0,0,0x2d3437,8); for(let i=0;i<4;i++) k.lathe([[0,0],[.2,.12],[.22,.34],[0,.5]],Math.sin(i*PI/2)*.7,5.7,Math.cos(i*PI/2)*.7,0xf6efdc,8,9).beam([0,5.6,0],[Math.sin(i*PI/2)*.7,5.75,Math.cos(i*PI/2)*.7],.04,0x2d3437,5); }
}

// ---- Delisi: trade-union culture centre and the stalls by the four stairs ----
const delisi=[[-6118.08,506.09,1.69545],[-6120.84,477.61,1.69083],[-6276.53,497.09,1.70816],[-6272.77,525.88,1.68286]];
function delisiArea(k,T) {
  const f=outlines.culture, y=Math.max(...f.map(p=>T.at(...p)))+.2, low=Math.min(...f.map(p=>T.at(...p)))-.7, h=12.5;
  k.at(...f[0],0,y).poly([f],y+h-low,low,0xd5d0c3,1,0xc4c6c2,2).band(f,y+h-.7,.8,.4,0xe4e0d5);
  k.edges(f,(x,z,l,a)=>{
    if(l<9) return;
    const n=Math.round(l/3.1), south=Math.cos(a)>.8;
    k.at(x,z,a,y).box(l-1,3,.12,0,.1,.03,glass,5);
    for(let i=0;i<=n;i++) k.box(.42,h-.8,.9,(i-n/2)*(l-.5)/n,-.2,.35,0xe2ddd1);
    if(south) for(let i=0;i<n;i++) {
      const u=(i+.5-n/2)*(l-.5)/n, w=l/n-.5;
      if(Math.abs(u)>l*.17) k.box(w,6.6,.1,u,4.3,.03,glass,5);
      else for(let v=0;v<12;v++) for(let j=0;j<5;j++) k.box(w/5+.01,.58,.1,u+(j-2)*w/5,4.2+v*.58,.05,[0x8f6a4f,0x5f7880,0xa99468,0x7a4c44,0x6d7860,0xbdb49d][pick(u+j*1.7,v*2.3+j,6)]);
    }
    else k.box(l-1,4.5,.1,0,5,.03,glass,5);
  });
  // Tables and wooden kiosks line the granite parapets.
  for(const [i,[x,z,a]] of delisi.entries()) {
    const side=i===0||i===3?-1:1; // Away from the avenue.
    for(let j=0;j<4;j++) stall(k,T,...offset(x,z,a,side*2.6,-5.4+j*2.1),a+PI/2,paints[j],j%2===0);
    kiosk(k,T,...offset(x,z,a,side*4.6,i===1?6.4:5.2),a+side*PI/2+PI,[0xc8362f,0x3a8a5c,0xe0a32e,0x2f6fae][i]);
  }
  for(const [i,p] of [[-6262,481.5],[-6257.5,480.8],[-6253,480.2]].entries()) kiosk(k,T,...p,.1,[0xd9678f,0xe7e4da,0x3a8a5c][i],3.4); // Flower sellers.
  // Hoarding and unfinished foundations behind the northern pavement.
  hoarding(k,T,buildingSite);
  for(const [x,z,w,d] of [[-6262,466,22,.8],[-6262,458,22,.8],[-6271,462,.8,8],[-6252,462,.8,8],[-6222,460,18,.8],[-6222,466,.8,10],[-6206,461,.8,12]]) k.at(x,z,-.11,T.at(x,z)).box(w,1.9,d,0,-.6,0,0x9b958a);
  for(const p of [[-6292,488],[-6236,488],[-6190,483],[-6140,474],[-6236,532],[-6170,521],[-6095,505]]) lamp(k,T,...p,9);
}

export const buildingSite=[[-6283,474.5],[-6281.5,453],[-6236,449.5],[-6174,443],[-6177,469],[-6206,476.5]];
export function buildAreas(k,T) {
  for(const s of shops) shop(k,T,s);
  akhmeteli(k,T); sarajishvili(k,T); ghrmaghele(k,T); didube(k,T); marjanishvili(k,T); delisiArea(k,T);
  furniture(k,T); stationBlocks(k,T);
  for(const row of rows) if(row[0]!=='car') each(row,(x,z)=>{ if(pick(x,z,8)) minibus(k,T,x,z,row[5]+(pick(z,x,3)?0:PI),row[0]==='van'?'':row[0]); });
}
// ---- Street furniture and individual buildings at the other stations ----
const skylight=[-1888.7,902.1,14.5], ringKiosk=[-2645.4,332.1,4.6];
const circle=(x,z,r,n=24)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*2*PI)*r,z+Math.sin(i/n*2*PI)*r]);
const ellipse=(d,n=48)=>Array.from({length:n},(_,i)=>{
  const t=i/n*2*PI, r=Math.pow(Math.pow(Math.abs(Math.cos(t)),3)+Math.pow(Math.abs(Math.sin(t)),3),-1/3);
  return offset(oval[0],oval[1],.115,Math.cos(t)*r*(oval[2]-d),Math.sin(t)*r*(oval[3]-d));
});
export const gardenOval=ellipse(1,24);
function furniture(k,T) {
  for(const [x,z,a,c] of kiosks) kiosk(k,T,x,z,a,[0xc8362f,0x2f6fae,0xe0a32e,0x3a8a5c,0x2b3238][c]);
  for(const [x,z,a,c] of stalls) stall(k,T,x,z,a,[0xc8362f,0x2f6fae,0xe7e4da,0xd9678f,0xe0a32e,0x3a8a5c,0x6c62a8,0xc9574a][c],pick(x,z,6)>0);
  for(const [x,z,h] of lamps) if(!atDoor(x,z)) lamp(k,T,x,z,h);
  for(const [x,z,a,l] of fronts) {
    const n=Math.max(1,Math.round(l/4.6));
    for(let i=0;i<n;i++) {
      const u=(i+.5-n/2)*l/n, p=offset(x,z,a,u,0);
      shopBay(k,T,x,z,a,u,l/n,true);
    }
  }
}
function stationBlocks(k,T) {
  // Eight-storey slab behind Avlabari station: pale frames and blue balconies.
  {
    const f=outlines.avlabari, y=Math.max(...f.map(p=>T.at(...p)))+.2, low=Math.min(...f.map(p=>T.at(...p)))-.7, h=26.5;
    k.at(...f[0],0,y).poly([f],y+h-low,low,0xd6d0c0,0,0x9b9994,0).band(f,y+h-.3,.8,.25,0xe6e2d6);
    k.edges(f,(x,z,l,a)=>{
      if(l<4) return;
      const n=Math.max(1,Math.round(l/3.3)), bay=l/n;
      if(l>40) for(let i=0;i<n;i+=2) shopBay(k,T,x,z,a,(i+1-n/2)*bay,bay*2,false);
      k.at(x,z,a,y);
      for(let q=0;q<7;q++) {
        const v=5+q*3.05;
        if(l>40) k.box(l-.4,.16,1.25,0,v,.62,0xe4e0d4).box(l-.4,.85,.08,0,v+.16,1.2,0x2f5f9e).box(l-.6,1.9,.08,0,v+.5,.03,glass,5);
        else for(let i=0;i<n;i++) k.box(1.4,1.5,.1,(i+.5-n/2)*bay,v+.9,.03,glass,5);
      }
      if(l>40) for(let i=0;i<=n;i++) k.box(.2,21.3,1.3,(i-n/2)*(bay-.02),4.95,.62,0xd9d4c6);
    });
  }
  // Police station at Tsereteli: green glass inside a tall white stone frame.
  {
    const f=outlines.police, y=Math.max(...f.map(p=>T.at(...p)))+.3, low=Math.min(...f.map(p=>T.at(...p)))-.7;
    const c=[0,1].map(i=>f.reduce((s,p)=>s+p[i]/f.length,0)), inner=f.map(p=>p.map((v,i)=>c[i]+(v-c[i])*.86));
    const y0=y-low;
    k.at(...c,0,y).poly([inner],y0+10.4,low,0x2f8f6a,5,0xb9c2bd,2).poly([f],y0+.5,low,0xcfcac0,1,0xc6c1b6,1);
    k.edges(inner,(x,z,l,a)=>{
      if(l<2) return; k.at(x,z,a,y); const n=Math.max(1,Math.round(l/1.7));
      for(let i=0;i<=n;i++) k.box(.07,9.9,.1,(i/n-.5)*l,.5,.04,0xd9e2dd);
      for(let v=2.2;v<10;v+=1.65) k.box(l,.07,.1,0,v,.04,0xd9e2dd);
    });
    k.edges(f,(x,z,l,a)=>{ if(l<4) return; k.at(x,z,a,y); for(const e of [-1,1]) k.box(1.1,12.4,1.1,e*(l/2-.55),-.5,-.55,0xddd8cb,1); k.box(l,1.1,1,0,11.4,-.55,0xddd8cb,1); });
  }
  // Glass cone over the market below Station Square.
  {
    const [x,z,r]=skylight, y=Math.max(...circle(x,z,r).map(p=>T.at(...p)))+.25;
    k.at(x,z,0,y).cyl(r,r,1.6,0,-1,0,0xc9c4b7,40,1).lathe([[r-.4,.6],[r-1.2,1.3],[.6,4.6],[0,4.7]],0,0,0,0x8fa9b3,40,5).cyl(.9,1,.7,0,4.4,0,0xdfe2e0,16);
    for(let i=0;i<20;i++) { const t=i/20*2*PI; k.beam([Math.cos(t)*(r-1.2),1.36,Math.sin(t)*(r-1.2)],[Math.cos(t)*.6,4.66,Math.sin(t)*.6],.06,0xe8ebe9,4); }
  }
  // Small round pavilion and its umbrellas east of the open court at Tsereteli.
  {
    const [x,z,r]=ringKiosk, y=T.at(x,z)+.28;
    k.at(x,z,0,y).cyl(r-1.4,r-1.4,2.9,0,-.4,0,0xd8d3c7,20).cyl(r-1.35,r-1.35,1.5,0,.9,0,glass,20,5).cyl(r-.4,r-.4,.25,0,2.5,0,0xc8a23c,20);
    for(let i=0;i<7;i++) stall(k,T,x+Math.cos(i*.9)*(r+1.3),z+Math.sin(i*.9)*(r+1.3),-i*.9+PI/2,[0xc8362f,0xe7e4da,0xe0a32e][i%3]);
  }
  // Samgori Mall beside the railway.
  const mall=mallFront(k,T,outlines.samgori,10.8,3,0xd6d2c6,0xa9aaa6,true);
  for(let i=0;i<9;i++) { const p=[2755.5+i*20.8,4867.5+i*6.4]; k.at(...p,-.3,mall).box(5,1.5,2.4,0,0,0,0xbfc2c1,2).box(3.6,.12,1.6,0,1.5,0,0x5b6266,8); if(i%2) k.box(9,.9,3,1,0,7.5,0x8fa9b3,5); }
  // Pasaji market hall: pale roof with rows of round vents.
  {
    const y=mallFront(k,T,outlines.pasaji,7.4,2,0xcfc8b8,0xc9c8c1,true);
    for(const [x,z] of vents) k.at(x,z,0,y).cyl(1.9,2.1,.8,0,0,0,0xd9d6cc,18).cyl(1.5,1.5,.14,0,.8,0,0x59544d,18);
  }
  // Blue platform canopy along the railway side of Station Square.
  {
    const p=[-1856.6,772.7], q=[-1802.3,870.7], L=Math.hypot(q[0]-p[0],q[1]-p[1]), a=Math.atan2(q[1]-p[1],-(q[0]-p[0]));
    const x=(p[0]+q[0])/2, z=(p[1]+q[1])/2, y=T.at(...offset(x,z,a,0,4))+.25;
    k.at(x,z,a,y).box(L-4,.22,7.4,0,5.6,3.8,0x2f58a6,2).box(L-3.8,.5,.2,0,5.35,7.5,0xe4e6e4);
    for(let u=-L/2+6;u<L/2-3;u+=8) k.box(.18,.3,7,u,5.3,3.8,0xdfe2e0).beam([u,8.6,.1],[u,5.85,6.4],.07,0xdfe2e0,6);
  }
  // Oval garden at Vazha-Pshavela: kerb, clipped shrubs, flower beds and a rockery.
  {
    const [x,z,L,W]=oval, outer=ellipse(0), inner=ellipse(.45);
    outer.forEach((p,i)=>{ const q=outer[(i+1)%outer.length]; k.at(0,0,0,0).beam([p[0],T.at(...p)+.2,p[1]],[q[0],T.at(...q)+.2,q[1]],.2,0xd8cbb0,4); });
    for(const [u,r] of [[-24,3.4],[0,6.2],[25,3.4]]) {
      const p=offset(x,z,.115,u,0); k.at(...p,0,T.at(...p)+.05).lathe([[r,0],[r*.7,.35],[0,.55]],0,0,0,0x587838,20).lathe([[r*.55,.45],[r*.4,.75],[0,.85]],0,0,0,[0xc9516b,0xd6b84a,0xcf6a3c][Math.abs(u)%3],14);
      for(let i=0;i<9;i++) k.box(.55,.35+.2*(i%3),.5,Math.cos(i*.7)*r*.92,0,Math.sin(i*.7)*r*.92,0xb9b1a2,1);
    }
    for(let i=0;i<22;i++) {
      const t=i*2.39996, r=Math.sqrt((i+.8)/23), p=offset(x,z,.115,Math.cos(t)*r*(L-4),Math.sin(t)*r*(W-3));
      if(Math.abs(p[0]-x)<7.5) continue;
      k.at(...p,0,T.at(...p)).lathe(i%3?[[0,.2],[.55,.5],[.35,1.1],[.5,1.35],[.28,1.8],[.38,2],[0,2.5]]:[[0,0],[.75,.35],[.85,.8],[.5,1.2],[0,1.3]],0,0,0,[0x3f6430,0x557a37,0x6f8f3e][i%3],8);
    }
    // Building site across the southern carriageway: spoil heaps and first walls.
    for(const [X,Z,r,h] of [[-7486,712,5,1.9],[-7444,708,5,2.2],[-7489,727,4,1.5],[-7445,728,3.6,1.4]]) k.at(X,Z,X,T.at(X,Z)-.1).lathe([[r,0],[r*.72,h*.55],[r*.35,h*.9],[0,h]],0,0,0,0x9a8a70,11);
    hoarding(k,T,vazhaSite.slice(0,4),true); hoarding(k,T,[vazhaSite[0],...vazhaSite.slice(-2).reverse()],true);
    for(const [X,Z,w,d] of [[-7476,717,1,26],[-7452,717,1,26],[-7464,730,25,1],[-7464,706,25,1]]) k.at(X,Z,.1,T.at(X,Z)).box(w,2.3,d,0,-.6,0,0x9b958a);
  }
}
// Outlines that stop walkers, traffic and vegetation.
export const areaWalls=[...shops.map(s=>s[0]),...Object.entries(outlines).filter(([n])=>n!=='bazaar' && !n.startsWith('shelter')).map(e=>e[1]),akhHall,akhWing,bazaar,...bridgeWalls,circle(...skylight,20),circle(...ringKiosk.slice(0,2),3.4,12),
  Array.from({length:20},(_,i)=>offset(island[0],island[1],-island[2],Math.cos(i*PI/10)*4.9,Math.sin(i*PI/10)*14.1))];
// Text, position, outward direction, height, width and colours.
export const areaBoards=[
  ['გლდანი მოლი','GLDANI MALL',-348,-6927.6,2.58,10.2,9,'#ffffff','#b3202c',.7],
  ['გლდანი მოლი','GLDANI MALL',-318.7,-6876.5,1.75,9,8,'#ffffff','#b3202c',.7],
  ['დიდუბე','ავტოსადგური',-3431.9,-2319.8,1.42,7.4,7,'#ffffff','#b8432a',.9],
  ['ღრმაღელე','GHRMAGHELE',-2476.87,-3943.75,2.80765,-.42,3.6,'#e8e9e6','#6f7577',-.1]
];
