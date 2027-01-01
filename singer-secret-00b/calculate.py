import json,gzip,base64,os,math,hashlib
from pathlib import Path
P=Path(__file__).resolve().parent
S=json.loads((Path(os.environ['TEMP'])/'secret00b-survey.json').read_text(encoding='utf-8'))
rows=S['rows']; old=[r for i in range(4) for r in json.loads(gzip.decompress((P.parent/'singer-secret-00'/f'level-{i}.bin').read_bytes()))]
def sig(r):return hashlib.sha256(json.dumps(r['pts'],separators=(',',':')).encode()).hexdigest()
prior={sig(r) for r in old};current={sig(r) for r in rows}
patch={'remove':[r['id'] for r in old if sig(r) not in current],'add':[r for r in rows if sig(r) not in prior]}
F=-2.95; C=-.3048; H=3.9624; X0=15.0368; X1=11.78; Z0=2.95; Z1=4.05; W=Z1-Z0; axis=(Z0+Z1)/2; L=X0-X1; landing=16.0528-X0; rise=-F/14; going=L/13; relief=.08; soffit=C+.13
oldMeta=json.loads((P.parent/'singer-secret-00'/'survey.json').read_text(encoding='utf-8'))
def box(name,lo,hi,kind,level):
 return dict(name=name,lo=lo,hi=hi,kind=kind,level=level)
def route(name,points,level,style='shared'):
 return dict(name=name,points=points,level=level,style=style)
walls=[
 box('Торец клетки',[11.68,0,2.85],[X1,H,4.15],'orange',1),
 box('Задняя стенка',[X1,0,Z1],[16.0528,H,4.15],'orange',1),
 box('Передняя стенка',[X1,0,2.85],[15.08,H,Z0],'orange',1),
 box('Последний косяк',[16.00,0,2.85],[16.0528,H,Z0],'orange',1),
 box('Надпроёмная стенка',[15.08,2.22,2.85],[16.00,H,Z0],'orange',1),
 box('Боковина подвала',[X1,F,2.85],[X0,C,Z0],'orange',0),
 box('Боковина подвала',[X1,F,Z1],[X0,C,4.15],'orange',0)]
flight=box('Лестничный габарит',[X1,F,Z0],[X0,1.9,Z1],'blue',1)
top=box('Верхняя площадка',[X0,0,Z0],[16.0528,2.22,Z1],'blue',1)
bottom=box('Нижняя площадка',[X1-1.016,F,Z0],[X1,F+2.10,Z1],'blue',0)
fixed=box('Неподвижные секции шкафа',[11.68,0,2.61],[15.055,2.28,2.85],'wood',1)
sweep=box('Огибающий габарит движения шкафа',[15.055,0,2.61-.955],[15.055+math.hypot(.955,.24),2.28,2.85],'orange',1)
vaultSweep=box('Панель VAULT: огибающая движения',[13.0014,0,11.49],[13.83,2.83,12.31],'orange',1)
northSweep=box('Дверь кабинета: огибающая движения',[12.62,F,7.25],[12.62+math.hypot(1.074,.045),-.855,8.3762],'orange',0)
southSweep=box('Дверь хранилища: огибающая движения',[16.532,F,10.5214],[16.532+math.hypot(.972,.045),-.855,11.55],'orange',0)
steps=[]
for i in range(13):
 a=X0-i*going;b=a-going
 steps.append(box(f'Ступень {i+1}',[b,F,Z0],[a,-rise*(i+1),Z1],'blue',0))
routes=[
 route('Библиотека → шкаф → площадка',[[15.65,.06,1.92],[15.64,.06,2.40],[15.64,.06,axis],[X0,.06,axis]],1,'new'),
 route('Потайной марш',[[X0,.06,axis],[X1,F+.06,axis]],0,'new'),
 route('Марш → кабинет',[[X1,F+.06,axis],[11.13,F+.06,axis],[11.13,F+.06,7.45],[13.1572,F+.06,7.45]],0,'new'),
 route('Кабинет → коридор → хранилище',[[13.1572,F+.06,7.45],[13.1572,F+.06,9.40],[17.018,F+.06,9.40],[17.018,F+.06,13.00],[15.494,F+.06,14.224]],0),
 route('Столовая → VAULT (осмотр ниши)',[[14.0,.06,11.9253],[13.12,.06,11.9253],[12.3714,.06,11.9253]],1,'new'),
 route('Возможное направление тоннеля · только направление',[[11.40,F+.08,1.9],[11.40,F+.08,-.2032],[11.40,F+.08,-1.7]],0,'future')]
# Exact clipping of source triangles, 1mm contact tolerance.
def clip(poly,k,b,s):
 out=[]
 for a,c in zip(poly,poly[1:]+poly[:1]):
  d=s*(a[k]-b);e=s*(c[k]-b)
  if d>=0:out.append(a)
  if (d>=0)!=(e>=0):
   t=d/(d-e);out.append([x+t*(y-x) for x,y in zip(a,c)])
 return out
def tris(r):
 q=r['pts']
 return ([q[i+j:i+j+3] for j in (0,3,6)] for i in range(0,len(q),9))
struct=[(r,list(tris(r))) for r in rows if r['level'] in (0,1,2) and r['kind'] in ['wall','inner','stack','stair','basement-wall','foundation','basement-beam','frame','leaf','post']]
def hits(b):
 out={};lo=b['lo'];hi=b['hi']
 for r,ts in struct:
  n=0
  for t in ts:
   if any(max(v[k] for v in t)<lo[k]+.001 or min(v[k] for v in t)>hi[k]-.001 for k in range(3)):continue
   p=t
   for k in range(3):
    p=clip(p,k,lo[k]+.001,1)
    if p:p=clip(p,k,hi[k]-.001,-1)
    if not p:break
   if len(p)>=3:n+=1
  if n:out[r['id']]=n
 return out
checks=[]
for b in [flight,top,bottom,*walls,fixed,sweep,vaultSweep,northSweep,southSweep]:
 h=hits(b); checks.append({'name':b['name'],'hits':h});print(b['name'],h)
# Route verification with 600 mm nominal cylinder, conservative rectangular corridors.
for r in [routes[0],routes[2],routes[3]]:
 for a,b in zip(r['points'],r['points'][1:]):
  floor=0 if r['level']==1 else F
  lo=[min(a[0],b[0])-.30,floor+.08,min(a[2],b[2])-.30];hi=[max(a[0],b[0])+.30,floor+1.85,max(a[2],b[2])+.30]
  h=hits({'lo':lo,'hi':hi});checks.append({'name':r['name']+' '+str(a[0::2])+'→'+str(b[0::2]),'hits':h});print('route',a,b,h)
# Upper-floor slab area subtraction: operate on actual R4 deck only, retain old R4 aperture.
deck=next(r for r in rows if r['id']=='1-deck-101')
def fan(p):
 out=[]
 for i in range(1,len(p)-1):
  a,b,c=p[0],p[i],p[i+1];ab=[b[k]-a[k] for k in range(3)];ac=[c[k]-a[k] for k in range(3)]
  if sum((ab[k]*ac[(k+1)%3]-ab[(k+1)%3]*ac[k])**2 for k in range(3))>1e-16:out.extend([a,b,c])
 return out
def area(p):
 return abs(sum(a[0]*b[2]-a[2]*b[0] for a,b in zip(p,p[1:]+p[:1])))/2 if p else 0
out=[];removed={}
for t in tris(deck):
 y=t[0][1]
 if max(abs(p[1]-y) for p in t)>1e-8 or not (abs(y)<1e-6 or abs(y-C)<1e-6):
  out.extend(t);continue
 lo=X1-relief if abs(y-C)<1e-6 else X1
 rest=t
 for k,b,s in [(0,lo,1),(0,X0,-1),(2,Z0,1),(2,Z1,-1)]:
  if not rest:break
  out.extend(fan(clip(rest,k,b,-s)));rest=clip(rest,k,b,s)
 removed[round(y,4)]=removed.get(round(y,4),0)+area(rest)
def quad(a,b,c,d):out.extend(fan([a,b,c,d]))
quad([X0,C,Z0],[X0,C,Z1],[X0,0,Z1],[X0,0,Z0])
for z in [Z0,Z1]:
 quad([X1,C,z],[X0,C,z],[X0,0,z],[X1,0,z])
 quad([X1-relief,C,z],[X1,C,z],[X1,soffit,z],[X1-relief,soffit,z])
quad([X1,soffit,Z0],[X1,soffit,Z1],[X1,0,Z1],[X1,0,Z0])
quad([X1-relief,soffit,Z0],[X1,soffit,Z0],[X1,soffit,Z1],[X1-relief,soffit,Z1])
quad([X1-relief,C,Z0],[X1-relief,C,Z1],[X1-relief,soffit,Z1],[X1-relief,soffit,Z0])
cutDeck={**deck,'pts':[round(v,5) for p in out for v in p]}
print('slab removed (m2)',removed)
assert abs(removed[0]-L*W)<1e-5 and abs(removed[-.3048]-(L+relief)*W)<1e-5
# Conservative swept standing capsule: high point from the trailing support sample;
# contact with underside is based on full 300 mm horizontal body radius.
def feet(u):
 a=u-.216
 if a<=0:return 0
 if a>=L:return F
 return -(int(a/going)+1)*rise
def minimum(recess):
 best=(10,0)
 for i in range(int((L+1.1)*1000)+1):
  u=i/1000;y=feet(u)
  ceiling=H
  if u+.30>=L:ceiling=soffit if recess and u+.30<L+relief else C
  if ceiling-y<best[0]:best=(ceiling-y,u)
 return best
print('clearance before, after',minimum(False),minimum(True),'portal',2.22)
# Physical clearance of the swinging shelf relative to the proposed cell.
# Pivot at the front of the bookshelf. Each point has 0<=u<=.955 and
# 0<=v<=.24, hence x>=15.055 through the entire outward 0..90° sweep.
shelfMax=15.055+math.hypot(.955,.24)
assert shelfMax<16.0528 and 15.055<=15.08 and 15.055+.955>=16.00
openWidth=16.00-(15.055+.24)
assert openWidth>.60 and 15.64-.30>=15.055+.24 and 15.64+.30<=16.00
print('shelf clearance',openWidth,'swing clearance wall',16.0528-shelfMax)
# Upper ceiling: exact projection of bottom faces at +3.9624.
roofArea=0
for r in rows:
 if r['level']!=2 or r['kind']!='deck':continue
 for t in tris(r):
  if not all(abs(v[1]-H)<1e-5 for v in t):continue
  pp=t
  for k,b,sign in [(0,11.68,1),(0,16.0528,-1),(2,2.85,1),(2,4.15,-1)]:pp=clip(pp,k,b,sign)
  roofArea+=area(pp)
print('upper ceiling area',roofArea)
assert abs(roofArea-(16.0528-11.68)*(W+.2))<1e-5
# Future direction intersects existing foundation. This is intentionally a blocked
# direction marker, never a proposed excavated volume.
futureHits=hits({'lo':[10.95,F+.08,-1.7],'hi':[11.85,F+2.10,.1]})
print('future foundation obstruction',futureHits)
assert any('basement' in k or 'plinth' in k for k in futureHits)
# Existing reserve usable polygons reused from SECRET-00; current metrics match.
cabinet=next(r for r in S['basement']['rooms'] if r['id']=='reserveNorth'); store=next(r for r in S['basement']['rooms'] if r['id']=='reserveSouth')
assert abs(cabinet['area']-43.845074)<1e-5 and abs(store['area']-32.456064)<1e-5
metrics={'run':L,'going':going,'rise':rise,'angle':math.degrees(math.atan2(rise,going)),'width':W,'landing':landing,'lowerLanding':1.016,'headBefore':minimum(False)[0],'headAfter':min(2.22,minimum(True)[0]),'cutArea':L*W,'reliefArea':relief*W,'cabinetOriginal':cabinet['area'],'cabinetAfter':cabinet['area']-L*(W+.2),'afterLanding':cabinet['area']-L*(W+.2)-1.016*W,'store':store['area'],'libraryCell':(16.0528-11.68)*(W+.2),'vault':[.6096,1.0414,.5842],'removed':removed,'shelfOpenWidth':openWidth,'shelfSweepWallClearance':16.0528-shelfMax,'ceilingArea':roofArea,'futureObstruction':futureHits}
print('metrics',metrics)
meta={'base':'ebeedd13accf2b92093519a7ba721b0f05919cb2','rooms':S['rooms'],'basement':S['basement'],'attic':S['attic'],'reserveCells':oldMeta['reserveCells'],'patch':patch,'cutDeck':cutDeck,'proposal':{'walls':walls,'steps':steps,'routes':routes,'checks':checks,'metrics':metrics,'opening':[X1,Z0,X0,Z1],'top':top,'bottom':bottom,'sweep':sweep}}
(P/'concept.b64').write_bytes(base64.b64encode(gzip.compress(json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode(),mtime=0)))
(P/'checks.json').write_text(json.dumps({'base':meta['base'],'metrics':metrics,'checks':checks,'sourceRows':len(rows),'reused':sum(sig(r) in prior for r in rows)},ensure_ascii=False,indent=2),encoding='utf-8')
