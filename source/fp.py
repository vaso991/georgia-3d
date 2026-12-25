import sys,json; sys.path.insert(0,'.')
import overture as O,shapely,numpy as np,math
g,(n,f,h)=O.load('building',['names','num_floors','height'])
P=dict(gab=(-1122,3798),nmus=(-1660,3765),ngal=(-1762,3517),rth=(-1890,3355),moma=(-2065,3155),marr=(-1804,3427),plib=(-1563,3714),sina=(-1310,3560),phil=(-2872,2488),dar=(-637,4265),bet=(-1284,4568),betl=(-1333,4528),betb=(-1244,4562),ate=(-1198,4570),juma=(-821,4755),syn=(-1060,4446),sgeo=(-868,4578),spp=(-1517,2240),cath=(-1367,4133),lur=(-2581,2453),lur2=(-2560,2470),mam=(-2590,3795),mamb=(-2576,3805),tab=(-578,4927),per=(-608,4255),jva=(-1124,4369),nor=(-1121,4335),mth=(-2117,2348),cons=(-2072,3392),artp=(-1790,2420),karv=(-1008,4325),arch=(-4372,172),wri=(-1690,4416),silk=(-2645,901),rail=(-1690,960),sport=(-3362,1157),tsu=(-3552,2202),fab=(-1439,2268),wed=(653,4997),nik=(-907,4674),anb=(-1113,3831),sionb=(-1075,4300),orbp=(-1419,3386))
out={}
for k,p in P.items():
  q=shapely.Point(p); i=min(np.where(shapely.intersects(g,q.buffer(60)))[0],key=lambda j:(round(g[j].distance(q)),-g[j].area)); b=g[i]; b=max(getattr(b,'geoms',[b]),key=lambda z:z.area); s=shapely.simplify(b,.5)
  r=b.minimum_rotated_rectangle; c=list(r.exterior.coords); e=sorted([(math.dist(c[j],c[j+1]),math.degrees(math.atan2(c[j+1][1]-c[j][1],c[j+1][0]-c[j][0]))) for j in(0,1)]); C=r.centroid
  out[k]=[[[round(x,1),round(y,1)] for x,y in list(o.coords)[:-1]] for o in [s.exterior,*s.interiors]]
  print(k,((n[i] or {}).get('primary') or '-')[:26],'d%d'%b.distance(q),'A%d'%b.area,'fl',f[i],'rect %.0fx%.0f long@%.0f ctr %.0f,%.0f'%(e[1][0],e[0][0],e[1][1]%180,C.x,C.y),'pts',sum(map(len,out[k])))
json.dump(out,open('fp.json','w'))
