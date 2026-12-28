import * as T from 'three';
import {createLibraryRoom} from './library-room.js';
import {DINING_BAY_PATCH} from './dining-bay.js';

const I=.0254;
// Sheet 1: DINING ROOM, 16'3" × 20'8" clear, plus the 4'6" bay throat.
// The accepted west bay has stepped returns. Finish its existing inside
// faces and keep the external facets, frames, banding and roof intact.
const outline=[[511,443],[706,443],[706,691],[589.5,691],[589.5,715],
  [599.5,715],[599.5,739],[611.5,739],[577.5,757],[547.5,757],
  [513.5,739],[525.5,739],[525.5,715],[535.5,715],[535.5,691],[511,691]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%outline.length].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
export const DINING_PAPER_SPANS=outline.map((a,i)=>{
  const b=outline[(i+1)%outline.length],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);
  const span={a,b,length,tangent,offset,repeat,mask:4};offset+=length;return span;
});

export const DINING_DOORS=[
  {id:'HALL-DINING',level:0,axis:0,along:[667,703],depth:[427,443],head:108,top:156},
  {id:'DINING-PANTRY',level:0,axis:1,along:[565,601],depth:[497,511],head:108,top:156},
  {id:'DINING-VAULT',level:0,axis:1,along:[458,481],depth:[497,511],head:108,top:156}
];

const num=x=>(x*I).toFixed(7);
const rect=(x0,z0,x1,z1)=>`(vLivingLocal.x>=${num(x0)} && vLivingLocal.x<=${num(x1)} && vLivingLocal.z>=${num(z0)} && vLivingLocal.z<=${num(z1)})`;
const bayFacet=`(vLivingLocal.z>=${num(739)} && vLivingLocal.z<=${num(757)} &&
  vLivingLocal.x>=${num(513.5)}+(vLivingLocal.z-${num(739)})*1.888888889 &&
  vLivingLocal.x<=${num(611.5)}-(vLivingLocal.z-${num(739)})*1.888888889)`;
const inside='('+[rect(511,443,706,691),rect(535.5,691,589.5,715),rect(525.5,715,599.5,739),bayFacet].join(' || ')+')';
const allowance=.055;
const spec={
  name:'Dining room',mask:4,uniform:'diningMap',outline,spans:DINING_PAPER_SPANS,repeat,
  palette:{base:'#897345',line:'#d7bd85',leaf:'#b7a16d',dark:'#39291316',light:'#e5d6a11b'},
  inside,thresholds:[rect(667,435,703,443),rect(504,565,511,601),rect(504,458,511,481)],
  exclusions:{0:[[568*I,640*I],[667*I-allowance,703*I+allowance]],15:[[565*I-allowance,601*I+allowance],[458*I-allowance,481*I+allowance]]},
  doors:[{axis:0,face:443*I,inward:1,along:[667*I,703*I]},
    {axis:1,face:511*I,inward:1,along:[565*I,601*I]},
    {axis:1,face:511*I,inward:1,along:[458*I,481*I]}],
  fixture:[610*I,3.9624,566*I],power:30,range:5.7
};

export const DINING_REVEAL_ZONE=`(gp.y>=.98 && gp.y<=3.42 &&
  ((abs(gp.x-16.7259)<=.61 && gp.z>=17.5513 && gp.z<=17.8563) ||
   ((abs(gp.z-12.8524)<=.69 || abs(gp.z-16.383)<=.69) && gp.x>=17.9323 && gp.x<=18.2373)))`;

export function createDiningRoom(renderer,oakMap,floorOffset){
  const room=createLibraryRoom(renderer,oakMap,spec);
  // Same local slab coordinates and shared material as INTERIOR-04A-R4.1.
  // The roof is independently checked above this nonstructural plane.
  const positions=[];
  for(const polygon of DINING_BAY_PATCH){
    for(let i=1;i<polygon.length-1;i++)for(const [x,z] of [polygon[0],polygon[i],polygon[i+1]])positions.push(x*I,156*I-floorOffset,z*I);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();
  const ceiling=new T.Mesh(geometry);ceiling.position.y=floorOffset;ceiling.castShadow=ceiling.receiveShadow=true;
  ceiling.name='Dining bay level plaster ceiling';room.group.add(ceiling);room.ceilingMesh=ceiling;
  return room;
}
