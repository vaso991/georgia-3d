// Petrol stations. Canopies keep their mapped outlines; colours, signs, columns and
// pumps follow street photographs of each chain.
import {stations,forecourts} from './data/fuel.js';
import {chainPlaces,chainSearch} from './markets.js';
import {sign} from './venues.js';

const [GULF,WISSOL,SOCAR,ROMPETROL,LUKOIL,PORTAL,CONNECT,NEOGAS,FREGO,ECO,EKOPETROL,GALONI,BP,WIGO]=Array(14).keys();
const generic=['petrol station','petrol stations','petrol','gas station','gas stations','fuel','ბენზინგასამართი','ბენზინგასამართი სადგური','ბენზინი'];
// Name, Georgian name, search terms, canopy edge, stripe, column, pump.
const brands=[
  ['Gulf','გალფი',['gulf','გალფი','გალფ'],0x23408f,0xe8641f,0xe6e7e4,0x23408f],
  ['Wissol','ვისოლი',['wissol','visoli','ვისოლი','ვისოლ'],0x0c8a5e,0xd9d52f,0xc9cdcb,0xe9b61e],
  ['Socar','სოკარი',['socar','სოკარი','სოკარ'],0xd9dbd6,0x3a3f41,0xe3e4e0,0xdfe1de],
  ['Rompetrol','რომპეტროლი',['rompetrol','რომპეტროლი'],0xf0efeb,0xf08a1c,0xf08a1c,0xe9eae7],
  ['Lukoil','ლუკოილი',['lukoil','ლუკოილი'],0xf0efeb,0xc8202f,0xe9eae7,0xc8202f],
  ['Portal','პორტალი',['portal','პორტალი'],0xeceae5,0xcf2a2c,0xdcdcd8,0xcf2a2c],
  ['Connect','ქონექთი',['connect','ქონექთი','კონექტი'],0xb9bcba,0xf1c21b,0x4a4f52,0xf1c21b],
  ['Neogas','ნეოგაზი',['neogas','neo gas','ნეოგაზი'],0xf0f1ed,0x2f9a55,0xdfe2de,0x2f9a55],
  ['Frego','ფრეგო',['frego','ფრეგო'],0xf0efeb,0xcf2a3c,0xdcdcd8,0x2d5f9e],
  ['Eco Energy','ეკო ენერჯი',['eco energy','ეკო ენერჯი'],0xd8dc4a,0x2b3033,0x3f4548,0xe9eae7],
  ['Ekopetrol','ეკოპეტროლი',['ekopetrol','ეკოპეტროლი'],0xf0f1ed,0x2f9a55,0xdfe2de,0xe9eae7],
  ['Galoni','გალონი',['galoni','გალონი'],0xe9ecee,0x2458a8,0x2458a8,0xe9eae7],
  ['BP','ბიპი',['bp','ბიპი'],0x2c5f45,0xcf2a2c,0xcf2a2c,0xcf2a2c],
  ['Wigo','ვიგო',['wigo','ვიგო'],0x0c8a5e,0xd9d52f,0xc9cdcb,0xe9b61e]
];
export const fuelPlaces=chainPlaces(stations,brands,{kind:' · Petrol station',low:true},r=>'Petrol station near '+r[8]+'.');
export const fuelList=query=>chainSearch(query,brands,fuelPlaces,generic);
const square=([x,z],r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
// Keep the forecourt open, with a narrow sightline from the viewing point.
export const fuelClear=[...forecourts.map(y=>y[1]),...stations.map(([,x,z,a,,,d,side])=>{
  const s=Math.sin(a+side), c=Math.cos(a+side);
  return [[-5,0],[5,0],[3.5,d+3],[-3.5,d+3]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
}),...stations.filter(r=>r[13]).map(r=>square(r[13],1.8))];
// Pump islands, columns and price signs stop a walking visitor.
export function fuelWall(x,z) {
  for(const [,X,Z,,,,,,,,,,canopies,totem] of stations) {
    if(Math.abs(x-X)>45 || Math.abs(z-Z)>45) continue;
    const inside=([X,Z,a],w,l)=>{ const s=Math.sin(a), c=Math.cos(a), u=x-X, v=z-Z; return Math.abs(u*c-v*s)<w && Math.abs(u*s+v*c)<l; };
    if(totem && inside(totem,.8,.3)) return true;
    for(const [,islands,columns] of canopies)
      if(islands.some(q=>inside(q,.55,q[3]/2)) || columns.some(([X,Z])=>inside([X,Z,0],.25,.25))) return true;
  }
  return false;
}

const white=0xf1f1ed, dark=0x23292d;
const text=(c,s,x,y,size,max,colour,style='bold')=>{
  c.font=style+' '+size+'px Arial,sans-serif'; c.fillStyle=colour;
  c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y,max);
};
const disc=(c,x,y,r,colour)=>{ c.fillStyle=colour; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); };
function emblem(c,b,x,y,s) {
  if(b===GULF) {
    disc(c,x,y,s*.5,'#f4f3ef'); disc(c,x,y,s*.46,'#ee6a20');
    c.fillStyle='#f4f3ef'; c.fillRect(x-s*.46,y-s*.17,s*.92,s*.34); text(c,'Gulf',x,y+s*.01,s*.36,s*.8,'#23408f');
  } else if(b===WISSOL) {
    // A road running to the horizon on a yellow field.
    c.fillStyle='#e9d02a'; c.beginPath(); c.roundRect(x-s*.46,y-s*.46,s*.92,s*.92,s*.1); c.fill();
    c.fillStyle='#0c7a50'; c.beginPath(); c.moveTo(x-s*.38,y+s*.36); c.quadraticCurveTo(x-s*.1,y-s*.05,x+s*.3,y-s*.3); c.quadraticCurveTo(x+s*.1,y,x+s*.3,y+s*.36); c.fill();
    c.strokeStyle='#f4f3ef'; c.lineWidth=s*.045; c.beginPath(); c.moveTo(x-s*.03,y+s*.36); c.quadraticCurveTo(x+s*.02,y,x+s*.24,y-s*.24); c.stroke();
  } else if(b===SOCAR) {
    // Flame in three colours.
    for(const [dx,col,k] of [[-.17,'#1c8ac4',.8],[.02,'#d8232f',1],[.2,'#2c9b51',.72]]) {
      c.fillStyle=col; c.beginPath(); c.moveTo(x+dx*s,y-s*.48*k);
      c.bezierCurveTo(x+(dx+.3)*s,y-s*.05,x+(dx+.12)*s,y+s*.36,x+dx*s*.4,y+s*.44);
      c.bezierCurveTo(x+(dx-.22)*s,y+s*.2,x+(dx-.14)*s,y-s*.1,x+dx*s,y-s*.48*k); c.fill();
    }
  } else if(b===ROMPETROL) {
    // Poppy: red petals around a yellow heart.
    for(let i=0;i<7;i++) { const a=Math.PI*(1-i/6); disc(c,x+Math.cos(a)*s*.27,y+s*.14-Math.sin(a)*s*.27,s*.19,i%2?'#d8232f':'#e8412f'); }
    disc(c,x,y+s*.12,s*.19,'#f6b52a'); disc(c,x,y+s*.16,s*.1,'#f6e3a0');
  } else if(b===LUKOIL) {
    c.fillStyle='#c8202f'; c.fillRect(x-s*.45,y-s*.45,s*.9,s*.9); text(c,'LK',x,y+s*.03,s*.62,s*.74,'#fff','bold');
  } else if(b===CONNECT) {
    // Pyramid with an open centre.
    c.fillStyle='#f1c21b'; c.beginPath(); c.moveTo(x,y-s*.44); c.lineTo(x+s*.46,y+s*.38); c.lineTo(x-s*.46,y+s*.38); c.fill();
    c.fillStyle='#3a4044'; c.beginPath(); c.moveTo(x,y-s*.06); c.lineTo(x+s*.2,y+s*.38); c.lineTo(x-s*.2,y+s*.38); c.fill();
  } else if(b===ECO) {
    c.fillStyle='#2b3033'; c.beginPath(); c.roundRect(x-s*.46,y-s*.46,s*.92,s*.92,s*.12); c.fill();
    c.fillStyle='#f4f3ef'; c.beginPath();
    for(const [i,[u,v]] of [[.1,-.36],[-.24,.06],[-.03,.06],[-.1,.36],[.24,-.06],[.03,-.06]].entries()) c[i?'lineTo':'moveTo'](x+u*s,y+v*s);
    c.fill();
  } else if(b>PORTAL) {
    disc(c,x,y,s*.46,colours[b]==='#ffffff'?'#e9b61e':colours[b]); text(c,brands[b][0][0],x,y+s*.03,s*.6,s*.5,'#fff');
  } else {
    disc(c,x,y,s*.46,'#cf2a2c'); disc(c,x,y,s*.38,'#f3c51d'); text(c,'P',x,y+s*.03,s*.6,s*.5,'#cf2a2c');
  }
}
const colours=['#ffffff','#f1c21b','#c8202f','#c8202f','#c8202f','#cf2a2c','#3a4044','#23844a','#cf2a3c','#2b3033','#23844a','#2458a8','#ffffff','#ffffff'];
// Lettering without a ground, for canopy edges and roof letters.
const lettering=(b,ka)=>(c,w,h)=>{
  const s=ka?brands[b][1]:b===LUKOIL?'LUKOIL':b===WISSOL?'WISSOL':b===ROMPETROL?'rompetrol':brands[b][0], e=b===WISSOL?0:h*.98;
  if(e) emblem(c,b,e/2,h/2,e);
  text(c,s,e+(w-e)/2,h*.53,h*(ka?.74:.82),(w-e)*.94,colours[b]);
};
const badge=b=>(c,w,h)=>{
  c.fillStyle=(b===GULF?'#23408f':b===WISSOL||b===WIGO?'#0c8a5e':b===BP?'#2c5f45':b===ECO?'#d8dc4a':'#f1f1ed'); c.fillRect(0,0,w,h);
  emblem(c,b,w/2,h*.38,h*.62);
  text(c,brands[b][1],w/2,h*.84,h*.2,w*.9,b===GULF?'#fff':b===WISSOL?'#f1d52b':b===SOCAR?'#30363a':colours[b]);
};
// Price board; the figures are blank digit cells because prices change daily.
const prices=b=>(c,w,h)=>{
  c.fillStyle='#1b2024'; c.fillRect(0,0,w,h);
  for(let i=0;i<4;i++) {
    const y=h*(.05+i*.24);
    c.fillStyle=['#e8641f','#2f9a55','#2d6cb0','#c8202f'][i]; c.fillRect(w*.07,y,w*.32,h*.17);
    text(c,['95','92','98','D'][i],w*.23,y+h*.09,h*.12,w*.28,'#fff');
    c.fillStyle='#d9e4e6'; for(const x of [.46,.64,.79]) c.fillRect(w*x,y+h*.03,w*.11,h*.11);
  }
};

function station(k,T,[b,,,face,,,,,,,,,canopies,totem,,shops]) {
  const [,,,edge,stripe,column,pump]=brands[b];
  for(const ring of shops) {
    const g=Math.max(...ring.map(p=>T.at(...p)))+.25, base=Math.min(...ring.map(p=>T.at(...p)))-.6;
    k.at(...ring[0],0,g).poly([ring],g+3.7-base,base,0xd8d6cf,0,0x8f9492).band(ring,g+3.2,.5,.1,edge).band(ring,g+.7,1.7,.03,0x33464f);
  }
  for(const [ring,islands,columns] of canopies) {
    const under=ring.flatMap(([x,z],i)=>{ const [a,b]=ring[(i+1)%ring.length]; return [0,.2,.4,.6,.8].map(t=>T.at(x+(a-x)*t,z+(b-z)*t)); });
    const y=Math.max(...under,...islands.map(p=>T.at(...p)))+5.2, h=b===SOCAR?.6:b===ROMPETROL?1.4:1.2;
    k.at(...ring[0],0,y).poly([ring],.4,y,0xecebe4,9,0xb9bcba);
    k.band(ring,y+.02,h,.09,edge);
    if(b===GULF) k.band(ring,y+.05,.17,.12,stripe).band(ring,y+.22,.05,.11,white);
    else if(b===WISSOL) k.band(ring,y+.5,.13,.11,stripe);
    else if(b===SOCAR) k.band(ring,y-.06,.12,.05,stripe);
    else if(b===ROMPETROL) k.band(ring,y-.02,.36,.12,stripe).band(ring,y+h-.03,.06,.13,0xd8d8d3);
    else if(b===LUKOIL) k.band(ring,y+.02,.12,.11,stripe).band(ring,y+h-.12,.12,.11,stripe);
    else k.band(ring,y+.14,.2,.11,stripe);
    // Names go on the edges that face traffic. A curved canopy carries raised letters instead.
    const sides=[]; k.edges(ring,(x,z,l,a)=>{ if(l>=4.6) sides.push([Math.cos(a-face),x,z,l,a]); });
    sides.sort((p,q)=>q[0]-p[0]);
    const front=sides.filter(q=>q[0]>-.35).slice(0,3), raised=b===WISSOL || !front.length || front[0][0]<.5;
    if(raised) {
      const cx=(Math.min(...ring.map(p=>p[0]))+Math.max(...ring.map(p=>p[0])))/2, cz=(Math.min(...ring.map(p=>p[1]))+Math.max(...ring.map(p=>p[1])))/2;
      const s=Math.sin(face), c=Math.cos(face), out=Math.max(...ring.map(([x,z])=>(x-cx)*s+(z-cz)*c)), half=Math.max(...ring.map(([x,z])=>Math.abs((x-cx)*c-(z-cz)*s)));
      const w=Math.min(6.2,half*1.4), v=Math.max(.2,out-1);
      k.at(cx,cz,face,y).box(w+.3,w/5+.16,.1,0,h,v-.06,b===SOCAR?0x3a4a55:b===WISSOL||b===GULF?edge:white);
      for(const u of [-.45,0,.45]) k.box(.07,.9,.07,u*w,.35,v-.08,0x8a908e);
      sign(k,'fuel-letters-'+b+'-1',lettering(b,true),0,h+.1,v,w,w/5);
      k.sub(0,0,0,Math.PI,q=>sign(q,'fuel-letters-'+b+'-1',lettering(b,true),0,h+.1,-v+.13,w,w/5));
    } else for(const [i,[,x,z,l,a]] of front.entries()) {
      k.at(x,z,a,y);
      if(b===SOCAR) {
        if(i) continue;
        k.box(1.9,1.9,.3,0,-.2,.14,white); sign(k,'fuel-badge-'+b,badge(b),0,-.15,.31,1.8,1.8);
      } else {
        const tall=b===GULF?.86:b===ROMPETROL?.92:.8, w=Math.min(l*.85,tall*5), base=b===GULF?.3:b===ROMPETROL?.41:b===PORTAL?.38:.2, room=h-base-(b===LUKOIL?.16:.06);
        sign(k,'fuel-letters-'+b+'-'+(i%2?0:1),lettering(b,i%2===0),0,base+(room-w/5)/2,.14,w,w/5);
        if(b===LUKOIL && l>9) for(let j=0;j<5;j++) for(const s of [-1,1]) k.box(.11,.42,.05,l/2-.7-j*.34,.36+(s<0?0:.14),.12,stripe);
      }
    }
    for(const [x,z] of columns) { const g=T.at(x,z); k.at(x,z,face,g).box(.34,y-g+.3,.34,0,-.2,0,column); }
    for(const [x,z,a,l] of islands) {
      const g=T.at(x,z)+.24, top=y-g+.15;
      k.at(x,z,a,g).box(1.05,.3,l,0,-.12,0,0xbcbbb4).box(1.09,.1,l+.04,0,-.02,0,stripe);
      // Columns stand between the pumps; long islands have one at each end.
      const posts=l>4?[-l/2+.45,l/2-.45]:[0];
      for(const v of posts) {
        k.box(b===SOCAR||b===WISSOL?.62:.42,top,.5,0,.1,v,column);
        if(b===WISSOL) for(const s of [-1,1]) k.box(.05,1.5,.4,s*.32,2.7,v,edge).box(.05,.35,.3,s*.33,3,v,stripe);
        if(b===SOCAR) k.box(.86,.3,.74,0,top-.4,v,0xf0f0ec).box(.68,1.1,.52,0,2.3,v,0xc3c7c6);
        if(b===GULF) k.box(.44,.9,.52,0,.15,v,stripe);
        if(b===LUKOIL || b===PORTAL) k.box(.44,.5,.52,0,2.5,v,stripe);
      }
      const pumps=l>4?[0]:l>2.4?[-1.02,1.02]:[.62];
      for(const v of pumps) {
        k.box(.56,1.6,.8,0,.18,v,pump).box(.6,.42,.62,0,1.18,v,dark).box(.6,.12,.86,0,1.78,v,edge);
        for(const s of [-1,1]) {
          k.box(.04,.16,.4,s*.31,1.34,v,0xb9d4c4);
          for(const [i,col] of [0x2f9a55,0xe8a21f,0xc8202f].entries()) k.box(.08,.26,.1,s*.32,.78,v+(i-1)*.22,col);
        }
      }
    }
  }
  if(totem) {
    const [x,z,a]=totem, body=b===GULF?0x23408f:b===WISSOL||b===WIGO?0x0c8a5e:b===BP?0x2c5f45:b===CONNECT?0x4a4f52:b===ECO?0xd8dc4a:white;
    // Both faces look along the road.
    k.at(x,z,a,T.at(x,z)+.2).box(1.7,.35,.75,0,-.2,0,0xaaa9a2).box(1.5,6.3,.34,0,.1,0,body).box(1.54,.12,.38,0,6.35,0,stripe).box(1.54,.12,.38,0,1.5,0,stripe);
    for(const r of [0,Math.PI]) k.sub(0,0,0,r,q=>{
      sign(q,'fuel-badge-'+b,badge(b),0,4.75,.18,1.4,1.4);
      sign(q,'fuel-price',prices(b),0,1.8,.18,1.3,2.7);
    });
  }
}
export function buildFuel(k,T,rows=stations) { for(const row of rows) station(k,T,row); }
