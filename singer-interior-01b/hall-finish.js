import * as T from 'three';

// Interior faces of the existing hall, in plan inches. Positive X points south.
const hallPlan = [
  [420, 216], [632, 216], [632, 307], [850, 307], [850, 398],
  [718, 398], [706, 410], [706, 427], [420, 427]
];

// Wall run starts halfway through the opening at Y=307. Keep the hanging
// direction and the same vertical datum through every return.
const wallRun = [
  [685,307], [850,307], [850,398], [730,398], [730,410],
  [706,410], [706,427], [420,427], [420,216], [632,216],
  [632,307], [685,307]
];

function texture(renderer, size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return map;
}

function tile(ctx, size) {
  // Four courses of 152.4 mm octagons with smaller insets.
  const step = size / 4;
  const polygon = (points, color) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#706053';
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  ctx.fillStyle = '#7f6d5f';
  ctx.fillRect(0, 0, size, size);
  const corner = 0.293;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const points = [[corner,0],[1-corner,0],[1,corner],[1,1-corner],
      [1-corner,1],[corner,1],[0,1-corner],[0,corner]];
    const shape = (points, scale) => points.map(([x,y]) =>
      [step * (i + .5 + (x-.5)*scale), step * (j + .5 + (y-.5)*scale)]);
    polygon(shape(points, .984), ['#dec8a3','#e1cfad','#d5bf98','#dfc8a4'][(i+3*j)%4]);
    if ((i+j)%2 === 0) {
      polygon(shape(points, .76), '#b79972');
      polygon(shape(points, .695), '#6e2939');
      const star = Array.from({length: 16}, (_, k) => {
        const a = k*Math.PI/8, r = k%2 ? .106 : .265;
        return [.5+r*Math.cos(a),.5+r*Math.sin(a)];
      });
      polygon(shape(star, 1), '#e2c39b');
    }
  }
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
    const c = corner-.012;
    polygon([[0,-c],[c,0],[0,c],[-c,0]].map(([x,y])=>[(i+x)*step,(j+y)*step]), '#292b2d');
  }
}

function wallpaper(ctx, size) {
  ctx.fillStyle = '#601f31';
  ctx.fillRect(0, 0, size, size);
  ctx.scale(size / 512, size / 512);
  for (let x = 0; x < 512; x += 4) {
    ctx.fillStyle = x % 16 === 0 ? '#efe1ae0c' : '#1f111616';
    ctx.fillRect(x, 0, 1, 512);
  }
  function sprig(cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#ac8157';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 119); ctx.bezierCurveTo(-31, 65, 33, 5, 0, -117);
    ctx.stroke();
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.scale(sign, 1);
      ctx.beginPath();
      ctx.moveTo(2, 102); ctx.bezierCurveTo(32, 69, 100, 79, 91, 28);
      ctx.bezierCurveTo(83, -5, 42, 0, 50, 29);
      ctx.bezierCurveTo(56, 49, 80, 29, 68, 20);
      ctx.moveTo(1, 43); ctx.bezierCurveTo(36, 8, 77, -10, 70, -51);
      ctx.bezierCurveTo(65, -77, 34, -73, 34, -51);
      ctx.bezierCurveTo(35, -34, 55, -34, 54, -50);
      ctx.stroke();
      for (const [x, y, angle] of [[48, 65, -.5],[77,47,-.9],[27,19,-.7],[64,-25,-.9],[22,-73,-.6]]) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(angle);
        ctx.fillStyle = '#9b6b50';
        ctx.beginPath();
        ctx.moveTo(0,0); ctx.quadraticCurveTo(11,-15,28,0);
        ctx.quadraticCurveTo(12,9,0,0); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#b98e62';
    ctx.beginPath();
    ctx.moveTo(0,-130); ctx.quadraticCurveTo(20,-110,0,-94);
    ctx.quadraticCurveTo(-20,-110,0,-130); ctx.fill();
    ctx.restore();
  }
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    sprig(256+i*512,256+j*512);
    sprig(i*512,j*512);
  }
}

function oak(ctx, size) {
  const pixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = 2*Math.PI*x/size, v = 2*Math.PI*y/size;
    const drift = .82*Math.sin(v)+.42*Math.sin(2*v+2*u)+.25*Math.sin(3*v-u);
    const rings = Math.sin(24*u + drift) + .36*Math.sin(57*u - drift);
    const pore = Math.pow(.5+.5*Math.sin(112*u+3*drift), 8) * (1+.45*Math.sin(9*v+7*u));
    const tone = 9*rings + 5*Math.sin(5*u+.38*Math.sin(2*v)) - 12*pore;
    pixels.data.set([77+tone,43+tone*.76,27+tone*.55,255], (y*size+x)*4);
  }
  ctx.putImageData(pixels, 0, 0);
}

export function createHallFinish(renderer) {
  const maps = {
    tile: texture(renderer, 512, tile),
    wallpaper: texture(renderer, 512, wallpaper),
    oak: texture(renderer, 512, oak)
  };
  const plan = hallPlan.map(([x,z]) => `vec2(${x.toFixed(1)}, ${z.toFixed(1)})`).join(', ');
  let length = 0;
  const run = wallRun.map(([x,z], i) => {
    if (i) length += Math.hypot(x-wallRun[i-1][0], z-wallRun[i-1][1])*.0254;
    return `vec3(${x.toFixed(1)}, ${z.toFixed(1)}, ${length.toFixed(7)})`;
  }).join(', ');
  const repeats = Math.round(length/.39);
  const mask = `
varying vec3 vHallLocal;
vec2 hallPlan[${hallPlan.length}] = vec2[](${plan});
bool insideHall(vec2 p) {
  bool inside = false;
  for (int i=0, j=${hallPlan.length-1}; i<${hallPlan.length}; j=i, ++i) {
    vec2 a=hallPlan[i], b=hallPlan[j];
    if ((a.y > p.y) != (b.y > p.y)) {
      if (p.x < (b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside = !inside;
    }
  }
  return inside;
}
vec3 wallRun[${wallRun.length}] = vec3[](${run});
float wallpaperU(vec2 p, vec2 normal) {
  float nearest = 1e20;
  float arc = 0.0;
  for (int i=0; i<${wallRun.length-1}; ++i) {
    vec3 a = wallRun[i], b = wallRun[i+1];
    vec2 side = b.xy-a.xy;
    float t = clamp(dot(p-a.xy,side)/dot(side,side),0.0,1.0);
    vec2 delta = p-mix(a.xy,b.xy,t);
    // Break ties at perpendicular plaster faces using the actual surface normal.
    float score = dot(delta,delta) + .001*abs(dot(normal,normalize(side)));
    if (score < nearest) {
      nearest = score;
      arc = mix(a.z,b.z,t);
    }
  }
  return arc*${(repeats/length).toFixed(9)};
}
`;
  const styles = {
    tile: `
  if (abs(vHallLocal.y)<.001 && insideHall(planPos)) {
    diffuseColor.rgb = texture2D(hallMap, vHallLocal.xz/.6096).rgb;
  }`,
    wallpaper: `
  vec3 surface = normalize(cross(dFdx(vHallLocal), dFdy(vHallLocal)));
  vec2 inward = normalize(surface.xz + vec2(1e-8)) * .055;
  bool faceAtHall = insideHall(planPos+inward) || insideHall(planPos-inward);
  if (abs(surface.y)<.6 && faceAtHall && vHallLocal.y>.008 && vHallLocal.y<3.9623) {
    float u = wallpaperU(planPos, surface.xz);
    diffuseColor.rgb = texture2D(hallMap, vec2(u, vHallLocal.y/.46)).rgb;
  }`,
    ceiling: `
  if (abs(vHallLocal.y+.3048)<.001 && insideHall(planPos)) {
    float grain = .985 + .015*sin(155.0*vHallLocal.x)*sin(163.0*vHallLocal.z);
    diffuseColor.rgb = vec3(.83,.735,.598)*grain;
  }`,
    oak: `
  vec2 radial = vHallLocal.xz - vec2(13.3096, 8.2296);
  // Treads follow the fan. UVs in metres give long grain along each radial nosing.
  float radius = length(radial);
  float arc = atan(radial.y,radial.x)*1.8;
  vec2 uvGrain = vec2(arc/.19, radius/1.26);
  diffuseColor.rgb = texture2D(hallMap, uvGrain).rgb;
  `,
    stairEdge: `
  vec2 radial = vHallLocal.xz - vec2(13.3096, 8.2296);
  float radius = length(radial);
  float arc = atan(radial.y,radial.x)*1.8;
  bool stringer = abs(radius-2.6416)<.04 || abs(radius-.8128)<.04;
  vec2 uvGrain = stringer ? vec2((vHallLocal.y+radius)/.19, arc/1.26) : vec2(vHallLocal.y/.19, radius/1.26);
  diffuseColor.rgb = texture2D(hallMap, uvGrain).rgb;
  `,
    timber: `
  if (insideHall(planPos) && vHallLocal.y<3.9623) {
    vec3 surface = normalize(cross(dFdx(vHallLocal), dFdy(vHallLocal)));
    float u = abs(surface.x) > abs(surface.z) ? vHallLocal.z : vHallLocal.x;
    diffuseColor.rgb = texture2D(hallMap, vec2(u/.19, vHallLocal.y/1.26)).rgb;
  }`
  };
  const assignments = {
    '0/deck/floor': 'tile',
    '0/inner/plaster': 'wallpaper',
    '0/inner/trim': 'timber',
    '0/stair/tread': 'oak',
    '0/stair/edge': 'stairEdge',
    '1/deck/floor': 'ceiling'
  };
  return (key, material) => {
    const style = assignments[key];
    if (!style) return;
    const map = maps[style] ?? maps.oak;
    material.customProgramCacheKey = () => 'singer-hall-' + style;
    material.onBeforeCompile = shader => {
      shader.uniforms.hallMap = {value: map};
      shader.vertexShader = 'varying vec3 vHallLocal;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvHallLocal = position;'
      );
      shader.fragmentShader = 'uniform sampler2D hallMap;\n' + mask + shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nvec2 planPos = vHallLocal.xz / .0254;\n' + styles[style]
      );
      if (style === 'oak' || style === 'stairEdge') {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = .38;'
        );
      }
    };
  };
}

// The partition stops at 426 in and the perpendicular face starts at 427 in.
// At the stair the two edges meet in a T: a narrow fold covers the subpixel
// raster seam there. These are room-side finishes, outside the collision mesh.
export function hallCornerReturn(material) {
  const inch = .0254;
  const top = 156*inch;
  const positions = [];
  function returnFace(a,b) {
    const [x,z] = a.map(v=>v*inch);
    const [u,v] = b.map(v=>v*inch);
    positions.push(x,0,z, x,top,z, u,top,v, x,0,z, u,top,v, u,0,v);
  }
  returnFace([420,426], [420,427]);
  returnFace([420,216.06], [420.06,216]);
  returnFace([631.94,216], [632,216.06]);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry,material);
  mesh.userData.part = 'inner';
  mesh.receiveShadow = true;
  return mesh;
}
