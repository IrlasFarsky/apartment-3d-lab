import * as T from 'three';
import {map,paper,boards} from './living-room.js';

const I=.0254,CEILING=3.9624;
// Sheet 1: LIBRARY, 17 ft 8 in × 18 ft 8 in. The masonry and floor are
// already calibrated. Its actual rear partition face is 210 in, not 216 in;
// preserve that local historical discrepancy. The fireplace is omitted from the trim run.
const outline=[[420,-8],[632,-8],[632,210],[420,210]].map(p=>p.map(x=>x*I));
const lengths=outline.map((a,i)=>Math.hypot(...outline[(i+1)%4].map((x,j)=>x-a[j])));
const perimeter=lengths.reduce((a,b)=>a+b,0),repeat=perimeter/Math.round(perimeter/.42);
let offset=0;
export const LIBRARY_PAPER_SPANS=outline.map((a,i)=>{
  const b=outline[(i+1)%4],length=lengths[i],tangent=b.map((x,j)=>(x-a[j])/length);
  const span={a,b,length,tangent,offset,repeat,mask:2};offset+=length;return span;
});
// This full-height gap is the remaining library opening to the north passage.
// Its width is retained from the plan-based model, 9 ft head is INFERRED.
export const LIBRARY_NORTH_DOOR={id:'LIBRARY-PASSAGE',level:0,axis:1,along:[132,168],depth:[406,420],head:108,top:156};
// The rear partition's end faces exactly duplicate the longer side wall
// faces in the concealed six-inch masonry junction. Retain the longer
// continuous side faces and remove only the four redundant triangles.
export function repairLibraryJunctions(data){
  const key='0/inner/plaster',indices=data.indices[key],out=[];
  let removed=0;
  const eq=(a,b)=>Math.abs(a-b)<.0001;
  for(let i=0;i<indices.length;i+=3){
    const ids=indices.slice(i,i+3),p=ids.map(j=>data.vertices[j].map(v=>v/I));
    const redundant=[420,632].some(x=>p.every(q=>eq(q[0],x)&&[210,216].some(z=>eq(q[1],z))&&[0,156].some(h=>eq(q[2],h))));
    if(redundant)removed++;else out.push(...ids);
  }
  if(removed!==4)throw Error('Library rear-wall junction changed: '+removed);
  data.indices[key]=out;
}
const doors=[
  {x:632*I,inward:-1,z:[60*I,94*I]},
  {x:420*I,inward:1,z:[132*I,168*I]}
];

const librarySpec={
  name:'Library',mask:2,uniform:'libraryMap',outline,spans:LIBRARY_PAPER_SPANS,repeat,
  palette:{base:'#794638',line:'#bd9272',leaf:'#ac7b5f',dark:'#321b1412',light:'#d7b28520'},
  inside:'(vLivingLocal.x>=10.668 && vLivingLocal.x<=16.0528 && vLivingLocal.z>=-.2032 && vLivingLocal.z<=5.334)',
  thresholds:['(vLivingLocal.x>=16.0528 && vLivingLocal.x<=16.1798 && vLivingLocal.z>=1.524 && vLivingLocal.z<=2.3876)',
    '(vLivingLocal.x>=10.4902 && vLivingLocal.x<=10.668 && vLivingLocal.z>=3.3528 && vLivingLocal.z<=4.2672)'],
  exclusions:{1:[[60*I-.055,94*I+.055]],2:[[488*I,560*I]],3:[[132*I-.055,168*I+.055]]},
  doors:doors.map(({x,inward,z})=>({axis:1,face:x,inward,along:z})),
  fixture:[526*I,CEILING,104*I],power:25,range:5.6
};

export function createLibraryRoom(renderer,oakMap,spec=librarySpec){
  const {name,mask,uniform,outline,spans,repeat,inside,thresholds,exclusions}=spec;
  const wallpaper=spec.wallShader?null:map(renderer,ctx=>paper(ctx,spec.palette));
  const floor=spec.floorShader?null:map(renderer,boards);
  function finish(key,material){
    let code,texture;
    if(key==='0/deck/floor'){
      texture=floor;
      const condition='if(abs(vLivingLocal.y)<.001 && ('+[inside,...thresholds].join(' || ')+'))';
      code=spec.floorShader?condition+'{'+spec.floorShader+'}':condition+' diffuseColor.rgb=texture2D('+uniform+',vec2(vLivingLocal.x/1.016,vLivingLocal.z/1.83)).rgb;';
    }else if(key==='1/deck/floor'){
      code='if(abs(vLivingLocal.y+.3048)<.001 && '+inside+') diffuseColor.rgb=vec3(.86,.79,.65);';
    }else if(key==='0/inner/plaster'||key==='0/wall/ashlar'){
      texture=wallpaper;
      code=spec.wallShader?'if(vLivingPaper.z>'+ (mask-.5)+' && vLivingPaper.z<'+(mask+.5)+'){'+spec.wallShader+'}' :
        'vec3 '+uniform+'Color=texture2D('+uniform+',vLivingPaper.xy).rgb; diffuseColor.rgb=mix(diffuseColor.rgb,'+uniform+'Color,step('+(mask-.5)+',vLivingPaper.z)-step('+(mask+.5)+',vLivingPaper.z));';
    }else return;
    const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>priorKey+'-'+name+'-'+key;
    material.onBeforeCompile=shader=>{
      previous.call(material,shader);
      const declaration=spec.wallShader||spec.floorShader?(texture?'uniform sampler2D '+uniform+';\n':''):'uniform sampler2D '+uniform+';\n';
      shader.fragmentShader=declaration+shader.fragmentShader.replace('#include <roughnessmap_fragment>',code+'\n#include <roughnessmap_fragment>');
      if(texture)shader.uniforms[uniform]={value:texture};
    };
  }
  const group=new T.Group();group.name=name+' · conceptual finishes';
  const oak=new T.MeshStandardMaterial({color:spec.trimColor??0xb28b6b,map:spec.utility?null:oakMap,roughness:spec.utility?.82:.5,side:T.DoubleSide});
  const positions=[],uvs=[];
  const profile=spec.trimProfile??[[0,0],[.018,0],[.018,.135],[.024,.151],[.014,.166],[0,.166]];
  const casingWidth=spec.casingWidth??.055,casingDepth=spec.casingDepth??.018;
  const inward=s=>[-s.tangent[1],s.tangent[0]];
  const miter=(a,b)=>{const u=inward(a),v=inward(b),d=1+u[0]*v[0]+u[1]*v[1];return [(u[0]+v[0])/d,(u[1]+v[1])/d]};
  // A 90° miter at each rectangular room corner; terminate at door jambs
  // and at the existing chimney masonry. The wood grain runs along the wall.
  function tri(a,b,c,uv){positions.push(...a,...b,...c);uvs.push(...uv[0],...uv[1],...uv[2]);}
  const trimRuns=[];
  for(const [i,s] of spans.entries()){
    const n=inward(s),axis=Math.abs(s.tangent[0])>Math.abs(s.tangent[1])?0:1;
    const skip=(exclusions[i]||[]).map(([a,b])=>[a,b].map(x=>(x-s.a[axis])/s.tangent[axis]).sort((a,b)=>a-b));
    const cuts=[0,s.length,...skip.flat()].sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){
      const lo=cuts[j-1],hi=cuts[j];
      if(skip.some(([a,b])=>(lo+hi)/2>a&&(lo+hi)/2<b))continue;
      const prev=spans[(i+spans.length-1)%spans.length],next=spans[(i+1)%spans.length];
      const n0=lo<1e-8?miter(prev,s):n;
      const n1=hi>s.length-1e-8?miter(s,next):n;
      const at=(u,[depth,y],normal)=>[s.a[0]+u*s.tangent[0]+depth*normal[0],y,s.a[1]+u*s.tangent[1]+depth*normal[1]];
      const a=profile.map(p=>at(lo,p,n0)),b=profile.map(p=>at(hi,p,n1));
      for(let k=0;k<profile.length-1;k++){
        const uv00=[profile[k][1]/.19,lo/1.26],uv01=[profile[k+1][1]/.19,lo/1.26];
        const uv10=[profile[k][1]/.19,hi/1.26],uv11=[profile[k+1][1]/.19,hi/1.26];
        tri(a[k],b[k],b[k+1],[uv00,uv10,uv11]);tri(a[k],b[k+1],a[k+1],[uv00,uv11,uv01]);
      }
      for(const [end,t] of [[a,lo],[b,hi]])if(t>1e-8&&t<s.length-1e-8)
        for(let k=1;k<end.length-1;k++)tri(end[0],end[k],end[k+1],[[0,0],[.1,0],[.1,.1]]);
      trimRuns.push({i,lo,hi});
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeVertexNormals();
  if(positions.length){const baseboard=new T.Mesh(geo,oak);baseboard.castShadow=baseboard.receiveShadow=true;group.add(baseboard);}else geo.dispose();
  function casing(face,y,along,height,width,horizontal,axis){
    const g=new T.BoxGeometry(casingDepth,height,width),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      if(horizontal)uv.setXY(i,p.getY(i)/.19,p.getZ(i)/1.26);
      else uv.setXY(i,(Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i))/.19,p.getY(i)/1.26);
    }
    const m=new T.Mesh(g,oak);
    if(axis===1)m.position.set(face,y,along);
    else {m.position.set(along,y,face);m.rotation.y=Math.PI/2;}
    m.castShadow=m.receiveShadow=true;group.add(m);
  }
  for(const {axis,face:wallFace,inward,along:[a,b],head=108*I} of spec.doors){
    const face=wallFace+inward*casingDepth/2;
    casing(face,head/2,a-casingWidth/2,head,casingWidth,false,axis);
    casing(face,head/2,b+casingWidth/2,head,casingWidth,false,axis);
    casing(face,head+casingWidth/2,(a+b)/2,casingWidth,b-a+2*casingWidth,true,axis);
  }
  const collisions=new T.Group();
  for(const obj of group.children){const proxy=obj.clone();proxy.userData={part:'inner',collisionOnly:true};proxy.visible=false;collisions.add(proxy);}
  // One modest, historically styled gas pendant. A static point shadow is
  // reused and its bias follows the validated R4.1 settings.
  const fixture=new T.Group();fixture.position.set(...spec.fixture);
  const brass=new T.MeshStandardMaterial({color:spec.utility?0x4c4941:0xb68b49,metalness:spec.utility?.22:.45,roughness:spec.utility?.75:.4});
  const glass=new T.MeshStandardMaterial({color:0xf3ddad,roughness:.75,emissive:0xffb36b,emissiveIntensity:0});
  function piece(g,m,y){const mesh=new T.Mesh(g,m);mesh.position.y=y;fixture.add(mesh);return mesh;}
  piece(new T.CylinderGeometry(spec.utility?.09:.13,spec.utility?.075:.10,.045,20),brass,-.0225);
  piece(new T.CylinderGeometry(.016,.016,.72,12),brass,-.405);
  piece(new T.CylinderGeometry(.08,spec.utility?.11:.14,.12,20),brass,-.79);
  const shade=piece(new T.SphereGeometry(spec.utility?.16:.19,20,12),glass,-.98);shade.scale.y=spec.utility?.9:.8;
  const light=new T.PointLight(0xffad6b,spec.power,spec.range,2);light.position.y=-1.05;fixture.add(light);
  light.castShadow=true;light.shadow.autoUpdate=false;light.shadow.camera.near=.045;light.shadow.bias=-.008;
  light.shadow.mapSize.set(256,256);light.visible=false;group.add(fixture);
  let size=256;
  function lighting(on,economy,visible){
    fixture.visible=visible;light.visible=on&&visible;glass.emissiveIntensity=on?.8:0;
    light.shadow.bias=economy?-.008:-.004;
    const next=economy?256:512;
    if(next!==size){size=next;light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapSize.set(size,size);}
    if(light.visible)light.shadow.needsUpdate=true;
  }
  group.userData={outline,repeat,trimRuns,light};
  return {finish,group,collisions,lighting};
}
