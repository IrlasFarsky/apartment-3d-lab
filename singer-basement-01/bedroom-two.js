import {createLibraryRoom} from './library-room.js';
import {map,paper} from './living-room.js';
const I=.0254;
// Sheet 2: east BEDROOM, 17'8" × 18'8" on plan, one twin arch and fireplace.
const outline=[[420,-8],[632,-8],[632,211],[420,211]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%4].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
const spans=outline.map((a,i)=>{const b=outline[(i+1)%4],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);const s={a,b,origin:a,length,tangent,offset,repeat,mask:3,keys:['1/inner/plaster','1/wall/ashlar']};offset+=length;return s;});
export const BEDROOM_TWO_DOORS=[
 {id:'BEDROOM-2-BATH',level:1,axis:1,along:[155,187],depth:[406,420],head:108,top:156,face:420,inward:1,span:3},
 {id:'BEDROOM-2-SITTING',level:1,axis:1,along:[65,97],depth:[632,642],head:108,top:156,face:632,inward:-1,span:1},
 {id:'UPPER-BEDROOM-EAST',level:1,axis:0,along:[436,468],depth:[211,218],head:108,top:156,face:211,inward:-1,span:2}
];
export const BEDROOM_TWO_SPANS=[...spans];
for(const d of BEDROOM_TWO_DOORS){const s=spans[d.span],axis=d.axis===0?0:1,other=1-axis,back=d.face-d.inward*(d.depth[1]-d.depth[0])/2;for(const u of d.along){const a=[0,0],b=[0,0];a[axis]=b[axis]=u*I;a[other]=d.face*I;b[other]=back*I;const length=Math.hypot(b[0]-a[0],b[1]-a[1]),tangent=b.map((x,j)=>(x-a[j])/length);BEDROOM_TWO_SPANS.push({a,b,origin:a,length,tangent,offset:s.offset+(a[0]-s.a[0])*s.tangent[0]+(a[1]-s.a[1])*s.tangent[1],repeat,mask:3,keys:['1/inner/plaster']});}}
const rect=(x0,z0,x1,z1)=>`(p.x>=${(x0*I).toFixed(7)} && p.x<=${(x1*I).toFixed(7)} && p.z>=${(z0*I).toFixed(7)} && p.z<=${(z1*I).toFixed(7)})`;
export const BEDROOM_TWO_INSIDE=rect(420,-8,632,211);
const floorZone=`(${BEDROOM_TWO_INSIDE} || ${rect(413,155,420,187)} || ${rect(632,65,637,97)} || ${rect(436,211,468,214.5)})`;
const spec={name:'Bedroom 2',mask:3,uniform:'bedroomTwoMap',outline,spans,repeat,wallShader:' ',floorShader:' ',inside:'false',thresholds:[],exclusions:{1:[[65*I-.055,97*I+.055]],2:[[436*I-.055,468*I+.055],[488*I,560*I]],3:[[155*I-.055,187*I+.055]]},doors:BEDROOM_TWO_DOORS.map(d=>({axis:d.axis,face:d.face*I,inward:d.inward,along:d.along.map(n=>n*I)})),fixture:[526*I,3.9624,104*I],power:27,range:5.7};
export function bedroomTwoLightZone(p){return p.y>=4.2672+.4&&p.y<8.2296&&p.x>=420*I&&p.x<=632*I&&p.z>=-8*I&&p.z<=211*I;}
export function createBedroomTwo(renderer,hallFinish){
  const room=createLibraryRoom(renderer,hallFinish.oakMap,spec);
  const wallpaper=map(renderer,ctx=>paper(ctx,{base:'#b28c8b',line:'#e6d5bd',leaf:'#dac4b2',dark:'#67434c13',light:'#f5e4ce1b'}));
  room.finish=(key,mat)=>{
    const walls=['1/inner/plaster','1/wall/ashlar'].includes(key),floor=key==='1/deck/floor',ceiling=key==='attic-ceiling';if(!walls&&!floor&&!ceiling)return;
    const previous=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>priorKey+'-bedroom-two-'+key;
    mat.onBeforeCompile=shader=>{
      previous.call(mat,shader);let code='';
      // Upper hall already provides metric local positions and paper coordinates.
      if(walls){shader.uniforms.bedroomTwoMap={value:wallpaper};shader.fragmentShader='uniform sampler2D bedroomTwoMap;\n'+shader.fragmentShader;code='if(vUpperPaper.z>2.5 && vUpperPaper.z<3.5) diffuseColor.rgb=texture2D(bedroomTwoMap,vUpperPaper.xy).rgb;';}
      else if(floor)code=`if(abs(vUpperLocal.y)<.001){vec3 p=vUpperLocal;if(${floorZone}){vec2 board=p.xz/vec2(.145,1.52);board.y+=mod(floor(board.x),3.0)/3.0;vec2 f=fract(board);float tone=fract(sin(dot(floor(board),vec2(12.9898,78.233)))*43758.5453);float grain=.011*sin(f.x*62.8+sin(p.z*8.0));vec3 wood=mix(vec3(.26,.17,.10),vec3(.39,.27,.16),tone)+grain;diffuseColor.rgb=mix(vec3(.12,.075,.04),wood,smoothstep(.005,.017,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))));}}`;
      else code=`{vec3 p=vUpperLocal;if(${BEDROOM_TWO_INSIDE}) diffuseColor.rgb=vec3(.86,.80,.69);}`;
      shader.fragmentShader=shader.fragmentShader.replace(floor?'#include <roughnessmap_fragment>':'#include <color_fragment>',m=>floor?code+'\n'+m:m+'\n'+code);
    };
  };return room;
}
