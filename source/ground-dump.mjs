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
