import numpy as np,shapely,json,collections,pickle
t=np.fromfile('/tmp/tri.bin','<f4').reshape(-1,13); rk=np.array(json.load(open('/tmp/rk.json'))); N=pickle.load(open('/tmp/R.dump','rb'))[1]; K=rk[t[:,10].astype(int),0].astype(int); KN=['major','medium','minor','service','path','rail']
tri=shapely.polygons(t[:,[0,2,3,5,6,8]].reshape(-1,3,2)); B=json.load(open('/tmp/bld.json')); P=shapely.make_valid(np.array([shapely.Polygon(np.array(b[3]).reshape(-1,2),[np.array(h).reshape(-1,2) for h in b[4:]]) for b in B],dtype=object)); top=np.array([b[1] for b in B]); mh=np.array([b[2] for b in B])
T=shapely.STRtree(P); a,b=T.query(tri,predicate='intersects'); ar=shapely.area(shapely.intersection(tri[a],P[b])); y=t[:,[1,4,7]].mean(1); bad=(ar>0)&(top[b]>y[a]-.3)&(mh[b]<2.5); a,b,ar=a[bad],b[bad],ar[bad]
cap=t[:,9]==7
for k in range(6):
  m=K[a]==k; s=collections.defaultdict(float)
  for u,v in zip(b[m],ar[m]): s[u]+=v
  v=np.array(list(s.values()) or [0]); print(KN[k],'buildings overlapped >0.3m2:',(v>.3).sum(),'>1m2:',(v>1).sum(),'>4m2:',(v>4).sum(),'worst',[(round(x,1),[round(c) for c in P[i].centroid.coords[0]]) for i,x in sorted(s.items(),key=lambda q:-q[1])[:4]],'of which caps',round(ar[m&cap[a]].sum()))
low=(t[:,11]<-.02); print('road surface hidden by ground, share of area:',{KN[k]:round(100*shapely.area(tri[low&(K==k)]).sum()/max(shapely.area(tri[K==k]).sum(),1),2) for k in range(6)})
lm=np.fromfile('/tmp/lm.bin','<f4').reshape(-1,3,3); lt=shapely.polygons(lm[:,:,[0,2]]); ok=shapely.area(lt)>.2; lt=lt[ok]; ly=lm[ok][:,:,1].max(1); 
c=K<4; i,j=shapely.STRtree(lt).query(tri[c],predicate='intersects'); yy=y[c][i]; z=(ly[j]>yy+.6); x=shapely.area(shapely.intersection(tri[c][i[z]],lt[j[z]])); q=collections.Counter()
rid=t[c][:,10].astype(int)
for u,v in zip(i[z],x): q[(KN[K[c][u]],N[int(rk[rid[u],1])][0] if rk[rid[u],1]<65535 else '-',tuple(int(round(w,-1)) for w in tri[c][u].centroid.coords[0]))]+=v
print('landmark geometry over car roads',[(k,round(v)) for k,v in q.most_common(25)])
