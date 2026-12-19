import sys
sys.path.insert(0,'../singer-06a')
from audit import *
data=json.load(gzip.open('attic.bin'))
prev=json.load(gzip.open('../singer-06a/attic.bin'))
assert prev['mesh']==data['mesh']
delta=[(i,u,v) for i,(u,v) in enumerate(zip(prev['bars'],data['bars'])) if u!=v]
assert len(delta)==1 and delta[0][1][3]==.045
for k,p,a in shell:
 for c in K:assert area(crop(p,box(*c['shaft'])))<1e-8
# Verify each dormer's cut seam against retained host and side triangles using true XYZ.
def onedge(t,u,v):
 ab=diff(v,u);d=sum(i*i for i in ab)
 if d<1.e-16:return False
 r=sum(x*y for x,y in zip(diff(t,u),ab))/d
 return -eps<=r<=1+eps and dist(t,[a+r*b for a,b in zip(u,ab)])<eps
edges=[]
for key,polys in data['mesh'].items():
 if key.startswith('roof:') or key in ('dormer','cheek'):
  for p in polys:
   for u,v in pairs(p):edges.append((key,u,v))
for id,j,ax,front,sg,w,e,ridge,sheet,px in D:
 at=uv(j,ax,front,sg)
 for key,u,v in edges:
  if key!='roof:'+id:continue
  for f in (.1,.5,.9):
   t=[a+f*(b-a) for a,b in zip(u,v)]
   assert any(onedge(t,a,b) for name,a,b in edges if not (a==u and b==v and name==key)),(id,u,v)
 # Maximum foreground at each historic axis through glazing in a normal facade projection.
 readings=[]
 for o in json.load(open('../singer-06/attic.json'))['windows']:
  if o['side']!=id:continue
  for i in range(-4,5):
   u=o['xyz'][j]-ax+i*o['width']/10
   z=o['xyz'][2]
   for l,h,a in split(lambda d:at(u,d),-4,0,main):
    readings.append(z-max(val(a,at(u,d)) for d in (l,h)))
 assert min(readings)>0
 print(id,round(min(readings),4))
print('PASS')

