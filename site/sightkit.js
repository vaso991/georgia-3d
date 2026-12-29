// Shared helpers for the models of well-known buildings (sights.js, sights2.js, sights3.js).
import * as THREE from 'three';
import {turning,pane} from './mirtskhulava.js';

export const PI=Math.PI, TAU=PI*2;
export const STONE=1, ROOF=2, BRICK=3, BAND=4, GLASS=5;
export const ink=0x23292e, glazing=0x3a4b55, concrete=0xc2beb4, white=0xefede6, steel=0x9aa3a8, gold=0xd9a62e;

// ---- Helpers ----
// Highest and lowest ground under an outline.
export const top=(T,ring)=>Math.max(...ring.map(p=>T.at(...p))), foot=(T,ring)=>Math.min(...ring.map(p=>T.at(...p)));
// A rectangle in the frame of k.at(x,z,a), from u0,v0 to u1,v1.
export const rect=(x,z,a,u0,v0,u1,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v]);
export const disc=(x,z,r,n=20)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*TAU/n),z+r*Math.sin(i*TAU/n)]);
export const shape=p=>new THREE.Shape(p.map(q=>new THREE.Vector2(...q)));
// A wall slab with the outline [z,y], w wide around x.
export const prism=(k,outline,w,x,c,m)=>k.add(new THREE.ExtrudeGeometry(shape(outline),{depth:w,bevelEnabled:false}).rotateY(-PI/2).translate(x+w/2,0,0),c,m);
// A slab with the outline [x,y], d deep, its front at z.
export const plate=(k,outline,d,z,c,m)=>k.add(new THREE.ExtrudeGeometry(shape(outline),{depth:d,bevelEnabled:false}).translate(0,0,z-d),c,m);
// The four sides of a block L by W: fn(kit,length,distance,side), +z outward. Sides: south, east, north, west.
export const around=(k,L,W,fn,sides=[0,1,2,3])=>{ for(const i of sides) k.sub(0,0,0,i*PI/2,q=>fn(q,i%2 ? W : L,(i%2 ? L : W)/2,i)); return k; };
// n things along a length.
export const row=(l,step,fn)=>{ const n=Math.max(1,Math.round(l/step)), s=l/n; for(let i=0;i<n;i++) fn((i+.5-n/2)*s,i,s,n); };
export const posts=(l,step,fn)=>{ const n=Math.max(1,Math.round(l/step)); for(let i=0;i<=n;i++) fn((i/n-.5)*l,i,n); };
// Curved surface: f(u,v) for u,v in 0..1; seen from the side where u runs right and v runs down.
export const sheet=(k,f,n,m,c,mat)=>k.quads(Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>f(i/n,j/m))),c,mat);
export const noise=(a,b)=>{ const s=Math.sin(a*127.1+b*311.7)*43758.5453; return s-Math.floor(s); };
export const bush=(k,x,y,z,r,c=0x4f6b3c)=>k.add(new THREE.IcosahedronGeometry(r,1).scale(1,.85,1).translate(x,y+r*.6,z),c);


// The outline moved outward (d>0) or inward (d<0).
export const grow=(ring,d)=>{ const s=turning(ring), n=ring.length; return ring.map((p,i)=>{
  const a=ring[(i+n-1)%n], b=ring[(i+1)%n], u=[p[0]-a[0],p[1]-a[1]], v=[b[0]-p[0],b[1]-p[1]], lu=Math.hypot(...u) || 1, lv=Math.hypot(...v) || 1;
  const nx=s*(u[1]/lu+v[1]/lv), nz=-s*(u[0]/lu+v[0]/lv), q=Math.max(.5,(nx*nx+nz*nz)/2); return [p[0]+nx/q*d,p[1]+nz/q*d]; }); };
// A sloping surface from ring a at height ya to ring b at height yb, seen from outside and above.
export const slope=(k,a,ya,b,yb,c,m)=>{ const o=turning(a)>0 ? r=>[...r].reverse() : r=>r, line=(r,y)=>o([...r,r[0]].map(p=>[p[0],y,p[1]])); return k.at(0,0,0,0).quads([line(b,yb),line(a,ya)],c,m); };
// Every wall of an outline with the kit standing at its middle, +z outward: fn(kit,length,index).
export const sides=(k,ring,y,fn,min=0)=>{ k.edges(ring,(x,z,l,a,i)=>{ if(l>=min) fn(k.at(x,z,a,y),l,i); }); return k; };
// Upright ribs and level bands in front of a wall at z.
export const ribs=(k,l,y,h,step,w,d,z,c,m)=>posts(l-w,step,u=>k.box(w,h,d,u,y,z,c,m));
export const bands=(k,l,y,h,n,t,d,z,c,m)=>{ for(let i=0;i<=n;i++) k.box(l,t,d,0,y+i*h/n-t/2,z,c,m); };
// Dark windows drawn flat on a wall: columns by step, rows at the given heights [y,h,w,arched].
export const windows=(k,l,step,z,rows,c=ink,frame)=>row(l,step,u=>{ for(const [y,h,w,round] of rows) { if(round) k.arch(w,h,u,y,z+.05,c); else pane(k,w,h,u,y,z+.05,c,GLASS); if(frame!==undefined) k.box(w+.5,.16,.26,u,y-.16,z+.1,frame); } });
// A band round an outline, standing out from it: its face, top and underside.
export const hoop=(k,ring,y,h,out,c,m)=>{ const o=grow(ring,out), n=turning(ring)>0 ? r=>[...r].reverse() : r=>r, line=(r,t)=>n([...r,r[0]].map(p=>[p[0],t,p[1]])); return k.at(0,0,0,0).quads([line(ring,y+h),line(o,y+h),line(o,y),line(ring,y)],c,m); };
// An onion dome of radius r standing on y.
export const onion=(k,x,y,z,r,c)=>k.lathe([[.72,0],[.96,.32],[1,.62],[.84,1.05],[.42,1.5],[.14,1.95],[0,2.3]].map(([a,b])=>[a*r,b*r]),x,y,z,c,14,ROOF);
// The outline with every corner cut twice, so that it looks round.
export const rounded=ring=>{ for(let t=0;t<2;t++) ring=ring.flatMap((p,i)=>{ const q=ring[(i+1)%ring.length], m=f=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]; return [m(.25),m(.75)]; }); return ring; };
