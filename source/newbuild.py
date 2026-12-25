# Updates the model from the city's register of completed buildings (2020-2026). Heights set here are estimates.
# e code: 10 + (year-2000), or 10 when the year is missing.
import math,collections,numpy as np,shapely
from shapely import STRtree
from shapely import affinity
from nb_an import plots,kind
SKIP=('reabil','zegli','damxmare','avtosadgom','rekon','demont')
def footprint(s,cov,cap,d):
  r=s.minimum_rotated_rectangle; k=math.sqrt(min(cov*s.area,cap)/r.area)
  c=s.representative_point() if not s.contains(s.centroid) else s.centroid; r=affinity.scale(r,k,k,origin='centroid'); m=r.centroid
  g=shapely.intersection(affinity.translate(r,c.x-m.x,c.y-m.y),s.buffer(-d))
  if g.geom_type!='Polygon': g=max(getattr(g,'geoms',[g]),key=lambda q:q.area)
  return g
def apply(P,path,bounds):
  st=collections.Counter(); L=[];seen=set()
  for s,t,k,y in plots(path):
    w=shapely.set_precision(s,1).wkb; c=s.centroid
    if w in seen: st['repeat record']+=1; continue
    seen.add(w)
    if not(bounds[0]+50<c.x<bounds[1]-50 and bounds[2]+50<c.y<bounds[3]-50): st['outside the model']+=1; continue
    L.append((s,t,k,y))
  G=np.array([q for q,_ in P],dtype=object); tr=STRtree(G); ar=shapely.area(G); info=[]; ref=collections.defaultdict(list)
  for s,t,k,y in L:
    ix=tr.query(s,predicate='intersects'); a=shapely.area(shapely.intersection(G[ix],s)) if len(ix) else np.array([])
    on=sorted([(a[n],int(i)) for n,i in enumerate(ix) if a[n]>.5*ar[i] and a[n]>20],reverse=True); info.append((on,float(a.sum())/s.area))
    if on and P[on[0][1]][1]['e']==0: ref[(kind(t),k)].append((s.centroid.x,s.centroid.y,P[on[0][1]][1]['h']))
  med={k:float(np.median([r[2] for r in v])) for k,v in ref.items()}
  def height(K,k,s): # nearby completed buildings of the same class with a recorded height, else the class median
    if K=='multi' and k in(0,1): k=2
    c=s.centroid; v=sorted((math.hypot(x-c.x,z-c.y),h) for x,z,h in ref.get((K,k),[])); n=[h for d,h in v[:5] if d<1500]
    h=float(np.median(n)) if len(n)>=3 else med.get((K,k),7.2); return round(max(1,round((h-1)/3.1))*3.1+1,1)
  gone=set();new=[];ch={}; added=[]
  def put(s,K,k,y,cov,cap,why,minus=()):
    g=footprint(s,cov,cap,2 if K=='house' else 3)
    near=[G[i] for i in tr.query(g,predicate='intersects') if i not in minus and i not in gone]+[q for q in added if q.intersects(g)]
    if near: 
      g0=g.area; g=shapely.difference(g,shapely.unary_union(near).buffer(1)); g=g if g.geom_type=='Polygon' else max(getattr(g,'geoms',[g]),key=lambda q:q.area)
      if g.is_empty or g.area<.6*g0: st['no room, skipped']+=1; return False
    if g.is_empty or g.area<35: st['no room, skipped']+=1; return False
    added.append(g); new.append((g,dict(h=height(K,k,s),mh=0.,e=10+max(0,y-2000)))); st[why]+=1; return True
  for (s,t,k,y),(on,cov) in sorted(zip(L,info),key=lambda r:-r[0][3]):
    K=kind(t)
    if any(w in t for w in SKIP) or K=='blank': continue
    if K=='multi' and on:
      A,i=on[0]; p=P[i][1]
      if p['e']==0 or p['h']>=10 or any(j in gone or j in ch for _,j in on): continue
      if A>=250 and A/s.area>.25:
        h=height(K,k,s)
        if 'mravalfunq' not in t and h>p['h']+2: ch[i]={**p,'h':h,'e':10+max(0,y-2000)}; st['block raised']+=1
      elif s.area<=8000:
        low={j for _,j in on if P[j][1]['e']!=0 and P[j][1]['h']<10}
        if put(s,K,k,y,.41,1400,'old houses replaced by a block',low): gone|=low; st['old houses removed']+=len(low)
    elif cov<.05 and s.area<15000:
      if K=='house': put(s,K,k,y,.37,139,'missing house added')
      elif K=='multi': put(s,K,k,y,.41,1400,'missing block added')
      else: put(s,K,k,y,.45,1200,'other missing building added')
  out=[(q,ch.get(i,p)) for i,(q,p) in enumerate(P) if i not in gone]+new
  print('class medians',{f'{a} {b}':v for (a,b),v in med.items() if len(ref[(a,b)])>9}); return out,st
