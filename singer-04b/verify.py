"""Run from singer-04b with sibling 04a and 03r directories present. No reprojection fits."""
import gzip,json,csv,hashlib,math
from pathlib import Path
from collections import Counter
P=Path
def read(n):return json.loads(gzip.decompress(P(n).read_bytes()))
a=read('../singer-04a/geometry.bin');b=read('geometry.bin')
assert hashlib.sha256(P('../singer-04a/geometry.bin').read_bytes()).hexdigest()=='661139d5644f6904f058f33d1fdc0e05328902fd5ddd6aafee47d20b745019f3'
s=b['calibration']
assert s==a['calibration'] and a['rooms']==b['rooms'] and a['dy']==b['dy']
for v in s[1:]:
 f=P('../references/singer-house-1869/originals')/v['file']
 assert hashlib.sha256(f.read_bytes()).hexdigest()==v['sha']
 assert abs(v['ppm']*.0254*v['baseline'][1]-v['baseline'][0])<1e-5
def triangles(m):
 for key,ids in m['indices'].items():
  if key.split('/')[1] in ('inner','stack','stair','trace','post','deck','outside','leaf') or key.startswith('1/deck/'):
   yield key,[m['vertices'][i] for i in ids]
assert dict(triangles(a))==dict(triangles(b))
E={q['id']:q for q in json.loads(P('../singer-03r/survey.json').read_text('utf8'))['elements']}
for n in (1,2):
 e=E[str(n)+'-chainW'];assert sum(e['measuredInch'])-e['total']==10
ids='008 012 001 004 016 019 023 027 030 033 036 040 044 048 051 S01 S11 S21 W01 W11 W21 055 V 077 081 070 073 085 088 092 096 099 102 105 109 112 115 119 122 125 129'.split()
# V: west door of vestibule, not indexed by 03R. Geometric readings from plan 1 and elevation 3.
E['1-V']=dict(box=[1096,630,1149,654],faceBox=[1138,834,1195,943])
def writer(n,title):
 w=csv.writer(open(n+'.csv','w',encoding='utf-8-sig',newline=''),delimiter=';');w.writerow(title.split('|'));return w
def mm(x):return round(x*25.4)
def grid(sheet,x,i=0):return (x-s[sheet]['origin'][i])*1000/s[sheet]['ppm']
def validate(m):
 # Test actual jamb centreline at head and sill, using wall vertices, on every facet
 verts=[{tuple(m['vertices'][i]) for i in m['indices'][f'{l}/wall/ashlar']} for l in [0,1]]
 for j,q in enumerate(m['openings'],1):
  x,z=q['center'];h=q['head'];r=q['width']/2
  dx,dz={16:(26,38),18:(-26,38),19:(34,18),21:(34,-18)}.get(j,(1,0) if q['sheet'] in (3,6) else (0,1))
  k=r/math.hypot(dx,dz)
  peaks=[(0,h)]
  if q.get('profile')=='twin':
   peaks=[(sign*(r+3)/(2*r),h) for sign in (-1,1)]+[(-3/r,h-8),(3/r,h-8)]
  for sign,y in peaks+[(-1,q['sill']),(1,q['sill'])]:
   if sign==0 and q['type'] in ('plain','rect','doorFlat'):continue
   p=tuple(round(t*.0254,6) for t in (x+sign*k*dx,z+sign*k*dz,y))
   assert p in verts[q['level']-1],(j,p)
validate(a);validate(b)



from measure import axes,controls
controls()
A=axes()
o=writer('openings','N|ID|План|Фасад|Тип|Стена|Ширина мм|Подоконник мм|Ось модели мм|Ось план мм|Ось фасад мм|Δ план мм|Δ фасад 04А мм|Δ фасад 04B мм|Метод')
d=writer('changes','ID|Деталь|Лист|Отсчёт 1600|До мм|После мм|Оценка TIFF мм|Абс. Δ до мм|Абс. Δ после мм')
def test(id,kind,sheet,station,old,new,target):
 d.writerow([id,kind,sheet,station,*[round(x) for x in (old,new,target,abs(old-target),abs(new-target))]])
 assert abs(new-target)<abs(old-target)
assert len(b['openings'])==len(a['openings'])==41
assert len(set(e['id'] for e in b['openings']))==41
for j,(old,q) in enumerate(zip(a['openings'],b['openings']),1):
 f=q['sheet'];n=q['level'];i=int(f in (4,5));u=q['id']
 assert (old['center'],old['width'],old['sill'],old['type'])==(q['center'],q['width'],q['sill'],q['type'])
 assert u==str(n)+'-'+('O' if ids[j-1].isnumeric() else '')+ids[j-1]
 P1,F=q['plan'][1],q['elevation'][1];pc,fc=A.get(j,((P1[i]+P1[i+2])/2,(F[0]+F[2])/2))
 plan=grid(n,pc,i);fac=grid(f,fc)*(-1 if f in (4,6) else 1);z=q['center'][i]*25.4
 row=[j,u,n,f,q['profile'],q['wallId'],mm(q['width']),mm(q['sill']),round(z),round(plan),round(fac),round(z-plan),round(z-fac),round(z-fac),'TIFF' if j in A else '04A / 03R']
 o.writerow(row)
 if j in A:print(row)
 if q['profile']=='twin':
  y,frame={1:(785.92,12.23),2:(785.17,11.61),24:(613.56,9.03),25:(615.59,9.58)}[j]
  test(u,'Верх светового проёма',6,y,old['head']*25.4,q['head']*25.4,-grid(6,y,1)-4267.2*(n-1))
  test(u,'Посадка рамы от наружной грани',n,'доля толщины стены',24*.44*25.4,q['frameDepth']*25.4,frame*25.4)
  assert q['frameDepth']+1.15<q['splayFrom']<q['depth']
 else:assert old['head']==q['head']
assert sum(len(v) for v in json.loads(P('windows.json').read_text('utf8'))['profiles'].values())==36
# Direct control on the extracted plan footprints, using the same builder in memory only.
code=P('build.py').read_text('utf8').split("Path('geometry.bin').write_bytes")[0]
code=code.replace("def prism(m,q,h=0,t=156):","def prism(m,q,h=0,t=156):\n if not level and part in ['stack','inner','wall']: segments.append((q,h,t))")
env={};exec(code,env)
assert json.loads(json.dumps(env['M']))==b['indices'] and json.loads(json.dumps(env['V']))==b['vertices']
clip=env['clip'];area=env['area']
assert not any(clip(q,p) for p,h in env['steps'] for q,lo,hi in env['segments'] if lo<h and hi>h-168/23)
assert abs(sum(abs(area(clip(q,env['R'](556,324,628,396)))) for q in env['floors'][1])-72**2)<1e-5
assert len(set(h for p,h in env['steps']))==23
print('Grand stair, opening and landing OK. Same upper deck, masonry, partitions and stair meshes as cec2acb.')


# Small local translation in memory; no test geometry is saved.
shift={q['id']:.5 for q in b['openings'] if not q['type'].startswith('door')}
probe={}
exec(code.replace('SHIFT={}','SHIFT='+repr(shift)),probe)
for orig,moved in zip(b['openings'],probe['openings']):
 assert abs(math.dist(orig['center'],moved['center'])-shift.get(orig['id'],0))<1e-6
for k,idx in b['indices'].items():
 if k.endswith('/glass'):
  assert len(idx)==len(probe['M'][k])
  assert all(abs(math.dist(b['vertices'][i],probe['V'][j])-.0127)<2e-6 for i,j in zip(idx,probe['M'][k]))
 if k.startswith(('0/ornament/','1/ornament/')):
  for i,j in zip(idx,probe['M'][k],strict=True):
   x,z,y=b['vertices'][i]
   if z<.33 and (abs(x-526*.0254)<1.2 or abs(x-764*.0254)<1.2):
    assert abs(probe['V'][j][0]-x-.0127)<2e-6
print('Window movement check passed')
