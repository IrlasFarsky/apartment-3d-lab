// SINGER-WALK-02: Independent first-person camera controller (experimental, no collisions yet)
import * as T from 'three';
import { DesktopInput } from './input-desktop.js';
import { TouchInput } from './input-touch.js';
import { HorizontalCollider, PLAYER_COLLISION } from './collision.js';
import { GroundSystem } from './grounding.js';
import { DoorController } from './door-controller.js';

export const WALK_CONFIG = Object.freeze({
  eyeHeight: 1.70,
  fov: 72,
  near: 0.05,
  far: 250,
  walkSpeed: 1.5,
  sprintSpeed: 3.0,
  maxDt: 0.05,
  maxPitch: T.MathUtils.degToRad(82),
});

// Verified safe spawns in Three.js world coordinates (X, Y_up, Z_plan):
// - outside: South-West approach facing main entrance 1-O055 (ground Y = -1.26 m -> eye Y = 0.44 m)
// - hall: Grand Hall inside main entrance 1-O055 (L1 floor Y = 0.00 m -> eye Y = 1.70 m)
export const WALK_SPAWNS = Object.freeze({
  outside: {
    id: 'outside',
    label: 'Снаружи особняка',
    floorY: -1.26,
    position: [26.80, -1.26 + WALK_CONFIG.eyeHeight, 12.20],
    lookAt: [21.844, 1.90, 9.2583],
  },
  library: {
    id: 'library',
    label: 'Библиотека (1 эт.)',
    floorY: 0.0,
    position: [13.36, WALK_CONFIG.eyeHeight, 3.8],
    lookAt: [13.36, 1.7, 0.0],
  },
  guest: {
    id: 'guest',
    label: 'Гостевая комната (1 эт.)',
    floorY: 0.0,
    position: [5.4, WALK_CONFIG.eyeHeight, 6.1],
    lookAt: [5.4, 1.7, 2.9],
  },
  dining: {
    id: 'dining',
    label: 'Столовая (1 эт.)',
    floorY: 0.0,
    position: [14.2875, WALK_CONFIG.eyeHeight, 15.0],
    lookAt: [14.2875, 1.7, 18.3],
  },
  breakfast: {
    id: 'breakfast',
    label: 'Комната для завтрака (1 эт.)',
    floorY: 0.0,
    position: [8.9, WALK_CONFIG.eyeHeight, 12.35],
    lookAt: [8.9, 1.7, 15.7],
  },
  cellarEntry: {id:'cellarEntry',label:'Вход в подвал',floorY:0,position:[7.3406,WALK_CONFIG.eyeHeight,9.55],lookAt:[7.3406,WALK_CONFIG.eyeHeight,10.7974]},
  basement: {id:'basement',label:'Подвал',floorY:-2.95,position:[12.192,-2.95+WALK_CONFIG.eyeHeight,9.398],lookAt:[6.5,-1.25,9.398]},
  attic: {id:'attic',label:'Мансарда',floorY:8.5344,position:[10,8.5344+WALK_CONFIG.eyeHeight,9.3],lookAt:[14.5,10.4,11.0]},
  bedroomThree: {id:'bedroomThree',label:'Спальня 3',floorY:4.2672,position:[110*.0254,4.2672+WALK_CONFIG.eyeHeight,530*.0254],lookAt:[70*.0254,5.85,615*.0254]},
  bedroomFour: {id:'bedroomFour',label:'Спальня 4',floorY:4.2672,position:[300*.0254,4.2672+WALK_CONFIG.eyeHeight,525*.0254],lookAt:[320*.0254,5.85,615*.0254]},
  bedroomFive: {id:'bedroomFive',label:'Спальня 5',floorY:4.2672,position:[610*.0254,4.2672+WALK_CONFIG.eyeHeight,580*.0254],lookAt:[570*.0254,5.85,690*.0254]},
  upperSitting: {id:'upperSitting',label:'Гостиная 2 эт.',floorY:4.2672,position:[760*.0254,4.2672+WALK_CONFIG.eyeHeight,200*.0254],lookAt:[770*.0254,5.85,30*.0254]},
  bathEast: {id:'bathEast',label:'Ванная 1',floorY:4.2672,position:[364*.0254,4.2672+WALK_CONFIG.eyeHeight,182*.0254],lookAt:[367*.0254,5.85,115*.0254]},
  bathWest: {id:'bathWest',label:'Ванная 2',floorY:4.2672,position:[453*.0254,4.2672+WALK_CONFIG.eyeHeight,600*.0254],lookAt:[466*.0254,5.85,690*.0254]},
  serviceEast: {id:'serviceEast',label:'Проход 2 эт.',floorY:4.2672,position:[364*.0254,4.2672+WALK_CONFIG.eyeHeight,280*.0254],lookAt:[400*.0254,5.85,260*.0254]},
  serviceWest: {id:'serviceWest',label:'Служебный холл',floorY:4.2672,position:[340*.0254,4.2672+WALK_CONFIG.eyeHeight,380*.0254],lookAt:[114*.0254,5.85,365*.0254]},
  bedroomTwo: {
    id: 'bedroomTwo',
    label: 'Спальня 2 (2 эт.)',
    floorY: 4.2672,
    position: [14.9, 4.2672+WALK_CONFIG.eyeHeight, 3.8],
    lookAt: [13.36, 5.85, 0.2],
  },
  bedroomOne: {
    id: 'bedroomOne',
    label: 'Спальня 1 (2 эт.)',
    floorY: 4.2672,
    position: [6.3, 4.2672+WALK_CONFIG.eyeHeight, 6.8],
    lookAt: [3.1, 5.85, 3.2],
  },
  upperHall: {
    id: 'upperHall',
    label: 'Холл 2 этажа',
    floorY: 4.2672,
    position: [15.1, 4.2672+WALK_CONFIG.eyeHeight, 9.55],
    lookAt: [13.3, 5.9672, 7.1],
  },
  vault: {
    id: 'vault',
    label: 'Хранилище (1 эт.)',
    floorY: 0.0,
    position: [485*.0254, WALK_CONFIG.eyeHeight, 468.5*.0254],
    lookAt: [511*.0254, 1.35, 475*.0254],
  },
  pantry: {
    id: 'pantry',
    label: 'Буфетная (1 эт.)',
    floorY: 0.0,
    position: [11.55, WALK_CONFIG.eyeHeight, 15.35],
    lookAt: [11.15, 1.55, 13.0],
  },
  kitchen: {
    id: 'kitchen',
    label: 'Кухня (1 эт.)',
    floorY: 0.0,
    position: [3.15, WALK_CONFIG.eyeHeight, 11.7],
    lookAt: [3.05, 1.7, 15.7],
  },
  living: {
    id: 'living',
    label: 'Гостиная (1 эт.)',
    floorY: 0.0,
    position: [18.8, WALK_CONFIG.eyeHeight, 6.05],
    lookAt: [21.8, 1.7, 3.8],
  },
  hall: {
    id: 'hall',
    label: 'Парадный холл (1 эт.)',
    floorY: 0.0,
    position: [18.20, 0.0 + WALK_CONFIG.eyeHeight, 9.26],
    lookAt: [12.00, 1.70, 9.26],
  },
});

export class WalkController {
  constructor({ canvas, onRender, onEnter, onExit, onStateChange, collisionSources }) {
    this.canvas = canvas;
    this.onRender = onRender;
    this.onEnter = onEnter || (() => {});
    this.onExit = onExit || (() => {});
    this.onStateChange = onStateChange || (() => {});

    // Extract interactive main entrance door BEFORE building static collider (zero duplication)
    this.door = collisionSources?.levels ? new DoorController(collisionSources.levels) : null;
    this.cellarDoor=collisionSources?.basement?.cellarDoor??null;

    this.collider = new HorizontalCollider();
    this.collisionStats = collisionSources
      ? this.collider.buildFromScene(collisionSources)
      : { meshCount: 0, triCount: 0, cellCount: 0 };
    if (this.door) this.collider.addDynamicDoor(this.door);
    for(const door of this.cellarDoor?.proxies??[])this.collider.addDynamicDoor(door);
    this.grounding = new GroundSystem();
    this.groundStats = collisionSources
      ? this.grounding.buildFromScene(collisionSources)
      : { meshCount: 0, triCount: 0, cellCount: 0, groundPlaneY: null };
    this.lastCollided = false;
    this.atticAccessEnabled=Boolean(collisionSources?.atticSupport);
    this.crouched=false;
    this.feetY = WALK_SPAWNS.outside.floorY;
    this.visualEyeY = WALK_SPAWNS.outside.floorY + WALK_CONFIG.eyeHeight;
    this.vy = 0;
    this.grounded = true;
    this.lastSafePos = { x: WALK_SPAWNS.outside.position[0], feetY: WALK_SPAWNS.outside.floorY, z: WALK_SPAWNS.outside.position[2] };
    this.recoveries = 0;

    this.camera = new T.PerspectiveCamera(
      WALK_CONFIG.fov,
      1,
      WALK_CONFIG.near,
      WALK_CONFIG.far
    );
    this.camera.rotation.order = 'YXZ';

    this.active = false;
    this.spawnId = 'outside';
    this.fixedEyeY = WALK_SPAWNS.outside.position[1];
    this.yaw = 0;
    this.pitch = 0;
    this.pointerLocked = false;

    this._rafId = null;
    this._lastTime = 0;
    this._loopCount = 0;
    this._forwardVec = new T.Vector3();
    this._rightVec = new T.Vector3();
    this._moveVec = new T.Vector3();

    this.input = new DesktopInput(
      canvas,
      (dx, dy) => this.look(dx, dy),
      (locked) => {
        this.pointerLocked = locked;
        this.onStateChange(this.getState());
      }
    );
    this.touch = new TouchInput(canvas.parentElement, (dx, dy) => this.look(dx, dy));

    this._onInteractKey = (e) => {
      if (!this.active || e.repeat || e.code !== 'KeyE') return;
      this.interact();
    };

    this._tick = (now) => {
      if (!this.active) {
        this._rafId = null;
        return;
      }
      const rawDt = this._lastTime ? (now - this._lastTime) / 1000 : 0;
      this._lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), WALK_CONFIG.maxDt);
      this.step(dt);
      this.onRender(this.camera);
      this._rafId = requestAnimationFrame(this._tick);
    };
  }

  getState() {
    return {
      active: this.active,
      spawnId: this.spawnId,
      spawnLabel: WALK_SPAWNS[this.spawnId].label,
      pointerLocked: this.pointerLocked,
      rafActive: this._rafId !== null,
      loopStarts: this._loopCount,
      position: this.camera.position.toArray(),
      feetY: this.feetY,
      vy: this.vy,
      grounded: this.grounded,
      recoveries: this.recoveries,
      doorInRange: Boolean(this.nearDoor()),
      doorOpen: Boolean(this.nearDoor()?.isOpen),
      doorLabel: this.cellarDoor&&this.nearDoor()===this.cellarDoor?"Подвал":"",
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }

  resize(width, height) {
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.active) this.onRender(this.camera);
  }

  setSpawn(spawnId) {
    const sp = WALK_SPAWNS[spawnId] || WALK_SPAWNS.outside;
    this.spawnId = sp.id;
    this.crouched=false;
    this.feetY = sp.floorY;
    this.vy = 0;
    this.grounded = true;
    this.fixedEyeY = sp.floorY + WALK_CONFIG.eyeHeight;
    this.visualEyeY = this.fixedEyeY;
    this.camera.position.set(sp.position[0], this.visualEyeY, sp.position[2]);
    this.lastSafePos = { x: sp.position[0], feetY: sp.floorY, z: sp.position[2] };

    const dir = new T.Vector3(
      sp.lookAt[0] - sp.position[0],
      sp.lookAt[1] - this.fixedEyeY,
      sp.lookAt[2] - sp.position[2]
    ).normalize();
    this.yaw = Math.atan2(-dir.x, -dir.z);
    this.pitch = T.MathUtils.clamp(
      Math.asin(T.MathUtils.clamp(dir.y, -1, 1)),
      -WALK_CONFIG.maxPitch,
      WALK_CONFIG.maxPitch
    );
    this._applyRotation();
    this.onStateChange(this.getState());
    if (this.active) this.onRender(this.camera);
  }

  nearDoor() {
    const {x,z}=this.camera.position;
    if(this.cellarDoor?.isPlayerInRange(x,z,this.feetY))return this.cellarDoor;
    return this.door?.isPlayerInRange(x,z,this.feetY)?this.door:null;
  }

  interact() {
    if (!this.active) return false;
    const door=this.nearDoor();
    if(!door)return false;
    door.toggle();
    this.onStateChange(this.getState());
    return true;
  }

  look(dx, dy) {
    if (!this.active) return;
    this.yaw -= dx;
    this.pitch = T.MathUtils.clamp(this.pitch - dy, -WALK_CONFIG.maxPitch, WALK_CONFIG.maxPitch);
    this._applyRotation();
  }

  _applyRotation() {
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  step(dt) {
    if (!this.active || dt <= 0) return;

    let px = this.camera.position.x;
    let pz = this.camera.position.z;
    // The existing stair exit and the reconstructed slab header have limited clearance.
    // A local automatic duck keeps the body and camera below the roof.
    // All ordinary rooms retain the original 600 mm diameter/1850 mm height.
    const lowExit=this.atticAccessEnabled&&this.feetY>7.45&&px>=6.45&&px<=8.25&&pz>=8.0&&pz<=9.7;
    const lowHeader=this.atticAccessEnabled&&this.feetY>=5.85&&this.feetY<7.2&&px>=4.15&&px<=5.20&&pz>=8.0&&pz<=9.7;
    this.crouched=lowExit||lowHeader||(this.crouched&&this.feetY>5.85&&this.collider.checkOverlap(px,pz,this.feetY,PLAYER_COLLISION.radius)>0);
    const bodyHeight=this.crouched?1.50:PLAYER_COLLISION.height;
    const eyeHeight=this.crouched?1.35:WALK_CONFIG.eyeHeight;
    if(this.crouched)this.visualEyeY=Math.min(this.visualEyeY,this.feetY+eyeHeight);

    const dm = this.input.getMoveInput();
    const tm = this.touch.getMoveInput();
    const forward = dm.forward + tm.forward;
    const right = dm.right + tm.right;
    const sprint = dm.sprint || tm.sprint;

    if (forward !== 0 || right !== 0) {
      this._forwardVec.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this._rightVec.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      this._moveVec.set(0, 0, 0)
        .addScaledVector(this._forwardVec, forward)
        .addScaledVector(this._rightVec, right);

      const len = this._moveVec.length();
      if (len > 0) {
        if (len > 1) this._moveVec.divideScalar(len);
        const speed = sprint ? WALK_CONFIG.sprintSpeed : WALK_CONFIG.walkSpeed;
        const dx = this._moveVec.x * speed * dt;
        const dz = this._moveVec.z * speed * dt;
        const res = this.collider.moveHorizontal(
          px, pz, dx, dz, this.feetY, PLAYER_COLLISION.radius, bodyHeight
        );
        px = res.x;
        pz = res.z;
        this.lastCollided = res.collided;
      }
    } else {
      this.lastCollided = false;
    }

    // Vertical gravity, floor grounding & automatic stair step-up/step-down
    const gRes = this.grounding.stepVertical(
      px, pz, this.feetY, this.vy, this.grounded, dt, PLAYER_COLLISION.radius, this.collider, bodyHeight
    );
    if (gRes.outOfBounds) {
      px = this.lastSafePos.x;
      pz = this.lastSafePos.z;
      this.feetY = this.lastSafePos.feetY;
      this.vy = 0;
      this.grounded = true;
      this.visualEyeY = this.feetY + WALK_CONFIG.eyeHeight;
      this.recoveries += 1;
    } else {
      this.feetY = gRes.feetY;
      this.vy = gRes.vy;
      this.grounded = gRes.grounded;
      if (this.grounded && this.collider.checkHeadroom(px, pz, this.feetY, PLAYER_COLLISION.radius, bodyHeight)) {
        this.lastSafePos = { x: px, feetY: this.feetY, z: pz };
      }
      const targetEyeY = this.feetY + eyeHeight;
      const alpha = 1 - Math.exp(-16 * dt);
      this.visualEyeY += (targetEyeY - this.visualEyeY) * alpha;
      if (Math.abs(targetEyeY - this.visualEyeY) < 1e-4) this.visualEyeY = targetEyeY;
    }
    this.camera.position.set(px, this.visualEyeY, pz);

    const previous=this._lastNearDoor;
    for(const door of [this.door,this.cellarDoor])door?.update(dt,px,pz,this.feetY,PLAYER_COLLISION.radius);
    const near=this.nearDoor();
    this._lastNearDoor=near;
    if(near!==previous)this.onStateChange(this.getState());
  }

  enter(spawnId = this.spawnId) {
    if (this.active) return;
    this.active = true;
    this.setSpawn(spawnId);
    this.onEnter(this.camera);
    this.input.enable();
    this.touch.enable();
    window.addEventListener('keydown', this._onInteractKey);
    if (this._rafId === null) {
      this._lastTime = 0;
      this._loopCount += 1;
      this._rafId = requestAnimationFrame(this._tick);
    }
    this.onStateChange(this.getState());
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener('keydown', this._onInteractKey);
    this.input.disable();
    this.touch.disable();
    this.onExit();
    this.onStateChange(this.getState());
  }

  toggle(spawnId) {
    if (this.active) this.exit();
    else this.enter(spawnId);
  }
}


