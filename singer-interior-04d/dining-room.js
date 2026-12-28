import {createLibraryRoom} from './library-room.js';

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

// The upper slab ends at Z=715 in, and the original facet closure starts
// at Z=739 in and Y=151 in. The intervening 24-inch bay return was open to
// the roof underside. Complete only that missing interior plaster soffit
// and its 5-inch step, retaining the existing 151-inch facet ceiling.
export function repairDiningBayLining(data){
  const key='0/wall/ashlar',ids=data.indices[key];
  let hasFacetClosure=false;
  for(let i=0;i<ids.length;i+=3){
    const tri=ids.slice(i,i+3).map(j=>data.vertices[j].map(v=>v/I));
    if(!tri.every(p=>Math.abs(p[2]-151)<.0001))continue;
    const x=tri.reduce((sum,p)=>sum+p[0],0)/3,z=tri.reduce((sum,p)=>sum+p[1],0)/3;
    if(x>525.5&&x<599.5&&z>715.0001&&z<738.9999)throw Error('Dining bay return already has a soffit');
    if(x>525.5&&x<599.5&&z>739&&z<757&&tri.every(p=>p[1]>=739-.0001&&p[1]<=757+.0001))hasFacetClosure=true;
  }
  if(!hasFacetClosure)throw Error('Dining bay ceiling datum changed');
  const points=[[525.5,715,151],[599.5,715,151],[599.5,739,151],[525.5,739,151],
    [535.5,715,151],[589.5,715,151],[589.5,715,156],[535.5,715,156]];
  const lookup=new Map(data.vertices.map((p,i)=>[p.map(q=>Math.round(q*1e6)).join(','),i]));
  const vertex=p=>{const m=p.map(v=>Math.round(v*I*1e6)/1e6),k=m.map(q=>Math.round(q*1e6)).join(',');if(!lookup.has(k)){lookup.set(k,data.vertices.length);data.vertices.push(m);}return lookup.get(k);};
  const v=points.map(vertex);
  // Down-facing ceiling; room-facing transition.
  ids.push(v[0],v[1],v[2],v[0],v[2],v[3],v[4],v[6],v[5],v[4],v[7],v[6]);
}

export const DINING_REVEAL_ZONE=`((gp.y>=.98 && gp.y<=3.42 &&
  ((abs(gp.x-16.7259)<=.61 && gp.z>=17.5513 && gp.z<=17.8563) ||
   ((abs(gp.z-12.8524)<=.69 || abs(gp.z-16.383)<=.69) && gp.x>=17.9323 && gp.x<=18.2373))) ||
   (abs(gp.y-3.8354)<.00003 && gp.x>=13.04 && gp.x<=15.54 && gp.z>=18.1609 && gp.z<=19.2279))`;

export function createDiningRoom(renderer,oakMap){
  const room=createLibraryRoom(renderer,oakMap,spec),finish=room.finish;
  room.finish=(key,material)=>{
    finish(key,material);
    if(key!=='0/wall/ashlar')return;
    const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>priorKey+'-dining-bay-plaster';
    material.onBeforeCompile=shader=>{
      previous.call(material,shader);
      shader.vertexShader='varying vec3 vDiningNormal;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvDiningNormal=normal;');
      const lowerCeiling=`(abs(vLivingLocal.y-${num(151)})<.00002 && abs(vDiningNormal.y)>.99 && (${rect(525.5,715,599.5,739)} || ${bayFacet}))`;
      const fascia=`(abs(vLivingLocal.z-${num(715)})<.00002 && vLivingLocal.x>=${num(535.5)} && vLivingLocal.x<=${num(589.5)} && vLivingLocal.y>=${num(151)} && vLivingLocal.y<=${num(156)})`;
      const code=`if(${lowerCeiling} || ${fascia}) diffuseColor.rgb=vec3(.86,.79,.65);`;
      shader.fragmentShader='varying vec3 vDiningNormal;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',code+'\n#include <roughnessmap_fragment>');
    };
  };
  return room;
}
