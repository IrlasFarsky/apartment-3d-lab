// Coordinates in metres, in the viewer's X, height, Z order.
// The canopy meets the first-floor ceiling. The backs of the brackets
// meet the plaster faces at plan ordinates 427 and 307 inches.
export const ceilingHeight = 3.9624;
export const chandelierAt = [16.82, ceilingHeight, 9.40];
export const bracketsAt = [
  {position:[13.06,2.48,10.8458], inward:-1},
  {position:[15.69,2.48,10.8458], inward:-1},
  {position:[19.17,2.48,7.7978], inward:1}
];

export function createEvening(T, renderer, scene, sun, sky, guide, reversedSlabs) {
  const fixtures = new T.Group();
  fixtures.name = 'Gas fittings · design reconstruction';
  const brass = new T.MeshStandardMaterial({color:0xb48742,metalness:.47,roughness:.37});
  const darkBrass = new T.MeshStandardMaterial({color:0x735025,metalness:.44,roughness:.46});
  const glass = new T.MeshStandardMaterial({
    color:0xf0dec0, roughness:.74, emissive:0xffbc76, emissiveIntensity:0
  });
  const gas = new T.MeshBasicMaterial({color:0xffd5a2});
  const burners = [];
  const lights = [];

  function mesh(parent, geometry, material, x=0, y=0, z=0) {
    const piece = new T.Mesh(geometry,material);
    piece.position.set(x,y,z);
    piece.receiveShadow = true;
    parent.add(piece);
    return piece;
  }
  function turn(parent, profile, position, material=brass) {
    return mesh(parent,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20),
      material,...position);
  }
  function tube(parent, path, radius, material=brass) {
    const points=path.map(p=>new T.Vector3(...p));
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),18,radius,7,false),material);
  }
  function lamp(parent, x, y, z) {
    turn(parent,[[.019,-.045],[.047,-.030],[.062,-.017],[.064,.014],[.054,.024]],
      [x,y,z]);
    // Frosted tulip shade with a brass lower fitting and a turned rim.
    turn(parent,[[.052,.008],[.064,.018],[.081,.036],[.099,.062],[.108,.091],
      [.111,.113],[.105,.136],[.09,.153],[.09,.162],[.104,.168]],
      [x,y,z],glass);
    turn(parent,[[.102,.157],[.107,.162],[.107,.168],[.103,.172]],
      [x,y,z],darkBrass);
    burners.push(mesh(parent,new T.SphereGeometry(.027,10,8),gas,x,y+.066,z));
  }
  function shadowed(light, size) {
    light.castShadow = true;
    light.shadow.autoUpdate = false;
    light.shadow.mapSize.set(size,size);
    light.shadow.camera.near = .055;
    light.shadow.bias = light.isPointLight ? -.0012 : -.00055;
    light.shadow.normalBias = 0;
    light.shadow.radius = 1.7;
    lights.push(light);
  }

  const chandelier=new T.Group();
  chandelier.position.set(...chandelierAt);
  fixtures.add(chandelier);
  turn(chandelier,[[0,-.076],[.068,-.076],[.097,-.060],[.138,-.036],
    [.164,-.015],[.164,0],[0,0]],[0,0,0]);
  turn(chandelier,[[0,-1.13],[.045,-1.127],[.057,-1.104],[.042,-1.071],
    [.062,-1.032],[.139,-.981],[.152,-.937],[.12,-.887],[.061,-.856],
    [.037,-.813],[.028,-.734],[.023,-.11],[.046,-.074],[0,-.074]],[0,0,0]);
  for(let i=0;i<6;i++){
    const arm=new T.Group();
    arm.rotation.y=i*Math.PI/3;
    chandelier.add(arm);
    tube(arm,[[.103,-.918,0],[.21,-.968,0],[.315,-1.009,.013],
      [.415,-.98,.026],[.514,-.911,.011],[.543,-.813,0],[.538,-.765,0]],.0155);
    tube(arm,[[.155,-.952,0],[.203,-1.04,.015],[.27,-1.065,.017],
      [.321,-1.019,.016],[.278,-.975,.015],[.247,-.997,.013]],.009,darkBrass);
    lamp(arm,.538,-.758,0);
  }
  // Aggregate the six burners into one omnidirectional, shadowed source.
  const centre=new T.PointLight(0xffa156,22,6.6,2);
  centre.position.set(chandelierAt[0],chandelierAt[1]-.755,chandelierAt[2]);
  fixtures.add(centre);
  shadowed(centre,384);

  for(const {position,inward} of bracketsAt){
    const bracket=new T.Group();
    bracket.position.set(...position);
    bracket.rotation.y=inward>0?0:Math.PI;
    fixtures.add(bracket);
    const plate=turn(bracket,[[0,0],[.119,0],[.126,.009],[.117,.023],
      [.099,.034],[.067,.048],[0,.049]],[0,0,0],darkBrass);
    plate.rotation.x=Math.PI/2;
    plate.scale.x=1.02;
    const badge=mesh(bracket,new T.SphereGeometry(.077,16,10),brass,0,0,.048);
    badge.scale.set(.76,1.10,.28);
    tube(bracket,[[0,-.046,.058],[0,-.084,.119],[0,-.077,.193],
      [0,-.032,.256],[0,.036,.276],[0,.085,.276]],.014);
    tube(bracket,[[0,-.041,.089],[0,-.110,.119],[0,-.126,.172],
      [0,-.095,.205],[0,-.07,.173]],.008,darkBrass);
    lamp(bracket,0,.093,.276);
    // A soft downward wash from the shade, toward the nearby plaster and floor.
    const spot=new T.SpotLight(0xffa156,6.2,3.12,.93,.84,2);
    spot.position.set(0,.15,.276);
    spot.target.position.set(0,-1.6,.19);
    bracket.add(spot,spot.target);
    shadowed(spot,256);
  }
  fixtures.visible=false;
  scene.add(fixtures);

  let base=null, lastDoorAngle, powered=false, sizeMode=null;
  function setPower(on) {
    powered=on;
    glass.emissiveIntensity=on?.77:0;
    for(const burner of burners)burner.visible=on;
    for(const l of lights)l.visible=on;
  }
  setPower(false);
  function invalidate() {
    if(base&&powered)for(const l of lights)l.shadow.needsUpdate=true;
  }
  function leave() {
    if(!base)return;
    sun.visible=base.sun;
    sky.intensity=base.sky;
    sky.color.copy(base.skyColor);
    sky.groundColor.copy(base.ground);
    guide.intensity=base.guide;
    renderer.toneMapping=base.toneMapping;
    renderer.toneMappingExposure=base.exposure;
    renderer.shadowMap.type=base.shadowType;
    for (const [material,side] of base.slabSides) material.shadowSide=side;
    base=null;
    // The daylight/original shadow map may need to be rendered again.
    sun.shadow.needsUpdate=true;
    setPower(false);
  }
  function showFixtures(show) {
    fixtures.visible=show;
  }
  function apply(on,economy) {
    if(!base){
      base={sun:sun.visible,sky:sky.intensity,skyColor:sky.color.clone(),ground:sky.groundColor.clone(),
        guide:guide.intensity,toneMapping:renderer.toneMapping,exposure:renderer.toneMappingExposure,
        shadowType:renderer.shadowMap.type,slabSides:reversedSlabs.map(m=>[m,m.shadowSide])};
      sun.visible=false;
      sky.intensity=.43;
      sky.color.setHex(0xc9d2ec);
      sky.groundColor.setHex(0xa19790);
      guide.intensity=0;
      renderer.toneMapping=T.NeutralToneMapping;
      renderer.toneMappingExposure=.86;
      renderer.shadowMap.type=T.PCFShadowMap;
      // These closed slabs have inward-facing triangles. In the evening
      // depth pass take the far skin, so plaster doesn't shadow itself.
      for (const material of reversedSlabs) material.shadowSide=T.FrontSide;
      lastDoorAngle=undefined;
    }
    if(sizeMode!==economy){
      sizeMode=economy;
      for(const light of lights){
        const shadow=light.shadow;
        const size=light.isPointLight?(economy?256:512):(economy?192:384);
        shadow.map?.dispose();
        shadow.map=null;
        shadow.mapPass?.dispose();
        shadow.mapPass=null;
        shadow.mapSize.set(size,size);
      }
      if(on)for(const light of lights)light.shadow.needsUpdate=true;
    }
    if(on!==powered){
      setPower(on);
      invalidate();
    }
  }
  function beforeFrame(angle) {
    if(!base || !powered || lastDoorAngle===angle)return;
    lastDoorAngle=angle;
    invalidate();
  }
  return {apply,leave,showFixtures,beforeFrame,invalidate};
}
