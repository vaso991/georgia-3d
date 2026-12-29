// Heroes' Square and Varaziskhevi, rebuilt carriageway by carriageway: lines, directions and lanes from
// OpenStreetMap, widths measured on satellite images, deck and tunnel heights set from street photos.
//   node source/heroes.mjs ways.json      (after oneway.mjs; ways.json comes from ways-extract.py)
// Writes site/data/heroes.js: the roads it replaces and the new ones, as [x, y, z, width, level] points.
// Level 0 lies on the ground, 1 is a deck, 2 an open cutting and 3 a tunnel.
import {register} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){
  return s==='three'?{url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true}:n(s,c)}`));
const {unpack,readRoads,Terrain}=await import('../site/geo.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8');
const T=new Terrain(JSON.parse(read('meta.json')),await unpack(read('terrain.txt')));
const roads=readRoads(await unpack(read('roads.txt')),'directed');
const names=JSON.parse(new TextDecoder().decode(await unpack(read('names.txt')))).names;
const ways=new Map(JSON.parse(readFileSync(process.argv[2])).map(([id,,p])=>[id,p]));
const S="Heroes' Square", V='Varaziskhevi Street', A='Chabua Amirejibi Highway', K='Merab Kostava Street';

// Each road: name, class, its mapped pieces in driving order as [way, width], then heights at places
// along it as [x, z, y], where null is ground level. Between the first and last height it is a deck, or a cutting with `sunk`.
const PLAN=[
  // flyovers
  [S,0,[[80567409,7],[108464909,7.5]],[[-3044.5,1745,null],[-3068,1768.5,419.4],[-3089,1790,420.8],[-3123.5,1813,421],[-3150.5,1828,420.6],[-3171,1878.5,419.6]]],
  [S,0,[[80645191,7],[108467417,8]],[[-2890,1909,null],[-2923.5,1892.5,408.2],[-2969.5,1873,411.6],[-3003.5,1855.5,414.4],[-3048.5,1816,418.6],[-3083,1802.5,420.4],[-3112.5,1812,421],[-3141,1826.5,420.7],[-3160.5,1850,420.1],[-3171,1878.5,419.6]]],
  [S,0,[[142348986,6.5],[304652457,7]],[[-3094,1904.7,null],[-3088.5,1899.5,411.5],[-3076.5,1868.5,413.8],[-3087,1842,416.1],[-3114,1827,418.4],[-3133.5,1827.5,419.8],[-3152.5,1837,420.5]]],
  [S,0,[[1329557420,11.5],[25626496,13.5],[1329557417,13.5]],[[-3171,1878.5,419.6],[-3187,1914,419.2],[-3202,1934.5,419.1],[-3223.5,1965.5,419],[-3227,1971,null]]],
  [S,0,[[80567411,6.5],[236531503,7.5]],[[-3304,1790.5,null],[-3284,1801.5,416.9],[-3248.5,1821,417.6],[-3201,1848.5,418.4],[-3183.5,1887,419.1],[-3202,1934.5,419.1]]],
  [S,0,[[623938939,7.5],[151230020,8],[1375714761,8],[1329557421,8]],[[-3043.5,2019.5,null],[-3060,1997,424.8],[-3078.5,1972,421.9],[-3088,1950.5,419.2],[-3088.5,1938,417.8],[-3083,1918.5,416.4],[-3069.5,1900,414.6],[-3062,1885,413.4],[-3059,1868,412],[-3061,1851,null]]],
  // the highway below the square
  [S,0,[[1329557419,11],[1375714765,11],[1375714751,10.5],[98127250,10.5],[28381310,10.5],[28400232,10.5]],[[-2925,1911,null],[-3027,1876.5,402.7,3],[-3191.5,1820,406.8,2],[-3302,1764,null]],1],
  [S,0,[[97544264,10.5],[28400233,10.5],[20635210,10.5],[414225807,10.5]],[[-3310,1773,null],[-3194.5,1832.5,406,3],[-3031.5,1887.5,402.7,2],[-2925,1923,null]],1],
  // around the square at ground level
  [S,0,[[1373731908,8],[129431504,9],[108467419,11],[1421398957,11],[202639600,11],[1375714762,11],[28400364,15],[1375714773,11]]],
  [S,0,[[623938938,8],[80567412,8],[414477811,8]]],
  [S,0,[[258071381,7.5],[1227740830,11],[1375714763,11],[1375714764,11],[25626490,10.5]]],
  [S,0,[[1375714752,7.5],[623938937,8],[80567410,7]]],
  [S,0,[[18622138,6.5]]],
  [S,0,[[131615843,4.5],[1375714772,5]]],
  [S,0,[[108467410,8.5]]],
  [S,0,[[97542907,10.5]]],
  [S,0,[[623938936,8]]],
  [S,0,[[28400398,7.5],[1329557422,7.5]]],
  [S,0,[[236531501,7]]],
  [S,0,[[189485345,6]]],
  [S,0,[[80340057,6]]],
  [S,0,[[96329218,4.5]]],
  [S,0,[[26340698,8],[202639601,9.5],[1375714775,8.5]]],
  [S,0,[[25626493,5]]],
  [S,0,[[93467712,6.5]]],
  [S,0,[[972217150,4.5]]],
  [K,0,[[202789461,8]]],
  [S,0,[[1375714769,4.5]]],
  [S,0,[[1375714770,6.5]]],
  [S,0,[[1375714768,4.5]]],
  [S,0,[[1375714771,4.5]]],
  [S,0,[[1375784574,6.5]]],
  // Varaziskhevi, paved with stone setts, and the highway to the west
  [V,0,[[414217743,9]],null,0,1],
  [V,0,[[623938941,7]]],
  [V,0,[[194900179,8]],null,0,1],
  // Eight strips between kerbs that stay about as far apart all the way: parking, two lanes, two bus lanes, two lanes, parking.
  // The last table moves the line to the right of its mapped place, as on satellite images and between its footways.
  [V,1,[[194900180,[[0,17],[18,20],[40,22.5],[232,22.5],[262,19.5],[400,19.5]]]],null,0,1,[[0,0],[40,1.8],[215,1.8],[262,0],[400,0]]],
  [A,0,[[108464910,8.5],[1290767085,8]]],
  [A,0,[[1290767083,[[0,8],[570,8],[600,5.6],[645,5.6],[675,8],[735,8]]],[224386162,8],[1375714759,8],[224386160,8]],[[-3412,2003.6,null],[-3343.5,1990.5,407.4,3],[-3318.3,1983.8,406.4,3],[-3293,1977,406.7,2],[-3245,1951.3,null]],1],
];
const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function thin(p,e=.3) { // straight runs need no points in between
  if(p.length<3) return p;
  const [a,b]=[p[0],p.at(-1)], l=near(a,b)||1; let best=e, at=0;
  p.forEach((q,i)=>{ const d=l<1.1 ? near(a,q) : Math.abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0]))/l; if(d>best) { best=d; at=i; } });
  return at ? [...thin(p.slice(0,at+1),e).slice(0,-1),...thin(p.slice(at),e)] : [a,b];
}
function smooth(p,step=5) { // centripetal Catmull-Rom curve through the mapped points
  const out=[p[0]], at=i=>i<0 ? p[0].map((v,k)=>2*v-p[1][k]) : i>=p.length ? p.at(-1).map((v,k)=>2*v-p.at(-2)[k]) : p[i];
  for(let i=0;i<p.length-1;i++) {
    const q=[at(i-1),p[i],p[i+1],at(i+2)], t=[0]; for(let j=1;j<4;j++) t.push(t[j-1]+Math.sqrt(near(q[j],q[j-1])||.01));
    const n=Math.max(1,Math.round(near(p[i],p[i+1])/step));
    for(let j=1;j<=n;j++) {
      const u=t[1]+(t[2]-t[1])*j/n, mix=(a,b,ta,tb)=>a.map((v,k)=>(v*(tb-u)+b[k]*(u-ta))/(tb-ta));
      const a1=mix(q[0],q[1],t[0],t[1]), a2=mix(q[1],q[2],t[1],t[2]), a3=mix(q[2],q[3],t[2],t[3]);
      out.push(j===n ? p[i+1] : mix(mix(a1,a2,t[0],t[2]),mix(a2,a3,t[1],t[3]),t[1],t[2]));
    }
  }
  return out;
}
const along=p=>p.reduce((s,q,i)=>(s.push(i ? s[i-1]+near(q,p[i-1]) : 0),s),[]);
const table=(rows,s)=>{ let i=1; while(i<rows.length-1 && rows[i][0]<s) i++; const [a,b]=[rows[i-1],rows[i]], t=Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0]||1))); return a[1]+(b[1]-a[1])*t; };
const built=PLAN.map(([name,k,pieces,heights,sunk,setts,aside])=>{
  let line=[], widths=[], total=0;
  for(const [n,[id,w]] of pieces.entries()) {
    const p=ways.get(id); if(!p) throw new Error('missing way '+id);
    if(n && near(line.at(-1),p[0])>1) throw new Error('way '+id+' does not continue its road');
    const l=along(p).at(-1);
    if(Array.isArray(w)) widths.push(...w.map(([s,v])=>[total+Math.min(s,l),v]));
    else { const e=Math.min(6,l/3); widths.push([total+(n ? e : 0),w],[total+l-(n<pieces.length-1 ? e : 0),w]); }
    total+=l; line.push(...(n ? p.slice(1) : p));
  }
  let p=smooth(thin(line)); const place=q=>{ let b=1e9, s=0; const S=along(p); p.forEach((o,i)=>{ if(i) { const a=p[i-1], l=near(a,o)||1, t=Math.max(0,Math.min(1,((q[0]-a[0])*(o[0]-a[0])+(q[1]-a[1])*(o[1]-a[1]))/l/l)), d=Math.hypot(a[0]+(o[0]-a[0])*t-q[0],a[1]+(o[1]-a[1])*t-q[1]); if(d<b) { b=d; s=S[i-1]+l*t; } } }); if(b>4) throw new Error(name+' height point off the road by '+b.toFixed(1)+' at '+q); return s; };
  let marks=[];
  if(heights) { // a point exactly at every given height
    marks=heights.map(([x,z,y,to])=>[place([x,z]),y ?? T.at(x,z),to]);
    const s=along(p), all=[...s.map((v,i)=>[v,p[i]])];
    for(const [m] of marks) if(!s.some(v=>Math.abs(v-m)<.6)) { let i=1; while(i<s.length-1 && s[i]<m) i++; const t=(m-s[i-1])/(s[i]-s[i-1]); all.push([m,p[i-1].map((v,k)=>v+(p[i][k]-v)*t)]); }
    all.sort((a,b)=>a[0]-b[0]); p=all.map(a=>a[1]);
  }
  const s=along(p), f=s.at(-1)/total; widths=widths.map(([a,w])=>[a*f,w]);
  if(aside) p=p.map(([x,z],i)=>{ const a=p[Math.max(0,i-1)], b=p[Math.min(p.length-1,i+1)], l=near(a,b), d=table(aside,s[i]); return [x-(b[1]-a[1])/l*d,z+(b[0]-a[0])/l*d]; });
  const pts=p.map(([x,z],i)=>{
    let y=T.at(x,z), level=0;
    if(marks.length && s[i]>=marks[0][0]-.7 && s[i]<=marks.at(-1)[0]+.7) {
      y=table(marks,s[i]); level=sunk ? 2 : 1;
      if(sunk) { const a=marks.find(m=>m[2]===3)[0], b=marks.findLast(m=>m[2]===2)[0]; if(s[i]>a-.3 && s[i]<b+.3) level=3; }
    }
    return [x,y,z,table(widths,s[i]),level,0].map((v,k)=>k<4 ? Math.round(v*100)/100 : v);
  });
  return {name,k,setts,pts,s};
});
// Where two carriageways become one, or one parts into two, each keeps to its own side of the wider road.
for(const [end,other] of [[-1,0],[0,-1]]) for(const wide of built) {
  const tip=wide.pts.at(other), back=wide.pts.at(other ? -2 : 1), sign=other ? -1 : 1, l=near([tip[0],tip[2]],[back[0],back[2]]), nx=-(back[2]-tip[2])/l*sign, nz=(back[0]-tip[0])/l*sign;
  const arms=built.filter(r=>r!==wide && near([r.pts.at(end)[0],r.pts.at(end)[2]],[tip[0],tip[2]])<.5);
  if(arms.length!==2 || arms.some(r=>r.pts.at(end)[3]>tip[3]-1)) continue;
  const REACH=wide.setts ? 26 : 48, // a footbridge stands beside the paved street
    from=r=>end ? r.s.at(-1) : 0, side=r=>{ const q=r.pts.reduce((a,b,i)=>Math.abs(Math.abs(r.s[i]-from(r))-30)<Math.abs(Math.abs(r.s[a]-from(r))-30) ? i : a,0); return (r.pts[q][0]-tip[0])*nx+(r.pts[q][2]-tip[2])*nz; };
  arms.sort((a,b)=>side(a)-side(b)).forEach((r,n)=>{
    const shift=(tip[3]-r.pts.at(end)[3])/2*(n ? 1 : -1), long=Math.min(REACH,r.s.at(-1)*.9);
    r.pts.forEach((q,i)=>{ const u=1-Math.abs(r.s[i]-from(r))/long; if(u>0) { const f=u*u*(3-2*u); q[0]=Math.round((q[0]+nx*shift*f)*100)/100; q[2]=Math.round((q[2]+nz*shift*f)*100)/100; if(!q[4]) q[1]=Math.round(T.at(q[0],q[2])*100)/100; } });
  });
  console.log(end ? 'merge' : 'fork',tip.slice(0,4).join(' '),'from',arms.map(r=>r.pts.at(end)[3]).join('+'));
}
// Piers stand about every 24 metres where they are clear of the roads below.
const ground=built.flatMap(r=>r.pts.slice(1).flatMap((q,i)=>q[4]===1 && r.pts[i][4]===1 ? [] : [[r.pts[i],q]]));
const gap=(x,z)=>Math.min(...ground.map(([a,b])=>{ const l=Math.hypot(b[0]-a[0],b[2]-a[2])||1, t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[2])*(b[2]-a[2]))/l/l)); return Math.hypot(a[0]+(b[0]-a[0])*t-x,a[2]+(b[2]-a[2])*t-z)-(a[3]+(b[3]-a[3])*t)/2; }));
let piers=0; const stood=[];
for(const r of built) r.pts.forEach((p,i)=>{ if(p[4]===1 && p[1]-T.at(p[0],p[2])>3.2 && gap(p[0],p[2])>1.6 && !stood.some(q=>Math.hypot(q[0]-p[0],q[1]-p[2])<19)) { p[5]=1; piers++; stood.push([p[0],p[2]]); } });
// What they replace: packed main roads that lie along the new lines.
const all=built.flatMap(r=>r.pts.slice(1).map((q,i)=>[r.pts[i],q]));
const off=(x,z)=>Math.min(...all.map(([a,b])=>{ const l=Math.hypot(b[0]-a[0],b[2]-a[2])||1, t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[2])*(b[2]-a[2]))/l/l)); return Math.hypot(a[0]+(b[0]-a[0])*t-x,a[2]+(b[2]-a[2])*t-z); }));
const gone=[], cut=[], tips=built.flatMap(r=>[r.pts[0],r.pts.at(-1)]);
roads.forEach((r,i)=>{
  if(r.k===3 && Array.from({length:r.m},(_,j)=>off(r.c[j*3],r.c[j*3+2])).every(d=>d<1)) return gone.push(i);
  if(r.k>1) return; const free=[]; let inside=0;
  for(let j=0;j<r.m;j++) { const x=r.c[j*3], z=r.c[j*3+2]; if(x>-4100 && x<-2700 && z>1600 && z<2360 && off(x,z)<4) inside++; else free.push(j); }
  if(inside<2) return;
  if(inside/r.m>.8 || inside>4 && r.s[r.m-1]<60) return gone.push(i);
  // The rest of a longer road carries on from the end of a new one.
  const a=free[0], b=free.at(-1), node=j=>tips.map(q=>[Math.hypot(q[0]-r.c[j*3],q[2]-r.c[j*3+2]),q]).sort((x,y)=>x[0]-y[0])[0];
  if(b-a+1!==free.length) return console.log('left alone',i,names[r.id]?.[0],inside+'/'+r.m,'w',r.w);
  if(a) cut.push([i,a,r.m-1,...node(a)[1].slice(0,3)]); else cut.push([i,0,b,...node(b)[1].slice(0,3)]);
  console.log('shortened',i,names[r.id]?.[0],inside+'/'+r.m,'gap closed',node(a || b)[0].toFixed(1));
});
// A zoo lane is mapped down to the highway, but a retaining wall stands in between.
const lane=roads.findIndex(r=>r.k===3 && Math.hypot(r.c[0]+3275.4,r.c[2]-1971)<1.5);
if(lane<0) throw new Error('zoo lane not found'); cut.push([lane,1,roads[lane].m-1]);
const id=n=>names.findIndex(v=>v[0]===n);
for(const n of [S,V,A,K]) if(id(n)<0) throw new Error('no street named '+n);
const flat=built.map(r=>[r.k,id(r.name),r.setts?1:0,r.pts.flat()]);
writeFileSync(new URL('../site/data/heroes.js',import.meta.url),`// Generated by source/heroes.mjs\nexport const replaced=${JSON.stringify(gone)};\nexport const shortened=${JSON.stringify(cut)};\nexport const carriageways=[\n${flat.map(r=>JSON.stringify(r)).join(',\n')}\n];\n`);
const cover=Math.min(...built.flatMap(r=>r.pts.flatMap((q,i)=>{ // roof against the ground, clear of the portal slabs
  const a=r.pts[i-1], b=r.pts[i+1], l=a && b && Math.hypot(b[0]-a[0],b[2]-a[2]); if(q[4]!==3 || r.pts.some(o=>o[4]===2 && Math.hypot(o[0]-q[0],o[2]-q[2])<9)) return [];
  return [-1,0,1].map(e=>T.at(q[0]-(b[2]-a[2])/l*e*(q[3]/2+.3),q[2]+(b[0]-a[0])/l*e*(q[3]/2+.3))-q[1]-.44-4.9);
})));
console.log('least ground above a tunnel',cover.toFixed(2));
const steep=built.flatMap(r=>r.pts.slice(1).map((q,i)=>[Math.abs(q[1]-r.pts[i][1])/(r.s[i+1]-r.s[i]),q[4]||r.pts[i][4],q[0],q[2]])).filter(q=>q[1] && q[0]>.1);
console.log(gone.length,'roads replaced by',built.length,'with',piers,'piers; steep deck pieces:',steep.map(q=>q.map(v=>+v.toFixed(2))));
