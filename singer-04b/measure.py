import math,sys,hashlib,json,gzip
from pathlib import Path
from functools import lru_cache
ref=json.loads(Path('../singer-03r/survey.json').read_text('utf8'))['sheets']
bit=[bytes(int(not i&(128>>j)) for j in range(8)) for i in range(256)]
@lru_cache(6)
def scan(n):
 r=ref[n];assert hashlib.sha256((Path('../references/singer-house-1869/originals')/r['file']).read_bytes()).hexdigest()==r['sha']
 return Path('work/%s.raw'%n).read_bytes()
def find(n,x1,x2,y1,y2,axis=0,threshold=.49):
 r=ref[n];k=r['width']/1600;stride=(r['width']+31)//32*4
 l,t,b,d=[round(a*k) for a in (x1,y1,x2,y2)];raw=scan(n)
 rows=[b''.join(bit[i] for i in raw[z*stride+l//8:z*stride+(b+7)//8])[l%8:l%8+b-l] for z in range(t,d)]
 a=[sum(u)/len(u) for u in (rows if axis else zip(*rows))]
 clusters=[]
 for i,p in enumerate(a):
  if p<threshold:continue
  if not clusters or i>clusters[-1][-1]+2:clusters.append([])
  clusters[-1].append(i)
 return [round(((t if axis else l)+sum(i*a[i] for i in g)/sum(a[i] for i in g))/k,2) for g in clusters]

def controls():
 # Frame intersections at opposite ends of each of the six originals.
 for n in range(1,7):
  yy=[find(n,x,x+35,60,122,1,.48)[0] for x in [188,1404]]
  hh=[find(n,x,x+35,1158,1213,1,.48)[-1]-yy[i] for i,x in enumerate([188,1404])]
  xx=[find(n,122,178,y,y+44)[0] for y in (135,1015)]
  ww=[find(n,1450,1510,y,y+44)[0]-xx[i] for i,y in enumerate((135,1015))]
  print('sheet',n,'mm/px',round(1000/ref[n]['ppmNative'],2),'frame dx,dy',ww,hh,'tilt',round(math.degrees(math.atan((yy[1]-yy[0])/1216)),3))
def pair(n,x,y,i=0):
 u=find(n,x-50,x+50,y+4,y+19) if not i else find(n,x+13,x+26,y-40,y+40,1,.63)
 l=min(u,key=lambda z:abs(z-(y-21 if i else x-34)))
 r=min(u,key=lambda z:abs(z-(y+21 if i else x+34)))
 assert abs((r-l)-(42 if i else 68))<3
 return (l+r)/2
def axes():
 # Centrelines of frame strokes independent of 03R's labelled rectangles.
 result={}
 for n in (1,2):
  for key,x,y,fx,fy in [('library',851,187,719,814 if n==1 else 632),('living',1083,223,469,814 if n==1 else 632)]:
   v=find(6,fx-41,fx+41,fy,fy+54)
   # middle of the two edges of the central mullion, excluding trim
   center=(max(p for p in v if p<fx-1)+min(p for p in v if p>fx+1))/2
   p=pair(n,x,y)
   result[{('library',1):1,('living',1):2,('library',2):24,('living',2):25}[key,n]]=(p,center)
  for y,x,j in [(736,592,14),(872,466,15)]:
   v=find(4,x-9,x+9,*((839,893) if n==1 else (655,720)))
   result[j+25*(n-1)]=(pair(n,1046,y,1),sum(v)/len(v))
 return result
if __name__=='__main__':
 controls()
 for j,(p,f) in sorted(axes().items()):
  print(j,round(p,2),round(f,2))
