import * as THREE from 'three';
import { player } from './layout.js';

const geometry = new THREE.BoxGeometry();

export function hingedDoor(scene, solids, materials, spec) {
  const { x, y, z, width, height, angle, id } = spec;
  const leaf = new THREE.Group();
  scene.add(leaf);
  leaf.position.set(x,y,z);
  const hidden = id.startsWith('secret');
  const slab = { x, z, w:width, d:hidden?0.21:0.105, low:y, high:y+height, cos:1,sin:0 };
  solids.push(slab);
  const fittings=new Map();
  function fitting(mat,px,py,pz,w,h,d) {
    if(!fittings.has(mat)) fittings.set(mat,[]);
    const matrix=new THREE.Matrix4().makeScale(w,h,d);
    matrix.setPosition(px,py,pz);
    fittings.get(mat).push(matrix);
  }
  fitting(hidden?'panel':'wood',width/2,height/2,0,width-0.014,height-0.018,slab.d);
  for (const sign of [-1,1]) {
    const face=sign*(slab.d/2+0.009);
    fitting('trim',width/2,0.49,face,width-0.17,0.57,0.025);
    fitting('trim',width/2,height-0.69,face,width-0.17,height-1.42,0.025);
    if (!hidden) {
      fitting('iron',width-0.12,1.04,face,0.105,0.14,0.045);
      fitting('brass',width-0.16,1.07,face*1.6,0.15,0.036,0.045);
      fitting('black',width-0.12,0.997,face*1.5,0.025,0.045,0.02);
      for(const h of [0.28,height-0.33]) fitting('iron',0.065,h,face,0.10,0.105,0.04);
    }
  }
  if (id.includes('shelf')) {
    for(const h of [0.23,0.72,1.17,1.62,2.03]) fitting('trim',width/2,h,-0.16,width-0.025,0.045,0.16);
    for(let i=0;i<15;i++) fitting(i%2?'faded':'brick',0.11+(i%5)*0.14,0.89+Math.floor(i/5)*0.43,-0.14,0.085,0.30,0.13);
  }
  for(const [mat,matrices] of fittings) {
    const mesh=new THREE.InstancedMesh(geometry,materials[mat],matrices.length);
    matrices.forEach((value,i)=>mesh.setMatrixAt(i,value));
    leaf.add(mesh);
  }
  let fraction=0, target=0;
  function pose(value) {
    const rotation=angle+value*Math.PI*0.52;
    const cos=Math.cos(rotation),sin=Math.sin(rotation);
    return { rotation, cos,sin, x:x+width*cos/2,z:z-width*sin/2 };
  }
  function apply(value) {
    const { rotation,...coordinates }=pose(value);
    leaf.rotation.y=rotation;
    Object.assign(slab,coordinates);
    fraction=value;
  }
  apply(0);
  return {
    id, x:x+width*Math.cos(angle)/2, z:z-width*Math.sin(angle)/2, y, hidden, collider:slab,
    get open() { return fraction>0.95; },
    toggle() {
      target=1-target;
      leaf.dispatchEvent({type:'architecture-door',open:!!target,id});
    },
    update(dt,body) {
      const proposed=fraction+Math.sign(target-fraction)*Math.min(Math.abs(target-fraction),dt*2);
      if (proposed===fraction) return;
      const next=pose(proposed);
      if (body && body.y+player.height>slab.low && body.y<slab.high) {
        const dx=body.x-next.x,dz=body.z-next.z;
        if (Math.abs(dx*next.cos-dz*next.sin)<width/2+player.radius &&
            Math.abs(dx*next.sin+dz*next.cos)<slab.d/2+player.radius) return;
      }
      apply(proposed);
    }
  };
}

export function targetDoor(doors,body,yaw) {
  let nearest=null, best=1.65;
  for(const candidate of doors) {
    const dx=candidate.x-body.x,dz=candidate.z-body.z;
    const distance=Math.hypot(dx,dz);
    if(Math.abs(candidate.y-body.y)>0.42||distance>=best) continue;
    if(distance>0.45&&(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)<distance*0.60) continue;
    nearest=candidate;
    best=distance;
  }
  return nearest;
}
