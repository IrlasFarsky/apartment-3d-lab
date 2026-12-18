import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const $=id=>document.getElementById(id);
async function start(){
 const data=await fetch('../singer-02/floor.json').then(r=>r.json());
 const first=await fetch('../singer-02/first.json').then(r=>r.json());
 const stage=$('stage'),canvas=$('view'),scene=new T.Scene(),render=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 render.setPixelRatio(Math.min(1.7,devicePixelRatio));render.outputColorSpace=T.SRGBColorSpace;
 scene.background=new T.Color(0xf1eee6);
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;
 const sky=new T.HemisphereLight(0xfffaf1,0xe6e1d8,1.93);
 const sun=new T.DirectionalLight(0xfff8ee,2.18);
 sun.position.set(1,28,17);sun.target.position.set(12,0,9);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:65});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.00115;
 scene.add(sky,sun,sun.target);
 const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.115}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.05;ground.receiveShadow=true;scene.add(ground);
 const colors={wall:0xe7d9c3,partition:0xe9deca,pier:0xe4d6c1,sill:0xe7d9c3,head:0xe7d9c3,frame:0x506969,porch:0xbeb9ac,floor:0xcac5b9,grand:0x9caeac,service:0x9caeac,rail:0x575e59,column:0xe3d7c6,masonry:0xba8972,chimney:0xba8972,hearth:0x6a554c,outside:0xc8beac,baluster:0xb9ac94};
 const levels=[];
 for(const story of [first,data])for(const cut of [false,true]){
  const group=new T.Group(),buckets={},edges=[];
  for(const p of story.parts){
   if(story===data&&p.kind==='rail'&&Number(p.id.split('-')[1])>=532)continue;
   const keep=['service','rail','grand'].includes(p.kind);
   if(cut && story===first && p.kind==='rail')continue;
   let high=cut&&!keep?Math.min(p.top,1.29):p.top;
   if(high<=p.bottom)continue;
   const shape=new T.Shape(p.xz.map(([x,z])=>new T.Vector2(x,-z)));
   const geo=new T.ExtrudeGeometry(shape,{depth:high-p.bottom,bevelEnabled:false,steps:1});
   geo.rotateX(-Math.PI/2);geo.translate(0,p.bottom,0);
   const color=colors[p.kind];(buckets[color]??=[]).push(geo);
   if(!['frame','head','rail','column'].includes(p.kind))edges.push(new T.EdgesGeometry(geo,30));
  }
  for(const [color,pieces] of Object.entries(buckets)){
   const combined=mergeGeometries(pieces);
   const mesh=new T.Mesh(combined,new T.MeshStandardMaterial({color:Number(color),roughness:.98}));
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);pieces.forEach(g=>g.dispose());
  }
  group.add(new T.LineSegments(mergeGeometries(edges),new T.LineBasicMaterial({color:0x3e403d,transparent:true,opacity:.36})));
  edges.forEach(g=>g.dispose());levels.push(group);scene.add(group);
 }

 const attic=await fetch('attic.json').then(r=>r.json()), groups={},palette={stone:0xe6d6ba,slate:0x566d80,brick:0xae7057,wood:0x926e50,floor:0xcebea4,iron:0x405253,trim:0xc2a47d,stair:0x92a6a4}
 function group(k){if(!groups[k]){groups[k]=new T.Group();scene.add(groups[k])}return groups[k]}
 const pt=([x,z,y])=>new T.Vector3(x,y,z),mat=k=>new T.MeshStandardMaterial({color:palette[k],side:T.DoubleSide})
 const tris={},lines={}
 for(const [g,m,f] of attic.faces){
 let a=tris[g+' '+m]??=[];for(let i=2;i<f.length;i++)a.push(pt(f[0]),pt(f[i-1]),pt(f[i]))
 }
 for(const [k,pts] of Object.entries(tris)){
 let [g,m]=k.split(' '),geo=new T.BufferGeometry().setFromPoints(pts);geo.computeVertexNormals()
 let obj=new T.Mesh(geo,mat(m));obj.castShadow=obj.receiveShadow=true;group(g).add(obj)
 if(g==='stair'||m==='brick')group(g).add(new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:0x655346})))
 }
 for(let [g,m,a,b,w] of attic.bars)(lines[g+' '+m]??=[]).push([pt(a),pt(b),w])
 for(let [k,list] of Object.entries(lines)){
 let [g,m]=k.split(' '),obj=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),mat(m),list.length)
 list.forEach(([a,b,w],i)=>{let l=a.distanceTo(b),pos=a.clone().lerp(b,.5),rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());obj.setMatrixAt(i,new T.Matrix4().compose(pos,rot,new T.Vector3(w,l,w)))})
 obj.castShadow=obj.receiveShadow=true;group(g).add(obj)
 }
 let mode='house',sliced=false;const center=new T.Vector3(11.38,6.6,8.65)
 const cam=new T.PerspectiveCamera(36,1,.05,220),top=new T.OrthographicCamera(-1,1,1,-1,.1,180);
 let active=cam,controls=new OrbitControls(cam,canvas);controls.enableDamping=false;controls.minDistance=5;controls.maxDistance=100;controls.maxPolarAngle=Math.PI*.48;controls.screenSpacePanning=false;
 function draw(){
  render.render(scene,active);

 }
 controls.addEventListener('change',draw);
 function size(){
  const w=stage.clientWidth,h=stage.clientHeight;render.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  const half=mode==="stairs"?Math.max(3,4.7/cam.aspect):Math.max(11.9,14.4/cam.aspect);top.left=-half*cam.aspect;top.right=-top.left;top.top=half;top.bottom=-half;top.updateProjectionMatrix();
 }

 function change(k){
 mode=k
 levels.forEach((g,i)=>{g.visible=i%2===0&&(k==='house'||k==='open'||k==='stairs');g.position.y=i<2?0:data.baseY})
 for(const [name,o] of Object.entries(groups))o.visible=({house:['deck','stair','skin','frame','ends'],open:['deck','stair','ends'],attic:['deck','stair','ends'],frame:['deck','stair','frame','ends'],stairs:['deck','stair'],run:['stair']})[k].includes(name)
 if(k==='run'){levels[1].visible=true;levels[3].visible=true}
 center.set(...(k==='stairs'?[7.2,8,8.8]:k==='run'?[6,6.1,9]:[11.38,k==='house'?6.65:k==='open'?6.8:10,8.67]))
 document.querySelectorAll('[data-floor]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.floor===k)))
 preset(k==='stairs'?'top':k==='run'?'nw':last)
 }
 let last='sw';function preset(key){last=key;
  size();active=key==='top'?top:cam;controls.enabled=true;
  const dir={se:[1,-1],ne:[-1,-1],nw:[-1,1],sw:[1,1],top:[0,.0001]}[key];
  if(active===top){
   top.position.copy(center);top.position.y=47;top.up.set(0,0,-1);top.lookAt(center);top.zoom=1;top.updateProjectionMatrix();
  }else{
   cam.position.copy(center).add(new T.Vector3(dir[0],1.68,dir[1]).normalize().multiplyScalar(['run','stairs'].includes(mode)?Math.max(17,19/cam.aspect):Math.max(58,57/cam.aspect)));
  }
  controls.object=active;controls.target.copy(center);controls.enableRotate=active!==top;controls.update();draw();
  document.querySelectorAll('[data-cam]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cam===key)));
 }
 document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>preset(b.dataset.cam));
 $('full').onclick=()=>{stage.parentElement.classList.toggle('big');document.body.classList.toggle('locked');requestAnimationFrame(()=>{size();draw()})};
 for(const [id,f] of [['plus',1.22],['minus',1/1.22]])$(id).onclick=()=>{if(active===top){top.zoom=Math.max(.65,Math.min(8,top.zoom*f));top.updateProjectionMatrix()}else{cam.position.sub(controls.target).divideScalar(f).add(controls.target)}controls.update();draw()};
 document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>change(b.dataset.floor));
 new ResizeObserver(()=>{size();draw()}).observe(stage);change('house');$('wait').hidden=true;
 document.documentElement.dataset.ready='true';
}
start().catch(e=>{console.error(e);$('wait').textContent='3D недоступно. Проверьте WebGL и доступ к CDN. Планы и готовые виды доступны ниже.'});


