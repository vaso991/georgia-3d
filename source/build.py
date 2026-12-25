import pickle,json,gzip,base64,math,glob,collections,struct,re
import numpy as np, shapely, cv2
from shapely import STRtree
from shapely.ops import linemerge
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
LON0,LAT0=44.82,41.73
f=math.radians(41.72); KX=111412.84*math.cos(f)-93.5*math.cos(3*f); KY=111132.92-559.82*math.cos(2*f)
raw=pickle.load(open('raw.pkl','rb')); ways,pn=pickle.load(open('osm.pkl','rb'))
O='site/data/'
def put(name,b):
  s=base64.b64encode(gzip.compress(b,9)); open(O+name+'.txt','wb').write(s); print(name,len(b),len(s))
# extent (metres)
X0,X1,Z0,Z1=-17400.,14910.,-12300.,11700.
import sys; sys.path.insert(0,'/home/claude/work'); import suburbs
BOX=shapely.box(X0+30,Z0+30,X1-30,Z1-30)
import overture as OV
oF,oK,oW,oL,oT,oP=OV.cover(BOX)
G=30.0; X0=math.floor(X0/G)*G; Z0=math.floor(Z0/G)*G; NX=int((X1-X0)//G)+1; NZ=int((Z1-Z0)//G)+1
X1=X0+(NX-1)*G; Z1=Z0+(NZ-1)*G; print('ext',X0,X1,Z0,Z1,NX,NZ)
# DEM mosaic z12
T='/home/claude/klavacaplan/mze/terrain/12-%d-%d.webp'
mos=np.zeros((5*512,4*512))
for i in range(4):
  for j in range(5):
    a=np.asarray(Image.open(T%(2556+i,1522+j)).convert('RGB')).astype(float); mos[j*512:(j+1)*512,i*512:(i+1)*512]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
def dem(x,z):
  lon=LON0+x/KX; lat=LAT0-z/KY; n=4096
  px=((lon+180)/360*n-2556)*512-.5; py=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-1522)*512-.5
  a=map_coordinates(mos,[py,px],order=1,mode='nearest')
  # west of the detailed tiles: the wider, coarser elevation tile, blended over 600 m
  q=np.asarray(Image.open('/home/claude/klavacaplan/mze/terrain/9-319-190.webp').convert('RGB')).astype(float); w9=q[...,0]*256+q[...,1]+q[...,2]/256-32768; k=w9.shape[0]
  X=((lon+180)/360*512-319)*k-.5; Y=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*512-190)*k-.5; b=map_coordinates(w9,[Y,X],order=3,mode='nearest')
  t=np.clip(px/(600/((360/4096/512)*KX)),0,1); return b+(a-b)*t
gx,gz=np.meshgrid(X0+np.arange(NX)*G,Z0+np.arange(NZ)*G)
H=dem(gx.ravel(),gz.ravel()).reshape(NZ,NX); H=gaussian_filter(H,.5)
# landcover masks -> SDF texture
TW,TH=5632,int(round(5632*(Z1-Z0)/(X1-X0))); S=2; sx=TW*S/(X1-X0)
def mask(gs,m=None):
  m=np.zeros((TH*S,TW*S),np.uint8) if m is None else m
  for g in gs:
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
      if p.geom_type!='Polygon' or p.is_empty: continue
      t=np.zeros_like(m[:1,:1]);rs=[((np.array(r.coords)-[X0,Z0])*sx*16).round().astype(np.int32) for r in [p.exterior,*p.interiors]]
      cv2.fillPoly(m,rs,255,cv2.LINE_8,4)
  return m
def sdf(m,rng):
  d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(255-m,cv2.DIST_L2,5)
  d=cv2.resize(d,(TW,TH),interpolation=cv2.INTER_AREA)/sx
  return np.clip(d/rng*127+128,0,255).astype(np.uint8)
wat=[g for g,p,_ in raw['water'] if p['k']=='area' ]+[q for g in oW for q in OV.polys(shapely.difference(shapely.make_valid(g),suburbs.IN))]
wl=[g for g,p,_ in raw['water'] if p['k']=='line']+oL
poly=lambda c:shapely.make_valid(shapely.Polygon(c)) if len(c)>3 else shapely.Polygon()
forest=[poly(c) for c,t,cl in ways if cl and (t.get('landuse')=='forest' or t.get('natural') in('wood','scrub'))]
parks=[g for g,p,_ in raw['landuse'] if p['k'] in('park','green')]
gard=[poly(c) for c,t,cl in ways if cl and (t.get('landuse') in('grass','cemetery','orchard','recreation_ground') or t.get('leisure') in('park','garden'))]
WM=mask(wat)
for g in wl:
  for l in (g.geoms if hasattr(g,'geoms') else [g]):
    cv2.polylines(WM,[((np.array(l.coords)-[X0,Z0])*sx).round().astype(np.int32)],False,255,1)
FM=mask(oF+forest+OV.canopy(BOX)); PM=mask(parks+gard+oK)
rgb=np.dstack([sdf(WM,24),sdf(PM,24),sdf(FM,48)])
Image.fromarray(rgb).save(O+'cover.webp',quality=93,method=6); 
import os;print('cover',os.path.getsize(O+'cover.webp'))
# flatten water in the DEM
wa=mask(wat); wg=cv2.resize(wa,(NX,NZ),interpolation=cv2.INTER_AREA)
n,lab,st,cen=cv2.connectedComponentsWithStats((wg>90).astype(np.uint8))
for i in range(1,n):
  m=lab==i; a=st[i,4]
  asp=a/(st[i,2]*st[i,3])
  if a>60 and not(asp<.25): H[m]=np.percentile(H[m],20)
  elif a>5: # river: local low envelope
    w=m.astype(float); s=gaussian_filter(H*w,4)/np.maximum(gaussian_filter(w,4),1e-6); H[m]=np.minimum(H[m],s[m]-.5)
for x,z,nm in[(-7114,-1545,'Lisi'),(-5700,3300,'Turtle')]: print(nm,H[int((z-Z0)/G),int((x-X0)/G)])
H=np.round(H*10)/10
hb=(H*10).round().astype(np.int16); d=np.diff(hb,axis=1,prepend=0).astype('<i2'); put('terrain',d.tobytes())
def ht(x,z): # same triangle split as the renderer
  fx=np.clip((np.asarray(x)-X0)/G,0,NX-1.001);fz=np.clip((np.asarray(z)-Z0)/G,0,NZ-1.001);i=fx.astype(int);j=fz.astype(int);u=fx-i;v=fz-j
  a=H[j,i];b=H[j,i+1];c=H[j+1,i];e=H[j+1,i+1]
  return np.where(u+v<=1,a+(b-a)*u+(c-a)*v,e+(c-e)*(1-u)+(b-e)*(1-v))
# buildings: merge pieces split at tile edges
B=[(g,p) for g,p,e in raw['buildings'] if not e]
ed=collections.defaultdict(list)
for g,p,e in raw['buildings']:
  if e: ed[(p['h'],p['mh'],p['e'])].append(g)
nb=0
for k,gs in ed.items():
  u=shapely.unary_union([g.buffer(.12,join_style=2) for g in gs]).buffer(-.12,join_style=2)
  for g in (u.geoms if hasattr(u,'geoms') else [u]): B.append((g,dict(h=k[0],mh=k[1],e=k[2])))
P=[]
for g,p in B:
  g=shapely.simplify(g,.15)
  if not g.is_valid: g=shapely.make_valid(g)
  for q in (g.geoms if hasattr(g,'geoms') else [g]):
    if q.geom_type=='Polygon' and q.area>4: P.append((shapely.geometry.polygon.orient(q),p))
import sys
P,st=OV.buildings(P,BOX,suburbs.IN); print('Overture',dict(st))
if len(sys.argv)>1:
  import floors
  P,st=floors.apply(P,*floors.load(sys.argv[1])); print('archive floors',dict(st))
if len(sys.argv)>2:
  import newbuild
  P,st=newbuild.apply(P,sys.argv[2],(X0,X1,Z0,Z1)); print('completed buildings',dict(st))
  import infill
  P,st=infill.apply(P,sys.argv[1],sys.argv[2],ways,raw['roads'],None,(X0,X1,Z0,Z1)); print('infill',dict(st))
import pickle; pickle.dump([(shapely.to_wkb(q),p['h'],p['e']) for q,p in P],open('/tmp/P.dump','wb'))
print('buildings',len(P), 'verts',sum(len(q.exterior.coords)-1+sum(len(r.coords)-1 for r in q.interiors) for q,_ in P))
# roads
import sys; sys.path.insert(0,'/home/claude/work'); import roads as RD
oR,oWays=OV.roads(BOX)
R,names,LEN=RD.build(oR,oWays,wat,ht,old=ways)
import roadfix; _g,(_c,)=OV.load('building',['class']); _k=shapely.intersects(_g,BOX); P,R=roadfix.fix(P,R,ht,shapely.make_valid(_g[_k]),np.array([c or '' for c in _c])[_k],json.load(open('/home/claude/work/hide.json')))
pickle.dump([(shapely.to_wkb(q),p['h'],p['e']) for q,p in P],open('/tmp/P.dump','wb'))
import pickle; pickle.dump((R,names),open('/tmp/R.dump','wb'))
OV.extras(R,oP,BOX,O+'extras.json')
C=1000.; ch=collections.defaultdict(list)
for q,p in P:
  c=q.centroid
  if X0<c.x<X1 and Z0<c.y<Z1: ch[(int((c.x-X0)//C),int((c.y-Z0)//C))].append((q,p))
def enc(k,items):
  ox,oz=X0+k[0]*C+500,Z0+k[1]*C+500; A=bytearray(); V=[];
  for q,p in items:
    rs=[np.array(r.coords)[:-1] for r in [q.exterior,*q.interiors]]
    al=np.vstack(rs); hh=ht(al[:,0],al[:,1]); lo=hh.min(); gd=float(np.mean(hh))
    A+=struct.pack('<BBhhHH',int(p['e']),len(rs),int(round(lo*10)),int(round(gd*10)),int(round(p['h']*10)),int(round(p['mh']*10)))
    for r in rs:
      A+=struct.pack('<H',len(r)); r=np.round((r-[ox,oz])*10).astype(int); d=np.diff(r,axis=0,prepend=np.zeros((1,2),int)); A+=np.clip(d,-32768,32767).astype('<i2').tobytes()
  return struct.pack('<BBI',k[0],k[1],len(items))+bytes(A)
CC=(-1200,3600)
order=sorted(ch,key=lambda k:math.hypot(X0+k[0]*C+500-CC[0],Z0+k[1]*C+500-CC[1]))
files=[];cur=b'';nn=0;idx=[]
for k in order:
  cur+=enc(k,ch[k]); nn+=len(ch[k])
  if nn>9000: idx.append(nn); put(f'b{len(idx)-1}',cur); cur=b'';nn=0
if nn: idx.append(nn); put(f'b{len(idx)-1}',cur)

R.sort(key=lambda r:(math.hypot(r[2][0][0]-CC[0],r[2][0][1]-CC[1])))
put('roads',RD.pack(R))
# names, search, addresses, places
srch=json.load(open('/home/claude/klavacaplan/mze/search.json'))
ru={ (s[0],s[1]):s[5] for s in srch if len(s)>5}
sv=[[s[0],s[1],round((s[2]-LON0)*KX),round(-(s[3]-LAT0)*KY),0 if s[4]=='hood' else 1,s[5] if len(s)>5 else ''] for s in srch]
have={v for q in srch for v in q[:2]}; n0=len(have)
for g,p,_ in oR:
  if p.get('n') and p['en'] not in have and p['n'] not in have and p['k']!='path': have.add(p['en']); q=g.interpolate(.5,normalized=True); sv.append([p['en'],p['n'] if p['n']!=p['en'] else '',round(q.x),round(q.y),1,''])
print(collections.Counter(s[4] for s in srch),len(names),'streets added to search',len(have)-n0)
ad=json.loads(gzip.decompress(base64.b64decode(open('/home/claude/klavacaplan/mze/data/addr.txt').read())))
ad=dict(s=ad['s'],a=[[round((a[0]/1e5-LON0)*KX),round(-(a[1]/1e5-LAT0)*KY),a[2],a[3]] for a in ad['a']])
poi=[]
ok={'tourism':None,'historic':None,'amenity':{'place_of_worship','theatre','university','hospital','library','cinema','townhall','embassy','marketplace','school','arts_centre','courthouse'},'leisure':{'stadium','park','sports_centre','water_park'},'shop':{'mall','supermarket'},'railway':{'station'},'aerialway':{'station'}}
seen=set()
for g,t in [(shapely.Polygon(c).centroid if cl and len(c)>3 else shapely.LineString(c).interpolate(.5,normalized=True),t) for c,t,cl in ways]+[(shapely.Point(p),t) for p,t in pn]:
  nm=t.get('name:en') or t.get('int_name') or t.get('name')
  if not nm: continue
  for k,v in ok.items():
    if k in t and (v is None or t[k] in v) and X0<g.x<X1 and Z0<g.y<Z1 and (nm,round(g.x/80),round(g.y/80)) not in seen:
      seen.add((nm,round(g.x/80),round(g.y/80))); poi.append([nm,t.get('name','') if t.get('name')!=nm else '',round(g.x),round(g.y),2,t[k].replace('_',' ').replace('yes',k)]); break
print('poi',len(poi),'addr',len(ad['a']))
air=[[ [round(x,1),round(z,1)] for x,z in c] for c,t,_ in ways if t.get('aerialway') in('cable_car','gondola')]
fun=[[ [round(x,1),round(z,1)] for x,z in c] for c,t,_ in ways if t.get('railway')=='funicular']
trees=oT+[[round(p[0]),round(p[1])] for p,t in pn if t.get('natural')=='tree']
json.dump(dict(names=names,search=sv+poi,addr=ad),open('names.json','w'),ensure_ascii=False)
put('names',json.dumps(dict(names=names,search=sv+poi,addr=ad),ensure_ascii=False,separators=(',',':')).encode())
hz=[t for t in wat]
json.dump(dict(x0=X0,z0=Z0,g=G,nx=NX,nz=NZ,chunk=C,lon0=LON0,lat0=LAT0,kx=KX,ky=KY,files=idx,air=air,fun=fun,trees=trees,buildings=sum(map(len,ch.values())),km={k:round(v/1000) for k,v in LEN.items()},roads=len(R)),open(O+'meta.json','w'),separators=(',',':'))
print('total',sum(map(len,ch.values())),'chunks',len(ch),[ (round(a[0][0]),round(a[0][1]),round(a[-1][0]),round(a[-1][1])) for a in air+fun])
