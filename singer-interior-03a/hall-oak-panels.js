// Wall-face coordinates in inches, ordered with the hall to the left.
// The open ends clear door reveals, the stair and the documented 426–427 in slit.
export const panelRuns = [
  [[420,289],[420,216],[487,216]],
  [[561,216],[632,216],[632,298]],
  [[420,425],[420,400]],
  [[666,427],[656,427],[646,409],[632,409],[632,427],[421,427]],
  [[632,308],[632,337],[646,337],[656,320],[656,307],[665.5,307]],
  [[690,308],[690,320],[696,337],[704.5,337]],
  [[742,307],[848,307]],
  [[824.5,398],[807.5,398]]
];
const inch=.0254;
export const panelHeight=1.05;
export const panelDepth=.058;
const plinthTop=.148;
const capBottom=.987;

function wallSegments(run) {
  const points=run.map(p=>p.map(v=>v*inch));
  const segments=points.slice(1).map((b,i)=>{
    const a=points[i], dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
    const tangent=[dx/length,dz/length];
    return {a, b, length, tangent, inward:[-tangent[1],tangent[0]]};
  });
  function miter(a,b) {
    const denominator=1+a[0]*b[0]+a[1]*b[1];
    return [(a[0]+b[0])/denominator,(a[1]+b[1])/denominator];
  }
  for(let i=0;i<segments.length;i++){
    const s=segments[i];
    s.start=i===0?s.inward:miter(segments[i-1].inward,s.inward);
    s.end=i===segments.length-1?s.inward:miter(s.inward,segments[i+1].inward);
    s.first=i===0;
    s.last=i===segments.length-1;
  }
  return segments;
}

export function createHallPanels(T, oakMap) {
  const wood = [
    new T.MeshStandardMaterial({map:oakMap,color:0xdfcbbb,roughness:.48}),
    new T.MeshStandardMaterial({map:oakMap,color:0xf7e5d6,roughness:.42}),
    new T.MeshStandardMaterial({map:oakMap,color:0xbe9d88,roughness:.49})
  ];
  const batches=wood.map(()=>({positions:[],uv:[]}));
  const collision=[];

  function face(points, grain, batch, variation=0) {
    const vertices=points.map(p=>new T.Vector3(...p));
    const normal=vertices[1].clone().sub(vertices[0]).cross(vertices[2].clone().sub(vertices[0])).normalize();
    const axis=new T.Vector3(...grain);
    // Sample at a fixed metric scale in the surface plane, including bevels,
    // top surfaces and end faces. The long axis is the direction of the oak.
    axis.addScaledVector(normal,-axis.dot(normal));
    if(axis.lengthSq()<1e-10)axis.set(0,0,1).addScaledVector(normal,-normal.z);
    if(axis.lengthSq()<1e-10)axis.set(1,0,0).addScaledVector(normal,-normal.x);
    axis.normalize();
    const across=normal.clone().cross(axis);
    for(let i=1;i<vertices.length-1;i++){
      for(const v of [vertices[0],vertices[i],vertices[i+1]]){
        batch.positions.push(v.x,v.y,v.z);
        batch.uv.push(v.dot(across)/.19+variation,v.dot(axis)/1.26);
      }
    }
  }
  function world(s,u,h,d,miters) {
    const shift=miters&&u===0?s.start:miters&&u===s.length?s.end:s.inward;
    return [s.a[0]+s.tangent[0]*u+shift[0]*d,h,s.a[1]+s.tangent[1]*u+shift[1]*d];
  }
  function profile(s,lo,hi,outline,material,vertical=false,miters=false) {
    const grain=vertical?[0,1,0]:[s.tangent[0],0,s.tangent[1]];
    const left=outline.map(([h,d])=>world(s,lo,h,d,miters));
    const right=outline.map(([h,d])=>world(s,hi,h,d,miters));
    const batch=batches[material];
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length;
      face([left[i],left[j],right[j],right[i]],grain,batch);
    }
    // The profiles can be concave. Use ShapeUtils for visible end grain.
    const closeLeft=!miters||lo!==0||s.first;
    const closeRight=!miters||hi!==s.length||s.last;
    if(closeLeft||closeRight){
      const shape=outline.map(([y,d])=>new T.Vector2(y,d));
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(shape,[])){
        if(closeLeft)face([left[c],left[b],left[a]],grain,batch);
        if(closeRight)face([right[a],right[b],right[c]],grain,batch);
      }
    }
  }
  const rectangle=(y0,y1,d0,d1)=>[[y0,d0],[y1,d0],[y1,d1],[y0,d1]];
  const plinth=[
    [0,.001],[.148,.001],[.148,.017],[.141,.028],[.130,.030],
    [.124,.038],[.113,.041],[.103,.035],[.034,.035],[.022,.046],[0,.049]
  ];
  const cap=[
    [.987,.001],[1.05,.001],[1.05,.043],[1.046,.052],[1.039,.056],
    [1.029,.058],[1.018,.055],[1.012,.045],[1.003,.039],[.987,.031]
  ];
  function raisedPanel(s,x0,x1,index) {
    const rings=[
      [x0,.209,x1,.930,.030],
      [x0+.008,.217,x1-.008,.922,.043],
      [x0+.018,.227,x1-.018,.912,.040],
      [x0+.030,.239,x1-.030,.900,.020],
      [x0+.041,.250,x1-.041,.889,.024]
    ].map(([l,b,r,t,d])=>[[l,b],[r,b],[r,t],[l,t]].map(([u,h])=>world(s,u,h,d,false)));
    for(let i=1;i<rings.length;i++)for(let j=0;j<4;j++){
      const k=(j+1)%4;
      face([rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]],
        j%2?[0,1,0]:[s.tangent[0],0,s.tangent[1]],batches[i===1?1:2]);
    }
    face(rings.at(-1),[0,1,0],batches[0],index*.381);
  }
  function barrier(s,y0,y1,d) {
    const a=world(s,0,y0,d,true), b=world(s,s.length,y0,d,true);
    const c=world(s,s.length,y1,d,true), e=world(s,0,y1,d,true);
    collision.push(...a,...b,...c,...a,...c,...e);
    // A diagonal approach must also meet the ends of a free-standing rail.
    for(const [u,active] of [[0,s.first],[s.length,s.last]]){
      if(!active)continue;
      const a=world(s,u,y0,0,true),b=world(s,u,y0,d,true);
      const c=world(s,u,y1,d,true),e=world(s,u,y1,0,true);
      collision.push(...a,...b,...c,...a,...c,...e);
    }
  }

  let panels=0, segmentsCount=0;
  for(const run of panelRuns)for(const s of wallSegments(run)){
    const L=s.length;
    segmentsCount++;
    profile(s,0,L,rectangle(0,1.05,.001,.012),0,true,true);
    profile(s,0,L,plinth,1,false,true);
    profile(s,0,L,cap,1,false,true);
    if(L<.305){
      profile(s,0,L,rectangle(.149,.986,.012,.030),0,true,true);
    }else{
      profile(s,0,L,rectangle(.149,.205,.012,.032),1,false,true);
      profile(s,0,L,rectangle(.937,.986,.012,.032),1,false,true);
      const margin=.054;
      const bays=Math.max(1,Math.round((L-2*margin)/.65));
      const step=(L-2*margin)/bays;
      profile(s,0,margin,rectangle(.205,.937,.012,.033),1,true,true);
      profile(s,L-margin,L,rectangle(.205,.937,.012,.033),1,true,true);
      for(let i=0;i<bays;i++){
        const l=margin+i*step+(i?.028:0),r=margin+(i+1)*step-(i<bays-1?.028:0);
        if(i)profile(s,l-.056,l,rectangle(.205,.937,.012,.033),1,true);
        raisedPanel(s,l+.003,r-.003,panels++);
      }
    }
    barrier(s,0,plinthTop,.049);
    barrier(s,plinthTop,capBottom,L<.305?.030:.043);
    barrier(s,capBottom,panelHeight,panelDepth);
  }
  const group=new T.Group();
  group.name='Oak panelling · entrance hall';
  group.userData={panels,segments:segmentsCount};
  for(const [i,batch] of batches.entries()){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
    geometry.computeVertexNormals();
    const piece=new T.Mesh(geometry,wood[i]);
    wood[i].side=T.DoubleSide;
    piece.castShadow=piece.receiveShadow=true;
    group.add(piece);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(collision,3));
  const collider=new T.Mesh(geometry);
  collider.name='Hall panel collision surfaces';
  return {group,collider};
}
