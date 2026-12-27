import { register } from 'node:module';
import { readFileSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const three = new URL('../site/lib/three.module.min.js',import.meta.url);
const resolve = `export function resolve(s,c,next) {
  return s==='three' ? {url:${JSON.stringify(three.href)},shortCircuit:true} : next(s,c);
}`;
register('data:text/javascript,'+encodeURIComponent(resolve));
const {unpack,Terrain,readChunks,readRoads,buildRoads,buildSquares,buildFlat,buildChunk} = await import('../site/geo.js');
const read = f => readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8');
const meta = JSON.parse(read('meta.json'));
const terrain = await unpack(read('terrain.txt'));
assert.equal(terrain.byteLength,meta.nx*meta.nz*2);
const T = new Terrain(meta,terrain);
const buf=await unpack(read('roads.txt')),R=readRoads(buf),names=JSON.parse(new TextDecoder().decode(await unpack(read('names.txt')))).names
const grid=new Map,N=new Map,Q=[],counts={},cross=JSON.parse(read('extras.json')).cross
let segments=0,mark=0,active=0,turns=0
function issue(p,kind,value,fix,severity='review',b){
 counts[kind]=(counts[kind]||0)+1
 Q.push({road:p.r,point:p.i,x:p.x,z:p.z,kind,severity,value:+value.toFixed(3),fix,...(b?{other:[b.r,b.i]}:{})})
}
function cell(x,z){return Math.floor(x/16)*100000+Math.floor(z/16)}
function near(x,z){
 let best=Infinity,b
 for(const p of grid.get(cell(x,z))||[]){
 let t=Math.max(0,Math.min(1,((x-p.x)*p.dx+(z-p.z)*p.dz)/p.l))
 let d=Math.hypot(x-p.x-t*p.dx,z-p.z-t*p.dz)
 if(d<best){best=d;b=p}
 }
 return [best,b]
}
for(const [r,a] of R.entries()){
 const {m,c,k,s}=a,P=a.P=[]
 a.active=k<2&&m>10&&s[m-1]>24&&Math.hypot(c[0]+1800,c[2]-1500)<13000
 for(let i=0;i<m;i++){
 const x=c[i*3],z=c[i*3+2],g=T.at(x,z),y=a.br[i]?Math.max(g,c[i*3+1]):g,key=x+','+z
 const p={r,i,x,z,y,k,w:a.wv[i]/8,key};P.push(p)
 if(!N.has(key))N.set(key,[])
 N.get(key).push(p)
 if(i===m-1)continue
 segments++
 const dx=c[i*3+3]-x,dz=c[i*3+5]-z,l=dx*dx+dz*dz
 Object.assign(p,{dx,dz,l,d:Math.sqrt(l)})
 if(!l){issue(p,'zero',0,'Remove repeated point');continue}
 if(k>3)continue
 for(let j=Math.floor((Math.min(x,x+dx)-12)/16);j<=Math.floor((Math.max(x,x+dx)+12)/16);j++)
 for(let h=Math.floor((Math.min(z,z+dz)-12)/16);h<=Math.floor((Math.max(z,z+dz)+12)/16);h++){
 const id=j*100000+h;if(!grid.has(id))grid.set(id,[]);grid.get(id).push(p)}
 }
}
const angle=(a,b)=>Math.atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz)*180/Math.PI
for(const a of R){
 const {P,k,m,s}=a
 let connected=false,last=0
 for(const p of P){
 const {i,x,z,d,w}=p,u=P[i-1],v=P[i+1],peers=N.get(p.key).filter(b=>b.r!==p.r&&(k<4?b.k<4:b.k===k))
 if(peers.length)connected=true
 if(k<3&&u&&v&&peers.length&&Math.min(s[i],s[m-1]-s[i])>w*.55+2.5){
 mark++;issue(p,'paint',w,'Mask junction paint','medium',peers[0])}
 for(const b of peers)if(b.r>p.r){
 const B=R[b.r]
 if(Math.abs(b.y-p.y)>.5&&Math.abs(b.y-p.y)<3)issue(p,'level',Math.abs(b.y-p.y),'Verify deck tie-in','high',b)
 if((!u||!v)&&(!b.i||b.i===B.m-1)&&a.id!==65535&&a.id===B.id&&peers.length===1){
 let t=Math.abs(angle(u||p,B.P[b.i?b.i-1:0]));if(!!i===!!b.i)t=180-t
 if(t> (k<2?45:85))issue(p,'joinTurn',t,'Check corner before fillet','review',b)
 if(Math.abs(w-b.w)>=3)issue(p,'joinWidth',Math.abs(w-b.w),'Check taper','review',b)
 if(k!==b.k)issue(p,'class',b.k,'Verify classification','review',b)
 if(a.one&&B.one&&!!i===!!b.i)issue(p,'flow',i?1:0,'Verify access and direction','high',b)
 }}
 if(k<4&&!peers.length&&(!i?!a.t0:!v&&!a.t1)){
 let best=5,q
 for(const b of grid.get(cell(x,z))||[]){
 if(b.r===p.r)continue
 const t=Math.max(0,Math.min(1,((x-b.x)*b.dx+(z-b.z)*b.dz)/b.l)),D=Math.hypot(x-b.x-t*b.dx,z-b.z-t*b.dz)
 if(D<best&&Math.abs(p.y-b.y-t*(R[b.r].P[b.i+1].y-b.y))<.6){best=D;q=b}}
 if(q){connected=true;if(best>.05)issue(p,best>(w+q.w)/2?'gap':'miss',best,'Check barrier before snap','review',q)}
 }
 if(!v||!d)continue
 if(k<4&&d>=5)for(const b of grid.get(cell(x,z))||[]){
 if(b.r<=p.r||Math.abs(angle(p,b))%180>5&&Math.abs(angle(p,b))<175||Math.abs(p.y-b.y)>1)continue
 const dist=Math.abs((x-b.x)*p.dz-(z-b.z)*p.dx)/d,h=((b.x-x)*p.dx+(b.z-z)*p.dz)/d,j=h+(b.dx*p.dx+b.dz*p.dz)/d
 if(dist<Math.min(w,b.w)*.35&&Math.min(d,Math.max(h,j))-Math.max(0,Math.min(h,j))>4){issue(p,'parallel',dist,'Verify duplicate or merge','review',b);break}}
 if(Math.abs(w-v.w)>=2&&d<6)issue(p,'width',Math.abs(w-v.w),'Check clearance before taper')
 const grade=Math.abs(v.y-p.y)/d
 if(d>=2&&grade>[.15,.18,.25,.3,.55,.08][k])issue(p,a.br[i]||a.br[i+1]?'ramp':'grade',grade,'Check terrain profile')
 if(!u||!u.d)continue
 const t=angle(u,p),A=Math.abs(t),radius=(u.d+d)/(4*Math.sin(A*Math.PI/360))
 if(A>145||A>[30,40,65,80,105,25][k]&&radius<[25,18,9,6,3,50][k])issue(p,A>145?'spike':'turn',A,'Check corner or hairpin')
 if(A>22&&last*t<0&&Math.abs(last)>22&&u.d<4)issue(p,'zigzag',t,'Check short reversal')
 if(A>18&&Math.min(d,u.d)>12&&k<2)issue(p,'coarse',A,'Check curve sampling')
 last=t
 if(a.active){const jump=2*Math.sin(A*Math.PI/360)*(a.one?Math.max(0,Math.min(1.75,w/2-2.5)):Math.min(1.47,w*.21))
 if(jump>.25){turns++;issue(p,'shift',jump,'Blend lateral normal','medium')}}
 }
 if(!connected&&k<4&&!a.t0&&!a.t1)issue(P[0],'isolated',s[m-1],'Verify private access')
 if(a.active){active++;let D=Math.hypot(P[0].x-P.at(-1).x,P[0].z-P.at(-1).z);if(D>12)issue(P[0],'wrap',D,'Route through connected edges','medium')}
}
for(const [index,[x,z,a,w]] of cross.entries()){
 const [d,b]=near(x,z);if(!b){console.log('remote',index,x,z);continue}
 const A=Math.asin(Math.min(1,Math.abs(Math.cos(a)*b.dz-Math.sin(a)*b.dx)/b.d))*180/Math.PI
 if(d>b.w/2||A>30||Math.abs(b.w-w)>4){issue(b,d>b.w/2?'offRoad':A>30?'skew':'span',d>b.w/2?d:A>30?A:Math.abs(w-b.w),'Check crossing alignment');Q.at(-1).cross=index}
}
console.log({packed:new DataView(buf).getUint32(0,true),total:R.length,segments,active,cross:cross.length,counts,totalIssues:Q.length})
writeFileSync('issues.json',JSON.stringify(Q))
for(const [lon,lat] of [[44.8015,41.6934],[44.785,41.713],[44.755,41.711],[44.796,41.699],[44.806,41.701]]){
 const [d,b]=near((lon-44.82)*83213,(41.73-lat)*111069);if(b)console.log(lon,lat,d,b.r,names[R[b.r].id]?.[0],b.w,R[b.r].one)}
// Evaluate the viewer's actual position calculation on each side of a vertex.
const app=readFileSync(new URL('../site/app.js',import.meta.url),'utf8')
const position=new Function('r','i','along','dir','u',app.slice(app.indexOf('const a=i*3, l=r.s'),app.indexOf('if(!fitCar(mm,r,i'))+'return [x,z]')
let jumps=0,checked=0
for(const r of R)if(r.active)for(let i=1;i<r.m-1;i++){
 const s=r.s[i];if(s<=3||s>=r.s[r.m-1]-3||s<=r.s[i-1]||s>=r.s[i+1])continue
 const [x,z]=position(r,i-1,s,1,{lane:1}),[X,Z]=position(r,i,s,1,{lane:1})
 checked++;if(Math.hypot(x-X,z-Z)>.25)jumps++
}
console.log({checked,jumps})
for(const re of [/Chavchavadze Avenue/,/Rustaveli Avenue/,/Embankment/,/Heroes' Square/,/Freedom Square/]){
 const group=R.filter(a=>a.k<3&&re.test(names[a.id]?.[0]))
 console.log(String(re),group.length,group.filter(a=>a.one).length,group.filter(a=>a.br.some(Boolean)).length,group.slice(0,2).map(a=>[a.P[0].r,names[a.id][0]]))}
const areas=readFileSync(new URL('../site/areas.js',import.meta.url),'utf8')
const {lamps}=await import('../site/data/stationareas.js')
const lampsAll=[...lamps,...Array.from(areas.matchAll(/for\(const p of (\[\[.*?\]\])\) lamp/g),m=>JSON.parse(m[1])).flat()]
for(const [j,[x,z]] of lampsAll.entries()){
 const [d,p]=near(x,z)
 if(p&&d<p.w/2){issue(p,'lamp',p.w/2-d,'Check pole against actual kerb');Object.assign(Q.at(-1),{lamp:j,lampX:x,lampZ:z})}
}
console.log({lamps:lampsAll.length,inside:counts.lamp,total:Q.length})
writeFileSync('issues.json',JSON.stringify(Q))
