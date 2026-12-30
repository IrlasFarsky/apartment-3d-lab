import * as T from 'three';
import {createLibraryRoom} from './library-room.js';
const I=.0254, Y=4.2672;
const door=(id,axis,along,depth)=>({id,level:1,axis,along,depth,head:108,top:156});
const d3=door('BEDROOM-3-SERVICE',0,[166,192],[416,426]);
const d4=door('BEDROOM-4-SERVICE',0,[266,292],[416,426]);
const bathE=door('BATH-E-PASSAGE',0,[347,379],[228,242]);
const bathW1=door('BATH-W-BEDROOM-4',1,[561,597],[395,409]);
const bathW2=door('BATH-W-BEDROOM-5',1,[561,597],[497,511]);
const bathNeck=door('BATH-W-NECK',0,[437,469],[481,493]);
export const REMAINING_DOORS=[d3,d4,bathE,bathW1,bathW2,bathNeck];
const ref=(d,face,inward,span)=>({...d,face,inward,span});
const d1=door('BEDROOM-1-PASSAGE',1,[244,280],[312,322]);
const d2=door('BEDROOM-2-BATH',1,[155,187],[406,420]);
const d2s=door('BEDROOM-2-SITTING',1,[65,97],[632,642]);
const hallS=door('UPPER-SITTING',0,[667,703],[300,307]);
const hallB=door('UPPER-BATH',0,[437,469],[426,438]);
const hall5=door('UPPER-BEDROOM-WEST',0,[652,688],[426,443]);
const hallSide=door('UPPER-SIDE-PASSAGE',1,[242,281],[406,420]);
const hallService=door('UPPER-SERVICE-PASSAGE',1,[344,400],[406,420]);
// Coordinates in the accepted plan inches. Historical dimensions and
// residuals are recorded independently in the report. Chimneys are retained.
export const REMAINING_SPECS=[
 {id:'bedroomThree',label:'Спальня 3',mask:4,outline:[[24,426],[205,426],[205,618],[24,618]],rects:[[24,426,205,618]],doors:[ref(d3,426,1,0)],exclusions:{1:[[491,578]]},fixture:[114,522],palette:['#899b80','#d5d9bb','#b4c39e'],pattern:0,windows:['2-O092','2-O096','2-O099'],spawn:[110,530]},
 {id:'bedroomFour',label:'Спальня 4',mask:5,outline:[[215,426],[395,426],[395,618],[215,618]],rects:[[215,426,395,618]],doors:[ref(d4,426,1,0),ref(bathW1,395,-1,1)],exclusions:{3:[[491,578]]},fixture:[305,522],palette:['#a299b0','#e4dce4','#c6b8d0'],pattern:1,windows:['2-O102','2-O105'],spawn:[300,525]},
 {id:'bedroomFive',label:'Спальня 5',mask:6,outline:[[511,443],[706,443],[706,691],[511,691]],rects:[[511,443,706,691]],doors:[ref(hall5,443,1,0),ref(bathW2,511,1,3)],exclusions:{0:[[568,640]]},fixture:[610,566],palette:['#c9b698','#eee2c7','#ab9b78'],pattern:2,windows:['2-O112','2-O115','2-O122','2-O125'],spawn:[610,580]},
 {id:'upperSitting',label:'Гостиная 2 эт.',mask:7,outline:[[642,24],[872,24],[872,307],[706,307],[706,300],[642,300]],rects:[[642,24,872,300],[706,300,872,307]],doors:[ref(d2s,642,1,5),ref(hallS,300,-1,4)],exclusions:{5:[[132,206]]},fixture:[757,165],palette:['#aa795c','#e4c28c','#c69b67'],pattern:3,windows:['2-O081','2-O129'],spawn:[760,200]},
 {id:'bathEast',label:'Ванная 1',mask:8,outline:[[322,114],[406,114],[406,228],[322,228]],rects:[[322,114,406,228]],doors:[ref(d2,406,-1,1),ref(bathE,228,-1,2)],utility:true,bath:true,fixture:[364,171],windows:['2-O073'],spawn:[364,182]},
 {id:'bathWest',label:'Ванная 2',mask:9,outline:[[409,438],[497,438],[497,481],[469,481],[469,493],[497,493],[497,691],[419,691],[419,618],[409,618],[409,493],[437,493],[437,481],[409,481]],rects:[[409,438,497,481],[437,481,469,493],[409,493,497,618],[419,618,497,691]],doors:[ref(hallB,438,1,0),ref(bathW1,409,1,9),ref(bathW2,497,-1,5)],utility:true,bath:true,fixture:[453,590],windows:['2-O109'],spawn:[453,600]},
 {id:'serviceEast',label:'Проход 2 эт.',mask:10,outline:[[322,242],[406,242],[406,318],[322,318]],rects:[[322,242,406,318]],doors:[ref(bathE,242,1,0),ref(hallSide,406,-1,1),ref(d1,322,1,3)],utility:true,circulation:true,fixture:[364,280],windows:[],spawn:[364,280]},
 {id:'serviceWest',label:'Служебный холл',mask:11,outline:[[114,328],[406,328],[406,426],[395,426],[395,416],[114,416]],rects:[[114,328,406,416],[395,416,406,426]],doors:[ref(hallService,406,-1,1),ref(d3,416,-1,4),ref(d4,416,-1,4)],utility:true,circulation:true,fixture:[340,380],windows:['2-O088'],spawn:[340,380]}
];
const num=x=>(x*I).toFixed(7),rect=r=>`(p.x>=${num(r[0])} && p.z>=${num(r[1])} && p.x<=${num(r[2])} && p.z<=${num(r[3])})`;
const holds=(r,p)=>p.x>=r[0]*I&&p.z>=r[1]*I&&p.x<=r[2]*I&&p.z<=r[3]*I;
const roomZone=r=>`(${r.rects.map(rect).join(' || ')})`;
const threshold=d=>{const b=d.face-d.inward*(d.depth[1]-d.depth[0])/2,a=Math.min(d.face,b),c=Math.max(d.face,b);return d.axis===0?[d.along[0],a,d.along[1],c]:[a,d.along[0],c,d.along[1]];};
// Build a continuous metric perimeter and room-side jamb texture spans.
export const REMAINING_SPANS=[];
for(const r of REMAINING_SPECS){
 r.inside=roomZone(r);r.floorZone=`(${[...r.rects,...r.doors.map(threshold)].map(rect).join(' || ')})`;
 const outline=r.outline.map(p=>p.map(x=>x*I)),lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%outline.length].map((x,j)=>x-a[j]))),perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);let offset=0;
 r.spans=outline.map((a,i)=>{const b=outline[(i+1)%outline.length],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);const s={a,b,origin:a,length,tangent,offset,repeat,mask:r.mask,keys:['1/inner/plaster','1/wall/ashlar']};offset+=length;return s;});
 REMAINING_SPANS.push(...r.spans);
 const exclusions=Object.fromEntries(Object.entries(r.exclusions||{}).map(([k,arr])=>[k,arr.map(p=>p.map(x=>x*I))]));
 for(const d of r.doors){const s=r.spans[d.span],axis=d.axis===0?0:1,other=1-axis,back=d.face-d.inward*(d.depth[1]-d.depth[0])/2;(exclusions[d.span]??=[]).push([d.along[0]*I-.055,d.along[1]*I+.055]);for(const u of d.along){const a=[0,0],b=[0,0];a[axis]=b[axis]=u*I;a[other]=d.face*I;b[other]=back*I;const length=Math.hypot(b[0]-a[0],b[1]-a[1]);REMAINING_SPANS.push({a,b,origin:a,length,tangent:b.map((x,j)=>(x-a[j])/length),offset:s.offset+(a[0]-s.a[0])*s.tangent[0]+(a[1]-s.a[1])*s.tangent[1],repeat,mask:r.mask,keys:['1/inner/plaster']});}}
 r.finishSpec={name:r.label,mask:r.mask,uniform:'unusedRoomMap',outline,spans:r.spans,repeat,wallShader:' ',floorShader:' ',inside:'false',thresholds:[],exclusions,utility:r.utility,trimColor:r.utility?0x858676:undefined,trimProfile:r.circulation?[]:r.bath?[[0,0],[.016,0],[.016,.098],[.010,.11],[0,.11]]:undefined,doors:r.circulation?[]:r.doors.map(d=>({axis:d.axis,face:d.face*I,inward:d.inward,along:d.along.map(n=>n*I)})),fixture:[r.fixture[0]*I,3.9624,r.fixture[1]*I],power:r.utility?18:27,range:r.utility?4.5:5.7};
}
export function remainingLightZone(p){return p.y>=Y+.4&&p.y<8.2296?REMAINING_SPECS.find(r=>r.rects.some(q=>holds(q,p)))?.id:null;}
// All four new wallpapers share a single padded atlas and use explicit texture
// gradients, preventing repeat seams from selecting the wrong mipmap level.
function wallpaperAtlas(renderer){
 const size=512,pad=16,tile=size+2*pad,atlas=document.createElement('canvas');atlas.width=atlas.height=tile*2;const ctx=atlas.getContext('2d');
 for(const r of REMAINING_SPECS.filter(r=>r.palette)){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),[base,line,leaf]=r.palette;g.fillStyle=base;g.fillRect(0,0,size,size);g.strokeStyle=line;g.lineWidth=2.8;g.fillStyle=leaf;
  for(const [x,y] of [[256,256],[0,0],[512,0],[0,512],[512,512]]){g.save();g.translate(x,y);const n=[5,4,3,6][r.pattern],spread=[72,54,93,78][r.pattern];g.beginPath();g.moveTo(0,128);g.quadraticCurveTo(-15,0,9,-126);g.stroke();for(let j=0;j<n;j++){const h=95-j*185/n;for(const sign of [-1,1]){g.save();g.translate(0,h);g.scale(sign,1);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(spread*.4,-32,spread,-43,spread,-16);g.quadraticCurveTo(spread*.5,12,0,0);g.fill();g.stroke();g.restore();}}if(r.pattern===1||r.pattern===3){g.beginPath();g.arc(9,-126,11,0,Math.PI*2);g.fill();g.stroke();}g.restore();}
  const ox=(r.pattern%2)*tile+pad,oy=Math.floor(r.pattern/2)*tile+pad;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){ctx.save();ctx.beginPath();ctx.rect(ox-pad,oy-pad,tile,tile);ctx.clip();ctx.drawImage(c,ox+dx*size,oy+dy*size);ctx.restore();}
 }const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return texture;
}
const wood=`vec2 b=p.xz/vec2(.145,1.52);b.y+=mod(floor(b.x),3.)/3.;vec2 f=fract(b);float tone=fract(sin(dot(floor(b),vec2(12.9898,78.233)))*43758.5453);vec3 w=mix(vec3(.26,.17,.10),vec3(.39,.27,.16),tone)+.012*sin(f.x*62.8+sin(p.z*8.));diffuseColor.rgb=mix(vec3(.12,.075,.04),w,smoothstep(.005,.017,min(min(f.x,1.-f.x),min(f.y,1.-f.y))));`;
const tile=`vec2 q=p.xz/.2032;vec2 f=fract(q);float checker=mod(floor(q.x)+floor(q.y),2.);diffuseColor.rgb=mix(vec3(.24,.25,.23),mix(vec3(.54,.56,.52),vec3(.79,.76,.66),checker),smoothstep(.007,.021,min(min(f.x,1.-f.x),min(f.y,1.-f.y))));`;
export const REMAINING_CEILING_VISIBILITY=REMAINING_SPECS.map(r=>`((${r.rects.filter(q=>holds(q,{x:r.fixture[0]*I,z:r.fixture[1]*I})).map(rect).join(' || ')}) && distance(pointLight.position,(viewMatrix*vec4(${num(r.fixture[0])},7.1796,${num(r.fixture[1])},1.0)).xyz)<.002)`).join(' || ');
export function createRemainingRooms(renderer,hallFinish){
 const rooms=REMAINING_SPECS.map(r=>({...createLibraryRoom(renderer,hallFinish.oakMap,r.finishSpec),id:r.id,spec:r}));const atlas=wallpaperAtlas(renderer);
 function finish(key,mat){const wall=['1/inner/plaster','1/wall/ashlar'].includes(key),floor=key==='1/deck/floor',ceiling=key==='attic-ceiling';if(!wall&&!floor&&!ceiling)return;const previous=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>priorKey+'-remaining-upper-'+key;
  mat.onBeforeCompile=shader=>{previous.call(mat,shader);let code='';if(wall){shader.uniforms.remainingPaperMap={value:atlas};shader.fragmentShader='uniform sampler2D remainingPaperMap;\n'+shader.fragmentShader;for(const r of REMAINING_SPECS){const mask=`vUpperPaper.z>${r.mask-.5} && vUpperPaper.z<${r.mask+.5}`;if(r.palette){const x=(r.pattern%2)*544+16,y=(1-Math.floor(r.pattern/2))*544+16;code+=`if(${mask}){vec2 uv=vUpperPaper.xy;vec2 st=(vec2(${x}.0,${y}.0)+fract(uv)*512.0)/1088.0;diffuseColor.rgb=textureGrad(remainingPaperMap,st,dFdx(uv)*512.0/1088.0,dFdy(uv)*512.0/1088.0).rgb;}`;}else code+=`if(${mask}) diffuseColor.rgb=${r.bath?'mix(vec3(.66,.70,.65),vec3(.86,.82,.72),step(1.05,vUpperLocal.y))':'vec3(.73,.71,.64)'};`;}}
   else if(floor)code='if(abs(vUpperLocal.y)<.001){vec3 p=vUpperLocal;'+REMAINING_SPECS.map(r=>`if(${r.floorZone}){${r.bath?tile:wood}}`).join('')+'}';
   else code='{vec3 p=vUpperLocal;'+REMAINING_SPECS.map(r=>`if(${r.inside})diffuseColor.rgb=vec3(.86,.80,.69);`).join('')+'}';
   shader.fragmentShader=shader.fragmentShader.replace(floor?'#include <roughnessmap_fragment>':'#include <color_fragment>',m=>floor?code+'\n'+m:m+'\n'+code);
  };
 }return {rooms,finish};
}
