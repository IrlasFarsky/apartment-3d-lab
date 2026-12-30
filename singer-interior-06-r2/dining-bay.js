const I=.0254, EPS=2e-6;
export const DINING_BAY_PATCH=[
  [[525.5,715],[599.5,715],[599.5,739],[525.5,739]],
  [[513.5,739],[611.5,739],[577.5,757],[547.5,757]]
];
const facets=[[611.5,739],[577.5,757],[547.5,757],[513.5,739]];
const polygons=DINING_BAY_PATCH.map(p=>p.map(q=>q.map(v=>v*I)));
const planes=polygons.map(poly=>poly.map((a,i)=>{
  const b=poly[(i+1)%poly.length],u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v);
  return p=>(u*(p[1]-a[1])-v*(p[0]-a[0]))/l;
}));

function area(poly){
  let a=0;
  for(let i=1;i<poly.length-1;i++){
    const u=poly[i].map((x,j)=>x-poly[0][j]),v=poly[i+1].map((x,j)=>x-poly[0][j]);
    a+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
  }
  return a;
}
function split(poly,plane){
  const inside=[],outside=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=plane(a),db=plane(b);
    const u=Math.abs(da)<EPS?0:da,v=Math.abs(db)<EPS?0:db;
    (u>=0?inside:outside).push(a);
    if((u>=0)!==(v>=0)){
      const p=a.map((x,j)=>x+(b[j]-x)*u/(u-v));
      inside.push(p);outside.push(p);
    }
  }
  return [inside,outside];
}
function subtract(poly,domain){
  const outside=[];
  for(const plane of domain){
    let part;
    [poly,part]=split(poly,plane);
    if(area(part)>1e-10)outside.push(part);
    if(poly.length<3)break;
  }
  return {outside,removed:area(poly)};
}
function emitter(data){
  const key=p=>p.map(x=>Math.round(x*1e6)).join(',');
  const known=new Map(data.vertices.map((p,i)=>[key(p),i]));
  function vertex(p){
    const k=key(p);
    if(!known.has(k)){known.set(k,data.vertices.length);data.vertices.push(p.map(x=>Math.round(x*1e6)/1e6));}
    return known.get(k);
  }
  return (poly,out)=>{
    for(let i=1;i<poly.length-1;i++){
      const triangle=[poly[0],poly[i],poly[i+1]];
      if(area(triangle)<1e-10)continue;
      const ids=triangle.map(vertex);
      if(new Set(ids).size===3&&area(ids.map(j=>data.vertices[j]))>1e-10)out.push(...ids);
    }
  };
}

// The facet ceiling was a reconstructed horizontal closure at +151 in.
// Remove only that closure, leaving the exterior wall top in place. The
// new plaster plane is +156 in and shares the existing second-floor slab
// material; the room-facing facet faces meet it at their original axes.
export function repairDiningBayCeiling(data){
  const key='0/wall/ashlar',source=data.indices[key],out=[],emit=emitter(data);
  let removed=0,count=0;
  for(let i=0;i<source.length;i+=3){
    const ids=source.slice(i,i+3),p=ids.map(j=>data.vertices[j]);
    if(p.every(q=>Math.abs(q[2]-151*I)<EPS&&planes[1].every(f=>f(q)>=-EPS))){
      removed+=area(p);count++;continue;
    }
    out.push(...ids);
  }
  if(count!==2||Math.abs(removed-.74322432)>.00001)throw Error('Dining facet ceiling datum changed: '+count+' / '+removed);
  for(let i=0;i<facets.length-1;i++){
    const a=facets[i],b=facets[i+1];
    emit([[...a,151],[...b,151],[...b,156],[...a,156]].map(p=>p.map(v=>v*I)),out);
  }
  data.indices[key]=out;
  return {removed,closureTriangles:count};
}

// Sheet 3 confirms three *external* rectangular panels and a sill belt.
// The west facet normals in the accepted source point outwards, so the
// original procedural decoration was placed on the room side (d < 0).
// Remove the erroneous rectangular tubes, entirely within 2.54 mm of the
// inner masonry face, and clip only the interior projection of the belt.
// The real window sills belong to 0/frame/trim and are not edited here.
export function repairDiningBayTrim(data){
  const key='0/wall/trim',source=data.indices[key],out=[],emit=emitter(data);
  const records=['1-W01','1-W11','1-W21'].map((id,i)=>{
    const o=data.openings.find(w=>w.id===id);
    if(!o||o.depth!==12||o.width!==24)throw Error('Dining bay trim datum changed: '+id);
    const [ax,az]=o.wallStart,[bx,bz]=o.wallEnd,length=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/length,tz=(bz-az)/length,[nx,nz]=o.normal;
    const local=([x,z,y])=>[(x/I-ax)*tx+(z/I-az)*tz,(x/I-ax)*nx+(z/I-az)*nz,y/I];
    const band=[828+i*276,864+i*276],panel=[864+i*276,1104+i*276];
    return {id,length,local,band,panel,panelCount:0,bandCount:0,removed:0};
  });
  for(let i=0;i<source.length;i+=3){
    const ids=source.slice(i,i+3),p=ids.map(j=>data.vertices[j]);
    const record=records.find(r=>i>=r.band[0]&&i<r.panel[1]);
    if(!record){out.push(...ids);continue;}
    const q=p.map(record.local);
    if(i>=record.panel[0]){
      if(!q.every(([u,d,h])=>u>=3.9&&u<=record.length-3.9&&d>=-1.02&&d<=.12&&h>=7.3&&h<=26.7))throw Error('Unexpected panel geometry '+record.id);
      record.panelCount++;continue;
    }
    if(!q.every(([u,d,h])=>u>=-1.02&&u<=record.length+1.02&&d>=-2.02&&d<=2.02&&h>=33.999&&h<=36.001))throw Error('Unexpected belt geometry '+record.id);
    record.bandCount++;
    let pieces=[p],removed=0;
    for(const domain of planes){
      const next=[];
      for(const piece of pieces){const cut=subtract(piece,domain);removed+=cut.removed;next.push(...cut.outside);}
      pieces=next;
    }
    record.removed+=removed;
    if(removed<1e-10)out.push(...ids);else for(const piece of pieces)emit(piece,out);
  }
  for(const r of records)if(r.panelCount!==80||r.bandCount!==12||r.removed<.01)throw Error('Dining trim count changed '+r.id);
  data.indices[key]=out;
  return records.map(({id,panelCount,bandCount,removed})=>({id,panelCount,bandCount,removed}));
}
