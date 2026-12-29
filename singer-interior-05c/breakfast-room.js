import {createLibraryRoom} from './library-room.js';

const I=.0254;
// Sheet 1 identifies BREAKFAST ROOM, 15'0" × 16'0" clear, with a
// small return at the pantry partition. The 1-inch corner step is the
// actual previously repaired hall junction; it is retained exactly.
const outline=[[215,426],[406,426],[406,427],[420,427],[420,443],
  [459,443],[459,489],[395,489],[395,618],[215,618]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%outline.length].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
export const BREAKFAST_PAPER_SPANS=outline.map((a,i)=>{
  const b=outline[(i+1)%outline.length],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);
  const span={a,b,length,tangent,offset,repeat,mask:5};offset+=length;return span;
});

export const BREAKFAST_DOORS=[
  {id:'BREAKFAST-SERVICE',level:0,axis:0,along:[276,302],depth:[416,426],head:108,top:156},
  {id:'BREAKFAST-KITCHEN',level:0,axis:1,along:[438,478],depth:[205,215],head:108,top:156},
  {id:'BREAKFAST-PANTRY',level:0,axis:1,along:[562,598],depth:[395,409],head:108,top:156}
];

const num=x=>(x*I).toFixed(7);
const rect=(x0,z0,x1,z1)=>`(vLivingLocal.x>=${num(x0)} && vLivingLocal.x<=${num(x1)} && vLivingLocal.z>=${num(z0)} && vLivingLocal.z<=${num(z1)})`;
const inside='('+[rect(215,426,395,618),rect(395,426,406,489),rect(406,427,420,489),rect(420,443,459,489)].join(' || ')+')';
const allowance=.055;
const spec={
  name:'Breakfast room',mask:5,uniform:'breakfastMap',outline,spans:BREAKFAST_PAPER_SPANS,repeat,
  palette:{base:'#c3b699',line:'#817d59',leaf:'#96956d',dark:'#574a3412',light:'#fff4d812'},
  inside,thresholds:[rect(276,421,302,426),rect(210,438,215,478),rect(395,562,402,598)],
  exclusions:{0:[[276*I-allowance,302*I+allowance]],7:[[562*I-allowance,598*I+allowance]],
    9:[[438*I-allowance,478*I+allowance],[491*I,578*I]]},
  doors:[{axis:0,face:426*I,inward:1,along:[276*I,302*I]},
    {axis:1,face:215*I,inward:1,along:[438*I,478*I]},
    {axis:1,face:395*I,inward:-1,along:[562*I,598*I]}],
  fixture:[305*I,3.9624,522*I],power:25,range:5.1
};

// Only the two thick room-side rectangular reveals use the previously
// verified local receiver adjustment. No global lighting settings change.
export const BREAKFAST_REVEAL_ZONE=`(gp.y>=.98 && gp.y<=3.35 &&
  (abs(gp.x-6.604)<=.61 || abs(gp.x-8.8138)<=.61) && gp.z>=15.6971 && gp.z<=16.0021)`;

export function createBreakfastRoom(renderer,oakMap){
  return createLibraryRoom(renderer,oakMap,spec);
}
