// Owner-approved virtual ceiling reconstruction; HABS has no internal bay section.
// The current second-storey slab ends at X=896 in. The unchanged S1–S5 roof
// has at least 93.1 mm geometric clearance above the level ceiling.
const I=.0254, EPS=2e-6, TOP=151*I, CEILING=156*I;
const slope=26/38, inset=12*Math.hypot(1,slope);
const bx=z=>914+slope*(z-108)-inset;
const bz=108+(928-914+inset)/slope;
export const BAY_CEILING_PATCH=[[896,120],[bx(120),120],[928,bz],[928,324-bz],[bx(120),204],[896,204]];
const polygon=BAY_CEILING_PATCH.map(p=>p.map(x=>x*I));
const area=p=>Math.abs(p.reduce((a,q,i)=>a+q[0]*p[(i+1)%p.length][1]-q[1]*p[(i+1)%p.length][0],0))/2;
const planes=polygon.map((a,i)=>{
  const b=polygon[(i+1)%polygon.length],u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v);
  return p=>(u*(p[1]-a[1])-v*(p[0]-a[0]))/l;
});
function split(poly,f){
  const yes=[],no=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=f(a),db=f(b);
    const x=Math.abs(da)<EPS?0:da,y=Math.abs(db)<EPS?0:db;
    (x>=0?yes:no).push(a);
    if((x>=0)!==(y>=0)){
      const t=x/(x-y),p=a.map((v,j)=>v+(b[j]-v)*t);
      yes.push(p);no.push(p);
    }
  }
  return [yes,no];
}

export function repairLivingBayCeiling(data){
  const key='0/wall/ashlar',source=data.indices[key],out=[];
  const pointKey=p=>p.map(x=>Math.round(x*1e6)).join(',');
  const known=new Map(data.vertices.map((p,i)=>[pointKey(p),i]));
  const vertex=p=>{
    const k=pointKey(p);
    if(!known.has(k)){known.set(k,data.vertices.length);data.vertices.push(p.map(x=>Math.round(x*1e6)/1e6));}
    return known.get(k);
  };
  const emit=poly=>{
    for(let i=1;i<poly.length-1;i++){
      const a=poly[0],b=poly[i],c=poly[i+1];
      const u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
      if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-10)continue;
      const ids=[a,b,c].map(vertex);
      if(new Set(ids).size===3)out.push(...ids);
    }
  };
  let removed=0;
  // Remove only the horizontal reconstructed closure inside the bay. Its
  // wall-top and outside cornice portions remain at the original elevation.
  for(let i=0;i<source.length;i+=3){
    const ids=source.slice(i,i+3),tri=ids.map(j=>data.vertices[j]);
    if(!tri.every(p=>Math.abs(p[2]-TOP)<EPS)){out.push(...ids);continue;}
    let inner=tri;
    const outside=[];
    for(const plane of planes){
      let rest;[inner,rest]=split(inner,plane);
      if(area(rest)>1e-10)outside.push(rest);
      if(inner.length<3)break;
    }
    const a=area(inner);
    if(a<1e-9){out.push(...ids);continue;}
    removed+=a;
    for(const poly of outside)emit(poly);
  }
  if(Math.abs(removed-.4067833)>.001)throw Error('Bay closure source changed: '+removed);
  // Extend only the room-facing surfaces of the three bay facets into the
  // plenum; the original wall top and external roof/cornice stay in place.
  for(let i=1;i<=3;i++){
    const a=polygon[i],b=polygon[i+1];
    emit([[...a,TOP],[...b,TOP],[...b,CEILING],[...a,CEILING]]);
  }
  data.indices[key]=out;
  return {removedArea:removed,liningArea:area(polygon),height:CEILING};
}
