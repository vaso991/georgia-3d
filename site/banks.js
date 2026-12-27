// Branches and service points of Bank of Georgia and TBC Bank.
// Shaped from street panoramas; branches without a panorama use the usual front of their bank.
import {branches,head} from './data/banks.js';
import {sign,word,write,pane,bays,battens,offset} from './venues.js';

const RAD=Math.PI/180, PI=Math.PI;
const orange=0xf0611c, blue=0x2b97d8, navy=0x1a2130, yellow=0xf4dd1a, tan=0xc9a27c, timber=0xb27a49, white=0xeeeeea, grey=0x8d9294, dark=0x23292d, glass=0x3d5a68, frosted=0xa8cbc7;
const atWall=style=>style.startsWith('plate'), alone=style=>style.startsWith('totem');

// ---- Emblems and lettering ----
const sans="'Helvetica Neue',Arial,sans-serif";
function text(c,s,x,y,size,width,colour,align='left',weight='bold') {
  c.fillStyle=colour; c.textAlign=align; c.textBaseline='middle'; c.font=`${weight} ${size}px ${sans}`;
  const w=c.measureText(s).width; if(w>width) c.font=`${weight} ${size*width/w}px ${sans}`;
  c.fillText(s,x,y);
}
function lion(c,x,y,s,colour) { // Walking lion, facing left.
  const box=(a,b,w,h)=>c.fillRect(x+a*s,y+b*s,w*s,h*s), dot=(a,b,r,q=r)=>{ c.beginPath(); c.ellipse(x+a*s,y+b*s,r*s,q*s,0,0,2*PI); c.fill(); };
  c.fillStyle=colour; dot(.3,.36,.2,.22); dot(.15,.36,.11,.08); dot(.58,.47,.3,.14); dot(.8,.5,.13,.15);
  for(const [a,b] of [[.24,.5],[.4,.52],[.68,.55],[.82,.52]]) box(a,b,.09,.36); box(.18,.8,.14,.07); box(.62,.83,.14,.07); box(.77,.81,.14,.07);
  c.strokeStyle=colour; c.lineWidth=s*.06; c.beginPath(); c.moveTo(x+.88*s,y+.42*s); c.quadraticCurveTo(x+1.06*s,y+.3*s,x+.92*s,y+.12*s); c.stroke(); dot(.91,.12,.06);
}
function triangle(c,x,y,s,colour) { // Three pieces of one triangle.
  const p=(...q)=>{ c.beginPath(); q.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](x+a*s,y+b*s)); c.closePath(); c.fill(); };
  c.fillStyle=colour; p([.5,.06],[.7,.42],[.3,.42]); p([.27,.48],[.47,.48],[.47,.92],[.03,.92]); p([.53,.48],[.73,.48],[.97,.92],[.53,.92]);
}
const art={
  bog(c,w,h) { lion(c,h*.1,h*.06,h*.86,'#e8471c'); text(c,'საქართველოს ბანკი',h*1.18,h*.35,h*.44,w-h*1.22,'#4a4d50'); text(c,'BANK OF GEORGIA',h*1.18,h*.74,h*.26,w-h*1.22,'#4a4d50'); },
  lion(c,w,h) { c.fillStyle='#f6f5f1'; c.fillRect(0,0,w,h); lion(c,w*.1,h*.1,h*.8,'#e8471c'); },
  tbc(c,w,h) { triangle(c,0,h*.05,h*.9,'#ffffff'); text(c,'თიბისი ბანკი',h*1.15,h*.54,h*.62,w*.44,'#ffffff'); c.fillStyle='#ffffff'; c.fillRect(w*.655,h*.12,h*.06,h*.78); text(c,'TBC BANK',w*.69,h*.54,h*.6,w*.3,'#ffffff'); },
  tri(c,w,h) { c.fillStyle='#2b97d8'; c.fillRect(0,0,w,h); triangle(c,w*.16,h*.14,h*.7,'#ffffff'); },
  valuto(c,w,h) { text(c,'ვალუტო',0,h*.52,h*.7,w*.42,'#23272b'); c.strokeStyle='#23272b'; c.lineWidth=h*.09; for(const r of [.38,.17]) { c.beginPath(); c.arc(w*.5,h*.5,h*r,0,2*PI); c.stroke(); } text(c,'valuto',w*.6,h*.52,h*.78,w*.4,'#23272b'); },
  solo(c,w,h) { c.strokeStyle='#e9dfc6'; c.lineWidth=h*.05; for(const e of [-1,1]) { c.beginPath(); c.arc(w/2+e*h*.09,h*.24,h*.14,0,2*PI); c.stroke(); } text(c,'S O L O',w/2,h*.72,h*.36,w*.94,'#f1ead9','center'); },
  express(c,w,h) {
    c.fillStyle='#f6f4ee'; c.fillRect(0,0,w,h); text(c,'EXPRESS BANK',w*.03,h*.5,h*.4,w*.36,'#dc4a20'); text(c,'ექსპრეს ბანკი',w*.55,h*.5,h*.4,w*.34,'#dc4a20');
    c.fillStyle='#eda52d'; for(const a of [.41,.9]) for(let i=0;i<3;i++) { const x=w*a+i*h*.2; c.beginPath(); c.moveTo(x,h*.84); c.lineTo(x+h*.1,h*.84); c.lineTo(x+h*.36,h*.18); c.lineTo(x+h*.26,h*.18); c.fill(); }
  },
  rates(c,w,h) { c.fillStyle='#17191c'; c.fillRect(0,0,w,h); [['USD','2.690'],['EUR','3.120'],['GBP','3.580']].forEach(([a,b],i)=>{ text(c,a,w*.08,h*(.2+i*.3),h*.17,w*.3,'#f2ede0'); text(c,b,w*.92,h*(.2+i*.3),h*.2,w*.5,'#ff3b24','right'); }); }
};
const ratio={bog:5.2,lion:1,tbc:9.5,tri:1,valuto:6.4,solo:1.9,express:7,rates:1.1};
const street=(k,address,u,y,v,l)=>{ const w=Math.min(4.2,l); sign(k,'street-'+address,word(address,'#ffffff',''),u,y,v,w,w/11.6); };
const mark=(k,name,u,y,v,w)=>sign(k,'bank-'+name,art[name],u,y,v,w,w/ratio[name]);
// Widest size of a sign that fits a length and a height.
const fit=(name,l,h)=>Math.min(l,h*ratio[name]);

// ---- Shared parts ----
function machine(k,u,v,c) { // Cash machine in a coloured surround.
  k.box(1.25,2.5,.16,u,0,v,c).box(.8,1.15,.2,u,.75,v+.02,0xd8dbdc).box(.56,.42,.24,u,1.3,v+.02,0x14324a,5).box(.5,.1,.3,u,.98,v+.02,dark);
}
const door=(k,u,v,h,c=dark)=>k.box(1.9,h,.14,u,0,v,c).box(.84,h-.2,.18,u-.45,.05,v,0x2f444f,5).box(.84,h-.2,.18,u+.45,.05,v,0x2f444f,5).box(.05,.9,.24,u-.08,.8,v,0xc9cccd,2).box(.05,.9,.24,u+.08,.8,v,0xc9cccd,2);
function windows(k,w,h,step,frame,tint=()=>glass) { bays(w,step,(u,b,i,n)=>pane(k,u,b-.08,.12,h-.16,tint(i,n),frame)); }
function base(k,w,lift,c=0x74767a) { // Plinth, with steps at the door of raised branches.
  k.box(w,1.7,.18,0,-1.68,.02,c,1);
  if(lift) for(let i=0;i<Math.ceil(lift/.17);i++) k.box(Math.min(5.5,w*.5),.17,.34,0,-(i+1)*.17,.2+i*.3,0xa9a8a2,1).box(Math.min(5.5,w*.5),1,.3,0,-(i+1)*.17-1,.2+i*.3,0x8f8e89,1);
}
function upper(k,w,h,frame) { // Glazed first floor over the band.
  bays(w,2.7,(u,b)=>pane(k,u,b-.08,h+.12,2.5,0x55717f,frame)); k.box(w+.2,.2,.3,0,h+2.65,.1,frame);
}
function blade(k,u,y,v,name,c) { // Small sign at right angles to the wall.
  k.box(.12,.72,.72,u,y,v+.42,c); for(const e of [-1,1]) k.sub(u,0,v+.42,e*PI/2,q=>mark(q,name,0,y+.05,.08,.62));
}

// ---- TBC Bank ----
function tbc(k,w,h,o) {
  const g=h-1, s=o.wood??0, t=Math.abs(s)*w, side=s<0?1:-1, m=w-t, c=-side*t/2;
  base(k,w,o.lift);
  windows(k,w,g,2.7,0x2b3033);
  if(o.stone) { bays(w,4.6,u=>k.box(.9,h+.1,.34,u-2.2,-.2,.08,0x6f655c,1)); }
  if(t) { battens(k,side*(w/2-t/2),t,g,1,timber); battens(k,side*(w/2-t-.15),.8,0,g,timber); battens(k,side*(w/2-.4),.8,0,g,timber); }
  else for(const e of [-1,1]) k.box(.35,g,.24,e*(w/2-.17),0,.06,white);
  k.box(m,1,.34,c,g,.14,blue).box(w+.12,.08,.42,0,h,.16,0x24638e);
  mark(k,'tbc',c,g+.24,.33,fit('tbc',m*.8,.56));
  door(k,c,.09,2.5); if(w>6.5) machine(k,c-side*Math.min(m/2-.9,4.6),.06,blue);
  if(w>9) k.box(1,1.7,.1,c+side*2.6,.5,.12,0x5fb6e6,9);
  blade(k,-side*(w/2-.1),g+.1,.3,'tri',blue);
  if(o.two) upper(k,w,h,0x5d6468);
}
function tbcStone(k,w,h,o) {
  const n=Math.max(2,Math.round(w/4)), b=w/n, g=h-1.1, c=o.dark?0x6d6f70:0xcfc3ab;
  base(k,w,0,c);
  for(let i=0;i<=n;i++) k.box(1,g+.05,.3,(i-n/2)*(b-1/n),0,.06,c,1);
  for(let i=0;i<n;i++) pane(k,(i+.5-n/2)*b,b-1,.1,g-.1,glass,0x3a3d3c);
  k.box(w,1.1,.34,0,g,.08,c,1).box(w+.3,.16,.5,0,h,.14,c,1); door(k,n%2?0:b/2,.08,2.5);
  write(k,'თიბისი ბანკი   TBC BANK',o.dark?'#f4f4f0':'#5d6063','',0,g+.27,.28,Math.min(w*.72,9),Math.min(w*.72,9)*.065); machine(k,w/2-b/2,.08,blue);
}
function tbcWindows(k,w,h) { // Old house: arched windows, each with a small blue panel.
  const n=Math.max(2,Math.round(w/3.6)), b=w/n, H=h-1.15;
  k.box(w,1.4,.2,0,-1.35,.04,0x8f8778,1);
  for(let i=0;i<n;i++) {
    const u=(i+.5-n/2)*b, r=Math.min(1.25,b*.36), q=Array.from({length:13},(_,j)=>[u-Math.cos(j*PI/12)*r,H+Math.sin(j*PI/12)*r*.8]);
    k.box(r*2+.5,H,.12,u,0,.02,0xd8cdb8,1).box(r*2,H,.16,u,0,.04,glass,5);
    k.quads([q.map(([x])=>[x,H,.13]),q.map(([x,y])=>[x,y,.13])],glass,5).quads([q.map(([x,y])=>[x,y,.22]),q.map(([x,y])=>[u+(x-u)*1.2,H+(y-H)*1.24,.22])],0xd8cdb8,1).quads([q.map(([x,y])=>[u+(x-u)*1.2,H+(y-H)*1.24,.22]),q.map(([x,y])=>[u+(x-u)*1.2,H+(y-H)*1.24,0])],0xd8cdb8,1);
    k.box(r*2,.55,.2,u,H-.3,.08,blue); mark(k,'tbc',u,H-.16,.2,fit('tbc',r*1.8,.4));
    if(i===Math.floor(n/2)) door(k,u,.1,2.3);
  }
}
function tbcCanopy(k,w,h) {
  base(k,w); windows(k,w,h-.1,2.4,0x9aa3a8); door(k,0,.1,2.6); machine(k,w/2-1.2,.06,blue);
  k.box(7,1.1,2.6,0,3.1,1.3,blue).box(6.8,.08,2.5,0,3.03,1.3,timber); for(let i=0;i<14;i++) k.box(.2,.05,2.5,(i-6.5)*.48,2.99,1.3,0x8a5a34);
  mark(k,'tbc',0,3.35,2.63,5.6); for(const e of [-1,1]) k.sub(e*3.52,0,1.3,e*PI/2,q=>mark(q,'tri',0,3.2,.02,.85));
}
function tbcBow(k,w,h) { // Glass pavilion under a broad curved band.
  const g=h-1.05, n=28, at=(r,y)=>Array.from({length:n+1},(_,i)=>{ const s=i/n*2-1; return [s*(w/2+.4),y,r+1.7*(1-s*s)]; });
  base(k,w); windows(k,w,g,2.6,0x2b3033);
  k.quads([at(.7,g),at(.7,h+.2)],blue).quads([at(.7,h+.2),at(-1.7,h+.2)],0x2a7fb4).quads([at(-1.7,g),at(.7,g)],timber);
  for(let i=0;i<=6;i++) { const s=(i/6*2-1)*.96; k.cyl(.17,.17,g+.1,s*w/2,-.1,.5+1.5*(1-s*s),white,14); }
  mark(k,'tbc',0,g+.3,2.46,6.4); door(k,0,.1,2.5); battens(k,3.4,2.6,0,g,timber); machine(k,w/2-3,.08,blue);
}
function tbcTall(k,w,h) { // Two storeys with a tall screen of slats in the middle.
  const s=w*.24, side=(w-s)/2;
  base(k,w); windows(k,w,3.2,2.7,0x2b3033); k.box(w,.95,.26,0,3.2,.08,0xa9aeb1);
  for(const e of [-1,1]) {
    const u=e*(s+side)/2; k.sub(u,0,0,0,q=>bays(side,2.9,(x,b)=>pane(q,x,b-.08,4.2,h-5.3,0x6fa3c4,0x5b666d)));
    k.box(side,1.05,.4,u,h-1.05,.14,blue); mark(k,'tbc',u,h-.84,.36,fit('tbc',side*.8,.6));
  }
  battens(k,0,s,3.5,h-3.5,timber); k.box(s*.62,.55,.3,0,3.65,.2,blue); mark(k,'tbc',0,3.76,.37,s*.52);
  door(k,0,.12,2.6); machine(k,w*.36,.08,blue);
}
function tbcWhite(k,w,h,o) { // White plaster with narrow windows, the door at the left.
  const g=h-.8, n=Math.max(3,Math.round(w/3)), b=w/n;
  base(k,w,0,0xb9bab8); k.box(w,g+.05,.16,0,0,.02,white).box(w,.8,.3,0,g,.12,blue).box(w+.1,.07,.36,0,h,.14,0x24638e);
  mark(k,'tbc',0,g+.13,.29,fit('tbc',w*.62,.54));
  for(let i=1;i<n;i++) k.sub(0,0,.1,0,q=>pane(q,(i+.5-n/2)*b,1.5,.5,g-.75,0x2f444f,0x5d6468));
  const u=(.5-n/2)*b; k.sub(u,0,0,0,q=>{ door(q,0,.08,2.4); for(let i=0;i<Math.ceil(o.lift/.17);i++) q.box(3.4,.17,.34,0,-(i+1)*.17,.2+i*.3,0xa9a8a2,1).box(3.4,1,.3,0,-(i+1)*.17-1,.2+i*.3,0x8f8e89,1); });
  k.box(.75,.75,.12,u+1.7,1.35,.1,blue); mark(k,'tri',u+1.7,1.4,.17,.62);
}
function tbcWide(k,w,h,o) { // Long glazed front with a timber portal around the door.
  const g=h-.85, c=(o.wood??0)*w, p=5.4;
  base(k,w); windows(k,w,g,2.7,0x2b3033); k.box(w,.85,.34,0,g,.14,blue).box(w+.12,.08,.42,0,h,.16,0x24638e);
  for(const e of [-1,1]) mark(k,'tbc',c+e*(w/4+p/4),g+.14,.33,fit('tbc',w*.17,.52));
  battens(k,c,p,g-.75,1.6,timber); for(const e of [-1,1]) battens(k,c+e*(p/2-.35),.7,0,g-.7,timber);
  k.box(p*.6,.42,.2,c,g-.42,.42,blue); mark(k,'tbc',c,g-.35,.54,fit('tbc',p*.52,.28)); door(k,c,.1,2.5);
  for(const e of [-1,1]) battens(k,-w/2+2+e*1.15,.6,0,g,timber); machine(k,-w/2+2,.08,blue); battens(k,w/2-.4,.7,0,g,timber);
}
function tbcHead(k,w,h) { // Glass office block: two wings, white piers and steps in the middle.
  const c=w*.06, m=8.4, wings=[[-w/2,c-m/2],[c+m/2,w/2]], g=4.3, floor=(h-g-1.1)/6;
  k.box(w,1.7,.3,0,-1.68,.02,0x8f9294,1);
  for(const [a,b] of wings) {
    const l=b-a, u=(a+b)/2, n=Math.round(l/1.7);
    k.box(l,g,.1,u,0,.02,0x2f444f,5); bays(l,2.6,x=>k.box(.08,g,.16,u+x,0,.04,0x2b3033)); bays(l,4.6,x=>k.cyl(.24,.24,g,u+x,0,1.1,white,16));
    k.box(l,.5,1.7,u,g-.1,.8,white).box(l,1.1,.3,u,g+.35,1.6,blue); mark(k,'tbc',u,g+.55,1.78,fit('tbc',l*.62,.75));
    k.box(l,h-g-1.4,1.3,u,g+1.4,.65,0x3d6f78,5);
    for(let i=0;i<=n;i++) k.box(.07,h-g-1.4,.08,a+i*l/n,g+1.4,1.32,0x2c3c42);
    for(let f=0;f<=12;f++) k.box(l,.07,.08,u,g+1.4+f*(h-g-1.4)/12,1.32,0x2c3c42);
    for(let i=0;i<n;i++) for(let f=0;f<6;f++) if((i*7+f*5)%11===0) k.box(l/n-.12,floor*.42,.1,a+(i+.5)*l/n,g+1.6+f*floor,1.42,0x86b4c4,5); // open lights
  }
  k.box(m,h,.3,c,0,.1,0x33555e,5); for(const e of [-1,1]) k.box(2.7,h+.9,2.3,c+e*(m/2-1.35),0,1.1,white,1);
  k.cyl(1.35,1.35,2.7,c,.9,1.1,0xa58d6c,24,2).box(3.6,.45,2.8,c,3.65,1.5,0xd9dad6); door(k,c,2.35,2.4,0x6d5b43);
  for(let i=0;i<6;i++) k.box(5.6-i*.2,.15,.36,c,.75-i*.15,2.6+i*.34,0x7d8082,1).box(5.6-i*.2,1.6,.36,c,-.85-i*.15,2.6+i*.34,0x7d8082,1);
  k.box(w,.5,1.6,0,h-.1,.5,0xc9cccb);
}
function headBlock(k,y,h) { // Body of the office block behind its glass front.
  k.at(...head[0],0,y).poly([head],h+3,y-3,white,0,0xa9abaa,1).band(head,y+h-.1,.6,.15,0xc9cccb);
  k.edges(head,(x,z,l,a)=>{ if(l<5) return; k.at(x,z,a,y); for(let f=0;f<7;f++) bays(l-1,3,u=>pane(k,u,1.7,f*3.45+1.1,1.75,0x3d5a68,0x5d6468)); });
}
function valuto(k,w,h) {
  const g=h-.95;
  base(k,w); windows(k,w,g,2.3,0xd6bf18); k.box(w,.95,.34,0,g,.14,yellow).box(w+.1,.07,.42,0,h,.16,0x4a4a3a);
  for(const e of [-1,1]) k.box(.35,g,.24,e*(w/2-.17),0,.06,yellow);
  mark(k,'valuto',0,g+.2,.33,fit('valuto',w*.74,.58)); door(k,w*.12,.08,2.4); k.box(1.3,1.18,.12,-w*.28,1.2,.12,dark); mark(k,'rates',-w*.28,1.22,.2,1.22);
}

// ---- Bank of Georgia ----
function band(k,w,y,address,v=.14) { // Orange, white with the lion, pale wood with the street, orange.
  const l=Math.min(6.2,w*.38), t=Math.min(5.4,w*.3), r=w-l-t, a=-w/2+r*.55;
  k.box(w,1,.3,0,y,v,orange).box(l,1.02,.34,a+l/2,y-.01,v,white).box(t,1.02,.32,a+l+t/2,y-.01,v,tan).box(w+.1,.06,.38,0,y+1.01,v,0xd9dbd8);
  mark(k,'bog',a+l/2,y+.13,v+.18,fit('bog',l*.9,.74));
  if(address && t>2.6) street(k,address,a+l+t/2,y+.33,v+.17,t*.86);
}
function bog(k,w,h,o,address) {
  const g=h-1; base(k,w,o.lift);
  windows(k,w,g,2.8,0xb4b9ba,(i,n)=>i%3===2&&n>3?frosted:glass);
  bays(w,5.6,(u,b,i,n)=>{ if(i) k.box(.5,g,.3,u-b/2,0,.08,0xc4c7c6); }); for(const e of [-1,1]) k.box(.4,g,.3,e*(w/2-.2),0,.08,0xc4c7c6);
  band(k,w,g,address); const u=-w*.12; door(k,u,.1,2.55,0x5a6165);
  if(w>7) machine(k,w/2-1.2,.1,orange); if(w>10) k.box(1,2,.08,u-1.75,.35,.12,orange).box(.76,.7,.1,u-1.75,1.3,.13,0xf7d7c4);
  if(o.two) upper(k,w,h,0xb4b9ba);
}
function bogLong(k,w,h,o) { // Beige plaster under one orange band; sign and door at the right end.
  const g=h-.85, plaster=0xc9c1b1, part=(q,l,plain)=>{
    const n=Math.round(l/3.6), b=l/n;
    q.box(l,1.7,.2,0,-1.68,.02,0x9a9488,1).box(l,g+.05,.12,0,0,.02,plaster).box(l,.85,.3,0,g,.12,orange).box(l+.2,.14,.55,0,h,.12,0x8d8a84);
    for(let i=0;i<n;i++) { if(plain || i<n-1) q.sub(0,0,.08,0,p=>pane(p,(i+.5-n/2)*b,b-1.5,.55,g-.75,plain?frosted:glass,0x8d9294)); }
    for(let i=0;i<=n;i++) q.box(.6,g,.26,Math.max(-l/2+.3,Math.min(l/2-.3,(i-n/2)*b)),0,.06,0xb5ad9d,1);
  };
  k.sub(0,0,0,0,q=>part(q,w)); if(o.wing) k.sub(-w/2-o.wing[0]/2,0,o.wing[1],0,q=>part(q,o.wing[0],1));
  const u=w/2-3.6; k.box(5.4,.87,.34,u-.6,g-.01,.13,white); mark(k,'bog',u-.6,g+.06,.32,fit('bog',4.8,.72)); door(k,w/2-1.9,.12,2.5,0x3a3f42); machine(k,w/2-4.6,.1,orange);
}
function bogStone(k,w,h,o,address) { // Rusticated piers, with a piece of the band over each window.
  const n=4, b=w/n, g=h-1.25, stone=0xb9ab92;
  k.box(w,1.7,.3,0,-1.68,.05,stone,1);
  for(let i=0;i<=n;i++) { const u=(i-n/2)*(b-.3); k.box(1.2,h,.4,u,0,.08,stone,1); for(let y=.5;y<h;y+=.62) k.box(1.24,.06,.42,u,y,.08,0x978a73,1); }
  k.box(w,.3,.5,0,h,.12,stone,1);
  for(let i=0;i<n;i++) { const u=(i+.5-n/2)*b*.985, q=b-1.35; pane(k,u,q,.1,g,i===3?frosted:glass,0x6b6f70); k.box(q,.95,.2,u,g+.12,.1,i===1?white:i===2?tan:orange); }
  mark(k,'bog',-b*.49,g+.3,.24,b-1.6); if(address) street(k,address,b*.49,g+.45,.24,b-1.7); door(k,-b*.49,.1,2.5,0x5a6165);
}
function bogArch(k,w,h) { // Tall stone arches with a glass wing to the right.
  const wing=4, W=w-wing, n=3, b=W/n, stone=0xc9bfab, r=b*.33, H=h-1.2-r;
  for(let i=0;i<n;i++) {
    const u=-w/2+(i+.5)*b, q=Array.from({length:17},(_,j)=>[u-Math.cos(j*PI/16)*r,H+Math.sin(j*PI/16)*r]);
    k.box(r*2,H,.12,u,0,.04,glass,5).quads([q.map(([x])=>[x,H,.1]),q.map(([x,y])=>[x,y,.1])],glass,5);
    for(const [s,t,v] of [[1,1.16,.3]]) k.quads([q.map(([x,y])=>[u+(x-u)*s,H+(y-H)*s,v]),q.map(([x,y])=>[u+(x-u)*t,H+(y-H)*t,v])],stone,1).quads([q.map(([x,y])=>[u+(x-u)*t,H+(y-H)*t,v]),q.map(([x,y])=>[u+(x-u)*t,H+(y-H)*t,0])],stone,1);
    for(const e of [-1,1]) k.box(b/2-r,h-.4,.34,u+e*(b/4+r/2),0,.02,stone,1);
    k.box(r*2,.5,.2,u,3.5,.06,0x4a5054); for(const e of [-.34,.34]) k.box(.08,H+r*.8,.2,u+e*r*2*.6,0,.04,0x4a5054);
  }
  k.box(W+.3,.45,.6,-wing/2,h-.45,.1,stone,1).box(W,1.4,.4,-wing/2,-1.35,.05,0x9c927f,1);
  k.box(wing-.3,h,.3,w/2-wing/2,0,.02,0x6fb3a4,5); for(let y=0;y<=h;y+=1.4) k.box(wing-.2,.07,.4,w/2-wing/2,y,.04,0xcfe0dc);
  const u=-w/2+b; k.box(1.05,1.05,.16,u,3.4,.28,white); mark(k,'lion',u,3.44,.38,.96);
  write(k,'საქართველოს ბანკი\nBANK OF GEORGIA','#f4f4f0','',u+2.35,3.5,.36,3,.8); door(k,-w/2+1.5*b,.1,2.6);
}
function express(k,w,h) {
  const g=h-.95; base(k,w); windows(k,w,g,2.4,0xd9d6cd);
  k.box(w,.95,.4,0,g,.16,0xe0522a).box(w+.1,.07,.48,0,h,.18,0xc4c1b8); mark(k,'express',0,g+.12,.38,fit('express',w*.6,.72)); door(k,w*.2,.08,2.4,0xd9d6cd);
  for(let i=0;i<3;i++) k.box(w*.34,.1,.03,-w*.25,.8+i*.24,.12,0xeda52d);
}
function solo(k,w,h,o) {
  const g=h-.6, posters=[0xd9762a,0x7fa83a,0xb23a5c,0xcb9b3b];
  base(k,w,o.lift,0x3b3f45); windows(k,w,g,3,0x14181f,()=>0x222c36);
  if(o.stone) bays(w,4.2,u=>k.box(.8,h+.1,.34,u-2.1,-.2,.08,0xd3bd97,1));
  bays(w,3,(u,b,i,n)=>{ if(Math.abs(u)>2 && i%2===0) k.box(b*.62,1.7,.06,u,.7,.1,posters[(i+n)%4],9); });
  k.box(w,.6,.34,0,g,.14,navy);
  for(const e of w>11?[-1,1]:[1]) write(k,'სოლო','#f1ead9','',e*w*.3,g+.14,.33,1.9,.34);
  k.box(3.2,1.05,1.5,0,g-.35,.8,navy).box(3,.04,1.3,0,g-.39,.8,0xd9b98a,9); mark(k,'solo',0,g-.3,1.57,1.8); door(k,0,.1,2.5,0x12161c);
  if(o.two) upper(k,w,h,0x2a3038);
}

// ---- Service points inside other buildings, and terminals at the metro ----
function plate(k,w,top,bank) {
  const c=bank==='T'?blue:white, h=.85, y=top-1.05;
  k.box(w,h,.5,0,y,.02,c); if(bank==='T') mark(k,'tbc',0,y+.13,.29,fit('tbc',w*.88,.6)); else { mark(k,'bog',0,y+.11,.29,fit('bog',w*.92,.66)); k.box(w,.12,.52,0,y-.1,.02,orange); }
  k.box(1.6,2.7,.4,0,0,.02,0xc3c7c8); machine(k,0,.2,bank==='T'?blue:orange);
}
function totem(k,bank) {
  const c=bank==='T'?blue:orange, side=[[-.34,0],[.34,0],[.3,.95],[.16,1.15],[.2,1.95],[.36,2.35],[.3,2.6],[-.2,2.6],[-.32,2.2],[-.2,1.2],[-.34,.9]];
  k.box(1,.12,.95,0,-.1,0,0x8f9294);
  for(const e of [-1,1]) { const m=side.map(([v,y])=>[e*.42,y,v]), n=m.length/2|0; k.quads([m.slice(0,n+1),m.slice(n).reverse()],c); }
  k.quads([side.concat([side[0]]).map(([v,y])=>[-.42,y,v]),side.concat([side[0]]).map(([v,y])=>[.42,y,v])],c);
  k.box(.6,.62,.06,0,1.24,.2,0x14324a,5).box(.5,.08,.1,0,1.05,.24,dark); mark(k,bank==='T'?'tri':'lion',0,2.0,.37,.44);
}

const draw={tbc,tbcStone,tbcWin:tbcWindows,tbcCanopy,tbcBow,tbcTall,tbcWhite,tbcWide,tbcHead,valuto,bog,bogLong,bogStone,bogArch,express,solo};
export function buildBanks(k,T,rows=branches) {
  for(const [,style,x,z,a,w,h,o,,address] of rows) {
    const out=o.out??0, ground=[-.45,0,.45].map(s=>T.at(...offset(x,z,a,s*w,1+out))), y=Math.max(...ground)+.26;
    if(alone(style)) { k.at(x,z,a,T.at(x,z)+.24); totem(k,style.at(-1)); continue; }
    k.at(x,z,a,y);
    if(atWall(style)) { plate(k,w,h,style.at(-1)); continue; }
    if(style==='tbcHead') headBlock(k,y,h); k.at(x,z,a,y);
    if(out) k.box(w+.3,h+.2,out+.1,0,-.3,out/2-.05,0xa3a8aa);
    k.at(...offset(x,z,a,0,out),a,y+(o.lift??0)); draw[style](k,w,h,o,address);
  }
}

// ---- Search, trees and walls ----
const bank={kind:' · Bank',low:true};
const brand=(id,style)=>style==='valuto'?['Valuto','ვალუტო','TBC Bank Valuto თიბისი ბანკი currency exchange pawnshop lombard']:id[0]==='T'?['TBC Bank','თიბისი ბანკი','TBC თბს']:style==='solo'?['Solo','სოლო','Bank of Georgia Solo BOG საქართველოს ბანკი']:['Bank of Georgia','საქართველოს ბანკი','BOG'];
export const bankPlaces=branches.map(([id,style,x,z,a,,h,,name,address,,distance,side])=>{
  const [title,ka,words]=brand(id,style), inside=atWall(style), terminal=alone(style);
  const note=style==='tbcHead'?'Head office of TBC Bank on Ateni Street, with a branch on the ground floor.':terminal?'Service point at the metro station; an orange terminal marks the entrance.':inside?'Service point inside the building.':style==='valuto'?'Currency exchange and pawnshop of TBC Bank.':style==='solo'?'Premium branch of Bank of Georgia.':'Branch at street level.';
  return [title+' · '+name,ka+'|'+words+' bank ბანკი branch service centre '+name+' '+address,x,z,distance,note,terminal?2:h,a+side,260,bank];
});
const groups=[
  [['bank of georgia','bog','საქართველოს ბანკი'],/^(Bank of Georgia|Solo ·)/],
  [['tbc','tbc bank','თიბისი','თიბისი ბანკი'],/^(TBC|Valuto)/],
  [['solo','სოლო'],/^Solo ·/], [['valuto','ვალუტო'],/^Valuto/], [['bank','banks','ბანკი','ბანკები'],/^(Bank of Georgia|Solo ·|TBC|Valuto)/]
];
// Every branch of a bank, headquarters first.
export function bankList(query,places) {
  const group=groups.find(([words])=>words.includes(query));
  if(!group) return [];
  return [...places.filter(p=>p[9]!==bank && group[1].test(p[0])),...bankPlaces.filter(p=>group[1].test(p[0]))];
}
const area=([,,x,z,a,w,,o],d)=>[[-w/2,0],[w/2,0],[w/2,d+(o.out??0)],[-w/2,d+(o.out??0)]].map(p=>offset(x,z,a,...p));
// Trees stay off the doors and off the line from the search view to the front.
const sight=([,,x,z,a,w,,,,,,distance,side])=>{ const u=Math.sin(side)*distance*.9, v=Math.cos(side)*distance*.9; return [[-w/2-.5,0],[w/2+.5,0],[w/2+1,5.5],[u+3,v],[u-3,v],[-w/2-1,5.5]].map(p=>offset(x,z,a,...p)); };
export const bankFronts=branches.map(b=>alone(b[1])?[[-1,-1],[1,-1],[1,2.5],[-1,2.5]].map(p=>offset(b[2],b[3],b[4],...p)):sight(b));
export const bankWalls=[...branches.filter(b=>b[7].out).map(b=>area(b,.2)),head];
