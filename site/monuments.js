// Sculptural details are stylized for the city viewer. Dimensions are in metres.
import * as THREE from 'three';
import {write} from './venues.js';

const tau = 2 * Math.PI, stone = 0xc8bfb0, bronze = 0x465956, patina = 0x647872;
const gold = 0xf1b937, ochre = 0xbc771b, glint = 0xffda68;

function oval(k, color, x, y, z, w, h, d, angle = 0) {
  k.add(new THREE.SphereGeometry(1, 10, 7).scale(w, h, d).rotateZ(angle).translate(x, y, z), color);
}

// Sweep elliptical sections, keeping the cross-section aligned through bends.
// Each row is [x, y, z, radius in the profile plane, optional depth radius].
function sweep(k, color, points, n = 10) {
  const path = points.map(([x,y,z]) => new THREE.Vector3(x,y,z));
  let depth = new THREE.Vector3(0,0,1);
  const rows = points.map((p,i) => {
    const axis = path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
    const side = depth.clone().cross(axis).normalize();
    depth = axis.clone().cross(side);
    return Array.from({length:n+1}, (_,j) => {
      const a = -tau*j/n;
      return path[i].clone().addScaledVector(side, p[3]*Math.cos(a))
        .addScaledVector(depth, (p[4] ?? p[3])*Math.sin(a)).toArray();
    });
  });
  const cap = i => rows[i].map(() => path[i].toArray());
  k.quads([cap(0), ...rows, cap(rows.length-1)], color);
}

function slab(k, color, outline, thickness, material=0) {
  const shape = new THREE.Shape(outline.map(([x,y]) => new THREE.Vector2(x,y)));
  k.add(new THREE.ExtrudeGeometry(shape, {depth:thickness, bevelEnabled:false}).translate(0,0,-thickness/2), color,material);
}

export function chronicle(k) {
  const dark = 0x393d40, metal = 0x525858, edge = 0x767b76, trim = 0x987651;
  k.box(53, 5, 53, 0,-4,0,stone,1).box(50, .35, 50, 0,1,0,0xb1a393,1);
  for (let i=0; i<9; i++) k.box(18,.32,1.1,0,1.03-i*.28,25.5+i,stone,1);

  // Only the front of each embossed detail is exposed.
  const relief = new THREE.SphereGeometry(1, 5, 5, 0, Math.PI);
  function emboss(color,x,y,z,w,h,d,angle=0) {
    k.add(relief.clone().scale(w,h,d).rotateZ(angle).translate(x,y,z),color);
  }
  function panel(w, h, y, z) {
    k.box(w,.15,.21,0,y,z,edge).box(w,.15,.21,0,y+h,z,edge);
    for (const s of [-1,1]) k.box(.15,h,.21,s*w/2,y,z,edge);
  }
  // Four groups of three linked piers, with one free-standing pier behind each.
  for (let side=0; side<4; side++) k.sub(0,1.35,0,side*tau/4, () => {
    for (const x of [-10,0,10]) k.sub(x,0,20,0, () => pier(x===0,side));
    k.sub(10,0,10,0, () => pier(false,side+1));
    k.box(25.3,6.6,5.3,0,27,20,metal).box(25.6,.33,5.6,0,33.6,20,edge);
    for (const s of [-1,1]) k.sub(0,0,20,s<0?Math.PI:0, () => {
      for (let i=-2; i<=2; i++) k.sub(i*5,27,2.68,0, () => {
        panel(4.55,5.9,.28,0);
        emboss(dark,0,3.2,.02,1.9,2.35,.18);
        emboss(edge,0,3.2,.15,1.6,1.9,.15);
        emboss(metal,0,3.2,.24,1.44,1.73,.18);
        if (i%2) k.box(.4,2.9,.24,0,1.75,.45,edge).box(2,.4,.24,0,3.4,.45,edge);
        else {
          emboss(edge,0,3.7,.43,.55,.78,.35);
          emboss(edge,0,2.44,.39,1.16,.65,.33);
        }
      });
    });
  });

  function pier(crowned, variant) {
    k.box(5.9,5.6,5.9,0,0,0,stone,1).box(5.15,24.5,5.15,0,5.5,0,dark);
    for (const y of [5.5,6,26.6]) k.box(5.6,.25,5.6,0,y,0,y===26.6?trim:metal);
    if (!crowned) k.cyl(2.6,2.8,.36,0,30,0,edge,8).cyl(1,1,.35,0,30.36,0,trim,8);
    for (let f=0; f<4; f++) k.sub(0,0,0,f*tau/4, () => {
      panel(4.65,4.7,.36,2.96);
      k.box(4.25,4.26,.14,0,.65,2.99,0x988675);
      for (const s of [-1,1]) k.box(.34,20.4,.45,s*2.38,6.2,2.55,metal);
      panel(4.2,6,6.5,2.6);
      for (let j=-1;j<=1;j++) {
        const y = j===0?10.9:10;
        emboss(edge,j*1.18,y,2.78,.42,.55,.3);
        emboss(metal,j*1.18,y-1.62,2.75,.67,1.28,.47,j*.18);
      }
      // Robed relief figures with alternating sceptres and halos.
      const s = (variant+f)%2 ? 1 : -1;
      k.sub(0,0,2.58,0, () => {
        slab(k,metal,[[-1.65,13],[1.65,13],[1.13,19.6],[1.65,21.9],[0,22.7],[-1.65,21.9],[-1.13,19.6]],1.36);
        emboss(trim,0,24,.08,1.46,1.6,.3);
        emboss(edge,0,23.7,.56,.84,1.18,.7);
        k.box(1.65,.45,1.25,0,24.54,.51,metal);
        for (const j of [-1,0,1]) k.beam([j*1.12,13,.7],[j*.55,19.8,.7],.14,edge);
        k.beam([-s*1.44,21.6,.57],[-s*1.36,19.8,.9],.41,edge)
          .beam([-s*1.36,19.8,.9],[s*.58,20.8,1.05],.35,edge)
          .beam([s*1.56,14,.87],[s*1.56,23,.87],.13,trim)
          .beam([s*1.22,21.8,.55],[s*1.56,20,.92],.39,edge);
      });
    });
  }
}

export function heroes(k) {
  const frame = 0x687780;
  k.cyl(12,12.5,2,0,-1,0,stone,48,1).cyl(7,8,.65,0,1,0,frame,32);
  // The square glass core twists and narrows. Continuous ribs project beyond the crown.
  const point = (i,j) => {
    const t = i/16, a = t*1.24, w = 2.05+2.65*(1-t)**1.6;
    const x = (j/3-1)*w;
    return [x*Math.cos(a)+w*Math.sin(a),1.65+49*t,w*Math.cos(a)-x*Math.sin(a)];
  };
  for (let s=0;s<4;s++) k.sub(0,0,0,s*tau/4, () => {
    for (let i=0;i<16;i++) {
      for (let j=0;j<6;j++) {
        const a=point(i,j), b=point(i+1,j), c=point(i,j+1), d=point(i+1,j+1);
        k.quads([[c,a],[d,b]], [0xbacbd0,0xa7bac4,0xd1d7d6][(i+j+s)%3]);
        k.beam(a,b,j%3 ? .046 : .093,frame,5).beam(a,c,.052,frame,5);
        if (i===15) k.beam(b,d,.08,frame).beam(b,[b[0],b[1]+(j%2?1.3:2),b[2]],.076,frame);
      }
    }
    for (let j=0;j<6;j++) {
      const a=point(0,j);
      k.beam([a[0]*1.42,1,7],point(2,j),.1,frame);
    }
  });
  k.sub(0,50.58,0,1.24,()=>k.box(4.1,.08,4.1,0,0,0,frame));
  k.cyl(.045,.09,4,0,50,0,frame,8);
}

export function aragvians(k) {
  const marble=0xe0d7c7, cut=0xa99b86;
  k.cyl(14,14.35,2.1,4.8,-1.48,4,stone,48,1);
  slab(k,marble,[[-1.65,.61],[1.65,.61],[3.1,21.3],[-3.4,25.1]],2.08);
  // Incised helmet and wing motifs on both faces.
  for (const s of [-1,1]) k.sub(0,0,0,s<0?Math.PI:0, () => {
    const line = p => p.slice(1).forEach(([x,y],i) => k.beam([...p[i],1.05],[x,y,1.05],.053,cut));
    line([[-1.9,6],[-.8,9],[-1.44,10.5],[-1.7,12],[-1.1,13.6],[.5,14.5],[1.3,16.2],[1.65,19.8]]);
    line([[-1.1,9.7],[.2,10.2],[.4,11.7],[1.5,10.2],[2,8.1]]);
    for (let j=0;j<4;j++) line([[-.9+j*.32,11.3],[-.45+j*.3,12.9],[2.48,15.5-j*.58]]);
  });
  for (let i=0;i<25;i++) k.box(.16,.26,1.85,-1.71-i*.052,1.4+i*.88,0,cut);
  k.sub(10.25,0,8.65,-1.52, () => {
    slab(k,marble,[[-5.4,.6],[5.4,.6],[6.1,7.1],[1.3,5],[-3,4.3],[-6.15,4.5]],3);
    for (const s of [-1,1]) k.sub(0,0,0,s<0?Math.PI:0, () => {
      for (let j=-3;j<=3;j++) {
        const x=j*1.41, h=3.56+.16*j;
        oval(k,stone,x,h,1.54,.42,.47,.25);
        k.beam([x,h-.34,1.53],[x-.48,1.08,1.57],.31,stone)
          .beam([x-.48,1.08,1.57],[x+.52,.94,1.57],.2,stone)
          .beam([x+.45,1.45,1.65],[x+.87,h+.64,1.65],.071,cut);
      }
    });
  });
  k.cyl(1.1,.48,.35,0,.61,5,bronze,20).cyl(.9,.95,.09,0,.96,5,0x302b27,20);
}

// Horses face local -X. The king's horse stands, Saint George's rears.
function equestrian(k, rider) {
  const saint=rider==='george', david=rider==='david';
  const metal=saint?gold:bronze, high=saint?glint:patina, low=saint?ochre:0x334442;
  const body=(...args)=>oval(k,metal,...args);
  const limb=points=>sweep(k,metal,points);
  const rise=saint ? .54 : 0;
  const chest=2.75+rise, rump=2.75-rise;
  body(0,2.75,0,2.28,.89,.84,-rise*.6);
  body(1.35,rump,0,1.06,1.05,.87);
  body(-1.38,chest,0,.99,1.06,.86);
  limb([[-1.23,chest,0,.85,.78],[-1.73,chest+.91,0,.87,.69],
    [-2.23,chest+1.64,0,.66,.54],[-2.77,chest+1.85,0,.45,.42]]);
  body(-2.75,chest+1.53,0,.54,.68,.46,-.41);
  limb([[-2.8,chest+1.64,0,.44],[-3.17,chest+1.12,0,.34],[-3.45,chest+.84,0,.31]]);
  body(-3.4,chest+.84,0,.37,.31,.34);
  for (let i=0;i<10;i++) {
    const t=i/9;
    oval(k,low,-2.65+1.76*t,chest+2.23-1.21*t*t,0,.23,.25,.22,-t);
  }
  for (const s of [-1,1]) {
    limb([[-2.7,chest+1.98,s*.24,.15],[-2.88,chest+2.53,s*.31,.018]]);
    oval(k,low,-3.04,chest+1.65,s*.395,.094,.079,.048);
    k.beam([-3.21,chest+.86,s*.32],[-2.57,chest+1.94,s*.45],.046,high)
      .beam([-3.21,chest+.86,s*.32],[-1.92,chest+.19,s*.82],.042,low)
      .beam([-1.92,chest+.19,s*.82],[-.64,4.18,.58],.045,low);
    const z=s*.47, h=saint ? .52 : 0, x=2.15+s*.21;
    if (david && s>0) {
      // The near hind hoof swings forward under the belly.
      limb([[1.36,rump,z,.61],[.95,2.04,z,.41],[1.36,1.12,z,.22],[.59,.64,z,.14],[.49,.4,z,.19]]);
      body(.46,.31,z,.24,.17,.21,.93);
    } else {
      limb([[1.36,rump,z,.61],[1.04,rump-.67,z,.43],[x-.38,1.05-h*.55,z,.24],
      [x,.32,z,.15],[x-.07,.13,z,.22]]);
      body(x-.13,.14,z,.31,.17,.24);
    }
    if (saint) {
      limb([[-1.46,chest,z,.46],[-2.59,3.81+s*.15,z,.29],[-3.49,3.27+s*.35,z,.14],[-3.67,3.01+s*.35,z,.19]]);
      body(-3.72,2.99+s*.35,z,.26,.16,.2,.72);
    } else {
      if (david && s>0) {
        limb([[-1.46,2.76,z,.43],[-1.78,2.12,z,.36],[-2.84,2.28,z,.22],
          [-2.89,1.47,z,.14],[-2.8,1.19,z,.18]]);
        body(-2.76,1.06,z,.25,.17,.21,1.07);
      } else {
        const u=-1.33+s*.23;
        limb([[-1.5,2.74,z,.42],[u-.19,1.79,z,.31],[u,1.34,z,.23],[u+.23,.43,z,.14],[u+.14,.14,z,.21]]);
        body(u+.08,.14,z,.29,.15,.24);
      }
    }
    // Saddlecloth, bent knee and boot.
    oval(k,low,.18,2.96,s*.76,.99,.78,.18);
    limb([[.12,3.69,s*.41,.38],[-.88,3.15,s*.94,.31],[-.53,2.16,s*.99,.18]]);
    body(-.7,2.13,s*.99,.39,.16,.2);
  }
  if (david) {
    sweep(k,low,[[2.05,3.18,0,.23],[2.56,2.92,0,.26],[2.64,2.1,0,.34],[2.79,1.68,0,.08]]);
  } else limb([[2.09,rump+.34,0,.25],[2.96,rump+.39,0,.23],[3.43,rump+.12,0,.19],
    [3.56,rump-.98,0,.24],[3.93,rump-1.27,0,.07]]);
  limb([[.07,3.28,0,.73,.72],[.06,4.06,0,.49,.58],[-.12,4.95,0,.58,.83],[-.22,5.26,0,.33]]);
  body(-.28,5.68,0,.45,.57,.44);
  body(-.67,5.63,0,.16,.13,.11);
  oval(k,high,-.23,5.98,0,.51,.37,.49);
  oval(k,low,-.51,5.42,0,.32,.33,.39);
  k.cyl(.52,.55,.1,-.23,5.99,0,high,14);
  if (saint) {
    limb([[-.08,4.97,.65,.24],[-.22,4.39,.94,.21],[-.64,4.18,.73,.15]]);
    limb([[-.12,4.98,-.65,.27],[.24,5.35,-.89,.21],[.16,5.89,-.94,.16]]);
    k.beam([1.34,7.42,-.94],[-3.63,.84,-.94],.064,high,8)
      .beam([.89,7.23,-.94],[1.28,6.93,-.94],.064,high);
    // Wind-blown mantle and the dragon coiled under the horse.
    sweep(k,high,[[.21,5.16,0,.1,.53],[1.22,5.78,0,.13,.62],[2.33,5.46,.22,.15,.76],
      [2.87,4.67,.28,.21,.9],[3.87,4.91,.4,.04,1.08]]);
    sweep(k,ochre,[[3.09,1.56,.3,.02],[3.43,.52,0,.13],[2.45,-.28,0,.32,.73],[1.18,-.12,0,.37,.86],
      [-.6,.17,0,.54],[-2.43,-.15,-.35,.38],[-3.54,.17,-.85,.27],[-3.64,.85,-.94,.21]]);
    body(-3.54,.94,-.94,.56,.25,.31,.32);
    for (const s of [-1,1]) {
      k.sub(0,0,s*.37,0,()=>slab(k,gold,[[-1.61,.22],[-2.11,1.75],[-.96,1.49],[.05,.39]],.17));
      k.beam([-3.86,1,-.94+s*.16],[-4.15,1.46,-.94+s*.33],.07,gold);
    }
  } else if (david) {
    // Bent elbow, raised index finger and the roll held across the reins.
    limb([[-.11,4.94,-.62,.32],[-.93,5.48,-1.03,.23],[-1.14,6.45,-1.13,.15]]);
    body(-1.16,6.56,-1.13,.21,.23,.17);
    k.beam([-1.23,6.58,-1.17],[-1.29,6.99,-1.17],.062,high,8)
      .beam([-1.18,6.5,-1.06],[-1.35,6.67,-.87],.073,metal);
    limb([[-.1,4.95,.63,.32],[.05,4.28,.99,.24],[-.71,4.2,.69,.16]]);
    body(-.73,4.21,.69,.21,.16,.18);
    k.beam([-1.24,4.22,.52],[-.3,4.24,.87],.095,high,10);
    sweep(k,low,[[.08,5.18,0,.16,.65],[.64,4.91,0,.2,.88],[.91,3.91,0,.2,.85],[1.4,3.41,0,.12,.69]]);
    for(const side of [-1,1]) {
      oval(k,low,-.57,5.79,side*.24,.11,.048,.09);
      k.beam([-.3,5.95,side*.39],[-.12,5.44,side*.47],.055,high);
      k.beam([-.4,5.03,side*.66],[-.65,4.67,0],.047,high);
    }
    oval(k,low,-.62,5.32,0,.24,.32,.28);
    k.cyl(.42,.46,.23,-.23,6.07,0,high,14).cyl(.07,.07,.25,-.23,6.29,0,high,8);
    for(let i=0;i<10;i++) k.cyl(.018,.095,.18,-.23+.36*Math.cos(i*tau/10),6.28,.36*Math.sin(i*tau/10),high,6);
  } else {
    limb([[-.1,4.96,-.6,.32],[-.31,5.94,-.84,.23],[-.47,6.88,-.84,.15]]);
    body(-.5,7.08,-.84,.18,.34,.13,.19);
    limb([[0,4.95,.65,.31],[.22,4.18,.89,.23],[.12,3.56,1.03,.16]]);
    k.beam([.11,3.88,1.05],[.23,1.28,1.05],.095,high,8)
      .beam([-.19,3.43,1.05],[.48,3.43,1.05],.075,high);
    sweep(k,low,[[.22,5.16,0,.15,.62],[.76,3.82,0,.17,.95],[.82,2.1,0,.22,1.06]]);
  }
}

// Dighomi, Marshal Gelovani Avenue (41.76156 N, 44.76862 E).
// Profile reference https://equestrianstatue.org/wp-content/uploads/2016/04/IMG_0154-2-419x630-1.jpeg
export function davidTheBuilder(k) {
  // The front faces +Z. Only the sides flare, keeping the inscription vertical.
  slab(k,0x687477,[[-1.53,-1],[1.53,-1],[2.19,6.25],[-2.19,6.25]],6.1,1);
  k.box(3.2,.21,5.7,0,6.25,0,0x87908b).box(2.45,.12,5.28,0,6.46,0,bronze);
  write(k,'დავით აღმაშენებელი','#232926','',0,5.01,3.065,3.85,.46);
  write(k,'DAVID THE BUILDER','#232926','',0,4.54,3.065,3.47,.35,'Georgia');
  k.sub(0,6.58,.22,Math.PI/2,()=>equestrian(k,'david'));
}

export function gorgasali(k) {
  k.box(9,6.2,5.7,0,-2,0,stone,1).box(8.5,1.98,5.25,0,4.2,0,0xd2cbbb,1)
    .box(7.4,.45,3.6,0,6.18,0,0x655f58);
  k.sub(0,6.63,0,0,()=>equestrian(k,'vakhtang'));
}

export function freedom(k) {
  k.cyl(9.4,9.8,1.8,0,-.9,0,stone,40,1).cyl(7.6,7.9,.7,0,.9,0,0xc6bfb0,36,1)
    .cyl(5.8,6,.7,0,1.6,0,stone,32,1).cyl(3.6,4.4,4.6,0,2.3,0,0xb7a58e,12,1)
    .cyl(1.5,1.9,22,0,6.9,0,0xd7d0c6,32);
  for (let i=0;i<11;i++) k.cyl(1.92-i*.036,1.92-i*.036,.045,0,6.9+i*2,0,0xaaa296,32);
  k.lathe([[1.52,0],[1.93,.22],[2.15,1.56],[2.46,1.83],[2.46,2],[1.3,2]],0,28.9,0,gold,32)
    .cyl(1.29,1.37,1.8,0,30.9,0,stone,32).cyl(1.55,1.48,.26,0,32.7,0,ochre,32);
  for (let i=0;i<4;i++) k.sub(0,0,0,i*tau/4,()=>{
    for (const s of [-1,1]) {
      oval(k,ochre,s*1.51,29.84,1.56,.76,.76,.37);
      k.add(new THREE.TorusGeometry(.59,.127,6,18).translate(s*1.51,29.84,1.86),glint);
      oval(k,gold,s*1.51,29.84,1.93,.24,.24,.16);
    }
  });
  k.sub(0,33.13,0,0,()=>equestrian(k,'george'));
}

export function victory(k) {
  for (let i=0;i<5;i++) k.box(13-1.85*i, i?1:4,13-1.85*i,0,i?i:-3,0,stone,1);
  const metal=0x56534e, edge=0x777169;
  sweep(k,metal,[[.8,4.95,0,1.91,1.56],[.16,7.95,0,1.76,1.48],[-.56,11,0,1.42,1.21],
    [-.42,13.6,0,1.68,1.24],[0,15.2,0,1.36,1.08],[0,18.4,0,1.99,1.29],[0,19.12,0,.74,.7]],16);
  for (let i=-2;i<=2;i++) k.beam([.8+i*.58,5.09,1.27-Math.abs(i)*.13],[-.54+i*.46,11,1.08-Math.abs(i)*.1],.125,edge);
  oval(k,metal,0,20.13,0,1.08,1.43,1.1);
  oval(k,edge,0,20.08,.66,.84,1.14,.69);
  oval(k,metal,0,20.97,.09,1.21,.71,1.19);
  oval(k,metal,0,20,1.32,.13,.25,.16);
  for (const s of [-1,1]) {
    oval(k,metal,s*.35,20.29,1.27,.23,.065,.053);
    oval(k,edge,s*.87,17.97,.81,.89,.74,.64);
  }
  sweep(k,metal,[[-1.33,18.36,0,.86],[-2.82,19.8,0,.69],[-3.52,21.56,.26,.58],
    [-3.6,23.22,.6,.53],[-3.18,24.48,.84,.34]]);
  oval(k,metal,-3.12,24.64,.85,.55,.54,.45);
  k.beam([-4.43,25.26,.86],[-.58,23.69,.86],.092,bronze);
  for (let i=0;i<5;i++) for (const s of [-1,1])
    oval(k,patina,-2.33+i*.36,24.4-i*.145+s*.21,.87,.39,.105,.16,s*.62-.4);
  sweep(k,metal,[[1.41,18.32,0,.83],[2.48,20.67,.18,.68],[2.67,23.04,.52,.54],[2.6,25.37,.84,.4]]);
  oval(k,metal,2.6,25.56,.84,.57,.58,.5);
  // Broad ribbon loops back from the raised hand, behind the shoulders.
  sweep(k,metal,[[2.49,25.61,.6,.26,1.07],[4.91,25.42,-.13,.23,1.04],[6.4,23.73,-.89,.18,1.1],
    [6.25,21.32,-1.73,.17,1.19],[4.21,19.42,-2.09,.2,1.25],[.13,18.67,-2.04,.23,1.15],
    [-3.5,17.6,-1.74,.36,1.16],[-5,18.04,-1.61,.14,1.02]],12);
}

// Small works of public art near the metro, located from OSM sculpture nodes.
// These use simplified silhouettes, including the group in Avlabari Square.
export function stationArt(k) {
  const dark=0x423d35;
  function bust(y,coat,hat=false) {
    sweep(k,coat,[[0,y,0,.2,.16],[0,y+.26,0,.35,.21],[0,y+.34,0,.29,.19],[0,y+.42,0,.12,.12]]);
    oval(k,bronze,0,y+.55,.025,.155,.21,.17);
    oval(k,dark,0,y+.68,-.014,.17,.12,.18);
    oval(k,bronze,0,y+.54,.185,.035,.064,.046);
    if(hat) k.cyl(.19,.22,.14,0,y+.7,0,dark).box(.32,.04,.17,0,y+.69,.16,dark);
  }
  // Isani bust, and the seated figure beside the northern station entrance.
  k.at(1708.56,4819.32,1.48).box(1.6,.8,1.6,0,-.42,0,stone,1)
    .box(.72,1.36,.72,0,.38,0,0x686361,1).box(.46,.27,.045,0,1.13,.36,0xb19862);
  bust(1.74,bronze);
  k.at(-1619.43,667.96,-1.7).box(2.5,.76,2.6,0,-.36,0,stone,1)
    .box(1.28,.65,.89,0,.4,-.25,0x756c61,1);
  bust(1.44,patina);
  sweep(k,patina,[[0,1.53,-.03,.24],[0,1.24,.08,.32,.26],[0,1.12,.38,.36,.39],[0,.56,.46,.42,.3]]);
  for(const e of [-1,1]) {
    oval(k,bronze,e*.2,.5,.66,.13,.11,.26);
    sweep(k,bronze,[[.27*e,1.7,0,.085],[.36*e,1.33,.16,.08],[.18*e,1.27,.45,.07]]);
  }
  k.at(-363.41,4236.17,-2.6);
  k.cyl(3.65,3.85,.88,0,-.52,0,stone,32,1);
  k.cyl(.1,.22,3.9,0,.36,-.88,dark)
    .lathe([[0,0],[1.8,.04],[1.5,.25],[.64,.57],[0,.62]],0,4.2,-.88,bronze,24);
  for(const [x,z,a,h,w] of [[-1.88,.1,-.38,1.98,.29],[-.59,1,.17,2.13,.28],
    [.9,.92,-.12,1.94,.37],[1.7,-.66,.42,1.84,.3]]) {
    k.sub(x,.36,z,a,q=>{
      for(const e of [-1,1]) {
        sweep(q,dark,[[e*.16,.09,e*.08,.1],[e*.15,.52,0,.115],[e*.14,h-.99,0,.145]]);
        oval(q,dark,e*.16,.09,e*.08+.075,.12,.1,.23);
        sweep(q,bronze,[[e*w,h-.48,0,.11],[e*(w+.1),h-.8,.06,.095],[e*w,h-.99,.23,.074]]);
      }
      sweep(q,bronze,[[0,h-1.18,0,w,.22],[0,h-.9,0,w+.025,.255],[0,h-.53,0,.23]]);
      bust(h-.76,bronze,x<0);
      if(x< -1) q.box(.48,.4,.24,-.44,.58,.19,dark);
    });
  }
}

// The Tiger and the Youth by Elguja Amashukeli, Marshal Gelovani Avenue (41.7399 N, 44.7702 E).
// The figures follow a frontal photograph: `at` turns its pixels into metres above the plinth.
// The front looks north, with the youth on the east side.
export const tigerSpot = [-4147.6,-1096.3], tigerTurn = Math.PI*195/180;
const tigerRing = r => Array.from({length:32}, (_,i) => [tigerSpot[0]+r*Math.cos(i*tau/32), tigerSpot[1]+r*Math.sin(i*tau/32)]);
export const tigerClear = tigerRing(11.5);
// Low clipped bushes along the two paths, and small trees behind the plaza.
export const tigerTrees = [[-4157,-1079,-4139,-1079,7,.4],[-4155,-1075,-4140,-1075,5,.45],[-4156,-1066,-4138,-1066,6,.4],[-4152,-1061,-4136,-1061,5,.45],[-4133,-1105,-4131,-1086,6,.55]];
export const tigerWall = (x,z) => {
  const dx=x-tigerSpot[0], dz=z-tigerSpot[1], c=Math.cos(tigerTurn), s=Math.sin(tigerTurn);
  return Math.abs(dx*c-dz*s)<2.35 && Math.abs(dx*s+dz*c)<1.45;
};
export function tigerAndYouth(k, T) {
  const [X,Z]=tigerSpot, sand=0xd2b078, dark=0x5f5a55, metal=0x76746e, deep=0x4f514e, pale=0x8b8880, H=5.6, U=.00335;
  k.at(0,0,0,0);
  // Pale plaza and dark paving in a cross, laid on the slope.
  const lay=(rows,lift,color)=>k.quads(rows.map(r=>r.map(([x,z])=>[x,T.at(x,z)+lift,z])),color,1);
  const loop=r=>{ const a=tigerRing(r); return [...a,a[0]]; };
  lay([.01,1.4,2.8,4.2,5.6,7,8.4,9.8,11.3].map(loop).reverse().map(r=>r.slice().reverse()),.08,0xcdb98e);
  const c=Math.cos(tigerTurn), s=Math.sin(tigerTurn), world=(u,w)=>[X+u*c+w*s,Z-u*s+w*c];
  const panel=(u0,u1,w0,w1)=>lay([0,1,2,3,4,5,6].map(i=>[0,1,2,3,4].map(j=>world(u0+(u1-u0)*j/4,w0+(w1-w0)*i/6))),.15,dark);
  panel(-2,2,1,6.4); panel(-2,2,-6.4,-1); panel(2,6,-1.1,1.1); panel(-6,-2,-1.1,1.1);
  for (const [x,z,dx,dz] of [[-4151.6,-1109.5,-.17,-.98],[-4160.6,-1099.9,-.98,-.12]])
    for (let i=0;i<6;i++) for (const e of [-1,1]) { const u=x+dx*i*2.1-dz*e*1.95, v=z+dz*i*2.1+dx*e*1.95; oval(k,0x5e7a35,u,T.at(u,v)+.38,v,.62,.55,.62); }
  const y=T.at(X,Z)+.12;
  k.at(X,Z,tigerTurn,y);
  // Sandstone block, a little wider below, with the poem in two raised columns on the long sides.
  k.box(4,H+1.2,2.1,0,-1.2,0,sand,1).box(4.14,3.7,2.24,0,-1.2,0,sand,1);
  for (const side of [0,Math.PI]) k.sub(0,0,0,side,()=>{
    for (const e of [-1,1]) {
      k.box(1.72,H-.35,.1,e*.93,.1,1.1,0xc9a469,1);
      for (let r=0;r<19;r++) for (let j=0,u=-.74;u<.66;j++) { const w=.1+.13*((r*7+j*5)%4)/3; k.box(w,.13,.035,e*.93+u+w/2,.36+r*.265,1.15,sand); u+=w+.05; }
    }
  });
  k.box(3.85,.42,1.75,0,H,0,0x6c6c66).box(2.55,.2,1.5,.6,H+.42,0,0x6c6c66);
  const base=H+.5, at=(px,py)=>[(px-945)*U,base+(1140-py)*U];
  // Points are [px, py, z, radius px, depth px].
  const limb=(points,color=metal)=>{
    const p=points.map(([px,py,z,r,d])=>[...at(px,py),z,r*U,(d??r)*U]), thick=Math.max(...points.map(q=>q[3]))>40, out=[];
    // Heavy limbs get a rounded path with one more section between every two.
    p.forEach((q,i)=>{ out.push(q); const n=p[i+1]; if(!thick || !n) return; const a=p[i-1] ?? q, b=p[i+2] ?? n; out.push(q.map((v,j)=>(9*(v+n[j])-a[j]-b[j])/16)); });
    sweep(k,color,out,thick ? 16 : 8);
  };
  const lump=(px,py,z,w,h,d,turn=0,color=metal)=>{ const [x,v]=at(px,py); oval(k,color,x,v,z,w*U,h*U,d*U,turn); };
  // ---- Youth ----
  limb([[600,935,0,95,130],[540,850,0,100,125],[465,750,0,88,115],[425,640,0,102,130],[410,530,0,108,165],[440,435,0,90,190],[480,385,0,45,90]]);
  for (const e of [-1,1]) { lump(478,535,e*.24,45,62,70,.25,pale); for (let i=0;i<3;i++) lump(505-i*2,625+i*52,e*.12,26,26,42,.2); }
  limb([[480,410,0,55],[520,360,0,52],[548,320,0,50]]);
  lump(560,300,0,62,88,64,-.08); lump(585,350,0,36,38,42); lump(622,318,0,13,24,14,.3); lump(606,356,0,22,8,26,0,deep);
  for (const e of [-1,1]) { lump(600,292,e*.13,20,9,20,0,deep); lump(560,315,e*.21,16,24,8); }
  for (const e of [-1.4,0,1.4]) limb([[630,250,e*.1,22],[575,228,e*.13,36],[500,232,e*.13,42],[435,232+e*8,e*.12,34],[398,222+e*14,e*.12,10]],pale);
  limb([[545,262,.13,34],[480,285,.15,38],[420,315,.1,30]],pale); limb([[545,262,-.13,34],[480,285,-.15,38],[420,315,-.1,30]],pale);
  lump(505,262,0,85,58,66);
  // Near arm across to the tiger's elbow, far arm bent up against its jaw.
  limb([[425,425,.52,72],[520,430,.62,72],[640,462,.66,58],[760,455,.64,62],[880,415,.6,47],[985,385,.58,36]]);
  lump(1050,385,.6,62,42,44,-.35); for (let i=0;i<4;i++) limb([[1030+i*22,350+i*9,.66,15],[1075+i*18,385+i*10,.72,16],[1105+i*10,425+i*8,.66,12]]);
  limb([[480,470,-.5,66],[620,560,-.58,62],[740,600,-.6,56],[810,612,-.58,48],[842,520,-.52,46],[868,410,-.42,36],[885,340,-.3,38]]);
  // Near leg stretched along the plinth, far leg folded under.
  limb([[560,900,.22,108,95],[700,890,.36,112,88],[850,885,.42,88,80],[985,925,.44,66],[1090,985,.46,74],[1180,1060,.46,46],[1235,1098,.46,40]]);
  limb([[1210,1090,.46,42],[1310,1112,.5,34,48],[1400,1130,.52,16,46]]);
  limb([[590,930,-.2,100,90],[740,950,-.4,88,80],[900,1000,-.46,66],[800,1070,-.4,52],[650,1105,-.3,48],[540,1160,-.2,24,40]]);
  lump(645,1105,.1,46,72,60,-.3);
  // Cloth round the waist, blown back.
  limb([[660,815,.1,14,120],[560,830,.12,36,140],[430,850,.1,42,135],[330,870,.05,40,110],[250,875,0,16,80]],pale);
  limb([[600,880,0,52,130],[470,905,0,52,120],[340,925,0,40,100],[245,935,0,24,72]]);
  // ---- Tiger ----
  limb([[1220,985,0,70,100],[1330,1000,0,95,130],[1420,930,0,95,135],[1450,810,0,105,120],[1455,680,0,110,112],[1440,560,0,122,130],[1390,440,0,140,160],[1310,330,0,135,165],[1210,240,0,112,140],[1110,215,0,100,115],[1040,225,0,70,90]]);
  for (let i=0;i<6;i++) for (const e of [-1,1]) limb([[1290+i*11,440+i*30,e*.3,10],[1340+i*8,430+i*29,e*.41,17],[1400+i*5,405+i*30,e*.43,10]],pale);
  limb([[1300,200,0,26,60],[1410,330,0,22,50],[1500,480,0,20,40],[1548,640,0,18,34],[1535,800,0,16,34],[1480,930,0,12,30]],pale);
  // Head with an open mouth.
  lump(1000,215,0,112,92,92,.2); lump(905,240,0,72,55,62,.45); lump(868,238,0,26,20,34,.6,deep);
  limb([[1040,300,0,50,72],[960,328,0,34,58],[895,322,0,20,42]]); lump(930,290,0,48,18,50,-.12,0x23292a);
  for (const e of [-1,1]) { limb([[1010,140,e*.22,34,20],[1035,100,e*.26,24,14],[1040,84,e*.26,6]]); lump(908,172,e*.2,18,22,14,.4,deep); lump(912,160,e*.19,28,10,18,.6,pale); lump(985,250,e*.24,60,50,26); lump(882,292,e*.09,7,22,7,0,0xb9b4a6); }
  for (const e of [-1,0,1]) for (let i=0;i<3;i++) limb([[1070+i*8,125+i*42,e*.28,20],[1150,120+i*40-Math.abs(e)*-14,e*.33,30],[1240,115+i*42,e*.34,28],[1318-i*28,88+i*48,e*.3,12]],i%2 ? metal : pale);
  // Forelegs: the near paw rests on the youth's forearm.
  for (const e of [1,-1]) {
    limb([[1300,280,e*.42,88],[1235,330,e*.56,98],[1215,420,e*.62,74],[1130,478,e*.68,58],[1000,460,e*.72,50],[890,432,e*.74,46],[830,428,e*.74,34]]);
    for (let i=0;i<4;i++) limb([[850,395+i*25,e*.82,18],[805,390+i*25,e*.84,20],[780,398+i*25,e*.78,12]]);
  }
  for (const e of [1,-1]) {
    limb([[1400,960,e*.28,120,90],[1270,880,e*.42,118,85],[1130,830,e*.46,86,74],[1050,850,e*.46,62],[1045,940,e*.42,48],[1010,1040,e*.4,40]]);
    limb([[1040,1050,e*.4,38,48],[950,1085,e*.4,32,50],[880,1100,e*.4,18,44]]);
  }
  limb([[1330,1080,.62,22],[1100,1128,.72,24],[850,1125,.74,27],[745,1100,.72,29],[712,1035,.7,29],[750,1008,.68,28],[790,1030,.68,24],[772,1052,.68,12]]);
  k.at(0,0,0,0);
}
