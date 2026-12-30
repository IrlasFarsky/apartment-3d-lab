import json, os, math, gzip, base64, hashlib
from pathlib import Path
P=Path(__file__).resolve().parent
S=json.loads((Path(os.environ['TEMP'])/'basement-r3-survey.json').read_text(encoding='utf-8'))
rows=S['rows']
F=-2.95; C=-.3048; H=3.9624; W=1.016; T=.10; landing=1.016
old=[3.9116,9.3472,6.9342,10.3632]
spec=[
 dict(id='A',title='Служебный коридор',entry='Из западного конца служебного коридора, через сохранённый вход кухни или холл.',origin=[3.73,9.8552],direction=[1,0],door=.86,thickness=.10,run=2.444,risers=14,notes='Сохранено историческое направление. Узкий обход и крутой марш. Новые перегородки до потолка; отдельная дверь на западном торце.'),
 dict(id='B',title='Комната для завтрака',entry='Из служебного коридора через существующий вход BREAKFAST ROOM, расширенный симметрично до 860 мм.',origin=[7.3406,10.8204],direction=[0,1],door=.86,thickness=.254,run=2.7836,risers=14,notes='Новый марш в комнате для завтрака с выходом в угольный погреб. Прежняя связь с коридором меняет назначение; кухня и буфетная остаются доступными. Требуется согласовать расширение исторического проёма.'),
 dict(id='C',title='Боковой проход у гостевой',entry='Из бокового прохода между гостевой и библиотекой через существующий проём GUEST-PASSAGE.',origin=[7.9248,5.6642],direction=[-1,0],door=.9144,thickness=.254,run=2.98,risers=14,notes='Марш в гостевой с выходом в мастерскую. Вход из холла в гостевую сохраняется. Существующая боковая дверь получает новое назначение. Утрата части парадного помещения.')
]
def p(v,u,t,y):
    x,z=v['origin']; dx,dz=v['direction']
    return [x+dx*u-dz*t,y,z+dz*u+dx*t]
def box(v,u0,u1,t0,t1,y0,y1,kind):
    a=p(v,u0,t0,y0); b=p(v,u1,t1,y1)
    return dict(lo=[min(x,y) for x,y in zip(a,b)],hi=[max(x,y) for x,y in zip(a,b)],kind=kind)
def clip(poly,k,b,s):
    out=[]
    for a,c in zip(poly,poly[1:]+poly[:1]):
        d=s*(a[k]-b); e=s*(c[k]-b)
        if d>=0:out.append(a)
        if (d>=0)!=(e>=0):
            t=d/(d-e);out.append([x+t*(y-x) for x,y in zip(a,c)])
    return out
def inset_clip(tri,lo,hi,eps=.001):
    if any(max(v[k] for v in tri)<lo[k]+eps or min(v[k] for v in tri)>hi[k]-eps for k in range(3)):return []
    for k in range(3):
        tri=clip(tri,k,lo[k]+eps,1)
        if tri:tri=clip(tri,k,hi[k]-eps,-1)
        if not tri:return []
    return tri
def triangles(r):
    q=r['pts']
    return ([q[i+j:i+j+3] for j in (0,3,6)] for i in range(0,len(q),9))
protected=['wall','inner','stack','stair','basement-wall','foundation','basement-beam']
struct=[(r,list(triangles(r))) for r in rows if r['level'] in (0,1,2) and r['kind'] in protected and not r['id'].startswith('cellar-stair')]
def hits(b):
    h={}
    for r,ts in struct:
        n=sum(len(inset_clip(t,b['lo'],b['hi']))>=3 for t in ts)
        if n:h[r['id']]=n
    return h
for v in spec:
    L=landing+v['run']; n=v['risers']; g=v['run']/(n-1); rise=-F/n
    v.update(width=W,landing=landing,bottomLanding=1.016,going=g,rise=rise,angle=math.degrees(math.atan2(rise,g)),height=2.12,end=L,opening=box(v,landing,L,-W/2,W/2,C,0,'opening'),walls=[],steps=[],checks={})
    # Full wall height, sides continuous to ceiling; lower sides terminate at exit.
    for a,b in [(-W/2-T,-W/2),(W/2,W/2+T)]:
        v['walls'] += [box(v,0,L+T,a,b,0,H,'wall'),box(v,landing,L,a,b,F,C,'wall')]
    v['walls'].append(box(v,L,L+T,-W/2,W/2,0,H,'wall'))
    # Existing transverse wall in B/C retained and cut locally; A new complete jamb wall.
    if v['id']=='A':
        for a,b in [(-W/2-T,-v['door']/2),(v['door']/2,W/2+T)]:
            v['walls'].append(box(v,-v['thickness'],0,a,b,0,H,'wall'))
        v['walls'].append(box(v,-v['thickness'],0,-v['door']/2,v['door']/2,v['height'],H,'wall'))
    else:
        v['doorCut']=box(v,-v['thickness'],0,-v['door']/2,v['door']/2,0,v['height'],'cut')
        existing=.6604 if v['id']=='B' else .9144
        v['walls'].append(box(v,-v['thickness'],0,-existing/2,existing/2,v['height'],2.7432,'wall'))
    for i in range(n-1):
        a=landing+i*g;b=a+g
        v['steps'].append(box(v,a,b,-W/2,W/2,F,-rise*(i+1),'step'))
    # Check walking envelope, entire stair void and new wall volumes independently.
    flights=box(v,landing,L,-W/2,W/2,F,0,'flight')
    upper=box(v,0,L,-W/2,W/2,0,H,'upper')
    bottom=box(v,L,L+v['bottomLanding'],-W/2,W/2,F,F+2.10,'bottom')
    v['checks']={'flight':hits(flights),'upper':hits(upper),'bottom':hits(bottom),
      'walls':{str(i):h for i,b in enumerate(v['walls']) if (h:=hits(b))}}
    # Slab lip may overlap the standing capsule 300 mm before end; floor is discrete.
    last_lip_index=max(0,math.floor((v['run']-.30)/g))
    v['minSlabHead']=C+rise*(last_lip_index+1)
    v['sweepClear']=landing-v['door']
    v['area']=(L+T)*(W+2*T)
    v['openingArea']=v['run']*W
    if v['id']=='A':
        v['secondaryCut']=dict(lo=[8.45,0,10.5664],hi=[9.31,2.12,10.8204],kind='cut')
        v['walls'].append(dict(lo=[7.0104,0,10.5664],hi=[7.6708,2.7432,10.8204],kind='wall'))
        # Connect thickened side of the enclosure to the existing kitchen wall.
        fill=dict(lo=[3.63,0,10.4632],hi=[7.29,3.45,10.5664],kind='wall')
        v['walls'].append(fill)
        v['checks']['kitchenWallConnection']=hits(fill)
        v['area']+=.1032*(7.29-3.63)
        v['notes']+=' Под верхним лестничным проёмом требуется отдельный потолок клетки +3,450 м; согласовать будущий служебный подъём. Проход между торцом клетки и стеной 635 мм. Старый вход BREAKFAST закрывается; новый 860 мм восточнее, X=8,45–9,31 м. Необходима проверка функции стены.'
    v['ceilingY']=3.45 if v['id']=='A' else H
    if v['id']=='A':
        for b in v['walls']:
            if b['hi'][1]==H:b['hi'][1]=v['ceilingY']
    v['approach']=p(v,-v['thickness']-.36,0,1.65)
    v['inside']=p(v,.52,0,1.65)
    print(v['id'],v['checks'],'head',v['minSlabHead'],'angle',v['angle'],'area',v['area'])
# Retain a reproducible snapshot fingerprint of the reference geometry.
print('rows',len(rows))
(P/'variants.json').write_text(json.dumps(dict(base='06e71e9da78fba10bf95b5c4cf0ae5b283615305',oldOpening=old,variants=spec),ensure_ascii=False,indent=2),encoding='utf-8')

# Generate compact plan/section data and clipped structural meshes for the viewer.
raw=json.loads(gzip.decompress((P.parent/'singer-basement-01-r2'/'geometry.bin').read_bytes()))
verts=raw['vertices']
ix=raw['indices']['0/deck/floor']
slab=[[[verts[j][0],verts[j][2],verts[j][1]] for j in ix[i:i+3]] for i in range(0,len(ix),3)]
def outside(tri,lo,hi):
    result=[]; rest=tri
    for k in range(3):
        for bound,sign in [(lo[k],1),(hi[k],-1)]:
            if not rest:return result
            q=clip(rest,k,bound,-sign)
            if len(q)>=3:result.append(q)
            rest=clip(rest,k,bound,sign)
    return result
def segment(t,k,val):
    d=[x[k]-val for x in t]
    if min(d)>=0 or max(d)<=0:return None
    pts=[]
    for a,b in zip(t,t[1:]+t[:1]):
        u=a[k]-val; w=b[k]-val
        if abs(u)<1e-8:pts.append(a)
        elif u*w<0:pts.append([x+u/(u-w)*(y-x) for x,y in zip(a,b)])
    if len(pts)==2: return pts
def svgpath(segs,proj):
    return ''.join('M'+' '.join(f'{x:.3f}' for x in proj(s[0]))+'L'+' '.join(f'{x:.3f}' for x in proj(s[1])) for s in segs if s)
def clipped(t,lo,hi):
    for k in range(3):
        t=clip(t,k,lo[k],1)
        if t:t=clip(t,k,hi[k],-1)
        if not t:return []
    return t
def fan(p):
    for i in range(1,len(p)-1):
        a,b,c=p[0],p[i],p[i+1]
        ab=[b[k]-a[k] for k in range(3)];ac=[c[k]-a[k] for k in range(3)]
        if sum((ab[k]*ac[(k+1)%3]-ab[(k+1)%3]*ac[k])**2 for k in range(3))>1e-16:
            yield [a,b,c]
def pack(ts):
    return [round(x,4) for t in ts for pt in t for x in pt]
plan={}
for level,y in [(0,-1.7),(1,1.1)]:
    segs=[segment(t,1,y) for r,ts in struct if r['level']==level for t in ts]
    plan[str(level)]=svgpath(segs,lambda p:[p[0],p[2]])
for v in spec:
    o=v['origin']; dx,dz=v['direction']; L=v['end']
    # Mesh context includes both levels; crop around the entrance and bottom approach.
    bbox=box(v,-2.85,L+1.65,-2.0,2.0,-3.15,H,'context')
    lo,hi=bbox['lo'],bbox['hi']; v['contextBounds']=bbox
    cut=v['opening']; cutlo=cut['lo'][:];cuthi=cut['hi'][:];cutlo[1]=-1;cuthi[1]=.1
    deck=[t for tri in slab for poly in outside(tri,cutlo,cuthi) for t in fan(clipped(poly,lo,hi))]
    # Cover inner cut edges using the same opening dimensions.
    x,y,z=cut['lo'];u,w,k=cut['hi'];q=[[x,C,z],[u,C,z],[u,C,k],[x,C,k]]
    for a,b in zip(q,q[1:]+q[:1]):
        deck+=list(fan([a,b,[b[0],0,b[2]],[a[0],0,a[2]]]))
    mesh={'deck':deck,'ground':[],'foundation':[],'basementFloor':[]}
    cuts=[v[k] for k in ('doorCut','secondaryCut') if k in v]
    # Expand clipping in wall-depth direction very slightly to cut both faces of the wall.
    def cut_bounds(c):
        a=c['lo'][:];b=c['hi'][:]
        a[1]-=.001
        k=0 if b[0]-a[0]<b[2]-a[2] else 2
        a[k]-=.002;b[k]+=.002
        return a,b
    for r,ts in struct:
        if r['level'] not in (0,1):continue
        for t in ts:
            q=clipped(t,lo,hi)
            if not q:continue
            pp=[q]
            if r['level']==1:
                for c in cuts:
                    a,b=cut_bounds(c)
                    pp=[f for p0 in pp for f in outside(p0,a,b)]
            for q in pp:mesh['ground' if r['level']==1 else 'foundation']+=list(fan(q))
    # Basement floor surfaces from model.
    for r in rows:
        if r['level']==0 and r['id'] in ['basement-3','basement-4','basement-5']:
            for t in triangles(r):mesh['basementFloor']+=list(fan(clipped(t,lo,hi)))
    # Provide solid reveal faces for the expanded opening. Original door head remains above 2.12.
    for c in cuts:
        a,b=c['lo'],c['hi']; dep=0 if b[0]-a[0]<b[2]-a[2] else 2; side=2-dep
        for sideval in (a[side],b[side]):
            pa=a[:];pb=a[:];pc=b[:];pd=b[:];pa[side]=pb[side]=pc[side]=pd[side]=sideval
            pb[dep]=b[dep];pd[dep]=a[dep]
            mesh['ground']+=list(fan([pa,pb,pc,pd]))
        # lintel reveal
        a0=a[:];a0[1]=b[1];b0=a0[:];b0[dep]=b[dep];c0=b[:];d0=b[:];d0[dep]=a[dep]
        mesh['ground']+=list(fan([a0,b0,c0,d0]))
    k=2 if dx else 0; val=o[1] if dx else o[0]
    def proj(pt):return [(pt[0]-o[0])*dx+(pt[2]-o[1])*dz,-pt[1]]
    v['section']=svgpath([segment(t,k,val) for ts in mesh.values() for t in ts],proj)
    v['meshes']={key:pack(ts) for key,ts in mesh.items()}
    # Record passage width from the design, and the protected structure checks.
    v['headroom']=min(v['height'],v['minSlabHead'],C-F)
    v['doorOpenClear']=v['door']-.045
    v['doorSweepMargin']=v['landing']-v['door']
    assert v['headroom']>=1.85 and v['doorSweepMargin']>0 and v['doorOpenClear']>.6
    assert not v['checks'].get('kitchenWallConnection',{})
    assert not v['checks']['flight'] and not v['checks']['bottom'] and not v['checks']['walls'] and not v['checks']['upper']
    print(v['id'],'context triangles',sum(len(ts) for ts in mesh.values()))
# No original images are republished.
output=dict(base='06e71e9da78fba10bf95b5c4cf0ae5b283615305',oldOpening=old,variants=spec,plan=plan,
    rooms=S['rooms'],basement=S['basement']['rooms'],floor=F,ceiling=C)
(P/'data.json').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
# Confirm overhead floor coverage at each closed cell, allowing the stair void only in ground slab.
upper_ix=raw['indices']['1/deck/floor']
for v in spec:
    b=box(v,-v['thickness'],v['end']+T,-W/2-T,W/2+T,H-.01,H+.01,'ceiling')
    def area_xz(poly):
        return abs(sum(a[0]*b[2]-a[2]*b[0] for a,b in zip(poly,poly[1:]+poly[:1])))/2 if poly else 0
    area=0
    for i in range(0,len(upper_ix),3):
        t=[[verts[j][0],verts[j][2]+4.2672,verts[j][1]] for j in upper_ix[i:i+3]]
        if all(abs(a[1]-H)<.001 for a in t):
            area+=area_xz(clipped(t,b['lo'],b['hi']))
    expected=(b['hi'][0]-b['lo'][0])*(b['hi'][2]-b['lo'][2])
    print(v['id'],'ceiling area',area,'expected',expected)




(P/'data.b64').write_bytes(base64.b64encode(gzip.compress((P/'data.json').read_bytes(),mtime=0)))

