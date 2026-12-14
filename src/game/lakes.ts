import { CABIN_POS, NARROW_BRIDGES, PIER_POS, TOWN_ROUTES, TRUNK_PATH } from './routes';

export interface ForestLakeDef {
  id: string;
  namePt: string;
  nameEn: string;
  x: number;
  z: number;
  radius: number;
  maxDepth: number;
  waterLevel: number;
  lobeAmp: number;
  lobeFreq1: number;
  lobePhase1: number;
  lobeFreq2: number;
  lobePhase2: number;
}

export interface LilyPadPlacement {
  lakeId: string;
  x: number;
  z: number;
  y: number;
  radius: number;
  rotY: number;
  walkable: boolean;
  hasFlower: boolean;
  flowerHue: number;
}

export interface AquaticFlowerPlacement {
  lakeId: string;
  x: number;
  z: number;
  y: number;
  scale: number;
  rotY: number;
  tintHex: number;
}

export interface LakeSample {
  inLake: boolean;
  lake: ForestLakeDef | null;
  waterLevel: number;
  bedY: number;
  depth: number;
  normalizedDepth: number;
  edgeDist: number;
  zone: 'dry' | 'shallow' | 'deep';
}

export interface LakeBedContribution {
  hasLake: boolean;
  bedY: number;
  waterLevel: number;
  blendWeight: number;
}

export const SHALLOW_WATER_MAX_DEPTH = 1.12;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes raw rolling terrain elevation before lake basin carving so each lake
 * settles naturally at the surrounding forest elevation.
 */
function rawRollingElevationAt(x: number, z: number): number {
  const dCabin = Math.hypot(x - CABIN_POS.x, z - CABIN_POS.z);
  const dPier = Math.hypot(x - PIER_POS.x, z - PIER_POS.z);
  const cabinFlat = smoothstep(8.5, 17.0, dCabin);
  const pierFlat = smoothstep(5.0, 12.0, dPier);
  const flatness = cabinFlat * pierFlat;
  const rolling =
    Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.45 +
    Math.sin(x * 0.14 + 1.2) * Math.sin(z * 0.12) * 0.55;
  return Math.max(0, rolling * flatness);
}

interface RawLakeSpec {
  id: string;
  namePt: string;
  nameEn: string;
  x: number;
  z: number;
  radius: number;
  maxDepth: number;
  lobeAmp: number;
  lobeFreq1: number;
  lobePhase1: number;
  lobeFreq2: number;
  lobePhase2: number;
}

const RAW_FOREST_LAKES: RawLakeSpec[] = [
  {
    // Right inside zone-frog ("Lago da Cabana") just east of the pier & trunk road
    id: 'lake-cabin',
    namePt: 'Lago da Cabana',
    nameEn: 'Cabin Lake',
    x: 19.5,
    z: 22.0,
    radius: 9.4,
    maxDepth: 2.35,
    lobeAmp: 0.14,
    lobeFreq1: 3,
    lobePhase1: 0.6,
    lobeFreq2: 5,
    lobePhase2: 1.9,
  },
  {
    // West-Central forest glade lake between Clarabóia & Salgueiro corridors
    id: 'lake-emerald',
    namePt: 'Lago Esmeralda',
    nameEn: 'Emerald Lake',
    x: -66,
    z: 122,
    radius: 13.5,
    maxDepth: 2.85,
    lobeAmp: 0.16,
    lobeFreq1: 2,
    lobePhase1: 1.1,
    lobeFreq2: 4,
    lobePhase2: 0.4,
  },
  {
    // East forest clearing lake near Espelho d'Água corridor
    id: 'lake-mist',
    namePt: 'Lago da Bruma',
    nameEn: 'Misty Lake',
    x: 74,
    z: 122,
    radius: 14.2,
    maxDepth: 2.95,
    lobeAmp: 0.15,
    lobeFreq1: 3,
    lobePhase1: 2.1,
    lobeFreq2: 5,
    lobePhase2: 0.9,
  },
  {
    // Deep West-South basin
    id: 'lake-lunar',
    namePt: 'Lago Lunar',
    nameEn: 'Lunar Lake',
    x: -158,
    z: 236,
    radius: 16.0,
    maxDepth: 3.35,
    lobeAmp: 0.18,
    lobeFreq1: 3,
    lobePhase1: 0.3,
    lobeFreq2: 4,
    lobePhase2: 2.4,
  },
  {
    // Deep East-South basin
    id: 'lake-serene',
    namePt: 'Lago Sereno',
    nameEn: 'Serene Lake',
    x: 172,
    z: 244,
    radius: 15.5,
    maxDepth: 3.25,
    lobeAmp: 0.16,
    lobeFreq1: 2,
    lobePhase1: 1.8,
    lobeFreq2: 5,
    lobePhase2: 1.2,
  },
  {
    // Northern deep glade lake
    id: 'lake-willow',
    namePt: 'Lago do Salgueiro',
    nameEn: 'Willow Lake',
    x: -94,
    z: 330,
    radius: 15.0,
    maxDepth: 3.15,
    lobeAmp: 0.15,
    lobeFreq1: 3,
    lobePhase1: 1.4,
    lobeFreq2: 4,
    lobePhase2: 2.8,
  },
];

export const FOREST_LAKES: ReadonlyArray<ForestLakeDef> = RAW_FOREST_LAKES.map((spec) => {
  // Set surface slightly above lowest surrounding bank so the perimeter forms a natural shoreline rim
  const baseH = rawRollingElevationAt(spec.x, spec.z);
  return {
    ...spec,
    waterLevel: Math.max(0.18, Number((baseH + 0.15).toFixed(3))),
  };
});

/**
 * Computes the organic shoreline radius of a lake along polar angle `theta`.
 */
export function lakeShoreRadiusAtAngle(lake: ForestLakeDef, theta: number): number {
  const lobe =
    Math.sin(theta * lake.lobeFreq1 + lake.lobePhase1) * (lake.lobeAmp * 0.65) +
    Math.cos(theta * lake.lobeFreq2 + lake.lobePhase2) * (lake.lobeAmp * 0.35);
  return lake.radius * (1 + lobe);
}

/**
 * Computes smooth bathymetric bed depth inside a lake (0 at shoreline -> maxDepth at center),
 * with a gentle shallow shelf near the shore transitioning to a deeper central basin.
 */
export function lakeDepthAtNormalizedRadius(
  lake: ForestLakeDef,
  normR: number,
  worldX: number,
  worldZ: number
): number {
  if (normR >= 1) return 0;
  const inward = 1 - Math.max(0, normR);

  // Two-stage bathymetry: gentle wading shelf (inward 0..0.32) -> smooth slope to deep center
  const shallowShelf = smoothstep(0, 0.32, inward) * 0.68;
  const deepDrop = smoothstep(0.22, 0.92, inward) * Math.max(0.4, lake.maxDepth - 0.68);
  const bedRipple =
    (Math.sin(worldX * 0.42 + worldZ * 0.31) * 0.08 +
      Math.cos(worldX * 0.25 - worldZ * 0.47) * 0.06) *
    smoothstep(0.1, 0.5, inward);

  return Math.max(0, Math.min(lake.maxDepth + 0.12, shallowShelf + deepDrop + bedRipple));
}

/**
 * Evaluates terrain elevation blending and bathymetric carving for all forest lakes.
 */
export function sampleLakeBathymetryElevation(
  x: number,
  z: number,
  baseTerrainY: number
): LakeBedContribution {
  for (const lake of FOREST_LAKES) {
    const dx = x - lake.x;
    const dz = z - lake.z;
    const dist = Math.hypot(dx, dz);
    const maxReach = lake.radius * (1 + lake.lobeAmp) * 1.52;
    if (dist > maxReach) continue;

    const theta = Math.atan2(dz, dx);
    const shoreR = lakeShoreRadiusAtAngle(lake, theta);
    const rimOuterR = shoreR * 1.48;
    if (dist > rimOuterR) continue;

    if (dist <= shoreR) {
      const depth = lakeDepthAtNormalizedRadius(lake, dist / shoreR, x, z);
      return {
        hasLake: true,
        bedY: lake.waterLevel - depth,
        waterLevel: lake.waterLevel,
        blendWeight: 1,
      };
    }

    // Gentle shore bank rising smoothly from waterLevel up into surrounding hills
    const bankT = smoothstep(shoreR, rimOuterR, dist);
    const shorelineLipY = lake.waterLevel + 0.14;
    const blended = shorelineLipY + (baseTerrainY - shorelineLipY) * bankT;
    return {
      hasLake: true,
      bedY: blended,
      waterLevel: lake.waterLevel,
      blendWeight: 1 - bankT,
    };
  }

  return {
    hasLake: false,
    bedY: baseTerrainY,
    waterLevel: -Infinity,
    blendWeight: 0,
  };
}

/**
 * Samples full water state (shallow wading vs deep swimming) at world coordinates `(x, z)`.
 */
export function sampleLakeStateAt(x: number, z: number): LakeSample {
  let nearestDryDist = Infinity;

  for (const lake of FOREST_LAKES) {
    const dx = x - lake.x;
    const dz = z - lake.z;
    const dist = Math.hypot(dx, dz);
    const maxShore = lake.radius * (1 + lake.lobeAmp);
    if (dist > maxShore + 25) {
      const approx = dist - maxShore;
      if (approx < nearestDryDist) nearestDryDist = approx;
      continue;
    }

    const theta = Math.atan2(dz, dx);
    const shoreR = lakeShoreRadiusAtAngle(lake, theta);
    if (dist < shoreR) {
      const depth = lakeDepthAtNormalizedRadius(lake, dist / shoreR, x, z);
      const zone: 'dry' | 'shallow' | 'deep' =
        depth <= 0.04 ? 'dry' : depth < SHALLOW_WATER_MAX_DEPTH ? 'shallow' : 'deep';
      return {
        inLake: depth > 0.04,
        lake,
        waterLevel: lake.waterLevel,
        bedY: lake.waterLevel - depth,
        depth,
        normalizedDepth: Math.max(0, Math.min(1, depth / lake.maxDepth)),
        edgeDist: shoreR - dist,
        zone,
      };
    }

    const edge = dist - shoreR;
    if (edge < nearestDryDist) nearestDryDist = edge;
  }

  return {
    inLake: false,
    lake: null,
    waterLevel: -Infinity,
    bedY: -Infinity,
    depth: 0,
    normalizedDepth: 0,
    edgeDist: nearestDryDist,
    zone: 'dry',
  };
}

export function waterSurfaceHeightAt(x: number, z: number): number {
  const s = sampleLakeStateAt(x, z);
  return s.inLake ? s.waterLevel : -Infinity;
}

/**
 * Generates natural clusters of floating lily pads (margin & mid-depth zones)
 * and aquatic lotus/water-lily flowers across all forest lakes.
 */
export function generateLakeAquaticFlora(seedInit = 2026): {
  lilyPads: LilyPadPlacement[];
  aquaticFlowers: AquaticFlowerPlacement[];
} {
  let seed = seedInit >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const lilyPads: LilyPadPlacement[] = [];
  const aquaticFlowers: AquaticFlowerPlacement[] = [];
  const flowerTints = [0xffcfe2, 0xfff6dc, 0xe7d6ff, 0xffdfbe];

  for (const lake of FOREST_LAKES) {
    const clusterCount = Math.max(3, Math.round(lake.radius * 0.32));
    for (let c = 0; c < clusterCount; c++) {
      const clusterAngle = (c / clusterCount) * Math.PI * 2 + (rand() - 0.5) * 0.65;
      const shoreR = lakeShoreRadiusAtAngle(lake, clusterAngle);
      // Keep clusters along shallow margins and mid-depth rings (0.42..0.86 of shore radius)
      const baseR = shoreR * (0.45 + rand() * 0.36);
      const cx = lake.x + Math.cos(clusterAngle) * baseR;
      const cz = lake.z + Math.sin(clusterAngle) * baseR;

      const padsInCluster = 4 + Math.floor(rand() * 4);
      for (let p = 0; p < padsInCluster; p++) {
        const pAng = rand() * Math.PI * 2;
        const pOff = p === 0 ? 0 : 0.85 + rand() * 2.15;
        const px = cx + Math.cos(pAng) * pOff;
        const pz = cz + Math.sin(pAng) * pOff;

        const sample = sampleLakeStateAt(px, pz);
        if (!sample.inLake || sample.edgeDist < 0.75 || sample.depth < 0.16) continue;

        const padRadius = 0.48 + rand() * 0.38;
        let overlaps = false;
        for (const prev of lilyPads) {
          if (prev.lakeId !== lake.id) continue;
          if (Math.hypot(px - prev.x, pz - prev.z) < padRadius + prev.radius + 0.14) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;

        const walkable = padRadius >= 0.62;
        const hasFlower = rand() < 0.32;
        const tintHex = flowerTints[Math.floor(rand() * flowerTints.length)];
        const rotY = rand() * Math.PI * 2;

        lilyPads.push({
          lakeId: lake.id,
          x: px,
          z: pz,
          y: lake.waterLevel + 0.035,
          radius: padRadius,
          rotY,
          walkable,
          hasFlower,
          flowerHue: tintHex,
        });

        if (hasFlower) {
          aquaticFlowers.push({
            lakeId: lake.id,
            x: px + (rand() - 0.5) * padRadius * 0.35,
            z: pz + (rand() - 0.5) * padRadius * 0.35,
            y: lake.waterLevel + 0.055,
            scale: 0.78 + rand() * 0.42,
            rotY: rand() * Math.PI * 2,
            tintHex,
          });
        }
      }
    }

    // Extra calm-pocket standalone aquatic lotus blossoms near quiet shores
    const extraFlowers = Math.max(3, Math.round(lake.radius * 0.28));
    for (let f = 0; f < extraFlowers; f++) {
      const ang = rand() * Math.PI * 2;
      const shoreR = lakeShoreRadiusAtAngle(lake, ang);
      const r = shoreR * (0.62 + rand() * 0.25);
      const fx = lake.x + Math.cos(ang) * r;
      const fz = lake.z + Math.sin(ang) * r;
      const sample = sampleLakeStateAt(fx, fz);
      if (!sample.inLake || sample.edgeDist < 0.7 || sample.depth < 0.14) continue;
      aquaticFlowers.push({
        lakeId: lake.id,
        x: fx,
        z: fz,
        y: lake.waterLevel + 0.035,
        scale: 0.85 + rand() * 0.45,
        rotY: rand() * Math.PI * 2,
        tintHex: flowerTints[Math.floor(rand() * flowerTints.length)],
      });
    }
  }

  return { lilyPads, aquaticFlowers };
}

/**
 * Checks if a coordinate falls on any walkable floating lily pad so player physics can step/hop across them.
 */
export function walkableLilyPadHeightAt(
  x: number,
  z: number,
  lilyPads: ReadonlyArray<LilyPadPlacement>
): number {
  let bestY = -Infinity;
  for (const pad of lilyPads) {
    if (!pad.walkable) continue;
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d <= pad.radius + 0.14) {
      const topY = pad.y + 0.025;
      if (topY > bestY) bestY = topY;
    }
  }
  return bestY;
}

export function isPointNearAnyRoadOrBridge(x: number, z: number, margin = 4): boolean {
  for (const b of NARROW_BRIDGES) {
    if (Math.hypot(x - b.x, z - b.z) < b.length + margin) return true;
  }
  for (let i = 0; i < TRUNK_PATH.length - 1; i++) {
    const p1 = TRUNK_PATH[i];
    const p2 = TRUNK_PATH[i + 1];
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;
    const lenSq = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - p1.x) * dx + (z - p1.z) * dz) / lenSq));
    if (Math.hypot(x - (p1.x + dx * t), z - (p1.z + dz * t)) < margin) return true;
  }
  for (const pts of Object.values(TOWN_ROUTES)) {
    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const dx = p2.x - p1.x;
      const dz = p2.z - p1.z;
      const lenSq = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - p1.x) * dx + (z - p1.z) * dz) / lenSq));
      if (Math.hypot(x - (p1.x + dx * t), z - (p1.z + dz * t)) < margin) return true;
    }
  }
  return false;
}
