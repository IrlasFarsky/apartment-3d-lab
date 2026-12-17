import * as THREE from 'three';
import { createWorld } from './world.js';
import { targetDoor } from './interactions.js';
import { createWalker } from './walk.js';
import { levels, player, rooms, spawn } from './layout.js';

const viewport = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x626671);
scene.fog = new THREE.FogExp2(0x626671,0.023);
const camera = new THREE.PerspectiveCamera(69,1,0.045,112);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
renderer.setClearColor(scene.background);
viewport.append(renderer.domElement);
const canvas = renderer.domElement;
const world = createWorld();
scene.add(world.scene);
scene.add(new THREE.HemisphereLight(0xd0d8ed,0x867659,1.18));
const sun = new THREE.DirectionalLight(0xffdfb8,1.30);
sun.position.set(-16,22,-12);
scene.add(sun);
const lamp = new THREE.PointLight(0xffdfaa,16,12,2);
camera.add(lamp);
scene.add(camera);

const quality = document.querySelector('#quality');
const coarse = matchMedia('(any-pointer: coarse)');
let economy = coarse.matches;
function resize() {
  const width=viewport.clientWidth, height=Math.max(1,viewport.clientHeight);
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,economy ? 1 : 1.5));
  renderer.setSize(width,height,false);
  quality.setAttribute('aria-pressed',String(economy));
}
quality.onclick = () => { economy=!economy; resize(); };
window.addEventListener('resize',resize);
resize();

let yaw=Math.PI, pitch=0.16, walker=createWalker(world.solids,spawn);
document.querySelector('#reset').onclick = () => {
  yaw=Math.PI; pitch=0.16; walker=createWalker(world.solids,spawn);
};
const action=document.querySelector('#action');
const hint=document.querySelector('#hint');
function interact() { targetDoor(world.doors,walker.body,yaw)?.toggle(); }
action.addEventListener('pointerup',event => {
  if(event.pointerType==='touch') interact();
});
action.addEventListener('click',event => {
  if(event.pointerType!=='touch') interact();
});
window.addEventListener('keydown',e => {
  if(e.code==='KeyE'&&!e.repeat) interact();
});
const keys = new Set();
const moves = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
window.addEventListener('keydown',e => {
  if (!moves.has(e.code)) return;
  e.preventDefault();
  keys.add(e.code);
});
window.addEventListener('keyup',e => keys.delete(e.code));
function bindDrag(element, update, finish = () => {}) {
  let active, lastX, lastY;
  element.addEventListener('pointerdown',e => {
    if (active !== undefined || e.button !== 0) return;
    active=e.pointerId;
    lastX=e.clientX;
    lastY=e.clientY;
    element.setPointerCapture(active);
    update(e,0,0);
  });
  element.addEventListener('pointermove',e => {
    if (e.pointerId !== active) return;
    update(e,e.clientX-lastX,e.clientY-lastY);
    lastX=e.clientX;
    lastY=e.clientY;
  });
  element.addEventListener('lostpointercapture',e => {
    if (e.pointerId !== active) return;
    active=undefined;
    finish();
  });
}
bindDrag(canvas,(_event,dx,dy) => {
  yaw-=dx*0.004;
  pitch=THREE.MathUtils.clamp(pitch-dy*0.004,-1.47,1.47);
});
const stick=document.querySelector('#stick'), knob=stick.firstElementChild;
let stickX=0, stickY=0;
function clearStick() {
  stickX=stickY=0;
  knob.style.transform='';
}
bindDrag(stick,e => {
  const rect=stick.getBoundingClientRect();
  const x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2;
  const scale=Math.max(40,Math.hypot(x,y));
  stickX=x/scale;
  stickY=-y/scale;
  knob.style.transform='translate('+stickX*40+'px,'+(-stickY)*40+'px)';
},clearStick);
window.addEventListener('blur',() => { keys.clear(); clearStick(); });
if(coarse.matches) hint.textContent='Джойстик для движения · ведите пальцем по сцене для обзора';

const area=document.querySelector('#location');
const fps=document.querySelector('#fps');
let last=performance.now(), sample=last, frames=0, accumulator=0;
const interval=1/120;
function update() {
  let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+stickY;
  let right=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+stickX;
  const norm=Math.max(1,Math.hypot(forward,right));
  forward*=3.1*interval/norm;
  right*=3.1*interval/norm;
  for(const door of world.doors) door.update(interval,walker.body);
  walker.move(-Math.sin(yaw)*forward+Math.cos(yaw)*right,-Math.cos(yaw)*forward-Math.sin(yaw)*right,interval);
}
function frame(now) {
  accumulator+=Math.min(0.06,Math.max(0,(now-last)/1000));
  last=now;
  while(accumulator>=interval) {
    update();
    accumulator-=interval;
  }
  const {x,y,z}=walker.body;
  const available=targetDoor(world.doors,walker.body,yaw);
  action.classList.toggle('available',Boolean(available&&!available.hidden));
  camera.position.set(x,y+player.eye,z);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  const level=levels.findIndex(h=>Math.abs(h-y)<0.22);
  const room=rooms.find(([,index,x0,x1,z0,z1])=>index===level&&x>x0&&x<x1&&z>z0&&z<z1);
  const hiddenZone=x>0&&x<11.2&&z>11.8&&z<19.2;
  const name=hiddenZone?'':room?.[0] ?? (x>0&&x<14&&z>0&&z<12?'Лестница':'Участок');
  if (area.textContent!==name) area.textContent=name;
  renderer.render(scene,camera);
  frames++;
  if(now-sample>=750) {
    fps.textContent=Math.round(frames*1000/(now-sample))+' FPS';
    frames=0;
    sample=now;
  }
}
document.querySelector('#status').hidden=true;
renderer.setAnimationLoop(frame);
if (new URLSearchParams(location.search).has('test')) {
  const { runTests } = await import('./tests.js');
  const report = document.querySelector('#diagnostics');
  report.hidden = false;
  window.stageDiagnostics = () => ({
    ...walker.body, yaw, pitch, fps:fps.textContent, calls:renderer.info.render.calls,
    triangles:renderer.info.render.triangles, economy,
    atticOpen:world.doors.find(door=>door.id==='attic').open,
    target:targetDoor(world.doors,walker.body,yaw)?.id
  });
  window.stageTestPose=(position,heading) => {
    walker=createWalker(world.solids,position);
    yaw=heading;
  };
  frame(performance.now());
  report.textContent = runTests(world).join('\n') + '\nWebGL · ' +
    renderer.info.render.calls + ' вызовов / ' + renderer.info.render.triangles + ' треугольников';
}
