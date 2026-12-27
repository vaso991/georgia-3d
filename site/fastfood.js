// Subway, Dunkin' and Smart. Signs and colours follow street photographs; widths and doors
// are fitted to the city walls.
import {fastfood} from './data/fastfood.js';
import {chainPlaces,chainSearch,frontClearance} from './markets.js';
import {sign} from './venues.js';

const [SUBWAY,DUNKIN,SMART]=[0,1,2];
// Name, Georgian name, search terms, panel colour, line under the panel, sign width / height.
const brands=[
  ['Subway','საბვეი',['subway','sub way','საბვეი'],0x1d5b3c,0xf2b632,5.2],
  ['Dunkin’','დანკინი',['dunkin','dunkin donuts','დანკინი','დანკინ დონატსი'],0x2b2627,0xf0762b,5.2],
  ['Smart','სმარტი',['smart','smart supermarket','სმარტი','სმარტ'],0x2f3336,0xd8303a,5.6]
];
const kinds=[' · Sandwiches',' · Coffee and doughnuts',' · Grocery'], notes=['Sandwich restaurant','Coffee and doughnut shop','Supermarket'];
export const fastfoodPlaces=chainPlaces(fastfood,brands,{kind:kinds[0],low:true},r=>notes[r[0]]+' near '+r[8]+'.')
  .map(p=>{ p[9].kind=kinds[p[9].brand]; return p; });
export const fastfoodList=query=>chainSearch(query.replace(/[’']/g,''),brands,fastfoodPlaces);
export const fastfoodClear=frontClearance(fastfood);

const metal=0x24282b;
function lettering(c,s,x,y,size,max,colour,style='bold') {
  c.font=style+' '+size+'px Arial,sans-serif'; c.fillStyle=colour;
  c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y,max);
}
const disc=(c,x,y,r,colour)=>{ c.fillStyle=colour; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); };
const rounded='"Arial Rounded MT Bold","Trebuchet MS"';
function fascia(b) {
  return (c,w,h)=>{
    if(b===SUBWAY) {
      // White and yellow halves, with an arrow off the first and last letters.
      const y=h*.53, size=h*.86;
      lettering(c,'SUB',w*.3,y,size,w*.4,'#ffffff','italic 900'); lettering(c,'WAY',w*.68,y,size,w*.42,'#f7c131','italic 900');
      for(const [x,d,col] of [[w*.075,-1,'#ffffff'],[w*.925,1,'#f7c131']]) {
        c.fillStyle=col; c.beginPath(); c.moveTo(x+d*h*.3,h*.3); c.lineTo(x-d*h*.05,h*.08); c.lineTo(x-d*h*.05,h*.22); c.lineTo(x-d*h*.3,h*.22); c.lineTo(x-d*h*.3,h*.38); c.lineTo(x-d*h*.05,h*.38); c.lineTo(x-d*h*.05,h*.52); c.fill();
      }
    } else if(b===DUNKIN) {
      c.font='900 '+h*.86+'px '+rounded+',Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle';
      const n=Math.min(c.measureText('DUNKIN').width,w*.84), x=w*.47;
      c.fillStyle='#f47b2a'; c.fillText('DUNKIN',x,h*.54,w*.84);
      c.fillStyle='#e6418e'; c.fillText('’',x+n/2+h*.12,h*.54);
    } else {
      lettering(c,'სმარტი',w*.4,h*.5,h*.86,w*.7,'#e2353f','italic 900');
      // Two leaning strokes stand beside the name.
      c.strokeStyle='#f4f3ef'; c.lineWidth=h*.16; c.lineCap='round';
      for(const x of [.84,.93]) { c.beginPath(); c.moveTo(w*x-h*.08,h*.82); c.lineTo(w*x+h*.1,h*.2); c.stroke(); }
    }
  };
}
// Lit interior behind the glass, with menu boards, trays or shelves.
function display(b,poster) {
  return (c,w,h)=>{
    c.fillStyle=['#50614c','#5b4b42','#6d7271'][b]; c.fillRect(0,0,w,h);
    c.fillStyle='#fff3d6'; for(const x of [.2,.5,.8]) disc(c,w*x,h*.07,w*.045,'#fff3d6');
    if(b===SMART) {
      const goods=['#c84a36','#e0b445','#6f9d4b','#f1e9d4','#4c7cab'];
      for(let j=0;j<5;j++) { for(let i=0;i<10;i++) { c.fillStyle=goods[(i*3+j*2)%5]; c.fillRect(w*(.04+i*.094),h*(.17+j*.155),w*.074,h*.11); } c.fillStyle='#d9d6cd'; c.fillRect(0,h*(.28+j*.155),w,h*.02); }
    } else {
      for(let i=0;i<3;i++) { c.fillStyle='#1f2422'; c.fillRect(w*(.06+i*.31),h*.15,w*.27,h*.17); c.fillStyle=b===SUBWAY?'#f7c131':'#f47b2a'; c.fillRect(w*(.09+i*.31),h*.18,w*.14,h*.03); c.fillStyle='#d8d4c8'; for(const y of [.23,.26,.29]) c.fillRect(w*(.09+i*.31),h*y,w*.2,h*.012); }
      c.fillStyle=b===SUBWAY?'#2f8a4a':'#e6418e'; c.fillRect(0,h*.6,w,h*.05); c.fillStyle='#cdbfa4'; c.fillRect(0,h*.65,w,h*.35);
      for(let i=0;i<7;i++) if(b===DUNKIN) { disc(c,w*(.1+i*.133),h*.54,w*.052,['#e6418e','#8a4a2a','#f1d3a0','#f47b2a'][i%4]); disc(c,w*(.1+i*.133),h*.54,w*.018,'#5b4b42'); }
      else { c.fillStyle=['#d9a55a','#6f9d4b','#c84a36'][i%3]; c.beginPath(); c.roundRect(w*(.05+i*.133),h*.52,w*.11,h*.05,w*.02); c.fill(); }
    }
    c.fillStyle='#1c25282e'; c.fillRect(0,0,w,h);
    if(poster) {
      if(b===SUBWAY) {
        c.fillStyle='#1d7a45'; c.fillRect(.1*w,.36*h,.8*w,.5*h);
        c.fillStyle='#d9a55a'; c.beginPath(); c.ellipse(.5*w,.55*h,.32*w,.05*h,-.15,0,Math.PI*2); c.fill(); c.fillStyle='#8cc63f'; c.fillRect(.22*w,.58*h,.56*w,.025*h); c.fillStyle='#d8483a'; c.fillRect(.24*w,.605*h,.52*w,.02*h);
        c.fillStyle='#d9a55a'; c.beginPath(); c.ellipse(.5*w,.65*h,.32*w,.03*h,-.05,0,Math.PI*2); c.fill(); lettering(c,'EAT FRESH',.5*w,.78*h,.07*h,.66*w,'#f7c131','italic bold');
      } else if(b===DUNKIN) {
        c.fillStyle='#f4efe8'; c.fillRect(.1*w,.34*h,.8*w,.52*h);
        disc(c,.38*w,.52*h,.2*w,'#e6418e'); disc(c,.38*w,.52*h,.07*w,'#f4efe8');
        c.fillStyle='#ffffff'; c.beginPath(); c.moveTo(.56*w,.46*h); c.lineTo(.82*w,.46*h); c.lineTo(.77*w,.72*h); c.lineTo(.61*w,.72*h); c.fill(); c.fillStyle='#f47b2a'; c.fillRect(.585*w,.54*h,.21*w,.09*h);
        lettering(c,'DUNKIN',.5*w,.8*h,.075*h,.66*w,'#f47b2a','900');
      } else { c.fillStyle='#d8303a'; c.fillRect(0,.8*h,w,.14*h); lettering(c,'სმარტი',.5*w,.87*h,.09*h,.7*w,'#fff'); }
    }
    c.fillStyle='#e6f3f71f'; c.beginPath(); c.moveTo(0,0); c.lineTo(.62*w,0); c.lineTo(.2*w,h); c.lineTo(0,h); c.fill();
  };
}

export function buildFastfood(k,T,rows=fastfood) {
  for(const [b,x,z,a,w,height,,,,,ref,,variant] of rows) {
    const [,,,colour,accent,ratio]=brands[b], h=height-.24, r=w/2;
    const panel=Math.min(.95,h*.26), y=h-panel;
    const trim=variant===1?0xc9bba4:variant===2?0xe9e8e3:metal;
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
        for(const s of [-1,1]) k.box(.035,.62,.05,u+s*.13,.72,.24,0xf4f3ed);
        k.box(bw,.1,.34,u,-.12,.24,0xaaa69d);
      } else {
        const poster=(i+Number(ref.slice(-2,-1)))%2===0;
        sign(k,'shop-pane-fast-'+b+poster,display(b,poster),u,.3,.146,bw-.12,y-.42);
        k.box(bw-.1,.38,.1,u,-.1,.13,variant?trim:colour);
      }
      k.box(.09,y+.32,.13,u-bw/2+.045,-.4,.17,metal);
    }
    k.box(.09,y+.32,.13,r-.045,-.4,.17,metal);
    const sw=Math.min(w-.1,panel*.9*ratio), sh=sw/ratio;
    sign(k,'shop-name-fast-'+b,fascia(b),0,y+(panel-sh)/2,.272,sw,sh);
  }
}
