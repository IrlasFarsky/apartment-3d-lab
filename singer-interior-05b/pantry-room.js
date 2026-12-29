import * as T from 'three';
import {createLibraryRoom} from './library-room.js';

const I=.0254;
// Sheet 1: 7'4" clear main room; the two projecting piers and window
// recess are retained at their existing plan coordinates.
const inches=[[409,503],[497,503],[497,625],[474,625],[474,642],[497,642],[497,691],[419,691],[419,642],[438,642],[438,625],[419,625],[419,618],[409,618]];
const outline=inches.map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%outline.length].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
export const PANTRY_PAPER_SPANS=outline.map((a,i)=>{
  const b=outline[(i+1)%outline.length],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);
  const span={a,b,length,tangent,offset,repeat,mask:7};offset+=length;return span;
});
const num=x=>(x*I).toFixed(7);
const rect=(x0,z0,x1,z1)=>`(vLivingLocal.x>=${num(x0)} && vLivingLocal.x<=${num(x1)} && vLivingLocal.z>=${num(z0)} && vLivingLocal.z<=${num(z1)})`;
const inside='('+[rect(409,503,497,618),rect(419,618,497,625),rect(438,625,474,642),rect(419,642,497,691)].join(' || ')+')';
const casingWidth=.045;
const spec={
  name:'Pantry',mask:7,uniform:'pantryMap',outline,spans:PANTRY_PAPER_SPANS,repeat,
  wallShader:`float wash=sin(vLivingPaper.x*6.2831853)*cos(vLivingPaper.y*6.2831853); diffuseColor.rgb=vec3(.76,.735,.64)*(1.0+.012*wash);`,
  floorShader:`vec2 board=vLivingLocal.xz/vec2(.145,.91); board.y+=mod(floor(board.x),3.0)/3.0; vec2 f=fract(board); float tone=fract(sin(dot(floor(board),vec2(12.9898,78.233)))*43758.5453); float grain=.013*sin(f.x*62.8+sin(vLivingLocal.z*9.0)); diffuseColor.rgb=mix(vec3(.18,.12,.075),mix(vec3(.28,.19,.115),vec3(.44,.33,.22),tone)+grain,smoothstep(.008,.025,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))));`,
  utility:true,trimColor:0x858676,trimProfile:[[0,0],[.016,0],[.016,.098],[.010,.11],[0,.11]],casingWidth,casingDepth:.014,
  inside,thresholds:[rect(402,562,409,598),rect(497,565,504,601)],
  exclusions:{1:[[565*I-casingWidth,601*I+casingWidth]],13:[[562*I-casingWidth,598*I+casingWidth]]},
  doors:[{axis:1,face:409*I,inward:1,along:[562*I,598*I]},{axis:1,face:497*I,inward:-1,along:[565*I,601*I]}],
  fixture:[453*I,3.9624,581*I],power:18,range:3.6
};
export const PANTRY_REVEAL_ZONE=`(gp.y>=.98 && gp.y<=3.35 && abs(gp.x-11.8491)<=.61 && gp.z>=17.5513 && gp.z<=17.8563)`;
export function pantryLightZone(p){return p.x>=409*I-.15&&p.x<=497*I+.15&&p.z>=503*I&&p.z<=691*I;}

// The drawing labels a SIDEBOARD on the dining-room side. The pantry
// itself does not document fittings. This restrained built-in is INFERRED,
// fitted solely to the solid rear wall, clear of the two openings and window.
export function createPantryRoom(renderer,oakMap){
  const room=createLibraryRoom(renderer,oakMap,spec);
  const finish=room.finish;
  room.finish=(key,material)=>{
    finish(key,material);
    if(key!=='0/inner/plaster')return;
    const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>priorKey+'-pantry-wall-shadow';
    material.onBeforeCompile=shader=>{
      previous.call(material,shader);
      // The empty vault cell is convex: its own lamp has an unobstructed
      // segment to every interior receiver (including the open throat).
      // Evaluate that known visibility directly, avoiding grazing cube-map
      // self-shadow; retain mapped shadows for all other sources/receivers.
      const vaultOwnLight='(vLivingPaper.z>7.5 && vLivingPaper.z<8.5 && distance(pointLight.position,(viewMatrix*vec4(12.319,2.9124,11.8999,1.0)).xyz)<.002)';
      const lights=T.ShaderChunk.lights_fragment_begin
        .replaceAll('pointLightShadow.shadowBias','(pointLightShadow.shadowBias - ((vLivingPaper.z>6.5 && vLivingPaper.z<7.5) ? .015 : 0.0))')
        .replace('directLight.visible && receiveShadow ) ? getPointShadow','directLight.visible && receiveShadow && !'+vaultOwnLight+' ) ? getPointShadow');
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lights);
    };
  };
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(128,256);
  for(let y=0;y<256;y++)for(let x=0;x<128;x++){
    const u=x/128,v=y/256,grain=7*Math.sin(2*Math.PI*(23*u+.13*Math.sin(2*Math.PI*v)))+4*Math.sin(2*Math.PI*(47*u+.21*Math.sin(4*Math.PI*v)))+6*Math.sin(2*Math.PI*5*u);
    const i=4*(y*128+x);image.data.set([181+grain,146+grain,99+grain,255],i);
  }
  ctx.putImageData(image,0,0);
  const pine=new T.CanvasTexture(canvas);pine.colorSpace=T.SRGBColorSpace;pine.wrapS=pine.wrapT=T.RepeatWrapping;pine.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const wood=new T.MeshStandardMaterial({color:0xffffff,map:pine,roughness:.8});
  const dark=new T.MeshStandardMaterial({color:0xd9c5a5,map:pine,roughness:.83});
  room.group.userData.light.shadow.normalBias=.012;
  const iron=new T.MeshStandardMaterial({color:0x49443a,metalness:.3,roughness:.67});
  const cabinet=new T.Group();cabinet.name='Pantry built-in — inferred';
  const left=409*I+.08,right=497*I-.08,back=503*I+.018,depth=.43,front=back+depth,mid=(left+right)/2;
  function box(name,x0,x1,y0,y1,z0,z1,material=wood,solid=true){
    const mesh=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),material);const pos=mesh.geometry.attributes.position,normal=mesh.geometry.attributes.normal,uv=mesh.geometry.attributes.uv;
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      if(y1-y0>x1-x0 && Math.abs(normal.getY(i))<.5)uv.setXY(i,(Math.abs(normal.getX(i))>.5?z:x)/.19,y/1.26);
      else uv.setXY(i,(Math.abs(normal.getY(i))>.5?z:y)/.19,x/1.26);
    }
    mesh.name=name;mesh.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);mesh.castShadow=mesh.receiveShadow=true;cabinet.add(mesh);
    if(solid){const proxy=mesh.clone();proxy.visible=false;proxy.userData={part:'inner',collisionOnly:true};room.collisions.add(proxy);}return mesh;
  }
  box('Recessed plinth',left,right,0,.09,back,front-.04,dark);
  for(const x of [left,mid-.012,right-.024])box('Vertical stile',x,x+.024,.09,2.38,back,front);
  box('Back',left+.024,right-.024,.09,2.38,back,back+.018,dark);
  box('Worktop',left,right,.86,.898,back,front+.018);
  box('Top board',left,right,2.38,2.41,back,front);
  for(const y of [1.32,1.75,2.12])box('Open shelf',left+.024,right-.024,y,y+.024,back+.018,front-.04);
  for(const [a,b] of [[left+.028,mid-.016],[mid+.016,right-.028]]){
    box('Lower cupboard door',a,b,.105,.854,front-.019,front,wood);
    box('Recessed panel',a+.055,b-.055,.17,.79,front,front+.006,dark);
    box('Iron pull',b-.095,b-.065,.46,.49,front+.006,front+.035,iron);
  }
  room.group.add(cabinet);room.group.userData.cabinet={left,right,back,front:front+.035,height:2.41};
  return room;
}
