"""HABS PA-433 · sheet 2. Source stations on 1900 px working copy, calibrated in inches."""
from math import *
from pathlib import Path
import json
I=.0254
def m(v):return round(v*I,6)
H=m(156);rise=m(168)

lower=json.loads(Path('first.json').read_text(encoding='utf8'))
X=[(373,0),(403,24),(484,90),(514,114),(558,157),(624,205),(637,215),(751,312),(765,322),(852,396),(865,406),(882,420),(958,476),(990,508),(1003,522),(1137,632),(1150,642),(1169,656),(1242,717),(1273,741),(1408,861),(1417,872),(1448,896)]
Z=[(222,-32),(253,-8),(265,0),(296,24),(370,90),(402,114),(516,216),(530,226),(642,310),(653,312),(665,322),(714,365),(745,394),(765,412),(777,422),(790,437.16665),(1025,614),(1055,638),(1107,691),(1138,715)]
def interp(k,a):
 j=next((i for i in range(1,len(a)) if k<=a[i][0]),len(a)-1)
 x,y=a[j-1];z,w=a[j];return y+(k-x)*(w-y)/(z-x)
def P(x,z):return m(interp(x,X)),m(interp(z,Z))
def rect(x,z,u,v):return [(x,z),(u,z),(u,v),(x,v)]
parts=[];holes=[];fires=[];stairs=[]
def add(kind,ps,b=0,t=H,**kw):
 assert t>b
 parts.append(dict(id=kind+'-'+str(len(parts)+1),kind=kind,xz=ps,bottom=round(b,6),top=round(t,6),**kw))
def poly(ps,kind='wall',b=0,t=H,**kw):add(kind,[P(*q) for q in ps],b,t,**kw)
def box(x,z,u,v,*args):poly(rect(x,z,u,v),*args)
def Q(a,b,t):return tuple(round(x+(y-x)*t,6) for x,y in zip(a,b))
def opening(p,kind='window',sill=.835,height=3.12,arch=.17):
 a,b,c,d=p;w=dist(a,b)
 if kind!='window':sill=0;arch=0;height=2.74 if kind=='entry' else 2.55
 holes.append(dict(id='O%02d'%(len(holes)+1),kind=kind,width=round(w,5),xz=p,sill=sill,head=height,arch=arch,section='estimated'))
 if sill:add('sill',p,0,sill)
 n=12 if arch else 1
 for j in range(n):
  l,r=j/n,(j+1)/n
  h=height-arch*(2*(j+.5)/n-1)**2
  add('head',[Q(a,b,l),Q(a,b,r),Q(d,c,r),Q(d,c,l)],h,H)
 if sill:
  def bar(l,r,f,g,y,h):add('frame',[Q(Q(a,d,k),Q(b,c,k),u) for u,k in [(l,f),(r,f),(r,g),(l,g)]],y,h)
  for t in (0,.5,1):
   bar(max(0,t-.021/w),min(1,t+.021/w),.41,.56,sill,height-arch)
  for h in (sill,(height+sill)/2,height-arch-.041):bar(0,1,.41,.56,h,h+.041)
def run(x,z,u,v,ops=(),vertical=False,kind='wall'):
 # Each run has an independent section, openings removed before adding heads.
 a,b=P(x,z);c,d=P(u,v);lo,hi=(b,d) if vertical else (a,c)
 def R(l,r):return rect(a,l,c,r) if vertical else rect(l,b,r,d)
 for e in ops:
  mid=m(interp(e[0],Z if vertical else X));w=m(e[1]) if e[1] else 0
  l,r=mid-w/2,mid+w/2
  assert lo-1e-5<=l<r<=hi+.0001,(x,z,e,lo,l,r,hi)
  if l-lo>1e-5:add(kind,R(lo,l))
  ps=R(l,r)
  if vertical:ps=ps[1:]+ps[:1]
  opening(ps,*e[2:]);lo=r
 if hi-lo>1e-5:add(kind,R(lo,hi))
def port(x,z,u,v,typ='door'):
 ps=[P(*p) for p in rect(x,z,u,v)]
 opening(ps if u-x>=v-z else ps[1:]+ps[:1],typ)

# external runs, clockwise
run(484,370,882,402,[(640,66),(818,36)])
box(852,253,882,370)
run(852,222,1169,253,[(1012,66)])
box(1137,253,1169,265)
run(1137,265,1448,296,[(1285,66)])
run(1417,296,1448,673,[(478,66)],True)
box(1273,642,1417,673)
run(1242,642,1273,1138,[(726,36),(873,36),(1035,36)],True)
run(865,1107,1242,1138,[(944,36),(1066,36),(1186,36)])
box(865,1055,894,1107)
run(373,1025,894,1055,[(459,36),(580,36),(699,36),(818,36)])
run(373,745,403,1025,[(903,36)],True)
box(403,745,514,777)
run(484,402,514,745,[(521,66),(715,36,'window',.55,2.52,.14)],True)
def part(x,z,u,v,ops=(),vert=False):
 run(x,z,u,v,[(p,w,'door') for p,w in ops],vert,'partition')
part(751,402,765,653,[(582,36)],True)
part(865,402,882,555,[(469,32)],True)
part(765,540,865,555,[(818,32)])
part(865,611,882,689)
part(514,653,865,665)
part(882,506,962,516,[(920,36)])
part(1137,296,1150,506,[(363,32)],True)
part(1051,506,1150,516)

part(1137,516,1150,642)
part(1137,642,1242,660,[(1200,36)])
part(514,765,865,777,[(596,26),(724,26)])
part(624,777,637,864)
part(624,953,637,1025)
part(865,752,879,1025,[(998,36)],True)
part(879,777,990,790,[(936,32)])
part(879,849,990,863,[(936,32)])
part(990,777,1003,1107,[(998,36)],True)
part(1003,777,1242,790,[(1200,36)])
# Stack baselines from first floor, retained through the slab
def fire(name,a,b,c,d):
 
 def uv(x,z):return Q(Q(a,b,x),Q(d,c,x),z)
 mouth=[uv(.238,0),uv(.762,0),uv(.635,.77),uv(.365,.77)]
 add('masonry',[a,mouth[0],mouth[3],uv(.365,1),d])
 add('masonry',[mouth[1],b,c,uv(.635,1),mouth[2]])
 add('masonry',[uv(.365,.77),uv(.635,.77),uv(.635,1),uv(.365,1)])
 add('chimney',mouth,1.10,H)
 add('hearth',mouth,0,.063)
 add('hearth',[a,b,uv(1,-.43),uv(0,-.43)],0,.028)
 fires.append(dict(id=name,stack=[a,b,c,d],firebox=mouth,head=1.10))

for f,n in zip(lower['fireplaces'],['Bedroom E','Sitting room','Bedroom SW','Bedroom NW','Bedroom W']):
 fire(n,*f['stack'])
add('partition',rect(P(962,506)[0],P(962,506)[1],fires[0]['stack'][0][0],m(216)))
add('partition',rect(fires[0]['stack'][1][0],P(962,506)[1],P(1051,506)[0],m(216)))
# close junctions at fireplaces

add('partition',rect(m(205),P(624,864)[1],m(215),fires[3]['stack'][1][1])) if P(624,864)[1]<fires[3]['stack'][1][1] else None
add('partition',rect(m(205),fires[3]['stack'][0][1],m(215),P(624,953)[1])) if P(624,953)[1]>fires[3]['stack'][0][1] else None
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

def clip(poly,domain):
    for a,b in edges(domain): poly=cut(poly,line(a,b))
    return poly

def ccw(p):return p if area(p)>0 else p[::-1]
joined=[]
for v in sorted(parts,key=lambda p:dict(masonry=0,wall=1,partition=2,pier=3).get(p['kind'],4)):
 if v['kind'] not in ('wall','partition','pier','masonry'):continue
 ps=[v['xz']]
 for d in joined:
  if not any(abs(area(clip(p,d)))>1e-7 for p in ps):continue
  ps=[f for p in ps for f in outside(p,[line(a,b) for a,b in edges(d)])]
 assert ps
 v['xz']=ps[0]
 for p in ps[1:]:add(v['kind'],p)
 joined.extend(ccw(p) for p in ps)

def R(*args):return rect(*map(m,args))
voids=[R(476,216,632,324),R(114,322,257,365),R(114,365,157,412)]
slabs=[R(0,394,90,638),R(90,90,396,638),R(396,-32,656,638),R(656,0,741,638),R(741,0,896,331),R(406,638,741,715)]
blocks=[f['stack'] for f in fires]
def minus(ps,q):
 q=ccw(q)
 return [f for p in ps for f in (outside(p,[line(a,b) for a,b in edges(q)]) if clip(p,q) else [p])]
for q in voids+blocks:slabs=minus(slabs,q)
for p in slabs:add('floor',p,-m(12),0)
for p in blocks:add('masonry',p,-m(12),0)
def guard(x,z,u,v):
 a,b,c,d=R(x,z,u,v)
 add('rail',[a,b,c,d],.89,.965)
 n=ceil(dist(a,c)/.18)
 for j in range(n):
  l=j/n;r=l+.7/n
  add('rail',rect(*Q(a,c,l)[:1],a[1],Q(a,c,r)[0],c[1]) if x!=u-2 else rect(x*I,Q(a,c,l)[1],u*I,Q(a,c,r)[1]),0,.89)
guard(474,216,476,324);guard(476,324,556,326);guard(157,365,257,367);guard(157,367,159,412);guard(628,324,632,326)
rooms=[dict(name=n,at=P(x,z)) for n,x,z in [('BEDROOM',620,518),('BATH',817,472),('BEDROOM',1008,365),('SITTING ROOM',1294,482),('BEDROOM',490,910),('BEDROOM',760,913),('BATH',933,938),('BEDROOM',1110,951)]]
chains={'east':([396,260,240],896),'north':([90,312,240],642),'south':([331,366,18],715),'west':([153,100,182,336,100],861)}
data=dict(unit='metre',axes=lower['axes'],origin=lower['origin'],source='00002a.tif',baseY=rise,wallHeight=H,calibrationInches=dict(x=X,z=Z),rooms=rooms,openings=holes,fireplaces=fires,parts=parts,stairVoids=voids,atticReserve=R(157,322,280,365),chains=[dict(side=k,inches=a,total=b,sum=sum(a),delta=sum(a)-b,totalM=m(b)) for k,(a,b) in chains.items()])
Path('floor.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')

import collections
print(collections.Counter(v['kind'] for v in holes))
obs=[p for p in parts if p['kind'] in ('wall','partition','pier','masonry','rail','floor','sill','head')]
for v in lower['parts']:
 if v['kind'] not in ('grand','service','rail'):continue
 for p in obs:
  if p['top']+rise<=v['bottom']+.00001:continue
  if p['bottom']+rise>=v['top']+(0 if v['kind']=='rail' else 2.0)-.00001:continue
  if clip(p['xz'],ccw(v['xz'])):print('step',v['id'],p['id'],p['bottom']+rise-v['top'])
for v in holes:
 for p in obs:
  if p['top']<=v['sill'] or p['bottom']>=v['head']-v['arch']:continue
  if clip(p['xz'],ccw(v['xz'])):print('opening',v['id'],p['id'])
for v in parts:
 assert abs(area(v['xz']))>1e-8,v
assert all(a['stack']==b['stack'] for a,b in zip(fires,lower['fireplaces']))
print('widths',[round(o['width'],3) for o in holes])
print('exits')
for exit in [R(556,324,628,364),R(257,324,297,364)]:
 print(sum(abs(area(clip(p,exit))) for p in slabs)/area(exit),[p['id'] for p in obs if p['top']>0 and p['bottom']<2 and clip(p['xz'],exit)])

for k in ('grand','service'):
 a=[(rise-m(12)-v['top'],v['number']) for v in lower['parts'] if v['kind']==k and any(clip(p,ccw(v['xz'])) for p in slabs)]
 print(k,min(a))
print('slab',sum(abs(area(p)) for p in slabs+blocks+voids))
for i,p in enumerate(slabs+blocks+voids):
 for q in (slabs+blocks+voids)[:i]:
  assert not clip(p,ccw(q))
for i,p in enumerate(holes):
 for q in holes[:i]:assert not clip(p['xz'],ccw(q['xz']))
for v in lower['parts']:
 if v['kind'] in ('grand','service'):
  for p in lower['parts']:
   if p['kind'] in ('wall','pier','partition','masonry','head','sill') and p['top']>v['bottom'] and p['bottom']<v['top']+2 and clip(p['xz'],ccw(v['xz'])):print('lower issue',v['id'],p['id'])
# SVG plan in calibrated metric axes. Overlay is a single affine transform.
def pts(ps):
 return ' '.join(f'{x:.5f},{z:.5f}' for x,z in ps)
def pg(ps,c,stroke='none',w=.014):
 return f'<polygon points="{pts(ps)}" fill="{c}" stroke="{stroke}" stroke-width="{w}"/>'
def svgline(a,b,c='#405959',w=.016):
 return f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{c}" stroke-width="{w}"/>'
def txt(x,y,s,sz=.26,c='#243f43',ang=0):
 return f'<text x="{x}" y="{y}" text-anchor="middle" font-family="Arial,sans-serif" font-size="{sz}" letter-spacing=".023" font-weight="600" fill="{c}" transform="rotate({ang} {x} {y})">{s}</text>'
def dim(p,q,gap,vertical=False,caption=None):
 a,b=(p[1],q[1]) if vertical else (p[0],q[0])
 def pos(x,y):return (y,x) if vertical else (x,y)
 c='#a1432e';s=svgline(pos(a,gap),pos(b,gap),c,.018)
 for at,pt in [(a,p),(b,q)]:
  s+=svgline(pt,pos(at,gap),c,.008)+svgline(pos(at-.068,gap+.068),pos(at+.068,gap-.068),c,.032)
 return s+txt(*pos((a+b)/2,gap-.09),caption or f'{abs(b-a):.3f}',.235,c,-90 if vertical else 0)
colors=dict(wall='#193a40',partition='#37535a',pier='#344749',masonry='#96452d',grand='#c9cec3',service='#d5d9d2',column='#22434a',outside='#ece4d6',baluster='#b8aa94',porch='#ece4d6')
body='';reg=''
for v in lower['parts']:
 if v['kind'] in ('grand','service'):
  for q in voids:
   p=clip(v['xz'],q)
   if p:body+=pg(p,'#ccd5cf','#405959');reg+=pg(p,'none','#0f6977',.02)
for q in voids:body+=pg(q,'none','#924728',.04)

for kind,c in colors.items():
 for v in parts:
  if v['kind']!=kind or v['top']<=0:continue
  ps=v['xz'];body+=pg(ps,c,'#3b5557',.015)
  if kind in ('grand','service','outside','porch'):reg+=pg(ps,'none','#0f6977',.022)
  else:reg+=pg(ps,'#d33a23','#9e260c')
for o in holes:
 a,b,c,d=o['xz']
 if o['kind']=='window':
  for t in (.39,.60):body+=svgline(Q(a,d,t),Q(b,c,t),'#257589',.034)
  body+=svgline(Q(a,b,.5),Q(c,d,.5),'#257589',.026)
 else:
  body+=svgline(Q(a,d,.5),Q(b,c,.5),'#a67a37',.025)
 reg+=svgline(Q(a,d,.5),Q(b,c,.5),'#009882',.07)
for room in rooms:
 x,z=room['at'];n=room['name'];lines=n.split(' ') if n=='BREAKFAST ROOM' else [n]
 for j,t in enumerate(lines):body+=txt(x,z+.075+j*.35,t,.145 if n=='VAULT' else .25,ang=-90 if n=='VAULT' else 0)

for x,z,msg in [(615,565,'5.029'),(1008,403,'5.385 × 5.690'),(1290,525,'6.858'),(933,984,'2.235'),(1100,990,'4.953 × 6.299'),(818,506,'2.286')]:
 body+=txt(*P(x,z),msg,.207,'#9b4b36')
for a,b in [(0,396),(396,656),(656,896)]:body+=dim((m(a),0),(m(b),0),-1.42)
body+=dim((0,0),(m(896),0),-2.03,caption='22.7584 / 74′ 8″')
body+=dim((m(896),0),(m(741),m(715)),25.95,True,'18.161 / 59′ 7″')
body+=dim((0,-m(4)),(0,m(638)),-1.27,True,'16.307 / 53′ 6″')
body+=dim((0,m(638)),(m(861),m(715)),20.31,caption='21.869 / 71′ 9″ *')
body+=txt(2.6,1.58,'N',.38)+svgline((1.3,1.45),(2.28,1.45),'#193a40',.04)+pg([(1,1.45),(1.54,1.31),(1.41,1.45),(1.54,1.59)],'#193a40')
for j in range(5):body+=pg(rect(20+j,19.1,21+j,19.23),'#193a40' if j%2==0 else 'white','#193a40')
body+=txt(20,19,'0',.2)+txt(25,19,'5 m',.2)
body+=txt(12,21.13,'PA–433    /    SECOND FLOOR    ·    METRES    /    02',.29)
body+=txt(12,21.63,'* West chain: sum exceeds stated overall by 0.254 m',.215)
Path('plan.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2.6 29 24.9"><rect x="-2" y="-2.6" width="29" height="24.9" fill="#fcfaf5"/>'+body+'</svg>',encoding='utf8')
Path('overlay.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1900 1495"><g transform="translate(373 265) scale(47.235 48.124)" opacity=".64">'+reg+'</g></svg>',encoding='utf8')

