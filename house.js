import * as THREE from 'three';

export function createHouse() {
  const house = new THREE.Group();
  const palette = {
    siding: 0x777268, weathered: 0x625e54, trim: 0x494138, roof: 0x34353a,
    glass: 0x20262b, boards: 0x776451, stone: 0x55514e, brick: 0x635049,
    door: 0x393e39
  };
  const materials = Object.fromEntries(Object.entries(palette).map(([name, color]) =>
    [name, new THREE.MeshLambertMaterial({ color })]
  ));
  const boxes = new Map();

  function box(material, width, height, depth, x, y, z, tilt = 0, turn = 0) {
    if (!boxes.has(material)) boxes.set(material, []);
    const part = new THREE.Object3D();
    part.position.set(x, y, z);
    part.scale.set(width, height, depth);
    part.rotation.set(0, turn, tilt, 'YXZ');
    part.updateMatrix();
    boxes.get(material).push(part.matrix);
  }

  function gable(x, y, z, width, rise, depth, turn = 0) {
    const profile = new THREE.Shape();
    profile.moveTo(-width / 2, 0);
    profile.lineTo(width / 2, 0);
    profile.lineTo(0, rise);
    profile.closePath();
    const geometry = new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: false });
    geometry.translate(0, 0, -depth / 2);
    const attic = new THREE.Mesh(geometry, materials.siding);
    attic.position.set(x, y, z);
    attic.rotation.y = turn;
    house.add(attic);

    const span = (width + 0.6) / 2;
    const angle = Math.atan2(rise, width / 2);
    for (const side of [-1, 1]) {
      box('roof', span / Math.cos(angle) + 0.08, 0.2, depth + 0.65,
        x + Math.cos(turn) * side * span / 2, y + rise - span * Math.tan(angle) / 2,
        z - Math.sin(turn) * side * span / 2, -side * angle, turn);
    }
  }

  function windowAt(x, y, z, width, height, turn = 0, boarded = false) {
    function piece(material, w, h, dx, dy, offset, tilt = 0) {
      box(material, w, h, 0.09, x + dx * Math.cos(turn) + offset * Math.sin(turn),
        y + dy, z - dx * Math.sin(turn) + offset * Math.cos(turn), tilt, turn);
    }
    piece('trim', width + 0.24, height + 0.22, 0, 0, 0.03);
    piece('glass', width, height, 0, 0, 0.085);
    piece('trim', 0.065, height, 0, 0, 0.14);
    piece('trim', width, 0.075, 0, 0.08, 0.14);
    piece('trim', width + 0.36, 0.11, 0, -height / 2 - 0.12, 0.15);
    if (boarded) {
      piece('boards', width + 0.3, 0.19, 0, 0.23, 0.22, 0.18);
      piece('weathered', width + 0.25, 0.18, 0.02, -0.24, 0.24, -0.13);
    }
  }

  box('stone', 8.4, 0.63, 6.4, 0, 0.315, 0);
  box('siding', 8, 5.55, 6, 0, 3.405, 0);
  box('siding', 2.85, 5.55, 1.15, -2.35, 3.405, 3.48);
  for (let row = 0; row < 22; row++) {
    const y = 0.68 + row * 0.25;
    const material = row % 5 === 1 ? 'boards' : 'weathered';
    box(material, 8.05, 0.028, 6.055, 0, y, 0);
    box(material, 2.88, 0.028, 1.18, -2.35, y, 3.48);
  }
  box('trim', 8.18, 0.15, 6.18, 0, 3.36, 0);
  box('trim', 8.22, 0.17, 6.22, 0, 6.12, 0);
  gable(0, 6.18, 0, 8, 3.35, 6);
  gable(-2.35, 6.13, 2.08, 3.05, 2.35, 4);
  windowAt(-2.35, 7.07, 4.085, 0.65, 0.85);
  windowAt(0, 7.42, -3.015, 0.7, 0.95, Math.PI);
  box('brick', 0.72, 2.75, 0.8, 1.62, 8.05, -1.02);
  box('stone', 0.94, 0.17, 1.02, 1.62, 9.48, -1.02);

  for (const y of [2.03, 4.83]) {
    windowAt(-2.35, y, 4.055, 1.17, 1.62, 0, y < 3);
    windowAt(2.42, y, 3.012, 0.99, 1.52, 0, y < 3);
    for (const x of [-2.28, 2.28]) {
      windowAt(x, y, -3.012, 0.96, 1.48, Math.PI, x > 0);
    }
    for (const side of [-1, 1]) {
      for (const z of [-1.52, 1.42]) {
        windowAt(side * 4.012, y, z, 0.94, 1.54, side * Math.PI / 2, side * z < 0);
      }
    }
  }
  windowAt(0.45, 4.83, 3.012, 0.91, 1.52);

  box('trim', 1.32, 2.38, 0.18, 0.53, 1.8, 3.09);
  box('door', 1.04, 2.18, 0.14, 0.53, 1.72, 3.19);
  for (const y of [1.32, 2.16]) box('trim', 0.76, 0.58, 0.045, 0.53, y, 3.27);
  box('boards', 0.09, 0.09, 0.075, 0.91, 1.65, 3.31);

  box('stone', 4.9, 0.55, 1.95, 1.55, 0.275, 4);
  box('boards', 4.98, 0.12, 2.03, 1.55, 0.59, 4);
  for (let step = 0; step < 3; step++) {
    const height = 0.48 - step * 0.16;
    box('stone', 1.6 + step * 0.14, height, 0.42, 0.52, height / 2, 5.12 + step * 0.37);
  }
  box('roof', 2.37, 0.2, 5.12, 1.55, 3.27, 4.03, 0.18, Math.PI / 2);
  box('trim', 5.05, 0.16, 0.18, 1.55, 3.02, 5);
  for (const x of [-0.73, 1.54, 3.83]) {
    box('trim', 0.19, 2.39, 0.19, x, 1.82, 4.93, x > 3 ? 0.035 : 0);
    box('boards', 0.29, 0.14, 0.29, x, 2.91, 4.93);
  }
  box('trim', 2.26, 0.12, 0.15, 2.68, 1.45, 4.93);
  for (const x of [1.9, 2.21, 2.84, 3.15, 3.46]) {
    box('boards', 0.09, 0.8, 0.09, x, 1.04, 4.93, x === 2.21 ? 0.13 : 0);
  }

  const unitBox = new THREE.BoxGeometry();
  for (const [material, matrices] of boxes) {
    const mesh = new THREE.InstancedMesh(unitBox, materials[material], matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    house.add(mesh);
  }
  return house;
}
