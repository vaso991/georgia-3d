// Freedom Square and the edge of Pushkin Park. Dimensions above ground are estimates.
import * as THREE from 'three';
import {write} from './venues.js';
import {courtyard,paragraph,books,fountain} from './data/freedom.js';

const limestone=0xe6d7bd, bronze=0x423c31, glass=0x344957, trim=0xbca786;
export const squarePlaces = [
  ['Courtyard by Marriott Tbilisi','ქორთიარდ მარიოტი|Courtyard Marriott Freedom Square 4',-1584,4054,62,
    'Hotel on the west side of the square, wrapping around the corner of Leonidze Street.',26,1.67,900],
  ['Paragraph Freedom Square','პარაგრაფი თავისუფლების მოედანი|Paragraph Tbilisi Luxury Collection Hotel',-1547,3937,90,
    'The curved glass hotel rising above Pushkin Park.',36,.86,1000],
  ['Pushkin Park','პუშკინის სკვერი|Alexander Pushkin Garden book stalls',-1525,3965,86,
    'The small garden between Rustaveli Avenue and Pushkin Street.',7,.35,500],
  ['Alexander Pushkin Bust','ალექსანდრე პუშკინის ძეგლი|Pushkin monument',-1510,3961,10,
    'Bronze bust on a stone pedestal in Pushkin Park.',3,0,180,{low:true}],
  ['Tourist Information Office','ტურისტული საინფორმაციო ცენტრი|Tbilisi visitor information Pushkin Park',-1546,3980,16,
    'Visitor information pavilion at the Freedom Square end of the garden.',4,.14,230,{low:true}]
];

function marriott(k,T) {
  const y=T.at(-1583,4069), roof=0x47796f;
  k.at(-1609,4067,0,y).poly([courtyard],26,y-3,0xd3c3ab,1,roof);
  k.facade(courtyard,y,[{bay:3.9,w:1.8,h:2.4,y:7,n:4,fh:3.7,c:limestone}],6);
  // Keep the bay rhythm through the rounded corner, including the short facets.
  k.edges(courtyard,(x,z,l,r)=>{
    if(x < -1626 || (x < -1585 && z<4094)) return;
    if(l<1.2) return;
    k.at(x,z,r,y);
    const n=Math.max(1,Math.round(l/3.85)), w=l/n;
    k.box(l,15.7,.24,0,6,.19,0x877967)
      .box(l,.95,.9,0,5.5,.44,limestone).box(l,.6,1,0,21.45,.42,limestone)
      .box(l,2.6,.5,0,22,-.05,roof,2);
    for(let i=0;i<n;i++) {
      const u=(i+.5)*w-l/2;
      k.box(w*.73,5.6,.17,u,-.2,.12,glass).box(w*.25,21.5,.64,u-w/2,0,.26,limestone,1)
        .box(w*.33,1.1,.73,u-w/2,-.3,.3,trim).box(.09,5,.15,u,.2,.23,trim);
      for(let j=0;j<4;j++) {
        const h=6.65+j*3.76;
        k.box(w*.68,2.94,.18,u,h,.34,glass).box(.08,2.94,.12,u,h,.46,trim)
          .box(w*.69,.09,.1,u,h+2.18,.47,trim).box(w*.74,.16,.33,u,h-.15,.42,limestone);
      }
      if(i%2===0 && w>2) k.box(1.6,1.5,.48,u,22.38,.24,limestone).box(1.25,1.17,.12,u,22.5,.51,glass);
    }
    if(l>60) {
      for(const u of [-12,12]) k.arch(9,3,u,21.86,.56,limestone).arch(1.4,1.65,u,22,.61,glass);
      k.box(16,.32,2.2,0,5.12,1,bronze);
      k.box(6,4.5,.54,0,0,.55,bronze).box(5.7,4.2,.12,0,.16,.88,0x657d83);
      for(const a of [-2.7,-1.4,0,1.4,2.7]) k.box(.09,4.2,.12,a,.16,.99,trim);
      k.box(5.7,.12,.14,0,3,.99,trim);
      for(const a of [-.17,.17]) k.box(.06,1,.1,a,1.2,1.1,limestone);
      write(k,'COURTYARD  Marriott','#fff5d9','#534839',0,5.45,.96,16,1.28,'Georgia');
    }
  });
}

function luxuryHotel(k,T) {
  const y=T.at(-1546,3943);
  k.at(-1568,3878,0,y).poly([paragraph],40,y-5,0x7099ab,5,0x63747c);
  // A continuous ribbon of reflective glazing over a dark lobby plinth.
  for(let floor=0;floor<9;floor++) k.band(paragraph,y+5+floor*3.7,.22,.14,0x486473);
  k.band(paragraph,y+34.8,.52,.24,0xb6c7ca);
  k.edges(paragraph,(x,z,l,r)=>{
    if(l<.35) return;
    k.at(x,z,r,y).box(l,8,.14,0,-3,.06,0x2e4149);
    const n=Math.ceil(l/2.1);
    for(let i=0;i<n;i++) k.box(.085,35,.18,i*l/n-l/2,0,.12,0x9cb7c1);
  });
  k.at(-1538.4,3939.55,.326,y).box(7,.34,2.6,0,4.9,1.2,bronze);
  write(k,'P A R A G R A P H','#fae8b4','#2e383b',0,5.25,.36,7,.84);
}

function garden(k) {
  k.at(...fountain).cyl(4.2,4.2,1.4,0,-.65,0,0xb0a697,48,1)
    .cyl(4.3,4.3,.14,0,.75,0,limestone,48).cyl(3.94,3.94,.03,0,.89,0,0x418f9d,48)
    .cyl(.42,.68,.45,0,.92,0,trim,24).cyl(.05,.12,1.6,0,1.37,0,0xbce4e9,8);
  for(let i=0;i<12;i++) k.sub(0,0,0,i*Math.PI/6,q=>{
    const jet=t=>[0,.92+4*t*(1-t),2.95-1.9*t];
    for(let j=0;j<8;j++) q.beam(jet(j/8),jet((j+1)/8),.035,0xccebee);
  });
  k.at(-1546,3978).box(7,3.9,4,0,-.7,0,glass).box(7.8,.32,4.9,0,3.2,0,bronze)
    .box(7.4,.62,4.4,0,2.59,0,0x194f58);
  for(let i=-3;i<=3;i++) k.box(.12,3.1,4.1,i,-.5,0,bronze);
  k.box(1.7,2.54,.16,1.5,0,2.11,bronze).box(1.53,2.32,.1,1.5,.1,2.24,0x729093)
    .box(.07,.55,.09,1,.97,2.35,limestone).box(3.6,.12,.48,-1.38,1.04,2.16,trim);
  write(k,'i   TBILISI  INFO','#ffffff','#194f58',0,2.62,2.22,5,.56);
  k.at(-1510,3961).box(1.56,.8,1.56,0,-.35,0,0x605954).box(1.22,.2,1.22,0,.45,0,trim)
    .box(.92,1.42,.92,0,.65,0,0x928578,1).box(1.08,.17,1.08,0,2.07,0,trim);
  write(k,'პუშკინი','#ead193','#433f36',0,1.45,.47,.69,.18);
  const oval=(x,y,z,a,b,c)=>k.add(new THREE.SphereGeometry(1,12,9).scale(a,b,c).translate(x,y,z),bronze);
  k.lathe([[.41,0],[.42,.06],[.28,.16],[.29,.28]],0,2.24,0,bronze);
  oval(0,2.52,0,.53,.24,.28); oval(0,2.75,0,.21,.3,.19);
  oval(0,3,.06,.24,.33,.25); oval(0,3.1,-.045,.29,.31,.26); oval(0,3,.3,.048,.074,.05);
  oval(0,2.85,.175,.16,.14,.13);
  for(const s of [-1,1]) {
    for(let i=0;i<7;i++) oval(s*.225,3.23-i*.063,.09-i*.025,.09,.085,.105);
    oval(s*.095,3.065,.278,.094,.027,.03);
    k.beam([s*.26,2.72,.16],[s*.08,2.42,.26],.055,0x625539);
    k.beam([s*.06,3.01,.288],[s*.13,3.01,.265],.016,0x181a16);
  }
  k.beam([-.07,2.9,.298],[.07,2.9,.298],.013,0x221d18);
  for(const x of books) {
    k.at(x,3989).box(3,1.22,1.16,0,-.32,0,0x774c32).box(3,.94,.12,0,.9,-.49,bronze);
    for(let j=0;j<2;j++) {
      k.box(3,.08,.45,0,.9+j*.42,-.22,trim);
      for(let i=0;i<20;i++) k.box(.13,.25+.04*(i%3),.24,i*.145-1.38,.98+j*.42,-.18,
        [0x873d2b,0xdbc499,0x315462,0x927942,0x5b6046][(i*3+j)%5]);
    }
  }
}

export function buildSquare(k,T) {
  marriott(k,T);
  luxuryHotel(k,T);
  garden(k);
}
