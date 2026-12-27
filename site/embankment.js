// Embankment walls of the Mtkvari. Lines and parapet kinds come from street photographs (research/road-surface),
// heights from source/ground.py: vertical concrete, a coping, and a parapet about a metre high.
import {walls} from './data/river.js';

const face=[.44,.415,.37], damp=[.35,.335,.295], stain=[.2,.2,.17], coping=[.55,.525,.475], stone=[.6,.57,.51], metal=[.52,.5,.42];

// The walls as pieces of up to 6 m in square cells: [ends, land side, heights, water, parapet kind, seed].
export function wallCells(size) {
  const cells=new Map();
  for(const [,land,p,gaps,kinds] of walls) {
    let kind=kinds[0][0], next=1, n=0;
    for(let i=5;i<p.length;i+=5) {
      const a=p.slice(i-5,i), b=p.slice(i,i+5), l=Math.hypot(b[0]-a[0],b[1]-a[1]); if(l<.05) continue;
      while(next<kinds.length && Math.hypot(kinds[next][1]-a[0],kinds[next][2]-a[1])<Math.max(12,l)) kind=kinds[next++][0];
      const pieces=Math.max(1,Math.round(l/6));
      for(let j=0;j<pieces;j++) {
        const at=t=>a.map((v,k)=>v+(b[k]-v)*t), A=at(j/pieces), B=at((j+1)/pieces), x=(A[0]+B[0])/2, z=(A[1]+B[1])/2;
        let open=false; for(let g=0;g<gaps.length;g+=4) { // steps or a path go through here
          const ex=gaps[g+2]-gaps[g], ez=gaps[g+3]-gaps[g+1], L=ex*ex+ez*ez, t=((x-gaps[g])*ex+(z-gaps[g+1])*ez)/L;
          if(L<1600 && t>-.05 && t<1.05 && Math.abs((x-gaps[g])*ez-(z-gaps[g+1])*ex)/Math.sqrt(L)<4) open=true;
        }
        const key=Math.floor(x/size)+','+Math.floor(z/size); if(!cells.has(key)) cells.set(key,[]);
        cells.get(key).push([A,B,land,open ? -1 : kind,n++]);
      }
    }
  }
  return cells;
}
export function buildWalls(list,onRoad) {
  const P=[], C=[], M=[];
  const quad=(a,b,c,d,col,mat=0,l=1,h=1)=>{ for(const [p,u,v] of [[a,0,0],[b,l,0],[c,l,h],[a,0,0],[c,l,h],[d,0,h]]) { P.push(...p); C.push(...col); M.push(mat,u,v); } };
  for(const [A,B,land,kind,n] of list) {
    const l=Math.hypot(B[0]-A[0],B[1]-A[1]), dx=(B[0]-A[0])/l, dz=(B[1]-A[1])/l, nx=-dz*land, nz=dx*land;
    // u metres along, v metres inland, h metres above the pavement
    const at=(u,v,h)=>{ const t=u/l; return [A[0]+dx*u+nx*v,A[2]+(B[2]-A[2])*t+h,A[1]+dz*u+nz*v]; };
    const bar=(u0,u1,v0,v1,h0,h1,col)=>{
      quad(at(u0,v0,h0),at(u1,v0,h0),at(u1,v0,h1),at(u0,v0,h1),col); quad(at(u0,v1,h0),at(u1,v1,h0),at(u1,v1,h1),at(u0,v1,h1),col);
      quad(at(u0,v0,h1),at(u1,v0,h1),at(u1,v1,h1),at(u0,v1,h1),col);
      for(const u of [u0,u1]) quad(at(u,v0,h0),at(u,v1,h0),at(u,v1,h1),at(u,v0,h1),col);
    };
    // h metres above the river on the face of the wall, v metres in front of it
    const foot=(u,h,v=0)=>{ const p=at(u,-.12-v,0); p[1]=A[3]+(B[3]-A[3])*u/l+h; return p; };
    quad(foot(0,-2),foot(l,-2),foot(l,.35),foot(0,.35),stain); quad(foot(0,.35),foot(l,.35),foot(l,.8),foot(0,.8),damp);
    quad(foot(0,.8),foot(l,.8),at(l,-.12,-.1),at(0,-.12,-.1),face);
    quad(foot(0,.35,.02),foot(.07,.35,.02),at(.07,-.14,-.12),at(0,-.14,-.12),stain); // joint between the pours
    bar(0,l,-.25,.55,-.12,.12,coping);
    if(kind<0 || onRoad((A[0]+B[0])/2,(A[1]+B[1])/2)) continue;
    if(kind===2) { for(const h of [.4,.7,1]) bar(0,l,.08,.14,h-.05,h,metal); for(let u=0;u<l-.1;u+=l/3) bar(u,u+.08,.06,.16,.1,1,metal); continue; }
    if(kind===1) { bar(0,l,0,.28,.1,.88,stone); bar(0,l,-.05,.33,.88,.98,coping); continue; }
    bar(0,.45,-.03,.35,.1,1.02,stone); // a post, then balusters or a solid panel in turn
    bar(.45,l,-.02,.34,.86,1,coping);
    if(n%3===2) bar(.45,l,.05,.27,.1,.86,stone);
    else { bar(.45,l,.02,.3,.1,.22,stone); const k=Math.max(2,Math.round((l-.45)/.34)); for(let i=0;i<k;i++) { const u=.45+(l-.45)*(i+.5)/k; bar(u-.075,u+.075,.085,.235,.22,.86,stone); } }
  }
  return {pos:new Float32Array(P),col:new Float32Array(C),mat:new Float32Array(M)};
}
