// Node 22+. Use the viewer's vendored Three.js, so no install or server is needed.
import { register } from 'node:module';
import { readFileSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const three = new URL('../site/lib/three.module.min.js',import.meta.url);
const resolve = `export function resolve(s,c,next) {
  return s==='three' ? {url:${JSON.stringify(three.href)},shortCircuit:true} : next(s,c);
}`;
register('data:text/javascript,'+encodeURIComponent(resolve));
const {unpack,Terrain,readChunks,readRoads,buildRoads,buildSquares,buildChunk} = await import('../site/geo.js');
const {buildLandmarks,HIDE,PLACES} = await import('../site/landmarks.js');
const {attributes} = await import('../site/data/mapped.js');
const read = f => readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8');
const meta = JSON.parse(read('meta.json'));
const terrain = await unpack(read('terrain.txt'));
assert.equal(terrain.byteLength,meta.nx*meta.nz*2);
const T = new Terrain(meta,terrain);
const output = process.argv[2];
const hidden = b => HIDE.some(([x,z,r]) => Math.hypot(b.cx-x,b.cz-z)<r);
const buildings = [];
let count=0, matches=0;
for(const [i,n] of meta.files.entries()){
  const before=count;
  for(const c of readChunks(await unpack(read('b'+i+'.txt')),meta)){
    count+=c.b.length;
    for(const b of c.b){
      if(b.color || b.shape) matches++;
      if(output && !hidden(b)) buildings.push([b.gd+b.h,b.mh,...b.rings.map(r =>
        Array.from(r,(v,j) => (j%2?c.oz:c.ox)+v/10))]);
    }
    for(const lite of [true,false]){
      const d=buildChunk(c,hidden,[],lite);
      assert(d.idx.every(index=>index<d.pos.length/4));
    }
  }
  assert.equal(count-before,n);
}
assert.equal(count,meta.buildings);
assert.equal(matches,Object.values(attributes).reduce((n,a)=>n+Object.keys(a).length,0));
const roads=readRoads(await unpack(read('roads.txt')));
assert.equal(roads.length,meta.roads);
const fd=output && openSync(join(output,'surfaces.bin'),'w');
for(const r of roads){
  const d=buildRoads([[r,0,r.m-1]],T,0,0);
  assert(d.pos.every(Number.isFinite));
  if(!output) continue;
  const rows=[];
  for(let i=0;i<d.idx.length;i+=3){
    const face=d.idx.subarray(i,i+3);
    if(face.some(j=>d.inf[4*j+1]===6)) continue; // omit bridge piers and vertical sides
    for(const j of face) rows.push(...d.pos.subarray(j*3,j*3+3));
    rows.push(r.k);
  }
  writeSync(fd,new Float32Array(rows));
}
if(output){
  closeSync(fd);
  writeFileSync(join(output,'footprints.json'),JSON.stringify(buildings));
}
assert(buildSquares(T).pos.every(Number.isFinite));
const L=buildLandmarks(T,meta);
assert.equal(L.pos.length,L.mat.length);
assert.equal(L.pos.length,L.col.length);
for(const data of Object.values(L)) assert(data.every(Number.isFinite));
assert(PLACES.some(p=>p[0]==='Chronicle of Georgia' && p[1].includes('Tbilisi Reservoir Memorial')));
console.log({buildings:count,roads:roads.length,mappedStyles:matches,landmarkTriangles:L.pos.length/9});
