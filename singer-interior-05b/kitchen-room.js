import {createLibraryRoom} from './library-room.js';

const I=.0254;
// Sheet 1: KITCHEN, 15'1" × 16'0" between the existing wall faces.
// The fireplace breast and the service opening retain their original axes.
const outline=[[24,426],[205,426],[205,618],[24,618]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%outline.length].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
export const KITCHEN_PAPER_SPANS=outline.map((a,i)=>{
  const b=outline[(i+1)%outline.length],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);
  const span={a,b,length,tangent,offset,repeat,mask:6};offset+=length;return span;
});

// The door to BREAKFAST ROOM already received its head in INTERIOR-04E.
// The other interior opening has one deeper masonry jamb (402–426 in).
export const KITCHEN_SERVICE_DOOR={id:'KITCHEN-SERVICE',level:0,axis:0,along:[114,141],depth:[416,426],head:108,top:156,masonryJamb:{depthStart:402}};

// Analytic materials avoid consuming another texture sampler on mobile.
// The existing evening setup already uses nine shadow textures and six
// room texture samplers; the new kitchen light occupies the last slot.
const whitewash=`
  float wash=sin(vLivingPaper.x*6.2831853)*cos(vLivingPaper.y*6.2831853);
  diffuseColor.rgb=vec3(.73,.694,.591)*(1.0+.016*wash);
`;
const flagstones=`
  vec2 flags=vLivingLocal.xz/vec2(.3048,.4572);
  flags.x+=mod(floor(flags.y),2.0)*.5;
  vec2 index=floor(flags),f=fract(flags),edge=min(f,1.0-f);
  float tone=fract(sin(dot(index,vec2(12.9898,78.233)))*43758.5453);
  float grain=sin(f.x*31.4159)*sin(f.y*37.6991)*.012;
  vec3 stone=mix(vec3(.235,.216,.177),vec3(.39,.347,.285),tone)+grain;
  float joint=smoothstep(.006,.013,min(edge.x,edge.y));
  diffuseColor.rgb=mix(vec3(.135,.119,.100),stone,joint);
`;

const num=x=>(x*I).toFixed(7);
const rect=(x0,z0,x1,z1)=>`(vLivingLocal.x>=${num(x0)} && vLivingLocal.x<=${num(x1)} && vLivingLocal.z>=${num(z0)} && vLivingLocal.z<=${num(z1)})`;
const casingWidth=.045;
const spec={
  name:'Kitchen',mask:6,uniform:'kitchenMap',outline,spans:KITCHEN_PAPER_SPANS,repeat,
  wallShader:whitewash,floorShader:flagstones,utility:true,trimColor:0x777d70,
  trimProfile:[[0,0],[.016,0],[.016,.098],[.010,.11],[0,.11]],casingWidth,casingDepth:.014,
  inside:rect(24,426,205,618),thresholds:[rect(114,421,141,426),rect(205,438,210,478),rect(148,618,192,630)],
  exclusions:{0:[[114*I-casingWidth,141*I+casingWidth]],1:[[438*I-casingWidth,478*I+casingWidth],[491*I,578*I]],2:[[148*I-casingWidth,192*I+casingWidth]]},
  doors:[{axis:0,face:426*I,inward:1,along:[114*I,141*I]},
    {axis:1,face:205*I,inward:-1,along:[438*I,478*I]},
    {axis:0,face:618*I,inward:-1,along:[148*I,192*I],head:86.99029126213591*I}],
  fixture:[115*I,3.9624,522*I],power:24,range:4.9
};

export const KITCHEN_REVEAL_ZONE=`((gp.y>=.88 && gp.y<=3.35 &&
  ((abs(gp.z-13.2588)<=.61 && gp.x>=.3047 && gp.x<=.6097) ||
   (abs(gp.x-2.032)<=.61 && gp.z>=15.6971 && gp.z<=16.0021))) ||
   (gp.y>=1.8 && gp.y<=2.22 && abs(gp.x-4.318)<=.61 && gp.z>=15.6971 && gp.z<=16.0021))`;

export function createKitchenRoom(renderer,oakMap){
  return createLibraryRoom(renderer,oakMap,spec);
}
