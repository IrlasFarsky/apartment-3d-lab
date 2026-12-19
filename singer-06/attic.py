from model import *
# All face paths use XY ground, Z up. Only generated 06 surfaces are exported.
mesh=collections.defaultdict(list);bars=[];windows=[];gables=[];checks=[]
def put(name,p):
 q=[]
 for pt in p:
  if not q or dist(q[-1],pt)>1e-7:q.append(pt)
 if len(q)>1 and dist(q[0],q[-1])<1e-7:q.pop()
 if len(q)<3:return
 def size(i):
  a,b=diff(q[i],q[0]),diff(q[i+1],q[0])
  return math.sqrt(sum((a[j]*b[j-1]-b[j]*a[j-1])**2 for j in range(3)))
 good=[i for i in range(1,len(q)-1) if size(i)>1e-9]
 if not good:return
 if len(good)<len(q)-2:
  for i in good:put(name,[q[0],q[i],q[i+1]])
  return
 mesh[name].append(q)
def bar(name,a,b,t):
 if dist(a,b)>1e-6:bars.append([name,a,b,t])
def slab(name,poly,z,t,cap=True,bottom=True):
 a=[list(p)+[z] for p in poly];b=[list(p)+[t] for p in poly]
 if bottom:put(name,a)
 if cap:put(name,b)
 for (p,q),(u,v) in zip(pairs(a),pairs(b)):put(name,[p,q,v,u])
def block(name,b,z,h,**kw):slab(name,rect(*b),z,h,**kw)
def ring(name,p,q):
 for (a,b),(c,d) in zip(pairs(p),pairs(q)):put(name,[a,b,d,c])
def cutout(poly):
 assert signed(poly)>0
 return [[a[1]-b[1],b[0]-a[0],a[0]*b[1]-b[0]*a[1]] for a,b in pairs(poly)]
def arc(x,z,w,h,kind):
 if kind=='circle':return [[x+w*.5*cos(t*pi/24),z+h*.5+h*.5*sin(t*pi/24)] for t in range(48)]
 # Crown with two curved legs. Low pointed heads on the north elevation.
 rise=min(.42*h,w*(.32 if kind=='segment' else .83))
 return [[x-w/2,z],[x+w/2,z]]+[[x+w*.5*cos(t*pi/24),z+h-rise+rise*(.72*sin(t*pi/24)+.28*(1-abs(cos(t*pi/24))))] for t in range(25)]
def smaller(poly,x,z,s):return [[x+(u-x)*s,z+(v-z)*s] for u,v in poly]
def window(id,side,at,dep,x,z,w,h,kind,sheet,pattern='diamond',pair=False):
 outer=arc(x,z,w,h,kind);mid=z+h*.5
 def scene(q,d):return [at(l,d)+[t] for l,t in q]
 def band(q,d,t):ring('reveal',scene(q,d),scene(q,t))
 band(outer,0,dep)
 innerp=smaller(outer,x,mid,.88)
 seat=min(.067,dep*.56)
 ring('frame',scene(outer,seat),scene(innerp,seat))
 casing=smaller(outer,x,mid,1.15 if not pair else 1.09)
 ring('trim',scene(casing,-.048),scene(outer,-.048))
 band(casing,-.048,0);band(outer,-.048,0)
 for a,b in pairs(scene(casing,-.052)):bar('bead',a,b,.019)
 put('glass' if pattern!='oculus' else 'dark',scene(innerp,seat+.012))
 def rod(a,b,s=.014):bar('sash',at(a[0],seat-.008)+[a[1]],at(b[0],seat-.008)+[b[1]],s)
 if pattern=='diamond':
  spacing=min(.25,w*.42)
  for m in [-1.6,1.6]:
   for i in range(-5,6):
    c=mid-m*x+i*spacing*1.6
    pts=[]
    for a,b in pairs(innerp):
     v=a[1]-a[0]*m-c;t=b[1]-b[0]*m-c
     if v*t<=0 and abs(v-t)>1e-9:pts.append([l+v/(v-t)*(u-l) for l,u in zip(a,b)])
    if len(pts)>=2:rod(pts[0],pts[-1],.011)
  rod([x-w*.44,mid],[x+w*.44,mid],.026)
  bar('trim',at(x-w*.64,-.05)+[z-.05],at(x+w*.64,-.05)+[z-.05],.045)
 elif pattern=='quatrefoil':
  for a in range(4):
   cx=x+.207*w*cos(a*pi/2);cz=mid+.207*w*sin(a*pi/2)
   for p,q in pairs(arc(cx,cz-.174*w,.348*w,.348*w,'circle')):rod(p,q,.024)
 windows.append(dict(id=id,side=side,xyz=at(x,0)+[z],width=w,height=h,head=kind,reveal=dep,setback=seat,frame='rebate and raised surround',pattern=pattern,sheet=sheet,status='INFERRED',evidence='DOCUMENTED silhouette; DERIVED local scale; glazing and depth INFERRED'))
 return outer
# Gable positions include two north projections. The east relief below the eaves belongs to floor 2.
holes={}
for id,j,ax,front,sg,ref in G:
 at=uv(j,ax,front,sg);holes[id]=[]
 if id in ['W','S']:
  holes[id].append(window(id+'-Q',id,at,th,0,11.86,.846,.846,'circle',ref,'quatrefoil'))
 if id=='W':holes[id].append(window('W-R',id,at,th,0,9.22,.954,.954,'circle',ref,'oculus'))
 if id in ('NE','NW'):holes[id].append(window(id+'-1',id,at,th,0,9.66,.934,1.46,'segment',ref))
 gables.append(dict(id=id,sheet=ref,axis=ax,face=front,thickness=th,top=height(at()),windows=len(holes[id]),status='DERIVED',depth='INFERRED'))
# External shell down to the actual wall heads, interior starts at the finished attic floor.
for w,bot in ((wall,Z),(inner,H)):
 for p,q in pairs(w):
  j=0 if p[1]==q[1] else 1
  fixed=p[1-j];ax=0;void=[]
  for id,jj,c,front,sg,ref in G:
   if jj==j and abs(fixed-front-(th*sg if w==inner else 0))<1e-6 and min(p[j],q[j])<c<max(p[j],q[j]):
    ax=c;void=holes[id]
  pos=uv(j,ax,fixed,1)
  for a,b,abc in split(pos,min(p[j],q[j])-ax,max(p[j],q[j])-ax,main):
   l=val(abc,pos(a));h=val(abc,pos(b));assert min(l,h)>bot-1e-7
   parts=[[[a,bot],[b,bot],[b,h],[a,l]]]
   for o in void:parts=minus(parts,cutout(o))
   for section in parts:put('wall',[pos(t)+[z] for t,z in section])
# Return soffit along outer rim of the slab. Floor volume reaches inner faces only.
for t in tiles(inner):
 parts=[rect(*t)]
 for b in feet+[stairHole]:parts=minus(parts,box(*b))
 for p in parts:
  put('floor',[a+[H] for a in p]);put('ceiling',[a+[Z] for a in p])
for a,b in pairs(rect(*stairHole)):put('floor',[a+[Z],b+[Z],b+[H],a+[H]])
# Trace the paired verges on the outside of each historic gable.
for id,j,ax,front,sg,ref in G:
 at=uv(j,ax,front,sg)
 for side in (-1,1):
  L=(3.25 if id=='E' else 4.12 if id=='W' else 4.07 if id=='S' else 3.11)
  path=lambda u:at(side*u,-.042)
  for l,h,a in split(path,0,L,main):
   for gap,rad in [(.102,.063),(.205,.023)]:
    bar('trim',path(l)+[val(a,path(l))-gap],path(h)+[val(a,path(h))-gap],rad)
  if id in ('NE','NW','W'):
   for i in range(1,int(L/.19)):
    s=i*.19;pt=path(s);z=height(pt)-.2
    if z>8.80:bar('trim',pt+[z],pt+[z-.105],.024)
# Dormer cheek and front panels are intersections with the unmodified host planes.
for id,j,ax,front,sg,w,e,ridge,sheet,px in D:
 at=uv(j,ax,front,sg)
 depth=.11
 def head(u):return ridge-abs(u)*(ridge-e)/w
 pair=sheet==6;void=[]
 for n,x in enumerate((-.31,.31) if pair else [0]):
  z={3:9.31,4:9.16,5:9.39,6:9.34}[sheet]
  h={3:1.415,4:1.51,5:1.39,6:1.66}[sheet]
  width=.518 if pair else .796 if sheet!=5 else .84
  q=window(id+('-ab'[1+n] if pair else ''),id,at,depth,x,z,width,h,'segment' if sheet==5 else 'lancet',sheet,pair=pair)
  for u,v in q:assert height(at(u,depth))<v<head(u),(id,u,v)
  void.append(q)
 # Sill bed connecting both skins at the exact intersection with the host.
 u,v=at(-w,0);x,y=at(w,depth)
 for k,p,a in main:
  _,q=cut(p,box(min(x,u),min(y,v),max(x,u),max(y,v)))
  if q:put('dormer',plane(q,a))
 for dep in [0,depth]:
  path=lambda u:at(u,dep)
  for lo,hi in [(-w,0),(0,w)]:
   for a,b,abc in split(path,lo,hi,main):
    p=[[a,val(abc,path(a))],[b,val(abc,path(b))],[b,head(b)],[a,head(a)]]
    assert p[0][1]<p[3][1] and p[1][1]<p[2][1],(id,p)
    parts=[p]
    for q in void:parts=minus(parts,cutout(q))
    for section in parts:put('dormer',[path(t)+[z] for t,z in section])
 for sign in (-1,1):
  path=lambda v:at(sign*w,v)
  for a,b,abc in split(path,0,8 if id=='DN' else 3.6,main):
   za=val(abc,path(a));zb=val(abc,path(b))
   if min(za,zb)>=e:continue
   if zb>e:b=a+(b-a)*(e-za)/(zb-za);zb=e
   if za>e:a=b+(a-b)*(e-zb)/(za-zb);za=e
   put('cheek',[path(a)+[za],path(b)+[zb],path(b)+[e],path(a)+[e]])
  # projecting thin hood on each pointed head
  a,b=at(0,-.088)+[ridge],at(sign*w,-.088)+[e]
  bar('trim',a,b,.061)
  bar('bead',a[:2]+[ridge-.142],b[:2]+[e-.142],.025)
  put('hood',[a,b,at(sign*w)+[e],at(0)+[ridge]])
# New masonry sits directly on its matching 04B block. Heads are simplified, not internal flue models.
for c in K:
 x,y,u,v=c['shaft'];base0=c['base'];top=c['head'];n=c['pots'];shoulder=H+.19
 block('brick',base0,Z,shoulder,cap=False,bottom=False)
 for p in minus([rect(*base0)],box(x,y,u,v)):put('brick',[pt+[shoulder] for pt in p])
 block('brick',[x,y,u,v],shoulder,top-.54,bottom=False,cap=False)
 block('cap',[x-.055,y-.055,u+.055,v+.055],top-.54,top-.46)
 alongX=u-x>=v-y
 for i in range(n):
  l=(u-x if alongX else v-y)/n
  a,b=(x+(i+.5)*l,(y+v)/2) if alongX else ((x+u)/2,y+(i+.5)*l)
  w=min(l*.437,.18)
  for off,lo,hi,m in [(0,-.46,-.085,'brick'),(.016,-.085,0,'cap')]:
   rad=w+off
   block(m,[a-rad,b-rad,a+rad,b+rad],top+lo,top+hi,bottom=False)
  put('pot',[pt+[top+.001] for pt in rect(a-w*.7,b-w*.7,a+w*.7,b+w*.7)])
# Sheet 2: 16 rises, arrow toward +X after the quadrant.
stair=[];rise=(H-4.2672)/16
def step(p,i):
 z=4.2672+i*rise
 slab('step',p,z-rise,z)
 stair.append(dict(path=p,h=z,riseIndex=i))
for i in range(5):
 def turn(t):return ins(157-43*sin(t),368+43*cos(t))
 step([ins(157,368),turn(i*pi/10),turn((i+.5)*pi/10),turn((i+1)*pi/10)],i+1)
step(rect(*ins(114,328,157,368)),5)
for i in range(10):step(rect(*ins(157+12*i,328,169+12*i,368)),i+6)
# Only attach guard to the new slab, never to the existing second-floor geometry.
for y in [328,368]:
 for x in [166,191,216,241,266,277]:
  a=ins(x,y);bar('rail',a+[H],a+[min(H+.84,height(a,withD)-.04)],.017)
 for x,u in zip([166,191,216,241,266],[191,216,241,266,277]):
  a,b=ins(x,y),ins(u,y);bar('rail',a+[min(H+.84,height(a,withD)-.04)],b+[min(H+.84,height(b,withD)-.04)],.025)
# Use original mesh for untouched faces; replace only clipped display polygons.
replace=sorted(removed)
for k,p,a in shell:
 if k in replace or k.startswith('D'):put('roof:'+k,plane(p,a))
for i,q in zones:put('map'+str(i),[p+[H+.012] for p in q])
catalog=dict(stage='SINGER-06',source='a8cfe9c421d1c4e4ed5e667afe5fa225b30d233e',datum=[0,4.2672,Z,H,13.2588],wall=wall,inner=inner,gables=gables,windows=windows,stacks=K,dormers=D,opening=stairHole,rise=rise,steps=stair,metrics=meas,gross=gross,replace=replace,areas=removed)
def rounded(x):
 if type(x)==float:return round(x,8)
 if type(x) in (tuple,list):return [rounded(t) for t in x]
 if isinstance(x,dict):return {k:rounded(t) for k,t in x.items()}
 return x
def save():
 # Integral includes space above the stair opening. Subtract the masonry shoulders,
 # shaft and the narrow strip between front and back dormer planes.
 frontVol=0
 for id,j,ax,front,sg,w,e,ridge,sheet,px in D:
  at=uv(j,ax,front,sg)
  u,v=at(-w,0);x,y=at(w,.11)
  for _,q,a in cells(dparts[id],inner,[]):
   _,p=cut(q,box(min(x,u),min(y,v),max(x,u),max(y,v)))
   for k,sub,abc in main:
    if not p:continue
    for t in (cut(p,cutout(sub if signed(sub)>0 else sub[::-1]))[1],):
     for i in range(1,len(t)-1):
      tri=[t[0],t[i],t[i+1]]
      frontVol+=area(tri)*sum(val(a,pt)-val(abc,pt) for pt in tri)/3
 net=stats([c['shaft'] for c in K])[0]['volume']-.19*sum(area(rect(*c['base']))-area(rect(*c['shaft'])) for c in K)
 catalog.update(envelopeVolume=gross['volume']+frontVol,netVolume=net,dormerFrontVolume=frontVol,outlineArea=area(wall),heightThresholds=[0,1,1.5,1.8,2,2.2])
 print('net air',net)
 Path('attic.json').write_text(json.dumps(rounded(catalog),separators=(',',':')))
 Path('attic.bin').write_bytes(gzip.compress(json.dumps(rounded(dict(mesh=mesh,bars=bars)),separators=(',',':')).encode(),mtime=0))
 print('mesh',[(k,len(v)) for k,v in mesh.items() if not k.startswith('map')],len(bars))
if __name__=='__main__':save()

