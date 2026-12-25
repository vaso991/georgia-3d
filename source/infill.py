# Adds buildings that the city archive or OpenStreetMap maps but the base map lacks, only inside neighbourhoods that are still built up.
import collections,numpy as np,shapely
from shapely import STRtree
import floors,nb_an
def big(g): return g if g.geom_type=='Polygon' else max([q for q in getattr(g,'geoms',[]) if q.geom_type=='Polygon'],key=lambda q:q.area,default=shapely.Polygon())
def apply(P,arch,new,ways,roads,parks,bounds):
  st=collections.Counter(); M=np.array([shapely.make_valid(q) for q,_ in P],dtype=object); t=STRtree(M); mc=STRtree(shapely.centroid(M)); mh=np.array([p['h'] for _,p in P])
  W={'major':5,'medium':3.5,'minor':1.6}; R=[(l,W[p['k']]) for l,p,_ in roads if p['k'] in W]; rt=STRtree([l for l,_ in R])
  plots=[s for s,ty,k,y in nb_an.plots(new) if nb_an.kind(ty)!='house' and s.area<30000]; pt=STRtree(plots)
  G,F=floors.load(arch); C=[(g,round(f*3.1+1,1),3) for g,f in zip(G,F)]
  for c,tt,cl in ways:
    if cl and 'building' in tt and len(c)>3:
      g=shapely.make_valid(shapely.Polygon(c))
      try: n=float(tt.get('building:levels',''))
      except ValueError: n=0
      C.append((g,round(n*3.1+1,1) if 1<=n<=45 else 0,0 if 1<=n<=45 else 2))
  gs=np.array([c[0] for c in C],dtype=object); i,j=t.query(gs,predicate='intersects'); cov=np.bincount(i,shapely.area(shapely.intersection(gs[i],M[j])),len(gs))/np.maximum(shapely.area(gs),1)
  miss=np.where(cov<.02)[0]; gt=STRtree(shapely.centroid(gs[miss])); out=[]; added=[]; tree=None; grid=collections.defaultdict(list)
  for n in np.argsort([c[2]!=3 for c in C],kind='stable'):
    g,h,e=C[n]
    if cov[n]>.55: continue
    c=g.centroid
    if not(bounds[0]+40<c.x<bounds[1]-40 and bounds[2]+40<c.y<bounds[3]-40): continue
    near=mc.query(c,predicate='dwithin',distance=60); nn=len(near); mm=len(gt.query(c,predicate='dwithin',distance=60))
    if nn<9 or mm>.4*nn or g.area>900: st['not in a standing neighbourhood']+=1; continue
    if len(pt.query(c,predicate='within')): st['plot rebuilt since 2020']+=1; continue
    q=g; nb=[M[k] for k in t.query(g.buffer(.3),predicate='intersects')]
    cell=(int(c.x//60),int(c.y//60)); nb+=[a for dx in(-1,0,1) for dz in(-1,0,1) for a in grid[(cell[0]+dx,cell[1]+dz)] if a.intersects(g)]
    if nb: q=big(shapely.difference(g,shapely.unary_union(nb).buffer(.15,join_style=2)).buffer(-.9,join_style=2).buffer(.9,join_style=2))
    rr=[R[k][0].buffer(R[k][1]) for k in rt.query(q,predicate='dwithin',distance=5)] if not q.is_empty else []
    if rr: q=big(shapely.difference(q,shapely.unary_union(rr)))
    if q.is_empty or q.area<14 or q.area<.35*g.area*(1-cov[n]): st['no room']+=1; continue
    if not h: h=float(np.median(mh[near])) ; h=min(h,8)
    if cov[n]>.02: h=min(h,10)
    q=shapely.simplify(q,.25)
    if not q.is_valid or q.geom_type!='Polygon': continue
    grid[cell].append(q); out.append((q,dict(h=h,mh=0.,e=e))); st['whole buildings added' if cov[n]<.02 else 'missing wings and annexes added']+=1
  return P+out,st
