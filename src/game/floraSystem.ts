import { FOREST_CAMPFIRE_SPOTS } from './campfires';
import type { PineTreePlacement, TwistedTreePlacement } from './forestLayout';
import { isPointNearAnyRoadOrBridge, sampleLakeStateAt } from './lakes';
import { CABIN_CENTER, PIER_CENTER, TOWN_A, TOWN_B, TOWN_C, WORLD_RADIUS } from './physics';
import { NARROW_BRIDGES } from './routes';
import { TOWN_HALF_EXTENT } from './townLayout';

// =========================================================================
// RUÍDO PROCEDURAL 2D (GRADIENT / SIMPLEX-LIKE + FBM) PARA DISTRIBUIÇÃO ORGÂNICA
// =========================================================================

function hashCorner(ix: number, iz: number, seed = 911): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Ruído gradiente 2D determinístico no intervalo [-1, 1] para evitar padrões uniformes.
 */
export function proceduralNoise2D(x: number, z: number, seed = 911): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  const grad = (cx: number, cz: number, dx: number, dz: number): number => {
    const angle = hashCorner(cx, cz, seed) * Math.PI * 2;
    return Math.cos(angle) * dx + Math.sin(angle) * dz;
  };

  const n00 = grad(ix, iz, fx, fz);
  const n10 = grad(ix + 1, iz, fx - 1, fz);
  const n01 = grad(ix, iz + 1, fx, fz - 1);
  const n11 = grad(ix + 1, iz + 1, fx - 1, fz - 1);

  const u = fade(fx);
  const v = fade(fz);
  const nx0 = n00 + (n10 - n00) * u;
  const nx1 = n01 + (n11 - n01) * u;
  return (nx0 + (nx1 - nx0) * v) * 1.414;
}

/**
 * Fractal Brownian Motion (fBM) 2D normalizado para [0, 1] usado na formação de aglomerados (clusters).
 */
export function fbmNoise2D(x: number, z: number, seed = 911): number {
  const oct1 = proceduralNoise2D(x, z, seed) * 0.62;
  const oct2 = proceduralNoise2D(x * 2.07 + 13.4, z * 2.07 - 7.1, seed + 37) * 0.28;
  const oct3 = proceduralNoise2D(x * 4.19 - 5.2, z * 4.19 + 19.8, seed + 83) * 0.10;
  const raw = oct1 + oct2 + oct3;
  return Math.max(0, Math.min(1, raw * 0.5 + 0.5));
}

// =========================================================================
// TIPOS DE FLORA TERRESTRE, ARBUSTOS E ÁRVORES FRUTÍFERAS
// =========================================================================

export type MeadowFlowerVariant = 'daisy' | 'spike';
export type ForestFlowerVariant = 'bell' | 'orchid';
export type BerryBuffType = 'swift' | 'vitality' | 'leap';
export type TreeFruitType = 'apple' | 'plum' | 'starfruit';

export interface FlowerInstanceData {
  x: number;
  z: number;
  scale: number;
  rotY: number;
  tintHex: number;
}

export interface ShrubInstanceData {
  x: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotY: number;
  tintHex: number;
}

export interface BerryBushNode {
  id: string;
  index: number;
  x: number;
  z: number;
  scale: number;
  rotY: number;
  berryType: BerryBuffType;
  berryColorHex: number;
  labelPt: string;
  labelEn: string;
}

export interface FruitAnchorOffset {
  localX: number;
  localY: number;
  localZ: number;
  worldX: number;
  worldYOffset: number;
  worldZ: number;
}

export interface FruitTreeNode {
  id: string;
  index: number;
  x: number;
  z: number;
  treeKind: 'pine' | 'twisted';
  scale: number;
  rotY: number;
  fruitType: TreeFruitType;
  fruitColorHex: number;
  fruitAnchors: FruitAnchorOffset[];
}

export interface TerrestrialFloraLayout {
  meadowDaisies: FlowerInstanceData[];
  meadowSpikes: FlowerInstanceData[];
  forestBells: FlowerInstanceData[];
  forestOrchids: FlowerInstanceData[];
  commonShrubs: ShrubInstanceData[];
  // [Mais Matos & Arbustos nas Florestas] Variantes extras exclusivas da floresta (sem alterar o redor da cabana)
  forestBroadShrubs: ShrubInstanceData[];
  grassTufts: ShrubInstanceData[];
  forestTallGrass: ShrubInstanceData[];
  berryBushes: BerryBushNode[];
  fruitTrees: FruitTreeNode[];
}

// Raio de proteção ao redor da cabana: impede aumento de densidade perto da cabana
export const CABIN_FLORA_PROTECTED_RADIUS = 20.5;

const TOWN_CENTERS = [TOWN_A, TOWN_B, TOWN_C];
const CABIN_GARDEN_BED_POSITIONS: ReadonlyArray<[number, number]> = [
  [-4.2, 6.4],
  [4.2, 6.4],
  [-4.6, 9.8],
  [4.6, 9.8],
  [-7.1, 6.6],
  [7.1, 6.6],
];

/**
 * [Mais Arbustos & Matos Perto da Cabana] Garante que vegetação próxima da cabana nunca cubra
 * o interior/paredes, porta da frente, corredor até o píer, canteiros ou margens do lago.
 */
export function isCabinPerimeterSafe(x: number, z: number, lakeMargin = 1.15): boolean {
  const dxCab = Math.abs(x - CABIN_CENTER.x);
  const dzCab = Math.abs(z - CABIN_CENTER.z);
  // Parede e interior da cabana + beiral imediato
  if (dxCab < 4.95 && dzCab < 4.85) return false;
  // Passagem da porta da cabana até o píer e canteiros frontais
  if (dxCab < 2.85 && z > 2.2 && z < 17.8) return false;
  // Canteiros do quintal
  for (const [bx, bz] of CABIN_GARDEN_BED_POSITIONS) {
    if (Math.hypot(x - bx, z - bz) < 2.15) return false;
  }
  if (Math.hypot(x - PIER_CENTER.x, z - PIER_CENTER.z) < 5.6) return false;
  if (isPointNearAnyRoadOrBridge(x, z, 2.2)) return false;
  const lake = sampleLakeStateAt(x, z);
  if (lake.inLake || lake.edgeDist < lakeMargin) return false;
  return true;
}

function isFloraPointSafe(
  x: number,
  z: number,
  roadMargin = 2.4,
  lakeMargin = 1.15
): boolean {
  if (Math.hypot(x, z) > WORLD_RADIUS - 16) return false;
  if (Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z) < 9.2) return false;
  for (const [bx, bz] of CABIN_GARDEN_BED_POSITIONS) {
    if (Math.hypot(x - bx, z - bz) < 2.2) return false;
  }
  if (Math.hypot(x - PIER_CENTER.x, z - PIER_CENTER.z) < 6.5) return false;

  for (const town of TOWN_CENTERS) {
    if (
      Math.abs(x - town.x) < TOWN_HALF_EXTENT + 2.5 &&
      Math.abs(z - town.z) < TOWN_HALF_EXTENT + 2.5
    ) {
      return false;
    }
  }

  for (const spot of FOREST_CAMPFIRE_SPOTS) {
    if (Math.hypot(x - spot.x, z - spot.z) < 3.4) return false;
  }

  for (const b of NARROW_BRIDGES) {
    if (Math.hypot(x - b.x, z - b.z) < 8.5) return false;
  }

  if (isPointNearAnyRoadOrBridge(x, z, roadMargin)) return false;

  const lake = sampleLakeStateAt(x, z);
  if (lake.inLake || lake.edgeDist < lakeMargin) return false;

  return true;
}

/**
 * Gera a distribuição completa de flores de campo, flores de floresta sombreada,
 * arbustos decorativos, arbustos interativos com frutinhas e árvores frutíferas.
 */
export function generateTerrestrialFloraLayout(params: {
  treeCoords: ReadonlyArray<PineTreePlacement>;
  pineRots: ReadonlyArray<number>;
  twistedCoords: ReadonlyArray<TwistedTreePlacement>;
  twistedLocalCanopies: ReadonlyArray<{ x: number; y: number; z: number }>;
  seedInit?: number;
}): TerrestrialFloraLayout {
  let seed = (params.seedInit ?? 7331) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Spatial hash simples das árvores para classificar áreas sombreadas vs clareiras abertas
  const CELL = 12;
  const treeGrid = new Map<string, Array<{ x: number; z: number }>>();
  const addTreeToGrid = (x: number, z: number) => {
    const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    const list = treeGrid.get(k);
    if (list) list.push({ x, z });
    else treeGrid.set(k, [{ x, z }]);
  };
  for (const t of params.treeCoords) addTreeToGrid(t.x, t.z);
  for (const t of params.twistedCoords) addTreeToGrid(t.x, t.z);

  const countNearbyTrees = (x: number, z: number, radius: number): { count: number; minDist: number } => {
    const cx = Math.floor(x / CELL);
    const cz = Math.floor(z / CELL);
    const rSq = radius * radius;
    let count = 0;
    let minDistSq = Infinity;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = treeGrid.get(`${cx + dx},${cz + dz}`);
        if (!list) continue;
        for (const pt of list) {
          const ddx = pt.x - x;
          const ddz = pt.z - z;
          const dSq = ddx * ddx + ddz * ddz;
          if (dSq < minDistSq) minDistSq = dSq;
          if (dSq <= rSq) count++;
        }
      }
    }
    return { count, minDist: Math.sqrt(minDistSq) };
  };

  // -----------------------------------------------------------------------
  // 1. Flores de Campo / Mapa Geral (clusters guiados por fBM 2D em áreas abertas)
  // -----------------------------------------------------------------------
  const meadowDaisies: FlowerInstanceData[] = [];
  const meadowSpikes: FlowerInstanceData[] = [];
  const meadowPalettes = [
    0xffd54f, // Ouro campestre
    0xff7a96, // Rosa silvestre
    0xfff3d1, // Margarida creme
    0xff924c, // Papoula laranja
    0xb695ff, // Lavanda suave
    0x78cbff, // Azul celeste
  ];

  let meadowClusterCenters = 0;
  for (let attempt = 0; attempt < 900 && meadowClusterCenters < 145; attempt++) {
    const ang = rand() * Math.PI * 2;
    const dist = 11 + Math.sqrt(rand()) * (WORLD_RADIUS - 32);
    const cx = Math.cos(ang) * dist;
    const cz = Math.sin(ang) * dist;
    if (!isFloraPointSafe(cx, cz, 2.5, 1.3)) continue;

    // Usa ruído procedural para formar bolsões naturais em campos mais iluminados
    const noiseVal = fbmNoise2D(cx * 0.038, cz * 0.038, 101);
    const treeInfo = countNearbyTrees(cx, cz, 9.5);
    if (treeInfo.minDist < 1.35) continue;
    const opennessBoost = treeInfo.count <= 2 ? 0.16 : -0.14;
    if (noiseVal + opennessBoost < 0.48) continue;

    meadowClusterCenters++;
    const clusterTint = meadowPalettes[Math.floor(rand() * meadowPalettes.length)];
    const secondaryTint = meadowPalettes[(Math.floor(rand() * meadowPalettes.length))];
    const clusterSize = 4 + Math.floor(rand() * 5);

    for (let k = 0; k < clusterSize; k++) {
      const subAng = rand() * Math.PI * 2;
      const subRad = rand() * 2.45;
      const fx = cx + Math.cos(subAng) * subRad;
      const fz = cz + Math.sin(subAng) * subRad;
      if (!isFloraPointSafe(fx, fz, 2.2, 1.0)) continue;
      if (countNearbyTrees(fx, fz, 2.0).minDist < 1.05) continue;

      const isSpike = rand() < 0.36;
      const entry: FlowerInstanceData = {
        x: fx,
        z: fz,
        scale: 0.78 + rand() * 0.56,
        rotY: rand() * Math.PI * 2,
        tintHex: k % 3 === 0 ? secondaryTint : clusterTint,
      };
      if (isSpike) meadowSpikes.push(entry);
      else meadowDaisies.push(entry);
    }
  }

  // -----------------------------------------------------------------------
  // 2. Flores de Floresta (tons frios/místicos/bioluminescentes sob árvores densas)
  // -----------------------------------------------------------------------
  const forestBells: FlowerInstanceData[] = [];
  const forestOrchids: FlowerInstanceData[] = [];
  const forestPalettes = [
    0x4ff5d8, // Ciano bioluminescente
    0xa67eff, // Violeta crepuscular
    0x8ef7b4, // Menta espectral
    0x75a6ff, // Índigo gelado
    0xe09eff, // Orquídea lunar
  ];

  const allTreeBases: Array<{ x: number; z: number; s: number }> = [
    ...params.treeCoords,
    ...params.twistedCoords,
  ];
  let forestColonies = 0;
  for (let i = 0; i < allTreeBases.length && forestColonies < 140; i += 3) {
    const t = allTreeBases[(i + Math.floor(rand() * 3)) % allTreeBases.length];
    const shadeNoise = fbmNoise2D(t.x * 0.042 + 4.5, t.z * 0.042 - 2.1, 307);
    if (shadeNoise < 0.44) continue;

    forestColonies++;
    const baseTint = forestPalettes[Math.floor(rand() * forestPalettes.length)];
    const countInPatch = 3 + Math.floor(rand() * 4);
    for (let k = 0; k < countInPatch; k++) {
      const a = rand() * Math.PI * 2;
      const r = 1.55 + rand() * 3.1;
      const fx = t.x + Math.cos(a) * r;
      const fz = t.z + Math.sin(a) * r;
      if (!isFloraPointSafe(fx, fz, 2.3, 1.15)) continue;
      if (countNearbyTrees(fx, fz, 1.8).minDist < 1.1) continue;

      const entry: FlowerInstanceData = {
        x: fx,
        z: fz,
        scale: 0.8 + rand() * 0.55,
        rotY: rand() * Math.PI * 2,
        tintHex: baseTint,
      };
      if (rand() < 0.52) forestBells.push(entry);
      else forestOrchids.push(entry);
    }
  }

  // -----------------------------------------------------------------------
  // 3. Arbustos Comuns Decorativos (entorno da cabana intacto + florestas bem densas)
  // -----------------------------------------------------------------------
  const commonShrubs: ShrubInstanceData[] = [];
  const forestBroadShrubs: ShrubInstanceData[] = [];
  const shrubTints = [0x6fa863, 0x5d9458, 0x7cb56b, 0x4f8252, 0x84bd6e, 0x437349];
  const broadShrubTints = [0x4c8249, 0x5f9653, 0x3e6f45, 0x6ca65c, 0x53884e, 0x76b061];

  // Spatial hash O(1) para evitar sobreposição excessiva entre arbustos vizinhos nas florestas
  const SHRUB_CELL = 4;
  const shrubGrid = new Map<string, Array<{ x: number; z: number }>>();
  const isTooCloseToShrub = (x: number, z: number, minSep: number): boolean => {
    const cx = Math.floor(x / SHRUB_CELL);
    const cz = Math.floor(z / SHRUB_CELL);
    const minSq = minSep * minSep;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = shrubGrid.get(`${cx + dx},${cz + dz}`);
        if (!list) continue;
        for (const p of list) {
          const ddx = p.x - x;
          const ddz = p.z - z;
          if (ddx * ddx + ddz * ddz < minSq) return true;
        }
      }
    }
    return false;
  };
  const registerShrubPos = (x: number, z: number) => {
    const k = `${Math.floor(x / SHRUB_CELL)},${Math.floor(z / SHRUB_CELL)}`;
    const list = shrubGrid.get(k);
    if (list) list.push({ x, z });
    else shrubGrid.set(k, [{ x, z }]);
  };

  // 3A. Grupos orgânicos de arbustos ao redor da cabana (MANTIDO INTACTO conforme regra da cabana)
  let cabinShrubClusters = 0;
  for (let attempt = 0; attempt < 260 && cabinShrubClusters < 22; attempt++) {
    const ang = rand() * Math.PI * 2;
    const dist = 5.4 + rand() * 9.8;
    const cx = CABIN_CENTER.x + Math.cos(ang) * dist;
    const cz = CABIN_CENTER.z + Math.sin(ang) * dist;
    if (!isCabinPerimeterSafe(cx, cz, 1.25)) continue;
    if (countNearbyTrees(cx, cz, 2.2).minDist < 1.35) continue;

    cabinShrubClusters++;
    const clusterN = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < clusterN; k++) {
      const subA = rand() * Math.PI * 2;
      const subR = k === 0 ? 0 : 0.65 + rand() * 1.45;
      const sx = cx + Math.cos(subA) * subR;
      const sz = cz + Math.sin(subA) * subR;
      if (!isCabinPerimeterSafe(sx, sz, 1.1)) continue;
      if (countNearbyTrees(sx, sz, 1.8).minDist < 1.2) continue;

      const baseS = 0.54 + rand() * 0.46;
      commonShrubs.push({
        x: sx,
        z: sz,
        scaleX: baseS * (0.9 + rand() * 0.28),
        scaleY: baseS * (0.72 + rand() * 0.3),
        scaleZ: baseS * (0.9 + rand() * 0.28),
        rotY: rand() * Math.PI * 2,
        tintHex: shrubTints[Math.floor(rand() * shrubTints.length)],
      });
      registerShrubPos(sx, sz);
    }
  }

  // -----------------------------------------------------------------------
  // 3C-Cabana. Tufos de capim/mato ao redor da cabana (MANTIDO INTACTO)
  // -----------------------------------------------------------------------
  const grassTufts: ShrubInstanceData[] = [];
  const forestTallGrass: ShrubInstanceData[] = [];
  const grassTints = [0x6da859, 0x5c964e, 0x7fba64, 0x4f8447, 0x8cc46e, 0x679e61];
  const tallGrassTints = [0x589149, 0x6da657, 0x4b7d45, 0x7db35e, 0x8ec269, 0x619457];

  let cabinGrassClusters = 0;
  for (let attempt = 0; attempt < 360 && cabinGrassClusters < 58; attempt++) {
    const ang = rand() * Math.PI * 2;
    const dist = 5.1 + rand() * 12.2;
    const cx = CABIN_CENTER.x + Math.cos(ang) * dist;
    const cz = CABIN_CENTER.z + Math.sin(ang) * dist;
    if (!isCabinPerimeterSafe(cx, cz, 0.85)) continue;
    if (countNearbyTrees(cx, cz, 1.6).minDist < 0.9) continue;

    cabinGrassClusters++;
    const bladesInCluster = 3 + Math.floor(rand() * 4);
    for (let k = 0; k < bladesInCluster; k++) {
      const subA = rand() * Math.PI * 2;
      const subR = k === 0 ? 0 : 0.3 + rand() * 1.15;
      const gx = cx + Math.cos(subA) * subR;
      const gz = cz + Math.sin(subA) * subR;
      if (!isCabinPerimeterSafe(gx, gz, 0.75)) continue;
      const s = 0.72 + rand() * 0.62;
      grassTufts.push({
        x: gx,
        z: gz,
        scaleX: s * (0.85 + rand() * 0.35),
        scaleY: s * (0.78 + rand() * 0.55),
        scaleZ: s * (0.85 + rand() * 0.35),
        rotY: rand() * Math.PI * 2,
        tintHex: grassTints[Math.floor(rand() * grassTints.length)],
      });
    }
  }

  // PRNG separado apenas para o adensamento de matos e arbustos nas florestas do mapa inteiro,
  // mantendo a distribuição ao redor da cabana e dos frutos totalmente intacta.
  let forestDensitySeed = ((seed ^ 0x9e3779b9) >>> 0) || 13579;
  const fRand = () => {
    forestDensitySeed = (forestDensitySeed * 1664525 + 1013904223) >>> 0;
    return forestDensitySeed / 4294967296;
  };
  const isOutsideCabinZone = (x: number, z: number): boolean =>
    Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z) >= CABIN_FLORA_PROTECTED_RADIUS;

  // 3B. [Mais Arbustos nas Florestas] Aumento expressivo de arbustos comuns por todas as florestas
  const FOREST_COMMON_SHRUB_TARGET = 4200;
  for (let attempt = 0; attempt < 9500 && commonShrubs.length < FOREST_COMMON_SHRUB_TARGET; attempt++) {
    const ang = fRand() * Math.PI * 2;
    const dist =
      CABIN_FLORA_PROTECTED_RADIUS +
      Math.sqrt(fRand()) * (WORLD_RADIUS - 18 - CABIN_FLORA_PROTECTED_RADIUS);
    const cx = Math.cos(ang) * dist;
    const cz = Math.sin(ang) * dist;
    if (!isOutsideCabinZone(cx, cz)) continue;
    if (!isFloraPointSafe(cx, cz, 2.75, 1.35)) continue;

    const patchNoise = fbmNoise2D(cx * 0.046 - 8.0, cz * 0.046 + 6.0, 509);
    if (patchNoise < 0.28) continue;
    if (countNearbyTrees(cx, cz, 2.2).minDist < 1.35) continue;

    const clusterTint = shrubTints[Math.floor(fRand() * shrubTints.length)];
    const clusterCount = 3 + Math.floor(fRand() * 3);
    for (let k = 0; k < clusterCount && commonShrubs.length < FOREST_COMMON_SHRUB_TARGET; k++) {
      const subA = fRand() * Math.PI * 2;
      const subR = k === 0 ? 0 : 0.9 + fRand() * 2.4;
      const sx = cx + Math.cos(subA) * subR;
      const sz = cz + Math.sin(subA) * subR;
      if (!isOutsideCabinZone(sx, sz)) continue;
      if (!isFloraPointSafe(sx, sz, 2.6, 1.2)) continue;
      if (countNearbyTrees(sx, sz, 1.9).minDist < 1.3) continue;
      if (isTooCloseToShrub(sx, sz, 0.88)) continue;

      const baseS = 0.68 + fRand() * 0.78;
      commonShrubs.push({
        x: sx,
        z: sz,
        scaleX: baseS * (0.88 + fRand() * 0.36),
        scaleY: baseS * (0.72 + fRand() * 0.38),
        scaleZ: baseS * (0.88 + fRand() * 0.36),
        rotY: fRand() * Math.PI * 2,
        tintHex: k === 0 ? clusterTint : shrubTints[Math.floor(fRand() * shrubTints.length)],
      });
      registerShrubPos(sx, sz);
    }
  }

  // 3B-2. [Mais Arbustos nas Florestas] Arbustos largos de sub-bosque (silhueta variada)
  const FOREST_BROAD_SHRUB_TARGET = 2500;
  for (
    let attempt = 0;
    attempt < 7500 && forestBroadShrubs.length < FOREST_BROAD_SHRUB_TARGET;
    attempt++
  ) {
    const ang = fRand() * Math.PI * 2;
    const dist =
      CABIN_FLORA_PROTECTED_RADIUS +
      Math.sqrt(fRand()) * (WORLD_RADIUS - 18 - CABIN_FLORA_PROTECTED_RADIUS);
    const cx = Math.cos(ang) * dist;
    const cz = Math.sin(ang) * dist;
    if (!isOutsideCabinZone(cx, cz)) continue;
    if (!isFloraPointSafe(cx, cz, 2.8, 1.35)) continue;

    const treeInfo = countNearbyTrees(cx, cz, 8.5);
    if (treeInfo.minDist < 1.45) continue;
    const woodsBias = treeInfo.count >= 1 ? 0.12 : -0.06;
    const noiseVal = fbmNoise2D(cx * 0.042 + 12.1, cz * 0.042 - 9.4, 523);
    if (noiseVal + woodsBias < 0.36) continue;

    const clusterSize = 2 + Math.floor(fRand() * 3);
    for (let k = 0; k < clusterSize && forestBroadShrubs.length < FOREST_BROAD_SHRUB_TARGET; k++) {
      const subA = fRand() * Math.PI * 2;
      const subR = k === 0 ? 0 : 1.05 + fRand() * 2.5;
      const sx = cx + Math.cos(subA) * subR;
      const sz = cz + Math.sin(subA) * subR;
      if (!isOutsideCabinZone(sx, sz)) continue;
      if (!isFloraPointSafe(sx, sz, 2.65, 1.25)) continue;
      if (countNearbyTrees(sx, sz, 2.0).minDist < 1.4) continue;
      if (isTooCloseToShrub(sx, sz, 0.92)) continue;

      const baseS = 0.72 + fRand() * 0.76;
      forestBroadShrubs.push({
        x: sx,
        z: sz,
        scaleX: baseS * (1.02 + fRand() * 0.35),
        scaleY: baseS * (0.66 + fRand() * 0.34),
        scaleZ: baseS * (1.02 + fRand() * 0.35),
        rotY: fRand() * Math.PI * 2,
        tintHex: broadShrubTints[Math.floor(fRand() * broadShrubTints.length)],
      });
      registerShrubPos(sx, sz);
    }
  }

  // 3C-Floresta. [Mais Matos nas Florestas] Tufos densos de mato por toda a mata do mapa (fora da cabana)
  const FOREST_GRASS_TUFT_TARGET = 7600;
  for (let attempt = 0; attempt < 9500 && grassTufts.length < FOREST_GRASS_TUFT_TARGET; attempt++) {
    const ang = fRand() * Math.PI * 2;
    const dist =
      CABIN_FLORA_PROTECTED_RADIUS +
      Math.sqrt(fRand()) * (WORLD_RADIUS - 17 - CABIN_FLORA_PROTECTED_RADIUS);
    const cx = Math.cos(ang) * dist;
    const cz = Math.sin(ang) * dist;
    if (!isOutsideCabinZone(cx, cz)) continue;
    if (!isFloraPointSafe(cx, cz, 2.35, 0.95)) continue;
    const tuftNoise = fbmNoise2D(cx * 0.052 + 3.2, cz * 0.052 - 4.7, 613);
    if (tuftNoise < 0.24) continue;

    const clusterSize = 3 + Math.floor(fRand() * 4);
    for (let k = 0; k < clusterSize && grassTufts.length < FOREST_GRASS_TUFT_TARGET; k++) {
      const subA = fRand() * Math.PI * 2;
      const subR = k === 0 ? 0 : 0.45 + fRand() * 1.9;
      const gx = cx + Math.cos(subA) * subR;
      const gz = cz + Math.sin(subA) * subR;
      if (!isOutsideCabinZone(gx, gz)) continue;
      if (!isFloraPointSafe(gx, gz, 2.2, 0.85)) continue;
      if (countNearbyTrees(gx, gz, 1.5).minDist < 0.95) continue;

      const s = 0.78 + fRand() * 0.85;
      grassTufts.push({
        x: gx,
        z: gz,
        scaleX: s * (0.88 + fRand() * 0.36),
        scaleY: s * (0.76 + fRand() * 0.62),
        scaleZ: s * (0.88 + fRand() * 0.36),
        rotY: fRand() * Math.PI * 2,
        tintHex: grassTints[Math.floor(fRand() * grassTints.length)],
      });
    }
  }

  // 3D. [Mais Matos nas Florestas] Moitas altas de capim silvestre nas florestas e clareiras
  const FOREST_TALL_GRASS_TARGET = 3800;
  for (let attempt = 0; attempt < 6800 && forestTallGrass.length < FOREST_TALL_GRASS_TARGET; attempt++) {
    const ang = fRand() * Math.PI * 2;
    const dist =
      CABIN_FLORA_PROTECTED_RADIUS +
      Math.sqrt(fRand()) * (WORLD_RADIUS - 17 - CABIN_FLORA_PROTECTED_RADIUS);
    const cx = Math.cos(ang) * dist;
    const cz = Math.sin(ang) * dist;
    if (!isOutsideCabinZone(cx, cz)) continue;
    if (!isFloraPointSafe(cx, cz, 2.4, 1.0)) continue;
    const reedNoise = fbmNoise2D(cx * 0.049 - 6.4, cz * 0.049 + 2.8, 641);
    if (reedNoise < 0.32) continue;

    const clusterSize = 2 + Math.floor(fRand() * 4);
    for (let k = 0; k < clusterSize && forestTallGrass.length < FOREST_TALL_GRASS_TARGET; k++) {
      const subA = fRand() * Math.PI * 2;
      const subR = k === 0 ? 0 : 0.55 + fRand() * 2.1;
      const gx = cx + Math.cos(subA) * subR;
      const gz = cz + Math.sin(subA) * subR;
      if (!isOutsideCabinZone(gx, gz)) continue;
      if (!isFloraPointSafe(gx, gz, 2.25, 0.9)) continue;
      if (countNearbyTrees(gx, gz, 1.6).minDist < 1.05) continue;

      const s = 0.88 + fRand() * 0.82;
      forestTallGrass.push({
        x: gx,
        z: gz,
        scaleX: s * (0.86 + fRand() * 0.34),
        scaleY: s * (0.95 + fRand() * 0.58),
        scaleZ: s * (0.86 + fRand() * 0.34),
        rotY: fRand() * Math.PI * 2,
        tintHex: tallGrassTints[Math.floor(fRand() * tallGrassTints.length)],
      });
    }
  }

  // -----------------------------------------------------------------------
  // 4. Arbustos Interativos com Frutinhas (Berry Bushes com buffs rápidos)
  // -----------------------------------------------------------------------
  const berryBushes: BerryBushNode[] = [];
  const berrySpecs: Array<{
    type: BerryBuffType;
    colorHex: number;
    labelPt: string;
    labelEn: string;
  }> = [
    {
      type: 'swift',
      colorHex: 0xff3b5c,
      labelPt: 'Arbusto de Fruta Veloz',
      labelEn: 'Swiftberry Bush',
    },
    {
      type: 'vitality',
      colorHex: 0xffb82e,
      labelPt: 'Arbusto de Fruta Vital',
      labelEn: 'Sunberry Bush',
    },
    {
      type: 'leap',
      colorHex: 0x3cd4ff,
      labelPt: 'Arbusto de Fruta Salto',
      labelEn: 'Skyberry Bush',
    },
  ];

  const addBerryBush = (bx: number, bz: number, forcedSpecIdx?: number): boolean => {
    if (!isFloraPointSafe(bx, bz, 2.7, 1.35)) return false;
    if (countNearbyTrees(bx, bz, 2.4).minDist < 1.5) return false;
    for (const prev of berryBushes) {
      if (Math.hypot(bx - prev.x, bz - prev.z) < 9.5) return false;
    }
    const spec = berrySpecs[forcedSpecIdx ?? berryBushes.length % berrySpecs.length];
    const index = berryBushes.length;
    berryBushes.push({
      id: `berry_bush_${index}`,
      index,
      x: bx,
      z: bz,
      scale: 0.92 + rand() * 0.26,
      rotY: rand() * Math.PI * 2,
      berryType: spec.type,
      berryColorHex: spec.colorHex,
      labelPt: spec.labelPt,
      labelEn: spec.labelEn,
    });
    return true;
  };

  // Garante alguns arbustos perto da cabana/lago inicial para descoberta imediata
  addBerryBush(-11.2, 16.5, 0);
  addBerryBush(8.4, 29.8, 1);
  addBerryBush(-14.5, 31.0, 2);

  for (let attempt = 0; attempt < 950 && berryBushes.length < 48; attempt++) {
    const ang = rand() * Math.PI * 2;
    const dist = 16 + Math.sqrt(rand()) * (WORLD_RADIUS - 34);
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const n = fbmNoise2D(bx * 0.048, bz * 0.048, 719);
    if (n < 0.38) continue;
    addBerryBush(bx, bz);
  }

  // -----------------------------------------------------------------------
  // 5. Árvores Frutíferas (~18% das árvores com frutos visíveis na copa)
  // -----------------------------------------------------------------------
  const fruitTrees: FruitTreeNode[] = [];
  const fruitPalette: Array<{ type: TreeFruitType; colorHex: number }> = [
    { type: 'apple', colorHex: 0xe63939 },
    { type: 'plum', colorHex: 0xa14ef2 },
    { type: 'starfruit', colorHex: 0xf7cf3b },
  ];

  const pushFruitTree = (
    x: number,
    z: number,
    treeKind: 'pine' | 'twisted',
    scale: number,
    rotY: number,
    slotSeed: number
  ) => {
    const spec = fruitPalette[slotSeed % fruitPalette.length];
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toWorldOffset = (lx: number, ly: number, lz: number): FruitAnchorOffset => {
      const sx = lx * scale;
      const sy = ly * scale;
      const sz = lz * scale;
      return {
        localX: lx,
        localY: ly,
        localZ: lz,
        worldX: x + sx * cosR + sz * sinR,
        worldYOffset: sy,
        worldZ: z - sx * sinR + sz * cosR,
      };
    };

    const fruitAnchors: FruitAnchorOffset[] = [];
    if (treeKind === 'pine') {
      // Frutos visíveis sob as camadas de folhagem do pinheiro
      const offsets: Array<[number, number, number]> = [
        [1.12, 3.05, 0.45],
        [-1.08, 3.25, -0.52],
        [0.42, 4.35, -1.05],
        [-0.58, 5.15, 0.88],
      ];
      for (const [lx, ly, lz] of offsets) {
        fruitAnchors.push(toWorldOffset(lx, ly, lz));
      }
    } else {
      // Frutos presos às copas das árvores retorcidas (1 por copa)
      const canopies = params.twistedLocalCanopies;
      for (let c = 0; c < Math.min(4, canopies.length); c++) {
        const cap = canopies[c];
        const ang = c * 1.7 + slotSeed * 0.9;
        const rad = c === 0 ? 1.15 : 0.72;
        fruitAnchors.push(
          toWorldOffset(
            cap.x + Math.cos(ang) * rad,
            cap.y - 0.55 - (c % 2) * 0.25,
            cap.z + Math.sin(ang) * rad
          )
        );
      }
    }

    const index = fruitTrees.length;
    fruitTrees.push({
      id: `fruit_tree_${index}`,
      index,
      x,
      z,
      treeKind,
      scale,
      rotY,
      fruitType: spec.type,
      fruitColorHex: spec.colorHex,
      fruitAnchors,
    });
  };

  for (let i = 0; i < params.treeCoords.length; i++) {
    // ~18% dos pinheiros são frutíferos (usando hash determinístico para distribuição natural)
    if (hashCorner(i, 17, 881) < 0.18) {
      const tc = params.treeCoords[i];
      pushFruitTree(tc.x, tc.z, 'pine', tc.s, params.pineRots[i] ?? 0, i);
    }
  }
  for (let i = 0; i < params.twistedCoords.length; i++) {
    // ~18% das árvores retorcidas são frutíferas
    if (hashCorner(i, 43, 887) < 0.18) {
      const tc = params.twistedCoords[i];
      pushFruitTree(tc.x, tc.z, 'twisted', tc.s, tc.rot, i + 1);
    }
  }

  return {
    meadowDaisies,
    meadowSpikes,
    forestBells,
    forestOrchids,
    commonShrubs,
    forestBroadShrubs,
    grassTufts,
    forestTallGrass,
    berryBushes,
    fruitTrees,
  };
}

export interface DayFlowerFireflyParticle {
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  orbitRadius: number;
  orbitSpeed: number;
  bobAmp: number;
  phase: number;
  scale: number;
  colorHex: number;
  isSparkle: boolean;
}

export function computeDayFlowerFireflyVisibility(
  nightFactor: number,
  rainIntensity = 0
): number {
  const nf = Math.max(0, Math.min(1, nightFactor));
  const rain = Math.max(0, Math.min(1, rainIntensity));
  // Forte durante o dia e crepúsculo inicial; suaviza à noite (quando os vaga-lumes noturnos assumem)
  const dayT = 1 - Math.max(0, Math.min(1, (nf - 0.25) / 0.5));
  const rainAtten = 1 - rain * 0.55;
  return Math.max(0, Math.min(1, dayT * rainAtten));
}

export function generateDayFlowerFireflyParticles(params: {
  flowerAnchors: ReadonlyArray<{ x: number; z: number; scale?: number }>;
  groundHeightAt: (x: number, z: number) => number;
  maxParticles?: number;
  rand?: () => number;
}): DayFlowerFireflyParticle[] {
  const rand = params.rand ?? Math.random;
  const maxParticles = Math.max(12, params.maxParticles ?? 460);
  const anchors = params.flowerAnchors;
  if (anchors.length === 0) return [];

  const particles: DayFlowerFireflyParticle[] = [];
  const palette = [
    0xffe95c, // Ouro solar luminoso
    0xc8ff54, // Verde-limão brilhante
    0xffca42, // Âmbar mel
    0xa8ff8a, // Menta claro da mata
  ];

  // Seleciona flores espaçadas para cobrir toda a floresta sem amontoar
  const stride = Math.max(1, Math.floor(anchors.length / Math.max(1, Math.floor(maxParticles / 3))));
  for (let i = 0; i < anchors.length && particles.length < maxParticles; i += stride) {
    const fl = anchors[i];
    const gy = params.groundHeightAt(fl.x, fl.z);
    const flowerHeight = (fl.scale ?? 1) * 0.36;
    const perFlower = 2 + (rand() < 0.6 ? 1 : 0) + (rand() < 0.25 ? 1 : 0);

    for (let k = 0; k < perFlower && particles.length < maxParticles; k++) {
      const isSparkle = k >= 2;
      const colorHex = palette[Math.floor(rand() * palette.length)];
      particles.push({
        anchorX: fl.x + (rand() - 0.5) * 0.28,
        anchorY: gy + flowerHeight + (isSparkle ? 0.18 + rand() * 0.55 : 0.25 + rand() * 0.72),
        anchorZ: fl.z + (rand() - 0.5) * 0.28,
        orbitRadius: isSparkle ? 0.18 + rand() * 0.48 : 0.32 + rand() * 0.78,
        orbitSpeed: (rand() > 0.5 ? 1 : -1) * (isSparkle ? 0.75 + rand() * 0.85 : 0.45 + rand() * 0.65),
        bobAmp: isSparkle ? 0.14 + rand() * 0.22 : 0.12 + rand() * 0.24,
        phase: rand() * Math.PI * 2,
        scale: isSparkle ? 0.58 + rand() * 0.34 : 0.95 + rand() * 0.55,
        colorHex,
        isSparkle,
      });
    }
  }

  return particles;
}

export interface DayButterflySpec {
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  wanderRadiusX: number;
  wanderRadiusZ: number;
  wanderSpeed: number;
  bobAmp: number;
  flapSpeed: number;
  phase: number;
  scale: number;
  colorHex: number;
  glowHex: number;
}

export function computeDayButterflyVisibility(
  nightFactor: number,
  rainIntensity = 0
): number {
  const nf = Math.max(0, Math.min(1, nightFactor));
  const rain = Math.max(0, Math.min(1, rainIntensity));
  // Forte ao longo do dia (Manhã e Tarde); recolhe-se ao anoitecer e desaparece à noite
  const dayT = 1 - Math.max(0, Math.min(1, (nf - 0.14) / 0.42));
  // Borboletas buscam abrigo quando chove forte
  const rainAtten = Math.max(0, 1 - rain * 1.18);
  return Math.max(0, Math.min(1, dayT * rainAtten));
}

export function generateDayGlowingButterflies(params: {
  flowerAnchors: ReadonlyArray<{ x: number; z: number; scale?: number }>;
  groundHeightAt: (x: number, z: number) => number;
  cabinCenter?: { x: number; z: number };
  maxButterflies?: number;
  rand?: () => number;
}): DayButterflySpec[] {
  const rand = params.rand ?? Math.random;
  const maxButterflies = Math.max(8, params.maxButterflies ?? 116);
  const cabinCenter = params.cabinCenter ?? { x: 0, z: 0 };
  const anchors = params.flowerAnchors;
  if (anchors.length === 0) return [];

  const palettes: Array<{ wing: number; glow: number }> = [
    { wing: 0xffe46b, glow: 0xfff6b8 }, // Dourado solar
    { wing: 0x76f3ff, glow: 0xc2fcff }, // Ciano etéreo
    { wing: 0xff9ee8, glow: 0xffd6f7 }, // Rosa-lavanda
    { wing: 0x90ffba, glow: 0xd4ffe4 }, // Menta luminosa
    { wing: 0xffb275, glow: 0xffe0bf }, // Pêssego âmbar
  ];

  const butterflies: DayButterflySpec[] = [];
  const stride = Math.max(1, Math.floor(anchors.length / maxButterflies));

  for (let i = 0; i < anchors.length && butterflies.length < maxButterflies; i += stride) {
    const fl = anchors[i];
    // Mantém borboletas fora das paredes e interior da cabana
    const dxCab = fl.x - cabinCenter.x;
    const dzCab = fl.z - cabinCenter.z;
    if (Math.abs(dxCab) < 5.0 && Math.abs(dzCab) < 5.0) continue;

    const gy = params.groundHeightAt(fl.x, fl.z);
    const pal = palettes[Math.floor(rand() * palettes.length)];
    butterflies.push({
      anchorX: fl.x + (rand() - 0.5) * 1.2,
      anchorY: gy + 0.72 + rand() * 1.45,
      anchorZ: fl.z + (rand() - 0.5) * 1.2,
      wanderRadiusX: 1.15 + rand() * 2.15,
      wanderRadiusZ: 1.15 + rand() * 2.15,
      wanderSpeed: (rand() > 0.5 ? 1 : -1) * (0.34 + rand() * 0.44),
      bobAmp: 0.22 + rand() * 0.34,
      flapSpeed: 9.5 + rand() * 5.5,
      phase: rand() * Math.PI * 2,
      scale: 0.82 + rand() * 0.48,
      colorHex: pal.wing,
      glowHex: pal.glow,
    });
  }

  return butterflies;
}

