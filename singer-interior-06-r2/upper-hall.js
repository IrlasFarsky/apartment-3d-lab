import * as T from 'three';
import {createLibraryRoom} from './library-room.js';
import {REMAINING_CEILING_VISIBILITY} from './upper-remaining.js';

const I=.0254, LEVEL=4.2672;
// Main hall, HABS PA-433 sheet 2. Interior wall faces follow the accepted
// model, including the two-inch chimney return and sitting-room corner.
const inches=[[420,218],[488,218],[488,216],[560,216],[560,218],[632,218],[632,300],[642,300],[642,307],[706,307],[706,426],[420,426]];
const outline=inches.map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%outline.length].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.392323);
let offset=0;
const spans=outline.map((a,i)=>{
  const b=outline[(i+1)%outline.length],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);
  const s={a,b,length,tangent,offset,repeat,origin:a,keys:i===2?['1/stack/brick']:i===9?['1/inner/plaster','1/wall/ashlar']:['1/inner/plaster']};offset+=length;return s;
});
// All clear widths and partition planes retain the accepted plan geometry.
// A 9-foot head at each existing room/circulation opening is INFERRED.
export const UPPER_HALL_DOORS=[
  {id:'UPPER-BEDROOM-EAST',level:1,axis:0,along:[436,468],depth:[211,218],head:108,top:156,face:218,inward:1,span:0},
  {id:'UPPER-SITTING',level:1,axis:0,along:[667,703],depth:[300,307],head:108,top:156,face:307,inward:1,span:8},
  {id:'UPPER-BATH',level:1,axis:0,along:[437,469],depth:[426,438],head:108,top:156,face:426,inward:-1,span:10},
  {id:'UPPER-BEDROOM-WEST',level:1,axis:0,along:[652,688],depth:[426,443],head:108,top:156,face:426,inward:-1,span:10},
  {id:'UPPER-SIDE-PASSAGE',level:1,axis:1,along:[242,281],depth:[406,420],head:108,top:156,face:420,inward:1,span:11},
  {id:'UPPER-SERVICE-PASSAGE',level:1,axis:1,along:[344,400],depth:[406,420],head:108,top:156,face:420,inward:1,span:11}
];
// Room-side jambs continue the paper phase from the respective wall edge.
export const UPPER_HALL_SPANS=[...spans];
for(const d of UPPER_HALL_DOORS){
  const s=spans[d.span],axis=d.axis===0?0:1,other=d.axis===0?1:0,back=d.face-d.inward*(d.depth[1]-d.depth[0])/2;
  for(const u of d.along){
    const a=[0,0],b=[0,0];a[axis]=b[axis]=u*I;a[other]=d.face*I;b[other]=back*I;
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),tangent=b.map((x,j)=>(x-a[j])/length);
    const phase=s.offset+(a[0]-s.a[0])*s.tangent[0]+(a[1]-s.a[1])*s.tangent[1];
    UPPER_HALL_SPANS.push({a,b,origin:a,length,tangent,offset:phase,repeat,keys:['1/inner/plaster']});
  }
}
const num=x=>(x*I).toFixed(7);
const rect=(x0,z0,x1,z1)=>`(p.x>=${num(x0)} && p.x<=${num(x1)} && p.z>=${num(z0)} && p.z<=${num(z1)})`;
const baseInside=[rect(420,218,632,426),rect(632,300,642,426),rect(642,307,706,426),rect(488,216,560,218)];
const thresholds=UPPER_HALL_DOORS.map(d=>{
  const end=d.face-d.inward*(d.depth[1]-d.depth[0])/2,a=Math.min(end,d.face),b=Math.max(end,d.face);
  return d.axis===0?rect(d.along[0],a,d.along[1],b):rect(a,d.along[0],b,d.along[1]);
});
const inside='('+baseInside.join(' || ')+')',floorZone='('+[...baseInside,...thresholds].join(' || ')+')';
const casingWidth=.055,exclusions={};
for(const d of UPPER_HALL_DOORS)(exclusions[d.span]??=[]).push([d.along[0]*I-casingWidth,d.along[1]*I+casingWidth]);
const spec={name:'Upper hall',mask:9,uniform:'upperHallMap',outline,spans,repeat,wallShader:' ',floorShader:' ',inside:'false',thresholds:[],exclusions,
  doors:UPPER_HALL_DOORS.map(d=>({axis:d.axis,face:d.face*I,inward:d.inward,along:d.along.map(n=>n*I)})),
  fixture:[580*I,3.9624,376*I],power:33,range:6.4,casingWidth,casingDepth:.018};

export function upperHallLightZone(p){return p.y>=LEVEL+.4&&p.y<8.2296&&p.x>=420*I&&p.x<=706*I&&p.z>=216*I&&p.z<=426*I;}
export function createUpperHall(renderer,hallFinish){
  const room=createLibraryRoom(renderer,hallFinish.oakMap,spec);
  // Reuse the exact hall wallpaper at the same physical repeat, on only
  // the measured upper hall wall faces. All other level-1 materials retain
  // their source settings. The existing slab itself receives the floor finish.
  room.finish=(key,mat)=>{
    const walls=['1/inner/plaster','1/wall/ashlar','1/stack/brick'].includes(key),floor=key==='1/deck/floor',ceiling=key==='attic-ceiling',reveal=key==='1/wall/ashlar'||key==='1/frame/trim';
    if(!walls&&!floor&&!ceiling&&!reveal)return;
    const previous=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>priorKey+'-upper-hall-'+key;
    mat.onBeforeCompile=shader=>{
      previous.call(mat,shader);
      shader.vertexShader='varying vec3 vUpperLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUpperLocal=position;');
      shader.fragmentShader='varying vec3 vUpperLocal;\n'+shader.fragmentShader;
      let code='vec3 p=vUpperLocal;';
      if(walls){
        shader.uniforms.upperPaperMap={value:hallFinish.wallpaperMap};
        shader.vertexShader='attribute vec3 hallPaper;\nvarying vec3 vUpperPaper;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUpperPaper=hallPaper;');
        shader.fragmentShader='uniform sampler2D upperPaperMap;\nvarying vec3 vUpperPaper;\n'+shader.fragmentShader;
        code+='if(vUpperPaper.z>.5 && vUpperPaper.z<1.5) diffuseColor.rgb=texture2D(upperPaperMap,vUpperPaper.xy).rgb;';
      }else if(floor){
        code+=`if(abs(p.y)<.001 && ${floorZone}){vec2 board=p.xz/vec2(.1524,1.8288);board.y+=mod(floor(board.x),3.0)/3.0;vec2 f=fract(board);float tone=fract(sin(dot(floor(board),vec2(12.9898,78.233)))*43758.5453);float grain=.014*sin(f.x*75.4+sin(p.z*8.0));vec3 wood=mix(vec3(.16,.092,.057),vec3(.31,.185,.108),tone)+grain;diffuseColor.rgb=mix(vec3(.075,.04,.025),wood,smoothstep(.004,.015,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))));} vec3 surface=normalize(cross(dFdx(p),dFdy(p))); if(abs(surface.y)<.1 && p.y>=-.305 && p.y<=.001 && ${inside}) diffuseColor.rgb=vec3(.22,.12,.064);`;
        shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nif(abs(vUpperLocal.y)<.001){vec3 p=vUpperLocal;if(${floorZone})roughnessFactor=.48;}`);
      }else if(ceiling)code+=`if(${inside}) diffuseColor.rgb=vec3(.83,.735,.598);`;
      if(floor)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','{'+code+'}\n#include <roughnessmap_fragment>');
      else shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{'+code+'}');
      if(ceiling||reveal){
        // The hall lamp lies in both convex subrectangles of the hall; its
        // direct ray to their ceilings is unobstructed. Keep all other
        // lights' shadows, and the lamp's shadows on other receivers.
        const local=ceiling?`vec3 p=vUpperLocal; bool ownCeiling=${inside}; bool bedroomCeiling=p.x>=2.8956 && p.x<=7.9248 && p.z>=2.8956 && p.z<=8.0772; bool bedroomTwoCeiling=p.x>=10.668 && p.x<=16.0528 && p.z>=-.2032 && p.z<=5.3594;`:
          `vec3 p=vUpperLocal; bool upperReveal=p.y>=.88 && p.y<=3.35 && p.x>=17.9323 && p.x<=18.2373 && abs(p.z-9.4742)<=.61; upperReveal=upperReveal || (p.y>=.65 && p.y<=3.35 && ((abs(p.x-5.4864)<=.99 && p.z>=2.5907 && p.z<=2.896) || (abs(p.z-5.4864)<=.99 && p.x>=2.5907 && p.x<=2.896))); upperReveal=upperReveal || (p.y>=.795 && p.y<=3.35 && abs(p.x-13.3604)<=1.05 && p.z>=-.572 && p.z<=-.2031); upperReveal=upperReveal || (p.y>=.60 && p.y<=3.35 && ((p.x>=.18 && p.x<=.610 && abs(p.z-13.2588)<=.68) || (p.z>=15.6971 && p.z<=16.0 && p.x>=.8 && p.x<=9.7) || (p.z>=17.5513 && p.z<=17.88 && p.x>=10.8 && p.x<=17.8) || (p.x>=17.9323 && p.x<=18.24 && p.z>=12.1 && p.z<=17.0) || (p.x>=22.1487 && p.x<=22.46 && abs(p.z-4.1148)<=1.0) || (p.z>=.29 && p.z<=.61 && abs(p.x-19.4056)<=1.05) || (p.z>=2.5907 && p.z<=2.896 && abs(p.x-9.3218)<=.61) || (p.x>=2.5907 && p.x<=2.896 && abs(p.z-9.271)<=.61)));`;
        let lights=T.ShaderChunk.lights_fragment_begin;
        if(ceiling)lights=lights.replace('directLight.visible && receiveShadow ) ? getPointShadow','directLight.visible && receiveShadow && !((ownCeiling && distance(pointLight.position,(viewMatrix*vec4(14.732,7.1796,9.5504,1.0)).xyz)<.002) || (bedroomCeiling && distance(pointLight.position,(viewMatrix*vec4(5.4102,7.1796,5.4864,1.0)).xyz)<.002) || (bedroomTwoCeiling && distance(pointLight.position,(viewMatrix*vec4(13.3604,7.1796,2.6416,1.0)).xyz)<.002) || '+REMAINING_CEILING_VISIBILITY+') ) ? getPointShadow');
        else lights=lights.replaceAll('pointLightShadow.shadowBias','(pointLightShadow.shadowBias - (upperReveal ? .028 : 0.0))').replaceAll('directionalLightShadow.shadowBias','(directionalLightShadow.shadowBias - (upperReveal ? .00065 : 0.0))');
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',local+'\n'+lights);
      }
    };
  };
  // Floor material shares the first-floor ceiling shader; apply our floor
  // color after the existing upper/underside branches, never to y=-12 in.
  return room;
}

