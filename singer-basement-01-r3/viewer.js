import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const encoded=await fetch('./data.b64').then(r=>{if(!r.ok)throw Error(r.status);return r.text()});
const data=await new Response(new Blob([Uint8Array.from(atob(encoded.trim()),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
const scene=new T.Scene();scene.background=new T.Color(0xf3f2ea);
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true});
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
renderer.localClippingEnabled=true;
const camera=new T.PerspectiveCamera(60,1,.025,80);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.minDistance=.12;orbit.maxDistance=40;orbit.enableDamping=false;
scene.add(new T.HemisphereLight(0xfff7e6,0xc0c8ba,2.2));
const light=new T.DirectionalLight(0xffffff,2);light.position.set(6,12,8);scene.add(light);
const model=new T.Group();scene.add(model);
const neutral=new T.MeshStandardMaterial({color:0xb6b0a1,roughness:.9,side:T.DoubleSide});
const floor=new T.MeshStandardMaterial({color:0xc2b599,roughness:.9,side:T.DoubleSide});
const stone=new T.MeshStandardMaterial({color:0x8c8274,roughness:.9,side:T.DoubleSide});
const wall=new T.MeshStandardMaterial({color:0xe6d9bb,roughness:.9});
const tread=new T.MeshStandardMaterial({color:0x776b59,roughness:.92});
const wood=new T.MeshStandardMaterial({color:0x644631,roughness:.85});
const trim=new T.MeshStandardMaterial({color:0x8b684b,roughness:.85});
const materials={deck:floor,ground:neutral,foundation:stone,basementFloor:floor};
let v=data.variants[1],view='3d',opened=false,mode='outside',walls=[],doorPivot,ceilingMesh,boxView,detail=true;
const ns='http://www.w3.org/2000/svg';
const fmt=(x,n=3)=>x.toFixed(n).replace('.',',');
function p(u,t,y){const [x,z]=v.origin,[dx,dz]=v.direction;return new T.Vector3(x+dx*u-dz*t,y,z+dz*u+dx*t)}
function localBox(u0,u1,t0,t1,y0,y1,mat,parent=model){
 const a=p(u0,t0,y0),b=p(u1,t1,y1);
 return addBox({lo:a.toArray().map((x,i)=>Math.min(x,b.getComponent(i))),hi:a.toArray().map((x,i)=>Math.max(x,b.getComponent(i)))},mat,parent);
}
function addBox(b,mat,parent=model){const a=new T.Vector3(...b.lo),c=new T.Vector3(...b.hi);const d=c.clone().sub(a);if(Math.min(d.x,d.y,d.z)<1e-6)return null;const m=new T.Mesh(new T.BoxGeometry(d.x,d.y,d.z),mat);m.position.copy(a.add(c).multiplyScalar(.5));parent.add(m);return m}
function render(){if(view==='3d')renderer.render(scene,camera)}
orbit.addEventListener('change',render);
function resize(){const e=$('viewport');renderer.setSize(e.clientWidth,e.clientHeight,false);camera.aspect=e.clientWidth/e.clientHeight;camera.updateProjectionMatrix();render()}
new ResizeObserver(resize).observe($('viewport'));
function clear(){for(const o of [...model.children]){model.remove(o);o.traverse(m=>m.geometry?.dispose())}}
function build(){
 clear();walls=[];
 for(const [key,pts] of Object.entries(v.meshes)){if(!pts.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();model.add(new T.Mesh(g,materials[key]));}
 for(const b of v.walls)walls.push({mesh:addBox(b,wall),b});
 for(const b of v.steps)addBox(b,tread);
 // A single, full-height door within the wall thickness. Hinged at the negative-t jamb.
 const w=v.door,h=v.height,dep=v.thickness;
 for(const t of [-w/2-.025,w/2+.025])localBox(-dep-.025,.025,t-.027,t+.027,0,h,trim);
 localBox(-dep-.025,.025,-w/2-.025,w/2+.025,h,h+.05,trim);
 doorPivot=new T.Group();doorPivot.position.copy(p(-.035,-w/2+.022,.012));doorPivot.rotation.y=Math.atan2(-v.direction[1],v.direction[0]);model.add(doorPivot);
 const leafWidth=w-.044;
 const slab=new T.Mesh(new T.BoxGeometry(.045,h-.052,leafWidth),wood);slab.position.set(0,(h-.052)/2,leafWidth/2);doorPivot.add(slab);
 for(const y of [.15,.98,1.9]){const m=new T.Mesh(new T.BoxGeometry(.055,.085,leafWidth-.08),trim);m.position.set(0,y,leafWidth/2);doorPivot.add(m)}
 const handle=new T.Mesh(new T.SphereGeometry(.027,10,8),new T.MeshStandardMaterial({color:0xb69b59,metalness:.5,roughness:.5}));handle.position.set(-.06,.98,leafWidth-.09);doorPivot.add(handle);
 // Wall-mounted rail follows the actual rise/going line.
 const a=p(v.landing,.45,.72),b=p(v.end,.45,data.floor+v.rise+.72);
 const rail=new T.Mesh(new T.CylinderGeometry(.026,.026,a.distanceTo(b),10),wood);
 rail.position.copy(a.clone().add(b).multiplyScalar(.5));rail.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());model.add(rail);
 for(let i=0;i<=Math.ceil(v.run/.55);i++){const f=i/Math.ceil(v.run/.55),u=v.landing+f*v.run,y=.72+(data.floor+v.rise)*f;localBox(u-.018,u+.018,.45,.508,y-.035,y+.018,trim)}
 ceilingMesh=localBox(-dep,v.end+.1,-v.width/2-.1,v.width/2+.1+(v.id==='A'?.1032:0),v.ceilingY,v.id==='A'?3.57:4.2672,v.id==='A'?wall:floor);
 applyDoor();setCamera(mode);
}
function applyDoor(){doorPivot.rotation.y=Math.atan2(-v.direction[1],v.direction[0])+(opened?Math.PI/2:0);$('door').textContent=opened?'Закрыть дверь':'Открыть дверь';render();if(view!=='3d')draw()}
function setCamera(m){
 mode=m; ceilingMesh.visible=m!=='overview'; renderer.clippingPlanes=[];walls.forEach(w=>{if(w.mesh)w.mesh.visible=true});
 if(m==='overview'){camera.position.copy(p(v.end*.47,-5.4,5.25));orbit.target.copy(p(v.end*.5,0,-.55));
  // Hide only the nearest side wall, retaining all other walls and the doorway.
  for(const w of walls){const c=new T.Vector3(...w.b.lo).add(new T.Vector3(...w.b.hi)).multiplyScalar(.5);const t=(c.x-v.origin[0])*(-v.direction[1])+(c.z-v.origin[1])*v.direction[0];if(t<-.5&&w.b.hi[1]>2.5&&w.mesh)w.mesh.visible=false}
 }else if(m==='outside'){
  const approach=v.id==='A'?p(-.52,-.72,1.65):p(-1.75,0,1.65);
  camera.position.copy(approach);orbit.target.copy(p(.03,0,1.2));
 }else if(m==='inside'){camera.position.copy(p(.82,0,1.62));orbit.target.copy(p(-.6,0,1.35))}
 else{opened=true;applyDoor();camera.position.copy(p(-.13,0,1.65));orbit.target.copy(p(v.end,0,-1.7))}
 orbit.update();render();
}
function el(tag,attrs={},str){const q=document.createElementNS(ns,tag);for(const [k,val] of Object.entries(attrs))q.setAttribute(k,val);if(str!==undefined)q.textContent=str;return q}
const svg=$('svg');
function ln(a,b,col='#52645b',width=.035,dash){svg.append(el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:col,'stroke-width':width,...(dash?{'stroke-dasharray':dash}:{})}))}
function rect(a,b,fill,stroke='#5f5140',dash){svg.append(el('rect',{x:a[0],y:a[1],width:b[0]-a[0],height:b[1]-a[1],fill,stroke,'stroke-width':.025,...(dash?{'stroke-dasharray':dash}:{})}))}
function label(x,z,s,size=.24,fill='#33443d'){svg.append(el('text',{x,y:z,'font-size':size,fill,'text-anchor':'middle','paint-order':'stroke',stroke:'#fffef8','stroke-width':.035},s))}
const proj=(u,t)=>{const a=p(u,t,0);return[a.x,a.z]};
function planRect(b,fill,stroke){rect([b.lo[0],b.lo[2]],[b.hi[0],b.hi[2]],fill,stroke)}
function resetBox(){if(view==='section')boxView=[-1.6,-4.25,v.end+3.45,7.65];else if(detail){const{lo,hi}=v.contextBounds;boxView=[lo[0]-.35,lo[2]-.35,hi[0]-lo[0]+.7,hi[2]-lo[2]+.7]}else boxView=[-.8,-1.4,25.7,21.5]}
function draw(){
 if(view==='3d')return;svg.replaceChildren();svg.setAttribute('viewBox',boxView.join(' '));
 if(view==='section'){
  svg.append(el('path',{d:v.section,fill:'none',stroke:'#8c8a83','stroke-width':.025}));
  const L=v.end;rect([-v.thickness,v.id==='A'?-3.57:-4.2672],[L+.1,-v.ceilingY],v.id==='A'?'#d2ad79':'#b3b0a7','#777b74');rect([-v.thickness,-v.ceilingY],[0,-v.height],'#d2ad79','#99703e');
  rect([L,-v.ceilingY],[L+.1,0],'#d2ad79','#99703e');
  for(let i=0;i<v.steps.length;i++){const a=v.landing+i*v.going;rect([a,v.rise*(i+1)],[a+v.going,-data.floor],'#829b9b','#526e72')}
  ln([0,0],[v.landing,0],'#536b65',.055);ln([v.landing,-.02],[L,-.02],'#537e85',.035,'.10 .08');
  for(const y of [0,.3048,2.95]){ln([-1.45,y],[L+1.6,y],'#8b978c',.018,'.11 .09');label(-1.05,y-.08,fmt(-y)+' м',.16)}
  label(v.landing/2,.27,'площадка '+fmt(v.landing,3),.15);label((L+v.landing)/2,1.05,fmt(v.run)+' м · '+fmt(v.angle,1)+'°',.18);
  label(.08,-2.25,'2,120 м',.16);label(L+.57,2.73,'выход',.16);label(L+.35,1.15,'просвет ≥ '+fmt(v.headroom)+' м',.16);
  if(!opened)ln([-.035,0],[-.035,-v.height],'#644631',.055);
 }else{
  const ground=view==='ground';svg.append(el('path',{d:data.plan[ground?'1':'0'],stroke:'#92938b','stroke-width':detail?.032:.055,fill:'none'}));
  const o=data.oldOpening;rect([o[0],o[1]],[o[2],o[3]],'none','#ad6056','.10 .08');
  if(ground){
   for(const c of [v.doorCut,v.secondaryCut].filter(Boolean))planRect(c,'#fffef8','#bc843f');
   for(const b of v.walls.filter(b=>b.lo[1]===0))planRect(b,'#d7ad77','#9e703a');
   const a=proj(0,-v.width/2),b=proj(v.landing,v.width/2);rect(a.map((x,i)=>Math.min(x,b[i])),a.map((x,i)=>Math.max(x,b[i])),'#d9e3db','#759187');
  }else {for(const b of v.walls.filter(b=>b.lo[1]<0))planRect(b,'#d7ad77','#9e703a');const a=proj(v.end,-v.width/2),b=proj(v.end+v.bottomLanding,v.width/2);rect(a.map((x,i)=>Math.min(x,b[i])),a.map((x,i)=>Math.max(x,b[i])),'#d9e3db','#759187');const c=proj(v.end+v.bottomLanding/2,0);label(...c,'1,016',.16);}
  for(const b of v.steps)planRect(b,'#b3c6c6','#537e85');
  const a=proj(v.landing,0),b=proj(v.end,0);ln(a,b,'#275e73',.05);ln(b,proj(v.end-.24,-.14),'#275e73',.05);ln(b,proj(v.end-.24,.14),'#275e73',.05);
  if(ground){const a=proj(-.035,-v.door/2),b=proj(-.035,v.door/2),c=proj(v.door-.035,-v.door/2);ln(a,opened?c:b,'#644631',.055);const sweep=el('path',{d:'M'+b.join(' ')+' A'+v.door+' '+v.door+' 0 0 0 '+c.join(' '),fill:'none',stroke:'#ac8859','stroke-width':.022,'stroke-dasharray':'.06 .04'});svg.append(sweep);
   const p1=proj(v.landing*.5,0);label(...p1,'1,016',.16);const p2=proj(v.landing+v.run/2,-.81);label(...p2,fmt(v.run)+' × 1,016 м',.21);
  }
  const translations={'GUEST ROOM':'Гостевая','LIBRARY':'Библиотека','KITCHEN':'Кухня','BREAKFAST ROOM':'Завтрак','PANTRY':'Буфетная','DINING ROOM':'Столовая','LIVING ROOM':'Гостиная','VAULT':'VAULT'};
  for(const r of ground?data.rooms.filter(r=>r.level===0):data.basement){const at=ground?r.at:r.spawn;label(...at,ground?(translations[r.name]||r.name):r.name,detail?.23:.39)}
  const [x,z,w,h]=boxView;ln([x+.35,z+h-.3],[x+1.35,z+h-.3],'#33443d',.045);label(x+.85,z+h-.39,'1 м',.17);
 }
}
function selectView(next){view=next;$('canvas').hidden=next!=='3d';svg.toggleAttribute('hidden',next==='3d');$('controls3').hidden=next!=='3d';$('controls2').hidden=next==='3d';document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));resetBox();resize();draw()}
function info(){$('title').textContent=v.id+' · '+v.title;$('entry').textContent=v.entry;$('notes').textContent=v.notes;$('dims').innerHTML=[['Площадка',fmt(v.landing)+' м'],['Марш',fmt(v.run)+' × 1,016 м'],['Подъёмы',v.risers+' × '+fmt(v.rise*1000,1)+' мм'],['Проступь',fmt(v.going*1000,1)+' мм'],['Уклон',fmt(v.angle,1)+'°'],['Дверь',fmt(v.door)+' × 2,120 м'],['Просвет по оси',fmt(v.headroom)+' м'],['Площадь клетки',fmt(v.area,2)+' м²'],['Проём плиты',fmt(v.openingArea,2)+' м²']].map(([k,val])=>'<dt>'+k+'</dt><dd>'+val+'</dd>').join('');$('status').textContent=v.id==='B'?'Рекомендация: хозяйственный маршрут. Согласовать изменение проёма и отвод площади комнаты.':v.id==='A'?'Условно допустимо: крутой подъём и минимальный обход. Согласовать перенос соседней двери.':'Пригодно геометрически; вмешательство в отделанный интерьер гостевой.'}
document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{v=data.variants.find(x=>x.id===b.dataset.id);document.querySelectorAll('[data-id]').forEach(q=>q.classList.toggle('active',q===b));build();info();resetBox();draw()});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>selectView(b.dataset.view));
for(const m of ['outside','inside','down','overview'])$(m).onclick=()=>setCamera(m);
$('door').onclick=()=>{opened=!opened;applyDoor()};
$('detail').onclick=()=>{detail=!detail;resetBox();draw()};$('reset').onclick=()=>{resetBox();draw()};
function zoom(f){const [x,y,w,h]=boxView;boxView=[x+w*(1-f)/2,y+h*(1-f)/2,w*f,h*f];draw()}
$('plus').onclick=()=>zoom(.75);$('minus').onclick=()=>zoom(1.333);
svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.12:.89)},{passive:false});
let drag;svg.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];svg.setPointerCapture(e.pointerId)});svg.addEventListener('pointermove',e=>{if(!drag)return;const s=Math.max(boxView[2]/svg.clientWidth,boxView[3]/svg.clientHeight);boxView[0]-=(e.clientX-drag[0])*s;boxView[1]-=(e.clientY-drag[1])*s;drag=[e.clientX,e.clientY];draw()});svg.addEventListener('pointerup',()=>drag=null);svg.addEventListener('pointercancel',()=>drag=null);
build();info();resize();$('loading').hidden=true;document.documentElement.dataset.ready='true';
window.__r3={data,get variant(){return v.id},get view(){return view},get open(){return opened},get camera(){return camera.position.toArray()},get visible(){return renderer.info.render.triangles}};





