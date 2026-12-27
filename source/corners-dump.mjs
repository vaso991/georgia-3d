// Outlines of all rounded street corners at several sizes, with walls and landmarks near the ground, for corners.py.
import {register} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){
  return s==='three'?{url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true}:n(s,c)}`));
const {unpack,readChunks,readRoads,roundCorners,Terrain}=await import('../site/geo.js');
const {buildLandmarks}=await import('../site/landmarks.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8'), meta=JSON.parse(read('meta.json'));
const T=new Terrain(meta,await unpack(read('terrain.txt')),await unpack(read('ground.txt'))), roads=readRoads(await unpack(read('roads.txt'))), sizes=[10,7,4,2], outlines=[];
for(const size of sizes) {
  for(const r of roads) delete r.corners;
  roundCorners(roads,()=>size/10);
  for(const r of roads) for(const [,fill,back,,n] of r.corners ?? []) outlines.push([n,size,[...fill.slice(0,2),...back,...fill.slice(-1)].map(p=>p.map(v=>Math.round(v*100)/100))]);
}
const walls=[];
for(const i of meta.files.keys()) for(const c of readChunks(await unpack(read('b'+i+'.txt')),meta)) for(const b of c.b) {
  if(b.mh>=2.5) continue;
  const place=r=>Array.from({length:r.length/2},(_,j)=>[c.ox+r[j*2]/10,c.oz+r[j*2+1]/10]);
  if(b.open) for(const r of b.open.low) walls.push([place(r.filter((_,j)=>j%3<2))]); else walls.push(b.rings.map(place));
}
const {pos}=buildLandmarks(T,meta), low=[];
for(let i=0;i<pos.length;i+=9) { // whatever stands within 5 m above the street
  const y=[pos[i+1],pos[i+4],pos[i+7]], g=T.at(pos[i],pos[i+2]);
  if(Math.max(...y)>g+.4 && Math.min(...y)<g+5.2) low.push(pos[i],pos[i+2],pos[i+3],pos[i+5],pos[i+6],pos[i+8]);
}
writeFileSync(process.argv[2]+'/corners.json',JSON.stringify({outlines,walls}));
writeFileSync(process.argv[2]+'/low.bin',new Float32Array(low));
