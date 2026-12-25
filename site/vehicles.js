import * as THREE from 'three';

// Retain just the driving surface for each segment, excluding bridge walls,
// junction caps and piers. Keep overpasses separate from the streets below.
export function recordSurface(r, i, positions, indices, start, ox, oz) {
  if (r.k > 2) return;
  r.deck ??= new Array(r.m - 1);
  const p = new Float32Array((indices.length - start) * 3);
  for (let j = start, k = 0; j < indices.length; j++) {
    const a = indices[j] * 3;
    p[k++] = positions[a] + ox;
    p[k++] = positions[a+1];
    p[k++] = positions[a+2] + oz;
  }
  r.deck[i] = p;
}

export function surfaceHeight(r, segment, x, z) {
  // An axle can already be on the following segment when the centre isn't.
  for (const offset of neighbours) {
    const p = r.deck[segment + offset];
    if (!p) continue;
    for (let i=0; i<p.length; i+=9) {
      const dx=x-p[i], dz=z-p[i+2];
      const bx=p[i+3]-p[i], bz=p[i+5]-p[i+2], cx=p[i+6]-p[i], cz=p[i+8]-p[i+2];
      const det=bx*cz-bz*cx;
      if (Math.abs(det)<1e-7) continue;
      const u=(dx*cz-dz*cx)/det, v=(dz*bx-dx*bz)/det;
      if (u>=-.0001 && v>=-.0001 && u+v<=1.0001)
        return p[i+1]+u*(p[i+4]-p[i+1])+v*(p[i+7]-p[i+1]);
    }
  }
  return NaN;
}
// Index only the cells containing crossings. Pick the uppermost road at
// ground level, ignoring elevated through traffic over an intersection.
export function crossingSampler(roads,crossings) {
  const cells=new Map(), key=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
  for(const [x,z] of crossings) cells.set(key(x,z),[]);
  for(const r of roads) if(r.deck) for(let i=0;i<r.m-1;i++) {
    const x=r.c[i*3], z=r.c[i*3+2];
    for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++)
      cells.get(key(x+32*a,z+32*b))?.push([r,i]);
  }
  return (cx,cz,x,z,ground)=>{
    let top=-Infinity;
    for(const [r,i] of cells.get(key(cx,cz))) {
      const y=surfaceHeight(r,i,x,z);
      if(y>top && Math.abs(y-ground)<1.2) top=y;
    }
    return Number.isFinite(top) ? top+.035 : ground+.48;
  };
}

const neighbours=[0,-1,1,-2,2];
const forward=new THREE.Vector3(), side=new THREE.Vector3(), up=new THREE.Vector3();

// Fit a plane through four tyre contacts, retaining a right-handed basis
// when travelling in reverse. Local +Z is the front of the car.
export function fitCar(matrix,r,i,x,z,dx,dz,width,height,length) {
  return seatCar(matrix,(X,Z)=>surfaceHeight(r,i,X,Z),x,z,dx,dz,width,height,length);
}
// Rest four wheels on any surface, given as a height at each position.
export function seatCar(matrix,surface,x,z,dx,dz,width=1,height=1,length=1) {
  const a=1.34*length, b=.78*width;
  const fx=dx*a, fz=dz*a, sx=dz*b, sz=-dx*b;
  const fl=surface(x+fx-sx,z+fz-sz), fr=surface(x+fx+sx,z+fz+sz);
  const bl=surface(x-fx-sx,z-fz-sz), br=surface(x-fx+sx,z-fz+sz);
  const y=(fl+fr+bl+br)*.25;
  if (!Number.isFinite(y) || Math.abs(fl+br-fr-bl)>.48) return false;
  forward.set(dx,(fl+fr-bl-br)/(4*a),dz).normalize();
  side.set(dz,(fr+br-fl-bl)/(4*b),-dx);
  up.crossVectors(forward,side).normalize();
  side.crossVectors(up,forward);
  matrix.makeBasis(side.multiplyScalar(width),up.multiplyScalar(height),forward.multiplyScalar(length));
  matrix.setPosition(x,y+.01,z);
  return true;
}

// One instanced mesh. Part numbers separate paint, glass, rubber, rims,
// headlamps, tail lamps and trim from the per-instance paint colour.
export function carShape(detail=true) {
  const p=[], parts=[];
  function add(g,part) {
    if(g.index) g=g.toNonIndexed();
    p.push(...g.attributes.position.array);
    for(let j=0;j<g.attributes.position.count;j++) parts.push(part);
  }
  function box(w,h,d,x,y,z,part) {
    add(new THREE.BoxGeometry(w,h,d).translate(x,y,z),part);
  }
  function ring(y,w,back,front,cut) {
    return [[-w+cut,y,back],[w-cut,y,back],[w,y,back+cut],[w,y,front-cut],
      [w-cut,y,front],[-w+cut,y,front],[-w,y,front-cut],[-w,y,back+cut]];
  }
  function band(a,b,part) {
    for(let i=0;i<8;i++) {
      const j=(i+1)%8;
      p.push(...a[i],...b[i],...b[j],...a[i],...b[j],...a[j]);
      parts.push(part,part,part,part,part,part);
    }
  }
  const skirt=ring(.18,.81,-2.08,2.08,.18), waist=ring(.49,.89,-2.16,2.16,.16);
  const belt=ring(.89,.86,-2.09,2.04,.18), sill=ring(.95,.82,-1.81,1.18,.13);
  const glass=ring(1.42,.67,-1.14,.52,.12), roof=ring(1.49,.59,-1.02,.45,.08);
  band(skirt,waist,6); band(waist,belt,0); band(belt,sill,0);
  band(sill,glass,1); band(glass,roof,0);
  for(let i=1;i<7;i++) {p.push(...roof[0],...roof[i+1],...roof[i]);parts.push(0,0,0);}
  for(const s of [-1,1]) {
    box(.41,.14,.075,s*.56,.73,2.11,4);
    box(.47,.16,.08,s*.54,.72,-2.13,5);
    if(detail) {
      box(.16,.1,.24,s*.914,.99,.84,6);
      box(.065,.51,.074,s*.75,1.18,-.32,6);
      for(const z of [-.65,.62]) box(.04,.04,.17,s*.864,.81,z,3);
    }
    for(const z of [-1.34,1.34]) {
      add(new THREE.CylinderGeometry(.325,.325,.23,detail?12:6).rotateZ(Math.PI/2).translate(s*.79,.325,z),2);
      if(detail) add(new THREE.CylinderGeometry(.197,.197,.025,10).rotateZ(Math.PI/2).translate(s*.91,.325,z),3);
    }
  }
  // Contact shade follows the same fitted plane as the tyres.
  add(new THREE.PlaneGeometry(2.26,4.68).rotateX(-Math.PI/2).translate(0,.018,0),7);
  box(.72,.19,.07,0,.66,2.15,6);
  if(detail) {
    box(1.49,.09,.08,0,.36,2.08,6);
    box(1.35,.04,.09,0,.44,-2.13,6);
    for(const s of [-1,1]) {
      box(.27,.047,.076,s*.57,.788,2.122,3);
      box(.17,.12,.07,s*.65,.69,-2.15,5);
      for(const z of [-1.34,1.34])
        add(new THREE.CylinderGeometry(.089,.089,.03,8).rotateZ(Math.PI/2).translate(s*.92,.325,z),6);
    }
  }
  if(detail) for(const s of [-1,1]) box(.44,.105,.06,0,.485,s*2.16,3);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('part',new THREE.Float32BufferAttribute(parts,1));
  g.computeVertexNormals();
  return g;
}
