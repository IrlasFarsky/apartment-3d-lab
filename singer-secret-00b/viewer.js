import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const colors={gray:'#929a96',red:'#b84541',green:'#458b5a',blue:'#276bc0',orange:'#d47d29',wood:'#6f4a32'};
const ranges=[[-4.31,-.001],[0,4.2672],[4.2672,8.5344],[8.5344,13.3]],cuts=[-1.6,1.3,5.5672,9.7];
const levels=['Подвал','Первый этаж','Второй этаж','Мансарда'],bounds=[-1.6,-2.5,26.8,23];
const ns='http://www.w3.org/2000/svg';
const scene=new T.Scene();scene.background=new T.Color(0xf8f7f1);
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.localClippingEnabled=true;
const camera=new T.PerspectiveCamera(54,1,.025,160),controls=new OrbitControls(camera,renderer.domElement);controls.minDistance=.12;controls.maxDistance=100;controls.enableDamping=false;
scene.add(new T.HemisphereLight(0xfffaf0,0xaaa99f,1.8));const sun=new T.DirectionalLight(0xffffff,1.7);sun.position.set(12,30,18);scene.add(sun);
const groups=Array.from({length:4},()=>new T.Group()),proj=Array.from({length:4},()=>new T.Group()),routeGroup=new T.Group(),reserve=new T.Group();
scene.add(...groups,...proj,routeGroup,reserve);
const state={view:'3d',preset:'overview',level:[true,true,true,true],slice:3.5,axis:'z',box:[...bounds],concept:true,routes:true,open:{shelf:false,vault:false,north:false,south:false}};
let meta,rows=[],projectRows=[],baseDeck,cutDeck,doors={},solid=[],routeMeshes=[];
const protectedKind=r=>['wall','stack','stair','outside','post','foundation','basement-wall','basement-beam','roof'].includes(r.kind)||r.kind.startsWith('shafts-')||r.kind==='step-step'||r.kind==='gable-wall';
const category=r=>protectedKind(r)?'red':'gray';
function geom(pts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();return g}
function mat(color){return new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.88})}
const wallMat=mat(0xe4d6bb),stepMat=mat(0x91806a),woodMat=mat(0x694831),woodEdge=mat(0x896548),bookMats=[0x675447,0x656e55,0x925c45,0x445d68,0x9a8358].map(mat);
const doorSpecs={
 shelf:{name:'Книжный шкаф',level:1,pos:[15.055,0,2.61],sign:1,width:.955,height:2.28,depth:.24},
 vault:{name:'Панель VAULT',level:1,pos:[13.075,0,11.55],sign:1,width:.75,height:2.82,depth:.05,rotation:-Math.PI/2},
 north:{name:'Кабинет',level:0,pos:[12.62,-2.95,8.3312],sign:1,width:1.074,height:2.095,depth:.045},
 south:{name:'Хранилище',level:0,pos:[16.532,-2.95,10.5664],sign:-1,width:.972,height:2.095,depth:.045}
};
function box(parent,x,y,z,u,v,w,material){
 const m=new T.Mesh(new T.BoxGeometry(u-x,v-y,w-z),material);m.position.set((x+u)/2,(y+v)/2,(z+w)/2);parent.add(m);return m
}
function proposalBox(b,material){const m=box(proj[b.level],...b.lo,...b.hi,material);m.userData.kind=b.kind;solid.push(m)}
function bookcase(parent,x0,width,depth=.24,height=2.28){
 // Opaque full back, carcass, shelves and simple book spines. All are real volumes.
 const z0=-depth,z1=0,t=.034;
 box(parent,x0,0,-.035,x0+width,height,0,woodMat);
 for(const x of [x0,x0+width-t])box(parent,x,0,z0,x+t,height,-.035,woodEdge);
 for(const y of [.04,.48,.92,1.36,1.80,height-.045])box(parent,x0+t,y,z0,x0+width-t,y+.035,-.035,woodEdge);
 for(let row=0;row<5;row++){const y=[.075,.515,.955,1.395,1.835][row];let x=x0+.055,j=0;
  while(x<x0+width-.1){const w=Math.min(.043+(j%4)*.009,x0+width-.055-x),h=.22+(j%5)*.021;if(w<.025)break;
   box(parent,x,y,z0+.035,x+w,y+h,-.055,bookMats[(j+row*2)%bookMats.length]);x+=w+.009;j++}
 }
}
function createDoors(){
 const fixed=proj[1];
 for(let i=0;i<3;i++){const w=(15.055-11.68)/3;const g=new T.Group();g.position.set(11.68+i*w,0,2.85);fixed.add(g);bookcase(g,0,w)}
 // Filler at right edge and matching upper timber fascia.
 
 box(fixed,11.68,2.28,2.61,16.0528,2.40,2.85,woodEdge);
 for(const [id,d] of Object.entries(doorSpecs)){
  const g=new T.Group();g.position.set(...d.pos);proj[d.level].add(g);doors[id]=g;
  if(id==='vault'){
   for(const [a,b] of [[11.49,11.55],[12.30,12.36]])box(proj[1],12.9974,0,a,13.025,2.89,b,woodEdge);
   box(proj[1],12.9974,2.82,11.49,13.025,2.89,12.36,woodEdge);
  }
  if(id==='north'||id==='south'){
   const [lo,hi,z]=id==='north'?[12.5984,13.716,8.3312]:[16.51,17.526,10.5664],d0=id==='north'?z:z-.045,d1=id==='north'?z+.045:z;
   // Matching, flat full-height panel wings in the existing common corridor.
   // Leaf sits at the corridor face of the original opening.
   for(const [a,b] of [[lo-.55,d.pos[0]],[d.pos[0]+d.width,hi+.55]])box(proj[0],a,-2.95,d0,b,-.3048,d1,woodMat);
   box(proj[0],d.pos[0],-.855,d0,d.pos[0]+d.width,-.3048,d1,woodMat);
  }
  if(id==='shelf'){const carcass=new T.Group();carcass.position.z=d.depth;g.add(carcass);bookcase(carcass,0,d.width,d.depth,d.height)}
  else{
   // In-plane concealed wood panel. VAULT spans the original casing.
   const leaf=new T.Group();if(id==='vault'||id==='north')leaf.position.z=d.depth;g.add(leaf);
   box(leaf,0,0,-d.depth,d.width,d.height,0,woodMat);
   if(id==='vault'){const t=.045;for(const x of [.018,d.width-t-.018])box(leaf,x,.07,-d.depth-.012,x+t,d.height-.07,-d.depth,woodEdge);
   for(const y of [.07,d.height-.115])box(leaf,.018,y,-d.depth-.012,d.width-.018,y+t,-d.depth,woodEdge);}
  }
  g.rotation.y=d.rotation||0;
 }
}
function setup(){
 for(const r of rows){const o=new T.Mesh(geom(r.pts),mat(colors[category(r)]));o.userData={id:r.id,kind:r.kind,level:r.level,category:category(r)};groups[r.level].add(o);if(r.id==='1-deck-101')baseDeck=o}
 cutDeck=new T.Mesh(geom(meta.cutDeck.pts),mat(colors.gray));cutDeck.userData={kind:'deck',level:1,category:'gray'};groups[1].add(cutDeck);
 meta.proposal.walls.forEach(b=>proposalBox(b,wallMat));meta.proposal.steps.forEach(b=>proposalBox(b,stepMat));createDoors();
 // One continuous rail, brackets anchored into new wall.
 const a=new T.Vector3(15.0368,.84,4.00),b=new T.Vector3(11.78,-2.95+meta.proposal.metrics.rise+.84,4.00);
 function rod(x,y,r){const v=new T.Vector3(...x),w=new T.Vector3(...y),m=new T.Mesh(new T.CylinderGeometry(r,r,v.distanceTo(w),10),woodMat);m.position.lerpVectors(v,w,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());proj[0].add(m)}
 rod(a.toArray(),b.toArray(),.028);for(let i=0;i<=6;i++){const p=a.clone().lerp(b,i/6);rod(p.toArray(),[p.x,p.y-.025,4.05],.016)}
 for(const c of meta.reserveCells)for(const r of c.rects){const [x,z,u,v]=r;const g=new T.PlaneGeometry(u-x,v-z);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:colors.green,transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false}));m.position.set((x+u)/2,-2.938,(z+v)/2);reserve.add(m)}
 for(const r of meta.proposal.routes){
  const g=new T.BufferGeometry().setFromPoints(r.points.map(p=>new T.Vector3(...p)));
  const o=new T.Line(g,new T.LineDashedMaterial({color:r.style==='future'?colors.orange:colors.blue,dashSize:r.style==='future'?.22:.35,gapSize:r.style==='new'?.015:.15,depthTest:false,transparent:true,opacity:.9}));
  o.computeLineDistances();o.userData.level=r.level;o.renderOrder=10;routeGroup.add(o);routeMeshes.push(o)
 }
}
function render3(){if(state.view==='3d'||state.view==='cut')renderer.render(scene,camera)}
controls.addEventListener('change',render3);
function resized(){const v=$('viewport');renderer.setSize(v.clientWidth,v.clientHeight,false);camera.aspect=v.clientWidth/v.clientHeight;camera.updateProjectionMatrix();render3()}
new ResizeObserver(resized).observe($('viewport'));
function adjustDoors(){
 for(const [id,d] of Object.entries(doorSpecs)){doors[id].rotation.y=(d.rotation||0)+(state.open[id]?d.sign*Math.PI/2:0);$(id).setAttribute('aria-pressed',String(state.open[id]));$(id).textContent=({shelf:'Шкаф',vault:'VAULT',north:'Кабинет',south:'Хранилище'})[id]+(state.open[id]?' · открыто':' · закрыто')}
}
function apply3D(){
 const local=state.preset!=='overview'&&state.view==='3d',opacity=Number($('opacity').value)/100;
 groups.forEach((g,i)=>{g.visible=state.level[i]||local&&(i===1||i===2);for(const m of g.children){
  const deckOnly=local&&!state.level[i];m.visible=!deckOnly||m.userData.kind==='deck';
  const c=local?({wall:0xe1d5bc,inner:0xe9dfcd,deck:0xc2b59f,stack:0xb78b77,frame:0x805a3b,leaf:0x7d5539,'basement-wall':0xa99c86,foundation:0x9b988e,basement:0xaaa192,'basement-slab':0xaaa192,stair:0x998e7c}[m.userData.kind]||0xb6b0a5):colors[m.userData.category];
  m.material.color.set(c);m.material.opacity=opacity;m.material.transparent=opacity<.999;m.material.depthWrite=opacity>=.999;m.material.needsUpdate=true
 }});
 if(baseDeck)baseDeck.visible=(state.level[1]||local)&&!state.concept;
 if(cutDeck)cutDeck.visible=(state.level[1]||local)&&state.concept;
 proj.forEach((g,i)=>g.visible=state.concept&&(state.level[i]||local&&i===0&&state.preset==='landing'));
 for(const m of solid){m.material.opacity=local?1:Math.max(.18,opacity);m.material.transparent=!local&&opacity<.999;m.material.depthWrite=local||opacity>=.999;m.material.color.set(local?(m.userData.kind==='blue'?0x91806a:0xe4d6bb):colors[m.userData.kind]);}
 // Reserve tint and diagnostic lines are hidden for human-height presets.
 reserve.visible=state.concept&&state.level[0]&&!local;
 routeGroup.visible=state.concept&&state.routes;routeMeshes.forEach(o=>o.visible=state.level[o.userData.level]);
 const plane=state.view==='cut'?new T.Plane(state.axis==='x'?new T.Vector3(-1,0,0):new T.Vector3(0,0,-1),state.slice):null;renderer.clippingPlanes=plane?[plane]:[];
 adjustDoors();render3();
}
function el(tag,attrs={},str){const q=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))q.setAttribute(k,v);if(str!==undefined)q.textContent=str;return q}
const svg=$('drawing'),f=v=>Number(v.toFixed(5));
function line(g,a,b,c,w=.055,dash){const e=el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:c,'stroke-width':w,'stroke-linecap':'round'});if(dash)e.setAttribute('stroke-dasharray',dash);g.append(e)}
function rect(g,a,b,color,opacity=.24){g.append(el('rect',{x:a[0],y:a[1],width:b[0]-a[0],height:b[1]-a[1],fill:color,'fill-opacity':opacity,stroke:color,'stroke-width':.04}))}
function label(g,x,y,text,c='#334740',size=.4){g.append(el('text',{x,y,fill:c,'font-size':size,'font-weight':600,'text-anchor':'middle','paint-order':'stroke',stroke:'#f8f7f1','stroke-width':.055},text))}
function sectionSegments(r,k,val){
 const q=r.pts,out=[];for(let i=0;i<q.length;i+=9){const t=[q.slice(i,i+3),q.slice(i+3,i+6),q.slice(i+6,i+9)],d=t.map(p=>p[k]-val);
 if(d.every(x=>x>1e-7)||d.every(x=>x< -1e-7)||d.every(x=>Math.abs(x)<1e-7))continue;
 const p=[];for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],u=d[j],v=d[(j+1)%3];if(Math.abs(u)<1e-7)p.push(a);else if(u*v<0)p.push(a.map((x,k)=>x+u/(u-v)*(b[k]-x)))}
 const unique=[];for(const x of p)if(!unique.some(y=>Math.hypot(...x.map((v,k)=>v-y[k]))<1e-6))unique.push(x);if(unique.length===2)out.push(unique)
 }return out
}
function doorFoot(id){const d=doorSpecs[id],a=(d.rotation||0)+(state.open[id]?d.sign*Math.PI/2:0),c=Math.cos(a),s=Math.sin(a);
 const dep=id==='shelf'||id==='vault'||id==='north'?d.depth:-d.depth;return [[0,0],[d.width,0],[d.width,dep],[0,dep]].map(([x,z])=>[d.pos[0]+x*c+z*s,d.pos[2]-x*s+z*c])
}
function draw2D(){
 if(['3d','cut'].includes(state.view))return;
 svg.replaceChildren();svg.setAttribute('viewBox',state.box.join(' '));
 const plan=state.view.startsWith('plan'),level=plan?Number(state.view.slice(-1)):-1,k=plan?1:state.axis==='x'?0:2,value=plan?Number($('height').value):state.slice;
 const project=p=>plan?[p[0],p[2]]:k===0?[p[2],-p[1]]:[p[0],-p[1]],g=el('g');svg.append(g);
 if(plan&&level===0&&state.concept)for(const c of meta.reserveCells)for(const r of c.rects)g.append(el('rect',{x:r[0],y:r[1],width:r[2]-r[0],height:r[3]-r[1],fill:colors.green,'fill-opacity':.22}));
 const paths={gray:[],red:[]};
 const display=state.concept?projectRows:rows;
 for(const r of display){if(plan?r.level!==level:!state.level[r.level])continue;for(const [a,b] of sectionSegments(r,k,value)){const u=project(a),w=project(b);paths[category(r)].push('M'+f(u[0])+' '+f(u[1])+'L'+f(w[0])+' '+f(w[1]))}}
 for(const cat of ['gray','red'])g.append(el('path',{d:paths[cat].join(''),stroke:colors[cat],'stroke-width':cat==='red'?.065:.045,fill:'none'}));
 // Original UI-01 stair plan based on actual treads and correct R4 opening.
 if(plan&&level===1){const a=[6.8326,11.8364],b=[7.8486,14.62];rect(g,a,b,'#657970',.12)}
 if(state.concept){
  const boxes=[...meta.proposal.walls,...meta.proposal.steps];
  for(const b of boxes){
   const col=colors[b.kind];
   if(plan){if(b.kind==='blue'&&[0,1].includes(level)||b.kind!=='blue'&&b.level===level&&value>=b.lo[1]&&value<=b.hi[1])rect(g,[b.lo[0],b.lo[2]],[b.hi[0],b.hi[2]],col,.36)}
   else if(value>=b.lo[k]&&value<=b.hi[k]&&state.level[b.level]){const u=k===0?2:0;rect(g,[b.lo[u],-b.hi[1]],[b.hi[u],-b.lo[1]],col,.65)}
  }
  if(plan&&level===0&&state.routes)label(g,11.4,-1.9,'Тоннель · направление',colors.orange,.28);
  if(plan&&level===1){rect(g,[11.68,2.61],[15.055,2.85],colors.wood,.8);rect(g,[11.78,2.95],[15.0368,4.05],colors.orange,.08);label(g,13.4,4.46,'Марш 3,257 × 1,100 м',colors.blue,.28);label(g,15.54,2.46,'Шкаф',colors.wood,.26)}
  if(plan)for(const [id,d] of Object.entries(doorSpecs)){if(d.level!==level)continue;const poly=doorFoot(id);g.append(el('polygon',{points:poly.map(p=>p.join(',')).join(' '),fill:colors.wood,stroke:colors.wood,'stroke-width':.045}))}
  if(state.routes)for(const r of meta.proposal.routes){for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];if(plan){if(r.level!==level&&!(r.name==='Потайной марш'&&level===1))continue}else if(Math.min(a[k],b[k])>value+.56||Math.max(a[k],b[k])<value-.56)continue;line(g,project(a),project(b),r.style==='future'?colors.orange:colors.blue,.09,r.style==='new'?null:'.18 .12')}}
 }
 const ru={'GUEST ROOM':'Гостевая','LIBRARY':'Библиотека','LIVING ROOM':'Гостиная','KITCHEN':'Кухня','BREAKFAST ROOM':'Завтрак','PANTRY':'Буфетная','DINING ROOM':'Столовая','VAULT':'VAULT','BEDROOM':'Спальня','BATH':'Ванная','SITTING ROOM':'Гостиная'};
 if(plan){
  if(level===0)for(const r of meta.basement.rooms)label(g,...r.spawn,state.concept&&r.id==='reserveNorth'?'Тайный кабинет':state.concept&&r.id==='reserveSouth'?'Хранилище':r.name,r.id.startsWith('reserve')?colors.green:'#334740',.35);
  else if(level<3)for(const r of meta.rooms.filter(r=>r.level===level-1))label(g,...r.at,ru[r.name]||r.name);
  else label(g,11.4,8.6,'Мансарда');
 }else for(const y of [-4.308,-2.95,-.3048,0,4.2672,8.5344,13.2588]){const lo=state.box[0],w=state.box[2];line(g,[lo,-y],[lo+w,-y],'#84948a',.023,'.14 .10');label(g,lo+1,-y-.08,y.toFixed(3),'#52665a',.26)}
 const x=state.box[0]+.7,y=state.box[1]+state.box[3]-.45;line(g,[x,y],[x+2,y],'#24352e',.07);label(g,x+1,y-.14,'2 м','#24352e',.26);
 $('scaleNote').textContent=plan?levels[level]+' · сечение '+value.toFixed(2)+' м':'Разрез '+state.axis.toUpperCase()+' = '+value.toFixed(2)+' м';
}
function fit2(){const plan=state.view.startsWith('plan');state.box=plan?[...bounds]:state.axis==='x'?[-2.2,-14.5,23,20]:[-1.4,-14.5,26,20]}
function update(){
 const is3=['3d','cut'].includes(state.view),plan=state.view.startsWith('plan');$('canvas').hidden=!is3;svg.toggleAttribute('hidden',is3);$('opacityWrap').hidden=!is3;$('floors').hidden=plan;$('sliceWrap').hidden=!(state.view==='cut'||state.view.startsWith('section'));$('heightWrap').hidden=!plan;
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===state.view));document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('active',b.dataset.preset===state.preset&&state.view==='3d'));
 $('axis').value=state.axis;$('slice').value=state.slice;$('sliceValue').textContent=state.slice.toFixed(2)+' м';$('opValue').textContent=$('opacity').value+'%';document.querySelectorAll('[data-level]').forEach(b=>b.checked=state.level[+b.dataset.level]);$('routes').checked=state.routes;$('concept').checked=state.concept;adjustDoors();
 if(is3){$('scaleNote').textContent='Метры · вращение и масштабирование';apply3D()}else draw2D()
}
function setView(v){state.view=v;if(v==='cut'||v.startsWith('section')){state.axis=v==='sectionX'?'x':'z';state.slice=state.axis==='x'?15.54:3.5}
 $('slice').min=state.axis==='x'?0:-2;$('slice').max=state.axis==='x'?24:19.5;
 if(v.startsWith('plan')){const l=+v.slice(-1);$('height').min=ranges[l][0]+.05;$('height').max=ranges[l][1]-.05;$('height').value=cuts[l];$('heightValue').textContent=cuts[l].toFixed(2)+' м'}fit2();update();
}
const presets={
 overview:[[35,24,32],[11,1.2,8],[true,true,true,true]],
 library:[[15.64,1.65,.32],[15.54,1.25,2.85],[true,true,false,false]],
 landing:[[15.64,1.65,3.50],[12.15,-1.45,3.50],[true,true,false,false]],
 below:[[11.03,-1.30,3.50],[14.5,-.05,3.50],[true,true,false,false]],
 cabinet:[[13.1572,-1.3,9.85],[13.1572,-1.65,8.0772],[true,true,false,false]],
 store:[[17.02,-1.3,8.90],[17.02,-1.65,10.82],[true,true,false,false]],
 cabinetInterior:[[11.35,-1.3,6.65],[13.10,-1.25,3.55],[true,true,false,false]],
 storeInterior:[[17.10,-1.3,16.75],[15.4,-1.1,13.2],[true,true,false,false]],
 vault:[[15.30,1.65,12.35],[13.025,1.35,11.92],[false,true,false,false]]
};
function preset(id){state.preset=id;state.view='3d';const [pos,target,ls]=presets[id];state.level=[...ls];state.routes=id==='overview';$('opacity').value=id==='overview'?36:100;
 camera.position.set(...pos);controls.target.set(...target);controls.update();update()
}
function zoom(f){if(['3d','cut'].includes(state.view)){camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update();render3()}else{const b=state.box,cx=b[0]+b[2]/2,cy=b[1]+b[3]/2;b[2]*=f;b[3]*=f;b[0]=cx-b[2]/2;b[1]=cy-b[3]/2;draw2D()}}
let drag=null;svg.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,b:[...state.box]};svg.setPointerCapture(e.pointerId)});
svg.addEventListener('pointermove',e=>{if(!drag)return;const s=Math.max(drag.b[2]/svg.clientWidth,drag.b[3]/svg.clientHeight);state.box[0]=drag.b[0]-(e.clientX-drag.x)*s;state.box[1]=drag.b[1]-(e.clientY-drag.y)*s;svg.setAttribute('viewBox',state.box.join(' '))});
svg.addEventListener('pointerup',()=>{drag=null;draw2D()});svg.addEventListener('pointercancel',()=>drag=null);svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.12:.89)},{passive:false});
$('views').onclick=e=>{const b=e.target.closest('[data-view]');if(b)setView(b.dataset.view)};
$('presets').onclick=e=>{const b=e.target.closest('[data-preset]');if(b)preset(b.dataset.preset)};
for(const id of Object.keys(doorSpecs))$(id).onclick=()=>{state.open[id]=!state.open[id];update()};
document.querySelectorAll('[data-level]').forEach(b=>b.onchange=()=>{state.level[+b.dataset.level]=b.checked;update()});
$('concept').onchange=()=>{state.concept=$('concept').checked;update()};$('routes').onchange=()=>{state.routes=$('routes').checked;update()};
$('opacity').oninput=update;$('axis').onchange=()=>{state.axis=$('axis').value;if(state.view.startsWith('section'))state.view=state.axis==='x'?'sectionX':'sectionZ';$('slice').min=state.axis==='x'?0:-2;$('slice').max=state.axis==='x'?24:19.5;fit2();update()};
$('slice').oninput=()=>{state.slice=+$('slice').value;update()};$('height').oninput=()=>{$('heightValue').textContent=(+$('height').value).toFixed(2)+' м';draw2D()};
$('top').onclick=()=>{if(['3d','cut'].includes(state.view)){camera.position.set(11,42,8.001);controls.target.set(11,0,8);controls.update();render3()}else setView('plan1')};$('reset').onclick=()=>{if(['3d','cut'].includes(state.view))preset('overview');else{fit2();update()}};$('zoomIn').onclick=()=>zoom(.82);$('zoomOut').onclick=()=>zoom(1.22);
async function load(){
 try{
  const payload=await Promise.all([fetch('concept.b64').then(r=>r.text()).then(s=>new Response(new Blob([Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json()),...Array.from({length:4},(_,i)=>fetch('../singer-secret-00/level-'+i+'.bin').then(async r=>{if(!r.ok)throw Error('level '+i);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}))]);
  meta=payload[0];rows=payload.slice(1).flat().filter(r=>!meta.patch.remove.includes(r.id)).concat(meta.patch.add);projectRows=rows.map(r=>r.id==='1-deck-101'?meta.cutDeck:r);
  setup();const m=meta.proposal.metrics,fmt=(n,d=3)=>n.toFixed(d).replace('.',',');
  $('facts').innerHTML=[['Марш',fmt(m.run)+' × '+fmt(m.width)+' м'],['14 подъёмов',fmt(m.rise*1000,1)+' мм'],['Проступи',fmt(m.going*1000,1)+' мм'],['Уклон',fmt(m.angle,2)+'°'],['Площадки',fmt(m.landing)+' м'],['Расчётный просвет',fmt(m.headAfter)+' м'],['Проход при открытом шкафе',fmt(m.shelfOpenWidth)+' м'],['Кабинет (исходный резерв)',fmt(m.cabinetOriginal,2)+' м²'],['Свободно после марша',fmt(m.cabinetAfter,2)+' м²'],['Хранилище',fmt(m.store,2)+' м²'],['VAULT', '0,610 × 1,041 м']].map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('');
  const n=meta.proposal.checks.filter(c=>Object.keys(c.hits).length).length;$('checks').innerHTML='<p><b>'+meta.proposal.checks.length+' объёмных проверок</b> · '+n+' пересечений защищённых поверхностей.</p><p>Высота с учётом радиуса 0,30 м: '+fmt(m.headBefore)+' → '+fmt(m.headAfter)+' м, после локального профилирования нижней кромки проектного проёма.</p><p>VAULT · проход игрока 600 мм: <b>FAIL</b>. Несущая функция плиты: <b>UNRESOLVED</b>.</p>';
  preset('overview');resized();$('loading').hidden=true;document.documentElement.dataset.ready='true';window.__concept={state,meta,rows,renderer,doors};
 }catch(e){$('loading').textContent='Ошибка загрузки: '+e.message;console.error(e)}
}
load();
