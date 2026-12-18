"""SINGER-04B. Local amendments to cec2acb. HABS PA-433, sheets 1-6. Dimensions in drawing inches. Output X south, Z west, Y up, metres."""
import math,json,gzip,collections
from math import *
from pathlib import Path
src=Path('../singer-03r')
survey=json.loads((src/'survey.json').read_text(encoding='utf8'))
S=survey['sheets'];E=survey['elements']
assert [sum(q['measuredInch'])-q['total'] for q in E if q['id'].endswith('chainW')]==[10,10]
# piecewise model stations between labelled dimensions. Scan coordinates never modified.
X=[(314,0),(340,24),(408,90),(433,114),(526,205),(537,215),(635,312),(646,322),(716,396),(729,406),(742,420),(835,497),(846,511),(959,632),(970,642),(986,656),(1048,706),(1074,730),(1168,830),(1188,860),(1195,872),(1221,896),(1266,940)]
Z=[(187,-32),(213,-8),(222,0),(248,24),(313,90),(338,114),(435,216),(541,300),(551,318),(562,328),(630,398),(646,412),(656,422),(668,443),(866,614),(891,638),(933,691),(958,715),(1007,762)]
def interp(k,a):
 j=next((i for i in range(1,len(a)) if k<=a[i][0]),len(a)-1)
 x,y=a[j-1];z,w=a[j];return y+(k-x)*(w-y)/(z-x)
def P(x,z):return interp(x,X),interp(z,Z)
def R(a,b,c,d):return [(a,b),(c,b),(c,d),(a,d)]
def lerp(a,b,t):return [x+(y-x)*t for x,y in zip(a,b)]
def along(a,b,d):return lerp(a,b,d/dist(a,b))
def ring(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
def pairs(a):return zip(a,a[1:])
def edges(a):return zip(a,a[1:]+a[:1])
V=[];cache={};M=collections.defaultdict(list);openings=[];rooms=[];floors=[];steps=[];segments=[]
def ix(a):
 k=tuple(round(t*.0254,6) for t in a)
 if k not in cache:cache[k]=len(V);V.append(k)
 return cache[k]
def face(m,p):
 a=[ix(v) for v in p]
 for i in range(2,len(a)):
  if len({a[0],a[i-1],a[i]})==3:M[str(level)+'/'+part+'/'+m].extend([a[0],a[i-1],a[i]])
def loft(m,a,b,cap=True):
 if cap:
  face(m,a[::-1]);face(m,b)
 for j in range(len(a)):face(m,[a[j-1],a[j],b[j],b[j-1]])
 if part in ('wall','inner','stack','post','frame') and max(q[2] for q in a)<51<min(q[2] for q in b):
  p=[lerp(q,t,(51-q[2])/(t[2]-q[2])) for q,t in zip(a,b)]
  face('cut'+m,p)
def prism(m,q,h=0,t=156):
 loft(m,[(*p,h) for p in q],[(*p,t) for p in q])
def block(m,x,z,u,v,h=0,t=156):prism(m,R(x,z,u,v),h,t)
def beam(m,a,b,r=.75,N=6):
 x,z,y=[u-v for u,v in zip(b,a)];l=hypot(x,z)
 if hypot(l,y)<.001:return
 u,v=(z/l,-x/l) if l else (1,0);d=hypot(l,y)
 def loop(p):
  return [(p[0]+r*(u*cos(t)+v*y/d*sin(t)),p[1]+r*(v*cos(t)-u*y/d*sin(t)),p[2]+r*l/d*sin(t)) for t in ring(0,2*pi,N)[:-1]]
 loft(m,loop(a),loop(b))
def line(m,p,r=.75):
 for a,b in pairs(p):beam(m,a,b,r)
class Axis:
 def __init__(self,a,b,side):
  self.a=a;self.w=dist(a,b);self.u=(b[0]-a[0])/self.w;self.v=(b[1]-a[1])/self.w;self.s=side
 def p(self,u,d=0):return (self.a[0]+self.u*u-self.s*self.v*d,self.a[1]+self.v*u+self.s*self.u*d)
 def pt(self,u,y,d=0):return (*self.p(u,d),y)
 def box(self,m,l,r,d,k,h,t):prism(m,[self.p(x,z) for x,z in R(l,d,r,k)],h,t)
 def shape(self,m,pts,d,k):
  loft(m,[self.pt(u,y,d) for u,y in pts],[self.pt(u,y,k) for u,y in pts])
 def path(self,m,pts,d,r=.7):line(m,[self.pt(u,y,d) for u,y in pts],r)
def fheight(s,v):return (S[s]['origin'][1]-v)/S[s]['ppm']/.0254-168*level
# Preserve the order and keys of the HABS crosswalk in 04A. Offsets are inches along the wall.
keys='008 012 001 004 016 019 023 027 030 033 036 040 044 048 051 S01 S11 S21 W01 W11 W21 055 V 077 081 070 073 085 088 092 096 099 102 105 109 112 115 119 122 125 129'.split()
records={e['id']:e for e in E}
SHIFT={}
catalog={};wall_index={};hoods=[]
def ident():
 key=keys[len(openings)]
 return str(level+1)+'-'+('O' if key.isnumeric() else '')+key
def register(A,u,q,dep,inset,start,f,style,hood):
 uid=ident();e=records.get(uid,{'box':[1096,630,1149,654],'faceBox':[1138,834,1195,943]})
 wall=(A.a,tuple(round(t,4) for t in A.p(A.w)),dep,A.s)
 wid=wall_index.setdefault(wall,'W%02d'%(len(wall_index)+1))
 x,z=q['center'];n=q['sheet'];h=q['head'];s=q['sill']
 q.update(id=uid,wallId=wid,along=u,wallStart=A.a,wallEnd=wall[1],depth=dep,normal=(-A.s*A.v,A.s*A.u),
   facade={3:'W',4:'S',5:'N',6:'E'}[n],xyz_m=[round(v*.0254,6) for v in (x,s+168*level,z)],
   height=h-s,frameDepth=f,splayFrom=start,flare=inset,profile=style,decoration=hood,
   plan=[level+1,e['box']],elevation=[n,e['faceBox']],confidence={'identity':'VERIFIED' if uid!='1-V' else 'DERIVED',
   'axis':'UNRESOLVED','height':'RASTER','profile':'PARTIAL'})
 openings.append(q)
 if not style.startswith('door'):
  catalog.setdefault(style,[]).append(uid)
 if hood in ('cap','gable','roundel'):
  hoods.append((level,Axis(A.p(u),A.p(u+1),A.s),hood,h))
def panes(A,curve,s,f):
 # Glass follows the cut profile. One transparent surface, no assumed glass thickness.
 for (l,y),(r,t) in pairs(curve):
  face('glass',[A.pt(x,h,f+.4) for x,h in [(l,s),(r,s),(r,t),(l,y)]])
# Outer face traversed X+ (east / west) or Z+ (north / south). Depth always inward.
def run(a,b,side,dep,ops,ref,H=156):
 global part
 A=Axis(a,b,side);lo=0;last=0
 for u,w,B,T,k in ops:
  uid=ident();u+=SHIFT.get(uid,0)
  l=u-w/2;r=u+w/2
  assert lo<=l<r<=A.w+.001,(a,b,lo,l,r)
  door=k.startswith('door');s=0 if door else fheight(ref,B);h=fheight(ref,T)
  assert 0<=s<h<H,(ref,s,h)
  twin=uid in ('1-O008','1-O012','2-O077','2-O081')
  broad=k=='paired' and uid in ('1-O001','2-O070','1-O016','2-O085')
  style='twin' if twin else 'fourLights' if broad else k
  hood=('gable' if uid=='2-O077' else 'cap') if twin else ('roundel' if uid=='2-O129' else 'bayBand' if k=='bay' else 'flat' if k in ('rect','plain','doorFlat') else 'arch')
  # Paired arches in sheet 6. Crests at 785..786 / 614..616; sill line at 875 / 701.
  if twin:h=fheight(6,615 if level else 785.5)
  f=(9.5 if level else 12) if twin else dep*.44
  start=(16 if level else 18.5) if twin else 12
  inset=6 if twin else 4 if dep==24 else 0
  register(A,u,dict(level=level+1,sheet=ref,center=A.p(u),width=w,sill=s,head=h,type=k),dep,inset,start,f,style,hood)
  part='wall'
  # Splayed reveals shown in the horizontal cuts (slope read graphically).
  # Recessed shoulder (1′3″ marks in horizontal sections), with reveal width read graphically.

  if l>lo:
   if dep<=15:A.box('ashlar',lo,l,0,dep,0,H)
   else:
    # Plain outer jamb and splay behind the frame
    A.box('ashlar',lo,l,0,start,0,H)
    prism('ashlar',[A.p(x,z) for x,z in [(lo,start),(l,start),(l-inset,dep),(lo+last,dep)]])
   if dep>15:

    for x1,x2,sill,head in [(lo,lo+last,prevS if last else 0,prevH if last else H),(l-inset,l,s,h)]:
     if x2>x1:
      tip=x1 if x1==lo else x2
      wedge=[A.p(tip,start),A.p(x1,dep),A.p(x2,dep)]
      if sill:prism('ashlar',wedge,0,sill)
      prism('ashlar',wedge,head,H)
  last=inset;prevS=s;prevH=h
  if s:A.box('ashlar',l,r,0,dep,0,s)
  flat=k in ('plain','rect','doorFlat')
  # Segmental pointed heads with elliptical haunches, fitted to elevation profiles
  drop=0 if flat else (9 if k=='doorMain' else 8 if k in ('bay','small') else 10)
  def top(x):
   t=abs(2*(x-u)/w)
   return h-drop*(.44*t+.56*(1-sqrt(max(0,1-t*t))))
  curve=[(x,top(x)) for x in ring(l,r,12 if drop else 1)]
  if twin:
   drop=8
   curve=[]
   for p,t in [(l,u-3),(u+3,r)]:
    curve.extend((x,h-drop*(1-sqrt(max(0,1-((2*x-p-t)/(t-p))**2)))) for x in ring(p,t,16))
  for (x,y),(xx,yy) in pairs(curve):
   A.shape('ashlar',[(x,y),(xx,yy),(xx,H),(x,H)],0,dep)
  part='frame'
  if s:A.box('trim',l-3,r+3,-2.4,dep,s-2.2,s)
  for x in (l,r):A.box('trim',x-1.1,x+1.1,-.8,1,s,h-drop)
  A.path('trim',curve,-.6,1.35)
  A.path('arch',[(x,y+1.9) for x,y in curve],-1,.57)
  for x in (l+1,r-1):A.box('wood',x-.85,x+.85,f-1,f+1,s,h-drop)
  A.path('wood',curve,f,1.2)
  if door:
   ht=h if flat else h-25
   if flat:
    for x,sign in [(l,-1),(r,1)]:
     A.path('trim',[(x+sign*7,h-21),(x+sign*3,h-21),(x+sign*3,h+3),(u,h+3)],-1.6,1.05)
   # Only external doors visible on sheets 3–6. Unshown interior leaves omitted.
   part='leaf'
   A.box('oak',l+1,r-1,f,f+1.2,.1,ht)
   for a1,b1 in [(l+3,u-1.7),(u+1.7,r-3)]:
    for a2,b2 in [(7,ht*.31),(ht*.39,ht-6)]:
     if ref==6 and a2==7:
      if a1>u:continue
      b1=r-3
     A.box('recess',a1,b1,f-.65,f,a2,b2)
     A.path('wood',[(a1,a2),(a1,b2),(b1,b2),(b1,a2),(a1,a2)],f-1,.65)
   if not flat:
    A.box('wood',l,r,f-1,f+1,ht,ht+2)
    for x in [u-w*.22,u+w*.22]:A.path('wood',[(x,ht),(x,h-5),(u,h)],f,.7)
  else:
   panes(A,curve,s,f)
   A.box('wood',l,r,f-1,f+1,s,s+1.5)
   for j in ((2,) if k=='small' else (1,2,3)):
    y=s+(h-s)*j/4;A.box('wood',l,r,f-.6,f+.6,y-.5,y+.5)
   if not twin:A.box('wood',u-.85,u+.85,f-1,f+1,s,h-(9 if k=='paired' and broad else 6 if k=='arch' else 0))
   if k=='small':
    A.box('wood',l,r,f-1,f+1,(s+h)/2-1.6,(s+h)/2+1.6)
   if k=='rect':
    A.box('wood',l,r,f-1,f+1,(s+h)/2-2,(s+h)/2+2)
   if k=='paired' and broad:
    # Single broad arch with four lights; centre meets a diamond, not twin arches.
    for x in (u-w/4,u+w/4):A.box('wood',x-.62,x+.62,f-.8,f+.8,s,top(x))
    A.path('wood',[(u-w/4,h-4),(u,h-10),(u+w/4,h-4)],f,.81)
   elif twin:
    A.box('wood',u-3,u+3,f-1.15,f+1.15,s,h-drop)
    for p,t in [(l,u-3),(u+3,r)]:
     mid=(p+t)/2
     A.box('wood',mid-.6,mid+.6,f-.85,f+.85,s,h-5)
     A.path('wood',[(mid-7,h-1.8),(mid,h-5),(mid+7,h-1.8)],f,.64)
   elif k=='paired':
    A.box('wood',u-2.8,u+2.8,f-1.15,f+1.15,s,h-1)
    for leftPane in [l,u]:
     end=leftPane+w/2;mid=(leftPane+end)/2
     A.path('wood',[(x,h-6-6*(1-sqrt(max(0,1-((x-mid)/(w/4))**2)))) for x in ring(leftPane,end,10)],f,.88)
     A.box('wood',mid-.58,mid+.58,f-.8,f+.8,s,h-6)
   elif k not in ('rect','bay','small'):
    A.path('wood',[(l,h-6 if flat else h-10),(u-w/4,h-1.8 if flat else h-4),(u,h-6),(u+w/4,h-1.8 if flat else h-4),(r,h-6 if flat else h-10)],f,.55)
  lo=r
 part='wall'
 if lo<A.w-.001:
  if last:
   A.box('ashlar',lo,lo+last,0,start,0,H)
   prism('ashlar',[A.p(lo,start),A.p(lo+last,start),A.p(lo+last,dep)])
   wedge=[A.p(lo,start),A.p(lo,dep),A.p(lo+last,dep)]
   if prevS:prism('ashlar',wedge,0,prevS)
   prism('ashlar',wedge,prevH,H)
  A.box('ashlar',lo+last,A.w,0,dep,0,H)
def hor(z,x,v,ref,ops,d=24):run((x,z),(v,z),1 if ref==6 else -1,d,[(a-x,*p) for a,*p in ops],ref)
def vert(x,z,v,ref,ops,d=24):run((x,z),(x,v),1 if ref==4 else -1,d,[(a-z,*p) for a,*p in ops],ref)


def exterior():
 global part
 upper=bool(level)
 hor(-32,396,656,6,[(526,66,701 if upper else 875,606 if upper else 781,'paired')])
 hor(0,632,896,6,[(764,66,701 if upper else 875,610 if upper else 789,'paired')])
 block('ashlar',396,-8,420,90);block('ashlar',632,-8,656,0)
 hor(90,90,420,6,[(216,66,700 if upper else 874,615 if upper else 790,'paired'),(367,36,701 if upper else 0,616 if upper else 813,'arch' if upper else 'doorFlat')])
 vert(90,114,402,5,[(216,66,701 if upper else 870,610 if upper else 784,'paired'),(365,36,701 if upper else 0,632 if upper else 815,'small' if upper else 'doorFlat')])
 hor(402,24,114,6,[])
 vert(0,402,618,5,[(522,36,701 if upper else 872,607 if upper else 780,'rect')])
 hor(642,0,395,3,[(x,36,730 if upper else 900,638 if upper else (853 if j==1 else 809),'doorFlat' if j==1 and not upper else 'plain') for j,x in enumerate(((80,170,269,356) if upper else (80,170,260,347)))])
 block('ashlar',395,618,419,691)
 if upper:
  hor(715,395,730,3,[(470,36,731,638,'arch'),(568,36,731,638,'arch'),(664,36,731,638,'arch')])
  vert(730,331,691,4,[(373,36,733,643,'arch'),(506,42,732,643,'arch'),(645,42,732,643,'arch')])
  vert(896,24,331,4,[(162,66,732,643,'paired')])
  hor(331,706,872,3,[])
 else:
  hor(715,395,538,3,[(470,36,900,810,'arch')])
  hor(715,592,730,3,[(661,36,900,810,'arch')])
  vert(730,410,691,4,[(506,42,901,807,'arch'),(645,42,901,807,'arch')])
  vert(896,24,108,4,[]);vert(896,216,329,4,[])
  block('ashlar',872,108,914,120);block('ashlar',872,204,914,216)
  block('ashlar',518,715,530,739);block('ashlar',604,715,616,739)
  block('ashlar',530,691,538,715);block('ashlar',592,691,604,715)
  # Three facets. Visible spans 2'6 / 2' / 2'6 and 2' / 2' / 2'.
  for ref,linepts,ws in [(4,[(914,108),(940,146),(940,178),(914,216)],[30,24,30]),(3,[(518,739),(552,757),(582,757),(616,739)],[24,24,24])]:
   for (a,b),w in zip(pairs(linepts),ws):
    run(a,b,1,12,[(dist(a,b)/2,w,904 if ref==4 else 901,814 if ref==4 else 808,'bay')],ref,151)
    A=Axis(a,b,1)
    for h,t,d in [(34,36,2),(138,141,2.1),(148,151,3)]:
     A.box('trim',-1,A.w+1,-d,2,h,t)
    A.path('trim',[(5,8),(5,26),(A.w-5,26),(A.w-5,8),(5,8)],-.45,.55)
   face('ashlar',at(linepts,151))
   if ref==4:block('trim',896,108,914,216,148,151)
   else:block('trim',518,715,616,739,148,151)
  # Recessed entrance, double threshold, crenellated parapet (sheet 4)
  vert(860,319,410,4,[(364.5,50,0,835,'doorMain')],10)
  block('ashlar',850,307,872,319);block('ashlar',706,410,730,417)
  hor(410,730,850,3,[(781,50,0,838,'doorMain')],12)
  block('ashlar',850,329,860,410,151,156)
  block('ashlar',730,319,850,331,151,156)
  block('ashlar',850,329,860,340)
  block('ashlar',826,319,850,338);block('ashlar',826,391,850,410)
  block('ashlar',706,319,740,338);block('ashlar',706,391,740,410)
  A=Axis((860,319),(860,410),1)
  A.box('trim',0,91,-1,10,156,163)
  for j in range(7):
   l=j*14;h=166+7*(1-abs(j-3)/3)
   A.box('ashlar',l,l+7,-1,10,163,h)
   if j<6:A.box('trim',l+7,l+14,0,10,163,h-2)
  A.path('trim',[(10,152),(45.5,160),(81,152)],-1.6,1.3)
  for j in (30,61):
   A.path('arch',[(j+4*cos(t),151+4*sin(t)) for t in ring(0,2*pi,16)],-2,.8)
  A.path('trim',[(45.5+7*cos(t),151+7*sin(t)) for t in ring(0,2*pi,26)],-1.6,.9)
def at(p,y):return [(*q,y) for q in p]
def wall(x,z,u,v):block('plaster',x,z,u,v)
def masonry(a,b,depth,side=1):
 global part
 part='stack';stacks[level].append((a,b,depth));A=Axis(a,b,side);w=A.w
 q=[(0,0),(.235*w,0),(.365*w,depth*.76),(.365*w,depth),(0,depth)]
 for f in [q,[(w-x,z) for x,z in q]]:prism('brick',[A.p(x,z) for x,z in f])
 A.box('brick',.365*w,.635*w,.76*depth,depth,0,156)
 # opening in plan. Clear height not given, retain cut outline rather than fabricate an arch
 part='inner'
def interiors():
 global part
 part='inner'
 def split(x,z,u,v,gaps,vertical=False):
  l=z if vertical else x
  for a,b in gaps+[(v if vertical else u,0)]:
   if a>l:
    if vertical:wall(x,l,u,a)
    else:wall(l,z,a,v)
   l=b
 # Common room boundaries (sheets 1, 2)
 split(312,114,322,318,[(244,280)] if level else [(205,241)],True)
 split(632,24,642,300,[(65,97)] if level else [(60,94)],True)
 split(642,300,872 if not level else 706,307,[(667,703)])
 if level:
  wall(114,318,406,328)
  wall(406,114,420,155);wall(406,187,420,242)
  wall(322,228,347,242);wall(379,228,406,242)
  wall(406,281,420,344);wall(406,400,420,426)
  split(420,211,488,218,[(436,468)])
  wall(560,211,632,218)
  split(114,416,395,426,[(166,192),(266,292)])
  wall(205,426,215,491);wall(205,578,215,618)
  for x,t in [(395,409),(497,511)]:
   split(x,426,t,618 if x==395 else 691,[(561,597)],True)
  for z in [426,481]:
   split(409,z,497,z+12,[(437,469)])
  split(511,426,706,443,[(652,688)])
  wall(706,319,730,331)
 else:
  split(114,318,336,328,[(133,163)])
  wall(312,328,322,353);wall(312,397,322,416)
  split(406,114,420,426,[(132,168),(345,399)],True)
  wall(420,210,488,216);wall(560,210,632,216)
  split(114,416,406,426,[(114,141),(276,302)])
  wall(205,426,215,438);wall(205,478,215,491);wall(205,578,215,618)
  split(420,427,706,443,[(667,703)])
  wall(459,443,473,489);wall(473,443,581,448)
  wall(395,489,511,503)
  split(395,503,409,618,[(562,598)],True)
  split(497,448,511,691,[(458,481),(565,601)],True)
  split(419,625,497,642,[(438,474)])
  # pilaster cheeks flanking entry
  for q in [[(632,307),(656,307),(656,320),(646,337),(632,337)],[(706,307),(706,337),(696,337),(690,320),(690,307)],[(632,409),(646,409),(656,427),(632,427)]]:
   prism('plaster',q)
 for q in [(495,312,506,324),(542,312,553,324)]:
  if not level:block('trim',*q,0,34)
 masonry((488,200),(560,200),16)
 masonry((656,132),(656,206),14)
 masonry((640,462),(568,462),19)
 masonry((184,578),(184,491),26)
 masonry((235,491),(235,578),25)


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
def plane2(a,b):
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
    for a,b in edges(domain): poly=cut(poly,plane2(a,b))
    return poly

def minus(ps,q):
 q=q if area(q)>0 else q[::-1]
 return [f for p in ps for f in (outside(p,[plane2(a,b) for a,b in edges(q)]) if clip(p,q) else [p])]
def polar(t,r=104):return (524+r*cos(t),324+r*sin(t))
def decks():
 global part
 part='deck'
 ps=[R(*q) for q in [(0,402,90,642),(90,90,396,642),(396,-32,656,642),(656,0,730,642),(730,0,896,331 if level else 319),(395,642,730,715)]]
 if level:
  # clipping at the edge drawn on sheet 2. Boundaries share the nosing vertices.
  hole=cut([polar(t) for t in ring(-pi,0,46)],(1,0,-484))
  ps=minus(ps,hole)
  ps=minus(ps,R(114,328,277,368))
  ps=minus(ps,[(157,368)]+[(157+43*cos(t),368+43*sin(t)) for t in ring(pi/2,pi,12)])
 else:
  ps.extend([R(730,319,860,410),R(896,108,914,216),[(914,108),(940,146),(940,178),(914,216)],R(518,715,616,739),[(518,739),(552,757),(582,757),(616,739)]])
 if level:
  for a,b,deep in stacks[level]:
   A=Axis(a,b,1)
   q=[A.p(x,z) for x,z in R(0,0,A.w,deep)]
   ps=minus(ps,q)
   prism('brick',q,-12,0)
 for p in ps:prism('floor',p,-12,0)
 floors.append(ps)
 part='stair'
 if level==0:
  for i,(l,r) in enumerate(pairs(ring(-pi,0,23))):
   h=168*(i+1)/23
   for a,b in pairs([l,(l+r)/2,r]):
    p=[polar(a),polar(b),polar(b,32),polar(a,32)]
    prism('tread',p,h-168/23,h);steps.append((p,h))
   beam('edge',(*polar(l,32),h),(*polar(l),h),.54)
  for rad in (32,104):
   line('edge',[(*polar(t,rad),168*i/46) for i,t in enumerate(ring(-pi,0,46))],1.2)
 # plan traces only where no relative heights are known
 part='trace'
 if level:
  for x in ring(157,277,10):beam('edge',(x,328,1),(x,368,1))
  for t in ring(pi*.5,pi,6):beam('edge',(157,368,1),(157+43*cos(t),368+43*sin(t),1))
  line('edge',[(114,368,1),(277,368,1),(277,328,1)])
  line('edge',[(484,324,1),(484,228,1)])
 else:
  for x in ring(141,273,12):beam('edge',(x,368,.7),(x,408,.7))
  for z in (368,408):beam('edge',(141,z,.7),(273,z,.7))
def arcade(points,no=()):
 global part
 part='post'
 for x,z in points:
  if (x,z) in cols:continue
  cols.add((x,z))
  for w,h,t in [(5,0,5),(3.8,5,24),(4.5,24,27),(2.6,27,96),(3.5,96,101),(4.6,101,108),(3,108,146)]:
   block('trim',x-w,z-w,x+w,z+w,h,t)
 for j,(a,b) in enumerate(pairs(points)):
  A=Axis(a,b,1);w=A.w
  A.box('trim',0,w,-4,4,139,153)
  A.box('arch',0,w,-5,5,150,152)
  A.box('trim',0,w,-6,6,153,156)
  for x in ring(4,w-4,round(w/10)):
   A.box('arch',x-.65,x+.65,-4.5,4.5,140,149)
  for s in [1,-1]:
   shape=[((0 if s==1 else w)+s*(3+min(35,w*.44)*(1-cos(t))),105+34*sin(t)) for t in ring(0,pi/2,13)]
   for (x,y),(xx,yy) in pairs(shape):
    A.shape('trim',[(x,y),(xx,yy),(xx,140),(x,140)],-2.5,2.5)
   for d in (-2.6,2.6):A.path('arch',shape,d,.8)
  if j in no:continue
  A.box('trim',0,w,-2,2,4,6);A.box('trim',0,w,-2.5,2.5,25,27)
  for x in ring(10,w-10,round((w-20)/7.6)):
   beam('trim',A.pt(x,6),A.pt(x,25),1)
   for y in (12,18):beam('trim',A.pt(x,y-1),A.pt(x,y+1),1.85)
def porch():
 global part
 part='deck'
 for q in [(0,0,396,90),(0,90,90,402),(730,410,830,697),(860,308,898,417),(120,642,220,715)]:
  block('stone',*q,-9,0)
 arcade([(8,8),(147,8),(286,8),(396,8)],[2])
 arcade([(8,8),(8,152),(8,292),(8,402)],[2])
 arcade([(826,422),(826,553),(826,689)])
 arcade([(730,689),(826,689)])

 part='outside'
 for a,b,side,n,h,d in [((898,325),(898,400),-1,6,46,12),((126,715),(214,715),1,4,29,12),((286,0),(396,0),-1,5,34,12),((0,292),(0,402),1,2,16,12)]:
  A=Axis(a,b,side)
  for j in range(n):
   A.box('stone',0,A.w,j*d,(j+1)*d,-h-2,-h*(j+1)/n)
  if n==6:
   for x in (-8.5,A.w+8.5):
    A.box('ashlar',x-5,x+5,-38,0,-10,5)
    A.box('ashlar',x-5,x+5,0,66,-h,0)
    A.box('trim',x-6,x+6,-38,66,0,4)
    A.box('arch',x-8.5,x+8.5,66,83,-h,7)


def details():
 global part
 part='ornament'
 for x,z,i,j in [(0,402,1,1),(90,90,1,1),(396,-32,1,1),(656,-32,-1,1),(896,0,-1,1),(896,331 if level else 329,-1,-1),(0,642,1,-1),(395,715,1,-1),(730,715,-1,-1),(730,331 if level else 410,-1,1)]:
  for k in range(13):
   w,d=(11,18) if k%2 else (18,11)
   block('trim',x-i*.84,z-j*.84,x+i*w,z+j*d,k*12,k*12+11.15)
   block('joint',x-i*.28,z-j*.28,x+i*w,z+j*d,k*12+11.15,k*12+11.7)
 for story,A,hood,h in hoods:
  if story!=level:continue
  if hood!='roundel':
   # Common eastern section. All heights relative to glazing apex.
   for j in [-1,1]:
    A.path('trim',[(j*35,h+3),(0,h+10)],-3,1.55)
    A.path('arch',[(j*35,h+6),(0,h+13)],-3.8,.75)
    for x in range(3,34,4):A.box('trim',j*x-1,j*x+1,-4,0,h+6-x*.2,h+10-x*.2)
    A.box('trim',j*35-2,j*35+2,-4,-1,h-25,h+20 if hood=='cap' else h+6)
    for y in (-25,-23,-5,1):A.box('arch',j*35-2.6,j*35+2.6,-5,0,h+y,h+y+1)
    A.shape('trim',[(j*35-2.3,h-25),(j*35+2.3,h-25),(j*35,h-31)],-4,0)
   if hood=='cap':
    for j in range(21):A.box('trim',j*4-41,j*4-39,-8,-2,h+17,h+21)
    A.box('trim',-45,45,-10,0,h+21,h+25)
    A.box('arch',-46,46,-11,0,h+25,h+26)
   else:
    for j in (-1,1):
     A.path('trim',[(j*45,h-4),(j*25,155)],-6,2.4)
     for k in range(4):A.path('arch',[(j*(39-k*4+3*cos(t)),h+2+k*6+3*sin(t)) for t in ring(0,2*pi,10)],-5,.74)
   continue
  for j in [-1,1]:
   A.path('trim',[(j*35,128),(0,135)],-3,2)
   for x in range(6,35,5):A.box('trim',j*x-1,j*x+1,-4,0,131-x*.2,135-x*.2)
   A.box('trim',j*35-2,j*35+2,-4,-1,98,141)
   A.path('arch',[(j*35,104),(j*35,131),(j*35,143)],-5,1.3)
   if hood=='roundel':
    A.path('trim',[(j*45,124),(j*25,155)],-6,2.4)
    for k in range(4):
     A.path('arch',[(j*(39-k*4+3*cos(t)),129+k*6+3*sin(t)) for t in ring(0,2*pi,10)],-5,.74)
  if hood=='roundel':A.path('arch',[(12*cos(t),144+12*sin(t)) for t in ring(0,2*pi,32)],-4,1.4)
 if level:
  for a,b,s in [((0,642),(395,642),-1),((730,331),(730,691),1),((0,402),(0,642),-1)]:
   A=Axis(a,b,s)
   for x in ring(12,A.w-12,round(A.w/24)):
    A.box('trim',x-1.6,x+1.6,-7,0,138,156)
    A.path('arch',[(x,137),(x,153)],-7,1)
 else:
  A=Axis((126,711),(214,711),-1)
  A.box('trim',0,88,-3,3,94,98)
  for s in (-1,1):
   A.path('trim',[(44+54*s,93),(44,136)],-4,2)
   for a,b,r in [(12,108,8),(25,104,4),(7,121,3)]:
    A.path('arch',[(44+s*(a+r*cos(t)),b+r*sin(t)) for t in ring(0,2*pi,16)],-4,1.25)
   A.box('trim',44+s*44-2,44+s*44+2,-3,3,0,100)
  A.box('trim',43,45,-3,3,91,134)
  for x in (126,214):
   A=Axis((x,642),(x,711),1)
   A.box('trim',0,73,-2,2,24,27)
   A.box('trim',0,73,-3,3,93,98)
   for y in (4,20,25):A.box('trim',65,80,-6,6,y,y+3)
   A.box('trim',69,77,-4,4,0,25)
   for v in range(8,68,8):beam('trim',A.pt(v,2),A.pt(v,24),1.2)
cols=set();stacks=[[],[]]
for level in (0,1):
 exterior();interiors();decks();details()
 if not level:porch()
 for e in E:
  if e['sheet']==level+1 and '-label' in e['id']:
   x,z,u,v=e['box'];rooms.append(dict(level=level,name=e['name'],at=[q*.0254 for q in P((x+u)/2,(z+v)/2)]))
print('Exterior groups:',collections.Counter((o['level'],o['type'].startswith('door')) for o in openings))
print('Stair clearance',min((156-h)*.0254 for p,h in steps if any(clip(q,p) for q in floors[1])))
assert stacks[0]==stacks[1] and len(stacks[0])==5
assert len(rooms)==16 and len(openings)==41
assert all(not clip(q,p) for j,p in enumerate(floors[1]) for q in floors[1][:j])
print(len(V),sum(map(len,M.values()))//3)
Path('windows.json').write_text(json.dumps(dict(units='inches except xyz_m, Y up. Sheet boxes at width 1600',profiles=catalog,windows=[q for q in openings if not q['type'].startswith('door')]),indent=1),encoding='utf8')
out=dict(vertices=V,indices=M,units='X,Z,Y metres local to level. Opening schedule inches',dy=4.2672,rooms=rooms,openings=openings,calibration=S)
Path('geometry.bin').write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),mtime=0))


