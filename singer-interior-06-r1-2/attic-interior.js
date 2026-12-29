import * as T from 'three';
const FLOOR=8.5344;
// No roof or wall vertex is moved. Surface finishes are material-side and
// restricted to the actual interior side of the accepted envelope.
export function createAtticInterior(catalog,extra,parts,sur,scene){
 const active={value:false};
 const outline=catalog.inner;
 const inside=([x,z])=>{let ok=false;for(let i=0,j=outline.length-1;i<outline.length;j=i++){const a=outline[i],b=outline[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])ok=!ok;}return ok;};
 const polygon=outline.map(([x,z])=>`vec2(${x.toFixed(5)},${z.toFixed(5)})`).join(',');
 const glsl=`varying vec3 vAtticWorld; uniform bool atticInsideView;
 bool inAttic(vec2 p){vec2 poly[${outline.length}]=vec2[](${polygon});bool inside=false;for(int i=0,j=${outline.length-1};i<${outline.length};j=i,++i){vec2 a=poly[i],b=poly[j];if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
 vec3 atticWood(vec2 p){vec2 b=p/vec2(.1651,1.8288);b.y+=mod(floor(b.x),3.)/3.;vec2 f=fract(b);float tone=fract(sin(dot(floor(b),vec2(12.9898,78.233)))*43758.5453);float grain=.014*sin(f.x*62.8+1.6*sin(p.y*8.))+ .006*sin(f.x*170.);vec3 wood=mix(vec3(.34,.235,.145),vec3(.52,.38,.246),tone)+grain;return mix(vec3(.17,.11,.065),wood,smoothstep(.004,.016,min(min(f.x,1.-f.x),min(f.y,1.-f.y))));}`;
 function finish(mat,kind){const previous=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>priorKey+'-attic-'+kind;mat.onBeforeCompile=shader=>{previous.call(mat,shader);shader.uniforms.atticInsideView=active;shader.vertexShader='varying vec3 vAtticWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 atticPosition=vec4(position,1.0);\n#ifdef USE_INSTANCING\natticPosition=instanceMatrix*atticPosition;\n#endif\nvAtticWorld=(modelMatrix*atticPosition).xyz;');shader.fragmentShader=glsl+'\n'+shader.fragmentShader;
   let code='';if(kind==='floor')code='if(abs(vAtticWorld.y-8.5344)<.001) diffuseColor.rgb=atticWood(vAtticWorld.xz);';
   else if(kind==='step')code='if(atticInsideView || vAtticWorld.y>=4.2671) diffuseColor.rgb=atticWood(vAtticWorld.xz);';
   else if(kind==='roof')code=`if(atticInsideView && vAtticWorld.y>=8.534 && inAttic(vAtticWorld.xz)){vec3 n=normalize(cross(dFdx(vAtticWorld),dFdy(vAtticWorld)));if(n.y<-.01){vec3 along=normalize(cross(n,vec3(0.,1.,0.)));vec3 rise=normalize(cross(n,along));diffuseColor.rgb=mix(atticWood(vec2(dot(vAtticWorld,along),dot(vAtticWorld,rise))),vec3(.74,.65,.49),.5);}}`;
   else if(kind==='brick')code=`if(atticInsideView && vAtticWorld.y>=8.534 && inAttic(vAtticWorld.xz)){vec3 n=normalize(cross(dFdx(vAtticWorld),dFdy(vAtticWorld)));float u=abs(n.x)>abs(n.z)?vAtticWorld.z:vAtticWorld.x;vec2 q=vec2(u/.2286,vAtticWorld.y/.0762);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q);float joint=smoothstep(.022,.049,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));float shade=fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb=mix(vec3(.56,.51,.43),mix(vec3(.44,.30,.23),vec3(.65,.46,.32),shade),joint);}`;
   else if(kind==='timber')code='if(atticInsideView && vAtticWorld.y>=8.534) diffuseColor.rgb=mix(atticWood(vec2(vAtticWorld.x+vAtticWorld.z,vAtticWorld.y)),vec3(.31,.20,.12),.55);';
   else code='if(atticInsideView && vAtticWorld.y>=8.534) diffuseColor.rgb=vec3(.84,.80,.69)*(1.+.008*sin(vAtticWorld.x*83.)*sin(vAtticWorld.y*77.));';
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{'+code+'}');
 };}
 // Source mesh names are retained as metadata by the viewer. The ceiling
 // material shared with the second floor is deliberately left alone.
 for(const o of parts.slab.children)if(o.userData.atticSource==='floor')finish(o.material,'floor');
 for(const o of parts.step.children)if(o.userData.atticSource==='step')finish(o.material,'step');
 for(const o of parts.gable.children){const id=o.userData.atticSource;if(['wall','reveal','dormer','cheek'].includes(id))finish(o.material,'plaster');else if(id==='frame'||id==='sash')finish(o.material,'timber');}
 for(const o of parts.shafts.children)if(o.userData.atticSource==='brick')finish(o.material,'brick');
 for(const o of sur.children)if(o.userData.id)finish(o.material,'roof');
 const fittings=new T.Group();fittings.name='Attic gas fittings and landing guard · inferred';scene.add(fittings);
 const metal=new T.MeshStandardMaterial({color:0x66513a,roughness:.65,metalness:.3}),wood=new T.MeshStandardMaterial({color:0x745139,roughness:.65}),glass=new T.MeshStandardMaterial({color:0xf0dcac,emissive:0xffae6a,emissiveIntensity:0,roughness:.75});
 const lamps=[];
 for(const [x,z,nx,nz] of [[13.664,5.4864,0,1],[16.6624,4.29,1,0],[14.9922,11.2522,0,-1],[5.32,12.7588,0,-1]]){
   const bracket=new T.Group();bracket.position.set(x,10.65,z);bracket.rotation.y=Math.atan2(nx,nz);fittings.add(bracket);
   function box(a,b,c,px,py,pz,mat=metal){const m=new T.Mesh(new T.BoxGeometry(a,b,c),mat);m.position.set(px,py,pz);bracket.add(m);return m;}
   box(.13,.21,.035,0,0,.0175);box(.055,.055,.24,0,.025,.14);box(.10,.075,.10,0,.08,.25);
   const shade=new T.Mesh(new T.SphereGeometry(.115,16,12),glass);shade.scale.y=1.2;shade.position.set(0,.22,.25);bracket.add(shade);
   const light=new T.PointLight(0xffad6b,62,11,2);light.position.set(0,.20,.30);light.castShadow=true;light.shadow.autoUpdate=false;light.shadow.camera.near=.045;light.shadow.bias=-.008;light.shadow.mapSize.set(256,256);light.visible=false;bracket.add(light);lamps.push({light,position:new T.Vector3(x+nx*.30,10.85,z+nz*.30)});
 }
 // The R09 underside cuts across the short edge of the opening. The
 // polyline follows its local clearance envelope, keeping both side rails
 // at the accepted height. The low north return meets the existing tall post below the dormer masonry. All dimensions were checked against roof triangles.
 const [x0,z0,x1,z1]=catalog.opening,railStart=4.2164,top=FLOOR+.84;
 const guardX=x0-.025; // full post footprint rests on the slab
 const profile=[[z0,.84],[8.5700,.84],[8.8400,.55],[z1,.55]];
 const railPoint=([z,h])=>[guardX,FLOOR+h,z];
 function rod(a,b,r){const A=new T.Vector3(...a),B=new T.Vector3(...b),m=new T.Mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),10),wood);m.position.lerpVectors(A,B,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());m.castShadow=m.receiveShadow=true;fittings.add(m);return m;}
 function joint(p){const m=new T.Mesh(new T.SphereGeometry(.025,12,8),wood);m.position.set(...p);m.castShadow=m.receiveShadow=true;fittings.add(m);}
 // Posts at every change of direction and at most 180 mm apart.
 const posts=[profile[0]];
 for(let i=1;i<profile.length;i++){
   const [a,ha]=profile[i-1],[b,hb]=profile[i],n=Math.ceil((b-a)/.18);
   for(let j=1;j<=n;j++)posts.push([a+(b-a)*j/n,ha+(hb-ha)*j/n]);
   rod(railPoint(profile[i-1]),railPoint(profile[i]),.025);
 }
 for(const p of profile)joint(railPoint(p));
 for(const [z,h] of posts)rod([guardX,FLOOR,z],[guardX,FLOOR+h,z],.017);
 for(const [z,h] of [profile[0],profile.at(-1)])rod([guardX,FLOOR+h,z],[railStart,FLOOR+h,z],.025);
 // Continuous collision curtain follows the same profile. The low section
 // is directly beneath R09, where standing/crouched entry is already blocked.
 const guardFaces=[];
 function quad(a,b,ha,hb){
   const A=[a[0],FLOOR+ha+.025,a[2]],B=[b[0],FLOOR+hb+.025,b[2]];
   for(const t of [[a,b,B],[a,B,A]])guardFaces.push(...t.flat());
 }
 for(let i=1;i<profile.length;i++){
   const [a,ha]=profile[i-1],[b,hb]=profile[i];
   quad([guardX,FLOOR,a],[guardX,FLOOR,b],ha,hb);
 }
 for(const [z,h] of [profile[0],profile.at(-1)])quad([guardX,FLOOR,z],[railStart,FLOOR,z],h,h);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(guardFaces,3));const newGuard=new T.Mesh(g);newGuard.visible=false;newGuard.updateMatrixWorld(true);
 let selected=-1,previousSize=256;
 function lighting(on,economy,visible,position){fittings.visible=visible;glass.emissiveIntensity=on?.8:0;const next=on?lamps.map((l,i)=>[i,l.position.distanceToSquared(position)]).sort((a,b)=>a[1]-b[1])[0][0]:-1;const size=economy?256:512;if(previousSize!==size){for(const {light} of lamps){light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapSize.set(size,size);}previousSize=size;}
   for(const [i,{light}] of lamps.entries()){light.visible=i===next;light.shadow.bias=economy?-.008:-.004;if(light.visible)light.shadow.needsUpdate=true;}selected=next;
 }
 function updateView(position){active.value=position.y>=FLOOR-.15&&inside([position.x,position.z]);return active.value;}
 function select(position){const n=lamps.map((l,i)=>[i,l.position.distanceToSquared(position)]).sort((a,b)=>a[1]-b[1])[0][0];return n!==selected;}
 return {fittings,newGuard,lamps,lighting,updateView,select,inside};
}
