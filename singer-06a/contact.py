from audit import *
# Lower shells: test wall heads, piers, lower returns and arcades against 05B planes.
g=json.load(gzip.open('../singer-04b/geometry.bin'))
low=[(k,f['xyz'],f['abc']) for k,f in base.items() if not any(k==n for n,_,_ in main)]
for k,xyz,a in low:
 p=[pt[:2] for pt in xyz]; bb=bounds(p);ls=list(planes(p));n=0;worst=0
 for key,idx in g['indices'].items():
  if key.split('/')[1] not in ('wall','post') or not key.startswith('0/') or 'cut' in key:continue
  for i in range(0,len(idx),3):
   tri=[g['vertices'][j][:] for j in idx[i:i+3]]
   if max(v[2] for v in tri)<min(t[2] for t in xyz)-eps or not near(bb,bounds(tri)):continue
   if 'post' in key:
    for pt in tri:
     x,y,z=[t/.0254 for t in pt]
     if 818<=x<=834 and 416.99<=y<490:pt[1]=.0254*(410 if abs(y-422)<.001 or y<421 else y-7*min(1,(490-y)/58))
   q=crop(tri,ls)
   if q and area(q)>1e-8:
    if max(t[2]-val(a,t) for t in q)>eps:n+=1;worst=max(worst,max(t[2]-val(a,t) for t in q))
 if n:print(k,n,worst)
# For each through-opening, no patch of roof remains inside the shaft.
for st in K:
 for k,p,a in shell:assert area(crop(p,box(*st['shaft'])))<1e-8
# edges of all original shells retained, check upper contact chains
for outline in [wall,inner]:
 for a,b in pairs(outline):
  j=0 if a[1]==b[1] else 1
  line=uv(j,0,a[1-j],1)
  for l,h,abc in split(line,min(a[j],b[j]),max(a[j],b[j]),main):
   for t in (.05,.5,.95):
    x=l+(h-l)*t;z=val(abc,line(x))
    top=-100
    for p in old['mesh']['wall']:
     if abs(p[0][1-j]-a[1-j])>eps:continue
     for u,v in pairs(p):
      if min(u[j],v[j])<=x<=max(u[j],v[j]) and abs(v[j]-u[j])>1e-10:top=max(top,u[2]+(x-u[j])*(v[2]-u[2])/(v[j]-u[j]))
    assert abs(z-top)<eps,(a,b,x,z,top)
print('contact checks done')

