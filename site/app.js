import {createSearch} from './search.js';
import {searchBox} from './searchbox.js';
import {streetLine,fitView} from './streetline.js';
import {fuelWall} from './fuel.js';
import {metroBoards,metroWall,metroStep,nearestCuts} from './metro.js';
import {parkedCars} from './areas.js';
import {venueBoards,venueCars} from './venues.js';
import {parkTrees} from './data/freedom.js';
import {mirtskhulavaCars,mirtskhulavaTrees} from './mirtskhulava.js';
import {m2Cars,m2Trees} from './m2.js';
import {residenceTrees} from './residences.js';
import {tigerTrees,tigerWall} from './monuments.js';
import {trees as streetTrees} from './data/stationareas.js';
import * as THREE from 'three';
import { grassPatch } from './grass.js';
import { CUTTING_ARRAYS, CUTTING_TEST, inCutting } from './heroes.js';
import { carShape, fitCar, recordSurface, crossingSampler, seatCar } from './vehicles.js';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { unpack, Terrain, BLOCK_CELLS, readChunks, buildChunk, readRoads, buildRoads, buildSquares, buildFlat, buildUpright, uprightCells, roadCells, inside, inPassage, settle, settleRoads } from './geo.js';
import { wallCells, buildWalls } from './embankment.js';
import { onCard, packLandmark, landmarkCells, packRoad } from './pack.js';
import { landmarkSteps, shopCells, buildShops, HIDE, PLACES, CLEAR } from './landmarks.js';
import { visitorFloor, interiorViews, roomWall } from './places.js';
import { FOOT } from './foot.js';
import { FOOT2 } from './foot2.js';

const $ = i => document.getElementById(i), small = Math.min(innerWidth, innerHeight) < 620, V3 = THREE.Vector3;
const say = (m, f) => { $('msg').textContent = m; document.querySelector('#load u').style.width = f * 100 + '%'; };
const text = f => fetch('./data/' + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); }), bin = f => text(f).then(unpack);
const breathe = () => new Promise(r => setTimeout(r));
// Long work asks this often; the page gets a turn after every 30 ms of it.
let turn = 0; const pause = async () => { if (performance.now() - turn > 30) { await breathe(); turn = performance.now(); } };

// On computers the picture is smoothed in an off-screen buffer, so the page itself needs no second one.
const R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: small, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, 2, 60000); scene.fog = new THREE.FogExp2(0xc4d2da, .00004);
const sunL = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xbcd4ee, 0x8a7c66, 1.2); scene.add(sunL, sunL.target, hemi);
sunL.castShadow = true; sunL.shadow.mapSize.setScalar(small ? 2048 : 4096); sunL.shadow.normalBias = .6;
const U = { night: { value: 0 }, time: { value: 0 }, sunDir: { value: new V3(0, 1, 0) }, sky: { value: new THREE.Color() }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, cover: { value: null }, green: { value: null }, urb: { value: null }, ext: { value: new THREE.Vector4() },
  cutA: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, cutB: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, cuts: { value: 0 } };
// Metro stairwells: ground and paving fragments inside the nearest openings are dropped.
const CUT = CUTTING_TEST + `for(int i=0;i<uCuts;i++){vec2 d=vG.xz-uCutA[i].xy;vec3 r=uCutB[i];if(r.y>r.z){if(dot(d,d)<r.x*r.x)discard;}else{float v=dot(d,uCutA[i].zw);if(abs(d.x*uCutA[i].w-d.y*uCutA[i].z)<r.x&&v>r.y&&v<r.z)discard;}}\n`;
let cutX = 1e9, cutZ = 1e9;
function updateCuts(x, z) {
  if (Math.hypot(x - cutX, z - cutZ) < 3) return; cutX = x; cutZ = z;
  const near = nearestCuts(x, z, 8); U.cuts.value = near.length;
  near.forEach((c, i) => { U.cutA.value[i].set(c[0], c[1], c[2], c[3]); U.cutB.value[i].set(c[4], c[5], c[6]); });
}

// ---------- materials ----------
const NOISE = `vec3 skyAt(vec3 d,vec3 hor,vec3 top,vec3 sun,vec3 sc){float h=max(d.y,0.);return mix(hor,top,pow(h,.5))+sc*pow(max(dot(d,sun),0.),420.)*3.;}
float h21(vec2 p){vec3 q=fract(mod(p,vec2(4096.)).xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
function patch(m, o) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uBallast: ballast, uNight: U.night, uTime: U.time, uSun: U.sunDir, uSky: U.sky, uTop: U.top, uHor: U.hor, uSunC: U.sunC, uCover: U.cover, uGreen: U.green, uUrb: U.urb, uExt: U.ext });
    if (o.cut) { Object.assign(s.uniforms, { uCutA: U.cutA, uCutB: U.cutB, uCuts: U.cuts }); o = { ...o, vh: 'varying vec3 vG;' + (o.vh || ''), vb: 'vG=(modelMatrix*vec4(position,1.)).xyz;' + (o.vb || ''), fh: 'varying vec3 vG;uniform vec4 uCutA[8];uniform vec3 uCutB[8];uniform int uCuts;' + CUTTING_ARRAYS + (o.fh || ''), fb: CUT + o.fb, cut: 0 }; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;' + (o.vh || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;' + (o.vb || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;uniform float uNight,uTime;uniform vec3 uSun,uSky,uTop,uHor,uSunC;uniform sampler2D uCover,uGreen,uUrb;uniform vec4 uExt;\n' + NOISE + (o.fh || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 glow=vec3(0.);' + o.fb).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glow;');
  }; m.customProgramCacheKey = () => o.key; return m;
}
// Rasterize actual rail centre lines so gravel follows the yard and sidings.
const ballast = { value:null };
function railMask(roads) {
  const w=4096, h=3072, data=new Uint8Array(w*h);
  for(const r of roads) if(r.k===5) for(let i=1;i<r.m;i++) {
    if(r.br[i] || r.br[i-1]) continue;
    const n=Math.max(1,Math.ceil((r.s[i]-r.s[i-1])/4));
    for(let j=0;j<=n;j++) {
      const t=j/n, lerp=k=>r.c[3*i+k-3]*(1-t)+r.c[3*i+k]*t;
      const x=Math.floor((lerp(0)-T.x0)*w/(T.x1-T.x0)), z=Math.floor((lerp(2)-T.z0)*h/(T.z1-T.z0));
      if(x>=0&&x<w&&z>=0&&z<h) data[z*w+x]=255;
    }
  }
  const map=new THREE.DataTexture(data,w,h,THREE.RedFormat);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true; map.onUpdate=()=>{ map.source.data=null; };
  ballast.value=map;
}
const groundM = patch(new THREE.MeshLambertMaterial(), { key: 'ground', cut: 1, vh: 'attribute float aBank;varying float vBank;', vb: 'vBank=aBank;', fh: 'uniform sampler2D uBallast;varying float vBank;', fb: `
vec2 uv=(vL.xz-uExt.xy)/uExt.zw; // The original land-cover raster stops at the western edge of Lilo.
vec2 cu=vec2((vL.x-uExt.x)/32310.,1.-uv.y); vec3 cv=vL.x>14910.?vec3(0.,.43,0.):vec3(texture2D(uCover,cu).r,texture2D(uGreen,cu).gb); float dist=length(vViewPosition);
float wd=(cv.r-.502)*48.,gr=smoothstep(-2.,2.,(cv.g-.502)*48.),fo=smoothstep(-5.,5.,(cv.b-.502)*96.),aw=fwidth(wd)+.3,wa=smoothstep(-aw,aw,wd);
if(vBank>1.5)wa=1.;else if(vBank>.5)wa=0.; // the Mtkvari has a surface of its own
float n1=vn(vL.xz*.012),n2=vn(vL.xz*.09),ft=max(length(dFdx(vL.xz)),length(dFdy(vL.xz))),nh=mix(vn(vL.xz*1.3),.5,smoothstep(.25,.8,ft)),nf=mix(mix(vn(vL.xz*7.),.5,smoothstep(.04,.14,ft))*.6+mix(vn(vL.xz*19.),.5,smoothstep(.015,.05,ft))*.4,.5,smoothstep(20.,110.,dist)); float sl=clamp(1.-normalize(vNormal*mat3(viewMatrix)).y,0.,1.);
float ub=smoothstep(.03,.2,texture2D(uUrb,uv).r)*(1.-gr*.8)*(1.-fo);
float n5=vn(vL.xz*.0031+7.)*.4+vn(vL.zx*.0127)*.25+vn(vL.xz*.041+3.)*.2+vn(vL.zx*.17)*.15; vec3 dry=mix(vec3(.2,.2,.115),vec3(.115,.15,.06),smoothstep(.3,.7,n5)),grass=mix(vec3(.12,.21,.05),vec3(.2,.28,.09),n2),wood=mix(vec3(.05,.1,.03),vec3(.1,.15,.05),n2);
vec3 pav=mix(vec3(.25,.24,.225),vec3(.33,.31,.285),nh); float yard=smoothstep(.3,.5,vn(vL.xz*.13)*.6+vn(vL.xz*.41+9.)*.4+.14-.2*smoothstep(.3,.6,texture2D(uUrb,uv).r)); pav=mix(pav,mix(vec3(.22,.2,.13),vec3(.125,.185,.06),smoothstep(.12,.42,n2)),yard*.92*mix(.22,1.,smoothstep(1100.,2600.,length(vL.xz-vec2(-1450.,3500.)))));
vec3 c=mix(dry,grass,gr*.85); c=mix(c,pav,ub*.95); c=mix(c,wood,fo); c=mix(c,vec3(.34,.28,.21),smoothstep(.16,.42,sl)*.75*(1.-fo*.6)); c*=(.82+.34*nh)*(.72+.56*nf);
// Patchy dry turf and fine mineral texture, filtered at distance.
float turf=max(gr,fo*.45)*(1.-ub);
float fleck=vn(vL.xz*.79+nh*1.3), clump=vn(vL.xz*.19+fleck*.55);
vec3 blades=mix(vec3(.128,.18,.052),vec3(.262,.293,.098),clump);
c=mix(c,blades*(.62+.7*fleck),turf*.53);
float detail=1.-smoothstep(.08,.42,ft);
float grain=vn(vL.xz*9.+vec2(nh,nf));
c*=1.+detail*(grain-.5)*(.36+.53*turf);
c=mix(c,vec3(.33,.284,.208),detail*smoothstep(.76,.92,grain)*(.52-.32*turf));
float bed=smoothstep(.08,.62,texture2D(uBallast,uv).r);
c=mix(c,vec3(.195,.17,.148)*(.68+.64*nh),bed);
vec2 plaza=vL.xz-vec2(-1776.,3671.);
vec2 local=vec2(dot(plaza,vec2(-.466,-.885)),dot(plaza,vec2(.885,-.466)));
if(abs(local.x)<48. && local.y>0. && local.y<34.) c=vec3(.39,.35,.30)*(.91+.14*nh);
if(wa>0.){vec2 w1=vL.xz*.16+uTime*vec2(.22,.13),w2=vL.xz*.43-uTime*vec2(.17,.31); float e=.35,h0=vn(w1)+vn(w2)*.5; vec3 wn=normalize(vec3((h0-vn(w1+vec2(e,0.))-vn(w2+vec2(e,0.))*.5)*.09,1.,(h0-vn(w1+vec2(0.,e))-vn(w2+vec2(0.,e))*.5)*.09)); wn=normalize(mix(wn,vec3(0.,1.,0.),smoothstep(200.,2500.,dist)*.8));
 vec3 vd=normalize(vViewPosition)*mat3(viewMatrix); float fr=.03+.97*pow(1.-clamp(dot(vd,wn),0.,1.),5.); vec3 rf=reflect(-vd,wn); rf.y=abs(rf.y); vec2 L2=vL.xz; float sea=step(-900.,L2.x)*step(L2.x,6400.)*step(-4600.,L2.y)*step(L2.y,1900.),lk=max(sea,max(step(length(L2-vec2(-7110.,-1540.)),800.),max(step(length(L2-vec2(-5455.,3290.)),330.),step(length(L2-vec2(1427.,-9350.)),650.)))); vec3 w=mix(mix(vec3(.165,.155,.115),vec3(.2,.185,.14),vn(vL.xz*.02)),mix(vec3(.06,.1,.085),vec3(.13,.14,.09),smoothstep(0.,14.,wd)*-.6+.6),lk); w=mix(w,vec3(.035,.15,.165),sea); c=mix(c,w*(1.-fr),wa); glow+=skyAt(rf,uHor,uTop,uSun,uSunC)*fr*wa;}
diffuseColor.rgb=c;` });
const cityM = patch(new THREE.MeshLambertMaterial({ flatShading: true, side: THREE.DoubleSide }), { key: 'city',
  vh: 'attribute vec4 aCol;attribute vec4 aInf;attribute vec2 aCtr;flat varying vec2 vO;varying vec3 vC;varying float vA;flat varying vec4 vI;', vb: 'vO=aCtr*.1;vC=aCol.rgb/255.;vA=aInf.x*.1;vI=vec4(aCol.a,aInf.y*.1,aInf.z,aInf.w);',
  fh: `varying vec3 vC;varying float vA;flat varying vec4 vI;flat varying vec2 vO;
float bx(vec2 p,vec2 a,vec2 b,vec2 w){vec2 q=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return q.x*q.y;}`,
  fb: `
vec3 P=vL*.1,N=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))*mat3(viewMatrix)),vd=normalize(vViewPosition)*mat3(viewMatrix); if(dot(N,vd)<0.)N=-N; float up=abs(N.y),ty=floor(vI.x+.5),sd=vI.z/65535.,dist=length(vViewPosition),gn=vn(P.xz*.35+P.y*.2),fine=1.-smoothstep(25.,160.,dist);
vec3 c=vC*vC; float a=max(vA,0.);
if(up>.2&&(ty==7.||ty==8.)){c*=.8;}
else if(up>.2){ float rf=floor(vI.w+.5),metal=rf==1.||rf==2.||rf==6.||rf==7.||rf==8.?1.:0.; vec2 dn=normalize(N.xz+vec2(1e-4,0.)),ac=vec2(-dn.y,dn.x); float ru=dot(P.xz-vO,ac),rv=dot(P.xz-vO,dn);
  vec3 q=rf<.5?vec3(.27,.135,.092):rf<1.5?vec3(.42,.45,.47):rf<2.5?vec3(.2,.075,.06):rf<3.5?vec3(.27,.275,.28):rf<4.5?vec3(.2,.195,.19):rf<5.5?vec3(.23,.24,.23):rf<6.5?vec3(.26,.07,.06):rf<7.5?(fract(sd*7.)<.4?vec3(.1,.16,.25):vec3(.1,.19,.15)):vec3(.27,.225,.19);
  q*=.78+.44*fract(sd*17.); vec2 sh=vec2(ru/1.1,rv/3.2); float fs=1.-smoothstep(.15,.7,max(fwidth(sh.x),fwidth(sh.y)));
  if(metal>.5){ q*=mix(1.,.84+.3*h21(floor(sh)+sd*9.),fs); q=mix(q,vec3(.2,.1,.055),smoothstep(.56,.86,vn(P.xz*.5+sd*70.)*.6+vn(P.xz*2.3)*.4)*(rf==8.?.9:.5)); float rb=ru*5.,fr2=1.-smoothstep(.25,1.1,fwidth(rb)); q*=1.+.22*sin(rb*6.2832)*fr2; q*=1.-.35*(1.-smoothstep(.0,.05,fract(sh.y)))*fs; vec3 rr=reflect(-vd,N); glow+=skyAt(rr,uHor,uTop,uSun,uSunC*.12)*(rf==1.?.09:.05); }
  else if(rf<.5){ vec2 tl=vec2(ru/.24,rv/.36); float ft=1.-smoothstep(.2,.9,max(fwidth(tl.x),fwidth(tl.y))); q*=mix(1.,(.72+.5*sin(fract(tl.x)*3.1416))*(.75+.35*fract(tl.y))*(.8+.4*h21(floor(tl))),ft); q*=.85+.3*vn(P.xz*.8); }
  else { q*=.84+.32*vn(P.xz*.22+sd*40.); q*=.9+.2*vn(P.xz*.7+sd*11.); q=mix(q,q*.8,smoothstep(.6,.95,vn(P.xz*1.3+sd*11.))); vec2 sm=(P.xz-vO)*mat2(.8,.6,-.6,.8)/vec2(1.,9.); q*=1.-.25*(1.-smoothstep(0.,.05,min(fract(sm.x),1.)))*fs; }
  c=q*(.88+.24*gn); }
else { vec2 t=normalize(vec2(-N.z,N.x)); float fl=ty==1.||ty==2.||ty==7.?3.:3.3,cw=ty==1.?3.2:ty==2.?1.9:ty==5.?2.1:2.7,u=dot(P.xz-vO,t)+sd*7.; vec2 q=vec2(u/cw,a/fl),id=floor(q),f=fract(q),w=fwidth(q)*.7; float fade=1.-smoothstep(.3,1.1,max(w.x,w.y)),rn=h21(id+vec2(sd*91.,sd*17.));
  vec3 vt=vec3(vd.x*t.x+vd.z*t.y,vd.y,max(dot(vd,N),.12)); float top=step(a,vI.y-.7),win=0.,rec=.16; vec2 lo=vec2(.3,.28),hi=vec2(.7,.76); float on=0.,shop=0.;
  c*=.9+.18*gn; c*=1.-.3*smoothstep(.5,.9,vn(vec2(u*1.1,P.y*.13)+sd*50.))*smoothstep(0.,1.,a/max(vI.y,1.)); c*=mix(1.,.9+.2*vn(vec2(u,P.y)*9.),fine);
  if(ty==0.){on=step(.25,h21(id*3.1+sd)); if(fract(sd*29.)<.38){vec2 bk=vec2(u/.42,a/.2);float ro=floor(bk.y);bk.x+=.5*mod(ro,2.);vec2 bf=fract(bk);float fb=1.-smoothstep(.1,.6,max(fwidth(bk.x),fwidth(bk.y)));c=mix(vec3(.36,.33,.29),vec3(.32,.15,.1),step(.5,fract(sd*53.)))*(.85+.3*gn);c*=mix(1.,.82+.3*h21(floor(bk)),fb);c*=1.-.3*fb*max(step(.93,bf.x),step(.86,bf.y));}}
  else if(ty==5.){lo=vec2(.3,.2);hi=vec2(.7,.84);on=1.;rec=.22; float fr=bx(f,vec2(.22,.13),vec2(.78,.91),w); c=mix(c,c*1.3,fr*.7*fade); c=mix(c,c*1.22,(smoothstep(.93,.95,f.y)*step(.5,id.y))*fade);}
  else if(ty==1.){float lg=step(.6,h21(vec2(id.x,sd*50.))); lo=mix(vec2(.2,.3),vec2(.1,.36),lg);hi=mix(vec2(.8,.82),vec2(.92,.95),lg);on=1.; c=mix(c,c*mix(.72,1.15,rn),lg*fade); c*=1.-.3*fade*(1.-bx(f,vec2(.02,.02),vec2(.98,.98),w));}
  else if(ty==2.){float gl=step(.4,fract(sd*13.)); lo=mix(vec2(.14,.24),vec2(.04,.1),gl);hi=mix(vec2(.86,.92),vec2(.96,.97),gl);on=1.;rec=.08;}
  else if(ty==3.){c*=.93+.09*step(.5,fract(u*1.4))*fade; lo=vec2(.05,.55);hi=vec2(.95,.75);on=step(1.,id.y);}
  else if(ty==6.){f=vec2(fract(u/4.),fract(a/8.));lo=vec2(.43,.35);hi=vec2(.57,.75);on=1.;fade=1.;}
  else if(ty==7.){ float side=step(.5,abs(dot(N.xz,vec2(1.,0.)))*0.); float rail=smoothstep(.36-w.y,.36,f.y); float enc=step(.52,h21(vec2(id.y,sd*77.)+floor(vO*.13))); vec3 rl=mix(c*.95,mix(vec3(.3,.34,.36),vec3(.42,.3,.2),h21(vec2(id.y*3.,sd*31.))),step(.45,h21(vec2(id.y,sd*13.)+vO*.01))); c=mix(rl,c*.6,smoothstep(.95,.97,f.y)); lo=vec2(-1.,.38);hi=vec2(2.,.94);on=1.;rec=enc>.5?.05:1.; q.x=u/.95;f.x=fract(q.x); if(enc>.5){lo.x=.06;hi.x=.94;} }
  else if(ty==8.){ float px=fract(u/1.45),rl=f.y; float post=step(px,.075)+step(.925,px),frz=smoothstep(.86,.87,rl+.05*abs(sin(u*4.332))),bal=step(rl,.33)*step(.42,fract(u*6.2)),hr=step(abs(rl-.33),.018)+step(rl,.045); on=0.; if(post+frz+bal+hr<.5){ if(dist<700.)discard; c*=.35;} c*=.8+.35*vn(vec2(u*14.,a*1.4)); }
  else {on=0.;}
  if((ty<3.||ty==5.)&&ty!=0.&&id.y<1.&&vI.y>10.&&fract(sd*19.)<(ty==5.?.45:.7)){ vec2 g=vec2(u/4.2,a/fl);vec2 gf=fract(g);shop=1.; lo=vec2(.05,.05);hi=vec2(.95,.72);f=gf;w=fwidth(g)*.7;id=floor(g)+40.;on=1.;rec=.3;rn=h21(id+sd*31.);vec3 sg=.12+.5*vec3(h21(id+1.),h21(id+2.),h21(id+3.));c=mix(c,sg,smoothstep(.76,.77,gf.y)*smoothstep(.97,.96,gf.y)*step(.3,rn)*fade); }
  win=bx(f,lo,hi,w)*on*(ty==7.?1.:top);
  vec2 cs=shop>.5?vec2(4.2,fl):ty==6.?vec2(4.,8.):ty==7.?vec2(.95,3.):vec2(cw,fl),off=vt.xy/vt.z*rec/cs,g2=f-off*step(dist,320.); vec2 mg=(hi-lo)*.5,ce=(hi+lo)*.5; float inw=bx(g2,lo,hi,vec2(.004)+w*.5);
  vec3 rf=reflect(-vd,N); rf.y+=(rn-.5)*.05; float fre=.05+.95*pow(1.-clamp(dot(vd,N),0.,1.),5.); vec3 refl=mix(skyAt(normalize(rf),uHor,uTop,uSun,uSunC*.5),vec3(.12,.12,.11)*(.4+dot(uHor,vec3(.3))),smoothstep(.05,-.12,rf.y+.03));
  vec3 inside=mix(vec3(.02,.025,.03),vec3(.34,.32,.28)*(.35+.4*rn),step(.55,rn)*step(g2.y,mix(lo.y,hi.y,1.))*step(fract(rn*7.),.75)*(shop>.5?0.:.7)); if(shop>.5)inside=vec3(.09,.08,.07)*(.6+.8*vn(g2*vec2(9.,5.)+id));
  // Project the view ray into a shallow room behind each window.
  if(dist<180. && inw>.0 && ty<6. && win>0.){
    vec2 pane=(g2-ce)/mg, ray=vt.xy/max(vt.z,.12)/max(mg*cs,vec2(.1));
    vec2 hit=(1.+sign(ray)*pane)/max(abs(ray),vec2(.001));
    float depth=min(3.6,min(hit.x,hit.y));
    vec2 back=pane-ray*depth;
    vec3 room=depth>=3.6?vec3(.21,.165,.115):hit.x<hit.y?vec3(.14,.116,.095):back.y<0.?vec3(.065,.044,.03):vec3(.27,.25,.22);
    if(depth>=3.6 && abs(back.x)<.42 && abs(back.y-.15)<.34)room*=.43;
    if(depth>=3.6 && back.y<-.48)room*=.56;
    inside=mix(inside,room*(.45+rn),1.-smoothstep(95.,180.,dist));
  }
  vec2 fd=abs(g2-ce)/mg; float mull=ty==2.||ty==3.?0.:step(abs(g2.x-ce.x)*cs.x,.035)+(ty==5.?step(abs(g2.y-mix(lo.y,hi.y,.72))*cs.y,.03):0.),fr3=max(step(1.-.07/max(mg.x*cs.x,.1),fd.x),step(1.-.07/max(mg.y*cs.y,.1),fd.y)); fr3=clamp(max(fr3,mull),0.,1.)*(1.-smoothstep(60.,220.,dist)); vec3 frc=ty==5.?mix(vec3(.3,.18,.11),vec3(.62),step(.6,fract(sd*41.))):fract(sd*23.+rn*.3)<.7?vec3(.62,.63,.62):vec3(.2,.12,.08); if(ty==6.||(ty==7.&&rec>.5))fr3=0.;
  float gl2=ty==2.?.42+.5*fre:fre; if(ty==7.&&rec>.5){gl2=0.;inside=c*.62*(.6+.5*g2.y);} vec3 g=mix(inside*(1.-gl2),frc,fr3); g=mix(c*.62,g,inw);
  float av=ty==2.?.62:ty==1.?.36:ty==7.?.4:ty==3.||ty==4.||ty>7.?.0:.19; if(ty==0.)av=.14; float wn=mix(av*top,win,fade); c=mix(c,g,wn); glow+=refl*gl2*(1.-fr3)*inw*wn*(ty==7.&&rec>.5?0.:1.);
  if(ty<3.&&fine>0.){ float sill=bx(f,vec2(lo.x-.03,lo.y-.045),vec2(hi.x+.03,lo.y-.005),w)*on*(1.-shop)*top; c=mix(c,vC*vC*1.25,sill*.8*fine); float acu=step(.72,h21(id*5.3+sd))*(1.-shop)*step(1.,id.y); vec2 ap=vec2(f.x-hi.x-.02,f.y-.1)*cs; float un=bx(ap,vec2(0.),vec2(.72,.5),w*cs)*acu*(ty==5.?.3:1.)*top; float fan=smoothstep(.2,.18,length(ap-vec2(.28,.25))); c=mix(c,mix(vec3(.6,.6,.58),vec3(.12),fan*.7),un*fine); }
  float lit=step(ty==3.?.93:.56,h21(id*1.7+sd*37.)); vec3 lc=mix(vec3(1.,.62,.28),vec3(1.,.86,.62),rn); glow+=lc*mix(av*.42*top,win*lit*(shop>.5?1.4:1.)*(1.-fr3*.8),fade)*uNight*.95;
  c*=mix(.7,1.,smoothstep(0.,1.4,a)); if(ty!=7.&&ty!=8.)c*=mix(.72,1.,smoothstep(0.,.55,max(vI.y-a,0.))); }
diffuseColor.rgb=c;` });
// Roads are drawn over one another in layers: kerb, painted edge, lane marks, asphalt. The asphalt of
// one street therefore wipes out the kerbs and paint of another wherever they meet, and only the outline
// of the joined surface keeps a kerb. `h` is the layer's height above the ground, `lie` the real one.
const roadM = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { key: 'road', cut: 1,
  vh: 'attribute vec4 aR;attribute float aL,aK;varying vec4 vR;flat varying float vK;varying float vD,vW;', vb: 'vR=vec4(aR.x/1024.,aK,aL,aR.y/256.);vK=aK;vW=aR.w/256.;vD=aR.z/1024.;', fh: 'varying vec4 vR;flat varying float vK;varying float vD,vW;',
  fb: `
float k=floor(vK+.5);bool setts=k==16.,cap=k==17.,lanecap=k==18.;if(setts)k=1.;
float W=abs(vW),m=abs(vR.x)*W*.5,x=vR.x*W*.5,d=length(vViewPosition),pw=fwidth(vR.x)*W*.5+.004,h=0.,lie=0.;
float fw=max(length(dFdx(vL.xz)),length(dFdy(vL.xz))),n=.9+.2*mix(vn(vL.xz*2.),.5,smoothstep(.15,.5,fw)),near=1.-smoothstep(250.,900.,d),fr=(1.-smoothstep(20.,120.,d))*(1.-smoothstep(.12,.4,fw)),fine=1.-smoothstep(.012,.06,fw);
float broad=vn(vL.xz*.045)*.65+vn(vL.xz*.16+9.)*.35,grit=vn(vL.xz*31.),chip=h21(floor(vL.xz*42.));
vec3 tar=vec3(.112,.112,.114)*(.91+.18*broad);
tar*=1.+((grit-.5)*.3+step(.9,chip)*.3-step(chip,.1)*.16)*fine;
vec3 far=k<.5?vec3(.245,.235,.22):vec3(.23,.222,.21),c=tar,lamp=vec3(1.,.62,.3)*uNight; // lamplight brings out paint and kerbs
float tone=mix(.115,.235,smoothstep(500.,2600.,d));
if(k==19.){lie=.44;h=.36;n=1.;float o=smoothstep(0.,pw+.002,m),fd=1.-smoothstep(500.,2600.,d);vec3 pv=mix(vec3(.4,.392,.372),vec3(.29,.278,.256),smoothstep(.17,.17+pw,m));c=mix(far,mix(c,pv,o*near),fd);if(m>.01)h=.315;glow+=lamp*.05*min(c/tone,3.);}
else if(k<2.5||cap){
 float kb=W<5.?.35:W<8.?.5:.6,ks=W*.5-kb,out_=smoothstep(ks-pw*.5,ks+pw*.5,m); n=1.;
 if(!cap){
  if(setts){vec2 g=vec2(vR.z/.2+.5*mod(floor(x/.17),2.),x/.17),q=abs(fract(g)-.5);vec3 st=mix(vec3(.21,.195,.175),vec3(.33,.305,.27),h21(floor(g)+3.));st*=1.-.55*smoothstep(.36,.47,max(q.x,q.y));c=mix(st,vec3(.245,.228,.203),smoothstep(.03,.12,fw))*(.9+.2*vn(vL.xz*.5));}
  float lanes=max(1.,floor((W-1.4)/3.2+.35)),lw=(W-2.*kb)/lanes,g=(x+ks)/lw,id=floor(g+.5),q=abs(g-id)*lw,two=vW<0.?0.:1.-step(.6,abs(id-lanes*.5));
  if(!setts){
   float track=1.-smoothstep(.12,.5,abs(abs(fract(g)-.5)*lw-.8)),lane=floor(g);
   c*=1.-.055*track*near;
   // Repairs: a strip of newer asphalt along one lane, sealed around its edge.
   float cell=floor(vR.z/11.),pick=h21(vec2(cell,lane+7.)+floor(W*3.)),a0=.8+3.*h21(vec2(cell,pick*40.)),a1=a0+2.+4.*fract(pick*73.),al=fract(vR.z/11.)*11.,ac=(fract(g)-.5)*lw,aw=min(lw*.5-.15,.7+fract(pick*31.));
   if(pick>.955){float e=min(min(al-a0,a1-al),aw-abs(ac));c*=mix(1.,.925,smoothstep(0.,pw,e)*near);c*=1.-.25*(1.-smoothstep(.02,.03+pw,abs(e)))*fr;}
  }
  float ln=0.;
  if(W>4.9&&lanes>1.5&&!setts&&id>.5&&id<lanes-.5){
   float t=fract(vR.z/9.)*9.,tw=fwidth(vR.z)+.02,dash=smoothstep(0.,tw,t)*(1.-smoothstep(3.6,3.6+tw,t)),solid=two*step(k,1.5);
   ln=(1.-smoothstep(.065,.065+pw,q))*mix(dash,1.,solid);
   if(length(vec2(dFdx(W),dFdy(W)))>.12*length(vec2(dFdx(vR.z),dFdy(vR.z))))ln=0.; // no lines where the road widens
  }
  float edge=setts||W<8.?0.:1.-smoothstep(.055,.055+pw,abs(m-ks+.3));
  float worn=1.-.3*fr*smoothstep(.5,.85,grit)-.12*vn(vL.xz*1.3);
  c=mix(c,vec3(.74,.73,.69),max(ln,edge)*near*worn);
  c*=1.-.12*(1.-smoothstep(.05,.3+pw,abs(m-ks)))*near;
  lie=.44; h=.44-.01*k;
  if(vR.w<.5)h=.38; else if(ln>.02)h=k<1.5?.425:.4; else if(edge>.02||m>ks-.42&&!setts)h=.355; else h-=.0015*min(1.,m/(ks+.01));
 } else { lie=.415; h=.345; }
 if(m>ks-pw*.5){ // kerbstone, then a strip of pavement
  vec2 sb=vec2((cap?atan(vL.x,vL.z)*W*.5:vR.z)/.6,(W*.5-m)/.3); float js=max(step(.95,fract(sb.x)),step(.94,fract(sb.y)));
  vec3 pv=vec3(.3,.288,.265)*(.92+.16*h21(floor(sb)))*(1.-.25*js*fr);
  pv=mix(pv,vec3(.4,.392,.372)*(1.-.35*step(.97,fract(vR.z))*fr),1.-smoothstep(.17,.17+pw,m-ks));
  c=mix(c,pv,out_*near); h=.31-.02*clamp((m-ks)/kb,0.,1.); }
 c=mix(c,far,smoothstep(500.,2600.,d)); c*=1.-vD*.93;
 glow+=lamp*(k<.5?.11:k<1.5?.085:.05)*(cap?.65:.68+.32*cos(vR.z*.2094))*(1.-vD*.5)*min(c/tone,3.); }
else if(k<3.5||lanecap){c=vec3(.215,.207,.193)*(.94+.12*broad)*(1.+(grit-.5)*.3*fine);n=1.;if(vR.w<12.&&!lanecap){lie=.27;h=.37;}}
else if(k<4.5)c=vec3(.42,.38,.31); else if(k<5.5){float e=abs(vR.x),ew=fwidth(vR.x)+.001;c=vec3(.2,.17,.145); float r=1.-smoothstep(.05,.05+ew,abs(e-.48)); c=mix(c*(.8+.4*step(.45,fract(vR.z*1.5))),vec3(.5),r);} else if(k<6.5){c=vec3(.42,.41,.38);if(cameraPosition.y>vG.y&&abs(normalize(cross(dFdx(vG),dFdy(vG))).y)>.8)discard;}
else if(k<7.5){n=1.;c=mix(c,far,smoothstep(500.,2600.,d));glow+=lamp*.07*min(c/tone,3.);} else if(k<8.5){float blade=vn(vL.xz*9.)*.6+vn(vL.xz*23.)*.4;c=mix(vec3(.105,.165,.05),vec3(.19,.255,.085),vn(vL.xz*.35)*.45+.25+.3*mix(.5,blade,1.-smoothstep(.04,.16,fw)));} else if(k<9.5)c=vec3(.44,.42,.385)*(.94+.1*step(.5,fract((vL.x+vL.z)*.35)));
else if(k<10.5){float st=fract(vR.x+.25),aw=fwidth(vR.x)+.01;float m=smoothstep(.0,aw,st)*(1.-smoothstep(.5,.5+aw,st));if(m<.35)discard;c=vec3(.66)*(.75+.35*vn(vL.xz*3.));glow+=lamp*.16;} else if(k<11.5)c=mix(vec3(.13,.27,.07),vec3(.17,.32,.09),step(.5,fract(vL.x*.12))); else c=k<12.5?vec3(.1,.22,.13):k<13.5?vec3(.14,.2,.3):k<14.5?vec3(.3,.13,.09):mix(vec3(.36,.31,.24),vec3(.5,.45,.36),vn(vL.xz*.35))*(.85+.3*vn(vL.xz*2.7));
{float up=cameraPosition.y-vG.y,s=up>.3?clamp((h-lie)/up,-.4,.4):0.,z=gl_FragCoord.z;
gl_FragDepth=1.-(1.-z)/(1.-s)-(k==6.?0.:2.*max(abs(dFdx(z)),abs(dFdy(z))))-2.4e-7;}
diffuseColor.rgb=c*n;` });
const lmM = patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { key: 'lm',
  vh: 'attribute vec2 aW;attribute float aK;varying vec3 vM;flat varying float vK;', vb: 'vM=vec3(aK,aW);vK=aK;', fh: 'varying vec3 vM;flat varying float vK;',
  fb: `
vec3 c=diffuseColor.rgb;vec2 q=vM.yz;float px=max(fwidth(q.x),fwidth(q.y)),K=floor(vK+.5),lit=1.-.86*step(15.,K),gn=vn(vL.xz*.4+vL.y*.3);
if(K>15.)K-=20.;
if(K==1.||K==4.){vec2 b=vec2(1.15,.55);float r=floor(q.y/b.y);vec2 g=vec2(q.x/b.x+.5*mod(r,2.),q.y/b.y),f=fract(g);float fd=1.-smoothstep(.1,.45,px),j=max(1.-smoothstep(.0,.03+px,min(f.x,1.-f.x)*b.x),1.-smoothstep(.0,.03+px,min(f.y,1.-f.y)*b.y));c*=mix(1.,.86+.26*h21(floor(g)+7.),fd);c*=1.-.28*j*fd;
 if(K==4.){float st=smoothstep(.5-px*.6,.5+px*.6,abs(fract(q.y/1.5)*2.-1.));c*=mix(vec3(.46,.36,.3),vec3(1.12),mix(.5,st,1.-smoothstep(.4,1.2,px)));}}
else if(K==2.){float fd=1.-smoothstep(.1,.5,px);c*=1.-.22*fd*(1.-smoothstep(.03,.07+px,abs(fract(q.x/.9)-.5)*.9));}
else if(K==3.){vec2 b=vec2(.52,.17);float r=floor(q.y/b.y);vec2 g=vec2(q.x/b.x+.5*mod(r,2.),q.y/b.y),f=fract(g);float fd=1.-smoothstep(.03,.16,px);c*=mix(1.,.8+.4*h21(floor(g)),fd);c=mix(c,c*1.35+.03,fd*.5*max(step(.9,f.x),step(.84,f.y)));c*=.88+.24*vn(q*.8);}
else if(K==5.){vec2 g=q/vec2(1.6,3.5),f=fract(g);float fd=1.-smoothstep(.2,1.,px),m=max(step(.94,f.x),step(.9,f.y)),rn=h21(floor(g));vec3 vd=normalize(vViewPosition)*mat3(viewMatrix);float fr=pow(1.-abs(vd.y)*.4,2.);c=mix(c*.42,uSky,.28+.34*fr+.12*(rn-.5)*fd);c=mix(c,c*.55,m*fd);glow+=vec3(1.,.85,.6)*step(.55,rn)*(1.-m)*uNight*.5;}
else if(K==6.){vec2 g=q/.62,f=fract(g)-.5;float a=max(abs(f.x)+abs(f.y),max(abs(f.x),abs(f.y))*1.45),fd=1.-smoothstep(.12,.5,px);vec3 t=mix(vec3(.1,.55,.55),vec3(.85,.62,.2),step(a,.24));t=mix(t,vec3(.8,.84,.85),step(.24,a)*step(a,.31));t=mix(t,c*.55,step(.46,a));c=mix(c*.8,t,fd);}
else if(K==7.){c*=.86+.22*step(.5,fract(q.y/9.));c*=.9+.2*vn(vL.xz*3.);}
else if(K==8.){float fd=1.-smoothstep(.08,.4,px);float s=fract(q.y/.45);c=mix(c*.3,uSky*.5,.25);c=mix(c,vec3(.3,.42,.35),mix(.4,step(.55,s),fd)*.75);c*=1.-.35*step(.93,fract(q.x/3.))*fd;glow+=vec3(1.,.85,.6)*uNight*.3;}
if(K==9.)glow+=c*uNight*3.2;
if(K<4.5||K>6.5)c*=.93+.14*gn;
if(K==1.||K==3.||K==4.)c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.86)*1.14;diffuseColor.rgb=c;glow+=c*(vec3(1.,.8,.55)*uNight*.42*lit+vec3(.09,.1,.115)*(1.-uNight));` });
const glassM = new THREE.MeshPhongMaterial({ color: 0x9cc8d2, transparent: true, opacity: .5, side: THREE.DoubleSide, shininess: 120, depthWrite: false, flatShading: true });
const GAPS = 'if(h<mix(.12,.5,nr)*(1.-smoothstep(.1,.75,e))+.17*nr)discard;'; // holes between leaves
const treeM = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'tree', vh: 'varying vec3 vT;varying float isLeaf;', vb: 'isLeaf=step(color.r,color.g);vT=mat3(instanceMatrix)*position+mod(instanceMatrix[3].xyz,37.);', fh: 'varying vec3 vT;varying float isLeaf;', fb: `
float d=length(vViewPosition),leaf=isLeaf,nr=1.-smoothstep(60.,420.,d); if(leaf<.5){
  diffuseColor.rgb*=.68+.58*vn(vec2(vT.x+vT.z,vT.y*.11)*16.);
} else { vec3 p=vT*2.6; float l1=vn(p.xz+p.y*.8),l2=vn(p.xy*2.3+p.z*1.9),l3=vn(p.zy*5.1+p.x*4.); float e=abs(dot(normalize(vNormal),normalize(vViewPosition))),h=l1*.4+l2*.35+l3*.25; ${GAPS} diffuseColor.rgb*=mix(1.,.45+1.15*h,.35+.65*nr); diffuseColor.rgb*=.62+.5*smoothstep(1.7,8.,vL.y); float speck=vn(p.xz*3.4+p.y*1.7);
  diffuseColor.rgb*=mix(vec3(.74,.86,.78),vec3(1.23,1.15,.88),speck);
  float bk=pow(max(dot(normalize(-vViewPosition*mat3(1.))*mat3(viewMatrix),uSun),0.),3.); glow+=diffuseColor.rgb*uSunC*bk*.5; }` });
const carM = patch(new THREE.MeshLambertMaterial(), { key:'car',
  vh:'attribute float part;flat varying float vPart;', vb:'vPart=part;', fh:'flat varying float vPart;', fb:`
  vec3 eye=normalize(vViewPosition), carNormal=normalize(vNormal);
  float edge=pow(1.-clamp(dot(eye,carNormal),0.,1.),3.);
  vec3 ray=reflect(-eye,carNormal)*mat3(viewMatrix);
  vec3 env=mix(vec3(.045,.047,.05),uSky,smoothstep(-.18,.4,ray.y));
  if(vPart==7.) {
    float shade=length(vL.xz/vec2(1.13,2.34));
    if(shade>.68 && h21(floor(gl_FragCoord.xy))<smoothstep(.68,1.,shade))discard;
    diffuseColor.rgb=vec3(.019);
  } else if(vPart==1.){
    diffuseColor.rgb=vec3(.018,.033,.052);
    glow+=env*(.13+.48*edge);
    if(abs(vL.x)>.67 && abs(vL.z+.32)<.055)glow*=.12;
  } else if(vPart==2.)diffuseColor.rgb=vec3(.018);
  else if(vPart==3.)diffuseColor.rgb=vec3(.58,.61,.64);
  else if(vPart==4.||vPart==5.){
    diffuseColor.rgb=vPart==4.?vec3(.86,.91,.94):vec3(.61,.012,.006);
    glow+=diffuseColor.rgb*(.24+uNight*2.6);
  } else if(vPart==6.)diffuseColor.rgb=vec3(.034,.037,.04);
  else glow+=env*(.05+.2*edge)+uSunC*pow(max(dot(ray,uSun),0.),48.)*.48;` });
const PAINT = [0xe9e9e6, 0xdcdcda, 0x16171a, 0x2a2c30, 0x82878c, 0x9aa0a5, 0xb9bdc0, 0x7e1a1e, 0x22385c, 0x4c5a4e, 0xc9c3b4];

const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: U.sunDir, night: U.night },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*3000.,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun;uniform float night;${NOISE}void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(hor,top,pow(h,.5));float s=max(dot(n,sun),0.);c+=vec3(1.,.72,.42)*(pow(s,900.)*4.+pow(s,14.)*.22)*smoothstep(-.1,.05,sun.y);float q=vn(n.xz/(h+.12)*2.2)*.6+vn(n.xz/(h+.12)*5.)*.4;c=mix(c,c+.16,smoothstep(.5,.85,q)*smoothstep(.03,.3,h)*(1.-night));vec2 g=n.xz/(h+.3)*140.;c+=step(.9965,h21(floor(g)))*night*.7*smoothstep(.05,.3,h);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skyM); sky.frustumCulled = false; sky.renderOrder = -9; scene.add(sky);

// ---------- light ----------
const mixc = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let hour = 16.6, shadowDirty = true;
function setTime(h) {
  hour = h; const a = (h - 13) / 12 * Math.PI, lat = .728, dec = .28, sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(a), sx = -Math.cos(dec) * Math.sin(a), sz = Math.cos(dec) * Math.cos(a) * Math.sin(lat) - Math.sin(dec) * Math.cos(lat);
  U.sunDir.value.set(sx, sy, sz).normalize(); const day = ss(-.09, .22, sy), low = 1 - ss(.05, .5, sy); U.night.value = 1 - ss(-.1, .1, sy);
  skyM.uniforms.top.value = mixc(0x050a18, 0x2f6cae, day); skyM.uniforms.hor.value = mixc(0x141a2c, 0xb5cede, day).lerp(new THREE.Color(0xe09a62), low * day * .75 + (1 - day) * ss(-.25, -.02, sy) * .45);
  U.top.value.copy(skyM.uniforms.top.value); U.hor.value.copy(skyM.uniforms.hor.value); U.sky.value.copy(skyM.uniforms.hor.value).lerp(skyM.uniforms.top.value, .35); scene.fog.color.copy(skyM.uniforms.hor.value);
  sunL.color = mixc(0xffb273, 0xfff3df, ss(.02, .45, sy)); sunL.intensity = 4.1 * ss(-.02, .14, sy) + .22 * U.night.value; if (sy < -.02) sunL.color.set(0x8fa8dd);
  hemi.color = mixc(0x4a5c90, 0xc3daf2, day); hemi.groundColor = mixc(0x1a1720, 0x9a8a70, day); hemi.intensity = .85 + .75 * day; R.toneMappingExposure = 1.02 + .3 * U.night.value; U.sunC.value.copy(sunL.color).multiplyScalar(ss(-.02, .1, sy)); shadowDirty = true;
  const m = Math.round(h * 60) % 1440; $('clock').value = String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

// ---------- camera ----------
const ctl = new MapControls(cam, $('view')); ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.maxPolarAngle = 1.5; ctl.minDistance = 25; ctl.maxDistance = 24000; ctl.zoomToCursor = true; ctl.screenSpacePanning = false;
let T, meta, walk = null, fly = null; const chunks = [], grid = new Map(), parked = [], keys = new Set();
const landing = [[-900, 4080, 0], 900, .95, 1.08];
function look(x, z, d, polar = 1.05, az = ctl.getAzimuthalAngle(), y = 0, ms = 2200, minHeight = 12) {
  if (walk) setWalk(false);
  // Permit close entrance views without changing the normal city zoom range.
  ctl.minDistance=Math.min(d,25);
  const t = new V3(x, T.at(x, z) + y, z), p = t.clone().add(new V3().setFromSphericalCoords(d, polar, az)); p.y = Math.max(p.y, T.at(p.x, p.z) + minHeight);
  if (!ms || matchMedia('(prefers-reduced-motion:reduce)').matches) { ctl.target.copy(t); cam.position.copy(p); ctl.update(); shadowDirty = true; return; }
  const far = t.distanceTo(ctl.target); fly = { a: cam.position.clone(), b: p, c: ctl.target.clone(), d: t, t0: performance.now(), ms: ms + Math.min(1800, far * .25), up: Math.min(far * .28, 2200) };
}
function setWalk(on) {
  $('fly').ariaPressed = !on; $('walk').ariaPressed = on; ctl.enabled = !on; fly = null; $('pad').style.display = on && matchMedia('(pointer:coarse)').matches ? 'block' : 'none';
  if (on) { const d = cam.getWorldDirection(new V3()); let { x, z } = ctl.target; [x, z] = nearestStreet(x, z); walk = { x, z, y: T.at(x, z), yaw: Math.atan2(-d.x, -d.z), pitch: 0, fwd: 0 }; cam.fov = 66; hint(matchMedia('(pointer:coarse)').matches ? 'Drag to look around. Hold Go to walk.' : 'Drag to look, W A S D or arrows to walk, Shift to run, Esc to fly'); }
  else { if (walk) { ctl.target.set(walk.x, walk.y, walk.z); cam.position.set(walk.x + Math.sin(walk.yaw) * 260, walk.y + 200, walk.z + Math.cos(walk.yaw) * 260); } walk = null; cam.fov = 48; ctl.update(); }
  cam.updateProjectionMatrix(); shadowDirty = true;
}
let hintT; const hint = m => { $('hint').textContent = m; $('hint').hidden = false; clearTimeout(hintT); hintT = setTimeout(() => $('hint').hidden = true, 7000); };
let roads = [], names = { names: [], search: [], addr: { s: [], a: [] } };
function nearestStreet(x, z) { let best = 1e9, r = [x, z]; for (const q of roads) if (q.k < 5) for (let i = 0; i < q.m; i++) { const d = (q.c[i * 3] - x) ** 2 + (q.c[i * 3 + 2] - z) ** 2; if (d < best && !blocked(q.c[i * 3], q.c[i * 3 + 2])) { best = d; r = [q.c[i * 3], q.c[i * 3 + 2]]; } } return r; }
const cellOf = (x, z) => grid.get(Math.floor((x - meta.x0) / meta.chunk) + ',' + Math.floor((z - meta.z0) / meta.chunk));
// The buildings of a block sorted into 40 m squares, so a point is checked against a few of them.
const none = [];
function around(c, X, Z) {
  if (!c.bins) { c.bins = new Map(); for (const b of c.b) for (let i = Math.floor(b.box[0] / 400); i <= Math.floor(b.box[2] / 400); i++) for (let j = Math.floor(b.box[1] / 400); j <= Math.floor(b.box[3] / 400); j++) { const k = i * 1000 + j, l = c.bins.get(k); if (l) l.push(b); else c.bins.set(k, [b]); } }
  return c.bins.get(Math.floor(X / 400) * 1000 + Math.floor(Z / 400)) || none;
}
function buildingAt(x, z) { for (const [a, b] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) { const c = cellOf(x + a, z + b); if (!c) continue; const X = (x - c.ox) * 10, Z = (z - c.oz) * 10; for (const b of around(c, X, Z)) if (X > b.box[0] && X < b.box[2] && Z > b.box[1] && Z < b.box[3] && inside(b.rings[0], X, Z) && !b.rings.slice(1).some(r => inside(r, X, Z))) return b; } return null; }
const covers = new Map(); for (const h of HIDE) for (let i = Math.floor((h[0] - h[2]) / 50); i <= Math.floor((h[0] + h[2]) / 50); i++) for (let j = Math.floor((h[1] - h[2]) / 50); j <= Math.floor((h[1] + h[2]) / 50); j++) { const k = i * 10000 + j; if (!covers.has(k)) covers.set(k, []); covers.get(k).push(h); }
const hidden = b => (covers.get(Math.floor(b.cx / 50) * 10000 + Math.floor(b.cz / 50)) || none).some(h => (b.cx - h[0]) ** 2 + (b.cz - h[1]) ** 2 < h[2] ** 2), blocked = (x, z) => { // The generated shell is hidden, but the Dighomi monument base remains solid.
  if (Math.abs(x+4272.05)<1.95 && Math.abs(z+3506.2)<3.25 || tigerWall(x,z)) return true;
  if(inCutting(x,z) || roomWall(x,z) || metroWall(x,z) || fuelWall(x,z) || T.wet(x,z) && !(deck(x,z,-1e8)>-1e7)) return true; const b = buildingAt(x, z); if (!b || b.mh >= 2.5 || hidden(b)) return false; if (!b.open) return true; const c = cellOf(b.cx, b.cz); return !inPassage(b, (x - c.ox) * 10, (z - c.oz) * 10); };

// ---------- names ----------
const pool = [...Array(small ? 22 : 42)].map(() => { const s = document.createElement('span'); s.hidden = true; $('labels').append(s); return s; }); let labelsOn = true, hoods = [], streets = [];
const pv = new V3();
function labels() {
  let n = 0; const boxes = [], W = innerWidth, H = innerHeight, cp = cam.position, put = (txt, x, y, z, cls) => {
    if (n >= pool.length) return; pv.set(x, y, z).project(cam); if (pv.z > 1 || Math.abs(pv.x) > 1 || Math.abs(pv.y) > 1) return; const w = txt.length * 7.6 + 10, X = (pv.x + 1) / 2 * W - w / 2, Y = (1 - pv.y) / 2 * H - 10;
    if (boxes.some(b => X < b[0] + b[2] && X + w > b[0] && Y < b[1] + 22 && Y + 22 > b[1])) return; boxes.push([X, Y, w]); const s = pool[n++]; if (s.textContent !== txt) s.textContent = txt; s.className = cls; s.style.transform = `translate(${X | 0}px,${Y | 0}px)`; s.hidden = false; };
  if (labelsOn && T && !(walk && Number.isFinite(visitorFloor(T,walk.x,walk.z)))) {
    const alt = cp.y - T.at(cp.x, cp.z);
    for (const p of PLACES) { const d = Math.hypot(p[2] - cp.x, p[3] - cp.z); if (d < (walk ? 450 : p[8] || 9000) && d > (walk ? 25 : 60)) put(p[0], p[2], T.at(p[2], p[3]) + p[6] + 6, p[3], 'big'); }
    if (alt > 500) for (const h of hoods) { if (Math.hypot(h[2] - cp.x, h[3] - cp.z) < alt * 5) put(h[0], h[2], T.at(h[2], h[3]) + 40, h[3], ''); }
    if (alt < 1100) { const f = walk || ctl.target, rad = walk ? 260 : Math.min(900, alt * 1.6 + 120); const c = []; for (const s of streets) { const d = (s[1] - f.x) ** 2 + (s[3] - f.z) ** 2; if (d < rad * rad) c.push([d, s]); } c.sort((a, b) => a[0] - b[0]); const seen = new Set(); for (const [, s] of c) if (!seen.has(s[0])) { seen.add(s[0]); put(s[0], s[1], s[2] + (walk ? 3.2 : 5), s[3], 'st'); if (seen.size > 30) break; } }
  }
  for (; n < pool.length; n++) pool[n].hidden = true;
}

// ---------- search ----------
// The ranking is in search.js, the list and its keyboard in searchbox.js.
let finder = null; const ready = () => finder ??= names.search.length ? createSearch(names, roads) : null;
const lit = streetLine(scene), search = v => box.search(v);
const box = searchBox({ input: $('q'), list: $('res'), status: $('found'), engine: ready, choose, clear: () => lit.clear(), here: () => walk ? [walk.x, walk.z] : [ctl.target.x, ctl.target.z] });
function choose(it) {
  mark.visible = pinM.visible = false; if (it.place) return goPlace(it.place);
  const note = [it.ka, [{ street: 'Street', address: 'Address', area: 'Neighbourhood' }[it.kind] || it.detail, it.kind !== 'area' && it.area].filter(Boolean).join(' · ')];
  if (it.kind === 'area') { look(it.x, it.z, 1100); return card(it.title, note); }
  if (it.kind !== 'street') { look(it.x, it.z, it.kind === 'address' ? 190 : 220); card(it.title, note); pin(it.x, it.z); $('info').querySelector('h2').textContent = it.title; if (it.missing) { const p = document.createElement('p'); p.textContent = `No. ${it.missing} is not on the map. This is the nearest known number, ${it.title}.`; $('info').querySelector('div').prepend(p); } return; }
  const s = it.street, P = []; if (!s) { look(it.x, it.z, 260); return card(it.title, note); }
  if (s.pieces) for (const r of s.pieces) for (let i = 0; i < r.m; i++) P.push(r.c[i * 3], r.c[i * 3 + 1], r.c[i * 3 + 2]); else for (const [x, z] of s.points || [[s.x, s.z]]) P.push(x, T.at(x, z), z);
  card(it.title, [...note, it.old && 'Formerly ' + it.old, s.place?.[5]]);
  // The street has to fit beside the search box and the card, or between them on a phone.
  const t = $('top').querySelector('header').getBoundingClientRect(), i = $('info').getBoundingClientRect(), phone = innerWidth <= 760, u = x => x / innerWidth * 2 - 1, v = y => y / innerHeight * 2 - 1;
  const w = fitView(P, cam, ctl.getAzimuthalAngle(), phone ? [-.86, v(t.bottom + 24), .86, v(i.top - 24)] : [u(t.right + 30), v(60), u(i.left - 30), v(innerHeight - 110)], (x, z) => T.at(x, z)); look(w.x, w.z, w.d, w.polar, w.az, 0, 1800); lit.show(s.pieces);
}
let enOf = null; const street = a => { enOf ??= new Map(names.search.filter(s => s[4] === 1 && s[1]).map(s => [s[1], s[0]])); const k = names.addr.s[a[3]]; return enOf.get(k) || k; };
const goPlace = p => { look(p[2], p[3], p[4], 1.18, p[7], Math.min(p[6] * .42, 110),2200,p[9]?.entries||p[9]?.low?4:12); card(p[0], [p[1].split('|')[0], p[5]]);
  if(p[9]?.entries) {
    const entries=p[9].entries, body=$('info').querySelector('div');
    let selected=0;
    const action=(label,fn)=>{
      const button=document.createElement('button');
      button.textContent=label; button.onclick=fn; body.append(button);
      return button;
    };
    if(entries.length>1) {
      const next=action('Entrance 1 of '+entries.length+' →',()=>{
        selected=(selected+1)%entries.length;
        const [,x,z,a,,,turn,distance]=entries[selected];
        next.textContent='Entrance '+(selected+1)+' of '+entries.length+' →';
        look(x,z,distance,1.18,a+turn,p[6]*.42,850,4);
      });
    }
    action('Street view',()=>{
      const [,x,z,a,,,turn,distance]=entries[selected];
      setWalk(true);
      for(let d=Math.min(10,distance);d>=3;d-=.5) {
        const X=x+d*Math.sin(a+turn),Z=z+d*Math.cos(a+turn);
        if(blocked(X,Z) && d>3) continue;
        Object.assign(walk,{x:X,z:Z,y:T.at(X,Z),yaw:a+turn,pitch:.09});
        break;
      }
      $('info').hidden=true;
    });
    return;
  }
  const room=interiorViews[p[0]];
  if(room) {
    const button=document.createElement('button');
    button.textContent='Walk inside';
    button.onclick=()=>{
      const [x,z,width,depth,angle,h]=room, offset=width>15 ? 16 : depth/2-2.4;
      const yaw=width>15 ? angle+Math.PI/2 : angle;
      setWalk(true);
      Object.assign(walk,{x:x+Math.sin(yaw)*offset,z:z+Math.cos(yaw)*offset,y:T.at(x,z)+h,yaw,pitch:width>15 ? .08 : -.16});
      $('info').hidden=true;
    };
    $('info').querySelector('div').append(button);
  }
};
function card(h, lines) { lit.clear(); $('info').querySelector('h2').textContent = h; $('info').querySelector('div').replaceChildren(...lines.filter(Boolean).map(t => { const p = document.createElement('p'); p.textContent = t; return p; })); $('info').hidden = false; }
$('x').onclick = () => { $('info').hidden = true; mark.visible = false; lit.clear(); };

// ---------- picking ----------
const mark = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xd8264f, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); mark.visible = false; scene.add(mark);
const pinM = new THREE.Mesh(new THREE.ConeGeometry(4, 14, 12).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xd8264f })); pinM.visible = false; scene.add(pinM);
function pin(x, z) { const b = buildingAt(x, z); pinM.position.set(x, T.at(x, z) + (b ? b.h : 0) + 12, z); pinM.visible = true; if (b) show(b, cellOf(b.cx, b.cz)); }
function show(b, c) {
  const p = [], bot = b.open ? Math.max(...b.open.span.map(s => s[4])) / 10 : b.mh > 0 ? b.gd + b.mh : b.lo, top = Math.max(b.gd + b.h, b.lo + 2.2) + .4; if (b.open) for (const g of b.open.low) for (let i = 0; i < g.length; i += 3) { const j = (i + 3) % g.length, a = [c.ox + g[i] / 10, c.oz + g[i + 1] / 10], d = [c.ox + g[j] / 10, c.oz + g[j + 1] / 10]; p.push(a[0], b.lo, a[1], d[0], b.lo, d[1], d[0], bot, d[1], a[0], b.lo, a[1], d[0], bot, d[1], a[0], bot, a[1]); }
  for (const r of b.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const a = [c.ox + r[j] / 10, c.oz + r[j + 1] / 10], d = [c.ox + r[i] / 10, c.oz + r[i + 1] / 10]; p.push(a[0], bot, a[1], d[0], bot, d[1], d[0], top, d[1], a[0], bot, a[1], d[0], top, d[1], a[0], top, a[1]); }
  mark.geometry.dispose(); mark.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mark.visible = true;
  let ad = null, bd = 1e9; for (const a of names.addr.a) { const d = (a[0] - b.cx) ** 2 + (a[1] - b.cz) ** 2; if (d < bd && (d < 100 || inside(b.rings[0], (a[0] - c.ox) * 10, (a[1] - c.oz) * 10))) { bd = d; ad = a; } }
  let nm = null; bd = 30 * 30; for (const s of names.search) if (s[4] === 2 && inside(b.rings[0], (s[2] - c.ox) * 10, (s[3] - c.oz) * 10)) { nm = s; break; }
  const as = ad && (street(ad) + ' ' + ad[2]).trim(); card(nm ? nm[0] : as || 'Building', [nm && nm[1], nm && as, `Height ${b.h.toFixed(1)} m, about ${Math.max(1, Math.round((b.h - 1) / 3.1))} floors`, `Footprint ${Math.round(b.area).toLocaleString('en')} m²`, ['Height or floor count is recorded in the map data.', 'Height comes from a satellite-based estimate.', 'Height is guessed from the size and type of building.', 'Height is worked out from the floor count in the 2010 city archive (ms.gov.ge).'][b.e] ?? `Officially completed${b.e > 10 ? ' in ' + (1990 + b.e) : ''}. Height and shape are estimates, based on similar completed buildings.`]);
}
// Follows a view ray to the first building, or to null when the ground comes first.
function pick3(o, d) {
  let best = 0; while (best < 40000) { const h = o.y + d.y * best - T.at(o.x + d.x * best, o.z + d.z * best); if (h < 0) break; best += Math.max(1, h * .4); }
  let hit = null; const slab = (p, v, a, b, r) => { if (Math.abs(v) < 1e-9) return p >= a && p <= b; let s = (a - p) / v, e = (b - p) / v; if (s > e) [s, e] = [e, s]; r[0] = Math.max(r[0], s); r[1] = Math.min(r[1], e); return r[0] <= r[1]; };
  for (const c of chunks) {
    const r = [0, best]; if (!slab(o.x, d.x, c.ox - 700, c.ox + 700, r) || !slab(o.z, d.z, c.oz - 700, c.oz + 700, r)) continue;
    const x = (o.x - c.ox) * 10, z = (o.z - c.oz) * 10, u = d.x * 10, w = d.z * 10;
    for (const b of c.b) {
      const q = [0, best], lo = b.mh > 0 ? b.gd + b.mh : b.lo - 1, hi = Math.max(b.gd + b.h, b.lo + 2.2);
      if (!slab(x, u, b.box[0], b.box[2], q) || !slab(z, w, b.box[1], b.box[3], q) || !slab(o.y, d.y, lo, hi, q) || hidden(b)) continue;
      const roof = (hi - o.y) / d.y; if (d.y < 0 && roof > 0 && roof < best && inside(b.rings[0], x + u * roof, z + w * roof) && !b.rings.slice(1).some(g => inside(g, x + u * roof, z + w * roof))) { best = roof; hit = [b, c]; }
      for (const g of b.rings) for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) {
        const ex = g[i] - g[j], ez = g[i + 1] - g[j + 1], k = u * ez - w * ex; if (!k) continue; const px = g[j] - x, pz = g[j + 1] - z, s = (px * ez - pz * ex) / k, e = (px * w - pz * u) / k, y = o.y + d.y * s;
        if (s > 0 && s < best && e >= 0 && e <= 1 && y >= lo && y <= hi && !(b.open && b.open.span.some(t => y < t[4] / 10 && Math.abs((x + u * s - t[0]) * Math.sin(t[2] / 1000) - (z + w * s - t[1]) * Math.cos(t[2] / 1000)) < t[3]))) { best = s; hit = [b, c]; }
      }
    }
  }
  return hit;
}
const ray = new THREE.Raycaster(); let down = null;
$('view').addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.clientX, e.clientY]; box.close(); if (document.activeElement !== document.body) document.activeElement.blur(); fly = null; });
addEventListener('pointermove', e => { if (walk && down && e.buttons) { walk.yaw += (e.clientX - down[2]) * .0042; walk.pitch = Math.max(-1.2, Math.min(1.35, walk.pitch + (e.clientY - down[3]) * .0036)); down[2] = e.clientX; down[3] = e.clientY; } });
addEventListener('pointerup', e => {
  const d = down; down = null; if (!d || e.target !== $('view') || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 5) return;
  // Eaves and parapets overhang the mapped outline, so a near miss of a few pixels still counts.
  let h = null; for (const [x, y] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { ray.setFromCamera(new THREE.Vector2((e.clientX + x) / innerWidth * 2 - 1, 1 - (e.clientY + y) / innerHeight * 2), cam); h = pick3(ray.ray.origin, ray.ray.direction); if (h) break; }
  pinM.visible = false; if (!h) { $('info').hidden = true; mark.visible = false; lit.clear(); return; } show(...h);
});
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.target.type === 'search') return; if (e.key === 'Escape' && walk) setWalk(false); if (/^(Key[WASDQE]|Arrow|Shift)/.test(e.code) && e.target.type !== 'range') { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
$('fly').onclick = () => walk && setWalk(false); $('walk').onclick = () => !walk && setWalk(true); $('lab').onclick = () => { labelsOn = !labelsOn; $('lab').ariaPressed = labelsOn; }; $('sun').oninput = e => setTime(+e.target.value);
$('pad').onpointerdown = () => { if (walk) walk.fwd = 1; }; $('pad').onpointerup = $('pad').onpointercancel = $('pad').onpointerleave = () => { if (walk) walk.fwd = 0; };

// ---------- moving things ----------
let cars, routes = [], cabins = [], cabM; const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), YY = new V3(0, 1, 0), one = new V3(1, 1, 1), tmp = new V3(), tmp2 = new V3();
function traffic() {
  routes = roads.filter(r => r.k < 2 && r.m > 10); const n = small ? 500 : 2600, g = carShape(), m = carM; cars = new THREE.InstancedMesh(g, m, n); cars.frustumCulled = false; cars.u = [];
  // The cached city shadow map would leave moving shadows behind.
  cars.receiveShadow=true;
  const near = routes.filter(r=>r.s[r.m-1]>24 && Math.hypot(r.c[0]+1800,r.c[2]-1500)<13000);
  const slots=[];
  let seed=145;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const r of near) {
    const span=r.s[r.m-1]-6, count=Math.floor(span/12);
    const phase=random();
    for(let i=0;i<count;i++) slots.push({r, distance:(i+phase)*span/count, speed:r.k?9:14,
      dir:r.one || random()<.5 ? 1 : -1, lane:r.one && r.w>=9.5 ? Math.floor(random()*3)-1 : random()<.5 ? -1 : 1});
  }
  cars.count=Math.min(slots.length,n);
  for(let i=0;i<cars.count;i++) {
    const j=i+Math.floor(random()*(slots.length-i));
    [slots[i],slots[j]]=[slots[j],slots[i]];
    cars.u.push(slots[i]);
    cars.setColorAt(i,new THREE.Color(PAINT[Math.floor(random()*PAINT.length)]));
  }
  scene.add(cars);
}
function move(dt, t) {
  if(cars) {
    cars.u.forEach((u,n)=>{
      const {r,dir}=u, span=r.s[r.m-1]-6;
      u.distance=(u.distance+span+dir*u.speed*dt)%span;
      const along=u.distance+3;
      let i=u.segment ?? 0;
      while(i>0 && r.s[i]>along) i--;
      while(i<r.m-2 && r.s[i+1]<=along) i++;
      u.segment=i;
      const a=i*3, l=r.s[i+1]-r.s[i] || 1, f=(along-r.s[i])/l;
      const dx=(r.c[a+3]-r.c[a])/l, dz=(r.c[a+5]-r.c[a+2])/l;
      const width=(r.wv[i]*(1-f)+r.wv[i+1]*f)/8;
      const offset=r.one ? u.lane*Math.max(0,Math.min(r.w>=9.5 ? 4.6 : 1.75,width/2-2.4)) : dir*Math.min(1.47,width*.21);
      // Blend the heading for one wheelbase either side of a corner.
      const adj=f<.5 ? a-3 : a+3;
      const blend=Math.max(0,.5-Math.min(f,1-f)*l/5.4);
      let hx=dx, hz=dz;
      if(blend && adj>=0 && adj+5<r.c.length) {
        const vx=r.c[adj+3]-r.c[adj], vz=r.c[adj+5]-r.c[adj+2], len=Math.hypot(vx,vz)||1;
        hx+=(vx/len-hx)*blend;
        hz+=(vz/len-hz)*blend;
      }
      const norm=dir/(Math.hypot(hx,hz)||1);
      // Use the same blended normal on both sides of each vertex.
      const lateral=offset*Math.abs(norm);
      const x=r.c[a]+dx*f*l-hz*lateral, z=r.c[a+2]+dz*f*l+hx*lateral;
      if(!fitCar(mm,r,i,x,z,norm*hx,norm*hz) && !fitCar(mm,r,i,r.c[a]+dx*f*l,r.c[a+2]+dz*f*l,dir*dx,dir*dz))
        mm.makeScale(0,0,0);
      cars.setMatrixAt(n,mm);
    });
    cars.instanceMatrix.needsUpdate=true;
  }
  for (const c of cabins) { const f = (Math.sin(t * c.v + c.o) + 1) / 2, p = c.p(f); c.mesh.position.set(p[0], p[1] - 3.4, p[2]); }
}
function cables() {
  const line = [], g = new THREE.BoxGeometry(2.6, 2.6, 3.4); for (const L of meta.air) { const a = L[0], b = L[L.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 200) continue; const ya = T.at(...a) + 11, yb = T.at(...b) + 11, clear = (() => { let s = 0; for (let i = 1; i < 20; i++) { const f = i / 20; s = Math.max(s, T.at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) + 16 - ya - (yb - ya) * f); } return s; })();
    const p = f => [a[0] + (b[0] - a[0]) * f, ya + (yb - ya) * f + (clear - len * .02) * 4 * f * (1 - f) * (clear > 0 ? 1 : .6), a[1] + (b[1] - a[1]) * f]; for (let i = 0; i < 30; i++) line.push(...p(i / 30), ...p((i + 1) / 30));
    for (let i = 0; i < 3; i++) { const mesh = new THREE.Mesh(g, cabM ??= new THREE.MeshLambertMaterial({ color: 0xb8223a })); scene.add(mesh); cabins.push({ mesh, p, v: 8 / len, o: i * 2.1 }); } }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(line, 3)), new THREE.LineBasicMaterial({ color: 0x33363a })));
}

// ---------- streaming ----------
// Shop fronts, garden walls and trees exist only around the camera. Each cell knows how to
// build its meshes; the nearest cells come first, for a few milliseconds a frame.
const layers = [], drop = mesh => { scene.remove(mesh); if (mesh.isInstancedMesh) mesh.dispose(); else mesh.geometry.dispose(); };
const freeze = mesh => { for (const a of [mesh.instanceMatrix, mesh.instanceColor]) a?.onUpload(function () { this.array = null; }); return mesh; };
let queue = [], freshShadow = false;
function stream(cp, alt, budget) {
  const t0 = performance.now();
  // The distances are looked over every eighth frame; the frames between work through the queue.
  if (budget > 1e3 || nf % 8 === 0) {
    queue = [];
    for (const { cells, range, show } of layers) {
      const far = range();
      for (const c of cells) {
        const d = Math.hypot(c.x - cp.x, c.z - cp.z, alt) - c.r;
        if (c.meshes) { if (d > far * 1.15 + 100) { c.meshes.forEach(drop); c.meshes = null; } else show(c, d < far, d); }
        else if (d < far) queue.push([d, c, show]);
      }
    }
    queue.sort((a, b) => b[0] - a[0]);
  }
  if (queue.length) {
    do { const [d, c, show] = queue.pop(); c.meshes = c.build(); for (const m of c.meshes) { m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); } show(c, true, d); } while (queue.length && performance.now() - t0 < budget);
    freshShadow = true;
  }
  if (freshShadow && (!queue.length || nf % 24 === 0)) { shadowDirty = true; freshShadow = false; }
}
function streamModels(extras) {
  const S = 500, place = (cells, range, build) => layers.push({ range: () => range, show: (c, on) => { for (const m of c.meshes) m.visible = on; },
    cells: [...cells].map(([key, cell]) => { const [i, j] = key.split(',').map(Number); return { x: (i + .5) * S, z: (j + .5) * S, r: S * .71 + 20, meshes: null, build: () => build(cell) }; }) });
  const solid = (model, cast) => { const m = new THREE.Mesh(packLandmark(model), lmM); m.castShadow = cast; m.receiveShadow = true; return [m]; };
  place(shopCells(S), small ? 1500 : 2400, cell => solid(buildShops(T, cell), true));
  // Lanes and footpaths; the wider streets are always there.
  layers.push({ range: () => walk ? 1500 : small ? 3200 : 4600, show: (c, on) => { for (const m of c.meshes) m.visible = on; },
    cells: roadCells(roads, 750).filter(c => c.minor).map(c => ({ x: c.ox, z: c.oz, r: 600, meshes: null, build: () => { const m = new THREE.Mesh(packRoad(buildRoads(c.list, T, c.ox, c.oz)), roadM); m.position.set(c.ox, 0, c.oz); m.receiveShadow = true; return [m]; } })) });
  place(wallCells(S), small ? 1500 : 3500, cell => solid(buildWalls(cell, () => false), true));
  place(uprightCells(extras, S), small ? 1200 : 2000, cell => { const model = buildUpright(T, cell); return model.pos.length ? solid(model, false) : []; });
}

// ---------- trees ----------
let updateGrass;
const near = { S: 150, m: new Map(), make: null };
function grow(x, z, alt, max) {
  if (!near.make) return; const S = near.S, r = alt > 900 ? 0 : (walk ? 330 : 720) * (small ? .55 : 1), live = new Set(), want = []; if (r) for (let a = Math.floor((x - r) / S); a <= (x + r) / S; a++) for (let b = Math.floor((z - r) / S); b <= (z + r) / S; b++) { const d = Math.hypot((a + .5) * S - x, (b + .5) * S - z); if (d < r + 60) { live.add(a + ',' + b); if (!near.m.has(a + ',' + b)) want.push([d, a, b]); } }
  want.sort((p, q) => p[0] - q[0]); for (const [, a, b] of want.slice(0, max)) { near.m.set(a + ',' + b, near.make(a, b)); shadowDirty = true; }
  for (const [k, l] of near.m) if (!live.has(k) && (r === 0 || near.m.size > live.size + 30)) { for (const m of l) { scene.remove(m); m.dispose(); } near.m.delete(k); }
}
function paving() {
  const n = 1024, a = new Float32Array(n * n), ex = T.x1 - T.x0, ez = T.z1 - T.z0, cell = ex * ez / n / n; for (const c of chunks) for (const b of c.b) { const i = (b.cx - T.x0) / ex * n | 0, j = (b.cz - T.z0) / ez * n | 0; if (i >= 0 && j >= 0 && i < n && j < n) a[j * n + i] += Math.min(b.area, 3000) / cell; }
  for (let p = 0; p < 2; p++) for (const st of [1, n]) { const c = a.slice(); for (let i = 2 * n; i < a.length - 2 * n; i++) a[i] = (c[i - 2 * st] + c[i - st] + c[i] + c[i + st] + c[i + 2 * st]) / 5; }
  const d = new Uint8Array(n * n); for (let i = 0; i < d.length; i++) d[i] = Math.min(255, a[i] * 255); const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.urb.value?.dispose(); U.urb.value = t;
}
async function trees(img, X) {
  const w = 2048, h = Math.round(w * img.height / img.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data;
  const land = new Uint8Array(w * h); for (let i = 0, k = 0; i < land.length; i++, k += 4) land[i] = (d[k] > 124) | (d[k + 2] > 128) << 1 | (d[k + 1] > 130) << 2 | (d[k] < 115 && (d[k + 1] > 131 || d[k + 2] > 140)) << 3; cv.width = cv.height = 0;
  const ex = T.x1 - T.x0, ez = T.z1 - T.z0, occN = 5, ow = Math.ceil(ex / occN), oh = Math.ceil(ez / occN), occ = new Uint8Array(ow * oh), block = (x, z, r) => { for (let a = Math.floor((x - r - T.x0) / occN); a <= (x + r - T.x0) / occN; a++) for (let b = Math.floor((z - r - T.z0) / occN); b <= (z + r - T.z0) / occN; b++) if (a >= 0 && b >= 0 && a < ow && b < oh) occ[b * ow + a] = 1; };
  await pause(); for (const c of chunks) { await pause(); for (const b of c.b) { const x0 = c.ox + b.box[0] / 10, z0 = c.oz + b.box[1] / 10; for (let x = x0; x <= c.ox + b.box[2] / 10 + 2; x += 5) for (let z = z0; z <= c.oz + b.box[3] / 10 + 2; z += 5) if (b.area < 200 || inside(b.rings[0], (x - c.ox) * 10, (z - c.oz) * 10)) block(x, z, 1); } }
  // Road segments by 24 m cell, in flat arrays: two ends, half width, and the road's number.
  const G24 = 24, sx = Math.floor(T.x0 / G24) - 2, sz = Math.floor(T.z0 / G24) - 2, sw = Math.ceil(ex / G24) + 5, sh = Math.ceil(ez / G24) + 5, first = new Uint32Array(sw * sh + 1);
  let count = 0; for (const r of roads) if (r.k <= 5) count += r.m - 1;
  const seg = new Float32Array(count * 5), owner = new Uint32Array(count), cellAt = (x, z) => { const a = Math.floor(x / G24) - sx, b = Math.floor(z / G24) - sz; return a < 0 || b < 0 || a >= sw || b >= sh ? -1 : b * sw + a; };
  { let q = 0; roads.forEach((r, id) => { r.nr = id; if (r.k <= 5) for (let i = 1; i < r.m; i++, q++) { seg.set([r.c[i * 3 - 3], r.c[i * 3 - 1], r.c[i * 3], r.c[i * 3 + 2], Math.max(r.wv[i], r.wv[i - 1]) / 16 + (r.k === 5 ? 3 : 1.1)], q * 5); owner[q] = id; } }); }
  const ends = fn => { for (let q = 0; q < count; q++) { const a = cellAt(seg[q * 5], seg[q * 5 + 1]), b = cellAt(seg[q * 5 + 2], seg[q * 5 + 3]); if (a >= 0) fn(a, q); if (b >= 0 && b !== a) fn(b, q); } };
  ends(a => first[a + 1]++); for (let i = 0; i < sw * sh; i++) first[i + 1] += first[i];
  const inCell = new Uint32Array(first[sw * sh]), fill = first.slice(); ends((a, q) => { inCell[fill[a]++] = q; }); await breathe();
  const onRoad = (x, z, ignore) => {
    const X = Math.floor(x / G24) - sx, Z = Math.floor(z / G24) - sz, skip = ignore ? ignore.nr : -1;
    for (let b = Math.max(0, Z - 1); b <= Math.min(sh - 1, Z + 1); b++) for (let a = Math.max(0, X - 1); a <= Math.min(sw - 1, X + 1); a++) for (let p = first[b * sw + a]; p < first[b * sw + a + 1]; p++) {
      const q = inCell[p]; if (owner[q] === skip) continue; const k = q * 5, x0 = seg[k], z0 = seg[k + 1], dx = seg[k + 2] - x0, dz = seg[k + 3] - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
      if ((x0 + dx * t - x) ** 2 + (z0 + dz * t - z) ** 2 < seg[k + 4] ** 2) return true;
    }
    return Math.hypot(x + 1539.5, z - 4065.5) < 40 ;
  };
  const cells = new Map(); let n = 0; const add = (x, z, s) => { if (occ[((z - T.z0) / occN | 0) * ow + ((x - T.x0) / occN | 0)] || onRoad(x, z) || T.wet(x, z)) return; const k = Math.floor(x / 450) + ',' + Math.floor(z / 450); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(x, z, s); n++; }, cap = small ? 120000 : 800000;
  let sd = 7; const rnd = () => (sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296, step = small ? 12 : 7.5;
  // nothing grows through the landmark buildings
  for (const f of [...Object.values(FOOT), ...Object.values(FOOT2), ...CLEAR.map(c => [c])]) { const g = f[0], xs = g.map(p => p[0]), zs = g.map(p => p[1]); for (let x = Math.min(...xs); x <= Math.max(...xs); x += 2) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 2) { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][1] > z) !== (g[j][1] > z) && x < (g[j][0] - g[i][0]) * (z - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) c = !c; if (c) block(x, z, 2.5); } }
  // Reserve monument plazas before placing roadside and mapped trees.
  await pause(); for (const r of roads) if (r.k < 2) for (let i = 2; i < r.m - 1; i += 2) { const dx = r.c[i * 3 + 3] - r.c[i * 3], dz = r.c[i * 3 + 5] - r.c[i * 3 + 2], l = Math.hypot(dx, dz) || 1; if (r.br[i]) continue; for (const e of [-1, 1]) { const o = r.wv[i] / 16 + 1.5, x = r.c[i * 3] - dz / l * o * e, z = r.c[i * 3 + 2] + dx / l * o * e; if (rnd() < .6 && !blocked(x, z)) add(x, z, .8 + rnd() * .5); } }
  for (const t of meta.trees) add(t[0], t[1], 1);
  // Kerbside trees stand inside paved areas, where scattered trees are not allowed.
  let kerb = 0;
  for (const [x0,z0,x1,z1,count,s] of [...streetTrees,...mirtskhulavaTrees,...m2Trees,...residenceTrees,...tigerTrees]) for (let i=0; i<count; i++) {
    const t=count>1?i/(count-1):0, x=x0+(x1-x0)*t, z=z0+(z1-z0)*t, k=Math.floor(x/450)+','+Math.floor(z/450);
    if (onRoad(x,z) || blocked(x,z)) continue;
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(x,z,s*(.9+rnd()*.25)); kerb++;
  }
  // Keep these hand-placed groups independent of the citywide random sequence.
  for (const [x0,z0,x1,z1,count,s] of parkTrees) for (let i=0; i<count; i++) {
    const t=i/(count-1);
    add(x0+(x1-x0)*t,z0+(z1-z0)*t,s);
  }
  for (const p of X.pitch) for (let x0 = Math.min(...p.filter((_, i) => i % 2 === 0)), x1 = Math.max(...p.filter((_, i) => i % 2 === 0)), z0 = Math.min(...p.filter((_, i) => i % 2)), z1 = Math.max(...p.filter((_, i) => i % 2)), x = x0; x <= x1; x += 5) for (let z = z0; z <= z1; z += 5) block(x, z, .5);
  for (const a of X.pave) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const r = []; for (let i = 1; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); z0 = Math.min(z0, a[i + 1]); z1 = Math.max(z1, a[i + 1]); r.push(a[i], a[i + 1]); } for (let x = x0; x <= x1; x += 5) for (let z = z0; z <= z1; z += 5) block(x, z, .5); }
  // chance of a tree at a spot; the countryside is thinned evenly so the budget covers the whole map, and thinned woods get bigger crowns
  const at = (X, Z, pass) => { if (X > 14910) return 0; const i = (Math.min(h - 1, (Z - T.z0) / ez * h | 0) * w + Math.min(w - 1, (X - T.x0) / 32310 * w | 0)), l = land[i]; if (l & 1) return 0; const f = l & 2, g = l & 4, town = U.urb.value.image.data[Math.min(1023, (Z - T.z0) / ez * 1024 | 0) * 1024 + Math.min(1023, (X - T.x0) / ex * 1024 | 0)] > 14; if (town === !!pass) return 0; const dc = Math.hypot(X + 1600, Z - 2800); return f ? (town ? .7 : dc < 5000 ? .85 : dc < 9000 ? .55 : .36) + 2 : g ? town ? .45 : .2 : town ? .6 : .025; };
  for (let pass = 0; pass < 2; pass++) { const st = pass ? step * 1.45 : step; let sum = 0; for (let z = T.z0 + 20; z < T.z1 - 20; z += 40) for (let x = T.x0 + 20; x < T.x1 - 20; x += 40) sum += at(x, z, pass) % 2; sum *= 1600 / st / st; const q = Math.min(1, Math.max(0, (pass ? cap * 1.25 : cap * .72) - n) / sum), big = Math.min(1.5, Math.sqrt(1 / Math.max(q, .3)));
    for (let z = T.z0 + 20; z < T.z1 - 20; z += st) { await pause(); for (let x = T.x0 + 20; x < T.x1 - 20; x += st) { const X = x + rnd() * st, Z = z + rnd() * st, k = at(X, Z, pass); if (!k || rnd() > k % 2 * q || occ[((Z - T.z0) / occN | 0) * ow + ((X - T.x0) / occN | 0)]) continue; add(X, Z, k > 2 ? (.8 + rnd() * .8) * (pass ? big : 1) : .7 + rnd() * .7); } } }
  updateGrass=grassPatch(scene,T,small,(x,z)=>{
    if(x<T.x0 || x>=14910 || z<T.z0 || z>=T.z1 || occ[Math.floor((z-T.z0)/occN)*ow+Math.floor((x-T.x0)/occN)]) return false;
    return (land[Math.floor((z-T.z0)*h/ez)*w+Math.floor((x-T.x0)*w/32310)]&8) && !onRoad(x,z) && !T.wet(x,z);
  });
  // three levels of detail: full crowns nearby, simple ones further off, bare 20-sided ones beyond 900 m
  const R3 = p => { const q = Math.sin(p[0] * 12.99 + p[1] * 78.23 + p[2] * 37.7) * 43758.5; return q - Math.floor(q); };
  const crown = (blobs, det, col) => { const P = [], N = [], C = [], q = new THREE.Color(col); for (const [x, y, z, a, b] of blobs) { let g = new THREE.IcosahedronGeometry(1, det); g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const k = det ? .86 + .28 * R3([p[i].toFixed(2) * 1, p[i + 1].toFixed(2) * 1, p[i + 2].toFixed(2) * 1 + x]) : 1; P.push(x + p[i] * a * k, y + p[i + 1] * b * k, z + p[i + 2] * a * k); const n = new V3(p[i] * .8 + x * .22, p[i + 1] + .35 + (y - 5) * .1, p[i + 2] * .8 + z * .22).normalize(); N.push(n.x, n.y, n.z); C.push(q.r, q.g, q.b); } } return { P, N, C }; };
  const trunk = (h, r, seg) => { const g = new THREE.CylinderGeometry(r * .6, r, h+.6, seg, 1, true).translate(0, (h-.6)/2, 0).toNonIndexed(), q = new THREE.Color(0x5b4a3a); return { P: [...g.attributes.position.array], N: [...g.attributes.normal.array], C: Array.from({ length: g.attributes.position.count }, () => [q.r, q.g, q.b]).flat() }; };
  const fuse = (...a) => { const o = new THREE.BufferGeometry(); for (const [k, n] of [['P', 'position'], ['N', 'normal'], ['C', 'color']]) o.setAttribute(n, new THREE.Float32BufferAttribute(a.flatMap(q => q[k]), 3)); return o; };
  const A1 = 0x6b7d3c, A2 = 0x4e6138, A3 = 0x7f8a45, wide = [[0, 5.4, 0, 2.3, 2], [1.5, 4.6, .6, 1.7, 1.4], [-1.3, 4.8, .9, 1.7, 1.5], [.2, 4.5, -1.6, 1.7, 1.4], [-.5, 6.6, -.3, 1.5, 1.3]], round = [[0, 4.6, 0, 1.9, 1.8], [.9, 3.8, .7, 1.4, 1.2], [-1, 4, -.5, 1.4, 1.3]], tall = [[0, 4.2, 0, 1.05, 2.4], [.1, 7.2, 0, .95, 2.5], [0, 10, .1, .6, 2.1]], det = small ? 1 : 2;
  function treeGeometry(blobs,tint,h,r,low) {
    const branches=[];
    for(const [x,y,z] of blobs.slice(1)) {
      const dir=new V3(x,y-h*.54,z);
      const stem=new THREE.CylinderGeometry(r*.2,r*.68,dir.length(),5,1,true);
      stem.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(YY,dir.clone().normalize()));
      stem.translate(x/2,(y+h*.54)/2,z/2);
      const g=stem.toNonIndexed();
      branches.push({P:[...g.attributes.position.array],N:[...g.attributes.normal.array],
        C:Array.from({length:g.attributes.position.count},()=>[.12,.076,.042]).flat()});
    }
    const foliage=blobs.slice();
    if(!small) for(let j=0;j<7;j++) {
      const a=j*2.4, radius=r<.19 && h<3 ? .64 : h>4 ? 2.05 : 1.45;
      foliage.push([Math.sin(a)*radius,h+(.2+j%3)*.67,Math.cos(a)*radius,radius*.45,radius*.52]);
    }
    return [fuse(crown(foliage,det,tint),trunk(h,r,8),...branches),
      fuse(crown([low],1,tint),trunk(h,r,4)),
      fuse(crown([[...low.slice(0,3),low[3]*1.06,low[4]*1.06]],0,tint))];
  }
  const G=[treeGeometry(wide,A1,4.4,.24,[0,5.1,0,2.9,2.5]),
    treeGeometry(tall,A2,2.6,.18,[0,6.8,0,1.15,4.9]),
    treeGeometry(round,A3,3.4,.16,[0,4.2,0,2.2,1.9])];
  // Leaf gaps cannot be seen that far away, and leaving them out lets the card skip hidden crowns early.
  const farTreeM = treeM.clone(); farTreeM.side = THREE.FrontSide; farTreeM.customProgramCacheKey = () => 'treefar';
  farTreeM.onBeforeCompile = s => { treeM.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace(GAPS, ''); }; rank.set(farTreeM, 4);
  const inst = (geo, L, fn, mat) => { const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((t, i) => fn(m, t, i)); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); return freeze(m); }, tc = new THREE.Color();
  // Each planting cell keeps three numbers a tree; its meshes come and go with the camera.
  function plant(lists) {
    return lists.flatMap((l, ty) => {
      const count = l.length / 3; if (!count) return [];
      const hi = new THREE.InstancedMesh(G[ty][0], treeM, count), lo = new THREE.InstancedMesh(G[ty][1], treeM, count);
      for (let i = 0; i < count; i++) {
        const x = l[i * 3], z = l[i * 3 + 1], s = l[i * 3 + 2], c = ((x * 3 + z) % 1 + 1) % 1; qq.setFromAxisAngle(YY, x * 3);
        hi.setMatrixAt(i, mm.compose(tmp.set(x, T.at(x, z) - .15, z), qq, tmp2.set(s, s * (.85 + (z * 7 % 1 + 1) % 1 * .35), s))); hi.setColorAt(i, tc.setRGB(.7 + c * .5, .82 + c * .3, .6 + c * .25));
      }
      hi.computeBoundingSphere(); lo.instanceMatrix = hi.instanceMatrix; lo.instanceColor = hi.instanceColor; lo.boundingSphere = hi.boundingSphere; freeze(hi);
      const far = new THREE.InstancedMesh(G[ty][2], farTreeM, count); far.instanceMatrix = hi.instanceMatrix; far.instanceColor = hi.instanceColor; far.boundingSphere = hi.boundingSphere;
      return [hi, lo, far].map((m, lod) => { m.userData.lod = lod; m.castShadow = m.receiveShadow = true; return m; });
    });
  }
  const planted = [];
  for (const [key, L] of cells) {
    const by = [[], [], []]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < L.length; i += 3) { const x = L[i], z = L[i + 1], q = Math.abs(x * 7 + z * 13 | 0) % 9; by[q === 0 ? 1 : q < 5 ? 0 : 2].push(x, z, L[i + 2]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const lists = by.map(l => new Float32Array(l)); cells.set(key, null);
    planted.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 + 8, meshes: null, build: () => plant(lists) });
  }
  cells.clear(); self.TREES = n + kerb;
  { const probe = new THREE.Group(); probe.add(...plant([[0, 0, 1], [], []])); await prepare(probe); for (const m of probe.children) m.dispose(); }
  layers.push({ cells: planted, range: () => walk ? 2400 : small ? 4800 : 6900, show: (c, on, d) => { const lod = d < (small ? 130 : 330) ? 0 : d < 900 ? 1 : 2; for (const m of c.meshes) m.visible = on && m.userData.lod === lod; } });
  // extra woodland and garden trees, grown only around the camera so close views are as leafy as the real place
  near.make = (a, b) => { let q = (a * 73856093 ^ b * 19349663) >>> 0; const rd = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296, S = near.S, L = [[], [], []], st = small ? 7 : 5.2; for (let z = b * S; z < (b + 1) * S; z += st) for (let x = a * S; x < (a + 1) * S; x += st) { const X = x + rd() * st, Z = z + rd() * st, u = rd(), e = rd(); if (X < T.x0 + 20 || Z < T.z0 + 20 || X > T.x1 - 20 || Z > T.z1 - 20) continue; const k = Math.max(at(X, Z, 0), at(X, Z, 1)); if (!k) continue; const wood = k > 2, p = wood ? .62 : k > .5 ? .3 : k > .3 ? .16 : k > .1 ? .07 : .02; if (u > p || occ[((Z - T.z0) / occN | 0) * ow + ((X - T.x0) / occN | 0)] || onRoad(X, Z) || T.wet(X, Z)) continue; L[e < .1 ? 1 : e < .5 ? 0 : 2].push([X, Z, wood ? .75 + rd() * .7 : .45 + rd() * .7]); }
    const o = []; L.forEach((l, ty) => { if (!l.length) return; const m = new THREE.InstancedMesh(G[ty][1], treeM, l.length); m.userData.crown=G[ty]; l.forEach((t, i) => { qq.setFromAxisAngle(YY, t[0] * 3); mm.compose(tmp.set(t[0], T.at(t[0], t[1]) - .15, t[1]), qq, tmp2.set(t[2], t[2] * (.85 + (t[1] * 7 % 1 + 1) % 1 * .35), t[2])); m.setMatrixAt(i, mm); const c = ((t[0] * 3 + t[1]) % 1 + 1) % 1; m.setColorAt(i, tc.setRGB(.62 + c * .45, .74 + c * .3, .55 + c * .25)); }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); o.push(freeze(m)); }); return o; };
  await breathe();
  // parked cars along ordinary streets
  const crossings=new Map();
  for(const [x,z,a,w] of X.cross) {
    const key=Math.floor(x/32)+','+Math.floor(z/32);
    if(!crossings.has(key)) crossings.set(key,[]);
    crossings.get(key).push([x,z,Math.cos(a),Math.sin(a),w]);
  }
  function onCrossing(x,z) {
    const i=Math.floor(x/32), j=Math.floor(z/32);
    for(let u=i-1;u<=i+1;u++) for(let v=j-1;v<=j+1;v++)
      for(const [a,b,dx,dz,w] of crossings.get(u+','+v) || []) {
        if(Math.abs((x-a)*dx+(z-b)*dz)<6 && Math.abs((z-b)*dx-(x-a)*dz)<w/2+1) return true;
      }
    return false;
  }
  const pk=new Map(), closeCar=carShape(), farCar=carShape(false);
  let np=0;
  const activeRoutes=new Set(cars.u.map(u=>u.r));
  for(const r of roads) {
    if((r.k!==1 && r.k!==2) || r.w<6.6) continue;
    await pause();
    let i=0;
    for(let s=11; s<r.s[r.m-1]-11 && np<(small?16000:170000); s+=6.1) {
      while(i<r.m-2 && r.s[i+1]<=s) i++;
      const rw=Math.min(r.wv[i],r.wv[i+1])/8;
      if(rw<6.6 || (activeRoutes.has(r) && rw<(r.one?11:10.6)) || r.br[i] || r.br[i+1]) continue;
      const a=i*3, l=r.s[i+1]-r.s[i] || 1;
      const dx=(r.c[a+3]-r.c[a])/l, dz=(r.c[a+5]-r.c[a+2])/l;
      // Narrow streets have space for parking on only one side.
      for(const e of (rw<10 ? [1] : [-1,1])) {
        if(rnd()>(r.k===1 ? .37 : .46)) continue;
        const o=(rw/2-1.64)*e, q=s-r.s[i];
        const x=r.c[a]+dx*q-dz*o, z=r.c[a+2]+dz*q+dx*o;
        const urban=U.urb.value.image.data[((z-T.z0)/ez*1024|0)*1024+((x-T.x0)/ex*1024|0)];
        if(urban<34 || onCrossing(x,z) || [-2.3,0,2.3].some(t=>onRoad(x+t*dx,z+t*dz,r) ||
          blocked(x+t*dx,z+t*dz) || blocked(x+t*dx-e*dz,z+t*dz+e*dx))) continue;
        const dir=r.one?1:e;
        if(!fitCar(mm,r,i,x,z,dir*dx,dir*dz,.97+rnd()*.06,.97+rnd()*.15,.92+rnd()*.15)) continue;
        const key=Math.floor(x/220)+','+Math.floor(z/220);
        if(!pk.has(key)) pk.set(key,[]);
        pk.get(key).push(mm.clone());
        np++;
      }
    }
  }
  // Cars around the metro stations, restaurants and shopping centres.
  for(const [x,z,a] of [...parkedCars,...venueCars,...mirtskhulavaCars,...m2Cars]) {
    if(!seatCar(mm,(X,Z)=>T.at(X,Z)+.27,x,z,Math.sin(a),Math.cos(a),.97+rnd()*.06,.97+rnd()*.15,.92+rnd()*.15)) continue;
    const key=Math.floor(x/220)+','+Math.floor(z/220);
    if(!pk.has(key)) pk.set(key,[]);
    pk.get(key).push(mm.clone());
  }
  // Only moving cars need triangle lookups after parking and painting.
  for(const r of roads) if(r.deck && !activeRoutes.has(r)) delete r.deck;
  for(const L of pk.values()) parked.push(inst(closeCar,L,(m,matrix,i)=>{
    m.setMatrixAt(i,matrix);
    m.setColorAt(i,tc.set(PAINT[Math.floor(rnd()*PAINT.length)]));
    m.userData.close=closeCar; m.userData.far=farCar;
  },carM));
}

// ---------- final picture ----------
const rank = new Map([[cityM, 1], [lmM, 2], [carM, 3], [treeM, 4], [roadM, 6], [groundM, 7]]);
let hd = !small, rt = null, aoT = null; const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', PU = { tD: { value: null }, tC: { value: null }, tA: { value: null }, pI: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } };
const aoM = new THREE.ShaderMaterial({ uniforms: PU, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 v;uniform sampler2D tD;uniform mat4 pI,P;uniform vec2 px;
vec3 at(vec2 u){vec4 c=pI*vec4(vec3(u,texture2D(tD,u).x)*2.-1.,1.);return c.xyz/c.w;}
void main(){vec2 v0=(floor(v/px)+.5)*px;float z=texture2D(tD,v0).x;if(z>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=at(v0),r=at(v0+vec2(px.x,0.)),l=at(v0-vec2(px.x,0.)),t=at(v0+vec2(0.,px.y)),b=at(v0-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b,n=normalize(cross(dx,dy));
float R=clamp(-p.z*.022,.9,16.),sr=R*P[1][1]/-p.z*.5,a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.;sr=min(sr,.12);
for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,g=a+float(i)*2.4;vec2 q=(floor((v0+vec2(cos(g)*px.x/px.y,sin(g))*f*sr)/px)+.5)*px;vec3 d=at(q)-p;float l2=dot(d,d),c=dot(d,n)/sqrt(l2+1e-5);o+=max(c-.09,0.)*(1.-smoothstep(R*R*.4,R*R*2.,l2));}
gl_FragColor=vec4(clamp(1.-o/14.*2.1,0.,1.));}` });
const outM = new THREE.ShaderMaterial({ uniforms: PU, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 v;uniform sampler2D tC,tA,tD;uniform vec2 px,nf;float L(vec2 u){float z=texture2D(tD,u).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
void main(){vec3 c=texture2D(tC,v).rgb;float z=L(v),s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 u=v+(vec2(i,j)+.5)*px*2.;float k=max(1e-3,1.-abs(L(u)-z)/(z*.02+.3));s+=texture2D(tA,u).x*k;w+=k;}
float ao=mix(s/w,1.,smoothstep(3500.,9000.,z));c*=mix(vec3(ao),vec3(1.),.12);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.04)*1.1;vec2 q=v-.5;c*=1.-dot(q,q)*.28;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const plainM = new THREE.ShaderMaterial({ uniforms: PU, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 v;uniform sampler2D tC;void main(){gl_FragColor=vec4(texture2D(tC,v).rgb,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
// Buildings are drawn first and the ground last, so hidden ground and roads never have their costly surface worked out.
R.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (rank.get(a.material) ?? 5) - (rank.get(b.material) ?? 5) || a.z - b.z || a.id - b.id);
function buffers() {
  const s = R.getDrawingBufferSize(new THREE.Vector2());
  if (!rt || rt.width !== s.x || rt.height !== s.y) { rt?.dispose(); rt?.depthTexture.dispose(); aoT?.dispose(); rt = new THREE.WebGLRenderTarget(s.x, s.y, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType); aoT = new THREE.WebGLRenderTarget(s.x >> 1, s.y >> 1); }
  return s;
}
// Lets the browser prepare the surface programs in the background, so that their first frame does not wait for them.
function prepare(what) { const direct = !hd && small; if (!direct) { buffers(); R.setRenderTarget(rt); } const p = R.compileAsync(what, cam, scene); R.setRenderTarget(null); return p; }
function present() {
  if (!hd && small) return R.render(scene, cam); const s = buffers();
  R.setRenderTarget(rt); R.render(scene, cam); PU.tD.value = rt.depthTexture; PU.tC.value = rt.texture; PU.tA.value = aoT.texture; PU.P.value.copy(cam.projectionMatrix); PU.pI.value.copy(cam.projectionMatrixInverse); PU.px.value.set(1 / s.x, 1 / s.y); PU.nf.value.set(cam.near, cam.far); const sh = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
  if (hd) { quad.material = aoM; R.setRenderTarget(aoT); R.render(qs, qc); } quad.material = hd ? outM : plainM; R.setRenderTarget(null); R.render(qs, qc); R.shadowMap.needsUpdate = sh;
}
$('hd').ariaPressed = hd; $('hd').onclick = () => { hd = !hd; $('hd').ariaPressed = hd; dpr = Math.min(devicePixelRatio, hd ? 2 : 1.25); slow = 0; resize(); };

// ---------- frame ----------
const last = { p: new V3(), t: new V3() }; let prev = performance.now(), slow = 0, dpr = Math.min(devicePixelRatio, small ? 1.6 : 2), nf = 0;
function resize() { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setPixelRatio(dpr); R.setSize(innerWidth, innerHeight, false); shadowDirty = true; } addEventListener('resize', resize);
function shade() {
  const f = walk ? new V3(walk.x, walk.y, walk.z) : ctl.target, d = walk ? 90 : cam.position.distanceTo(f), r = walk ? 220 : Math.min(3800, Math.max(170, d * 1.15)), s = U.sunDir.value, dir = s.y > -.02 ? s.clone() : new V3(.4, .8, .3); dir.y = Math.max(dir.y, .12); dir.normalize();
  const tx = 2 * r / sunL.shadow.mapSize.x; sunL.target.position.set(Math.round(f.x / tx) * tx, f.y, Math.round(f.z / tx) * tx); sunL.position.copy(sunL.target.position).addScaledVector(dir, r * 2 + 900); const c = sunL.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = r * 4 + 1800; c.updateProjectionMatrix(); sunL.shadow.normalBias = Math.min(2.5, tx * 1.4); sunL.shadow.bias = -.0004; R.shadowMap.needsUpdate = true;
}
export function frame(now = performance.now(), force) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now; U.time.value = now / 1000; const K = k => keys.has(k) ? 1 : 0, f = K('KeyW') + K('ArrowUp') - K('KeyS') - K('ArrowDown'), sd = K('KeyD') - K('KeyA'), tr = K('ArrowRight') - K('ArrowLeft'), run = K('ShiftLeft') + K('ShiftRight');
  if (walk) {
    walk.yaw -= tr * dt * 1.7; const v = (run ? 14 : 4.6) * dt, F = f + walk.fwd, sx = (-Math.sin(walk.yaw) * F + Math.cos(walk.yaw) * sd) * v, sz = (-Math.cos(walk.yaw) * F - Math.sin(walk.yaw) * sd) * v; if (!blocked(walk.x + sx, walk.z)) walk.x += sx; if (!blocked(walk.x, walk.z + sz)) walk.z += sz;
    walk.x = Math.min(T.x1 - 50, Math.max(T.x0 + 50, walk.x)); walk.z = Math.min(T.z1 - 50, Math.max(T.z0 + 50, walk.z)); let g = T.at(walk.x, walk.z); g = Math.max(g, deck(walk.x, walk.z, g), visitorFloor(T,walk.x,walk.z)); const step = metroStep(walk.x, walk.z); if (step) g = T.at(step[0], step[1]) + .3 - step[2]; walk.y += (g - walk.y) * Math.min(1, dt * 9); cam.position.set(walk.x, walk.y + 2.1, walk.z); cam.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
  } else {
    if (fly) { const t = Math.min(1, (now - fly.t0) / fly.ms), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, e); cam.position.y += Math.sin(e * Math.PI) * fly.up; ctl.target.lerpVectors(fly.c, fly.d, e); if (t >= 1) fly = null; }
    else if (f || sd || tr) { const d = cam.position.distanceTo(ctl.target) * dt * .9, a = ctl.getAzimuthalAngle(), x = (-Math.sin(a) * f + Math.cos(a) * (sd + tr)) * d, z = (-Math.cos(a) * f - Math.sin(a) * (sd + tr)) * d; ctl.target.x += x; ctl.target.z += z; cam.position.x += x; cam.position.z += z; }
    ctl.target.x = Math.min(T.x1, Math.max(T.x0, ctl.target.x)); ctl.target.z = Math.min(T.z1, Math.max(T.z0, ctl.target.z)); if (!fly) { const y = T.at(ctl.target.x, ctl.target.z), dy = (y - ctl.target.y) * (Math.abs(ctl.target.y - y) > 120 ? .1 : 0); ctl.target.y += dy; } ctl.update(); const g = T.at(cam.position.x, cam.position.z) + 6; if (cam.position.y < g) cam.position.y = g;
  }
  const alt = Math.max(2, cam.position.y - T.at(cam.position.x, cam.position.z)); cam.near = walk ? .25 : Math.min(60, Math.max(1, alt * .06)); cam.far = 45000; cam.updateProjectionMatrix(); scene.fog.density = (.00004 + .00005 / (1 + alt / 400)) / (1 + Math.max(0, alt - 900) / 3500);
  updateCuts((walk || ctl.target).x, (walk || ctl.target).z);
  if (shadowDirty || last.p.distanceToSquared(cam.position) > (walk ? 60 : alt * alt * .0004) || last.t.distanceToSquared(ctl.target) > alt * alt * .0004) { last.p.copy(cam.position); last.t.copy(ctl.target); shadowDirty = false; shade(); }
  const cp = cam.position; for (const m of parked) { const s = m.boundingSphere; const distance=Math.hypot(s.center.x-cp.x,s.center.z-cp.z,alt)-s.radius; m.visible=distance<(small?350:1100); m.geometry=distance<180?m.userData.close:m.userData.far; } if (cars) cars.visible = alt < 2500;
  { const f = walk ? walk : ctl.target, e = walk ? 0 : .35; grow(f.x + (cp.x - f.x) * e, f.z + (cp.z - f.z) * e, alt, force ? 1e9 : 2); }
  for(const group of near.m.values()) for(const m of group) {
    const s=m.boundingSphere;
    const close=Math.hypot(cp.x-s.center.x,cp.y-s.center.y,cp.z-s.center.z)<130;
    m.geometry=m.userData.crown[close?0:1];
  }
  updateGrass?.(cp,alt); stream(cp,alt,force?1e9:2);
  move(dt, now / 1000); detail(force ? 1e9 : queue.length ? 2 : 5); present(); if (nf++ % 3 === 0 || force) labels();
  if (!force && !document.hidden) { slow = slow * .95 + dt * .05; if (nf % 90 === 0) { if (slow > .035 && dpr > .8) { dpr *= .82; resize(); } else if (slow > .06 && hd) { hd = false; $('hd').ariaPressed = false; hint('High quality was turned off to keep the view smooth'); resize(); } } }
}
let deckL = null; // keeps walkers on bridges
function deck(x, z, g) { deckL ??= roads.flatMap(r => { const o = []; for (let i = 0; i < r.m; i++) if (r.br[i]) o.push([r.c[i * 3], r.c[i * 3 + 1], r.c[i * 3 + 2], r.w / 2 + 2]); return o; }); let y = -1e9, b = 81; for (const p of deckL) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < b && Math.abs(p[1] - walk.y) < 5) { b = d; y = p[1]; } } return Math.max(y, g); }

// ---------- start ----------
const cityMeshes = []; let worship = [];
function cityGeo(d) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 4)); g.setAttribute('aCol', new THREE.BufferAttribute(d.col, 4)); g.setAttribute('aInf', new THREE.BufferAttribute(d.inf, 4)); g.setAttribute('aCtr', new THREE.BufferAttribute(d.ctr, 2)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); g.boundingSphere = new THREE.Sphere(new V3(), 0); const bb = new THREE.Box3(), p = d.pos; for (let q = 0; q < p.length; q += 4) bb.expandByPoint(tmp.set(p[q], p[q + 1], p[q + 2])); bb.getBoundingSphere(g.boundingSphere); g.boundingBox = bb; return onCard(g); }
function detail(budget) { // nearest blocks first, a few milliseconds a frame
  if (small) return; const cp = cam.position, alt = Math.max(0, cp.y - T.at(cp.x, cp.z)), t0 = performance.now(), want = []; for (const m of cityMeshes) { const u = m.userData, d = Math.hypot(Math.max(0, Math.abs(m.position.x - cp.x) - 500), Math.max(0, Math.abs(m.position.z - cp.z) - 500), alt); if (d < 2300) { if (!u.hi) want.push([d, m]); } else if (d > 3400 && u.hi) { m.geometry = u.lo; u.hi.dispose(); u.hi = null; } }
  want.sort((a, b) => a[0] - b[0]); for (const [, m] of want) { if (performance.now() - t0 > budget) break; const u = m.userData, d = buildChunk(u.c, hidden, worship, false); u.hi = cityGeo(d); m.geometry = u.hi; shadowDirty = true; }
}
async function landmarks() { // The model is a local value, so nothing keeps it after the graphics card has it.
  const take = part => { for (const g of landmarkCells(part, 500)) { const m = new THREE.Mesh(g, lmM); m.castShadow = m.receiveShadow = true; scene.add(m); } }, steps = landmarkSteps(T, meta, { shops: false, take });
  let model; for (;;) { const { done, value } = steps.next(); if (done) { model = value; break; } await pause(); }
  const glass = new THREE.BufferGeometry(); glass.setAttribute('position', new THREE.BufferAttribute(model.glass, 3)); glass.computeVertexNormals(); scene.add(new THREE.Mesh(glass, glassM));
  for (const board of [metroBoards(T), venueBoards()]) { const map = board.material.map, canvas = map.image; map.onUpdate = () => { map.source.data = null; canvas.width = canvas.height = 0; }; scene.add(board); }
}
async function start() {
  meta = await fetch('./data/meta.json').then(r => r.json()); const cover = new THREE.TextureLoader().loadAsync('./data/cover.webp'), rd = bin('roads.txt'), nm = bin('names.txt'), ex = fetch('./data/extras.json').then(r => r.json()); const fine = bin('ground.txt'); T = new Terrain(meta, await bin('terrain.txt'), await fine); say('Laying out the streets', .2);
  const tx = await cover; const gc = document.createElement('canvas'); gc.width = tx.image.width >> 1; gc.height = tx.image.height >> 1; { const c = gc.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(tx.image, 0, 0, gc.width, gc.height); }
  // Shorelines need the full size but only one byte a point; lawns and woods look the same at half size.
  const green = new THREE.Texture(gc); tx.format = THREE.RedFormat; for (const t of [tx, green]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; } U.cover.value = tx; U.green.value = green; U.ext.value.set(T.x0, T.z0, T.x1 - T.x0, T.z1 - T.z0);
  for (let j = 0; j * BLOCK_CELLS < T.nz; j++) for (let i = 0; i * BLOCK_CELLS < T.nx; i++) { await pause(); const b = T.block(i, j); if (!b) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); { const n = new THREE.InterleavedBuffer(b.nor, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('aBank', new THREE.InterleavedBufferAttribute(n, 1, 3)); } g.setIndex(new THREE.BufferAttribute(b.idx, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(onCard(g), groundM); m.receiveShadow = true; scene.add(m); }
  { const w = T.water(), g = new THREE.BufferGeometry(), n = w.pos.length / 3; g.setAttribute('position', new THREE.BufferAttribute(w.pos, 3)); g.setIndex(new THREE.BufferAttribute(w.idx, 1)); g.computeVertexNormals(); g.setAttribute('aBank', new THREE.BufferAttribute(new Uint8Array(n).fill(2), 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(onCard(g), groundM); m.receiveShadow = true; scene.add(m); }
  paving(); setTime(hour); look(landing[0][0], landing[0][1], small ? 1300 : landing[1], landing[3], landing[2], 20, 0); resize();
  const rb = await rd; await breathe(); roads = readRoads(rb); await pause(); settleRoads(T, roads); await pause(); railMask(roads); await pause(); names = JSON.parse(new TextDecoder().decode(await nm)); say('Laying out the streets', .4); await breathe();
  for (const c of [...roadCells(roads).filter(c => !c.minor), { ox: 0, oz: 0, sq: 1 }, { ox: 0, oz: 0, sq: 2 }]) { await pause(); const d = c.sq === 2 ? buildFlat(T, await ex, crossingSampler(roads,(await ex).cross)) : c.sq ? buildSquares(T) : buildRoads(c.list, T, c.ox, c.oz, recordSurface), m = new THREE.Mesh(packRoad(d), roadM); m.position.set(c.ox, 0, c.oz); m.receiveShadow = true; scene.add(m); }
  for (const r of roads) if (r.k < 3) { delete r.corners; delete r.kerb; } // only needed to draw them
  await landmarks(); streamModels(await ex); await pause(); cables(); traffic(); await pause(); ready(); // the search index, while the loading screen still covers the view
  hoods = names.search.filter(s => s[4] === 0);
  for (const r of roads) if (r.id < 65535 && r.k < 5) for (let i = Math.min(6, r.m >> 1); i < r.m; i += 24) streets.push([names.names[r.id][0], r.c[i * 3], r.c[i * 3 + 1], r.c[i * 3 + 2]]);
  worship = names.search.filter(s => s[4] === 2 && /place of worship|church/.test(s[5]) && !/mosque|synagogue|jehovah|baptist|evangel|catholic/i.test(s[0])).map(s => [s[2], s[3]]); const files = meta.files.map((_, i) => bin(`b${i}.txt`)); files.forEach(p => p.catch(() => {}));
  let n = 0, programs; for (let i = 0; i < files.length; i++) {
    for (const c of readChunks(await files[i], meta)) { await pause(); settle(T, c); const g = cityGeo(buildChunk(c, hidden, worship, true));
      const m = new THREE.Mesh(g, cityM); m.position.set(c.ox, 0, c.oz); m.scale.setScalar(.1); m.castShadow = m.receiveShadow = true; m.userData = { c, lo: g }; cityMeshes.push(m); scene.add(m); chunks.push(c); grid.set(c.ci + ',' + c.cj, c); }
    n += meta.files[i]; shadowDirty = true; say(`${n.toLocaleString('en')} of ${meta.buildings.toLocaleString('en')} buildings`, .45 + .5 * n / meta.buildings); if (i === 2 || i === 9 || i === files.length - 1) paving(); if (i === 0) programs = prepare(scene); if (i === 2) { await programs; $('load').style.opacity = 0; $('load').style.pointerEvents = 'none'; setTimeout(() => $('load').hidden = true, 600); if (!self.STILL) R.setAnimationLoop(frame); } await breathe();
  }
  R.initTexture(tx); R.initTexture(green); await trees(tx.image, await ex); tx.source.data = green.source.data = null; gc.width = gc.height = 0; self.CARS = parked.reduce((a, m) => a + m.count, 0); shadowDirty = true; self.READY = true;
}
self.CITY = { cam, ctl, look, setTime, setWalk, frame, R, scene, search, walkTo: (x, z, yaw) => { setWalk(true); walk.x = x; walk.z = z; walk.y = T.at(x, z); walk.yaw = yaw; } };
start().catch(e => { console.error(e); say('The city could not load. Reload the page to try again.', 1); });
