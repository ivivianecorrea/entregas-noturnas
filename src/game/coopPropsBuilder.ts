import * as THREE from 'three';
import type { Ps1MaterialSet } from './ps1Materials';
import type { AabbCollider, CoopConnectionPhase } from './types';
import { sampleLakeStateAt, waterSurfaceHeightAt } from './lakes';
import {
  floorHeightAt,
  resolveHorizontalCollision,
  STAMINA_RECOVERY_THRESHOLD,
  STAMINA_REGEN_PER_SEC,
  type MoveInput,
  type PlayerBodyState,
} from './physics';

export type CoopMountKind = 'none' | 'dragonfly' | 'giant_frog';

export const GIANT_FROG_GROUND_REST_HEIGHT = 0;
export const GIANT_FROG_MOUNT_Y_OFFSET = 0.05;
export const GIANT_FROG_RIDER_SEAT_Y_OFFSET = 1.32;
export const GIANT_FROG_FIRST_PERSON_EYE_HEIGHT = 2.42;
export const GIANT_FROG_THIRD_PERSON_EXTRA_DIST = 1.65;
export const GIANT_FROG_THIRD_PERSON_EXTRA_HEIGHT = 0.72;
export const GIANT_FROG_WALK_SPEED = 10.6;
export const GIANT_FROG_SPRINT_SPEED = 15.2;
export const GIANT_FROG_JUMP_VELOCITY = 11.4;
export const GIANT_FROG_GRAVITY = 22.5;
export const GIANT_FROG_COLLISION_RADIUS = 0.85;

// Cabin-local coordinates for the co-op upper bunk bed solid floor & climbable ladder
export const UPPER_BUNK_WALKABLE_TOP_Y = 2.02;
export const BUNK_LADDER_CLIMB_SPEED_UP = 2.65;
export const BUNK_LADDER_CLIMB_SPEED_DOWN = 2.35;

export const COOP_BUNK_COLLIDERS: readonly AabbCollider[] = [
  // Solid walkable upper bunk bed mattress surface (only collides above y=1.74 so lower bed stays clear)
  {
    minX: -3.04,
    maxX: -1.78,
    minZ: 1.24,
    maxZ: 3.24,
    minY: 1.74,
    maxY: 1.98,
    walkableTopY: UPPER_BUNK_WALKABLE_TOP_Y,
  },
  // Solid ladder rails blocking lateral pass-through from the floor up to the top rung
  {
    minX: -1.8,
    maxX: -1.68,
    minZ: 1.27,
    maxZ: 1.83,
    minY: 0.22,
    maxY: 1.82,
  },
];

export const BUNK_LADDER_CLIMB_ZONE = {
  minX: -1.94,
  maxX: -1.16,
  minZ: 1.15,
  maxZ: 1.96,
  minY: 0.16,
  maxY: UPPER_BUNK_WALKABLE_TOP_Y + 0.18,
} as const;

export function isPointInBunkLadderClimbZone(x: number, y: number, z: number): boolean {
  return (
    x >= BUNK_LADDER_CLIMB_ZONE.minX &&
    x <= BUNK_LADDER_CLIMB_ZONE.maxX &&
    z >= BUNK_LADDER_CLIMB_ZONE.minZ &&
    z <= BUNK_LADDER_CLIMB_ZONE.maxZ &&
    y >= BUNK_LADDER_CLIMB_ZONE.minY &&
    y <= BUNK_LADDER_CLIMB_ZONE.maxY
  );
}

/**
 * Smooth vertical ladder climb helper for the co-op bunk bed.
 * Holding forward toward the bed (or Space/ascend) climbs up onto the upper bunk mattress;
 * holding away or crouching climbs safely back down to the cabin floor.
 */
export function stepBunkLadderClimb(
  body: PlayerBodyState,
  input: { forward: number; strafe: number; ascend: number; crouching: boolean; jumpHeld: boolean },
  dt: number
): boolean {
  const clampedDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
  if (body.isMounted || !isPointInBunkLadderClimbZone(body.x, body.y, body.z)) {
    return false;
  }

  const sinYaw = Math.sin(body.yaw);
  const cosYaw = Math.cos(body.yaw);
  const wishX = -sinYaw * input.forward + cosYaw * input.strafe;
  const movingTowardBed = wishX < -0.2;
  const movingAwayFromBed = wishX > 0.28;
  const wantsUp = movingTowardBed || input.ascend > 0.15 || input.jumpHeld;
  const wantsDown = (input.crouching || input.ascend < -0.15 || (movingAwayFromBed && body.y > 0.42)) && !wantsUp;

  const cabinFloorY = 0.2;
  if (wantsUp && body.y < UPPER_BUNK_WALKABLE_TOP_Y + 0.04) {
    // Only engage upward climb when pressing into the ladder face or explicitly holding Space
    if (body.x > -1.78 || input.ascend > 0.15 || input.jumpHeld) {
      body.y = Math.min(UPPER_BUNK_WALKABLE_TOP_Y + 0.04, body.y + BUNK_LADDER_CLIMB_SPEED_UP * clampedDt);
      body.vy = 0;
      body.grounded = false;
      body.coyoteTimer = 0;
      // Gently crest onto the upper bunk surface once at top height
      if (body.y >= UPPER_BUNK_WALKABLE_TOP_Y - 0.02 && (movingTowardBed || body.x <= -1.62)) {
        body.x = Math.min(body.x, -1.96);
        body.y = UPPER_BUNK_WALKABLE_TOP_Y;
        body.grounded = true;
      }
      return true;
    }
  }

  if (wantsDown && body.y > cabinFloorY + 0.02) {
    // Gently step out to the ladder side when descending from the upper bunk edge
    if (body.x < -1.55) {
      body.x = Math.max(body.x, -1.5);
    }
    body.y = Math.max(cabinFloorY, body.y - BUNK_LADDER_CLIMB_SPEED_DOWN * clampedDt);
    body.vy = 0;
    body.grounded = body.y <= cabinFloorY + 0.02;
    return true;
  }

  return false;
}

/**
 * Co-op exclusive world props (bunk bed, frog plushie, giant frog mount)
 * appear whenever the player is hosting, joining, or connected to a co-op room.
 */
export function isCoopWorldModeActive(phase: CoopConnectionPhase): boolean {
  return phase === 'hosting' || phase === 'connecting' || phase === 'connected';
}

/**
 * Free-use mount rule: either player may ride either mount as long as the
 * remote peer is not currently riding that exact mount.
 */
export function canPlayerUseMount(
  requested: 'dragonfly' | 'giant_frog',
  remoteMountKind?: CoopMountKind | null
): boolean {
  return remoteMountKind !== requested;
}

export interface GiantFrogAnimPose {
  bodyBobY: number;
  bodyPitch: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  throatScale: number;
  hindHipRotX: number;
  hindKneeRotX: number;
  frontArmRotX: number;
  blinkScaleY: number;
}

export function computeGiantFrogAnimPose(
  elapsed: number,
  walkDistance: number,
  speed: number,
  mounted: boolean,
  airborne: boolean,
  vy: number
): GiantFrogAnimPose {
  const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
  const safeWalk = Number.isFinite(walkDistance) ? walkDistance : 0;
  const safeSpeed = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const safeVy = Number.isFinite(vy) ? vy : 0;

  // Periodic crisp retro eye blink (~every 4.2s)
  const blinkPhase = safeElapsed % 4.2;
  const blinkScaleY = blinkPhase > 4.02 && blinkPhase < 4.16 ? 0.16 : 1;

  if (mounted && airborne) {
    const leapFactor = Math.max(-1, Math.min(1, safeVy / GIANT_FROG_JUMP_VELOCITY));
    const stretch = 1 + Math.abs(leapFactor) * 0.14;
    return {
      bodyBobY: 0,
      bodyPitch: -0.22 * leapFactor,
      scaleX: 1 / Math.sqrt(stretch),
      scaleY: stretch,
      scaleZ: 1 + Math.abs(leapFactor) * 0.08,
      throatScale: 0.92,
      hindHipRotX: leapFactor > 0 ? 1.12 : 0.45,
      hindKneeRotX: leapFactor > 0 ? -0.35 : -1.05,
      frontArmRotX: leapFactor > 0 ? -0.58 : 0.35,
      blinkScaleY,
    };
  }

  const moveFactor = Math.min(1, safeSpeed / 4.5);
  if (moveFactor > 0.08) {
    // Rhythmic springy ground hop-stride synced to traveled distance
    const hopCycle = (safeWalk * 1.45) % Math.PI;
    const hopArc = Math.sin(hopCycle);
    const squash = 1 - Math.abs(hopArc - 0.5) * 0.12 * moveFactor;
    return {
      bodyBobY: Math.max(0, hopArc) * (mounted ? 0.34 : 0.22) * moveFactor,
      bodyPitch: (hopArc - 0.42) * 0.24 * moveFactor,
      scaleX: 1 / Math.sqrt(Math.max(0.75, squash)),
      scaleY: Math.max(0.84, 1 + (hopArc - 0.35) * 0.14 * moveFactor),
      scaleZ: 1 + (0.35 - hopArc) * 0.08 * moveFactor,
      throatScale: 1 + Math.sin(safeElapsed * 5.2) * 0.1,
      hindHipRotX: 0.25 + hopArc * 0.95 * moveFactor,
      hindKneeRotX: -1.1 + hopArc * 0.78 * moveFactor,
      frontArmRotX: -0.25 + (1 - hopArc) * 0.4 * moveFactor,
      blinkScaleY,
    };
  }

  // Calm idle breathing & vocal throat pulse
  const breath = Math.sin(safeElapsed * 2.1);
  const throatPulse = Math.max(0, Math.sin(safeElapsed * 3.1 + 0.4));
  const scaleY = 1 + breath * 0.032;
  const invXZ = 1 / Math.sqrt(scaleY);
  return {
    bodyBobY: Math.max(0, breath) * 0.025,
    bodyPitch: breath * 0.025,
    scaleX: invXZ,
    scaleY,
    scaleZ: invXZ,
    throatScale: 1 + throatPulse * 0.26,
    hindHipRotX: 0.14,
    hindKneeRotX: -0.95,
    frontArmRotX: 0.06,
    blinkScaleY,
  };
}

/**
 * Lightweight, non-trapping ground hop-run movement solver for riding the Giant Frog.
 * Keeps the frog grounded on terrain/bridges/shallow water and buoyant in deep lake water.
 */
export function stepGiantFrogMovement(
  body: PlayerBodyState,
  input: MoveInput,
  dt: number,
  colliders: AabbCollider[],
  stamina: number
): {
  stamina: number;
  jumped: boolean;
  landed: boolean;
  waterZone: 'dry' | 'shallow' | 'deep';
} {
  const clampedDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
  if (!Number.isFinite(body.vx)) body.vx = 0;
  if (!Number.isFinite(body.vy)) body.vy = 0;
  if (!Number.isFinite(body.vz)) body.vz = 0;
  if (!Number.isFinite(body.yaw)) body.yaw = 0;

  const sinYaw = Math.sin(body.yaw);
  const cosYaw = Math.cos(body.yaw);
  const wishX = -sinYaw * input.forward + cosYaw * input.strafe;
  const wishZ = -cosYaw * input.forward - sinYaw * input.strafe;
  const wishLen = Math.hypot(wishX, wishZ);
  const inputMag = Math.min(1, Math.hypot(input.forward, input.strafe));
  const nx = wishLen > 0.001 ? (wishX / wishLen) * inputMag : 0;
  const nz = wishLen > 0.001 ? (wishZ / wishLen) * inputMag : 0;

  const boostActive = Boolean(input.sprintBoostActive);
  const speed = (input.sprint || boostActive ? GIANT_FROG_SPRINT_SPEED : GIANT_FROG_WALK_SPEED) *
    (boostActive ? 1.15 : 1);
  const accel = body.grounded ? 11.5 : 5.5;
  const damp = 1 - Math.exp(-accel * clampedDt);
  body.vx += (nx * speed - body.vx) * damp;
  body.vz += (nz * speed - body.vz) * damp;

  const lakeSample = sampleLakeStateAt(body.x, body.z);
  const inWaterBody = lakeSample.inLake && body.y < lakeSample.waterLevel - 0.1;
  const waterZone: 'dry' | 'shallow' | 'deep' =
    inWaterBody && lakeSample.waterLevel - body.y >= 0.72
      ? 'deep'
      : inWaterBody
      ? 'shallow'
      : 'dry';

  const prevGrounded = body.grounded;
  let jumped = false;
  let landed = false;

  if (body.grounded) {
    body.coyoteTimer = 0.14;
  } else {
    body.coyoteTimer = Math.max(0, body.coyoteTimer - clampedDt);
  }
  if (input.jumpJustPressed) {
    body.jumpBufferTimer = 0.14;
  } else {
    body.jumpBufferTimer = Math.max(0, body.jumpBufferTimer - clampedDt);
  }

  if (waterZone === 'deep') {
    const surfaceY = lakeSample.waterLevel - 0.32;
    body.grounded = false;
    if (body.jumpBufferTimer > 0) {
      body.vy = GIANT_FROG_JUMP_VELOCITY * 0.92;
      body.jumpBufferTimer = 0;
      jumped = true;
    } else {
      const buoyancy = Math.max(-2.5, Math.min(4.2, (surfaceY - body.y) * 6.5));
      body.vy += (buoyancy - body.vy) * (1 - Math.exp(-6.0 * clampedDt));
    }
  } else {
    if (body.jumpBufferTimer > 0 && body.coyoteTimer > 0) {
      body.vy = GIANT_FROG_JUMP_VELOCITY;
      body.grounded = false;
      body.coyoteTimer = 0;
      body.jumpBufferTimer = 0;
      jumped = true;
    }
    body.vy -= GIANT_FROG_GRAVITY * clampedDt;
  }

  const moveDist = Math.hypot(body.vx * clampedDt, body.vz * clampedDt);
  const subSteps = Math.max(1, Math.ceil(moveDist / 0.18));
  const subDt = clampedDt / subSteps;
  for (let s = 0; s < subSteps; s++) {
    const nextX = body.x + body.vx * subDt;
    const nextZ = body.z + body.vz * subDt;
    const resolved = resolveHorizontalCollision(
      nextX,
      body.y,
      nextZ,
      GIANT_FROG_COLLISION_RADIUS,
      colliders
    );
    body.x = resolved.x;
    body.z = resolved.z;
    body.y += body.vy * subDt;

    const floorY = floorHeightAt(body.x, body.z);
    if (body.y <= floorY) {
      body.y = floorY;
      if (body.vy < -2.2 && !prevGrounded) landed = true;
      body.vy = 0;
      body.grounded = true;
    } else if (waterZone !== 'deep' && body.y - floorY > 0.08) {
      body.grounded = false;
    }
  }

  // Ensure frog never sinks below water floor floor safety
  const waterY = waterSurfaceHeightAt(body.x, body.z);
  if (waterY > floorHeightAt(body.x, body.z) && body.y < waterY - 1.35) {
    body.y = waterY - 1.35;
  }

  body.isCrouching = false;
  body.walkDistance += moveDist;

  // Riding the giant frog recovers player stamina calmly
  const maxStaminaCap = Math.max(10, input.maxStamina ?? 100);
  const regenMult = Math.max(0.25, Math.min(2, input.staminaRegenMult ?? 1));
  const nextStamina = Math.min(maxStaminaCap, stamina + STAMINA_REGEN_PER_SEC * regenMult * clampedDt);
  if (body.staminaExhausted && nextStamina >= STAMINA_RECOVERY_THRESHOLD) {
    body.staminaExhausted = false;
  }

  return { stamina: nextStamina, jumped, landed, waterZone };
}

type PixelTexMaker = (
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  textures: THREE.Texture[],
  transparent?: boolean
) => THREE.CanvasTexture;

export interface GiantFrogLegRig {
  hipPivot: THREE.Group;
  kneePivot: THREE.Group;
  side: -1 | 1;
}

export interface GiantFrogMountRefs {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  throatMesh: THREE.Mesh;
  eyeLidL: THREE.Mesh;
  eyeLidR: THREE.Mesh;
  hindLegs: GiantFrogLegRig[];
  frontLegs: THREE.Group[];
  saddleCushion: THREE.Mesh;
  reinAnchorL: THREE.Object3D;
  reinAnchorR: THREE.Object3D;
  applyPose: (pose: GiantFrogAnimPose) => void;
}

/**
 * Low-poly PS1 Giant Frog mount (olive/moss palette, stylized golden eyes,
 * courier saddle, inflatable vocal sac, articulated legs). Bottom-center pivoted.
 */
export function buildGiantFrogMount(params: {
  mats: Ps1MaterialSet;
  hitProxyMat: THREE.MeshBasicMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  textures: THREE.Texture[];
  makePixelTex: PixelTexMaker;
  hash2d: (x: number, y: number, seed?: number) => number;
}): GiantFrogMountRefs {
  const { mats, hitProxyMat, trackGeo, trackMat, textures, makePixelTex, hash2d } = params;

  const skinTex = makePixelTex(
    32,
    32,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const n = hash2d(x, y, 211);
          const mottled = n > 0.72 ? '#456632' : n < 0.24 ? '#6e9650' : '#587d3f';
          ctx.fillStyle = mottled;
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Subtle moss-olive dorsal spots
      ctx.fillStyle = '#385428';
      ctx.fillRect(4, 6, 5, 4);
      ctx.fillRect(19, 4, 6, 5);
      ctx.fillRect(10, 17, 7, 5);
      ctx.fillRect(23, 21, 5, 4);
      ctx.fillStyle = '#7ba359';
      ctx.fillRect(5, 7, 2, 2);
      ctx.fillRect(20, 5, 2, 2);
    },
    textures
  );

  const frogSkinMat = mats.makeMat({ color: 0xffffff, map: skinTex }, { affineScale: 0.4 });
  const frogDarkMat = mats.makeMat({ color: 0x3b572a });
  const frogBellyMat = mats.makeMat({ color: 0xd9cf9f });
  const frogEyeWhiteMat = mats.makeMat({ color: 0xf4c44e, emissive: 0x6e4a0c, emissiveIntensity: 0.25 });
  const frogPupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1a1512 }));
  const frogGlintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false }));
  const leatherMat = mats.makeMat({ color: 0x522e16 });
  const cushionMat = mats.makeMat({ color: 0x993a32 });

  const group = new THREE.Group();
  group.name = 'coop_giant_frog_mount';

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.72, 0);
  group.add(bodyPivot);

  // Primary silhouette: plump low-poly torso + broad smiling head
  const torso = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.86, 0)), frogSkinMat);
  torso.scale.set(1.12, 0.76, 1.32);
  torso.position.set(0, 0.04, -0.06);
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.34, 1.38)), frogBellyMat);
  belly.position.set(0, -0.26, 0.04);
  bodyPivot.add(belly);

  const head = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.68, 0)), frogSkinMat);
  head.scale.set(1.22, 0.7, 0.92);
  head.position.set(0, 0.24, 0.78);
  bodyPivot.add(head);

  const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.22, 0.42)), frogSkinMat);
  snout.position.set(0, 0.14, 1.18);
  bodyPivot.add(snout);

  const smileLine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.06, 0.08)), frogDarkMat);
  smileLine.position.set(0, 0.1, 1.38);
  bodyPivot.add(smileLine);

  // Inflatable vocal throat sac
  const throatMesh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.38, 0)), frogBellyMat);
  throatMesh.scale.set(1.18, 0.65, 0.95);
  throatMesh.position.set(0, -0.1, 0.92);
  bodyPivot.add(throatMesh);

  // Stylized bulging golden-amber eyes with horizontal frog pupils & blink lids
  const eyeSocketGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const eyeballGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.2, 0.22));
  const pupilGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.075, 0.06));
  const glintGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.04));
  const lidGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.24, 0.26));
  const eyeLids: THREE.Mesh[] = [];

  for (const side of [-1, 1] as const) {
    const mound = new THREE.Mesh(eyeSocketGeo, frogSkinMat);
    mound.position.set(side * 0.44, 0.6, 0.86);
    const eyeball = new THREE.Mesh(eyeballGeo, frogEyeWhiteMat);
    eyeball.position.set(side * 0.44, 0.66, 0.96);
    const pupil = new THREE.Mesh(pupilGeo, frogPupilMat);
    pupil.position.set(side * 0.44, 0.67, 1.07);
    const glint = new THREE.Mesh(glintGeo, frogGlintMat);
    glint.position.set(side * 0.4 + 0.04, 0.72, 1.08);
    const lid = new THREE.Mesh(lidGeo, frogDarkMat);
    lid.position.set(side * 0.44, 0.66, 0.96);
    lid.scale.set(1, 0.05, 1);
    bodyPivot.add(mound, eyeball, pupil, glint, lid);
    eyeLids.push(lid);
  }

  // Courier leather strap & cozy red woven saddle cushion
  const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.14, 0.34)), leatherMat);
  strap.position.set(0, 0.46, -0.02);
  bodyPivot.add(strap);

  const saddleBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.14, 0.88)), leatherMat);
  saddleBase.position.set(0, 0.62, -0.06);
  bodyPivot.add(saddleBase);

  const saddleCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.12, 0.74)), cushionMat);
  saddleCushion.position.set(0, 0.72, -0.06);
  bodyPivot.add(saddleCushion);

  // Front leather neck collar & brass harness rings anchoring the continuous reins
  const collarMat = mats.makeMat({ color: 0x4f2c16, map: mats.barkMat.map });
  const reinAnchorL = new THREE.Object3D();
  const reinAnchorR = new THREE.Object3D();
  for (const side of [-1, 1] as const) {
    const reinStrap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.54)), collarMat);
    reinStrap.position.set(side * 0.44, 0.56, 0.24);
    reinStrap.rotation.x = 0.24;
    reinStrap.rotation.y = side * -0.18;
    const brassRing = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.065, 0)), mats.brassMat);
    brassRing.position.set(side * 0.52, 0.52, 0.48);
    bodyPivot.add(reinStrap, brassRing);
    if (side === -1) {
      reinAnchorL.position.set(-0.52, 0.52, 0.48);
      bodyPivot.add(reinAnchorL);
    } else {
      reinAnchorR.position.set(0.52, 0.52, 0.48);
      bodyPivot.add(reinAnchorR);
    }
  }

  // Articulated hind legs (thigh + calf + webbed foot resting flush on ground at y=0)
  const hindLegs: GiantFrogLegRig[] = [];
  const thighGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.62, 0.78));
  const calfGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.68, 0.36));
  const webFootGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.12, 0.66));

  for (const side of [-1, 1] as const) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.76, -0.08, -0.58);
    const thigh = new THREE.Mesh(thighGeo, frogSkinMat);
    thigh.position.set(side * 0.12, -0.14, -0.18);
    thigh.rotation.x = -0.35;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(side * 0.16, -0.36, -0.44);
    const calf = new THREE.Mesh(calfGeo, frogDarkMat);
    calf.position.set(0, -0.18, 0.18);
    calf.rotation.x = 0.42;
    const foot = new THREE.Mesh(webFootGeo, frogDarkMat);
    foot.position.set(0, -0.24, 0.46);
    kneePivot.add(calf, foot);
    hipPivot.add(kneePivot);
    bodyPivot.add(hipPivot);
    hindLegs.push({ hipPivot, kneePivot, side });
  }

  // Front arms planted near ground level at front
  const frontLegs: THREE.Group[] = [];
  const armGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.62, 0.28));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.12, 0.42));
  for (const side of [-1, 1] as const) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.68, -0.16, 0.66);
    const arm = new THREE.Mesh(armGeo, frogSkinMat);
    arm.position.set(0, -0.24, 0.08);
    arm.rotation.x = -0.18;
    const hand = new THREE.Mesh(handGeo, frogDarkMat);
    hand.position.set(0, -0.52, 0.22);
    armPivot.add(arm, hand);
    bodyPivot.add(armPivot);
    frontLegs.push(armPivot);
  }

  // Generous raycast hit proxy tagged 'giant_frog'
  const hitProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.85, 2.55)), hitProxyMat);
  hitProxy.position.set(0, 0.92, 0.18);
  hitProxy.userData.interactableId = 'giant_frog';
  group.add(hitProxy);

  const applyPose = (pose: GiantFrogAnimPose) => {
    bodyPivot.position.y = 0.72 + pose.bodyBobY;
    bodyPivot.rotation.x = pose.bodyPitch;
    bodyPivot.scale.set(pose.scaleX, pose.scaleY, pose.scaleZ);
    throatMesh.scale.set(1.18 * pose.throatScale, 0.65 * pose.throatScale, 0.95 * pose.throatScale);
    eyeLids[0].scale.y = Math.max(0.04, 1 - pose.blinkScaleY);
    eyeLids[1].scale.y = Math.max(0.04, 1 - pose.blinkScaleY);
    eyeLids[0].visible = pose.blinkScaleY < 0.85;
    eyeLids[1].visible = pose.blinkScaleY < 0.85;
    for (const hl of hindLegs) {
      hl.hipPivot.rotation.x = pose.hindHipRotX;
      hl.kneePivot.rotation.x = pose.hindKneeRotX;
    }
    for (const fl of frontLegs) {
      fl.rotation.x = pose.frontArmRotX;
    }
  };

  applyPose(computeGiantFrogAnimPose(0, 0, 0, false, false, 0));

  return {
    group,
    bodyPivot,
    throatMesh,
    eyeLidL: eyeLids[0],
    eyeLidR: eyeLids[1],
    hindLegs,
    frontLegs,
    saddleCushion,
    reinAnchorL,
    reinAnchorR,
    applyPose,
  };
}

/**
 * Cute pixelated knit Frog Plushie matching the dragonfly plushie aesthetic.
 */
export function buildFrogPlushie(params: {
  mats: Ps1MaterialSet;
  hitProxyMat: THREE.MeshBasicMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  textures: THREE.Texture[];
  makePixelTex: PixelTexMaker;
  hash2d: (x: number, y: number, seed?: number) => number;
}): {
  group: THREE.Group;
  squishPivot: THREE.Group;
  triggerSqueeze: () => void;
  update: (dt: number) => void;
} {
  const { mats, hitProxyMat, trackGeo, trackMat, textures, makePixelTex, hash2d } = params;

  const frogPlushTex = makePixelTex(
    24,
    24,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const knit = (x + y) % 2 === 0;
          const n = hash2d(x, y, 137);
          ctx.fillStyle = knit ? (n > 0.5 ? '#61914a' : '#537f3e') : '#466e34';
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#efe0c4';
      ctx.fillRect(6, 14, 12, 9);
      ctx.fillStyle = '#335225';
      ctx.fillRect(10, 11, 4, 1);
    },
    textures
  );

  const bodyMat = mats.makeMat({ color: 0xffffff, map: frogPlushTex }, { affineScale: 0.35 });
  const bellyMat = mats.makeMat({ color: 0xefe0c4 });
  const eyeMat = mats.makeMat({ color: 0x1b1514 });
  const glintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff5dc, fog: false }));
  const blushMat = mats.makeMat({ color: 0xe68a8a });

  const group = new THREE.Group();
  group.name = 'coop_frog_plushie';
  const squishPivot = new THREE.Group();
  group.add(squishPivot);

  const body = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.13, 0)), bodyMat);
  body.scale.set(1.18, 0.85, 1.05);
  body.position.set(0, 0.1, 0);

  const belly = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.08, 0.13)), bellyMat);
  belly.position.set(0, 0.055, 0.06);

  const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.17)), bodyMat);
  head.position.set(0, 0.185, 0.03);

  const eyeBumpGeo = trackGeo(new THREE.DodecahedronGeometry(0.052, 0));
  const eyeGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.04, 0.025));
  const glintGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.012, 0.01));
  const blushGeo = trackGeo(new THREE.BoxGeometry(0.034, 0.018, 0.016));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.056, 0.035, 0.085));

  for (const sx of [-1, 1] as const) {
    const bump = new THREE.Mesh(eyeBumpGeo, bodyMat);
    bump.position.set(sx * 0.082, 0.255, 0.055);
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx * 0.082, 0.26, 0.095);
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(sx * 0.075 + 0.006, 0.27, 0.106);
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(sx * 0.088, 0.165, 0.112);
    const foot = new THREE.Mesh(footGeo, bodyMat);
    foot.position.set(sx * 0.11, 0.02, 0.055);
    const backFoot = new THREE.Mesh(footGeo, bodyMat);
    backFoot.position.set(sx * 0.125, 0.022, -0.055);
    squishPivot.add(bump, eye, glint, blush, foot, backFoot);
  }

  const smile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.014, 0.016)), eyeMat);
  smile.position.set(0, 0.162, 0.115);
  squishPivot.add(body, belly, head, smile);

  const hitProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.36, 0.42)), hitProxyMat);
  hitProxy.position.set(0, 0.16, 0);
  hitProxy.userData.interactableId = 'frog_plush';
  group.add(hitProxy);

  let squishTimer = 0;
  const triggerSqueeze = () => {
    squishTimer = 0.55;
  };
  const update = (dt: number) => {
    if (squishTimer <= 0) {
      squishPivot.scale.set(1, 1, 1);
      squishPivot.position.y = 0;
      return;
    }
    squishTimer = Math.max(0, squishTimer - dt);
    const t = 1 - squishTimer / 0.55;
    const bounce = Math.sin(t * Math.PI * 3) * (1 - t);
    const sy = 1 - bounce * 0.28;
    const sxz = 1 / Math.sqrt(Math.max(0.55, sy));
    squishPivot.scale.set(sxz, sy, sxz);
    squishPivot.position.y = Math.max(0, Math.sin(t * Math.PI * 2) * (1 - t) * 0.055);
  };

  return { group, squishPivot, triggerSqueeze, update };
}

/**
 * Tiny low-poly Frog Charm attached alongside the Dragonfly & Mushroom charms
 * on the cabin interior door keychain (`keychainPivot`).
 */
export function buildFrogKeychainCharm(params: {
  mats: Ps1MaterialSet;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  cordMat: THREE.Material;
}): { charmCord: THREE.Mesh; charmGroup: THREE.Group } {
  const { mats, trackGeo, cordMat } = params;

  const charmCord = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.068, 4)),
    cordMat
  );
  charmCord.position.set(0, -0.036, -0.008);
  charmCord.rotation.x = 0.16;

  const charmGroup = new THREE.Group();
  charmGroup.name = 'frog_keychain_charm';
  charmGroup.position.set(0, -0.078, -0.015);

  const frogMat = mats.makeMat({ color: 0x5c8c46 });
  const bellyMat = mats.makeMat({ color: 0xe8ddc0 });
  const eyeMat = mats.makeMat({ color: 0xffd259, emissive: 0x6b4a0c, emissiveIntensity: 0.3 });
  const pupilMat = mats.makeMat({ color: 0x1a1412 });

  const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.024, 0.022)), frogMat);
  const belly = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.014, 0.006)), bellyMat);
  belly.position.set(0, -0.003, -0.01);

  const eyeBumpGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.012, 0.012));
  const pupilGeo = trackGeo(new THREE.BoxGeometry(0.006, 0.006, 0.004));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.009, 0.012, 0.009));

  for (const sx of [-1, 1] as const) {
    const eye = new THREE.Mesh(eyeBumpGeo, eyeMat);
    eye.position.set(sx * 0.011, 0.014, -0.003);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(sx * 0.011, 0.015, -0.01);
    const leg = new THREE.Mesh(legGeo, frogMat);
    leg.position.set(sx * 0.017, -0.012, 0);
    charmGroup.add(eye, pupil, leg);
  }
  charmGroup.add(body, belly);

  return { charmCord, charmGroup };
}

/**
 * Co-op exclusive rustic wooden upper bunk bed + functional side ladder.
 * Built in cabin-local coordinates aligned directly above the single bed
 * (bed center at x=-2.4, z=2.23, bed frame x∈[-3.025,-1.775], z∈[1.205,3.255]).
 */
export function buildCoopBunkBedOverlay(params: {
  mats: Ps1MaterialSet;
  hitProxyMat: THREE.MeshBasicMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  textures: THREE.Texture[];
  makePixelTex: PixelTexMaker;
  hash2d: (x: number, y: number, seed?: number) => number;
  pillowTex: THREE.Texture;
  foldedThrowTex: THREE.Texture;
}): {
  bunkGroup: THREE.Group;
  frogPlush: ReturnType<typeof buildFrogPlushie>;
} {
  const { mats, hitProxyMat, trackGeo, trackMat, textures, makePixelTex, hash2d, pillowTex, foldedThrowTex } = params;

  const bunkGroup = new THREE.Group();
  bunkGroup.name = 'coop_bunk_bed_overlay';
  bunkGroup.visible = false;

  const woodMat = mats.barkMat;
  const plankMat = mats.cabinWallMat;

  // Cozy moss-green patchwork quilt for the upper bunk (frog theme!)
  const upperQuiltTex = makePixelTex(
    32,
    32,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const patch = ((x >> 3) + (y >> 3)) % 2 === 0;
          ctx.fillStyle = patch ? '#4d783d' : '#658f4e';
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#e6dac1';
      ctx.fillRect(0, h - 6, w, 3);
      ctx.fillStyle = '#365429';
      for (let i = 0; i < w; i += 8) {
        ctx.fillRect(i, 0, 1, h);
      }
    },
    textures
  );

  // 4 tall corner posts tucked tightly around the existing bed bounds
  const postGeo = trackGeo(new THREE.BoxGeometry(0.1, 2.38, 0.1));
  const bedCenterX = -2.4;
  const bedCenterZ = 2.23; // 1.45 + bedGroup.position.z (0.78)
  for (const px of [-2.98, -1.82]) {
    for (const pz of [1.24, 3.22]) {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 1.38, pz);
      bunkGroup.add(post);
    }
  }

  // Upper bunk platform frame & slats
  const upperFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.14, 2.04)), plankMat);
  upperFrame.position.set(bedCenterX, 1.84, bedCenterZ);
  bunkGroup.add(upperFrame);

  // Upper mattress, sheet, moss quilt & pillow
  const upperSheet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.14, 0.08, 1.9)),
    mats.makeMat({ color: 0xe6dac1 })
  );
  upperSheet.position.set(bedCenterX, 1.94, bedCenterZ);
  const upperQuilt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 0.12, 1.34)),
    mats.makeMat({ color: 0xffffff, map: upperQuiltTex }, { affineScale: 0.4 })
  );
  upperQuilt.position.set(bedCenterX, 1.99, bedCenterZ - 0.28);
  const upperThrow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.2, 0.1, 0.34)),
    mats.makeMat({ color: 0xffffff, map: foldedThrowTex }, { affineScale: 0.4 })
  );
  upperThrow.position.set(bedCenterX, 2.06, bedCenterZ - 0.72);
  const upperPillow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.82, 0.16, 0.4)),
    mats.makeMat({ color: 0xffffff, map: pillowTex }, { affineScale: 0.35 })
  );
  upperPillow.position.set(bedCenterX, 2.03, bedCenterZ + 0.7);
  upperPillow.rotation.x = 0.14;
  bunkGroup.add(upperSheet, upperQuilt, upperThrow, upperPillow);

  // Headboard, footboard, and side safety rails (leaving ladder entry gap on +X foot side)
  const upperHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.32, 0.08)), woodMat);
  upperHead.position.set(bedCenterX, 2.1, 3.22);
  const upperFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.26, 0.08)), woodMat);
  upperFoot.position.set(bedCenterX, 2.07, 1.24);
  const innerRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.12, 1.38)), woodMat);
  innerRail.position.set(-1.82, 2.24, 2.52);
  const outerRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.12, 1.96)), woodMat);
  outerRail.position.set(-2.98, 2.24, bedCenterZ);
  bunkGroup.add(upperHead, upperFoot, innerRail, outerRail);

  // Functional side ladder facing inward (+X) at the foot end of the bed (clear of walls & doorway)
  const ladderRailGeo = trackGeo(new THREE.BoxGeometry(0.06, 1.96, 0.06));
  const ladderRailL = new THREE.Mesh(ladderRailGeo, woodMat);
  ladderRailL.position.set(-1.74, 1.18, 1.32);
  const ladderRailR = new THREE.Mesh(ladderRailGeo, woodMat);
  ladderRailR.position.set(-1.74, 1.18, 1.78);
  bunkGroup.add(ladderRailL, ladderRailR);

  const rungGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.44));
  for (let i = 0; i < 5; i++) {
    const rung = new THREE.Mesh(rungGeo, plankMat);
    rung.position.set(-1.74, 0.46 + i * 0.34, 1.55);
    bunkGroup.add(rung);
  }

  // Interactive hit proxy on ladder/upper bunk mapped cleanly to 'bed' so resting/sleeping works seamlessly
  const ladderHitProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 1.8, 0.62)),
    hitProxyMat
  );
  ladderHitProxy.position.set(-1.72, 1.15, 1.55);
  ladderHitProxy.userData.interactableId = 'bed';
  bunkGroup.add(ladderHitProxy);

  // Cute frog plushie perched snugly on the upper bunk folded throw!
  const frogPlush = buildFrogPlushie({
    mats,
    hitProxyMat,
    trackGeo,
    trackMat,
    textures,
    makePixelTex,
    hash2d,
  });
  frogPlush.group.position.set(-2.06, 2.09, 1.62);
  frogPlush.group.rotation.set(0.06, 0.85, -0.04);
  bunkGroup.add(frogPlush.group);

  return { bunkGroup, frogPlush };
}
