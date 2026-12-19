from audit import *
rows=[]
for n in [16,18,20,21,22]:
 rise=4.2672/n;run=3.048/(n-6);pitch=math.degrees(math.atan(rise/run))
 steps=[(p['riseIndex'],p['path']) for p in json.load(open('../singer-06/attic.json'))['steps'][:6]]
 for i in range(n-6):
  x=157*inch+i*run;steps.append((6+i,rect(x,328*inch,x+run,368*inch)))
 steps.append((n,rect(*ins(277,328,313,368))))
 gaps=[]
 for i,p in steps:
  heights=[val(a,t) for k,q,a in freeShell for t in crop(p,list(planes(q)))]
  if min(t[0] for t in p)<stairHole[0]-eps:heights.append(Z)
  for b in feet:assert area(crop(p,box(*b)))<eps**2
  gaps.append(min(heights)-4.2672-i*rise)
 print(n,rise,run,pitch,min(gaps[:-1]),gaps[-1])
 rows.append([n,rise,run,pitch,min(gaps[:-1]),gaps[-1]])
s='<svg xmlns="http://www.w3.org/2000/svg" width="1150" height="880" font-family="Arial" fill="#204340"><rect width="100%" height="100%" fill="#f7f5ef"/><text x="38" y="46" font-size="26">SINGER 06A   /   Служебная лестница · разрезы прямой части</text>'
for j,(n,h,b,p,clear,landing) in enumerate(rows):
 x=50+(j%3)*370;y=460+(j//3)*360;d=f'M{x} {y}'
 for i in range(n-6):d+=f' v{-h*79} h{b*79}'
 s+=f'<path d="{d} v{-h*79} h60" fill="none" stroke="#226b63" stroke-width="3"/><text x="{x}" y="{y-300}" font-size="20">{n} подъёмов · {p:.1f}°</text><text x="{x}" y="{y+28}" font-size="18">{1000*h:.1f} × {1000*b:.1f} мм</text>'
s+='<text x="788" y="583" font-size="18">Верхняя площадка</text><text x="788" y="617" font-size="18">Просвет ≥ 1,832 м</text><text x="788" y="660" font-size="18">Длина марша 3,048 м</text><text x="788" y="703" font-size="18">Пять забежных сохранены</text><text x="788" y="747" font-size="18">В модели остаётся 16</text></svg>'
Path('stairs.svg').write_text(s,'utf8')

