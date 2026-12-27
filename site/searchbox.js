// The search box: list, keyboard, suggestions and recent choices. The ranking is in search.js.
import {marks} from './search.js';

const KEY='tbilisi3d.recent', KEEP=5;
const label={street:'Street',address:'Address',area:'Neighbourhood',landmark:'Landmark',metro:'Metro',mall:'Shopping centre'};
const line=d=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
const shapes={
  street:line('M7 20 10 4M17 20 14 4M12 5v2M12 11v2M12 17v2'), address:line('M4 11 12 4l8 7M6 10v10h12V10M10 20v-6h4v6'),
  area:line('M3 20V10l5-3v13M8 20V4l7 3v13M15 20v-9l6 2v7M2 20h20'), landmark:line('m12 3 2.6 5.8 6.4.7-4.8 4.2 1.4 6.3L12 16.8 6.4 20l1.4-6.3L3 9.5l6.4-.7z'),
  metro:line('M4 19 8 6l4 8 4-8 4 13'), shop:line('M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2'), food:line('M7 3v7M5 3v5a2 2 0 0 0 4 0V3M7 10v11M17 21V3c-3 1-4 5-4 9h4'),
  school:line('M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9v6'), bank:line('M3 9l9-5 9 5zM6 12v5M10 12v5M14 12v5M18 12v5M4 20h16'), fuel:line('M5 20V5h8v15M4 20h10M8 8h2M13 11h2v5a2 2 0 0 0 4 0V9l-3-3'),
  pharmacy:line('M9 4h6v5h5v6h-5v5H9v-5H4V9h5z'), recent:line('M12 7v5l3 2M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4'), place:line('M12 21s7-6.5 7-11.5a7 7 0 0 0-14 0C5 14.500 12 21 12 21zM12 7.500v4M10 9.500h4')
};
shapes.mall=shapes.shop;
const pictures={}; // one parsed drawing for each kind, copied for every row
function picture(kind) {
  if(!pictures[kind]) { const i=document.createElement('i'); i.setAttribute('aria-hidden','true'); i.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20">'+(shapes[kind]??shapes.place)+'</svg>'; pictures[kind]=i; }
  return pictures[kind].cloneNode(true);
}
const el=(tag,cls,text)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(text!==undefined) e.textContent=text; return e; };
const far=d=>d<950 ? Math.max(50,Math.round(d/50)*50)+' m' : (d/1000).toFixed(d<9500 ? 1 : 0)+' km';

/** engine() gives the search from search.js; choose(item) flies there; clear() ends a choice; here() is the point in view. */
export function searchBox({input,list,status,engine,choose,clear,here}) {
  let options=[], sel=-1, serial=0;
  const load=()=>{ try { const v=JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const save=v=>{ try { localStorage.setItem(KEY,JSON.stringify(v)); } catch {} };
  const open=()=>{ list.hidden=false; input.setAttribute('aria-expanded','true'); };
  const close=()=>{ list.hidden=true; input.setAttribute('aria-expanded','false'); input.removeAttribute('aria-activedescendant'); };
  function select(i,scroll) {
    if(options[sel]) { options[sel].b.classList.remove('on'); options[sel].b.setAttribute('aria-selected','false'); }
    sel=i; const o=options[i]; if(!o) { input.removeAttribute('aria-activedescendant'); return; }
    o.b.classList.add('on'); o.b.setAttribute('aria-selected','true'); input.setAttribute('aria-activedescendant',o.b.id);
    if(scroll) { if(i===0) list.scrollTop=0; else o.b.scrollIntoView({block:'nearest'}); }
  }
  const emphasis=(node,text,words)=>{ if(!words?.length) { node.textContent=text; return node; } for(const [s,hit] of marks(text,words)) node.append(hit ? el('mark','',s) : s); return node; };
  function second(it) {
    const kind=it.missing ? 'No. '+it.missing+' not found, nearest number' : label[it.kind] ?? it.detail;
    const near=it.distance || !['street','area','landmark','address'].includes(it.kind) ? far(Math.hypot(it.x-here()[0],it.z-here()[1])) : '';
    return [it.old && 'formerly '+it.old,it.kind==='metro' ? it.detail : it.kind==='landmark' && it.detail!=='Landmark' ? it.detail : kind,it.area!==it.title && it.area,near].filter(Boolean).join(' · ');
  }
  function row(it,words,run,icon=it.kind) {
    const li=el('li'), b=el('button'), i=options.length; li.setAttribute('role','presentation');
    b.type='button'; b.id='r'+i; b.tabIndex=-1; b.setAttribute('role','option'); b.setAttribute('aria-selected','false');
    const title=emphasis(el('span','t'),it.title,words), small=el('small'); // the title stays the first child
    if(it.ka) { small.append(emphasis(el('span','ka'),it.ka,words)); small.append(el('br')); }
    small.append(second(it)); b.append(title,small);
    b.append(picture(icon));
    options.push({b,run}); b.onclick=run; b.onpointermove=()=>{ if(sel!==i) select(i); };
    li.append(b); return li;
  }
  const head=(text,button)=>{ const li=el('li','h',text); li.setAttribute('role','presentation'); if(button) li.append(button); return li; };
  const pickRow=(it,words,icon)=>row(it,words,()=>pick(it),icon);
  function pick(it) {
    const me={k:it.kind,t:it.title,a:it.ka,n:it.area,x:Math.round(it.x),z:Math.round(it.z)};
    save([me,...load().filter(r=>r.k!==me.k || r.t!==me.t || r.x!==me.x)].slice(0,KEEP));
    close(); input.blur(); choose(it);
  }
  function more(group,words,rows) {
    const li=el('li'), b=el('button','more','Show '+group.more.length+' more'), i=options.length; li.setAttribute('role','presentation');
    b.type='button'; b.id='r'+i; b.tabIndex=-1; b.setAttribute('role','option'); b.setAttribute('aria-selected','false');
    const run=()=>{ // the new rows take the place of this one, and the ones after it move down
      const top=list.scrollTop, fresh=group.items.length; group.items=group.items.concat(group.more); group.more=null; draw(rows); select(options.findIndex(o=>o.item===group.items[fresh])); list.scrollTop=top; input.focus({preventScroll:true});
    };
    options.push({b,run}); b.onclick=run; b.onpointermove=()=>{ if(sel!==i) select(i); }; li.append(b); return li;
  }
  function draw(result) {
    options=[]; sel=-1; const out=[], words=result.full ? null : result.words; let count=0;
    if(result.note && !result.groups[0]?.items[0]?.missing) out.push(head(result.note));
    for(const g of result.groups) {
      const names=new Map(); for(const it of g.items) names.set(it.title,(names.get(it.title)||0)+1);
      if(g.title) out.push(head(g.title));
      for(const it of g.items) { it.distance=it.kind==='street' && names.get(it.title)>1; out.push(pickRow(it,words)); options.at(-1).item=it; count++; }
      if(g.more?.length) out.push(more(g,words,result));
    }
    if(!count) {
      const li=el('li','none','Nothing found'+(result.near?.length ? '. Did you mean' : '. Try fewer letters, or only the surname in a street name.')); li.setAttribute('role','presentation'); out.push(li);
      for(const it of result.near??[]) out.push(pickRow(it,null));
    }
    status.textContent=count ? count+(count===1 ? ' result' : ' results') : 'Nothing found'+(result.near?.length ? ', '+result.near.length+' suggestions' : '');
    list.replaceChildren(...out); list.scrollTop=0; open(); if(options.length) select(0);
  }
  function start(e) { // empty box
    options=[]; sel=-1; const out=[], recent=load();
    if(recent.length) {
      const b=el('button','clear','Clear'); b.type='button'; b.tabIndex=-1; b.onclick=()=>{ save([]); start(e); input.focus(); }; out.push(head('Recent',b));
      for(const r of recent) { if(!r || typeof r.t!=='string') continue; const it={kind:r.k,title:r.t,ka:r.a,area:r.n,x:+r.x||0,z:+r.z||0,detail:label[r.k]??''}; out.push(row(it,null,()=>pick(e.recall(r)??it),'recent')); }
    }
    const chips=el('li','chips'); chips.setAttribute('role','presentation');
    for(const [name,q] of [['Metro','metro'],['Pharmacy','pharmacy'],['Petrol station','petrol station'],['Bank','bank'],['School','school'],['University','university'],['Mall','mall']]) { const b=el('button','',name); b.type='button'; b.tabIndex=-1; b.onclick=()=>{ input.value=q; input.focus(); search(q); }; chips.append(b); }
    out.push(head('Suggestions'),chips); popular??=e.popular(); for(const it of popular) if(!recent.some(r=>r?.t===it.title)) out.push(pickRow(it,null));
    status.textContent='Suggestions'; list.replaceChildren(...out); list.scrollTop=0; open();
  }
  let popular=null;
  function search(text) { const e=engine(); if(!e) return; if(!text.trim()) start(e); else draw(e.query(text)); }

  input.oninput=()=>{ if(!input.value) clear(); search(input.value); };
  input.onfocus=()=>{ if(list.hidden) { input.select(); const n=++serial; requestAnimationFrame(()=>{ if(n===serial && document.activeElement===input && list.hidden) search(input.value); }); } };
  input.onclick=()=>{ if(list.hidden) search(input.value); };
  input.onkeydown=e=>{
    if(e.isComposing) return;
    if(e.key==='Escape') { e.preventDefault(); if(!list.hidden && input.value) { close(); } else { close(); input.blur(); clear(); } }
    else if(e.key==='Tab') close();
    else if(e.key==='Enter') { if(list.hidden) search(input.value); else (options[sel]??(input.value.trim() && options[0]))?.run(); }
    else if(e.key==='ArrowDown' || e.key==='ArrowUp') {
      e.preventDefault(); if(list.hidden) return search(input.value); const n=options.length; if(!n) return;
      select(e.key==='ArrowDown' ? (sel+1)%n : (sel<=0 ? n : sel)-1,true);
    }
  };
  // Leaving the box with Tab closes the list; a press on a row keeps the focus in the box.
  list.onpointerdown=e=>{ if(e.target.closest('button') && e.pointerType==='mouse') e.preventDefault(); };
  input.onblur=()=>setTimeout(()=>{ if(!list.contains(document.activeElement) && document.activeElement!==input && document.hasFocus() && !touching) close(); },120);
  let touching=false; list.addEventListener('touchstart',()=>touching=true,{passive:true}); addEventListener('touchend',()=>setTimeout(()=>touching=false,400),{passive:true});
  addEventListener('keydown',e=>{
    if(e.key==='/' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { e.preventDefault(); input.focus(); }
  });
  return {search,close};
}
