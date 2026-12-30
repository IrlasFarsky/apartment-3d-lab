import * as T from 'three';
import {createLibraryRoom} from './library-room.js';

const I=.0254;
// Sheet 1, GUEST ROOM: 16'6" × 17'0", two 5'6" window groups.
// These interior faces and the two passage widths are already in the model.
const outline=[[114,114],[312,114],[312,318],[114,318]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%4].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
export const GUEST_PAPER_SPANS=outline.map((a,i)=>{
  const b=outline[(i+1)%4],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);
  const span={a,b,length,tangent,offset,repeat,mask:3};offset+=length;return span;
});

export const GUEST_DOORS=[
  {id:'GUEST-PASSAGE',level:0,axis:1,along:[205,241],depth:[312,322],head:108,top:156},
  {id:'GUEST-HALL',level:0,axis:0,along:[133,163],depth:[318,328],head:108,top:156}
];

const rect=(x0,z0,x1,z1)=>`(vLivingLocal.x>=${(x0*I).toFixed(7)} && vLivingLocal.x<=${(x1*I).toFixed(7)} && vLivingLocal.z>=${(z0*I).toFixed(7)} && vLivingLocal.z<=${(z1*I).toFixed(7)})`;
const spec={
  name:'Guest room',mask:3,uniform:'guestMap',outline,spans:GUEST_PAPER_SPANS,repeat,
  palette:{base:'#56777c',line:'#d0b886',leaf:'#a0b4a9',dark:'#183b4014',light:'#dbcd9c17'},
  inside:rect(114,114,312,318),
  thresholds:[rect(312,205,317,241),rect(133,318,163,323)],
  exclusions:{1:[[205*I-.055,241*I+.055]],2:[[133*I-.055,163*I+.055]]},
  doors:[{axis:1,face:312*I,inward:-1,along:[205*I,241*I]},
    {axis:0,face:318*I,inward:-1,along:[133*I,163*I]}],
  fixture:[213*I,3.9624,216*I],power:24,range:5.2
};

export function createGuestRoom(renderer,oakMap,additionalReveal='false'){
  const room=createLibraryRoom(renderer,oakMap,spec);
  const finish=room.finish;
  room.finish=(key,material)=>{
    finish(key,material);
    if(key!=='0/wall/ashlar'&&key!=='0/frame/trim')return;
    // At grazing incidence the low-resolution shadow maps self-shadow the
    // newly splayed stone soffit/sill. Restrict receiver bias to the two
    // existing 24-inch-thick window reveals; other rooms and light settings
    // use exactly the previous shader path.
    const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>priorKey+'-guest-reveal-shadow';
    material.onBeforeCompile=shader=>{
      previous.call(material,shader);
      shader.vertexShader='varying vec3 vGuestShadowLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGuestShadowLocal=position;');
      const local=`vec3 gp=vGuestShadowLocal;
        bool guestReveal=(gp.y>=.85 && gp.y<=3.05 &&
          ((abs(gp.x-5.4864)<=.99 && gp.z>=2.5907 && gp.z<=2.896) ||
           (abs(gp.z-5.4864)<=.99 && gp.x>=2.5907 && gp.x<=2.896))) || ${additionalReveal};`;
      const lights=T.ShaderChunk.lights_fragment_begin
        .replaceAll('directionalLightShadow.shadowBias','(directionalLightShadow.shadowBias - (guestReveal ? .00065 : 0.0))')
        .replaceAll('pointLightShadow.shadowBias','(pointLightShadow.shadowBias - (guestReveal ? .025 : 0.0))');
      shader.fragmentShader='varying vec3 vGuestShadowLocal;\n'+shader.fragmentShader.replace('#include <lights_fragment_begin>',local+'\n'+lights);
    };
  };
  return room;
}
