// Neighbourhood shops. The signs, cladding and window displays follow the
// chains' photographs. Widths and door positions are fitted to the city walls.
import {markets} from './data/markets.js';
import {offset,sign} from './venues.js';

const brands=[
  ['SPAR','სპარი',['spar','სპარი','სპარ'],0xc5212b,0x167348],
  ['2 Nabiji','ორი ნაბიჯი',['2 nabiji','2nabiji','ori nabiji','ორი ნაბიჯი','2 ნაბიჯი','2ნაბიჯი'],0x14703d,0x94c21c],
  ['Nikora','ნიკორა',['nikora','ნიკორა'],0x8e173b,0xc72859],
  ['Libre','ლიბრე',['libre','ლიბრე'],0x233872,0xf9bd16]
];
// Branch photos from Nikora's Tbilisi directory. The widths follow the available
// wall and road clearance, so even a shared residential block keeps its upper floors.
const xlBranches={
  171:'Mikheil Berdzenishvili მიხეილ ბერძენიშვილის',
  272:'Dighomi Digomi დიღომი',
  283:'Shota Rustaveli შოთა რუსთაველი',
  363:'Lubliana Liubliana',
  464:'Kakheti Highway Iumashevi კახეთის გზატკეცილი',
  495:'Agmashenebeli',
  852:'Nona Gaprindashvili ნონა გაფრინდაშვილის'
};
// Shared by every chain of small shops: search entries, name lookup and tree clearance.
export function chainPlaces(rows,brands,options,note,large=()=>false) {
  const counts=new Map();
  return rows.map(row=>{
    const [b,x,z,a,,h,d,side,en,ka,,no,,,address='']=row, [brand,local,aliases]=brands[b], xl=large(row);
    const base=brand+(xl?' XL':'')+' · '+en;
    const n=(counts.get(base)||0)+1; counts.set(base,n);
    const title=base+(no?' №'+no:n>1?' ('+n+')':'');
    return [title,local+(xl?' XL ':' ')+ka+'|'+aliases.join(' ')+' '+en+' '+no+' '+address+(xl?' '+xl:''),x,z,d,
      note(row),h,a+side,145,{...options,brand:b}];
  });
}
export function chainSearch(query,brands,places,generic=[]) {
  const find=(aliases,b)=>{
    const prefix=aliases.find(s=>query===s || query.startsWith(s+' '));
    if(!prefix) return;
    const words=query.slice(prefix.length).trim().split(/\s+/);
    return places.filter(p=>(b===undefined || p[9].brand===b) && words.every(s=>(p[0]+' '+p[1]).toLowerCase().includes(s)));
  };
  for(const [b,[,,aliases]] of brands.entries()) {
    const found=find(aliases,b);
    if(found) return found;
  }
  return find(generic)||[];
}
// Limit tree exclusion to the sidewalk and a narrow sightline to the entrance.
export const frontClearance=rows=>rows.map(([,x,z,a,w,,d,side])=>{
  const t=Math.sin(side)*d, v=Math.cos(side)*d, r=w/2+.3;
  return [[-r,0],[r,0],[t+2.8,v],[t-2.8,v]].map(([u,v])=>offset(x,z,a,u,v));
});
const xlNames=([b,,,,,,,,,,,no])=>b===2 && Object.hasOwn(xlBranches,no) && xlBranches[no];
export const marketPlaces=chainPlaces(markets,brands,{kind:' · Grocery',low:true},
  row=>xlNames(row)?'Nikora XL supermarket at '+row[8]+'.':'Grocery store near '+row[8]+'.',xlNames);
export const marketList=query=>chainSearch(query,brands,marketPlaces);
export const marketClear=frontClearance(markets);

const white=0xf4f3ed,metal=0x293137;
function fascia(b,xlName) {
  return (c,w,h)=>{
    const text=(s,x,y,size,max,colour='#fff')=>{
      c.font='bold '+size+'px Arial,sans-serif'; c.fillStyle=colour;
      c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y,max);
    };
    if(b===0) {
      const r=.42*h;
      c.fillStyle='#fff';c.fillRect(w-h,0,h,h);
      c.save();c.translate(w-h/2,h/2);c.strokeStyle=c.fillStyle='#007c48';
      c.lineWidth=.09*h;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
      c.beginPath();c.moveTo(0,-r);c.lineTo(-r*.72,r*.55);c.lineTo(r*.72,r*.55);c.fill();
      c.fillRect(-r*.14,0,r*.28,r);c.restore();
      text('SPAR',(w-h)/2,h*.55,h*.93,w-h*1.25);
    } else if(b===1) {
      c.fillStyle='#fafbf2'; c.fillRect(0,0,w,h);
      c.strokeStyle='#9ac414';c.lineWidth=h*.09;
      c.beginPath();c.roundRect(h*.11,h*.11,h*.78,h*.78,h*.14);c.stroke();
      text('2',.5*h,.54*h,.77*h,.6*h,'#08763c');
      text('ნაბიჯი',(w+h)/2,h*.52,h*.69,w-h*1.24,'#08763c');
    } else if(b===2) {
      c.fillStyle='#fff';
      c.beginPath(); c.moveTo(.08*h,.08*h);c.lineTo(.72*h,.2*h);c.quadraticCurveTo(1.1*h,.9*h,.35*h,.91*h);
      c.lineTo(.1*h,.71*h);c.quadraticCurveTo(.71*h,.69*h,.12*h,.46*h);c.fill();
      if(xlName) {
        text(xlName,w*.46,h*.52,h*.73,w*.52);
        text('XL',w*.85,h*.54,h*.85,w*.26);
        return;
      }
      text('ნიკორა',(w+.91*h)/2,h*.41,h*.63,w-1.12*h);
      text('სუპერმარკეტი',(w+.91*h)/2,h*.82,h*.24,w-1.25*h);
    } else {
      c.lineWidth=.06*h;c.strokeStyle='#fff'; c.strokeRect(w*.5-.29*h,.21*h,.58*h,.58*h);
      for(const i of [-1,0,1]) {
        c.strokeStyle=i?'#ffd025':'#fff';c.beginPath();
        c.moveTo(w*.5-.2*h+Math.max(i,0)*.22*h,.7*h+Math.min(i,0)*.22*h);
        c.lineTo(w*.5+.2*h+Math.min(i,0)*.22*h,.3*h+Math.max(i,0)*.22*h);c.stroke();
      }
      text('ლიბრე',.21*w,.53*h,h*.56,w*.46-.38*h,'#ffca19');
      text('Libre',.79*w,.53*h,h*.71,w*.46-.38*h,'#ffca19');
    }
  };
}

// Shared window tiles give the shelves depth without hundreds of individual meshes per shop.
function display(b,poster) {
  return (c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,'#667d83'); gradient.addColorStop(.5,'#243337'); gradient.addColorStop(1,'#51666e');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    c.fillStyle='#f6eabb';c.fillRect(.12*w,.12*h,.75*w,.018*h);
    const goods=['#d18c3d','#adb771','#a04732','#ece3c2','#709689'];
    for(let j=0;j<3;j++) {
      const y=h*(.48+j*.2);
      for(let i=0;i<11;i++){
        c.fillStyle=goods[(i*3+j+b)%5];c.fillRect(w*i/11,y,w*.078,h*(.08+.02*(i%3)));
      }
      c.fillStyle='#171f22';c.fillRect(0,y+h*.13,w,h*.045);
    }
    c.fillStyle='#2a435885';c.fillRect(0,0,w,h);
    if(poster) {
      c.fillStyle='#f4eee0';c.fillRect(.09*w,.24*h,.82*w,.61*h);
      c.fillStyle=['#d52a2d','#91bb17','#aa1340','#243775'][b];
      c.fillRect(.09*w,.24*h,.82*w,.085*h);c.fillRect(.09*w,.76*h,.82*w,.09*h);
      for(const [x,y,r,col] of [[.34,.53,.2,'#72a33d'],[.62,.5,.18,'#d94631'],[.5,.59,.2,'#efaa24']]){
        c.fillStyle=col;c.beginPath();c.arc(w*x,h*y,w*r,0,Math.PI*2);c.fill();
      }
    }
    c.fillStyle='#d1e8ef22'; c.beginPath();c.moveTo(0,0);c.lineTo(.7*w,0);c.lineTo(.24*w,h);c.lineTo(0,h);c.fill();
  };
}

// Red portal with bronze glazing at #495, folded red cladding at Lilo,
// ribbed red at Mikeladze, dark panels at Tskneti and the Alley, and a pair of bilingual signs at Ksani.
function buildXL(k,no,w,height) {
  const gold=no==='495', lilo=no==='464', ksani=no==='852', tskneti=no==='283';
  const alley=no==='171', ribbed=no==='272', dark=ksani||tskneti||alley;
  const red=gold||lilo||ribbed?0xac2032:0x861936;
  const h=height-.24, r=w/2, panel=lilo?2.62:gold?1.32:ribbed?1.5:Math.min(1.45,h*.29);
  const y=h-panel, bays=Math.round(w/1.62), bw=w/bays;
  const door=gold?bays-3:tskneti?2:Math.floor(bays/2)-1;
  k.box(w,h+1.3,.13,0,-1.3,.04,metal)
    .box(w,panel,.24,0,y,.13,dark?metal:red)
    .box(w,.09,.31,0,h-.09,.16,metal);
  for(let i=0;i<bays;i++) {
    const u=(i+.5)*bw-r;
    if(i===door || i===door+1) {
      k.box(bw-.07,y+.52,.06,u,-.6,.15,0x2e4350,5)
        .box(bw-.1,.1,.06,u,1.03,.22,white)
        .box(.045,.76,.06,u+(i===door?1:-1)*(bw*.5-.14),.76,.24,metal);
    } else if(gold) {
      k.box(bw,y+1.1,.07,u,-1.1,.15,0xc49c56);
      for(let j=1;j<4;j++) k.box(bw,.05,.08,u,y*j/4,.2,metal);
    } else {
      const poster=ksani || (ribbed||no==='363') && i%2===0;
      sign(k,'market-pane-2'+poster,display(2,poster),u,.06,.15,bw-.09,y-.12);
    }
    k.box(.085,y+1.22,.12,u-bw/2+.04,-1.22,.18,metal);
    if(lilo||tskneti||ribbed) k.box(.026,panel,.03,u-bw/2+.02,y,.255,lilo||ribbed?0x821626:0x20282d);
  }
  for(const s of [-1,1]) {
    const post=gold||lilo?.52:.16;
    k.box(post,h+1.23,.3,s*(r-post/2),-1.23,.15,gold||lilo?red:metal);
  }
  k.box(w,.11,.3,0,y-.1,.16,ksani?metal:0xc03253);
  const label=(u,latin)=>{
    const sw=Math.min(w*(ksani?.39:alley?.48:.83),panel*6.3), sh=sw/6.3;
    const v=y+(panel-sh)/2;
    k.box(sw,sh,.04,u,v,.29,red);
    sign(k,'nikora-xl-'+latin,fascia(2,latin?'Nikora':'ნიკორა'),u,v,.325,sw,sh);
  };
  if(ksani) {label(-w*.28,false);label(w*.28,true);}
  else label(alley?-w*.23:0,false);
}

export function buildMarkets(k,T,rows=markets) {
  for(const [b,x,z,a,w,height,,,,,ref,no,variant] of rows) {
    const [,,,colour,accent]=brands[b], h=height-.24, panel=Math.min(.96,h*.25), y=h-panel;
    const trim=variant===1?0xc9bba4:variant===2?colour:metal;
    const r=w/2, bays=Math.max(2,Math.round(w/1.85)), bw=w/bays;
    const door=Math.floor(bays/2)+(bays>=5?(Number(ref.slice(-1))%3)-1:0);
    k.at(x,z,a,T.at(x,z)+.21);
    if(b===2 && Object.hasOwn(xlBranches,no)) {buildXL(k,no,w,height);continue;}
    k.box(w,h+.65,.16,0,-.65,.045,trim).box(w,panel,.29,0,y,.145,variant===1?trim:colour);
    k.box(w,.08,.34,0,h-.07,.17,metal).box(w,.085,.31,0,y-.08,.155,accent);
    for(let i=0;i<bays;i++) {
      const u=(i+.5)*bw-r;
      if(i===door) {
        k.box(bw-.14,y-.04,.08,u,-.1,.145,0x263740,5);
        k.box(.06,y-.1,.08,u,0,.21,white);
        for(const s of [-1,1]) k.box(bw*.4,.09,.05,u+s*bw*.22,1.04,.23,accent);
      } else {
        const poster=(i+b)%3!==0 && variant!==1 && w>=4;
        sign(k,'market-pane-'+b+poster,display(b,poster),u,.11,.146,bw-.13,y-.26);
      }
      k.box(.1,y+.38,.13,u-bw/2+.05,-.48,.17,metal);
    }
    k.box(.1,y+.38,.13,r-.05,-.48,.17,metal);
    const ratio=[5.5,4.45,4.9,6.5][b];
    const sw=Math.min(w-.16,panel*ratio), sh=Math.min(panel*.86,sw/ratio);
    const bottom=y+(panel-sh)/2;
    k.box(sw,sh,.045,0,bottom,.303,colour);
    sign(k,'market-name-'+b+'-'+Math.round(sw/sh),fascia(b),0,bottom,.331,sw,sh);
  }
}
