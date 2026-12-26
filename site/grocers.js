// Storefronts measured along the host wall. The standalone buildings use mapped shells.
// References: goodwill.ge/en/about, agrohub.com.ge/en/branches and Studio 9's riverbank project.
import {shells,goodwill,agrohub} from './data/grocers.js';

const rad=Math.PI/180, frame=0x282e2d, copper=0x99523c, glass=0x456171, pearl=0xeee9de;
const market={kind:' · Supermarket',low:true};
function places(rows,brand,ka) {
  return rows.map(([id,name,local,address,x,z,a,,distance])=>[
    brand+' · '+name,ka+' '+local+'|'+brand+' '+address+' '+brand+' '+name+' grocery supermarket',x,z,distance,
    address+'.',({dighomi:10,sanapiro:19,gelovani:10,chiladze:14,saburtalo:8})[id]??5,a*rad,420,market
  ]);
}
export const goodwillPlaces=places(goodwill,'Goodwill','გუდვილი');
export const agrohubPlaces=places(agrohub,'Agrohub','აგროჰაბი');

function glazing(k,width,h,depth,spacing=2) {
  const n=Math.ceil(width/spacing);
  k.box(width,h+1,.16,0,-1,depth,glass,5);
  for(let i=0;i<=n;i++) k.box(.09,h+1,.16,width*(i/n-.5),-1,depth+.12,frame);
  k.box(width,.11,.17,0,2.85,depth+.12,frame);
}
function doors(k,w,d) {
  k.box(w,3.1,.2,0,-.15,d,frame).box(w-.25,2.84,.1,0,0,d+.15,0x26393c,5);
  for(const s of [-1,1]) k.box(.08,2.8,.09,s*.06,0,d+.23,pearl).box(.05,.62,.07,s*.24,.95,d+.25,pearl);
}

// Branch lettering is drawn into the shared venue texture, including the leaf mark.
function board(k,sign,agro,w,y,d,light=false) {
  const h=w/8;
  sign(k,'grocer-'+agro+'-'+light,(ctx,W,H)=>{
    ctx.fillStyle=light?'#edece3':agro?'#202e2a':'#146c45';
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle=light?(agro?'#13854c':'#ba2525'):(agro?'#72e192':'#ffffff');
    ctx.font='bold '+H*.53+'px Arial,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(agro?'აგროჰაბი':'გუდვილი',.235*W,H*.51,W*.43);
    ctx.fillText(agro?'AGROHUB':'GOODWILL',.76*W,H*.53,W*.42);
    if(!agro) return;
    ctx.beginPath(); ctx.moveTo(.45*W,H*.22); ctx.quadraticCurveTo(.54*W,H*.16,.535*W,H*.7);
    ctx.lineTo(.48*W,H*.38); ctx.lineTo(.515*W,H*.76);
    ctx.quadraticCurveTo(.46*W,H*.8,.45*W,H*.22); ctx.fill();
  },0,y,d,w,h);
}

function shop(k,T,sign,row,agro) {
  const [id,,,,x,z,angle,w]=row;
  k.at(x,z,angle*rad,T.at(x,z)+.26);
  if(id==='dighomi') {
    // The original canopy stands on three white columns. Fit the doors behind them.
    glazing(k,w,4.4,1.42,2.4);
    for(const u of [-5.5,5.5]) k.sub(u,0,0,0,q=>doors(q,4.4,1.7));
    board(k,sign,false,10,4.53,1.68);
    for(let u=-10;u<=10;u+=2) k.cyl(.064,.09,.88,u,-.05,3,0xbc3926,8);
    return;
  }
  const h=({saburtalo:8,vake:7,gelovani:9,chiladze:10,sports:5.6,gldani:5.5,sanapiro:5})[id]??4.4;
  const d=id==='city'?.6:id==='galleria'?.38:.25;
  k.box(w+.16,h+1,d+.5,0,-1,(d-.5)/2,frame);
  glazing(k,w-.18,h,d+.04);
  doors(k,Math.min(4.6,w*.33),d+.32);
  if(id==='gelovani') {
    for(let u=-w/2;u<=w/2;u+=.95) {
      const base=Math.abs(u)<4?4:-1;
      k.box(.18,11.6-base,.59,u,base,.64,0xbe804c);
    }
    k.box(9,.2,1.6,0,3.9,1,frame);
  } else if(id==='gldani' || id==='sanapiro') {
    // Diagonal metal sunscreens leave a clear opening in front of the doors.
    for(let u=-w/2+1;u<w/2-1;u+=1.12) {
      const y=Math.abs(u)<w*.31?3.5:0;
      k.beam([u+.82,y,.63],[u-.82,h+.5,.63],.13,copper,4);
    }
    k.box(w,.24,.86,0,h+.45,.4,copper);
  } else if(id==='chiladze') {
    for(let u=-15;u<=15;u+=1.5) k.box(.14,6.4,.45,u,3.9,.53,copper);
    for(const y of [4,7.2,10.2]) k.box(w,.21,.66,0,y,.43,copper);
  } else if(id==='saburtalo' || id==='vake') {
    k.box(w+.4,.5,1.25,0,h,.54,id==='vake'?frame:pearl);
    k.box(w,.1,.25,0,h-.15,.38,0x81bc47);
  } else if(id==='sports') {
    k.box(w,1.85,.66,0,3.73,.27,pearl,1);
    for(const s of [-1,1]) k.box(3.9,2.45,.14,s*5,.35,.5,0x188c55);
  } else {
    k.box(w,1.24,.44,0,3.22,d+.22,id==='pixel'?pearl:0x146c45);
    for(const s of [-1,1]) k.box(.26,4.8,.58,s*(w/2-.12),-.4,d+.1,0xafaba3);
  }
  // Thin mullions and contrasting handles on the sliding leaves.
  for(const s of [-1,1]) {
    k.box(.06,.69,.08,s*.24,1.1,d+.65,pearl);
    k.box(.8,.13,.05,s*.7,1.52,d+.61,agro?0x51aa62:0xe1b444);
  }
  const width=Math.min(w*.84,agro?12.5:9.5);
  board(k,sign,agro,width,agro?h*.75:3.26,d+.81,id==='sports'||id==='pixel');
}

function shell(k,T,ring,top,wall,roof) {
  const base=Math.min(...ring.map(p=>T.at(...p)))-1;
  k.at(...ring[0],0,base).poly([ring],top-base,base,wall,1,roof,2).band(ring,top-.25,.46,.16,frame);
}
function gelovani(k,T) {
  const ring=shells.gelovani, top=T.at(-4174,-2033)+10.8;
  shell(k,T,ring,top,0xaa7351,0x777977);
  k.edges(ring,(x,z,l,a)=>{
    if(l<5) return;
    k.at(x,z,a,top);
    for(let u=-l/2+.5;u<l/2;u+=1.05) k.box(.16,6,.28,u,-6,.16,0xd0995c);
    k.box(l,.16,.18,0,1,.04,frame);
    for(let u=-l/2;u<l/2;u+=3) k.box(.08,1.1,.08,u,0,0,frame);
  });
  // Parking deck visible in the aerial, with two rows of bays and a lift enclosure.
  k.at(-4196,-2033,-.11,top+.07);
  for(const u of [-14,10]) for(let j=-7;j<=7;j++) {
    const v=j*2.68;
    k.box(5,.035,.09,u,0,v,pearl);
    if(j<7 && (j+u)%3) k.box(4.2,.87,1.8,u,.12,v+1.33,j%2?pearl:0x354054)
      .box(2.45,.53,1.65,u,1,v+1.33,0x445361);
  }
  k.box(6,2.8,7,-2,0,-21,0x858989).box(6.4,.2,7.4,-2,2.8,-21,pearl);
}
function sanapiro(k,T) {
  const ring=shells.sanapiro, top=T.at(-2195.4,2774.55)+15;
  shell(k,T,ring,top,0x514b42,0x90877a);
  k.edges(ring,(x,z,l,a)=>{
    if(l<6) return;
    k.at(x,z,a,top);
    for(let j=0;j<3;j++) k.box(l,2.6,.18,0,-3.4-j*3.45,.13,frame);
    for(let u=-l/2+1;u<l/2-1;u+=1.15) k.beam([u-1,-10.2,.34],[u+1,.38,.34],.16,copper,4);
    k.box(l,.36,.64,0,-.2,.23,copper);
    for(let u=-l/2+1;u<l/2;u+=1.65) {
      const drop=1.2+Math.sin(u*3.4)*.76;
      k.cyl(.58,.16,drop,u,-drop+.7,.58,u%2>1?0x5a7537:0x345435,6);
    }
  });
  // Recessed restaurant and planted terraces above the parking screen.
  k.at(-2203,2780,127.78*rad,top);
  for(let j=0;j<2;j++) {
    const w=42-7*j, h=4.1*j;
    k.box(w,4,19,0,h,-4,glass,5).box(w+2,.32,21,0,h+3.85,-4,pearl);
    for(let u=-w/2;u<w/2;u+=2) {
      k.box(.13,4,.3,u,h,5.55,frame).box(1.85,.55,1,u,h,6.2,0x51483d);
      k.cyl(.53,.88,1.2+Math.cos(u)*.45,u,h+.5,6.2,u%3?0x527339:0x375a33,7);
    }
  }
}
function chiladze(k,T) {
  const ring=shells.chiladze, y=T.at(-4861,188), top=y+11;
  shell(k,T,ring,top,0x974e3c,0xaaa29b);
  k.at(-4845,186,-82.18*rad,top);
  k.box(44,21,20,0,0,0,0xca8064).box(44.5,.45,20.4,0,21,0,pearl);
  for(let i=0;i<4;i++) k.sub(0,0,0,i*Math.PI/2,q=>{
    const w=i%2?20:44,d=i%2?22:10;
    for(let j=0;j<6;j++) for(let u=-w/2+2;u<w/2;u+=4)
      q.box(3.2,2.74,.14,u,.3+j*3.5,d,glass,5).box(3.4,.8,.17,u,.3+j*3.5,d+.12,frame);
  });
}
export function buildGrocers(k,T,sign) {
  gelovani(k,T); sanapiro(k,T); chiladze(k,T);
  shell(k,T,shells.gldani,T.at(-1027,-7015)+6.45,0x89553f,0x96948d);
  shell(k,T,shells.krtsanisi,T.at(-650,6218)+5.2,0xbaa58b,0x777874);
  for(const row of goodwill) shop(k,T,sign,row,false);
  for(const row of agrohub) shop(k,T,sign,row,true);
}
