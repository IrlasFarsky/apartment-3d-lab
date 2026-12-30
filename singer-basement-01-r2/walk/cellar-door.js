import * as T from 'three';
// Two reconstructed half-leaves swing out onto the landing, never over the flight.
// Both hinges are on the same axial door plane. No historic masonry is cut.
export function createCellarDoor(access, collisionWalls, overhead, x, sz, ez, material){
 const plane=x-.02, center=(sz+ez)/2, lo=sz+.025,hi=ez-.025,clear=hi-lo,w=clear/2-.003,height=2.12,thick=.032;
 const frameMat=material,leafMat=material.clone();leafMat.color.setHex(0x513b2a);
 function box(parent,x0,y0,z0,x1,y1,z1,mat){
  const m=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),mat);
  m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 }
 const framePieces=[
  [plane-.025,0,sz-.020,x,2.18,lo],
  [plane-.025,0,hi,x,2.18,ez+.020],
  [plane-.025,height,lo,x,2.18,hi]
 ];
 for(const r of framePieces)box(access,...r,frameMat);
 // Jambs only in horizontal collision; lintel is above standing height and
 // the approved floor remains continuous underneath.
 for(const r of framePieces.slice(0,2))box(collisionWalls,...r,frameMat);box(overhead,...framePieces[2],frameMat);
 const leaves=[];
 for(const sign of [1,-1]){
  const z=sign===1?lo:hi,pivot=new T.Group();pivot.position.set(plane,0,z);access.add(pivot);
  box(pivot,-thick/2,.006,sign===1?0:-w,thick/2,height-.012,sign===1?w:0,leafMat);
  // Shallow wood rails and flush dark panel: no projecting room-side obstacle.
  for(const ys of [.14,1.05,1.94])box(pivot,-.019,ys,sign===1?.018:-w+.018,.019,ys+.055,sign===1?w-.018:-.018,frameMat);
  if(sign===1)box(pivot,-.024,.006,w-.009,-.016,height-.012,w+.012,frameMat);
  leaves.push({sign,z,pivot});
 }
 let angle=0,target=0,inRange=false;
 function segment(leaf,a=angle){
  return {ax:plane,az:leaf.z,bx:plane-w*Math.sin(a),bz:leaf.z+leaf.sign*w*Math.cos(a),halfThick:thick/2+.006,yMin:0,yMax:height};
 }
 const proxies=leaves.map(l=>({getSegment:()=>segment(l)}));
 function distance(px,pz,s){
  const dx=s.bx-s.ax,dz=s.bz-s.az,t=T.MathUtils.clamp(((px-s.ax)*dx+(pz-s.az)*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(px-s.ax-t*dx,pz-s.az-t*dz);
 }
 function range(px,pz,y){return y>-.75&&y<.35&&Math.hypot(px-plane,pz-center)<=1.30;}
 return {label:'Подвал',axis:center,plane,clear,leaves,proxies,get angle(){return angle;},get inRange(){return inRange;},get isOpen(){return target>0;},isPlayerInRange:range,
  toggle(){target=target>0?0:Math.PI/2;return target>0;},
  update(dt,px,pz,y,r){inRange=range(px,pz,y);const d=target-angle;if(Math.abs(d)<1e-5)return;const next=angle+Math.sign(d)*Math.min(Math.abs(d),dt*2.5);
   if(y<height&&y+1.85>0&&leaves.some(l=>distance(px,pz,segment(l,next))<r+thick/2+.022))return;
   angle=next;for(const l of leaves)l.pivot.rotation.y=-l.sign*angle;
  }
 };
}
