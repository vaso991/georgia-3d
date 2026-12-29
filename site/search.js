// Search over streets, addresses, neighbourhoods and places. No page access here, so Node can test it
// (source/verify-search.mjs). The box and the list are in searchbox.js.
//
// Order of the results:
// 1. A chain or a kind of shop ("spar", "pharmacy", "metro") gives its full list and nothing else.
// 2. A street with a house number gives the house, then the street.
// 3. The full name of a place comes first. When a street has the same name the street comes first,
//    unless the place is a modelled landmark and the name has two words or more ("Freedom Square").
// 4. Then streets, then neighbourhoods and places, then shops standing on a matching street.
// 5. Spelling mistakes and other keyboard layouts are tried only when 1 to 4 find no street and no full name.
// Among streets: whole words before beginnings of words, surname before first name, the asked type of
// street first, main streets before lanes and dead ends, then the longer, wider and more central street.
import {stopList} from './transit.js';
import {residenceList} from './residences.js';
import {PLACES} from './landmarks.js';
import {educationList,superseded} from './education.js';
import {marketList} from './markets.js';
import {pharmacyList} from './pharmacies.js';
import {supermarketList} from './supermarkets.js';
import {fastfoodList} from './fastfood.js';
import {fuelList} from './fuel.js';
import {venueList} from './venues.js';
import {bankList} from './banks.js';
import {metroPlaces} from './metro.js';

export const norm=s=>s.replace(/²/g,'2').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’()]/g,'');

// ---------- spelling ----------
// Every word is reduced to one short Latin form, so Georgian, Russian and all usual Latin spellings meet:
// q = ts, c = ch, x = sh, h = kh, z = dz, j = zh, p = ph and f, k = q, g = gh.
const KA=Object.fromEntries([...'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ'].map((c,i)=>[c,'abgdevztiklmnopjrstupkgkxcqzqchjh'[i]]));
const RU={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'j',з:'z',и:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'p',х:'h',ц:'q',ч:'c',ш:'x',щ:'x',ы:'i',э:'e',ю:'iu',я:'ia',ь:'',ъ:''};
const LATIN=[[/tch|ch/g,'1'],[/sh/g,'2'],[/kh|x/g,'h'],[/gh/g,'g'],[/zh|dj/g,'j'],[/dz/g,'z'],[/ph|f/g,'p'],[/ck|q/g,'k'],[/ts|tz|c/g,'q'],[/w/g,'v'],[/y/g,'i'],[/1/g,'c'],[/2/g,'x']];
let folded=null, parsed=null; // kept only while the index is built
export function fold(word) {
  const known=folded?.get(word); if(known!==undefined) return known;
  let s=word;
  if(/[a-z]/.test(s)) for(const [from,to] of LATIN) s=s.replace(from,to);
  if(/[^a-z0-9]/.test(s)) s=s.replace(/[^a-z0-9]/g,c=>KA[c]??RU[c]??'');
  s=s.replace(/([a-z])\1+/g,'$1'); folded?.set(word,s); return s;
}
// Words for kinds of street in English, Georgian (also in Latin letters) and Russian.
const TYPES={
  street:'street st str ქუჩა ქ ქუჩ kucha qucha улица ул', avenue:'avenue ave av aven გამზირი გამზ გამზირ gamziri gamz prospect prospekt проспект просп пр',
  lane:'lane ln turn შესახვევი შეს შესახ shesakhvevi переулок пер проезд', deadend:'deadend ჩიხი ჩიხ chikhi тупик туп', exit:'exit გასასვლელი გასასვლ съезд',
  square:'square sq მოედანი მოედ moedani площадь пл', embankment:'embankment emb სანაპირო sanapiro набережная наб', highway:'highway hwy გზატკეცილი გზატ gzatketsili шоссе',
  rise:'rise ascent აღმართი aghmarti подъем', descent:'descent downhill დაღმართი daghmarti спуск', alley:'alley ხეივანი kheivani аллея', bridge:'bridge ხიდი khidi мост', road:'road rd გზა дорога'
};
const TYPE=new Map(Object.entries(TYPES).flatMap(([t,w])=>w.split(' ').map(s=>[s,t])));
const KATYPE=[['ქუჩ','street'],['გამზირ','avenue'],['შესახვევ','lane'],['ჩიხ','deadend'],['გასასვლელ','exit'],['მოედ','square'],['სანაპირო','embankment'],['გზატკეცილ','highway'],['აღმართ','rise'],['დაღმართ','descent'],['ხეივან','alley'],['ხიდ','bridge']];
const typeOf=w=>TYPE.get(w) ?? (w.length<13 && KATYPE.find(([s])=>w.startsWith(s) && /^(ი|ა|ს|ის|ას|ზე|აზე|ები|ანი|ნის|ნი|ნზე)?$/.test(w.slice(s.length)))?.[1]);
const TYPEWORDS=[...TYPE.keys()].filter(w=>w.length>4);
const SIDE=new Set(['lane','deadend','exit']), LESSER=new Set([...SIDE,'alley','bridge','rise','descent']);
const ROMAN={i:1,v:5,x:10};
const roman=s=>{ let n=0; for(let i=0;i<s.length;i++) { const a=ROMAN[s[i]],b=ROMAN[s[i+1]]||0; n+=a<b?-a:a; } return n; };
// Splits a name into folded words, numbers and the kind of street. "II", "2nd" and "მე-2" all become 2.
export function parse(text) {
  const known=parsed?.get(text); if(known) return known;
  const words=[], raw=[], types=[]; let s=text.replace(/²/g,'2').normalize('NFD').replace(/[\u0300-\u036f'’`´ʼ]/g,'').normalize('NFC');
  const georgian=/[ა-ჿ]/.test(s);
  s=s.replace(/dead[\s-]*end|blind alley|cul[\s-]de[\s-]sac/gi,'deadend').replace(/მე-(\d+)/g,'$1').replace(/(\d+)-(ლი|ე|ლ)(?![ა-ჿ])/g,'$1').replace(/(\d+)(st|nd|rd|th)\b/gi,'$1');
  const add=(w,part)=>{
    const type=typeOf(w);
    if(type) { types.push(type); return; }
    let f=fold(w); if(f==='kuen' || f==='king') f='mepe'; if(f) { words.push(f); raw.push(part ? '-'+w : w); }
  };
  for(const chunk of s.split(/[^\p{L}\p{N}-]+/u)) {
    const parts=chunk.split('-').filter(Boolean);
    for(const p of parts) add((georgian && /^[IVX]+$/.test(p)) || /^([ivx]{2,4}|[IVX]{2,5})$/.test(p) ? String(roman(p.toLowerCase())) : p.toLowerCase(),parts.length>1);
  }
  const out={words,raw,types,type:types.at(-1)}; parsed?.set(text,out); return out;
}
const isNumber=w=>/^\d/.test(w);
// "რუსთაველის", "რუსთაველი" and "Rustaveli" differ only in the ending.
const stem=w=>w.length>3 && !isNumber(w) ? w.replace(/s$/,'').replace(/[aeiou]$/,'') : w;
// Edit distance with swapped neighbours. `open` lets the longer word go on after the typed part.
function distance(a,b,max,open) {
  const n=a.length, m=b.length; if(n-m>max || (!open && m-n>max)) return 99;
  let before=[], last=Array.from({length:m+1},(_,j)=>j);
  for(let i=1;i<=n;i++) {
    const row=[i]; let low=i;
    for(let j=1;j<=m;j++) {
      let d=Math.min(last[j]+1,row[j-1]+1,last[j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) d=Math.min(d,before[j-2]+1);
      row.push(d); if(d<low) low=d;
    }
    if(low>max) return 99;
    before=last; last=row;
  }
  return open ? Math.min(...last.slice(Math.max(1,n-max))) : last[m];
}
// Texts typed with another keyboard layout switched on, read back by key position.
const keys=(from,to)=>{ const m=new Map([...from].map((c,i)=>[c,[...to][i]])); return s=>[...s].map(c=>m.get(c)??c).join(''); };
const fromGeorgian=keys('ქწერტყუიოპასდფგჰჯკლზხცვბნმჭღთშჟძჩ','qwertyuiopasdfghjklzxcvbnmwrtsjzc');
const toGeorgian=keys('qwertyuiopasdfghjklzxcvbnmWRTSJZC','ქწერტყუიოპასდფგჰჯკლზხცვბნმჭღთშჟძჩ');
const fromRussian=keys('йцукенгшщзфывапролдячсмитьхъжэбю',"qwertyuiopasdfghjklzxcvbnm[];',.");
function layouts(text) {
  const out=[];
  if(/[ა-ჿ]/.test(text)) out.push(fromGeorgian(text));
  if(/[а-я]/i.test(text)) { const s=fromRussian(text.toLowerCase()); out.push(s,toGeorgian(s)); }
  if(/[a-z]/i.test(text)) out.push(toGeorgian(text),toGeorgian(text.toLowerCase()));
  return [...new Set(out)].filter(s=>s!==text);
}

// ---------- names that are not in the map data ----------
// Former names still in daily use. Leonidze (Kirov), Vekua and Amaghleba come from branch addresses in this project's
// data; the others from Wikipedia, Georgian Travel Guide and lossi36.com. [today, x, z, former names]
const FORMER=[
  ['Kote Abkhazi Street',-1200,4200,'Leselidze Street','ლესელიძის ქუჩა'],
  ['David Aghmashenebeli Avenue',-1900,2300,'Plekhanov Avenue','პლეხანოვის გამზირი'],
  ['Alexander Kazbegi Avenue',-5400,0,'Pavlov Street','პავლოვის ქუჩა'],
  ['Merab Kostava Street',-3000,2400,'Lenin Street','ლენინის ქუჩა'],
  ['Giorgi Leonidze Street',-1600,4130,'Kirov Street','კიროვის ქუჩა'],
  ['Ilia Chavchavadze Avenue',-4700,2100,'Nikolai Marr Street','ნიკოლოზ მარის ქუჩა'],
  ['Vladimer Vekua Street',-600,-7400,'Khizanishvili Street','ხიზანიშვილის ქუჩა'],
  ['Amaghleba Street',-1800,4400,'Davitashvili Street','დავითაშვილის ქუჩა']
];
// Names of chains and kinds of places that open a full list, for other spellings and small mistakes.
const CHAINS='bus stop;bus stops;ავტობუსის გაჩერება;გაჩერება;archi;არქი;domus;domus development;დომუსი;anagi;anagi development;ანაგი;lisi development;ლისი დეველოპმენტი;university;universities;school;schools;public school;private school;college;უნივერსიტეტი;სკოლა;საჯარო სკოლა;კერძო სკოლა;კოლეჯი;spar;2 nabiji;ori nabiji;nikora;nikora xl;libre;pharmacy;pharmadepot;psp;aversi;gpc;impex;clean house;sufta sakhli;gvirila;magniti;carrefour;carrefour city;carrefour market;europroduct;subway;dunkin;dunkin donuts;smart;petrol station;gas station;gulf;wissol;socar;rompetrol;lukoil;portal;connect;neogas;frego;eco energy;ekopetrol;galoni;wigo;bp;goodwill;agrohub;mcdonalds;mcdonald;kfc;wendys;mall;shopping mall;bank;bank of georgia;tbc;tbc bank;solo;valuto;metro;metro stations;აფთიაქი;ბანკი;მოლი;მეტრო;ბენზინგასამართი;ორი ნაბიჯი;სუფთა სახლი;მაკდონალდსი;სავაჭრო ცენტრი;ჯიპისი;პსპ;კარფური;ევროპროდუქტი;საქართველოს ბანკი;თიბისი;სპარი;ნიკორა;ლიბრე;ავერსი;გუდვილი;აგროჰაბი;საბვეი;დანკინი;გალფი;ვისოლი;სოკარი;რომპეტროლი;ლუკოილი'.split(';').map(name=>({name,key:parse(name).words.join('')}));
const chainKey=new Map(CHAINS.map(c=>[c.key,c.name]));
export function fullList(q) {
  if(['metro','metro stations','subway','მეტრო'].includes(q)) // the word also names the sandwich restaurants, which come first
    return [...(q==='subway'?[...fastfoodList(q),...venueList(q)]:[]),...metroPlaces];
  return [...marketList(q),...pharmacyList(q),...supermarketList(q),...fastfoodList(q),...fuelList(q),...venueList(q),...bankList(q,PLACES),...educationList(q),...residenceList(q),...stopList(q)];
}

const ALSO={'Freedom Square and City Hall':'|Liberty Square'};

// ---------- index ----------
const LATIN_NAME=/[a-z]/i, GEORGIAN_NAME=/[ა-ჿ]/, CENTRE=[-1540,4060];
const [CORE,OTHER,AREA]=[0,1,2]; // the part of a name that a word belongs to
const kindOf=p=>p[9]?.education ? 'school' : p[9]?.entries ? 'metro' : /bank/i.test(p[9]?.kind) ? 'bank' : /Petrol/.test(p[9]?.kind) ? 'fuel' : /Pharmacy/.test(p[9]?.kind) ? 'pharmacy' : /centre/.test(p[9]?.kind) ? 'mall' : /Sandwich|Coffee|Restaurant/.test(p[9]?.kind) ? 'food' : p[9]?.kind ? 'shop' : 'landmark';
const RANK={landmark:0,area:.3,metro:.5,mall:1,place:2,school:3.4,food:3,bank:3,shop:3.2,pharmacy:3.2,fuel:3.2};

export function createSearch(names,roads) {
  const areas=names.search.filter(s=>s[4]===0), hoods=areas.filter(s=>!/,|District|Square|Gora$|Shanghai/.test(s[0])), full=areas.filter(s=>!s[0].includes(',') && !areas.some(o=>s[0]===o[0]+' District'));
  const areaOf=(x,z)=>{ let best=1e12,h=null; for(const s of hoods) { const d=(s[2]-x)**2+(s[3]-z)**2; if(d<best) { best=d; h=s; } } return h; };
  folded=new Map(); parsed=new Map();
  const docs=[], vocab=new Map(), pairs=[];
  const put=(w,doc,part)=>{ let id=vocab.get(w); if(id===undefined) vocab.set(w,id=vocab.size); pairs.push(id,doc*4+part); };
  // The surname, or what stands last, carries a street's name.
  function putStreet(doc,text,area=false) {
    const {words,raw,types}=parse(text), core=words.findLastIndex(w=>!isNumber(w));
    const seen=new Set(); for(const [i,w] of words.entries()) if(!seen.has(w)) { seen.add(w); put(w,doc,area ? AREA : i===core || core<0 || (core>0 && raw[i][0]==='-' && !isNumber(w)) ? CORE : OTHER); }
    if(!area) { const joined=words.filter((w,i)=>raw[i][0]==='-' && !isNumber(w)); if(joined.length>1) put(joined.join(''),doc,CORE); for(const t of new Set(types)) put('~'+t,doc,OTHER); }
  }

  // Streets: names that mean the same are grouped, then pieces near each other are joined.
  const byId=new Map(); for(const r of roads) if(r.id<65535 && r.k<5) { if(!byId.has(r.id)) byId.set(r.id,[]); byId.get(r.id).push(r); }
  const keyOf=text=>{ const p=parse(text); return p.words.join(' ')+'~'+(p.type??''); };
  const root=new Map(), find=k=>{ while(root.get(k)!==k) k=root.get(k); return k; }, join=(a,b)=>{ for(const k of [a,b]) if(!root.has(k)) root.set(k,k); root.set(find(a),find(b)); };
  // A few Georgian names in the data belong to a crossing street; there the kinds of street differ.
  const split=([a,b])=>{ const en=LATIN_NAME.test(a) || !GEORGIAN_NAME.test(a) ? a : '', ka=en ? (GEORGIAN_NAME.test(b) ? b : '') : a; return [en,en && ka && parse(en).type!==parse(ka).type && parse(ka).type ? '' : ka]; };
  const entry=new Map(), named=new Map(), surname=p=>p.words.findLast(w=>!isNumber(w));
  for(const id of byId.keys()) { const [en,ka]=split(names.names[id]), a='e'+keyOf(en), b='k'+keyOf(ka); entry.set(id,[en,ka]); if(en) join(a,a); if(ka) join(b,b); if(en && ka) join(a,b); }
  // The points list pairs Georgian with English for some lines that carry only one of them.
  const alike=(a,b)=>{ const p=parse(a), q=parse(b), x=surname(p), y=surname(q); return !!x && !!y && p.type===q.type && p.words.filter(isNumber).join()===q.words.filter(isNumber).join() && (x.startsWith(stem(y)) || y.startsWith(stem(x)) || distance(x,y,2,false)<3); };
  for(const s of names.search) if(s[4]===1) { const [en,ka]=split(s), a='e'+keyOf(en), b='k'+keyOf(ka); if(!en || !ka || !(root.has(a) || root.has(b)) || !alike(en,ka)) continue; if(!named.has(b)) named.set(b,en); if(!named.has(a)) named.set(a,ka); join(a,b); }
  const groups=new Map(), groupKey=([en,ka])=>find(ka ? 'k'+keyOf(ka) : 'e'+keyOf(en));
  for(const [id,list] of byId) { const k=groupKey(entry.get(id)); if(!groups.has(k)) groups.set(k,[]); for(const r of list) groups.get(k).push(r); }
  const streets=[];
  const samples=r=>{ const o=[], step=Math.max(1,r.m>>4); for(let i=0;i<r.m;i+=step) o.push(r.c[i*3],r.c[i*3+2]); o.push(r.c[r.m*3-3],r.c[r.m*3-1]); return o; };
  const near=(p,q,g)=>{ for(let i=0;i<p.length;i+=2) for(let j=0;j<q.length;j+=2) if((p[i]-q[j])**2+(p[i+1]-q[j+1])**2<g*g) return true; return false; };
  function clusters(points,gap) {
    const out=[], left=new Set(points.keys());
    for(const first of left) {
      const set=[first]; left.delete(first);
      for(let i=0;i<set.length;i++) for(const j of left) if(near(points[set[i]],points[j],gap)) { left.delete(j); set.push(j); }
      out.push(set);
    }
    return out;
  }
  const heaviest=m=>{ let b='',w=-1; for(const [k,v] of m) if(k && v>w) { w=v; b=k; } return b; };
  function addStreet(en,ka,x,z,len,k,pieces,extra) {
    const type=parse(en||ka).type, s={en,ka,x,z,len,k,pieces,type,side:SIDE.has(type),route:/[—\/]/.test(en||ka),area:areaOf(x,z),addr:null,points:null};
    s.weight=Math.min(4,Math.max(0,Math.log2(len/100+1)*.55+[1.3,.9,.3,0,-.3][k]-Math.hypot(x-CENTRE[0],z-CENTRE[1])/3500+1));
    streets.push(s); const doc=docs.push({kind:'street',s})-1;
    for(const t of [en,ka,...extra]) if(t) putStreet(doc,t);
    if(s.area) for(const t of s.area.slice(0,2)) if(t) putStreet(doc,t,true);
    return s;
  }
  const russian=new Map(); for(const s of names.search) if(s[4]===1 && s[5]) russian.set(s[0]+'|'+s[1],s[5]);
  for(const list of groups.values()) {
    let sets=clusters(list.map(samples),250).map(set=>set.map(i=>list[i]));
    if(sets.length>1) { // two parts that one neighbourhood name could not tell apart stay together
      const by=new Map(); for(const set of sets) { const m=set.reduce((a,r)=>r.m>a.m?r:a), a=areaOf(m.c[(m.m>>1)*3],m.c[(m.m>>1)*3+2])?.[0]; by.has(a) ? by.get(a).push(...set) : by.set(a,[...set]); }
      sets=[...by.values()];
    }
    for(const set of sets) {
      const E=new Map(), K=new Map(), extra=new Set(), kinds=[0,0,0,0,0]; let len=0, X=0, Z=0;
      for(const r of set) { const l=r.s[r.m-1]||1, [en,ka]=entry.get(r.id), [a,b]=names.names[r.id]; len+=l; kinds[r.k]+=l; E.set(en,(E.get(en)||0)+l); K.set(ka,(K.get(ka)||0)+l); if(russian.has(a+'|'+b)) extra.add(russian.get(a+'|'+b)); const m=r.m>>1; X+=r.c[m*3]*l; Z+=r.c[m*3+2]*l; }
      let ka=heaviest(K), en=heaviest(E); en||=named.get('k'+keyOf(ka))||''; ka||=named.get('e'+keyOf(en))||''; X/=len; Z/=len;
      for(const t of [...E.keys(),...K.keys()]) if(t!==en && t!==ka) extra.add(t);
      let best=1e12, x=X, z=Z; for(const r of set) for(let i=0;i<r.m;i++) { const d=(r.c[i*3]-X)**2+(r.c[i*3+2]-Z)**2; if(d<best) { best=d; x=r.c[i*3]; z=r.c[i*3+2]; } }
      addStreet(en,ka,x,z,len,kinds.indexOf(Math.max(...kinds)),set,extra);
    }
  }
  for(const [s,en,ka] of names.search.filter(s=>s[4]===1).map(s=>[s,...split(s)]).sort((a,b)=>!a[2]-!b[2])) { // the few that have a point but no line of their own
    if((en && root.has('e'+keyOf(en))) || (ka && root.has('k'+keyOf(ka)))) continue;
    addStreet(en,ka,s[2],s[3],60,3,null,s[5] ? [s[5]] : []); if(en) root.set('e'+keyOf(en),'e'+keyOf(en)); if(ka) root.set('k'+keyOf(ka),'k'+keyOf(ka));
  }

  // Which address book spellings ("V. Barnov Str.", "ბარნოვის ქუჩა") mean which street names.
  const bookKey=(p,type=p.type??'street')=>stem(surname(p)??'')+'~'+type+'~'+p.words.filter(isNumber).join(','), book=new Map();
  for(const s of streets) for(const t of new Set([s.en,s.ka])) if(t) { const p=parse(t), k=bookKey(p); if(!book.has(k)) book.set(k,[]); book.get(k).push([s,p.words.filter(w=>!isNumber(w)).slice(0,-1)]); }
  const agrees=(a,b)=>a.every(w=>b.some(v=>v.startsWith(w) || w.startsWith(v) || stem(v)===stem(w))) || b.every(w=>a.some(v=>v.startsWith(w) || w.startsWith(v)));
  const lost=new Map();
  names.addr.s.forEach((t,id)=>{
    if(!t) return; const p=parse(t), own1=surname(p), first=p.words.filter(w=>!isNumber(w)).slice(0,-1).filter(w=>stem(w)!==stem(own1)); let hit=false;
    for(const type of p.type ? [p.type] : ['avenue','street','square']) if(!hit) for(const [s,own] of book.get(bookKey(p,type))||[]) if(agrees(first,own)) { (s.addr??=[]).push(id); hit=true; }
    if(!hit) lost.set(id,[]);
  });
  for(const a of names.addr.a) lost.get(a[3])?.push(a);
  for(const [id,list] of lost) for(const set of clusters(list.map(a=>[a[0],a[1]]),400)) { // known from house numbers alone
    const at=set.map(i=>list[i]), t=names.addr.s[id]; if(/[а-я]/i.test(t)) continue; const en=LATIN_NAME.test(t) ? t : '', m=at[at.length>>1];
    const s=addStreet(en,en ? '' : t,m[0],m[1],40,4,null,[]); s.addr=[id]; s.route||=!s.type; s.points=at.map(a=>[a[0],a[1]]);
  }
  for(const [name,x,z,...old] of FORMER) {
    const k=keyOf(name); let s=null; for(const t of streets) if(t.en && keyOf(t.en)===k && Math.hypot(t.x-x,t.z-z)<2500 && (!s || t.len>s.len)) s=t;
    if(!s) continue; const doc=docs.push({kind:'street',s,old:old[0]})-1; for(const t of old) putStreet(doc,t);
  }

  // Places. Chains share their street's name, which counts as the lesser part.
  const plain=t=>parse(t.replace(/ and .*/,'')), sameName=(p,q)=>p.words.length===q.words.length && p.words.every((w,i)=>w===q.words[i] || stem(w)===stem(q.words[i])) && (p.type===q.type);
  const titles=[];
  function putPlace(kind,ref,title,ka,more,x,z) {
    const doc=docs.push({kind,ref,x,z})-1, own=new Map(); const cut=kind==='landmark' || kind==='metro' || kind==='mall' || kind==='place' || kind==='area' ? title : title.split(' · ')[0];
    const add=(t,part)=>{ const p=parse(t); for(const w of [...p.words,...p.types.map(t=>'~'+t)]) if(!(own.get(w)<=part)) own.set(w,part); };
    add(cut,CORE); if(cut===title) add(ka,CORE); add(title+' '+ka+' '+more,OTHER); for(const [w,part] of own) put(w,doc,part);
    docs[doc].size=parse(cut).words.length;
    const exact=[parse(cut)]; if(plain(cut).type) exact.push(plain(cut)); if(ALSO[title]) exact.push(parse(ALSO[title]));
    const main=exact.length; exact.push(plain(cut)); if(ka) exact.push(parse(ka)); if(kind==='metro') exact.push(parse('Metro '+cut.replace(' Metro','')),parse('მეტრო '+ka)); if(kind==='landmark' && !(ref[8]<=750)) for(const t of more.split('|')) exact.push(parse(t));
    if(cut===title) titles.push([doc,exact,main]);
  }
  const streetKeys=new Set(streets.filter(s=>s.en).map(s=>stem(surname(parse(s.en))??'')+'~'+s.type));
  for(const p of PLACES) {
    const [ka,...more]=p[1].split('|'), kind=kindOf(p), q=parse(p[0]);
    // "Rustaveli Avenue" is both a landmark and a street: one result, the street.
    if(kind==='landmark' && ['street','avenue'].includes(q.type)) { const local=parse(ka), s=streets.filter(s=>s.type===q.type && s.en && Math.hypot(s.x-p[2],s.z-p[3])<900 && (stem(surname(parse(s.en))??'')===stem(surname(q)) || s.ka && surname(parse(s.ka))===surname(local))).sort((a,b)=>b.len-a.len)[0]; if(s) { s.place=p; continue; } }
    const title=kind==='school' ? p[0].split(' · ')[0] : p[0]; // the building counts less than the school, and house names in brackets not at all
    putPlace(kind,p,title,ka,more.join('|')+(title===p[0] ? '' : '|'+p[0].slice(title.length+3).replace(/\(.*?\)/g,' '))+(ALSO[p[0]]??''),p[2],p[3]);
  }
  for(const s of full) putPlace('area',s,s[0],s[1],s[5],s[2],s[3]);
  for(const s of names.search) if(s[4]===2 && !superseded(s[5],s[2],s[3])) putPlace('place',s,s[0],s[1],s[5],s[2],s[3]);

  // Word lists in flat arrays: for word i, posts[start[i]] to posts[start[i+1]].
  const words=[...vocab.keys()], start=new Uint32Array(words.length+1), posts=new Uint32Array(pairs.length/2);
  for(let i=0;i<pairs.length;i+=2) start[pairs[i]+1]++;
  for(let i=0;i<words.length;i++) start[i+1]+=start[i];
  { const at=start.slice(); for(let i=0;i<pairs.length;i+=2) posts[at[pairs[i]]++]=pairs[i+1]; }
  pairs.length=0; folded=parsed=null; entry.clear(); groups.clear(); byId.clear(); book.clear(); lost.clear(); russian.clear(); vocab.clear(); root.clear(); const lookup=new Map(words.map((w,i)=>[w,i]));

  // ---------- matching ----------
  const n=docs.length, step=new Uint8Array(n), cost=new Float32Array(n), here=new Float32Array(n), hit=new Uint8Array(n), typed=new Uint8Array(n);
  function similar(w,fuzzy,last) { // [word, cost]
    const out=[], i=lookup.get(w); if(i!==undefined) out.push([i,0]); if(isNumber(w)) return out;
    const s=stem(w), max=!fuzzy ? 0 : w.length<4 ? 0 : w.length<7 ? 1 : 2;
    for(let i=0;i<words.length;i++) {
      const v=words[i]; if(v===w || v[0]==='~') continue;
      if(s.length>2 && v.startsWith(s) && stem(v)===s) out.push([i,.1]);
      else if(v.startsWith(w) && (last || w.length<2 || w.length>2)) out.push([i,1+Math.min(1,(v.length-w.length)*.08)]);
      else if(max && !isNumber(v)) { const d=distance(w,v,max,false); if(d<=max) out.push([i,2+d*2]); else if(w.length>5 && v.length>w.length && distance(w,v,1,true)===1) out.push([i,5]); }
    }
    return out;
  }
  function match(q,fuzzy,need=q.words.length) {
    step.fill(0); typed.fill(0); const live=[]; let level=0;
    for(const [i,w] of q.words.entries()) {
      const list=similar(w,fuzzy,i===q.words.length-1).sort((a,b)=>a[1]-b[1]); let any=false;
      for(const [id,c] of list) for(let j=start[id];j<start[id+1];j++) {
        const d=posts[j]>>2, part=posts[j]&3;
        if(level===0 && step[d]===0) { step[d]=1; cost[d]=0; here[d]=c; hit[d]=1<<part; live.push(d); any=true; }
        else if(level && step[d]===level) { step[d]=level+1; cost[d]+=here[d]; here[d]=c; hit[d]|=1<<part; any=true; }
        else if(step[d]===level+1) { hit[d]|=1<<part; if(c<here[d]) here[d]=c; }
      }
      if(any) level++; else if(need===q.words.length) return [];
    }
    if(level<need) return [];
    for(const t of q.types) { const id=lookup.get('~'+t); if(id!==undefined) for(let j=start[id];j<start[id+1];j++) typed[posts[j]>>2]++; }
    const out=[];
    for(const d of live) if(step[d]===level) {
      const doc=docs[d], c=cost[d]+here[d], core=hit[d]&1; let score;
      if(doc.kind==='street') {
        if(!(hit[d]&3)) continue; // only the neighbourhood matches
        const s=doc.s; score=c*2+(core ? 0 : 5)+(q.types.length && s.type!==q.type ? (s.side!==SIDE.has(q.type) ? 5 : 3) : 0)+(s.side && !SIDE.has(q.type) ? 5 : 0)-s.weight+(doc.old ? .2 : 0)+(s.route ? 5 : 0)+(!q.types.length && !s.side && s.type!=='alley' && LESSER.has(s.type) ? 2 : 0);
      } else score=c*2+(core ? 0 : 2.5)+RANK[doc.kind]+Math.max(0,doc.size-q.words.length)*.3+(q.types.length && !typed[d] ? 1.5 : 0)+(doc.kind==='metro' && q.words.includes('metro') ? -3 : 0);
      out.push({doc,d,score,whole:c<.35*q.words.length && !!core && (doc.kind!=='street' || !(hit[d]&4)),fuzzy:c>=2.5*q.words.length || here[d]>=4});
    }
    return out.sort((a,b)=>a.score-b.score || a.d-b.d);
  }

  // ---------- addresses ----------
  const numberOf=t=>{ const m=norm(t).replace(/^[n№#]\s*/,'').match(/^(\d+)\s*[-–]?\s*([a-zა-ჰа-я])?/); return m ? [+m[1],m[2] ? fold(m[2]) : ''] : null; };
  function houses(s,want) {
    if(!s.addr) return null; const ids=new Set(s.addr), [w,letter]=numberOf(want), exactText=norm(want).replace(/\s/g,''); let best=null,rank=1e9;
    const pts=s.points ? [s.points.flat()] : s.pieces ? s.pieces.map(r=>{ const o=[]; for(let i=0;i<r.m;i++) o.push(r.c[i*3],r.c[i*3+2]); return o; }) : [[s.x,s.z]];
    for(const a of names.addr.a) {
      if(!ids.has(a[3])) continue; const v=numberOf(a[2]); if(!v) continue;
      const diff=Math.abs(v[0]-w), r=norm(a[2]).replace(/\s/g,'')===exactText ? 0 : !diff ? (v[1]===letter ? 1 : 2) : 3+diff+((v[0]-w)%2 ? 2.5 : 0);
      if(r>rank) continue; let d=1e12; for(const p of pts) for(let i=0;i<p.length;i+=2) d=Math.min(d,(p[i]-a[0])**2+(p[i+1]-a[1])**2);
      if(d>180*180) continue; if(r<rank || d<best.d) { best={a,d,near:r>2}; rank=r; }
    }
    return best;
  }
  // "rustaveli 24", "24 Rustaveli Ave", "რუსთაველის 24". A number inside a name ("26 May Square") stays a name.
  function splitNumber(text) {
    const t=text.trim().replace(/[,;]/g,' ').replace(/\s+/g,' '), num='(?:[n№#]\\s*|no\\.?\\s*)?(\\d+\\s?[a-zა-ჰ]?(?:[/-]\\d+\\s?[a-zა-ჰ]?)*)', a=t.match(new RegExp('^(.*\\S)\\s+'+num+'$','iu')), b=t.match(new RegExp('^'+num+'\\s+(.+)$','iu')), out=[];
    if(a) out.push([a[1],a[2]]); if(b && !/^\d+\s?(st|nd|rd|th)$/i.test(b[1])) out.push([b[2],b[1]]);
    return out;
  }

  // ---------- results ----------
  const streetItem=(m)=>({kind:'street',title:m.s.en||m.s.ka,ka:m.s.en ? m.s.ka : '',street:m.s,old:m.old,x:m.s.x,z:m.s.z,area:m.s.area?.[0]});
  const placeItem=p=>({kind:kindOf(p),title:p[0],ka:p[1].split('|')[0],place:p,x:p[2],z:p[3],detail:p[9]?.entries ? 'Metro line '+p[9].line : p[9]?.kind?.replace(' · ','') || 'Landmark'});
  const nameItem=s=>({kind:s[4]===0 ? 'area' : 'place',title:s[0],ka:s[1]!==s[0] ? s[1] : '',name:s,x:s[2],z:s[3],detail:s[4]===0 ? 'Neighbourhood' : s[5][0].toUpperCase()+s[5].slice(1)});
  const item=doc=>doc.kind==='street' ? streetItem(doc) : Array.isArray(doc.ref[9]) || doc.kind!=='area' && doc.kind!=='place' ? {...placeItem(doc.ref),area:areaOf(doc.x,doc.z)?.[0]} : {...nameItem(doc.ref),area:doc.kind==='place' ? areaOf(doc.x,doc.z)?.[0] : undefined};
  const once=list=>{ const s=new Set(); return list.filter(m=>{ const k=m.doc.s??m.doc; return !s.has(k) && s.add(k); }); };
  // The same station, landmark or square often stands in two lists; the first one stays.
  function distinct(ms,shown) {
    const out=[], keys=shown.map(m=>[placeKey(m.doc),m.doc.x??m.doc.s?.x,m.doc.z??m.doc.s?.z]);
    for(const m of ms) { const k=placeKey(m.doc); if(!keys.some(([t,x,z])=>t===k && Math.hypot(x-m.doc.x,z-m.doc.z)<500)) { out.push(m); keys.push([k,m.doc.x,m.doc.z]); } }
    return out;
  }
  const placeKey=d=>{ if(d.key!==undefined) return d.key; const p=parse(d.s ? d.s.en||d.s.ka : d.ref[0]), w=p.words.filter(w=>w!=='metro').map(stem); return d.key=(d.kind==='metro' || d.ref?.[5]==='station' ? 'M ' : d.kind==='area' && p.type!=='square' ? 'A ' : '')+w.join(' ')+'~'+(p.type??''); };

  // Chains by any spelling of their name, with a street or branch number after it.
  function chain(text,loose) {
    const q=norm(text.trim()).replace(/\s+/g,' '), direct=fullList(q); if(direct.length) return direct;
    const parts=q.split(' ');
    for(let i=parts.length;i>0;i--) {
      const key=parse(parts.slice(0,i).join(' ')).words.join(''), rest=parts.slice(i).join(' '); if(key.length<2) continue;
      let name=chainKey.get(key); if(!name && loose && !rest && key.length>4) name=CHAINS.find(c=>c.key.length>4 && distance(key,c.key,key.length>7 ? 2 : 1,false)<=(key.length>7 ? 2 : 1))?.name;
      if(name) { const list=fullList(rest ? name+' '+rest : name); if(list.length) return list; }
    }
    return null;
  }
  function attempt(text,fuzzy) {
    const q=parse(text); if(!q.words.length) { if(!q.types.length) return null; }
    const variants=[q]; const spare=w=>w==='tbilisi' || w==='tbilisis' || w==='georgia' || w==='sakartvelo' || w==='sakartvelos' || w==='the' || w==='near' || w==='in';
    if(q.words.length>1 && q.words.some(spare)) variants.push({...q,words:q.words.filter(w=>!spare(w))});
    const last=norm(text.trim()).split(/[\s,.]+/).pop();
    if(q.words.length>1 && last.length>1 && !typeOf(last) && TYPEWORDS.some(w=>w.startsWith(last))) variants.push({...q,words:q.words.slice(0,-1),types:[TYPE.get(TYPEWORDS.find(w=>w.startsWith(last)))],type:TYPE.get(TYPEWORDS.find(w=>w.startsWith(last)))});
    if(fuzzy) { const i=q.raw.findLastIndex(w=>w.length>4 && !lookup.has(fold(w)) && TYPEWORDS.some(t=>distance(w,t,2,false)<=(w.length>5 ? 2 : 1))); if(i>0) { const type=TYPE.get(TYPEWORDS.find(t=>distance(q.raw[i],t,2,false)<=(q.raw[i].length>5 ? 2 : 1))); variants.unshift({...q,words:q.words.filter((_,j)=>j!==i),types:[type],type}); } }
    let result=null;
    for(const v of variants) {
      if(!v.words.length) continue;
      let found=match(v,fuzzy), streetsFound=once(found.filter(m=>m.doc.kind==='street')); const exactIds=new Map(); for(const [d,names,main] of titles) { // "Mtatsminda" is the neighbourhood before it is short for the tower there
        const i=names.findIndex(p=>sameName(v,p)); if(i>=0) exactIds.set(d,RANK[docs[d].kind]+(docs[d].kind==='landmark' && i>=main && !v.type ? .4 : 0)); }
      if(!found.length) continue;
      const others=found.filter(m=>m.doc.kind!=='street'), exact=others.filter(m=>exactIds.has(m.d)).sort((a,b)=>exactIds.get(a.d)-exactIds.get(b.d) || a.score-b.score), sameStreet=streetsFound.some(m=>m.whole && !m.doc.s.route && !LESSER.has(m.doc.s.type));
      const long=v.words.filter(w=>!isNumber(w)).length+v.types.length>1, first=exact.filter(m=>m.doc.kind==='landmark' && long || !sameStreet).slice(0,1);
      if(first.length) streetsFound=streetsFound.filter(m=>m.whole); // "Tbilisi Mall" is not a street beginning with Mal
      const r={q:v,streets:streetsFound,first,others:distinct([...exact.filter(m=>!first.includes(m)),...others.filter(m=>!exact.includes(m))],[...first,...streetsFound.slice(0,20)]),sure:first.length>0 || sameStreet,strong:streetsFound.length>0 || first.length>0};
      if(!result || r.strong && !result.strong) result=r;
      if(result.strong) break;
    }
    return result;
  }
  function addresses(text,fuzzy) {
    const whole=attempt(text,false); if(whole?.streets.some(m=>m.whole && !m.doc.s.side) || whole?.first.length) return null;
    for(const [name,no] of splitNumber(text)) {
      const r=attempt(name,fuzzy); if(!r?.streets.length || r.first.length && !r.streets.some(m=>m.whole)) continue;
      const out=[], best=r.streets[0].score;
      for(const [i,m] of r.streets.slice(0,10).entries()) {
        if(m.score>best+4.5 || out.length>4) break; const h=houses(m.doc.s,no); if(!h || h.near && (i && out.length || i>2)) continue;
        const it=streetItem(m.doc), n=h.a[2].trim(); out.push({...it,kind:'address',title:it.title+' '+n,ka:it.ka ? it.ka+' '+n : '',x:h.a[0],z:h.a[1],area:areaOf(h.a[0],h.a[1])?.[0],missing:h.near ? no : undefined});
      }
      if(out.length || r.streets[0].whole) return {out,r,no};
    }
    return null;
  }
  const seen=(text,q)=>({words:q ? q.words : parse(text).words});
  /** Results for a text: {groups:[{title,items,more}], note, words}. Items hold what they point at. */
  function query(text) {
    text=text.trim(); if(!text) return {groups:[],words:[]};
    const listed=list=>({groups:[{title:'',items:list.map(placeItem)}],words:parse(text).words,full:true});
    let list=chain(text,false); if(list) return listed(list);
    const pack=(r,house,note)=>{
      const groups=[], own=new Set(), take=ms=>ms.map(m=>item(m.doc)), whole=r.streets.some(m=>m.whole);
      if(house) { groups.push({title:house.out.length>1 ? 'Addresses' : 'Address',items:house.out}); if(!house.out.length) { groups.pop(); note='No house numbers are known on this street'; } else if(house.out[0].missing) note='No. '+house.no+' is not on the map. The nearest known number is shown'; }
      if(r.first.length && !house) groups.push({title:'Best match',items:take(r.first)});
      const S=take(r.streets), shown=house ? 3 : r.first.length ? 4 : 6;
      if(S.length) groups.push({title:'Streets',items:S.slice(0,shown),more:S.slice(shown,shown+60)});
      if(house) return {groups,note,...seen(text,r.q)};
      const P=r.others.filter(m=>m.score<20), near=P.filter(m=>m.doc.kind in {landmark:1,area:1,metro:1,mall:1,place:1,school:1}), shops=P.filter(m=>!near.includes(m));
      if(near.length) groups.push({title:'Places',items:take(near.slice(0,whole ? 4 : 6)),more:take(near.slice(whole ? 4 : 6,40))});
      if(shops.length) groups.push({title:'Shops and services',items:take(shops.slice(0,S.length || near.length ? 4 : 12)),more:take(shops.slice(S.length || near.length ? 4 : 12,60))});
      return {groups,note,...seen(text,r.q)};
    };
    const strict=(t,note)=>{ const house=splitNumber(t).length ? addresses(t,false) : null; if(house) return pack(house.r,house,note); const r=attempt(t,false); return r && {r,note}; };
    const plainResult=strict(text); if(plainResult?.groups) return plainResult;
    if(plainResult?.r.strong) {
      // A rare name may be a slip for a common one.
      const r=plainResult.r, g=pack(r,null); if(r.first.length || r.streets.length>2 || !r.streets[0].whole) return g;
      const other=attempt(text,true)?.streets.filter(m=>m.score<6 && !m.doc.s.side && !r.streets.some(o=>o.doc.s===m.doc.s)).slice(0,3)??[];
      if(other.length) g.groups.splice(1,0,{title:'Similar street names',items:other.map(m=>item(m.doc))}); return g;
    }
    if(text.length>2 && !plainResult) for(const t of layouts(text)) {
      const l=chain(t,false); if(l) return {...listed(l),words:parse(t).words,note:'Showing results for “'+t+'”'};
      const r=strict(t); if(r?.groups) return {...r,note:r.note??'Showing results for “'+t+'”'};
      if(r && r.r.strong && r.r.streets[0]?.score<4+r.r.q.words.length*2 || r?.r.first.length) return pack(r.r,null,'Showing results for “'+t+'”');
    }
    if(!plainResult) { list=chain(text,true); if(list) return {...listed(list),note:'Showing the closest name'}; }
    const house=splitNumber(text).length ? addresses(text,true) : null; if(house?.out.length) return pack(house.r,house);
    const loose=attempt(text,true);
    if(plainResult) { // places fit as typed; streets that nearly fit follow them
      const g=pack(plainResult.r,null); if(loose?.streets.length) g.groups.push({title:'Similar street names',items:loose.streets.slice(0,3).map(m=>item(m.doc))}); return g;
    }
    if(loose) return pack(loose,null,'Showing close spellings');
    return {groups:[],...seen(text),near:suggest(text)};
  }
  // Closest names when nothing fits: first fewer words, then the most similar words.
  function suggest(text) {
    const q=parse(text), out=[];
    for(const w of q.words.toSorted((a,b)=>b.length-a.length)) if(w.length>2 && !isNumber(w)) out.push(...match({words:[w],types:q.types,type:q.type},true).slice(0,3));
    if(!out.length && q.words.length) {
      const w=q.words.reduce((a,b)=>b.length>a.length ? b : a), best=[];
      if(w.length>3 && !isNumber(w)) for(let i=0;i<words.length;i++) if(words[i][0]!=='~' && !isNumber(words[i])) { const d=distance(w,words[i],Math.ceil(w.length*.45),false); if(d<99) best.push([d+(words[i][0]===w[0] ? 0 : .5),i]); }
      for(const [,i] of best.sort((a,b)=>a[0]-b[0]).slice(0,4)) out.push(...match({words:[words[i]],types:[]},false).slice(0,1));
    }
    return once(out).slice(0,4).map(m=>item(m.doc));
  }
  // A result chosen earlier, found again by its name and position.
  function recall({k,t,x,z}) {
    if(k==='address') return null;
    for(const d of docs) if((d.kind==='street')===(k==='street') && !d.old) { const X=d.s?.x??d.x, Z=d.s?.z??d.z; if(Math.abs(X-x)<40 && Math.abs(Z-z)<40 && (k==='street' ? d.s.en||d.s.ka : d.ref[0])===t) return item(d); }
    return null;
  }
  const popular=()=>[query('rustaveli avenue'),query('aghmashenebeli avenue'),query('chavchavadze avenue'),query('kote abkhazi')].map(r=>r.groups.flatMap(g=>g.items).find(i=>i.kind==='street')).concat(['Freedom Square and City Hall','Narikala Fortress','Holy Trinity Cathedral','Old Tbilisi'].map(t=>PLACES.find(p=>p[0]===t)).map(p=>p && {...placeItem(p),area:areaOf(p[2],p[3])?.[0]})).filter(Boolean);
  return {query,recall,popular,streets,size:{docs:docs.length,words:words.length,posts:posts.length}};
}

// Splits a shown name into [text, matched] parts for the emphasis in the list.
export function marks(text,query) {
  const out=[]; let at=0;
  for(const m of text.matchAll(/[\p{L}\p{N}’']+/gu)) {
    const w=m[0].toLowerCase(), f=fold(w); let n=0;
    for(const q of query) {
      if(!f || !q) continue; if(f===q || (q.length>2 && stem(f)===stem(q))) { n=m[0].length; break; }
      if(!isNumber(q) && f.startsWith(q)) { let i=1; while(i<w.length && fold(w.slice(0,i)).length<q.length) i++; while(i<w.length && fold(w.slice(0,i+1))===fold(w.slice(0,i))) i++; n=Math.max(n,i); }
      else if(q.length>3 && distance(q,f,q.length<7 ? 1 : 2,false)<3) n=Math.max(n,m[0].length);
    }
    if(n) { if(m.index>at) out.push([text.slice(at,m.index),false]); out.push([text.slice(m.index,m.index+n),true]); at=m.index+n; }
  }
  if(at<text.length) out.push([text.slice(at),false]);
  return out;
}
