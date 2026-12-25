import pickle,shapely,numpy as np,collections,sys
KN=['major','medium','minor','service','path','rail']
R,N=pickle.load(open('/tmp/R.dump','rb')); D=pickle.load(open('/tmp/P.dump','rb')); D=[d for d in D]
B=shapely.make_valid(shapely.from_wkb(np.array([d[0] for d in D],dtype=object))); e=np.array([d[2] for d in D]); hh=np.array([d[1] for d in D]); t=shapely.STRtree(B)
G=[];K=[];I=[];BR=[]
for n,r in enumerate(R):
  c=np.asarray(r[2]);fl=np.asarray(r[4]).astype(bool)
  # split at bridge/ground
  s=0
  for i in range(1,len(c)):
    if i==len(c)-1 or (fl[i]!=fl[i-1]):
      if i>s: G.append(shapely.LineString(c[s:i+1]));K.append(r[0]);I.append(n);BR.append(bool(fl[s:i+1].any())); s=i
G=np.array(G,dtype=object);K=np.array(K);BR=np.array(BR);W=np.array([R[i][5] for i in I])
buf=shapely.buffer(G,W/2,cap_style='flat')
a,b=t.query(buf,predicate='intersects'); ar=shapely.area(shapely.intersection(buf[a],B[b])); ln=shapely.length(shapely.intersection(G[a],B[b]))
for k in range(6):
  for br in(0,1):
    m=(K[a]==k)&(BR[a]==br); m1=m&(ar>1); 
    print(KN[k],'bridge' if br else 'ground','| touched bldgs >1m2',len(set(b[m1])),'area',round(ar[m1].sum()),'| centreline through bldg >1m:',len(set(b[m&(ln>1)])),'len',round(ln[m].sum()),'| total km',round(shapely.length(G[(K==k)&(BR==br)]).sum()/1000))
m=(K[a]<4)&(~BR[a])&(ln>1); print('centreline-hit building source',collections.Counter(e[np.unique(b[m])]).most_common(12),'median area',np.median(shapely.area(B[np.unique(b[m])])))
m=(K[a]<4)&(~BR[a])&(ln<=1)&(ar>1); print('edge-hit source',collections.Counter(e[np.unique(b[m])]).most_common(8)); 
# connectivity
from collections import defaultdict
def comp(kinds):
  L=[(shapely.LineString(R[i][2]),i) for i in range(len(R)) if R[i][0] in kinds]; ls=np.array([l for l,_ in L],dtype=object); tr=shapely.STRtree(ls); p=list(range(len(ls)))
  def f(x):
    while p[x]!=x: p[x]=p[p[x]]; x=p[x]
    return x
  ends=[(shapely.Point(l.coords[q]),n,q) for n,l in enumerate(ls) for q in(0,-1)]; pts=np.array([x[0] for x in ends],dtype=object); i,j=tr.query(pts,predicate='dwithin',distance=.6); deg=np.zeros(len(ends),int)
  for u,v in zip(i,j):
    if ends[u][1]!=v: p[f(ends[u][1])]=f(v); deg[u]+=1
  c=collections.Counter(); 
  for n,l in enumerate(ls): c[f(n)]+=l.length
  tot=sum(c.values()); big=c.most_common(1)[0][0]
  return ls,L,ends,deg,f,c,tot,big,tr
ls,L,ends,deg,f,c,tot,big,tr=comp({0,1,2,3}); print('car road groups',len(c),'main group',round(c[big]/tot*100,2),'%'); print('free ends',int((deg==0).sum()),{k:sum(1 for (q,n,z),d in zip(ends,deg) if d==0 and R[L[n][1]][0]==k) for k in range(4)})
near=collections.Counter()
for (q,n,z),d in zip(ends,deg):
  if d: continue
  o=[j for j in tr.query(q,predicate='dwithin',distance=8) if j!=n]
  if o: near[R[L[n][1]][0]]+=1
print('free ends stopping within 8 m of another road',dict(near))
