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
  berryBushes: BerryBushNode[];
  fruitTrees: FruitTreeNode[];
}

const TOWN_CENTERS = [TOWN_A, TOWN_B, TOWN_C];

function isFloraPointSafe(
  x: number,
  z: number,
  roadMargin = 2.4,
  lakeMargin = 1.15
): boolean {
  if (Math.hypot(x, z) > WORLD_RADIUS - 16) return false;
  if (Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z) < 9.2) return false;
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
  // 3. Arbustos Comuns Decorativos (sub-bosque variado via ruído procedural)
  // -----------------------------------------------------------------------
  const commonShrubs: ShrubInstanceData[] = [];
  const shrubTints = [0x6fa863, 0x5d9458, 0x7cb56b, 0x4f8252];
  for (let attempt = 0; attempt < 1100 && commonShrubs.length < 360; attempt++) {
    const ang = rand() * Math.PI * 2;
    const dist = 12 + Math.sqrt(rand()) * (WORLD_RADIUS - 28);
    const sx = Math.cos(ang) * dist;
    const sz = Math.sin(ang) * dist;
    if (!isFloraPointSafe(sx, sz, 2.9, 1.5)) continue;

    const patchNoise = fbmNoise2D(sx * 0.055 - 8.0, sz * 0.055 + 6.0, 509);
    if (patchNoise < 0.41) continue;
    if (countNearbyTrees(sx, sz, 2.4).minDist < 1.45) continue;

    const baseS = 0.72 + rand() * 0.68;
    commonShrubs.push({
      x: sx,
      z: sz,
      scaleX: baseS * (0.9 + rand() * 0.3),
      scaleY: baseS * (0.78 + rand() * 0.34),
      scaleZ: baseS * (0.9 + rand() * 0.3),
      rotY: rand() * Math.PI * 2,
      tintHex: shrubTints[Math.floor(rand() * shrubTints.length)],
    });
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
    berryBushes,
    fruitTrees,
  };
}
