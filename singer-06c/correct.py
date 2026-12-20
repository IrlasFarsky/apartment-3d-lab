from probe import *
import copy,hashlib
out=copy.deepcopy(src)
mesh=out['mesh']
mesh['support']=[]
mesh['soffit']=[]
mesh['scroll']=[]
def face(key,q):
 mesh[key].append([[v*I for v in p] for p in q])
def block(x,y,u,v,lo,hi,key='support',skip=()):
 ring=[(x,y),(u,y),(u,v),(x,v)]
 def level(z):return [[a,b,z(a,b) if callable(z) else z] for a,b in ring]
 A,B=level(lo),level(hi)
 for name,q in zip(['bottom','top','east','south','west','north'],[A[::-1],B]+[[p,q,t,s] for (p,q),(s,t) in zip(pairs(A),pairs(B))]):
  if name not in skip:face(key,q)
def roofZ(k):
 return lambda x,y:val(base[k]['abc'],[x*I,y*I])/I
# Restricted edit list for 04B. Offset is in triangle indices, not vertices.
remove={'0/ornament/trim':[[7896,8160],[8196,8232],[8892,8928]],'0/ornament/arch':[[888,6648]]}
for k,L in remove.items():
 for i,j in L:
  for t in house['indices'][k][i:j]:
   x,y,z=inch(house['vertices'][t])
   assert 108<x<232 and 641.99<y<723 and 0<=z<=140
# Retain the three paired rings of 04B. Continuous joints instead of 16 capped rods.
for sign in (-1,1):
 for a,b,rad in [(12,121.25,8),(12+math.sqrt(14.5**2-4**2),117.25,4),(5.25,121.25+math.sqrt(13.5**2-6.75**2),3)]:
  rims=[]
  for j in range(48):
   t=j*pi/24
   rims.append([[170+sign*(a+(rad+1.25*math.cos(u))*math.cos(t)),715+1.25*math.sin(u),b+(rad+1.25*math.cos(u))*math.sin(t)] for u in [i*pi/4 for i in range(8)]])
  for A,B in pairs(rims):
   for (p,q),(s,t) in zip(pairs(A),pairs(B)):face('scroll',[p,q,t,s])
# Sheet 1 axes from the retained pedestals. Sheet 3 openwork, tie and slopes.
for k,x,x0,x1 in [('R13',126,108,170),('R14',214,170,232)]:
 h=roofZ(k)
 under=lambda a,b:h(a,b)-4
 block(x0,642,x1,727,under,h,'soffit',('top','east','south' if x0==108 else 'north'))
 block(x-2,712,x+2,718,28,104,skip=('top','bottom'))
 seat=lambda a,b:h(a,b)-8
 block(x-3,642,x+3,712,104,under,skip=('top','east','west'))
 block(x-3,712,x+3,718,104,seat,skip=('top','east'))
 block(max(x0,123),712,min(x1,217),718,seat,under,skip=('top','south' if x0==108 else 'north'))
 block(max(x0,169),712,min(x1,171),718,112,seat,skip=('top','bottom','south' if x0==108 else 'north'))
block(129,712,211,718,104,112,skip=('south','north'))
# Continuous tapered bearing on each arcade. Split precisely at hips and returns.
for k,x,y,u,v in [('G1',8,2,396,14),('G2',2,8,14,402),('R12',820,410,832,695),('R12',730,683,820,695)]:
 p=[[x,y],[u,y],[u,v],[x,v]]
 if k=='G1':p=[[8,2],[396,2],[396,14],[14,14],[8,8]]
 if k=='G2':p=[[2,8],[8,8],[14,14],[14,402],[2,402]]
 for a,b in pairs(p):
  if a[1]==b[1] and a[1] in (402,410):continue
  if k!='R12' and a[0]==a[1] and b[0]==b[1]:continue
  if a[0]==b[0]==396 or a[0]==b[0]==730:continue
  if a[0]==b[0]==820:
   if k=='R12' and y==683:continue
   a=[820,683]
  face('support',[a+[156],b+[156],b+[roofZ(k)(*b)],a+[roofZ(k)(*a)]])
# One shared bevel section at each apex. Seam is vertical in facade coordinates.
groups=collections.defaultdict(list)
out['bars']=[]
for row in src['bars']:
 m,a,b,rad=row
 if rad in (.063,.023,.061) or rad==.025 and m=='bead':
  groups[tuple(a[:2])].append(row)
 else:out['bars'].append(row)
assert len(groups)==12
records=[]
for xy,rows in groups.items():
 assert len(rows)==4
 large=any(t[3]==.063 for t in rows)
 outer=[t for t in rows if t[3] in (.063,.061)]
 dz=.19 if large else .14
 for m,a,b,rad in outer:
  j=0 if abs(a[0]-b[0])>.2 else 1
  def ring(p):
   z=height(p[:2]) if large else p[2]
   # Chamfered outer band and lower fillet form a single section with two finishes.
   section=[(-rad*.5,0),(rad*.5,0),(rad,.022),(rad,dz-.023),(rad*.55,dz),
    (rad*.26,dz+.043),(-rad*.26,dz+.043),(-rad*.55,dz),(-rad,dz-.023),(-rad,.022)]
   return [[p[0]+j*d,p[1]+(1-j)*d,z-h] for d,h in section]
  A,B=ring(a),ring(b)
  if b==outer[0][2]:shared=A
  else:assert A==shared
  # The top of the strip abuts the roof, with no overlapping lid.
  for i,((s,t),(u,v)) in enumerate(zip(pairs(A),pairs(B))):
   if i==0:
    if not large:
     # Only the outer half needs a cap, the hood covers the other half.
     edge=next(d[4] for d in D if d[1]==j and abs(d[2]-a[j])<.001)
     mesh[m].append([a,s if edge>0 else t,u if edge>0 else v,b])
    continue
   key='bead' if 4<=i<=6 and not large else 'trim'
   mesh.setdefault(key,[]).append([s,t,v,u])
  # End cap via interior centre to avoid concave fan.
  center=[b[0],b[1],B[0][2]-dz/2]
  for s,t in pairs(B):mesh[m].append([center,s,t])
  records.append([large,A,B])
Path('work/joints.json').write_text(json.dumps(records))
Path('delta.json').write_text(json.dumps(remove))
Path('attic.bin').write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),mtime=0))
print(len(records),len(mesh['support']))

