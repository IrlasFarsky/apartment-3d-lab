import sys,json,math,gzip,collections,contextlib,io
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,'../singer-06')
with contextlib.redirect_stdout(io.StringIO()):
 from model import *
old=json.load(gzip.open('../singer-06/attic.bin'))
eps=2e-6
def bounds(p):return min(v[0] for v in p),min(v[1] for v in p),max(v[0] for v in p),max(v[1] for v in p)
def near(a,b):return all(a[i]<=b[i+2]+eps and b[i]<=a[i+2]+eps for i in [0,1])
def planes(q):
 if signed(q)<0:q=q[::-1]
 for a,b in pairs(q):
  dx,dy=diff(b,a);L=hypot(dx,dy)
  if L>1e-8:yield [-dy/L,dx/L,(dy*a[0]-dx*a[1])/L]
def crop(p,lines):
 for l in lines:
  res=[]
  for a,b in pairs(p):
   x,y=val(l,a),val(l,b)
   if x>=-1e-9:res.append(a)
   if x*y<0:res.append([s+(t-s)*x/(x-y) for s,t in zip(a,b)])
  p=res
  if not p:break
 return p
def norm(a):return [x/math.hypot(*a) for x in a]
def cross(a,b):return [a[i-2]*b[i-1]-a[i-1]*b[i-2] for i in range(3)]
def cylinder(row):
 # Three.js setFromUnitVectors(+Y, direction), local x,z basis in plan/height order.
 k,a,b,rad=row;u,v,h=norm(diff(b,a));s=1+h
 ex=[1-u*u/s,-u*v/s,-u] if s>1e-12 else [1,0,0]
 ey=[-u*v/s,1-v*v/s,-v] if s>1e-12 else [0,-1,0]
 def rim(p):
  return [[z+rad*(x*math.sin(i*pi/4)+y*math.cos(i*pi/4)) for x,y,z in zip(ex,ey,p)] for i in range(8)]
 A,B=rim(a),rim(b)
 return [A,B]+[[x,y,t,w] for (x,y),(w,t) in zip(pairs(A),pairs(B))]
roofs=[(k,bounds(p),list(planes(p)),a) for k,p,a in shell]
def scan(polys):
 box0=bounds([p for q in polys for p in q]);high=-100;ids=set();co=0
 for k,bb,lines,a in roofs:
  if not near(box0,bb):continue
  for q in polys:
   for j in range(1,len(q)-1):
    sub=crop([q[0],q[j],q[j+1]],lines)
    if sub:
     dz=[t[2]-val(a,t) for t in sub]
     if max(dz)>eps:ids.add(k)
     high=max(high,max(dz))
     if max(map(abs,dz))<eps:co+=area(sub)
 return high,ids,co
def run(data):
 errs=[];cnt=collections.Counter();same=0
 for k in ('wall','dormer','cheek','trim','reveal','frame','hood','glass','dark'):
  for i,q in enumerate(data['mesh'][k]):
   h,ids,co=scan([q]);same+=co
   if h>eps:errs.append([k,i,h,sorted(ids)]);cnt[k]+=1
 for i,row in enumerate(data['bars']):
  h,ids,co=scan(cylinder(row))
  if h>eps:errs.append(['bar',i,h,sorted(ids)]);cnt[row[0]]+=1
 print(cnt,'coincident',same,'max',max([e[2] for e in errs] or [0]))
 return errs
if __name__=='__main__':
 errs=run(old)
 for k,i,h,ids in errs[:26]:print(k,i,round(h*1000,3),ids,old['bars'][i] if k=='bar' else '')
 Path('work/before.json').write_text(json.dumps(errs))

