// Streets with their passages, ordinary walls and garden walls for roads-tidy.py, before any correction.
import {register} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){
  return s==='three'?{url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true}:n(s,c)}`));
const {unpack,readChunks,readRoads}=await import('../site/geo.js');
const {HIDE}=await import('../site/landmarks.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8'), meta=JSON.parse(read('meta.json'));
const roads=readRoads(await unpack(read('roads.txt')),'rough').map(r=>({k:r.k,w:r.w,id:r.id,one:r.one?1:0,t:[r.t0?1:0,r.t1?1:0],
  wv:[...r.wv],c:Array.from(r.c,v=>Math.round(v*100)/100),br:[...r.br]}));
const walls=[];
for(const i of meta.files.keys()) for(const c of readChunks(await unpack(read('b'+i+'.txt')),meta)) for(const b of c.b) {
  if(b.mh>=2.5) continue;
  const place=r=>Array.from({length:r.length/2},(_,j)=>[c.ox+r[j*2]/10,c.oz+r[j*2+1]/10]);
  // Landmarks replace hidden buildings on about the same outline.
  if(b.open) for(const r of b.open.low) walls.push([place(r.filter((_,j)=>j%3<2))]);
  else walls.push(b.rings.map(place));
}
writeFileSync(process.argv[2]+'/tidy.json',JSON.stringify({roads,walls,fences:JSON.parse(read('extras.json')).walls.map(w=>w[2])}));
