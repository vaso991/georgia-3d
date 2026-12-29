// Residential buildings of Archi, Lisi Development, Anagi Development and Domus in Tbilisi. Outlines are mapped
// (OpenStreetMap contributors, ODbL) or measured on satellite pictures; fronts and storeys follow the developers'
// photographs and drawings. Heights are approximate, and yards are arranged on the free ground beside the buildings.
import {rings,tight,yards,views,shells} from './data/residences.js';
import {write} from './venues.js';
import {turning,pane} from './mirtskhulava.js';
import {soft,body,trimmings,settle,grounds,link,lists,high,low} from './m2.js';

const PI=Math.PI, FLOOR=3.05;
const white=0xeceae4, bright=0xf0efec, cream=0xe3dcc9, stone=0xd6cfc0, pale=0xc6c4be, grey=0x85878a, slate=0x5b6470, dark=0x3e4246, black=0x2c3034, wood=0xa87a4c, rail=0x3b4145, clear=0x9fb3b5, glazing=0x36454e, leaf=0x5f7a48;
const brick=soft(0x9a4a38), rust=soft(0xa5533a), brown=soft(0x7a4a35), orange=soft(0xd9762e), terracotta=soft(0xa8483f), bronze=soft(0xa5785a);

// ---- One building ----
// t: a front in the letters of m2.js. Extra: fins (colour) vertical ribs between the columns, hood (colour) a frame
// round every wall, green planted balconies, crown (colour) an open frame on the roof, sign the developer's letters.
const t=(ring,floors,wall,long,short,more)=>({ring:rings[ring],id:ring,floors,wall,long,short,tints:{},balcony:white,rail,bc:wall,...more});
// round: a tower drawn as glass behind bands that run all round every storey: colour, height and depth of the band.
const round=(ring,floors,c,more)=>({ring:rings[ring],id:ring,floors,round:{c,h:.95,out:1.1,...more},wall:glazing,...more});

function ringBand(k,ring,y,h,out,c) { // seen from outside, above and below
  const s=turning(ring), n=ring.length, o=ring.map((p,i)=>{
    const a=ring[(i+n-1)%n], b=ring[(i+1)%n], u=[p[0]-a[0],p[1]-a[1]], v=[b[0]-p[0],b[1]-p[1]], lu=Math.hypot(...u) || 1, lv=Math.hypot(...v) || 1;
    const nx=s*(u[1]/lu+v[1]/lv), nz=-s*(u[0]/lu+v[0]/lv), d=Math.max(.7,(nx*nx+nz*nz)/2); return [p[0]+nx/d*out,p[1]+nz/d*out]; });
  const row=(r,t)=>[...r,r[0]].map(p=>[p[0],t,p[1]]), order=s>0 ? r=>r.reverse() : r=>r;
  k.at(0,0,0,0).quads([order(row(ring,y+h)),order(row(o,y+h)),order(row(o,y)),order(row(ring,y))],c,0); return o;
}
function drum(k,T,o) {
  settle(T,o); const {ring,y0,y1,H}=o, r=o.round, storey=o.storey ?? FLOOR;
  if(!r.from) k.at(...ring[0],0,y0).poly([ring],y0+y1-o.low,o.low,o.bc ?? glazing,o.bc ? 0 : 5,grey,0);
  k.at(...ring[0],0,y0).poly([ring],H-y1+.6,y0+y1,o.wall,o.solid ? 0 : 5,o.roof ?? 0xb4b4b0,0);
  for(let f=0;f<=o.levels;f++) if(!r.skip?.includes(f)) ringBand(k,ring,y0+y1+f*storey-.35,f===o.levels ? 1.3 : r.h,r.out*(r.wave ? .75+.5*((f*5)%3)/2 : 1),r.alt && f%2 ? r.alt : r.c);
}
function drumDetail(k,T,o) {
  settle(T,o); const {ring,y0,y1,H}=o, r=o.round, storey=o.storey ?? FLOOR;
  k.edges(ring,(x,z,l,a,i)=>{
    k.at(x,z,a,y0); const n=Math.max(1,Math.round(l/3)), s=l/n;
    for(let j=0;j<n;j++) {
      k.box(.1,H-y1,.12,(j+.5-n/2)*s,y1,.05,r.post ?? 0x2f3336);
      for(let f=0;f<o.levels;f++) {
        const h=(i*7+j*3+f*5)%11; if(h===3 && r.panel) k.box(s*.5,storey-r.h,.12,(j+.2-n/2)*s,y1+f*storey+r.h-.35,.1,r.panel);
        if(r.green && h%3===1) k.box(s*.8,.55,.45,(j+.5-n/2)*s,y1+f*storey+r.h-.4,r.out-.3,h%2 ? leaf : 0x6f8a55);
      }
    }
    if(r.glass) for(let f=0;f<o.levels;f++) k.box(l,.7,.05,0,y1+f*storey+r.h-.35,r.out-.08,clear);
    if(o.fins && l>1) k.box(.3,H-y1+1,.55,0,y1,r.out+.1,o.fins);
  });
}
function extras(k,T,o) {
  settle(T,o); const {ring,y0,y1,H}=o;
  k.edges(ring,(x,z,l,a,i)=>{
    if(l<4 || o.shared?.[i]!==undefined) return; k.at(x,z,a,y0);
    if(o.fins && l>8) { const n=Math.max(2,Math.round(l/(o.fin ?? 3.3))); for(let j=0;j<=n;j++) if(!o.gaps || (j*7+i)%5!==2) k.box(.42,H-y1+.6,o.deep ?? 1.35,(j/n-.5)*(l-.42),y1-.1,(o.deep ?? 1.35)/2,o.fins); }
    if(o.hood && l>5) { const D=1.5; k.box(l,.5,D,0,H+.2,D/2,o.hood).box(l,.4,D,0,y1-.4,D/2,o.hood); for(const e of [-1,1]) k.box(.4,H-y1+.4,D,e*(l/2-.2),y1-.2,D/2,o.hood); }
    if(o.beams && l>8) for(let f=o.beams;f<=o.levels;f+=o.beams) k.box(l,.5,1.45,0,y1+f*(o.storey ?? FLOOR)-.45,.72,o.fins ?? o.trim ?? white);
    if(o.green && l>8) { const n=Math.round(l/3.3), s=l/n; for(let f=0;f<o.levels;f++) for(let j=0;j<n;j++) if((f*5+j*3+i)%4===1) k.box(s*.75,.5,.4,(j+.5-n/2)*s,y1+f*(o.storey ?? FLOOR)+.95,.95,(f+j)%2 ? leaf : 0x6f8a55); }
    if(o.crown && l>6) { const n=Math.round(l/4); k.box(l,.35,.35,0,H+4,-.2,o.crown); for(let j=0;j<=n;j++) k.box(.3,3.6,.3,(j/n-.5)*(l-.3),H+.6,-.2,o.crown); }
    if(o.cover && l>4) k.box(l+1.8,.4,1.7,0,H+.95,.4,o.cover);
  });
  if(o.sign) letters(k,ring,y0+H+1,o.sign===1 ? 'archi' : o.sign);
}
// Letters standing on the roof edge above the longest wall.
function letters(k,ring,y,text) { let best=[0]; k.edges(ring,(x,z,l,a)=>{ if(l>best[0]+.5) best=[l,x,z,a]; }); const [l,x,z,a]=best; if(!l) return; k.at(x,z,a,y); const w=Math.min(l*.8,2.1*text.length); k.box(w+.6,2.6,.25,0,0,-.35,0x23405a); write(k,text,'#ffffff','#23405a',0,.1,-.2,w,2.4); }

// ---- Complexes ----
const place=(name,ka,aliases,text)=>[name,ka+'|'+aliases,0,text,0,.6];
const built=', shown as designed: it is planned or still being built.';
const grid={wall:0xb9b5ae,long:'BBBB',short:'BB',fins:white,gaps:1,beams:4,balcony:0x55595c};
const veranda=(ring,floors,more)=>t(ring,floors,0xb9a78c,'1bBB2w1Bb','2wn',{storey:3.3,base:3.5,tints:{1:wood,2:0xc9b795},balcony:bright,rail:0x44484a,trim:bright,bc:0xa79a86,...more});
const town=(ring,more)=>t(ring,3,0xc3b397,'1Wb2Wn','1w',{base:3.4,storey:3.2,tints:{1:wood,2:0xe2ddd2},rail:0x44484a,trim:bright,...more});
const tilt=(ring,c)=>t(ring,3,c,'B','n',{base:3.2,storey:3.2,hood:c,cut:9,plain:1,rail:clear,bc:0x9b9994});
// Three concrete frames on Moscow Avenue, as they stood on the 2026 satellite picture: outline, storeys above the
// two-level base, storeys already closed with windows, level of the street in front. The base fills the gaps between them.
const frames=[
  {ring:[[4709.6,6067.7],[4690,6090.2],[4666.5,6070.1],[4686.2,6047.4]],floors:18,closed:9,y:411.7},
  {ring:[[4658.3,6026.5],[4637.1,6051.9],[4616.8,6035.2],[4638,6009.8]],floors:14,closed:7,y:412.9},
  {ring:[[4604.3,5985.5],[4583.1,6010.9],[4562.8,5994.2],[4584,5968.8]],floors:8,closed:0,y:415}];
const bases=[[1,0],[2,1]].map(([a,b])=>{ const p=frames[a].ring[0], q=frames[b].ring[3], d=[-13.8,15.9]; return {ring:[p,[p[0]+d[0],p[1]+d[1]],[q[0]+d[0],q[1]+d[1]],q],y:frames[a].y}; });
export const residences=link([
  {id:'m334', place:place('Towers at 334 Moscow Avenue','მოსკოვის გამზირი 334','334 336a Moscow Avenue new building construction მოსკოვის გამზირი 336ა მშენებარე კორპუსები','Three apartment towers under construction on one long base. Shown as they stood on satellite pictures: 18, 14 and 8 storeys of bare concrete above the base. Storeys are counted from the pictures.'), towers:[], custom:'frames', walls:[...frames,...bases].map(o=>o.ring)},
  // Archi
  {id:'bagebi', place:place('Archi Bagebi','არქი ბაგები','Archi Bagebi tskneti highway წყნეთის გზატკეცილი 7','Twelve-storey building in white and brick red, 7 Tskneti Highway.'),
    towers:[t('bagebi',12,white,'1Bw.1Bw','w1Bw',{tints:{1:rust},shop:1,bc:rust})]},
  {id:'park', place:place('Archi Central Park','არქი ცენტრალური პარკი','Archi Central Park არქი ცენტრალ პარკი თამარაშვილის 13ი','Tower of 29 storeys beside the former hippodrome, 13i Tamarashvili Street.'),
    towers:[t('park',29,bright,'1BB1BBBB','1BBw',{open:1,base:5.2,tints:{1:brown},rail:clear,sign:1})]},
  {id:'dig1', place:place('Archi Dighomi 1','არქი დიღომი 1','Archi Dighomi 1 digomi ბრწყინვალის 30','Twelve-storey building near Giorgi Brtskinvale Street. Which of the neighbouring blocks it is remains uncertain.'),
    towers:[t('dig1',12,0xd9cfc0,'wbbwbbw','wbw')]},
  {id:'gld1', place:place('Archi Gldani 1','არქი გლდანი 1','Archi Gldani 1 ბოჩორიშვილის 6','Twelve-storey building in beige and brick red, 6 Bochorishvili Street, Gldani.'),
    towers:[t('gld1',12,0xd3c8b8,'1B1Bw1B1B','1B1B1',{tints:{1:rust}})]},
  {id:'gld2', place:place('Archi Gldani 2','არქი გლდანი 2','Archi Gldani 2 ქერჩის 34','Sixteen-storey building in white and brick red, 34 Kerchi Street, Gldani.'),
    towers:[t('gld2',16,bright,'1B1B1Bnw','1B1B',{tints:{1:rust}})]},
  {id:'gld3', place:place('Archi Gldani 3','არქი გლდანი 3','Archi Gldani 3 ბოჩორიშვილის 3','Long sixteen-storey building with shops, 3 Bochorishvili Street, Gldani.'),
    towers:[t('gld3',16,0xcfc9bd,'1B1B1B1BnnBBB','1B1B',{tints:{1:rust},shop:1,sign:1})]},
  {id:'gura', place:place('Archi Guramishvili','არქი გურამიშვილი','Archi Guramishvili Avenue არქი გურამიშვილზე','Tower of 32 storeys with a wooden seam, Guramishvili Avenue'+built),
    towers:[t('gura1',32,bright,'BwBwB1','BBB',{tints:{1:orange},shop:1,base:7.5}),t('gura2',30,0x6a6d70,'1BwBwB','BBB',{tints:{1:orange},shop:1,base:7.5,balcony:0x55585b,sign:1})]},
  {id:'isn2', place:place('Archi Isani 2','არქი ისანი 2','Archi Isani 2 ბერი გაბრიელ სალოსის გამზირი','Seventeen-storey white building with a brown frame, Beri Gabriel Salosi Avenue.'),
    towers:[t('isn2',17,bright,'1BwBwBwBw','BBB',{tints:{1:0xa07d62},shop:1,bc:pale,sign:1})]},
  {id:'kavt', place:place('Archi Kavtaradze','არქი ქავთარაძე','Archi Kavtaradze არქი ქავთარაძეზე შავიშვილის 1','Sixteen-storey building in dark brick with deep loggias, 1 Shavishvili Street.'),
    towers:[t('kavt',16,0x5d5650,'BnBnBnB','1bnb',{open:1,base:5.2,tints:{1:0xc5b8a6},rail:black,fins:0x544d48,cut:14})]},
  {id:'tam', place:place('King Tamar by Archi','თამარ მეფე არქი','King Tamar Archi Mepe Tamar არქი თამარ მეფე ალექსიძის 15','Tower of 28 storeys with white slabs over a glass podium, 15 Merab Aleksidze Street'+built),
    towers:[{...t('tamP',3,0x4a5358,'g','g',{base:4.6,storey:4.4,shop:1,bc:0x4a5358,plain:1,trim:black,fins:black,deep:.4,roof:0xb9ab90})},{...round('tamT',28,bright,{out:1.5,h:.6,glass:1,wave:1}),from:4,base:15.4,sign:1}]},
  {id:'mtat', place:place('Archi Mtatsminda','არქი მთაწმინდა','Archi Mtatsminda ყიფიანის 31','Six-storey building with an overhanging roof, 31 Dimitri Kipiani Street.'),
    towers:[t('mtat',6,0xefece4,'bw1bw','g1w',{tints:{1:brown},rail:clear,cover:white,cut:12})]},
  {id:'muk1', place:place('Archi Mukhiani 1','არქი მუხიანი 1','Archi Mukhiani 1 მუხიანი II მიკრორაიონი 32ა','Thirteen-storey building with two open dark stair towers, Mukhiani.'),
    towers:[t('muk1',13,0xd5d5d3,'BBsBB','wbw',{tints:{1:0x3f4245},stair:0x4a4e51,cut:9})]},
  {id:'muk2', place:place('Archi Mukhiani 2','არქი მუხიანი 2','Archi Mukhiani 2 წმინდა ნინოს 17','Building of about fourteen storeys in white and grey, 17 St. Nino Street, Mukhiani.'),
    towers:[t('muk2',14,white,'1w1nb.b.b','1w1w',{tints:{1:0xa9a6a9}})]},
  {id:'nuta', place:place('Archi Nutsubidze 1','არქი ნუცუბიძე 1','Archi Nutsubidze 1 ნუცუბიძის 131','Small nine-storey brick building with a white top, 131 Nutsubidze Street.'),
    towers:[t('nuta',9,0x8d8176,'bbb','nwnB',{shop:1,cut:16,cover:white})]},
  {id:'nutv', place:place('Archi Nutsubidze','არქი ნუცუბიძე','Archi Nutsubidze ვარაზის 28 A. Varazi','Ten-storey building round a yard with wooden panels, 28 Varazi Street.'),
    towers:[t('nutv',10,bright,'bb1b1bw','2v2w',{tints:{1:wood,2:slate},base:5.6,sign:1})]},
  {id:'palA', place:place('Archi Paliashvili','არქი ფალიაშვილი','Archi Paliashvili ფალიაშვილის 86','Ten-storey building in cream and brick, 86 Paliashvili Street, Vake.'),
    towers:[t('palA',10,0xefe9dc,'1m1m1m','w',{tints:{1:rust},balcony:rust,shop:1})]},
  {id:'pano', place:place('Archi Panorama','არქი პანორამა','Archi Panorama გელოვანის გამზირი აგროჰაბთან','Thirteen-storey building with white piers, Marshal Gelovani Avenue'+built),
    towers:[t('pano',13,0x8b6f5c,'1BBwBwB','nwBB',{tints:{1:wood},fins:bright,gaps:1,shop:1,base:5,bc:0x4a5358,sign:1})]},
  {id:'tower', x:-5197, z:2036, place:place('Archi Tower','არქი თაუერი','Archi Tower არქი თავერი ჭავჭავაძის 37ლ','Residential tower of 23 storeys with a steep pointed front, 37L Chavchavadze Avenue, behind the Homemart shopping centre.'), custom:'tower', walls:[]},
  {id:'tsin', place:place('Archi Tsinamdzgvrishvili','არქი წინამძღვრიშვილი','Archi Tsinamdzghvrishvili წინამძღვრიშვილის 113','Low brick building over a stone ground floor, 113 Tsinamdzgvrishvili Street.'),
    towers:[t('tsin',4,rust,'bwwbwb','w',{bc:0x9b9c9e,balcony:0x55585a,shop:1,trim:0xd9d5cc})]},
  {id:'var2', place:place('Archi Varketili 2','არქი ვარკეთილი 2','Archi Varketili 2 ვარკეთილი III მასივი','Eighteen-storey building of three wings, Varketili.'),
    towers:[t('var2',18,0xdcdcd8,'1B1Bs1B','BBB',{tints:{1:wood},sign:1})]},
  {id:'wood', place:place('Archi Wood','არქი ვუდი','Archi Wood არქი ვუდ ჩაჩავას 4','Building with two wings of up to seventeen storeys in brick and grey, 4 Chachava Street.'),
    towers:[t('wood1',17,0x8f8a84,'1n1Bb1n','bbb',{tints:{1:soft(0x94604c)},fins:0x8b7365,cut:24,sign:1})]},
  {id:'akh', place:place('Archi Akhmeteli','არქი ახმეტელი','Archi Akhmeteli არქი ახმეტელზე შეშელიძის გობრონიძის','Three towers of 25 and 26 storeys, Sheshelidze and Gobronidze Streets'+built),
    towers:[t('akhA',25,0x5b5856,'BwBwBw','1w',{tints:{1:orange},balcony:0x6b6865}),t('akhB',25,0xe6e2da,'Bw1BwBw','1ww',{tints:{1:orange},sign:1}),t('akhC',26,0x5b5856,'BwBwBw','1w',{tints:{1:orange},balcony:0x8b8885})]},
  {id:'alley', place:place('Archi Alley','არქი ალეა','Archi Alley აღმაშენებლის ხეივანი მე-14 კილომეტრი','Low residential buildings round a yard, 14th kilometre of David Aghmashenebeli Alley.'),
    towers:[t('alley',4,0x757c8a,'BBwBB','1B1',{tints:{1:0xe6e2dc},base:4.3,balcony:bright,fins:0xe6e2dc,gaps:1,cut:13,cover:0xe4e3df,bc:slate})]},
  {id:'d2', place:place('Archi Dighomi 2','არქი დიღომი 2','Archi Dighomi 2 digomi მეფე ფარნავაზის 26ა','Four towers of 17 and 18 storeys with cream curves and brown frames, 26a King Parnavaz Avenue.'),
    towers:[['d2A',18],['d2B',18],['d2C',17],['d2D',17]].map(([r,f],i)=>t(r,f,cream,'mmm1v1b1v','w',{tints:{1:0x5b5552},balcony:0xeae3d4,hood:i%2 ? bronze : undefined,sign:i===1}))},
  {id:'d3', place:place('Archi Dighomi 3','არქი დიღომი 3','Archi Dighomi 3 digomi მეფე ფარნავაზის გამზირი','Four towers of 23 to 25 storeys in light and dark grey, King Parnavaz Avenue'+built),
    towers:[['d3A',25],['d3B',25],['d3C',23],['d3D',24]].map(([r,f],i)=>t(r,f,i%2 ? 0x74777c : 0xe4e4e4,'vBvBvB','Bv',{shop:1,rail:clear,balcony:i%2 ? 0x85888c : white,beams:4,sign:i===0}))},
  {id:'dg', place:place('Archi Dighomi','არქი დიღომი','Archi Dighomi digomi Towers Didi Dighomi დიდი დიღომი პეტრე იბერის 16','Residential complex in Didi Dighomi, 16 Petre Iberi Street. Which of the neighbouring blocks belong to it is uncertain.'),
    towers:[['dgA',9],['dgB',14],['dgC',10],['dgD',14],['dgE',10],['dgF',10]].map(([r,f])=>t(r,f,0xd9c7a5,'wb1wbwb','bw',{tints:{1:soft(0xc9964f)}}))},
  {id:'east', place:place('Archi East Town','არქი ისთ თაუნი','Archi East Town არქი ისტ თაუნი მინდელის 2ა','Two long eleven-storey buildings with white bands, Aleksandre Mindeli Street'+built),
    towers:['east1','east2'].map(r=>t(r,11,0x5b6873,'BB1b1bBBB','w',{tints:{1:0x3a4046},balcony:bright,solid:1,shop:1,base:4.8}))},
  {id:'hor', place:place('Archi Horizon','არქი ჰორიზონი','Archi Horizon არქი ჰორაიზონი ორთაჭალა გორგასლის 109','Three dark towers of 27 to 36 storeys with white bands above the Mtkvari, 109 Gorgasali Street'+built),
    towers:[['horA',36],['horB',28],['horC',27]].map(([r,f],i)=>({...round(r,f,bright,{h:.8,out:1.2,post:0x9da1a3}),base:5.4,bc:black,sign:i<2}))},
  {id:'isa', place:place('Archi Isani','არქი ისანი','Archi Isani ნავთლუღის 10','Five blocks of 19 to 29 storeys with white fins round a yard, 10 Navtlughi Street.'),
    towers:[['isA',24],['isB',22],['isC',22],['isD',19],['isE',29]].map(([r,f],i)=>t(r,f,i===3 ? 0x5f676d : 0xa9a8a4,'BwBwBB','n',{...grid,cut:22,short:i===3 ? 'n' : 'nn',balcony:0x5b6065,fins:0xe6e3dd,sign:i<2}))},
  {id:'kik', place:place('Archi Kikvidze Garden','არქი კიკვიძე გარდენი','Archi Kikvidze Garden კიკვიძის 4','Four towers of 24 to 26 storeys beside Kikvidze Garden, 4 Kikvidze Street.'),
    towers:[['kikA',24],['kikB',26],['kikC',26],['kikD',24]].map(([r,f],i)=>t(r,f,bright,'1BwBwBw','bb',{tints:{1:0x85776b},base:7.4,bc:0x5f5a55,hood:i===1 ? 0x85776b : undefined,cut:20,sign:i<2}))},
  {id:'lil', place:place('Archi Lilacs','არქი იასამნები','Archi Lilacs არქი ლაილაქსი გაბაშვილის','Two buildings of 17 and 18 storeys with fine white grids and brown strips, Gabashvili Street.'),
    towers:[['lilA',18],['lilB',17]].map(([r,f],i)=>t(r,f,0xdedbd6,'B1B1BwB','1ww',{tints:{1:brown},fins:bright,fin:6.6,cover:bright,sign:i===0}))},
  {id:'nu2', place:place('Archi Nutsubidze 2','არქი ნუცუბიძე 2','Archi Nutsubidze 2 კაპანელის','Two dark buildings of 21 storeys with red frames, Kapaneli Street. The second is shown as designed.'),
    towers:[t('nu2A',21,0x5a5c60,'1BBBwnBB','nwn',{tints:{1:terracotta},balcony:bright,rail:clear,shop:1,hood:terracotta,sign:1}),t('nu2B',21,0x5a5c60,'BB1BwnB','nwn',{tints:{1:terracotta},balcony:bright,rail:clear,shop:1})]},
  {id:'rl', place:place('Archi Riverland','არქი რივერლენდი','Archi Riverland ევილინა თავაძის 3ა','Two dark towers of 25 and 30 storeys over a brick base, Evelina Tavadze Street'+built),
    towers:[['rlA',25],['rlB',30]].map(([r,f],i)=>t(r,f,0x66676a,'BwBwBw','BwB',{fins:0xe4dcc8,gaps:1,beams:5,base:10.5,bc:rust,balcony:0x7b7c7f,sign:i===1}))},
  {id:'riv', place:place('Archi Rivertown','არქი რივერთაუნი','Archi Rivertown არქი რივერტაუნი აღმაშენებლის ხეივანი თბილისი მოლი','Residential complex beside Tbilisi Mall. The five-storey block stands; the long block beside the highway is shown as designed on an approximate spot.'),
    towers:[t('rivA',6,0xeceae6,'bB1Bb1B','w1w',{tints:{1:wood},balcony:0x55595c}),t('rivE',14,bright,'BB1BBB','B',{tints:{1:wood},rail:clear,cut:8,sign:'ARCHI'})]},
  {id:'sab', place:place('Archi Saburtalo','არქი საბურთალო','Archi Saburtalo მინდელის პოლიტკოვსკაიას','Four buildings of 14 to 22 storeys in brick and white, Mindeli and Politkovskaya Streets.'),
    towers:[t('sabA',22,0x857468,'1v1BB1v','BB',{tints:{1:0xe4e2de},cut:15,sign:1}),t('sabB',18,rust,'1v1vBB','vB',{tints:{1:soft(0x8f4a35)},cut:12}),t('sabC',14,0xe4e2de,'1vBB1v','wB',{tints:{1:0xb9b6b0}}),t('sabD',17,rust,'v1BB1v','vB',{tints:{1:soft(0x8f4a35)},cut:15})]},
  {id:'univ', place:place('Archi Universe','არქი უნივერსი','Archi Universe არქი იუნივერსი უნივერსიტეტის ქუჩა 15ა','Residential complex of up to 26 storeys on a glass podium, 15a University Street.'),
    towers:[t('univ',22,0x4f5357,'vWvBvW','BvB',{fins:0xe6e6e6,gaps:1,base:12.6,bc:0x45626f,bk:5,rail:clear,sign:1})]},
  {id:'var', place:place('Archi Varketili','არქი ვარკეთილი','Archi Varketili ვარკეთილი 3 მასივი','Five buildings of 12 to 14 storeys with white piers, Varketili.'),
    towers:[['varA',14],['varB',14],['varC',14],['varD',14],['varE',12]].map(([r,f],i)=>t(r,f,0xc9c9ca,'1BwBs2BwB','w1w',{tints:{1:soft(0xa9685a),2:0x5a5c60},fins:white,gaps:1,fin:6.6,stair:0x5a5c60,sign:i===0}))},
  {id:'vz2', place:place('Archi Vazisubani 2','არქი ვაზისუბანი 2','Archi Vazisubani 2 პატარიძის 9','Two buildings of 18 and 11 storeys in brick and grey, 9 Pataridze Street.'),
    towers:[t('vz2A',18,0xdcd8d2,'1b1b1b','Bw',{tints:{1:rust},hood:rust,cut:24,sign:1}),t('vz2B',11,pale,'1b1bBB','w',{tints:{1:rust}})]},
  {id:'vz', place:place('Archi Vazisubani','არქი ვაზისუბანი','Archi Vazisubani მშველიძის 1','Three buildings of 13 to 18 storeys round a pitch, 1 Mshvelidze Street.'),
    towers:[['vzA',13],['vzB',18],['vzC',16]].map(([r,f],i)=>t(r,f,i===2 ? 0xcbc3b8 : 0xd8d0c4,'1BwB','bw',{tints:{1:soft(0x8e5444)},balcony:i===2 ? white : 0x55585a,cut:9}))},
  {id:'ga', place:place('Grand Avenue by Archi','გრანდ ავენიუ არქი','Grand Avenue Archi Wyndham Residence არქი გრანდ ავენიუ დადიანის 32','New quarter round a former factory, 32 Tsotne Dadiani Street. Three of its towers are shown as designed; their exact spots are not published and are approximate.'),
    towers:[t('gaW',20,bright,'BBBBBB','n',{fins:bright,rail:clear,shop:1,base:7.4,balcony:bright}),t('gaE',28,0xd8d6d0,'BwBwBw','nB',{fins:bright,shop:1,base:6,crown:bright,sign:1}),t('gaF',16,0xd8d6d0,'BwBwBw','nB',{fins:bright,shop:1,base:6,crown:bright})]},
  {id:'sun', place:place('Archi Lisi Sunrise','არქი ლისი სანრაიზი','Archi Lisi Sunrise მაჭავარიანის 11','Low buildings with rounded corners and planted white bands, 11 Mukhran Machavariani Street, near Lisi Lake'+built),
    towers:['sunA','sunB','sunC'].map(r=>({...round(r,6,bright,{h:1,out:1.6,green:1,panel:wood}),storey:3.4,base:4,wall:0x55524c}))},
  {id:'trump', place:place('Trump Tower Tbilisi','ტრამპ თაუერი თბილისი','Trump Tower Tbilisi Archi ტრამპ ტაუერი თბილისი ტრამპ თაუერი იპოდრომი თამარაშვილის 13','Tower of 62 storeys announced by Archi and its partners for the former hippodrome, 13 Tamarashvili Street. Not built: shown as designed on an approximate spot.'),
    towers:[], custom:'trump', walls:[rings.trumpP]},
  // Domus
  {id:'pv87', place:place('Domus Park Vake','დომუსი პარკი ვაკე','Domus Park Vake ჭავჭავაძის 87','Thirteen-storey building in a dark steel cage, Chavchavadze Avenue, Vake.'),
    towers:[t('pv87',13,0xe5e1d8,'1WnBB','g',{tints:{1:0xcfc9bc},fins:0x4a5156,fin:5,deep:1.6,crown:0x4a5156,rail:clear,cut:14,shop:1})]},
  {id:'ch47', place:place('Domus Chavchavadze 47a','დომუსი ჭავჭავაძე 47ა','Domus Chavchavadze 47a დომუსი ჭავჭავაძეზე','Nineteen-storey building behind beige wooden slats, 47a Chavchavadze Avenue.'),
    towers:[t('ch47',19,0x5f5b55,'fBfB','fB',{slat:0xc2ac90,balcony:0x55595c,shop:1,base:7,rail:clear})]},
  {id:'bag2', place:place('Domus Bagebi 2','დომუსი ბაგები 2','Domus Bagebi 2 დომუსი ბაგებში 2','Sixteen-storey limestone building with dark glass strips, Bagebi.'),
    towers:[t('bag2',16,0xe3ddd1,'vnbnv','1.v',{tints:{1:0xd6cfc0},cut:20,crown:0xe3ddd1})]},
  {id:'bag1', place:place('Domus Bagebi','დომუსი ბაგები','Domus Bagebi დომუსი ბაგებში','Eleven-storey building with teal glass strips, Bagebi.'),
    towers:[t('bag1',11,0xefe4cd,'wvbwb','v.w',{tints:{1:0x6fa0a6},rail:0x6fa0a6,cut:12})]},
  {id:'kav', place:place('Domus Kavsadze','დომუსი ქავსაძე','Domus Kavsadze დომუსი ქავსაძეზე','Dark steel building of ten and five storeys with red sliding louvres, Kavsadze Street, Vake.'),
    towers:[t('kavW',10,0x55565a,'fBfB','fB',{slat:soft(0xa8322c),balcony:0x55565a,shop:1,cut:14}),t('kavE',5,0xe0d6c4,'fBf','fB',{slat:soft(0xa8322c),balcony:0x55565a,shop:1,cut:14})]},
  {id:'mts', place:place('Domus Mtskheta','დომუსი მცხეთა','Domus Mtskheta დომუსი მცხეთის ქუჩა','Ten-storey building with a white frame, Mtskheta Street, Vake.'),
    towers:[t('mts',10,0xdedbd2,'vBv','vBv',{fins:bright,beams:1,rail:clear,shop:1,crown:0x55585a})]},
  {id:'riga', place:place('Domus Riga','დომუსი რიგა','Domus Riga რიგის ქუჩა','Nine-storey brick building with steel balconies, Riga Street, Vake.'),
    towers:[t('riga',9,rust,'b1b.b','2.2',{tints:{1:0x4f6a7c,2:0xcfccc4},balcony:0x4f6a7c,crown:0x4f6a7c})]},
  {id:'hip1', place:place('Domus Hippodrome','დომუსი იპოდრომი','Domus Hippodrome დომუსი იპოდრომთან','Residential complex of 12 to 21 storeys with brown louvres, beside the former hippodrome.'),
    towers:[['hip1n',21],['hip1s',12],['hipN',12]].map(([r,f])=>t(r,f,0xe9e4da,'fBfB','.v.',{slat:soft(0x6a4538),rail:clear,fins:0xe9e4da,fin:6.6,shop:1,cut:20}))},
  {id:'hip3', place:place('Domus Hippodrome 3','დომუსი იპოდრომი 3','Domus Hippodrome 3 დომუსი იპოდრომთან 3','Tower of 24 storeys in a red-brown and white pattern, beside the former hippodrome.'),
    towers:[t('hip3',24,0xf0ede8,'BB1w2w1wB','1w1',{tints:{1:soft(0x8d5a50),2:0xd9d3cb},rail:clear,shop:1,cover:bright})]},
  {id:'hip2', place:place('Domus Hippodrome 2','დომუსი იპოდრომი 2','Domus Hippodrome 2 დომუსი იპოდრომთან 2','White tower of 24 storeys over a glass base, beside the former hippodrome.'),
    towers:[t('hip2',24,0xf2f2f2,'BB1w.1w.','BB',{tints:{1:0xd0ccd4},rail:clear,shop:1})]},
  {id:'trees', place:place('Domus Trees','დომუსი ხეები','Domus Trees დომუს თრიზ','Two round-lobed towers of about 22 storeys behind bronze ribs, near Chavchavadze Avenue, Vake. The second is shown as designed on an approximate spot.'),
    towers:['trees','trees2'].map(r=>({...round(r,22,0x6f665e,{h:.45,out:.9,green:1}),fins:bronze,base:5.4}))},
  {id:'ch29', place:place('Domus Chavchavadze 29','დომუსი ჭავჭავაძე 29','Domus Chavchavadze 29 დომუსი ჭავჭავაძეზე','White tower of 20 storeys with staggered dark balconies beside a lower block, 29 Chavchavadze Avenue.'),
    towers:[t('ch29t',20,0xf4f4f4,'BnBn','BnB',{maze:bright,rail:0x44484c,cut:13}),t('ch29p',9,pale,'wbw','w',{shop:1,cut:13})]},
  {id:'pal63', place:place('Domus Paliashvili 63','დომუსი ფალიაშვილი 63','Domus Paliashvili 63 დომუსი ფალიაშვილზე','Ten-storey building in dark brick with a glass top, 63 Paliashvili Street, Vake.'),
    towers:[t('pal63',10,0x6d625c,'BwB','nwn',{hood:0x7b5847,rail:clear,shop:1,cover:bright})]},
  {id:'pal114', place:place('Domus Paliashvili 114','დომუსი ფალიაშვილი 114','Domus Paliashvili 114 დომუსი ფალიაშვილზე','Eleven-storey concrete building with planted balconies and a pergola, 114 Paliashvili Street, Vake.'),
    towers:[t('pal114',11,0xc9bfae,'b.w1b','bw',{tints:{1:soft(0xc9803f)},green:1,rail:clear,crown:0xc9bfae,cut:13})]},
  {id:'gaz', place:place('Domus Gazapkhuli','დომუსი გაზაფხული','Domus Gazapkhuli გაზაფხულის ქუჩა','Two linked towers of 21 storeys in brick red with beige screens, Gazapkhuli Street, Saburtalo'+built),
    towers:[t('gazL',9,rust,'1b1b','1b',{tints:{1:0xc9ae88},shop:1}),{...t('gaz1',21,rust,'1b1bB','1bB',{tints:{1:0xc9ae88}}),from:10},{...t('gaz2',21,rust,'1b1bB','1bB',{tints:{1:0xc9ae88}}),from:10}]},
  {id:'nea', place:place('Domus Nea','დომუსი ნეა','Domus Nea დომუს ნეა','Two rounded terracotta towers and a glass office drum on a planted podium, Saburtalo. Planned: shown as designed; the storeys and spots are estimated.'),
    towers:[t('neaP',2,0x4a4744,'g','g',{base:4.4,storey:4,shop:1,plain:1,trim:black,roof:0x7f9360}),{...round('nea1',30,soft(0x8a5a4c),{h:1.25,out:.9,green:1}),from:3,base:8.4},{...round('nea2',22,soft(0x8a5a4c),{h:1.25,out:.9,green:1}),base:6},{...round('nea3',10,0x55504c,{h:.5,out:.5}),from:3,base:8.4,wall:0x6f6a5c,storey:3.8}]},
  {id:'sera', place:place('Domus Sera','დომუსი სერა','Domus Sera დომუს სერა','Fourteen-storey building behind a white steel and glass skin with greenery, Vake'+built),
    towers:[t('sera',14,0x55595e,'BgBg','BgBg',{fins:bright,beams:1,rail:clear,green:1,crown:bright})]},
  {id:'avl', place:place('Domus Avlabari','დომუსი ავლაბარი','Domus Avlabari დომუსი ავლაბარში','Building of 23 and 10 storeys in a sand-coloured grid, Avlabari.'),
    towers:[t('avlA',23,0xd9c4a2,'WWW','WWW',{fins:0xe0c79b,beams:1,cover:0xe0c79b,cut:12}),t('avlB',10,0xd9c4a2,'WWW','WWW',{fins:0xe0c79b,beams:1,cover:0xe0c79b,cut:12})]},
  // Anagi Development
  {id:'vake', place:place('Park Home Vake','პარკ ჰოუმ ვაკე','Park Home Vake Anagi ანაგი პარკ ჰოუმი ვაკე ავალიშვილის 12','Three ten-storey buildings with orange boxes on a planted podium by Anagi Development, 12 Avalishvili Street.'),
    towers:[t('vakeP',3,0x8b8c8a,'gwg','w',{base:3.8,storey:3.6,plain:1,roof:0x7f9360,trim:pale}),...['vk1','vk2','vk3'].map((r,i)=>({...t(r,13,0x63686d,'1BwB2w','w1B',{tints:{1:orange,2:0xe8e8e8},cut:27,rail:clear}),from:4,base:11}))]},
  {id:'sabP', place:place('Park Home Saburtalo','პარკ ჰოუმ საბურთალო','Park Home Saburtalo Anagi ანაგი პარკ ჰოუმი საბურთალო გაზაფხულის 4','Two towers of 23 and 18 storeys in white and dark green on a podium by Anagi Development, 4 Gazapkhuli Street.'),
    towers:[t('sabP',3,bright,'gwg','w',{base:4.2,storey:3.8,plain:1,shop:1,roof:0xa8a99f})], custom:'sabTowers'},
  {id:'aba60', place:place('Abashidze 60','აბაშიძე 60','Abashidze 60 Anagi Development ანაგი აბაშიძის 60','Nine-storey dark building with glass balconies by Anagi Development, 60 Irakli Abashidze Street, Vake.'),
    towers:[t('aba60',9,0x63666a,'BB1w','w1w',{tints:{1:0xdcdcda},rail:clear,balcony:0xdcdcda,shop:1})]},
  {id:'ch30', place:place('Chavchavadze 30','ჭავჭავაძე 30','Chavchavadze 30 Anagi Development ანაგი ჭავჭავაძის 30','Tower of 23 storeys in a white stone grid over tall shop windows by Anagi Development, 30 Chavchavadze Avenue.'),
    towers:[t('ch30',23,0xe6e0d4,'BBWB','WB',{fins:0xe6e0d4,fin:6.6,shop:1,base:7.4,rail:clear,cut:14})]},
  {id:'cityA', place:place('City Home Avlabari','სითი ჰოუმ ავლაბარი','City Home Avlabari Anagi ანაგი სითი ჰოუმი ავლაბარი','Eleven-storey building in brick red by Anagi Development, Avlabari.'),
    towers:[t('cityA',11,rust,'wb1wb','b1w',{tints:{1:0xe2ded6},shop:1,cut:13})]},
  {id:'cityK', place:place('City Home Kipshidze','სითი ჰოუმ ყიფშიძე','City Home Kipshidze Anagi ანაგი სითი ჰოუმი ყიფშიძის','Thirteen-storey building by Anagi Development, Kipshidze Street, Vake. No clear photograph was found, so its fronts are a guess.'),
    towers:[t('cityK',13,0xe8e4da,'BwBw','wBw',{shop:1,cut:13})]},
  // Lisi Development
  {id:'ver', place:place('Lisi Veranda','ლისი ვერანდა','Lisi Veranda Lisi Development ლისი დეველოპმენტი','First quarter of Lisi Green Town: buildings of four to six storeys in brick, wood and white slabs among gardens.'),
    towers:[veranda('ver1',5),veranda('ver2',5),veranda('ver3',5),veranda('ver4',6),veranda('ver5',6),veranda('ver6',6),veranda('ver7',4),veranda('ver8',5),veranda('ver9',4),{...round('c5',6,0xc9c3b6,{h:1.05,out:1.7,panel:wood}),storey:3.3,base:3.6,wall:0x6b5a48}], globes:1},
  {id:'green', place:place('Lisi Green Tower','ლისი გრინ თაუერი','Lisi Green Tower Lisi Development ლისი დეველოპმენტი UNStudio','Ten-storey tower with zigzag white terraces above a roof garden, designed by UNStudio, Lisi Green Town.'), custom:'green', extra:[rings.garden], towers:[], globes:1},
  {id:'lgt', place:place('Lisi Green Town','ლისი გრინ თაუნი','Lisi Green Town Lisi Development ლისის მწვანე ქალაქი ლისი დეველოპმენტი','Residential quarter near Lisi Lake: town houses in rows and buildings of four and five storeys in brick and wood.'),
    towers:[veranda('l5',5),town('l7'),town('l17'),town('l38'),town('l40'),veranda('l24',5),veranda('l8',4),town('l4'),veranda('l2',4),veranda('l1',4),veranda('l3',5),...['l21','l22','l23','l900','rowW','rowM','rowE'].map(r=>town(r))], globes:1},
  {id:'bofi', place:place('Lisi Bofill Building','ლისი ბოფილი','Lisi Ricardo Bofill building Lisi Development რიკარდო ბოფილის კორპუსი','Five linked blocks with terracotta balconies full of plants, designed by the studio of Ricardo Bofill, Lisi Green Town. Under construction, shown as designed.'),
    towers:['bof1','bof2','bof3','bof4','bof5'].map((r,i)=>t(r,i%2 ? 7 : 6,0xb9857a,'B','B',{solid:1,balcony:terracotta,trim:terracotta,green:1,storey:3.4,base:4,bc:0x6d6864,shop:1,cut:9}))},
  {id:'gard', place:place('Lisi Garden House','ლისი გარდენ ჰაუსი','Lisi Garden House Lisi Development B4 B5 B6 ლისი დეველოპმენტი','Building with folded glass and white panels, and two terraced buildings of ten storeys, Lisi Green Town.'),
    towers:[t('gard',6,bright,'g','g',{grid:bright,storey:3.5,base:4.2,shop:1,bay:5}),...['b80','b81'].map(r=>t(r,10,0xc9bda8,'1wB1Bw','w1n',{tints:{1:rust},balcony:0x55585a,cut:14}))]},
  {id:'tilt', place:place('Lisi Town Houses 11','ლისი თაუნჰაუსი 11','Lisi Town House T11 T12 Lisi Development ლისი დეველოპმენტი','Row of town houses in tilted wooden frames, Lisi Green Town.'),
    towers:['t160','t146','t147','t148','t162'].map((r,i)=>tilt(r,[0xc9b08c,0xd8d2c4,wood][i%3]))}
].map(c=>{
  const y=yards[c.id] ?? {}, h=Math.max(12,...(c.towers ?? []).map(o=>o.floors*(o.storey ?? FLOOR)));
  for(const o of c.towers ?? []) if(tight.includes(o.id) && o.from===undefined) o.base=Math.max(o.base ?? 4.1,5.15);
  const all=[...(c.towers ?? []).map(o=>o.ring),...(c.walls ?? []),...(c.extra ?? [])], xs=all.flat().map(p=>p[0]), zs=all.flat().map(p=>p[1]);
  if(all.length) { c.x=(Math.min(...xs)+Math.max(...xs))/2; c.z=(Math.min(...zs)+Math.max(...zs))/2; }
  const size=all.length ? Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs)) : 60;
  const H=c.id==='trump' ? 280 : c.id==='m334' ? 64 : c.id==='green' ? 40 : c.id==='tower' ? 80 : c.id==='sabP' ? 74 : h;
  c.place[2]=Math.round(Math.min(620,H*1.75+size*.95+20)); c.place[4]=Math.round(H); c.place[5]=views[c.id];
  if(y.play) c.plays=[[...y.play,[soft(0xb0543f),0x4f8a5a,0x3f7f92][all.length%3]]]; c.benches=y.benches; c.lamps=y.lamps; c.paving=y.paving;
  if(y.pitch) { const [x,z,w,l,a]=y.pitch; c.pitches=[{c0:[x,z],w,l,a,c:soft(all.length%2 ? 0x4c9a58 : 0x3f8a52)}]; }
  c.trees=(y.trees ?? []).map(([x,z],i)=>[x,z,x,z,1,.7+(i*7%5)*.09]); return c;
}));
// The low houses that the map still has there: two of them are the outlines of the towers, without a height.
export const residenceShells=[...shells,[4688.05,6068.8],[4637.55,6030.85],[4604.7,5992.7],[4591.65,5989.95],[4652,6041.35],[4656.5,6035.4],[4605.25,6017.55],[4724.9,6102.5],[4721.35,6095.85],[4707.9,6095.65],[4718.2,6089.5],[4715.1,6102.6]];
export const {walls:residenceWalls,yards:residenceYards,clear:residenceClear,places:residencePlaces,trees:residenceTrees,parts:residenceParts,pitch:residencePitch}=lists(residences);

// The full list of one developer.
const developers=[[/^(archi|არქი)$/,/Archi|Trump/],[/^(domus|domus development|დომუსი)$/,/Domus /],[/^(anagi|anagi development|ანაგი)$/,/Anagi/],[/^(lisi development|ლისი დეველოპმენტი)$/,/Lisi Development/]];
export const residenceList=q=>{ const d=developers.find(d=>d[0].test(q)), one=residencePlaces.filter(p=>p[0].toLowerCase()===q); return one.length ? one : d ? residencePlaces.filter(p=>d[1].test(p[0]+'|'+p[1])) : []; };

// ---- Buildings with their own shapes ----
const sabTowers=[[[-6498,76],23],[[-6512,106],18]];
const own={
  // Concrete frames: slabs on columns round a core of grey block, the lower storeys closed with windows and railings.
  frames(k,T,fine) {
    const conc=0xb9b4a9, block=0x8d8880, glass=0x3a4954, B=3.5, F=3.1, S=.28;
    const inset=(r,d)=>{ const c=[0,1].map(i=>r.reduce((s,p)=>s+p[i],0)/r.length); return r.map(p=>{ const l=Math.hypot(p[0]-c[0],p[1]-c[1]); return [c[0]+(p[0]-c[0])*(1-d/l),c[1]+(p[1]-c[1])*(1-d/l)]; }); };
    for(const o of [...frames,...bases]) {
      const {ring,y,floors=0,closed=0}=o, g=low(T,ring)-1, core=inset(ring,2.6), H=2*B+floors*F, level=f=>f<2 ? f*B : 2*B+(f-2)*F;
      if(!fine) {
        k.at(...ring[0],0,g).poly([inset(ring,.5)],y-g-.1,g,conc,0,conc,0);
        k.at(...ring[0],0,y).poly([core],H-.1,y,block,0,conc,0);
        for(let f=0;f<=floors+2;f++) k.at(...ring[0],0,y).poly([ring],S,y+level(f)-S,conc,0,conc,0);
        if(floors===18) k.at(...ring[0],0,y).poly([inset(ring,10.5)],4,y+H,conc,0,conc,0);
        continue;
      }
      k.edges(ring,(x,z,l,a,i)=>{
        k.at(x,z,a,y); const n=Math.max(2,Math.round(l/7)), s=(l-.7)/n;
        for(let j=0;j<=n;j++) k.box(.7,H,.5,-l/2+.35+j*s,0,-.35,conc);
        if(floors) for(let j=0;j<=n;j++) for(const e of [-.25,.25]) k.box(.04,1.1,.04,-l/2+.35+j*s+e,H,-.35,rust);
        for(let f=2;f<floors+2;f++) for(let j=0;j<n;j++) {
          const u=-l/2+.35+(j+.5)*s, v=level(f);
          if(f-2<closed) { k.box(s-.7,.06,.05,u,v+1.02,-.12,black); for(let m=0;m<8;m++) k.box(.04,1,.04,u+(m/7-.5)*(s-.8),v,-.12,black); }
        }
      });
      if(closed) k.edges(core,(x,z,l,a,i)=>{ k.at(x,z,a,y); const n=Math.round(l/3.4), s=l/n; for(let f=2;f<closed+2;f++) for(let j=0;j<n;j++) pane(k,s*.62,2.1,(j+.5-n/2)*s,level(f)+.3,.05,glass); });
    }
    if(!fine) return;
    // Fence with the developer's pictures along the avenue.
    const [p,q]=[frames[2].ring[3],frames[0].ring[0]], l=Math.hypot(q[0]-p[0],q[1]-p[1]), n=Math.round(l/5), e=[(q[0]-p[0])/l,(q[1]-p[1])/l];
    for(let j=0;j<n;j++) { const t=(j+.5)*l/n, x=p[0]+e[0]*t+e[1]*3.4, z=p[1]+e[1]*t-e[0]*3.4; k.at(x,z,Math.atan2(e[1],-e[0]),T.at(x,z)-.2).box(l/n,2.9,.12,0,0,0,j%4===1 ? 0x55809f : j%4===3 ? 0x4c5358 : 0xd9d6cd).box(l/n+.1,.1,1.5,0,2.95,.3,0x7a4a35); }
  },
  // Slab with a steep pointed front: the left shoulder is lower than the right one.
  tower(k,T,fine) {
    const c=[-5197,2022.5], a=-13*PI/180, W=58, D=24, y=T.at(-5200,2050)+.2, F=3.15, lilac=0xe6dcda, P=[[-29,41],[6,81],[29,53]], H=u=>u<6 ? 41+(u+29)/35*40 : 81-(u-6)/23*28;
    k.at(...c,a,y);
    const back=u=>D/2;
    if(!fine) {
      for(const s of [0,PI]) k.sub(0,0,0,s,q=>{ const m=s ? -1 : 1, xs=[-29,6,29].map(u=>u*m).sort((p,r)=>p-r); q.quads([xs.map(u=>[u,H(u*m),D/2]),xs.map(u=>[u,-6,D/2])],lilac,0); });
      k.quads([P.map(([u,h])=>[u,h,-D/2]),P.map(([u,h])=>[u,h,D/2])],0xb9b2b2,0);
      for(const e of [-1,1]) k.sub(e*29,0,0,e*PI/2,q=>{ const h=H(e*29); q.quads([[[-D/2,h,0],[D/2,h,0]],[[-D/2,-6,0],[D/2,-6,0]]],lilac,0); for(let f=1;f*F<h-3;f++) for(const u of [-7,0,7]) pane(q,1.4,1.6,u,16+f*F,.06); });
      for(const s of [0,PI]) k.sub(0,0,0,s,q=>{ const m=s ? -1 : 1; for(let j=-8;j<=8;j++) { const u=j*3.3, top=Math.min(H((u-1.6)*m),H((u+1.6)*m))-4; if(j===2*m || j===-9) continue; for(let f=0;15.5+f*F+2.4<top;f++) pane(q,2.4,2.3,u,15.5+f*F,D/2+.06); } });
      return;
    }
    for(const s of [0,PI]) k.sub(0,0,0,s,q=>{ const m=s ? -1 : 1; for(let j=-8;j<=8;j++) { const u=j*3.3, top=Math.min(H((u-1.6)*m),H((u+1.6)*m))-4; if(j===2*m) continue; for(let f=0;15.5+f*F+2.4<top;f++) if(j%4!==3) q.box(2.9,.16,1.1,u,15.3+f*F,D/2+.55,lilac).box(2.9,.95,.05,u,15.5+f*F,D/2+1.06,0x8fb0b0); }
      // Border of the front along the slopes.
      for(let i=0;i<2;i++) { const A=P[i], B=P[i+1]; q.beam([A[0]*m,A[1]-.6,D/2+.5],[B[0]*m,B[1]-.6,D/2+.5],.75,lilac,4); } for(const u of [-28.4,28.4]) q.box(1.2,H(u*m)-14.5,1.3,u,14.5,D/2+.6,lilac); });
    k.at(...c,a,y); write(k,'არქი თაუერი','#23607f','#e6dcda',7,66,D/2+.15,9,2.2);
  },
  // Bronze ribs that part into branches at the foot, half way up and at the crown.
  trump(k,T,fine) {
    const pod=rings.trumpP, ring=rings.trump, y=high(T,pod)+.2, gold=0xc29a62, F=4.35, n0=62, H=n0*F, inset=(r,d)=>{ const c=[-5838,1088]; return r.map(p=>[c[0]+(p[0]-c[0])*d,c[1]+(p[1]-c[1])*d]); };
    if(!fine) {
      const b=low(T,pod)-1.2; k.at(...pod[0],0,y).poly([pod],y+5-b,b,glazing,5,0x7f9360,0); ringBand(k,pod,y+4.4,1.1,1.6,soft(0x7b4a3a));
      const up=pod.map(p=>[-5829+(p[0]+5829)*.86,1094+(p[1]-1094)*.86]); k.at(...pod[0],0,y).poly([up],4.6,y+5,glazing,5,0x7f9360,0); ringBand(k,up,y+9,1.1,1.6,soft(0x7b4a3a));
      k.at(...ring[0],0,y).poly([ring],H-10,y+10,0x3c4449,5,0x9b958a,0);
      for(let f=3;f<n0;f++) if(f!==33) ringBand(k,ring,y+f*F-.3,.5,.5,0xb9a88c);
      for(const [h,o] of [[33*F-.4,1.2],[34*F-.4,1.2],[H-.6,1]]) ringBand(k,ring,y+h,1,o,gold);
      // Ribs stand outside the glass and rise above the roof.
      const pts=[]; k.edges(ring,(x,z,l,a)=>{ const m=Math.max(1,Math.round(l/3.1)); for(let j=0;j<m;j++) pts.push([x,z,a,(j+.5-m/2)*l/m]); });
      for(const [x,z,a,u] of pts) { k.at(x,z,a,y); k.box(.42,33*F-32,.8,u,22,.75,gold).box(.42,H-34*F-14,.8,u,34*F+10,.75,gold).box(.42,14,.8,u,H-6,.75,gold); }
      pts.forEach(([x,z,a,u],i)=>{ if(i%2) return; const q=pts[(i+1)%pts.length], P=(p,o)=>[p[0]+Math.cos(p[2])*p[3]+Math.sin(p[2])*o,p[1]-Math.sin(p[2])*p[3]+Math.cos(p[2])*o], A=P([x,z,a,u],.75), B=P(q,.75), M=[(A[0]+B[0])/2,(A[1]+B[1])/2]; k.at(0,0,0,0); for(const [h0,h1] of [[1,22],[34*F,34*F+10],[H-16,H-6]]) for(const e of [A,B]) k.beam([M[0],y+h0,M[1]],[e[0],y+h1,e[1]],.32,gold,4); });
      return;
    }
    k.edges(ring,(x,z,l,a)=>{ if(l<15) return; k.at(x,z,a,y); write(k,'TRUMP','#f3dfb4','#4a3d2c',0,6.6,1.9,8,1.7); });
    for(const r of [pod]) k.edges(r,(x,z,l,a)=>{ k.at(x,z,a,y); const m=Math.max(1,Math.round(l/1.6)); for(let j=0;j<m;j++) k.box(.14,4.4,.25,(j+.5-m/2)*l/m,0,.3,soft(0x7b4a3a)); if(l>3) k.box(l*.7,.8,.9,0,5.4,-1.2,leaf); });
  },
  // Two towers on the podium in Gazapkhuli Street: white strips against dark green.
  sabTowers(k,T,fine) { for(const o of saburtaloTowers) (fine ? trimmings : body)(k,T,o); },
  // Tower with terraces that shift in a zigzag, at the corner of a raised garden.
  green(k,T,fine) {
    const g=rings.garden, r=rings.green, y=high(T,g)+.2, F=3.5, n=10;
    if(!fine) {
      const b=low(T,g)-1.2; k.at(...g[0],0,y).poly([g],y-b,b,0xb9b5aa,1,0xcfc9bb,0); k.at(...r[0],0,y).poly([r],n*F+.6,y,glazing,5,0xe4e3df,0);
      for(let f=1;f<=n;f++) ringBand(k,r,y+f*F-.4,.75,1.1+(f%2)*.7,bright); return;
    }
    k.edges(r,(x,z,l,a,i)=>{ k.at(x,z,a,y); const m=Math.round(l/5), s=l/m; for(let f=1;f<n;f++) { k.box(l,.8,.05,0,f*F+.35,1.05+(f%2)*.7,clear); for(let j=0;j<=m;j++) if((j+Math.floor(f/2)+i)%3===0) { const e=f%2 ? 1 : -1, u=(j-m/2)*s, v=Math.max(-l/2,Math.min(l/2,u+e*s*.45)); k.beam([Math.max(-l/2+.3,Math.min(l/2-.3,u)),f*F+.2,1.2],[v,(f+1)*F-.3,1.2],.28,bright,4); } } for(let j=0;j<m*2;j++) k.box(.1,n*F,.1,(j+.5-m)*s/2,0,.05,0x2f3336); });
    for(const [x,z,w,d] of gardens) { k.at(x,z,0,y); const ring=Array.from({length:18},(_,i)=>[x+Math.cos(i*PI/9)*w,z+Math.sin(i*PI/9)*d]); k.poly([ring],.45,y,0xa9a59b,1,0x6f8f52,0); for(let i=0;i<4;i++) { const u=Math.cos(i*1.9)*w*.55, v=Math.sin(i*1.9)*d*.55; k.at(x+u,z+v,0,y+.4).cyl(.08,.1,1.5,0,0,0,0x5b4a3a,5); k.at(x+u,z+v,0,y+1.6).cyl(.6,1.05,1,0,0,0,leaf,8).cyl(.1,.6,.6,0,1,0,leaf,8); } k.at(x+w*.3,z-d*.3,0,y+.45).cyl(.3,.3,.45,0,0,0,0xf4f1e4,10); }
  }
};
const gardens=[[-5471,-1143,9,6],[-5450,-1135,7,8],[-5497,-1106,8,6],[-5483,-1122,6,7],[-5476,-1096,6,8]];
const slab=(c,w,l,a)=>[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]].map(([x,z])=>[c[0]+x*Math.cos(a)+z*Math.sin(a),c[1]-x*Math.sin(a)+z*Math.cos(a)]);
const saburtaloTowers=sabTowers.map(([c,floors],i)=>({...t('sabP',floors,i ? 0x5b7262 : bright,'v1wvBv','1wv',{tints:{1:i ? bright : 0x5b7262},fins:bright,gaps:1}),ring:slab(c,34,17,.379),from:4,base:11.8,cut:20}));

export function buildResidences(k,T) { for(const [,,,o,c] of residenceParts) if(o) (o.round ? drum : body)(k,T,o); else if(c.custom) own[c.custom](k,T,false); }
export function detailResidences(k,T,rows) {
  const dim=k.dim; k.dim=true;
  for(const [,,,o,c] of rows) if(o) { if(o.round) { drumDetail(k,T,o); if(o.sign) letters(k,o.ring,o.y0+o.H+1,o.sign===1 || o.sign===true ? 'archi' : o.sign); } else { trimmings(k,T,o); extras(k,T,{...o,sign:o.sign===true ? 1 : o.sign}); } }
    else { if(c.custom) own[c.custom](k,T,true); grounds(k,T,c); if(c.globes) for(const [x,z] of (c.trees ?? []).filter((_,i)=>i%3===0)) k.at(x+1.3,z+1.1,0,T.at(x+1.3,z+1.1)).cyl(.32,.32,.5,0,0,0,0xf4f1e4,10); }
  k.dim=dim;
}
