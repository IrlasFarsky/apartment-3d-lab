import {createLibraryRoom} from './library-room.js';

const I=.0254;
// Existing accepted vault: sheet 1 labels the windowless cell behind the
// dining room and depicts its two door arcs. The room dimensions are graphic
// estimates; do not move the masonry or reconstruct unspecified door leaves.
const outline=[[473,448],[497,448],[497,489],[473,489]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%outline.length].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
const span=(a,b)=>{
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),tangent=b.map((x,j)=>(x-a[j])/length);
  const s={a,b,length,tangent,offset,repeat,mask:8};offset+=length;return s;
};
const spans=outline.map((a,i)=>span(a,outline[(i+1)%outline.length]));
export const VAULT_PAPER_SPANS=[...spans,span([497*I,458*I],[504*I,458*I]),span([504*I,481*I],[497*I,481*I])];
const num=x=>(x*I).toFixed(7);
const rect=(x0,z0,x1,z1)=>`(vLivingLocal.x>=${num(x0)} && vLivingLocal.x<=${num(x1)} && vLivingLocal.z>=${num(z0)} && vLivingLocal.z<=${num(z1)})`;
const spec={
  name:'Vault',mask:8,uniform:'vaultMap',outline,spans,repeat,
  // Restrained lime plaster and a flush darker painted dado. No projecting
  // trim: the existing 609.6 mm room is only 9.6 mm wider than the collider.
  wallShader:`float wash=sin(vLivingPaper.x*6.2831853)*cos(vLivingPaper.y*6.2831853); vec3 lime=vec3(.69,.66,.57)*(1.0+.01*wash); diffuseColor.rgb=mix(vec3(.39,.405,.38),lime,step(.11,vLivingLocal.y));`,
  floorShader:`vec2 flags=vLivingLocal.xz/vec2(.3048,.3048); vec2 f=fract(flags); float tone=fract(sin(dot(floor(flags),vec2(12.9898,78.233)))*43758.5453); float grain=.009*sin(f.x*31.4)*sin(f.y*37.7); diffuseColor.rgb=mix(vec3(.16,.15,.13),mix(vec3(.28,.26,.23),vec3(.40,.37,.31),tone)+grain,smoothstep(.008,.025,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))));`,
  utility:true,trimProfile:[],doors:[],exclusions:{},
  inside:rect(473,448,497,489),thresholds:[rect(497,458,504,481)],
  fixture:[485*I,3.9624,468.5*I],power:11,range:3.5
};
export function vaultLightZone(p){return p.x>=473*I&&p.x<=504*I&&p.z>=448*I&&p.z<=489*I&&p.y<3.9624;}
export function createVaultRoom(renderer,oakMap){
  const room=createLibraryRoom(renderer,oakMap,spec);
  room.group.userData.light.shadow.normalBias=.012;
  return room;
}
