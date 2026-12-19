from pathlib import Path
import math, json, gzip, hashlib, collections
from math import sin,cos,pi,hypot,dist
r=json.loads(Path('../singer-05b/roof.json').read_text('utf8'))
base={f['id']:f for f in r['faces']}
H=8.5344; Z=8.2296; inch=.0254
def ins(*x):return [round(i*inch,8) for i in x]
def pairs(p):return list(zip(p,p[1:]+p[:1]))
def signed(p):return sum(u[0]*v[1]-v[0]*u[1] for u,v in pairs(p))/2
def area(p):return abs(signed(p))
def rect(x,y,u,v):return [[x,y],[u,y],[u,v],[x,v]]
def val(abc,p):return sum(a*b for a,b in zip(abc,[p[0],p[1],1]))
def neg(abc):return [-v for v in abc]
def diff(a,b):return [x-y for x,y in zip(a,b)]
def box(x,y,u,v):return [[1,0,-x],[-1,0,u],[0,1,-y],[0,-1,v]]
def clean(p):
 q=[]
 for pt in p:
  if not q or dist(q[-1],pt)>1e-8:q.append(pt)
 if len(q)>1 and dist(q[0],q[-1])<1e-8:q.pop()
 return q if len(q)>2 and area(q)>1e-10 else []
def clip(p,line):
 q=[]
 for a,b in pairs(p):
  x,y=val(line,a),val(line,b)
  if x>=-1e-10:q.append(a)
  if min(x,y)<-1e-10 and max(x,y)>1e-10:q.append([u+x/(x-y)*(v-u) for u,v in zip(a,b)])
 return clean(q)
def cut(p,lines):
 q=p;res=[]
 for line in lines:
  sub=clip(q,neg(line))
  if sub:res.append(sub)
  q=clip(q,line)
  if not q:return [p],[]
 return res,q
def minus(polys,lines):return [q for p in polys for q in cut(p,lines)[0]]
def plane(p,abc):return [list(pt)+[val(abc,pt)] for pt in p]
def point(poly,pt):
 signs=[(b[0]-a[0])*(pt[1]-a[1])-(b[1]-a[1])*(pt[0]-a[0]) for a,b in pairs(poly)]
 return min(signs)>=-1e-8 or max(signs)<=1e-8
main=[(k,[pt[:2] for pt in f['xyz']],f['abc']) for k,f in base.items() if k.startswith(('F','J')) or k.startswith('R') and int(k[1:])<12]
for k,p,a in main:assert point(p,[sum(t)/len(t) for t in zip(*p)]),k
def height(pt,surf=main):
 z=[val(a,pt) for k,p,a in surf if point(p,pt)]
 assert z,pt
 return max(z)
# Each local facade frame has tangential coordinate u and inward depth v.
def uv(j,axis,front,sgn):
 def at(u=0,v=0):
  a,b=axis+u,front+sgn*v
  return [a,b] if j==0 else [b,a]
 return at
def local(j,axis,front,sgn):
 return ([1,0,-axis],[0,sgn,-sgn*front]) if not j else ([0,1,-axis],[sgn,0,-sgn*front])
def offset(a,b):return [a[0],a[1],a[2]-b]
# Facade readings and alignment to existing wall faces.
G=[('W',0,14.2875,18.161,-1,3),('S',1,4.2037,22.7584,-1,4),('NE',1,5.4864,2.286,1,5),('NW',1,13.2588,0,1,5),('E',0,13.3604,-.8128,1,6)]
# id, u axis, centre, front, inward, half span, verge, peak, source, image centre
D=[('DW1',0,3.17,16.28,-1,.61,10.43,11.44,3,467),('DW2',0,8.15,16.28,-1,.61,10.43,11.44,3,670),
 ('DS1',1,14.455,18.28,-1,.625,10.44,11.47,4,518),('DS2',1,9.439,18.28,-1,.625,10.44,11.47,4,721),
 ('DN',1,9.293,3.61,1,.69,10.43,11.92,5,832),
 ('DE1',0,20.355,.075,1,.776,10.61,12.1,6,470),('DE2',0,5.75,2.35,1,.776,10.61,12.1,6,1072)]
K=[]
# Neck dimensions constrained to the existing fireplace backs. No assumed flue path inside the masonry.
for i,(foot,shaft,h,n,refs) in enumerate(zip(r['masonry'],[
 [13.104,5.08,14.224,5.4864],[16.3068,3.73,16.6624,4.85],[14.4272,11.2522,15.5572,11.7348],[4.77,12.7588,5.87,13.7588]],
 [14.266,14.43,14.36,14.19],[4,3,3,3],[[3,5,6],[4,5],[3,4],[3,5,6]])):
 K.append(dict(id='K'+str(i+1),base=foot,shaft=shaft,head=h,pots=n,refs=refs,status='INFERRED',route='UNRESOLVED',fireplaces=[i+1] if i<3 else [4,5]))
# Preserve the parent face data. Subtract openings only from the displayed shell.
shell=main[:];removed=collections.defaultdict(float);dparts={}
for id,j,ax,front,sg,w,e,ridge,sheet,px in D:
 U,V=local(j,ax,front,sg);dparts[id]=[]
 for side in [-1,1]:
  u=[side*t for t in U];abc=neg([t*(ridge-e)/w for t in u]);abc[2]+=ridge
  new=[]
  for k,p,a in shell:
   outside,q=cut(p,[u,neg(offset(u,w)),V,neg(offset(V,8 if id=='DN' else 3.6)),diff(abc,a)])
   if q:
    assert not k.startswith(('D','J')),(k,id)
    removed[k]+=area(q)
    dparts[id].append((id,q,abc))
   new.extend((k,t,a) for t in outside)
  shell=new
 shell+=dparts[id]
withD=shell[:]
# Wall thickness of the dormer is not extra headroom.
freeShell=withD[:]
for id,j,ax,front,sg,w,e,ridge,sheet,px in D:
 at=uv(j,ax,front,sg)
 u,v=at(-w,0);x,y=at(w,.11)
 lines=box(min(u,x),min(v,y),max(u,x),max(v,y))
 parts=[]
 for k,p,a in freeShell:
  if k!=id:parts.append((k,p,a));continue
  remain,foot=cut(p,lines)
  parts.extend((k,q,a) for q in remain)
  if foot:
   for parent,shape,plane0 in main:
    b=shape if signed(shape)>0 else shape[::-1]
    _,q=cut(foot,[[l[1]-r[1],r[0]-l[0],l[0]*r[1]-r[0]*l[1]] for l,r in pairs(b)])
    if q:parts.append((parent,q,plane0))
 freeShell=parts
for chimney in K:
 new=[];holes=[];levels=[]
 for k,p,a in shell:
  outside,q=cut(p,box(*chimney['shaft']))
  if q:
   assert not k.startswith('D')
   holes.append([k,area(q)]);levels.extend(val(a,t) for t in q)
   removed[k]+=area(q)
  new.extend((k,t,a) for t in outside)
 chimney.update(cuts=holes,exit=[min(levels),max(levels)])
 assert abs(sum(v for _,v in holes)-area(rect(*chimney['shaft'])))<1e-7
 shell=new
# Split intervals of a line at exact roof boundary crossings.
def split(at,u,v,surf):
 a,b=at(u),at(v);dx,dy=diff(b,a);params={u,v}
 for _,p,_ in surf:
  for c,d in pairs(p):
   ex,ey=diff(d,c);fx,fy=diff(c,a);det=dx*ey-dy*ex
   if abs(det)<1e-10:continue
   t=(fx*ey-fy*ex)/det;l=(fx*dy-fy*dx)/det
   if 0<t<1 and -1e-8<=l<=1+1e-8:params.add(round(u+t*(v-u),9))
 pts=sorted(params)
 for x,y in zip(pts,pts[1:]):
  if y-x<1e-7:continue
  pt=at((x+y)/2);hits=[(val(abc,pt),abc) for _,p,abc in surf if point(p,pt)]
  if hits:yield x,y,max(hits)[1]
# Thickness 11 in nominal below roof, return measured to inner face.
th=.2794;wall=r['walls']
def inset(pol,t):
 res=[]
 for i,p in enumerate(pol):
  def norm(a,b):
   x,y=diff(b,a);return [-y*t/hypot(x,y),x*t/hypot(x,y)]
  res.append([round(x+y+z,9) for x,y,z in zip(p,norm(pol[i-1],p),norm(p,pol[(i+1)%len(pol)]))])
 return res
assert signed(wall)>0
inner=inset(wall,th)
def tiles(poly):
 xs=sorted(set(x for x,y in poly))
 for l,h in zip(xs,xs[1:]):
  yy=sorted(a[1] for a,b in pairs(poly) if min(a[0],b[0])<(l+h)/2<max(a[0],b[0]))
  for y,v in zip(yy[::2],yy[1::2]):yield [l,y,h,v]
stairHole=ins(160,328,277,368)
def cells(surf,outline,voids):
 for t in tiles(outline):
  for k,p,a in surf:
   _,q=cut(p,box(*t))
   if not q:continue
   parts=[q]
   for v in voids:parts=minus(parts,box(*v))
   for sub in parts:yield k,sub,a
def stats(voids):
 levels=[0,1,1.5,1.8,2,2.2];bands=[0]*6;vol=0;zones=[]
 for k,p,a in cells(freeShell,inner,voids):
  for i,t in enumerate(levels):
   q=clip(p,offset(a,H+t))
   if not q:break
   bands[i]+=area(q)
   if not i:
    for m in range(1,len(q)-1):
     tri=[q[0],q[m],q[m+1]]
     vol+=area(tri)*sum(val(a,x)-H for x in tri)/3
   if i<5:q=clip(q,neg(offset(a,H+levels[i+1])))
   if q:zones.append([i,q])
 return dict(area=bands[0],volume=vol,above=bands,bands=[a-b for a,b in zip(bands,bands[1:]+[0])]),zones
# Use actual bases at floor level; no false walkable area in chimney shoulders.
feet=[k['base'] for k in K]
meas,zones=stats(feet+[stairHole])
gross,_=stats([])
print('Areas',area(wall),area(inner),meas,gross)
print('Chimneys',[(k['id'],k['exit'],k['cuts']) for k in K])
for id,j,ax,front,sg,w,e,ridge,sheet,px in D:
 at=uv(j,ax,front,sg)
 print(id,[round(height(at(u)),3) for u in (-w,0,w)],len(dparts[id]),round(sum(area(q) for _,q,a in dparts[id]),3))
print('stair',[(x,round(height(ins(x,348),withD)-H,3)) for x in range(157,330,12)])
Path('work/metrics.json').write_text(json.dumps(dict(metrics=meas,stacks=K,cutAreas=removed),indent=2))

