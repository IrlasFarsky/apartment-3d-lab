import math,json,itertools
from pathlib import Path
out=Path(__file__).parent
s=json.loads((out.parent/'reboot-03b/specification.json').read_text())
C=s['components'];F=s['roof']
def sub(p,q):return tuple(a-b for a,b in zip(p,q))
def add(p,v,t):return tuple(a+t*b for a,b in zip(p,v))
def val(f,p):return f[0]*p[0]+f[1]*p[1]+f[2]
def pairs(p):return zip(p,p[1:]+p[:1])
def side(p,q):
 x,z=sub(q,p);return (-z,x,z*p[0]-x*p[1])
def mask(P):return [side(p,q) for p,q in pairs(P)]
def cut(P,lines):
 for l in lines:
  R=[]
  for a,b in pairs(P):
   u,v=val(l,a),val(l,b)
   if u>=0:R.append(a)
   if u*v<0:R.append(add(a,sub(b,a),u/(u-v)))
  P=R
 return P
def area(p):return sum(x*b-z*a for (x,z),(a,b) in pairs(p))/2
def rect(x,z,X,Z):return [(x,z),(X,z),(X,Z),(x,Z)]
planes={};groups=[];limits=[]
for tag,D,fs in C:
 names=[tag[0].upper()+str(i+1) for i in range(len(fs))]
 planes.update(zip(names,fs));groups.append((mask(D),names));limits+=mask(D)
def which(p):
 return max((min((val(planes[n],p),n) for n in names) for box,names in groups if all(val(l,p)>=-1e-8 for l in box)),default=(-100,''))
# Independent arrangement of all pairs, no use of roofLines.
ls=[(i,j,sub(f,g)) for (i,f),(j,g) in itertools.combinations(planes.items(),2)]
def edges():
 for i,j,(a,b,c) in ls:
  if a*a+b*b<1e-15:continue
  k=math.hypot(a,b);n=(a/k,b/k);d=(-b/k,a/k);p=add((0,0),n,-c/k)
  stops=sorted(set(round(-val(l,p)/v,10) for l in limits+[r for u,w,r in ls if i in (u,w)] if abs(v:=l[0]*d[0]+l[1]*d[1])>1e-9))
  intervals=[]
  for u,v in zip(stops,stops[1:]):
   if v-u<1e-7:continue
   m=add(p,d,(u+v)/2)
   if not(-1<m[0]<15 and -1<m[1]<16):continue
   l,r=[which(add(m,n,h))[1] for h in (-1e-7,1e-7)]
   if {l,r}!={i,j}:continue
   if intervals and abs(intervals[-1][1]-u)<1e-7 and intervals[-1][2]==r:intervals[-1][1]=v
   else:intervals.append([u,v,r,l])
  for u,v,r,l in intervals:
   A,B=add(p,d,u),add(p,d,v)
   f,g=planes[r],planes[l]
   slopes=[f[0]*n[0]+f[1]*n[1],-g[0]*n[0]-g[1]*n[1]]
   drop=val(f,B)-val(f,A)
   kind='ендова' if min(slopes)>1e-7 else ('конёк' if abs(drop)<1e-6 else 'ребро') if max(slopes)<-1e-7 else 'перелом'
   yield A,B,r,l,kind,slopes
E=list(edges())
def check():
 total=0;over=0;err=0
 for i,f in enumerate(F):
  P=f['xz'];h=f['plane'];total+=area(P)
  assert area(P)>0
  for a,b in pairs(P):assert min(val(side(a,b),p) for p in P)>-1e-6
  for p in P+[add(a,sub(b,a),.5) for a,b in pairs(P)]:
   err=max(err,abs(which(p)[0]-val(h,p)))
  for g in F[:i]:over+=abs(area(cut(P,mask(g['xz']))))
  for box,ns in groups:
   # Is there any open polygon where another component is above this face?
   Q=cut(P,box+[sub(planes[n],h) for n in ns])
   if area(Q)>1e-8:assert max(abs(min(val(planes[n],p) for n in ns)-val(h,p)) for p in Q)<1e-6
 xs,zs=[sorted(set(p[i] for _,D,_ in C for p in D)) for i in [0,1]]
 union=sum((b-a)*(d-c) for a,b in zip(xs,xs[1:]) for c,d in zip(zs,zs[1:]) if which(((a+b)/2,(c+d)/2))[1])
 print(total,over,union,err)
 return total,over,union,err
total,over,union,err=check()
def xyz(p):return [p[0],p[1],which(p)[0]]
def segment(a,b,D):
 u,v=0,1
 for l in mask(D):
  h,k=val(l,a),val(l,b)
  if max(h,k)<0:return
  if min(h,k)<0:
   if h<0:u=max(u,h/(h-k))
   else:v=min(v,h/(h-k))
 if v-u>1e-6:return add(a,sub(b,a),u),add(a,sub(b,a),v)
colors={'ендова':'#087982','перелом':'#82589d','конёк':'#473621','ребро':'#986336'}
palette=['#dbd5c6','#bdd1d1','#b0bec1','#d8c6ae','#c6d6c6','#eadabd','#b6c8cf']
def section(title,D,zone,reason,fix):
 es=[];nodes={};facets=[];used=set()
 def idx(a):
  key=tuple(round(q,6) for q in a)
  if key not in nodes:nodes[key]=len(nodes)+1
  return nodes[key]
 for a,b,r,l,k,g in E:
  ends=segment(a,b,D)
  if not ends:continue
  p,q=ends;idx(p);idx(q);es.append((p,q,r,l,k,g))
 for f in F:
  P=cut(f['xz'],mask(D))
  if area(P)<1e-8:continue
  name=next(n for n,v in planes.items() if v==f['plane']);used.add(name);facets.append((P,name))
 def plot(mode):
  ax=mode==1
  def proj(p):
   x,z,h=xyz(p)
   return (x+.30*z,.18*x-.85*z-.34*h) if ax else (x,-z)
  points=[proj(p) for P,n in facets for p in P]
  xs,ys=zip(*points);k=min(884/(max(xs)-min(xs)),675/(max(ys)-min(ys)))
  def xy(p):
   x,y=proj(p);return (480+k*(x-(min(xs)+max(xs))/2),390+k*(y-(min(ys)+max(ys))/2))
  def pts(P):return ' '.join('%.2f,%.2f'%xy(a) for a in P)
  def line(a,b,c,th,mark=False):
   return f'<polyline points="{pts([a,b])}" stroke="{c}" fill="none" stroke-width="{th}" '+('marker-end="url(#arr)"' if mark else '')+'/>'
  def label(p,msg,c='#1d3338',dx=0,dy=0):
   x,y=xy(p);return f'<text x="{x+dx}" y="{y+dy}" text-anchor="middle" fill="{c}" font-family="Arial" font-weight="bold" font-size="17" stroke="#fffaf1" stroke-width="4" paint-order="stroke">{msg}</text>'
  svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 780"><defs><marker id="arr" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 0 5Z" fill="#12588b"/></marker></defs><rect width="960" height="780" fill="#faf7ef"/>'
  for P,n in facets:
   col=palette[list(planes).index(n)%7]
   if mode!=2:svg+=f'<polygon points="{pts(P)}" fill="{col}" stroke="{col}" stroke-width="1"/>'
   elif mode==2:svg+=f'<polygon points="{pts(P)}" fill="none" stroke="#c7c2b9" stroke-width=".8"/>'
  for a,b,r,l,t,g in es:
   dh=xyz(b)[2]-xyz(a)[2];d=math.dist(a,b);flat=t=='ендова' and abs(dh)<1e-6
   svg+=line(a,b,'#c24629' if flat else colors[t],5 if flat else 2.6)
   if mode==3 and t=='ендова' and not flat and d*k>42:
    if dh>0:a,b=b,a
    svg+=line(add(a,sub(b,a),.19),add(a,sub(b,a),.81),'#12588b',4,True)
   if mode==4 and flat:
    if a[0]>b[0]:a,b=b,a
    mid=add(a,sub(b,a),.5)
    if d<.2:
     svg+=line(add(a,(-1,0),.34),add(b,(1,0),.24),'#12588b',4,True)+label(mid,'→ 1,4 мм',dy=-20)
    else:
     for e in [a,b]:svg+=line(mid,e,'#12588b',5,True)
     svg+=label(mid,'▲ +%.1f мм'%(d*5),dy=-18)
  if mode in [0,1,3]:
   done=set()
   for P,n in sorted(facets,key=lambda u:-area(u[0])):
    if n in done or area(P)*k*k<1400:continue
    done.add(n);m=tuple(sum(v)/len(P) for v in zip(*P))
    if mode==3:
     a,b,_=planes[n];v=(-a/math.hypot(a,b),-b/math.hypot(a,b))
     svg+=line(add(m,v,-18/k),add(m,v,18/k),'#12588b',4,True)
    else:svg+=label(m,n)
  if mode==2:
   placed=[]
   for p,i in nodes.items():
    x,y=xy(p)
    svg+=f'<circle cx="{x}" cy="{y}" r="4" fill="#122f37"/>'
    for dx,dy in [(14,-11),(-20,21),(24,24),(-24,-21),(0,42),(0,-39)]:
     if all(abs(x+dx-u)>32 or abs(y+dy-v)>20 for u,v in placed):break
    placed.append((x+dx,y+dy));svg+=label(p,str(i),dx=dx,dy=dy)
  svg+='</svg>';file=f'{zone}-{mode+1}.svg';(out/file).write_text(svg,encoding='utf-8')
  return f'<figure><a href="{file}"><img src="{file}"></a><figcaption>{mode+1} · '+['План · север сверху','Косоугольная аксонометрия','Каркас · номера в таблице','Сток по уклону','Эскиз разуклонки · не проект'][mode]+'</figcaption></figure>'
 page=f'<h2>{title} · FAIL</h2><p>{reason}</p><p>{fix}</p><div class="grid">'+''.join(plot(i) for i in range(5))+'</div>'
 page+='<details><summary>Вершины каркаса · X, Z, Y в метрах</summary><table><tr><th>№</th><th>X</th><th>Z</th><th>Y</th></tr>'
 for p,i in nodes.items():page+='<tr><td>%d</td><td>%.5f</td><td>%.5f</td><td>%.5f</td></tr>'%(i,*xyz(p))
 page+='</table>Включены точки отсечения рамкой. Серые швы разбиения исключены из нумерации.</details><details><summary>Плоскости и линии пересечения</summary><pre>'
 for n in sorted(used):page+='%s  Y = %.7f X %+.7f Z %+.7f\n'%(n,*planes[n])
 page+='</pre><div class="scroll"><table><tr><th>Узлы</th><th>Скаты</th><th>Тип</th><th>Длина в плане</th><th>ΔY</th><th>Поперечные производные</th></tr>'
 for a,b,r,l,t,g in es:page+='<tr><td>%d–%d</td><td>%s / %s</td><td>%s</td><td>%.5f</td><td>%+.5f</td><td>%+.4f / %+.4f</td></tr>'%(idx(a),idx(b),r,l,t,math.dist(a,b),xyz(b)[2]-xyz(a)[2],*g)
 return page+'</table></div></details>'
page="""<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Кровля · 03B.1</title><style>body{background:#f1ede4;color:#203638;max-width:1180px;margin:auto;padding:3%;font:17px/1.53 system-ui}h1,h2{font: bold clamp(28px,4vw,47px) Georgia}h2{border-top:2px solid;padding-top:20px;font-size:30px}p{max-width:86ch}figure{margin:0;background:#faf7ef}figcaption{padding:9px 14px;font-weight:600}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:15px}img{width:100%;display:block}details{margin:14px 0;padding:12px;background:#fffaf1}summary{cursor:pointer}pre,.scroll{overflow:auto}td,th{padding:5px;border-bottom:1px solid #ccc;font-size:14px}a{color:#176365}</style>
<b>THE FORSAKEN HOUSE　 /　REBOOT-03B.1</b><h1>Проверка сопряжений кровли</h1>
<p>Привязка к окружностям — UNCERTAIN. Скриншот не поступил. Проверены западный узел около Z=7,2 и восточный стык большого южного щипца с боковым скатом. Выводы относятся только к этим координатам. <a href="../reboot-03b/#roof">Сверить исходный план</a>.</p>
<p>Нажмите на схему для увеличения. <b style="color:#c24629">Красный — горизонтальное дно</b>, бирюзовый — наклонная ендова, фиолетовый — перелом без сбора воды, коричневый — ребро или конёк. Синие стрелки показывают падение. Рамка обрезает скаты. На эскизе поправки стрелки показывают предлагаемый отвод.</p>"""
page+=section('А · Запад',rect(-.45,4.6,6.35,10.25),'west','Слева три близкие горизонтали. На Z=7,000 главный конёк M1/M2 с отметкой +12,900. Под ним на плане, Z=7,1701, лежит горизонтальная ендова M2/W1 от X=2,5304 до 5,6868 на +12,8132. Длина 3,156 м, падение 0. Поперёк дно поднимается с обеих сторон. Концы имеют выходы, но в середине нет гравитационного уклона. Севернее конька W1/W2 (+12,850 на Z=7,200) линия Z=7,2723 — перегиб M2/W2. Вода продолжает идти на север. Пунктир ендовы здесь ошибочен.','Предложение для M2/W1 — разделить поток из середины к обоим концам. При пробном 1% подъём центра 15,8 мм. Запас до соседнего гребня всего 36,8 мм. Проверить место для фальцев и выхода на M2/W3. Линию M2/W2 обозначить как смену уклона.')
page+=section('Б · Восток и южный щипец',rect(8.9,-.45,14.18,9.75),'east','Продольная линия X=11,9514 при Z=3,6991…5,9128 — равенство M4 и S2. Оба ската падают на восток с производными −1,24590 и −1,69492. Это смена крутизны, а не ендова. Аналогично важно отличить от неё настоящие ендовы M1/S3 на Z=5,9404 (+12,3596, длина 1,811 м) и S3/E1 на Z=6,4280 (+11,8720, длина 0,139 м). Обе горизонтальны. Во вторую с запада сходятся два потока M4/E1 и M4/S3. Выход на востоке через S2/E1, далее M4/E1 к карнизу.','Длинную ендову развести к двум концам от подъёма 9,1 мм при пробном 1%. Для короткой предусмотреть цельный лоток к востоку с переходом на S2/E1. Перепад 1,4 мм на 139 мм слишком мал для уверенности с учётом допусков. Нужен увеличенный рабочий узел с проверкой реального уклона. Стрелка удлинена для читаемости.')
page+="""<h2>Что установлено</h2><p>FAIL относится к естественному стоку и маркировке. Разрывов основных плоскостей в проверенных узлах не найдено. По графу понижений у горизонтальных участков есть хотя бы один не повышающийся путь к наклонному выходу. Замкнутой чаши с обязательным подъёмом воды не выявлено. Нулевой уклон допускает застой. Расход воды, снег, прогибы, фальцы и примыкания труб не рассчитаны. 1% — пример для сравнения, не норматив.</p>
<p>Независимый расчёт использует исходные ограничения областей и плоскости, без готовой классификации рёбер. Внутри компонента берётся нижняя плоскость, среди компонентов верхняя. Для пары i,j линия задаётся (aᵢ−aⱼ)X+(bᵢ−bⱼ)Z+cᵢ−cⱼ=0. Интервалы обрезаны по смене активной плоскости с обеих сторон. При двух положительных производных внутрь граней получаем ендову, двух отрицательных — водораздел, разных знаках — перегиб. Направление воды в плане (−a,−b).</p>
<p>По 78 выпуклым фрагментам основной крыши сумма площадей в плане и площадь объединения исходных областей совпадают — 223,067 м². Сумма численных перекрытий менее 10⁻¹⁰ м². На вершинах и серединах сторон отклонение от огибающей менее 10⁻¹² м. Выпуклые грани без внутренних самопересечений, единая высота над каждой внутренней точкой. Площади не учитывают вырезы труб. Данные и координаты приведены без округления в файле проверки.</p>
<p>В исходных drawing.py и sheets.py плоскости фасадов, перспектив и плана берутся из одного массива roof. Пунктир добавлен отдельно в плане. Наружный силуэт согласуется по вершинам и конькам, скрытые за ними линии нельзя подтвердить по фасадам. Ниже исходные виды 03B. Внутренняя разуклонка на них не показана.</p><div class="grid">"""
for f in ['west','east','front','garden','north','south']:page+=f'<a href="../reboot-03b/{f}.webp"><img loading="lazy" src="../reboot-03b/{f}.webp"></a>'
page+='</div><p><a href="numbers.json">Координаты, плоскости и пересечения JSON</a> · <a href="audit.py">Расчёт Python</a></p>'
(out/'numbers.json').write_text(json.dumps(dict(order='X Z Y',planes=planes,vertices=[[xyz(p) for p in f['xz']] for f in F],edges=[[xyz(a),xyz(b),r,l,t,g] for a,b,r,l,t,g in E]),ensure_ascii=False),encoding='utf8')
(out/'index.html').write_text(page,encoding='utf8')
