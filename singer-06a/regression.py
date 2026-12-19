from audit import *
import subprocess,hashlib
new=json.load(gzip.open('attic.bin'))
assert old['mesh']==new['mesh']
assert hashlib.sha256(Path('../singer-05b/roof.json').read_bytes()).hexdigest()=='4e619ec0653c11fef5f335d732c193506d76b24bc5d4556d330abc244d21a9b3'
def run2(data):
 errors=[];n=0;dup=set()
 for key in ['wall','cheek','dormer','hood','trim','glass','frame','reveal']:
  for q in data['mesh'][key]:
   mark=tuple(sorted(map(tuple,q)))
   assert mark not in dup;dup.add(mark)
   for i in range(1,len(q)-1):
    assert math.hypot(*cross(diff(q[i],q[0]),diff(q[i+1],q[0])))>1e-11
   if key in ['wall','dormer','cheek']:
    # contact with its OWN upper faces only; cheeks stand above the parent by design
    if key=='wall':
     h,ids,co=scan([q]);assert h<eps and co<1e-8
    elif key=='cheek':
     for pt in q:assert min(abs(height(pt[:2],s)-pt[2]) for s in (main,withD))<eps
    else:
     for pt in q:assert pt[2]<=height(pt[:2],withD)+eps
 for i,row in enumerate(data['bars']):
  if row[3]!=.063:continue
  n+=1;h,ids,co=scan(cylinder(row));assert co<1e-8
  if h>eps:errors.append([i,sorted(ids),round(h*1000,4)])
 assert n==10
 return errors
bad=run2(old);print('bad',bad);assert len(bad)==5 and not run2(new)
assert [i for i,(a,b) in enumerate(zip(old['bars'],new['bars'])) if a!=b]==[t[0] for t in bad]
for i,_,_ in bad:
 row=new['bars'][i];assert row[3]>.042
 assert abs(row[1][2]-old['bars'][i][1][2])<.011
# Independent controls: a crossing with all vertices below a V, and coincident surfaces.
v=[[0,0,.4],[2,0,.4],[0,2,.4]]
assert all(p[2]<abs(p[0]-1) for p in v)
assert max(p[2]-abs(p[0]-1) for p in crop(v,[[1,0,-1]]))>.39
assert area(crop(v,list(planes(xy0:=[p[:2] for p in v]))))==2
def rgb(f):
 return subprocess.check_output(['ffmpeg','-loglevel','error','-i','work/'+f+'0.png','-pix_fmt','rgb24','-f','rawvideo','-'])
A,B,C=map(rgb,['old','test','new'])
for x,y,u,v in [(680,560,772,630),(360,226,431,343),(915,211,978,331)]:
 t=[3*(j*1440+i) for j in range(y,v) for i in range(x,u)]
 print(x,[(sum(a[i]-b[i]>9 for i in t),sum(abs(a[i]-b[i])>9 for i in t)) for a,b in [(A,B),(B,C)]])

