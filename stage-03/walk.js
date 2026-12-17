import { levels, player } from './layout.js';
import { roofHeight } from './world.js';

const stepHeight = 0.225;
const clearance = 0.001;

function touches(solid, x, z, radius) {
  const dx = x - solid.x, dz = z - solid.z;
  const localX = dx * solid.cos - dz * solid.sin;
  const localZ = dx * solid.sin + dz * solid.cos;
  const offX = Math.max(0, Math.abs(localX) - solid.w / 2);
  const offZ = Math.max(0, Math.abs(localZ) - solid.d / 2);
  return offX * offX + offZ * offZ < radius * radius;
}

export function createWalker(solids, position) {
  const body = { ...position, velocity: 0 };
  function allowed(x, y, z, nearby) {
    if (y >= levels[3] - 0.1 && x > 0 && x < 14 && z > 0 && z < 12 &&
        y + player.height > Math.min(roofHeight(x-player.radius,z+player.radius),
          roofHeight(x+player.radius,z+player.radius))) return false;
    return nearby.every(solid => solid.high <= y + clearance ||
      solid.low >= y + player.height - clearance || !touches(solid,x,z,player.radius));
  }
  function move(x, z, delta) {
    const near = solids.filter(s => s.high >= body.y-0.8 && s.low < body.y+2.25 &&
      Math.abs(s.x-body.x) < s.w/2+s.d/2+1 && Math.abs(s.z-body.z) < s.w/2+s.d/2+1);
    function tryMove(nx, nz) {
      if (nx < -25.1 || nx > 39.1 || nz < -21.1 || nz > 33.1) return;
      let top = body.y;
      for (const solid of near) {
        if (solid.high > top && solid.high <= body.y+stepHeight &&
            touches(solid,nx,nz,player.radius)) top = solid.high;
      }
      if (!allowed(nx,top,nz,near)) return;
      body.x=nx;
      body.z=nz;
      if (top > body.y) {
        body.y=top;
        body.velocity=0;
      }
    }
    if (x) tryMove(body.x+x,body.z);
    if (z) tryMove(body.x,body.z+z);
    body.velocity = Math.max(-12,body.velocity-12*delta);
    const next = body.y + body.velocity*delta;
    let floor = -Infinity;
    for (const solid of near) {
      if (solid.high <= body.y+clearance && solid.high >= next &&
          touches(solid,body.x,body.z,player.radius)) floor=Math.max(floor,solid.high);
    }
    body.y = Math.max(next,floor);
    if (floor >= next) body.velocity=0;
  }
  return { body, move };
}
