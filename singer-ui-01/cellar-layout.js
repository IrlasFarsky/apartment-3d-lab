/** Owner-approved BASEMENT-01-R3 B, world metres (X,Z in plan). */
export const CELLAR={
 axis:7.3406, wallNear:10.5664, wallFar:10.8204, doorWidth:.86, head:2.12,
 width:1.016, landing:1.016, run:2.7836, thickness:.10, ceiling:3.9624,
 floor:-2.95, slabBottom:-.3048, rises:14, bearing:.15, lintelDepth:.20
};
export const doorLo=CELLAR.axis-CELLAR.doorWidth/2,doorHi=CELLAR.axis+CELLAR.doorWidth/2;
export const stairLo=CELLAR.axis-CELLAR.width/2,stairHi=CELLAR.axis+CELLAR.width/2;
export const start=CELLAR.wallFar+CELLAR.landing,end=start+CELLAR.run;
export const enclosureLo=stairLo-CELLAR.thickness,enclosureHi=stairHi+CELLAR.thickness,enclosureEnd=end+CELLAR.thickness;
export const CELLAR_OPENING=[stairLo,start,stairHi,end];
export const CELLAR_DOOR={id:'BREAKFAST-SERVICE',level:0,axis:0,along:[doorLo/.0254,doorHi/.0254],depth:[416,426],head:CELLAR.head/.0254,top:156};
const EPS=1e-6;
const near=(a,b)=>Math.abs(a-b)<EPS;
function vertex(data,p){data.vertices.push(p.map(x=>Math.round(x*1e6)/1e6));return data.vertices.length-1}
function polygon(data,indices,p){
 if(p.length<3)return;
 for(let i=1;i<p.length-1;i++){
  const a=p[0],b=p[i],c=p[i+1],u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
  if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-10)continue;
  indices.push(...[a,b,c].map(q=>vertex(data,q)));
 }
}
/** Relocate only the two original jamb planes, before the existing head algorithm. */
export function widenCellarJambs(data){
 const old=[7.0104,7.6708],next=[doorLo,doorHi];let changed=0;
 for(const key of ['0/inner/plaster','0/inner/cutplaster']){
  const replacements=new Map();
  data.indices[key]=data.indices[key].map(i=>{
   const [x,z,y]=data.vertices[i],s=old.findIndex(a=>near(a,x));
   if(s<0||z<CELLAR.wallNear-EPS||z>CELLAR.wallFar+EPS||y<0||y>CELLAR.ceiling+EPS)return i;
   if(!replacements.has(i)){replacements.set(i,vertex(data,[next[s],z,y]));changed++}
   return replacements.get(i);
  });
 }
 if(changed!==12)throw Error('Cellar jamb source changed: '+changed);
}
function clip(p,axis,bound,sign){
 const out=[];for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],d=sign*(a[axis]-bound),e=sign*(b[axis]-bound);
  if(d>=0)out.push(a);if((d>=0)!==(e>=0)){const t=d/(d-e);out.push(a.map((x,k)=>x+t*(b[k]-x)))}
 }return out;
}
function boxFaces(x,z,u,v,y,h){
 const a=[x,z,y],b=[u,z,y],c=[u,v,y],d=[x,v,y],A=[x,z,h],B=[u,z,h],C=[u,v,h],D=[x,v,h];
 return [[a,b,c,d],[A,D,C,B],[a,A,B,b],[b,B,C,c],[c,C,D,d],[d,D,A,a]];
}
/** Install an explicit full-depth lintel; its exposed skin replaces the wall skin.
 * Bearings 150 mm each and depth 200 mm are design reconstruction, not load sizing.
 */
export function finishCellarStructure(data){
 const key='0/inner/plaster',old=data.indices[key],out=[],lintel=[];
 const x=doorLo-CELLAR.bearing,u=doorHi+CELLAR.bearing,z=CELLAR.wallNear,v=CELLAR.wallFar,y=CELLAR.head,h=y+CELLAR.lintelDepth;
 for(let i=0;i<old.length;i+=3){
  const ids=old.slice(i,i+3),p=ids.map(j=>data.vertices[j]);
  const face=[z,v].some(a=>p.every(q=>near(q[1],a)));
  const soffit=p.every(q=>near(q[2],y)&&q[0]>=doorLo-EPS&&q[0]<=doorHi+EPS&&q[1]>=z-EPS&&q[1]<=v+EPS);
  if(soffit)continue;
  if(!face||Math.max(...p.map(a=>a[0]))<=x||Math.min(...p.map(a=>a[0]))>=u||Math.max(...p.map(a=>a[2]))<=y||Math.min(...p.map(a=>a[2]))>=h){out.push(...ids);continue}
  let rest=p;
  for(const [axis,bound,sign] of [[0,x,1],[0,u,-1],[2,y,1],[2,h,-1]]){
   polygon(data,out,clip(rest,axis,bound,-sign));rest=clip(rest,axis,bound,sign);
  }
 }
 for(const f of boxFaces(x,z,u,v,y,h))polygon(data,lintel,f);
 data.indices['0/inner/lintel']=lintel;
 // Closed three-sided cell, abutting original north wall. Omit concealed contact
 // faces at slab, ceiling and existing wall. Continuous skins around corners.
 const plan=[[enclosureLo,CELLAR.wallFar],[stairLo,CELLAR.wallFar],[stairLo,end],
   [stairHi,end],[stairHi,CELLAR.wallFar],[enclosureHi,CELLAR.wallFar],
   [enclosureHi,enclosureEnd],[enclosureLo,enclosureEnd]];
 for(let i=0;i<plan.length;i++){
  const a=plan[i],b=plan[(i+1)%plan.length];
  if(near(a[1],CELLAR.wallFar)&&near(b[1],CELLAR.wallFar))continue;
  polygon(data,out,[[...a,0],[...b,0],[...b,CELLAR.ceiling],[...a,CELLAR.ceiling]]);
 }
 data.indices[key]=out;
 const cut=data.indices['0/inner/cutplaster'];
 for(const [a,b,c,d] of [[enclosureLo,CELLAR.wallFar,stairLo,enclosureEnd],
   [stairHi,CELLAR.wallFar,enclosureHi,enclosureEnd],[stairLo,end,stairHi,enclosureEnd]])
  polygon(data,cut,[[a,b,1.2954],[c,b,1.2954],[c,d,1.2954],[a,d,1.2954]]);
}
