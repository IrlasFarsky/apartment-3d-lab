import {createLibraryRoom} from './library-room.js';
import {map,paper} from './living-room.js';
const I=.0254;
// Sheet 2: north-east BEDROOM, 16'6" × 17'0", two four-light windows.
const outline=[[114,114],[312,114],[312,318],[114,318]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%4].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
const spans=outline.map((a,i)=>{const b=outline[(i+1)%4],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);const s={a,b,origin:a,length,tangent,offset,repeat,mask:2,keys:['1/inner/plaster','1/wall/ashlar']};offset+=length;return s;});
export const BEDROOM_ONE_DOOR={id:'BEDROOM-1-PASSAGE',level:1,axis:1,along:[244,280],depth:[312,322],head:108,top:156};
export const BEDROOM_ONE_SPANS=[...spans];
for(const z of BEDROOM_ONE_DOOR.along){const a=[312*I,z*I],b=[317*I,z*I];BEDROOM_ONE_SPANS.push({a,b,origin:a,length:5*I,tangent:[1,0],offset:spans[1].offset+(z-114)*I,repeat,mask:2,keys:['1/inner/plaster']});}
const rect=(x0,z0,x1,z1)=>`(p.x>=${(x0*I).toFixed(7)} && p.x<=${(x1*I).toFixed(7)} && p.z>=${(z0*I).toFixed(7)} && p.z<=${(z1*I).toFixed(7)})`;
export const BEDROOM_ONE_INSIDE=rect(114,114,312,318);
const floorZone=`(${BEDROOM_ONE_INSIDE} || ${rect(312,244,317,280)})`;
const spec={name:'Bedroom 1',mask:2,uniform:'bedroomOneMap',outline,spans,repeat,wallShader:' ',floorShader:' ',inside:'false',thresholds:[],exclusions:{1:[[244*I-.055,280*I+.055]]},doors:[{axis:1,face:312*I,inward:-1,along:[244*I,280*I]}],fixture:[213*I,3.9624,216*I],power:27,range:5.7};
export function bedroomOneLightZone(p){return p.y>=4.2672+.4&&p.y<8.2296&&p.x>=114*I&&p.x<=312*I&&p.z>=114*I&&p.z<=318*I;}
export function createBedroomOne(renderer,hallFinish){
  const room=createLibraryRoom(renderer,hallFinish.oakMap,spec);
  const wallpaper=map(renderer,ctx=>paper(ctx,{base:'#8798a0',line:'#d0d5cc',leaf:'#aebfb9',dark:'#334b5b13',light:'#e5e3d71b'}));
  room.finish=(key,mat)=>{
    const walls=['1/inner/plaster','1/wall/ashlar'].includes(key),floor=key==='1/deck/floor',ceiling=key==='attic-ceiling';if(!walls&&!floor&&!ceiling)return;
    const previous=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>priorKey+'-bedroom-one-'+key;
    mat.onBeforeCompile=shader=>{
      previous.call(mat,shader);let code='';
      // Upper hall already provides metric local positions and paper coordinates.
      if(walls){shader.uniforms.bedroomOneMap={value:wallpaper};shader.fragmentShader='uniform sampler2D bedroomOneMap;\n'+shader.fragmentShader;code='if(vUpperPaper.z>1.5 && vUpperPaper.z<2.5) diffuseColor.rgb=texture2D(bedroomOneMap,vUpperPaper.xy).rgb;';}
      else if(floor)code=`if(abs(vUpperLocal.y)<.001){vec3 p=vUpperLocal;if(${floorZone}){vec2 board=p.xz/vec2(.145,1.52);board.y+=mod(floor(board.x),3.0)/3.0;vec2 f=fract(board);float tone=fract(sin(dot(floor(board),vec2(12.9898,78.233)))*43758.5453);float grain=.011*sin(f.x*62.8+sin(p.z*8.0));vec3 wood=mix(vec3(.26,.17,.10),vec3(.39,.27,.16),tone)+grain;diffuseColor.rgb=mix(vec3(.12,.075,.04),wood,smoothstep(.005,.017,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))));}}`;
      else code=`{vec3 p=vUpperLocal;if(${BEDROOM_ONE_INSIDE}) diffuseColor.rgb=vec3(.86,.80,.69);}`;
      shader.fragmentShader=shader.fragmentShader.replace(floor?'#include <roughnessmap_fragment>':'#include <color_fragment>',m=>floor?code+'\n'+m:m+'\n'+code);
    };
  };return room;
}
