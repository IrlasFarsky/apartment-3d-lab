from probe import *
import hashlib
data=json.load(gzip.open('attic.bin'))
M=data['mesh']
B=src['mesh']
def digest(f):
 b=Path(f).read_bytes()
 return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
for f,sha in [('../singer-04b/geometry.bin','81505199ef5f0b8de590827b5bbd28c7952b4bf2'),('../singer-05b/roof.json','2130a1ef924134bb3aaa40d1d48cc56fc927cef2'),('../singer-06b/attic.bin','0cb42265b8c28d1a1d594f4e66509dd0b61c6cf4')]:
 assert digest(f)==sha
assert json.load(open('delta.json'))=={'0/ornament/trim':[[7896,8160],[8196,8232],[8892,8928]],'0/ornament/arch':[[888,6648]]}
for k,L in B.items():assert M[k][:len(L)]==L
assert data['bars']==[row for row in src['bars'] if row[3] not in (.063,.023,.061) and not(row[3]==.025 and row[0]=='bead')]
P,Q=base['J1']['xyz'][:2]
assert base['J2']['xyz'][:2]==[Q,P]
assert round(dist(P,Q),4)==1.5827 and abs(Q[0]-P[0]-.9271)<eps and P[2]==Q[2]==13.2588
print('BC',dist(P,Q),'J',*[math.degrees(math.atan(hypot(*base[k]['abc'][:2]))) for k in ['J1','J2']])
def triangles(polys):
 for p in polys:
  for i in range(1,len(p)-1):yield [p[0],p[i],p[i+1]]
added={k:L[len(B.get(k,[])):] for k,L in M.items() if len(L)>len(B.get(k,[]))}
tested=set()
for k,L in added.items():
 for t in triangles(L):
  a,b,c=t
  key=tuple(sorted(map(tuple,t)))
  assert key not in tested and math.hypot(*cross(diff(b,a),diff(c,a)))>2e-10
  tested.add(key)
print('new triangles',len(tested))
# Intersect the actual modified meshes with all low planes. Clip inside triangles too.
maxZ=-1
for k in ['G1','G2','R12','R13','R14','E1','E2']:
 f=base[k];ls=list(planes([v[:2] for v in f['xyz']]))
 for q in triangles(M['support']+M['scroll']+M['soffit']):
  for t in crop(q,ls):maxZ=max(maxZ,t[2]-val(f['abc'],t))
assert maxZ<eps
def top(k,x,y,t):
 return any(dist([x*I,y*I,t*I],p)<eps for q in M[k] for p in q)
def segment(k,a,b):
 return any(min(dist(a,x)+dist(b,y),dist(a,y)+dist(b,x))<eps for q in M[k] for x,y in pairs(q))
def Hporch(x):return 162-56*abs(x-170)/62
for x in [126,214]:
 for u in (x-2,x+2):
  for v in [712,718]:
   for z in [28,104]:assert top('support',u,v,z)
 for u in [x-3,x+3]:
  for v in [642,712,718]:
   assert top('support',u,v,Hporch(u)-(8 if v==718 else 4))
  for v in [712,718]:assert top('support',u,v,Hporch(u)-8)
for x in [108,170,232]:
 for y in [642,727]:
  assert top('soffit',x,y,Hporch(x)-4)
  assert any(dist([x*I,y*I,Hporch(x)*I],p)<eps for k in ['R13','R14'] for p in base[k]['xyz'])
  if (x,y)!=(170,642):assert top('soffit',x,y,Hporch(x))
# Match top edges to actual soffit faces along their whole length.
for p in M['support']:
 for a,b in pairs(p):
  if min(a[0],b[0])<108*I or max(a[0],b[0])>232*I:continue
  if min(a[1],b[1])<642*I:continue
  for x,y,z in [a,b]:
   assert z/I<=Hporch(x/I)-4+eps/I
for k,ends in [('G1',[(396,2),(14,14)]),('G2',[(2,402),(14,14)]),('R12',[(820,410),(832,695),(730,695)])]:
 for x,y in ends:
  assert top('support',x,y,156) and top('support',x,y,val(base[k]['abc'],[x*I,y*I])/I)
print('old deficits mm',[(x,round(25.4*(Hporch(x)-98),3)) for x in (126,214)],'peak',25.4*(162-136),'new roof overshoot',maxZ)
# Check common mitre edges in the output, not merely the parametric profile.
joined=added['trim']+added['bead']
records=json.load(open('work/joints.json'))
assert len(records)==24
for i in range(0,24,2):
 big,A,L=records[i];_,C,R=records[i+1];assert A==C
 for a,b in list(pairs(A))[1:]:
  assert sum(min(dist(a,x)+dist(b,y),dist(a,y)+dist(b,x))<eps for q in joined for x,y in pairs(q))==2
for big,A,T in records:
 if big:
  for s in [A,T]:
   for v in s[:2]:assert abs(v[2]-height(v[:2]))<eps
  for q in joined:
   if any(p in T for p in q):
    h,ids,co=scan([q]);assert h<=eps and co<1e-8,(q,h,ids)
 else:
  j=next(j for k,j,ax,front,sg,w,e,ridge,sheet,px in D if abs(A[0][j]-ax)<eps and abs(A[0][2]-ridge)<eps)
  for q in joined:
   if any(p in T for p in q):
    for p in q:
     assert p[2]<=A[0][2]+(T[0][2]-A[0][2])*(p[j]-A[0][j])/(T[0][j]-A[0][j])+eps
for q in M['wall']:assert scan([q])[0]<eps
print('12 continuous apexes, wall contacts',len(M['wall']))
# Reuse the two independently implemented 06B seam and aperture controls.
s=(root/'finish.py').read_text('utf8')
exec(s[s.index('res={}'):s.index('assert sum(t!=')].replace("if k=='DN':","if False:"))
s=(root/'check.py').read_text('utf8')
exec(s[s.index('for k,p,a in shell:'):])
s=Path('../singer-06a/contact.py').read_text('utf8')
exec(s[s.index('g=json.load'):].replace("if n:print(k,n,worst)","assert n==0,(k,n,worst)"))
for c in K:
 x,y,u,v=c['shaft']; pitch=max(u-x,v-y)/c['pots']; gap=pitch-2*min(.437*pitch,.18)
 assert gap>.032
 print(c['id'],round(gap*1000,3),round((gap-.032)*1000,3))
Path('work/windows.json').write_text(json.dumps(res,indent=2))
def oldtrim(i,j):
 return [inch(house['vertices'][ix]) for ix in house['indices']['0/ornament/trim'][i:j]]
oldbeam=max(z for x,y,z in oldtrim(8196,8232))
# Recover the rod's axis from extreme points on its end rim.
rim=[z for x,y,z in oldtrim(7932,7992) if abs(x-170)<2]
oldaxis=(max(rim)+min(rim))/2
assert oldbeam==98 and abs(oldaxis-136)<.001
result={'oldPorchMM':[(Hporch(126)-oldbeam)*25.4,(162-oldaxis)*25.4],
 'newTriangles':len(tested),'toleranceM':eps,'windowsMM':res,'dormers':{},'gablePeaks':[]}
for k,j,ax,front,sg,w,e,ridge,sheet,px in D:
 bars=[row for row in src['bars'] if row[3]==.061 and abs(row[1][j]-ax)<eps and abs(row[1][2]-ridge)<eps]
 assert len(bars)==2
 def above(p):return p[2]-ridge+abs(p[j]-ax)*(ridge-e)/w
 high=max(above(p) for row in bars for q in cylinder(row) for p in q if abs(p[j]-ax)<w)
 assert high>.08
 new=max(above(p) for q in joined for p in q if abs(p[j]-ax)<w+eps and abs(p[1-j]-front)<.16)
 assert new<eps
 at=uv(j,ax,front,sg)
 result['dormers'][k]={'oldAboveMM':round(high*1000,3),'newAboveMM':round(new*1000,3),
 'bedZ_M':[height(at(-w)),height(at(w))]}
for i in range(0,10,2):
 rods=[a for m,a,b,rad in src['bars'] if rad==.063]
 result['gablePeaks'].append(round(dist(rods[i],rods[i+1])*1000,4))
print(result['dormers'],result['gablePeaks'])
Path('calculations.json').write_text(json.dumps(result,indent=2))

