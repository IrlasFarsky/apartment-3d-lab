import sys
sys.path.insert(0,'../singer-06a')
from audit import *
root=Path('../singer-06a')
initial=json.load(gzip.open(root/'attic.bin'))
data=json.loads(json.dumps(initial))
res={}
for k,ax,jj,front,sg,w,e,ridge,sheet,px in D:
 at=uv(ax,jj,front,sg)
 U,V=local(ax,jj,front,sg)
 def localpoint(p):return abs(val(U,p))<w+.16 and -.24<val(V,p)<.16
 def lowest(tris):
  best=100
  for t in tris:
   for _,p,a in main:
    if near(bounds(t),bounds(p)):
     for v in crop(t,list(planes(p))):best=min(best,v[2]-val(a,v))
  return best
 def faces(key):
  return [[p[0],p[i],p[i+1]] for p in data['mesh'][key] if all(map(localpoint,p)) for i in range(1,len(p)-1)]
 def bars():
  return [q for t in data['bars'] if t[0]=='trim' and t[3]==.045 and localpoint(t[1]) and localpoint(t[2]) for q in cylinder(t)]
 before=lowest(bars())
 if k=='DN':
  for t in data['bars']:
   if t[0]=='trim' and t[3]==.045 and localpoint(t[1]) and localpoint(t[2]):
    assert abs(t[1][1]-jj+.5376)<eps
    # Match the outer width of the existing surround. Retain full seat and depth.
    t[1][1],t[2][1]=jj-.483,jj+.483
 after=lowest(bars())
 aperture=lowest(faces('reveal'));glass=lowest(faces('glass'))
 assert min(after,aperture,glass)>eps
 for side in (-1,1):
  line=lambda t:at(side*w,t)
  parts=list(split(line,0,8 if k=='DN' else 3.6,main))
  assert parts and val(parts[0][2],line(0))<e
  for l,h,a in parts:
   for t in (l,(l+h)/2,h):
    z=val(a,line(t))
    if z>=e-eps:continue
    for level in (z,e):
     gap=1e6
     for poly in data['mesh']['cheek']:
      for u,v in pairs(poly):
       x,y=val(V,u),val(V,v)
       if abs(x-y)<1e-8 or not min(x,y)-eps<=t<=max(x,y)+eps:continue
       gap=min(gap,dist(line(t)+[level],[b+(c-b)*(t-x)/(y-x) for b,c in zip(u,v)]))
     assert gap<eps,(k,side,t,gap)
 # Maximum/minimum over the actual first 0.6 m of central passage, not a head clearance standard.
 samples=[height(at(i*.01,d*.01),freeShell)-H for i in range(-20,21,5) for d in range(12,73,5)]
 s=r['sources'][sheet-1];ppm=s['ppm'];off=(s['origin'][0]+(1 if sheet in (3,5) else -1)*ppm*jj-px)/ppm
 res[k]=[round(v*1000,2) for v in (before,after,aperture,glass,min(samples),off)]
print(res)
assert sum(t!=u for t,u in zip(initial['bars'],data['bars']))==1
assert initial['mesh']==data['mesh']
for row in data['bars']:
 if row[3]==.063:assert scan(cylinder(row))[0]<-eps
for q in data['mesh']['wall']:assert scan([q])[0]<eps
Path('attic.bin').write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),mtime=0))
Path('work/results.json').write_text(json.dumps(res,indent=2))
v=(root/'viewer.js').read_text('utf8').replace("const joins={","""const joins={
 dnJoint:['Север · стык',[-1,.29,-.46],[3.6,9.78,9.18],2.65,3.8],
 dnSill:['Север · отлив',[-1,.38,-.16],[3.55,9.40,8.94],.98,1.56],
 dnSide:['Север · сбоку',[-1,.55,.49],[3.6,9.93,9.18],3.54,4.2],
 dsJoint:['Юг · стык',[1,.57,.45],[18.26,9.7,9.26],4.7,5.6],
 dnInside:['Север · внутри',[1,.04,.05],[3.73,10.06,9.29],1.85,2.4],""").replace("oldView?'06':'06A'","oldView?'06':'06B'").replace("fetch(oldView?'../singer-06/attic.bin':'attic.bin')","fetch(oldView?'../singer-06/attic.bin':opt.has('a')?'../singer-06a/attic.bin':'attic.bin')").replace("'06B')+'   /", "(opt.has('a')?'06A':'06B'))+'   /").replace("if(joins[key])$('info').textContent='ARCH-004 · '","if(joins[key])$('info').textContent=(/^(dn|ds)/.test(key)?'ARCH-006 · ':'ARCH-004 · ')")
Path('viewer.js').write_text(v,'utf8')
h=(root/'index.html').read_text('utf8').replace('06A','06B').replace('ARCH-004.md','DEFERRED.md').replace('ARCH-004 ·','ARCH-004 / 006 ·')
Path('index.html').write_text(h,'utf8')
Path('test.mjs').write_text((root/'test.mjs').read_text('utf8').replace('i<=12','i<=17'),'utf8')
s=(root/'photos.mjs').read_text('utf8')
s=s[:s.index('const keys=')]+"""const keys='dnJoint dnSill dnSide dnInside dsJoint swDetail westEdge north1 north2 eastEdge southEdge de dw dn sw'.split(' ')
await size(1320,840);
for(let [prefix,query] of [['old','?original'],['new',''],['a','?a']]){
 await c('Page.navigate',{url:base+query});await wait(600)
 for(let i=0;i<80;i++){if(await ev("document.documentElement?.dataset.ready"))break;await wait(250)}
 await ev("document.body.style.overflow='hidden';stage.classList.add('shot')");await wait(400)
 for(let [i,k] of keys.entries()){
 if(prefix==='a'&&i>3)break;
 await ev(k==='sw'?'post.click();sw.click()':"joint.value='"+k+"';joint.onchange()")
 await shot(prefix+i)
 }
 console.log(prefix)
}
ws.close()}finally{child.kill()}
"""
Path('photos.mjs').write_text(s,'utf8')

