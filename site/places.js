// OpenStreetMap way and node positions, in the same metre grid as the viewer.
// The models are visual interpretations. The room layouts are illustrative.
import * as THREE from 'three';
import { aisles } from './data/aisles.js';
import { ponds } from './data/mapped.js';

const tau = Math.PI * 2, iron = 0x3d525e, cream = 0xf2dec0, brass = 0xe2ac46;
const wood = 0x75472d, tile = 0x994d36, aqua = 0x2b939e, red = 0xc84232;
const houses = [[-6237,2881.4,9,12.4],[-6220.4,2909.9,9.5,9.8],[-6156.8,2938.8,9.5,9.5]];
const spinners = [[-2975.4,4020.5,5],[-3022.3,4004.2,3.4],[-3084.2,3825,8.2]];
const ridge = [[-1319,4621],[-1296,4630],[-1279,4634],[-1264,4634],[-1256,4639],[-1240,4645],
  [-1240,4660],[-1209,4665],[-1182,4671],[-1170,4672],[-1147,4663],[-1115,4661],[-1102,4659],[-1088,4662],[-1065,4660]];
export const replacements = [...houses.map(([x,z])=>[x,z,3]), ...spinners.map(([x,z])=>[x,z,3]),
  [-3112,3936,3],[-1166,4870,4],[-1067.5,4666,1.5]];
const rect = (x,z,w,d) => [[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];
export const clearings = [...ponds,...houses.map(([x,z])=>rect(x,z,8,8)),
  ...spinners.map(([x,z,r])=>rect(x,z,r+1,r+1)),rect(-3112,3936,7,7),rect(-3171,4036,31,12),
  rect(-3479,1907,10,6),rect(-1166,4870,26,19),rect(-1271,4651,17,15),rect(-1063,4665,13,14),
  [[-1754,3715],[-1799,3629],[-1770,3614],[-1725,3700]]];

function globe(k,x,y,z,r,c) {
  k.add(new THREE.IcosahedronGeometry(r,0).translate(x,y,z),c);
}
function rides(k,T) {
  k.at(-3112,3936).cyl(6,6.6,2.5,0,-1.5,0,iron,24);
  for (let i=0;i<4;i++) k.sub(0,0,0,i*tau/4,q=>{
    q.box(.3,47,.3,-1.22,1,1.22,cream);
    for(let j=0;j<15;j++) q.beam([-1.2,1+j*3,1.2],[1.2,4+j*3,1.2],.11,j%2?red:cream)
      .beam([1.2,1+j*3,1.2],[-1.2,4+j*3,1.2],.11,cream);
    q.box(4.6,1,1,0,32,2,red);
    for(let j=-2;j<=2;j++) q.box(.72,.45,.9,j*.85,32,2.64,brass).box(.72,1.5,.28,j*.85,32,2.22,iron);
  });
  k.cyl(2.5,2.5,3,0,46,0,red,12).cyl(.08,2.7,2,0,49,0,cream,12);
  for(const [x,z,r] of spinners) {
    k.at(x,z).cyl(r,r,2.4,0,-1.7,0,aqua,32).cyl(.58,.83,4,0,.7,0,brass);
    for(let j=0;j<12;j++) k.sub(0,.7,0,j*tau/12,q=>{
      const c=[red,cream,brass,aqua][j%4];
      if(r>6) {
        const h=1.4+Math.sin(j*2)*.87;
        q.beam([0,3,0],[0,h,r*.81],.2,brass).cyl(1,.75,.83,0,h-.25,r*.81,c,10)
          .cyl(.77,.77,.1,0,h+.58,r*.81,iron,10);
      } else {
        q.cyl(.062,.062,3.45,0,0,r*.72,brass,6).box(.74,.48,1.35,0,.68,r*.72,c)
          .box(.68,.84,.28,0,.72,r*.72-.52,c);
        q.add(new THREE.CylinderGeometry(.23,r,1.7,3,1,false,0,tau/12).translate(0,4.22,0),j%2?cream:red);
      }
    });
    k.cyl(.08,.45,1.2,0,5.65,0,brass);
  }
  // A raised flume with a lift hill, splash run, and return bends.
  const loop = new THREE.CatmullRomCurve3([[-25,1,3],[-22,1,-2],[9,11,-8],[21,2,-8],
    [25,1,-3],[21,1,5],[4,1,1],[-9,1,2]].map(p=>new THREE.Vector3(...p)),true);
  k.at(-3171,4036,-.12);
  const banks=[[],[]];
  for(let i=0;i<=92;i++) {
    const p=loop.getPointAt(i/92), t=loop.getTangentAt(i/92);
    const side=new THREE.Vector3(-t.z,0,t.x).normalize();
    for(const j of [0,1]) {
      const a=p.clone().addScaledVector(side,j?1.55:-1.55);
      banks[j].push(a.toArray());
      if(i) k.beam(banks[j][i-1],a.toArray(),.31,cream,6);
      if(i%4===0) k.beam([a.x,-7,a.z],a.toArray(),.2,iron);
    }
  }
  k.quads(banks[0].map((v,i)=>[v,banks[1][i]]),aqua);
  k.box(4.4,.6,1.8,-9,1,2,red);
}

function terrace(k,T) {
  k.at(-1271,4651).cyl(13.4,14,8,0,-7.48,0,0xbbae94,48,1);
  for(let j=0;j<32;j++) {
    if([7,8,23,24,15,16,17].includes(j))continue;
    k.sub(0,.52,0,j*tau/32,q=>{
      q.cyl(.065,.09,1.05,0,0,13,iron,6).beam([0,1,13],[2.54,1,12.75],.065,iron);
      if(j%4===0) q.cyl(.14,.17,.4,0,1,13,0xffcb77,8,9);
    });
  }
  // Follow the cobbled ridge walk to the upper end of the existing cable.
  k.at(0,0,0,0);
  let last;
  for(let i=1;i<ridge.length;i++) {
    const [x,z]=ridge[i-1], dx=ridge[i][0]-x,dz=ridge[i][1]-z,L=Math.hypot(dx,dz);
    const n=Math.ceil(L/3);
    for(let j=0;j<=n;j++) {
      const X=x+dx*j/n,Z=z+dz*j/n;
      const row=[-1.6,1.6].map(w=>{
        const a=X-w*dz/L,b=Z+w*dx/L;
        return [a,T.at(a,b)+.37,b];
      });
      if(last) k.quads([last,row],0xc6b595,1);
      if(j===0) {
        const [a,b,c]=row[0];
        k.cyl(.052,.1,3,a,b,c,iron,6).cyl(.21,.14,.44,a,b+3,c,0xffd591,8,9).cyl(.02,.31,.21,a,b+3.44,c,iron,8);
      }
      last=row;
    }
  }
  k.at(-1063.2,4665.1,2.55).box(14,4,18,0,-2,0,0xa59783,1).box(14,.65,18,0,6.1,0,cream);
  for(const s of [-1,1]) {
    k.box(2,4,17,s*5.9,2,0,0x547483,5).box(1,5.5,16,s*6,6.7,0,iron);
    for(let j=-2;j<=2;j++) k.box(.45,10,.55,s*6.82,2,j*3.8,cream);
  }
  k.box(16,1.1,20,0,12.1,0,0xe2e4df,2).box(16,.16,20,0,12,0,0xffce83,9);
  k.cyl(3.6,3.6,.57,0,10.65,-2,red,24);
}

export function clockArt(k) {
  const dark=0x352f2c;
  for(let i=0;i<12;i++) {
    const a=tau*i/12;
    k.add(new THREE.BoxGeometry(.055,i%3 ? .15 : .24,.04).rotateZ(-a).translate(-.1+.89*Math.sin(a),8.9+.89*Math.cos(a),2.43),dark);
  }
  k.beam([-.1,8.9,2.46],[-.54,9.28,2.46],.052,dark).beam([-.1,8.9,2.47],[.66,9.26,2.47],.038,dark);
  k.add(new THREE.TorusGeometry(1.09,.085,5,32).translate(-.1,8.9,2.43),brass);
  for(let i=0;i<10;i++) for(let j=0;j<3;j++) {
    const x=(i-4.5)*.4,y=1.26+j*.4;
    k.box(.38,.38,.1,x,y,2.24,[aqua,cream,tile,brass][(i+j*3)%4]);
    k.add(new THREE.BoxGeometry(.18,.18,.05).rotateZ(Math.PI/4).translate(x,y+.19,2.31),j%2?cream:iron);
  }
  k.arch(1.75,2,.3,10.58,1.73,dark).box(2.35,.18,1.05,.3,10.52,2,wood)
    .cyl(.15,.39,.51,.66,11.72,1.94,brass,12).cyl(.11,.11,.38,.66,12.21,1.94,wood);
  globe(k,-.13,11.54,1.99,.21,cream);
  k.cyl(.14,.32,.71,-.13,10.62,2,cream,8).beam([-.13,11.2,2],[.36,11.53,2],.066,brass)
    .beam([.36,11.53,2],[.4,11.91,2],.034,wood);
  for(const s of [-1,1]) k.beam([-.13,11.16,1.87],[-.13+s*.37,11.6,1.84],.12,cream);
}

// Raised timber houses. Leave the central doorway open onto the gallery.
function museum(k) {
  for (const [x,z,w,d] of houses) {
    k.at(x,z,-.41);
    for (const u of [-1,0,1]) for (const v of [-1,0,1])
      k.box(.64,4,.64,u*(w/2-.45),-2,v*(d/2-.46),0x9a8873,1);
    k.box(w,.25,d,0,2,0,wood).box(w,3.25,.2,0,2.25,-d/2,wood);
    for (const s of [-1,1]) {
      k.box(.18,3.25,d-2,s*w/2,2.25,-1,wood);
      k.box(w/2-.79,3.25,.2,s*(w/4+.395),2.25,d/2-2,wood);
      k.win(.95,1.6,s*2.65,3.04,d/2-1.87,cream);
      k.box(w/2-.9,.72,.11,s*(w/4+.45),2.35,d/2,wood);
      for(let j=1;j<5;j++) k.box(.11,3.25,.13,s*j*w/8,2.25,d/2,cream);
      k.beam([s*.92,4.82,d/2],[s*1.58,5.48,d/2],.085,cream);
      k.box(.46,.42,2.7,s*2.22,2.25,-1,wood);
      for (const v of [-1,1]) k.box(.13,.92,.13,s*1.25,2.25,-1+v*1.17,wood);
    }
    // Timber courses, ceiling joists, patterned wall rug and pottery shelves.
    for(let j=0;j<13;j++) {
      const y=2.28+j*.25;
      k.box(w,.023,.035,0,y,-d/2+.113,0x452b20);
      for(const s of [-1,1]) k.box(.034,.023,d-2,s*(w/2-.097),y,-1,0x452b20);
    }
    for(let j=-2;j<=2;j++) k.box(.18,.21,d,j*1.64,5.29,0,0x523221);
    const back=-d/2+.16;
    k.box(3.2,2.07,.055,0,2.94,back,0x802c26);
    for(const s of [-1,1]) {
      k.box(3.1,.08,.05,0,3.93+s*.9,back+.04,brass);
      k.box(.08,1.88,.05,s*1.45,3.02,back+.04,brass);
      for(const h of [2.7,3.5,4.3]) {
        k.box(1.8,.09,.56,s*3.06,h,back+.23,0x482d1b);
        for(let j=-1;j<=1;j++) k.lathe([[.11,0],[.185,.18],[.16,.32],[.08,.4],[.09,.52],[.07,.52]],
          s*3.06+j*.52,h+.09,back+.24,j===0?cream:h===3.5?aqua:tile,10);
      }
    }
    for(let i=-1;i<=1;i++) for(let j=0;j<3;j++)
      k.add(new THREE.BoxGeometry(.59-j*.17,.59-j*.17,.027).rotateZ(Math.PI/4)
        .translate(i*.87,3.97,back+.052+j*.028),[cream,aqua,brass][j]);
    k.cyl(.11,.025,.52,0,4.99,0,iron,6).cyl(.17,.36,.27,0,4.72,0,brass,12)
      .cyl(.145,.145,.25,0,4.47,0,0xffdf94,10,9);
    for (const u of [-.82,.82]) for (const v of [-1.65,-.35])
      k.lathe([[0,0],[.2,.015],[.255,.063],[.245,.08],[.17,.04],[0,.035]],u,3.34,v,cream,12);
    k.lathe([[.12,0],[.24,.24],[.18,.43],[.08,.49],[.12,.66]],0,3.34,-1,aqua,14);
    k.box(1.62,.87,.2,0,4.63,d/2-2,wood).box(2.7,.16,2.6,0,3.17,-1,0xbb8952)
      .box(3.8,.045,4.5,0,2.25,-1,0xa44837,6).box(w+.88,.23,d+.86,0,5.5,0,wood);
    k.add(new THREE.CylinderGeometry(.25,1,2.6,4).rotateY(Math.PI/4)
      .scale((w+1)/Math.SQRT2,1,(d+1)/Math.SQRT2).translate(0,7,0),tile,2);
    for(let j=0;j<12;j++) k.box(1.82,.29,.34,0,1.97-j*.19,d/2+.16+j*.32,wood);
  }
}

function gardens(k,T) {
  for(const ring of ponds) {
    const y=Math.max(...ring.map(p=>T.at(...p)))+.18;
    k.at(...ring[0],0,y).poly([ring],6,y-6,0x817660,1,0x46878a,0).band(ring,y,.23,.19,0xbbaa90);
  }
  // Tropical greenhouse and its central aisle.
  k.at(-1167,4870,-.43).box(41,10,24,0,-5.7,0,0xb8aa92,1);
  const glass=(w,h,d,x,y,z)=>k.add(new THREE.BoxGeometry(w,h,d).translate(x,y,z),0,0,true);
  glass(40,5,.06,0,6.8,-11.8);
  for (const s of [-1,1]) {
    glass(18.5,5,.06,s*10.75,6.8,11.8);
    for(const side of [-1,1]) k.box(17.9,.65,6,side*10.55,4.3,s*6,0x65412e);
    for (let i=-8;i<=8;i++) {
      if(i===0) continue;
      const x=i*2.17,z=s*(6+Math.sin(i)*1.6),h=1.7+Math.cos(i*4)*1.2;
      k.cyl(.09,.16,h,x,4.95,z,wood,6);
      for(let j=0;j<5;j++) k.sub(x,4.95+h,z,j*tau/5,q=>q.add(
        new THREE.SphereGeometry(1,6,4).scale(.43,.18,1.43).rotateX(.32).translate(0,0,.88),j%2?0x54833a:0x326237));
    }
  }
  for (let i=-5;i<=5;i++) {
    const x=i*4;
    for(const s of [-1,1]) k.beam([x,4.3,s*11.8],[x,9.3,s*11.8],.095,cream)
      .beam([x,9.3,s*11.8],[x,14.6,0],.12,cream);
    k.beam([x,9.3,-11.8],[x,9.3,11.8],.09,cream);
  }
  k.quads([-20,20].map(x=>[[x,9.3,-11.8],[x,14.6,0],[x,9.3,11.8]]),0,0,true);
  for(const x of [-20,20]) {
    glass(.06,5,23.6,x,6.8,0);
    k.quads([[[x,9.3,-11.8],[x,14.6,0]],[[x,9.3,11.8],[x,14.6,0]]],0,0,true);
  }
  for(let j=0;j<19;j++) k.box(3,.38,.36,0,3.93-j*.25,12+j*.34,cream,1);
  // Zoo wheel beside the mapped ponds.
  k.at(-3478.6,1907.3,.24);
  for(const s of [-1,1]) for(const u of [-1,1]) k.beam([u*5,-2,s*2.6],[0,9,s*.7],.24,red);
  for(let j=0;j<12;j++) k.sub(0,9,0,0,()=>{
    const a=j*tau/12,x=7.8*Math.cos(a),y=7.8*Math.sin(a);
    k.beam([0,0,0],[x,y,0],.1,cream).beam([x,y,0],[7.8*Math.cos(a+tau/12),7.8*Math.sin(a+tau/12),0],.14,brass)
      .box(1.42,1.15,2,x,y-.84,0,[aqua,red,brass][j%3]);
  });
}

// Walk mode shares floor heights with the models, including the porch steps.
const rooms = [...houses.map(p=>[...p,-.41,2.25]),[-1167,4870,41,24,-.43,4.3]];
export const interiorViews = {
  'Museum of Ethnography': rooms[1],
  'Tropical Greenhouse': rooms[3]
};
export function visitorFloor(T,x,z) {
  for(const [X,Z,w,d,angle,h] of rooms) {
    if(Math.abs(x-X)>30 || Math.abs(z-Z)>30) continue;
    const u=(x-X)*Math.cos(angle)-(z-Z)*Math.sin(angle);
    const v=(x-X)*Math.sin(angle)+(z-Z)*Math.cos(angle);
    if(Math.abs(u)<w/2 && Math.abs(v)<d/2) return T.at(X,Z)+h;
    if(w>15 && Math.abs(u)<1.5 && v>d/2 && v<d/2+6.5) return T.at(X,Z)+h-.73*(v-d/2);
    if(Math.abs(u)<1 && v>d/2 && v<d/2+3.84 && w<15) return T.at(X,Z)+h-.59*(v-d/2);
  }
  return -Infinity;
}

export function roomWall(x,z) {
  for(const [X,Z,w,d,a] of rooms) {
    if(Math.abs(x-X)>30 || Math.abs(z-Z)>30) continue;
    const u=Math.abs((x-X)*Math.cos(a)-(z-Z)*Math.sin(a));
    const v=(x-X)*Math.sin(a)+(z-Z)*Math.cos(a);
    const front=d/2-(w<15?2:0);
    if (u>w/2+.35 || v<-d/2-.35 || v>front+.35) continue;
    if (w>15 && u>1.6 && u<19.6 && Math.abs(Math.abs(v)-6)<3.12) return true;
    if (u>w/2-.35 || v<-d/2+.35 || (v>front-.35 && u>(w<15 ? .7 : 1.35))) return true;
  }
  return false;
}

// Aisles are mapped. These open-sided covers are inferred between them.
function market(k,T) {
  aisles.forEach((ring,i)=>{
    const y=Math.max(...ring.map(p=>T.at(...p)))+4.1;
    const roof=[0x8b9ca6,0xb3bfc4,0x7795ac,0x92877d][i%4];
    k.at(...ring[0],0,y).poly([ring],.38,y,iron,0,roof,2);
    k.edges(ring,(x,z,l,a)=>{
      if(l<3) return;
      const n=Math.ceil(l/6);
      for(let j=0;j<n;j++) {
        const u=l*(j/n-.5), X=x+u*Math.cos(a), Z=z-u*Math.sin(a), g=T.at(X,Z);
        k.at(X,Z,a,g).box(.17,y-g+.1,.17,0,0,0,iron)
          .box(l/n,.34,.12,l/n/2,y-g-.38,0,[red,brass,aqua,cream][(i+j)%4]);
      }
    });
  });
}

export function places(k,T) {
  market(k,T);
  rides(k,T);
  terrace(k,T);
  museum(k);
  gardens(k,T);
}
