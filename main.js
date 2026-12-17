import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createHouse } from './house.js';

const viewport = document.querySelector('#scene');
const fps = document.querySelector('#fps');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x636e7b);

const renderer = new THREE.WebGLRenderer({ antialias: true });
viewport.append(renderer.domElement);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 240);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4, 0);
controls.enablePan = false;
controls.minDistance = 11;
controls.maxDistance = 48;
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI / 2 + 0.04;
controls.touches.ONE = THREE.TOUCH.ROTATE;
controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;

scene.add(new THREE.HemisphereLight(0xdce9ff, 0x877860, 1.65));
const sun = new THREE.DirectionalLight(0xffe6c6, 2.0);
sun.position.set(-7, 13, 8);
scene.add(sun, createHouse());

const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200),
  new THREE.MeshLambertMaterial({ color: 0x42463a }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

let framing = 1;
function resize() {
  const { clientWidth: width, clientHeight: height } = viewport;
  camera.aspect = width / Math.max(height, 1);
  const nextFraming = Math.max(1, 0.92 / Math.max(camera.aspect, 0.2));
  if (camera.position.lengthSq() === 0) camera.position.set(13, 8.8, 18);
  camera.position.sub(controls.target).multiplyScalar(nextFraming / framing).add(controls.target);
  framing = nextFraming;
  controls.maxDistance = Math.max(48, 25 * framing);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height, false);
  controls.update();
}
window.addEventListener('resize', resize);
resize();

let frames = 0;
let sampleStart = performance.now();
document.addEventListener('visibilitychange', () => {
  frames = 0;
  sampleStart = performance.now();
});
renderer.render(scene, camera);
document.querySelector('#status').hidden = true;
renderer.setAnimationLoop(now => {
  renderer.render(scene, camera);
  frames++;
  const elapsed = now - sampleStart;
  if (elapsed >= 750) {
    fps.textContent = Math.round(frames * 1000 / elapsed) + ' FPS';
    frames = 0;
    sampleStart = now;
  }
});
