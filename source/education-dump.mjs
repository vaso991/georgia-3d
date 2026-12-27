// Writes buildings.json and streets.json for education.py. Usage: node source/education-dump.mjs <folder>
import {readFileSync,writeFileSync} from 'node:fs';
import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,next) { return s==='three' ? {url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true} : next(s,c); }`));
const {unpack,Terrain,readChunks,readRoads}=await import('../site/geo.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8'), out=process.argv[2];
const meta=JSON.parse(read('meta.json')), buildings=[];
for(const i of meta.files.keys()) for(const c of readChunks(await unpack(read(`b${i}.txt`)),meta)) c.b.forEach((b,q)=>buildings.push({
  k:c.ci+','+c.cj, q, gd:b.gd, h:b.h, mh:b.mh, open:!!b.open, cx:b.cx, cz:b.cz,
  r:b.rings.map(r=>Array.from({length:r.length/2},(_,j)=>[+(c.ox+r[j*2]/10).toFixed(1),+(c.oz+r[j*2+1]/10).toFixed(1)]))}));
writeFileSync(out+'/buildings.json',JSON.stringify(buildings));
const streets=readRoads(await unpack(read('roads.txt'))).filter(r=>r.k<5);
writeFileSync(out+'/streets.json',JSON.stringify(streets.map(r=>Array.from({length:r.m},(_,i)=>[r.c[i*3],r.c[i*3+2],r.wv[i]/16].map(v=>+v.toFixed(2))))));
