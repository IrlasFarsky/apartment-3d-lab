// One fixed morning sun. The direction was checked against the first-floor
// window 1-O012, the living-room opening and the existing hall floor.
export const directionToSun = [.23, .25, -1];

export function createDaylight(THREE, renderer, sun, sky, guide) {
  const shadow = sun.shadow;
  const shadowCamera = shadow.camera;
  const fields = ['left', 'right', 'top', 'bottom', 'near', 'far'];
  const original = {
    position: sun.position.clone(),
    target: sun.target.position.clone(),
    color: sun.color.clone(),
    intensity: sun.intensity,
    sky: sky.intensity,
    skyColor: sky.color.clone(),
    groundColor: sky.groundColor.clone(),
    guide: guide.intensity,
    type: renderer.shadowMap.type,
    size: shadow.mapSize.x,
    radius: shadow.radius,
    bias: shadow.bias,
    normalBias: shadow.normalBias,
    autoUpdate: shadow.autoUpdate,
    camera: Object.fromEntries(fields.map(key=>[key,shadowCamera[key]])),
    toneMapping: renderer.toneMapping,
    exposure: renderer.toneMappingExposure
  };
  let state = 'original';
  let lastDoorAngle;

  function apply(enabled, economy) {
    const next = enabled ? (economy ? 'economy' : 'detail') : 'original';
    if (state === next) return;
    state = next;
    const size = enabled ? (economy ? 768 : 1536) : original.size;
    const shadowType = enabled ? THREE.PCFShadowMap : original.type;
    if (shadow.mapSize.x !== size || renderer.shadowMap.type !== shadowType) {
      shadow.map?.dispose();
      shadow.map = null;
      shadow.mapPass?.dispose();
      shadow.mapPass = null;
      shadow.mapSize.set(size,size);
      renderer.shadowMap.type = shadowType;
    }

    if (enabled) {
      sun.target.position.set(13.4,4.0,8.4);
      sun.position.copy(sun.target.position)
        .addScaledVector(new THREE.Vector3(...directionToSun), 28);
      sun.color.setHex(0xfff4e3);
      sun.intensity = 3.9;
      // Hemispherical fill approximates the light returned by pale walls
      // and the floor. The neutral tone mapper preserves the warm palette.
      sky.color.setHex(0xf3f7ff);
      sky.groundColor.setHex(0xe4cdb6);
      sky.intensity = 1.37;
      guide.intensity = 0;
      Object.assign(shadowCamera,{left:-16,right:16,top:11.5,bottom:-11.5,near:.5,far:62});
      shadow.bias = -.000035;
      shadow.normalBias = 0;
      shadow.radius = economy ? .90 : 1.25;
      shadow.autoUpdate = false;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = .92;
    } else {
      sun.position.copy(original.position);
      sun.target.position.copy(original.target);
      sun.color.copy(original.color);
      sun.intensity = original.intensity;
      sky.color.copy(original.skyColor);
      sky.groundColor.copy(original.groundColor);
      sky.intensity = original.sky;
      guide.intensity = original.guide;
      Object.assign(shadowCamera,original.camera);
      shadow.bias = original.bias;
      shadow.normalBias = original.normalBias;
      shadow.radius = original.radius;
      shadow.autoUpdate = original.autoUpdate;
      renderer.toneMapping = original.toneMapping;
      renderer.toneMappingExposure = original.exposure;
    }
    shadowCamera.updateProjectionMatrix();
    shadow.needsUpdate = true;
    lastDoorAngle = undefined;
  }

  function beforeFrame(doorAngle) {
    if (state === 'original' || doorAngle === lastDoorAngle) return;
    lastDoorAngle = doorAngle;
    shadow.needsUpdate = true;
  }
  return {apply, beforeFrame, invalidate:()=>{shadow.needsUpdate=true;}};
}
