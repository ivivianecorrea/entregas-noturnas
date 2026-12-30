import * as THREE from 'three';
import {
  cabinCeilingMaxYAt,
  floorHeightAt,
} from './physics';
import type { AabbCollider } from './types';

export type CameraPerspectiveMode = 'first_person' | 'third_person';

export const THIRD_PERSON_MIN_DIST = 1.65;
export const THIRD_PERSON_MAX_DIST = 6.0;
export const THIRD_PERSON_DEFAULT_DIST = 3.2;
export const THIRD_PERSON_ZOOM_STEP = 0.42;
export const THIRD_PERSON_PIVOT_HEIGHT_OFFSET = 0.24;
export const THIRD_PERSON_CAM_PROBE_RADIUS = 0.22;

export interface ThirdPersonCameraPoseParams {
  bodyX: number;
  bodyY: number;
  bodyZ: number;
  pivotEyeY: number;
  yaw: number;
  pitch: number;
  desiredDist: number;
  colliders: readonly AabbCollider[];
  floorSampler?: (x: number, z: number) => number;
  ceilingSampler?: (x: number, z: number) => number;
  probeRadius?: number;
}

export interface ThirdPersonCameraPoseResult {
  x: number;
  y: number;
  z: number;
  effectiveDist: number;
  clipped: boolean;
}

export function toggleCameraPerspectiveMode(
  current: CameraPerspectiveMode
): CameraPerspectiveMode {
  return current === 'first_person' ? 'third_person' : 'first_person';
}

export function clampThirdPersonDistance(distance: number): number {
  if (!Number.isFinite(distance)) return THIRD_PERSON_DEFAULT_DIST;
  return Math.max(THIRD_PERSON_MIN_DIST, Math.min(THIRD_PERSON_MAX_DIST, distance));
}

export function stepThirdPersonZoom(
  currentDistance: number,
  wheelDeltaY: number
): number {
  if (!Number.isFinite(wheelDeltaY) || wheelDeltaY === 0) {
    return clampThirdPersonDistance(currentDistance);
  }
  const direction = wheelDeltaY > 0 ? 1 : -1;
  return clampThirdPersonDistance(currentDistance + direction * THIRD_PERSON_ZOOM_STEP);
}

/**
 * Ray vs expanded 3D box slab intersection returning earliest hit fraction t in (0, 1] or Infinity.
 * Supports both axis-aligned boxes and rotated OBBs (e.g. hinged cabin door).
 */
function intersectSegmentAgainstCollider(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  box: AabbCollider,
  margin: number
): number {
  const boxMinY = (box.minY ?? -2.0) - margin;
  const boxMaxY = box.maxY + margin;

  let localOx = ox;
  let localOz = oz;
  let localDx = dx;
  let localDz = dz;
  let minX = box.minX - margin;
  let maxX = box.maxX + margin;
  let minZ = box.minZ - margin;
  let maxZ = box.maxZ + margin;

  if (box.obb) {
    const { centerX, centerZ, halfW, halfD, angleY } = box.obb;
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const relOx = ox - centerX;
    const relOz = oz - centerZ;
    localOx = relOx * cosY - relOz * sinY;
    localOz = relOx * sinY + relOz * cosY;
    localDx = dx * cosY - dz * sinY;
    localDz = dx * sinY + dz * cosY;
    minX = -(halfW + margin);
    maxX = halfW + margin;
    minZ = -(halfD + margin);
    maxZ = halfD + margin;
  }

  // If the camera pivot starts inside this collider, skip so it never collapses camera to 0
  if (
    localOx >= minX &&
    localOx <= maxX &&
    oy >= boxMinY &&
    oy <= boxMaxY &&
    localOz >= minZ &&
    localOz <= maxZ
  ) {
    return Infinity;
  }

  let tMin = 0;
  let tMax = 1;

  const updateSlab = (origin: number, dir: number, bMin: number, bMax: number): boolean => {
    if (Math.abs(dir) < 1e-8) {
      return origin >= bMin && origin <= bMax;
    }
    const inv = 1 / dir;
    let t1 = (bMin - origin) * inv;
    let t2 = (bMax - origin) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!updateSlab(localOx, localDx, minX, maxX)) return Infinity;
  if (!updateSlab(oy, dy, boxMinY, boxMaxY)) return Infinity;
  if (!updateSlab(localOz, localDz, minZ, maxZ)) return Infinity;

  if (tMin > 0 && tMin <= 1) {
    return tMin;
  }
  return Infinity;
}

/**
 * Computes a collision-safe 3rd-person camera pose orbiting behind the player pivot,
 * preventing clipping behind cabin walls, town buildings, trees, terrain, or cabin roof.
 * Allocates zero heap objects when `out` is provided.
 */
export function computeThirdPersonCameraPose(
  params: ThirdPersonCameraPoseParams,
  out: ThirdPersonCameraPoseResult = { x: 0, y: 0, z: 0, effectiveDist: 0, clipped: false }
): ThirdPersonCameraPoseResult {
  const desiredDist = clampThirdPersonDistance(params.desiredDist);
  const probeRadius = params.probeRadius ?? THIRD_PERSON_CAM_PROBE_RADIUS;
  const sampleFloor = params.floorSampler ?? floorHeightAt;
  const sampleCeiling =
    params.ceilingSampler ?? ((x: number, z: number) => cabinCeilingMaxYAt(x, z, 0.18));

  const pivotX = params.bodyX;
  const pivotY = params.pivotEyeY + THIRD_PERSON_PIVOT_HEIGHT_OFFSET;
  const pivotZ = params.bodyZ;

  // Backward camera vector = inverse of YXZ look forward (-sin(yaw)*cos(pitch), sin(pitch), -cos(yaw)*cos(pitch))
  const cosPitch = Math.cos(params.pitch);
  const backX = Math.sin(params.yaw) * cosPitch;
  const backY = -Math.sin(params.pitch);
  const backZ = Math.cos(params.yaw) * cosPitch;

  const fullDx = backX * desiredDist;
  const fullDy = backY * desiredDist;
  const fullDz = backZ * desiredDist;

  let bestT = 1.0;

  // 1. Check all static/tree/door colliders along the camera arm
  const colliders = params.colliders;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    // Quick broadphase reject against segment bounds
    const segMinX = Math.min(pivotX, pivotX + fullDx) - probeRadius - 0.1;
    const segMaxX = Math.max(pivotX, pivotX + fullDx) + probeRadius + 0.1;
    if (c.maxX < segMinX || c.minX > segMaxX) continue;
    const segMinZ = Math.min(pivotZ, pivotZ + fullDz) - probeRadius - 0.1;
    const segMaxZ = Math.max(pivotZ, pivotZ + fullDz) + probeRadius + 0.1;
    if (c.maxZ < segMinZ || c.minZ > segMaxZ) continue;

    const hitT = intersectSegmentAgainstCollider(
      pivotX,
      pivotY,
      pivotZ,
      fullDx,
      fullDy,
      fullDz,
      c,
      probeRadius
    );
    if (hitT < bestT) {
      bestT = hitT;
    }
  }

  // 2. Sample ground/floor clearance along the arm so steep hills or looking up never clip underground
  const steps = 10;
  const floorClearance = 0.24;
  for (let s = 1; s <= steps; s++) {
    const t = (s / steps) * bestT;
    const sx = pivotX + fullDx * t;
    const sy = pivotY + fullDy * t;
    const sz = pivotZ + fullDz * t;
    const minGroundY = sampleFloor(sx, sz) + floorClearance;
    if (sy < minGroundY) {
      // Pull camera fraction closer when ray dips below ground, unless pivot itself is low
      if (pivotY >= minGroundY && fullDy < -0.02) {
        const safeT = Math.max(0.18, (minGroundY - pivotY) / fullDy);
        if (safeT < bestT) {
          bestT = safeT;
        }
      }
    }
    const maxCeilY = sampleCeiling(sx, sz);
    if (Number.isFinite(maxCeilY) && sy > maxCeilY) {
      if (pivotY <= maxCeilY && fullDy > 0.02) {
        const safeT = Math.max(0.18, (maxCeilY - pivotY) / fullDy);
        if (safeT < bestT) {
          bestT = safeT;
        }
      }
    }
  }

  const clampedT = Math.max(0.16, Math.min(1.0, bestT));
  const rawX = pivotX + fullDx * clampedT;
  const rawZ = pivotZ + fullDz * clampedT;
  const minSafeCamY = sampleFloor(rawX, rawZ) + floorClearance;
  const maxSafeCeilY = sampleCeiling(rawX, rawZ);
  let camY = Math.max(minSafeCamY, pivotY + fullDy * clampedT);
  if (Number.isFinite(maxSafeCeilY)) {
    camY = Math.min(camY, Math.max(minSafeCamY, maxSafeCeilY));
  }

  const actualDist = Math.hypot(rawX - pivotX, camY - pivotY, rawZ - pivotZ);
  out.x = rawX;
  out.y = camY;
  out.z = rawZ;
  out.effectiveDist = actualDist;
  out.clipped = clampedT < 0.995 || camY > pivotY + fullDy * clampedT + 0.02;
  return out;
}

/**
 * Computes first-person local offsets on the protagonist body/hat so:
 * - looking down shows chest, arms, equipped coat, legs, and feet cleanly without clipping inside torso
 * - looking straight ahead keeps normal central/upper vision unobstructed
 * - looking up smoothly tilts the hat brim with the gaze and keeps it tucked near the top frame edge
 *   without ever dropping down across the center of the camera viewport
 */
export function computeFirstPersonAvatarOffsets(pitchRad: number): {
  bodyBackOffsetZ: number;
  capLiftY: number;
  capBackOffsetZ: number;
  capPitchOffsetX: number;
} {
  const safePitch = Number.isFinite(pitchRad) ? pitchRad : 0;
  const lookUpT = THREE.MathUtils.smoothstep(safePitch, 0.08, 0.92);
  const clampedUpPitch = Math.max(0, Math.min(1.25, safePitch));
  return {
    bodyBackOffsetZ: 0.135,
    capLiftY: THREE.MathUtils.lerp(0.205, 0.255, lookUpT),
    capBackOffsetZ: THREE.MathUtils.lerp(0.08, 0.165, lookUpT),
    capPitchOffsetX: clampedUpPitch * 0.78,
  };
}
