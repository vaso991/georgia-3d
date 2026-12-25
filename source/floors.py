# Applies floor counts from the 2010 city archive to buildings whose height is only estimated (e=1) or guessed (e=2).
import json,math,collections,numpy as np,shapely
from shapely import STRtree
LON0,LAT0=44.82,41.73
f=math.radians(41.72); KX=111412.84*math.cos(f)-93.5*math.cos(3*f); KY=111132.92-559.82*math.cos(2*f); RE=6378137.
def to3857(x,z): lon=LON0+x/KX; lat=LAT0-z/KY; return math.radians(lon)*RE,math.log(math.tan(math.pi/4+math.radians(lat)/2))*RE
def load(path):
  d=json.load(open(path)); G=[];F=[]
  for n,a in d['rows']:
    if not isinstance(n,(int,float)) or not 1<=n<=45 or len(a)<6: continue
    c=np.cumsum(np.array(a,float).reshape(-1,2),axis=0)/10
    lon=np.degrees(c[:,0]/RE); lat=np.degrees(2*np.arctan(np.exp(c[:,1]/RE))-math.pi/2)
    g=shapely.Polygon(np.c_[(lon-LON0)*KX,-(lat-LAT0)*KY])
    if not g.is_valid: g=shapely.make_valid(g)
    if g.area>4: G.append(g);F.append(int(n))
  return np.array(G,dtype=object),F
def apply(P,G,F):
  tree=STRtree(G); Q=np.array([q for q,_ in P],dtype=object); a,b=STRtree(Q).query(G,predicate='intersects')
  ga=shapely.area(G); filled=np.bincount(a,shapely.area(shapely.intersection(G[a],Q[b])),len(G))/ga # how much of each outline is still built on today
  st=collections.Counter(); out=[]
  for q,p in P:
    if p['e'] not in(1,2) or p['mh']>0: st['recorded, left alone']+=1; out.append((q,p)); continue
    by=collections.Counter(); cov=0
    for i in tree.query(q,predicate='intersects'):
      a=shapely.intersection(q,G[i]).area
      if a>1 and filled[i]>=.5: by[F[i]]+=a; cov+=a*(filled[i]>=.5)
    if cov<.5*q.area: st['no match']+=1; out.append((q,p)); continue
    n=by.most_common(1)[0][0]; h=round(n*3.1+1,1)
    if p['e']==1 and abs(p['h']-h)>max(8,.6*h): st['disagrees, kept newer']+=1; out.append((q,p)); continue
    st['updated']+=1; out.append((q,{**p,'h':h,'e':3}))
  return out,st
if __name__=='__main__':
  sq=lambda x,z,w,d:shapely.box(x,z,x+w,z+d)
  def enc(g):
    c=[tuple(round(v*10) for v in to3857(*p)) for p in list(g.exterior.coords)[:-1]]; o=[];px=py=0
    for x,y in c: o+=[x-px,y-py]; px,py=x,y
    return o
  json.dump({'rows':[[5,enc(sq(-1000,4000,20,12))],[2,enc(sq(-900,4000,10,10))],[1,enc(sq(-800,4000,10,10))]]},open('/tmp/f.json','w'))
  G,F=load('/tmp/f.json'); assert abs(G[0].area-240)<3,G[0].area
  P=[(sq(-999,4001,20,12),dict(h=13.,mh=0,e=1)),(sq(-900,4000,10,10),dict(h=9.,mh=0,e=0)),(sq(-800,4000,10,10),dict(h=40.,mh=0,e=1)),(sq(-700,4000,9,9),dict(h=5.,mh=0,e=2))]
  r,s=apply(P,G,F); assert [p['h'] for _,p in r]==[16.5,9.,40.,5.] and r[0][1]['e']==3; print('ok',dict(s))
