"""Run from singer-04a with sibling 04 and 03r directories present. No reprojection fits."""
import gzip,json,csv,hashlib,math
from pathlib import Path
from collections import Counter
P=Path
def read(n):return json.loads(gzip.decompress(P(n).read_bytes()))
a=read('../singer-04/geometry.bin');b=read('geometry.bin')
assert hashlib.sha256(P('../singer-04/geometry.bin').read_bytes()).hexdigest()=='0465e8d43bd4546c6b0f5f0b0090359ea9ae94da3286ec87235387ea78dbf01c'
s=b['calibration']
assert s==a['calibration'] and a['rooms']==b['rooms'] and a['dy']==b['dy']
for v in s[1:]:
 f=P('../references/singer-house-1869/originals')/v['file']
 assert hashlib.sha256(f.read_bytes()).hexdigest()==v['sha']
 assert abs(v['ppm']*.0254*v['baseline'][1]-v['baseline'][0])<1e-5
def triangles(m):
 for key,ids in m['indices'].items():
  if key.split('/')[1] in ('inner','stack','stair','trace','ornament') or key.startswith('1/deck/'):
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
o=writer('openings','N|План|Фасад|ID|Тип|Секций по ширине|Ось|Угол (дюймы)|От угла мм|X до мм|Z до мм|X после мм|Z после мм|Ширина до|Ширина после|Подоконник|Вершина до|Вершина после|Высота после|План центр граф. мм|Δ план до|Δ план после|Фасад центр граф. мм|Δ фасад до|Δ фасад после|Ширина план граф.|Ширина фасад граф.|Фасад низ граф.|Фасад верх граф.|Область плана сетка 1600|Область фасада сетка 1600|Примечание')
c=writer('changes','Объект|Проверяемая величина|Источник|Цель мм|Было мм|Стало мм|Абс. ошибка до мм|Абс. ошибка после мм')
def change(name,key,src,target,old,new):
 assert abs(new-target)<abs(old-target)
 c.writerow([name,key,src,*[round(x*25.4,1) for x in (target,old,new,abs(old-target),abs(new-target))]])
def mm(x):return round(x*25.4)
def grid(sheet,x,i=0):return (x-s[sheet]['origin'][i])*1000/s[sheet]['ppm']
def validate(m):
 # Test actual jamb centreline at head and sill, using wall vertices, on every facet
 verts=[{tuple(m['vertices'][i]) for i in m['indices'][f'{l}/wall/ashlar']} for l in [0,1]]
 for j,q in enumerate(m['openings'],1):
  x,z=q['center'];h=q['head'];r=q['width']/2
  dx,dz={16:(26,38),18:(-26,38),19:(34,18),21:(34,-18)}.get(j,(1,0) if q['sheet'] in (3,6) else (0,1))
  k=r/math.hypot(dx,dz)
  for sign,y in [(0,h),(-1,q['sill']),(1,q['sill'])]:
   if sign==0 and q['type'] in ('plain','rect','doorFlat'):continue
   p=tuple(round(t*.0254,6) for t in (x+sign*k*dx,z+sign*k*dz,y))
   assert p in verts[q['level']-1],(j,p)
validate(a);validate(b)


target={3:(216,'114+54+15+33'),26:(216,'114+54+15+33'),5:(216,'114+54+15+33'),28:(216,'114+54+15+33'),10:(260,'215+27+18'),11:(347,'395-30-18'),13:(661,'706-27-18'),14:(506,'443+27+15+21'),15:(645,'691-10-15-21'),39:(506,'443+27+15+21'),40:(645,'691-10-15-21')}
assert len(ids)==len(a['openings'])==len(b['openings'])==41
for j,(old,q,key) in enumerate(zip(a['openings'],b['openings'],ids),1):
 n=q['level'];f=q['sheet'];i=int(f in (4,5))
 key=f"{n}-"+('O' if key.isdigit() else '')+key
 e=E[key];box=e['box'];F=e['faceBox']
 A=mm(old['center'][i]);B=mm(q['center'][i])
 p=grid(n,(box[i]+box[i+2])/2,i)
 v=grid(f,(F[0]+F[2])/2)*(-1 if f in (4,6) else 1)
 corners={6:[90,396,656,896],3:[0,395,730,860],4:[0,331,410,715],5:[90,402,642]}[f]
 corner=min(corners,key=lambda x:abs(x-q['center'][i]))
 note={3:'Западная цепь +254 мм, местные размеры',4:'Интервал на плане 139 дюймов, на фасаде меньше',5:'Сверка с линиями веранды и служебным узлом',6:'Лист 6 расходится по ширинам участков. Размерные цепочки планов первичны'}[f]
 if j in target:
  goal,expr=target[j];change(j,'Ось '+('Z' if i else 'X'),f'{n}: {expr}',goal,old['center'][i],q['center'][i]);note+=' / '+expr
 else:assert A==B
 if old['head']!=q['head']:change(j,'Верх','3, y=638, графика',-grid(3,638,1)/25.4-168,old['head'],q['head'])
 if old['width']!=q['width']:change(j,'Ширина','1, 4′2″',50,old['width'],q['width'])
 if q['type']=='bay':note='Косая грань или центр эркера. Ширина фасада дана в проекции'
 if j==23:note='Западная дверь тамбура, ось графическая, ширина 4′2″'
 if j==6:note='Ось 365 сохранена. Проба 350 ухудшает обе графические привязки.'
 if j==9:note='Контур двери по листу 3, без фронтона'
 if j==4:note='Три филёнки на листе 6. Координата верхней кромки по двери, без обрамления'
 if j in (1,2,24,25):note+=' / оба окна относительно уступа, не сдвигать по фасаду'
 sections=4 if q['type']=='paired' else 1 if q['type']=='doorFlat' else 2
 o.writerow([j,n,f,key,q['type'],sections,'XZ'[i],corner,round(B-corner*25.4),*map(mm,old['center']),*map(mm,q['center']),mm(old['width']),mm(q['width']),mm(q['sill']),mm(old['head']),mm(q['head']),mm(q['head']-q['sill']),round(p),round(A-p),round(B-p),round(v),round(A-v),round(B-v),round((box[i+2]-box[i])*1000/s[n]['ppm']),round((F[2]-F[0])*1000/s[f]['ppm']),round(-grid(f,F[3],1)-4267.2*(n-1)),round(-grid(f,F[1],1)-4267.2*(n-1)),str(box),str(F),note])
print('All 41 aperture vertex checks passed')


# section checks on actual as-built faces. Model units are metres, coordinates X,Z,Y.
def points(m,key):
 return {tuple(round(t/.0254,3) for t in m['vertices'][i]) for i in m['indices'][key]}
for j,x,old,new in [('СВ',8,4,8),('В2',147,4,8),('В3',286,4,8),('В4',396,4,8),('С2',8,144,152),('С3',8,284,292),('Ю2',826,546,553),('Ю3',826,682,689),('Ю4',730,682,689)]:
 for m,z in ((a,old),(b,new)):
  assert (x-5,z-5,0) in points(m,'0/post/trim'),(j,z)
 change('Стойка '+j,'Z','1, наружная цепь',new,old,new)
for m,z in ((a,410),(b,422)):assert (821,z-5,0) in points(m,'0/post/trim')
change('Стойка Ю1','Край у тамбура','1, торец 417″',417,405,417)
for m,x,z in [(a,904,327),(b,898,325)]:
 v=points(m,'0/outside/stone')
 assert (x,z,round(-46/6,3)) in v
change('Южный вход','От двери до первой ступени','1, 3′2″',38,44,38)
change('Южный вход','Чистая ширина между тумбами','1, 6′3″',75,63,75)
change('Южный вход','Ось ступеней Z','1, 108+108+92+17+37,5',362.5,364.5,362.5)
# Direct control on the extracted plan footprints, using the same builder in memory only.
code=P('build.py').read_text('utf8').split("Path('geometry.bin').write_bytes")[0]
code=code.replace("def prism(m,q,h=0,t=156):","def prism(m,q,h=0,t=156):\n if not level and part in ['stack','inner','wall']: segments.append((q,h,t))")
env={};exec(code,env)
assert json.loads(json.dumps(env['M']))==b['indices'] and json.loads(json.dumps(env['V']))==b['vertices']
clip=env['clip'];area=env['area']
assert not any(clip(q,p) for p,h in env['steps'] for q,lo,hi in env['segments'] if lo<h and hi>h-168/23)
assert abs(sum(abs(area(clip(q,env['R'](556,324,628,396)))) for q in env['floors'][1])-72**2)<1e-5
assert len(set(h for p,h in env['steps']))==23
print('Grand stair, opening and landing OK. Same upper deck, masonry, partitions and stair meshes as 5291499.')
