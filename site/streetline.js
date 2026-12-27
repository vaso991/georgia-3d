// Light band over the street chosen in the search. It is a separate see-through ribbon, so the road surfaces stay as they are.
import * as THREE from 'three';

export function streetLine(scene) {
  let meshes=null;
  function clear() { if(!meshes) return; for(const m of meshes) { scene.remove(m); m.material.dispose(); } meshes[0].geometry.dispose(); meshes=null; }
  function show(roads) {
    clear(); if(!roads?.length) return;
    let n=0, quads=0; for(const r of roads) { n+=r.m; quads+=r.m-1; }
    const pos=new Float32Array(n*6), side=new Float32Array(n*4), half=new Float32Array(n*2), index=new Uint32Array(quads*6); let v=0, q=0;
    for(const r of roads) for(let i=0;i<r.m;i++) {
      const a=Math.max(0,i-1)*3, b=Math.min(r.m-1,i+1)*3; let x=r.c[b]-r.c[a], z=r.c[b+2]-r.c[a+2]; const l=Math.hypot(x,z)||1; x/=l; z/=l;
      for(const s of [-1,1]) { pos.set([r.c[i*3],r.c[i*3+1]+.5,r.c[i*3+2]],v*3); side.set([-z*s,x*s],v*2); half[v]=(r.wv[i]/8 || r.w)/2; v++; }
      if(i) { index.set([v-4,v-3,v-2,v-3,v-1,v-2],q); q+=6; }
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('aSide',new THREE.BufferAttribute(side,2)); g.setAttribute('aHalf',new THREE.BufferAttribute(half,1)); g.setIndex(new THREE.BufferAttribute(index,1));
    // The full band where the street is in view, and a faint one through buildings and hills.
    meshes=[[.36,true],[.16,false]].map(([opacity,depthTest],i)=>{
      const m=new THREE.MeshBasicMaterial({color:0xffb52e,transparent:true,opacity,depthTest,depthWrite:false,side:THREE.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});
      m.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aSide;attribute float aHalf;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat away=distance(cameraPosition,position);transformed.xz+=aSide*max(aHalf,away*.0026);transformed.y+=away*.0006;'); };
      m.customProgramCacheKey=()=>'streetline'; const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.renderOrder=5+i; scene.add(mesh); return mesh;
    });
  }
  return {show,clear};
}

/** Where to look from so that all points fit the free part of the screen: {x, z, d, polar, az}.
 *  `free` is [left, top, right, bottom] of that part, from -1 to 1. */
export function fitView(points,cam,az,free,height,polar=.72) {
  let X=0,Z=0,best=null; const n=points.length/3;
  for(let i=0;i<points.length;i+=3) { X+=points[i]; Z+=points[i+2]; } X/=n; Z/=n;
  let xx=0,xz=0,zz=0; for(let i=0;i<points.length;i+=3) { const x=points[i]-X,z=points[i+2]-Z; xx+=x*x; xz+=x*z; zz+=z*z; }
  // Turn a long street along the longer side of the screen, by the smaller of the two possible turns.
  const run=Math.atan2(2*xz,xx-zz)/2, T=Math.tan(cam.fov*Math.PI/360), W=(free[2]-free[0])*cam.aspect, H=free[3]-free[1];
  const long=Math.hypot(xx-zz,2*xz)/(xx+zz||1)>.6; if(long) { let a=W>H ? -run : -run+Math.PI/2; a+=Math.PI*Math.round((az-a)/Math.PI); az=a; }
  const s=Math.sin(az), c=Math.cos(az), sp=Math.sin(polar), cp=Math.cos(polar); let y0=height(X,Z);
  let x=X, z=Z, far=0; for(let i=0;i<points.length;i+=3) far=Math.max(far,Math.hypot(points[i]-X,points[i+2]-Z)); let d=Math.max(300,far*3.5); // on the ground: right = (c,-s), away from the eye = (-s,-c)
  for(let k=0;k<12;k++) {
    let l=1e9,r=-1e9,t=1e9,b=-1e9;
    for(let i=0;i<points.length;i+=3) {
      const px=points[i]-x, py=points[i+1]-y0, pz=points[i+2]-z, right=px*c-pz*s, away=-px*s-pz*c, depth=Math.max(1,d+away*sp-py*cp);
      const u=right/(depth*T*cam.aspect), v=-(away*cp+py*sp)/(depth*T); if(u<l) l=u; if(u>r) r=u; if(v<t) t=v; if(v>b) b=v;
    }
    const grow=Math.max((r-l)/(free[2]-free[0]),(b-t)/H);
    const mx=((l+r)-(free[0]+free[2]))/2*d*T*cam.aspect, my=-((t+b)-(free[1]+free[3]))/2*d*T/cp;
    x+=mx*c-my*s; z+=-mx*s-my*c; d=Math.min(20000,Math.max(170,d*Math.max(.4,Math.min(2.5,grow)))); y0=height(x,z);
  }
  return {x,z,d,polar,az};
}
