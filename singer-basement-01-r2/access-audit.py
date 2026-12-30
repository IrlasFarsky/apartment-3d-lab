import json,gzip,math
from pathlib import Path
p=Path('singer-interior-06-r2/geometry.bin')
d=json.loads(gzip.decompress(p.read_bytes()))
rect=(141*.0254,368*.0254,273*.0254,408*.0254)
x0,z0,x1,z1=rect
def clip(poly,i,b,sign):
    out=[]
    for a,c in zip(poly,poly[1:]+poly[:1]):
        u=sign*(a[i]-b);v=sign*(c[i]-b)
        if u>=-1e-10:out.append(a)
        if (u>=-1e-10)!=(v>=-1e-10):
            t=u/(u-v);out.append([a[j]+t*(c[j]-a[j]) for j in range(3)])
    return out
def area(p):
    return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1])))/2 if p else 0
for name in ['0/deck/floor','0/deck/stone','0/inner/plaster','0/wall/ashlar','0/stack/brick','0/stair/tread']:
    indices=d['indices'][name];found=0;areas={}
    for i in range(0,len(indices),3):
        t=[d['vertices'][ix] for ix in indices[i:i+3]];p=t
        for axis,b,s in [(0,x0,1),(0,x1,-1),(1,z0,1),(1,z1,-1)]:p=clip(p,axis,b,s)
        a=area(p)
        if a>1e-8:
            if all(abs(q[2]-t[0][2])<1e-8 for q in t):areas[round(t[0][2],4)]=areas.get(round(t[0][2],4),0)+a
            found+=1
    print(name,'projected triangles',found,'horizontal area by height',areas)
print('proposed rectangle',rect,'width',z1-z0,'length',x1-x0,'area',(x1-x0)*(z1-z0))
