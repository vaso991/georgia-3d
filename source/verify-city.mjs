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
const {unpack,Terrain,readChunks,readRoads,buildRoads,buildSquares,buildFlat,buildChunk,eaveDrop,inPassage,inside,settle,settleRoads} = await import('../site/geo.js');
const {buildLandmarks,HIDE,PLACES} = await import('../site/landmarks.js');
const {metroWall,metroStep,cuts,nearestCuts,buildMetro}=await import('../site/metro.js');
const {stations,links,replace}=await import('../site/data/metro.js');
const {parkedCars,areaWalls}=await import('../site/areas.js');
const {replaced,rows}=await import('../site/data/stationareas.js');
const {replaced:venueShells,outlines:venueOutlines}=await import('../site/data/venues.js');
const {m2Cars,m2Shells,m2Walls,m2Places,complexes}=await import('../site/m2.js');
const {residences,residenceShells,residenceWalls,residencePlaces}=await import('../site/residences.js');
const {sights,sightShells,sightWalls,sightYards,sightPlaces,sightParts,buildSights,detailSights}=await import('../site/sights.js');
const {mirtskhulavaCars,mirtskhulavaShells,mirtskhulavaWalls,mirtskhulavaPlaces}=await import('../site/mirtskhulava.js');
const {buildVenues,venueList,venuePlaces,venueCars,venueWalls}=await import('../site/venues.js');
const {branches,replaced:bankShells}=await import('../site/data/banks.js');
const {buildBanks,bankPlaces,bankWalls,bankList}=await import('../site/banks.js');
const {attributes} = await import('../site/data/mapped.js');
const {passages,passageLinks} = await import('../site/data/passages.js');
const {oneways}=await import('../site/data/oneways.js');
const {replaced:oldInterchange,carriageways}=await import('../site/data/heroes.js');
const {inCutting}=await import('../site/heroes.js');
const {underpasses,inUnderpass,joinedRails,CLEAR:HEADROOM}=await import('../site/underpass.js');
const {models:schools,replaced:schoolShells,sites:schoolSites}=await import('../site/data/education.js');
const read = f => readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8');
const meta = JSON.parse(read('meta.json'));
const terrain = await unpack(read('terrain.txt'));
assert.equal(terrain.byteLength,meta.nx*meta.nz*2);
const T = new Terrain(meta,terrain,await unpack(read('ground.txt')));
const output = process.argv[2];
// Circles [x,z,r] sorted into 50 m squares, so that a point is compared only with those that can reach it.
const none=[], byPlace=list=>{
  const squares=new Map(), at=v=>Math.floor(v/50);
  for(const s of list) for(let i=at(s[0]-s[2]);i<=at(s[0]+s[2]);i++) for(let j=at(s[1]-s[2]);j<=at(s[1]+s[2]);j++) { const k=i*10000+j; if(!squares.has(k)) squares.set(k,[]); squares.get(k).push(s); }
  return (x,z)=>squares.get(at(x)*10000+at(z)) || none;
};
const hides=byPlace(HIDE), hidden = b => hides(b.cx,b.cz).some(([x,z,r]) => Math.hypot(b.cx-x,b.cz-z)<r);
const buildings = [];
let count=0, matches=0, opened=0;
const openings=[];
const {groceryReplacements}=await import('../site/data/grocers.js');
const replacements=new Set(), swaps=[...groceryReplacements,...replace,...[...replaced,...venueShells,...bankShells,...schoolShells].map(p=>[...p,.12])];
const swapsAt=byPlace(swaps);
for(const [i,n] of meta.files.entries()){
  const before=count;
  for(const c of readChunks(await unpack(read('b'+i+'.txt')),meta)){
    settle(T,c); count+=c.b.length;
    for(const b of c.b){
      if(b.color || b.shape) matches++;
      if(!b.mh && !T.wet(b.cx,b.cz)) for(let j=0,r=b.rings[0];j<r.length;j+=2) assert(b.h>=16 || b.gd+b.h-eaveDrop(b)-T.at(c.ox+r[j]/10,c.oz+r[j+1]/10)>0,'A roof below the ground at '+[b.cx,b.cz]);
      for(const spot of swapsAt(b.cx,b.cz)) {
        if(Math.abs(spot[0]-b.cx)<spot[2] && Math.hypot(spot[0]-b.cx,spot[1]-b.cz)<spot[2]) {
          assert(hidden(b) && !replacements.has(spot));
          replacements.add(spot);
        }
      }
      const place=r => Array.from(r,(v,j) => (j%2?c.oz:c.ox)+v/10);
      if(b.open) {
        opened++; openings.push([c,b]);
        assert(!hidden(b) && b.mh<2.5 && b.open.span.length);
        // Below an opening only the walls beside it stand on the ground.
        const corners=r=>r.filter((_,j)=>j%3<2);
        if(output) {
          const raised=b.open.span.reduce((low,s)=>Math.min(low,s[4]/10),1e9)-T.at(b.cx,b.cz);
          for(const r of b.open.low) { // Courtyard outlines run the other way and follow their building.
            let turn=0;
            for(let i=0,j=r.length-3;i<r.length;j=i,i+=3) turn+=r[j]*r[i+1]-r[i]*r[j+1];
            if(turn>0) buildings.push([b.gd+b.h,0,place(corners(r))]);
            else buildings.at(-1).push(place(corners(r)));
          }
          for(const s of b.open.span) buildings.push([b.gd+b.h,Math.max(2.5,raised),place(corners(s[6]))]);
        }
      } else if(output && !hidden(b)) buildings.push([b.gd+b.h,b.mh,...b.rings.map(place)]);
    }
    for(const lite of [true,false]){
      const d=buildChunk(c,hidden,[],lite);
      assert(d.idx.every(index=>index<d.pos.length/4));
    }
  }
  assert.equal(count-before,n);
}
assert.equal(replacements.size,swaps.length);
assert.equal(count,meta.buildings);
assert.equal(matches,Object.values(attributes).reduce((n,a)=>n+Object.keys(a).length,0));
const roads=settleRoads(T,readRoads(await unpack(read('roads.txt'))));
// Streets that come within `far` metres of a point, by their outlines.
for(const r of roads) { const b=r.box=[1e9,1e9,-1e9,-1e9]; for(let i=0;i<r.m;i++) { const x=r.c[i*3], z=r.c[i*3+2]; if(x<b[0]) b[0]=x; if(z<b[1]) b[1]=z; if(x>b[2]) b[2]=x; if(z>b[3]) b[3]=z; } }
const reach=(r,x,z,far)=>x>=r.box[0]-far && x<=r.box[2]+far && z>=r.box[1]-far && z<=r.box[3]+far;
const divided=oneways.reduce((n,r)=>n+r.length-2,0);
assert.equal(roads.length,meta.roads+divided-oldInterchange.length+carriageways.length+links.length+passageLinks.length+joinedRails);
// Heroes' Square: every carriageway runs on from another or ends at a street, nothing crosses the open
// cuttings, the street above a tunnel hides its roof, and decks clear the traffic below.
{
  const own=roads.filter(r=>r.surveyed), at=(r,i)=>[r.c[i*3],r.c[i*3+1],r.c[i*3+2]];
  assert.equal(own.length,carriageways.length);
  for(const r of own) {
    for(const i of [0,r.m-1]) { const [x,,z]=at(r,i); assert(roads.some(o=>o!==r && o.k<2 && Array.from({length:o.m},(_,j)=>Math.hypot(o.c[j*3]-x,o.c[j*3+2]-z)-Math.max(4.5,o.wv[j]/16+.5)).some(d=>d<0)),'A carriageway ends alone at '+[x,z]); }
    for(let i=0;i<r.m;i++) {
      const [x,y,z]=at(r,i);
      if(r.br[i]===3) assert(T.at(x,z)-y>6,'Tunnel roof above the ground at '+[x,z]);
      if(r.br[i]!==1 || y-T.at(x,z)<4.8) continue;
      for(const o of own) for(let j=1;j<o.m;j++) if(!o.br[j] && !o.br[j-1]) { const [X,,Z]=at(o,j); if(Math.hypot(X-x,Z-z)<4) assert(y-T.at(X,Z)>4.3,'Low deck at '+[x,z]); }
    }
  }
  for(const r of roads) if(r.k<5) for(let i=1;i<r.m;i++) if(!r.br[i] && !r.br[i-1]) for(let t=0;t<=1;t+=.1) {
    const [x,z]=[0,2].map(k=>r.c[i*3-3+k]*(1-t)+r.c[i*3+k]*t);
    assert(!inCutting(x,z) || r.surveyed && [r.br[i-2],r.br[i+1]].includes(2),'A road crosses an open cutting at '+[x,z]);
  }
}
// Railways below a street: nothing crosses the open cuttings, trains have room, and the rails meet the ground outside.
for(const r of roads) if(r.k<5) for(let i=1;i<r.m;i++) if(reach(r,4752,6060,90) || reach(r,3803,5341,100)) for(let t=0;t<=1;t+=.1) {
  const [x,z]=[0,2].map(k=>r.c[i*3-3+k]*(1-t)+r.c[i*3+k]*t); assert(!inUnderpass(x,z),'A road crosses a railway cutting at '+[x,z]);
}
for(const o of underpasses) {
  const [a,b]=o.mouths; for(let t=.12;t<=.88;t+=.04) { const x=a[0]+(b[0]-a[0])*t, z=a[1]+(b[1]-a[1])*t, y=o.y[0]+(o.y[1]-o.y[0])*t; assert(T.at(x,z)-y>HEADROOM+.1,'Low passage at '+[x,z,T.at(x,z)-y]); }
}
for(const r of roads) if(r.k===5) for(let i=1;i<r.m;i++) if((r.br[i]===2)!==(r.br[i-1]===2)) assert(Math.abs(r.c[i*3+1]-r.c[i*3-2])<1.2,'Rails step at '+[r.c[i*3],r.c[i*3+2]]);
// Tracks and streets that cross on two levels leave room for whatever passes below, and no track runs inside the ground.
{
  const cells=new Map, G=40, cell=v=>Math.floor(v/G); let two=0;
  roads.forEach(r=>{ if(r.k<4) for(let j=1;j<r.m;j++) for(let u=cell(Math.min(r.c[j*3-3],r.c[j*3]));u<=cell(Math.max(r.c[j*3-3],r.c[j*3]));u++) for(let v=cell(Math.min(r.c[j*3-1],r.c[j*3+2]));v<=cell(Math.max(r.c[j*3-1],r.c[j*3+2]));v++) { const k=u+','+v; (cells.get(k) ?? cells.set(k,[]).get(k)).push([r,j]); } });
  for(const q of roads) if(q.k===5) for(let i=1;i<q.m;i++) {
    const [ax,az]=[q.c[i*3-3],q.c[i*3-1]], [dx,dz]=[q.c[i*3]-ax,q.c[i*3+2]-az];
    if(q.solid) assert(q.c[i*3+1]>T.at(q.c[i*3],q.c[i*3+2])-.05 || q.br[i]===2 && inUnderpass(q.c[i*3],q.c[i*3+2],30),'A track inside the ground at '+[q.c[i*3],q.c[i*3+2]]);
    for(let u=cell(Math.min(ax,ax+dx));u<=cell(Math.max(ax,ax+dx));u++) for(let v=cell(Math.min(az,az+dz));v<=cell(Math.max(az,az+dz));v++) for(const [r,j] of cells.get(u+','+v) ?? []) {
      const bx=r.c[j*3-3], bz=r.c[j*3-1], ex=r.c[j*3]-bx, ez=r.c[j*3+2]-bz, D=dx*ez-dz*ex, t=((bx-ax)*ez-(bz-az)*ex)/D, s=((bx-ax)*dz-(bz-az)*dx)/D;
      if(!(t>=0 && t<=1 && s>=0 && s<=1)) continue;
      const gap=q.c[i*3-2]*(1-t)+q.c[i*3+1]*t-r.c[j*3-2]*(1-s)-r.c[j*3+1]*s, at=[ax+dx*t,az+dz*t].map(Math.round);
      assert(Math.abs(gap)<.6 || gap>4.9 || gap<-5.4,'A street and a track '+gap.toFixed(1)+' m apart at '+at); if(Math.abs(gap)>4) two++;
    }
  }
  assert(two>=90,'Only '+two+' tracks cross a street on two levels');
}
// Every street that runs through a building keeps a full opening over its middle.
for(const r of roads) if(r.passage) for(let i=0;i<=20;i++) {
  const n=(r.m-1)*3, x=r.c[0]+(r.c[n]-r.c[0])*i/20, z=r.c[2]+(r.c[n+2]-r.c[2])*i/20;
  for(const [c,b] of openings) {
    const X=(x-c.ox)*10, Z=(z-c.oz)*10;
    if(X<b.box[0] || X>b.box[2] || Z<b.box[1] || Z>b.box[3]) continue;
    if(inside(b.rings[0],X,Z) && !b.rings.slice(1).some(h=>inside(h,X,Z))) assert(inPassage(b,X,Z),'A walker is stopped at '+[x,z]);
  }
}
assert.equal(opened,Object.values(passages).reduce((n,a)=>n+Object.keys(a).length,0));
assert.equal(stations.length,23);
assert.deepEqual([1,2].map(line=>stations.filter(st=>st.line===line).length),[16,7]);
const approaches=buildFlat(T,{cross:[],pitch:[],pave:[]});
assert(approaches.idx.length>0 && approaches.idx.every(i=>i<approaches.pos.length/3));
assert(approaches.pos.every(Number.isFinite));
assert.equal(new Set(stations.flatMap(s=>s.entries.map(e=>e[0]))).size,52);
for(const station of stations){
  assert(station.entries.length && PLACES.some(p=>p[9]===station));
  for(const [,x,z,a,kind,w,turn,distance] of station.entries) {
    assert(w>0 && distance>=5 && Number.isFinite(turn));
    const d=Math.min(10,distance);
    assert(!metroWall(x+Math.sin(a+turn)*d,z+Math.cos(a+turn)*d),station.name);
    assert(['hall','portal','covered','stairs','gate','court','ramp','bridge'].includes(kind));
    assert(Number.isFinite(a) && Number.isFinite(T.at(x,z)));
    assert(x>T.x0 && x<T.x1 && z>T.z0 && z<T.z1);
    if(kind!=='stairs' && kind!=='covered') continue;
    // Each open stair has a ground opening, steps that descend, solid sides,
    // and no carriageway running across the opening.
    const at=(u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v];
    assert(nearestCuts(x,z,8).some(c=>c[0]===x && c[1]===z),station.name);
    assert(metroStep(...at(0,-5))[2]>metroStep(...at(0,-1))[2] && !metroStep(...at(0,1)));
    assert(metroWall(...at(w/2-.15,-3)) && !metroWall(...at(0,-3)),station.name);
    for(const r of roads) if(r.k<3 && reach(r,x,z,210)) for(let i=1;i<r.m;i++) for(const v of [0,-3,-6]) {
      const [X,Z]=at(0,v), ax=r.c[3*i-3], az=r.c[3*i-1], dx=r.c[3*i]-ax, dz=r.c[3*i+2]-az;
      if(Math.abs(ax-X)>200 || Math.abs(az-Z)>200) continue;
      const t=Math.max(0,Math.min(1,((X-ax)*dx+(Z-az)*dz)/(dx*dx+dz*dz||1)));
      assert(Math.hypot(ax+t*dx-X,az+t*dz-Z)>(r.wv[i-1]*(1-t)+r.wv[i]*t)/16,station.name+' stair under a road');
    }
  }
}
assert.equal(cuts.length,3+stations.flatMap(s=>s.entries).filter(e=>e[4]==='stairs'||e[4]==='covered').length);
{
  const {Kit}=await import('../site/landmarks.js'), kit=new Kit(T);
  buildMetro(kit,T);
  for(const values of [kit.pos,kit.col,kit.mat,kit.gpos]) assert(values.length && values.every(Number.isFinite));
}
// Restaurants and shopping centres build cleanly and can be found by name.
{
  const {Kit}=await import('../site/landmarks.js'), kit=new Kit(T);
  buildVenues(kit,T);
  for(const values of [kit.pos,kit.col,kit.mat]) assert(values.length && values.every(Number.isFinite));
  assert.equal(new Set(venuePlaces.map(p=>p[0])).size,venuePlaces.length);
  for(const [name,ka] of [['goodwill','გუდვილი'],['agrohub','აგროჰაბი']]) {
    const shops=venueList(name);
    assert.equal(shops.length,7);
    assert.deepEqual(venueList(ka),shops);
    for(const [title,,x,z,,,,a] of shops) {
      assert(metroWall(x+.2*Math.sin(a),z+.2*Math.cos(a)),title+' missing shop wall');
      assert(!metroWall(x+2*Math.sin(a),z+2*Math.cos(a)),title+' entrance obstructed');
    }
  }
  for(const brand of ['McDonald’s','KFC','Wendy’s']) assert(venuePlaces.filter(p=>p[0].startsWith(brand)).length>8);
  for(const p of venuePlaces) assert(PLACES.includes(p) && p[2]>T.x0 && p[2]<T.x1 && p[3]>T.z0 && p[3]<T.z1);
  for(const [name,ring] of Object.entries(venueOutlines)) {
    if(name==='mRustaveli') continue; // Keeps its mapped walls.
    for(const r of roads) if(r.k<3 && ring.some(([x,z])=>reach(r,x,z,400))) for(let i=1;i<r.m;i++) {
      if(r.br[i] || r.br[i-1]) continue;
      for(const [x,z] of ring) {
        const ax=r.c[3*i-3], az=r.c[3*i-1];
        if(Math.abs(ax-x)>400 || Math.abs(az-z)>400) continue;
        const dx=r.c[3*i]-ax, dz=r.c[3*i+2]-az, t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
        assert(Math.hypot(ax+t*dx-x,az+t*dz-z)>(r.wv[i-1]*(1-t)+r.wv[i]*t)/16,`${name} stands on a road at ${x},${z}`);
      }
    }
  }
}
// Bank branches build cleanly, can be found by name and do not cover one another.
{
  const {Kit}=await import('../site/landmarks.js'), kit=new Kit(T);
  buildBanks(kit,T);
  for(const values of [kit.pos,kit.col,kit.mat]) assert(values.length && values.every(Number.isFinite));
  assert.equal(new Set(branches.map(b=>b[0])).size,branches.length);
  assert.equal(new Set(bankPlaces.map(p=>p[0])).size,branches.length);
  for(const p of bankPlaces) assert(PLACES.includes(p) && p[2]>T.x0 && p[2]<T.x1 && p[3]>T.z0 && p[3]<T.z1);
  const georgia=bankList('bank of georgia',PLACES), tbc=bankList('tbc',PLACES);
  assert(georgia.length>80 && tbc.length>60 && bankList('bank',PLACES).length===georgia.length+tbc.length);
  assert(bankWalls.every(w=>w.flat().every(Number.isFinite)));
  const local=([,,x,z,a],X,Z)=>[Math.cos(a)*(X-x)-Math.sin(a)*(Z-z),Math.sin(a)*(X-x)+Math.cos(a)*(Z-z)];
  for(const b of branches) {
    const [id,,x,z,a,w]=b, door=[x+Math.sin(a),z+Math.cos(a)];
    for(const o of branches) if(o!==b && Math.hypot(o[2]-x,o[3]-z)<60 && Math.cos(o[4]-a)>.5) {
      const [u,v]=local(o,x,z); assert(Math.abs(v)>1.5 || Math.abs(u)>(w+o[5])/2-.3,`${id} covers ${o[0]}`);
    }
    for(const r of roads) if(r.k<3 && reach(r,x,z,400)) for(let i=1;i<r.m;i++) {
      if(r.br[i] || r.br[i-1]) continue;
      const ax=r.c[3*i-3], az=r.c[3*i-1];
      if(Math.abs(ax-x)>400 || Math.abs(az-z)>400) continue;
      const dx=r.c[3*i]-ax, dz=r.c[3*i+2]-az, t=Math.max(0,Math.min(1,((door[0]-ax)*dx+(door[1]-az)*dz)/(dx*dx+dz*dz||1)));
      // The mapped house on Dusheti Street stands at the kerb.
      assert(Math.hypot(ax+t*dx-door[0],az+t*dz-door[1])>(r.wv[i-1]*(1-t)+r.wv[i]*t)/16-(id==='BEXP259'?1.6:0),`door of ${id} opens onto a road`);
    }
  }
}
// Vehicles in the station and shopping yards stay clear of carriageways and walls.
{
  assert(parkedCars.length>100 && venueCars.length>500 && [...areaWalls,...venueWalls].every(w=>w.length>3 && w.flat().every(Number.isFinite)));
  const parked=[...parkedCars,...venueCars,...mirtskhulavaCars,...m2Cars].map(([x,z,a])=>[x,z,a,2]);
  for(const [kind,x0,z0,x1,z1,a,n] of rows) if(kind!=='car') for(let i=0;i<n;i++) {
    const t=n>1?i/(n-1):0; parked.push([x0+(x1-x0)*t,z0+(z1-z0)*t,a,kind==='coach'?5.5:kind==='bus'?6:2.6]);
  }
  const near=roads.filter(r=>r.k<3);
  for(const [x,z,a,half] of parked) for(const d of [-half,0,half]) {
    const X=x+Math.sin(a)*d, Z=z+Math.cos(a)*d;
    assert(!metroWall(X,Z),`vehicle in a wall at ${X},${Z}`);
    for(const r of near) if(reach(r,X,Z,300)) for(let i=1;i<r.m;i++) {
      const ax=r.c[3*i-3], az=r.c[3*i-1];
      if(Math.abs(ax-X)>300 || Math.abs(az-Z)>300) continue;
      const dx=r.c[3*i]-ax, dz=r.c[3*i+2]-az, t=Math.max(0,Math.min(1,((X-ax)*dx+(Z-az)*dz)/(dx*dx+dz*dz||1)));
      assert(Math.hypot(ax+t*dx-X,az+t*dz-Z)>(r.wv[i-1]*(1-t)+r.wv[i]*t)/16,`vehicle on a road at ${X},${Z}`);
    }
  }
}
// Rustaveli's two directions should share the same elevation at each
// cross-section. Check the terrain, then the actual road mesh at the median.
for(let s=-80;s<=80;s+=5){
  const x=-1736.4+s*.515/1.12482, z=3650+s/1.12482;
  const y=offset=>T.at(x+offset/1.12482,z-offset*.515/1.12482);
  assert(Math.abs(y(-4.75)-y(4.75))<.01);
}
const {Matrix4,Vector3}=await import('three');
const {recordSurface,surfaceHeight,fitCar,carShape,crossingSampler}=await import('../site/vehicles.js');
const pose=new Matrix4(), tyre=new Vector3();
for(const detail of [false,true]){
  const {position,part,normal}=carShape(detail).attributes;
  assert.equal(position.count,part.count);
  assert(position.array.every(Number.isFinite));
  for(let j=0;j<normal.count;j++) assert(tyre.fromBufferAttribute(normal,j).length()>.99);
}
// A banked incline with a translated chunk origin. Both headings should
// keep all four contacts on the same plane without mirroring the car.
const incline={k:1,m:2};
recordSurface(incline,0,[-5,8,-5,5,9,-5,5,12,5,-5,11,5],[0,1,2,0,2,3],0,400,-600);
for(const dir of [-1,1]){
  assert(fitCar(pose,incline,0,400,-600,0,dir));
  assert(Math.abs(pose.determinant()-1)<1e-6);
  for(const x of [-.78,.78]) for(const z of [-1.34,1.34]){
    tyre.set(x,0,z).applyMatrix4(pose);
    assert(Math.abs(tyre.y-.01-surfaceHeight(incline,0,tyre.x,tyre.z))<1e-5);
  }
}
assert(!fitCar(pose,incline,0,405,-600,0,1));
incline.c=[400,10,-600];
const cross=[[400,-600,0,7]];
const slope={at:(x,z)=>9.6+.1*(x-400)+.3*(z+600)};
const stripes=buildFlat(slope,{cross,pitch:[]},crossingSampler([incline],cross));
assert(stripes.idx.length>0 && stripes.idx.every(i=>i<stripes.pos.length/3));
for(let i=0;i<stripes.pos.length;i+=3){
  const [x,y,z]=stripes.pos.subarray(i,i+3);
  assert(Math.abs(y-slope.at(x,z)-.435)<.0001);
}
let steep=0,bridges=0, maxGap=0;
const median=[];
const fd=output && openSync(join(output,'surfaces.bin'),'w');
for(const r of roads){
  const d=buildRoads([[r,0,r.m-1]],T,0,0,recordSurface);
  if(r.deck){
    for(let i=0;i<r.m-1;i++){
      const a=i*3, dx=r.c[a+3]-r.c[a], dz=r.c[a+5]-r.c[a+2], len=Math.hypot(dx,dz);
      const bridge=r.br[i] && r.br[i+1];
      if(len<5 || (!bridge && Math.abs(r.c[a+4]-r.c[a+1])<.08*len)) continue;
      if(!fitCar(pose,r,i,r.c[a]+dx/2,r.c[a+2]+dz/2,dx/len,dz/len)) continue;
      assert(Math.abs(pose.determinant()-1)<1e-6);
      for(const x of [-.78,.78]) for(const z of [-1.34,1.34]){
        tyre.set(x,0,z).applyMatrix4(pose);
        const gap=tyre.y-surfaceHeight(r,i,tyre.x,tyre.z);
        maxGap=Math.max(maxGap,Math.abs(gap));
        assert(Math.abs(gap)<.18,'Tyre clearance '+gap+' at '+tyre.toArray());
      }
      if(bridge) bridges++; else steep++;
    }
    delete r.deck;
  }
  assert(d.pos.every(Number.isFinite));
  assert.equal(d.inf.length/4,d.pos.length/3);
  assert.equal(d.siz.length/2,d.pos.length/3);
  assert(d.idx.every(j=>j<d.pos.length/3));
  if(r.k===0 && r.one) {
    const samples=[];
    for(let j=0;j<d.pos.length/3;j++){
      if(d.inf[j*4]!==-1) continue;
      const x=d.pos[j*3], y=d.pos[j*3+1], z=d.pos[j*3+2];
      if(Math.abs(z-3650)<90 && Math.abs(x+1736.4-.515*(z-3650))<1)
        samples.push([z,y]);
    }
    if(samples.length>8) median.push(samples.sort((a,b)=>a[0]-b[0]));
  }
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
console.log({steep,bridges,maxGap});
{ // The Mtkvari and its embankment walls.
  const {walls}=await import('../site/data/river.js'), {wallCells,buildWalls}=await import('../site/embankment.js');
  let metres=0, drop=0;
  for(const [,land,p] of walls) for(let i=5;i<p.length;i+=5) {
    const dx=p[i]-p[i-5], dz=p[i+1]-p[i-4], l=Math.hypot(dx,dz), x=(p[i]+p[i-5])/2, z=(p[i+1]+p[i-4])/2; if(l<4) continue; metres+=l;
    for(let k=0;k<2;k++) assert(p[i-3+k*5]-p[i-2+k*5]>1,'Wall top above the river at '+[x,z]);
    if(T.wet(x-dz/l*land*3,z+dx/l*land*3)) drop+=l;
  }
  assert(metres>22000 && drop<metres*.02,'Dry land behind '+metres+' m of wall, except '+drop);
  for(const list of wallCells(500).values()) assert(buildWalls(list,()=>false).pos.every(Number.isFinite));
  const water=T.water(); assert(water.pos.every(Number.isFinite) && water.idx.every(i=>i<water.pos.length/3));
  let under=0;
  for(const r of roads) if(r.k<3) for(let i=0;i<r.m;i++) if(!r.br[i] && T.wet(r.c[i*3],r.c[i*3+2])) { under++; if(under<20) console.log('Street under water',r.k,r.c[i*3]|0,r.c[i*3+2]|0); }
  console.log({wallMetres:Math.round(metres),drop:Math.round(drop),under});
}
assert(steep>0 && bridges>0);
assert.equal(median.length,2);
for(const [z,y] of median[0]) {
  const j=median[1].findIndex(p=>p[0]>=z);
  if(j<1) continue;
  const [za,ya]=median[1][j-1], [zb,yb]=median[1][j];
  const gap=Math.abs(y-(ya+(yb-ya)*(z-za)/(zb-za)));
  assert(gap<.08, 'Median gap at z='+z+' is '+gap+' m');
}
if(output){
  closeSync(fd);
  writeFileSync(join(output,'footprints.json'),JSON.stringify(buildings));
}
assert(buildSquares(T).pos.every(Number.isFinite));
{
  const {squarePlaces}=await import('../site/freedom.js');
  const {squareReplacements}=await import('../site/data/freedom.js');
  for(const place of squarePlaces) assert(PLACES.includes(place));
  for(const [cx,cz] of squareReplacements) assert(hidden({cx,cz}));
  for(const [x,z] of [[-1595,4054],[-1546,3934],[-1546,3978],[-1510,3961],[-1515.5,3972.2]])
    assert(metroWall(x,z), 'Missing Freedom Square wall at '+[x,z]);
  for(const [x,z] of [[-1581,4054],[-1546,3983],[-1522,3974],[-1509,3969]])
    assert(!metroWall(x,z), 'Blocked Freedom Square path at '+[x,z]);
}
{
  const {markets}=await import('../site/data/markets.js');
  const {marketPlaces,marketList}=await import('../site/markets.js');
  const {marketWall,marketPaving}=await import('../site/market-grid.js');
  assert.equal(new Set(marketPlaces.map(p=>p[0])).size,markets.length);
  assert.equal(new Set(markets.map(r=>r[10])).size,markets.length);
  assert(marketPaving.flat(3).every(Number.isFinite));
  for(const [brand,ka] of [['spar','სპარი'],['2 nabiji','ორი ნაბიჯი'],['nikora','ნიკორა'],['libre','ლიბრე']]) {
    const shops=marketList(brand);
    assert(shops.length>150);
    assert.deepEqual(marketList(ka),shops);
    assert(shops.every(p=>PLACES.includes(p)));
  }
  assert(marketList('nikora 985').some(p=>p[0].includes('Lermontov')));
  for(const q of ['nikora xl','ნიკორა xl']) assert.equal(marketList(q).length,7);
  for(const [,x,z,a,w,h,d,side,,,id] of markets) {
    assert(w>2 && h>2 && d>=5 && Math.abs(side)<1,id);
    assert(marketWall(x+.2*Math.sin(a),z+.2*Math.cos(a)),id);
    assert(!metroWall(x+1.1*Math.sin(a),z+1.1*Math.cos(a)),id);
  }
}
{
  const {pharmacies}=await import('../site/data/pharmacies.js');
  const {markets}=await import('../site/data/markets.js');
  const {pharmacyPlaces,pharmacyList}=await import('../site/pharmacies.js');
  const {marketWall}=await import('../site/market-grid.js');
  assert.equal(new Set(pharmacyPlaces.map(p=>p[0])).size,pharmacies.length);
  assert.equal(new Set(pharmacies.map(r=>r[10])).size,pharmacies.length);
  for(const [brand,ka,n] of [['pharmadepot','ფარმადეპო',150],['psp','პსპ',130],['aversi','ავერსი',150],['gpc','ჯიპისი',70],['impex','იმპექსი',30]]) {
    const shops=pharmacyList(brand);
    assert(shops.length>=n,brand);
    assert.deepEqual(pharmacyList(ka),shops);
    assert(shops.every(p=>PLACES.includes(p)));
  }
  assert.equal(pharmacyList('აფთიაქი').length,pharmacies.length);
  for(const [,x,z,a,w,h,d,side,,,id] of pharmacies) {
    assert(w>2 && h>2 && d>=5 && Math.abs(side)<1,id);
    assert(marketWall(x+.2*Math.sin(a),z+.2*Math.cos(a)),id);
    assert(!metroWall(x+1.1*Math.sin(a),z+1.1*Math.cos(a)),id);
    for(const [,X,Z,A,W] of markets) if(Math.abs(X-x)<12 && Math.abs(Z-z)<12 && Math.cos(A-a)>.99)
      assert(Math.abs((X-x)*Math.sin(a)+(Z-z)*Math.cos(a))>.4 || Math.abs((X-x)*Math.cos(a)-(Z-z)*Math.sin(a))>(w+W)/2-.05,id);
  }
}
{
  const {supermarkets}=await import('../site/data/supermarkets.js');
  const {pharmacies}=await import('../site/data/pharmacies.js');
  const {markets}=await import('../site/data/markets.js');
  const {supermarketPlaces,supermarketList}=await import('../site/supermarkets.js');
  const {venueList}=await import('../site/venues.js');
  const {marketWall}=await import('../site/market-grid.js');
  assert.equal(new Set(supermarketPlaces.map(p=>p[0])).size,supermarkets.length);
  assert.equal(new Set(supermarkets.map(r=>r[10])).size,supermarkets.length);
  for(const [brand,ka,n] of [['clean house','სუფთა სახლი',100],['gvirila','გვირილა',80],['magniti','მაგნიტი',60],['carrefour','კარფური',55],['carrefour city','კარფური სითი',38],['carrefour market','კარფური მარკეტი',10],['europroduct','ევროპროდუქტი',3]]) {
    const shops=supermarketList(brand);
    assert(shops.length>=n,brand);
    assert.deepEqual(supermarketList(ka),shops);
    assert(shops.every(p=>PLACES.includes(p)));
  }
  assert(venueList('carrefour').some(p=>p[0]==='East Point'));
  // Branches added from Google Maps keep the listed point in their ID; the front stays close to it.
  const added=[...markets,...pharmacies,...supermarkets].filter(r=>r[10][0]==='g');
  assert.equal(added.length,284);
  // 2 Nabiji branches from the chain's own list do the same.
  const listed=markets.filter(r=>r[10][0]==='c');
  assert.equal(listed.length,72);
  assert(listed.every(r=>r[0]===1));
  for(const r of [...added,...listed]) { const [X,Z]=r[10].slice(1).split('_').map(Number); assert(Math.hypot(r[1]-X,r[2]-Z)<30,r[10]); }
  for(const [i,[,x,z,a,w,h,d,side,,,id]] of supermarkets.entries()) {
    assert(w>2 && h>2 && d>=5 && Math.abs(side)<1,id);
    assert(marketWall(x+.2*Math.sin(a),z+.2*Math.cos(a)),id);
    assert(!metroWall(x+1.1*Math.sin(a),z+1.1*Math.cos(a)),id);
    for(const [,X,Z,A,W] of [...markets,...pharmacies,...supermarkets.slice(i+1)]) if(Math.abs(X-x)<12 && Math.abs(Z-z)<12 && Math.cos(A-a)>.99)
      assert(Math.abs((X-x)*Math.sin(a)+(Z-z)*Math.cos(a))>.4 || Math.abs((X-x)*Math.cos(a)-(Z-z)*Math.sin(a))>(w+W)/2-.05,id);
  }
}
{
  const {stations,forecourts,replaced}=await import('../site/data/fuel.js');
  const {fuelPlaces,fuelList,fuelWall}=await import('../site/fuel.js');
  assert.equal(new Set(fuelPlaces.map(p=>p[0])).size,stations.length);
  assert.equal(new Set(stations.map(r=>r[10])).size,stations.length);
  assert.equal(forecourts.length,stations.length);
  for(const [x,z] of replaced) assert(hidden({cx:x,cz:z}),'Canopy shell '+[x,z]);
  for(const [brand,ka,n] of [['gulf','გალფი',38],['wissol','ვისოლი',30],['socar','სოკარი',30],['rompetrol','რომპეტროლი',27],['lukoil','ლუკოილი',17],['portal','პორტალი',17],['connect','ქონექთი',22],['neogas','ნეოგაზი',5],['frego','ფრეგო',3]]) {
    const found=fuelList(brand);
    assert(found.length>=n,brand);
    assert.deepEqual(fuelList(ka),found);
    assert(found.every(p=>PLACES.includes(p)));
  }
  for(const q of ['petrol station','gas station','ბენზინგასამართი']) assert.equal(fuelList(q).length,stations.length);
  for(const [,,,,,,,,,,id,,canopies,totem] of stations) {
    assert(canopies.length,id);
    for(const [ring,islands,columns] of canopies) {
      assert(ring.length>3 && islands.length+columns.length>0,id);
      for(const [x,z] of islands) assert(fuelWall(x,z) && !metroWall(x,z),id);
    }
    if(totem) assert(!metroWall(totem[0],totem[1]),id);
  }
}
{
  const {fastfood}=await import('../site/data/fastfood.js');
  const {supermarkets}=await import('../site/data/supermarkets.js');
  const {pharmacies}=await import('../site/data/pharmacies.js');
  const {markets}=await import('../site/data/markets.js');
  const {fastfoodPlaces,fastfoodList}=await import('../site/fastfood.js');
  const {venueList}=await import('../site/venues.js');
  const {marketWall}=await import('../site/market-grid.js');
  assert.equal(new Set(fastfoodPlaces.map(p=>p[0])).size,fastfood.length);
  for(const [brand,ka,n] of [['subway','საბვეი',14],['dunkin','დანკინი',40],['smart','სმარტი',17]]) {
    const shops=fastfoodList(brand);
    assert(shops.length>=n,brand);
    assert.deepEqual(fastfoodList(ka),shops);
    assert(shops.every(p=>PLACES.includes(p)));
  }
  assert.deepEqual(fastfoodList('dunkin’'),fastfoodList('dunkin'));
  assert(venueList('wendys').some(p=>p[0].endsWith('Balanchine Street')) && venueList('subway').some(p=>p[0].endsWith('Balanchine Street')));
  for(const q of ['subway','dunkin']) assert(venueList(q).some(p=>p[0]==='East Point'));
  for(const [i,[,x,z,a,w,h,d,side,,,id]] of fastfood.entries()) {
    assert(w>2 && h>2 && d>=5 && Math.abs(side)<1,id);
    assert(marketWall(x+.2*Math.sin(a),z+.2*Math.cos(a)),id);
    assert(!metroWall(x+1.1*Math.sin(a),z+1.1*Math.cos(a)),id);
    for(const [,X,Z,A,W] of [...markets,...pharmacies,...supermarkets,...fastfood.slice(i+1)]) if(Math.abs(X-x)<12 && Math.abs(Z-z)<12 && Math.cos(A-a)>.99) {
      const u=(X-x)*Math.cos(a)-(Z-z)*Math.sin(a), v=(X-x)*Math.sin(a)+(Z-z)*Math.cos(a);
      assert(Math.abs(v)>.35 || Math.abs(u)>(w+W)/2-.02,'Overlapping fronts '+id);
    }
  }
}
{
  const {embassyPlaces,embassyShells,embassyWalls,embassyWallAt}=await import('../site/embassy.js');
  for(const [x,z] of embassyShells) assert(hidden({cx:x,cz:z}),'Embassy shell '+[x,z]);
  for(const ring of embassyWalls) assert(metroWall(ring.reduce((s,p)=>s+p[0],0)/ring.length,ring.reduce((s,p)=>s+p[1],0)/ring.length),'Embassy wall');
  assert(PLACES.includes(embassyPlaces[0]));
  const lines=JSON.parse(read('extras.json')).walls.map(w=>w[2]).filter(p=>embassyWallAt(p,-6400));
  assert.equal(lines.length,3);
  // Mapped drives and the footpath to the visitor building stay walkable.
  for(const [x,z] of [[-3705,-6464.5],[-3617,-6410.5],[-3743,-6426],[-3724,-6396],[-3586,-6508],[-3580,-6515]]) assert(!metroWall(x,z),'Embassy path '+[x,z]);
}
{ // The Tiger and the Youth: the block stops walkers, the plaza round it stays open.
  const {tigerSpot:[x,z],tigerWall}=await import('../site/monuments.js');
  assert(PLACES.some(p=>p[0]==='The Tiger and the Youth' && p[2]===x && p[3]===z));
  assert(tigerWall(x,z) && tigerWall(x+1.7,z-.45) && !tigerWall(x+3,z) && !tigerWall(x,z-2.5));
}
{ // m² at Mirtskhulava: replaced outlines are hidden, walls stop walkers, the drives stay open.
  for(const [x,z] of mirtskhulavaShells) assert(hidden({cx:x,cz:z}),'Mirtskhulava shell '+[x,z]);
  assert.equal(mirtskhulavaWalls.length,11);
  for(const p of mirtskhulavaPlaces) assert(PLACES.includes(p));
  for(const [x,z] of [[-3917.2,-1710.5],[-3843,-1725.7],[-3890,-1764.4],[-3863,-1770.6],[-3914,-1680],[-3815,-1740]]) assert(!metroWall(x,z),'Mirtskhulava drive '+[x,z]);
}
{ // The other m² complexes: replaced outlines are hidden, and nobody walks through the new walls.
  for(const [x,z] of m2Shells) assert(hidden({cx:x,cz:z}),'m² shell '+[x,z]);
  assert.equal(complexes.length,18); assert.equal(m2Places.length,18);
  for(const p of m2Places) assert(PLACES.includes(p) && p.slice(2,5).every(Number.isFinite),p[0]);
  for(const ring of m2Walls) { assert(ring.length>3 && ring.flat().every(Number.isFinite)); }
}
{ // Archi, Lisi Development, Anagi Development and Domus.
  for(const [x,z] of residenceShells) assert(hidden({cx:x,cz:z}),'Residence shell '+[x,z]);
  assert.equal(residences.length,73); assert.equal(residencePlaces.length,73); assert.equal(new Set(residencePlaces.map(p=>p[0])).size,73);
  for(const p of residencePlaces) assert(PLACES.includes(p) && p.slice(2,5).every(Number.isFinite),p[0]);
  for(const c of residences) for(const o of c.towers) assert(o.ring?.length>3 && o.ring.flat().every(Number.isFinite),c.id);
  for(const ring of residenceWalls) assert(ring.length>3 && ring.flat().every(Number.isFinite));
}
{ // Bus stops and lanes: every stop stands off the streets, platforms included, and the paint lies on them.
  const {busStops,stopForms,stopPlaces,stopList,paintCells,busLanesOf,besideBus,noParking}=await import('../site/transit.js');
  const {busSides,lines,words}=await import('../site/data/transit.js');
  const {buildPaint}=await import('../site/geo.js');
  assert(busStops.length>2300 && lines.length>600 && words.length>600);
  assert.equal(new Set(busStops.map(s=>s[6])).size,busStops.length);
  assert(stopPlaces.every(p=>p[0] && p.slice(2,5).every(Number.isFinite) && Number.isFinite(p[7])));
  const squares=new Map(), at=(x,z)=>Math.floor(x/40)+','+Math.floor(z/40);
  for(const s of busStops) { const k=at(s[0],s[1]); if(!squares.has(k)) squares.set(k,[]); squares.get(k).push(s); }
  let near=0;
  for(const r of roads) if(r.k<4) for(let i=1;i<r.m;i++) {
    const ax=r.c[i*3-3], az=r.c[i*3-1], ex=r.c[i*3]-ax, ez=r.c[i*3+2]-az, l=ex*ex+ez*ez; if(!l) continue;
    const seen=new Set(); for(let t=0;t<=1;t+=Math.min(1,20/Math.sqrt(l))) for(const a of [-40,0,40]) for(const b of [-40,0,40]) seen.add(at(ax+ex*t+a,az+ez*t+b));
    for(const k of seen) for(const [x,z,,form,,,code] of squares.get(k)??[]) {
      const t=((x-ax)*ex+(z-az)*ez)/l; if(t<0 || t>1) continue;
      const half=(r.wv[i-1]*(1-t)+r.wv[i]*t)/16, d=Math.abs((x-ax)*ez-(z-az)*ex)/Math.sqrt(l); if(d<half+12) near++;
      assert(d>half ,'Stop '+code+' stands on a street');
    }
  }
  assert(near>2000);
  let tight=0;
  for(const [road,from,to,side,line] of busSides) {
    const r=roads[road]; assert(r && r.k<4 && to<=r.s[r.m-1]+.2 && from<to && Math.abs(side)<2 && Number.isFinite(line));
    const middle=(from+to)/2; if(!side) { for(const o of [-4.6,0,4.6]) { const d=Math.abs(besideBus(busLanesOf(road),middle,o)); assert(d>line+1 && d<line*3); } continue; }
    assert(noParking(road,middle,side));
    // Between bus lanes on both sides a narrow street can leave less room than a car needs.
    if(busSides.some(b=>b[0]===road && b[3]===-side && b[4]+line<2.3 && b[1]<middle+30 && b[2]>middle-30)) { tight++; continue; }
    assert(besideBus(busLanesOf(road),middle,9*side)*side<=line-1.1,`car in a bus lane on street ${road}`);
  }
  assert(tight<25,tight+' streets too narrow for cars between bus lanes');
  let paint=0; for(const cell of paintCells(500).values()) { const m=buildPaint(T,cell); paint+=m.idx.length/3; assert(m.pos.every(Number.isFinite)); }
  assert(paint>20000);
  assert.equal(stopList('bus stop').length,busStops.length); assert.equal(stopList('bus stop 814').length,1); assert(stopList('bus 319').length>20 && stopList('ავტობუსის გაჩერება რუსთაველი').length>0);
  if(output) writeFileSync(join(output,'islands.json'),JSON.stringify(busStops.filter(s=>s[3]===stopForms.MIDDLE).map(s=>s.slice(0,3))));
}
{ // The well-known buildings of sights.js: packed boxes are hidden, names are unique, and every model builds.
  const {Kit}=await import('../site/landmarks.js');
  for(const [x,z] of sightShells) assert(hidden({cx:x,cz:z}),'Sight shell '+[x,z]);
  assert.equal(sights.length,28); assert.equal(new Set(sights.map(s=>s.id)).size,28); assert.equal(new Set(sightPlaces.map(p=>p[0])).size,28);
  for(const p of sightPlaces) assert(PLACES.includes(p) && p.slice(2,5).every(Number.isFinite) && p.slice(6,9).every(Number.isFinite) && /[ა-ჰ]/.test(p[1]),p[0]);
  for(const ring of [...sightWalls,...sightYards.map(y=>y[1])]) assert(ring.length>2 && ring.flat().every(Number.isFinite));
  let always=0;
  for(const row of sightParts) {
    const k=new Kit(); detailSights(k,T,[row]);
    for(const key of ['pos','col']) assert(k[key].every(Number.isFinite),row[0]+' detail '+key);
  }
  const k=new Kit(); buildSights(k,T); always=k.pos.length/9;
  assert(always>10000 && always<250000,'Sight triangles '+always);
}
const L=buildLandmarks(T,meta);
if(output){
  // Bridge decks, parapets and piers intentionally share the road corridor.
  const model=buildLandmarks(T,meta,{includeBridges:false});
  const fd=openSync(join(output,'landmarks.bin'),'w');
  writeSync(fd,model.pos);
  writeSync(fd,model.glass);
  closeSync(fd);
}
assert.equal(L.pos.length,L.mat.length);
assert.equal(L.pos.length,L.col.length);
for(const data of Object.values(L)) assert(data.every(Number.isFinite));
{ // The viewer builds shop fronts and garden walls in cells around the camera. The cells must add up to the whole city.
  const {shopCells,buildShops}=await import('../site/landmarks.js');
  const {buildUpright,uprightCells}=await import('../site/geo.js');
  const {packLandmark}=await import('../site/pack.js');
  let parts=0, always=0, corners=0;
  buildLandmarks(T,meta,{shops:false,take:k=>{always+=k.pos.length;}});
  for(const cell of shopCells(500).values()) {
    const k=buildShops(T,cell), g=packLandmark(k); parts+=k.pos.length; corners+=g.index.count;
    assert.equal(k.gpos.length,0); // Clear glass has its own mesh and cannot be streamed.
    assert.equal(g.index.count,k.pos.length/3);
  }
  assert(parts>0 && corners>0);
  assert.equal(always+parts,L.pos.length);
  const extras=JSON.parse(read('extras.json'));
  let walls=0; for(const cell of uprightCells(extras,500).values()) walls+=buildUpright(T,cell).pos.length;
  assert.equal(walls,buildUpright(T,extras).pos.length);
}
{
  // Schools and universities: every site has a place, every model a roof without holes and finite geometry.
  const {buildEducation,educationDetails,educationList}=await import('../site/education.js');
  const area=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2), size=s=>area(s[0])-s.slice(1).reduce((n,r)=>n+area(r),0);
  assert(schools.length>140 && schoolSites.length>400 && new Set(schools.map(m=>m.id)).size===schools.length);
  for(const s of schoolSites) { assert(s[1] && Number.isFinite(s[5]) && Number.isFinite(s[6]),s[1]); assert(s[7]<0 || schools[s[7]],s[1]); }
  for(const m of schools) {
    assert(m.open || m.parts.length,m.id);
    for(const p of m.parts) if(p.roof) { const whole=size(p.rings), covered=p.roof[1].reduce((n,s)=>n+size(s),0); assert(Math.abs(covered-whole)<Math.max(3,whole*.03),`${m.id} roof ${covered} of ${whole}`); }
  }
  const {Kit}=await import('../site/landmarks.js'), kit=new Kit(T); buildEducation(kit,T); const always=kit.n/9; educationDetails(kit,T,schools);
  for(const values of [kit.pos,kit.col,kit.mat]) assert(values.length && values.every(Number.isFinite));
  assert(always<160000,'too much always-visible school geometry '+always);
  assert.equal(educationList('school 51').length,1); assert(educationList('university').length>20);
}
assert(PLACES.some(p=>p[0]==='Chronicle of Georgia' && p[1].includes('Tbilisi Reservoir Memorial')));
console.log({buildings:count,roads:roads.length,mappedStyles:matches,landmarkTriangles:L.pos.length/9});
