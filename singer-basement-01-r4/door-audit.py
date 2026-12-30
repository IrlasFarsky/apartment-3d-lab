import gzip,json
from pathlib import Path
r=json.loads(gzip.decompress(Path('singer-secret-00/level-1.bin').read_bytes()))
# Exact line intersections on a horizontal probe at a doorway height.
def hits(axis,value,y,lo,hi):
    out=[]
    for row in r:
        if row['kind'] not in ['wall','inner']:continue
        vs=row['pts']
        for i in range(0,len(vs),9):
            t=[vs[i+j:i+j+3] for j in (0,3,6)]
            a=[]
            for j in range(3):
                u,v=t[j],t[(j+1)%3]
                if (u[1]-y)*(v[1]-y)<0:
                    f=(y-u[1])/(v[1]-u[1]);a.append([u[k]+f*(v[k]-u[k]) for k in range(3)])
            if len(a)!=2:continue
            u,v=a
            if (u[axis]-value)*(v[axis]-value)>0 or abs(u[axis]-v[axis])<1e-10:continue
            f=(value-u[axis])/(v[axis]-u[axis]);d=u[2-axis]+f*(v[2-axis]-u[2-axis])
            if lo<=d<=hi:out.append((round(d,5),row['kind']))
    return sorted(set(out))
print('kitchen aperture at z 10.6934:',hits(2,10.6934,1,2.4,8.0))
print('landing boundary at z 9.8552:',hits(2,9.8552,1,0,9))
print('guest aperture at z 8.2042:',hits(2,8.2042,1,2.4,7))
