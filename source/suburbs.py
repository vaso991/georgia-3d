# Everything outside the base map's rectangle, from the city archive, the completed-buildings register and OpenStreetMap.
import numpy as np,shapely,collections
from shapely import STRtree
import floors,nb_an
IN=shapely.box(-11640,-9990,11640,9990)
KIND={'motorway':'major','trunk':'major','primary':'major','secondary':'medium','tertiary':'medium','residential':'minor','unclassified':'minor','living_street':'minor','road':'minor','service':'service','track':'path','path':'path','footway':'path','steps':'path','pedestrian':'path','cycleway':'path','bridleway':'path'}
def roads(ways,box):
  zone=shapely.difference(box,IN); out=[]
  for c,t,_ in ways:
    k=KIND.get(t.get('highway','').replace('_link','')) or ('rail' if t.get('railway')=='rail' else None)
    if not k or len(c)<2 or t.get('tunnel')=='yes': continue
    g=shapely.LineString(c)
    if IN.contains(g) or not g.intersects(zone): continue
    g=shapely.intersection(g,zone)
    if g.is_empty or g.geom_type not in('LineString','MultiLineString'): continue
    p={'k':k}
    if t.get('name'): p['n']=t['name']; p['en']=t.get('name:en') or t.get('int_name') or t['name']
    out.append((g,p,False))
  return out
def buildings(P,arch,ways,box):
  st=collections.Counter(); zone=box; have=STRtree([q for q,_ in P]); base=np.array([q for q,_ in P],dtype=object); out=[]; kept=[]
  C=[]; G,F=floors.load(arch)
  for g,f in zip(G,F): C.append((g,round(f*3.1+1,1),3))
  for c,t,cl in ways:
    if cl and 'building' in t and len(c)>3:
      g=shapely.make_valid(shapely.Polygon(c))
      try: n=float(t.get('building:levels',''))
      except ValueError: n=0
      C.append((g,round(n*3.1+1,1) if 1<=n<=45 else (7.2 if g.area<250 else 5.5 if g.area>900 else 10.3),0 if 1<=n<=45 else 2))
  grid=collections.defaultdict(list)
  for g,h,e in C:
    c=g.centroid
    if g.is_empty or IN.contains(c) or not zone.contains(c): continue
    if g.geom_type!='Polygon': g=max([q for q in getattr(g,'geoms',[]) if q.geom_type=='Polygon'],key=lambda q:q.area,default=None)
    if g is None or g.area<10: continue
    if any(shapely.intersection(base[i],g).area>.15*g.area for i in have.query(g,predicate='intersects')): st['already there']+=1; continue
    k=(int(c.x//80),int(c.y//80)); nb=[q for a in(-1,0,1) for b in(-1,0,1) for q in grid[(k[0]+a,k[1]+b)] if q.intersects(g)]
    if sum(shapely.intersection(q,g).area for q in nb)>.2*g.area: st['same building in both sources']+=1; continue
    grid[k].append(g); out.append((g,dict(h=h,mh=0.,e=e))); st['added, archive' if e==3 else 'added, OpenStreetMap']+=1
  return P+out,st
