import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const colors={gray:'#929a96',red:'#b84541',green:'#458b5a',blue:'#276bc0',orange:'#d47d29'};
const levels=['Подвал','Первый этаж','Второй этаж','Мансарда'];
const ranges=[[-6.85,-.001],[0,4.2672],[4.2672,8.5344],[8.5344,13.3]];
const cuts=[-1.6,1.3,5.5672,9.7];
const bounds=[-2.6,-8.7,30,29.3];
const ns='http://www.w3.org/2000/svg';
const scene=new T.Scene();scene.background=new T.Color(0xf8f7f1);
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.localClippingEnabled=true;
const camera=new T.PerspectiveCamera(42,1,.05,160),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.maxDistance=100;controls.minDistance=2;
scene.add(new T.HemisphereLight(0xfffaf0,0xc0c7c1,2.1));const sun=new T.DirectionalLight(0xffffff,2.0);sun.position.set(12,30,18);scene.add(sun);
const groups=Array.from({length:4},()=>new T.Group());scene.add(...groups);
const proposed=new T.Group(),reserve=new T.Group();scene.add(proposed,reserve);
const state={view:'plan1',variant:'A',level:[true,true,true,true],slice:11.65,axis:'x',box:[...bounds],materials:[]};
let meta,rows=[];
function protectedKind(r){return ['wall','stack','stair','outside','post','foundation','basement-wall','basement-beam','roof'].includes(r.kind)||r.kind.startsWith('shafts-')||r.kind==='step-step'||r.kind==='gable-wall';}
function category(r){return protectedKind(r)?'red':'gray';}
function geom(pts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();return g;}
function meshMat(kind,opacity=.65){return new T.MeshStandardMaterial({color:colors[kind],side:T.DoubleSide,roughness:.88,transparent:opacity<.999,opacity,depthWrite:opacity>=.999});}
function lineMat(kind,opacity=1){return new T.LineBasicMaterial({color:colors[kind],opacity,transparent:opacity<1});}
function clear(group){for(const obj of [...group.children]){group.remove(obj);obj.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});}}
function box3(b){const [x,y,z]=b.lo,[u,v,w]=b.hi,g=new T.BoxGeometry(u-x,v-y,w-z),material=meshMat(b.kind,b.kind==='orange'?.33:.12);const o=new T.Mesh(g,material);o.position.set((x+u)/2,(y+v)/2,(z+w)/2);const edge=new T.LineSegments(new T.EdgesGeometry(g),lineMat(b.kind));o.add(edge);o.userData.level=b.level<0?0:b.level;o.userData.name=b.name;proposed.add(o);}
function addRoute(r){const pts=r.points.map(p=>new T.Vector3(...p));const g=new T.BufferGeometry().setFromPoints(pts);const o=new T.Line(g,new T.LineDashedMaterial({color:colors.blue,dashSize:r.style==='shared'?.28:.80,gapSize:r.style==='shared'?.18:.02}));o.computeLineDistances();o.userData.level=r.level<0?0:r.level;proposed.add(o);}
function makeStair(s){const a=new T.Vector3(...s.a),b=new T.Vector3(...s.b),d=b.clone().sub(a);const length=Math.hypot(d.x,d.z),n=s.rises-1,going=length/n;const angle=Math.atan2(d.x,d.z);
 for(let i=0;i<n;i++){const f=(i+.5)/n;const m=new T.Mesh(new T.BoxGeometry(s.width,.035,going),meshMat('blue',.75));m.position.set(a.x+d.x*f,a.y+d.y*(i+1)/s.rises,a.z+d.z*f);m.rotation.y=angle;m.userData.level=s.level;proposed.add(m);}}
function buildVariant(){clear(proposed);const v=meta.variants.find(v=>v.id===state.variant);if(v){v.boxes.forEach(box3);v.routes.forEach(addRoute);v.stairs.forEach(makeStair);}apply3D();}
function grid3(){const g=new T.GridHelper(34,34,0xbec5ba,0xe1e5dc);g.position.set(11,-6.86,5);scene.add(g);}
function setup3D(){for(const r of rows){const o=new T.Mesh(geom(r.pts),meshMat(category(r)));o.userData.id=r.id;o.userData.kind=r.kind;groups[r.level].add(o);state.materials.push(o.material);}
 for(const c of meta.reserveCells)for(const r of c.rects){const [x,z,u,v]=r;const g=new T.PlaneGeometry(u-x,v-z);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,meshMat('green',.72));m.position.set((x+u)/2,-2.939,(z+v)/2);reserve.add(m);}
 grid3();camera.position.set(35,24,32);controls.target.set(11,1.6,8);controls.update();}
function render3(){if(state.view==='3d'||state.view==='cut')renderer.render(scene,camera);}
controls.addEventListener('change',render3);
function apply3D(){groups.forEach((g,i)=>g.visible=state.level[i]);reserve.visible=state.level[0];for(const o of proposed.children)o.visible=state.level[o.userData.level]!==false;
 const cut=state.view==='cut',plane=cut?new T.Plane(state.axis==='x'?new T.Vector3(-1,0,0):new T.Vector3(0,0,-1),state.slice):null;
 renderer.clippingPlanes=plane?[plane]:[];
 const opacity=Number($('opacity').value)/100;
 for(const m of state.materials){m.opacity=opacity;m.transparent=opacity<.999;m.depthWrite=!m.transparent;m.needsUpdate=true;}
 render3();}
function resize(){const v=$('viewport');renderer.setSize(v.clientWidth,v.clientHeight,false);camera.aspect=v.clientWidth/v.clientHeight;camera.updateProjectionMatrix();render3();}
new ResizeObserver(resize).observe($('viewport'));
// Exact planar intersection of each non-coplanar triangle with the selected plane.
// Coplanar triangles are omitted since the user can move the slice by 50 mm.
function sectionSegments(r,axis,value){const q=r.pts,out=[];for(let i=0;i<q.length;i+=9){const t=[q.slice(i,i+3),q.slice(i+3,i+6),q.slice(i+6,i+9)];const d=t.map(p=>p[axis]-value);if(d.every(x=>x>1e-7)||d.every(x=>x< -1e-7)||d.every(x=>Math.abs(x)<1e-7))continue;const p=[];for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],u=d[j],v=d[(j+1)%3];if(Math.abs(u)<1e-7)p.push(a);else if(u*v<0)p.push(a.map((x,k)=>x+u/(u-v)*(b[k]-x)));}const unique=[];for(const x of p)if(!unique.some(y=>Math.hypot(...x.map((v,k)=>v-y[k]))<1e-6))unique.push(x);if(unique.length===2)out.push(unique);}return out;}
function el(tag,attrs={},text){const a=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);if(text!==undefined)a.textContent=text;return a;}
const f=x=>Number(x.toFixed(5));
function line2(g,a,b,color,width=.055,dash){const e=el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,'stroke-width':width,'stroke-linecap':'round'});if(dash)e.setAttribute('stroke-dasharray',dash);g.append(e);}
function rect2(g,lo,hi,kind,opacity=.2){g.append(el('rect',{x:lo[0],y:lo[1],width:hi[0]-lo[0],height:hi[1]-lo[1],fill:colors[kind],'fill-opacity':opacity,stroke:colors[kind],'stroke-width':.065,'stroke-dasharray':kind==='orange'?'.16 .10':'none'}));}
function label2(g,x,y,text,color='#334740',size=.46){if(innerWidth<520&&size>=.40)size=Math.max(size,.62);g.append(el('text',{x,y,fill:color,'font-size':size,'font-weight':600,'text-anchor':'middle','paint-order':'stroke',stroke:'#f8f7f1','stroke-width':.065},text));}
const ru={'GUEST ROOM':'Гостевая','LIBRARY':'Библиотека','LIVING ROOM':'Гостиная','KITCHEN':'Кухня','BREAKFAST ROOM':'Завтрак','PANTRY':'Буфетная','DINING ROOM':'Столовая','VAULT':'VAULT','BEDROOM':'Спальня','BATH':'Ванная','SITTING ROOM':'Гостиная'};
function projection(){const plan=state.view.startsWith('plan');const level=plan?Number(state.view.slice(-1)):-1,axis=plan?1:state.view==='sectionX'?0:2,value=plan?Number($('height').value):state.slice;
 const project=p=>plan?[p[0],p[2]]:axis===0?[p[2],-p[1]]:[p[0],-p[1]];return {plan,level,axis,value,project};}
function fit2(){const {plan,axis}=projection();state.box=plan?(state.variant==='C'&&state.view==='plan0'?[...bounds]:[-1.8,-1.9,27.2,22.4]):axis===0?[-8.5,-14.5,29.6,23]:[-2.2,-14.5,27.4,23];}
function applyBox(){ $('drawing').setAttribute('viewBox',state.box.join(' '));}
function draw2D(){if(state.view==='3d'||state.view==='cut')return;const svg=$('drawing'),{plan,level,axis,value,project}=projection(),v=meta.variants.find(v=>v.id===state.variant);svg.replaceChildren();applyBox();
 const grid=el('g');svg.append(grid);const [loX,loY,w,h]=plan?bounds:axis===0?[-8.5,-14.5,29.6,23]:[-2.2,-14.5,27.4,23];
 for(let x=Math.ceil(loX);x<=loX+w;x++)line2(grid,[x,loY],[x,loY+h],x%5===0?'#dce1d7':'#edf0e9',.025);
 for(let y=Math.ceil(loY);y<=loY+h;y++)line2(grid,[loX,y],[loX+w,y],y%5===0?'#dce1d7':'#edf0e9',.025);
 const green=el('g');svg.append(green);
 if(plan&&level===0||!plan&&state.level[0])for(const c of meta.reserveCells)for(const r of c.rects){
  const [x,z,u,w]=r;if(plan)rect2(green,[x,z],[u,w],'green',.32);else if(axis===0&&value>=x&&value<=u)rect2(green,[z,.3048],[w,2.95],'green',.14);else if(axis===2&&value>=z&&value<=w)rect2(green,[x,.3048],[u,2.95],'green',.14);}
 const data=el('g',{fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});svg.append(data);
 const paths={red:[],gray:[]};
 for(const r of rows){if(plan?r.level!==level:!state.level[r.level])continue;for(const [a,b] of sectionSegments(r,axis,value)){const u=project(a),w=project(b);paths[category(r)].push('M'+f(u[0])+' '+f(u[1])+'L'+f(w[0])+' '+f(w[1]));}}
 for(const k of ['gray','red'])data.append(el('path',{d:paths[k].join(''),stroke:colors[k],'stroke-width':k==='red'?.065:.045}));
 // Stair plan projections from actual treads and exact known slab openings.
 if(plan){const stair=el('g',{opacity:'.6'});svg.append(stair);for(const r of rows.filter(r=>r.level===level&&['stair','step-step'].includes(r.kind))){
 const pts=r.pts;let d='';for(let i=0;i<pts.length;i+=9){const a=pts.slice(i,i+3),b=pts.slice(i+3,i+6),c=pts.slice(i+6,i+9);if(Math.max(a[1],b[1],c[1])-Math.min(a[1],b[1],c[1])>.001)continue;d+='M'+f(a[0])+' '+f(a[2])+'L'+f(b[0])+' '+f(b[2])+'L'+f(c[0])+' '+f(c[2])+'Z';}stair.append(el('path',{d,fill:'none',stroke:'#737e77','stroke-width':'.025'}));}
 const opening=level===1?[3.5814,9.3472,6.9342,10.3632]:level===3?meta.attic.opening:null;if(opening)svg.append(el('rect',{x:opening[0],y:opening[1],width:opening[2]-opening[0],height:opening[3]-opening[1],fill:'none',stroke:'#4e5e56','stroke-width':'.06','stroke-dasharray':'.18 .12'}));
 }
 const overlay=el('g');svg.append(overlay);
 if(v){
 for(const b of v.boxes){
  if(plan){const [l,h]=ranges[level];if(b.hi[1]<l-.001||b.lo[1]>h+.001)continue;rect2(overlay,[b.lo[0],b.lo[2]],[b.hi[0],b.hi[2]],b.kind,b.kind==='orange'?.27:.12);}
  else{if(value<b.lo[axis]||value>b.hi[axis])continue;const i=axis===0?2:0;rect2(overlay,[b.lo[i],-b.hi[1]],[b.hi[i],-b.lo[1]],b.kind,b.kind==='orange'?.25:.12);}
 }
 for(const r of v.routes){for(let i=1;i<r.points.length;i++){let a=r.points[i-1],b=r.points[i];if(plan){const [l,h]=ranges[level];if(Math.max(a[1],b[1])<l-.01||Math.min(a[1],b[1])>h+.01)continue;}else if(Math.min(a[axis],b[axis])>value+.56||Math.max(a[axis],b[axis])<value-.56)continue;line2(overlay,project(a),project(b),colors.blue,.11,r.style==='shared'?'.22 .15':null);}}
 }
 const text=el('g');svg.append(text);if(v&&plan){const b=v.boxes.find(b=>b.kind==='blue'&&b.lo[1]<=ranges[level][1]&&b.hi[1]>=ranges[level][0]);if(b)label2(text,(b.lo[0]+b.hi[0])/2,b.lo[2]-.16,v.id+' · '+(b.hi[0]-b.lo[0]).toFixed(2)+' × '+(b.hi[2]-b.lo[2]).toFixed(2)+' м',colors.blue,.35);}
 if(plan){
 if(level===0)for(const r of meta.basement.rooms)label2(text,r.spawn[0],r.spawn[1],r.name,r.id.startsWith('reserve')?'#2f7146':'#334740',.43);
 else if(level<3)for(const r of meta.rooms.filter(r=>r.level===level-1))label2(text,r.at[0],r.at[1],ru[r.name]||r.name);
 else label2(text,11.4,8.6,'Мансарда · отм. +8,534 м');
 label2(text,0,-1.5,'← СЕВЕР', '#52665a',.34);
 }else for(const y of [-6.8,-4.308,-2.95,-.3048,0,4.2672,8.5344,13.2588]){line2(text,[loX,-y],[loX+w,-y],'#84948a',.025,'.14 .10');label2(text,loX+1.15,-y-.065,(y>=0?'+':'')+y.toFixed(3),'#52665a',.28);}
 const sx=state.box[0]+.7,sy=state.box[1]+state.box[3]-.65;line2(text,[sx,sy],[sx+2,sy],'#24352e',.085);line2(text,[sx,sy-.10],[sx,sy+.10],'#24352e',.06);line2(text,[sx+2,sy-.10],[sx+2,sy+.10],'#24352e',.06);label2(text,sx+1,sy-.20,'2 м','#24352e',.29);
 $('scaleNote').textContent=plan?levels[level]+' · сечение '+value.toFixed(2)+' м · метрическая проекция':'Разрез '+(axis===0?'X':'Z')+' = '+value.toFixed(2)+' м · высоты от пола первого этажа';
}
function displayInfo(){const v=meta.variants.find(v=>v.id===state.variant);if(!v){$('variantInfo').innerHTML='<p class="note">Четыре уровня существующей модели. Используйте планы и разрезы для проверки стен, кладки и перекрытий. Зелёные зоны — два обычных резервных помещения подвала. Узких незанятых шахт между жилыми этажами не подтверждено.</p>';return;}
 const list=a=>'<ul>'+a.map(x=>'<li>'+x+'</li>').join('')+'</ul>';
 const type={'deck':'перекрытие','inner':'внутренняя стена','basement':'поверхность пола','basement-slab':'плита пола','foundation':'фундамент','stack':'каминная кладка'};
 $('variantInfo').innerHTML='<p>'+v.summary+'</p><h3>Размеры</h3>'+list(v.dimensions)+'<h3>Преимущества</h3>'+list(v.pros)+'<h3>Необходимые изменения и риски</h3>'+list(v.cons)+'<h3>Проверка фактических поверхностей</h3>'+v.checks.map(c=>{const hits=Object.entries(c.hits).map(([k,n])=>(type[k.split('/')[1]]||k)+' · '+n+' треуг.').join(', ');return '<div class="check"><strong>'+c.name+'</strong>'+(hits||'Внутренних пересечений поверхностей не найдено')+'<div class="note">'+(c.note||'Контакт не является доказательством несущей способности.')+'</div></div>';}).join('');
}
function update(){const is3=state.view==='3d'||state.view==='cut',isPlan=state.view.startsWith('plan');$('canvas').hidden=!is3;$('drawing').toggleAttribute('hidden',is3);$('opacityWrap').hidden=!is3;$('floors').hidden=isPlan;$('sliceWrap').hidden=!(state.view==='cut'||state.view.startsWith('section'));$('heightWrap').hidden=!isPlan;$('saveSvg').hidden=is3;
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===state.view));document.querySelectorAll('[data-variant]').forEach(b=>b.classList.toggle('active',b.dataset.variant===state.variant));
 $('axis').value=state.axis;$('slice').value=state.slice;$('sliceValue').textContent=state.slice.toFixed(2)+' м';$('opValue').textContent=$('opacity').value+'%';if(is3){$('scaleNote').textContent='Метры · вращение и масштабирование · '+(state.view==='cut'?'объёмный разрез':'пространственный обзор');apply3D();}else draw2D();}
function setView(view){state.view=view;if(view==='cut'){state.axis='x';state.slice=state.variant==='B'?12.01:11.65;}if(view.startsWith('section')){state.axis=view.endsWith('X')?'x':'z';state.slice=state.axis==='x'?(state.variant==='B'?12.01:11.65):(state.variant==='B'?12.15:state.variant==='C'?5.0:2.40);}$('slice').min=state.axis==='x'?0:-7.6;$('slice').max=state.axis==='x'?24:19.5;if(view.startsWith('plan')){const l=Number(view.slice(-1));$('height').min=ranges[l][0]+.05;$('height').max=ranges[l][1]-.05;$('height').value=cuts[l];$('heightValue').textContent=cuts[l].toFixed(2)+' м';}fit2();update();}
function zoom(factor){if(state.view==='3d'||state.view==='cut'){camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);controls.update();render3();}else{const b=state.box,cx=b[0]+b[2]/2,cy=b[1]+b[3]/2;b[2]*=factor;b[3]*=factor;b[0]=cx-b[2]/2;b[1]=cy-b[3]/2;draw2D();}}
let drag=null;
$('drawing').addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,b:[...state.box]};$('drawing').setPointerCapture(e.pointerId)});
$('drawing').addEventListener('pointermove',e=>{if(!drag)return;const rect=$('drawing').getBoundingClientRect(),s=Math.max(drag.b[2]/rect.width,drag.b[3]/rect.height);state.box[0]=drag.b[0]-(e.clientX-drag.x)*s;state.box[1]=drag.b[1]-(e.clientY-drag.y)*s;applyBox();});
$('drawing').addEventListener('pointerup',()=>{drag=null;draw2D()});$('drawing').addEventListener('pointercancel',()=>{drag=null;draw2D()});$('drawing').addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.12:.88)},{passive:false});
$('views').onclick=e=>{const b=e.target.closest('[data-view]');if(b)setView(b.dataset.view);};
function choose(e){const b=e.target.closest('[data-variant]');if(!b)return;state.variant=b.dataset.variant;displayInfo();buildVariant();fit2();update();}
$('choices').onclick=choose;$('quickChoices').onclick=choose;
document.querySelectorAll('[data-level]').forEach(b=>{b.checked=state.level[Number(b.dataset.level)];b.onchange=()=>{state.level[Number(b.dataset.level)]=b.checked;update()};});
$('opacity').oninput=update;
$('axis').onchange=()=>{state.axis=$('axis').value;if(state.view.startsWith('section'))state.view=state.axis==='x'?'sectionX':'sectionZ';$('slice').min=state.axis==='x'?0:-7.6;$('slice').max=state.axis==='x'?24:19.5;fit2();update();};
$('slice').oninput=()=>{state.slice=Number($('slice').value);update();};$('height').oninput=()=>{$('heightValue').textContent=Number($('height').value).toFixed(2)+' м';draw2D();};
$('reset').onclick=()=>{camera.position.set(35,24,32);controls.target.set(11,1.6,8);controls.update();fit2();update();};
$('top').onclick=()=>{if(state.view==='3d'||state.view==='cut'){camera.position.set(11,42,8.001);controls.target.set(11,0,8);controls.update();render3();}else setView('plan1')};$('zoomIn').onclick=()=>zoom(.82);$('zoomOut').onclick=()=>zoom(1.22);
$('saveSvg').onclick=()=>{const svg=$('drawing').cloneNode(true);svg.setAttribute('xmlns',ns);const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='SINGER-SECRET-00-'+state.view+'-'+state.variant+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
async function load(){try{const payload=await Promise.all([fetch('survey.json').then(r=>r.json()),...Array.from({length:4},(_,i)=>fetch('level-'+i+'.bin').then(async r=>{if(!r.ok)throw Error('level '+i);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}))]);meta=payload[0];rows=payload.slice(1).flat();setup3D();buildVariant();displayInfo();resize();setView('plan1');$('loading').hidden=true;document.documentElement.dataset.ready='true';window.__surveyState={state,meta,rows,renderer};}catch(e){$('loading').textContent='Не удалось загрузить геометрию: '+e.message;console.error(e);}}
load();
