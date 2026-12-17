import { buildHollow, gallery, portals } from './hollow.js';
import * as THREE from 'three';
import { buildLayout, cellarwell, levels, stairwell, tower } from './layout.js';

import { hingedDoor } from './interactions.js';
import { furnish } from './rooms.js';

const palette = {
  soot: 0x221f1c, ash: 0x81786b, mirror: 0x929d9e, parquet: 0x776047,
  'parquet-dark': 0x68513e, rug: 0x572c31, 'rug-edge': 0x8c704a, curtain: 0x502f3b, moulding: 0xb6a48a,
  windowglass: 0x7d8d85,
  ground: 0x343a2d, grass: 0x434630, gravel: 0x57534d, siding: 0x77746b,
  faded: 0x8b8576, trim: 0x4c4239, roof: 0x403f48, seam: 0x595662,
  stone: 0x635f59, mortar: 0x494943, paper: 0x756d58, panel: 0x504438,
  wood: 0x665345, stair: 0x7d6853, iron: 0x393638, linen: 0x746e64,
  porcelain: 0x8c958d, brick: 0x684d44, brass: 0x9a8051, black: 0x262724
};

export function roofHeight(x, z) {
  const main = 12.5 - Math.abs(x - 7) * (4.3 / 7);
  const cross = 10.8 - Math.abs(x - 2.5) * 1.04 - Math.max(0, z - 3) * 0.8;
  return Math.max(main, cross);
}

export function createWorld() {
  const { walls, flights } = buildLayout();
  const scene = new THREE.Group();
  const solids = [];
  const doors = [];
  const batches = new Map();
  const surfaces = new Map();
  const materials = Object.fromEntries(Object.entries(palette).map(([name, color]) =>
    [name, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })]
  ));
  const object = new THREE.Object3D();
  let seed = 8543;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function box(mat, x, y, z, w, h, d, angle = 0, solid = false) {
    if (w < 0.001 || h < 0.001 || d < 0.001) return;
    if (!batches.has(mat)) batches.set(mat, []);
    object.position.set(x, y, z);
    object.rotation.set(0, angle, 0);
    object.scale.set(w, h, d);
    object.updateMatrix();
    batches.get(mat).push(object.matrix.clone());
    if (solid) solids.push({ x, z, w, d, low: y - h / 2, high: y + h / 2,
      cos: Math.cos(angle), sin: Math.sin(angle) });
  }

  function sheet(mat, vertices, indices) {
    if (!surfaces.has(mat)) surfaces.set(mat, { vertices: [], indices: [] });
    const batch = surfaces.get(mat);
    const offset = batch.vertices.length / 3;
    batch.vertices.push(...vertices.flat());
    batch.indices.push(...indices.map(index => index + offset));
  }

  function buildWall({ a, b, y, height, thickness, openings, outside, appearance }) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz), angle = -Math.atan2(dz, dx);
    const alongX = dx / length, alongZ = dz / length;
    function piece(mat, start, end, bottom, top, depth, offset = 0, solid = false) {
      const along = (start + end) / 2;
      box(mat, a[0] + along * alongX - offset * alongZ, y + (bottom + top) / 2,
        a[1] + along * alongZ + offset * alongX, end - start, top - bottom, depth, angle, solid);
    }
    function segment(start, end, bottom, top) {
      if (end <= start || top <= bottom) return;
      const stone = y < 0;
      piece(appearance ?? (stone ? 'stone' : outside ? 'siding' : 'paper'),
        start, end, bottom, top, thickness, 0, true);
      if (outside && !stone) {
        for (let h = Math.ceil(bottom / 0.21) * 0.21; h + 0.025 < top; h += 0.21) {
          const shade = random() < 0.26 ? 'faded' : 'trim';
          piece(shade, start, end, h, h + 0.021, thickness + 0.017);
        }
      } else if (!outside && !stone && bottom < 0.92) {
        piece('panel', start, end, bottom, Math.min(0.92, top), thickness + 0.018);
      }
    }
    let previous = 0;
    for (const opening of [...openings].sort((a, b) => a.at - b.at)) {
      const { at, width, bottom, top } = opening;
      const left = at - width / 2, right = at + width / 2;
      if (left < previous || right > length || top >= height) throw Error('Проём выходит за пределы стены');
      segment(previous, left, 0, height);
      segment(left, right, 0, bottom);
      segment(left, right, top, height);
      const trim = outside ? 'trim' : 'panel';
      piece(trim, left - 0.09, left, bottom, top, thickness + 0.10);
      piece(trim, right, right + 0.09, bottom, top, thickness + 0.10);
      piece(trim, left - 0.13, right + 0.13, top, top + 0.10, thickness + 0.13);
      if (bottom > 0 && width > 0.30) {
        piece(trim, left - 0.14, right + 0.14, bottom - 0.08, bottom, thickness + 0.19);
        piece(trim, at - 0.024, at + 0.024, bottom, top, 0.055);
        piece(trim, left, right, bottom + 0.92, bottom + 0.98, 0.055);
        if (outside && random() < 0.52) {
          piece('wood', left - 0.08, right + 0.08, bottom + 0.26, bottom + 0.43, 0.07, -0.15);
          piece('faded', left - 0.05, right + 0.05, bottom + 1.17, bottom + 1.32, 0.06, 0.15);
        }
      }
      if (opening.motion) {
        doors.push(hingedDoor(scene,solids,materials,{
          id: opening.motion, x:a[0]+left*alongX, z:a[1]+left*alongZ, y,
          width, height:top, angle
        }));
      }
      previous = right;
    }
    segment(previous, length, 0, height);
  }

  function slab(mat, x0, x1, z0, z1, top, depth = 0.30) {
    box(mat, (x0 + x1) / 2, top - depth / 2, (z0 + z1) / 2, x1 - x0, depth, z1 - z0, 0, true);
  }
  function perforatedSlab(mat, top, hole, footprint) {
    const { x0, x1, z0, z1 } = hole;
    slab(mat, 0, x0, 0, 12, top);
    slab(mat, x0, x1, 0, z0, top);
    slab(mat, x0, x1, z1, 12, top);
    slab(mat, x1, footprint, 0, 12, top);
    slab(mat, footprint, 14, 4, 12, top);
  }

  slab('stone', 0, 14, 0, 12, levels[0]);
  perforatedSlab('wood', levels[1], cellarwell, 10);
  perforatedSlab('wood', levels[2], stairwell, 10);
  perforatedSlab('wood', levels[3], stairwell, 10);
  const towerFloor = [[10, 0.125], tower[5], tower[6], tower[7], tower[0], [13.875, 4], [10, 4]];
  for (const height of levels.slice(1)) {
    const flat = towerFloor.map(([x, z]) => [x, height, z]);
    sheet('wood', flat, [0,1,6, 1,2,6, 2,3,6, 3,4,6, 4,5,6]);
    // The enclosing walls constrain the walking surface to the polygon.
    solids.push({ x: 12, z: 2, w: 4, d: 4, low: height - 0.30, high: height, cos: 1, sin: 0 });
  }
  buildHollow({walls,box,slab,sheet,rail,flights});
  for (const wall of walls) buildWall(wall);
  for (const y of [0.6,4.3,7.6]) slab('wood',-2.7,0,0,6.12,y);
  for (const [a,b] of [
    [[-2.575,0.125],[0.125,0.125]], [[-2.575,0.125],[-2.575,6]], [[-2.575,6],[0.125,6]]
  ]) buildWall({a,b,y:0,height:0.6,thickness:0.25,outside:true,appearance:'stone',openings:[]});
  sheet('roof',[[-2.92,7.73,-0.27],[0.24,8.35,-0.27],[0.24,8.35,6.34],[-2.92,7.73,6.34]],[0,1,2,0,2,3]);
  for (const [a,b] of [
    [[0.10,0.10],[10.13,0.10]], [[0.10,0.10],[0.10,11.9]],
    [[0.1,11.9],[13.9,11.9]], [[13.9,4],[13.9,11.9]]
  ]) {
    buildWall({ a,b,y:0,height:0.6,thickness:0.29,outside:true,appearance:'stone',openings:[] });
  }
  for (const [x0,x1,z0,z1] of [
    [-25.5,0,-21.5,33.5], [14,39.5,-21.5,33.5], [0,14,-21.5,0], [gallery.x1,14,12,33.5], [0,gallery.x1,gallery.z1,33.5]
  ]) slab('ground', x0,x1,z0,z1,0,0.35);
  // Fill the ground outside the chamfered tower on the front corner.
  const exposed = [[10,0],[14,0],[14,4],[13.875,4],tower[0],tower[7],tower[6],tower[5],[10,0.125]];
  const exposedShape = exposed.map(([x,z]) => new THREE.Vector2(x,z));
  sheet('ground', exposed.map(([x,z]) => [x,0,z]), THREE.ShapeUtils.triangulateShape(exposedShape, []).flat());
  solids.push({ x:12,z:2,w:4,d:4,low:-0.32,high:0,cos:1,sin:0 });
  slab('wood', 1.2, 12.8, -2.4, 0.13, 0.6, 0.23);
  slab('stone', 11.32, 12.68, 11.87, 12.80, 0.6, 0.55);
  for (let i=0; i<3; i++) slab('stone',11.30,12.70,12.8+i*0.28,13.08+i*0.28,0.45-i*0.15,0.15);

  for (const f of flights) {
    if(f.high>f.low) {
      const travel=f.to-f.from,rise=f.high-f.low;
      for(const side of [-1,1]) {
        object.position.set(f.x+side*(f.width/2-0.09),(f.low+f.high)/2-0.19,(f.from+f.to)/2);
        object.scale.set(0.13,0.22,Math.hypot(travel,rise));
        object.rotation.set(-Math.atan2(rise,travel),0,0);
        object.updateMatrix();
        if(!batches.has('trim')) batches.set('trim',[]);
        batches.get('trim').push(object.matrix.clone());
      }
    }
    for (let step=0; step<f.count; step++) {
      const z = f.from + (f.to - f.from) * (step + 0.5) / f.count;
      const top = f.low + (f.high - f.low) * (step + 1) / f.count;
      box('stair', f.x, top - 0.09, z, f.width, 0.18, Math.abs(f.to-f.from)/f.count + 0.003, 0, true);
    }
  }

  function rail(x0,z0,x1,z1,y) {
    const length = Math.hypot(x1-x0,z1-z0), angle = -Math.atan2(z1-z0,x1-x0);
    box('trim',(x0+x1)/2,y+0.92,(z0+z1)/2,length,0.095,0.095,angle);
    for(let i=0;i<=Math.ceil(length/0.32);i++) {
      const t=i/Math.ceil(length/0.32);
      box('wood',x0+(x1-x0)*t,y+0.47,z0+(z1-z0)*t,0.045,0.90,0.045);
    }
    box('trim',(x0+x1)/2,y+0.48,(z0+z1)/2,length,0.96,0.07,angle,true);
    batches.get('trim').pop();
  }
  for (const y of levels.slice(2)) {
    rail(6.12,7.45,6.12,11.48,y);
    rail(8.78,7.45,8.78,11.48,y);
    rail(6.12,11.48,8.78,11.48,y);
  }
  rail(5.82,1.18,5.82,6.1,0.6);
  rail(7.08,1.18,7.08,6.1,0.6);
  rail(5.82,1.18,7.08,1.18,0.6);
  rail(1.35,-2.27,5.98,-2.27,0.6);
  rail(9.02,-2.27,12.72,-2.27,0.6);

  function rings(x,z,base,profile,sides,material) {
    const vertices=[], indices=[];
    for(const [rise, radius] of profile) {
      for(let i=0;i<sides;i++) {
        const a=(i+0.5)*Math.PI*2/sides;
        vertices.push([x+radius*Math.cos(a),base+rise,z+radius*Math.sin(a)]);
      }
    }
    for(let row=1;row<profile.length;row++) for(let i=0;i<sides;i++) {
      const a=(row-1)*sides+i,b=(row-1)*sides+(i+1)%sides;
      indices.push(a,b,b+sides,a,b+sides,a+sides);
    }
    sheet(material,vertices,indices);
  }
  for (const x of [1.35,3.5,5.98,9.02,11.1,12.72]) {
    rings(x,-2.18,0.6,[[0,0.18],[0.15,0.18],[0.24,0.105],[0.43,0.13],[0.64,0.09],
      [1.21,0.075],[1.68,0.10],[1.87,0.14],[2.06,0.10],[2.32,0.18],[2.42,0.18]],8,'trim');
    solids.push({x,z:-2.18,w:0.27,d:0.27,low:0.6,high:3.02,cos:1,sin:0});
    box('wood',x,2.89,-1.96,0.13,0.16,0.54);
  }
  box('trim',7,3.02,-2.23,11.85,0.21,0.15);
  sheet('roof',[[1,3.1,-2.55],[13,3.1,-2.55],[13,3.67,0.18],[1,3.67,0.18]], [0,1,2,0,2,3]);
  for(let x=1.15;x<13;x+=0.36) {
    sheet('seam',[[x,3.111,-2.55],[x+0.022,3.111,-2.55],[x+0.022,3.681,0.18],[x,3.681,0.18]],[0,1,2,0,2,3]);
  }

  // Split the roof at its ridges and at the cutout around the tower.
  const crossEnd = 3 + (10.8 - roofHeight(2.5, 12)) / 0.8;
  const roofZ = [-0.32,0.125,3,4,crossEnd,12.32];
  for (let zi=0;zi<roofZ.length-1;zi++) {
    const za=roofZ[zi], zb=roofZ[zi+1];
    const crossEdge = z => Math.max(2.5, (5.2 - 0.8*Math.max(0,z-3)) / (1.04+4.3/7));
    // The crossing on each side of the secondary ridge is computed from the two roof planes.
    const leftEdge = z => Math.min(2.5,0.8*Math.max(0,z-3)/(1.04-4.3/7));
    const rightEdge = z => Math.min(7,crossEdge(z));
    const rows = z => [-0.32,leftEdge(z),2.5,rightEdge(z),7,10,z<4?10:14.32];
    const ra=rows(za), rb=rows(zb);
    ra[6]=rb[6]=za<4?10:14.32;
    const points=[];
    for(let i=0;i<ra.length-1;i++) {
      const verts=[[ra[i],za],[ra[i+1],za],[rb[i+1],zb],[rb[i],zb]];
      points.push(...verts.map(([x,z])=>[x,roofHeight(x,z),z]));
    }
    const indices=Array.from({length:ra.length-1},(_,i)=>[0,1,2,0,2,3].map(n=>n+i*4)).flat();
    sheet('roof',points,indices);
  }
  for(const z of [0.125,11.875]) {
    const maxX=z<4?10:14;
    const xs=Array.from({length:maxX*4+1},(_,i)=>i/4);
    if (z<1) {
      const outline = [[0,8.2],[maxX,8.2],...xs.slice().reverse().map(x=>[x,roofHeight(x,z)])];
      const opening = [[6.675,8.5],[7.325,8.5],[7.325,9.23],[7.23,9.42],[7,9.7],[6.77,9.42],[6.675,9.23]];
      const vectors = points => points.map(([x,y])=>new THREE.Vector2(x,y));
      const faces = THREE.ShapeUtils.triangulateShape(vectors(outline),[vectors(opening)]).flat();
      for(const depth of [0,0.17]) sheet('siding',[...outline,...opening].map(([x,y])=>[x,y,z+depth]),faces);
      for(let j=0;j<opening.length;j++) {
        const [x,y]=opening[j],[x1,y1]=opening[(j+1)%opening.length];
        const horizontal=x1-x,vertical=y1-y,length=Math.hypot(horizontal,vertical);
        const dx=-vertical/length*0.042,dy=horizontal/length*0.042;
        for(const depth of [-0.025,0.19]) sheet('trim',[
          [x-dx,y-dy,z+depth],[x1-dx,y1-dy,z+depth],[x1+dx,y1+dy,z+depth],[x+dx,y+dy,z+depth]
        ],[0,1,2,0,2,3]);
        sheet('trim',[[x,y,z],[x1,y1,z],[x1,y1,z+0.17],[x,y,z+0.17]],[0,1,2,0,2,3]);
      }
      box('trim',7,8.95,z+0.07,0.037,0.88,0.06);
      box('trim',7,8.86,z+0.07,0.63,0.046,0.06);
      sheet('windowglass',[[6.70,8.55,z+0.05],[6.97,8.55,z+0.05],[6.97,8.83,z+0.05],[6.70,8.81,z+0.05]],
        [0,1,2,0,2,3]);
      continue;
    }
    xs.push(...portals.filter(p=>p.level===3).flatMap(p=>[p.x-p.width/2,p.x+p.width/2]));
    xs.sort((a,b)=>a-b);
    for(let i=0;i<xs.length-1;i++) {
      const x=xs[i], next=xs[i+1];
      const portal=portals.find(p=>p.level===3&&x<p.x+p.width/2&&next>p.x-p.width/2);
      const base=portal?9.91:8.2;
      if(Math.min(roofHeight(x,z),roofHeight(next,z))>base) {
        sheet('siding',[[x,base,z],[next,base,z],[next,roofHeight(next,z),z],[x,roofHeight(x,z),z]],[0,1,2,0,2,3]);
      }
    }
  }
  for (const [left, right, center, z] of [[0.08,4.0,2.5,0.08],[4.0,9.95,7,0.07],[0.12,13.88,7,11.93]]) {
    box('trim',(left+right)/2,8.19,z,right-left,0.17,0.12);
    for(let x=left+0.28;x<right;x+=0.43) {
      if(z<1&&x>6.61&&x<7.39) continue;
      if(z>1&&portals.some(p=>p.level===3&&Math.abs(x-p.x)<p.width/2+0.07)) continue;
      const top=roofHeight(x,z)-0.16;
      box('trim',x,(8.28+top)/2,z,0.052,top-8.28,0.075);
    }
    for (const [x0,x1] of [[left,center],[center,right]]) {
      const y0=roofHeight(x0,z)-0.10,y1=roofHeight(x1,z)-0.10;
      sheet('trim',[[x0,y0,z],[x1,y1,z],[x1,y1-0.18,z],[x0,y0-0.18,z]],[0,1,2,0,2,3]);
    }
    if(z<1&&center===7) continue;
    const rose=new THREE.Mesh(new THREE.TorusGeometry(0.39,0.046,6,16),materials.trim);
    rose.position.set(center,roofHeight(center,z)-0.95,z<1?z-0.05:z+0.05);
    scene.add(rose);
  }
  // Cap the tower bay without running the cap through the octagonal shaft.
  function halfPlane(polygon, a, b, keepInside) {
    const side = ([x,z]) => (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
    const result = [];
    for (let i=0;i<polygon.length;i++) {
      const current=polygon[i], next=polygon[(i+1)%polygon.length];
      const u=side(current), v=side(next);
      const keep = value => keepInside ? value >= 0 : value < 0;
      if (keep(u)) result.push(current);
      if (keep(u)!==keep(v)) {
        const t=u/(u-v);
        result.push(current.map((coordinate,index)=>coordinate+t*(next[index]-coordinate)));
      }
    }
    return result;
  }
  let remaining = [[10,0.125],[13.875,0.125],[13.875,4],[10,4]];
  for (let i=0;i<tower.length;i++) {
    const a=tower[i], b=tower[(i+1)%tower.length];
    const visible=halfPlane(remaining,a,b,false);
    if(visible.length>=3) {
      const vertices=visible.map(([x,z])=>[x,7.61+0.035*z,z]);
      const indices=[];
      for(let j=1;j<vertices.length-1;j++) indices.push(0,j,j+1);
      sheet('roof',vertices,indices);
    }
    remaining=halfPlane(remaining,a,b,true);
  }
  sheet('siding',[[10,7.75,4],[14,7.75,4],[14,roofHeight(14,4),4],
    [10,roofHeight(10,4),4]],[0,1,2,0,2,3]);
  rings(12,2,7.6,[[0,2],[4.4,2],[4.49,2.13]],8,'siding');
  rings(12,2,12,[[0,2.24],[0.38,1.99],[1.7,1.06],[3.5,0.025]],8,'roof');
  for(const [h,r] of [[7.65,2.09],[10.55,2.04],[11.89,2.10]]) {
    rings(12,2,h,[[0,r],[0.12,r]],8,'trim');
  }
  furnish({scene,materials,box,slab,rings,solids});
  // Furniture has simple collision volumes and leaves the door approaches clear.
  for(const [x,y,z,mat,w,h,d] of [
    
    [2.5,0.6,9.0,'wood',1.25,0.78,2.1], [12.9,0.6,8.2,'panel',0.7,0.88,2.16],
    [12,0.6,1.15,'wood',1.15,0.75,0.6], [1.85,4.3,1.7,'linen',1.4,0.55,2.0],
    [1.85,4.3,10.6,'linen',1.4,0.55,2.0], [12.4,4.3,10.5,'linen',1.4,0.55,2.0],
    [12.8,4.3,4.75,'porcelain',0.70,0.5,1.25], 
    [1.0,-2.2,2.6,'wood',1.15,1.75,0.4], [12.3,-2.2,10.9,'stone',1.3,0.55,0.95],
    [8.8,7.6,2.4,'wood',0.82,0.65,0.48]
  ]) box(mat,x,y+h/2,z,w,h,d,0,true);
  for(const [x,y,z] of [[2.55,2.44,5.91],[2.8,6.05,5.91],[12.35,2.41,5.91]]) {
    box('trim',x,y,z,0.57,0.72,0.07);
    box('paper',x,y,z-0.045,0.44,0.58,0.026);
    box('black',x,y+0.03,z-0.063,0.18,0.32,0.015);
  }
  for (let i=0;i<210;i++) {
    const x=-25+64*random(),z=-21+54*random();
    if(x>-1&&x<15&&z>-4&&z<13.8) continue;
    if(x>5.9&&x<9.0&&z<-3) continue;
    box('grass',x,0.09,z,0.035,0.18+0.20*random(),0.18+0.25*random(),6.28*random());
  }
  for(let i=0;i<33;i++) {
    const x=6.26+2.35*random(),z=-3.7-i*0.42;
    box('gravel',x,0.013,z,0.55+0.66*random(),0.023,0.30+0.32*random(),random()-0.5);
  }
  for(const [x,z] of [[-5,-3],[17,-2],[-7,10],[21,8],[4,20],[-11,15]]) {
    rings(x,z,0,[[0,0.32],[2,0.23],[4,0.13],[6,0.045]],6,'trim');
    for(let i=0;i<5;i++) {
      const a=i*2.39,y=2.3+i*0.58;
      const branch=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.10,2.55,5),materials.trim);
      const direction=new THREE.Vector3(Math.cos(a),0.84,Math.sin(a)).normalize();
      branch.position.set(x,y,z).addScaledVector(direction,1.22);
      branch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
      scene.add(branch);
    }
  }
  const unit = new THREE.BoxGeometry();
  for(const [mat,matrices] of batches) {
    const mesh=new THREE.InstancedMesh(unit,materials[mat],matrices.length);
    matrices.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
    scene.add(mesh);
  }
  for (const [mat, { vertices, indices }] of surfaces) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    scene.add(new THREE.Mesh(geometry, materials[mat]));
  }
  return { scene, solids, flights, doors };
}
