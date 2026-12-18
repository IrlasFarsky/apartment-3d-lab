import json
from pathlib import Path
D=json.loads(Path('survey.json').read_text(encoding="utf-8"))
G=json.loads(Path('measured.json').read_text())['parts']
for n in range(1,7):
 s=D['sheets'][n];x,y=s['origin'];m=s['ppm'];k=s['k'];w=s['width'];h=s['height']
 def svg(body):
  return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><g transform="scale({k})">{body}</g></svg>'
 def pts(p):return ' '.join('%.3f,%.3f'%tuple(a) for a in p)
 layers=[]
 for id,ps,l,t,kind in G:
  if n<3:
   if not id.startswith(str(n)+'-') or kind in ('lintel','sill'):continue
   p=[(x+a*m,y+b*m) for a,b in ps]
   color={'section':'#4c7472','wall':'#115656','stack':'#934935'}[kind]
   layers.append((0,f'<polygon points="{pts(p)}" fill="{color}" stroke="#0a4140" stroke-width=".6"/>'))
  elif t is not None:
   def pr(a,b):return [(a,b),(-b,a),(b,-a),(-a,-b)][n-3]
   for j,q in enumerate(ps):
    u,v=pr(*ps[j-1]);U,V=pr(*q)
    if abs(u-U)<1e-5:continue
    a=x+m*u;b=x+m*U;L=y-l*m;T=y-t*m
    p=[(a,L),(a,T),(b,T),(b,L)]
    fill='#81a6a2' if abs(v-V)<.01 else '#426c6a'
    layers.append(((v+V)/2,f'<polygon points="{pts(p)}" fill="{fill}" stroke="#204c4b" stroke-width=".7"/>'))
 b=''.join(v for _,v in sorted(layers,key=lambda a:a[0]))
 for e in D['elements']:
  if e['sheet']!=n:continue
  if e.get('trace') and ('-L' in e['id'] or '-A' in e['id']):
   b+=f'<polyline points="{pts(e["trace"])}" fill="none" stroke="#925236" stroke-width="1.5"/>'
 if n>2:
  for height in [4.2672,8.2296,8.5344,13.2588]:
   b+=f'<path d="M296 {y-height*m}h1060" stroke="#a05424" stroke-dasharray="7 5" stroke-width="1"/>'
 Path(f'b{n}.svg').write_text(svg(b))
 d=''
 for j,e in enumerate([i for i in D['elements'] if i['sheet']==n and i['id'] in D['marks']]):
  a,c,r,v=e['box'];color='#b32c20' if e['status']=='MISMATCH' else '#825000'
  d+=f'<rect x="{a}" y="{c}" width="{r-a}" height="{v-c}" fill="{color}" fill-opacity=".06" stroke="{color}" stroke-width="2.1"/><circle cx="{a}" cy="{c}" r="11" fill="{color}"/><text x="{a}" y="{c+4.4}" text-anchor="middle" fill="white" font-size="13" font-family="Arial">{j+1}</text>'
 Path(f'd{n}.svg').write_text(svg(d))

 if n>2:
  guide=''
  for e in D['elements']:
   if e['sheet']==n and e.get('profile'):
    guide+=f'<polyline points="{pts(e["profile"])}" fill="none" stroke="#ad4931" stroke-width="2.1"/>'
  Path(f'g{n}.svg').write_text(svg(guide))
