import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const $=id=>document.getElementById(id);
async function start(){
 const data=await fetch('./floor.json').then(r=>r.json());
 const first=await fetch('./first.json').then(r=>r.json());
 const stage=$('stage'),canvas=$('view'),scene=new T.Scene(),render=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 render.setPixelRatio(Math.min(1.7,devicePixelRatio));render.outputColorSpace=T.SRGBColorSpace;
 scene.background=new T.Color(0xf1eee6);
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;
 const sky=new T.HemisphereLight(0xfffaf1,0xe6e1d8,1.93);
 const sun=new T.DirectionalLight(0xfff8ee,2.18);
 sun.position.set(1,28,17);sun.target.position.set(12,0,9);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:65});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;
 scene.add(sky,sun,sun.target);
 const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.115}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.05;ground.receiveShadow=true;scene.add(ground);
 const colors={wall:0xe7d9c3,partition:0xe9deca,pier:0xe4d6c1,sill:0xe7d9c3,head:0xe7d9c3,frame:0x506969,porch:0xbeb9ac,floor:0xcac5b9,grand:0x9caeac,service:0x9caeac,rail:0x575e59,column:0xe3d7c6,masonry:0xba8972,chimney:0xba8972,hearth:0x6a554c,outside:0xc8beac,baluster:0xb9ac94};
 const levels=[];
 for(const story of [first,data])for(const cut of [false,true]){
  const group=new T.Group(),buckets={},edges=[];
  for(const p of story.parts){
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
 const labels=[...first.rooms,...data.rooms].map(r=>{let el=document.createElement('span');el.textContent=r.name;el.className='label';$('labels').append(el);return [el,new T.Vector3(r.at[0],.06,r.at[1])]});
 let mode='upper',sliced=false;const center=new T.Vector3(12.1,5.7,9.25);
 const cam=new T.PerspectiveCamera(36,1,.05,220),top=new T.OrthographicCamera(-1,1,1,-1,.1,180);
 let active=cam,controls=new OrbitControls(cam,canvas);controls.enableDamping=false;controls.minDistance=5;controls.maxDistance=100;controls.maxPolarAngle=Math.PI*.48;controls.screenSpacePanning=false;
 function draw(){
  render.render(scene,active);
  const a=canvas.clientWidth,b=canvas.clientHeight;
  for(const [i,[el,p]] of labels.entries()){
   if((i<first.rooms.length)!==(mode==='lower')){el.hidden=true;continue}p.y=.06+(mode==='lower'?0:levels[2].position.y);
   const pt=p.clone().project(active);
   el.style.left=(pt.x+1)*a/2+'px';el.style.top=(1-pt.y)*b/2+'px';el.hidden=pt.z>1||pt.z<0;
  }
 }
 controls.addEventListener('change',draw);
 function size(){
  const w=stage.clientWidth,h=stage.clientHeight;render.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  const half=Math.max(11.9,14.4/cam.aspect);top.left=-half*cam.aspect;top.right=-top.left;top.top=half;top.bottom=-half;top.updateProjectionMatrix();
 }
 function cut(on){sliced=on;levels.forEach((g,i)=>{g.visible=(i%2===+on)&&(i<2?mode!=='upper':mode!=='lower');g.position.y=i<2?0:data.baseY+(mode==='apart'?5.4:0)});$('cut').setAttribute('aria-pressed',String(on));draw()}
 let last='sw';function preset(key){last=key;
  size();active=key==='top'?top:cam;controls.enabled=true;
  const dir={se:[1,-1],ne:[-1,-1],nw:[-1,1],sw:[1,1],top:[0,.0001]}[key];
  if(active===top){
   top.position.set(12.1,47,9.25);top.up.set(0,0,-1);top.lookAt(center);top.zoom=1;top.updateProjectionMatrix();
  }else{
   cam.position.copy(center).add(new T.Vector3(dir[0],1.68,dir[1]).normalize().multiplyScalar(Math.max(mode==='apart'?63:50,53/cam.aspect)));
  }
  controls.object=active;controls.target.copy(center);controls.enableRotate=active!==top;controls.update();draw();
  document.querySelectorAll('[data-cam]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cam===key)));
 }
 document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>preset(b.dataset.cam));
 $('cut').onclick=()=>cut(!levels[1].visible);
 $('tags').onclick=()=>{$('labels').hidden=!$('labels').hidden;$('tags').setAttribute('aria-pressed',String(!$('labels').hidden));draw()};
 $('full').onclick=()=>{stage.parentElement.classList.toggle('big');document.body.classList.toggle('locked');requestAnimationFrame(()=>{size();draw()})};
 for(const [id,f] of [['plus',1.22],['minus',1/1.22]])$(id).onclick=()=>{if(active===top){top.zoom=Math.max(.65,Math.min(8,top.zoom*f));top.updateProjectionMatrix()}else{cam.position.sub(controls.target).divideScalar(f).add(controls.target)}controls.update();draw()};
 function change(k){mode=k;center.y=({lower:1.55,upper:5.82,both:3.85,apart:6.7})[k];document.querySelectorAll('[data-floor]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.floor===k)));cut(sliced);preset(last)}
 document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>change(b.dataset.floor));
 new ResizeObserver(()=>{size();draw()}).observe(stage);change('upper');$('wait').hidden=true;
 document.documentElement.dataset.ready='true';
}
start().catch(e=>{console.error(e);$('wait').textContent='3D недоступно. Проверьте WebGL и доступ к CDN. Планы и готовые виды доступны ниже.'});

