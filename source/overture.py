# Current Overture Maps data (release 2026-12-16) in the model's metres.
import math,json,collections,numpy as np,shapely,pyarrow.parquet as pq
from shapely import STRtree
from shapely.ops import substring
LON0,LAT0=44.82,41.73;f=math.radians(41.72);KX=111412.84*math.cos(f)-93.5*math.cos(3*f);KY=111132.92-559.82*math.cos(2*f)
def load(n,cols):
  t=pq.read_table(f'/home/claude/work/ov_{n}.parquet',columns=['geometry']+cols); g=shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
  g=shapely.transform(g,lambda c:np.c_[(c[:,0]-LON0)*KX,-(c[:,1]-LAT0)*KY]); return g,[t.column(c).to_pylist() for c in cols]
FIX={'Rustaweli-Allee':('შოთა რუსთაველის გამზირი','Shota Rustaveli Avenue')}
def nm(v):
  if not v or not v.get('primary'): return None,None
  p=v['primary']; c=v.get('common') or []; c=dict(c) if not isinstance(c,dict) else c; p=c.get('ka') or p; p,e=FIX.get(p,(p,c.get('en') or p)); return p,e
polys=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>1]
DEF={'garages':3,'garage':3,'greenhouse':3.5,'roof':4,'shed':3,'kiosk':3.2,'apartments':16.5,'house':7,'detached':7.2,'hut':3,'service':4,'industrial':8,'warehouse':8,'church':12,'chapel':8,'school':10.5,'hospital':13.4,'retail':6,'commercial':8}
def buildings(P,box,inner):
  g,(h,n,cl,ug)=load('building',['height','num_floors','class','is_underground']); st=collections.Counter(); base=np.array([shapely.make_valid(q) for q,_ in P],dtype=object); t=STRtree(base); out=[]
  g=shapely.make_valid(g); i,j=t.query(g,predicate='intersects'); cov=np.bincount(i,shapely.area(shapely.intersection(g[i],base[j])),len(g))/np.maximum(shapely.area(g),1); c=shapely.centroid(g); ok=shapely.contains(box,c)
  for k in np.where(ok&(cov<.25))[0]:
    if ug[k]: continue
    for q in polys(g[k]):
      if q.area<6: continue
      if h[k]: H,e=float(h[k]),0
      elif n[k]: H,e=round(n[k]*3.1+1,1),0
      else: H,e=DEF.get(cl[k]) or (3 if q.area<35 else 4.5 if q.area<70 else 7.2 if q.area<330 else 8.5 if q.area<900 else 7.5),2
      if cov[k]>0: q=max(polys(shapely.difference(q,shapely.unary_union(base[t.query(q,predicate='intersects')]))) or [q],key=lambda a:a.area)
      out.append((q,dict(h=min(H,250),mh=0.,e=e))); st['new, inside the old area' if inner.contains(q.centroid) else 'new, outside it']+=1
  return P+out,st
KIND={'motorway':'major','trunk':'major','primary':'major','secondary':'medium','tertiary':'medium','residential':'minor','unclassified':'minor','living_street':'minor','service':'service','track':'path','path':'path','footway':'path','steps':'path','pedestrian':'path','cycleway':'path','bridleway':'path'}
def roads(box):
  g,(sub,cl,name,fl,rf,wd,acc,sf,sc)=load('segment',['subtype','class','names','road_flags','rail_flags','width_rules','access_restrictions','road_surface','subclass']); out=[];W=[]
  for i,l in enumerate(g):
    k=KIND.get(cl[i]) if sub[i]=='road' else 'rail' if sub[i]=='rail' and cl[i] in('standard_gauge','narrow_gauge') else None
    if not k or not l.intersects(box): continue
    F=[(v,r.get('between') or [0,1]) for r in (fl[i] or rf[i] or []) for v in r['values'] or []]; full=lambda n:any(v==n for v,_ in F)
    if full('is_abandoned') or full('is_indoor') or full('is_under_construction') and not nm(name[i])[0] and cl[i] not in('primary','secondary','tertiary','residential'): continue
    one=any(r.get('access_type')=='denied' and (r.get('when') or {}).get('heading')=='backward' and not (r.get('when') or {}).get('mode') for r in acc[i] or [])
    p={'k':k,'o':one,'link':full('is_link'),'len':l.length}; a,b=nm(name[i])
    if a: p['n'],p['en']=a,b
    w=[r['value'] for r in wd[i] or [] if r.get('value')]; 
    if w and k!='rail': p['w']=float(w[0])
    if k in('minor','service') and any(r['value'] in('unpaved','gravel','dirt') for r in sf[i] or []): p['dirt']=1
    if not box.contains(l): l=shapely.intersection(l,box)
    ls=[q for q in getattr(l,'geoms',[l]) if q.geom_type=='LineString']
    for q in ls: out.append((q,p,False))
    hw=cl[i] if k!='rail' else None; t={'highway':hw+('_link' if p['link'] else '')} if hw else {'railway':'rail'}
    if one: t['oneway']='yes'
    if len(ls)!=1: continue
    cut=sorted({0.,1.,*[x for v,b in F if v in('is_bridge','is_tunnel') for x in b]}); 
    for u,v in zip(cut,cut[1:]):
      if v-u<1e-6: continue
      m=(u+v)/2; s={**t}
      for x,b in F:
        if b[0]<=m<=b[1]:
          if x=='is_bridge': s['bridge']='yes'
          if x=='is_tunnel': s['tunnel']='yes'
      q=substring(ls[0],u,v,normalized=True)
      if q.geom_type=='LineString' and q.length>.2: W.append((list(q.coords),s,False))
  return out,W
def cover(box):
  F=[];K=[]; g,(s,c)=load('land',['subtype','class'])
  T=[];R=[]
  for q,a,b in zip(g,s,c):
    if a=='tree': (R if b=='tree_row' and q.geom_type!='Point' else T).append(q)
    elif a=='forest': F+=polys(q)
    elif a in('grass','shrub'): K+=polys(q) if b!='grassland' else []
  g,(c,)=load('land_use',['class']); pit=[]
  for q,b in zip(g,c):
    if b in('park','garden','grass','cemetery','orchard','recreation_ground','flowerbed','allotments','village_green','golf_course','greenfield'): K+=polys(q)
    elif b=='pitch': pit+=polys(q)
  g,(c,)=load('water',['class']); wat=[p for q,b in zip(g,c) if b not in('swimming_pool',) for p in polys(q) if p.area>90]; wl=[q for q,b in zip(g,c) if b in('stream','river','canal') and q.geom_type=='LineString']
  tr=[[round(q.x,1),round(q.y,1)] for q in T if q.geom_type=='Point' and box.contains(q)]
  for q in [l for q in R for l in getattr(q,'geoms',[q]) if l.geom_type=='LineString' and l.intersects(box)]:
    for d in np.arange(3,q.length,7): p=q.interpolate(d); tr.append([round(p.x,1),round(p.y,1)])
  return F,K,wat,wl,tr,pit
def extras(R,pit,box,path):
  g,(s,c,h)=load('infra',['subtype','class','height']); L=[(shapely.LineString(r[2]),r) for r in R if r[0]<3]; t=STRtree([l for l,_ in L]); X=[];Wl=[];tw=[];used=set()
  for q,a,b,hh in zip(g,s,c,h):
    if not q.intersects(box): continue
    if b=='crossing':
      p=q if q.geom_type=='Point' else q.interpolate(.5,normalized=True) if 'Line' in q.geom_type else q.centroid; i=t.nearest(p); l,r=L[i]
      if l.distance(p)>9: continue
      for j in t.query(p,predicate='dwithin',distance=26):
        o,ro=L[j]
        if j!=i and (o.distance(p)>1.2): continue
        d=o.project(p); e=min(d,o.length-d)
        if e<4 and o.length>12: d=4 if d<o.length/2 else o.length-4
        u,v=o.interpolate(max(0,d-1)),o.interpolate(min(o.length,d+1)); z=o.interpolate(d); k=(round(z.x/4),round(z.y/4))
        if k in used or ro[4].any(): continue
        used.add(k); X.append([round(z.x,1),round(z.y,1),round(math.atan2(v.y-u.y,v.x-u.x),2),ro[5]])
    elif a=='barrier' and b in('wall','fence','retaining_wall','hedge','city_wall') and q.geom_type in('LineString','Polygon'):
      l=q.exterior if q.geom_type=='Polygon' else q; l=shapely.simplify(l,.5); Wl.append([{'wall':0,'fence':1,'retaining_wall':2,'hedge':3,'city_wall':4}[b],hh or 0,[round(v,1) for p in l.coords for v in p]])
    elif b=='power_tower': p=q.centroid; tw.append([round(p.x),round(p.y)])
  # gates: walls and fences open where a street passes
  z=[]
  for r in R:
    if r[0]>3: continue
    c0=np.asarray(r[2]); f0=np.asarray(r[4]).astype(bool); hw=np.minimum(r[8][:-1],r[8][1:])/16+.2; sg=shapely.linestrings(np.stack([c0[:-1],c0[1:]],1)); z+=list(shapely.buffer(sg,hw)[~(f0[:-1]|f0[1:])])
  z=np.array(z,dtype=object); zt=STRtree(z); W2=[]; cutn=0
  for k0,h0,co in Wl:
    l=shapely.LineString(np.array(co).reshape(-1,2)); i0=zt.query(l,predicate='intersects')
    if len(i0): l=shapely.difference(l,shapely.unary_union(z[i0])); cutn+=1
    for q in getattr(l,'geoms',[l]):
      if q.geom_type=='LineString' and q.length>1: W2.append([k0,h0,[round(v,1) for p in q.coords for v in p]])
  Wl=W2; print('walls opened for streets',cutn)
  PT=[[round(v,1) for p in list(shapely.simplify(q,.4).exterior.coords)[:-1] for v in p] for q in pit if box.contains(q) and q.area<12000 and len(q.exterior.coords)<60]
  # real paving: runways, taxiways, aprons, car parks (kind 7) and pedestrian plazas (kind 9), cut into 15 m tiles that line up with the 30 m ground grid so they follow the ground
  A=[[],[]]
  for q,a,b in zip(g,s,c):
    if not q.intersects(box): continue
    if a=='airport' and b in('runway','taxiway') and 'Line' in q.geom_type: A[0].append(q.buffer(22.5 if b=='runway' else 9,cap_style='flat'))
    elif (a,b) in(('airport','apron'),('airport','helipad'),('transit','parking')) and 'Polygon' in q.geom_type: A[0].append(shapely.make_valid(q))
  lg,(ls,lc)=load('land_use',['subtype','class'])
  A[1]=[shapely.make_valid(q) for q,a in zip(lg,ls) if a=='pedestrian' and 'Polygon' in q.geom_type and q.intersects(box)]
  PV=[];S=15.
  for kind,G in((7,A[0]),(9,A[1])):
    u=shapely.simplify(shapely.unary_union(G),.3)
    if kind==9: u=u.difference(shapely.unary_union(A[0]+[shapely.make_valid(q) for q,k in zip(lg,ls) if k=='park' and 'Polygon' in q.geom_type and q.area<60000 and q.intersects(box)]+[shapely.Point(-3122,1869).buffer(60),shapely.Point(-1539.5,4065.5).buffer(60)]))
    for q in polys(u):
      x0,z0,x1,z1=q.bounds; cx,cz=np.meshgrid(np.arange(math.floor(x0/S),math.ceil(x1/S))*S,np.arange(math.floor(z0/S),math.ceil(z1/S))*S); tiles=shapely.box(cx.ravel(),cz.ravel(),cx.ravel()+S,cz.ravel()+S); shapely.prepare(q)
      for t0 in shapely.intersection(tiles[shapely.intersects(q,tiles)],q):
        for w in polys(t0):
          if w.interiors: 
            for h in shapely.constrained_delaunay_triangles(w).geoms: PV.append([kind,*[round(v,1) for p in list(h.exterior.coords)[:-1] for v in p]])
          else: PV.append([kind,*[round(v,1) for p in list(w.exterior.coords)[:-1] for v in p]])
  print('paved tiles',len(PV))
  json.dump(dict(pave=PV,cross=X,walls=Wl,towers=tw,pitch=PT),open(path,'w'),separators=(',',':')); print('extras: crossings',len(X),'walls and fences',len(Wl),'power towers',len(tw),'pitches',len(PT))

def canopy(box):
  # woods seen by satellite (Overture land cover, from ESA WorldCover), the detailed version
  g,(s,z)=load('land_cover',['subtype','cartography']); return [q for g0,a,b in zip(g,s,z) if a=='forest' and b['min_zoom']==8 and g0.intersects(box) for q in polys(shapely.intersection(shapely.make_valid(g0),box))]
