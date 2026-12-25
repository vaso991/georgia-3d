import json,pickle,shapely,numpy as np,math
F=json.load(open('fp.json')); R,N=pickle.load(open('/tmp/R.dump','rb'))
L=[(shapely.LineString(r[2]),N[r[1]][0] if r[1]<65535 else '',r[0]) for r in R if (r[0]<3 or r[0]==3)]; ls=np.array([a for a,_,_ in L],dtype=object); t=shapely.STRtree(ls)
for k in 'ngal nmus rth marr moma plib mth cons artp karv wri silk rail sport tsu fab syn spp cath arch sina wed phil lur2 orbp'.split():
  r=F[k][0]; A=sum(r[i][0]*r[(i+1)%len(r)][1]-r[(i+1)%len(r)][0]*r[i][1] for i in range(len(r))); o=[]
  for i in range(len(r)):
    p,q=r[i],r[(i+1)%len(r)]; l=math.dist(p,q)
    if l<6: continue
    s=1 if A>0 else -1; nx,nz=(q[1]-p[1])/l*s,-(q[0]-p[0])/l*s; m=((p[0]+q[0])/2,(p[1]+q[1])/2); ray=shapely.LineString([m,(m[0]+nx*45,m[1]+nz*45)]); h=[(round(ls[j].intersection(ray).distance(shapely.Point(m))),L[j][1][:16],L[j][2]) for j in t.query(ray,predicate='intersects') if L[j][1]]
    if h: o.append((i,round(l),'rot%.2f'%math.atan2(nx,nz),[round(v) for v in m],min(h)[:2]))
  print(k,sorted(o,key=lambda z:-z[1])[:5])
