// HABS sheets 1 and 2: inner radius 32 in, flight width 72 in, 23 risers.
// The rail section, spindle profile, height and bearing offsets are reconstructed.
const I=.0254, CX=524*I, CZ=324*I, TOP=168*I;
const INNER=32*I+.053, OUTER=104*I-.056, LANDING=104*I+.035;
const HAND=.8636, WIDTH=.035;
const PROFILE=[
  [-.021,-.026],[-.029,-.021],[-.034,-.010],[-.035,.004],
  [-.030,.018],[-.020,.027],[-.008,.030],[.008,.030],
  [.020,.027],[.030,.018],[.035,.004],[.034,-.010],
  [.029,-.021],[.021,-.026]
];
const SPINDLE=[
  [0,0],[.030,0],[.030,.045],[.023,.070],[.015,.13],
  [.016,.27],[.025,.34],[.027,.43],[.020,.50],[.014,.58],
  [.016,.79],[.022,.88],[.027,.94],[.027,1],[0,1]
];
const POSTS=[
  // Lower inner newel is the approved original post; retain it unchanged.
  {id:'outer-foot',x0:10.681,x1:10.768,z0:8.2296,z1:8.372,base:0},
  {id:'landing-left',x0:12.2428,x1:12.5476,z0:8.2296,z1:8.4748,base:TOP},
  {id:'landing-inner',x0:14.0716,x1:14.3764,z0:8.2296,z1:8.4748,base:TOP},
  {id:'landing-outer',x0:15.842,x1:16.033,z0:8.2296,z1:8.437,base:TOP}
];
const polar=(r,t,y)=>[CX+r*Math.cos(-Math.PI+Math.PI*t),y,CZ+r*Math.sin(-Math.PI+Math.PI*t)];
const height=t=>TOP*t+HAND+.145*Math.sin(Math.PI*t);
function within(x,z,post,pad=0){
  return x>=post.x0-pad&&x<=post.x1+pad&&z>=post.z0-pad&&z<=post.z1+pad;
}

export function createStairRailings(T,oakMap,data){
  const stepIndex=data.indices['0/stair/tread'];
  const elevations=[...new Set(stepIndex.map(i=>data.vertices[i][2]))].filter(h=>h>0).sort((a,b)=>a-b);
  if(elevations.length!==23||Math.abs(elevations.at(-1)-TOP)>1e-6)throw Error('Stair datum changed');
  const oak=new T.MeshStandardMaterial({map:oakMap,color:0xf2dfcb,roughness:.40,side:T.DoubleSide});
  const batch={position:[],normal:[],uv:[]};
  const collision=[];
  const bearing=[];
  const railLines=[];
  let balusters=0;
  const append=(g,matrix)=>{
    const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,ix=g.index;
    const mat=new T.Matrix3().getNormalMatrix(matrix);
    const q=new T.Vector3(),v=new T.Vector3();
    for(let i=0;i<(ix?.count??p.count);i++){
      const j=ix?ix.getX(i):i;
      q.fromBufferAttribute(p,j).applyMatrix4(matrix);
      v.fromBufferAttribute(n,j).applyMatrix3(mat).normalize();
      batch.position.push(q.x,q.y,q.z);
      batch.normal.push(v.x,v.y,v.z);
      batch.uv.push(uv.getX(j),uv.getY(j));
    }
    g.dispose();
  };
  const identity=new T.Matrix4();
  function box(x0,y0,z0,x1,y1,z1){
    const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0);
    const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      // Vertical grain on the body; end faces use a metric planar basis.
      uv.setXY(i, (Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i))/.19,
        Math.abs(n.getY(i))>.5?p.getZ(i)/.19:p.getY(i)/1.26);
    }
    append(g,new T.Matrix4().makeTranslation((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));
  }
  function quad(a,b,c,d){collision.push(...a,...b,...c,...a,...c,...d)}
  function post(p) {
    const {x0,x1,z0,z1,base:y}=p;
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    const sx=(x1-x0)/2,sz=(z1-z0)/2;
    for(const [lo,hi,k] of [[0,.105,1],[.105,.139,.93],[.139,HAND-.08,.77],
      [HAND-.08,HAND-.044,.92],[HAND-.044,HAND,1]]){
      box(cx-sx*k,y+lo,cz-sz*k,cx+sx*k,y+hi,cz+sz*k);
    }
    const h=y+HAND;
    quad([x0,y,z0],[x1,y,z0],[x1,h,z0],[x0,h,z0]);
    quad([x1,y,z0],[x1,y,z1],[x1,h,z1],[x1,h,z0]);
    quad([x1,y,z1],[x0,y,z1],[x0,h,z1],[x1,h,z1]);
    quad([x0,y,z1],[x0,y,z0],[x0,h,z0],[x0,h,z1]);
    bearing.push({type:'newel',x:cx,z:cz,y});
  }
  for(const p of POSTS)post(p);

  function rail(path,bottoms,id){
    const pos=[],uv=[],tri=[];
    const tangents=path.slice(1).map((b,i)=>{
      const a=path[i],x=b[0]-a[0],z=b[2]-a[2],d=Math.hypot(x,z);
      return [-z/d,x/d];
    });
    const offsets=path.map((_,i)=>{
      const a=tangents[Math.max(0,i-1)],b=tangents[Math.min(i,tangents.length-1)];
      const d=1+a[0]*b[0]+a[1]*b[1];
      return [(a[0]+b[0])/d,(a[1]+b[1])/d];
    });
    let length=0;
    const count=PROFILE.length;
    const perimeter=[0];
    for(let j=1;j<count;j++)perimeter.push(perimeter[j-1]+Math.hypot(PROFILE[j][0]-PROFILE[j-1][0],PROFILE[j][1]-PROFILE[j-1][1]));
    for(let i=0;i<path.length;i++){
      const p=path[i],side=offsets[i];
      if(i)length+=Math.hypot(...p.map((x,j)=>x-path[i-1][j]));
      for(let j=0;j<count;j++){
        const [u,h]=PROFILE[j];
        pos.push(p[0]+side[0]*u,p[1]+h,p[2]+side[1]*u);
        uv.push(perimeter[j]/.19,length/1.26);
      }
      if(i)for(let j=0;j<count;j++){
        const k=(j+1)%count,a=(i-1)*count+j,b=(i-1)*count+k,c=i*count+k,d=i*count+j;
        tri.push(a,b,c,a,c,d);
      }
    }
    const profileTris=T.ShapeUtils.triangulateShape(PROFILE.map(p=>new T.Vector2(...p)),[]);
    for(const [a,b,c] of profileTris){
      tri.push(c,b,a);
      const end=(path.length-1)*count;tri.push(end+a,end+b,end+c);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(tri);g.computeVertexNormals();append(g,identity);
    // Two vertical curtains follow both faces of the wooden handrail.
    // Their bottoms follow the flight, leaving the space below the stairs free.
    for(let i=1;i<path.length;i++)for(const sign of [-1,1]){
      const plane=(j,y)=>[path[j][0]+offsets[j][0]*WIDTH*sign,y,path[j][2]+offsets[j][1]*WIDTH*sign];
      quad(plane(i-1,bottoms[i-1]),plane(i,bottoms[i]),
        plane(i,path[i][1]+.030),plane(i-1,path[i-1][1]+.030));
    }
    railLines.push({id,path,bottoms});
  }
  function spindle(x,z,base,centre,phase){
    const tall=centre-.024-base;
    if(tall<.15)return;
    const profile=SPINDLE.map(([r,y])=>new T.Vector2(r,y*tall));
    const g=new T.LatheGeometry(profile,12);
    const p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(.185/.19)+phase,p.getY(i)/1.26);
    append(g,new T.Matrix4().makeTranslation(x,base,z));
    bearing.push({type:'baluster',x,z,y:base});
    balusters++;
  }
  const lowerInner={x0:12.2428,x1:12.5476,z0:7.9248,z1:8.2296,base:0};
  for(const [id,r,perTread] of [['inner',INNER,1],['outer',OUTER,3]]){
    const path=[],bottom=[];
    // Four intervals per step keep the handrail smooth on the actual arc.
    for(let i=0;i<=92;i++){
      const t=i/92;
      path.push(polar(r,t,height(t)));
      bottom.push(TOP*t);
    }
    path.push([CX+r,TOP+HAND,8.280]);bottom.push(TOP);
    if(id==='outer'){
      path.unshift([CX-r,HAND,8.280]);bottom.unshift(0);
    }
    rail(path,bottom,id);
    for(let i=0;i<23;i++)for(let j=0;j<perTread;j++){
      const t=(i+(j+.5)/perTread)/23;
      const [x,y,z]=polar(r,t,height(t)),base=elevations[i];
      if(id==='inner'&&within(x,z,lowerInner,.030))continue;
      spindle(x,z,base,y,(i%7)*.313);
    }
  }
  // Guard the straight cut and the exposed perimeter of the upper-floor hole.
  // The cut X=484 in belongs to the accepted two-storey geometry.
  const y=TOP+HAND,leftX=12.25,landingZ=8.2766;
  const angle=-Math.acos((leftX-CX)/LANDING);
  const cornerZ=CZ+LANDING*Math.sin(angle);
  const guard=[[14.224,y,landingZ],[leftX,y,landingZ],[leftX,y,cornerZ]];
  const n=Math.ceil(-angle/.04);
  for(let i=1;i<=n;i++){
    const a=angle*(1-i/n);
    guard.push([CX+LANDING*Math.cos(a),y,CZ+LANDING*Math.sin(a)]);
  }
  guard.push([CX+LANDING,y,landingZ]);
  rail(guard,guard.map(()=>TOP),'landing');
  const lengths=[0];
  for(let i=1;i<guard.length;i++)lengths.push(lengths[i-1]+Math.hypot(guard[i][0]-guard[i-1][0],guard[i][2]-guard[i-1][2]));
  const length=lengths.at(-1),slots=Math.ceil(length/.132);
  for(let i=0;i<slots;i++){
    const s=(i+.5)*length/slots;
    const j=lengths.findIndex(v=>v>s);
    const t=(s-lengths[j-1])/(lengths[j]-lengths[j-1]);
    const p=guard[j-1].map((v,k)=>v+(guard[j][k]-v)*t);
    if(POSTS.some(q=>q.base===TOP&&within(p[0],p[2],q,.030)))continue;
    spindle(p[0],p[2],TOP,y,(i%7)*.313);
  }
  const group=new T.Group();
  group.name='Oak staircase and landing guards';
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(batch.position,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(batch.normal,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
  const display=new T.Mesh(geometry,oak);
  display.castShadow=display.receiveShadow=true;
  group.add(display);
  const collisionGeometry=new T.BufferGeometry();
  collisionGeometry.setAttribute('position',new T.Float32BufferAttribute(collision,3));
  const collider=new T.Mesh(collisionGeometry);
  collider.name='Stair guard collision surfaces';
  group.userData={balusters,posts:POSTS.length,bearing,railLines};
  return {group,collider};
}
