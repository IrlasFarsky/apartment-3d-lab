import * as T from 'three';
import {CELLAR,doorLo,doorHi} from '../cellar-layout.js';
// Single leaf, opening into the 1016 mm level landing. Full wall and lintel
// are produced by cellar-layout.js. No freestanding door frame.
export function createCellarDoor(access,collisionWalls,overhead,material){
 const group=new T.Group();group.name='BREAKFAST-SERVICE cellar door';access.add(group);
 const height=CELLAR.head,clear=CELLAR.doorWidth,plane=CELLAR.wallFar-.023;
 const hinge=doorLo+.023,width=clear-.025,thick=.045;
 const leafMat=material.clone();leafMat.color.setHex(0x513b2a);
 const casingMat=material.clone();casingMat.color.setHex(0x62503b);
 function box(parent,x0,y0,z0,x1,y1,z1,mat){
  const m=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),mat);
  m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 }
 const frameWidth=.055,depth=.022;
 for(const z of [CELLAR.wallNear-depth,CELLAR.wallFar]){
  for(const [x,u] of [[doorLo-frameWidth,doorLo],[doorHi,doorHi+frameWidth]]){
   const f=box(group,x,0,z,u,height,z+depth,casingMat);collisionWalls.add(f.clone());
  }
  box(group,doorLo-frameWidth,height,z,doorHi+frameWidth,height+frameWidth,z+depth,casingMat);
 }
 // Overhead collision against the actual lintel underside (same aperture as wall).
 const soffit=new T.Mesh(new T.PlaneGeometry(clear,CELLAR.wallFar-CELLAR.wallNear),casingMat);
 soffit.rotation.x=-Math.PI/2;soffit.position.set(CELLAR.axis,height,(CELLAR.wallNear+CELLAR.wallFar)/2);overhead.add(soffit);
 const pivot=new T.Group();pivot.position.set(hinge,0,plane);group.add(pivot);
 box(pivot,-.020,.003,-thick/2,width,height-.004,thick/2,leafMat);
 // Flat panels and shallow rails, in the plane of the leaf.
 for(const y of [.15,.98,1.90])box(pivot,.024,y,-.026,width-.035,y+.065,.026,casingMat);
 const brass=new T.MeshStandardMaterial({color:0xb69b59,metalness:.45,roughness:.5});
 for(const sign of [-1,1]){
  const knob=new T.Mesh(new T.SphereGeometry(.027,10,8),brass);
  knob.position.set(width-.072,1.0,sign*.044);pivot.add(knob);
 }
 let angle=0,target=0,inRange=false;
 function segment(a=angle){
  return {ax:hinge-.020*Math.cos(a),az:plane-.020*Math.sin(a),bx:hinge+width*Math.cos(a),bz:plane+width*Math.sin(a),
   halfThick:.052,yMin:0,yMax:height};
 }
 const proxies=[{getSegment:()=>segment()}];
 function distance(px,pz,s){
  const dx=s.bx-s.ax,dz=s.bz-s.az,t=T.MathUtils.clamp(((px-s.ax)*dx+(pz-s.az)*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(px-s.ax-t*dx,pz-s.az-t*dz);
 }
 function range(px,pz,y){return y>-.80&&y<.35&&Math.hypot(px-CELLAR.axis,pz-plane)<=1.48;}
 return {label:'Подвал',axis:CELLAR.axis,plane,clear,group,leaves:[{pivot}],proxies,
  get angle(){return angle;},get inRange(){return inRange;},get isOpen(){return target>0;},isPlayerInRange:range,
  toggle(){target=target>0?0:Math.PI/2;return target>0;},
  update(dt,px,pz,y,r){
   inRange=range(px,pz,y);const d=target-angle;if(Math.abs(d)<1e-5)return;
   const next=angle+Math.sign(d)*Math.min(Math.abs(d),dt*2.5);
   if(y<height&&y+1.85>0&&distance(px,pz,segment(next))<r+.055)return;
   angle=next;pivot.rotation.y=-angle;
  }
 };
}
