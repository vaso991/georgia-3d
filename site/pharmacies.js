// Pharmacies. Signs, colours and glazing follow street photographs and the
// chains' own branch pictures; widths and doors are fitted to the city walls.
import {pharmacies} from './data/pharmacies.js';
import {chainPlaces,chainSearch,frontClearance} from './markets.js';
import {sign} from './venues.js';

const generic=['pharmacy','pharmacies','apotheka','აფთიაქი','აფთიაქები'];
// Name, Georgian name, search terms, panel colour, accent colour, sign width / height.
const brands=[
  ['Pharmadepot','ფარმადეპო',['pharmadepot','pharma depot','ფარმადეპო'],0x1c9a93,0xf6c515,6.4],
  ['PSP','პსპ',['psp','პსპ'],0xf5f5f2,0x25478f,6.6],
  ['Aversi','ავერსი',['aversi','ავერსი'],0xc4202f,0xf4f3ef,6],
  ['GPC','ჯიპისი',['gpc','ჯიპისი','ჯპს'],0x2d6cb0,0xffffff,6.6],
  ['Impex','იმპექსი',['impex','იმპექსი'],0x5d4b9c,0xf0a02c,6.6]
];
const [TEAL,PSP,AVERSI,GPC,IMPEX]=[0,1,2,3,4];
export const pharmacyPlaces=chainPlaces(pharmacies,brands,{kind:' · Pharmacy',low:true},
  ([,,,,,,,,en,,,no,,,address])=>address||'Pharmacy near '+en+'.');
export const pharmacyList=query=>chainSearch(query,brands,pharmacyPlaces,generic);
export const pharmacyClear=frontClearance(pharmacies);

const white=0xf4f3ed, metal=0x2b3238;
const css=c=>'#'+c.toString(16).padStart(6,'0');
function heart(c,x,y,r) {
  c.beginPath();c.moveTo(x,y+r);
  c.bezierCurveTo(x-r*1.9,y-r*.15,x-r*.95,y-r*1.35,x,y-r*.42);
  c.bezierCurveTo(x+r*.95,y-r*1.35,x+r*1.9,y-r*.15,x,y+r);c.fill();
}
function disc(c,x,y,r,colour) {c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
function fascia(b) {
  return (c,w,h)=>{
    const m=w/2, y=h*.53;
    const text=(s,x,size,max,colour='#fff',weight='bold')=>{
      c.font=weight+' '+size+'px Arial,sans-serif';c.fillStyle=colour;
      c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,max);
    };
    if(b===PSP) {
      // Seven departments: the blue lozenge in the middle carries the name.
      c.fillStyle='#f7f7f4';c.fillRect(0,0,w,h);
      for(const [i,col] of [[-3,'#a83a92'],[-2,'#f3ab1f'],[-1,'#43a83a'],[1,'#43a83a'],[2,'#f3ab1f'],[3,'#a83a92']]) {
        const x=m+i*w*.133+Math.sign(i)*w*.02;
        disc(c,x,h/2,h*.29,col);
        c.fillStyle='#ffffffcc';c.fillRect(x-h*.17,h*.475,h*.34,h*.05);
      }
      disc(c,m,h/2,h*.46,'#d9dde2');disc(c,m,h/2,h*.42,'#25478f');
      text('პსპ',m,h*.42,h*.68);
    } else if(b===AVERSI) {
      // A white field with slanted ends on the red panel.
      c.fillStyle='#f6f5f1';c.beginPath();
      c.moveTo(.015*w,.03*h);c.lineTo(.945*w,.03*h);c.lineTo(.985*w,.97*h);c.lineTo(.055*w,.97*h);c.fill();
      c.fillStyle='#c4202f';heart(c,m,h*.52,h*.33);
      c.fillStyle='#f6f5f1';heart(c,m+h*.06,h*.46,h*.12);
      text('ავერსი',w*.255,h*.62,w*.31,'#c4202f');text('AVERSI',w*.745,h*.58,w*.31,'#c4202f');
    } else if(b===TEAL) {
      const t=h*.12;
      c.fillStyle='#fff';c.fillRect(m-t*1.35,h*.1,t*2.7,h*.8);c.fillRect(m-h*.4,h/2-t*1.35,h*.8,t*2.7);
      c.fillStyle='#2f62b5';c.fillRect(m-t*.62,h*.18,t*1.24,h*.64);c.fillRect(m-h*.32,h/2-t*.62,h*.64,t*1.24);
      text('ფარმადეპო',w*.215,h*.62,w*.39,'#f9cf1c');text('PHARMADEPOT',w*.785,h*.5,w*.39,'#f9cf1c');
    } else if(b===GPC) {
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) disc(c,m+i*h*.15,h/2+j*h*.15,h*.17,'#fff');
      disc(c,m,h/2,h*.06,'#2d6cb0');
      text('ჯიპისი',m-w*.165,h*.5,w*.19);text('GPC',m+w*.15,h*.58,w*.17);
      text('აფთიაქი',w*.115,h*.32,w*.17,'#dce9f6','normal');text('APOTHEKA',w*.885,h*.3,w*.18,'#dce9f6','normal');
    } else {
      c.strokeStyle='#f0a02c';c.lineWidth=h*.17;
      for(let i=0;i<8;i++) {c.beginPath();c.arc(m,h/2,h*.29,(i+.12)*Math.PI/4,(i+.88)*Math.PI/4);c.stroke();}
      text('იმპექსი',w*.24,h*.66,w*.36);text('IMPEX',w*.75,h*.62,w*.3);
    }
  };
}

// Bright white shelving behind the glass, as in the branch interiors.
function display(b,poster) {
  const tint=['#1c9a93','#25478f','#c4202f','#2d6cb0','#5d4b9c'][b];
  return (c,w,h)=>{
    c.fillStyle='#dfe7e8';c.fillRect(0,0,w,h);
    c.fillStyle='#fff';for(const x of [.2,.5,.8]) c.fillRect(w*x-.07*w,.06*h,.14*w,.022*h);
    const goods=['#e8884a','#67a9d6','#f0cf55','#7dbb6c','#d9649a','#f7f4ea','#5571b5'];
    for(let j=0;j<5;j++) {
      const y=h*(.24+j*.135);
      for(let i=0;i<13;i++) {
        const t=(i*5+j*3+b)%7;c.fillStyle=goods[t];
        c.fillRect(w*(.03+i*.073),y+h*.012*(t%3),w*.056,h*(.1-.012*(t%3)));
      }
      c.fillStyle='#fff';c.fillRect(0,y+h*.1,w,h*.022);
      if(b===AVERSI) {c.fillStyle=tint;c.fillRect(0,y+h*.122,w,h*.008);}
    }
    c.fillStyle='#3d565e38';c.fillRect(0,0,w,h);
    if(poster) {
      // Frosted lower band with service icons and products pictured above it.
      c.fillStyle='#f5f3ee';c.fillRect(.08*w,.12*h,.84*w,.5*h);
      for(const [x,y,s,col] of [[.2,.32,.17,'#7fc3cf'],[.41,.24,.2,'#f1b7c4'],[.65,.36,.16,'#8cc07a']]) {
        c.fillStyle=col;c.beginPath();c.roundRect(x*w,y*h,s*w,(.6-y)*h,.03*w);c.fill();
        c.fillStyle='#fff';c.fillRect((x+.02)*w,(y+.1)*h,(s-.04)*w,.07*h);
        c.fillStyle='#8a9499';c.fillRect((x+s*.3)*w,(y-.045)*h,s*.4*w,.05*h);
      }
      c.fillStyle=tint;c.fillRect(0,.66*h,w,.34*h);
      for(const x of [.2,.5,.8]) for(const y of [.76,.9]) disc(c,x*w,y*h,.075*w,'#f5f6f3');
    }
    c.fillStyle='#e6f3f726';c.beginPath();c.moveTo(0,0);c.lineTo(.62*w,0);c.lineTo(.2*w,h);c.lineTo(0,h);c.fill();
  };
}

const blade=(c,w,h)=>{
  disc(c,w/2,h/2,w*.5,'#d9dde2');disc(c,w/2,h/2,w*.45,'#25478f');
  c.fillStyle='#fff';c.font='bold '+h*.4+'px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText('PSP',w/2,h*.53,w*.72);
};

export function buildPharmacies(k,T,rows=pharmacies) {
  for(const [b,x,z,a,w,height,,,,,ref,,variant,depth] of rows) {
    const [,,,colour,accent,ratio]=brands[b], h=height-.24, r=w/2;
    const panel=Math.min(.92,h*.25), y=h-panel;
    const trim=variant===1?0xc9bba4:variant===2?0xe9e8e3:metal, frame=b===GPC||variant===2?0xdfe3e4:metal;
    const bays=Math.max(2,Math.round(w/1.7)), bw=w/bays, door=Math.floor((bays-1)/2)+(bays>3?Number(ref.slice(-1))%2:0);
    k.at(x,z,a,T.at(x,z)+.21);
    k.box(w,h+.65,.16,0,-.65,.045,trim);
    // The panel, its cap and a thin line in the second brand colour.
    k.box(w,panel,.26,0,y,.13,colour).box(w,.06,.3,0,h-.05,.15,b===PSP?0xd4d7d8:colour);
    k.box(w,.05,.28,0,y-.05,.14,b===PSP?0xd4d7d8:b===GPC?0x1f4f88:accent);
    for(let i=0;i<bays;i++) {
      const u=(i+.5)*bw-r;
      if(i===door) {
        k.box(bw-.12,y-.06,.08,u,-.02,.145,0x31464f,5);
        k.box(bw-.12,.07,.1,u,y-.62,.17,frame);
        for(const s of [-1,0,1]) k.box(.06,y-.1,.09,u+s*(bw/2-.09),0,.18,frame);
        for(const s of [-1,1]) k.box(.035,.62,.05,u+s*.13,.72,.24,white);
        k.box(bw,.1,.34,u,-.12,.24,0xaaa69d);
      } else {
        const poster=(i+Number(ref.slice(-2,-1)||0))%3===0 && w>=3.6;
        sign(k,'pharmacy-pane-'+b+poster,display(b,poster),u,.3,.146,bw-.12,y-.42);
        k.box(bw-.1,.38,.1,u,-.1,.13,variant===2?0xe9e8e3:variant===1?trim:0x596066);
      }
      k.box(.09,y+.32,.13,u-bw/2+.045,-.4,.17,frame);
    }
    k.box(.09,y+.32,.13,r-.045,-.4,.17,frame);
    // The white PSP band runs the full width; the other names sit on a coloured panel.
    const shape=b===PSP?Math.max(4.5,Math.round((w-.1)/(panel*.94)*2)/2):ratio;
    const sw=Math.min(w-.1,panel*.94*shape), sh=sw/shape, bottom=y+(panel-sh)/2;
    sign(k,'pharmacy-name-'+b+'-'+shape,fascia(b),0,bottom,.272,sw,sh);
    // PSP hangs a round blue sign at one end of the fascia.
    if(b===PSP && w>=4 && depth>=1.5) {
      const s=Number(ref.slice(-1))%2?1:-1, d=panel*.92;
      k.box(.05,.05,.34,s*(r-.12),y+panel/2,.4,metal);
      k.sub(s*(r-.12),y+panel/2-d/2,.62+d/2-.1,Math.PI/2*s,q=>{
        sign(q,'pharmacy-psp-blade',blade,0,0,.03,d,d);
      }).sub(s*(r-.12),y+panel/2-d/2,.62+d/2-.1,-Math.PI/2*s,q=>{
        sign(q,'pharmacy-psp-blade',blade,0,0,.03,d,d);
      });
    }
  }
}
