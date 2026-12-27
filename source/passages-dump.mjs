// Roads, building outlines and ground heights for passages.py, before any passage is applied.
import {register} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){
  return s==='three'?{url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true}:n(s,c)}`));
const {unpack,Terrain,readChunks,readRoads}=await import('../site/geo.js');
const {HIDE}=await import('../site/landmarks.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8'), out=process.argv[2];
const meta=JSON.parse(read('meta.json')), T=new Terrain(meta,await unpack(read('terrain.txt')));
const round=v=>Math.round(v*100)/100;
const roads=readRoads(await unpack(read('roads.txt')),false).map(r=>({k:r.k,w:r.w,t0:r.t0?1:0,t1:r.t1?1:0,wv:[...r.wv],
  xz:Array.from({length:r.m},(_,i)=>[r.c[i*3],r.c[i*3+2]]),y:Array.from({length:r.m},(_,i)=>round(r.c[i*3+1])),br:[...r.br]}));
const buildings=[];
for(const i of meta.files.keys()) for(const c of readChunks(await unpack(read('b'+i+'.txt')),meta,false)) c.b.forEach((b,q)=>
  buildings.push({key:c.ci+','+c.cj,q,o:[c.ox,c.oz],h:b.h,gd:b.gd,lo:b.lo,mh:b.mh,hidden:HIDE.some(h=>Math.hypot(b.cx-h[0],b.cz-h[1])<h[2]),
    rings:b.rings.map(r=>Array.from({length:r.length/2},(_,j)=>[r[j*2],r[j*2+1]]))}));
writeFileSync(out+'/roads.json',JSON.stringify(roads));
writeFileSync(out+'/buildings.json',JSON.stringify(buildings));
// Ground heights near the tunnel mouths, on a 2 m grid.
const ground={};
for(const r of roads) for(const [on,i] of [[r.t0,0],[r.t1,r.xz.length-1]]) if(on) {
  const [x,z]=r.xz[i];
  for(let a=Math.floor(x/2)-22;a<=x/2+22;a++) for(let b=Math.floor(z/2)-22;b<=z/2+22;b++) ground[a+','+b]??=round(T.at(a*2,b*2));
}
writeFileSync(out+'/ground.json',JSON.stringify(ground));
