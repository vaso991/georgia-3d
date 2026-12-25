# Makes streets and buildings agree: widths follow the space between the houses, nothing stands on a carriageway, loose ends are joined.
import numpy as np,shapely,collections,math
from shapely import STRtree
MIN=[.85,.7,.55,.7,.3,1.];LOW=[3.,2.6,1.6,1.25,.35,1.5]   # share of the normal half width that must stay, and never less than this (half width, m)
polys=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and not q.is_empty]
def segs(c): return shapely.linestrings(np.stack([c[:-1],c[1:]],1))
def fix(P,R,ht,seen,sc,hide,log=print):
  """P [(polygon, props)], R road rows, seen = tree-ready array of outlines in the newest map release"""
  st=collections.Counter()
  P=[(q,p) for q,p in P if not any((q.centroid.x-h[0])**2+(q.centroid.y-h[1])**2<h[2]**2 for h in hide)]
  # mapped canopies become open roofs
  B=np.array([shapely.make_valid(q) for q,_ in P],dtype=object); bt=STRtree(B); rf=seen[np.isin(sc,['roof','carport'])]; a,b=bt.query(rf,predicate='intersects'); x=shapely.area(shapely.intersection(rf[a],B[b]))/np.maximum(shapely.area(B[b]),1)
  for j in set(b[x>.6]): q,p=P[j]; h=max(p['h'],4.2); P[j]=(q,{**p,'h':h,'mh':h-.7}); st['open canopies']+=1
  # --- 1 join ends that stop just short of another street
  car=[i for i,r in enumerate(R) if r[0]<4]; ls=np.array([shapely.LineString(R[i][2]) for i in car],dtype=object); t=STRtree(ls); bt=STRtree([q for q,_ in P])
  for n,i in enumerate(car):
    for q in(0,-1):
      r=R[i]
      if r[6]&(2 if q==0 else 4) or r[4][q]: continue
      p=shapely.Point(r[2][q]); js=[j for j in t.query(p,predicate='dwithin',distance=6) if j!=n]
      if not js: continue
      ds=[ls[j].distance(p) for j in js]
      if min(ds)<.6: continue
      j=js[int(np.argmin(ds))]; l=ls[j]; s=l.project(p); a=l.interpolate(s); o=R[car[j]]; k=int(np.argmin(np.hypot(*(np.asarray(o[2])-[a.x,a.y]).T)))
      if o[4][k]: st['end near a bridge, left']+=1; continue
      if len(bt.query(shapely.LineString([p,a]),predicate='intersects')): st['end behind a building, left']+=1; continue
      e=np.asarray(r[2][q])-np.asarray(r[2][1 if q==0 else -2]); v=np.array([a.x-p.x,a.y-p.y]); 
      if e@v<.1*np.hypot(*e)*np.hypot(*v): st['end of a lane running alongside, left']+=1; continue
      h=float(ht(a.x,a.y)); ins=0 if q==0 else len(r[2])
      r[2]=np.insert(r[2],ins,[a.x,a.y],axis=0); r[3]=np.insert(r[3],ins,h); r[4]=np.insert(r[4],ins,False); r[7]=np.insert(r[7],ins,False); st['ends joined']+=1
  # --- 2 real passages: lanes, footpaths and sidings stop at the walls of buildings that are on the newest map; streets win over older or guessed ones
  B=np.array([shapely.make_valid(q) for q,_ in P],dtype=object); bt=STRtree(B); ar=shapely.area(B); sb=STRtree(seen); a,b=sb.query(B,predicate='intersects') if 0 else bt.query(seen,predicate='intersects')
  cov=np.zeros(len(B)); np.add.at(cov,b,shapely.area(shapely.intersection(seen[a],B[b]))); cur=cov/np.maximum(ar,1)>.5
  out=[]
  for r in R:
    c=np.asarray(r[2]); l=shapely.LineString(c); r[2]=c
    if r[0]<3: out.append(r); continue
    hit=[j for j in bt.query(l,predicate='intersects') if (cur[j] or r[0]>3) and P[j][1]['mh']<2.5]; hit=[j for j in hit if shapely.length(shapely.intersection(l,B[j]))>.1]
    if not hit: out.append(r); continue
    ss=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; fl=np.asarray(r[4]).astype(bool); iv=[]
    U=shapely.unary_union(B[hit]); sg=segs(c); top=max(P[j][1]['h'] for j in hit)
    for k in np.where(shapely.intersects(sg,U))[0]:
      if (fl[k] or fl[k+1]) and (r[0]!=4 or r[3][k]>float(ht(*c[k]))+top-1): continue
      x=shapely.intersection(sg[k],U); p0=c[k]
      for g in getattr(x,'geoms',[x]):
        if g.geom_type=='LineString' and g.length>.02:
          u,v=sorted(math.hypot(q[0]-p0[0],q[1]-p0[1]) for q in (g.coords[0],g.coords[-1])); iv.append((ss[k]+u,ss[k]+v))
    iv.sort(); mg=[]
    for u,v in iv:
      if mg and u-mg[-1][1]<1.5: mg[-1][1]=max(mg[-1][1],v)
      else: mg.append([u,v])
    iv=[q for q in mg if q[1]-q[0]>.3]
    if not iv: out.append(r); continue
    st['passages under buildings, '+['','','','lanes','paths','rail'][r[0]]]+=len(iv); iv.sort(); keep=[];x=0
    for u,v in iv:
      if u-x>2.5: keep.append((x,u))
      x=max(x,v)
    if ss[-1]-x>2.5: keep.append((x,ss[-1]))
    for u,v in keep:
      m=(ss>u+.05)&(ss<v-.05); s2=np.r_[u,ss[m],v]; c2=np.c_[np.interp(s2,ss,c[:,0]),np.interp(s2,ss,c[:,1])]; ii=np.where(m)[0]; z=lambda q:np.r_[bool(q[0]) if u==0 else False,np.asarray(q)[ii],bool(q[-1]) if v==ss[-1] else False]
      out.append([r[0],r[1],c2,np.interp(s2,ss,r[3]),z(r[4]),r[5],(r[6]&1)|(r[6]&2 if u==0 else 0)|(r[6]&4 if v==ss[-1] else 0),z(r[7])])
  R=out
  # --- 3 clear the carriageway: cut or remove what still stands on it
  zone=[];cls=[]
  for r in R:
    if r[0]==4: continue
    c=r[2]; fl=np.asarray(r[4]).astype(bool); hw=r[5]/2; low=min(hw,max(LOW[r[0]],hw*MIN[r[0]]))+.35; s=segs(c); gd=~(fl[:-1]|fl[1:])
    zone+=list(shapely.buffer(s[gd],low,quad_segs=2)); cls+=[r[0]]*int(gd.sum())
    br=np.where(~gd)[0]
    for k in br: zone.append(shapely.buffer(s[k],hw+.3,quad_segs=2)); cls.append(10+min(r[3][k],r[3][k+1]))
  zone=np.array(zone,dtype=object);cls=np.array(cls); a,b=bt.query(zone,predicate='intersects'); by=collections.defaultdict(list)
  for u,v in zip(a,b): by[v].append(u)
  N=[]
  for j,(q,p) in enumerate(P):
    if j not in by or p['mh']>2.5: N.append((q,p)); continue
    zs=by[j]; c=q.centroid
    zs=[k for k in zs if cls[k]<10 or float(ht(c.x,c.y))+p['h']>cls[k]-10-1.2]
    if not zs: N.append((q,p)); continue
    g=shapely.difference(B[j],shapely.unary_union(zone[zs]))
    if B[j].area-g.area<.05: N.append((q,p)); continue
    g=shapely.buffer(shapely.buffer(g,-.6,join_style='mitre'),.6,join_style='mitre') # no slivers
    ps=[x for x in polys(shapely.make_valid(shapely.simplify(g,.12))) if x.area>7]; left=sum(x.area for x in ps)/ar[j]
    if not ps or left<(.45 if cur[j] else .6): st['buildings removed from a street'+(' (on the newest map)' if cur[j] else '')]+=1; continue
    st['buildings trimmed']+=1
    for x in ps: N.append((shapely.geometry.polygon.orient(x),p))
  # --- 4 width at every point = the room there is
  B=np.array([shapely.make_valid(q) for q,_ in N],dtype=object); bt=STRtree(B); solid=np.array([p['mh']<2.5 for _,p in N]); nar=0;tot=0
  for r in R:
    c=r[2]; hw=r[5]/2; low=min(hw,max(LOW[r[0]],hw*MIN[r[0]])); s=segs(c); fl=np.asarray(r[4]).astype(bool); i,j=bt.query(s,predicate='dwithin',distance=hw+.3); o=solid[j]; i,j=i[o],j[o]; d=np.full(len(s),hw)
    if len(i): np.minimum.at(d,i,np.maximum(low,shapely.distance(s[i],B[j])-.15))
    d[fl[:-1]|fl[1:]]=hw; w=np.minimum(np.r_[d,hw],np.r_[hw,d]); ln=np.hypot(*np.diff(c,axis=0).T)
    # corners flare the ribbon, so leave room for that
    for k in range(1,len(w)): w[k]=min(w[k],w[k-1]+ln[k-1]*.09)
    for k in range(len(w)-2,-1,-1): w[k]=min(w[k],w[k+1]+ln[k]*.09)
    nar+=float((ln*(np.minimum(w[:-1],w[1:])<hw-.2)).sum()); tot+=ln.sum(); r.append(np.clip(np.floor(w*2*8),4,255).astype(np.uint8))
  st['km narrowed to fit']=round(nar/1000); log('road fix',dict(st)); return N,R
