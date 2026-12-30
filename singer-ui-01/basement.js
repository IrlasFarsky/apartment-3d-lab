import * as T from 'three';
import {createCellarDoor} from './walk/cellar-door.js';
import {CELLAR,CELLAR_OPENING,stairLo,stairHi,start,end,enclosureLo,enclosureHi} from './cellar-layout.js';
const I=.0254, F=-2.95, C=-.3048, G=-1.26;
export {CELLAR_OPENING};
const [sx,sz,ex,ez]=CELLAR_OPENING;
// Main masonry body only. Bay and veranda supports are separate from accessible rooms.
const outline=[[0,402],[90,402],[90,90],[396,90],[396,-32],[656,-32],[656,0],[896,0],[896,319],[860,319],[860,410],[730,410],[730,715],[395,715],[395,642],[0,642]];
function offset(poly,d){
 return poly.map((p,i)=>{
  const a=poly[(i+poly.length-1)%poly.length],b=poly[(i+1)%poly.length];
  const n=(u,v)=>{const dx=v[0]-u[0],dz=v[1]-u[1],l=Math.hypot(dx,dz);return [-dz/l,dx/l]};
  const n1=n(a,p),n2=n(p,b);return [p[0]+d*(n1[0]+n2[0]),p[1]+d*(n1[1]+n2[1])];
 });
}
const inner=offset(outline,24);
const inside=(p,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
export const basementContains=(x,z)=>inside([x/I,z/I],outline);
const within=(p,r)=>p[0]>=r[0]&&p[0]<r[2]&&p[1]>=r[1]&&p[1]<r[3];
// Wall courses align with measured primary axes and fireplace masses.
const partitions=[],doors=[];
function wall(x,z,u,v,openings=[],alongX=true){
 const a=alongX?x:z,b=alongX?u:v;let p=a;
 for(const [lo,hi] of openings){
  if(lo>p)partitions.push(alongX?[p,z,lo,v]:[x,p,u,lo]);
  doors.push(alongX?[lo,z,hi,v]:[x,lo,u,hi]);p=hi;
 }
 if(p<b)partitions.push(alongX?[p,z,b,v]:[x,p,u,b]);
}
wall(114,318,836,328,[[198,242],[350,386],[496,540],[667,707]]);
wall(114,416,706,426,[[266,306],[432,472],[650,690]]);
wall(312,-8,322,318,[],false);
wall(406,-32,420,318,[],false);
wall(632,-32,642,318,[],false);
wall(205,426,215,691,[[448,488]],false);
wall(395,426,409,691,[],false);
wall(497,426,511,691,[],false);
// Four independent masonry supports; the kitchen mass contains two fireplaces.
const stacks=[[488,200,560,216],[642,132,656,206],[568,443,640,462],[184,491,235,578]];
export const rooms=[
 {id:'workshop',name:'Мастерская',region:[114,114,312,318],spawn:[216,215],door:[220,323]},
 {id:'storeNorth',name:'Кладовая I',region:[322,114,406,318],spawn:[364,208],door:[368,323]},
 {id:'reserveNorth',name:'Резервная кладовая',region:[420,-8,632,318],spawn:[532,100],door:[518,323]},
 {id:'wine',name:'Винный погреб',region:[642,24,872,318],spawn:[760,190],door:[687,323]},
 {id:'boiler',name:'Котельная',region:[24,426,205,618],spawn:[115,520],door:[210,468],doorAxis:'x'},
 {id:'coal',name:'Угольное хранилище',region:[215,426,395,618],spawn:[350,530],door:[286,421]},
 {id:'storeSouth',name:'Кладовая II',region:[409,426,497,691],spawn:[452,550],door:[452,421]},
 {id:'reserveSouth',name:'Резерв хозяйственный',region:[511,426,706,691],spawn:[610,560],door:[670,421]},
 {id:'corridor',name:'Центральный коридор',region:[114,328,836,416],spawn:[480,370]}
];
const rounded=v=>Math.round(v*1e6)/1e6;
const xs=[...new Set([...outline,...inner].map(p=>p[0]).concat([...partitions,...doors,...stacks,...rooms.map(r=>r.region)].flatMap(r=>[r[0],r[2]])))].sort((a,b)=>a-b);
const zs=[...new Set([...outline,...inner].map(p=>p[1]).concat([...partitions,...doors,...stacks,...rooms.map(r=>r.region)].flatMap(r=>[r[1],r[3]])))].sort((a,b)=>a-b);
const cells=[];
for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
 const p=[(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2];if(!inside(p,outline))continue;
 const exterior=!inside(p,inner),stack=stacks.some(r=>within(p,r)),wall=partitions.some(r=>within(p,r));
 cells.push({i,j,r:[xs[i],zs[j],xs[i+1],zs[j+1]],p,exterior,stack,wall,door:doors.some(r=>within(p,r))});
}
const byCell=new Map(cells.map(c=>[c.i+','+c.j,c]));
const get=(i,j)=>byCell.get(i+','+j);
const free=c=>!c.exterior&&!c.stack&&!c.wall;
export const cellarMetrics={floor:F,ceiling:C,clear:C-F,gross:0,net:0,rooms:[]};
for(const c of cells){const a=(c.r[2]-c.r[0])*(c.r[3]-c.r[1])*I*I;cellarMetrics.gross+=a;if(free(c))cellarMetrics.net+=a;}
for(const room of rooms){
 const cc=cells.filter(c=>free(c)&&within(c.p,room.region));
 const area=cc.reduce((s,c)=>s+(c.r[2]-c.r[0])*(c.r[3]-c.r[1])*I*I,0);
 cellarMetrics.rooms.push({id:room.id,name:room.name,area:rounded(area),bounds:room.region.map(v=>rounded(v*I)),spawn:room.spawn.map(v=>v*I)});
}
// Split triangles outside the owner-approved rectangle only after all historic repairs/cuts.
export function openCellarSlab(data){
 const key='0/deck/floor',old=data.indices[key],vertices=data.vertices,out=[];
 // Lower-edge relief at the new opening only: top footprint stays fixed.
 // The recessed soffit retains 174.8 mm of slab at the lip (virtual design).
 const relief=.13,soffit=C+.13,lowerEnd=ez+relief;
 function clip(poly,axis,bound,sign){
  const q=[];if(!poly.length)return q;
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-bound),db=sign*(b[axis]-bound);if(da>=-1e-10)q.push(a);if((da>=-1e-10)!==(db>=-1e-10)){const t=da/(da-db);q.push(a.map((v,k)=>v+t*(b[k]-v)));}}
  return q;
 }
 function emit(p){if(p.length<3)return;for(let i=1;i<p.length-1;i++){
  const a=p[0],b=p[i],c=p[i+1],v=b.map((x,j)=>x-a[j]),w=c.map((x,j)=>x-a[j]);
  if(Math.hypot(v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0])<1e-9)continue;
  for(const x of [a,b,c]){out.push(vertices.length);vertices.push(x);}
 }}
 for(let i=0;i<old.length;i+=3){
  const inds=old.slice(i,i+3),p=inds.map(j=>vertices[j]);
  const cutEnd=Math.abs(p[0][2]-C)<1e-6?lowerEnd:ez;
  if(p.some(v=>Math.abs(v[2]-p[0][2])>1e-8)||Math.max(...p.map(v=>v[0]))<=sx||Math.min(...p.map(v=>v[0]))>=ex||Math.max(...p.map(v=>v[1]))<=sz||Math.min(...p.map(v=>v[1]))>=cutEnd){out.push(...inds);continue;}
  let rest=p;
  for(const [axis,bound,sign] of [[0,sx,1],[0,ex,-1],[1,sz,1],[1,cutEnd,-1]]){emit(clip(rest,axis,bound,-sign));rest=clip(rest,axis,bound,sign);}
 }
 // Close the normal reveals and the local recessed lower soffit with shared edges.
 emit([[sx,sz,C],[ex,sz,C],[ex,sz,0],[sx,sz,0]]);
 for(const x of [sx,ex]){
  emit([[x,sz,C],[x,ez,C],[x,ez,0],[x,sz,0]]);
  emit([[x,ez,C],[x,lowerEnd,C],[x,lowerEnd,soffit],[x,ez,soffit]]);
 }
 emit([[sx,ez,soffit],[ex,ez,soffit],[ex,ez,0],[sx,ez,0]]);
 emit([[sx,ez,soffit],[sx,lowerEnd,soffit],[ex,lowerEnd,soffit],[ex,ez,soffit]]);
 emit([[sx,lowerEnd,C],[ex,lowerEnd,C],[ex,lowerEnd,soffit],[sx,lowerEnd,soffit]]);
 data.indices[key]=out;
}
function texture(kind){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
 const colors=kind==='stone'?['#88877c','#a2a094','#969489','#77776c']:kind==='brick'?['#9b795e','#a9896b','#86684f','#ac8c70']:['#6d665c','#807669','#918679','#756d62'];
 ctx.fillStyle=kind==='floor'?'#514c44':'#b0a698';ctx.fillRect(0,0,256,256);
 const w=kind==='brick'?64:128,h=kind==='brick'?32:64;
 for(let y=0;y<256;y+=h)for(let x=-w;x<256;x+=w){const j=(Math.floor(y/h)+Math.floor(x/w)*3+40)%colors.length;ctx.fillStyle=colors[j];ctx.fillRect(x+(y/h%2)*w/2+2,y+2,w-4,h-4);}
 const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export function createBasement(scene){
 const group=new T.Group(),plinth=new T.Group(),access=new T.Group(),planDetail=new T.Group();scene.add(group,plinth,access);group.add(planDetail);
 const mats={stone:new T.MeshStandardMaterial({map:texture('stone'),roughness:.96,side:T.DoubleSide}),brick:new T.MeshStandardMaterial({map:texture('brick'),roughness:.95,side:T.DoubleSide}),floor:new T.MeshStandardMaterial({map:texture('floor'),roughness:.95,side:T.DoubleSide}),wood:new T.MeshStandardMaterial({color:0x624b36,roughness:.8,side:T.DoubleSide})};
 const collisionWalls=new T.Group(),support=new T.Group(),overhead=new T.Group();
 function fragment(parent,mat,faces){const ps=[],uv=[];for(const f of faces)for(let i=1;i<f.length-1;i++){const tri=[f[0],f[i],f[i+1]],a=new T.Vector3(...tri[0]),b=new T.Vector3(...tri[1]),c=new T.Vector3(...tri[2]),n=b.sub(a).cross(c.sub(a));if(n.lengthSq()<1e-14)continue;for(const p of tri){ps.push(...p);if(Math.abs(n.y)>Math.max(Math.abs(n.x),Math.abs(n.z)))uv.push(p[0],p[2]);else uv.push(Math.abs(n.x)>Math.abs(n.z)?p[2]:p[0],p[1]);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 function rectFace(r,y){const [x,z,u,v]=r.map(k=>k*I);return [[x,y,z],[x,y,v],[u,y,v],[u,y,z]];}
 function facesForCells(predicate,lo,hi){const out=[];for(const c of cells)if(predicate(c)){
  const [x,z,u,v]=c.r.map(k=>k*I);out.push(rectFace(c.r,hi),rectFace(c.r,lo));
  const edges=[[c.i-1,c.j,[x,lo,z],[x,lo,v]],[c.i+1,c.j,[u,lo,v],[u,lo,z]],[c.i,c.j-1,[u,lo,z],[x,lo,z]],[c.i,c.j+1,[x,lo,v],[u,lo,v]]];
  for(const [i,j,a,b] of edges)if(!get(i,j)||!predicate(get(i,j)))out.push([a,b,[b[0],hi,b[2]],[a[0],hi,a[2]]]);
 }return out;}
 // Separate above-grade exterior plinth; no new visible facade openings.
 const stoneFaces=facesForCells(c=>c.exterior,F,G),solidPlinth=facesForCells(c=>c.exterior,G,C);
 // West plinth apertures, sheet 3: graphic centres and chamfered shapes.
 // The existing grade and first-floor slab are maintained. The hatch is closed.
 const openings=[
  {x:1.906,z:642*I,kind:'window'},{x:6.889,z:642*I,kind:'window'},
  {x:11.909,z:715*I,kind:'window'},{x:17.237,z:715*I,kind:'window'},
  {x:9.37,z:642*I,kind:'hatch'}
 ].map(o=>{
  const lo=o.kind==='window'?-.92:-1.18,hi=-.35,w=o.kind==='window'?.98:1.00,k=o.kind==='window'?.10:0;
  const a=o.x-w/2,b=o.x+w/2;
  const poly=k?[[a+k,lo],[b-k,lo],[b,lo+k],[b,hi-k],[b-k,hi],[a+k,hi],[a,hi-k],[a,lo+k]]:[[a,lo],[b,lo],[b,hi],[a,hi]];
  return {...o,poly,innerZ:o.z-24*I};
 });
 function cutConvex(poly,hole){
  const outside=[];let rest=poly;
  function half(p,a,b,sign){const out=[];for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],d=sign*((b[0]-a[0])*(u[1]-a[1])-(b[1]-a[1])*(u[0]-a[0])),e=sign*((b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0]));if(d>=-1e-10)out.push(u);if((d>=-1e-10)!==(e>=-1e-10)){const t=d/(d-e);out.push(u.map((x,j)=>x+t*(v[j]-x)));}}return out;}
  for(let i=0;i<hole.length&&rest.length;i++){const a=hole[i],b=hole[(i+1)%hole.length],q=half(rest,a,b,-1);if(q.length>=3)outside.push(q);rest=half(rest,a,b,1);}
  return outside;
 }
 const plinthFaces=[];
 for(const face of solidPlinth){
  const z=face[0][2],relevant=openings.filter(o=>Math.abs(z-o.z)<1e-7||Math.abs(z-o.innerZ)<1e-7);
  if(!relevant.length||!face.every(p=>Math.abs(p[2]-z)<1e-7)){plinthFaces.push(face);continue;}
  let polys=[face.map(p=>[p[0],p[1]])];
  for(const o of relevant)polys=polys.flatMap(p=>cutConvex(p,o.poly));
  for(const p of polys)plinthFaces.push(p.map(([x,y])=>[x,y,z]));
 }
 const glass=new T.MeshStandardMaterial({color:0x9eb7b4,roughness:.5,transparent:true,opacity:.65,side:T.DoubleSide});
 const glassFaces=[];
 for(const o of openings){const z=o.innerZ+.12;
  for(let i=0;i<o.poly.length;i++){const a=o.poly[i],b=o.poly[(i+1)%o.poly.length];plinthFaces.push([[...a,o.z],[...b,o.z],[...b,o.innerZ],[...a,o.innerZ]]);}
  const panel=o.poly.map(([x,y])=>[x,y,z]);fragment(plinth,o.kind==='window'?glass:mats.wood,[panel]);glassFaces.push(panel);
 }
 const internalFaces=facesForCells(c=>!c.exterior&&(c.wall||c.stack),F,C);
 const headerFaces=facesForCells(c=>free(c)&&c.door,-.005-0.845,C);
 const floorFaces=cells.filter(free).map(c=>rectFace(c.r,F));
 const darkFloor=mats.floor.clone();darkFloor.color.setHex(0x9c9488);const wineFloor=mats.floor.clone();wineFloor.color.setHex(0xc5a58b);
 fragment(group,mats.stone,stoneFaces);fragment(plinth,mats.stone,plinthFaces);fragment(group,mats.brick,internalFaces);fragment(planDetail,mats.brick,headerFaces);for(const [mat,pred] of [[darkFloor,c=>rooms.slice(4,6).some(r=>within(c.p,r.region))],[wineFloor,c=>within(c.p,rooms[3].region)],[mats.floor,c=>!rooms.slice(4,6).some(r=>within(c.p,r.region))&&!within(c.p,rooms[3].region)]])fragment(group,mat,cells.filter(c=>free(c)&&pred(c)).map(c=>rectFace(c.r,F)));
 fragment(collisionWalls,mats.stone,[...stoneFaces,...plinthFaces,...glassFaces,...internalFaces]);fragment(overhead,mats.brick,headerFaces);fragment(support,mats.floor,floorFaces);
 // Masonry footing and solid bay bases, independent of the excavated rooms.
 const footing=facesForCells(c=>c.exterior||c.wall||c.stack,-4.308,F);fragment(group,mats.stone,footing);
 const floorSlab=facesForCells(c=>free(c),F-.15,F).filter(f=>!f.every(v=>Math.abs(v[1]-F)<1e-8));fragment(group,mats.stone,floorSlab);
 function prism(poly,lo,hi,parent,mat){const top=poly.map(([x,z])=>[x*I,hi,z*I]),bottom=poly.map(([x,z])=>[x*I,lo,z*I]),f=[top,bottom];for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;f.push([bottom[i],bottom[j],top[j],top[i]]);}return fragment(parent,mat,f);}
 for(const bay of [[[896,108],[914,108],[940,146],[940,178],[914,216],[896,216]],[[518,715],[616,715],[616,739],[582,757],[552,757],[518,739]]]){
  prism(bay,F,G,group,mats.stone);prism(bay,G,C,plinth,mats.stone);
 }
 // Ceiling is the existing first floor. Timber beam strips under documented wall axes, excluding stair.
 for(const r of [[420,306,632,318],[420,426,706,434],[322,114,330,318],[511,462,519,691]]){
  const p=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];prism(p,C-.18,C,planDetail,mats.wood);prism(p,C-.18,C,overhead,mats.wood);
 }
 // Variant B: +Z descent, continuous solid stone treads, independent support mesh.
 const span=CELLAR.run/(CELLAR.rises-1),rise=-F/CELLAR.rises,steps=[],stairFaces=[];
 for(let i=0;i<CELLAR.rises-1;i++){
  const a=start+i*span,b=a+span,y=-(i+1)*rise,previous=-i*rise;
  const top=[[stairLo,y,a],[stairHi,y,a],[stairHi,y,b],[stairLo,y,b]];
  steps.push(top);stairFaces.push(top,[[stairLo,y,a],[stairLo,previous,a],[stairHi,previous,a],[stairHi,y,a]]);
 }
 stairFaces.push([[stairLo,F,end],[stairHi,F,end],[stairHi,F+rise,end],[stairLo,F+rise,end]]);
 // Close mass at head; sides are bounded by the full-height stair enclosure.
 const back=[[stairLo,F,start],[stairLo,-rise,start],[stairHi,-rise,start],[stairHi,F,start]];
 stairFaces.push(back);fragment(access,mats.stone,stairFaces);fragment(support,mats.stone,steps);
 fragment(collisionWalls,mats.stone,[back]);
 const walls=[];
 for(const [a,b] of [[enclosureLo,stairLo],[stairHi,enclosureHi]]){
  const q=[[a,start],[b,start],[b,end],[a,end]];
  for(let i=0;i<4;i++){const j=(i+1)%4;walls.push([[q[i][0],F,q[i][1]],[q[j][0],F,q[j][1]],[q[j][0],C,q[j][1]],[q[i][0],C,q[i][1]]]);}
 }
 fragment(access,mats.brick,walls);fragment(collisionWalls,mats.brick,walls);
 // Wall-mounted rail, attached at actual vertical wall faces; no free guard posts.
 function rod(a,b,r,collide=false){
  const v=new T.Vector3(...a),w=new T.Vector3(...b),m=new T.Mesh(new T.CylinderGeometry(r,r,v.distanceTo(w),10),mats.wood);
  m.position.lerpVectors(v,w,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());
  m.castShadow=m.receiveShadow=true;access.add(m);if(collide)collisionWalls.add(m.clone());
 }
 const railX=stairHi-.065,railY=.84,railTop=[railX,railY,start],railBottom=[railX,F+rise+railY,end];
 rod(railTop,railBottom,.027,true);
 for(let i=0;i<=6;i++){
  const f=i/6,z=start+(end-start)*f,y=railY+(F+rise)*f;
  rod([railX,y-.025,z],[stairHi,y-.025,z],.016,true);
 }
 const cellarDoor=createCellarDoor(access,collisionWalls,overhead,mats.wood);
 // Small overhead lamps per room, a single nearest shadow caster is active.
 const lamps=[],shadeMat=new T.MeshStandardMaterial({color:0xffe6b0,emissive:0xffab5d,emissiveIntensity:.7});
 for(const r of [...rooms,{spawn:[291,388]},{spawn:[700,370]},{spawn:[CELLAR.axis/I,(CELLAR.wallFar+.65)/I],y:3.37,ceiling:CELLAR.ceiling}]){
  const [x,z]=r.spawn.map(v=>v*I),y=r.y??-.57,ceiling=r.ceiling??C;const m=new T.Mesh(new T.SphereGeometry(.11,12,8),shadeMat);m.position.set(x,y,z);planDetail.add(m);
  const hanger=new T.Mesh(new T.CylinderGeometry(.018,.018,ceiling-y-.08,8),mats.wood);hanger.position.set(x,(ceiling+y+.08)/2,z);planDetail.add(hanger);
  const light=new T.PointLight(0xffd0a0,38,10,2);light.position.set(x,y-.11,z);light.castShadow=true;light.shadow.autoUpdate=false;light.shadow.mapSize.set(256,256);light.shadow.camera.near=.04;light.shadow.bias=-.004;light.visible=false;group.add(light);lamps.push(light);
 }
 let selected=-1;
 function lighting(on,position,economy){shadeMat.emissiveIntensity=on?.7:0;const next=on?lamps.map((l,i)=>[i,l.position.distanceToSquared(position)]).sort((a,b)=>a[1]-b[1])[0][0]:-1;for(let i=0;i<lamps.length;i++){const l=lamps[i];l.visible=i===next;if(l.visible&&selected!==next)l.shadow.needsUpdate=true;}selected=next;}
 return {group,plinth,access,planDetail,collisionWalls,support,overhead,lighting,metrics:cellarMetrics,rooms,openings,cellarDoor};
}


