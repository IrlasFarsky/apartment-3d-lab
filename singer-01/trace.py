"""HABS PA-433 · sheet 1. Source stations on 1900 px working copy, calibrated in inches."""
from math import *
from pathlib import Path
import json
I=.0254
def m(v):return round(v*I,6)
H=m(156);rise=m(168)
X=[(374,0),(381,8),(404,24),(484,90),(515,114),(527,124),(548,147),(625,205),(638,215),(711,280),(714,286),(739,303),(755,312),(767,322),(851,396),(866,406),(881,420),(992,508),(1004,522),(1140,632),(1153,642),(1170,656),(1244,717),(1275,741),(1401,861),(1419,872),(1449,896),(1486,912),(1505,926)]
Z=[(223,-32),(253,-8),(264,0),(294,24),(372,90),(402,114),(403,115),(417,126),(517,216),(543,236),(557,247),(643,302),(655,312),(667,322),(690,340),(744,394),(748,398),(768,412),(780,422),(798,443),(1028,614),(1058,638),(1107,691),(1138,715),(1196,761)]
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
# Solid external perimeter, from Guest Room clockwise
run(484,372,797,402,[(639.5,66)])
port(797,372,841,402,'entry')
box(841,372,881,402)
run(851,223,1170,253,[(1011,66)])
box(851,253,881,372)
box(1140,253,1170,264)
run(1140,264,1449,294,[(1286.5,66)])
box(1419,294,1449,403)
# Living room bay
box(1419,403,1473,417)
box(1419,528,1473,543)
def cheek(a,b,c,d,width=24):
 a,b,c,d=[P(*p) for p in (a,b,c,d)]
 u=.5-m(width)/dist(a,b)/2;v=1-u
 assert 0<u<v<1
 add('wall',[a,Q(a,b,u),Q(d,c,u),d])
 opening([Q(a,b,u),Q(a,b,v),Q(d,c,v),Q(d,c,u)],'window',.83,3.10,.14)
 add('wall',[Q(a,b,v),b,c,Q(d,c,v)])
cheek((1473,403),(1505,453),(1486,458),(1464,417),30)
run(1486,453,1505,493,[(473,24)],True)
cheek((1505,493),(1473,543),(1464,528),(1486,488),30)
box(1419,543,1449,643)
box(1398,643,1449,664)
# south entry, recessed two lines of openings
box(1398,664,1410,701);box(1398,748,1410,785)
port(1398,701,1410,748,'entry')
box(1365,677,1398,701);box(1365,748,1398,773)
box(1264,677,1303,701);box(1264,748,1303,773)
port(1271,701,1281,748,'entry')
box(1365,653,1398,664)
box(1264,653,1276,677);box(1264,773,1303,785)
box(1365,773,1410,785)
box(1244,773,1275,798)
run(1244,798,1275,1138,[(874,42),(1035,42)],True)
run(1004,1107,1244,1138,[(1072,54,'archway'),(1189,36)])
# Dining room bay: short returns and three lights
box(993,1138,1007,1169);box(1134,1138,1149,1169)
cheek((993,1169),(1048,1196),(1055,1180),(1007,1159))
run(1048,1180,1095,1196,[(1072,24)])
cheek((1095,1196),(1149,1169),(1134,1159),(1088,1180))
run(867,1107,1004,1138,[(948.5,36)])
box(867,1058,896,1107)
run(374,1028,867,1058,[(460.5,36),(580,36,'entry'),(695.5,36),(803,36,'entry')])
run(374,748,404,1028,[(907,36)],True)
box(404,748,515,780);box(484,716,515,748)
port(484,672,515,716,'entry')
run(484,402,515,672,[(523,66)],True)
# Interior walls and reveals
box(755,402,767,516,'partition');box(755,557,767,655,'partition')
port(755,516,767,557)
box(515,655,539,672,'partition');port(539,655,574,667)
box(574,655,786,667,'partition');box(755,667,767,701,'partition')
box(755,744,767,768,'partition');port(755,701,767,744)
box(866,402,881,422,'partition');port(866,422,881,465)
box(866,465,881,690,'partition');box(866,744,881,794,'partition');port(866,690,881,744)
box(1140,294,1153,338,'partition');box(1140,378,1153,643,'partition')
port(1140,338,1153,378)
box(881,511,964,517,'partition');box(1051,511,1140,517,'partition')
box(1140,643,1180,658,'partition');box(1229,643,1398,653,'partition')
box(1229,653,1264,664,'partition')
port(1180,643,1229,658)
poly([(1140,658),(1166,658),(1166,671),(1155,688),(1140,688)],'partition')
poly([(1244,658),(1264,658),(1264,700),(1256,700),(1244,681)],'partition')
poly([(1140,760),(1154,760),(1166,779),(1180,779),(1180,799),(1140,799)],'partition')
box(1229,779,1244,799,'partition')
port(1180,779,1229,799)
# Cased opening between main and rear hall. Kitchen, breakfast room and pantry
box(547,768,711,780,'partition');port(515,768,547,780)
box(739,768,866,780,'partition');port(711,768,739,780)
box(625,780,638,792,'partition');box(625,841,638,866,'partition')
port(625,792,638,841)
box(625,955,638,1028,'partition')
box(881,777,1140,793,'partition')
box(947,793,963,849,'partition');box(963,793,1077,798,'partition')
box(866,849,1004,863,'partition');box(866,863,881,968,'partition')
port(866,968,881,1013);box(866,1013,881,1028,'partition')
box(992,798,1004,808,'partition');port(992,808,1004,838,'vault')
box(992,838,1004,849,'partition')
box(992,863,1004,982,'partition');port(992,982,1004,1031)
box(992,1031,1004,1107,'partition')
box(881,1046,927,1059,'partition');port(927,1046,968,1059)
box(968,1046,992,1059,'partition')
# jambs
for a in [(750,500,772,516),(750,557,772,573),(1137,323,1157,338),(1137,378,1157,394),(850,650,866,669),(850,760,866,768),(864,953,885,968),(989,967,1008,982),(573,651,589,655),(1166,639,1180,643),(1229,639,1243,643)]:
 box(*a,'pier')

# Fireboxes. Front baseline oriented so the inward offset points into the stack.
def fire(name,a,b,c,d):
 a,b,c,d=[P(*p) for p in (a,b,c,d)]
 def uv(x,z):return Q(Q(a,b,x),Q(d,c,x),z)
 mouth=[uv(.238,0),uv(.762,0),uv(.635,.77),uv(.365,.77)]
 add('masonry',[a,mouth[0],mouth[3],uv(.365,1),d])
 add('masonry',[mouth[1],b,c,uv(.635,1),mouth[2]])
 add('masonry',[uv(.365,.77),uv(.635,.77),uv(.635,1),uv(.365,1)])
 add('chimney',mouth,1.10,H)
 add('hearth',mouth,0,.063)
 add('hearth',[a,b,uv(1,-.43),uv(0,-.43)],0,.028)
 fires.append(dict(id=name,stack=[a,b,c,d],firebox=mouth,head=1.10))
fire('LIBRARY',(964,499),(1051,499),(1051,517),(964,517))
fire('LIVING ROOM',(1172,422),(1172,511),(1153,511),(1153,422))
fire('DINING ROOM',(1167,816),(1077,816),(1077,793),(1167,793))
fire('KITCHEN',(596,955),(596,866),(630,866),(630,955))
fire('BREAKFAST ROOM',(656,866),(656,955),(630,955),(630,866))
# First floor only. Below-floor reservation at outside cellar entrance is left empty.
outline=[(374,748),(484,748),(484,372),(851,372),(851,223),(1170,223),(1170,264),(1449,264),(1449,403),(1473,403),(1505,453),(1505,493),(1473,543),(1449,543),(1449,664),(1410,664),(1410,785),(1275,785),(1275,1138),(1149,1138),(1149,1169),(1095,1196),(1048,1196),(993,1169),(993,1138),(867,1138),(867,1058),(374,1058)]
poly(outline,'floor',-.16,0)
poly([(374,264),(851,264),(851,372),(484,372),(484,748),(374,748)],'porch',-.16,0)
box(1275,785,1396,1116,'porch',-.16,0)
box(519,1058,646,1153,'porch',-.16,0)
box(1410,664,1457,785,'porch',-.16,0)
for x,z in [(381,268),(548,268),(714,268),(846,268),(381,439),(381,612),(1386,792),(1386,950),(1386,1107),(527,1148),(637,1148)]:
 box(x-4,z-4,x+4,z+4,'column')
for x,z,u,v,count in [(1410,658,1457,790,6),(706,264,851,264,5),(527,1153,637,1153,4),(374,672,374,716,2)]:
 for i in range(count):
  if count==6:q=rect(u+i*14,671,u+(i+1)*14,776)
  if count==5:q=rect(x,z-(i+1)*12,u,z-i*12)
  if count==4:q=rect(x,z+i*13,u,z+(i+1)*13)
  if count==2:q=rect(x-(i+1)*12,z,x-i*12,v)
  poly(q,'outside',-.17*(i+1)-.04,-.17*i-.015)
for a in [(1410,658,1557,671),(1410,776,1557,790),(519,1058,527,1153),(637,1058,646,1153)]:box(*a,'baluster',-.18,.66)
# Doorway onto the east porch, two pier abutments of stair.
def inch(points):return [(m(x),m(z)) for x,z in points]
def tread(ps,n,N,tag):
 top=rise*n/N;add(tag,ps,top-rise/N-.075,top,number=n)
def arc(cx,cz,rad,a):return (m(cx+rad*cos(a)),m(cz+rad*sin(a)))
def wedge(cx,cz,lo,hi,a,b):
 return [arc(cx,cz,r,t) for r,t in ((lo,a),(hi,a),(hi,b),(lo,b))]
for ext in [(495,312,507,324),(541,312,553,324),(628,311,632,324)]:add('pier',inch(rect(*ext)))
for i in range(23):
 a=pi+pi*i/23;b=a+pi/23
 tread(wedge(524,324,32,104,a,b),i+1,23,'grand')
 for r in [32,103]:
  h=rise*(i+1)/23
  add('rail',wedge(524,324,r,r+1,a,b),h+.77,h+.835)
  add('rail',wedge(524,324,r,r+1,a,a+.012),h,h+.79)
stairs.append(dict(id='grand',center=inch([(524,324)])[0],radius=m(32),width=m(72),risers=23,rise=rise/23,assumed='equal angles and simplified guard'))
# Service stair: UP heads left on sheet 1, return along Guest Room shown on sheet 2.
for i in range(10):
 x=277-i*12;tread(inch(rect(x-12,370,x,410)),i+1,28,'service')
for i in range(8):
 tread(wedge(157,367,3,43,pi/2+i*pi/8,pi/2+(i+1)*pi/8),i+11,28,'service')
for i in range(10):
 x=157+i*10;tread(inch(rect(x,324,x+10,364)),19+i,28,'service')
stairs.append(dict(id='service',risers=28,rise=rise/28,assumed='12R includes two turning treads, 6 further winders and 10 upper. Reconstructed from partial views, not a confirmed total.'))
rooms=[dict(name=n,at=P(x,z)) for n,x,z in [('GUEST ROOM',633,522),('LIBRARY',1008,363),('LIVING ROOM',1294,462),('KITCHEN',493,907),('BREAKFAST ROOM',752,916),('PANTRY',934,974),('DINING ROOM',1134,946),('VAULT',979,823)]]
chains={'east':([8,139,139,110,260,240],896),'north':([8,90,54,140,110,240],642),'south':([108,108,92,17,75,17,136,136,8,18],715),'west':([153,100,110,12,48,12,105,126,105,100],861)}
# Resolve common faces of masonry solids once, before exporting any projection.
# Polygon clipping primitives reused from reboot-02/geometry.py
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
data=dict(title='John F. Singer House · HABS PA-433 · I',unit='metre',origin='intersection of north kitchen outer face and east living room outer face',axes={'x':'south','z':'west','y':'up'},inch=I,wallHeight=H,nextFloor=rise,source='00001a.tif',control='00002a–00006a',calibrationInches=dict(x=X,z=Z),chains=[dict(side=k,inches=a,total=b,sum=sum(a),delta=sum(a)-b,totalM=m(b)) for k,(a,b) in chains.items()],rooms=rooms,openings=holes,fireplaces=fires,stairs=stairs,parts=parts,reservations=[dict(id='TO CELLAR DN',xz=inch(rect(157,370,277,410))),dict(id='DN',xz=[P(*v) for v in rect(778,1058,867,1162)])],assumptions=['Piecewise axis calibration, local widths and returns traced where not dimensioned','Heads, arch profiles, sills, guards, flues, service stair total and exterior levels estimated','Openings are unobstructed. No movable leaves. Stack outlines without bore reconstruction.'])
Path('floor.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
print(len(parts),len(holes),len(fires),[(c['side'],c['delta']) for c in data['chains']])

# SVG plan in calibrated metric axes. Overlay is a single affine transform.
def pts(ps):
 return ' '.join(f'{x:.5f},{z:.5f}' for x,z in ps)
def pg(ps,c,stroke='none',w=.014):
 return f'<polygon points="{pts(ps)}" fill="{c}" stroke="{stroke}" stroke-width="{w}"/>'
def line(a,b,c='#405959',w=.016):
 return f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{c}" stroke-width="{w}"/>'
def txt(x,y,s,sz=.26,c='#243f43',ang=0):
 return f'<text x="{x}" y="{y}" text-anchor="middle" font-family="Arial,sans-serif" font-size="{sz}" letter-spacing=".023" font-weight="600" fill="{c}" transform="rotate({ang} {x} {y})">{s}</text>'
def dim(p,q,gap,vertical=False,caption=None):
 a,b=(p[1],q[1]) if vertical else (p[0],q[0])
 def pos(x,y):return (y,x) if vertical else (x,y)
 c='#a1432e';s=line(pos(a,gap),pos(b,gap),c,.018)
 for at,pt in [(a,p),(b,q)]:
  s+=line(pt,pos(at,gap),c,.008)+line(pos(at-.068,gap+.068),pos(at+.068,gap-.068),c,.032)
 return s+txt(*pos((a+b)/2,gap-.09),caption or f'{abs(b-a):.3f}',.235,c,-90 if vertical else 0)
colors=dict(wall='#193a40',partition='#37535a',pier='#344749',masonry='#96452d',grand='#c9cec3',service='#d5d9d2',column='#22434a',outside='#ece4d6',baluster='#b8aa94',porch='#ece4d6')
body='';reg=''
for kind,c in colors.items():
 for v in parts:
  if v['kind']!=kind:continue
  ps=v['xz'];body+=pg(ps,c,'#3b5557',.015)
  if kind in ('grand','service','outside','porch'):reg+=pg(ps,'none','#0f6977',.022)
  else:reg+=pg(ps,'#d33a23','#9e260c')
for o in holes:
 a,b,c,d=o['xz']
 if o['kind']=='window':
  for t in (.39,.60):body+=line(Q(a,d,t),Q(b,c,t),'#257589',.034)
  body+=line(Q(a,b,.5),Q(c,d,.5),'#257589',.026)
 else:
  body+=line(Q(a,d,.5),Q(b,c,.5),'#a67a37',.025)
 reg+=line(Q(a,d,.5),Q(b,c,.5),'#009882',.07)
for room in rooms:
 x,z=room['at'];n=room['name'];lines=n.split(' ') if n=='BREAKFAST ROOM' else [n]
 for j,t in enumerate(lines):body+=txt(x,z+.075+j*.35,t,.145 if n=='VAULT' else .25,ang=-90 if n=='VAULT' else 0)
for x,z,msg in [(630,559,'5.029'),(1010,409,'5.385 × 5.690'),(1288,500,'6.858'),(491,942,'4.597'),(748,970,'4.572 × 4.877'),(934,1006,'2.235'),(1130,990,'4.953 × 6.299')]:
 body+=txt(*P(x,z),msg,.207,'#9b4b36')
for x,z,msg in [(975,605,'23 R'),(636,753,'12 R'),(809,1106,'DN'),(1021,905,'SIDEBOARD')]:
 body+=txt(*P(x,z),msg,.19,'#9b4b36',-90 if x==1021 else 0)
body+=dim(P(374,264),P(1449,264),-2.03,caption='22.758  /  74′ 8″')
for a,b in [(374,548),(548,714),(714,851),(851,1170),(1170,1449)]:
 body+=dim(P(a,223 if a in (851,1170) else 264),P(b,223 if b in (851,1170) else 264),-1.42)
body+=dim(P(1449,264),P(1275,1138),25.95,True,'18.161  /  59′ 7″')
body+=dim(P(374,264),P(374,1058),-1.27,True,'16.307  /  53′ 6″')
body+=dim(P(374,1058),P(1401,1116),20.31,caption='21.869  /  71′ 9″ *')
body+=txt(2.6,1.58,'N',.38)+line((1.3,1.45),(2.28,1.45),'#193a40',.04)+pg([(1,1.45),(1.54,1.31),(1.41,1.45),(1.54,1.59)],'#193a40')
for j in range(5):body+=pg(rect(20+j,19.1,21+j,19.23),'#193a40' if j%2==0 else 'white','#193a40')
body+=txt(20,19,'0',.2)+txt(25,19,'5 m',.2)
body+=txt(12,21.13,'PA–433    /    FIRST FLOOR    ·    METRES    /    01',.29)
body+=txt(12,21.63,'* West chain: sum exceeds stated overall by 0.254 m',.215)
Path('plan.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2.6 29 24.9"><rect x="-2" y="-2.6" width="29" height="24.9" fill="#fcfaf5"/>'+body+'</svg>',encoding='utf8')
Path('overlay.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1900 1498"><g transform="translate(374 264) scale(47.235 48.124)" opacity=".64">'+reg+'</g></svg>',encoding='utf8')
