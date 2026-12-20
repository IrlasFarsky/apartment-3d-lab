import sys
from pathlib import Path
Path('work').mkdir(exist_ok=True)
sys.path.insert(0,'../singer-06a')
from audit import *
root=Path('../singer-06b')
src=json.load(gzip.open(root/'attic.bin'))
house=json.load(gzip.open('../singer-04b/geometry.bin'))
I=.0254
def inch(p):return [round(x/I,4) for x in p]
if __name__=='__main__':
 print(D)
 for f in r['faces']:
  if f['id'] in 'R13 R14 R12 G1 G2 E1 E2'.split():print(f['id'],list(map(inch,f['xyz'])))
 print(len(r['trim']),r['trim'][:1])
 for row in src['bars']:
  if row[3]==.063:print(row)
 print(collections.Counter((n,r0) for n,a,b,r0 in src['bars']))
 for k,idx in house['indices'].items():
  p=[inch(house['vertices'][i]) for i in idx]
  m=[i for i,(x,y,z) in enumerate(p) if 107<x<233 and y>=641.999 and z>=92 and k.startswith('0/')]
  if m:print(k,min(m),max(m),len(m),p[m[0]],p[m[-1]])
 print(K)
