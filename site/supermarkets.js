// Clean House and four supermarket chains. Signs, colours and window posters follow
// street photographs; widths and doors are fitted to the city walls.
import {supermarkets} from './data/supermarkets.js';
import {chainPlaces,chainSearch,frontClearance} from './markets.js';
import {sign} from './venues.js';

const [CLEAN,GVIRILA,MAGNITI,CITY,EURO,MARKET,HYPER]=[0,1,2,3,4,5,6];
const carrefour=b=>b===CITY || b===MARKET || b===HYPER;
// Name, Georgian name, search terms, panel colour, line under the panel, sign width / height.
const brands=[
  ['Clean House','სუფთა სახლი',['clean house','cleanhouse','sufta sakhli','სუფთა სახლი'],0xf0c01a,0x49ad35,5.6],
  ['Gvirila','გვირილა',['gvirila','გვირილა'],0x3b4348,0xf2a01e,6.4],
  ['Magniti','მაგნიტი',['magniti','magnit','მაგნიტი'],0xd02a45,0xa51d35,6.4],
  ['Carrefour City','კარფური სითი',['carrefour city','კარფური სითი'],0x20367f,0xd8283a,6],
  ['Europroduct','ევროპროდუქტი',['europroduct','euro product','ევროპროდუქტი'],0x149b49,0x0d7436,7],
  ['Carrefour Market','კარფური მარკეტი',['carrefour market','კარფური მარკეტი'],0x20367f,0xd8283a,6],
  ['Carrefour','კარფური',[],0x20367f,0xd8283a,6]
];
export const supermarketPlaces=chainPlaces(supermarkets,brands,{kind:' · Grocery',low:true},
  ([b,,,,,,,,en,,,,,,address])=>address||(b===CLEAN?'Household goods shop':'Supermarket')+' near '+en+'.')
  .map(p=>{ if(p[9].brand===CLEAN) p[9].kind=' · Household goods'; return p; });
const carrefourPlaces=supermarketPlaces.filter(p=>carrefour(p[9].brand));
export function supermarketList(query) {
  const found=chainSearch(query,brands,supermarketPlaces);
  // The plain name covers every Carrefour format.
  return found.length?found:chainSearch(query,[],carrefourPlaces,['carrefour','კარფური']);
}
export const supermarketClear=frontClearance(supermarkets);

const white=0xf4f3ed, metal=0x2b3238;
const round=(c,x,y,w,h,r,colour)=>{ c.fillStyle=colour; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill(); };
function disc(c,x,y,r,colour) { c.fillStyle=colour; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); }
function leaf(c,x,y,r,colour) {
  c.fillStyle=colour; c.beginPath(); c.moveTo(x-r,y-r);
  c.quadraticCurveTo(x+r*.9,y-r*.9,x+r,y+r); c.quadraticCurveTo(x-r*.9,y+r*.9,x-r,y-r); c.fill();
}
function lettering(c,s,x,y,size,max,colour,style='bold') {
  c.font=style+' '+size+'px Arial,sans-serif'; c.fillStyle=colour;
  c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y,max);
}
// Arched emblem with a red leg and a blue leg.
function arch(c,x,y,s) {
  for(const [side,colour] of [[-1,'#d8283a'],[1,'#24469c']]) {
    c.strokeStyle=colour; c.lineWidth=s*.13;
    for(const r of [.44,.24]) {
      c.beginPath(); c.moveTo(x+side*r*s,y+s*.5); c.lineTo(x+side*r*s,y);
      c.arc(x,y,r*s,side<0?Math.PI:0,-Math.PI/2,side>0); c.stroke();
    }
  }
}
function fascia(b) {
  return (c,w,h)=>{
    const m=w/2, text=(...q)=>lettering(c,...q);
    if(b===CLEAN) {
      // House in a green and blue swirl between the two words.
      text('სუფთა',w*.22,h*.5,h*.6,w*.33,'#3d3d86'); text('სახლი',w*.78,h*.5,h*.6,w*.33,'#3d3d86');
      c.lineWidth=h*.11;
      for(const [from,to,col] of [[.6,2.5,'#2c9b46'],[2.7,4.5,'#2b7fb8'],[4.7,6.7,'#49ad35']]) {
        c.strokeStyle=col; c.beginPath(); c.arc(m,h/2,h*.36,from,to); c.stroke();
      }
      c.fillStyle='#3d3d86'; c.beginPath(); c.moveTo(m-h*.25,h*.5); c.lineTo(m,h*.26); c.lineTo(m+h*.25,h*.5); c.fill();
      c.fillRect(m-h*.17,h*.5,h*.34,h*.2); c.fillStyle='#f0c01a'; c.fillRect(m-h*.05,h*.54,h*.1,h*.16);
    } else if(b===GVIRILA) {
      const o='#f2a01e';
      text('გვირილა',w*.315,h*.4,h*.52,w*.25,o); text('GVIRILA',w*.68,h*.4,h*.52,w*.25,o);
      text('მარკეტების ქსელი',w*.315,h*.79,h*.2,w*.25,'#f4f3ed'); text('MARKET CHAIN',w*.68,h*.79,h*.2,w*.24,'#f4f3ed');
      round(c,m-h*.32,h*.18,h*.64,h*.64,h*.1,o); leaf(c,m,h*.5,h*.21,'#fff');
      // Yellow tags point in from both ends.
      for(const s of [-1,1]) {
        const x=s<0?0:w, d=-s*h;
        c.fillStyle='#f5b21c'; c.beginPath(); c.moveTo(x,h*.08); c.lineTo(x+d*.72,h*.08); c.lineTo(x+d*1.04,h*.5);
        c.lineTo(x+d*.72,h*.92); c.lineTo(x,h*.92); c.fill();
        text('უფრო',x+d*.4,h*.38,h*.22,h*.6,'#3b4348'); text('იაფი',x+d*.4,h*.63,h*.22,h*.6,'#3b4348');
      }
    } else if(b===MAGNITI) {
      text('მაგნიტი',m-w*.165,h*.5,h*.56,w*.2,'#fff'); text('MAGNITI',m+w*.165,h*.51,h*.52,w*.2,'#fff');
      c.save(); c.translate(m,h/2); c.rotate(Math.PI/4); c.fillStyle='#fff'; c.fillRect(-h*.29,-h*.29,h*.58,h*.58);
      c.strokeStyle='#d02a45'; c.lineWidth=h*.04; c.strokeRect(-h*.23,-h*.23,h*.46,h*.46); c.restore();
      text('M',m,h*.52,h*.38,h*.4,'#d02a45');
      for(const s of [-1,1]) {
        text('მეტი ეკონომია',m+s*w*.365,h*.5,h*.22,w*.15,'#fff');
        c.strokeStyle='#fff'; c.lineWidth=h*.05;
        for(const y of [.24,.4,.56]) { c.beginPath(); c.moveTo(m+s*w*.475-h*.09,h*y); c.lineTo(m+s*w*.475,h*(y+.1)); c.lineTo(m+s*w*.475+h*.09,h*y); c.stroke(); }
      }
    } else if(b===EURO) {
      round(c,m-h*.38,h*.12,h*.76,h*.76,h*.1,'#f4f3ed'); leaf(c,m,h*.5,h*.26,'#149b49');
      text('ევროპროდუქტი',w*.225,h*.5,h*.5,w*.39,'#fff'); text('EUROPRODUCT',w*.775,h*.52,h*.5,w*.39,'#fff');
    } else {
      // Dark lettering on white, with the store format in red below.
      const y=b===HYPER?.52:.36;
      c.fillStyle='#f6f5f1'; c.fillRect(0,0,w,h);
      arch(c,m,h*.46,h*.62);
      text('კარფური',w*.245,h*y,h*.5,w*.36,'#24469c'); text('Carrefour',w*.755,h*y,h*.5,w*.36,'#24469c');
      if(b!==HYPER) {
        text(b===CITY?'სითი':'მარკეტი',w*.245,h*.77,h*.32,w*.3,'#d8283a','italic bold');
        text(b===CITY?'city':'market',w*.755,h*.75,h*.34,w*.3,'#d8283a','italic bold');
      }
    }
  };
}

// Shelves behind the glass, with the posters each chain sticks on its windows.
function display(b,poster) {
  return (c,w,h)=>{
    const text=(...q)=>lettering(c,...q);
    c.fillStyle=b===EURO?'#4a4b45':'#8b9290'; c.fillRect(0,0,w,h);
    c.fillStyle='#fff'; for(const x of [.2,.5,.8]) c.fillRect(w*x-.07*w,.05*h,.14*w,.022*h);
    const goods=b===CLEAN?['#3f8fd0','#e85f9a','#f4f3ed','#52b265','#8e62b8','#f3a32b','#34b5b9']
      :['#c84a36','#e0b445','#6f9d4b','#f1e9d4','#a8683d','#4c7cab','#e58a3a'];
    for(let j=0;j<5;j++) {
      const y=h*(.17+j*.155);
      for(let i=0;i<12;i++) {
        const t=(i*5+j*3+b)%7, top=h*.014*(t%3); c.fillStyle=goods[t];
        round(c,w*(.03+i*.08),y+top,w*.062,h*.112-top,b===CLEAN?w*.02:1,goods[t]);
        c.fillStyle='#ffffff88'; c.fillRect(w*(.035+i*.08),y+h*.05,w*.052,h*.025);
      }
      c.fillStyle='#ddd8cc'; c.fillRect(0,y+h*.112,w,h*.02);
    }
    c.fillStyle='#26343a40'; c.fillRect(0,0,w,h);
    if(b===CLEAN) {
      c.fillStyle='#49ad35'; c.fillRect(0,0,w,h*.13);
      if(poster) {
        round(c,.1*w,.24*h,.8*w,.66*h,.03*w,'#e3e24a');
        for(const [x,y,r,col] of [[.24,.34,.1,'#49ad35'],[.77,.8,.12,'#49ad35'],[.72,.34,.06,'#8cc63f'],[.22,.82,.07,'#8cc63f']]) disc(c,x*w,y*h,r*w,col);
        round(c,.28*w,.42*h,.17*w,.34*h,.03*w,'#3f8fd0'); round(c,.53*w,.48*h,.2*w,.28*h,.03*w,'#e85f9a');
        c.fillStyle='#f4f3ed'; c.fillRect(.31*w,.38*h,.11*w,.05*h); c.fillRect(.58*w,.44*h,.1*w,.05*h); c.fillRect(.3*w,.54*h,.13*w,.08*h); c.fillRect(.55*w,.57*h,.16*w,.07*h);
      }
    } else if(b===GVIRILA) {
      if(poster) {
        c.fillStyle='#a9b7b5'; c.fillRect(0,0,w,h);
        c.fillStyle='#fff'; c.fillRect(.09*w,.07*h,.82*w,.84*h);
        c.fillStyle='#f5b21c'; c.fillRect(.13*w,.1*h,.74*w,.78*h);
        c.fillStyle='#3a3029'; c.fillRect(.13*w,.72*h,.74*w,.16*h);
        round(c,.32*w,.3*h,.36*w,.34*h,.04*w,'#f6f3ea'); c.fillStyle='#f6f3ea'; c.fillRect(.28*w,.27*h,.44*w,.05*h);
        text('გვირილა',.5*w,.47*h,.075*h,.32*w,'#3a3029'); text('GVIRILA',.5*w,.8*h,.07*h,.5*w,'#f5b21c');
      } else { c.fillStyle='#f5b21c'; c.fillRect(0,.86*h,w,.05*h); }
    } else if(b===MAGNITI) {
      if(poster) {
        c.fillStyle='#f4f3ef'; c.fillRect(.05*w,.05*h,.9*w,.9*h);
        c.fillStyle='#d02a45'; c.fillRect(.05*w,.05*h,.9*w,.15*h); c.fillRect(.05*w,.88*h,.9*w,.07*h);
        text('MAGNITI',.5*w,.13*h,.08*h,.7*w,'#fff');
        // A basket of groceries.
        disc(c,.38*w,.5*h,.11*w,'#d8483a'); disc(c,.57*w,.46*h,.13*w,'#6f9d4b'); disc(c,.7*w,.54*h,.09*w,'#f0a02c');
        c.fillStyle='#b98046'; c.beginPath(); c.moveTo(.2*w,.56*h); c.lineTo(.8*w,.56*h); c.lineTo(.72*w,.78*h); c.lineTo(.28*w,.78*h); c.fill();
      } else { c.fillStyle='#d02a45'; c.fillRect(0,.84*h,w,.08*h); }
    } else if(b===EURO) {
      // Dark lower film with round supplier badges.
      c.fillStyle='#202423'; c.fillRect(0,0,w,.24*h); c.fillRect(0,.78*h,w,.22*h);
      for(const [i,col] of ['#e9e5d8','#2e6fb0','#e6b93a'].entries()) {
        c.fillStyle=col; c.beginPath(); c.ellipse(w*(.2+i*.3),.12*h,.11*w,.055*h,0,0,Math.PI*2); c.fill();
      }
      if(poster) { c.fillStyle='#149b49'; c.fillRect(.12*w,.82*h,.76*w,.12*h); }
    } else {
      c.fillStyle='#20367f'; c.fillRect(0,0,w,.1*h); c.fillRect(0,.9*h,w,.1*h);
      if(poster) {
        // Upright red and blue films, as beside the branch doors.
        c.fillStyle='#d8283a'; c.fillRect(.08*w,.14*h,.38*w,.74*h); c.fillStyle='#2458b5'; c.fillRect(.54*w,.14*h,.38*w,.74*h);
        arch(c,.73*w,.26*h,.2*w); c.strokeStyle='#fff';
        for(const [x,s] of [[.27,'ALWAYS LOW PRICES'],[.73,'Carrefour']]) {
          c.save(); c.translate(x*w,(x<.5?.51:.6)*h); c.rotate(-Math.PI/2); text(s,0,0,.2*w,(x<.5?.66:.44)*h,'#fff'); c.restore();
        }
      }
    }
    c.fillStyle='#e6f3f71f'; c.beginPath(); c.moveTo(0,0); c.lineTo(.62*w,0); c.lineTo(.2*w,h); c.lineTo(0,h); c.fill();
  };
}

export function buildSupermarkets(k,T,rows=supermarkets) {
  for(const [b,x,z,a,w,height,,,,,ref,,variant] of rows) {
    const [,,,colour,accent,ratio]=brands[b], art=carrefour(b)?CITY:b, h=height-.24, r=w/2;
    const panel=Math.min(.95,h*.26), y=h-panel;
    const trim=variant===1?0xc9bba4:variant===2?0xe9e8e3:b===GVIRILA?0xa9b7b5:metal;
    const bays=Math.max(2,Math.round(w/1.7)), bw=w/bays, door=Math.floor((bays-1)/2)+(bays>3?Number(ref.slice(-1))%2:0);
    k.at(x,z,a,T.at(x,z)+.21);
    k.box(w,h+.65,.16,0,-.65,.045,trim);
    k.box(w,panel,.26,0,y,.13,colour).box(w,.06,.3,0,h-.05,.15,colour).box(w,.07,.28,0,y-.06,.14,accent);
    for(let i=0;i<bays;i++) {
      const u=(i+.5)*bw-r;
      if(i===door) {
        k.box(bw-.12,y-.06,.08,u,-.02,.145,0x31464f,5);
        k.box(bw-.12,.07,.1,u,y-.62,.17,metal);
        for(const s of [-1,0,1]) k.box(.06,y-.1,.09,u+s*(bw/2-.09),0,.18,metal);
        for(const s of [-1,1]) k.box(.035,.62,.05,u+s*.13,.72,.24,white);
        k.box(bw,.1,.34,u,-.12,.24,0xaaa69d);
      } else {
        const poster=(i+Number(ref.slice(-2,-1)))%2===0;
        sign(k,'shop-pane-'+art+poster,display(art,poster),u,.3,.146,bw-.12,y-.42);
        k.box(bw-.1,.38,.1,u,-.1,.13,variant?trim:b===CLEAN?0x49ad35:0x596066);
      }
      k.box(.09,y+.32,.13,u-bw/2+.045,-.4,.17,metal);
    }
    k.box(.09,y+.32,.13,r-.045,-.4,.17,metal);
    const sw=Math.min(w-.1,panel*.9*ratio), sh=sw/ratio;
    sign(k,'shop-name-'+b,fascia(b),0,y+(panel-sh)/2,.272,sw,sh);
  }
}
