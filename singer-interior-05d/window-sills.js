// Reconcile the original masonry and sill solids before Three.js meshes,
// texture coordinates and collision surfaces are constructed.
const I=.0254, EPS=2e-6, MIN_AREA=1e-10;
const area=poly=>{
  if(poly.length<3)return 0;
  let x=0,y=0,z=0;
  const a=poly[0];
  for(let i=1;i<poly.length-1;i++){
    const u=poly[i].map((p,j)=>p-a[j]),v=poly[i+1].map((p,j)=>p-a[j]);
    x+=u[1]*v[2]-u[2]*v[1];y+=u[2]*v[0]-u[0]*v[2];z+=u[0]*v[1]-u[1]*v[0];
  }
  return Math.hypot(x,y,z)/2;
};
const distance=(f,p)=>{const d=f(p);return Math.abs(d)<=EPS?0:d;};
function split(poly,plane){
  const inside=[],outside=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=distance(plane,a),db=distance(plane,b);
    (da>=0?inside:outside).push(a);
    if((da>=0)!==(db>=0)){
      const t=da/(da-db),p=a.map((x,j)=>x+(b[j]-x)*t);
      inside.push(p);outside.push(p);
    }
  }
  return [inside,outside];
}
function intersection(poly,planes){
  for(const plane of planes){
    if(poly.length<3)return [];
    [poly]=split(poly,plane);
  }
  return poly;
}
function difference(poly,planes){
  const parts=[];
  for(const plane of planes){
    let out;
    [poly,out]=split(poly,plane);
    if(area(out)>MIN_AREA)parts.push(out);
    if(poly.length<3)break;
  }
  return parts;
}

function sillRecord(o,includeGuest,includeDining,includeBreakfast,includeKitchen,includePantry,includeUpperHall,includeBedroomOne,includeBedroomTwo,includeRemaining){
  const [nx,nz]=o.normal,[cx,cz]=o.center.map(v=>v*I);
  const half=(o.width/2+3)*I,front=-2.4*I,back=o.depth*I,bottom=(o.sill-2.2)*I,top=o.sill*I;
  const local=([x,z,y])=>[(x-cx)*nz-(z-cz)*nx,(x-cx)*nx+(z-cz)*nz,y];
  const point=(u,d,y)=>[cx+nz*u+nx*d,cz-nx*u+nz*d,y];
  const limits=[[-half,half],[front,back],[bottom,top]];
  const planes=limits.flatMap(([a,b],k)=>[p=>local(p)[k]-a,p=>b-local(p)[k]]);
  const corner=p=>local(p).every((v,k)=>limits[k].some(x=>Math.abs(v-x)<=EPS));
  // The widened room-side sill follows the accepted 6-inch splay. The
  // original outward profile, sill thickness, depth and level are retained.
  // The owner-approved 40 mm lateral overhang is a design reconstruction.
  const guest=includeGuest&&['1-O001','1-O016'].includes(o.id);
  const dining=includeDining&&['1-O044','1-O048','1-O051'].includes(o.id);
  const breakfast=includeBreakfast&&['1-O033','1-O036'].includes(o.id);
  const kitchen=includeKitchen&&['1-O023','1-O027'].includes(o.id);
  const pantry=includePantry&&o.id==='1-O040';
  const upperHall=includeUpperHall&&o.id==='2-O119';
  const bedroomOne=includeBedroomOne&&['2-O070','2-O085'].includes(o.id);
  const remaining=includeRemaining&&o.level===2&&!(['2-O077','2-O119','2-O070','2-O085'].includes(o.id));
  const widen=remaining||guest||dining||breakfast||kitchen||pantry||upperHall||bedroomOne||['1-O012','1-O008'].includes(o.id)||(includeBedroomTwo&&o.id==='2-O077');
  const wideSplay=(remaining&&o.id!=='2-O081')||guest||dining||breakfast||kitchen||pantry||upperHall||bedroomOne;
  if(widen&&(o.width!==(remaining?o.width:(breakfast||kitchen||pantry||upperHall)?36:dining?(o.id==='1-O044'?36:42):66)||o.flare!==(wideSplay?4:6)||o.splayFrom!==(wideSplay?12:['2-O077','2-O081'].includes(o.id)?16:18.5)||o.depth!==24))
    throw Error('Splayed sill datum changed');
  const start=o.splayFrom*I,innerHalf=(o.width/2+o.flare)*I+.04;
  const footprint=widen?[[-half,front],[half,front],[half,start],[innerHalf,back],[-innerHalf,back],[-half,start]]:
    [[-half,front],[half,front],[half,back],[-half,back]];
  const outline=footprint.map(([u,d])=>point(u,d,top));
  const box=[0,1,2].map(k=>[Math.min(...outline.map(p=>p[k])),Math.max(...outline.map(p=>p[k]))]);
  box[2]=[bottom,top];
  const sections=[planes];
  let pieces=null;
  if(widen){
    const lower=[[-half,half],[front,start],[bottom,top]].flatMap(([a,b],k)=>[p=>local(p)[k]-a,p=>b-local(p)[k]]);
    const width=d=>half+(innerHalf-half)*(d-start)/(back-start);
    const upper=[p=>local(p)[0]+width(local(p)[1]),p=>width(local(p)[1])-local(p)[0],
      p=>local(p)[1]-start,p=>back-local(p)[1],p=>local(p)[2]-bottom,p=>top-local(p)[2]];
    sections.splice(0,1,lower,upper);
    pieces=[[[-half,front],[half,front],[half,start],[-half,start]],
      [[-half,start],[half,start],[innerHalf,back],[-innerHalf,back]]];
  }
  return {id:o.id,level:o.level-1,local,planes,sections,outline,footprint,pieces,point,box,corner,bottom,top,widen,innerHalf,neighbors:[],triangles:0,wallRemoved:0};
}
const bounds=poly=>[0,1,2].map(k=>[Math.min(...poly.map(p=>p[k])),Math.max(...poly.map(p=>p[k]))]);
const touches=(a,b)=>a.every(([lo,hi],i)=>lo<=b[i][1]+EPS&&hi>=b[i][0]-EPS);

export function reconcileWindowSills(data,includeGuest=false,includeDining=false,includeBreakfast=false,includeKitchen=false,includePantry=false,includeUpperHall=false,includeBedroomOne=false,includeBedroomTwo=false,includeRemaining=false){
  const sills=data.openings.filter(o=>o.sill>0).map(o=>sillRecord(o,includeGuest,includeDining,includeBreakfast,includeKitchen,includePantry,includeUpperHall,includeBedroomOne,includeBedroomTwo,includeRemaining));
  if(sills.length!==36)throw Error('Historical sill catalog changed');
  const shared=[];
  for(let i=0;i<sills.length;i++)for(let j=i+1;j<sills.length;j++){
    const a=sills[i],b=sills[j];
    if(a.level!==b.level||!touches(a.box,b.box))continue;
    if(a.widen||b.widen)throw Error('Unexpected adjoining widened sill');
    const overlap=area(intersection(a.outline,b.planes));
    if(overlap<=MIN_AREA)continue;
    if(Math.abs(a.top-b.top)>EPS||Math.abs(a.bottom-b.bottom)>EPS)
      throw Error('Sill intersection with different levels: '+a.id+' / '+b.id);
    a.neighbors.push({sill:b,earlier:false});b.neighbors.push({sill:a,earlier:true});
    shared.push({a:a.id,b:b.id,area:overlap});
  }
  const keyOf=p=>p.map(x=>Math.round(x*1e6)).join(',');
  const known=new Map(data.vertices.map((p,i)=>[keyOf(p),i]));
  function vertex(p){
    const key=keyOf(p);
    if(!known.has(key)){known.set(key,data.vertices.length);data.vertices.push(p.map(x=>Math.round(x*1e6)/1e6));}
    return known.get(key);
  }
  function emit(poly,result){
    for(let i=1;i<poly.length-1;i++){
      const tri=[poly[0],poly[i],poly[i+1]];
      if(area(tri)<=MIN_AREA)continue;
      const ids=tri.map(vertex);
      if(new Set(ids).size===3&&area(ids.map(j=>data.vertices[j]))>MIN_AREA)result.push(...ids);
    }
  }
  for(const level of [0,1]){
    const records=sills.filter(s=>s.level===level);
    const wallKey=level+'/wall/ashlar',wall=data.indices[wallKey],wallResult=[];
    // Subtract the actual sill volume from every overlapping masonry surface.
    // Material interfaces stay at their documented coordinates, including the
    // exposed exterior and interior sill edges. No offset or depth bias.
    for(let i=0;i<wall.length;i+=3){
      const ids=wall.slice(i,i+3),triangle=ids.map(j=>data.vertices[j]),box=bounds(triangle);
      let pieces=[triangle],changed=false;
      for(const sill of records){
        if(!touches(box,sill.box))continue;
        for(const section of sill.sections){
          const next=[];
          for(const piece of pieces){
            const removed=area(intersection(piece,section));
            if(removed>MIN_AREA){
              changed=true;sill.wallRemoved+=removed;
              next.push(...difference(piece,section));
            }else next.push(piece);
          }
          pieces=next;
        }
      }
      if(!changed)wallResult.push(...ids);
      else for(const piece of pieces)emit(piece,wallResult);
    }
    data.indices[wallKey]=wallResult;

    // Identify each original sill by its eight solid-box corners. Other
    // frame members (including their feet on the sill) are not touched.
    const trimKey=level+'/frame/trim',trim=data.indices[trimKey],trimResult=[];
    for(let i=0;i<trim.length;i+=3){
      const ids=trim.slice(i,i+3),triangle=ids.map(j=>data.vertices[j]);
      const sill=records.find(s=>triangle.every(s.corner));
      if(!sill){trimResult.push(...ids);continue;}
      sill.triangles++;
      if(sill.widen){
        if(sill.triangles===1){
          const p=(uv,h)=>sill.point(uv[0],uv[1],h);
          for(const piece of sill.pieces){
            emit(piece.map(uv=>p(uv,sill.bottom)),trimResult);
            emit(piece.slice().reverse().map(uv=>p(uv,sill.top)),trimResult);
          }
          for(let j=0;j<sill.footprint.length;j++){
            const a=sill.footprint[j],b=sill.footprint[(j+1)%sill.footprint.length];
            emit([p(a,sill.bottom),p(a,sill.top),p(b,sill.top),p(b,sill.bottom)],trimResult);
          }
        }
        continue;
      }
      if(!sill.neighbors.length){trimResult.push(...ids);continue;}
      const horizontal=triangle.every(p=>Math.abs(p[2]-sill.top)<=EPS)||
        triangle.every(p=>Math.abs(p[2]-sill.bottom)<=EPS);
      let pieces=[triangle],changed=false;
      for(const {sill:other,earlier} of sill.neighbors){
        // Horizontal faces have identical elevations. Retain the overlap
        // once, owned by the earlier sill. Both buried side faces are cut.
        if(horizontal&&!earlier)continue;
        const next=[];
        for(const piece of pieces){
          if(area(intersection(piece,other.planes))>MIN_AREA){
            changed=true;next.push(...difference(piece,other.planes));
          }else next.push(piece);
        }
        pieces=next;
      }
      if(!changed)trimResult.push(...ids);
      else for(const piece of pieces)emit(piece,trimResult);
    }
    data.indices[trimKey]=trimResult;
  }
  for(const sill of sills){
    if(sill.triangles!==12||sill.wallRemoved<.005)
      throw Error('Unexpected original sill or masonry: '+sill.id+' ('+sill.triangles+' / '+sill.wallRemoved+')');
  }
  return {sills,shared};
}
