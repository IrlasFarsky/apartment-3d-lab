import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
async function start(){
 const data=await new Response((await fetch('./geometry.bin')).body.pipeThrough(new DecompressionStream('gzip'))).json();
 const first={rooms:data.rooms.filter(r=>!r.level)};
 const stage=$('stage'),canvas=$('view'),scene=new T.Scene(),render=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
 render.setPixelRatio(Math.min(1.7,devicePixelRatio));render.outputColorSpace=T.SRGBColorSpace;
 scene.background=new T.Color(0xf1eee6);
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;
 const sky=new T.HemisphereLight(0xfffaf1,0xe6e1d8,1.93);
 const sun=new T.DirectionalLight(0xfff8ee,2.18);
 sun.position.set(29,27,-4);sun.target.position.set(12,0,9);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:65});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.046;sun.shadow.bias=-.00115;
 scene.add(sky,sun,sun.target);
 const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.115}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.26;ground.receiveShadow=true;scene.add(ground);

 const colors={ashlar:0xe0d5c2,plaster:0xe8dece,floor:0xc2b59f,stone:0xc3b49f,wood:0x264746,oak:0x634938,recess:0x916d50,trim:0xf5ebd6,joint:0xb8a991,arch:0x75624b,brick:0xb88470,tread:0x9caeac,edge:0x395456};
 const vertices=new T.Float32BufferAttribute(data.vertices.flatMap(([x,z,y])=>[x,y,z]),3);
 const levels=[new T.Group(),new T.Group(),new T.Group()],planes=[0,1].map(()=>new T.Plane(new T.Vector3(0,-1,0),100));
 render.localClippingEnabled=true;
 scene.add(...levels);
 for(const [key,indices] of Object.entries(data.indices)){
  let [n,part,m]=key.split('/'),cap=m.startsWith('cut');
  const g=new T.BufferGeometry();g.setAttribute('position',vertices);g.setIndex(indices);
  const geo=g.toNonIndexed();geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({color:cap?(m==='cutbrick'?0x7d4236:0x344c50):(colors[m]??0xffffff),side:T.DoubleSide,flatShading:true,roughness:.94,clippingPlanes:cap||['stair','trace'].includes(part)?[]:[planes[n]],clipShadows:true});
  if(m==='glass'){mat.color.setHex(0xb7d2d6);mat.transparent=true;mat.opacity=.14;mat.depthWrite=false}
  const obj=new T.Mesh(geo,mat);obj.userData={part,cap};obj.castShadow=!cap&&m!=="glass";obj.receiveShadow=true;
  levels[n==='0'?0:2].add(obj);
 }
 const labels=[...data.rooms].map(r=>{let el=document.createElement('span');el.textContent=r.name;el.className='label';$('labels').append(el);return [el,new T.Vector3(r.at[0],.06,r.at[1])]});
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
 function cut(on){sliced=on;
  for(let n=0;n<2;n++){
   const group=levels[n*2];group.position.y=n*(data.dy+(mode==='apart'?5.4:0));
   planes[n].constant=on?group.position.y+51*.0254:100;
   for(const obj of group.children){
    const {part,cap}=obj.userData;
    obj.visible=(!(cap||part==='trace')||on)&&(n?mode!=='lower':mode!=='upper'||(part==='stair'&&on));
   }
  }
  $('cut').setAttribute('aria-pressed',String(on));draw()
 }
 let last='sw';function preset(key){last=key;
  size();active=key==='top'?top:cam;controls.enabled=true;
  const dir={se:[1,-1],ne:[-1,-1],nw:[-1,1],sw:[1,1],top:[0,.0001]}[key];
  if(active===top){
   top.position.set(12.1,47,9.25);top.up.set(0,0,-1);top.lookAt(center);top.zoom=1;top.updateProjectionMatrix();
  }else{
   cam.position.copy(center).add(new T.Vector3(dir[0],1.14,dir[1]).normalize().multiplyScalar(Math.max(mode==='apart'?63:50,52/cam.aspect)));
  }
  controls.object=active;controls.target.copy(center);controls.enableRotate=active!==top;controls.update();draw();
  document.querySelectorAll('[data-cam]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cam===key)));
 }
 document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>preset(b.dataset.cam));
 $('cut').onclick=()=>cut(!sliced);
 $('tags').onclick=()=>{$('labels').hidden=!$('labels').hidden;$('tags').setAttribute('aria-pressed',String(!$('labels').hidden));draw()};
 $('full').onclick=()=>{stage.parentElement.classList.toggle('big');document.body.classList.toggle('locked');requestAnimationFrame(()=>{size();draw()})};
 for(const [id,f] of [['plus',1.22],['minus',1/1.22]])$(id).onclick=()=>{if(active===top){top.zoom=Math.max(.65,Math.min(8,top.zoom*f));top.updateProjectionMatrix()}else{cam.position.sub(controls.target).divideScalar(f).add(controls.target)}controls.update();draw()};
 function change(k){mode=k;center.y=({lower:1.55,upper:5.82,both:3.85,apart:6.7})[k];document.querySelectorAll('[data-floor]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.floor===k)));cut(sliced);preset(last)}
 document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>change(b.dataset.floor));
 new ResizeObserver(()=>{size();draw()}).observe(stage);change('both');$('wait').hidden=true;

 window.capture=(n)=>{
  mode=n===1?'lower':n===2?'upper':'both';cut(n<=2);
  const {origin:[x,y],ppm:k,width:w,height:h}=data.calibration[n];
  const cam2=new T.OrthographicCamera(-x/k,(1600-x)/k,y/k,(y-1600*h/w)/k,.01,180);
  if(n<=2)cam2.up.set(0,0,-1);
  cam2.position.set(...[null,[0,70,0],[0,70,0],[0,0,70],[70,0,0],[-70,0,0],[0,0,-70]][n]);cam2.lookAt(0,0,0);
  ground.visible=false;scene.background=null;render.shadowMap.enabled=false;sun.position.set(...[null,[29,27,-4],[29,27,-4],[29,27,34],[45,26,15],[-25,27,35],[29,27,-32]][n]);
  render.setPixelRatio(1);render.setSize(2400,Math.round(2400*h/w),false);
  render.render(scene,cam2);
  const file=canvas.toDataURL('image/webp',.94).split(',')[1];
  sun.position.set(29,27,-4);ground.visible=true;scene.background=new T.Color(0xf1eee6);render.shadowMap.enabled=true;
  size();draw();return file
 };
 document.documentElement.dataset.ready='true';
}
start().catch(e=>{console.error(e);$('wait').textContent='3D недоступно. Проверьте WebGL и доступ к CDN. Планы и готовые виды доступны ниже.'});



