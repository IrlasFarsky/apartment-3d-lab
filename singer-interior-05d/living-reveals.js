// Local repairs against the accepted 04A-R2 geometry index layout.
// All dimensions are plan inches, with height in the third coordinate.
const I=.0254, EPS=.00009;
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const eq=(a,b)=>Math.abs(a-b)<EPS;
const slope=26/38, inset=12*Math.hypot(1,slope);
const bayX=z=>914+slope*(z-108)-inset;
const bayZ=108+(928-914+inset)/slope;
const corners=[[914,108],[940,146],[940,178],[914,216]];
const innerCorners=[[bayX(120),120],[928,bayZ],[928,324-bayZ],[bayX(120),204]];

// Join the existing inner and outer wall lines at their exact intersection.
// The adjoining polygons share the cut plane; no filler or double face.
const cut=(corner,inside,sample)=>{
  const sign=Math.sign(cross(corner,inside,sample));
  return p=>sign*cross(corner,inside,p)/Math.hypot(inside[0]-corner[0],inside[1]-corner[1]);
};
const miter=(i,sample)=>cut(corners[i],innerCorners[i],sample);
const baySections=[
  {wall:[9108,9144],cap:[351,357],sample:[880,114],ends:[0]},
  {wall:[9144,9180],cap:[357,363],sample:[880,210],ends:[3]},
  {wall:[9324,9864],cap:[387,399],sample:[922,132],ends:[0,1]},
  {wall:[9864,10404],cap:[399,411],sample:[934,162],ends:[1,2]},
  {wall:[10404,10944],cap:[411,423],sample:[922,192],ends:[2,3]}
];

function clip(poly,distance){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);
    if(da>=-EPS)out.push(a);
    if((da>=-EPS)!==(db>=-EPS)){
      const t=da/(da-db);
      out.push(a.map((x,j)=>x+(b[j]-x)*t));
    }
  }
  return out;
}
function twiceArea(a,b,c){
  const u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
  return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
}

// Both documented 66-inch paired eastern windows use the same arch profile
// and 6-inch internal splay. The local station offsets identify their source
// ranges without changing either exterior elevation.
export function repairLivingReveals(data,includeLibrary=false,includeGuest=false,includeDining=false,includeBreakfast=false,includeKitchen=false,includePantry=false,upperHallOnly=false,includeBedroomOne=false,includeBedroomTwo=false,includeRemaining=false){
  const source=data.indices[(upperHallOnly?'1':'0')+'/wall/ashlar'];
  const activeBaySections=upperHallOnly?[]:baySections;
  const points=ids=>ids.map(i=>data.vertices[i].map(v=>v/I));
  const get=(start,end)=>points(source.slice(start,end));
  const check=(start,end,allowed)=>{
    if(!get(start,end).every(allowed))throw Error('Wall source range changed: '+start);
  };
  const specs=upperHallOnly?[]:[{id:'1-O012',indexOffset:0,dx:0,dz:0}];
  if(upperHallOnly&&includeBedroomTwo)specs.push({id:'2-O077',indexOffset:-1488,dx:-238,dz:-32});
  if(upperHallOnly&&includeRemaining)specs.push({id:'2-O081',indexOffset:0,dx:0,dz:0});
  if(includeLibrary)specs.push({id:'1-O008',indexOffset:-1488,dx:-238,dz:-32});
  const twins=specs.map(({id,indexOffset,dx,dz})=>{
    const win=data.openings.find(o=>o.id===id);
    if(!win||win.width!==66||win.center[0]!==764+dx||win.center[1]!==dz||win.depth!==24||
      win.splayFrom!==(upperHallOnly?16:18.5)||win.flare!==6||win.level!==(upperHallOnly?2:1))
      throw Error('Paired window datum changed: '+id);
    const normalise=([x,z,y])=>[x-dx,z-dz,y];
    const restore=([x,z,y])=>[x+dx,z+dz,y];
    const range=(a,b)=>[a+indexOffset,b+indexOffset];
    const head=range(1644,2832),wedges=[range(1584,1608),range(2916,2940)];
    check(...head,p=>{p=normalise(p);return p[0]>=731-EPS&&p[0]<=797+EPS&&p[1]>=-EPS&&p[1]<=24+EPS&&p[2]>=win.head-8-EPS&&p[2]<=156+EPS;});
    for(const [j,w] of wedges.entries()){
      const a=j?797:725,b=j?803:731;
      check(...w,p=>{p=normalise(p);return p[0]>=a-EPS&&p[0]<=b+EPS&&p[1]>=win.splayFrom-EPS&&p[1]<=24+EPS&&p[2]>=win.head-EPS;});
    }
    const profile=new Map(),outer=[];
    for(let i=head[0];i<head[1];i+=3){
      const ids=source.slice(i,i+3),p=points(ids).map(normalise);
      if(!p.every(q=>eq(q[1],0)))continue;
      outer.push(...ids);
      for(const q of p){
        const x=Math.round(q[0]*1e5)/1e5;
        profile.set(x,Math.min(profile.get(x)??Infinity,q[2]));
      }
    }
    const curve=[...profile.entries()].sort((a,b)=>a[0]-b[0]);
    if(curve.length!==34||!eq(curve[0][0],731)||!eq(curve.at(-1)[0],797)||
       !eq(curve[0][1],win.head-8)||outer.length!==198)throw Error('Arch profile changed: '+id);
    const jambs=[[1512,1518],[1548,1554],[2844,2850],[2874,2880]].map(([a,b])=>range(a,b));
    for(const r of jambs){
      check(...r,p=>{p=normalise(p);return p[2]>=-EPS&&p[2]<=156+EPS&&
        (p[0]>=725-EPS&&p[0]<=731+EPS||p[0]>=797-EPS&&p[0]<=803+EPS);});
    }
    return {id,head,wedges,jambs,curve,outer,spring:win.head-8,restore,start:win.splayFrom,
      widen:x=>x<=761?x-6*(761-x)/30:x>=767?x+6*(x-767)/30:x};
  });
  // The guest room has two broad four-light windows, rather than twin arches.
  // Use their own measured outer curves and 4-inch horizontal splay.
  const broad=[];
  if(includeGuest)for(const [id,offset] of [['1-O001',0],['1-O016',888]])broad.push({id,width:66,profile:'fourLights',head:[3204+offset,3636+offset],wedges:[[3144+offset,3168+offset],[3732+offset,3756+offset]],jambs:[[3072,3078],[3108,3114],[3648,3654],[3684,3690]].map(([a,b])=>[a+offset,b+offset])});
  if(includeDining)broad.push(
    {id:'1-O044',width:36,profile:'arch',head:[7092,7524],wedges:[[7032,7056],[7608,7632]],jambs:[[6960,6966],[6996,7002],[7536,7542],[7566,7572]]},
    {id:'1-O048',width:42,profile:'arch',head:[7824,8256],wedges:[[7764,7788],[8352,8376]],jambs:[[7692,7698],[7728,7734],[8268,8274],[8304,8310]]},
    {id:'1-O051',width:42,profile:'arch',head:[8460,8892],wedges:[[8400,8424],[8976,9000]],jambs:[[8280,8286],[8316,8322],[8904,8910],[8934,8940]]});
  if(includeBreakfast)broad.push(
    {id:'1-O033',width:36,profile:'plain',head:[5748,5784],wedges:[[5688,5712],[5880,5904]],jambs:[[5592,5598],[5628,5634],[5796,5802],[5832,5838]]},
    {id:'1-O036',width:36,profile:'plain',head:[5988,6024],wedges:[[5928,5952],[6108,6132]],jambs:[[5808,5814],[5844,5850],[6036,6042],[6066,6072]]});
  if(includeKitchen)broad.push(
    {id:'1-O023',width:36,profile:'rect',head:[5016,5052],wedges:[[4956,4980],[5136,5160]],jambs:[[4884,4890],[4920,4926],[5064,5070],[5094,5100]]},
    {id:'1-O027',width:36,profile:'plain',head:[5352,5388],wedges:[[5292,5316],[5484,5508]],jambs:[[5220,5226],[5256,5262],[5400,5406],[5436,5442]]},
    {id:'1-O030',width:36,profile:'doorFlat',head:[5532,5568],wedges:[[5508,5532],[5640,5664]],jambs:[[5412,5418],[5448,5454],[5580,5586],[5616,5622]]});
  if(includePantry)broad.push({id:'1-O040',width:36,profile:'arch',head:[6360,6792],wedges:[[6300,6324],[6876,6900]],jambs:[[6228,6234],[6264,6270],[6804,6810],[6840,6846]]});
  if(upperHallOnly)broad.push({id:'2-O119',width:36,profile:'arch',head:[9408,9840],wedges:[[9348,9372],[9936,9960]],jambs:[[9276,9282],[9312,9318],[9852,9858],[9888,9894]]});
  if(upperHallOnly&&includeBedroomOne)for(const [id,offset] of [['2-O070',0],['2-O085',1368]])broad.push({id,width:66,profile:'fourLights',head:[3204+offset,3636+offset],wedges:[[3144+offset,3168+offset],[3732+offset,3756+offset]],jambs:[[3072,3078],[3108,3114],[3648,3654],[3684,3690]].map(([a,b])=>[a+offset,b+offset])});
  if(upperHallOnly&&includeRemaining)for(const [id,width,profile,start,end,right,jamb] of [
    ['2-O073',36,'arch',3840,4272,4356,[3660,3696,4284,4314]],
    ['2-O088',36,'small',5208,5640,5724,[5028,5064,5652,5682]],
    ['2-O092',36,'rect',5976,6012,6096,[5844,5880,6024,6054]],
    ['2-O096',36,'plain',6312,6348,6444,[6180,6216,6360,6396]],
    ['2-O099',36,'plain',6552,6588,6684,[6372,6408,6600,6636]],
    ['2-O102',36,'plain',6792,6828,6924,[6612,6648,6840,6876]],
    ['2-O105',36,'plain',7032,7068,7152,[6852,6888,7080,7110]],
    ['2-O109',36,'arch',7404,7836,7932,[7272,7308,7848,7884]],
    ['2-O112',36,'arch',8040,8472,8568,[7860,7896,8484,8520]],
    ['2-O115',36,'arch',8676,9108,9192,[8496,8532,9120,9150]],
    ['2-O122',42,'arch',10044,10476,10572,[9864,9900,10488,10524]],
    ['2-O125',42,'arch',10680,11112,11196,[10500,10536,11124,11154]],
    ['2-O129',66,'paired',11412,11844,11928,[11280,11316,11856,11886]]
  ])broad.push({id,width,profile,head:[start,end],wedges:[[start-60,start-36],[right,right+24]],jambs:jamb.map(a=>[a,a+6])});
  for(const {id,width,profile:style,head,wedges,jambs} of broad){
    const win=data.openings.find(o=>o.id===id);
    if(!win||win.profile!==style||win.width!==width||win.depth!==24||win.splayFrom!==12||win.flare!==4)
      throw Error('Splayed window datum changed: '+id);
    const half=width/2,drop=['plain','rect','doorFlat'].includes(style)?0:style==='small'?8:10;
    const [cx,cz]=win.center,[nx,nz]=win.normal;
    const local=([x,z,y])=>[(x-cx)*nz-(z-cz)*nx,(x-cx)*nx+(z-cz)*nz,y];
    const restore=([u,d,y])=>[cx+nz*u+nx*d,cz-nx*u+nz*d,y];
    const within=(p,lo,hi)=>p[0]>=lo-EPS&&p[0]<=hi+EPS&&p[1]>=-EPS&&p[1]<=24+EPS;
    check(...head,p=>{p=local(p);return within(p,-half,half)&&p[2]>=win.head-drop-EPS&&p[2]<=156+EPS;});
    for(const r of [...wedges,...jambs])check(...r,p=>{p=local(p);return within(p,-half-4,-half)||within(p,half,half+4);});
    const profile=new Map(),outer=[];
    for(let i=head[0];i<head[1];i+=3){
      const ids=source.slice(i,i+3),p=points(ids).map(local);
      if(!p.every(q=>eq(q[1],0)))continue;
      outer.push(...ids);
      for(const q of p){const u=Math.round(q[0]*1e5)/1e5;profile.set(u,Math.min(profile.get(u)??Infinity,q[2]));}
    }
    const curve=[...profile.entries()].sort((a,b)=>a[0]-b[0]);
    if(curve.length!==(drop?13:2)||!eq(curve[0][0],-half)||!eq(curve.at(-1)[0],half)||outer.length!==(drop?72:6)||!eq(curve[0][1],win.head-drop))
      throw Error('Splayed arch profile changed: '+id);
    twins.push({id,head,wedges,jambs,curve,outer,spring:win.head-drop,restore,start:12,widen:u=>u*(half+4)/half});
  }
  for(const section of activeBaySections){
    check(...section.wall,p=>p[0]>=872-EPS&&p[0]<=940+EPS&&p[1]>=108-EPS&&p[1]<=216+EPS);
  }
  const keyOf=p=>p.map(x=>Math.round(x*1e6)).join(',');
  const known=new Map(data.vertices.map((p,i)=>[keyOf(p),i]));
  const vertex=(p)=>{
    const metres=p.map(v=>v*I),key=keyOf(metres);
    if(!known.has(key)){known.set(key,data.vertices.length);data.vertices.push(metres.map(v=>Math.round(v*1e6)/1e6));}
    return known.get(key);
  };
  const emit=(result,poly)=>{
    for(let i=1;i<poly.length-1;i++){
      const tri=[poly[0],poly[i],poly[i+1]];
      if(twiceArea(...tri)<1e-7)continue;
      const ids=tri.map(vertex);
      if(new Set(ids).size===3)result.push(...ids);
    }
  };
  const transform=(ids,planes,result)=>{
    const p=points(ids);
    if(planes.every(f=>p.every(q=>f(q)>=-EPS))){result.push(...ids);return;}
    const poly=planes.reduce((p,f)=>clip(p,f),p);
    emit(result,poly);
  };
  const result=[];
  // Loft each exact outer arch to the splay origin, then widen only
  // its inner 5.5 inches. Spring and crown heights are retained.
  for(let i=0;i<source.length;i+=3){
    const twin=twins.find(t=>i>=t.head[0]&&i<t.head[1]||
      t.wedges.some(([a,b])=>i>=a&&i<b)||t.jambs.some(([a,b])=>i>=a&&i<b));
    if(twin&&i===twin.head[0]){
      const {curve,outer,restore,start,widen}=twin;
      result.push(...outer);
      for(let j=1;j<curve.length;j++){
        const [a,y]=curve[j-1],[b,z]=curve[j],aa=widen(a),bb=widen(b);
        emit(result,[[a,0,y],[b,0,z],[b,start,z],[a,start,y]].map(restore));
        emit(result,[[a,start,y],[b,start,z],[bb,24,z],[aa,24,y]].map(restore));
        emit(result,[[aa,24,y],[bb,24,z],[bb,24,156],[aa,24,156]].map(restore));
      }
    }
    if(twin&&(i>=twin.head[0]&&i<twin.head[1]||twin.wedges.some(([a,b])=>i>=a&&i<b)))continue;
    const ids=source.slice(i,i+3);
    if(twin&&twin.jambs.some(([a,b])=>i>=a&&i<b)){
      transform(ids,[p=>twin.spring-p[2]],result);continue;
    }
    const section=activeBaySections.find(s=>i>=s.wall[0]&&i<s.wall[1]);
    if(section){transform(ids,section.ends.map(n=>miter(n,section.sample)),result);continue;}
    result.push(...ids);
  }
  // At the two rectangular bay returns the original wall extends 5 inches
  // above the facet wall. Close only this above-ceiling part of the cut.
  for(const i of upperHallOnly?[]:[0,3]){
    const a=corners[i],b=innerCorners[i];
    emit(result,[[...a,151],[...b,151],[...b,156],[...a,156]]);
  }
  data.indices[(upperHallOnly?'1':'0')+'/wall/ashlar']=result;
  if(upperHallOnly)return {windows:twins.map(t=>t.id),curve:twins[0].curve,spring:twins[0].spring};
  const caps=data.indices['0/wall/cutashlar'],cutResult=[];
  for(let i=0;i<caps.length;i+=3){
    const ids=caps.slice(i,i+3),section=baySections.find(s=>i>=s.cap[0]&&i<s.cap[1]);
    if(section){
      if(!points(ids).every(p=>eq(p[2],51)&&p[0]>=872-EPS&&p[0]<=940+EPS&&p[1]>=108-EPS&&p[1]<=216+EPS))
        throw Error('Bay cut-plane datum changed');
      transform(ids,section.ends.map(n=>miter(n,section.sample)),cutResult);
    }else cutResult.push(...ids);
  }
  data.indices['0/wall/cutashlar']=cutResult;
  return {curve:twins[0].curve,spring:twins[0].spring,windows:twins.map(t=>t.id),innerCorners,sourceCount:source.length/3,correctedCount:result.length/3};
}

