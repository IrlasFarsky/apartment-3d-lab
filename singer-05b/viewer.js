import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
async function start(){
 const data=await new Response((await fetch('../singer-04b/geometry.bin')).body.pipeThrough(new DecompressionStream('gzip'))).json();
 const before=new URLSearchParams(location.search).has('before');const first={rooms:data.rooms.filter(r=>!r.level)};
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
  const geo=g.toNonIndexed();
  // ARCH-001. Local terminal, springing and rail only. Coordinates in inches.
  if(!before && n==='0' && part==='post'){
   let a=geo.attributes.position;
   for(let j=0;j<a.count;j++){
    const x=a.getX(j)/.0254,y=a.getZ(j)/.0254;
    if(x<818||x>834||y<416.99||y>=490)continue;
    const end=Math.abs(y-422)<.001;
    const t=end||y<421?410:y-7*Math.min(1,(490-y)/58);
    a.setZ(j,t*.0254);
   }
  }
  geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({color:cap?(m==='cutbrick'?0x7d4236:0x344c50):(colors[m]??0xffffff),side:T.DoubleSide,flatShading:true,roughness:.94,clippingPlanes:cap||['stair','trace'].includes(part)?[]:[planes[n]],clipShadows:true});
  if(m==='glass'){mat.color.setHex(0xb7d2d6);mat.transparent=true;mat.opacity=.14;mat.depthWrite=false}
  const obj=new T.Mesh(geo,mat);obj.userData={part,cap};obj.castShadow=!cap&&m!=="glass";obj.receiveShadow=true;
  levels[n==='0'?0:2].add(obj);
 }

const roof=await (await fetch(before?'../singer-05a-r3/roof.json':'roof.json')).json(),V=([x,y,z])=>new T.Vector3(x,z,y),group=()=>{let g=new T.Group;scene.add(g);return g},sur=group(),edges=group(),zones=group(),detail=group();
levels[2].position.y=data.dy;
const k1=roof.masonry[0],brick=[];
for(const g of levels)for(const obj of [...g.children]){
 obj.visible=!obj.userData.cap&&obj.userData.part!='trace';
 if(!obj.visible||obj.userData.part!='stack')continue;
 let a=obj.geometry.attributes.position,arr=[];
 for(let i=0;i<a.count;i+=3)if([i,i+1,i+2].every(j=>a.getX(j)>k1[0]-.001&&a.getX(j)<k1[2]+.001&&a.getZ(j)>k1[1]-.001&&a.getZ(j)<k1[3]+.001))arr.push(i,i+1,i+2);
 if(arr.length){let geo=new T.BufferGeometry;geo.setAttribute('position',a);geo.setIndex(arr);let m=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,color:0xe32c58,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));g.add(m);brick.push(m)}
}
const palette=['#2c81b7','#6bbad4','#a6b0a1','#7e9990','#cb7442','#efb96b','#8393a8','#a6acc3','#677783','#b5ada4','#a88f85','#a4ab91','#958a80','#857469','#bf407e','#704ab8'];
let tags=[],mid=(vs)=>vs.reduce((s,v)=>s.add(v),new T.Vector3).divideScalar(vs.length);
function label(v,s,kind){let el=document.createElement('span');el.textContent=s;$('labels').append(el);tags.push({el,v,kind})}
const blends=new Map();
for(let [i,f] of roof.faces.entries()){
 const vs=f.xyz.map(V),tri=T.ShapeUtils.triangulateShape(f.xyz.map(([x,y])=>new T.Vector2(x,y)),[]).flat();
 let geo=new T.BufferGeometry().setFromPoints(vs);geo.setIndex(tri);
 if(tri.length!==3*(vs.length-2))throw Error('Triangulation '+f.id);
 geo.setAttribute('uv',new T.Float32BufferAttribute(f.xyz.flatMap(([x,y])=>[x,y]),2));geo.computeVertexNormals();
 if(!before && /^[FR]/.test(f.id)){
  vs.forEach((v,j)=>{
   const key=Number(f.id.slice(1).split('.')[0])+':'+v.toArray().join('/');
   if(!blends.has(key))blends.set(key,[]);
   blends.get(key).push([geo.attributes.normal,j]);
  });
 }
 let obj=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95,flatShading:before,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
 obj.userData={id:f.id,color:palette[i]||({G:'#497b74',E:'#ca8741',W:'#9074ac',S:'#b35d65'}[f.id[0]])||'#0ba48b'};sur.add(obj);
 if(!f.id.startsWith("F"))label(mid(vs),f.id,'roof')
}
for(const group of blends.values()){
 if(group.length<2)continue;
 const normal=new T.Vector3();
 for(const [a,i] of group)normal.add(new T.Vector3().fromBufferAttribute(a,i));
 normal.normalize();for(const [a,i] of group)a.setXYZ(i,normal.x,normal.y,normal.z);
}
for(const t of roof.trim||[]){
 const g=new T.BufferGeometry().setFromPoints(t.map(V));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
 const lip=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95}));lip.userData.color='#778380';sur.add(lip);
}
function stroke(g,points,color,dash=false,xray=false){
 let l=new T.Line(new T.BufferGeometry().setFromPoints(points),dash?new T.LineDashedMaterial({color,dashSize:.14,gapSize:.09,depthTest:!xray}):new T.LineBasicMaterial({color,depthTest:!xray}));
 l.computeLineDistances();l.renderOrder=xray?12:3;g.add(l);return l
}
function rod(g,a,b,r,color){let l=new T.Mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),10),new T.MeshBasicMaterial({color}));l.position.copy(mid([a,b]));l.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());g.add(l);return l}
for(let e of roof.edges)stroke(edges,e.ends.map(V),({ridge:0x15353f,valley:0x00725e,fold:0xb22d36})[e.kind]||0x525354,e.kind=='valley');
let {B,C}=roof.nodes,b=V(B),c=V(C),bc=group();rod(bc,b,c,.045,0xffd600);
const at=t=>b.clone().lerp(c,t),a1=at((k1[1]-B[1])/(C[1]-B[1])),a2=at((k1[2]-B[0])/(C[0]-B[0]));
rod(detail,a1,a2,.065,0xe51a42);
const ring=z=>[[k1[0],k1[1]],[k1[2],k1[1]],[k1[2],k1[3]],[k1[0],k1[3]],[k1[0],k1[1]]].map(([x,y])=>V([x,y,z]));
for(let z of [8.2296,B[2]])stroke(detail,ring(z),0xbd1242,true,true);
ring(8.2296).slice(0,4).forEach((p,i)=>stroke(detail,[p,ring(B[2])[i]],0xbd1242,true,true));
label(mid(ring(8.23)),'К1 · кладка','k');label(mid([a1,a2]).add(new T.Vector3(0,.35,0)),'393 мм в плане','k');
(roof.reviewFootprints||roof.uncutFootprints).forEach((v,i)=>{let p=v.map(([x,y])=>V([x,y,data.dy]));stroke(zones,[...p,p[0]],0xb32819,true,true);label(i?mid(p):p[3],['Галерея · G1/G2','Запад · W','Юг · S','Вход · E1/E2'][i],'zone')});
const cams={north:'Север',south:'Юг',east:'Восток',west:'Запад',sw:'ЮЗ',se:'ЮВ',nw:'СЗ',ne:'СВ',top:'Сверху',join:'Узел BC',k:'Кладка К1',jj:'J1 и J2',eg:'Щипец В',wg:'Щипец З'};
const dirs={north:[-1,0,0],south:[1,0,0],east:[0,0,-1],west:[0,0,1],sw:[1,.88,1],se:[1,.88,-1],nw:[-1,.88,1],ne:[-1,.88,-1],top:[0,1,0],join:[.24,1,.1],jj:[.28,1,.4],k:[.85,.56,-1],eg:[.17,.25,-1],wg:[-.18,.25,1]};
// [caption, camera vector, target Three XYZ, height, width]
const close={
 post:['Стойка',[1,.16,.29],[20.96,2.4,10.75],5.4,4.6],
 entry:['Вход',[1,1.05,.44],[20.9,3.55,9.94],6.9,7],
 gallery:['Галерея',[-1,1.13,-1],[4.3,3.45,4.3],14.8,17],
 wb:['Эркер З',[-.53,.81,1],[14.4,3.6,18.55],5,5],
 sb:['Эркер Ю',[1,.73,-.51],[23.25,3.6,4.1],5,5],
 sn:['Карниз Ю',[1,.15,.23],[22.75,8.85,8.74],3.7,4.6],
 nn:['Карниз С',[-1,.14,.25],[.08,8.95,16.58],3.7,4.6],
 ee:['Карниз В',[.35,.17,-1],[16.98,8.92,-.9],3.7,4.6],
 ww:['Карниз З',[.26,.14,1],[18.88,8.9,18.15],3.7,4.6]
};
for(const [id,[label,dir]] of Object.entries(close)){cams[id]=label;dirs[id]=dir}
const sheets={north:5,south:4,east:6,west:3},opts={color:false,lines:false,wire:false,ids:false,holes:false},buttons={},stageImg=$('sheet');
let key='sw',mode=0,cam,ctl,width,height,span,spanX;
const active=(e,v)=>{e.classList.toggle('on',v);e.setAttribute('aria-pressed',v)};
function draw(){
 if(!cam)return;
 render.render(scene,cam);
 const pos=v=>{let q=v.clone().project(cam);return [(1+q.x)*width/2,(1-q.y)*height/2,q.z]};
 let used=[];tags.sort((a,b)=>Number(b.el.textContent.startsWith('J'))-Number(a.el.textContent.startsWith('J')));
 for(let {el,v,kind} of tags){
 let [x,y,z]=pos(v);if(key==='jj'&&kind==='roof'&&!['J1','J2','R01','R05','R04','R07'].includes(el.textContent)){el.hidden=true;continue}el.hidden=!(kind==='k'?detail.visible:kind==='zone'?zones.visible:opts.ids&&sur.visible)||Math.abs(z)>1||x<0||x>width||y<0||y>height;
 if(!el.hidden){if(kind==='roof'&&used.some(([u,w])=>Math.abs(u-x)<40&&Math.abs(w-y)<22)){el.hidden=true;continue}used.push([x,y]);el.style.left=x+'px';el.style.top=y+'px'}
 }
 if(mode===4){let {origin:[u,v],ppm}=roof.sources[sheets[key]-1],s=height*cam.zoom/(cam.top-cam.bottom)/ppm,[x,y]=pos(new T.Vector3);
 Object.assign(stageImg.style,{width:1600*s+'px',left:x-u*s+'px',top:y-v*s+'px'})}
}
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;let ar=width/height;
 render.setSize(width,height,false);
 if(cam.isOrthographicCamera){let h=Math.max(span,spanX/ar)/2;Object.assign(cam,{top:h,bottom:-h,left:-h*ar,right:h*ar})}else cam.aspect=ar;
 cam.updateProjectionMatrix();draw()
}
const peaks={north:'Север · +109 / +27 мм',south:'Юг · +22 мм',west:'Запад · −271 мм, локально +17 мм',east:'Восток · +979 мм, локально +14 мм'};
function update(){
 let diag=opts.color,focus=key==='k';
 levels.forEach(l=>l.visible=mode!==1);sur.visible=mode!==2;ground.visible=mode!==1&&mode!==4;
 brick.forEach(m=>m.visible=diag||focus);
 edges.visible=sur.visible&&(opts.lines||opts.wire);bc.visible=sur.visible&&(diag||opts.lines);
 detail.visible=focus&&sur.visible&&mode!==1;zones.visible=opts.holes;
 for(let o of sur.children){
 let m=o.material;m.color.set(diag?o.userData.color:'#839299');m.wireframe=opts.wire;m.transparent=mode===3;m.opacity=m.transparent?.32:1;m.depthWrite=!m.transparent;m.needsUpdate=true;o.castShadow=!m.transparent;o.receiveShadow=false;
 }
 render.shadowMap.enabled=mode!==4&&!focus;
 for(let id in opts)active($(id),opts[id]);
 $('mode').selectedIndex=mode;$('blend').hidden=mode!==4;stageImg.hidden=mode!==4;
 $('stamp').textContent=(before?'05A-R3':'05B')+'   /   '+cams[key]+(mode===4?'   ·   HABS 0'+sheets[key]:focus?'   ·   проекция К1 на BC':key==='join'||key==='jj'?'   ·   BC 1,5827 м   /   ΔX 927,1 мм':'   ·   визуальная приёмка');
 $('info').textContent=mode===4?'Вершина по горизонтали, модель минус лист. '+peaks[key]+'. Локально — от середины стены.':focus?'Красный отрезок 393 мм — перекрытие в плане. До кровли по вертикали не менее 4,47 м. Выход трубы не установлен.':opts.holes?'Пунктиром показаны контуры контрольных зон на отметке второго этажа.':'Оси 13,3604 и 14,2875 м. Уклоны J1 и J2 составляют 72,91° и 71,48°. Сопряжение реконструировано предположительно.';
 if(close[key]&&!opts.holes)$('info').textContent=({
 post:'ARCH-001 · Пристенное завершение аркады. Форма примыкания предположительна.',
 entry:'ARCH-002 · Покрытие за зубчатым парапетом. Наружная лестница открыта.',
 gallery:'Два пологих ската с общим ребром. Уклон восстановлен предположительно.',
 wb:'Западный эркер · W1–W5. Реконструкция по листам 1–3.',
 sb:'Южный эркер · S1–S5. Реконструкция по листам 1, 2 и 4.'
 })[key]||'ARCH-003 · Профили востока и запада сняты с листов. Продолжение на однотипные скаты предположительно.';
 $('key').innerHTML=(diag?['R01','R02','R05','R06','J1','J2','BC','К1','Карнизы'].map((k,i)=>'<i style="background:'+([...palette.slice(0,2),...palette.slice(4,6),palette[14],palette[15],'#ffd600','#e32c58','#0ba48b'][i])+'"></i>'+k+'　').join(''):'')+(opts.lines?'<br>Коньки — тёмные, ендовы — пунктир, изломы — красные.':'');
 draw()
}
function preset(k,reset=true){
 if(reset&&mode===4&&!sheets[k])mode=0;
 if(reset&&['join','jj','k','eg','wg'].includes(k)){mode=k==='k'?3:1;Object.assign(opts,{color:true,lines:true,holes:false,ids:k==='jj',wire:false})}
 key=k;let ortho=!!sheets[k]||k==='top'||k==='join',target=new T.Vector3(11.45,mode===1?9:6,8.65);
 span=18;spanX=sheets[k]&&['north','south'].includes(k)?24:28;
 if(k==='top'){span=23;spanX=28}
 if(k==='join'||k==='jj'){target=mid([b,c]);span=k==='join'?8:11;spanX=12}
 if(k==='k'){target.set(13.45,10.75,5.3);span=7.6;spanX=6}
 if(k==='eg'||k==='wg'){target.set(k==='eg'?13.36:14.2875,10,k==='eg'?-1.39:18.68);span=11;spanX=13}
 if(!ortho&&cams[k].length===2){span=34;spanX=35}
 if(close[k]){
  if(reset){mode=0;for(let t in opts)opts[t]=false}
  const [,,pt,h,w]=close[k];target.set(...pt);span=h;spanX=w;
 }
 ctl?.dispose();cam=ortho?new T.OrthographicCamera(-1,1,1,-1,.01,200):new T.PerspectiveCamera(36,1,.05,300);
 if(k==='top')cam.up.set(0,0,-1);
 let dist=ortho?65:Math.max(span,spanX*stage.clientHeight/stage.clientWidth)*1.58;
 cam.position.copy(target).addScaledVector(new T.Vector3(...dirs[k]).normalize(),dist);cam.lookAt(target);
 ctl=new OrbitControls(cam,canvas);ctl.target.copy(target);ctl.enableRotate=!sheets[k]&&k!=='top';ctl.minDistance=.5;ctl.maxDistance=200;ctl.minZoom=.35;ctl.maxZoom=16;ctl.update();
 ctl.addEventListener('change',draw);
 for(let id in buttons)active(buttons[id],id===key);
 if(mode===4)stageImg.src='../singer-03r/'+sheets[k]+'.png';
 resize();update()
}
function button(parent,id,name,fn){let e=document.createElement('button');e.textContent=name;e.id=id;e.onclick=fn;$(parent).append(e);return e}
for(let k in cams)buttons[k]=button('cams',k,cams[k],()=>preset(k));
for(let [k,s] of Object.entries({color:'Цвет',lines:'Рёбра',wire:'Каркас',ids:'Метки',holes:'Примыкания'}))button('toggles',k,s,()=>{opts[k]=!opts[k];update()});
$('mode').onchange=()=>{mode=$('mode').selectedIndex;if(mode===4){for(let k in opts)opts[k]=false;preset(sheets[key]?key:'east',false)}else preset(key==='k'?'sw':key,false)};
$('alpha').oninput=e=>stageImg.style.opacity=e.target.value/100;
$('home').onclick=()=>preset(key,false);$('full').onclick=()=>{stage.classList.toggle('big');preset(key,false)};
for(let [id,f] of [['plus',1.22],['minus',1/1.22]])$(id).onclick=()=>{if(cam.isOrthographicCamera){cam.zoom=T.MathUtils.clamp(cam.zoom*f,.35,16);cam.updateProjectionMatrix()}else cam.position.sub(ctl.target).divideScalar(f).add(ctl.target);ctl.update();draw()};
stageImg.onerror=()=>{$('info').textContent='Лист HABS недоступен.'};
new ResizeObserver(resize).observe(stage);preset('sw');$('wait').hidden=true;
document.documentElement.dataset.ready='true';
}
start().catch(e=>{console.error(e);$('wait').textContent='Не удалось загрузить модель. Проверьте WebGL и доступ к сети.'});
