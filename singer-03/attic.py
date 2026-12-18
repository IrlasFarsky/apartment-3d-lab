from math import *
from pathlib import Path
import json
EPS=1e-7
def cross(a,b): return a[0]*b[1]-a[1]*b[0]
def sub(a,b): return a[0]-b[0],a[1]-b[1]
def area(p): return sum(cross(a,b) for a,b in edges(p))/2 if p else 0
def edges(p): return zip(p,p[1:]+p[:1])
def value(plane,p): return plane[0]*p[0]+plane[1]*p[1]+plane[2]
def diff(a,b): return tuple(x-y for x,y in zip(a,b))
def lerp(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def clean(poly):
    result=[]
    for p in poly:
        if not result or hypot(*sub(p,result[-1]))>EPS: result.append(tuple(p))
    if len(result)>1 and hypot(*sub(result[0],result[-1]))<EPS: result.pop()
    return result if len(result)>=3 and abs(area(result))>EPS else []
def line(a,b):
    dx,dz=sub(b,a)
    return -dz,dx,dz*a[0]-dx*a[1]
def cut(poly,plane):
    if not poly: return []
    out=[]
    for a,b in edges(poly):
        u,v=value(plane,a),value(plane,b)
        if u>=-EPS: out.append(a)
        if (u>EPS and v<-EPS) or (u<-EPS and v>EPS): out.append(lerp(a,b,u/(u-v)))
    return clean(out)
def outside(poly,planes):
    fragments=[]
    for plane in planes:
        fragment=cut(poly,tuple(-v for v in plane))
        if fragment: fragments.append(fragment)
        poly=cut(poly,plane)
        if not poly: break
    return fragments
def rect(x0,x1,z0,z1):return [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
def clip(poly,domain):
    for a,b in edges(domain): poly=cut(poly,line(a,b))
    return poly


r=json.load(open('roof.json'))
d=json.load(open('../singer-02/floor.json'))
first=json.load(open('../singer-02/first.json'))
Y=8.2296;L=8.5344;I=.0254
def box(a,b,c,d):return rect(a,c,b,d)
def R(*v):return box(*(i*I for i in v))
def pos(q):return q if area(q)>0 else q[::-1]
def minus(ps,q):
 q=pos(q)
 return [f for p in ps for f in (outside(p,[line(a,b) for a,b in edges(q)]) if clip(p,q) else [p])]
F=r['faces']
def bounds(q):
 x,z=zip(*q);return min(x),min(z),max(x),max(z)
def heights(q):
 return [value(eq,i) for p,eq,k in F for i in clip(p,pos(q))]
def zroof(x,z):return max(value(eq,(x,z)) for p,eq,k in F if all(value(line(a,b),(x,z))>=-1e-7 for a,b in edges(p)))
fac=[];bars=[];steps=[];windows=[]
def face(g,m,ps):fac.append([g,m,ps])
def rod(g,m,a,b,w=.036):bars.append([g,m,a,b,w])
def at(q,y):return [(*p,y) for p in q]
def loft(g,m,q,y,t,u):
 a,b=at(q,y),at(t,u)
 for i in range(len(q)):face(g,m,[a[i-1],a[i],b[i],b[i-1]])
 face(g,m,b);face(g,m,a)
def solid(g,m,q,y,t):loft(g,m,q,y,q,t)
def rails(g,a,b,y,h=.94):
 rod(g,'iron',(*a,y+h),(*b,y+h))
 n=ceil(dist(a,b)/.145)
 for j in range(n+1):
  p=lerp(a,b,j/n);rod(g,'iron',(*p,y),(*p,y+h),.015)
# Same turn as SINGER-01. Sheet 2 straight run, 16 risers, 12-inch going.
service=[v for v in first['parts'] if v['kind']=='service']
for i in range(24):
 q=service[i+10]['xz'] if i<8 else R(157+(i-8)*12,324,169+(i-8)*12,364)
 t=L/2+(i+1)*L/48
 steps.append([q,t])
 solid('stair','stair',q,t-L/48-.048,t)
 a,b=(q[0],q[-1]) if i<8 else (q[3],q[2])
 rod('stair','iron',(*a,t+.73),(*b,t+.907),.031)
 rod('stair','iron',(*b,t),(*b,t+.907),.017)
 if i>=8:rod('stair','iron',(*lerp(a,b,.5),t),(*lerp(a,b,.5),t+.83),.016)
opening=R(177,322,349,365)
for a,b in list(edges(opening))[::2]+[list(edges(opening))[3]]:rails('deck',a,b,L)
# Split stacks from four masonry bases to three roof groups
bases=[box(*bounds(f['stack'])) for f in d['fireplaces']]
bases=bases[:3]+[box(*bounds(bases[3]+bases[4]))]
caps=[box(x-.565,z-.34,x+.565,z+.34) for x,z,n in r['stacks']]
for i,(q,k) in enumerate(zip(bases,[2,2,1,0])):
 a,b,c,e=bounds(caps[k]);x=(a+c)/2
 t=box(a,b,x,e) if i==0 else box(x,b,c,e) if i==1 else caps[k]
 solid('deck','brick',q,Y,L+.45)
 loft('deck','brick',q,L+.45,t,12.25)
for q,(x,z,n) in zip(caps,r['stacks']):
 assert min(heights(q))>12.25
 solid('deck','brick',q,12.25,13.93)
 solid('deck','brick',box(x-.62,z-.38,x+.62,z+.38),13.93,14.05)
 for i in range(n):
  u=x+(i-(n-1)/2)*.28
  solid('deck','brick',box(u-.106,z-.14,u+.106,z+.14),14.05,14.41)
# Floor up to the intersection with the slopes
floor=[]
for p,eq,k in r['main']:
 q=cut(p,diff(eq,(0,0,L)))
 if q:floor.append(q)
 rim=cut(p,diff((0,0,L),eq))
 if rim:
  face('deck','floor',at(rim,Y))
  for a,b in edges(rim):
   if abs(value(eq,a)-L)<.00001 and abs(value(eq,b)-L)<.00001:continue
   face('deck','floor',[(*a,Y),(*b,Y),(*b,value(eq,b)-.001),(*a,value(eq,a)-.001)])
for q in bases+[opening]:floor=minus(floor,q)
for p in floor:solid('deck','floor',p,Y,L)
for k,a,b in r['lines']:
 if k=='eave':rod('deck','trim',a,b,.085)
 if k=='rake':rod('ends','trim',a,b,.09)
 if k=='ridge':rod('skin','slate',a,b,.065)
# Clip roof and rafters to stacks. Rafters aligned with steepest descent.
for p,eq,k in F:
 ps=[p]
 for q in caps:ps=minus(ps,q)
 for q in ps:
  face('skin','slate',[(*a,value(eq,a)) for a in q])
  x,z,c=eq;u,v=z/hypot(x,z),-x/hypot(x,z)
  vals=[u*a+v*b for a,b in q]
  for i in range(ceil(min(vals)/.79),ceil(max(vals)/.79)):
   vv=[a-i*.79 for a in vals];pts=[lerp(q[j-1],q[j],vv[j-1]/(vv[j-1]-vv[j])) for j in range(len(q)) if (vv[j-1]>=0)!=(vv[j]>=0)]
   if len(pts)==2 and dist(*pts)>.035:rod('frame','wood',*[(*a,value(eq,a)-.158) for a in pts],.064)
for k,a,b in r['lines']:
 if k in ('ridge','hip','valley'):
  for i in range(60):
   q=[lerp(a,b,j/60) for j in (i,i+1)]
   if not any(all(value(line(u,v),p)>=0 for u,v in edges(t)) for p in q for t in caps):
    rod('frame','wood',*[(x,z,y-.154) for x,z,y in q],.085)

# Polygonal cut-outs in front walls, not decals
def front(k,t,base,lights):
 x,z,h=t[1];span=dist(t[0][:2],t[1][:2])
 def uv(a):return (x+a[0],z,a[1]) if k[0] in 'EW' else (x,z+a[0],a[1])
 q=pos([(-span,base),(span,base),(span,t[2][2]),(0,h),(-span,t[0][2])]) if t[0][2]>base+.0001 else [(-span,base),(span,base),(0,h)]
 ps=[q]
 for sill,w,v in lights:
  hole=[(-w,sill),(w,sill),(w,sill+.7*v),(0,sill+v),(-w,sill+.7*v)] if v>w*2.1 else [(w*cos(i*pi/10),sill+w+w*sin(i*pi/10)) for i in range(20)]
  assert abs(area(clip(hole,q))-area(hole))<1e-5,(k,hole)
  ps=minus(ps,hole)
  windows.append([k,list(map(uv,hole))])
  for a,b in edges(hole):rod('ends','trim',uv(a),uv(b),.045)
  rod('ends','wood',uv((0,sill)),uv((0,sill+v)),.028)
  rod('ends','wood',uv((-w,sill+v/2)),uv((w,sill+v/2)),.022)
 for p in ps:face('ends','stone',list(map(uv,p)))
for k,t in r['gables']:
 front(k,t,Y,[(9.42,.54,1.58)] if k.startswith('N') else [(9.44,.45,.9),(12.16,.35,.7)] if k=='W' else [(12.16,.35,.7)] if k=='S' else [])
for k,t,b in r['dormers']:
 front(k,t,b,[(b+.08,.43,1.64)])
 for a,c in zip(t,t[1:]):rod('ends','trim',a,c,.075)
for p in r['cheeks']:
 if not any(all(abs(a[0 if k in 'NS' else 1]-t[0][0 if k in 'NS' else 1])<1e-6 for a in p) for k,t,b in r['dormers']):face('ends','stone',p)
# Clearance to soffits and the flight above, allowing 0.24 m for framing
low=[];high=[]
for v in service:
 for p,h in steps:
  if clip(v['xz'],pos(p)):low.append(h-L/48-.048-v['top'])
for p,h in steps:
 high.append(min(heights(p))-.24-h)
 if any(clip(q,pos(p)) for q in floor):high.append(Y-h)
 for v in d['parts']:
  if v['kind']=='rail' and int(v['id'].split('-')[1])>=532:continue
  if v['top']+L/2>h-L/48-.047 and v['bottom']+L/2<h+2 and clip(v['xz'],pos(p)):print('conflict',v['id'])
landing=R(349,324,391,364)
assert abs(sum(abs(area(clip(p,landing))) for p in floor)-area(landing))<1e-5
print('clear',min(low),min(high),min(heights(landing))-.24-L)
print('holes',len(windows),'bars',len(bars))
print('low clearance',[(i,round(v,3)) for i,v in enumerate(high) if v<2])
assert min(low+high)>2 and len(windows)==12
assert all(abs(area(clip(q,opening)))<1e-6 for q in floor)
assert abs(steps[-1][1]-L)<1e-6
for v,w in zip(steps,steps[1:]):
 assert sum(any(dist(i,j)<1e-5 for j in w[0]) for i in v[0])>=2
for i in range(4):
 assert abs(area(clip(bases[i],pos(d['fireplaces'][i]['stack']))))>0
for q in caps:assert min(heights(q))>12.25
route=box(8.865,8.35,17,9.23)
assert all(not clip(q,route) for q in bases+caps)
print('central corridor clearance',min(heights(route))-.24-L)
print('deck',sum(abs(area(q)) for q in floor))
print('above 2m',sum(abs(area(cut(p,diff(eq,(0,0,L+2.24))))) for p,eq,k in F))
Path('attic.json').write_text(json.dumps(dict(axes=['south','west','up'],level=L,unit='metre',faces=fac,bars=bars,stairs=steps,void=opening,landing=landing,windows=windows,unresolved=['West chain +254 mm','Attic plan and flue offsets inferred']),separators=(',',':')))
