import * as T from 'three';
import {BAY_CEILING_PATCH} from './bay-ceiling.js';

const I=.0254, ceiling=3.9624;
const slope=26/38, offset=12*Math.hypot(1,slope);
const bayX=z=>914+slope*(z-108)-offset;
const bayZ=108+(928-914+offset)/slope;
// Interior face coordinates from the accepted L1 wall and bay geometry.
const outline=[[642,24],[872,24],[872,120],[bayX(120),120],[928,bayZ],
  [928,324-bayZ],[bayX(120),204],[872,204],[872,300],[642,300]].map(p=>p.map(x=>x*I));
const wallRuns=[...outline.map((a,i)=>[a,outline[(i+1)%outline.length]])];
const lengths=wallRuns.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1]));
const perimeter=lengths.reduce((a,b)=>a+b,0);
const repeat=perimeter/Math.round(perimeter/.42);
let along=0;
const spans=wallRuns.map(([a,b],i)=>{
  const length=lengths[i], tangent=b.map((x,j)=>(x-a[j])/length);
  const span={a,b,length,tangent,offset:along};along+=length;return span;
});

export function map(renderer,paint){
  const c=document.createElement('canvas');c.width=c.height=512;paint(c.getContext('2d'));
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return texture;
}
export function paper(ctx,palette={base:'#777e57',line:'#b0b38b',leaf:'#a7a777',dark:'#20281712',light:'#c6ba7d20'}){
  ctx.fillStyle=palette.base;ctx.fillRect(0,0,512,512);
  for(let x=0;x<512;x+=8){ctx.fillStyle=x%32?palette.dark:palette.light;ctx.fillRect(x,0,2,512)}
  // Quiet, repeating leaf medallions. The repeat is continuous around corners.
  for(const [x,y] of [[256,256],[0,0],[512,0],[0,512],[512,512]]){
    ctx.save();ctx.translate(x,y);
    ctx.strokeStyle=palette.line;ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(0,-135);ctx.bezierCurveTo(45,-77,118,-62,102,0);
    ctx.bezierCurveTo(81,70,37,96,0,135);ctx.bezierCurveTo(-37,96,-81,70,-102,0);
    ctx.bezierCurveTo(-118,-62,-45,-77,0,-135);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,-104);ctx.lineTo(0,95);ctx.stroke();
    for(const sign of [-1,1])for(let i=0;i<3;i++){
      const y=-60+i*49;ctx.fillStyle=palette.leaf;
      ctx.beginPath();ctx.moveTo(0,y+23);ctx.quadraticCurveTo(sign*65,y+21,sign*67,y-21);
      ctx.quadraticCurveTo(sign*15,y-20,0,y+23);ctx.fill();
    }
    ctx.restore();
  }
}
export function boards(ctx){
  // Eight 127 mm boards per repeat, with long grain and staggered end joints.
  for(let i=0;i<8;i++){
    const x=i*64,t=[0,12,-5,7,-9,4,9,-3][i];
    ctx.fillStyle='rgb('+[119+t,75+t*.7,42+t*.5].map(Math.round).join(',')+')';
    ctx.fillRect(x,0,64,512);
    for(let j=1;j<63;j+=2){
      ctx.strokeStyle=j%5?'#38241924':'#e2b57630';ctx.lineWidth=1;
      ctx.beginPath();
      for(let y=0;y<=512;y+=8){const xx=x+j+1.6*Math.sin(y*Math.PI/128+j*.91);if(y===0)ctx.moveTo(xx,y);else ctx.lineTo(xx,y)}
      ctx.stroke();
    }
    ctx.fillStyle='#4b2d1f';ctx.fillRect(x,0,1.3,512);
    ctx.fillRect(x,(i*137)%512,64,1.4);
  }
}
const vec=p=>'vec2('+p.map(x=>x.toFixed(7)).join(',')+')';
const glsl=`
varying vec3 vLivingLocal;
const vec2 livingPoly[10]=vec2[]( ${outline.map(vec).join(',')} );
bool inLiving(vec2 p){
  bool inside=false;
  for(int i=0,j=9;i<10;j=i++){
    vec2 a=livingPoly[i],b=livingPoly[j];
    if((a.y>p.y)!=(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
`;
// Split only triangles crossing the finish boundary. The original room
// geometry and hall-paper attributes are carried through unchanged.
function splitPaper(poly,distance){
  const yes=[],no=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);
    if(da>=-1e-9)yes.push(a);else no.push(a);
    if((da>=-1e-9)!==(db>=-1e-9)){
      const t=da/(da-db),point=a.map((x,j)=>x+(b[j]-x)*t);
      yes.push(point);no.push(point);
    }
  }
  return [yes,no];
}

export function layoutLivingWallpaper(geometry,additionalSpans=[]){
  const paperSpans=[...spans.map(s=>({...s,repeat,mask:1})),...additionalSpans];
  const {position,normal,hallPaper}=geometry.attributes;
  const vertices=[],normals=[],hall=[],paper=[];
  const emit=(poly,uv)=>{
    for(let i=1;i<poly.length-1;i++){
      const tri=[poly[0],poly[i],poly[i+1]];
      const a=tri[0],b=tri[1],c=tri[2];
      const u=b.slice(0,3).map((x,j)=>x-a[j]),v=c.slice(0,3).map((x,j)=>x-a[j]);
      if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-11)continue;
      for(const p of tri){
        vertices.push(...p.slice(0,3));normals.push(...p.slice(3,6));
        hall.push(...p.slice(6,9));paper.push(...uv(p));
      }
    }
  };
  for(let i=0;i<position.count;i+=3){
    const tri=[i,i+1,i+2].map(j=>[position.getX(j),position.getY(j),position.getZ(j),
      normal.getX(j),normal.getY(j),normal.getZ(j),hallPaper.getX(j),hallPaper.getY(j),hallPaper.getZ(j)]);
    let rest=[tri];
    if(Math.abs(tri[0][4])<.001){
      for(const span of paperSpans){
        if(!rest.length)break;
        const {a:[x,z],tangent:[u,v],length,offset,repeat:roomRepeat,mask}=span;
        if(Math.abs(tri[0][3]*-v+tri[0][5]*u)<.9999||
           tri.some(p=>Math.abs((p[0]-x)*-v+(p[2]-z)*u)>.00002))continue;
        const along=p=>(p[0]-x)*u+(p[2]-z)*v;
        const next=[];
        for(const polygon of rest){
          const [above,below]=splitPaper(polygon,along);
          const [painted,beyond]=splitPaper(above,p=>length-along(p));
          if(painted.length>=3&&Math.max(...painted.map(along))-Math.min(...painted.map(along))>1e-9){
            emit(painted,p=>[(offset+along(p))/roomRepeat,p[1]/.46,mask]);
            next.push(below,beyond);
          }else next.push(polygon);
        }
        rest=next.filter(p=>p.length>=3);
      }
    }
    for(const poly of rest)emit(poly,()=>[0,0,0]);
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  out.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  out.setAttribute('hallPaper',new T.Float32BufferAttribute(hall,3));
  out.setAttribute('livingPaper',new T.Float32BufferAttribute(paper,3));
  return out;
}

export function createLivingRoom(renderer,oakMap,doorHeads,floorOffset){
  const wallpaper=map(renderer,paper),floor=map(renderer,boards);
  function finish(key,material){
    let code,texture;
    if(key==='0/deck/floor'){
      texture=floor;code='if(abs(vLivingLocal.y)<.001 && (inLiving(vLivingLocal.xz) || (vLivingLocal.x>=16.9418 && vLivingLocal.x<=17.8562 && vLivingLocal.z>=7.62 && vLivingLocal.z<7.7978) || (vLivingLocal.x>=16.1798 && vLivingLocal.x<=16.3068 && vLivingLocal.z>=1.524 && vLivingLocal.z<=2.3876))) diffuseColor.rgb=texture2D(livingMap,vec2(vLivingLocal.x/1.016,vLivingLocal.z/1.83)).rgb;';
    }else if(key==='1/deck/floor'){
      code='if(abs(vLivingLocal.y+.3048)<.001 && inLiving(vLivingLocal.xz)) diffuseColor.rgb=vec3(.86,.79,.65);';
    }else if(key==='0/inner/plaster'||key==='0/wall/ashlar'){
      texture=wallpaper;
      code='vec3 livingColor=texture2D(livingMap,vLivingPaper.xy).rgb; diffuseColor.rgb=mix(diffuseColor.rgb,livingColor,step(.5,vLivingPaper.z)-step(1.5,vLivingPaper.z));';
    }else return;
    const previous=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material);
    const previousKey=cache();
    material.customProgramCacheKey=()=>previousKey+'-living-'+key;
    material.onBeforeCompile=shader=>{
      previous.call(material,shader);
      shader.vertexShader='varying vec3 vLivingLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLivingLocal=position;');
      shader.fragmentShader=glsl+'\nuniform sampler2D livingMap;\n'+shader.fragmentShader;
      // Insert after the already applied hall finish. The two room masks do not overlap.
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',code+'\n#include <roughnessmap_fragment>');
      if(key==='0/inner/plaster'||key==='0/wall/ashlar'){
        shader.vertexShader='attribute vec3 livingPaper;\nvarying vec3 vLivingPaper;\n'+
          shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLivingPaper=livingPaper;');
        shader.fragmentShader='varying vec3 vLivingPaper;\n'+shader.fragmentShader;
      }
      if(texture)shader.uniforms.livingMap={value:texture};
    };
  }
  const group=new T.Group();group.name='Living room · conceptual finishes';
  const trimMaterial=new T.MeshStandardMaterial({color:0x9b6946,map:oakMap,roughness:.55,side:T.DoubleSide});
  const positions=[],uvs=[];
  const joints=[];
  function quad(a,b,c,d,uv){
    for(const i of [0,1,2,0,2,3]){positions.push(...[a,b,c,d][i]);uvs.push(...uv[i]);}
  }
  const profile=[[0,0],[.018,0],[.018,.135],[.024,.151],[.014,.166],[0,.166]];
  const inward=s=>[-s.tangent[1],s.tangent[0]];
  const miter=(a,b)=>{const u=inward(a),v=inward(b),d=1+u[0]*v[0]+u[1]*v[1];return [(u[0]+v[0])/d,(u[1]+v[1])/d]};
  // Split the perimeter at the two open passages and the fireplace mass.
  const breaks={8:[[667*I,703*I]],9:[[60*I,94*I],[132*I,206*I]]};
  for(let i=0;i<spans.length;i++){
    const s=spans[i],n=inward(s),cuts=[0,s.length];
    const exclusions=(breaks[i]||[]).map(([a,b])=>{
      const axis=i===8?0:1;
      return [a,b].map(x=>(x-s.a[axis])/s.tangent[axis]).sort((a,b)=>a-b);
    });
    for(const pair of exclusions)cuts.push(...pair);
    cuts.sort((a,b)=>a-b);
    for(let j=0;j<cuts.length-1;j++){
      const lo=cuts[j],hi=cuts[j+1];
      if(exclusions.some(([a,b])=>(lo+hi)/2>a&&(lo+hi)/2<b))continue;
      const coords=(t,p,normal)=>[s.a[0]+t*s.tangent[0]+p[0]*normal[0],p[1],s.a[1]+t*s.tangent[1]+p[0]*normal[1]];
      const n0=lo<1e-8?miter(spans[(i+9)%10],s):n;
      const n1=hi>s.length-1e-8?miter(s,spans[(i+1)%10]):n;
      const a=profile.map(p=>coords(lo,p,n0)),b=profile.map(p=>coords(hi,p,n1));
      for(let k=0;k<profile.length-1;k++)quad(a[k],b[k],b[k+1],a[k+1],[[profile[k][1]/.19,lo/1.26],[profile[k][1]/.19,hi/1.26],[profile[k+1][1]/.19,hi/1.26],[profile[k+1][1]/.19,lo/1.26]]);
      for(const [end,t] of [[a,lo],[b,hi]])if(t>1e-8&&t<s.length-1e-8){
        for(let k=1;k<end.length-1;k++){positions.push(...end[0],...end[k],...end[k+1]);uvs.push(0,0,.1,0,.1,.1);}
      }
      joints.push({i,lo,hi});
    }
  }
  // Reuse the existing plain 55 mm casing profile; uprights now end at
  // the head and the matching horizontal piece sits entirely above it.
  const casingMaterial=new T.MeshStandardMaterial({color:0x9b6946,map:oakMap,roughness:.55});
  const casingWidth=.055,casingDepth=.018;
  function casing(x,y,z,width,height,depth,horizontal=false,axis=0){
    const g=new T.BoxGeometry(width,height,depth);
    const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      const along=axis===0?p.getX(i):p.getZ(i);
      if(horizontal)uv.setXY(i,p.getY(i)/.19,along/1.26);
      else uv.setXY(i,(Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i))/.19,p.getY(i)/1.26);
    }
    const m=new T.Mesh(g,casingMaterial);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;group.add(m);
  }
  for(const door of doorHeads){
    const [a,b]=door.along.map(x=>x*I),head=door.head*I,axis=door.axis;
    const face=door.depth[axis===0?0:1]*I;
    const depth=face+(axis===0?-1:1)*casingDepth/2;
    const at=(u,y,width,height,horizontal=false)=>{
      if(axis===0)casing(u,y,depth,width,height,casingDepth,horizontal,axis);
      else casing(depth,y,u,casingDepth,height,width,horizontal,axis);
    };
    at(a-casingWidth/2,head/2,casingWidth,head);
    at(b+casingWidth/2,head/2,casingWidth,head);
    at((a+b)/2,head+casingWidth/2,b-a+2*casingWidth,casingWidth,true);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeVertexNormals();
  const trim=new T.Mesh(g,trimMaterial);trim.castShadow=trim.receiveShadow=true;group.add(trim);
  // The existing upper-floor slab ends at X=896 in. Continue its exact
  // underside plane across the unsupported bay as a nonstructural lining.
  // Local coordinates match the slab shader; the mesh shares its material.
  const bay=BAY_CEILING_PATCH,shape=bay.map(([x,z])=>new T.Vector2(x*I,z*I)),verts=[];
  for(const ids of T.ShapeUtils.triangulateShape(shape,[])){
    const [a,b,c]=ids.map(i=>shape[i]);
    if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<0)ids.reverse();
    for(const i of ids)verts.push(shape[i].x,ceiling-floorOffset,shape[i].y);
  }
  const plaster=new T.BufferGeometry();plaster.setAttribute('position',new T.Float32BufferAttribute(verts,3));plaster.computeVertexNormals();
  const soffit=new T.Mesh(plaster);
  soffit.position.y=floorOffset;soffit.castShadow=soffit.receiveShadow=true;group.add(soffit);
  // Collision strips are the same visible geometry, excluding the nonstructural ceiling.
  const collisions=new T.Group();for(const obj of group.children.slice(0,-1)){const proxy=obj.clone();proxy.userData={part:'inner',collisionOnly:true};proxy.visible=false;collisions.add(proxy);}
  // Single compact gas pendant, a design reconstruction for the concept.
  const fixture=new T.Group();fixture.position.set(19.2,ceiling,4.0);
  const brass=new T.MeshStandardMaterial({color:0xb68b49,metalness:.45,roughness:.4});
  const glass=new T.MeshStandardMaterial({color:0xf3ddad,roughness:.75,emissive:0xffb36b,emissiveIntensity:0});
  function piece(geo,mat,y){const m=new T.Mesh(geo,mat);m.position.y=y;fixture.add(m);return m;}
  piece(new T.CylinderGeometry(.13,.10,.045,20),brass,-.0225);
  piece(new T.CylinderGeometry(.016,.016,.72,12),brass,-.405);
  piece(new T.CylinderGeometry(.08,.14,.12,20),brass,-.79);
  const shade=piece(new T.SphereGeometry(.19,20,12),glass,-.98);shade.scale.y=.8;
  const light=new T.PointLight(0xffad6b,30,6.2,2);light.position.y=-1.05;fixture.add(light);
  light.castShadow=true;light.shadow.autoUpdate=false;light.shadow.camera.near=.045;light.shadow.bias=-.008;
  light.shadow.mapSize.set(256,256);light.visible=false;group.add(fixture);
  let size=256;
  function lighting(on,economy,visible){
    fixture.visible=visible;light.visible=on&&visible;glass.emissiveIntensity=on?.8:0;
    // Point-shadow PCF against the shallow-angle bay walls needs a larger
    // depth tolerance at 256 px. It prevents the measured periodic self-shadow
    // bands without changing lighting intensity or allocating larger maps.
    light.shadow.bias=economy?-.008:-.004;
    const next=economy?256:512;
    if(next!==size){size=next;light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapSize.set(size,size);}
    if(light.visible)light.shadow.needsUpdate=true;
  }
  group.userData={joints,outline,repeat,bay,light};
  return {finish,group,collisions,ceilingMesh:soffit,lighting,invalidate:()=>{if(light.visible)light.shadow.needsUpdate=true}};
}
