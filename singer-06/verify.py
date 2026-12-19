import sys
sys.dont_write_bytecode=True
from model import *
def verify(path,h):assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==h.lower()
verify('../singer-05b/roof.json','4E619EC0653C11FEF5F335D732C193506D76B24BC5D4556D330ABC244D21A9B3')
verify('../singer-05b/viewer.js','FD17147F40371C08AD162F775038988558EA08EB4361D778869D4E8270564A02')
verify('../singer-04b/geometry.bin','A3E83CAA7C284DF71A62C15E2E483CE63E230901ACEE642D47DC571DD7040784')
prev=Path('../singer-05b/viewer.js').read_text('utf8')
viewer=Path('viewer.js').read_text('utf8')
assert prev[prev.index('for(const [key,indices]'):prev.index('const roof=')] in viewer.replace(",deckBrick:part==='deck'&&m==='brick'","")
a=json.loads(Path('attic.json').read_text('utf8'))
binary=json.load(gzip.open('attic.bin'));m=binary['mesh']
assert math.isclose(dist(r['nodes']['B'],r['nodes']['C']),1.582666642094916)
assert r['nodes']['B'][2]==13.2588 and base['J1']['deg']==72.913515 and base['J2']['deg']==71.479983
assert not set(a['replace']).intersection(['R12','R13','R14']+[k for k in base if k.startswith(('W','S','G','E','F'))])
# Exported meshes, not just generating parameters
tmin=1e9;triangles=0
for name,polys in m.items():
 for p in polys:
  for i in range(1,len(p)-1):
   u,v=diff(p[i],p[0]),diff(p[i+1],p[0])
   n=math.sqrt(sum((u[j]*v[j-1]-v[j]*u[j-1])**2 for j in range(3)))
   assert n>1e-11,(name,p,n)
   tmin=min(tmin,n/2);triangles+=1
for k,u,v,rad in binary['bars']:assert rad>0 and dist(u,v)>1e-6
def xy(p):return [v[:2] for v in p]
def inter(p,q):
 return cut(p,[[a[1]-b[1],b[0]-a[0],a[0]*b[1]-b[0]*a[1]] for a,b in pairs(q if signed(q)>0 else q[::-1])])[1]
surf=[(k,plane(p,abc)) for k,p,abc in main if k not in a['replace']]
surf.extend((k[5:],p) for k,qq in m.items() if k.startswith('roof:') for p in qq)
def zfit(p,t):
 a,b,c=p[:3];u,v=diff(b,a),diff(c,a)
 det=u[0]*v[1]-u[1]*v[0]
 return a[2]+((u[2]*v[1]-v[2]*u[1])*(t[0]-a[0])+(v[2]*u[0]-u[2]*v[0])*(t[1]-a[1]))/det
err=max(abs(val(base[k]['abc'],v)-v[2]) for k,p in surf if k in base for v in p)
assert err<1e-6
target=sum(area(p) for k,p,b in main)-sum(area(rect(*c['shaft'])) for c in K)
residual=abs(target-sum(area(p) for k,p in surf))
assert residual<1e-6,residual
maxOver=0
for i,(k,p) in enumerate(surf):
 for name,q in surf[:i]:
  crossed=inter(xy(p),xy(q));maxOver=max(maxOver,area(crossed))
  assert area(crossed)<1e-7,(k,name,crossed)
 for c in K:assert area(inter(xy(p),rect(*c['shaft'])))<1e-7
 for v in p:assert abs(zfit(p,v)-v[2])<1e-6
# Each new cheek must go exactly from original surface to hood.
for p in m['cheek']:
 for pt in p:assert abs(pt[2]-height(pt[:2]))<1e-6 or abs(pt[2]-height(pt[:2],withD))<1e-6,pt
for name in ['wall','dormer','cheek']:
 for p in m[name]:
  for pt in p:
   assert pt[2]<=height(pt[:2],withD)+1e-6,(name,pt)
for id in ['J1','J2']:
 assert abs(area(base[id]['xyz'])-sum(area(p) for k,p in surf if k==id)-dict(K[0]['cuts'])[id])<1e-6
for v in ('B','C'):assert any(dist(r['nodes'][v],p)<1e-6 for k,q in surf for p in q)
assert len(a['windows'])==len(set(w['id'] for w in a['windows']))==14
for win in a['windows']:
 x,y,z=win['xyz'];test=[x,y,z+win['height']*.49]
 assert test[2]<height([x,y],withD)+1e-6
 j=0 if win['side'].startswith(('E','W','DE','DW')) else 1
 for p in m['wall']+m['dormer']:
  if abs(p[0][1-j]-test[1-j])<1e-7 and max(abs(pt[1-j]-test[1-j]) for pt in p)<1e-7:
   assert not point([[pt[j],pt[2]] for pt in p],[test[j],test[2]]),win
floor=[xy(p) for p in m['floor'] if min(v[2] for v in p)==H]
assert abs(sum(map(area,floor))-meas['area'])<1e-6
for i,p in enumerate(floor):
 for q in floor[:i]+[rect(*b) for b in feet+[stairHole]]:assert area(inter(p,q))<1e-7
for i in range(6):
 assert abs(sum(area(p) for p in m['map'+str(i)])-meas['bands'][i])<1e-6
def minimum(poly):
 return min(val(abc,t) for k,q,abc in withD for t in inter(poly,q))
clear=[]
for step in a['steps']:
 p=step['path'];z=step['h']
 assert all(x>=114*inch-1e-6 and y>=328*inch-1e-6 and y<=411*inch+1e-6 for x,y in p)
 for b in feet:assert not inter(p,rect(*b))
 ceiling=minimum(p)
 if any(area(inter(p,q))>1e-7 for q in floor):ceiling=min(ceiling,Z)
 clear.append(ceiling-z)
exitHeight=minimum(rect(*ins(277,328,313,368)))-H
assert min(clear+[exitHeight])>=1.8
# 3D connection at the first and last riser, plus boundary of 04B service well
assert abs(a['steps'][-1]['h']+a['rise']-H)<1e-6
assert abs(a['steps'][-1]['path'][1][0]-stairHole[2])<1e-7
g=json.load(gzip.open('../singer-04b/geometry.bin'))
assert max(g['vertices'][i][2] for i in g['indices']['1/inner/plaster'])+g['dy']==Z
for c in K:
 assert all(point(rect(*c['base']),v) for v in rect(*c['shaft']))
 assert c['exit'][1]<c['head']-.54
 assert min(c['exit'])>H+.19
# Compare projected local window axes with the four originals, unshifted.
axes={}
for id,j,ax,front,sg,w,e,ridge,sheet,px in D:
 s=r['sources'][sheet-1];ppm=s['ppm'];u=s['origin'][0]+(1 if sheet in (3,5) else -1)*ppm*ax
 axes[id]=round((u-px)*1000/ppm)
deep=stats([c['shaft'] for c in K])[0]['volume']-.19*sum(area(rect(*c['base']))-area(rect(*c['shaft'])) for c in K)
results=dict(roofAreaResidual=residual,maxOverlap=maxOver,maxPlaneError=err,triangles=triangles,minTriangle=tmin,access=clear,exit=exitHeight,volumeLessMasonry=deep,dormerAxes_mm=axes)
print(results)
Path('check.json').write_text(json.dumps(results,indent=2))

