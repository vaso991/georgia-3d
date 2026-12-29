// Corrected streets and the raw 30 m terrain for ground.py.
import {register} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){
  return s==='three'?{url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true}:n(s,c)}`));
const {unpack,readRoads,Terrain}=await import('../site/geo.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8'), out=process.argv[2];
const T=new Terrain(JSON.parse(read('meta.json')),await unpack(read('terrain.txt')));
writeFileSync(out+'/terrain.f32',T.h);
writeFileSync(out+'/roads.json',JSON.stringify(readRoads(await unpack(read('roads.txt'))).map(r=>({k:r.k,id:r.id,wv:[...r.wv],br:[...r.br],c:Array.from(r.c,v=>Math.round(v*100)/100)}))));

// Rails that come out from under a street, from each mouth outwards: [x, z, metres from the mouth] and the level there.
const {underpasses,COVER}=await import('../site/underpass.js'), all=readRoads(await unpack(read('roads.txt')));
writeFileSync(out+'/cuttings.json',JSON.stringify(underpasses.flatMap(o=>o.mouths.map((mouth,e)=>({mouth,out:o.ways[e],open:o.open[e],y:o.y[e],cover:o.y[e]+COVER,half:o.half,skew:o.skew,length:o.length,
  lines:o.tracks.map(pair=>{
    const [x,z]=pair[e], r=all.find(r=>r.k===5 && !r.under && [0,r.m-1].some(i=>Math.hypot(r.c[i*3]-x,r.c[i*3+2]-z)<1)), back=Math.hypot(r.c[0]-x,r.c[2]-z)>1;
    const p=Array.from({length:r.m},(_,i)=>[r.c[i*3],r.c[i*3+2]]); if(back) p.reverse(); return p;
  })})))));
