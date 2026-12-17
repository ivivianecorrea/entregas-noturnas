import { createOrdersForDay, TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import {
  generateLakeAquaticFlora,
  sampleLakeBathymetryElevation,
  sampleLakeStateAt,
  SHALLOW_WATER_MAX_DEPTH,
  walkableLilyPadHeightAt,
  waterSurfaceHeightAt,
} from './lakes';
import {
  bridgeApproachFlatnessAt,
  bridgeDeckHeightAt,
  bridgeRavineOffsetAt,
} from './routes';
import { addTownStaticColliders } from './townLayout';
import { CABIN_MIRROR_COLLIDER } from './cabinMirror';
import { WOOD_SHED_POS } from './cabinFireCold';
import { computeDragonflyGroundRunBlend } from './dragonflyCare';
import {
  addLoreStaticColliders,
  sampleThreeKeysClearingTerrainY,
} from './worldLoreLandmarks';
import type { AabbCollider, DeliveryOrder } from './types';

export const LAKE_AQUATIC_FLORA = generateLakeAquaticFlora(2026);

export { TOWN_A, TOWN_B, TOWN_C };
export const WORLD_RADIUS = 640;
export const PLAYER_RADIUS = 0.45;
export const PLAYER_COLLISION_HEIGHT = 1.72;
export const PLAYER_CROUCH_COLLISION_HEIGHT = 1.12;
export const PLAYER_EYE_HEIGHT = 1.08;
export const PLAYER_CROUCH_EYE_HEIGHT = 0.82;
export const WALK_SPEED = 5.4;
export const CROUCH_WALK_SPEED_MULT = 0.52;
export const EXHAUSTED_WALK_SPEED = 3.5;
export const SPRINT_SPEED = 8.6;
export const STAMINA_SPRINT_DRAIN_PER_SEC = 100 / 12;
export const STAMINA_REGEN_PER_SEC = 100 / 5;
export const STAMINA_RECOVERY_THRESHOLD = 22;
export const JUMP_VELOCITY = 6.8;
export const GRAVITY = 18.5;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;
export const SAFE_DISMOUNT_ALTITUDE = 4.2;
export const DRAGONFLY_MAX_FLY_HEIGHT = 6.0;
export const CAMERA_NEAR_PLANE = 0.05;
export const PLAYER_MOUNT_EYE_HEIGHT = 1.42;
export const DRAGONFLY_MOUNT_FORWARD_OFFSET = 0.24;
export const DRAGONFLY_MOUNT_Y_OFFSET = 0.08;
export const DRAGONFLY_MOUNT_MIN_ALTITUDE = 0.93;
export const DRAGONFLY_MOUNT_SCALE = 1.0;

export interface MountedDragonflyPose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
}

export function canSafelyDismount(x: number, y: number, z: number): boolean {
  const safeBase = Math.max(floorHeightAt(x, z), waterSurfaceHeightAt(x, z));
  return y - safeBase <= SAFE_DISMOUNT_ALTITUDE;
}

export const CABIN_CENTER = { x: 0, z: 0 };
export const WELL_POS = { x: -5.85, z: 0.25 };
export const PIER_CENTER = { x: 0, z: 14 };
export const CABIN_ROOF_PEAK_HEIGHT = 5.65;
export const CABIN_CHIMNEY_PEAK_HEIGHT = 6.1;
export const TITLE_CAMERA_ROOF_CLEARANCE = 1.25;
export const TITLE_CAMERA_MIN_Y_OFFSET =
  CABIN_CHIMNEY_PEAK_HEIGHT + TITLE_CAMERA_ROOF_CLEARANCE;

export interface TitleOrbitCameraPose {
  x: number;
  y: number;
  z: number;
  lookAtX: number;
  lookAtY: number;
  lookAtZ: number;
}

export function computeTitleOrbitCameraPose(
  elapsed: number,
  cabinBaseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z)
): TitleOrbitCameraPose {
  const angle = elapsed * 0.14;
  const x = CABIN_CENTER.x + Math.sin(angle) * 11.2;
  const z = CABIN_CENTER.z + 5.8 + Math.cos(angle) * 11.4;
  const rawY = cabinBaseY + 7.8 + Math.sin(elapsed * 0.4) * 0.45;
  const minSafeY = cabinBaseY + TITLE_CAMERA_MIN_Y_OFFSET;
  return {
    x,
    y: Math.max(rawY, minSafeY),
    z,
    lookAtX: CABIN_CENTER.x,
    lookAtY: cabinBaseY + 2.2,
    lookAtZ: CABIN_CENTER.z + 4.2,
  };
}

export interface PlayerBodyState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  walkDistance: number;
  isMounted: boolean;
  isCrouching?: boolean;
  staminaExhausted?: boolean;
}

export interface MoveInput {
  forward: number; // -1..1
  strafe: number; // -1..1
  sprint: boolean;
  crouching?: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  ascend: number; // -1..1 for dragonfly flight
  sprintBoostActive?: boolean;
  dragonflySpeedMult?: number;
  dragonflyAgilityMult?: number;
  dragonflyMaxAltitude?: number;
  dragonflyCanSprint?: boolean;
  walkSpeedMult?: number;
  staminaRegenMult?: number;
  jumpVelocityMult?: number;
  maxStamina?: number;
}

/**
 * Deterministic terrain heightfield.
 * Keeps the cabin clearing (r < 12), pier, and all 3 4-block towns flat so foundations sit flush,
 * and carves smooth shallow-to-deep bathymetry basins for forest lakes.
 */
export function groundHeightAt(x: number, z: number): number {
  const dCabin = Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z);
  const dPier = Math.hypot(x - PIER_CENTER.x, z - PIER_CENTER.z);
  const dTownA = Math.hypot(x - TOWN_A.x, z - TOWN_A.z);
  const dTownB = Math.hypot(x - TOWN_B.x, z - TOWN_B.z);
  const dTownC = Math.hypot(x - TOWN_C.x, z - TOWN_C.z);

  // Smooth clearing plateaus around key landmarks & narrow bridge approaches
  const cabinFlat = smoothstep(8.5, 17.0, dCabin);
  const pierFlat = smoothstep(5.0, 12.0, dPier);
  const townAFlat = smoothstep(35.0, 48.0, dTownA);
  const townBFlat = smoothstep(35.0, 48.0, dTownB);
  const townCFlat = smoothstep(35.0, 48.0, dTownC);
  const bridgeFlat = bridgeApproachFlatnessAt(x, z);
  const flatness = cabinFlat * pierFlat * townAFlat * townBFlat * townCFlat * bridgeFlat;

  // Gentle rolling low-poly forest hills + rim elevation beyond playable zone
  const rolling =
    Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.45 +
    Math.sin(x * 0.14 + 1.2) * Math.sin(z * 0.12) * 0.55;

  const distOrigin = Math.hypot(x, z);
  const rimLift = Math.max(0, distOrigin - (WORLD_RADIUS - 36)) * 0.35;

  const baseTerrain = Math.max(0, rolling * flatness + rimLift) + bridgeRavineOffsetAt(x, z);
  const withLakes = sampleLakeBathymetryElevation(x, z, baseTerrain).bedY;
  return sampleThreeKeysClearingTerrainY(x, z, withLakes);
}

/**
 * Walkable surface elevation including narrow wooden bridge decks over ravines.
 */
export function floorHeightAt(x: number, z: number): number {
  return Math.max(groundHeightAt(x, z), bridgeDeckHeightAt(x, z));
}

export function createCachedGroundSampler(
  sampler: (x: number, z: number) => number = groundHeightAt,
  threshold = 0.04
): (x: number, z: number) => number {
  let hasCached = false;
  let lastX = 0;
  let lastZ = 0;
  let lastY = 0;
  return (x: number, z: number) => {
    if (hasCached && Math.abs(x - lastX) <= threshold && Math.abs(z - lastZ) <= threshold) {
      return lastY;
    }
    const y = sampler(x, z);
    hasCached = true;
    lastX = x;
    lastZ = z;
    lastY = y;
    return y;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Town static colliders are generated from townLayout.ts so interiors, doorways, and blocks match 3D meshes 1:1.

export const CABIN_DOOR_HINGE_X = -0.75;
export const CABIN_DOOR_HINGE_Z = 3.45;
export const CABIN_DOOR_HALF_WIDTH = 0.76;
export const CABIN_DOOR_HALF_THICKNESS = 0.14;
export const CABIN_DOOR_MAX_OPEN_ANGLE = 1.62;

export function createStaticColliders(): AabbCollider[] {
  // Cabin is 7m wide (-3.5..3.5), 7m deep (-3.5..3.5), with hinged door opening x in [-0.80, +0.80]
  const colliders: AabbCollider[] = [
    // Reinforced Cabin outer walls (0.62m thick, 6.5m tall, prioritized after interior props)
    // Back wall
    { minX: -3.82, maxX: 3.82, minZ: -3.82, maxZ: -3.2, maxY: 6.5, isWall: true },
    // Left (West) wall (behind bed, bookshelves, photo gallery board)
    { minX: -3.82, maxX: -3.2, minZ: -3.82, maxZ: 3.82, maxY: 6.5, isWall: true },
    // Right (East) wall
    { minX: 3.2, maxX: 3.82, minZ: -3.82, maxZ: 3.82, maxY: 6.5, isWall: true },
    // Front-left wall + doorway trim (solid up to x = -0.80)
    { minX: -3.82, maxX: -0.8, minZ: 3.2, maxZ: 3.82, maxY: 6.5, isWall: true },
    // Front-right wall + doorway trim (solid from x = +0.80)
    { minX: 0.8, maxX: 3.82, minZ: 3.2, maxZ: 3.82, maxY: 6.5, isWall: true },
    // Doorway lintel / header above the door opening (blocks jumping through upper doorway)
    { minX: -0.85, maxX: 0.85, minZ: 3.2, maxZ: 3.82, minY: 2.65, maxY: 6.5, isWall: true },
    // Interior workbench (left-back)
    { minX: -3.5, maxX: -1.5, minZ: -3.5, maxZ: -1.7, maxY: 1.2 },
    // Interior potion shelf (left wall between cauldron and bookcase)
    { minX: -3.55, maxX: -2.6, minZ: -1.35, maxZ: 0.05, maxY: 2.25 },
    // Interior oil tank (right-back)
    { minX: 1.7, maxX: 3.5, minZ: -3.5, maxZ: -1.7, maxY: 1.4 },
    // Interior bed (left-front corner; flush into wall corner so side collision only pushes inward, walkable top mattress at y=0.75)
    {
      minX: -3.65,
      maxX: -1.75,
      minZ: 1.2,
      maxZ: 3.65,
      maxY: 0.68,
      walkableTopY: 0.75,
    },
    // Photo Gallery Board mounted above the bed on the West wall (solid physical frame + ledge)
    {
      minX: -3.55,
      maxX: -3.02,
      minZ: 0.94,
      maxZ: 3.18,
      minY: 1.58,
      maxY: 3.16,
    },
    // Interior packing station workbench (right-front corner)
    { minX: 1.75, maxX: 3.5, minZ: 0.4, maxZ: 2.2, maxY: 1.25 },
    // Interior study desk & chair (east window nook)
    { minX: 2.26, maxX: 3.5, minZ: -1.28, maxZ: -0.02, maxY: 1.18 },
    // Relocated low bookcase (west wall gap between potion shelf and bed)
    { minX: -3.55, maxX: -2.74, minZ: 0.08, maxZ: 1.12, maxY: 1.2 },
    // Interior coat & hat rack beside the front doorway (right side)
    { minX: 1.54, maxX: 2.04, minZ: 2.76, maxZ: 3.5, maxY: 1.85 },
    // Interior standing full-body mirror in the southeast cabin corner
    { ...CABIN_MIRROR_COLLIDER },
    // Exterior stone water well on the west side of the cabin
    {
      minX: WELL_POS.x - 0.76,
      maxX: WELL_POS.x + 0.76,
      minZ: WELL_POS.z - 0.76,
      maxZ: WELL_POS.z + 0.76,
      maxY: 2.8,
    },
    // Exterior small wooden firewood shed on the east side of the cabin
    {
      minX: WOOD_SHED_POS.x - 0.72,
      maxX: WOOD_SHED_POS.x + 0.72,
      minZ: WOOD_SHED_POS.z - 0.98,
      maxZ: WOOD_SHED_POS.z + 0.98,
      maxY: 2.4,
    },
  ];

  addTownStaticColliders(colliders, 'mushroom_skylight');
  addTownStaticColliders(colliders, 'mirror_bridge');
  addTownStaticColliders(colliders, 'willow_root');
  addLoreStaticColliders(colliders);

  return colliders;
}

export function createCabinDoorCollider(): AabbCollider {
  const collider: AabbCollider = {
    minX: -0.8,
    maxX: 0.8,
    minZ: 3.31,
    maxZ: 3.59,
    maxY: 4.0,
  };
  syncCabinDoorCollider(collider, 0);
  return collider;
}

export function syncCabinDoorCollider(collider: AabbCollider, openProgress: number): void {
  const t = Number.isFinite(openProgress) ? Math.max(0, Math.min(1, openProgress)) : 0;
  const angleY = -t * CABIN_DOOR_MAX_OPEN_ANGLE;
  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);

  // Hinge sits at (-0.75, 3.45); leaf extends along local +X by 2 * CABIN_DOOR_HALF_WIDTH
  const centerX = CABIN_DOOR_HINGE_X + CABIN_DOOR_HALF_WIDTH * cosY;
  const centerZ = CABIN_DOOR_HINGE_Z - CABIN_DOOR_HALF_WIDTH * sinY;

  collider.obb = {
    centerX,
    centerZ,
    halfW: CABIN_DOOR_HALF_WIDTH,
    halfD: CABIN_DOOR_HALF_THICKNESS,
    angleY,
  };

  const extX = Math.abs(CABIN_DOOR_HALF_WIDTH * cosY) + Math.abs(CABIN_DOOR_HALF_THICKNESS * sinY);
  const extZ = Math.abs(CABIN_DOOR_HALF_WIDTH * sinY) + Math.abs(CABIN_DOOR_HALF_THICKNESS * cosY);
  collider.minX = centerX - extX;
  collider.maxX = centerX + extX;
  collider.minZ = centerZ - extZ;
  collider.maxZ = centerZ + extZ;
  collider.maxY = 4.0;
}

function resolveCircleAgainstCollider(
  outX: number,
  outZ: number,
  y: number,
  radius: number,
  box: AabbCollider,
  collisionHeight = PLAYER_COLLISION_HEIGHT
): { x: number; z: number } {
  if (y >= box.maxY) return { x: outX, z: outZ };
  if (box.minY !== undefined && y + collisionHeight <= box.minY) {
    return { x: outX, z: outZ };
  }

  if (box.obb) {
    const { centerX, centerZ, halfW, halfD, angleY } = box.obb;
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const dxW = outX - centerX;
    const dzW = outZ - centerZ;
    // Transform into local door coordinates
    const localX = dxW * cosY - dzW * sinY;
    const localZ = dxW * sinY + dzW * cosY;

    const clampedX = Math.max(-halfW, Math.min(localX, halfW));
    const clampedZ = Math.max(-halfD, Math.min(localZ, halfD));
    const penX = localX - clampedX;
    const penZ = localZ - clampedZ;
    const distSq = penX * penX + penZ * penZ;

    if (distSq < radius * radius) {
      let pushLocalX = 0;
      let pushLocalZ = 0;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        pushLocalX = (penX / dist) * push;
        pushLocalZ = (penZ / dist) * push;
      } else {
        const leftPen = Math.abs(localX + halfW);
        const rightPen = Math.abs(halfW - localX);
        const backPen = Math.abs(localZ + halfD);
        const frontPen = Math.abs(halfD - localZ);
        const minPen = Math.min(leftPen, rightPen, backPen, frontPen);
        if (minPen === leftPen) pushLocalX = -halfW - radius - localX;
        else if (minPen === rightPen) pushLocalX = halfW + radius - localX;
        else if (minPen === backPen) pushLocalZ = -halfD - radius - localZ;
        else pushLocalZ = halfD + radius - localZ;
      }
      return {
        x: outX + pushLocalX * cosY + pushLocalZ * sinY,
        z: outZ - pushLocalX * sinY + pushLocalZ * cosY,
      };
    }
    return { x: outX, z: outZ };
  }

  const closestX = Math.max(box.minX, Math.min(outX, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(outZ, box.maxZ));
  const dx = outX - closestX;
  const dz = outZ - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq < radius * radius) {
    const dist = Math.sqrt(distSq);
    if (dist > 0.0001) {
      const push = radius - dist;
      return {
        x: outX + (dx / dist) * push,
        z: outZ + (dz / dist) * push,
      };
    }
    // Inside AABB: push out along nearest edge
    const leftPen = Math.abs(outX - box.minX);
    const rightPen = Math.abs(box.maxX - outX);
    const topPen = Math.abs(outZ - box.minZ);
    const botPen = Math.abs(box.maxZ - outZ);
    const minPen = Math.min(leftPen, rightPen, topPen, botPen);
    if (minPen === leftPen) return { x: box.minX - radius, z: outZ };
    if (minPen === rightPen) return { x: box.maxX + radius, z: outZ };
    if (minPen === topPen) return { x: outX, z: box.minZ - radius };
    return { x: outX, z: box.maxZ + radius };
  }

  return { x: outX, z: outZ };
}

export function resolveHorizontalCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
  colliders: AabbCollider[],
  collisionHeight = PLAYER_COLLISION_HEIGHT
): { x: number; z: number } {
  let outX = x;
  let outZ = z;

  // Multi-pass solver resolving interior props first and structural walls last so props never push player through walls
  for (let pass = 0; pass < 4; pass++) {
    for (const box of colliders) {
      if (box.isWall) continue;
      const res = resolveCircleAgainstCollider(outX, outZ, y, radius, box, collisionHeight);
      outX = res.x;
      outZ = res.z;
    }
    for (const box of colliders) {
      if (!box.isWall) continue;
      const res = resolveCircleAgainstCollider(outX, outZ, y, radius, box, collisionHeight);
      outX = res.x;
      outZ = res.z;
    }
  }

  // Clamp inside natural perimeter radius
  const r = Math.hypot(outX, outZ);
  const maxPlayable = WORLD_RADIUS - 6;
  if (r > maxPlayable) {
    const scale = maxPlayable / r;
    outX *= scale;
    outZ *= scale;
  }

  return { x: outX, z: outZ };
}

export function cabinCeilingMaxYAt(
  x: number,
  z: number,
  collisionHeight = PLAYER_COLLISION_HEIGHT
): number {
  if (Math.abs(x) < 3.45 && Math.abs(z) < 3.45) {
    const roofInnerY = 5.35 - Math.abs(x) * 0.56;
    return Math.max(1.4, roofInnerY - collisionHeight);
  }
  return Infinity;
}

export function walkableSurfaceHeightAt(
  x: number,
  y: number,
  z: number,
  prevY: number,
  colliders: AabbCollider[]
): number {
  let surfaceY = floorHeightAt(x, z);
  const footMargin = 0.16;

  // Walkable floating lily pads act as light solid platforms above lake water
  const lilyY = walkableLilyPadHeightAt(x, z, LAKE_AQUATIC_FLORA.lilyPads);
  if (lilyY > -Infinity && (prevY >= lilyY - 0.22 || y >= lilyY - 0.14)) {
    if (lilyY > surfaceY) {
      surfaceY = lilyY;
    }
  }

  for (const box of colliders) {
    if (box.walkableTopY === undefined) continue;
    if (
      x >= box.minX - footMargin &&
      x <= box.maxX + footMargin &&
      z >= box.minZ - footMargin &&
      z <= box.maxZ + footMargin
    ) {
      if (prevY >= box.walkableTopY - 0.14 || y >= box.walkableTopY - 0.1) {
        if (box.walkableTopY > surfaceY) {
          surfaceY = box.walkableTopY;
        }
      }
    }
  }

  return surfaceY;
}

export function sanitizeMountedTakeoffState(
  body: PlayerBodyState,
  colliders: AabbCollider[],
  takeoffBoost = 1,
  maxAltitude = DRAGONFLY_MAX_FLY_HEIGHT
): void {
  const safeBoost = Number.isFinite(takeoffBoost) ? Math.max(0.5, Math.min(takeoffBoost, 3)) : 1;
  const safeMaxAlt = Number.isFinite(maxAltitude)
    ? Math.max(4.5, Math.min(DRAGONFLY_MAX_FLY_HEIGHT, maxAltitude))
    : DRAGONFLY_MAX_FLY_HEIGHT;
  const rawX = Number.isFinite(body.x) ? body.x : PIER_CENTER.x;
  const rawZ = Number.isFinite(body.z) ? body.z : PIER_CENTER.z;
  const preliminaryY = Number.isFinite(body.y) ? body.y : floorHeightAt(PIER_CENTER.x, PIER_CENTER.z);

  const resolved = resolveHorizontalCollision(rawX, preliminaryY, rawZ, 0.95, colliders);
  body.x = Number.isFinite(resolved.x) ? resolved.x : PIER_CENTER.x;
  body.z = Number.isFinite(resolved.z) ? resolved.z : PIER_CENTER.z;

  const groundY = floorHeightAt(body.x, body.z);
  const safeGroundY = Number.isFinite(groundY) ? groundY : 0;
  const safeCurY = Number.isFinite(body.y) ? body.y : safeGroundY;
  const minTakeoffY = safeGroundY + 2.4 * safeBoost;
  const targetY = Math.max(safeCurY + 1.8 * safeBoost, minTakeoffY);
  body.y = Math.min(
    safeGroundY + safeMaxAlt,
    Math.max(safeGroundY + DRAGONFLY_MOUNT_MIN_ALTITUDE, targetY)
  );

  body.vx = Number.isFinite(body.vx) ? body.vx : 0;
  body.vz = Number.isFinite(body.vz) ? body.vz : 0;
  body.vy = 4.5 * safeBoost;
  body.yaw = Number.isFinite(body.yaw) ? body.yaw : 0;
  body.pitch = Number.isFinite(body.pitch) ? Math.max(-1.25, Math.min(1.25, body.pitch)) : 0;
  body.grounded = false;
  body.isMounted = true;
}

export function computeMountedDragonflyPose(
  body: Pick<PlayerBodyState, 'x' | 'y' | 'z' | 'vy' | 'yaw'>,
  elapsed: number,
  bankAngle = 0,
  overWater = false
): MountedDragonflyPose {
  const safeX = Number.isFinite(body.x) ? body.x : PIER_CENTER.x;
  const safeZ = Number.isFinite(body.z) ? body.z : PIER_CENTER.z;
  const safeGround = floorHeightAt(safeX, safeZ);
  const safeY = Number.isFinite(body.y)
    ? Math.max(safeGround + DRAGONFLY_MOUNT_MIN_ALTITUDE, body.y)
    : safeGround + 2.0;
  const safeYaw = Number.isFinite(body.yaw) ? body.yaw : 0;
  const safeVy = Number.isFinite(body.vy) ? body.vy : 0;
  const safeTime = Number.isFinite(elapsed) ? elapsed : 0;
  const safeBank = Number.isFinite(bankAngle) ? Math.max(-0.22, Math.min(0.22, bankAngle)) : 0;

  const groundRunMix = computeDragonflyGroundRunBlend(safeY - safeGround, overWater);
  const sinY = Math.sin(safeYaw);
  const cosY = Math.cos(safeYaw);
  const hoverBob = Math.sin(safeTime * 5.2) * 0.03 * (1 - groundRunMix);

  // Local +Z of dragonflyGroup is its head; yaw + Math.PI aligns +Z with camera forward (-sinYaw, -cosYaw).
  // Negative rotX lifts the head upward when climbing (+vy).
  const rotX =
    Math.max(-0.14, Math.min(0.14, -safeVy * 0.02)) * (1 - 0.85 * groundRunMix);
  const rotZ = safeBank * (1 - 0.72 * groundRunMix);

  return {
    x: safeX - sinY * DRAGONFLY_MOUNT_FORWARD_OFFSET,
    y: safeY + DRAGONFLY_MOUNT_Y_OFFSET + hoverBob,
    z: safeZ - cosY * DRAGONFLY_MOUNT_FORWARD_OFFSET,
    rotX,
    rotY: safeYaw + Math.PI,
    rotZ,
    scale: DRAGONFLY_MOUNT_SCALE,
  };
}

export function stepPlayerMovement(
  body: PlayerBodyState,
  input: MoveInput,
  dt: number,
  colliders: AabbCollider[],
  stamina: number
): {
  stamina: number;
  jumped: boolean;
  landed: boolean;
  hitCeiling: boolean;
  waterZone: 'dry' | 'shallow' | 'deep';
  submergedEye: boolean;
} {
  const clampedDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;

  if (body.isMounted) {
    if (!Number.isFinite(body.x) || !Number.isFinite(body.z)) {
      body.x = PIER_CENTER.x;
      body.z = PIER_CENTER.z;
    }
    if (!Number.isFinite(body.y)) {
      body.y = Math.max(floorHeightAt(body.x, body.z), waterSurfaceHeightAt(body.x, body.z)) + 2.0;
    }
    if (!Number.isFinite(body.vx)) body.vx = 0;
    if (!Number.isFinite(body.vy)) body.vy = 0;
    if (!Number.isFinite(body.vz)) body.vz = 0;
    if (!Number.isFinite(body.yaw)) body.yaw = 0;

    // Dragonfly flight kinematics: responsive glide + altitude control + Oficina da Libélula upgrades
    const speedUpgrade = input.dragonflySpeedMult ?? 1;
    const agilityUpgrade = input.dragonflyAgilityMult ?? 1;
    const effectiveSprint = Boolean(input.sprint) && input.dragonflyCanSprint !== false;
    const flySpeed = (effectiveSprint ? 16.5 : 11.2) * speedUpgrade;
    const sinYaw = Math.sin(body.yaw);
    const cosYaw = Math.cos(body.yaw);

    // Forward vector is (-sinYaw, -cosYaw) in Three.js standard YXZ camera space
    const wishX = -sinYaw * input.forward + cosYaw * input.strafe;
    const wishZ = -cosYaw * input.forward - sinYaw * input.strafe;
    const wishLen = Math.hypot(wishX, wishZ);
    const inputMag = Math.min(1, Math.hypot(input.forward, input.strafe));
    const nx = wishLen > 0.001 ? (wishX / wishLen) * inputMag : 0;
    const nz = wishLen > 0.001 ? (wishZ / wishLen) * inputMag : 0;

    const dampFactor = 1 - Math.exp(-6.5 * agilityUpgrade * clampedDt);
    body.vx += (nx * flySpeed - body.vx) * dampFactor;
    body.vz += (nz * flySpeed - body.vz) * dampFactor;

    const maxFlyHeight = Math.max(
      4.5,
      Math.min(DRAGONFLY_MAX_FLY_HEIGHT, input.dragonflyMaxAltitude ?? DRAGONFLY_MAX_FLY_HEIGHT)
    );
    const groundBefore = Math.max(floorHeightAt(body.x, body.z), waterSurfaceHeightAt(body.x, body.z));
    const relAltBefore = body.y - groundBefore;
    const softZone = 1.15;
    let effectiveAscend = input.ascend;
    if (input.ascend > 0) {
      if (relAltBefore >= maxFlyHeight) {
        effectiveAscend = 0;
      } else if (relAltBefore > maxFlyHeight - softZone) {
        effectiveAscend = input.ascend * ((maxFlyHeight - relAltBefore) / softZone);
      }
    }

    const targetVy = effectiveAscend * 7.5 * agilityUpgrade;
    body.vy += (targetVy - body.vy) * (1 - Math.exp(-7.0 * agilityUpgrade * clampedDt));

    const nextX = body.x + body.vx * clampedDt;
    const nextZ = body.z + body.vz * clampedDt;
    const resolved = resolveHorizontalCollision(nextX, body.y, nextZ, 0.95, colliders);
    const pushX = resolved.x - nextX;
    const pushZ = resolved.z - nextZ;
    const pushLen = Math.hypot(pushX, pushZ);
    if (pushLen > 0.0001) {
      const nX = pushX / pushLen;
      const nZ = pushZ / pushLen;
      const vn = body.vx * nX + body.vz * nZ;
      if (vn < 0) {
        body.vx -= vn * nX;
        body.vz -= vn * nZ;
      }
    }
    body.x = resolved.x;
    body.z = resolved.z;

    const ground = Math.max(floorHeightAt(body.x, body.z), waterSurfaceHeightAt(body.x, body.z));
    const minFlyY = ground + DRAGONFLY_MOUNT_MIN_ALTITUDE;
    const maxFlyY = ground + maxFlyHeight;
    const rawY = body.y + body.vy * clampedDt;
    if (rawY <= minFlyY) {
      body.y = minFlyY;
      if (body.vy < 0) body.vy = 0;
    } else if (rawY >= maxFlyY) {
      // Smoothly level along terrain contours without an abrupt ceiling slam
      if (body.y > maxFlyY + 0.05) {
        body.y = body.y + (maxFlyY - body.y) * (1 - Math.exp(-6.5 * clampedDt));
      } else {
        body.y = maxFlyY;
      }
      if (body.vy > 0) {
        body.vy *= Math.exp(-12 * clampedDt);
        if (body.vy < 0.05) body.vy = 0;
      }
    } else {
      body.y = rawY;
    }
    const hitCeiling = input.ascend > 0 && (body.y >= maxFlyY - 0.14 || rawY >= maxFlyY - 0.05);

    body.grounded = false;
    body.isCrouching = false;
    body.walkDistance += Math.hypot(body.vx, body.vz) * clampedDt;
    // Dragonfly flight never consumes player stamina; allow calm recovery while flying
    const maxStaminaCap = Math.max(10, input.maxStamina ?? 100);
    const regenMult = Math.max(0.25, Math.min(2, input.staminaRegenMult ?? 1));
    const flightStamina = Math.min(
      maxStaminaCap,
      stamina + STAMINA_REGEN_PER_SEC * regenMult * clampedDt
    );
    if (body.staminaExhausted && flightStamina >= STAMINA_RECOVERY_THRESHOLD) {
      body.staminaExhausted = false;
    }
    return {
      stamina: flightStamina,
      jumped: false,
      landed: false,
      hitCeiling,
      waterZone: 'dry',
      submergedEye: false,
    };
  }

  // On-foot FPP physics (including shallow wading & deep lake swimming/diving)
  const lilyTopAtPlayer = walkableLilyPadHeightAt(body.x, body.z, LAKE_AQUATIC_FLORA.lilyPads);
  const onLilyPad = lilyTopAtPlayer > -Infinity && body.y >= lilyTopAtPlayer - 0.22;
  const lakeSample = sampleLakeStateAt(body.x, body.z);
  const inWaterBody = !onLilyPad && lakeSample.inLake && body.y < lakeSample.waterLevel - 0.04;
  const isDeepSwimming =
    inWaterBody &&
    (lakeSample.depth >= SHALLOW_WATER_MAX_DEPTH || lakeSample.waterLevel - body.y >= 1.05);
  const waterZone: 'dry' | 'shallow' | 'deep' = isDeepSwimming
    ? 'deep'
    : inWaterBody
    ? 'shallow'
    : 'dry';

  const crouching = Boolean(input.crouching) && waterZone !== 'deep';
  body.isCrouching = crouching;
  const collisionHeight = crouching ? PLAYER_CROUCH_COLLISION_HEIGHT : PLAYER_COLLISION_HEIGHT;

  const wantsMove = Math.abs(input.forward) > 0.01 || Math.abs(input.strafe) > 0.01;
  const boostActive = Boolean(input.sprintBoostActive);
  let exhausted = Boolean(body.staminaExhausted) && !boostActive;
  if (stamina <= 0 && !boostActive) {
    exhausted = true;
  }

  const canSprint =
    !crouching &&
    (input.sprint || boostActive) &&
    wantsMove &&
    !exhausted &&
    (stamina > 0 || boostActive);
  const baseSpeed = canSprint
    ? SPRINT_SPEED * (boostActive ? 1.38 : 1)
    : exhausted
    ? EXHAUSTED_WALK_SPEED
    : WALK_SPEED;
  const waterSpeedScale =
    waterZone === 'deep'
      ? 0.62
      : waterZone === 'shallow'
      ? 1 - 0.36 * Math.min(1, lakeSample.depth / SHALLOW_WATER_MAX_DEPTH)
      : 1;
  const crouchSpeedScale = crouching ? CROUCH_WALK_SPEED_MULT : 1;
  const speed =
    baseSpeed *
    Math.max(0.4, Math.min(1.6, input.walkSpeedMult ?? 1)) *
    waterSpeedScale *
    crouchSpeedScale;
  const jumpMult = Math.max(0.75, Math.min(1.5, input.jumpVelocityMult ?? 1));

  const maxStaminaCap = Math.max(10, input.maxStamina ?? 100);
  let nextStamina = Math.min(maxStaminaCap, stamina);
  if (boostActive) {
    nextStamina = maxStaminaCap;
    exhausted = false;
  } else if (canSprint) {
    nextStamina = Math.max(0, Math.min(maxStaminaCap, stamina) - STAMINA_SPRINT_DRAIN_PER_SEC * clampedDt);
    if (nextStamina <= 0) {
      nextStamina = 0;
      exhausted = true;
    }
  } else {
    const regenMult = Math.max(0.25, Math.min(2.2, input.staminaRegenMult ?? 1));
    nextStamina = Math.min(maxStaminaCap, stamina + STAMINA_REGEN_PER_SEC * regenMult * clampedDt);
    if (exhausted && nextStamina >= STAMINA_RECOVERY_THRESHOLD) {
      exhausted = false;
    }
  }
  body.staminaExhausted = exhausted;

  const sinYaw = Math.sin(body.yaw);
  const cosYaw = Math.cos(body.yaw);
  const wishX = -sinYaw * input.forward + cosYaw * input.strafe;
  const wishZ = -cosYaw * input.forward - sinYaw * input.strafe;
  const wishLen = Math.hypot(wishX, wishZ);
  const inputMag = Math.min(1, Math.hypot(input.forward, input.strafe));
  const nx = wishLen > 0.001 ? (wishX / wishLen) * inputMag : 0;
  const nz = wishLen > 0.001 ? (wishZ / wishLen) * inputMag : 0;

  const accel = waterZone === 'deep' ? 5.2 : body.grounded ? 14 : 6;
  const damp = 1 - Math.exp(-accel * clampedDt);
  body.vx += (nx * speed - body.vx) * damp;
  body.vz += (nz * speed - body.vz) * damp;

  let jumped = false;

  if (waterZone === 'deep') {
    // Buoyant deep-water swim & dive physics (keeps eyes comfortably above surface while floating)
    const floatTargetY = lakeSample.waterLevel - (PLAYER_EYE_HEIGHT - 0.34);
    body.grounded = false;
    body.coyoteTimer = 0;
    body.jumpBufferTimer = 0;

    if (input.jumpJustPressed && body.y >= floatTargetY - 0.3) {
      // Hop upward out of water onto shallow shores or lily pads
      body.vy = 5.8 * jumpMult;
      jumped = true;
    } else if (input.ascend > 0) {
      const targetVy = 4.0;
      body.vy += (targetVy - body.vy) * (1 - Math.exp(-7.5 * clampedDt));
    } else if (input.ascend < 0) {
      const targetVy = -3.4;
      body.vy += (targetVy - body.vy) * (1 - Math.exp(-6.5 * clampedDt));
    } else {
      const buoyancyVy = Math.max(-2.6, Math.min(3.2, (floatTargetY - body.y) * 5.2));
      body.vy += (buoyancyVy - body.vy) * (1 - Math.exp(-4.8 * clampedDt));
    }
  } else {
    // Coyote time & jump buffer on dry ground / shallow water / lily pads
    if (body.grounded) {
      body.coyoteTimer = COYOTE_TIME;
    } else {
      body.coyoteTimer = Math.max(0, body.coyoteTimer - clampedDt);
    }

    if (input.jumpJustPressed) {
      body.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else {
      body.jumpBufferTimer = Math.max(0, body.jumpBufferTimer - clampedDt);
    }

    if (body.jumpBufferTimer > 0 && body.coyoteTimer > 0) {
      const shallowJumpFactor = waterZone === 'shallow' ? 0.86 : 1.0;
      body.vy = JUMP_VELOCITY * jumpMult * shallowJumpFactor;
      body.grounded = false;
      body.coyoteTimer = 0;
      body.jumpBufferTimer = 0;
      jumped = true;
    }

    // Variable jump cut on early release
    if (!input.jumpHeld && body.vy > 2.0) {
      body.vy *= Math.pow(0.45, clampedDt * 12);
    }

    body.vy -= GRAVITY * clampedDt;
  }

  const prevGrounded = body.grounded;
  const moveDist = Math.hypot(body.vx * clampedDt, body.vz * clampedDt);
  const subSteps = Math.max(1, Math.ceil(moveDist / 0.12));
  const subDt = clampedDt / subSteps;

  let landed = false;
  for (let s = 0; s < subSteps; s++) {
    const prevY = body.y;
    const nextX = body.x + body.vx * subDt;
    const nextZ = body.z + body.vz * subDt;
    const resolved = resolveHorizontalCollision(
      nextX,
      body.y,
      nextZ,
      PLAYER_RADIUS,
      colliders,
      collisionHeight
    );
    body.x = resolved.x;
    body.z = resolved.z;

    let nextY = body.y + body.vy * subDt;
    const ceilingY = cabinCeilingMaxYAt(body.x, body.z, collisionHeight);
    if (nextY > ceilingY) {
      nextY = ceilingY;
      if (body.vy > 0) body.vy = 0;
    }

    const surfaceY = walkableSurfaceHeightAt(body.x, nextY, body.z, prevY, colliders);
    if (nextY <= surfaceY) {
      body.y = surfaceY;
      if (!prevGrounded && body.vy < -3.0 && waterZone !== 'deep') {
        landed = true;
      }
      body.vy = 0;
      body.grounded = true;
    } else {
      body.y = nextY;
      body.grounded = false;
    }
  }

  if (body.grounded || waterZone === 'deep') {
    body.walkDistance += Math.hypot(body.vx, body.vz) * clampedDt;
  }

  const eyeHeight = crouching ? PLAYER_CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT;
  const postLake = sampleLakeStateAt(body.x, body.z);
  const submergedEye = postLake.inLake && body.y + eyeHeight < postLake.waterLevel;

  return {
    stamina: nextStamina,
    jumped,
    landed,
    hitCeiling: false,
    waterZone,
    submergedEye,
  };
}

export function createInitialDeliveries(day = 1): DeliveryOrder[] {
  return createOrdersForDay(day);
}
