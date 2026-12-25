// Station buildings shaped from public photographs and aerial views.
// Footprints come from the mapped data; heights and small details are approximate.
import * as THREE from 'three';

const PI=Math.PI, steel=0x343f46, pale=0xe3dfd1, white=0xeeece5, glass=0x416276, granite=0xa39d92, red=0xd8202f, bronze=0x5d4636, green=0x64795a;
const letter=new THREE.Shape([[-.5,0],[-.31,1],[-.14,1],[0,.56],[.14,1],[.31,1],[.5,0],[.27,0],[.2,.52],[.07,.13],[-.07,.13],[-.2,.52],[-.27,0]].map(p=>new THREE.Vector2(...p)));
export function metroLetter(k,x,y,z,size) {
  const g=new THREE.ExtrudeGeometry(letter,{depth:.16,bevelEnabled:false}).scale(size*1.12,size,1).translate(x,y,z);
  return k.add(g,red,9);
}
// Part of a flat ring around the current origin. Angles run from +x towards +z.
export function sector(k,r0,r1,a0,a1,y0,y1,colour,mat) {
  const n=Math.max(1,Math.ceil((a1-a0)/.13)), at=(r,y)=>Array.from({length:n+1},(_,i)=>{
    const a=a0+(a1-a0)*i/n; return [r*Math.cos(a),y,r*Math.sin(a)];
  });
  k.quads([at(r0,y1),at(r1,y1)],colour,mat).quads([at(r1,y0),at(r1,y1)],colour,mat);
  if(r0>.05) k.quads([at(r0,y0),at(r0,y1)],colour,mat);
  if(a1-a0<6.28) for(const a of [a0,a1]) {
    const p=(r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
    k.quads([[p(r0,y0),p(r1,y0)],[p(r0,y1),p(r1,y1)]],colour,mat);
  }
  return k;
}
const mid=f=>[0,1].map(i=>(Math.min(...f.map(p=>p[i]))+Math.max(...f.map(p=>p[i])))/2);
const spread=(f,d)=>{const [cx,cz]=mid(f);return f.map(([x,z])=>{const l=Math.hypot(x-cx,z-cz);return [cx+(x-cx)*(1+d/l),cz+(z-cz)*(1+d/l)];});};
const forward=(x,z,a,d)=>[x+Math.sin(a)*d,z+Math.cos(a)*d];
const base=(T,f)=>Math.min(...f.map(p=>T.at(...p)))-.7;

export function doors(k,n,w,h,z,frame=steel) {
  for(let i=0;i<n;i++) {
    const u=(i+.5-n/2)*w;
    k.box(w-.12,h-.1,.08,u,0,z,glass,5).box(.04,.7,.07,u+w*.32,.8,z+.08,0xc2a16e);
  }
  for(let i=0;i<=n;i++) k.box(.12,h,.16,(i-n/2)*w,0,z,frame);
  return k.box(n*w+.12,.14,.18,0,h-.07,z,frame).box(n*w,.1,.16,0,2.15,z,frame);
}

// A low round vestibule behind a thin slab, splayed walls and a carved panel.
function rustaveli(k,T,st) {
  const [,x,z,a]=st.entries[0], y=T.at(x,z)+.25, f=st.hall, stone=0xd3c7ae;
  k.at(x,z,0,y).poly([f],y+5.7-base(T,f),base(T,f),0xb9ad97,1,0x8f908d,0).band(f,y+5.2,.55,.3,stone);
  k.at(...forward(x,z,a,2.2),a,y).box(17,.42,6.2,0,5.95,-.7,0xe2dac6).box(17.1,.16,6.3,0,6.37,-.7,0xb6ae9e);
  k.box(13.4,6.6,.6,0,-.65,-1.5,stone,1);
  for(const e of [-1,1]) k.sub(e*6.5,-.65,-.1,-e*.42,q=>q.box(.6,6.6,4,0,0,0,stone,1));
  k.box(9.8,2.25,.14,0,3.35,-1.16,0xbfae8d);
  // Low relief: a rider, a standing hero and a tiger below a rayed sun.
  const carve=(u,v,w,h,turn=0)=>k.add(new THREE.SphereGeometry(1,14,8).scale(w,h,.13).rotateZ(turn).translate(u,v,-1.08),0xa8987a);
  const limb=(p,r)=>p.slice(1).forEach((q,i)=>k.beam([...p[i],-1.07],[...q,-1.07],r,0xa8987a,7));
  carve(-2.9,4.25,.85,.34); carve(-2.05,4.62,.42,.2,.95); carve(-1.72,4.95,.3,.13,-.5);
  for(const [u,d] of [[-3.55,-.2],[-3.25,.12],[-2.45,.3],[-2.2,.05]]) limb([[u,4.1],[u+d,3.8],[u+d*.6,3.45]],.075);
  limb([[-3.7,4.35],[-4.15,4.1],[-4.2,3.7]],.07); carve(-2.95,4.85,.22,.4,.12); carve(-2.85,5.32,.13,.15); limb([[-2.85,5],[-2.35,4.75]],.06);
  carve(-.1,4.45,.3,.5); carve(-.1,5.15,.16,.19); limb([[-.25,4.1],[-.35,3.45]],.11); limb([[.05,4.1],[.2,3.45]],.11);
  limb([[.1,4.75],[.6,4.5],[1.05,4.7]],.08); limb([[-.3,4.75],[-.75,4.3]],.08);
  carve(2.35,4.15,.95,.32,.12); carve(1.35,4.42,.3,.27); limb([[3.2,4.25],[3.75,4.3],[4,4.8]],.07);
  for(const [u,d] of [[1.6,-.35],[1.9,.05],[2.85,.1],[3.1,.3]]) limb([[u,4.05],[u+d,3.75],[u+d*.8,3.45]],.085);
  carve(3.3,5.1,.24,.24); for(let i=0;i<9;i++) limb([.34,.52].map(r=>[3.3+r*Math.cos(i*.7),5.1+r*Math.sin(i*.7)]),.03);
  k.box(9.8,.4,.12,0,2.86,-1.18,stone);
  doors(k,6,1.55,2.75,-1.12);
  metroLetter(k,0,6.55,2,1.75);
}

// A thin concrete shell, lifted in the middle of the two long sides.
function isani(k,T,st) {
  const f=st.hall, [cx,cz]=mid(f), y=T.at(cx,cz)+.1, A=20.6, B=16, shell=0xaeaaa0;
  const rise=t=>1.7+7.9*Math.abs(Math.sin(t))**1.7;
  const point=(r,t,d=0)=>{
    const s=Math.abs(Math.sin(t))**1.4, h=rise(t);
    return [A*r*Math.cos(t),6.7*(1-r*r)+h*r*r+.9*s*r*(1-r)-d,B*r*Math.sin(t)];
  };
  k.at(cx,cz,0,y);
  const rows=d=>Array.from({length:9},(_,i)=>Array.from({length:65},(_,j)=>point(i/8,j/32*PI,d)));
  k.quads(rows(0),shell).quads(rows(.45),0xd8d4c8);
  k.quads([.0,.45].map(d=>Array.from({length:65},(_,j)=>point(1,j/32*PI,d))),0xcac6bb);
  // Dark glazing follows the inner edge and meets the underside of the shell.
  const r=.83, wall=(t,q)=>{const p=point(r,t,.45);return [p[0],-1+(p[1]+1.2)*q,p[2]];};
  k.quads([0,.5,1].map(q=>Array.from({length:65},(_,j)=>wall(j/32*PI,q))),0x35566b,5);
  for(let j=0;j<44;j++) {
    const t=j/22*PI, p=wall(t,1);
    k.beam([p[0],-.8,p[2]],p,.075,0xdfe3e2);
  }
  for(const h of [3.05,5.1]) for(let j=0;j<64;j++) {
    const p=[j,j+1].map(q=>point(r,q/32*PI,.45));
    if(p[0][1]>h && p[1][1]>h) k.beam([p[0][0],h,p[0][2]],[p[1][0],h,p[1][2]],.05,0xdfe3e2);
  }
  for(const e of [-1,1]) k.sub(e*A*.86,0,0,0,q=>q.box(1.1,3.2,3.6,0,-1,0,shell,1));
  const [,x,z,a]=st.entries[0];
  k.at(x,z,a,T.at(x,z)+.25).box(8,.85,3.2,0,3.05,-1.4,white);
  for(const e of [-1,1]) k.box(.35,3.9,3,e*3.8,-.8,-1.4,white);
  doors(k,5,1.42,2.95,-.2,0xc9d0d0); metroLetter(k,0,3.95,-.1,1.7);
}

// A square glazed hall under a wide bronze canopy with a stepped pale roof.
function avlabari(k,T,st) {
  const f=st.hall, [cx,cz]=mid(f), y=T.at(cx,cz)+.25;
  k.at(cx,cz,0,y).poly([f],y+4.8-base(T,f),base(T,f),glass,5)
    .poly([spread(f,2.6)],.95,y+4.55,bronze,2,0xcbc5b7,0).poly([spread(f,.4)],.75,y+5.5,0xd6d0c2,1,0xb9b4a8,0)
    .poly([spread(f,-3.4)],1.35,y+6.2,0xa7a49c,1,0x7d8083,2);
  k.edges(f,(x,z,l,a)=>{
    k.at(x,z,a,y).box(l,.7,.3,0,-.45,.08,granite,1);
    const n=Math.round(l/4.2);
    for(let i=0;i<=n;i++) k.box(.42,5.2,.5,(i/n-.5)*l,-.6,.12,0xb0a08a,1);
    if(l<25) k.box(l*.42,4.2,.25,l*.23,.2,.14,green);
  });
  for(const [,x,z,a] of st.entries) {
    k.at(x,z,a,y).box(7.6,4.6,.5,0,-.4,-.1,pale,1);
    doors(k,4,1.6,3,.2);
    metroLetter(k,-4.8,5.6,1.05,1.75);
  }
  // Round stepped fountain in the square.
  const h=T.at(-413,4177.5)+.25;
  k.at(-413,4177.5,0,h);
  sector(k,6.2,7.2,0,2*PI,-.6,.16,0xc9c1b1,1); sector(k,5.3,6.2,0,2*PI,-.6,.45,0x85807a,1); sector(k,.01,5.3,0,2*PI,-.6,.28,0x43606b,5);
  sector(k,.01,2.2,0,2*PI,.2,.8,0x4c4b49,1); sector(k,.01,1.1,0,2*PI,.8,1.5,0x4c4b49,1);
}

// A low white pavilion, open to the south and east, with one tall sign block.
function aragveli(k,T,st) {
  const f=st.hall, [cx,cz]=mid(f), y=T.at(cx,cz)+.25;
  k.at(cx,cz,0,y).poly([f],y+5-base(T,f),base(T,f),0xd6d2c6,1,0x91928e,0).band(f,y+4.25,.85,.75,white).band(f,y+5.08,.1,.7,0x9b9d9c);
  k.edges(f,(x,z,l,a)=>{
    if(l<6 || Math.max(Math.sin(a),Math.cos(a))<.6) return;
    k.at(x,z,a,y).box(l-.6,3.7,.14,0,.45,.08,glass,5);
    const n=Math.round(l/3.1);
    for(let i=0;i<=n;i++) k.box(.2,4.4,.32,(i/n-.5)*(l-.5),0,.14,white);
  });
  for(const [,x,z,a,,w] of st.entries) {
    k.at(x,z,a,y).box(w+1.2,5.9,1,0,-.3,.5,white);
    doors(k,Math.floor(w/1.5),1.5,2.9,1.06);
    metroLetter(k,0,5.65,.75,1.7);
  }
}

function nadzaladevi(k,T,st) {
  const f=st.hall, [cx,cz]=mid(f), [,x,z,a]=st.entries[0], y=T.at(x,z)+.25;
  k.at(cx,cz,0,y).poly([f],y+6-base(T,f),base(T,f),0xb8b0a2,1,0x7d8082,0).band(f,y+5.3,.8,.5,0xd0cbbf);
  k.edges(f,(X,Z,l,A)=>{
    k.at(X,Z,A,y); const n=Math.round(l/4);
    for(let i=0;i<n;i++) {
      const u=(i+.5-n/2)*l/n;
      k.box(l/n-.7,3.9,.12,u,.9,.06,glass,5).box(.5,5.4,.42,u-l/n/2,-.1,.1,0xcfc8ba,1);
    }
  });
  k.at(cx,cz,.29,y).box(9,1.7,7,-3,6,2,0x9d9a93);
  k.at(x,z,a,y).box(8.2,.3,3.1,0,3.5,1.1,pale).box(7.6,4,.4,0,-.3,-.02,0xd9d3c5,1);
  for(const e of [-1,1]) k.box(.24,4.1,.24,e*3.7,-.6,2.3,steel);
  doors(k,4,1.6,3,.26); metroLetter(k,-4.5,3.8,2.4,1.5);
}
export const halls={'Rustaveli':rustaveli,'Isani':isani,'Avlabari':avlabari,'300 Aragveli':aragveli,'Nadzaladevi':nadzaladevi};

// White horizontal louvres and the canopy on round columns at the main station.
const tower=[[-1892.1,814.2],[-1894.5,815.6],[-1899.4,806.9],[-1885.6,799.3],[-1842.3,877.4],[-1816.8,863.6],[-1824.6,849.1],[-1837.4,856],[-1877.3,784],[-1856.6,772.7],[-1802.3,870.7],[-1847.2,895.4]];
function stationTower(k,T,st) {
  const top=431.6+25.8;
  k.edges(tower,(x,z,l,a)=>{
    if(l<22) return;
    k.at(x,z,a,431.6);
    k.box(l-.2,20.4,.7,0,5,.35,0x46545d,5);
    for(let h=5.3;h<25;h+=1.62) k.box(l+1.2,.62,1,0,h,.95,0xe9e8e2);
    k.box(l+1.5,.8,1.9,0,25.4,.5,white);
  });
  const [,x,z,a]=st.entries[0], y=T.at(x,z)+.25;
  k.at(x,z,a,y).box(25,1.5,5,0,4.1,1.4,0xe8e7e1);
  for(let i=0;i<20;i++) k.box(.05,1.5,.04,(i/19-.5)*24.8,4.1,3.93,0xb8b9b5);
  for(const u of [-10.5,-6,6,10.5]) k.cyl(.42,.42,5,u,-.7,2.7,0x33383c,14);
  k.box(9,4.1,.3,0,-.4,.12,0x2c3338); doors(k,6,1.4,3,.35); metroLetter(k,0,5.65,3.4,2.5);
}

// The curtain wall and planted terrace of the mall above Liberty Square station.
const galleria=[[-1664.2,3869.3],[-1652.5,3891.5],[-1636.5,3924.3],[-1614.1,3966.7]];
function galleriaFront(k,T,st) {
  const roof=430.2+22.7;
  for(let i=1;i<galleria.length;i++) {
    const p=galleria[i-1], q=galleria[i], l=Math.hypot(q[0]-p[0],q[1]-p[1]), a=Math.atan2(q[1]-p[1],-(q[0]-p[0]));
    const x=(p[0]+q[0])/2, z=(p[1]+q[1])/2, y=T.at(x,z)+.2;
    k.at(x,z,a,y).box(l-.3,roof-y-5.6,.22,0,5.2,.12,0x4a6472,5).box(l,.75,.7,0,4.5,.25,white).box(l,.7,.8,0,roof-y-.5,.2,white);
    const n=Math.max(1,Math.round(l/7.6));
    for(let j=0;j<=n;j++) k.box(.42,roof-y-5,.6,(j/n-.5)*(l-.4),5,.2,0xe6e4dc);
    for(let h=9;h<roof-y-2;h+=4.2) k.box(l-.3,.24,.42,0,h,.18,0xd6d5cf);
    for(let j=0;j<n;j++) k.box(l/n-.9,3.4,.12,(j+.5-n/2)*l/n,.5,.1,0x6e614a,5);
  }
  const strip=(u0,u1,v0,v1)=>{
    const s=.4631,c=.8863; // Terrace direction, parallel to Rustaveli Avenue.
    return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>[-1660+u*s-v*c,3890+u*c+v*s]);
  };
  k.at(-1660,3910,0,roof).poly([strip(-3,74,13,21)],.35,roof,0xd6d3ca,0,green,0)
    .poly([strip(1,74,22,29)],1.1,roof,0xdfe2e1,0,0x8ea7b2,5);
  k.at(-1660,3890,Math.atan2(.8863,-.4631),roof);
  for(let u=2;u<74;u+=2.2) { const [p]=strip(u,u,22,29), [,,q]=strip(u,u,22,29);
    k.at(0,0,0,0).beam([p[0],roof+1.2,p[1]],[q[0],roof+1.2,q[1]],.13,white,4); }
  const [,x,z,a]=st.entries[0], y=T.at(x,z)+.25;
  k.at(x,z,a,y).box(10.5,4.6,.5,0,-.5,.25,0x23292d).box(10.8,.3,2.1,0,3.9,.95,white);
  for(let i=0;i<3;i++) k.box(9.4-i*.5,.16,.42,0,-.1+i*.02,2.1-i*.42,granite,1);
  doors(k,5,1.55,3,.58); metroLetter(k,-4.35,4.25,1.75,1.45);
}

// Doors and sign in the arcade of the corner block; see areas.js for the building.
function marjanishvili(k,T,st) {
  const [,x,z,a]=st.entries[0], y=T.at(x,z)+.25;
  k.at(x,z,a,y).box(7.2,4.3,.3,0,-.4,.1,0x7f7b73,1); doors(k,4,1.6,2.9,.3);
  k.box(6.6,.5,.2,0,3.1,.3,0xc5202c).box(8,1,.12,0,5.65,3.52,0xf0ead9); metroLetter(k,-4.75,5.6,3.46,1.1);
}
export const fronts={'Station Square-1':stationTower,'Liberty Square':galleriaFront,'Marjanishvili':marjanishvili};

// Red-striped grey cars, following the trains running on both lines.
export function train(k,x,z,a,y,cars) {
  k.at(x,z,a,y);
  for(let i=0;i<cars;i++) k.sub(0,0,i*19.6+9.6,0,q=>{
    q.box(2.68,1.25,18.9,0,-.78,0,0xdcdcd8).box(2.7,1.05,18.9,0,.47,0,0x6f7577).box(2.6,.62,18.7,0,1.52,0,0xe4e3de);
    q.box(2.1,.3,18.6,0,2.14,0,0xc7c8c5).box(2.74,.13,18.92,0,.32,0,red).box(2.66,.12,18.92,0,1.55,0,red);
    for(const e of [-1,1]) {
      for(const v of [-7,-2.3,2.3,7]) q.box(.05,1.8,1.25,e*1.36,-.55,v,0x8b9091);
      for(const v of [-4.65,0,4.65]) q.box(.05,.8,2.5,e*1.36,.62,v,0x26343c,5);
      q.box(1.9,1,.06,0,.5,e*9.46,0x202a31,5);
      for(const v of [-6.4,6.4]) q.box(1.9,.5,2.5,0,-1.2,v,0x2d3032);
    }
  });
}

// Bronze poet on a granite plinth, inside the curved steps of the square.
export function rustaveliSquare(k,T) {
  const stone=0xb0a99c, dark=0x4a4a3e, y=T.at(-2502.8,2895.5)+.1;
  k.at(-2502.8,2895.5,.95,y).box(5.4,.7,5.4,0,-.45,0,stone,1).box(3.4,.7,3.4,0,.25,0,stone,1).box(2.1,3.9,2.1,0,.95,0,0x8f8a82,1).box(2.5,.3,2.5,0,4.85,0,stone);
  k.lathe([[0,0],[.72,0],[.7,.5],[.55,1.5],[.62,2.35],[.4,2.75],[.16,2.85],[0,2.85]],0,5.15,0,dark,14)
    .lathe([[0,0],[.2,.08],[.26,.3],[.2,.5],[0,.58]],0,7.95,.03,dark,12).cyl(.2,.29,.2,0,8.38,0,dark,12);
  k.beam([-.55,7.35,0],[-.62,6.5,.3],.15,dark,7).beam([-.62,6.5,.3],[-.1,6.55,.62],.13,dark,7)
    .beam([.55,7.35,0],[.68,6.35,.15],.15,dark,7).box(.4,.5,.12,-.05,6.45,.62,0x5d5b49);
  // Rows of low curved steps on the uphill side.
  const c=[-2497.5,2905], h=Math.max(...[2.1,2.6,3.1,3.6].map(a=>T.at(c[0]+15*Math.cos(a),c[1]+15*Math.sin(a))));
  for(let i=0;i<4;i++) {
    k.at(...c,0,h);
    sector(k,13+i*1.05,14.05+i*1.05,1.75,3.85,-2,.1+i*.3,i%2?0xc4bdae:0xd3ccbd,1);
  }
}
