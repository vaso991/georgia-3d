// Checks the search with real queries in English, Georgian and Russian. Run: node source/verify-search.mjs [--all]
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
import {cases} from './search-cases.mjs';
register('data:text/javascript,'+encodeURIComponent(`export function resolve(s,c,n){
  return s==='three'?{url:${JSON.stringify(new URL('../site/lib/three.module.min.js',import.meta.url).href)},shortCircuit:true}:n(s,c)}`));
const {unpack,readRoads}=await import('../site/geo.js');
const {createSearch,fullList,marks,parse}=await import('../site/search.js');
const read=f=>readFileSync(new URL('../site/data/'+f,import.meta.url),'utf8');
const roads=readRoads(await unpack(read('roads.txt'))), names=JSON.parse(new TextDecoder().decode(await unpack(read('names.txt'))));
let t=performance.now(); const S=createSearch(names,roads), built=performance.now()-t;
const items=q=>S.query(q).groups.flatMap(g=>g.items);

let n=0; const wrong=[];
for(const [group,list] of Object.entries(cases)) for(const [q,title,detail] of list) {
  const got=items(q)[0]; n++;
  const fits=got && (title instanceof RegExp ? title.test(got.title) : got.title===title) && (!detail || (detail==='missing' ? got.missing : got.area===detail));
  if(!fits) wrong.push(`${group}: "${q}" gave ${got ? got.title+' ('+got.area+')' : 'nothing'}, expected ${title}${detail ? ', '+detail : ''}`);
  else if(process.argv.includes('--all')) console.log(group,'|',q,'|',got.title);
}
assert.equal(wrong.length,0,'\n'+wrong.join('\n'));

// Streets stand above shops, and one street is listed once in each neighbourhood.
for(const q of ['rustaveli','leonidze','kostava','ჭავჭავაძე']) {
  const r=S.query(q).groups, at=title=>r.findIndex(g=>g.title===title);
  assert.equal(at('Streets'),0); assert(at('Shops and services')>at('Places') && at('Places')!==0);
}
const seen=new Set();
for(const s of S.streets) if(s.pieces && s.en) { const p=parse(s.en), k=[p.words.join(' '),p.type,s.area[0]].join('|'); assert(!seen.has(k) || s.ka,'twice: '+s.en+' in '+s.area[0]); seen.add(k); }
const avenue=items('rustaveli avenue')[0].street;
assert(avenue.pieces.length>10 && avenue.pieces.every(r=>Math.hypot(r.c[0]+2050,r.c[2]-3400)<1100));
// Chains give their full lists.
for(const q of ['spar','nikora','pharmacy','bank','mall','metro','subway','petrol station','bus stop','bus 319','archi','არქი','domus','anagi','lisi development']) assert.deepEqual(items(q).map(i=>i.title),fullList(q).map(p=>p[0]));
// Nothing found still helps.
for(const q of ['kfjghdfkjgh','qqqq','???','%','(','.*']) assert(Array.isArray(S.query(q).groups));
assert(S.query('rustaveli xyzzy').near.length>0);
// The house that was asked for is missing: the nearest number says so.
const far=S.query('kostava 7777'); assert(/not on the map/.test(far.note) && far.groups[0].items[0].missing==='7777');
// Emphasis covers the typed letters and leaves the text as it was.
for(const [text,q,hit] of [['Shota Rustaveli Avenue','rust','Rust'],['ილია ჭავჭავაძის გამზირი','chav','ჭავ'],['Kosta Khetagurov Street','xeta','Kheta']]) {
  const m=marks(text,parse(q).words); assert.equal(m.map(p=>p[0]).join(''),text); assert.equal(m.find(p=>p[1])?.[0],hit);
}
// Choices are found again.
for(const q of ['rustaveli','dinamo arena','vake']) { const i=items(q)[0]; assert.equal(S.recall({k:i.kind,t:i.title,x:Math.round(i.x),z:Math.round(i.z)}).title,i.title); }

const all=Object.values(cases).flat().map(c=>c[0]), time=[]; for(let k=0;k<3;k++) for(const q of all) { t=performance.now(); S.query(q); if(k) time.push(performance.now()-t); }
time.sort((a,b)=>a-b);
console.log(`${n} queries give the expected first result. Index built in ${built.toFixed(0)} ms. A search takes ${time[time.length>>1].toFixed(1)} ms, 95% within ${time[Math.floor(time.length*.95)].toFixed(1)} ms, the slowest ${time.at(-1).toFixed(1)} ms.`);
