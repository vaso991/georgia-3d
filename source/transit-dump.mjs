// Streets, walls, landmarks near the ground and parked cars for buswidths.py and transit.py.
//   node source/transit-dump.mjs <folder> [narrow]     (narrow: streets before any widening for bus lanes)
import {register} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
// The stops themselves are left out, so that they can be placed again.
const none='data:text/javascript,'+encodeURIComponent('export const lines=[],laneMarks=[],words=[],zigzags=[],busSides=[],quiet=[],laneSigns=[],stops=[]');
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){
  return s==='three'?{url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true}
    :s.endsWith('data/transit.js')?{url:${JSON.stringify(none)},shortCircuit:true}:n(s,c)}`));
const {unpack,readChunks,readRoads,settleRoads,Terrain,buildRoads}=await import('../site/geo.js');
const {buildLandmarks,HIDE}=await import('../site/landmarks.js');
const cars=(await Promise.all([['areas','parkedCars'],['venues','venueCars'],['mirtskhulava','mirtskhulavaCars'],['m2','m2Cars']].map(async ([f,k])=>(await import('../site/'+f+'.js'))[k]))).flat();
const {walls:river}=await import('../site/data/river.js');
const {cuts}=await import('../site/metro.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8'), meta=JSON.parse(read('meta.json')), extras=JSON.parse(read('extras.json')), [out,mode]=process.argv.slice(2);
const T=new Terrain(meta,await unpack(read('terrain.txt')),await unpack(read('ground.txt'))), all=await unpack(read('roads.txt')), two=v=>Math.round(v*100)/100;
const roads=mode==='narrow' ? readRoads(all,'narrow') : settleRoads(T,readRoads(all));
const list=roads.map(r=>({k:r.k,id:r.id,one:r.one?1:0,own:r.surveyed||r.passage||r.setts?1:0,t:[r.t0?1:0,r.t1?1:0],wv:[...r.wv],br:[...r.br],c:Array.from(r.c,two),cut:r.corners?.map(c=>c[2].map(p=>p.map(two)))}));
const walls=[];
for(const i of meta.files.keys()) for(const c of readChunks(await unpack(read('b'+i+'.txt')),meta)) for(const b of c.b) {
  if(b.mh>=2.5 || HIDE.some(h=>(b.cx-h[0])**2+(b.cz-h[1])**2<h[2]**2)) continue;
  const place=r=>Array.from({length:r.length/2},(_,j)=>[two(c.ox+r[j*2]/10),two(c.oz+r[j*2+1]/10)]);
  walls.push(b.rings.map(place));
}
const {pos}=buildLandmarks(T,meta), low=[];
for(let i=0;i<pos.length;i+=9) {
  const y=[pos[i+1],pos[i+4],pos[i+7]], g=T.at(pos[i],pos[i+2]);
  if(Math.max(...y)>g+.45 && Math.min(...y)<g+5.2) low.push(pos[i],pos[i+2],pos[i+3],pos[i+5],pos[i+6],pos[i+8]);
}
if(mode!=='narrow') { // streets as they are drawn, with kerbs and rounded corners
  const drawn=[];
  for(const r of roads) if(r.k<4) {
    const d=buildRoads([[r,0,r.m-1]],T,0,0);
    for(let i=0;i<d.idx.length;i+=3) { const f=d.idx.subarray(i,i+3); if(!f.some(j=>d.inf[4*j+1]===6)) for(const j of f) drawn.push(d.pos[j*3],d.pos[j*3+2]); }
  }
  writeFileSync(out+'/drawn.bin',new Float32Array(drawn));
}
writeFileSync(out+'/low.bin',new Float32Array(low));
writeFileSync(out+'/transit.json',JSON.stringify({roads:list,walls,cars,cuts,names:JSON.parse(new TextDecoder().decode(await unpack(read('names.txt')))).names,
  river:river.map(w=>Array.from({length:w[2].length/5},(_,j)=>[w[2][j*5],w[2][j*5+1]])),fences:extras.walls.map(w=>w[2]),cross:extras.cross,trees:meta.trees}));
