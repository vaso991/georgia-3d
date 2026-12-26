// Embassy of the United States in Dighomi. Footprints are mapped; levels, stone and window rhythm
// follow public street photographs and an aerial view. Heights are approximate.
import {sign,write} from './venues.js';

const PI=Math.PI, RAD=PI/180;
const stone=0xd9d3c5, pale=0xe4dfd3, slate=0x4a4e52, slit=0x2c383d, tinted=0x4f7a76, roof=0x8c8a85, metal=0xb9bbb8, rough=0xc2b8a3;
// Local metres: w runs west from the south-east corner, n runs north along the building.
const W=[-.88041,.47421], N=[-.47421,-.88041], corner=[-3608.9,-6480.8];
const at=(w,n)=>[corner[0]+W[0]*w+N[0]*n,corner[1]+W[1]*w+N[1]*n];
const rect=(w0,w1,n0,n1)=>[at(w0,n0),at(w1,n0),at(w1,n1),at(w0,n1)];
const SOUTH=28.31, WEST=-61.69, EAST=118.31, NORTH=-151.69;
// Office building: e runs east and s runs south from its north-east corner.
const E=[.97025,-.24211], S=[.24211,.97025], office=[-3706.4,-6546.7];
const by=(e,s)=>[office[0]+E[0]*e+S[0]*s,office[1]+E[1]*e+S[1]*s];
const patch=(e0,e1,s0,s1)=>[by(e0,s0),by(e1,s0),by(e1,s1),by(e0,s1)];

const annex=[[-3732.3,-6529],[-3724.3,-6531],[-3725.6,-6536.7],[-3716,-6539.2],[-3717.3,-6544.1],[-3706.4,-6546.7],[-3693,-6493],[-3703.3,-6490.5],[-3703.9,-6493.2],[-3711.5,-6491.2],[-3710,-6484.8],[-3719.8,-6479.2]];
const lodge=[[-3746.8,-6446.8],[-3743.7,-6451.7],[-3737.9,-6451.2],[-3734.9,-6446.6],[-3729.9,-6432],[-3738.1,-6425.7],[-3742.8,-6434.1],[-3745.2,-6442.7]];
const visitors=[[-3620.9,-6402.3],[-3621.1,-6408.8],[-3611.1,-6409],[-3609.1,-6408.9],[-3609.1,-6402.3]];
const booth=[[-3607.4,-6399.2],[-3607.4,-6401.8],[-3603.8,-6401.8],[-3603.8,-6399.2]];
// A service bay on the east side leaves room for the mapped lane.
const east=[at(0,0),at(22,0),at(22,70),at(0,70),at(0,54),at(2.4,54),at(2.4,48.4),at(0,48.4)];
const wing=rect(22,54,14,62), north=rect(26.5,48,62,70), south=rect(24.5,54.4,-1,14), porch=rect(35,51,-10.4,-1);
const buildingWalls=[east,wing,north,south,porch,annex,lodge,visitors,booth];
// Perimeter lines leave the gates, drives and footpaths open.
export const embassyFence=[[[-3730.6,-6430.4],[-3716.2,-6403]]];
export const embassyRuns=[[[-3716.2,-6403],[-3622.8,-6403.4]],[[-3609.6,-6406.8],[-3588.5,-6407.4],[-3588.4,-6447.6],[-3560.8,-6452.9],[-3579.6,-6494.8],[-3585.3,-6521.6],[-3589.4,-6547],[-3590.4,-6668]]];
// Plain mapped walls that these replace, recognised by their first point; the long one continues north.
const mapped=[[-3734.9,-6427.4],[-3617.2,-6402.3],[-3581.6,-6495.4]];
export const embassyWallAt=(line,z)=>mapped.some(([x,y])=>line[0]===x && line[1]===y) && z>-6670;
const barrier=(line,half=.25)=>line.slice(1).map((b,i)=>{ const a=line[i], l=Math.hypot(b[0]-a[0],b[1]-a[1]), u=-(b[1]-a[1])/l*half, v=(b[0]-a[0])/l*half;
  return [[a[0]+u,a[1]+v],[b[0]+u,b[1]+v],[b[0]-u,b[1]-v],[a[0]-u,a[1]-v]]; });
export const embassyWalls=[...buildingWalls,...[...embassyFence,...embassyRuns].flatMap(line=>barrier(line))];
export const embassyShells=[[-3739,-6438.7],[-3647.5,-6495.55],[-3712.65,-6512.95],[-3615.1,-6405.65]];
export const embassyYards=[[7,[[-3714.4,-6470.3],[-3694.4,-6479.2],[-3676.5,-6464.7],[-3698.8,-6450.2],[-3727.8,-6436.9],[-3732.3,-6445.8]]]];
// The front lawn stays open towards the avenue.
export const embassyClear=[...buildingWalls,...[...embassyFence,...embassyRuns].flatMap(line=>barrier(line,1.8)),embassyYards[0][1],[[-3731,-6431],[-3692,-6458],[-3662,-6440],[-3626,-6405],[-3715,-6405]],[[-3627,-6413],[-3627,-6397],[-3600,-6397],[-3600,-6413]]];
export const embassyPlaces=[['Embassy of the United States','აშშ-ის საელჩო|US Embassy American Embassy USA United States of America amerikis saelcho ამერიკის საელჩო',-3672,-6478,125,'Pale stone embassy buildings on Georgian-American Friendship Avenue in Dighomi.',12,-18*RAD,1600]];

const turn=(a,deg)=>Math.abs(((a/RAD-deg+540)%360+360)%360-180);
function solid(k,T,ring,h,c,{base,cap=c,out=.12,m=1}={}) {
  const levels=ring.map(p=>T.at(...p)), y=base??Math.max(...levels)+.2, low=base??Math.min(...levels)-.8;
  k.at(...ring[0],0,y).poly([ring],y+h-low,low,c,m,roof).band(ring,y+h-.3,.4,out,cap);
  return y+h;
}
// Runs along each wall that faces one of the given directions.
const faces=(k,ring,y,dirs,fn)=>k.edges(ring,(x,z,l,a)=>{ if(l>2 && dirs.some(d=>turn(a,d)<12)) { k.at(x,z,a,y); fn(l,a); } });
const every=(from,to,step,fn)=>{ const n=Math.max(1,Math.round((to-from)/step)), d=(to-from)/n; for(let i=0;i<n;i++) fn(from+(i+.5)*d,i); };
// Tall slots in two storeys with a stone band between them, over plain ground-floor openings.
function slots(k,l,{from=-l/2+1,to=l/2-1,ground=to,squares=false}={}) {
  every(from,to,1.12,u=>{
    k.box(.56,3.5,.08,u,4.7,.01,slit,5);
    if(squares) k.box(.56,.6,.08,u,9.6,.01,slit,5); else k.box(.56,1.9,.08,u,8.55,.01,tinted,5);
    for(const s of [-.34,.34]) k.box(.09,squares?3.7:5.9,.16,u+s,4.6,.02,pale);
  });
  k.box(to-from+.4,.22,.2,(from+to)/2,squares?8.6:8.26,.03,pale);
  if(ground) every(from+1,ground-1,5.2,u=>k.box(1.5,2.7,.1,u,.25,.01,slit,5).box(.08,2.7,.14,u,.25,.02,metal));
}

function chancery(k,T) {
  const y=Math.max(...[...east,...wing,...south].map(p=>T.at(...p)))+.2;
  const raise=(ring,h,c,o)=>{ const low=Math.min(...ring.map(p=>T.at(...p)))-.8; k.at(...ring[0],0,y).poly([ring],y+h-low,low,c,1,roof).band(ring,y+h-.3,.4,.12,o??c); };
  raise(east,12.4,stone,pale); raise(wing,12,stone,pale); raise(north,6,stone,pale); raise(south,13.4,stone,pale); raise(porch,5,pale,metal);
  raise(rect(22,24.5,1.2,14),12,slate);
  // Slate storeys set back above the stone, with one projecting cornice.
  const attic=(ring,from,h,over)=>{ k.at(...ring[0],0,y).poly([ring],h,y+from,slate,1,roof); if(over) k.band(ring,y+from+h-1.35,.34,1.15,metal); };
  attic(rect(6,21.5,5,52),12.2,2.8); attic(rect(25,53.8,-.4,16),13.2,4.6,true); attic(rect(23,48,22,56),11.8,1.6);
  { const box=rect(17,23.5,6,15); k.at(...box[0],0,y).poly([box],6.2,y+12,pale,1,roof); }
  faces(k,wing,y,[WEST],l=>{
    slots(k,l,{to:l/2-3.8,ground:l/2-20});
    // Entrance under a thin canopy, beside the tall stone pier.
    k.box(4.4,3,.12,l/2-15.5,0,.03,slit,5).box(5.6,.2,2.4,l/2-15.5,3.3,1.2,metal);
    for(const u of [-1.1,0,1.1]) k.box(.08,3,.18,l/2-15.5+u,0,.05,metal);
    sign(k,'embassy-seal',seal,l/2-10.6,1.85,.09,1.5,1.5);
    write(k,'EMBASSY OF THE','#3c4247','',l/2-6.6,2.62,.09,3.6,.42); write(k,'UNITED STATES OF AMERICA','#3c4247','',l/2-6.6,1.95,.09,5.8,.42);
  });
  faces(k,wing,y,[NORTH],l=>slots(k,l,{ground:false}));
  { // Stone pier rising above the roof, then a dark glazed strip.
    const pier=rect(52.5,55,14,17); raise(pier,18.4,pale);
    faces(k,south,y,[WEST],l=>{
      k.box(5.4,13.2,.2,-l/2+2.8,0,.02,slate,1); for(const q of [1,5,9]) for(const u of [-1.3,0,1.3]) k.box(1.05,2.9,.1,-l/2+2.8+u,q,.09,tinted,5);
      slots(k,l,{from:-l/2+6.4,ground:false});
    });
  }
  faces(k,south,y,[SOUTH],l=>slots(k,l,{ground:false}));
  faces(k,porch,y,[SOUTH,WEST,EAST],l=>{ k.box(l-1.6,2.6,.1,0,.6,.01,slit,5); every(-l/2+.8,l/2-.8,1.5,u=>k.box(.12,2.8,.2,u,.5,.03,metal)); });
  k.at(...at(23.2,1.2),SOUTH*RAD,y); for(const q of [1,4.7,8.4]) for(const u of [-.75,0,.75]) k.box(.62,2.9,.1,u,q,.02,tinted,5);
  faces(k,east,y,[SOUTH,EAST],(l,a)=>{ if(l<10) return; slots(k,l,{squares:true,ground:turn(a,EAST)<12?l/2-1:0}); });
  k.at(...at(2.4,51.2),EAST*RAD,y).box(4.2,3.6,.12,0,-.2,.03,metal);
  for(let i=0;i<9;i++) k.box(4.2,.05,.16,0,.2+i*.38,.03,0x8f9392);
  faces(k,north,y,[NORTH,WEST],l=>every(-l/2+1,l/2-1,2.6,u=>k.box(1.2,1.4,.1,u,2.2,.01,slit,5)));
  // Roof plant, dish and mast.
  for(const [w,n,s] of [[12,14,1.4],[12,24,1.7],[13,35,1.3],[33,30,1.2]]) k.at(...at(w,n),SOUTH*RAD,y+(w>30?13.4:15)).box(4*s,1.3,2.4*s,0,0,0,0xc3c5c2).cyl(.7,.7,.16,0,1.3,0,slate,12);
  k.at(...at(10,64),.6,y+12.4).cyl(.12,.16,1.2,0,0,0,metal,8).lathe([[0,0],[.8,.16],[1.4,.6]],0,1.3,0,0xe8e8e4,16);
  k.at(...at(46,4),0,y+17.8).cyl(.03,.05,5,0,0,0,metal,6);
}
function officeBlock(k,T) {
  const top=solid(k,T,annex,9.2,stone,{cap:pale}), y=top-9.2;
  const core=patch(-20.5,-8.5,16,53); k.at(...core[0],0,y).poly([core],11.8,y,slate,1,roof);
  const lid=patch(-24,-4.5,13,56.5); k.at(...lid[0],0,y).poly([lid],.45,y+11.8,metal,0,roof);
  const plant=patch(-18,-11,20,40); k.at(...plant[0],0,y).poly([plant],1.5,y+12.25,0xb4b6b2,2,roof);
  faces(k,annex,y,[14,-76,104,-166],(l,a)=>{
    if(l<9) return;
    every(-l/2+1,l/2-1,1.6,u=>{ k.box(.6,3.6,.08,u,4.6,.01,slit,5); for(const s of [-.36,.36]) k.box(.09,3.8,.16,u+s,4.5,.02,pale); });
    every(-l/2+1,l/2-1,2.7,u=>k.box(1,1.6,.1,u,1,.01,slit,5));
  });
  k.at(...by(-14.5,24),.5,y+13.75).cyl(.14,.2,.5,0,0,0,metal,8).lathe([[0,0],[1,.2],[1.7,.75]],0,.5,0,0xe8e8e4,18);
  // Slate stair hall between the two stone ends.
  k.at(...by(-14.5,53),14*RAD,y).box(7.6,9.4,.2,0,0,.02,slate,1);
  for(const q of [.3,4.4,8]) for(const u of [-1.6,1.6]) k.box(1.1,2.6,.1,u,q,.1,tinted,5);
}
// Coursed rough stone with a smooth cap, or railings between stone piers.
function run(k,T,points,railing) {
  for(let i=1;i<points.length;i++) {
    const [a,b]=[points[i-1],points[i]], L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(L/6), d=L/n, r=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n, x=a[0]+(b[0]-a[0])*t, z=a[1]+(b[1]-a[1])*t;
      const ends=[-.5,.5].map(s=>T.at(x+(b[0]-a[0])*s/n,z+(b[1]-a[1])*s/n)), g=Math.max(...ends), drop=g-Math.min(...ends)+.5;
      k.at(x,z,r,g);
      if(railing) {
        k.box(d,.7+drop,.45,0,-drop,0,rough,1).box(d,.12,.55,0,.7,0,pale).box(d,.09,.08,0,3,0,metal).box(d,.09,.08,0,1,0,metal);
        for(let u=-d/2+.2;u<d/2;u+=.3) k.box(.045,2.5,.045,u,.8,0,metal);
        k.box(.6,3.5+drop,.6,-d/2,-drop,0,pale,1).box(.75,.16,.75,-d/2,3.5,0,metal);
      } else {
        k.box(d,2.15+drop,.42,0,-drop,0,rough,1).box(d+.02,.75,.46,0,2.15,0,pale).box(d+.04,.12,.6,0,2.9,0,stone);
        for(const h of [.45,.95,1.45]) k.box(d,.05,.5,0,h,0,0xaea48f);
      }
    }
  }
}
function flag(c,w,h) {
  for(let i=0;i<13;i++) { c.fillStyle=i%2?'#f4f2ec':'#b22234'; c.fillRect(0,h*i/13,w,h/13+1); }
  c.fillStyle='#3c3b6e'; c.fillRect(0,0,w*.4,h*7/13); c.fillStyle='#ffffff';
  for(let j=0;j<9;j++) for(let i=0;i<(j%2?5:6);i++) { c.beginPath(); c.arc(w*(.034+i*.066+(j%2)*.033),h*(.054+j*.054),h*.017,0,PI*2); c.fill(); }
}
function seal(c,w,h) {
  const ring=(r,f)=>{ c.fillStyle=f; c.beginPath(); c.arc(w/2,h/2,w*r,0,PI*2); c.fill(); };
  ring(.49,'#3c4247'); ring(.44,'#d9d3c5'); ring(.36,'#3c4247');
  c.fillStyle='#d9d3c5'; c.fillRect(w*.42,h*.3,w*.16,h*.38); c.beginPath(); c.moveTo(w*.2,h*.34); c.lineTo(w*.5,h*.46); c.lineTo(w*.8,h*.34); c.lineTo(w*.5,h*.62); c.fill();
}
export function buildEmbassy(k,T) {
  chancery(k,T); officeBlock(k,T);
  { // Vehicle entrance lodge.
    const top=solid(k,T,lodge,4.6,stone,{cap:pale}); k.band(lodge,top-1.3,.2,.5,metal);
    faces(k,lodge,top-4.6,[60,-60,-120,20],l=>{ if(l>7) every(-l/2+1,l/2-1,2.4,u=>k.box(1.2,1.5,.1,u,1.1,.02,slit,5)); });
  }
  { // Visitor building on the avenue, with the guard booth before it.
    const top=solid(k,T,visitors,4.4,stone,{cap:pale}), y=top-4.4;
    k.at(-3615,-6402.3,0,y).box(7,.4,2.2,-2.4,3.1,1.1,0xb7afa0,1).box(1.1,2.3,.1,-4.4,0,.02,slit,5);
    for(const u of [-2.6,-1.2,.2,2.4,4]) k.box(.75,1.7,.1,u,.75,.02,slit,5);
    k.at(-3605.6,-6400.5,0,Math.max(...booth.map(p=>T.at(...p)))+.05).box(3.6,1.4,2.6,0,-.5,0,0xa9563f).box(3.4,1.45,2.4,0,.9,0,0x9fb4b8,5).box(4.2,.22,3.2,0,2.35,0,0xe9e9e4);
    for(const u of [-1.72,-.6,.6,1.72]) for(const v of [-1.22,1.22]) k.box(.12,1.45,.12,u,.9,v,0xf0f0ec);
  }
  for(const p of embassyFence) run(k,T,p,true);
  for(const p of embassyRuns) run(k,T,p);
  const [x,z]=[-3694,-6446.5];
  k.at(x,z,.35).cyl(1.1,1.2,.35,0,-.1,0,pale,16,1).cyl(.07,.14,15,0,.2,0,0xd8dad8,12).lathe([[0,0],[.16,.14],[0,.3]],0,15.2,0,0xd9a62e,10);
  sign(k,'flag-us',flag,1.95,12.9,.01,3.6,1.95); k.sub(0,0,0,PI,q=>sign(q,'flag-us-back',(c,w,h)=>{ c.translate(w,0); c.scale(-1,1); flag(c,w,h); },-1.95,12.9,.01,3.6,1.95));
}
