// Local opening reconstruction; plan coordinates and heights in drawing inches.
// The two widths are based on HABS PA-433 sheet 1. Both head heights are INFERRED.
const I=.0254;
export const DOOR_HEADS=[
  {id:'H-LIVING',level:0,axis:0,along:[667,703],depth:[300,307],head:108,top:156},
  {id:'LIBRARY-LIVING',level:0,axis:1,along:[60,94],depth:[632,642],head:108,top:156}
];

// Complete only the explicitly supplied gaps in an existing partition. The
// lower jambs retain their original coordinates, while their hidden upper
// faces are replaced by the two wall faces and the underside of the head.
// The wall top meets the existing slab; no duplicate face is added there.
export function repairDoorHeads(data,openings=DOOR_HEADS){
  const keyOf=p=>p.map(v=>Math.round(v*1e6)).join(',');
  const known=new Map(data.vertices.map((p,i)=>[keyOf(p),i]));
  const vertex=(p)=>{
    const key=keyOf(p);
    if(!known.has(key)){
      known.set(key,data.vertices.length);
      data.vertices.push(p.map(v=>Math.round(v*1e6)/1e6));
    }
    return known.get(key);
  };
  const eq=(x,y)=>Math.abs(x-y)<.0001;
  for(const door of openings){
    const {id,level,axis,along:[a,b],depth:[d0,d1],head,top}=door;
    if(!(head>51&&head<top&&b>a&&d1>d0&&[0,1].includes(axis)))
      throw Error('Unsupported doorway dimensions: '+id);
    const key=level+'/inner/plaster',indices=data.indices[key];
    const result=[],removed=[[],[]];
    const local=p=>[p[axis]/I,p[1-axis]/I,p[2]/I];
    for(let i=0;i<indices.length;i+=3){
      const ids=indices.slice(i,i+3),p=ids.map(j=>local(data.vertices[j]));
      const side=[a,b].findIndex(x=>p.every(q=>eq(q[0],x)&&q[1]>=d0-.0001&&q[1]<=d1+.0001&&q[2]>=-.0001&&q[2]<=top+.0001));
      if(side>=0)removed[side].push(...p);
      else result.push(...ids);
    }
    // Fail on a different revision instead of covering unknown wall geometry.
    for(const [side,points] of removed.entries()){
      if(side===0&&door.masonryJamb){
        if(points.length)throw Error('Unexpected plaster on masonry jamb: '+id);
        continue;
      }
      if(points.length!==6||!eq(Math.min(...points.map(p=>p[1])),d0)||
         !eq(Math.max(...points.map(p=>p[1])),d1)||
         !eq(Math.min(...points.map(p=>p[2])),0)||
         !eq(Math.max(...points.map(p=>p[2])),top))
        throw Error('Original full-height jamb datum changed: '+id);
    }
    // The kitchen service opening abuts a deeper exterior masonry return.
    // Retain the exposed portion of that same face outside the doorway.
    if(door.masonryJamb){
      const start=door.masonryJamb.depthStart,masonryKey=level+'/wall/ashlar',masonry=data.indices[masonryKey],kept=[],found=[];
      for(let i=0;i<masonry.length;i+=3){
        const ids=masonry.slice(i,i+3),p=ids.map(j=>local(data.vertices[j]));
        if(p.every(q=>eq(q[0],a)&&q[1]>=start-.0001&&q[1]<=d1+.0001&&q[2]>=-.0001&&q[2]<=top+.0001))found.push(...p);
        else kept.push(...ids);
      }
      if(found.length!==6||!eq(Math.min(...found.map(p=>p[1])),start)||!eq(Math.max(...found.map(p=>p[1])),d1)||
         !eq(Math.min(...found.map(p=>p[2])),0)||!eq(Math.max(...found.map(p=>p[2])),top)||!(start<d0))throw Error('Original masonry jamb datum changed: '+id);
      const retained=[[a,start,0],[a,d0,0],[a,d0,top],[a,start,top]].map(([u,v,h])=>vertex((axis===0?[u,v,h]:[v,u,h]).map(n=>n*I)));
      if(axis===1)retained.reverse();
      kept.push(retained[0],retained[1],retained[2],retained[0],retained[2],retained[3]);
      data.indices[masonryKey]=kept;
    }
    const quad=(...points)=>{
      const ids=points.map(([u,v,h])=>vertex((axis===0?[u,v,h]:[v,u,h]).map(n=>n*I)));
      // Swapping the two plan axes reverses winding.
      if(axis===1)ids.reverse();
      result.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);
    };
    // Exposed jambs below the new underside.
    quad([a,d0,0],[a,d0,head],[a,d1,head],[a,d1,0]);
    quad([b,d1,0],[b,d1,head],[b,d0,head],[b,d0,0]);
    // Room-facing wall skins. Their exact original planes carry the existing
    // wallpaper functions, including both sides of the hall doorway.
    quad([a,d0,head],[a,d0,top],[b,d0,top],[b,d0,head]);
    quad([b,d1,head],[b,d1,top],[a,d1,top],[a,d1,head]);
    // Full-depth plastered soffit, with its outward normal pointing down.
    quad([a,d0,head],[b,d0,head],[b,d1,head],[a,d1,head]);
    data.indices[key]=result;
  }
}
