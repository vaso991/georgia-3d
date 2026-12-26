// Local lookup for walking collisions and clearance above storefronts.
import {markets} from './data/markets.js';
const cells=new Map(), key=(x,z)=>Math.floor(x/48)*10000+Math.floor(z/48);
for(const [,x,z,a,w] of markets) {
  const wall=[x,z,Math.sin(a),Math.cos(a),w/2];
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    const id=key(x+48*i,z+48*j);
    if(!cells.has(id)) cells.set(id,[]);
    cells.get(id).push(wall);
  }
}
export function marketWall(x,z,margin=0) {
  const nearby=cells.get(key(x,z));
  if(!nearby) return false;
  for(const [X,Z,s,c,r] of nearby) {
    const u=x-X,v=z-Z,d=u*s+v*c;
    if(d>=-.1-margin && d<=.34+margin && Math.abs(u*c-v*s)<r+margin) return true;
  }
  return false;
}

// These aprons drape over terrain without removing roads or footpaths.
export const marketPaving=markets.filter(r=>r[13]>0).map(([,x,z,a,w,,,,,,,,,depth])=>{
  const s=Math.sin(a), c=Math.cos(a), r=w/2+.05;
  return [9,[[-r,0],[r,0],[r,depth],[-r,depth]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c])];
});
