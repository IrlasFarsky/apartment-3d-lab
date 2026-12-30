import * as T from 'three';
// Physics meshes use only existing architectural surfaces. Tread top support
// excludes the duplicated bottom faces of the closed step solids.
const V=([x,z,y])=>[x,y,z];
function mesh(faces){const pos=[];for(const f of faces)for(let i=1;i<f.length-1;i++)for(const p of [f[0],f[i],f[i+1]])pos.push(...V(p));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const o=new T.Mesh(g);o.visible=false;o.updateMatrixWorld(true);return o;}
export function atticPhysics(catalog,extra){
 const faceKey=f=>f.map(p=>p.map(x=>Math.round(x*1e6)).join(',')).sort().join(';');
 const source=new Set(extra.mesh.step.map(faceKey));const tops=catalog.steps.map(s=>s.path.map(([x,z])=>[x,z,s.h]));
 if(!tops.every(f=>source.has(faceKey(f))))throw Error('Service stair tread source changed');
 // Actual stair undersides are overhead blockers when walking beneath them.
 const bottoms=extra.mesh.step.filter(f=>f.every(p=>Math.abs(p[2]-f[0][2])<1e-8)&&!tops.some(q=>faceKey(q)===faceKey(f)));
 // The three sides of the straight guard are continuous barriers.
 const guardFaces=[];
 for(const [name,a,b,r] of extra.bars){if(name!=='rail'||Math.abs(a[2]-b[2])>.0001)continue;const low=catalog.datum[3],top=a[2]+r;
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<1e-8)continue;
   const dx=-(b[1]-a[1])*r/length,dz=(b[0]-a[0])*r/length;
   for(const sign of [-1,1]){
     const ax=a[0]+sign*dx,az=a[1]+sign*dz,bx=b[0]+sign*dx,bz=b[1]+sign*dz;
     guardFaces.push([[ax,az,low],[bx,bz,low],[bx,bz,top],[ax,az,top]]);
   }
 }
 const floorTop=extra.mesh.floor.filter(f=>f.every(p=>Math.abs(p[2]-catalog.datum[3])<1e-8));
 return {atticSupport:mesh([...tops,...floorTop]),atticOverhead:mesh(bottoms),atticGuards:mesh(guardFaces)};
}
