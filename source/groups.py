import pickle,shapely,numpy as np,collections
R,N=pickle.load(open('/tmp/R.dump','rb')); KN=['major','medium','minor','service','path','rail']
idx=[i for i,r in enumerate(R) if r[0]<5]; ls=np.array([shapely.LineString(R[i][2]) for i in idx],dtype=object); t=shapely.STRtree(ls); p=list(range(len(ls)))
def f(x):
  while p[x]!=x: p[x]=p[p[x]]; x=p[x]
  return x
for q in(0,-1):
  a,b=t.query(np.array([shapely.Point(l.coords[q]) for l in ls],dtype=object),predicate='dwithin',distance=.8)
  for u,v in zip(a,b): p[f(u)]=f(v)
c=collections.Counter()
for n,l in enumerate(ls):
  if R[idx[n]][0]<4: c[f(n)]+=l.length
tot=sum(c.values()); big=c.most_common(1)[0][0]; print('streets joined to the main network (via any way): %.2f%%'%(100*c[big]/tot),'loose groups',len(c)-1)
for g,L in c.most_common(16)[1:]:
  m=[n for n in range(len(ls)) if f(n)==g and R[idx[n]][0]<4]; o=max(m,key=lambda n:ls[n].length); z=ls[o].centroid; d=min(ls[k].distance(ls[o]) for k in t.query(ls[o],predicate='dwithin',distance=300) if f(k)==big) if len([k for k in t.query(ls[o],predicate='dwithin',distance=300) if f(k)==big]) else None
  print(round(L),KN[R[idx[o]][0]],N[R[idx[o]][1]][0] if R[idx[o]][1]<65535 else '-',(round(z.x),round(z.y)),'gap',d and round(d,1))
