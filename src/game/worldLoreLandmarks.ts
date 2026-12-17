import { TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import type { AabbCollider, TownId } from './types';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Central forest sanctuary — "Clareira das Três Chaves":
 * Hidden inner clearing safely offset from all main cobblestone trails and lakes,
 * featuring still dark water, twisted willow roots, ground cracks with rising mist,
 * drifting spores, and an ancient circular carved altar with 3 recessed keyholes.
 */
export const THREE_KEYS_CLEARING = {
  x: -16,
  z: 158,
  plateauOuterRadius: 21.5,
  plateauInnerRadius: 13.8,
  waterRadius: 9.2,
  islandRadius: 2.55,
  altarRadius: 1.28,
  mistRadius: 15.0,
  bankY: 0.36,
  waterLevel: 0.28,
  poolBedY: 0.02,
  islandY: 0.42,
} as const;

export function isPointInThreeKeysClearing(
  x: number,
  z: number,
  radius: number = THREE_KEYS_CLEARING.plateauInnerRadius
): boolean {
  return Math.hypot(x - THREE_KEYS_CLEARING.x, z - THREE_KEYS_CLEARING.z) <= radius;
}

export function isPointInThreeKeysWater(x: number, z: number): boolean {
  const d = Math.hypot(x - THREE_KEYS_CLEARING.x, z - THREE_KEYS_CLEARING.z);
  return d > THREE_KEYS_CLEARING.islandRadius && d < THREE_KEYS_CLEARING.waterRadius;
}

export function isPointInThreeKeysMist(x: number, z: number): boolean {
  return Math.hypot(x - THREE_KEYS_CLEARING.x, z - THREE_KEYS_CLEARING.z) <= THREE_KEYS_CLEARING.mistRadius;
}

export function sampleThreeKeysClearingTerrainY(x: number, z: number, baseTerrainY: number): number {
  const d = Math.hypot(x - THREE_KEYS_CLEARING.x, z - THREE_KEYS_CLEARING.z);
  if (d >= THREE_KEYS_CLEARING.plateauOuterRadius) return baseTerrainY;

  const bankT = smoothstep(
    THREE_KEYS_CLEARING.plateauInnerRadius,
    THREE_KEYS_CLEARING.plateauOuterRadius,
    d
  );
  const rimY = THREE_KEYS_CLEARING.bankY * (1 - bankT) + baseTerrainY * bankT;

  if (d <= THREE_KEYS_CLEARING.islandRadius) {
    const islandRim = smoothstep(
      THREE_KEYS_CLEARING.islandRadius - 0.65,
      THREE_KEYS_CLEARING.islandRadius,
      d
    );
    return (
      THREE_KEYS_CLEARING.islandY * (1 - islandRim) +
      (THREE_KEYS_CLEARING.waterLevel - 0.04) * islandRim
    );
  }

  if (d < THREE_KEYS_CLEARING.waterRadius) {
    const shoreFade = smoothstep(
      THREE_KEYS_CLEARING.waterRadius - 1.5,
      THREE_KEYS_CLEARING.waterRadius,
      d
    );
    return THREE_KEYS_CLEARING.poolBedY * (1 - shoreFade) + THREE_KEYS_CLEARING.bankY * shoreFade;
  }

  return rimY;
}

/**
 * Town environmental storytelling physical structures (zero explanatory dialogue/lore popups).
 */
export const AMANITA_WORKSHOP_LOCAL = {
  townId: 'mushroom_skylight' as TownId,
  centerX: 0,
  centerZ: 36.4,
  width: 9.2,
  depth: 5.8,
  wallHeight: 4.1,
  wallThickness: 0.45,
} as const;

export const MIRROR_MEETING_HALL_LOCAL = {
  townId: 'mirror_bridge' as TownId,
  centerX: 0,
  centerZ: 36.6,
  width: 9.6,
  depth: 6.2,
  wallHeight: 4.6,
  pillarSize: 0.65,
  tableWidth: 4.2,
  tableDepth: 1.75,
} as const;

export interface TownLakeBasinSpec {
  id: string;
  localX: number;
  localZ: number;
  width: number;
  depth: number;
  waterY: number;
}

export const MIRROR_BRIDGE_SIDE_LAKES: ReadonlyArray<TownLakeBasinSpec> = [
  { id: 'mirror-lake-west', localX: -41.5, localZ: 0, width: 14.5, depth: 56, waterY: 0.04 },
  { id: 'mirror-lake-east', localX: 41.5, localZ: 0, width: 14.5, depth: 56, waterY: 0.04 },
  { id: 'mirror-lake-nw', localX: -20.5, localZ: 40.5, width: 24, depth: 13.5, waterY: 0.04 },
  { id: 'mirror-lake-ne', localX: 20.5, localZ: 40.5, width: 24, depth: 13.5, waterY: 0.04 },
];

export const WILLOW_ROOT_OVERPASS_ARCHES: ReadonlyArray<{
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  peakY: number;
  radius: number;
}> = [
  { startX: -6.2, startZ: -21.5, endX: 6.2, endZ: -17.5, peakY: 5.4, radius: 0.56 },
  { startX: -6.4, startZ: 17.5, endX: 6.4, endZ: 21.8, peakY: 5.8, radius: 0.62 },
  { startX: -22.2, startZ: -6.0, endX: -14.8, endZ: 6.2, peakY: 4.9, radius: 0.48 },
  { startX: 14.8, startZ: -6.2, endX: 22.2, endZ: 6.0, peakY: 4.9, radius: 0.48 },
  { startX: -7.5, startZ: -31.8, endX: 7.5, endZ: -30.2, peakY: 6.2, radius: 0.68 },
];

export function addLoreStaticColliders(out: AabbCollider[]): void {
  // 1. Central Three-Keys Clearing stone altar pedestal (compact circular AABB)
  out.push({
    minX: THREE_KEYS_CLEARING.x - THREE_KEYS_CLEARING.altarRadius,
    maxX: THREE_KEYS_CLEARING.x + THREE_KEYS_CLEARING.altarRadius,
    minZ: THREE_KEYS_CLEARING.z - THREE_KEYS_CLEARING.altarRadius,
    maxZ: THREE_KEYS_CLEARING.z + THREE_KEYS_CLEARING.altarRadius,
    maxY: THREE_KEYS_CLEARING.islandY + 1.55,
  });

  // 2. Clarabóia dos Cogumelos — Mestra Amanita's open-front apothecary workshop
  {
    const cx = TOWN_A.x + AMANITA_WORKSHOP_LOCAL.centerX;
    const cz = TOWN_A.z + AMANITA_WORKSHOP_LOCAL.centerZ;
    const hw = AMANITA_WORKSHOP_LOCAL.width * 0.5;
    const hd = AMANITA_WORKSHOP_LOCAL.depth * 0.5;
    const wt = AMANITA_WORKSHOP_LOCAL.wallThickness;
    const wh = AMANITA_WORKSHOP_LOCAL.wallHeight;
    out.push(
      // Left, right, back timber/mushroom walls
      { minX: cx - hw, maxX: cx - hw + wt, minZ: cz - hd, maxZ: cz + hd, maxY: wh, isWall: true },
      { minX: cx + hw - wt, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, maxY: wh, isWall: true },
      { minX: cx - hw, maxX: cx + hw, minZ: cz + hd - wt, maxZ: cz + hd, maxY: wh, isWall: true },
      // Large brewing cauldron inside center-left of Amanita's workshop
      { minX: cx - 2.35, maxX: cx - 0.85, minZ: cz - 0.45, maxZ: cz + 1.05, maxY: 1.45 },
      // Apothecary work counter with balance scales on center-right
      { minX: cx + 0.55, maxX: cx + 2.95, minZ: cz + 0.15, maxZ: cz + 1.35, maxY: 1.15 }
    );
  }

  // 3. Ponte do Espelho d'Água — Ancient council hall (large meeting table + 3 chairs + corner pillars)
  {
    const cx = TOWN_B.x + MIRROR_MEETING_HALL_LOCAL.centerX;
    const cz = TOWN_B.z + MIRROR_MEETING_HALL_LOCAL.centerZ;
    const hw = MIRROR_MEETING_HALL_LOCAL.width * 0.5;
    const hd = MIRROR_MEETING_HALL_LOCAL.depth * 0.5;
    const wh = MIRROR_MEETING_HALL_LOCAL.wallHeight;
    const ps = MIRROR_MEETING_HALL_LOCAL.pillarSize;
    out.push(
      // Back ruined colonnade wall & side low walls
      { minX: cx - hw, maxX: cx + hw, minZ: cz + hd - 0.55, maxZ: cz + hd, maxY: wh, isWall: true },
      { minX: cx - hw, maxX: cx - hw + ps, minZ: cz - hd, maxZ: cz + hd, maxY: wh, isWall: true },
      { minX: cx + hw - ps, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, maxY: wh, isWall: true },
      // Central heavy stone/oak meeting table
      {
        minX: cx - MIRROR_MEETING_HALL_LOCAL.tableWidth * 0.5,
        maxX: cx + MIRROR_MEETING_HALL_LOCAL.tableWidth * 0.5,
        minZ: cz - MIRROR_MEETING_HALL_LOCAL.tableDepth * 0.5,
        maxZ: cz + MIRROR_MEETING_HALL_LOCAL.tableDepth * 0.5,
        maxY: 1.05,
      },
      // Open empty wooden crate with broken wax seal in back-right discreet corner
      { minX: cx + hw - 1.75, maxX: cx + hw - 0.85, minZ: cz + hd - 1.65, maxZ: cz + hd - 0.75, maxY: 0.9 }
    );
  }

  // 4. Raiz Oca do Salgueiro — Giant perimeter willow trunks (strictly outside streets & avenues!)
  const willowPerimeterTrunks: Array<[number, number, number]> = [
    [-36.5, -24, 1.85],
    [36.5, -24, 1.85],
    [-37.0, 6, 1.95],
    [37.0, 6, 1.95],
    [-35.5, 34, 1.9],
    [35.5, 34, 1.9],
    [-16.5, 37.5, 1.75],
    [16.5, 37.5, 1.75],
  ];
  for (const [lx, lz, rad] of willowPerimeterTrunks) {
    out.push({
      minX: TOWN_C.x + lx - rad,
      maxX: TOWN_C.x + lx + rad,
      minZ: TOWN_C.z + lz - rad,
      maxZ: TOWN_C.z + lz + rad,
      maxY: 16.0,
      isWall: true,
    });
  }
}
