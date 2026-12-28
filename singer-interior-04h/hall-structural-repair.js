// Local wall repairs in plan inches. Applied to the architectural data before
// any meshes or collision surfaces are built.
const I=.0254;
const oldPier=[[690,307],[690,320],[696,337],[706,337],[706,307]];
// Sheet 1 identifies a 36-inch living-room opening (667..703).
// The corrected return stops where it joins the existing masonry at X=706.
const newPier=[[703,307],[703,320],[706,328.5],[706,307]];
const corner=[[406,399],[420,399],[420,426],[406,426]];
const stairReturn=[[632,94],[642,94],[642,300],[632,300]];

export function repairHallStructure(data) {
  const inches=p=>p.map(v=>Math.round(v/I*100000)/100000);
  const at=(p,outline)=>outline.some(([x,z])=>Math.abs(p[0]-x)<.0001&&Math.abs(p[1]-z)<.0001);
  const append=(x,z,h)=>{
    data.vertices.push([x*I,z*I,h*I]);
    return data.vertices.length-1;
  };
  for(const [key,cut] of [['0/inner/plaster',false],['0/inner/cutplaster',true]]){
    const indices=data.indices[key], result=[];
    let c=0,s=0,p=0;
    for(let i=0;i<indices.length;i+=3){
      const ids=indices.slice(i,i+3), points=ids.map(j=>inches(data.vertices[j]));
      if(points.every(q=>at(q,oldPier))){
        p++;
        continue;
      }
      if(points.every(q=>at(q,corner))){
        c++;
        result.push(...ids.map((id,j)=>{
          const [x,z,h]=points[j];
          return z===426?append(x,427,h):id;
        }));
      }else if(points.every(q=>at(q,stairReturn))){
        s++;
        result.push(...ids.map((id,j)=>{
          const [x,z,h]=points[j];
          return z===300?append(x,307,h):id;
        }));
      }else result.push(...ids);
    }
    if(c!==(cut?2:12)||s!==(cut?2:12)||p!==(cut?3:16))
      throw new Error('Unrecognized hall wall geometry');
    const ring=h=>newPier.map(([x,z])=>append(x,z,h));
    const face=ids=>{
      for(let i=1;i<ids.length-1;i++)result.push(ids[0],ids[i],ids[i+1]);
    };
    if(cut)face(ring(51));
    else {
      const bottom=ring(0),top=ring(156);
      face(bottom.slice().reverse());
      face(top);
      for(let i=0;i<bottom.length;i++){
        const j=(i+1)%bottom.length;
        face([bottom[i],bottom[j],top[j],top[i]]);
      }
    }
    data.indices[key]=result;
  }
}
