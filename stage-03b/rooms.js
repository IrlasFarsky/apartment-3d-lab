import * as THREE from 'three';

export const hearths = [
  {id:'parlor',x:2.55,y:0.6,z:5.95,angle:0,w:2.48,mat:'stone',shaft:'west'},
  {id:'dining',x:2.55,y:0.6,z:6.05,angle:Math.PI,w:1.55,mat:'wood',shaft:'west'},
  {id:'study',x:11.2,y:0.6,z:3.85,angle:0,w:1.02,mat:'brick',shaft:'tower'},
  {id:'master',x:2.55,y:4.3,z:5.95,angle:0,w:1.65,mat:'panel',shaft:'west'},
  {id:'bed-west',x:2.55,y:4.3,z:6.05,angle:Math.PI,w:1.32,mat:'stone',shaft:'west'},
  {id:'tower',x:11.2,y:4.3,z:3.85,angle:0,w:0.89,mat:'trim',shaft:'tower'},
  {id:'bed-east',x:13.58,y:4.3,z:8.55,angle:-Math.PI/2,w:1.18,mat:'faded',shaft:'service'}
];
export const flues = [
  {id:'west',x:2.55,z:6,base:-2.2,top:11.86,count:4},
  {id:'tower',x:11.2,z:3.48,base:0.6,top:13.66,count:2},
  {id:'service',x:13.35,z:8.55,base:-2.2,top:10.0,count:3}
];

export function furnish({scene,materials,box,slab,rings,solids}) {
  for(const f of hearths) {
    function part(mat,x,y,z,w,h,d,solid=false) {
      const c=Math.cos(f.angle),s=Math.sin(f.angle);
      box(mat,f.x+x*c+z*s,f.y+y,f.z-x*s+z*c,w,h,d,f.angle,solid);
    }
    const width=f.w, large=f.id==='parlor', h=large?1.67:1.24;
    const leg=width*0.21, aperture=width-2*leg;
    part('soot',0,h/2,-0.09,aperture,h,0.11);
    for(const sign of [-1,1]) {
      part(f.mat,sign*(width-leg)/2,h/2,-0.31,leg,h,0.60,true);
      part('trim',sign*(width-leg)/2,0.22,-0.57,leg+0.07,0.13,0.13);
      part('brass',sign*(width-leg)/2,h-0.22,-0.61,leg*0.55,0.12,0.045);
    }
    part(f.mat,0,h-0.14,-0.31,width,0.28,0.62,true);
    part(f.mat,0,h+0.046,-0.36,width+0.19,0.12,0.72);
    part('stone',0,0.035,-0.40,width+0.13,0.07,0.82);
    part('ash',0,0.08,-0.28,aperture*0.87,0.025,0.35);
    for(let i=1;i<=5;i++) part('iron',(i/6-0.5)*aperture,0.20,-0.48,0.025,0.23,0.045);
    part('iron',0,0.31,-0.48,aperture,0.035,0.06);
    part('soot',0,h+0.18,-0.15,aperture*0.66,0.23,0.015);
    if (large) {
      part('brass',0,2.43,-0.17,1.74,1.21,0.10);
      part('mirror',0,2.43,-0.235,1.54,1.02,0.034);
    }
  }

  for(const shaft of flues) {
    const bottom=7.6, width=shaft.count>2?0.93:0.72;
    box('brick',shaft.x,(bottom+shaft.top)/2,shaft.z,width,shaft.top-bottom,0.70,0,true);
    box('stone',shaft.x,shaft.top,shaft.z,width+0.14,0.14,0.85);
    for(let i=0;i<shaft.count;i++) {
      const x=shaft.x+(i-(shaft.count-1)/2)*(width-0.13)/shaft.count;
      box('brick',x,shaft.top+0.155,shaft.z,0.18,0.19,0.24);
      box('soot',x,shaft.top+0.253,shaft.z,0.096,0.012,0.13);
    }
  }
  // Firebox chimneypieces feed three aligned masonry stacks.
  for(const [x,z,bottom,top,w,d] of [
    [2.55,6,-2.2,0.6,0.86,0.65],[2.55,6,2.32,4.30,0.86,0.58],[2.55,6,5.62,7.60,0.86,0.58],
    [11.2,3.48,1.91,4.30,0.62,0.54],[11.2,3.48,5.62,7.60,0.62,0.54],
    [13.35,8.55,-2.2,0.6,0.77,0.58],[13.35,8.55,1.54,4.30,0.77,0.58],[13.35,8.55,5.62,7.60,0.77,0.58]
  ]) box('brick',x,(bottom+top)/2,z,w,top-bottom,d,0,true);

  // Flush parquet and carpet sit above the structural deck.
  for(let ix=0;ix<14;ix++) for(let iz=0;iz<11;iz++) {
    const x=-2.43+ix*0.54,z=0.33+iz*0.51;
    for(let plank=-1;plank<=1;plank++) {
      const rotate=(ix+iz)%2;
      box((ix+iz+plank)%3===0?'parquet-dark':'parquet',x+(rotate?plank*0.167:0),
        0.608,z+(rotate?0:plank*0.167),0.50,0.011,0.157,rotate?Math.PI/2:0);
    }
  }
  box('rug',0.95,0.622,3.35,3.70,0.015,2.46);
  box('rug-edge',0.95,0.634,3.35,3.42,0.011,2.22);
  box('rug',0.95,0.642,3.35,3.19,0.010,1.99);
  for(const z of [2.45,4.25]) for(let i=0;i<11;i++) {
    box('brass',-0.36+i*0.26,0.649,z,0.07,0.01,0.07,Math.PI/4);
  }
  for(const [x,z,w,d] of [[1.13,0.17,7.49,0.13],[1.13,5.87,7.49,0.14],[-2.43,3,0.16,5.7],[4.86,3,0.14,5.7]]) {
    box('moulding',x,3.92,z,w,0.17,d);
    box('faded',x,3.77,z,w,0.042,d);
  }
  for(const z of [1.605,4.225]) {
    box('brass',-2.38,3.49,z,0.055,0.055,1.65);
    for(const end of [-1,1]) for(let pleat=0;pleat<4;pleat++) {
      box('curtain',-2.39+pleat%2*0.038,2.02,z+end*(0.39+pleat*0.105),0.12,2.78,0.11);
    }
  }
  rings(0.85,3.15,2.88,[[0,0.025],[0.12,0.37],[0.20,0.04],[1.12,0.024]],10,'brass');
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4,x=0.85+Math.cos(a)*0.55,z=3.15+Math.sin(a)*0.55;
    box('brass',x,3.02,z,0.30,0.035,0.045,-a);
    box('moulding',x,3.14,z,0.052,0.16,0.052);
  }
  function seat(x,z,w,d) {
    box('curtain',x,0.99,z,w,0.46,d,0,true);
    box('curtain',x,1.25,z+d*0.39,w,0.42,0.15);
    for(const dir of [-1,1]) box('wood',x+dir*(w-0.10)/2,1.14,z,0.10,0.18,d);
  }
  seat(0.17,4.61,2.05,0.78);
  seat(3.13,4.12,0.79,0.71);
  seat(-1.22,3.37,0.79,0.71);
  const piano = new THREE.Shape();
  piano.moveTo(-0.74,0); piano.lineTo(0.74,0); piano.lineTo(0.74,0.90);
  piano.quadraticCurveTo(0.36,1.70,-0.22,1.55); piano.lineTo(-0.74,0.60); piano.closePath();
  const pianoMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(piano,{depth:0.24,bevelEnabled:false,curveSegments:8}),materials.iron);
  pianoMesh.position.set(-1.25,1.33,1.91);
  pianoMesh.rotation.x=Math.PI/2;
  scene.add(pianoMesh);
  solids.push({x:-1.25,z:1.13,w:1.48,d:1.50,low:0.6,high:1.34,cos:1,sin:0});
  for(const [x,z] of [[-1.86,1.73],[-0.63,1.73],[-1.42,0.66]]) {
    box('iron',x,0.84,z,0.095,0.47,0.095);
    box('brass',x,0.631,z,0.10,0.06,0.10);
  }
  box('wood',-1.25,1.27,2.00,1.48,0.07,0.29);
  for(let i=0;i<27;i++) box(i%5===1?'iron':'moulding',-1.89+i*0.049,1.318,2.03,0.044,0.025,0.16);
  for(const [x,z] of [[0.38,0.283],[2.0,0.283],[3.86,5.84]]) {
    box('brass',x,2.80,z,0.63,0.82,0.08);
    box('soot',x,2.80,z+(z<1?0.05:-0.05),0.50,0.68,0.055);
    box('linen',x,2.88,z+(z<1?0.083:-0.083),0.16,0.22,0.022);
    box('trim',x,2.63,z+(z<1?0.084:-0.084),0.31,0.23,0.022);
  }

  for(const [x,y,z,w] of [[13.53,0.6,11.38,0.49],[9.36,4.3,11.50,0.73],[9.9,7.6,0.69,1.22],
    [1.35,-2.2,1.27,1.65],[0.64,-2.2,11.48,0.81]]) {
    for(const xx of [x-w/2,x+w/2]) box('trim',xx,y+0.91,z,0.05,1.78,0.36);
    for(let i=0;i<4;i++) {
      const h=y+0.25+i*0.46;
      box('wood',x,h,z,w+0.08,0.055,0.35,0,true);
      for(let j=0;j<3;j++) box(i%2?'linen':'wood',x+(j-1)*w*0.26,h+0.10,z,0.14,0.15,0.19);
    }
  }
  for(const [x,z] of [[5.1,2.03],[8.6,4.37],[6.02,4.93]]) {
    box('wood',x,7.91,z,0.64,0.62,0.43,0,true);
    box('iron',x,8.16,z-0.22,0.62,0.05,0.03);
  }
  box('wood',5.1,8.28,2.05,0.23,0.12,0.14);
  for(const z of [1.1,3.2,5.3,7.4,9.5,11.4]) {
    // At the aisle these ties are above standing height.
    box('trim',7,10.38,z,5.75,0.15,0.16);
    for(const offset of [-1,1]) {
      const timber=new THREE.Mesh(new THREE.BoxGeometry(7.95,0.13,0.13),materials.wood);
      timber.position.set(7+3.45*offset,10.24,z);
      timber.rotation.z=-offset*Math.atan2(4.3,7);
      scene.add(timber);
    }
  }

  box('iron',13.28,1.06,8.55,0.94,0.92,1.05,0,true);
  box('brass',12.797,1.04,8.55,0.028,0.063,0.53);
  rings(13.45,8.55,1.48,[[0,0.10],[1.32,0.10]],8,'iron');
  rings(3.35,10.65,-2.2,[[0,0.54],[0.15,0.63],[1.38,0.63],[1.54,0.48],[1.63,0.17]],12,'iron');
  box('iron',3.35,-1.43,10.65,1.14,1.54,1.14,0,true);
  rings(3.35,10.65,-0.57,[[0,0.105],[0.57,0.105]],8,'brick');
  box('iron',2.96,-0.055,10.65,1.14,0.18,0.18);
  rings(2.55,10.65,-1.74,[[0,0.09],[1.69,0.09]],8,'iron');
  box('brick',2.55,-0.12,8.33,0.18,0.18,4.64);
  const valve=new THREE.Mesh(new THREE.TorusGeometry(0.15,0.027,6,12),materials.brick);
  valve.position.set(2.55,-0.88,10.56);scene.add(valve);
  for(const [x,z] of [[0.52,11.30],[1.77,11.36],[0.68,8.07]]) {
    rings(x,z,-2.2,[[0,0.24],[0.13,0.30],[0.52,0.31],[0.73,0.24]],8,'wood');
    box('iron',x,-1.84,z,0.53,0.69,0.53,0,true);
  }
}
