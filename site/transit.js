// Bus stops, painted bus lanes and their signs. Shapes follow the photographs listed in research/transit/shelters.json;
// positions come from source/transit.py, which keeps them off streets, paths and buildings.
import {CircleGeometry} from 'three';
import {lines,laneMarks,words,zigzags,busSides,quiet,laneSigns,stops} from './data/transit.js';

const [POLE,SHORT,LONG,ISLAND,GLASS,TERMINAL,MIDDLE,SHARED]=[0,1,2,3,4,5,6,9];
const frame=0x20242b, bench=0x25282c, pole=0x8d9194, blue=0x1d5fae, white=0xf4f5f6, pane=0x8ea3a8, paving=0xa9a49a;
export const busStops=stops, stopForms={POLE,SHORT,LONG,ISLAND,GLASS,TERMINAL,MIDDLE,SHARED};

// ---- places: stops are found by name, number or route, but do not fill the ordinary results
const nice=(en,ka)=>/[a-z]/i.test(en) ? en.replace(/^M\/S /,'Metro ') : ka;
const list=n=>n ? n.split(' ') : [];
export const stopPlaces=stops.map(([x,z,a,form,,,code,en,ka,bus,mini,,turn,far])=>[
  nice(en,ka)+' · Bus stop '+code, ka+' · გაჩერება '+code, x, z, far,
  [bus && (list(bus).length>1 ? 'Buses ' : 'Bus ')+list(bus).join(', '), mini && (list(mini).length>1 ? 'minibuses ' : 'minibus ')+list(mini).join(', ')].filter(Boolean).join('; ').replace(/^m/,'M')+'. Timetable of December 2026.',
  2.6, a+turn, 100, {kind:' · Bus stop',low:true}]);
const fields=stops.map(([,,,,,,code,en,ka,bus,mini,street])=>({code,text:[en,ka,street].join(' ').toLowerCase().replace(/["#’']/g,''),routes:new Set([...list(bus),...list(mini)])}));
const lead=/^(?:tbilisi )?(?:bus stops?|bus station|stops?|ავტობუსის გაჩერებები|ავტობუსის გაჩერება|გაჩერებები|გაჩერება|остановка|остановки)(?: |$)/, route=/^(?:bus(?: route)?|route|minibus|ავტობუსი|მიკროავტობუსი|მარშრუტი|автобус|маршрут) (?:№|no\.? ?)?(\d{1,3})$/;
/** Stops for "bus stop", "bus stop 814", "bus stop rustaveli" or "bus 319". */
export function stopList(q) {
  const r=route.exec(q); if(r) return stopPlaces.filter((_,i)=>fields[i].routes.has(r[1]));
  const m=lead.exec(q); if(!m) return [];
  const rest=q.slice(m[0].length).replace(/["#№’']/g,'').trim(); if(!rest) return stopPlaces;
  if(/^\d+$/.test(rest)) { const own=stopPlaces.filter((_,i)=>fields[i].code===rest); if(own.length) return own; }
  const parts=rest.split(/\s+/); return stopPlaces.filter((_,i)=>parts.every(w=>fields[i].text.includes(w)));
}

// ---- traffic: ordinary cars leave the bus lane free and nobody parks there or beside a stop
const byRoad=new Map(), silent=new Map();
for(const [r,...rest] of busSides) { if(!byRoad.has(r)) byRoad.set(r,[]); byRoad.get(r).push(rest); }
for(const [r,...rest] of quiet) { if(!silent.has(r)) silent.set(r,[]); silent.get(r).push(rest); }
export const busLanesOf=road=>byRoad.get(road);
/** Limits a car's distance to the right of the street's middle, easing over the metres before a lane begins. */
export function besideBus(lanes,along,offset) {
  for(const [from,to,side,line] of lanes) {
    const away=Math.max(0,from-along,along-to); if(away>30) continue;
    if(!side) { offset+=((Math.abs(offset)<.5 ? line*2.5 : Math.sign(offset)*line*1.5)-offset)*(1-away/30); continue; } // two bus lanes in the middle: two lanes on either side
    const most=line-1.15+away*.13; if(offset*side>most) offset=most*side;
  }
  return offset;
}
export const noParking=(road,along,side)=>[byRoad,silent].some(m=>m.get(road)?.some(([a,b,e])=>e===side && along>a-3 && along<b+3));

// ---- ground kept free of trees
const beside=(x,z,a,u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v];
export const transitClear=stops.filter(s=>s[3]!==SHARED).map(([x,z,a,form,,long])=>{ const r=(form===POLE ? .6 : long/2+.8), b=form===ISLAND ? -2 : -1; return [[-r,b],[r,b],[r,2.4],[-r,2.4]].map(([u,v])=>beside(x,z,a,u,v)); });

// ---- paint: strips {p:[[x,z,deck height or 0]...], w} in square cells
const strokes={ // letters on a grid 4 wide and 6 high: [x0,y0,x1,y1]
  B:[[0,0,.9,6],[.9,0,3.2,.9],[.9,2.6,3.2,3.4],[.9,5.1,3.2,6],[3.1,.7,4,2.8],[3.1,3.2,4,5.3]],
  U:[[0,.8,.9,6],[3.1,.8,4,6],[.5,0,3.5,.9]], S:[[0,0,3.4,.9],[3.1,.7,4,2.8],[.6,2.6,3.4,3.4],[0,3.2,.9,5.3],[.6,5.1,4,6]],
  T:[[1.55,0,2.45,5.1],[0,5.1,4,6]], O:[[0,.7,.9,5.3],[3.1,.7,4,5.3],[.5,0,3.5,.9],[.5,5.1,3.5,6]], P:[[0,0,.9,6],[.9,2.5,3.2,3.3],[.9,5.1,3.2,6],[3.1,3,4,5.4]]};
export function paintCells(size) {
  const cells=new Map(), put=(x,z,strip)=>{ const key=Math.floor(x/size)+','+Math.floor(z/size); if(!cells.has(key)) cells.set(key,[]); cells.get(key).push(strip); };
  for(const [double,...v] of lines) {
    const p=[]; for(let i=0;i<v.length;i+=3) p.push([v[i],v[i+1],v[i+2]]);
    for(let i=0;i<p.length-1;i+=12) {
      const part=p.slice(i,i+13), m=part[part.length>>1];
      put(m[0],m[1],{p:part,w:double ? .56 : .36,kind:double ? 22 : 21});
    }
  }
  for(const [x,z,a,stop] of words) {
    const fx=Math.sin(a), fz=Math.cos(a), at=(u,v)=>[x-fz*u+fx*v,z+fx*u+fz*v,0];
    const text=(t,wide,high,base)=>[...t].forEach((c,i)=>{ const s=wide/(t.length*5-1), left=-wide/2+i*5*s;
      for(const [x0,y0,x1,y1] of strokes[c]) put(x,z,{p:[at(left+(x0+x1)/2*s,base+y0/6*high),at(left+(x0+x1)/2*s,base+y1/6*high)],w:(x1-x0)*s}); });
    if(stop) { text('BUS',1.9,1.7,.3); text('STOP',2.1,1.7,-2.1); } else text('BUS',2,2.4,-1.2);
  }
  for(const v of laneMarks) { const p=[]; for(let i=0;i<v.length;i+=2) p.push([v[i],v[i+1],0]); put(v[0],v[1],{p,w:.13,kind:23}); }
  for(const p of zigzags) put(...p[6],{p:p.map(q=>[...q,0]),w:.13});
  return cells;
}

// ---- models
const flat=(k,w,h,x,y,z,c,m)=>k.quads([[[x-w/2,y,z],[x+w/2,y,z]],[[x-w/2,y+h,z],[x+w/2,y+h,z]]],c,m);
function stopSign(k,x) { // the blue sign faces the oncoming bus, along +x
  k.cyl(.035,.035,2.95,x,0,0,pole,7).cyl(.09,.11,.06,x,0,0,pole,8);
  k.sub(x+.045,0,.2,Math.PI/2,()=>{
    for(const s of [0,Math.PI]) k.sub(0,0,s ? -.09 : 0,s,()=>{
      k.box(.62,.9,.03,0,2.02,0,blue); flat(k,.44,.5,0,2.3,.02,white); flat(k,.3,.24,0,2.42,.026,frame); flat(k,.24,.09,0,2.53,.031,white);
      for(const e of [-.09,.09]) k.add(circle(.04,e,2.41,.031),frame);
      flat(k,.44,.1,0,2.12,.02,white);
    });
  });
}
const circle=(r,x,y,z)=>new CircleGeometry(r,10).translate(x,y,z);
const posters=[[0x2c6f8f,0xf0c24b,0xf3efe6],[0xb5412f,0xf3e3c6,0x2a2f36],[0x3b7a4b,0xe9efe2,0xe0a13a],[0x6b4a86,0xf0d7e3,0xf5b740]];
function poster(k,x,y,w,h,n) { // lit panel standing across the end of a shelter, readable from both sides
  const [ground,shape,line]=posters[n%4];
  k.sub(x,0,0,Math.PI/2,()=>{
    k.box(w+.14,h+.5,.17,0,.12,0,frame);
    for(const s of [0,Math.PI]) k.sub(0,0,0,s,()=>{ flat(k,w,h,0,y,.09,ground,9); if(n&1) k.add(circle(w*.27,0,y+h*.62,.095),shape,9); else flat(k,w*.56,h*.34,0,y+h*.45,.095,shape,9); flat(k,w*.7,h*.07,0,y+h*.2,.095,line,9); flat(k,w*.46,h*.045,0,y+h*.11,.095,line,9); });
  });
}
function seat(k,w,x,z) { for(const e of [-.15,-.05,.05,.15]) k.box(w,.035,.075,x,.44,z+e,bench); for(const s of [-1,1]) k.box(.06,.44,.32,x+s*(w/2-.18),0,z,frame); }
function pad(k,T,x,z,a,long,deep,up=.24) { // level paving that reaches down to the ground on a slope
  let high=-1e9, low=1e9; for(const u of [-long/2,0,long/2]) for(const v of [-deep/2,deep/2]) { const y=T.at(...beside(x,z,a,u,v)); high=Math.max(high,y); low=Math.min(low,y); }
  k.at(x,z,a,high+up); k.box(long,high-low+.5,deep,0,low-high-.5,0,paving,1);
}
function curved(k,L,n) { // the common shelter: tinted roof falling to the back on curved ribs
  const arc=t=>[2.32+.3*Math.sin(t*1.9)+(.06*t),-.62+t*1.42], roof=Array.from({length:7},(_,i)=>arc(i/6)), ribs=L>4 ? 5 : 4;
  k.quads(roof.map(([y,z])=>[[-L/2-.1,y+.03,z],[L/2+.1,y+.03,z]]),0x3a3f45,5);
  for(let i=0;i<ribs;i++) { const x=-L/2+.05+i*(L-.1)/(ribs-1); for(let j=1;j<7;j+=2) k.beam([x,...roof[j-1]],[x,...roof[Math.min(6,j+1)]],.032,frame,4); }
  for(const [y,z] of [roof[0],roof[6]]) k.box(L+.2,.07,.06,0,y-.03,z,frame);
  const posts=L>4 ? 3 : 2; for(let i=0;i<posts;i++) k.box(.1,2.34,.1,-L/2+.12+i*(L-.24)/(posts-1),0,-.55,frame);
  k.box(L-.2,1.62,.03,0,.42,-.57,pane,5); for(const y of [.36,2.02]) k.box(L-.2,.06,.07,0,y,-.56,frame);
  k.box(.12,2.42,.12,L/2-.04,0,.42,frame);
  poster(k,L/2-.02,.42,1,1.72,n); // the end the bus comes from
  k.box(.12,2.1,.5,-L/2+.06,0,-.3,frame); k.box(.02,.42,.3,-L/2+.13,1.15,-.3,white);
  seat(k,Math.min(2,L-1.2),-.15,-.28);
}
function level(k,L,D,n,mod=4.5) { // flat roofed glass shelter
  k.box(L+.2,.09,D+.35,0,2.56,.12,0x17191b); const N=Math.max(1,Math.round(L/mod)), w=L/N;
  for(let i=0;i<=N;i++) { k.box(.09,2.56,.09,-L/2+i*w+(i ? i===N ? -.05 : 0 : .05),0,-D/2+.1,0x17191b); k.box(.24,.03,.24,-L/2+i*w,.0,-D/2+.1,0x17191b); }
  for(let i=0;i<N;i++) { const x=-L/2+(i+.5)*w; for(const s of [-1,1]) k.box(w/2-.16,1.9,.03,x+s*w/4,.32,-D/2+.1,pane,5); k.box(w-.12,.05,.06,x,.28,-D/2+.1,0x17191b); k.box(w-.12,.05,.06,x,2.2,-D/2+.1,0x17191b); if(i%2===0) seat(k,1.8,x,-D/2+.42); }
  poster(k,L/2-.06,.4,Math.min(1,D-.45),1.75,n);
}
function island(k,L,D,n) { // long canopy with buses on both sides
  k.box(L,.12,D,0,2.78,0,0x1f2226); k.quads([[[-L/2+.1,2.77,-D/2+.1],[L/2-.1,2.77,-D/2+.1]],[[-L/2+.1,2.77,D/2-.1],[L/2-.1,2.77,D/2-.1]]],0xd9d5c8);
  for(let i=0;i<6;i++) { const x=-L/2+1+i*(L-2)/5; k.box(.14,2.78,.14,x,0,0,0x1f2226); if(i<5) { const w=(L-2)/5; k.box(w*.52,1.75,.03,x+w/2,.35,0,pane,5); for(const s of [-1,1]) if(D>1.9) k.sub(x+w/2,0,s*.36,0,()=>seat(k,1.7,0,0)); } }
  for(const s of [-1,1]) { board(k,s*(L/2-1.2),2.32,.2); k.box(L,.012,.3,0,0,s*(D/2-.42),0xd6b64a); }
}
function board(k,x,y,h) { // red arrival board across the end
  k.sub(x,0,0,Math.PI/2,()=>{ k.box(1.1,h*1.9,.1,0,y,0,0x120808); for(const s of [0,Math.PI]) k.sub(0,0,0,s,()=>{ for(let i=0;i<3;i++) { flat(k,.16,.05,-.38,y+.06+i*.1,.056,0xff3b30,9); flat(k,.42-.06*i,.05,-.03-.03*i,y+.06+i*.1,.056,0xff3b30,9); flat(k,.12,.05,.4,y+.06+i*.1,.056,0xff3b30,9); } }); });
}
export function buildStops(k,T,rows=stops) {
  k.dim=true;
  for(const [x,z,a,form,extra,long,code] of rows) {
    const n=Number(code)||0;
    if(form===SHARED) continue;
    if(form===POLE) { k.at(x,z,a,T.at(x,z)+.1); stopSign(k,0); continue; }
    if(form===MIDDLE) { // seven slabs that step down with the street
      const slab=long/7;
      for(let i=-3;i<=3;i++) {
        const [X,Z]=beside(x,z,a,i*slab,0); pad(k,T,X,Z,a,slab,extra);
        if(Math.abs(i)===1 || Math.abs(i)===2) k.sub(0,0,.8-extra/2,0,()=>curved(k,4.5,n+(i>0)));
        if(i===-3) k.sub(-slab/2+1,0,extra/2-.4,0,()=>stopSign(k,0));
      }
      continue;
    }
    const deep=form===ISLAND ? extra : form===TERMINAL ? 2 : form===GLASS ? 1.5 : 1.4;
    pad(k,T,x,z,a,long+(form===ISLAND ? 0 : .3),deep);
    if(form===ISLAND) island(k,long,deep,n); else if(form===SHORT || form===LONG) curved(k,long,n); else level(k,long,deep,n,form===TERMINAL ? 3.5 : 4.5);
    if(form!==ISLAND && extra) { const [X,Z]=beside(x,z,a,-extra,deep/2-.2); k.at(X,Z,a,T.at(X,Z)+.1); stopSign(k,0); }
  }
  k.dim=false;
}
export function buildLaneSigns(k,T,rows=laneSigns) {
  k.dim=true;
  for(const [x,z,a,against] of rows) {
    k.at(x,z,a,T.at(x,z)+.1); k.cyl(.035,.035,3.3,0,0,0,pole,7);
    k.box(.66,.66,.03,0,2.6,.045,blue); flat(k,.4,.17,0,2.68,.064,white); flat(k,.32,.06,0,2.76,.07,blue); for(const e of [-.12,.12]) k.add(circle(.035,e,2.67,.07),white);
    k.quads([[[-.03,2.9,.066],[.03,2.9,.066]],[[-.03,3.06,.066],[.03,3.06,.066]]],white).quads([[[-.1,3.04,.066],[.1,3.04,.066]],[[0,3.18,.066],[0,3.18,.066]]],white);
    if(against) { k.add(circle(.3,0,2.2,.06),0xc4202b); k.box(.66,.03,.02,0,2.2,.02,pole); flat(k,.42,.1,0,2.15,.066,white); }
  }
  k.dim=false;
}
export const transitParts=[[stops,0,buildStops],[laneSigns,0,buildLaneSigns]];
