import {buildGrocers,goodwillPlaces,agrohubPlaces} from './grocers.js';
import {shells,storeRings} from './data/grocers.js';
// McDonald's, KFC, Wendy's and the shopping centres of the city.
// Shaped from aerial views and street panoramas; heights and roof plant are approximate.
import * as THREE from 'three';
import {outlines, rows, fronts} from './data/venues.js';
import {marketWall} from './market-grid.js';

const PI=Math.PI, RAD=PI/180, glass=0x35505f, dark=0x22292e, steel=0x4b555b, white=0xecebe5, stone=0xcfc7b7;
const shops=[0xa8362f,0x34618c,0xc29238,0x3f7557,0x5f4e78,0xc9c6bc,0x2b3238,0xae5f36];
export const offset=(x,z,a,u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v];
const pick=(x,z,n)=>Math.floor(Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1*n);
const middle=ring=>[0,1].map(i=>ring.reduce((s,p)=>s+p[i]/ring.length,0));
// Difference between two directions, in degrees.
const turn=(a,deg)=>Math.abs(((a/RAD-deg+540)%360+360)%360-180);
function inside(ring,x,z) {
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b]=ring[i], [c,d]=ring[j];
    if((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b)) hit=!hit;
  }
  return hit;
}
const outside=ring=>(x,z)=>!inside(ring,x,z);

// ---- Lettering: collected while the buildings are made, then drawn on one atlas ----
const signs=[], art=new Map();
// Places a sign in the frame of the kit, u along the wall, v away from it.
export function sign(k,key,draw,u,y,v,w,h) {
  if(k.unsigned) return k;
  if(!art.has(key)) art.set(key,{draw,ratio:w/h});
  const p=(s,t)=>new THREE.Vector3(u+(s-.5)*w,y+t*h,v).applyMatrix4(k.m).toArray();
  signs.push([key,[p(0,0),p(1,0),p(1,1),p(0,1)]]);
  return k;
}
const sans="'Helvetica Neue',Arial,sans-serif";
export function word(text,colour,ground,font=sans,style='bold') {
  return (c,w,h)=>{
    if(ground) { c.fillStyle=ground; c.fillRect(0,0,w,h); }
    c.fillStyle=colour; c.textAlign='center'; c.textBaseline='middle';
    const lines=text.split('\n'), n=lines.length;
    lines.forEach((line,i)=>{
      let size=h*(ground?.62:.86)/n;
      c.font=`${style} ${size}px ${font}`;
      size*=Math.min(1,w*(ground?.92:.98)/c.measureText(line).width);
      c.font=`${style} ${size}px ${font}`;
      c.fillText(line,w/2,h*(i+.5)/n+size*.04);
    });
  };
}
export const write=(k,text,colour,ground,u,y,v,w,h,font,style)=>sign(k,[text,colour,ground,font,Math.round(w/h*4)].join('|'),word(text,colour,ground,font,style),u,y,v,w,h);
function arches(c,w,h) {
  c.strokeStyle='#ffbc0d'; c.lineWidth=w*.115; c.lineCap='butt';
  for(const e of [-1,1]) { c.beginPath(); c.ellipse(w/2+e*w*.2,h*.97,w*.2,h*.86,0,PI,2*PI); c.stroke(); }
}
function bucketFace(c,w,h) { // Simple red badge with white stripes.
  c.fillStyle='#ffffff'; c.fillRect(0,0,w,h); c.fillStyle='#c8102e';
  for(let i=0;i<3;i++) c.fillRect(w*(.06+i*.34),0,w*.2,h);
  c.fillStyle='#ffffff'; c.beginPath(); c.ellipse(w/2,h*.5,w*.42,h*.3,0,0,2*PI); c.fill();
  c.fillStyle='#1c1c1c'; c.font=`italic 900 ${h*.36}px ${sans}`; c.textAlign='center'; c.textBaseline='middle'; c.fillText('KFC',w/2,h*.52);
}
function girl(c,w,h) { // Round badge: red plaits, blue bows.
  const s=Math.min(w,h), x=w/2, y=h/2, dot=(X,Y,r,f,q=1)=>{ c.fillStyle=f; c.beginPath(); c.ellipse(x+X*s,y+Y*s,r*s,r*s*q,0,0,2*PI); c.fill(); };
  dot(0,0,.49,'#ffffff'); dot(0,0,.45,'#bfe0ea');
  for(const e of [-1,1]) { dot(e*.29,.06,.12,'#d9402a',.8); dot(e*.36,.13,.07,'#d9402a'); dot(e*.24,.1,.05,'#2f6fae'); }
  dot(0,-.08,.25,'#d9402a'); dot(0,.03,.19,'#f7d9c0',1.05); dot(0,-.15,.2,'#d9402a',.5);
  for(const e of [-1,1]) dot(e*.075,.01,.022,'#2b2320'); dot(0,.34,.17,'#ffffff',.6);
  c.strokeStyle='#a5281a'; c.lineWidth=s*.018; c.beginPath(); c.arc(x,y+s*.06,s*.08,.3,PI-.3); c.stroke();
}
const script="'Snell Roundhand','Segoe Script','Brush Script MT',cursive";
const wendys=(k,u,y,v,w,colour='#ffffff',ground='')=>write(k,'Wendy’s',colour,ground,u,y,v,w,w*.36,script,'italic bold');
const badge=(k,name,u,y,v,w)=>sign(k,name,{M:arches,girl,kfc:bucketFace}[name],u,y,v,w,name==='M'?w*.86:w);

export function venueBoards() {
  const size=2048, canvas=document.createElement('canvas'), pos=[], uv=[], slots=new Map();
  canvas.width=size;
  const c=canvas.getContext('2d');
  let x=0, y=0;
  // Badges first: they need more detail than lettering. Street names come last and are the smallest.
  const row=key=>/^(market|pharmacy|shop)-pane-/.test(key)?144:['M','girl','kfc'].includes(key)?190:/^(bank|pharmacy|shop|fuel)-/.test(key)?96:key.startsWith('street-')?30:62;
  let H=0;
  for(const [key,{ratio}] of [...art].sort((p,q)=>row(q[0])-row(p[0]))) {
    const rowH=row(key), w=Math.round(Math.min(rowH===96?768:512,rowH*ratio)), h=Math.min(rowH,Math.round(w/ratio));
    if(x+w+2>size || rowH!==H) { x=0; y+=H+2; H=rowH; }
    slots.set(key,[x,y,w,h]); x+=w+2;
  }
  // Size the canvas after packing so new landmarks cannot clip the final rows.
  canvas.height=y+H;
  for(const [key,[x,y,w,h]] of slots) {
    const {draw}=art.get(key);
    c.save(); c.translate(x,y); c.beginPath(); c.rect(0,0,w,h); c.clip(); draw(c,w,h); c.restore();
  }
  for(const [key,q] of signs) {
    const [X,Y,w,h]=slots.get(key);
    for(const i of [0,1,2,0,2,3]) {
      pos.push(...q[i]);
      uv.push((X+.5+(i===1||i===2?w-1:0))/size,1-(Y+h-.5-(i>1?h-1:0))/canvas.height);
    }
  }
  // The drawing functions would keep the whole building kit alive.
  signs.length=0; art.clear();
  const g=new THREE.BufferGeometry(), map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,toneMapped:false,transparent:true,depthWrite:false}));
}

// ---- Shared parts ----
// Walls and roof of a block. Returns the height of the roof above sea level.
function block(k,T,ring,h,wall,roof,{m=0,tm=0,cap=wall,floor}={}) {
  const levels=ring.map(p=>T.at(...p)), y=floor??Math.max(...levels)+.25, base=Math.min(...levels)-.8;
  k.at(...ring[0],0,y).poly([ring],y+h-base,base,wall,m,roof,tm).band(ring,y+h-.12,.5,.12,cap);
  return y+h;
}
// Visits every wall, in lengths that follow the ground. The kit stands at the foot of the wall.
function walls(k,T,ring,top,min,fn,part=26) {
  k.edges(ring,(x,z,l,a,i)=>{
    if(l<min) return;
    const n=Math.ceil(l/part), w=l/n;
    for(let j=0;j<n;j++) {
      const [X,Z]=offset(x,z,a,(j+.5-n/2)*w,0), g=T.at(...offset(X,Z,a,0,1))+.28;
      k.at(X,Z,a,g); fn(w,top-g,a,i,X,Z,j,n);
    }
  });
}
export function bays(l,w,fn) { const n=Math.max(1,Math.round(l/w)), b=l/n; for(let i=0;i<n;i++) fn((i+.5-n/2)*b,b,i,n); }
// Glazed bay with a frame and a door in every third one.
export function pane(k,u,w,y,h,c=glass,frame=steel) {
  k.box(w,h,.08,u,y,.02,c,5).box(w,.09,.14,u,y+h-.05,.04,frame).box(w,.09,.14,u,y-.04,.04,frame).box(.08,h,.14,u-w/2,y,.04,frame);
}
// Row of ground-floor shops with coloured fascias.
function shopRow(k,l,x,z,frame=0xb9bcbb,quiet) {
  bays(l,4.8,(u,b,i)=>{
    const c=quiet??shops[pick(x+i*3,z,8)];
    k.box(b-.5,2.6,.08,u,.12,.03,glass,5).box(.95,2.15,.12,u+b*.24,.05,.05,dark,5).box(b-.3,.62,.16,u,2.85,.08,c).box(.3,3.5,.2,u-b/2,0,.05,frame);
  });
}
// Air handling units scattered over a roof, away from the edges.
function plant(k,ring,top,n,free,c=0xc7cac9,scale=1) {
  const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]), x0=Math.min(...xs), z0=Math.min(...zs), w=Math.max(...xs)-x0, d=Math.max(...zs)-z0, [cx,cz]=middle(ring);
  for(let i=0,done=0;i<n*6 && done<n;i++) {
    const x=x0+w*pick(x0+i*7.3,z0,997)/997, z=z0+d*pick(z0+i*3.1,x0+i,991)/991, far=1+7/Math.max(12,Math.hypot(x-cx,z-cz));
    if(!inside(ring,x,z) || !inside(ring,cx+(x-cx)*far,cz+(z-cz)*far) || free && !free(x,z)) continue;
    done++; const s=(1+pick(x,z,5)*.22)*scale;
    k.at(x,z,pick(cx,cz,8)*.2,top+.02).box(2.2*s,1.15*s,1.5*s,0,0,0,c).cyl(.5*s,.5*s,.12,-.45*s,1.15*s,0,steel,10);
    if(i%3===0) k.box(5+s*3,.5,.5,3.6+s*2,.25,0,0xaeb2b1,2);
  }
}
// Roof with four slopes, or with two gables when the ridge is as long as the hall.
function hipped(k,L,W,y,rise,c,m=2,ridge=Math.max(0,L-W)) {
  const e=[[-L/2,-W/2],[L/2,-W/2],[L/2,W/2],[-L/2,W/2]].map(([u,v])=>[u,y,v]), r=[[-ridge/2,y+rise,0],[ridge/2,y+rise,0]];
  k.quads([[e[1],e[0]],[r[1],r[0]]],c,m).quads([[e[3],e[2]],[r[0],r[1]]],c,m).quads([[e[0],e[3]],[r[0],r[0]]],c,m).quads([[e[2],e[1]],[r[1],r[1]]],c,m);
}
// Ribbed glass dome on an oval kerb.
function dome(k,x,z,a,rx,rz,y,h,c=0x7f9cab,kerb=0xdfe1de) {
  const at=(t,s)=>[Math.cos(t)*rx*Math.cos(s),y+1+Math.sin(s)*h,Math.sin(t)*rz*Math.cos(s)], n=28;
  k.at(x,z,a,0);
  const grid=Array.from({length:6},(_,j)=>Array.from({length:n+1},(_,i)=>at(i/n*2*PI,j/5*PI/2)));
  k.quads(grid,c,5);
  const wall=[-.1,1.05].map(q=>Array.from({length:n+1},(_,i)=>[Math.cos(i/n*2*PI)*(rx+.5),y+q,Math.sin(i/n*2*PI)*(rz+.5)]));
  k.quads(wall,kerb).quads([wall[1],grid[0]],kerb);
  for(let i=0;i<n;i+=2) for(let j=1;j<6;j++) k.beam(at(i/n*2*PI,(j-1)/5*PI/2),at(i/n*2*PI,j/5*PI/2),.13,kerb,4);
}
function lamp(k,T,x,z,h=8) {
  k.at(x,z,0,T.at(x,z)).cyl(.07,.12,h,0,0,0,0x2d3437,8).box(1.6,.08,.12,0,h-.05,0,0x2d3437);
  for(const u of [-.75,.75]) k.lathe([[0,0],[.2,.1],[.24,.32],[0,.5]],u,h-.35,0,0xf6efdc,8,9);
}
function parasol(k,T,x,z,c) {
  k.at(x,z,.4,T.at(x,z)+.28).cyl(.04,.05,2.6,0,-.2,0,steel,6).lathe([[1.7,0],[1.66,.12],[0,.75]],0,2.1,0,c,4).cyl(.42,.42,.05,0,.72,0,0xb58a5c,10);
  for(let i=0;i<4;i++) k.box(.42,.45,.42,Math.sin(i*PI/2)*.85,-.02,Math.cos(i*PI/2)*.85,0x7a4526);
}
export const battens=(k,u,w,y,h,c)=>{ const n=Math.round(w/.26); k.box(w,h,.06,u,y,.01,0x4a2f1f); for(let i=0;i<n;i++) k.box(.13,h,.14,u+(i+.5-n/2)*w/n,y,.06,c); };

// ---- McDonald's pavilions: dark slab roof, timber panels and white-framed arches ----
const timber=0x79563f, slab=0x303d36, char=0x3d4240;
function mcFrame(k,u,y,v,s) { k.box(s,s,.14,u,y,v,white).box(s*.8,s*.8,.16,u,y+s*.1,v+.01,0x2a2f2d); badge(k,'M',u,y+s*.2,v+.12,s*.6); }
function mcdonalds(k,T,name,{two,front,side,drive,pole,deck,arch}) {
  const ring=outlines[name], H=two?7.8:5.3, top=block(k,T,ring,H,char,0x5b5f61), [cx,cz]=middle(ring);
  k.at(...ring[0],0,top).band(ring,top-.3,.5,.62,slab);
  let best=0; // Letters go on the longest walls of the two main sides.
  k.edges(ring,(x,z,l,a)=>{ if(turn(a,front)<30) best=Math.max(best,l); });
  walls(k,T,ring,top,1.2,(l,h,a,i,x,z)=>{
    const main=turn(a,front)<30, other=turn(a,side)<30, lane=drive!==undefined && turn(a,drive)<30, open=(main||other)&&l>3.5;
    k.box(l,.75,.12,0,-.3,.02,0x858a87,4).box(l+.1,.16,open?1.15:.35,0,3.05,open?.5:.14,0x7a4526);
    const slats=Math.min(3.2,l*.24);
    if(open) {
      battens(k,-l/2+slats/2,slats,.45,2.6,timber);
      k.sub(slats/2,0,0,0,q=>bays(l-slats-.2,2.5,(u,b,j)=>{ if(j%4===3) q.box(b,2.6,.1,u,.45,.02,timber); else pane(q,u,b-.12,.35,2.65); }));
      if(main) k.box(1.9,2.6,.16,l*.2,.05,.08,dark,5).box(2.3,.14,1.5,l*.2,2.72,.8,white);
    } else {
      k.box(l-.1,2.55,.1,0,.45,.02,timber); for(const y of [1.3,2.15]) k.box(l-.1,.04,.12,0,y,.02,0x5a3520);
      if(lane&&l>8) for(const u of [-l*.18,l*.2]) k.box(1.7,2.5,.35,u,.45,.1,char).box(1.25,1.15,.4,u,1.2,.12,glass,5);
      else if(l>5) k.box(1.2,2.2,.16,l*.3,0,.04,dark);
    }
    if(two) {
      if(open) {
        k.sub(slats/2,0,0,0,q=>bays(l-slats-.2,2.5,(u,b)=>pane(q,u,b-.1,3.75,h-4.75)));
        battens(k,-l/2+slats/2,slats,3.35,h-3.75,timber);
      } else { k.box(l-.1,h-4.2,.1,0,3.4,.02,timber); if(l>7) bays(l,5,(u,b)=>pane(k,u,1.5,4.1,1.7)); }
    }
    if(open && l>best*.6) {
      const s=two?2.1:1.35, y=two?h-3.1:3.35;
      mcFrame(k,two?-l/2+slats/2:-l*.24,y,.16,s);
      const w=Math.min(l*.44,two?7:5.6);
      write(k,main?'McDonald’s':'მაკდონალდსი','#ffffff','',l*.14,two?3.3:3.6,two?1.12:.34,w,w*.17);
      if(two) k.box(w+.3,.1,.1,l*.14,3.22,1.05,steel);
    } else if(!open&&l>9) write(k,'McDonald’s','#ffffff','',0,two?h-2.2:3.5,.24,Math.min(l*.5,5.6),Math.min(l*.5,5.6)*.17);
    // Tables, planters and parasols along the terrace.
    if(deck!==undefined && turn(a,deck)<30 && l>7) {
      bays(l*.8,4.6,(u,b,j)=>{ const p=offset(x,z,a,u,2.7); parasol(k,T,...p,j%2?0x2f6b4c:0x2a5f45); });
      k.at(x,z,a,T.at(...offset(x,z,a,0,4.6))+.27); bays(l*.86,2.9,u=>k.box(2,.62,.5,u,-.15,4.6,0x7a4526).box(1.8,.35,.4,u,.45,4.6,0x55702f));
    }
  },99);
  plant(k,ring,top,two?5:6,0,0xa9adad,.75);
  if(arch) { // Golden arches on the roof.
    const p=offset(cx,cz,front*RAD,0,0); k.at(...p,front*RAD,top);
    for(const e of [-1,1]) for(let i=0;i<14;i++) { const q=t=>[e*1.1+Math.cos(t)*1.1,Math.sin(t)*4.2,0]; k.beam(q(i*PI/14),q((i+1)*PI/14),.2,0xffbc0d,6); }
  }
  if(pole) {
    const [x,z]=pole; k.at(x,z,front*RAD,T.at(x,z)).box(.34,9.4,.34,0,-.3,0,0x6b3c22);
    for(const [y,s] of [[8.2,2.1],[6.2,1.8]]) { k.box(s,s*.94,s,0,y,0,y>7?0x2c3a33:0x8a4f2c); for(let i=0;i<4;i++) k.sub(0,0,0,i*PI/2,q=>y>7?badge(q,'M',0,y+.25,s/2+.03,s*.78):write(q,'McDrive','#ffffff','',0,y+.55,s/2+.03,s*.86,.42)); }
  }
}
const pavilions={
  m26:{two:1,front:-104,side:-14,drive:166,deck:-104},
  mIsani:{front:-103,side:-13,drive:167,deck:-13},
  mTsereteli:{two:1,front:28,side:118,drive:-152,pole:[-2683.5,233.5]},
  mBalanchine:{front:90,side:0,drive:-90,pole:[-3603,-6368]},
  mAirport:{front:8,side:-82,drive:172,pole:[8737,4599]},
  mRustavi:{front:-75,side:15,drive:105,pole:[2982,6752]},
  mGotua:{two:1,front:117,side:-153,drive:27,arch:1},
  mDidube:{two:1,front:180,side:90,drive:0,deck:180,pole:[-2966,-2211]},
  mDighomi:{front:-90,side:0,drive:180,pole:[-4231,-4959]},
  mDadiani:{two:1,front:105,side:15,deck:105},
  mKakheti:{front:172,side:-98,drive:-8,pole:[6606,4722]}
};
// Marjanishvili: stone wing, and a round corner under a broad green canopy.
function marjanishvili(k,T) {
  const ring=outlines.mMarjanishvili, top=block(k,T,ring,8.2,0xd9cba9,0x5d6462,{m:1});
  walls(k,T,ring,top,3,(l,h,a,i,x,z)=>{
    if(turn(a,29)<15 && l>9) {
      for(const u of [-l*.27,l*.27]) k.box(l*.36,h-2.2,.1,u,.3,.02,glass,5).box(l*.36,.7,.16,u,3.3,.04,0x7a4526);
      write(k,'McDonald’s','#4a4d49','',0,h-1.35,.12,l*.55,l*.09);
    }
  });
  const c=[-1911.4,2261.6], R=8.6, y=T.at(...c)+.28;
  k.at(...c,0,y);
  const arc=(r,h,a0=-.25,a1=2.05,n=16)=>Array.from({length:n+1},(_,i)=>{ const a=a0+(a1-a0)*i/n; return [Math.sin(a)*r,h,Math.cos(a)*r]; });
  k.quads([arc(R-1.6,-.6),arc(R-1.6,7.4)],glass,5);
  for(const [r,h,t,col] of [[R+.5,3.5,.35,0x3a4842],[R+1.3,7.3,.75,0x2f4a3c]]) k.quads([arc(R-2,h),arc(r,h)],col).quads([arc(r,h),arc(r,h+t)],col).quads([arc(r,h+t),arc(.1,h+t)],col);
  k.quads([arc(R+.4,3.9),arc(R+.4,4.95)],0x9fb8bd,5);
  for(let i=0;i<=8;i++) { const p=arc(R-1.45,0,-.2,2,8)[i]; k.box(.55,7.2,.18,0,0,0,timber).sub(...p,Math.atan2(p[0],p[2]),q=>q.box(.7,3.3,.2,0,0,0,timber).box(.12,7.2,.2,.9,0,0,steel)); }
  k.sub(0,0,0,.9,q=>{
    for(const e of [-1,1]) for(let i=0;i<14;i++) { const p=t=>[e*.95+Math.cos(t)*.95,8+Math.sin(t)*2.6,R-.8]; q.beam(p(i*PI/14),p((i+1)*PI/14),.17,0xffbc0d,6); }
    q.cyl(5.2,5.6,1.5,0,8,1.5,0x35584a,28);
  });
}
// Rustaveli: shop windows round the foot of the stone tower.
function rustaveli(k,T) {
  const ring=outlines.mRustaveli, y=T.at(-2499,2938)+.28;
  k.edges(ring,(x,z,l,a,i)=>{
    if(turn(a,130)>62 || l<1) return;
    k.at(x,z,a,y).box(l+.1,1.5,.12,0,-1.45,.06,0x55585a,1).box(l+.1,3.1,.12,0,.05,.06,glass,5).box(.16,3.2,.24,-l/2,0,.1,timber).box(l+.3,.75,.3,0,3.15,.12,0x2f4a3c);
    if(turn(a,130)<8) badge(k,'M',0,3.2,.3,.8);
    if(l>3.4) { write(k,'McDonald’s','#ffffff','',l*.1,3.28,.3,Math.min(4,l*.62),Math.min(4,l*.62)*.15); }
  });
}

// ---- Wendy's ----
const red=0xc62330;
function fin(k,u,v,w,h,c=red) { k.box(w,h,1.1,u,-.3,v,c).box(w+.12,.18,1.22,u,h-.35,v,0x8e1822); sign(k,'girl',girl,u,h-w*1.25,v+.58,w*.86,w*.86); }
function wendysHouse(k,T,name,{front,side,drive,h:H=5.1,wall,accent,towers=[.36],deck}) {
  const ring=outlines[name], top=block(k,T,ring,H,wall,0x6a6d6e,{cap:0x35393b});
  walls(k,T,ring,top,2,(l,h,a,i,x,z)=>{
    const main=turn(a,front)<32, other=turn(a,side)<32, lane=turn(a,drive)<32, c=main?accent:wall;
    for(let y=0;y<h-1;y+=.62) k.box(l,.05,.05,0,y+.5,.02,c===accent?0x9b6420:0x33383a);
    if(main||other) {
      k.box(l-.1,h-.7,.06,0,0,0,c);
      const n=l*.56; k.sub(-l*.18,0,0,0,q=>bays(n,2.4,(u,b,j)=>pane(q,u,b-.1,.3,2.7)));
      for(const u of [-l*.46,l*.12]) k.box(l*.05+.4,3.3,.2,u,0,.03,red);
      k.box(n+.5,.12,1.1,-l*.18,3.15,.55,0x2e3335).quads([[[-l*.18-n/2,3.1,.1],[-l*.18+n/2,3.1,.1]],[[-l*.18-n/2,2.6,1.25],[-l*.18+n/2,2.6,1.25]]],red);
      if(l>6) wendys(k,-l*.2,h-1.75,.14,Math.min(4.6,l*.4));
      if(main) for(const t of towers) fin(k,l*t,.35,Math.min(2.6,l*.22),h+1.7);
      if(other&&l>9) for(const u of [l*.26,l*.4]) k.box(l*.11,1.7,.1,u,1,.05,red);
    } else if(lane) {
      k.box(2.6,3.4,.24,-l*.22,0,.03,red).box(1.3,1.2,.3,-l*.22,1.1,.06,glass,5).box(3,.12,1.3,-l*.22,3.2,.6,0x2e3335);
      for(const u of [l*.12,l*.26]) k.box(1.1,2,.12,u,.6,.05,0x2b3033).box(.9,1.5,.14,u,.85,.06,0xf2e9d6,9);
      if(l>10) write(k,'ვენდის','#ffffff','',l*.05,h-1.35,.1,3.8,.85);
    } else if(l>5) k.box(1.2,2.2,.12,l*.3,0,.03,dark);
    if(deck!==undefined&&turn(a,deck)<32) bays(l*.7,4.6,(u,b)=>parasol(k,T,...offset(x,z,a,u,2.7),0xb02a30));
  },99);
  plant(k,ring,top,5);
}
// Balanchine Street: long charcoal hall with a red entrance bay, and Subway in the western end.
function wendysBalanchine(k,T) {
  const ring=outlines.wBalanchine, H=5, coal=0x353a40, top=block(k,T,ring,H,coal,0x6a6d6e,{cap:0x26292c});
  const window=(u,y=1.05,w=1.8)=>k.box(w,1.7,.16,u,y,.06,glass,5).box(w+.8,.14,1,u,y+2.1,.5,0xc9cbc9);
  walls(k,T,ring,top,3,(l,h,a)=>{
    if(turn(a,-90)<20) {
      k.box(l-.6,1.05,.2,0,3.35,.05,0x1d5b3c).box(l-.6,.1,.26,0,3.3,.05,0xf2b632);
      write(k,'SUBWAY','#f7c131','',0,3.42,.2,4.4,.9); bays(l-1,1.9,(u,b)=>pane(k,u,b-.1,.2,2.9)); return;
    }
    if(l<20) { k.box(1.2,2.2,.12,l*.2,0,.03,dark); return; }
    const north=turn(a,180)<20, s=north?1:-1;
    // Raised drive-through bay, red entrance bay with a fin above, then the dining room glass.
    k.box(3.2,h+.55,.5,-s*l*.17,-.2,.05,coal); k.sub(0,0,.28,0,()=>window(-s*l*.17));
    k.box(4.2,h+.2,.7,s*l*.07,-.2,.05,red); k.sub(0,0,.38,0,()=>window(s*l*.07,1.05,2.8)); badge(k,'girl',s*l*.07,3.42,.45,1.45);
    k.box(.9,2.7,.34,s*l*.07-1.3,h,.1,red); badge(k,'girl',s*l*.07-1.3,h+1.75,.29,.8);
    k.sub(s*l*.27,0,0,0,q=>bays(l*.24,1.8,(u,b)=>pane(q,u,b-.1,.3,2.7)));
    write(k,'MADE FRESH','#c3c6c6','',-s*l*.36,2.3,.05,4.2,.75);
    if(north) write(k,'ვენდის','#ffffff','',l*.43,3.5,.05,3.4,.85); else wendys(k,-l*.42,2.9,.05,4.4);
  },99);
  // Pylon signs at the two road entrances.
  for(const [x,z,a] of [[-3523,-6325.2,.06],[-3545.5,-6353,PI+.1]]) {
    const y=T.at(x,z)+.1; k.at(x,z,a,y);
    for(const u of [-.4,.4]) k.box(.16,7.5,.16,u,-.3,0,0x35393c); for(let i=0;i<7;i++) k.box(.8,.08,.1,0,.8+i*.95,0,0x35393c);
    k.box(4,3,.4,0,7,0,red);
    for(const r of [0,PI]) k.sub(0,0,0,r,q=>{ wendys(q,0,8.2,.22,3.6); badge(q,'girl',0,9.55,.22,1.5); write(q,'24/7 DRIVE THRU','#ffffff','',0,7.35,.22,3.4,.5); });
  }
  plant(k,ring,top,5);
}
function wendysAll(k,T) {
  wendysHouse(k,T,'wAghmashenebeli',{front:-90,side:0,drive:180,wall:0x8a8177,accent:0x9a9086,towers:[.32,-.44]});
  wendysHouse(k,T,'wBeliashvili',{front:7,side:97,drive:-83,h:4.4,wall:0xb0722c,accent:0xb0722c,towers:[.3]});
  wendysHouse(k,T,'wVarketili',{front:91,side:180,drive:-91,h:5.4,wall:0x5a5f63,accent:0x5a5f63,towers:[-.08]});
  wendysHouse(k,T,'wAliyev',{front:-65,side:-155,drive:115,h:6,wall:0x43484b,accent:0x8a5a35,towers:[.38]});
  wendysBalanchine(k,T);
  wendysHouse(k,T,'wKhudadov',{front:-147,side:-57,drive:33,wall:0x595f63,accent:0xc98429,deck:-57});
  // Orange slats along the lane at Varketili, and Subway in the northern end.
  walls(k,T,outlines.wVarketili,Math.max(...outlines.wVarketili.map(p=>T.at(...p)))+5.65,20,(l,h,a)=>{
    if(turn(a,-91)>20) return;
    k.box(l-.2,h-1.1,.14,0,.5,.03,0xd18d2f); for(let y=.8;y<h-.8;y+=.34) k.box(l-.2,.05,.18,0,y,.03,0xa96b1c);
    k.box(7,2.7,.2,l*.32,.1,.04,dark,5); for(const u of [l*.21,l*.43]) k.box(1.3,2.9,.26,u,0,.05,red);
    wendys(k,l*.32,h-1.9,.16,4.6); for(const u of [-l*.05,l*.03]) k.box(1.1,2,.3,u,.4,.3,0x2b3033);
  },99);
  const v=outlines.wVarketili, y=Math.max(...v.map(p=>T.at(...p)))+5.7;
  k.at(4189.5,5010,PI/2,y); write(k,'SUBWAY','#f2b632','',0,.3,6,5.2,1.1); k.box(5.2,.1,.1,0,.2,5.95,steel);
  k.at(4188,5010,-PI/2,y); write(k,'SUBWAY','#2f8a4a','',0,.3,6,5.2,1.1); k.box(5.2,.1,.1,0,.2,5.95,steel);
  // Embankment: two glazed storeys behind bronze mesh, with a white portal.
  {
    const ring=outlines.wEmbankment, top=block(k,T,ring,7.8,0x6b5440,0x77797a);
    walls(k,T,ring,top,3,(l,h,a)=>{
      const main=turn(a,133)<40;
      k.box(l-.1,3,.08,0,.1,.02,glass,5).box(l-.2,h-4.2,.08,0,3.7,.02,glass,5);
      bays(l,1.55,(u,b,j)=>{ k.box(.09,h-.3,.09,u-b/2,0,.45,0x8b6a4a); if((j*7+Math.round(l))%5) k.box(b-.08,h-3.5,.05,u,3.4,.42,0x94724f,8); if(!main||j%4===0) k.box(b-.08,2.4,.05,u,.9,.42,0x94724f,8); });
      if(main&&l>12) {
        k.box(8,.5,1.1,-l*.18,4.1,.55,white); for(const u of [-l*.18-3.9,-l*.18+3.9]) k.box(.5,4.5,1.1,u,-.2,.55,white);
        write(k,'QUALITY BURGERS SINCE 1969','#5b5f61','',-l*.18,4.15,1.12,7,.4);
        k.box(3,3,.2,l*.3,h-3.6,.5,red); badge(k,'girl',l*.3,h-3.35,.62,2.5); wendys(k,-l*.18,h-2.4,.52,5,'#ffffff');
      } else if(l>12) { k.box(3.4,3.2,.3,0,0,.45,red); write(k,'ვენდის','#ffffff','',0,3.5,.52,3.6,.8); }
    },99);
    plant(k,ring,top,5);
  }
  // Kostava: raised dining rooms in cream and wood over the drive-through.
  {
    const ring=outlines.wKostava, top=block(k,T,ring,9.4,0xddd7c9,0x77797a);
    walls(k,T,ring,top,3,(l,h,a,i,x,z)=>{
      k.box(l+.05,3.4,.1,0,0,.02,0xcda877).box(l+.1,.25,.5,0,3.5,.2,0xb98f5f);
      if(turn(a,-75)<20&&l>9) for(let f=0;f<2;f++) for(let s=0;s<9;s++) k.box(1.4,.12,.42,(f?1:-1)*(-3.6+s*.8),f*3.4+s*.38,1.3+f*1.6,0x2c343c); // Steel stair.
      bays(l,3.6,(u,b,j)=>{ if(j%3!==1) pane(k,u,b-.7,4.6,1.9); else k.box(b-.1,h-4.4,.08,u,3.9,.02,0xc7a06f); });
      if(l>9) { k.box(4.4,3.3,.2,-l*.2,0,.04,red).box(1.5,1.2,.26,-l*.2,1,.06,glass,5); wendys(k,l*.12,h-1.9,.12,4.4,'#c62330'); badge(k,'girl',l*.38,h-2.2,.12,1.9); }
    },99);
    plant(k,ring,top,7);
  }
}

// ---- Restaurants on the ground floor of other buildings ----
function storefront(k,T,[style,x,z,a,w,h]) {
  const y=T.at(...offset(x,z,a,0,1))+.28, mc=style.startsWith('mcd'), kfc=style.startsWith('kfc');
  k.at(x,z,a,y);
  // Balconies hang over these two, so the shop front stands forward of the wall.
  if(style==='mcdStone'||x>4800&&x<4900) k.box(w+.3,h+.15,1.7,0,-.4,.82,style==='mcdStone'?0xb9ad96:0x3a3f42).at(...offset(x,z,a,0,1.68),a,y);
  if(style==='mcdAnnex') k.box(w+.4,h+.4,2.3,0,-.5,1.1,0x9aa0a2).at(...offset(x,z,a,0,2.28),a,y); // Glazed annex in front of the flats.
  if(style==='kfcDark'&&h>5) { // Two dark glazed storeys with letters between them.
    bays(w,2.5,(u,b,i)=>{ for(const [q,t] of [[.1,2.9],[3.9,h-4.1]]) pane(k,u,b-.1,q,t,0x26323a,0x171b1e); });
    k.box(w,.9,.16,0,3,.06,0x191d20).box(1.9,2.5,.2,-w*.36,.05,.08,dark,5);
    sign(k,'kfc',bucketFace,-w*.42,2.95,.22,1.1,1.1); write(k,'KFC  ქეი ეფ სი','#e8202f','',w*.06,3,.22,w*.74,1,sans,'italic 900');
    return;
  }
  const g=h-1.05, face=style==='mcdStone'?0x7a4a30:mc?0x333a37:style==='kfcRed'||style==='kfcPortal'?red:kfc?0x1f2326:style==='wendysStone'?0x3a3d3f:0x8f8a80;
  if(style==='kfcRed') k.box(w+.8,h+.6,.5,0,-.4,-.23,0xd0202c); // Red box.
  k.box(w,1.4,.12,0,-1.3,.02,0x55585a,1);
  bays(w,2.4,(u,b,i)=>pane(k,u,b-.1,.15,g-.15,glass,style==='mcdAnnex'?0x8c9194:0x23282b));
  k.box(1.9,2.4,.2,w*.18,.05,.06,dark,5).box(w+.2,1.02,.34,0,g,.12,face).box(w+.3,.1,.5,0,g+1,.16,0x24282a);
  for(const e of [-1,1]) k.box(style==='mcdStone'?1.1:.3,h,.3,e*w/2,-.3,.1,style==='mcdStone'?0xcdbfa6:style==='kfcBlack'?0x7d5746:face);
  if(style==='mcdStone') { for(let i=0;i<5;i++) k.box(w,.08,.4,0,g+.1+i*.2,.14,0x5d3622); write(k,'მაკდონალდსი','#ffffff','',0,g+.16,.4,w*.5,w*.08); }
  else if(style==='mcdAnnex') {
    k.box(w+.8,.75,.7,0,h,.2,0xd5d7d6); for(let i=0;i<=3;i++) k.box(.6,h,.5,(i/3-.5)*w,-.3,.18,0x9aa0a2);
    write(k,'მაკდონალდსი','#ffffff','',-w/3,g+.2,.32,w*.24,w*.24*.16); badge(k,'M',0,g+.06,.32,1.05); write(k,'McDonald’s','#ffffff','',w/3,g+.2,.32,w*.24,w*.24*.17);
    for(let i=0;i<4;i++) parasol(k,T,...offset(x,z,a,(i-1.5)*w/4,3),0xb9b3a4); 
  }
  else if(mc) { badge(k,'M',-w*.34,g+.1,.32,.92); write(k,'მაკდონალდსი','#ffffff','',-w*.06,g+.22,.32,w*.34,w*.34*.16); write(k,'McDonald’s','#ffffff','',w*.3,g+.22,.32,w*.3,w*.3*.17); }
  else if(kfc) {
    const c=face===red?'#ffffff':style==='kfcBlack'?'#ffffff':'#e8202f';
    sign(k,'kfc',bucketFace,-w*.4,g+.06,.32,.92,.92); write(k,'ქეი ეფ სი  KFC',c,'',w*.05,g+.16,.32,w*.62,.74,sans,'italic 900');
    if(style==='kfcDark') k.box(w,h*.9,.1,0,h+.2,0,0x2a3238,5);
  } else {
    k.quads([[[-2.2,g,.3],[2.2,g,.3]],[[-2.2,g-.55,1.6],[2.2,g-.55,1.6]]],red);
    sign(k,'girl',girl,0,g+1.15,.34,1.5,1.5); wendys(k,w*.27,g+1.25,.34,3.4,'#c62330'); write(k,'ვენდის','#c62330','',-w*.27,g+1.35,.34,3,.9);
    write(k,'QUALITY IS OUR RECIPE','#ffffff','',0,g+.3,.32,w*.6,.4);
  }
}

// ---- Shopping centres ----
const facadeText=(k,text,colour,u,y,v,w,ratio=.16)=>write(k,text,colour,'',u,y,v,w,w*ratio);
function tbilisiMall(k,T) {
  const ring=outlines.tbilisiMall, top=block(k,T,ring,21,0x9da1a0,0xdfe0dc,{cap:0xe9eae7});
  const tints=[0xe9ebe6,0x8fb79f,0x2aa3a6,0xc9465a,0x6fae8f,0xd9b95c,0xa7c4b0,0x238a7d,0xe9ebe6,0x8b6f5a,0xb8c3b4,0x4aa8b5];
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j,n)=>{
    if(turn(a,-85)>75 && turn(a,-20)>48) { // Rear: plain metal cladding over a strip of windows.
      bays(l,3.2,(u,b,q)=>k.box(b-.05,h-5,.08,u,4.6,.02,q%3?0xa9adac:0x989d9c,2).box(b,.9,.08,u,3.1,.02,glass,5));
      return;
    }
    k.box(l,4.6,.16,0,-.4,.04,0x3c3436,4);
    // Patchwork of framed panels of unequal size.
    let u=-l/2, q=0;
    while(u<l/2-.4) {
      const w=Math.min(l/2-u,4+pick(x+q,z,5)*1.3), H=h-4.9; let y=4.5, r=0;
      while(y<h-.8) {
        const d=Math.min(h-.4-y,H*(.24+.12*pick(x+q*3,z+r,4)));
        k.box(w,d,.1,u+w/2,y,.05,white).box(w-.36,d-.36,.12,u+w/2,y+.18,.08,tints[pick(x+q*5.1,z+r*3.7,12)]);
        y+=d; r++;
      }
      u+=w; q++;
    }
    if(Math.hypot(x+3981,z+9595)<11) { // Tall glass entrance.
      k.box(9,h+1.5,1.4,0,-.3,.6,0x2c4f6d,5); for(let s=0;s<8;s++) k.box(9.1,.12,1.5,0,2+s*2.6,.62,0x9fb3c0); for(let s=0;s<=6;s++) k.box(.1,h+1.4,1.5,(s/6-.5)*9,0,.64,0x9fb3c0);
      k.box(11,.35,4,0,3.7,2.4,0x3c4246).box(4.4,2.7,.2,0,.05,1.35,dark,5);
    }
    if(Math.hypot(x+3995,z+9672)<16) facadeText(k,'TBILISI MALL','#3a3437',0,.7,.3,Math.min(l*.85,20),.13);
    if(Math.hypot(x+3991,z+9540)<14) facadeText(k,'თბილისი მოლი','#ffffff',0,1.2,.3,Math.min(l*.8,16),.13);
  },30);
  dome(k,-3938,-9595,-.2,24,27,top,8); dome(k,-3956,-9716,-.35,22,13,top,5); dome(k,-3917,-9495,-.2,22,14,top,5);
  // Glazed street between the domes.
  for(const [x0,z0,x1,z1] of [[-3951,-9701,-3951,-9662],[-3951,-9662,-3944,-9624],[-3930,-9568,-3923,-9510]]) {
    const L=Math.hypot(x1-x0,z1-z0); k.at((x0+x1)/2,(z0+z1)/2,Math.atan2(-(z1-z0),x1-x0),top); hipped(k,L,7,.9,1.7,0x8ea9b5,5,L); k.box(L,.9,7.6,0,0,0,0xd5d8d5);
  }
  const free=(x,z)=>Math.hypot(x+3938,z+9595)>31 && Math.hypot((x+3956),(z+9716)*1.5)>27 && Math.hypot((x+3917),(z+9495)*1.5)>27 && Math.abs(x+3946+(z+9640)*-.12)>8;
  plant(k,ring,top,70,free,0xd9dbd8);
}
function cityMall(k,T) {
  const ring=outlines.cityMall, top=block(k,T,ring,18,0xb4ab9b,0xcbbfa6,{cap:0xd6cebd});
  walls(k,T,ring,top,4,(l,h,a,i,x,z)=>{
    if(turn(a,187)<16) { // Tall glass fins that fold inwards above the pavement.
      k.box(l,h,.1,0,-.3,.02,0x1c272d,5);
      bays(l,4.1,(u,b,j)=>{
        const w=b*.8, s=(j%2?.35:-.25);
        k.box(w,h-4.2,.5,u,4.4,.7,0x86aab2,5).quads([[[u-w/2,4.4,.95],[u+w/2,4.4,.95]],[[u-w/2+s,.3,.15],[u+w/2+s,.3,.15]]],0x6f979f,5);
        for(let y=6.6;y<h;y+=2.3) k.box(w,.06,.54,u,y,.7,0xc5d6d8);
      });
      if(Math.abs(x+6858)<14) { k.box(12,3.4,.5,0,.05,.9,dark,5).box(14,.35,3.4,0,3.5,2.2,0xd8dcdb); facadeText(k,'სითი მოლი  CITY MALL','#ffffff',0,h-4,1.02,23,.12); }
      return;
    }
    if(turn(a,97)<14 && z<650) { // Folded glass on the corner of the avenue.
      k.box(l,h-1,.12,0,0,.02,0x4d7077,5); bays(l,2.6,(u,b)=>k.box(.12,h-1,.3,u-b/2,0,.1,0xc5d6d8)); return;
    }
    shopRow(k,l,x,z,0xc7bfb0);
    bays(l,5.2,(u,b,j)=>{ k.box(b-.1,h-4.6,.07,u,4,.02,j%4?0xc3baa9:0xaaa193); if(j%3===1) pane(k,u,b*.55,5.4,2.2); if(j%4===2) pane(k,u,b*.6,10,3.4); });
    if(turn(a,7)<12 && Math.abs(x+6895)<14) facadeText(k,'CITY MALL','#c5202c',0,h-4.6,.2,14,.16);
    if(turn(a,7)<12 && Math.abs(x+6920)<14) facadeText(k,'გუდვილი GOODWILL','#e0a020',0,h-4.4,.2,13,.12);
  });
  // Faceted roof light over the central court, and the white hall behind it.
  const sky=[[-6877,607],[-6849,604.5],[-6862,651],[-6864,693],[-6887,673],[-6881,634]], mid=[-6871,646];
  k.at(0,0,0,0).poly([sky],1.4,top,0xd9d4c8,0);
  sky.forEach((p,i)=>{ const q=sky[(i+1)%6]; k.quads([[[...p.slice(0,1),top+1.5,p[1]],[q[0],top+1.5,q[1]]],[[mid[0],top+5,mid[1]],[mid[0],top+5,mid[1]]]],0x506f86,5).beam([p[0],top+1.5,p[1]],[mid[0],top+5,mid[1]],.14,0xc9ced0,4); });
  const hall=[[-6951,727],[-6863,717],[-6857,758],[-6945,769]];
  k.poly([hall],1.6,top,0xe9e8e2,0,0xefeee8,0);
  k.poly([[[-6820,600],[-6796,597],[-6793,618],[-6817,621]]],3.4,top,0x5b6063,2,0x6b7073,2);
  // Shaded terrace beside the food court.
  k.at(-6890,628,.12,top); for(let i=0;i<7;i++) k.box(.18,3,.18,-12+i*4,0,-5,0x2b2f31).box(.18,3,.18,-12+i*4,0,5,0x2b2f31).box(.16,.22,10.4,-12+i*4,3,0,0x2b2f31); for(let i=0;i<9;i++) k.box(24.4,.08,.3,0,3.25,-4.8+i*1.2,0x3a3f41);
  plant(k,ring,top,58,(x,z)=>outside(sky)(x,z)&&outside(hall)(x,z)&&Math.hypot(x+6871,z-646)>26&&Math.hypot(x+6890,z-628)>17&&Math.hypot(x+6806,z-609)>18,0xd3ccbc);
}
function cityMallGldani(k,T) {
  const ring=outlines.cityMallGldani, top=block(k,T,ring,11.5,0xb9bdbd,0xcfc6b2,{cap:0xd9d6cc});
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j,n)=>{
    const street=turn(a,-150)<14;
    if(!street) {
      if(turn(a,90)<40 && z<-6590) { k.box(l,h-1.2,.1,0,.2,.02,0x5f7f8c,5); bays(l,2.4,(u,b)=>k.box(.14,h-1,.34,u-b/2,0,.1,0xd9dcda)); return; }
      bays(l,5.6,(u,b,q)=>{ k.box(b-.08,h-.7,.07,u,0,.02,q%2?0xc2c5c4:0xaeb2b2,2); if(q%3===1) k.box(3.2,3,.1,u,0,.05,0x8a9092,8); }); return;
    }
    // Folded white and grey front leaning over the shop windows.
    k.box(l,4,.12,0,0,.03,glass,5); bays(l,2.8,(u,b)=>k.box(.14,4,.2,u-b/2,0,.05,0x2b3033));
    bays(l,7.4,(u,b,q)=>k.quads([[[u-b/2,4,.2],[u,4,1.5],[u+b/2,4,.2]],[[u-b/2,h+.9,.2],[u-b*.2,h+1.6,1.7],[u+b/2,h+.9,.2]]],q%3===1?0x7f8587:0xe6e6e1,0));
    k.box(l,.2,1.4,0,3.9,.7,0x5d6264);
    if(x>-450 && l>10) { // McDonald's fills the north-eastern end, below the sign of the mall.
      const first=x>-436;
      k.box(l,.9,.3,0,4.35,1.65,0x2b3033); write(k,first?'McDonald’s':'მაკდონალდსი','#ffffff','',0,4.42,1.84,l*.5,l*.5*.15);
      if(first) badge(k,'M',-l*.36,4.3,1.84,1);
    }
    if(x>-450 && x<-436 && l>10) { k.at(...offset(x,z,a,-l/2,0),a,top-h); k.box(17,.2,.3,0,h+1.6,.9,steel); for(const u of [-7,0,7]) k.box(.14,2.2,.14,u,h-.3,.9,steel); facadeText(k,'სითი მოლი  CITY MALL','#d8202c',0,h+1.8,1.1,18,.11); }
  });
  plant(k,ring,top,40);
}
// A long classical market building: centre and end pavilions joined by arcaded wings.
function hualing(k,T) {
  const ring=outlines.hualing, H=17, wall=0xd8ccb4, trim=0xe6dcc6, slate=0x5f6d80, top=block(k,T,ring,H,wall,0xa9a79f,{m:1,cap:trim});
  const A=32.4*RAD, at=(u,v)=>offset(3305,2385,A,u,v);
  walls(k,T,ring,top,5,(l,h,a,i,x,z)=>{
    k.box(l,1,.14,0,-.4,.04,0x4a4644,1).box(l+.1,.55,.8,0,5.4,.3,trim).box(l+.1,.6,.9,0,h-3.4,.34,trim).box(l+.1,.5,.8,0,h-.4,.3,trim);
    bays(l,8.2,(u,b,j)=>{
      for(const e of [-1,1]) k.box(1.05,h-.6,.55,u+e*(b/2-.55),0,.2,trim,1);
      const w=b-2.5;
      k.box(w,4.2,.1,u,.9,.03,glass,5).box(w,.6,.16,u,4.4,.05,shops[pick(x+j,z,8)]).box(w,h-10.2,.1,u,6.4,.03,0x41586a,5);
      for(const s of [-.28,0,.28]) k.box(w*.2,1.9,.1,u+s*w,h-2.6,.03,glass,5);
      if(j%2===0) k.box(w*.6,3,.18,u,0,.06,0x7a4e33);
    });
  },41);
  // Monumental gates: arch, rusticated piers and gable.
  const gate=(u,v,w,h,back)=>{
    const [x,z]=at(u,v), a=back?A+PI:A, g=T.at(...offset(x,z,a,0,2))+.28;
    k.at(x,z,a,g); const r=w*.52;
    k.arcade(1,w,h,r,h*.68,2.6,0,-.5,-.6,trim,1).box(r-.1,h*.68,.12,0,0,-.5,0x3d5566,5).box(w+1,.8,3.6,0,h-.5,.7,trim).box(w*.6,1.8,2.8,0,h+.3,.6,trim);
    k.box(r,.35,.3,0,4,-.35,0x8b6a4a).box(r*.7,3.6,.3,0,0,-.35,0x6a4530);
    for(const e of [-1,1]) for(let i=0;i<7;i++) k.box(1.2,.7,.3,e*(w/2-1.1),1.6+i*2,2.1,0xcdbf9f);
    return g;
  };
  for(const back of [0,1]) {
    gate(0,back?-39.2:39.2,25,20,back); 
    write(k,'HUALING  TBILISI SEA PLAZA','#a42a2a','',0,20.6,2.2,19,1.5);
    for(const e of [-1,1]) gate(e*(back?238:238),back?-27.2:27.2,17,18,back);
    k.at(...at(back?58:-58,back?-30:30),back?A+PI:A,T.at(...at(back?58:-58,back?-30:30))+.3);
  }
  // Slate roofs over the pavilions, and glazed halls along both wings.
  const roof=(u,v,L,W,rise,c=slate)=>{ k.at(...at(u,v),A,top); hipped(k,L,W,.1,rise,c,2); };
  roof(0,0,112,60,9); for(const e of [-1,1]) { for(const v of [-23,23]) roof(e*62,v,30,26,6); roof(e*239,0,31,52,7); 
    for(const v of [-8,8]) { k.at(...at(e*151,v),A,top); hipped(k,132,8.6,1.3,2.4,0x9fb9c4,5,132); k.box(132,1.3,9,0,0,0,0xd0cabd); for(let i=0;i<=22;i++) k.beam([-66+i*6,1.35,-4.3],[-66+i*6,3.75,0],.1,white,4).beam([-66+i*6,1.35,4.3],[-66+i*6,3.75,0],.1,white,4); }
  }
}
// East Point: streets of separate brick, plaster and steel fronts.
const village=[0x9a4a35,0xe0cc9c,0x8c6a44,0xb9c1c6,0xa6553c,0xd9d2c2,0x5b4a42,0xe6dcc0];
function villageBlock(k,T,name,H,names=[]) {
  const ring=outlines[name], top=block(k,T,ring,H,0xcfc3a8,0x9c9c98,{cap:0x8d8a83});
  let count=0;
  walls(k,T,ring,top,3.5,(l,h,a,i,x,z)=>{
    const c=village[pick(x,z,8)], brick=c===0x9a4a35||c===0x8c6a44||c===0xa6553c, extra=pick(z,x,4)*.55, H2=h+extra;
    k.box(l,H2,.22,0,-.4,.03,c,brick?3:0).box(l+.05,.22,.5,0,H2-.45,.1,0x4d4a46);
    bays(l,5.4,(u,b,j)=>{ k.box(b-1,3.3,.1,u,.05,.13,glass,5).box(b-.9,.75,.16,u,3.45,.14,[0x23282b,0x23282b,0x8e2430,0xe6e4de][pick(x+j*2,z,4)]).box(.08,3.3,.18,u,.05,.13,0x23282b); if((i+j)%3) pane(k,u,b*.58,5.5,h-7.2,glass,0x2b3033); else k.box(b*.5,h-7,.3,u,5.4,.14,0x7a3f2c,8); });
    if(l>11 && count<names.length) facadeText(k,names[count++],brick||c===0x5b4a42?'#ffffff':'#2b3033',0,H2-1.75,.3,Math.min(l*.5,8));
  },15);
  plant(k,ring,top,Math.round(middle(ring).length*7)); return top;
}
function eastPoint(k,T) {
  const tops={};
  tops.A=villageBlock(k,T,'eastA',10.5,['H&M','CORSO ITALIA','FACTORY','DeFacto']);
  tops.B=villageBlock(k,T,'eastB',10.5,['MANGO','TERRANOVA','McDonald’s','ZARA','KFC','ETAM','BERSHKA','PULL&BEAR','GREYDER']);
  tops.C=villageBlock(k,T,'eastC',10.5,['LC WAIKIKI','LEVI’S','COLIN’S','NEW YORKER','DEICHMANN']);
  tops.D=villageBlock(k,T,'eastD',10.5,['ENZA HOME','NEW LIGHT','ENGLISH HOME','JYSK']);
  tops.E=villageBlock(k,T,'eastE',10,['SINSAY']); tops.F=villageBlock(k,T,'eastF',10.5,['CARPISA','OKAIDI','BATA']);
  // Tiled roofs among the flat ones.
  for(const [n,x,z,L,W] of [['A',6532,4448,14,12],['A',6566,4452.5,18,11],['B',6416,4458,15,13],['C',6417,4546,17,15],['C',6478,4543,14,13],['C',6530,4548,15,15],['D',6563,4552,11,16],['D',6592,4557,14,14],['D',6628,4555,15,14],['B',6555,4494,13,14]]) { k.at(x,z,.06,tops[n]); k.box(L,.6,W,0,0,0,0xd6c8a6); hipped(k,L+.8,W+.8,.6,2.4,0xc26a45,6,L*.55); }
  k.at(6626,4460,-.19,tops.E).box(20,.3,10,0,.05,0,0x7f9a62);
  // Cinema: curved pale building with a glass drum on the square.
  {
    const ring=outlines.eastCinema, top=block(k,T,ring,15,0xdfe0dc,0xd3d5d2,{cap:0xeceeea});
    walls(k,T,ring,top,4,(l,h,a,i,x,z)=>{
      const square=turn(a,60)<30&&x>6345;
      if(square) { k.box(l,h-1,.1,0,0,.03,0x4a6b7a,5); bays(l,3,(u,b)=>k.box(.14,h-1,.3,u-b/2,0,.1,0xdfe3e2)); for(const y of [4,8,12]) k.box(l,.3,.4,0,y,.12,0xdfe3e2); }
      else bays(l,3.4,(u,b,j)=>{ k.box(b-.06,h-1,.07,u,0,.02,j%2?0xe6e7e3:0xcfd2d0,2); if(j%4===1) k.box(b*.6,3,.12,u,0,.03,0x6d7477); });
      if(square&&l>15&&z<4520) { k.box(9,h+1,.9,l*.2,-.3,.6,0xc0202c); facadeText(k,'CAVEA  IMAX','#ffffff',l*.2,h-4,1.1,7.6); }
      if(square&&l>15) wendys(k,-l*.22,h-3,.5,4.4);
    },22);
    dome(k,6362,4512,.3,11,11,top,5,0x6f94ac);
    for(let i=0;i<5;i++) k.at(6330+i*3.4,4470+i*17,.35-i*.32,top).box(3,.5,9,0,0,0,0xc3c6c4);
  }
  // Eastern hall with a silver oval roof.
  {
    const ring=outlines.eastEnd, top=block(k,T,ring,12.5,0xcdc6b6,0xa9aba8,{cap:0xdad6ca});
    walls(k,T,ring,top,5,(l,h,a,i,x,z)=>{
      const c=village[pick(x,z,8)]; k.box(l,h-.6,.1,0,0,.02,c); shopRow(k,l,x,z,0x5b5650,0x2b3238);
      bays(l,6,(u,b,j)=>{ if(j%2) pane(k,u,b*.6,5.4,3.6); });
      if(l>20&&turn(a,190)<15) facadeText(k,'EAST POINT','#ffffff',0,h-2.6,.2,14,.15);
    });
    dome(k,6683,4500,.06,10,26,top,4.5,0xb7c0c5,0x9aa3a8); plant(k,ring,top,26,(x,z)=>Math.hypot((x-6683)*2.4,z-4500)>32);
  }
  // Hypermarket hall under the green roof.
  {
    const ring=outlines.eastNorth, top=block(k,T,ring,8.6,0xd9cfb8,0xa9c08e,{tm:2,cap:0xe3dccb});
    walls(k,T,ring,top,5,(l,h,a,i,x,z)=>{
      if(turn(a,0)>20) { bays(l,6,(u,b,j)=>k.box(b-.08,h-.6,.07,u,0,.02,j%2?0xcdbfa0:0xb8aa8c,2)); return; }
      const c=[0xe0cc9c,0x9a4a35,0xdcdedb,0xc9b27a,0xb9c1c6][Math.floor((x-6255)/50)%5]; k.box(l,h+pick(x,z,3)*.7,.2,0,-.3,.03,c,c===0x9a4a35?3:0);
      bays(l,5.6,(u,b,j)=>{ k.box(b-.8,3,.12,u,.05,.13,glass,5).box(b-.6,.7,.2,u,3.2,.14,shops[pick(x+j*3,z,8)]); if(j%2) pane(k,u,b*.62,4.8,1.9); });
      k.box(l,.2,2.4,0,4.05,1.3,0x6b7073);
      const name={0:'კარფური  Carrefour',4:'ELIT ELECTRONICS',7:'ALTA',12:'BIBLUSI',14:'KIABI',17:'DOMINO'}[Math.round((x-6300)/23)];
      if(name) facadeText(k,name,name.includes('Carr')?'#1c4fa0':'#c5202c',0,h-2.4,.34,Math.min(l*.8,15),.13);
    },24);
    for(let i=0;i<9;i++) for(const z of [4320,4338]) k.at(6275+i*52,z,0,top).box(26,.3,2.6,0,0,0,0xdfe7ea,5);
  }
  // Fountain in the square, and the spiral ramp of the car park.
  { const [x,z]=[6419,4497], y=T.at(x,z)+.25; k.at(x,z,0,y).cyl(5.2,5.4,.75,0,-.25,0,0x8a4d2c,32).cyl(4.7,4.7,.08,0,.46,0,0x4fa3bd,32,5); for(let i=0;i<8;i++) k.lathe([[0,0],[.1,.1],[.05,1.1],[0,1.6]],Math.sin(i*PI/4)*2.6,.5,Math.cos(i*PI/4)*2.6,0xdfeef2,6); }
  { const [x,z]=ramp, y=T.at(x,z)-.4; k.at(x,z,0,y).cyl(4.4,4.4,12.6,0,0,0,0xd5cdbb,24); for(let t=0;t<3;t++) k.cyl(RAMP,RAMP,.45,0,3.2+t*3.2,0,0xb3b0a8,36).cyl(RAMP+.12,RAMP+.12,.9,0,3.7+t*3.2,0,0xd9d4c6,36); for(let i=0;i<12;i++) k.cyl(.25,.25,9.6,Math.sin(i*PI/6)*(RAMP-.6),0,Math.cos(i*PI/6)*(RAMP-.6),0x9a978f,8); k.cyl(4.9,4.9,.5,0,12.4,0,0x8b5a3c,24); }
}
const ramp=[6384,4574], RAMP=11.5;
function karvasla(k,T) {
  const ring=outlines.karvasla, top=block(k,T,ring,21,0xa9a191,0x55595b,{m:1,cap:0x8d877b});
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j,n)=>{
    if(turn(a,-70)<14) {
      if(n>2 && j===Math.floor(n/2)) { // Covered passage with bright hall behind.
        k.box(l*.62,h*.62,.16,0,0,.05,0xdce4e6,9); for(let s=1;s<5;s++) k.box(l*.62,.22,.3,0,s*2.6,.12,0x6c7476); for(const u of [-.33,0,.33]) k.box(.4,h*.62,.4,u*l,0,.15,0x8d877b,1); k.box(l*.7,.8,.8,0,h*.62,.3,0x8d877b,1); return;
      }
      bays(l,5,(u,b,q)=>{ if(!marketWall(...offset(x,z,a,u,0),b*.4)) k.box(b-.6,3.4,.1,u,.05,.03,dark,5).quads([[[u-b*.44,3.7,.1],[u+b*.44,3.7,.1]],[[u-b*.44,2.9,1.5],[u+b*.44,2.9,1.5]]],0x6d2325); k.box(1,h-10,.12,u,7,.03,0x2f3a42,5).box(1.4,h-9.6,.08,u,6.8,.02,0xc6bda9,1); });
      if(j===1) facadeText(k,'LC WAIKIKI  OUTLET','#3f7fe0',0,4.7,.2,l*.8,.09); if(j===n-2) { facadeText(k,'კარფური Carrefour','#3f7fe0',0,4.9,.2,l*.7,.1); }
      if(j===0) facadeText(k,'ქარვასლა  KARVASLA','#f2ead6',0,h-2.6,.2,l*.8,.1);
      return;
    }
    shopRow(k,l,x,z,0x8d877b);
    bays(l,9,(u,b,q)=>{ k.box(b-.1,h-4.6,.07,u,4.1,.02,q%2?0xb7b2a8:0x9b958a); pane(k,u-b*.2,1.8,6.2,1.7); pane(k,u-b*.2,1.8,11,1.7); if(q%2) { const y0=5,y1=h-3,w=b*.36; for(const [p,r] of [[y0,y1],[y1,y0]]) k.beam([u-w,p,.28],[u+w,r,.28],.12,0xa39c8e,4); for(const v of [y0,y1]) k.box(w*2+.3,.22,.3,u,v,.16,0xa39c8e); } });
  });
  const [cx,cz]=middle(ring), a=20*RAD;
  for(let i=0;i<9;i++) for(let j=0;j<4;j++) { const p=offset(cx,cz,a,-16+j*11,-44+i*10.4); if((i+j)%5!==4) k.at(...p,a,top).quads([[[-4.4,.3,3],[4.4,.3,3]],[[-4.4,1.5,-3],[4.4,1.5,-3]]],0x2d3b52,5).box(.1,1.4,.1,-4,0,-2.8,steel).box(.1,1.4,.1,4,0,-2.8,steel); }
}
function pixel(k,T) {
  const ring=outlines.pixel, top=block(k,T,ring,31,0x51656e,0xb9b2a5,{m:5,cap:white});
  walls(k,T,ring,top,4,(l,h,a,i,x,z)=>{
    k.box(l,5.6,.1,0,0,.03,glass,5).box(l+.2,.5,.6,0,5.5,.2,white);
    bays(l,3.35,(u,b,j)=>{ for(let f=0;f<7;f++) { const y=6+f*3.55, t=pick(x+j*3.1,z+f*1.7,6), c=t===0?0xdfe3e2:t===1?0x24323a:t===2?0x6f8f9d:0x466170; k.box(b-.34,3.2,.12,u,y+.17,.03+(t%3)*.05,c,t?5:0); k.box(b,.16,.3,u,y-.05,.1,white); } k.box(.16,h-5.8,.3,u-b/2,5.8,.1,white); });
    if(turn(a,-104)<12) facadeText(k,'PIXEL','#ffffff',0,h-3.4,.4,8,.3);
  },99);
  const [cx,cz]=middle(ring); k.at(cx,cz,-14*RAD,top).box(20,3.2,18,0,0,0,0xa79f92).box(22,.3,20,0,3.2,0,0xbdb5a7); plant(k,ring,top,14,(x,z)=>Math.hypot(x-cx,z-cz)>15);
}
function merani(k,T) {
  const ring=outlines.merani, top=block(k,T,ring,18.5,0xa4573d,0x8d8f8e,{m:3,cap:0xb9b4a9});
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j,n)=>{
    if(turn(a,140)<14) { // Rustaveli Avenue: grey stone over tall shop windows.
      k.box(l+.05,h-.2,.16,0,-.4,.03,0xaaa69c,1).box(l,.4,1.3,0,6.2,.6,0xc2beb3);
      bays(l,4.9,(u,b,q)=>{ k.box(b-1.5,4.4,.1,u,.1,.13,glass,5).box(b-1.4,.6,.2,u,3.7,.16,q%2?0x1f2326:0xd8d4c8); pane(k,u,b-1.3,7,3.2,glass,0xd8d4c8); pane(k,u,b-1.3,11.6,2.1,glass,0xd8d4c8); k.box(.7,h-1,.3,u-b/2,0,.1,0xbcb8ad,1); for(let s=0;s<6;s++) k.box(.05,1,.05,u+(s-2.5)*b/6,6.6,1.18,0x3a3d3c); });
      k.box(l,.07,.07,0,7.6,1.18,0x3a3d3c);
      if(j===1) { k.box(3.4,5.4,.4,0,0,.2,0x1c1f21).box(2,2.8,.44,0,.1,.22,glass,5); write(k,'მერანი  MERANI','#ffffff','#c5202c',0,3.9,.44,3,1); }
      return;
    }
    bays(l,3.7,(u,b,q)=>{ for(let f=0;f<4;f++) { const y=4.6+f*3.3; pane(k,u,1.9,y,1.8,glass,0xd8d4c8); k.box(2.1,.8,.1,u,y-.1,.12,0x33383b,8); } });
    k.box(l,3.6,.12,0,-.3,.03,0x9a968d,1);
    if(turn(a,-130)<14&&l>15) { k.box(4,h+1.4,2.2,0,-.3,1,0x5d7d8b,5); for(let s=0;s<6;s++) k.box(4.1,.18,2.3,0,s*3.3,1,steel); facadeText(k,'MERANI','#ffffff',4.6,3.3,.2,3.4,.2); }
  });
  plant(k,ring,top,14);
}
function istanbul(k,T) {
  const ring=outlines.istanbul, top=block(k,T,ring,12,0xe3e6e6,0x9da1a2,{cap:0xf0f2f1});
  walls(k,T,ring,top,3,(l,h,a,i,x,z)=>{
    k.box(l-.4,3,.1,0,.1,.03,glass,5).box(l+.05,.8,.24,0,3.15,.06,0x8e2430); bays(l,2.2,(u,b)=>k.box(.12,3,.16,u-b/2,.1,.05,white));
    bays(l,4.2,(u,b)=>{ for(const y of [4.7,8.2]) pane(k,u,b-1,y,2.2,0x3c5f78,white); }); for(const y of [4.2,7.7,11.1]) k.box(l,.08,.1,0,y,.02,0xb9bfc0);
    if(l>8) facadeText(k,'ISTANBUL MALL','#ffffff',0,3.25,.2,Math.min(l*.7,8),.09);
    if(turn(a,-64)<12||turn(a,25)<12) { write(k,'სტამბოლი მოლი','#ffffff','#c5202c',0,h-1.7,.12,Math.min(l*.8,10),1.2); }
  },99);
  plant(k,ring,top,4);
}
function didubePlaza(k,T) {
  const ring=outlines.didubePlaza, top=block(k,T,ring,15.6,0xc3baa4,0xb0aea6,{cap:0xd3cbb8});
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j,n)=>{
    shopRow(k,l,x,z,0xa39a86);
    k.box(l+.05,.35,.5,0,3.7,.2,0xd3cbb8).box(l+.05,.5,.8,0,h-.7,.32,0xd3cbb8);
    bays(l,4.8,(u,b,q)=>{ k.box(.5,h-4.6,.26,u-b/2,4,.08,0xd3cbb8); for(let f=0;f<3;f++) for(const e of [-1,1]) { const y=4.9+f*3.4; k.box(1.45,2,.08,u+e*.95,y,.03,glass,5).box(.09,2,.12,u+e*.95,y,.05,white).box(1.6,.1,.2,u+e*.95,y-.1,.06,white); } if((q+j)%3===0) k.box(.9,.6,.4,u,8,.25,0xd8dad8); });
    if(turn(a,113)<12 && j===Math.floor(n/2)) facadeText(k,'დიდუბე პლაზა  DIDUBE PLAZA','#c5202c',0,h+.3,.4,22,.07);
  });
  plant(k,ring,top,22);
}
function gldaniPlaza(k,T) {
  const ring=outlines.gldaniPlaza, top=block(k,T,ring,13.4,0x3b3f44,0x8f8d88,{cap:0x2b2f33}), tint=[0xc62735,0x8f1f33,0x5c2036,0xd8303f,0x3a4048,0xa5233a];
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j)=>{
    k.box(l,4,.1,0,.05,.03,glass,5).box(l,.5,1.2,0,4,.55,0x24282b); bays(l,3.4,(u,b)=>k.box(.5,4,.3,u-b/2,0,.06,0x2b3033));
    bays(l,3.2,(u,b,q)=>{ // Slanting triangular panels.
      const s=.1+.12*(q%2), y0=4.5, y1=h-.1, c=(d)=>tint[pick(x+q*2.3,z+d,6)];
      if((q+i)%7===5) { pane(k,u,b,y0,y1-y0,0x3f5f7a,0x24282b); return; }
      k.quads([[[u-b/2,y0,s],[u+b/2,y0,s]],[[u-b/2,y1,s],[u-b/2,y1,s]]],c(1)).quads([[[u+b/2,y0,s],[u+b/2,y1,s]],[[u-b/2,y1,s],[u-b/2,y1,s]]],c(4));
    });
    if(turn(a,57)<10&&l>18&&j===0) facadeText(k,'GLDANI PLAZA','#ffffff',0,h-4,.4,12,.2);
    if(turn(a,-33)<10&&l>15&&j===0) facadeText(k,'გლდანი პლაზა','#ffffff',0,h-3.6,.4,12,.16);
    if(turn(a,57)<10&&l>18&&j===1) { k.box(7,1.1,.3,0,4.55,1,0xc8102e); write(k,'ქეი ეფ სი  KFC','#ffffff','',.6,4.68,1.18,5,.8,sans,'italic 900'); sign(k,'kfc',bucketFace,-2.7,4.62,1.18,.95,.95); }
  });

  for(const v of [-24,22]) { const p=offset(-174,-7091,-33*RAD,0,v); if(inside(ring,...p)) k.at(...p,-33*RAD,top).box(30,.25,17,0,.05,0,0xb23a35,2).box(8,.4,3.4,2,.3,0,0x40576b,5); }
  plant(k,ring,top,8);
}
function plainCentre(k,T,name,{h:H,floors,wall,roof=0x8f9495,cap=0xd0d2d1,title,facing,colour='#ffffff',accent=0xb4babb}) {
  const ring=outlines[name], top=block(k,T,ring,H,wall,roof,{cap});
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j,n)=>{
    shopRow(k,l,x,z);
    const fh=(h-4.4)/(floors-1); k.box(l+.05,.3,.4,0,3.6,.14,cap);
    bays(l,5,(u,b,q)=>{ for(let f=0;f<floors-1;f++) (i+q+f)%4===0 ? k.box(b-.2,fh-.25,.12,u,4.3+f*fh,.03,accent,2) : pane(k,u,b-.7,4.7+f*fh,fh*.56,glass,white); });
    if(title && turn(a,facing)<16 && j===Math.floor(n/2)) facadeText(k,title,colour,0,h-1.75,.3,Math.min(l*.8,14),.11);
  });
  plant(k,ring,top,Math.round(6+Math.abs(ring.length))); return top;
}
function varketiliMall(k,T) {
  const ring=outlines.varketiliMall, top=block(k,T,ring,14.5,0xcfc8b8,0xdedfdb,{cap:0xe6e4dc}), tint=[0xe9e6da,0xc23a3a,0xd8b33a,0xd9cba4,0x2f6fae,0x6d5140,0xe07a5a,0x2f5f57,0xd9cba4,0x5a4a44];
  walls(k,T,ring,top,4,(l,h,a,i,x,z,j)=>{
    k.box(l,3.7,.1,0,.05,.03,0x3c5f78,5).box(l,.35,.7,0,3.7,.3,0x3a4a5a);
    bays(l,1.15,(u,b,q)=>k.box(b-.02,h-4.4,.09+.06*(q%2),u,4.1,.03,tint[pick(x+q*1.3,z,10)]));
    if(l>14) for(const u of [l*.22]) { k.box(5.4,h-5,.24,u,4.4,.08,0x3f6f94,5); for(let s=0;s<4;s++) k.box(.1,h-5,.3,u-2.7+s*1.8,4.4,.1,0x9fc0d6); for(let s=1;s<4;s++) k.box(5.4,.1,.3,u,4.4+s*2.3,.1,0x9fc0d6); }
    if(j===0&&l>20&&(turn(a,168)<14||turn(a,102)<14||turn(a,-61)<14)) write(k,'ვარკეთილი მოლი  VARKETILI MALL','#ffffff','#2d3a4a',-l*.18,h-2.2,.3,13,1.3);
  });
  k.at(0,0,0,0).poly([[[4100,4338],[4139,4327.5],[4166,4333.5],[4175,4376],[4128,4388],[4121,4372.5],[4112,4373]]],.9,top,0x8a97a5,2,0x7f8fa0,2);
  plant(k,ring,top,16,(x,z)=>z>4392);
}
function dighomiMall(k,T) {
  const ring=outlines.dighomiMall, top=block(k,T,ring,20.4,0xcfc4ac,0xa9a59b,{cap:0xb9ae97});
  walls(k,T,ring,top,4,(l,h,a,i,x,z)=>{
    k.box(l-.5,3.3,.1,0,.05,.03,dark,5).box(l,.75,.4,0,3.4,.15,0x5b2a26);
    for(let f=0;f<4;f++) { const y=4.5+f*3.95; k.box(l-1.2,2.9,.1,0,y,.03,0x2d3a42,5).box(l+.1,.55,f?1:.35,0,y+3,f?.45:.12,0xcfc4ac); if(f) k.box(l-1.4,.95,.06,0,y+.1,.95,0x8fa6ae,5); bays(l-1.2,2.4,(u,b)=>k.box(.1,2.9,.16,u-b/2,y,.05,0x5b564c)); }
    for(const e of [-1,1]) k.box(1,h,.9,e*(l/2-.5),-.3,.4,0xd8ceb8);
    if(turn(a,-90)<12) facadeText(k,'დიღომი მოლი  DIGHOMI MALL','#c5202c',0,h+.25,.6,18,.075);
    if(l>15) facadeText(k,'WIN-WIN','#ffffff',0,3.5,.4,5,.12);
  },99);
  plant(k,ring,top,8);
}
function axis(k,T) { // Two shop levels round a car deck, between the street blocks.
  const ring=outlines.axis, top=block(k,T,ring,7.4,0xd8d5cb,0xcdbf9f,{cap:0xe6e3da});
  walls(k,T,ring,top,5,(l,h,a,i,x,z)=>{ shopRow(k,l,x,z); bays(l,5,(u,b)=>pane(k,u,b-.8,4.4,2)); });
  const [x,z]=offset(-4231,955,9*RAD,0,-14);
  for(let j=0;j<3;j++) for(let i=0;i<20;i++) { const p=offset(-4231,955,9*RAD,-38+i*2.8,-24+j*15); if(pick(i,j,4)&&inside(ring,...p)) { k.at(...p,9*RAD,top+.06); const c=[0xd9d8d2,0x35383b,0xa8a9a6,0x7a2a2a,0x34506d][pick(i+1,j,5)]; k.box(1.75,.62,4.2,0,.32,0,c).box(1.55,.52,2.2,0,.94,-.2,0x27333a,5).box(1.5,.06,1.9,0,1.44,-.2,c); } }
  k.at(x,z,9*RAD,top);
}
function isaniMall(k,T) {
  const ring=outlines.isaniMall, top=plainCentre(k,T,'isaniMall',{h:11.4,floors:3,wall:0xaeb3b5,roof:0x6f7476,cap:0xdfe2e1,title:'ისანი მოლი  ISANI MALL',facing:-79,colour:'#c5202c',accent:0x8f989c});
  // White frame and roof light along the western side.
  k.at(1718,5219,11*RAD,top).box(11,1,54,0,0,0,0xe9ebe8).box(8.4,.3,50,0,1,0,0x8fb0bd,5); for(let i=0;i<9;i++) k.box(8.6,.2,.3,0,1.2,-24+i*6,white);
  walls(k,T,ring,top,20,(l,h,a,i,x,z,j)=>{ if((turn(a,-169)<14||turn(a,101)<14)&&j===0) { k.box(9,1.25,.5,0,3.6,.25,0xc8102e); write(k,'ქეი ეფ სი  KFC','#ffffff','',.8,3.75,.54,6.4,.9,sans,'italic 900'); sign(k,'kfc',bucketFace,-3.6,3.7,.54,1.05,1.05); } },99);
}
function homemart(k,T) {
  const ring=outlines.homemart, top=block(k,T,ring,14.5,0xd3bd93,0xb5afa3,{m:1,cap:0xe0d0ac});
  const a=-13*RAD, [cx,cz]=middle(ring), c=offset(cx,cz,a,2,-22), f=[[-24,-10],[24,-10],[24,10],[-24,10]].map(p=>offset(...c,a,...p));
  // Residential slab behind the shopping centre.
  k.at(...c,a,top).poly([f],58,top,0xd9d3c6,0,0x9d9a92,0);
  k.edges(f,(x,z,l,b)=>{ k.at(x,z,b,top); for(let q=0;q<18;q++) bays(l,4,(u,w,j)=>{ k.box(w-1.4,1.7,.1,u,q*3.2+.9,.03,glass,5); if(l>30&&j%3!==1) k.box(w-.5,1,1.1,u,q*3.2,.5,0xe6e0d3); }); });
  walls(k,T,ring,top,5,(l,h,b,i,x,z,j,n)=>{
    if(turn(b,-13)<12 && l>30) { // Avenue front with a broad arch.
      k.box(l,h-1,.1,0,0,.02,0xd3bd93,1);
      const n=24, bow=(r,H,v)=>Array.from({length:n+1},(_,i)=>[-Math.cos(i*PI/n)*r,.1+Math.sin(i*PI/n)*H,v]);
      const low=bow(l*.39,0,.14), rim=bow(l*.39,h*.62,.14), out=bow(l*.39+.8,h*.62+.8,.4);
      k.quads([low,rim],glass,5).quads([rim.map(p=>[p[0],p[1],.4]),out],0xe0d0ac,1).quads([out,out.map(p=>[p[0],p[1],0])],0xe0d0ac,1);
      for(let s=-3;s<4;s++) k.box(.12,Math.sqrt(1-(s/3.9)**2)*h*.61,.2,s*l*.1,.1,.14,0x3a3d3c);
      // Wendy's takes the right-hand end; its letters stand beside the arch.
      const u=l*.24;
      k.box(6.6,3.7,.4,u,0,.2,red).box(6,3.3,.5,u,0,.22,dark,5).quads([[[u-3.4,4.7,.4],[u+3.4,4.7,.4]],[[u-3.4,3.5,1.9],[u+3.4,3.5,1.9]]],red);
      wendys(k,l*.38,h-3.4,.3,5.4,'#c5202c'); badge(k,'girl',l*.38,h-6,.3,2.4);
      write(k,'HOMEMART','#2b2b2b','#f0b41c',0,h-2.7,.3,8,1.6); facadeText(k,'კარფური Carrefour','#1c4fa0',-l*.34,h-3,.3,10,.13);
      return;
    }
    bays(l,5.4,(u,w,q)=>{ for(const e of [-1,0,1]) k.box(.7,4.6,.1,u+e*1.2,6,.03,glass,5); k.box(w-.1,4.6,.06,u,0,.01,0xc3ad84,1); });
  },99);
  plant(k,ring,top,12,(x,z)=>outside(f)(x,z)&&Math.hypot(x-c[0],z-c[1])>26);
}
function goodwill(k,T) {
  const ring=outlines.goodwill, top=block(k,T,ring,9.6,0xe2a81f,0xc3cbd1,{tm:2,cap:0x1f7d55});
  k.at(...ring[0],0,top).band(ring,top-1.9,1.8,.2,0x1f7d55);
  walls(k,T,ring,top,5,(l,h,a,i,x,z,j)=>{
    bays(l,5.2,(u,b,q)=>{ k.box(.1,h-2,.12,u-b/2,0,.03,0xb98515); if(turn(a,-90)<12) k.box(b-.3,2.8,.1,u,.2,.04,shops[pick(x+q,z,8)]).box(b-.7,2,.12,u,.6,.05,0xe9e4d6); });
    if(turn(a,-90)<12&&z>-6600&&z<-6520&&j%2===0) facadeText(k,'გუდვილი GOODWILL','#ffffff',0,h-1.8,.3,14,.1);
  });
  // Entrance canopy on white columns, KFC beside it.
  const a=-PI/2, p=[-4545.2,-6577], y=T.at(-4550,-6577)+.28;
  k.at(...p,a,y).box(24,.1,.1,0,0,0,white).box(23,3.4,.2,0,0,.1,glass,5).box(27,1.3,12.5,0,6.3,6.2,0xa9d455).box(26.4,.2,12,0,6.15,6.2,0xe9ebe6);
  for(const u of [-11.5,0,11.5]) k.cyl(.35,.35,6.4,u,-.3,11.6,white,14);
  k.at(-4545.2,-6545,a,T.at(-4549,-6545)+.28).box(10,5,.7,0,-.3,.25,0xd0202c).box(4.6,2.6,.8,1.6,.05,.26,dark,5);
  sign(k,'kfc',bucketFace,-3.7,3.05,.64,1.3,1.3); write(k,'ქეი ეფ სი  KFC','#ffffff','',1,3.2,.64,6.6,1,sans,'italic 900');
  for(let i=0;i<7;i++) k.at(-4533+i*8.4,-6562,0,top).box(.5,.35,170,0,0,0,0xaab4bb,2);
}
function ideal(k,T) {
  const ring=outlines.ideal, top=block(k,T,ring,13.4,0x9a9da0,0x7f878d,{cap:0x74797c});
  walls(k,T,ring,top,5,(l,h,a,i,x,z,j,n)=>{
    if(turn(a,-90)>12) { shopRow(k,l,x,z,0x8a8e90); bays(l,6,(u,b,q)=>q%2&&pane(k,u,b*.6,6.2,3)); return; }
    k.box(l*.94,h*.44,.1,0,h*.42,.03,0x35628c,5); bays(l*.94,3,(u,b,q)=>k.box(.1,h*.44,.16,u-b/2,h*.42,.05,0xb9c6cf).box(b-.3,h*.36,.14,u,h*.45,.05,q%5===2?0xe3ddd2:0x35628c,q%5===2?0:5));
    k.box(l*.5,3.2,.12,0,.05,.03,dark,5).box(l*.6,.4,2.2,0,3.3,1,0xb9bdbf);
    if(j===Math.floor(n/2)) { facadeText(k,'IDEAL  TRADE CENTER','#d0302c',0,h-1.6,.3,15,.09); k.box(4,4,.4,-l*.3,5.6,.2,0x9a9da0).box(2.2,2.2,.44,-l*.3,6.5,.22,0xc8302c); }
  });
  plant(k,ring,top,16);
}
function goldenArk(k,T) {
  const ring=outlines.goldenArk, top=block(k,T,ring,11,0x4a5055,0x9a9d9c,{cap:0x33383c});
  walls(k,T,ring,top,5,(l,h,a,i,x,z,j)=>{ shopRow(k,l,x,z,0x3b4146); k.box(l,h-5.6,.1,0,4.6,.02,glass,5); for(let s=0;s<6;s++) k.box(l,.16,.5,0,4.8+s*.72,.24,0xc9cccb); if(l>16&&j===0) facadeText(k,'ოქროს კიდობანი','#e2583a',0,h-1.35,.3,Math.min(l*.8,14),.09); });
  plant(k,ring,top,9);
}

// Search entries: name, words, position, viewing distance, note, height and direction.
const food={kind:' · Restaurant'}, centre={kind:' · Shopping centre'};
const near=1500, mc='მაკდონალდსი|McDonalds fast food restaurant ', kf='ქეი ეფ სი|Kentucky Fried Chicken fast food restaurant ', we='ვენდის|Wendys fast food restaurant ', ml='სავაჭრო ცენტრი|shopping mall centre ';
const spot=(name,words,x,z,d,note,h,deg)=>[name,words,x,z,d,note,h,deg*RAD,500,food];
export const venuePlaces=[
  ...goodwillPlaces,...agrohubPlaces,
  ...[['26 May Square',-3423,1243,-104],['Isani',1714,5154,-60],['Tsereteli Avenue',-2671,251,60],['Balanchine Street',-3599,-6346,60],['Airport Highway',8713,4586,20],['Rustavi Highway',3001,6738,-40],['Embankment',-3795,-78,150],['Didube',-2929,-2194,180],['Dighomi',-4206,-4969,-50],['Dadiani Street',-1976,-493,75],['Kakheti Highway',6585,4732,172]].map(([n,x,z,a])=>spot('McDonald’s · '+n,mc+n,x,z,55,'Restaurant with its own forecourt.',5,a)),
  ...[['Rustaveli',-2499,2939,130],['Marjanishvili',-1910,2264,50],['City Mall Gldani',-437,-6702,-150],['Vake',-4384,2300,138],['Saakadze Square',-3688,596,124],['Vazha-Pshavela VI block',-7459,624,8],['Vazha-Pshavela Avenue',-6055,505,188]].map(([n,x,z,a])=>spot('McDonald’s · '+n,mc+n,x,z,n==='Vake'?18:26,'Restaurant at street level.',4,a)),
  ...[['Gamrekeli Street',-4149,941,100],['Goodwill Dighomi',-4545,-6545,-90],['Dadiani Street',-1678,538,-69],['Lubliana Street',-3772,-4940,90],['Saakadze Square',-3614,722,113],['Tbilisi Sea',4866,1976,32],['Isani Mall',1785,5192,75],['Vake',-4030,2344,166],['Gldani Plaza',-154,-7081.5,112]].map(([n,x,z,a])=>spot('KFC · '+n,kf+n,x,z,n==='Gldani Plaza'?22:26,'Restaurant at street level.',4,a)),
  ...[['Kostava Street',-3532,1374,60],['Aghmashenebeli Alley',-4068,-7150,-50],['Beliashvili Street',-4192,-2680,40],['Varketili',4189,5026,70],['Embankment',-2161,2812,110],['Aliyev Embankment',-3799,-540,-100],['Khudadov Street',1673,-621,-120],['Balanchine Street',-3515,-6340,165]].map(([n,x,z,a])=>spot('Wendy’s · '+n,we+n,x,z,55,'Restaurant with its own forecourt.',5,a)),
  ...[['Vake',-5190,2076,-13],['Freedom Square',-1486,4080,-100],['Airport',12079,6770,46]].map(([n,x,z,a])=>spot('Wendy’s · '+n,we+n,x,z,30,'Restaurant at street level.',4,a)),
  ...[['Balanchine Street',-3534,-6341,-105],['Varketili',4189,5012,70]].map(([n,x,z,a])=>spot('Subway · '+n,'საბვეი|Subway sandwich fast food restaurant '+n,x,z,38,'Shares the building with Wendy’s.',4,a)),
  ['Tbilisi Mall','თბილისი მოლი|'+ml+'KFC Wendys Subway Dunkin Carrefour',-3943,-9611,330,'Shopping centre with three glass domes; KFC, Wendy’s, Subway and Dunkin’ are in the food court.',20,-1.4,2600,centre],
  ['Galleria Tbilisi','გალერეა თბილისი|Galleria Tbilisi Liberty Square '+ml+'McDonalds KFC Wendys Subway',-1652,3905,125,'Shopping centre with a planted roof terrace, above Liberty Square Metro; McDonald’s, KFC, Wendy’s and Subway are inside.',22,2.05,1600,centre],
  ['East Point','ისთ ფოინთი|'+ml+'McDonalds KFC Wendys Subway Dunkin Carrefour Cavea',6520,4470,420,'Open-air shopping streets, cinema and hypermarket; McDonald’s, KFC, Wendy’s, Subway and Dunkin’ are inside.',15,.2,2600,centre],
  ['City Mall Saburtalo','სითი მოლი საბურთალო|'+ml+'McDonalds KFC Wendys Subway Dunkin',-6851,680,260,'Shopping centre behind folded glass fins; McDonald’s, KFC, Wendy’s, Subway and Dunkin’ are inside.',18,3.2,2200,centre],
  ['City Mall Gldani','სითი მოლი გლდანი|'+ml+'McDonalds KFC',-477,-6641,190,'Shopping centre near Akhmeteli Theatre; McDonald’s and KFC are inside.',12,-2.6,2000,centre],
  ['Hualing Tbilisi Sea Plaza','ჰუალინგი თბილისის ზღვა|'+ml+'Tbilisi Sea Plaza',3305,2385,420,'Wholesale and shopping centre, about 500 metres long.',17,.55,2600,centre],
  ...[['Karvasla','ქარვასლა',-1460,1210,150,21,-70,'Shopping centre near Station Square.'],['Pixel Centre','პიქსელი',-4147,2346,110,31,150,'Glass office and shopping block with Goodwill.'],['Merani','მერანი',-2240,3085,110,18,140,'Shopping centre on Rustaveli Avenue.'],['Istanbul Mall','სტამბოლი მოლი',-2438,585,70,12,-25,'Shopping centre by the Dinamo Arena.'],['Didube Plaza','დიდუბე პლაზა',-3282,-925,170,15,113,'Shopping centre on Tsereteli Avenue.'],['Gldani Plaza','გლდანი პლაზა',-172,-7091,110,13,57,'Shopping centre with KFC.'],['Gldani Mall','გლდანი მოლი',-344,-6891,120,14,100,'Shopping centre by Akhmeteli Theatre Metro; Dunkin’ is inside.','Dunkin'],['Varketili Mall','ვარკეთილი მოლი',4139,4374,130,14,150,'Shopping centre near Varketili Metro.'],['Dighomi Mall','დიღომი მოლი',-3280,-3565,85,20,-70,'Shopping centre on Beliashvili Street.'],['Axis Palace','აქსის პალასი',-4231,955,130,8,20,'Shops between the street blocks.'],['Isani Mall','ისანი მოლი',1756,5214,130,11,-79,'Shopping centre near Isani Metro, with KFC; Dunkin’ is inside.','Dunkin'],['Samgori Mall','სამგორი მოლი',2830,4906,110,10,20,'Shopping centre by Samgori Metro.'],['Homemart Vake','ჰომმარტი',-5200,2055,95,14,-13,'Shopping centre with Carrefour and Wendy’s.'],['Ideal Trade Center','იდეალი',-4193,-5020,120,13,-90,'Shopping centre beside McDonald’s in Dighomi.'],['Golden Ark','ოქროს კიდობანი',-2247,751,80,11,29,'Shopping centre near the Dinamo Arena.'],['Kidobani','კიდობანი',-2306,643,90,13,118,'Shopping centre near the Dinamo Arena.'],['Tbilisi Central Mall','თბილისი ცენტრალი',-1724,1006,170,18,-60,'Shops in the railway station building; Dunkin’ is inside.','Dunkin']].map(([n,ka,x,z,d,h,a,t,food=''])=>[n,ka+'|'+ml+n+(food&&' '+food),x,z,d,t,h,a*RAD,near,centre])
];

// Full list for a search by brand or for shopping centres; other searches use the common index.
const groups=[
  [['mcdonalds','mcdonald','mc donalds','მაკდონალდსი','მაკდონალდი'],'McDonalds'],
  [['kfc','ქეი ეფ სი','კფს'],'KFC'],
  [['wendys','wendy','ვენდის','ვენდი'],'Wendys'],
  [['subway','sub way','საბვეი'],'Subway'],
  [['dunkin','dunkin donuts','დანკინი','დანკინ დონატსი'],'Dunkin'],
  [['mall','malls','shopping mall','shopping malls','shopping centre','shopping center','მოლი','სავაჭრო ცენტრი']]
];
// Shopping centres whose Carrefour is indoors, listed after the street branches.
const carrefourMalls=['Tbilisi Mall','East Point','Hualing Tbilisi Sea Plaza','Axis Palace','Homemart Vake'];
export function venueList(query) {
  if(['carrefour','კარფური'].includes(query)) return venuePlaces.filter(p=>carrefourMalls.includes(p[0]));
  if(['goodwill','good will','გუდვილი','გუდვილ'].includes(query)) return goodwillPlaces;
  if(['agrohub','agro hub','აგროჰაბი','აგროჰაბ'].includes(query)) return agrohubPlaces;
  const group=groups.find(([words])=>words.includes(query));
  if(!group) return [];
  const [,brand]=group, own=p=>p[9]===food, named=p=>p[1].includes(brand);
  if(!brand) return venuePlaces.filter(p=>p[9]===centre || p===goodwillPlaces[0]);
  // Restaurants inside a shopping centre come last, under the name of the centre.
  const shops=venuePlaces.filter(p=>own(p) && p[0].replace(/[’']/g,'').startsWith(brand));
  return [...shops,...venuePlaces.filter(p=>!own(p) && named(p) && /inside|food court/.test(p[5]) && !shops.some(s=>s[0].endsWith(p[0])))];
}

const each=([,x0,z0,x1,z1,,n],fn)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;fn(x0+(x1-x0)*t,z0+(z1-z0)*t,i);}};
export const venueCars=[];
for(const row of rows) each(row,(x,z,i)=>{ if(pick(x,z,9)) venueCars.push([x,z,row[5]+(pick(z,x,2)&&i%3===0?PI:0)]); });
export const venueWalls=[...Object.values(shells),...storeRings(.52),...Object.values(outlines),Array.from({length:20},(_,i)=>[ramp[0]+Math.cos(i*PI/10)*RAMP,ramp[1]+Math.sin(i*PI/10)*RAMP]),Array.from({length:14},(_,i)=>[6419+Math.cos(i*PI/7)*5.4,4497+Math.sin(i*PI/7)*5.4])];

// Trees keep clear of the windows of these restaurants.
export const venueFronts=storeRings(12,1.5).concat(fronts.map(([,x,z,a,w])=>[[-w/2,0],[w/2,0],[w/2,10],[-w/2,10]].map(p=>offset(x,z,a,...p))));

export function buildVenues(k,T) {
  signs.length=0; art.clear();
  for(const [name,o] of Object.entries(pavilions)) mcdonalds(k,T,name,o);
  marjanishvili(k,T); rustaveli(k,T); wendysAll(k,T);
  { // Podium of the tower on Dadiani Street.
    const ring=outlines.kfcDadiani, top=block(k,T,ring,8.4,0xc3b8a2,0x3c4145,{cap:0xb4a992}); plant(k,ring,top,5,0,0xa9adad,.8);
  }
  for(const f of fronts) storefront(k,T,f);
  tbilisiMall(k,T); eastPoint(k,T); cityMall(k,T); cityMallGldani(k,T); hualing(k,T); karvasla(k,T); pixel(k,T); merani(k,T);
  istanbul(k,T); didubePlaza(k,T); gldaniPlaza(k,T); varketiliMall(k,T); dighomiMall(k,T); axis(k,T); isaniMall(k,T); homemart(k,T); goodwill(k,T); ideal(k,T); goldenArk(k,T);
  buildGrocers(k,T,sign);
  plainCentre(k,T,'kidobani',{h:12.6,floors:3,wall:0xdfe0dc,title:'კიდობანი  KIDOBANI',facing:118,colour:'#c5202c'});
  plainCentre(k,T,'navne',{h:10.4,floors:3,wall:0xc9c4b8,title:'ნავნე  NAVNE',facing:57,colour:'#2b2b2b'});
  plainCentre(k,T,'eurasia',{h:12,floors:3,wall:0xc7b7a2,roof:0x9b4b3f,title:'ევრაზია  EURASIA',facing:-123,colour:'#8e2430'});
  // Steps and porch between the two halves of the Hualing front.
  { const f=outlines.hualingSteps, y=Math.max(...f.map(p=>T.at(...p)))+.3; k.at(...f[0],0,y).poly([f],1.2,y-.9,0xc9c0ad,1,0xb9b0a0,1); }
}
