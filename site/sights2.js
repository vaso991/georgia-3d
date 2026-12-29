// Well-known buildings along Rustaveli Avenue and in the districts around it. See sights.js for the list and README.md
// for the photographs.
import * as THREE from 'three';
import {outlines as O} from './data/sights.js';
import {write} from './venues.js';
import {pane} from './mirtskhulava.js';
import {PI,TAU,STONE,ROOF,BRICK,BAND,GLASS,ink,glazing,concrete,white,steel,gold,top,foot,rect,disc,shape,prism,plate,around,row,posts,sheet,noise,bush,grow,slope,sides,ribs,bands,windows} from './sightkit.js';

// ---- Radisson Blu Iveria: a glass slab in a silver grid, with a long low podium ----
const IVERIA=[-2214.7,2880.7,.789];
const podium=[[-2196.5,2876.3],[-2184,2888.6],[-2178.3,2883.2],[-2146,2915.4],[-2131.6,2930],[-2135.4,2931.7],[-2148.7,2918.4],[-2166.4,2935.1],[-2173.9,2927.3],[-2183.8,2937.1],[-2221.2,2899.5]];
function iveria(k,T,near) {
  const B=428, H=68, silver=0xb9c2c6, pale=0xd4d8d8, bronze=0x8d8a80;
  k.at(...IVERIA,B); // x runs along the slab, +z looks towards Rustaveli Avenue
  if(near) {
    around(k,58,16.6,(q,l,d,i)=>{ ribs(q,l,5,H-14,i%2 ? 1.5 : 3.05,.14,.3,d+.02,pale); for(let f=0;f<17;f++) q.box(l,.12,.2,0,6.2+f*3.35,d+.05,0x7f8d93); });
    around(k,56,15,(q,l,d)=>ribs(q,l,H-9,9,1.6,.12,.25,d,bronze));
    k.sub(0,H-4.6,7.9,0,q=>write(q,'Radisson','#1f5fa8',null,-14,0,.25,15,3.3)); k.sub(-28.4,H-4.6,0,-PI/2,q=>write(q,'Radisson','#1f5fa8',null,0,0,.35,11,2.6));
    sides(k,podium,B,(q,l)=>{ ribs(q,l,.4,7.6,2.4,.14,.22,.1,0x565e62); q.box(l,.14,.2,0,4,.1,0x565e62); },5);
    return;
  }
  k.box(57,H-8,15.6,0,0,0,0x7d929b,GLASS); around(k,58,16.6,(q,l,d,i)=>{ for(let f=0;f<=17;f++) q.box(l+.5,.62,.8,0,4.3+f*3.35,d-.2,silver); for(const s of [-1,1]) q.box(i%2 ? 2.6 : 1.1,H-8,.9,s*(l/2-(i%2 ? 1.2 : .4)),0,d-.2,pale); });
  for(const x of [-9.6,9.6]) for(const s of [0,PI]) k.sub(0,0,0,s,q=>q.box(.9,H-8,.7,x,0,8.2,pale));
  k.box(55,9,14.6,0,H-9,0,0x77756b,GLASS).box(56,.6,15.8,0,H-.1,0,bronze).box(56,.5,15.8,0,H-4.7,0,bronze).box(20,3.4,8,-6,H,0,0x9a9c9a);
  const y=B-1; k.at(0,0,0,0).poly([podium],y+8.6-(B-8),B-8,0x7c9098,GLASS,0xd9d9d5,0); k.band(podium,y+8.2,.9,.5,pale); k.band(podium,B-.6,.7,.2,0x8e9292);
  k.at(-2184,2914,.789,y+9.1).box(26,1.6,12,0,0,0,0xc9ccca).box(8,2.4,7,-2,0,14,0xa9adac); k.at(-2163,2918,.789,y+9.1).box(12,1.8,9,0,0,0,0xb9bcba);
}

// ---- Telegraph Hotel: concrete fins under a hollow, far overhanging crown ----
const TELEGRAPH=[-2183.2,3004.2,-.825];
function telegraph(k,T,near) {
  const c=0xcfb27f, c2=0xbd9f6d, B=433.5, H=25.4; k.at(...TELEGRAPH,B); // +z looks at Rustaveli Avenue
  const L=72, W=48.6;
  if(near) {
    around(k,L,W,(q,l,d,i)=>{ row(l-2,3.35,(u,j)=>{ for(let f=0;f<5;f++) q.box(.12,2.9,.1,u,4.6+f*3.85,d-1.05,0x23282b); if(i===3 ? j<9 : i===0 && j<4) q.box(3.1,.45,1.5,u,3.35,d+.6,0xb3282d); }); });
    k.sub(0,0,24.3,0,q=>{ write(q,'TELEGRAPH','#f5efe0',null,0,3.9,.75,13,1.3); q.box(5,3.1,.3,0,0,-.3,0x2a2f33,GLASS); }); k.sub(-36,0,0,-PI/2,q=>write(q,'Wendy’s','#ffffff','#b3282d',-6,3.35,1.62,6,1.1));
    return;
  }
  const shell=(o,i,y,h,col)=>{ const [x,z,a]=TELEGRAPH, r=(s,t)=>rect(x,z,a,-s/2,-t/2,s/2,t/2); k.poly([r(...o),r(...i)],h,B+y,col,0,0xb9b2a2,0); k.at(...TELEGRAPH,B); };
  shell([L-3,W-3],[40,17],-9,H+9,0x39444a);
  k.box(L-.6,8.2,W-.6,0,-9,0,c2).box(L-1.6,3.4,W-1.6,0,-.6,0,glazing,GLASS);
  shell([L,W],[40,17],3.2,.9,c);
  around(k,L,W,(q,l,d)=>{
    pane(q,l-3,H-4,0,4,d-1.45,glazing);
    for(let f=1;f<=5;f++) q.box(l-1,1.05,.9,0,3.4+f*3.85,d-1.1,c2);
    posts(l-.9,3.35,u=>q.box(.72,H+1,1.5,u,-1,d-.3,c));
  });
  // Crown: a raking soffit, square openings and a thick top beam
  const [x,z,a]=TELEGRAPH, at=(s,t)=>rect(x,z,a,-s/2,-t/2,s/2,t/2);
  slope(k,at(78,54),B+H+1,at(L-.5,W-.5),B+H-.9,c2); k.at(...TELEGRAPH,B);
  shell([79.4,55.4],[44,21],H+.9,.75,c); shell([79.4,55.4],[44,21],H+3.7,1.15,c); shell([68,44],[42,19],H+1.5,2.4,0x57524a);
  around(k,79,55,(q,l,d)=>posts(l-.8,3.4,u=>q.box(.8,2.2,2.6,u,H+1.6,d-1.4,c)));
  posts(70,3.5,u=>{ for(const s of [-1,1]) k.box(.5,.6,16.6,u,H+4.7,s*19,0xc4b48f); });
}

// ---- Former IMEL Institute: a giant order of dark paired columns on Rustaveli Avenue ----
const IMEL=[-2138.2,3092.4,-.829]; // a little behind the mapped front, clear of the service road
function imel(k,T,near) {
  const c=0xd8bd8b, c2=0xc6a976, col=0x6f7472, B=436.2, H=25.5, L=83;
  const ring=O.imeli[0].map(p=>p[0]===-2110.9 ? [-2110.2,3122.1] : p[0]===-2167 ? [-2166.2,3061.6] : p);
  if(near) {
    k.at(...IMEL,B);
    for(const s of [-1,1]) k.sub(s*34.6,0,-1.35,0,q=>{ row(12.6,3.1,u=>{ for(const [y,h] of [[2,2.4],[6.2,2.6],[10.4,2.6],[14.6,2.6]]) q.box(1.9,.2,.35,u,y-.25,.05,c2).box(2.1,.28,.4,u,y+h+.05,.05,c2); }); });
    row(52,2.6,u=>k.box(1.3,.9,.1,u,H-3.6,-1.2,0x3a3530)); row(L,1.3,u=>k.box(.55,.5,.5,u,H-1.35,-.9,c2));
    row(52,8.6,(u,i)=>{ for(const y of [6.3,11,15.6]) for(const v of [-2,2]) k.box(.12,2.9,.12,u+v,y,-6.25,0x2b2f31).box(2.3,.25,.3,u+v,y-.3,-6.3,c2); k.box(3.8,.3,1,u,5.2,-6.1,c2); });
    return;
  }
  // The body keeps its mapped outline; the front leaves a deep porch behind the columns
  const notch=rect(...IMEL,-26.8,-6.4,26.8,-1.3), body=ring.flatMap((p,i)=>i===ring.length-2 ? [p,notch[2],notch[1],notch[0],notch[3]] : [p]);
  k.poly([body],B-4+16.4-427.4+4,427.4,c,STONE); k.poly([body.filter(p=>!notch.includes(p))],H-19,B+17,c,STONE,0xa9a59a,0); k.at(...IMEL,B);
  k.box(53.6,1.6,6,0,-1.4,-3.6,0x99968c); k.box(53.6,.5,5.2,0,17.2,-3.9,0x8f7a54);
  for(const s of [-1,1]) k.box(14.4,H,1.6,s*34.3,-1,-1.9,c,STONE);
  row(52,8.6,(u,i,s,n)=>{ for(const v of [-2,2]) for(const y of [6.3,11,15.6]) pane(k,2.1,2.9,u+v,y,-6.3,glazing); k.box(3,4.6,.1,u,.4,-6.3,ink); });
  posts(48,8,(u,i,n)=>{ for(const v of i===0 || i===n ? [-.95,.95] : [-.95,.95]) k.cyl(.68,.78,16.4,u+v,.8,-2.1,col,12).box(1.7,.6,1.7,u+v,16.7,-2.1,0x7f827d).box(1.7,.7,1.7,u+v,.2,-2.1,0x585c5b); });
  k.box(55,H-17.2,2,0,17.2,-1.9,c,STONE).box(L+.2,1,2.4,0,H-1.2,-1.4,c2).box(L-2,1.6,2,0,H-.3,-2.4,c,STONE).box(55,.6,2,0,17.1,-1.75,c2).box(55,.5,2,0,21.4,-1.7,c2);
  
  for(const s of [-1,1]) k.sub(s*34.6,0,-1.08,0,q=>row(12.6,3.1,u=>{ for(const [y,h] of [[2,2.4],[6.2,2.6],[10.4,2.6],[14.6,2.6],[19,1.7]]) pane(q,1.5,h,u,y,.05,glazing); }));
  sides(k,ring,B,(q,l,i)=>{ if(l>70) return; windows(q,l-2,3.4,0,[[-3,2.4,1.6],[2,2.6,1.6],[6.2,2.6,1.6],[10.4,2.6,1.6],[14.6,2.6,1.6],[19,1.7,1.6]],glazing); q.box(l+.6,.8,.9,0,H-2.6,.2,c2); },8.5);
}

// ---- Georgian Museum of Fine Arts: arcade, tall blue windows and a mansard with round dormers ----
const FINE=[-1713.5,3647.65,-1.113];
function dormer(q,u,y,z,r,c) { q.box(r*2.5,r*2.6,1.4,u,y,z-.7,c).cyl(r*1.35,r*1.35,1.5,u,y+r*1.85,z-.75,c,3).sub(u,y+r*1.35,z+.02,0,p=>p.add(new THREE.CircleGeometry(r,14),0x3d5d86,GLASS).add(new THREE.RingGeometry(r,r*1.25,14).translate(0,0,.05),0xe6dfd0)); }
function fine(k,T,near) {
  const c=0xe3d6bc, c2=0xd3c4a6, roof=0x4c4f55, blue=0x41618c, B=426, H=19.5, ring=O.fine[0], court=O.fine[1], cs=k.cs; k.cs=5;
  const front=(q,l,full)=>{ // the pattern of one wall between two corners
    const bays=[]; row(l,5.4,(u,i,s,n)=>bays.push([u,i,n]));
    for(const [u,i,n] of bays) {
      const mid=full && Math.abs(i-(n-1)/2)<.8;
      if(near) { q.frame(1.7,3.5,.25,.22,u-1.35,.3,.05,c2,STONE).frame(1.7,3.5,.25,.22,u+1.35,.3,.05,c2,STONE); if(!mid) q.frame(2.5,10.4,.35,.35,u,5.6,.05,c2,STONE).box(.12,9,.12,u,5.7,.12,0xdfe2e2).box(2.4,.12,.12,u,10.2,.12,0xdfe2e2).box(3.2,.9,.5,u,4.7,.15,c2); if(i) q.box(.55,11.6,.35,u-2.7,5.4,.1,c2).add(new THREE.RingGeometry(.62,.9,14).translate(u-2.7,17.6,.18),c2); }
      else { for(const v of [-1.35,1.35]) q.arch(1.7,3.5,u+v,.3,.08,ink); if(!mid) q.arch(2.5,10.4,u,5.6,.08,blue,GLASS); if(i) q.add(new THREE.CircleGeometry(.62,12).translate(u-2.7,17.6,.1),blue,GLASS); }
    }
    if(!near) q.box(l+.4,.5,.6,0,4.3,.15,c2).box(l+.6,.7,.9,0,18.6,.2,c2);
  };
  const deep=grow(ring,-3.4), inner=grow(court,0);
  if(!near) {
    k.poly([ring,court],H+B-416,416,c,STONE); slope(k,grow(ring,.35),B+H,deep,B+H+5.4,roof,ROOF); k.poly([deep,court],.4,B+H+5.1,0x5b5e63,0,0x6a6c70,0);
    k.at(0,0,0,0).poly([court,grow(court,-.3)],6,B+H-.5,roof);
  }
  sides(k,ring,B,(q,l,i)=>{ if(l<20) return; const f=i===8; const pav=5.6; // corner pavilions on the avenue
    front(q.sub(0,0,0,0,()=>{}),l-(f ? pav*2+1 : 2),f);
    if(!near) row(l-(f ? 20 : 8),10.5,u=>{ if(!f || Math.abs(u)>7) dormer(q,u,H+.7,-.55,1.05,roof); });
  },20);
  k.at(...FINE,B);
  if(!near) {
    for(const s of [-1,1]) k.sub(s*31.4,0,0,0,q=>{ // pavilions
      q.box(6.6,H+1.4,1.1,0,-6,-.45,c,STONE).box(7.2,.7,1.8,0,H-1,-.4,c2).box(6.8,4.6,6,0,H-.4,-3,c,STONE); for(const v of [-1.35,1.35]) q.arch(1.5,10.6,v,5.6,.17,blue,GLASS).arch(1.5,3.4,v,.3,.17,ink);
      q.add(new THREE.CylinderGeometry(2.2,4.7,3.6,4).rotateY(PI/4).translate(0,H+6,-3),roof,ROOF).box(3,.3,3,0,H+7.8,-3,0x3f4247); dormer(q,0,H+.5,.2,1,c);
    });
    // The recessed blue bay with the eagle and the balcony, and the curved roof over it
    k.box(7.8,13.4,.5,0,5.2,-.1,c2).box(6.6,12.6,.2,0,5.5,.12,0x35527c); for(const v of [-2.1,0,2.1]) k.arch(1.5,11,v,5.8,.26,blue,GLASS);
    k.box(6.8,.4,1.1,0,5.1,.3,c2); k.box(1.7,2.6,.35,0,8.6,.35,0x2c2b29).box(5.2,.5,.3,0,10.6,.4,0x2c2b29).box(.7,1.3,.3,0,11,.42,0x2c2b29); for(const s of [-1,1]) k.beam([s*.6,10.4,.45],[s*2.7,11.9,.45],.32,0x2c2b29,5);
    k.sub(0,H,-3.4,0,q=>q.add(new THREE.CylinderGeometry(5.6,6.9,6.4,4).rotateY(PI/4).scale(1.25,1,.72).translate(0,3.2,0),roof,ROOF)); dormer(k,0,H+.6,.3,1.5,c);
  } else { for(const s of [-1,1]) for(const v of [-1.35,1.35]) k.frame(1.5,10.6,.25,.3,s*31.4+v,5.6,.12,c2,STONE); posts(6.6,.55,u=>k.box(.09,1,.09,u,5.5,.8,0x35383b)); k.box(6.8,.1,.12,0,6.5,.8,0x35383b); write(k,'GEORGIAN MUSEUM OF FINE ARTS','#4b4437',null,0,4.35,.5,9,.5); }
  k.cs=cs;
}

// ---- Youth Palace, once the palace of the Viceroy of the Caucasus ----
const YOUTH=[-1717,3754,2.047];
function youth(k,T,near) {
  const c=0xf0eeea, c2=0xfaf9f6, shade=0xd9d7d1, B=433, H=12.6, ring=O.youth[0], court=O.youth[1], cs=k.cs; k.cs=4;
  if(!near) { k.poly([ring,court],H+B-430.5,430.5,c,0,0xa9aaa8,ROOF); k.at(0,0,0,0).poly([grow(ring,.45),grow(ring,-.5)],.7,B+H-.3,c2); k.poly([grow(ring,.2),grow(ring,-.2)],.5,B+5.6,c2); }
  sides(k,ring,B,(q,l,i)=>{ if(l<4) return;
    const [x,z]=[q.o.x,q.o.z], lift=Math.max(0,T.at(x,z)-B-.2);
    row(l-.8,3.35,(u,j,s)=>{
      if(!near) { if(lift<4.2) q.arch(1.5,3.3,u,Math.max(.7,lift),.06,0x4a5358); if(lift<9) q.arch(1.75,4.6,u,6.7,.06,0x46525a); }
      else if(lift<5) { q.frame(1.5,3.3,.32,.22,u,.7,.02,shade).frame(1.75,4.6,.3,.3,u,6.7,.02,c2).box(.09,4.3,.1,u,6.7,.1,c2).box(1.7,.09,.1,u,9.6,.1,c2); if(j) q.box(.5,5.4,.3,u-s/2,6.3,.02,c2); }
    });
    if(near && lift<5) for(let r=0;r<7;r++) q.box(l,.07,.08,0,.5+r*.72,.05,shade);
  });
  // Two pavilions end the avenue front; the northern one has the three-arched loggia
  for(const [px,pz,pa,W] of [[-1733,3724.85,2.047,10.4],[-1743.45,3724.05,PI+.47,16.5],[-1702.75,3783.6,2.047,10.4]]) k.at(px,pz,pa,B).sub(0,0,0,0,q=>{
      if(!near) {
        q.box(W,4.4,3,0,H-.4,-1.4,c).box(W+1,.6,3.8,0,H+3.8,-1.4,c2).box(W*.55,1.3,1,0,H+4.4,-.2,c2); q.box(W*.8,7,.3,0,5.9,.05,c); q.cyl(1.1,1.1,.5,0,H+5.4,-.2,c2,12);
        row(W*.76,W*.253,u=>q.arch(W*.17,5.9,u,6.3,.25,0x55626a));
      } else { row(W*.76,W*.253,u=>q.frame(W*.17,5.9,.22,.3,u,6.3,.18,c2)); posts(W*.78,W*.26,u=>q.cyl(.2,.24,5,u,6.2,.62,c2,8)); q.box(W*.84,.22,1.1,0,6,.5,c2); posts(W*.82,.5,u=>q.box(.12,.7,.12,u,6.2,.95,c2)); q.box(W*.84,.14,.2,0,6.9,.95,c2); q.sub(0,H+4.4,.35,0,s=>s.add(new THREE.CylinderGeometry(W*.22,W*.22,.3,14,1,false,PI/2,PI).rotateX(-PI/2),c2)); }
  });
  // Low metal roofs
  if(!near) for(const [u,v,L,W] of [[0,-8,62,13.5],[0,-73,44,12]]) k.at(...YOUTH,B+H).sub(u,0,v,0,q=>q.hall(L,W,.4,2.2,0,c,0xb4b5b2,0));
  k.cs=cs;
}

export const list=[
  {id:'iveria', name:'Radisson Blu Iveria', ka:'რედისონ ბლუ ივერია', also:'Radisson Hotel Iveria სასტუმრო ივერია რედისონი', at:IVERIA, far:195, up:71, yaw:.5,
    text:'Hotel tower on Rose Revolution Square, the former Hotel Iveria, rebuilt in glass in 2009.', walls:[O.radTower[0],podium], build:iveria},
  {id:'telegraph', name:'Telegraph Hotel', ka:'სასტუმრო ტელეგრაფი', also:'The Telegraph Hotel former post office main post telegraph ტელეგრაფი მთავარი ფოსტა', at:TELEGRAPH, far:115, up:30, yaw:-.55,
    text:'Former Central Post and Telegraph on Rustaveli Avenue, now a hotel.', walls:[rect(...TELEGRAPH,-36,-24.3,36,24.3)], clear:[O.telegraph[0]], build:telegraph},
  {id:'imel', name:'Former IMEL Institute', ka:'იმელი', also:'IMELI Institute of Marx Engels Lenin Shchusev building Biltmore იმელის შენობა მარქს-ენგელს-ლენინის ინსტიტუტი', at:IMEL, far:100, up:27, yaw:-.6,
    text:'Alexey Shchusev’s institute of 1938 on Rustaveli Avenue, now the front of the Biltmore Hotel.', walls:[O.imeli[0]], build:imel},
  {id:'fine', name:'Georgian Museum of Fine Arts', ka:'ქართული სახვითი ხელოვნების მუზეუმი', also:'Museum of Fine Arts Tbilisi MFA სახვითი ხელოვნების მუზეუმი', at:FINE, far:78, up:26, yaw:-.55,
    text:'Private museum of modern Georgian painting on Rustaveli Avenue, opened in 2018.', walls:[O.fine[0]], build:fine},
  {id:'youth', name:'National Youth Palace', ka:'მოსწავლე-ახალგაზრდობის ეროვნული სასახლე', also:'Youth Palace Viceroy Vorontsov Palace Pioneers Palace ვორონცოვის სასახლე პიონერთა სასახლე ახალგაზრდობის სასახლე', at:YOUTH, far:95, up:18, yaw:2.2, lit:1,
    text:'Former palace of the Viceroy of the Caucasus on Rustaveli Avenue, now a centre for young people.', walls:[O.youth[0]], build:youth},
];
