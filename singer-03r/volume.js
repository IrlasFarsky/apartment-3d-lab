import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export async function run(S){
 const {parts}=await fetch('measured.json').then(r=>r.json())
 const $=n=>document.getElementById(n),canvas=$('canvas'),stage=$('model')
 const scene=new T.Scene(),render=new T.WebGLRenderer({canvas,antialias:true}),camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
 render.setPixelRatio(Math.min(1.6,devicePixelRatio));scene.background=new T.Color(0xf0ede5)
 const sun=new T.DirectionalLight(0xfffaf0,2.1);sun.position.set(13,20,7)
 scene.add(sun,new T.HemisphereLight(0xffffff,0xe5e2dc,1.94))
 const groups=[new T.Group(),new T.Group()]
 for(let j=0;j<2;j++){
 let edges=[],batch={}
 for(let [id,pts,b,t,kind] of parts){
  if(+id[0]!==j+1)continue
  let shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)))
  let geo=t===null?new T.ShapeGeometry(shape).toNonIndexed():new T.ExtrudeGeometry(shape,{depth:t-b,bevelEnabled:false})
  geo.rotateX(-Math.PI/2);geo.translate(0,b,0)
  const c=t===null?(kind==='stack'?0xb05d3a:0x3c7873):(j===0?0xc0ad8e:0xe7d9bb)
  ;(batch[c]??=[]).push(geo);edges.push(new T.EdgesGeometry(geo))
 }
 for(let [c,gs] of Object.entries(batch))groups[j].add(new T.Mesh(mergeGeometries(gs),new T.MeshStandardMaterial({color:+c,side:T.DoubleSide})))
 groups[j].add(new T.LineSegments(mergeGeometries(edges),new T.LineBasicMaterial({color:0x42544b,transparent:true,opacity:.5})))
 scene.add(groups[j])
 }
 const controls=new OrbitControls(camera,canvas)
 controls.maxPolarAngle=Math.PI/2;controls.minZoom=.42;controls.maxZoom=9
 const draw=()=>render.render(scene,camera)
 controls.addEventListener('change',draw)
 new ResizeObserver(()=>{let w=stage.clientWidth,h=stage.clientHeight,r=w/h,t=Math.max(14.8,17.1/r)
 render.setSize(w,h,false);Object.assign(camera,{left:-r*t,right:r*t,top:t,bottom:-t});camera.updateProjectionMatrix();draw()}).observe(stage)
 let panel=null,index=0
 async function show(i){
 index=i;document.querySelectorAll('[data-dir]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.dir===i)))
 if(panel){scene.remove(panel);panel.geometry.dispose();panel.material.map.dispose();panel.material.dispose();panel=null}
 const dir=new T.Vector3(...({0:[1,1.36,1],3:[0,0,1],4:[1,0,0],5:[-1,0,0],6:[0,0,-1]})[i])
 controls.target.set(11.38,i?6.7:4,8.65);camera.position.copy(controls.target).addScaledVector(dir,40);camera.zoom=i?1.13:1;camera.updateProjectionMatrix();controls.update();draw()
 if(!i)return
 let tex=await new T.TextureLoader().loadAsync('p'+i+'.webp');if(i!==index){tex.dispose();return}
 tex.colorSpace=T.SRGBColorSpace
 let s=S[i],[a,b]=s.origin
 let w=1600/s.ppm,h=s.height/s.k/s.ppm
 panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
 let axis=new T.Vector3(dir.z,0,-dir.x)
 panel.position.copy(controls.target).addScaledVector(dir,-16)
 panel.position.addScaledVector(axis,(800-a)/s.ppm-axis.dot(panel.position))
 panel.position.y=b/s.ppm-h/2
 panel.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir);scene.add(panel);draw()
 }
 document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>show(+b.dataset.dir))
 $('cut').onclick=()=>{groups[1].visible=!groups[1].visible;$('cut').setAttribute('aria-pressed',String(!groups[1].visible));draw()}
 await show(0);$('load').hidden=true;document.documentElement.dataset.three='ok'
}