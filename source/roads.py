# Streets: real widths from mapped lanes, underpasses taken off the surface, flyovers lifted as connected structures.
import math,collections,struct,numpy as np,shapely
from shapely import STRtree
from shapely.ops import linemerge
KN={'major':0,'medium':1,'minor':2,'service':3,'path':4,'rail':5}
VEH={'motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','service','road'}
base=lambda t:t.get('highway','').replace('_link','')
def ang(a,b): d=abs((a-b+math.pi/2)%math.pi-math.pi/2); return d
def direction(l,s,e=4): p,q=l.interpolate(max(0,s-e)),l.interpolate(min(l.length,s+e)); return math.atan2(q.y-p.y,q.x-p.x)
def build(raw,ways,wat,ht,log=print,old=None):
  O=[(shapely.LineString(c),t) for c,t,_ in ways if ('highway' in t or 'railway' in t) and len(c)>1]
  hv=[(shapely.LineString(c),t) for c,t,_ in old if base(t) in VEH and t.get('lanes') and t.get('tunnel')!='yes' and len(c)>1] if old is not None else [(l,t) for l,t in O if base(t) in VEH and t.get('tunnel')!='yes']; ht_=STRtree([l for l,_ in hv])
  # ---- width of every raw piece
  P=[]
  for g,p,_ in raw:
    for l in (g.geoms if hasattr(g,'geoms') else [g]):
      if l.length>.5 and l.geom_type=='LineString': P.append((l,p))
  VK=('major','medium','minor','service'); mainL=[l for l,p in P if p['k'] in('major','medium')]; mt=STRtree(mainL)
  def width(l,p):
    k=p['k']
    if k not in VK: return min(6.,p.get('w') or {'path':2.,'rail':3.2}[k]) if k=='path' else 3.2,0
    m=l.interpolate(l.length/2); d=direction(l,l.length/2); best=None
    for i in ht_.query(m,predicate='dwithin',distance=9):
      o,t=hv[i]; dd=o.distance(m)
      if ang(direction(o,o.project(m)),d)<.45 and (best is None or dd<best[0]): best=(dd,t)
    t=best[1] if best else {}; one=p['o'] if 'o' in p else t.get('oneway') in('yes','-1') or t.get('junction')=='roundabout'
    near=99
    if k in('major','medium'):
      for f in(.25,.5,.75):
        q=l.interpolate(f,normalized=True); dq=direction(l,q and l.project(q))
        for i in mt.query(q,predicate='dwithin',distance=22):
          o=mainL[i]; x=o.distance(q)
          if x>1.5 and ang(direction(o,o.project(q)),dq)<.3: near=min(near,x)
      if not best and near<20 and 'o' not in p: one=True
    try: n=int(float(t.get('lanes','')))
    except ValueError: n=0
    if p.get('w') and p['w']>2.4 and p['w']<32: w=p['w']
    elif n: w=n*3.3+(1.4 if one else 2.4)
    elif k=='major': w=(5.6 if p.get('link') or 'link' in t.get('highway','') else 9) if one else 13
    elif k=='medium': w=6.5 if one else 9.5
    elif k=='minor': w=5 if one else 6.4
    else: w=3.6
    if near<99: w=min(w,max(4.6,near*1.02))
    return min(30.,round(w*2)/2),int(one)
  grp=collections.defaultdict(list)
  for l,p in P: w,o=width(l,p); grp[('path' if p.get('dirt') else p['k'],p.get('n'),p.get('en'),w,o)].append(l)
  names=[];ni={};L=[];LEN=collections.Counter()
  for (k,n,en,w,o),gs in grp.items():
    m=linemerge([shapely.simplify(shapely.set_precision(g,.25),.3) for g in gs]) if len(gs)>1 else gs[0]
    for l in (m.geoms if hasattr(m,'geoms') else [m]):
      if l.length<1.5 or l.geom_type!='LineString': continue
      LEN[k]+=l.length; nid=65535
      if n or en:
        key=(en or n,n)
        if key not in ni: ni[key]=len(names); names.append([en or n,n if n!=en else ''])
        nid=ni[key]
      L.append(dict(k=k,id=nid,w=w,o=o,l=l.segmentize(10),cut=[],br=[]))
  tr={c:[i for i,r in enumerate(L) if (r['k']=='path')==(c=='path') and (r['k']=='rail')==(c=='rail')] for c in('veh','path','rail')}
  ts={c:STRtree([L[i]['l'] for i in v]) for c,v in tr.items()}
  def match(x,z,d,c,tol,skip=None):
    q=shapely.Point(x,z); b=None
    for j in ts[c].query(q,predicate='dwithin',distance=tol):
      i=tr[c][j]; l=L[i]['l']; s=l.project(q); dd=l.distance(q)
      if skip and any(u<s<v for u,v in L[i]['cut']): continue
      if ang(direction(l,s),d)<.4 and (b is None or dd<b[0]): b=(dd,i,s)
    return b
  cls=lambda t:'rail' if 'railway' in t else 'veh' if base(t) in VEH else 'path'
  # ---- underpasses: nearest road that runs the same way, between the mapped portals only
  nc=0
  for l,t in O:
    if t.get('tunnel')!='yes' or l.length<8: continue
    c=cls(t); hit=collections.defaultdict(list)
    for s in np.linspace(1,l.length-1,max(3,int(l.length/8))):
      q=l.interpolate(s); b=match(q.x,q.y,direction(l,s),c,14 if c=='veh' and base(t) in('trunk','primary','secondary') else 6,True)
      if b: hit[b[1]].append(b[2])
    for i,v in hit.items():
      if len(v)>=3 or max(v)-min(v)>.6*l.length: L[i]['cut'].append((min(v)-2,max(v)+2)); nc+=1
  # ---- flyovers: one graph for all mapped bridges, fixed where they meet the ground, like a stretched cable above obstacles
  B=[(l,t) for l,t in O if t.get('bridge') in('yes','viaduct')]; key=lambda x,z:(round(x*2),round(z*2)); N={};X=[];adj=collections.defaultdict(list);runs=[]
  def node(x,z):
    k=key(x,z)
    if k not in N: N[k]=len(X); X.append((x,z))
    return N[k]
  for l,t in B:
    c=list(l.segmentize(9).coords); ids=[node(*p) for p in c]; runs.append((ids,l,t))
    for a,b in zip(ids,ids[1:]):
      if a!=b: d=math.dist(X[a],X[b]); adj[a].append((b,d)); adj[b].append((a,d))
  ground=ht(np.array([x for x,_ in X]),np.array([z for _,z in X])); touch=set()
  for l,t in O:
    if t.get('bridge') in('yes','viaduct') or t.get('tunnel')=='yes' or not(base(t) in VEH or 'railway' in t): continue
    for p in (l.coords[0],l.coords[-1]): touch.add(key(*p))
  fixed={i for i in range(len(X)) if len(adj[i])<=1 or (key(*X[i]) in touch and not False)}
  import heapq
  D=[1e9]*len(X); hq=[(0.,i) for i in fixed]
  for _,i in hq: D[i]=0
  heapq.heapify(hq)
  while hq:
    d,i=heapq.heappop(hq)
    if d>D[i]: continue
    for j,w in adj[i]:
      if d+w<D[j]: D[j]=d+w; heapq.heappush(hq,(d+w,j))
  low=ground+.2; un=[l for l,t in O if t.get('bridge') not in('yes','viaduct') and t.get('tunnel')!='yes' and (base(t) in VEH or 'railway' in t)]; ut=STRtree(un)
  WU=[w for w in wat if w.area>1500]; wt=STRtree(WU)
  for i,(x,z) in enumerate(X):
    if i in fixed: continue
    q=shapely.Point(x,z)
    if len(ut.query(q,predicate='dwithin',distance=9)): low[i]=ground[i]+min(5.6,.075*D[i])
    elif len(wt.query(q,predicate='intersects')): low[i]=ground[i]+min(5.,.075*D[i])
  y=low.copy()
  for it in range(4000):
    mx=0
    for i in range(len(X)):
      if i in fixed: continue
      s=sum(y[j]/w for j,w in adj[i]); v=max(low[i],s/sum(1/w for _,w in adj[i])); mx=max(mx,abs(v-y[i])); y[i]=v
    if mx<.01: break
  for ids,l,t in runs:
    c=cls(t); pr=[(l.project(shapely.Point(X[i])),y[i]) for i in ids]; pr.sort(); hit=collections.defaultdict(list)
    for s in np.linspace(.5,l.length-.5,max(3,int(l.length/5))):
      q=l.interpolate(s); b=match(q.x,q.y,direction(l,s),c,9)
      if b: hit[b[1]].append((b[2],float(np.interp(s,[a for a,_ in pr],[b for _,b in pr]))))
    for i,v in hit.items():
      if len(v)<2: continue
      u0,u1=min(a for a,_ in v),max(a for a,_ in v); Ln=L[i]['l'].length
      if u1-u0>.5*l.length*min(1,Ln/l.length) or (u1-u0>9 and (u0<7 or u1>Ln-7)): L[i]['br'].append(sorted(v))
  # ---- heights, cuts
  WB=[w.buffer(-2) for w in WU]; wb=STRtree(WB); out=[]
  for r in L:
    l=r['l']; c=np.array(l.coords); s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; h=ht(c[:,0],c[:,1]); Y=h.copy(); fl=np.zeros(len(c),bool); pts=shapely.points(c)
    for v in r['br']:
      a=np.array(v); m=(s>=a[0,0]-5)&(s<=a[-1,0]+5); Y[m]=np.maximum(Y[m],np.interp(s[m],a[:,0],a[:,1])); fl|=m
    on=np.where(fl)[0] # short gaps between two bridge sections stay on the deck
    for a0,b0 in zip(on,on[1:]):
      if b0-a0>1 and s[b0]-s[a0]<32 and max(Y[a0]-h[a0],Y[b0]-h[b0])>1.5: Y[a0:b0+1]=np.maximum(Y[a0:b0+1],np.interp(s[a0:b0+1],[s[a0],s[b0]],[Y[a0],Y[b0]])); fl[a0:b0]=True
    ov=np.zeros(len(c),bool)
    for i in wb.query(l,predicate='intersects'): ov|=shapely.contains(WB[i],pts)
    ov&=~fl; i=0; n=len(c)
    while i<n:
      if ov[i]:
        j=i
        while j+1<n and ov[j+1]: j+=1
        a,b=max(i-1,0),min(j+1,n-1); ya=Y[a] if i>0 else Y[b]; yb=Y[b] if j<n-1 else Y[a]
        Y[a:b+1]=np.maximum(Y[a:b+1],ya+(yb-ya)*(s[a:b+1]-s[a])/max(s[b]-s[a],1e-6)); fl[i:j+1]=True; i=j+1
      else: i+=1
    seg=[(0.,s[-1])]
    for a,b in r['cut']: seg=[q for u,v in seg for q in((u,min(v,a)),(max(u,b),v)) if q[1]-q[0]>1.5]
    for u,v in seg:
      if u>.1 and v<s[-1]-.1 and v-u<45: continue
      m=(s>u+.5)&(s<v-.5); ss=np.r_[u,s[m],v]; cc=np.c_[np.interp(ss,s,c[:,0]),np.interp(ss,s,c[:,1])]; yy=np.interp(ss,s,Y); f=np.interp(ss,s,fl.astype(float))>.5
      out.append([KN[r['k']],r['id'],cc,yy,f,r['w'],r['o']|(2 if u>.1 else 0)|(4 if v<s[-1]-.1 else 0)])
  # ends that meet share one height, so merging flyovers stay joined
  J=collections.defaultdict(list)
  for n,r in enumerate(out):
    if r[0]>3: continue
    if not r[6]&2: J[(round(r[2][0][0]),round(r[2][0][1]))].append((n,0))
    if not r[6]&4: J[(round(r[2][-1][0]),round(r[2][-1][1]))].append((n,-1))
  fx=0
  for v in J.values():
    e=[(out[n][3][i],n,i) for n,i in v]; hi=max(e)[0]
    if hi-min(e)[0]<.4 or not any(out[n][4][i] for _,n,i in e): continue
    for h0,n,i in e:
      r=out[n]; d=hi-h0
      if d<.05: continue
      ss=np.r_[0,np.cumsum(np.hypot(*np.diff(r[2],axis=0).T))]; q=ss if i==0 else ss[-1]-ss; reach=max(18,d/.075); add=d*np.clip(1-q/reach,0,1)
      if d>7: continue
      r[3]=r[3]+add; r[4]=r[4]|(add>.6); fx+=1
  gr=[np.abs(np.diff(r[3]))/np.maximum(np.hypot(*np.diff(r[2],axis=0).T),2) for r in out if r[0]<3 and r[4].any()]; log('joined ends',fx,'steep bridge pieces >15%:',sum(int((g>.15).sum()) for g in gr),'of',sum(map(len,gr)))
  # piers only where they would not stand on a road below
  G=[shapely.LineString(r[2][a:b+1]) for r in out if r[0]<4 or r[0]==5 for a,b in [(0,len(r[2])-1)] if not r[4].any()]; gt=STRtree(G); np_=0
  for r in out:
    p=np.zeros(len(r[2]),bool); last=-99; s=np.r_[0,np.cumsum(np.hypot(*np.diff(r[2],axis=0).T))]; g=ht(r[2][:,0],r[2][:,1])
    if r[0]<4 or r[0]==5:
      for i in np.where(r[4])[0]:
        if r[3][i]-g[i]>3.4 and s[i]-last>22 and not len(gt.query(shapely.Point(r[2][i]),predicate='dwithin',distance=6)): p[i]=True; last=s[i]; np_+=1
    r.append(p)
  cl=y-ground
  log('roads',len(out),'pts',sum(len(r[2]) for r in out),{k:round(v/1000) for k,v in LEN.items()},'underpass cuts',nc,'bridge pts',int(sum(r[4].sum() for r in out)),'piers',np_,'max clearance %.1f'%cl.max(),'iters',it)
  return out,names,LEN
def pack(R):
  A=bytearray(struct.pack('<I',len(R)))
  for k,nid,c,y,fl,w,o,p,wv in R:
    q=np.c_[np.round(c*4),np.round(y*10)].astype(int); A+=struct.pack('<BBBHH',k,int(round(w*8)),o,nid,len(c))+struct.pack('<iii',*map(int,q[0]))+np.diff(q,axis=0).astype('<i2').tobytes()+np.packbits(fl).tobytes()+np.packbits(p).tobytes()+np.diff(wv.astype(np.uint8),prepend=np.uint8(0)).astype(np.uint8).tobytes()
  return bytes(A)
