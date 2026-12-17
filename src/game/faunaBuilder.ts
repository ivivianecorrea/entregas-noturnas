import * as THREE from 'three';
import { FOREST_LAKES, lakeShoreRadiusAtAngle, sampleLakeStateAt } from './lakes';
import { CABIN_CENTER, groundHeightAt, PIER_CENTER, TOWN_A, TOWN_B, TOWN_C } from './physics';
import type { Ps1MaterialSet } from './ps1Materials';
import {
  CANOPY_LANDING_ZONES,
  distanceToAnyRoad,
  MIRROR_PUDDLES,
  NARROW_BRIDGES,
  sampleRoutePoint,
} from './routes';
import {
  type AnimalSoundProfile,
  computeAnimalSoundSpatialParams,
  computeFaunaVocalizationIntervalSec,
  computeWorldAnimalMaxDistance,
} from './audio';
import {
  evaluateSeasonalFaunaBehavior,
  type SeasonBlendState,
} from './seasons';
import type { FaunaSpecies, IngredientId, InteractableInfo, PlantIngredientId, TownId } from './types';

export type { FaunaSpecies };

export type FaunaBiome =
  | 'water_bank'
  | 'forest_edge'
  | 'meadow_glade'
  | 'deep_woods'
  | 'canopy_woods';

export const FAUNA_BIOME_BY_SPECIES: Record<FaunaSpecies, FaunaBiome> = {
  frog: 'water_bank',
  fox: 'forest_edge',
  squirrel: 'forest_edge',
  deer: 'meadow_glade',
  rabbit: 'meadow_glade',
  boar: 'deep_woods',
  beetle: 'deep_woods',
  owl: 'canopy_woods',
};

export const POND_CENTER = {
  x: FOREST_LAKES[0].x,
  z: FOREST_LAKES[0].z,
};
export const POND_RADIUS = FOREST_LAKES[0].radius;

export interface WaterProximity {
  edgeDist: number;
  insideWater: boolean;
  source: 'pond' | 'stream' | 'puddle';
}

export function getWaterProximity(x: number, z: number): WaterProximity {
  // 1. Lagos naturais com batimetria (Lago da Cabana + lagos da floresta)
  const lakeSample = sampleLakeStateAt(x, z);
  let best: WaterProximity = {
    edgeDist: lakeSample.edgeDist,
    insideWater: lakeSample.inLake,
    source: 'pond',
  };

  // 2. Streams underneath the 6 wooden plank bridges (Plane 38 x 5.6 aligned to bridge yaw)
  for (const b of NARROW_BRIDGES) {
    const dx = x - b.x;
    const dz = z - b.z;
    const sinY = Math.sin(b.yaw);
    const cosY = Math.cos(b.yaw);
    // localX runs along stream length (±19m); localZ runs across stream width (±2.8m)
    const alongStream = dx * cosY - dz * sinY;
    const acrossStream = dx * sinY + dz * cosY;
    const halfLen = 19;
    const halfW = 2.8;
    const inside = Math.abs(alongStream) < halfLen && Math.abs(acrossStream) < halfW;
    const edgeDist = inside
      ? Math.min(halfLen - Math.abs(alongStream), halfW - Math.abs(acrossStream))
      : Math.hypot(
          alongStream - Math.max(-halfLen, Math.min(halfLen, alongStream)),
          acrossStream - Math.max(-halfW, Math.min(halfW, acrossStream))
        );
    if (inside && !best.insideWater) {
      best = { edgeDist, insideWater: true, source: 'stream' };
    } else if (inside === best.insideWater && edgeDist < best.edgeDist) {
      best = { edgeDist, insideWater: inside, source: 'stream' };
    }
  }

  // 3. Roadside dark mirror water puddles along Ponte do Espelho d'Água
  for (const puddle of MIRROR_PUDDLES) {
    const dp = Math.hypot(x - puddle.x, z - puddle.z);
    const inside = dp < puddle.radius;
    const edgeDist = Math.abs(dp - puddle.radius);
    if (inside && !best.insideWater) {
      best = { edgeDist, insideWater: true, source: 'puddle' };
    } else if (inside === best.insideWater && edgeDist < best.edgeDist) {
      best = { edgeDist, insideWater: inside, source: 'puddle' };
    }
  }

  return best;
}

export interface FaunaDropMeta {
  label: string;
  hint: string;
  dropLabel: string;
  ingredientId: IngredientId;
  amount: number;
  bonusSeed?: PlantIngredientId;
  bonusLanternOil?: number;
}

export const FAUNA_SPECIES_META: Record<FaunaSpecies, FaunaDropMeta> = {
  fox: {
    label: 'Raposa-Vermelha',
    hint: '[E] Coletar Essência de Brasa (Óleo Luminoso)',
    dropLabel: 'Essência de Brasa',
    ingredientId: 'oleo_luminoso',
    amount: 2,
  },
  deer: {
    label: 'Cervo-da-Clareira',
    hint: '[E] Coletar Musgo de Galhada & Orvalho',
    dropLabel: 'Musgo de Galhada',
    ingredientId: 'flor_orvalho',
    amount: 2,
  },
  owl: {
    label: 'Coruja-do-Bosque',
    hint: '[E] Coletar Pena de Coruja Noturna',
    dropLabel: 'Pena de Coruja',
    // Novo material animal exclusivo da coruja para poções complexas e óleos
    ingredientId: 'pena_coruja',
    amount: 2,
    bonusSeed: 'folha_cinza',
  },
  boar: {
    label: 'Javali-das-Raízes',
    hint: '[E] Coletar Trufas & Raízes (Cogumelo Vidro)',
    dropLabel: 'Trufas & Raízes',
    ingredientId: 'cogumelo_vidro',
    amount: 2,
  },
  beetle: {
    label: 'Besouro-Rinoceronte',
    hint: '[E] Coletar Gotas de Óleo Luminoso',
    dropLabel: 'Gotas de Óleo Luminoso',
    ingredientId: 'oleo_luminoso',
    amount: 1,
    bonusLanternOil: 12,
  },
  frog: {
    label: 'Sapo-da-Floresta',
    hint: '[E] Coletar Resina & Muco Mágico',
    dropLabel: 'Resina Mágica',
    ingredientId: 'resina',
    amount: 2,
  },
  rabbit: {
    label: 'Coelho-da-Mata',
    hint: '[E] Coletar Ervas & Semente Silvestre',
    dropLabel: 'Ervas & Semente',
    ingredientId: 'flor_orvalho',
    amount: 1,
    bonusSeed: 'flor_orvalho',
  },
  squirrel: {
    label: 'Esquilo-da-Floresta',
    hint: '[E] Coletar Sementes & Ervas Secas',
    dropLabel: 'Sementes & Ervas',
    ingredientId: 'folha_cinza',
    amount: 1,
    bonusSeed: 'cogumelo_vidro',
  },
};

export type FaunaRarity = 'comum' | 'incomum' | 'raro';

export interface FaunaTreeAnchor {
  x: number;
  z: number;
  trunkRadius: number;
  climbHeight: number;
}

export interface FaunaHabitatZone {
  id: string;
  species: FaunaSpecies;
  habitatName: string;
  regionName: string;
  wx: number;
  wz: number;
  radius: number;
}

// Single source of truth shared between TornPaperMap icons and world fauna spawning.
// Every zone is strictly locked to 1 exclusive species (>= 4 specimens).
export const FAUNA_HABITAT_ZONES: FaunaHabitatZone[] = [
  {
    id: 'zone-frog',
    species: 'frog',
    habitatName: 'Lago da Cabana',
    regionName: 'Cabana & Riachos',
    wx: 18,
    wz: 22,
    radius: 26,
  },
  {
    id: 'zone-rabbit',
    species: 'rabbit',
    habitatName: 'Clareira Noroeste',
    regionName: 'Clarabóia dos Cogumelos',
    wx: -98,
    wz: 24,
    radius: 28,
  },
  {
    id: 'zone-fox',
    species: 'fox',
    habitatName: 'Mata dos Cogumelos',
    regionName: 'Clarabóia dos Cogumelos',
    wx: -242,
    wz: 138,
    radius: 28,
  },
  {
    id: 'zone-boar',
    species: 'boar',
    habitatName: 'Raízes da Clarabóia',
    regionName: 'Clarabóia dos Cogumelos',
    wx: -268,
    wz: 306,
    radius: 28,
  },
  {
    id: 'zone-deer',
    species: 'deer',
    habitatName: 'Campos Leste',
    regionName: "Ponte do Espelho d'Água",
    wx: 185,
    wz: 54,
    radius: 28,
  },
  {
    id: 'zone-beetle',
    species: 'beetle',
    habitatName: "Margem do Espelho d'Água",
    regionName: "Ponte do Espelho d'Água",
    wx: 294,
    wz: 306,
    radius: 28,
  },
  {
    id: 'zone-squirrel',
    species: 'squirrel',
    habitatName: 'Pinhal do Salgueiro',
    regionName: 'Raiz Oca do Salgueiro',
    wx: 68,
    wz: 168,
    radius: 28,
  },
  {
    id: 'zone-owl',
    species: 'owl',
    habitatName: 'Copas do Salgueiro',
    regionName: 'Raiz Oca do Salgueiro',
    wx: -62,
    wz: 288,
    radius: 28,
  },
];

export interface FaunaVariantSpec {
  rarity: FaunaRarity;
  variantLabel: string;
  tintHex: number;
  scale: number;
}

const SPECIES_VARIANTS: Record<FaunaSpecies, Record<FaunaRarity, FaunaVariantSpec>> = {
  fox: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Crepuscular', tintHex: 0xffc6a3, scale: 1.06 },
    raro: { rarity: 'raro', variantLabel: 'Brasa Real', tintHex: 0xffb163, scale: 1.15 },
  },
  deer: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Musgo Dourado', tintHex: 0xd9ebb5, scale: 1.07 },
    raro: { rarity: 'raro', variantLabel: 'Alba da Clareira', tintHex: 0xf7f1dc, scale: 1.15 },
  },
  owl: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Nevada', tintHex: 0xdfe7ff, scale: 1.06 },
    raro: { rarity: 'raro', variantLabel: 'Lunar', tintHex: 0xc2d8ff, scale: 1.15 },
  },
  boar: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Cinza-Raiz', tintHex: 0xc9bcc9, scale: 1.08 },
    raro: { rarity: 'raro', variantLabel: 'Trufeiro Dourado', tintHex: 0xeed098, scale: 1.16 },
  },
  beetle: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 1.0 },
    incomum: { rarity: 'incomum', variantLabel: 'Esmeralda', tintHex: 0x9ef5c8, scale: 1.1 },
    raro: { rarity: 'raro', variantLabel: 'Âmbar Real', tintHex: 0xffe07d, scale: 1.2 },
  },
  frog: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Espelho-Azul', tintHex: 0x9addff, scale: 1.08 },
    raro: { rarity: 'raro', variantLabel: 'Musgo Luminoso', tintHex: 0xa8ff96, scale: 1.16 },
  },
  rabbit: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Dourado', tintHex: 0xf5dcb0, scale: 1.07 },
    raro: { rarity: 'raro', variantLabel: 'Branco-Neve', tintHex: 0xffffff, scale: 1.15 },
  },
  squirrel: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Ruivo-Claro', tintHex: 0xffcca6, scale: 1.07 },
    raro: { rarity: 'raro', variantLabel: 'Cauda-Prata', tintHex: 0xdce6f2, scale: 1.15 },
  },
};

export interface ForestObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

export interface FaunaPlacement {
  id: string;
  zoneId?: string;
  species: FaunaSpecies;
  biome: FaunaBiome;
  rarity: FaunaRarity;
  variantLabel: string;
  scale: number;
  x: number;
  z: number;
  phase: number;
  roamRadius: number;
  anchorTree?: FaunaTreeAnchor;
}

export interface FrogVocalSyncTimeline {
  airInflations: Array<{ offsetSec: number; durationSec: number }>;
  syllables: Array<{ offsetSec: number; durationSec: number; pulseRateHz: number }>;
  totalDurationSec: number;
}

export interface FrogVocalSacEvalResult {
  x: number;
  y: number;
  z: number;
  headPitchOffset: number;
  bodyLiftY: number;
  active: boolean;
}

const FROG_SAC_REST_X = 0.94;
const FROG_SAC_REST_Y = 0.68;
const FROG_SAC_REST_Z = 0.94;
const FROG_SAC_RELEASE_TAIL_SEC = 0.24;
export const FROG_GROUND_CLEARANCE = 0.036;

/**
 * Amostra a altura real do terreno no centro e sob os 4 cantos da base do sapo
 * para garantir que patas, barriga e garganta fiquem apoiadas acima do solo mesmo em rampas/margens.
 */
export function resolveFrogSupportSurfaceY(
  x: number,
  z: number,
  scale: number,
  groundHeightAt: (px: number, pz: number) => number
): number {
  const s = Math.max(0.5, scale || 1);
  const footSpan = 0.26 * s;
  let maxY = groundHeightAt(x, z);
  const f1 = groundHeightAt(x + footSpan, z);
  const f2 = groundHeightAt(x - footSpan, z);
  const f3 = groundHeightAt(x, z + footSpan);
  const f4 = groundHeightAt(x, z - footSpan);
  if (f1 > maxY) maxY = f1;
  if (f2 > maxY) maxY = f2;
  if (f3 > maxY) maxY = f3;
  if (f4 > maxY) maxY = f4;
  return maxY + FROG_GROUND_CLEARANCE * s;
}

export function buildFrogVocalSyncTimeline(
  profile: Pick<AnimalSoundProfile, 'airInflations' | 'syllables'>
): FrogVocalSyncTimeline {
  const airInflations = (profile.airInflations ?? []).map((inf) => ({
    offsetSec: inf.offsetSec,
    durationSec: Math.max(0.03, inf.durationSec),
  }));
  const syllables = profile.syllables.map((s) => ({
    offsetSec: s.offsetSec,
    durationSec: Math.max(0.04, s.durationSec),
    pulseRateHz: Math.max(20, s.pulseRateHz || 30),
  }));
  let maxEnd = 0;
  for (const inf of airInflations) {
    maxEnd = Math.max(maxEnd, inf.offsetSec + inf.durationSec);
  }
  for (const syl of syllables) {
    maxEnd = Math.max(maxEnd, syl.offsetSec + syl.durationSec);
  }
  return {
    airInflations,
    syllables,
    totalDurationSec: maxEnd + FROG_SAC_RELEASE_TAIL_SEC,
  };
}

export function evaluateFrogVocalSacInto(
  timeline: FrogVocalSyncTimeline | null | undefined,
  elapsedSec: number,
  out: FrogVocalSacEvalResult
): FrogVocalSacEvalResult {
  if (!timeline || elapsedSec < 0 || elapsedSec >= timeline.totalDurationSec) {
    out.x = FROG_SAC_REST_X;
    out.y = FROG_SAC_REST_Y;
    out.z = FROG_SAC_REST_Z;
    out.headPitchOffset = 0;
    out.bodyLiftY = 0;
    out.active = false;
    return out;
  }

  let level = 0; // 0 = repouso, 1 = saco vocal completamente inflado
  let vib = 0;
  let headLift = 0;
  let bodyLift = 0;
  let handled = false;

  // Fase 1: Garganta inflando com ar (ou retomada elástica entre coachados)
  for (let i = 0; i < timeline.airInflations.length; i++) {
    const inf = timeline.airInflations[i];
    if (elapsedSec >= inf.offsetSec && elapsedSec <= inf.offsetSec + inf.durationSec) {
      const u = Math.max(0, Math.min(1, (elapsedSec - inf.offsetSec) / inf.durationSec));
      const easeOut = Math.sin(u * Math.PI * 0.5);
      const startFloor = i === 0 ? 0.04 : 0.44;
      level = startFloor + (1 - startFloor) * easeOut;
      headLift = -0.14 * level;
      bodyLift = 0.055 * level;
      handled = true;
      break;
    }
  }

  // Fase 2: Coachar ("cróac-cróac") com contração progressiva e vibração rápida da membrana
  if (!handled) {
    const sylCount = timeline.syllables.length;
    for (let i = 0; i < sylCount; i++) {
      const syl = timeline.syllables[i];
      const sylEnd = syl.offsetSec + syl.durationSec;
      if (elapsedSec >= syl.offsetSec && elapsedSec <= sylEnd) {
        const u = Math.max(0, Math.min(1, (elapsedSec - syl.offsetSec) / syl.durationSec));
        const isFirst = i === 0;
        const startLvl = isFirst ? 0.98 : 0.86;
        const endLvl = i === sylCount - 1 ? 0.36 : 0.48;
        level = startLvl + (endLvl - startLvl) * (u * u * (3 - 2 * u));
        // Vibração rápida sincronizada ao AM/FM da garganta (27-42 Hz)
        const envVib = Math.sin(u * Math.PI);
        vib = Math.sin(elapsedSec * syl.pulseRateHz * Math.PI * 2) * 0.13 * (0.45 + 0.55 * envVib);
        headLift = -0.12 * level;
        bodyLift = 0.048 * level;
        handled = true;
        break;
      }
      // Pequena pausa entre fim da inflação e início da 1ª sílaba ou entre sílabas
      if (elapsedSec < syl.offsetSec) {
        level = i === 0 ? 0.98 : 0.62;
        headLift = -0.13 * level;
        bodyLift = 0.05 * level;
        handled = true;
        break;
      }
    }
  }

  // Fase 3: Desinflando suavemente até o repouso após o último coachar
  if (!handled) {
    const lastSyl = timeline.syllables[timeline.syllables.length - 1];
    const releaseStart = lastSyl ? lastSyl.offsetSec + lastSyl.durationSec : 0;
    const relDur = Math.max(0.06, timeline.totalDurationSec - releaseStart);
    const ru = Math.max(0, Math.min(1, (elapsedSec - releaseStart) / relDur));
    const smooth = 1 - ru * ru * (3 - 2 * ru);
    level = 0.36 * smooth;
    headLift = -0.06 * smooth;
    bodyLift = 0.02 * smooth;
  }

  // Expansão principalmente para frente (Z) e para os lados (X), mantendo a altura vertical controlada acima do chão
  const totalFactor = Math.max(0, level + vib);
  out.x = FROG_SAC_REST_X + totalFactor * 0.96;
  out.y = FROG_SAC_REST_Y + totalFactor * 0.42;
  out.z = FROG_SAC_REST_Z + totalFactor * 1.15;
  out.headPitchOffset = headLift;
  out.bodyLiftY = bodyLift;
  out.active = true;
  return out;
}

export function evaluateFrogVocalSacScale(
  timeline: FrogVocalSyncTimeline | null | undefined,
  elapsedSec: number
): FrogVocalSacEvalResult {
  return evaluateFrogVocalSacInto(timeline, elapsedSec, {
    x: FROG_SAC_REST_X,
    y: FROG_SAC_REST_Y,
    z: FROG_SAC_REST_Z,
    headPitchOffset: 0,
    bodyLiftY: 0,
    active: false,
  });
}

export function triggerFrogVocalSacSync(
  rig: Pick<ForestCritterRig, 'kind' | 'vocalTimeline' | 'vocalAnimElapsed'>,
  profile: Pick<AnimalSoundProfile, 'airInflations' | 'syllables'>
): void {
  if (rig.kind !== 'frog') return;
  rig.vocalTimeline = buildFrogVocalSyncTimeline(profile);
  rig.vocalAnimElapsed = 0;
}

const _frogSacEvalScratch: FrogVocalSacEvalResult = {
  x: FROG_SAC_REST_X,
  y: FROG_SAC_REST_Y,
  z: FROG_SAC_REST_Z,
  headPitchOffset: 0,
  bodyLiftY: 0,
  active: false,
};

export interface ForestCritterRig {
  id: string;
  zoneId?: string;
  kind: FaunaSpecies;
  biome: FaunaBiome;
  rarity: FaunaRarity;
  variantLabel: string;
  ingredientId: IngredientId;
  dropLabel: string;
  amount: number;
  bonusSeed?: PlantIngredientId;
  bonusLanternOil?: number;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot?: THREE.Group;
  tailPivot?: THREE.Group;
  throatSacPivot?: THREE.Group;
  eyeLids?: THREE.Object3D[];
  legs: THREE.Object3D[];
  hindLegs: THREE.Object3D[];
  homeX: number;
  homeZ: number;
  shelterX?: number;
  shelterZ?: number;
  roamRadius: number;
  phase: number;
  cooldown: number;
  captured: boolean;
  seasonalActive?: boolean;
  scaredTimer: number;
  scareReason?: 'sneeze' | 'sprint' | 'approach';
  soundCooldown: number;
  vocalPitchJitter?: number;
  vocalTimeline?: FrogVocalSyncTimeline | null;
  vocalAnimElapsed?: number;
  fleeOffsetX: number;
  fleeOffsetZ: number;
  fleeDirX: number;
  fleeDirZ: number;
  anchorTree?: FaunaTreeAnchor;
  interactable: InteractableInfo;
  _lastGroundX?: number;
  _lastGroundZ?: number;
  _lastGroundY?: number;
}

function hash2d(x: number, y: number, seed = 401): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeNearestTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function generateForestFaunaPlacements(
  obstacles: ForestObstacleCircle[],
  rand: () => number
): FaunaPlacement[] {
  interface FaunaScheduleEntry {
    species: FaunaSpecies;
    zone?: FaunaHabitatZone;
    rarity: FaunaRarity;
    routeBias?: TownId;
    waterHint?: number;
    canopyIdx?: number;
  }

  const schedule: FaunaScheduleEntry[] = [];

  // 1. Every map habitat zone spawns 5 animals EXCLUSIVELY of its locked icon species (with subtle rarity/tint variety)
  const rarityPattern: FaunaRarity[] = ['comum', 'incomum', 'comum', 'incomum', 'raro'];
  FAUNA_HABITAT_ZONES.forEach((zone, zIdx) => {
    for (let slotIdx = 0; slotIdx < 5; slotIdx++) {
      const rarity = rarityPattern[(slotIdx + zIdx) % rarityPattern.length];
      schedule.push({ species: zone.species, zone, rarity });
    }
  });

  // 2. Outside the marked icon zones, all 8 species roam in lower density/quantity across the forests
  const ambientEntries: Array<{
    species: FaunaSpecies;
    rarity: FaunaRarity;
    routeBias?: TownId;
    waterHint?: number;
    canopyIdx?: number;
  }> = [
    { species: 'frog', rarity: 'comum', waterHint: 2 },
    { species: 'frog', rarity: 'incomum', waterHint: 4 },
    { species: 'fox', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'fox', rarity: 'incomum', routeBias: 'mirror_bridge' },
    { species: 'deer', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'deer', rarity: 'incomum', routeBias: 'willow_root' },
    { species: 'owl', rarity: 'comum', routeBias: 'mushroom_skylight', canopyIdx: 1 },
    { species: 'owl', rarity: 'incomum', routeBias: 'mirror_bridge', canopyIdx: 3 },
    { species: 'boar', rarity: 'comum', routeBias: 'willow_root' },
    { species: 'boar', rarity: 'incomum', routeBias: 'mirror_bridge' },
    { species: 'beetle', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'beetle', rarity: 'incomum', routeBias: 'willow_root' },
    { species: 'rabbit', rarity: 'comum', routeBias: 'mirror_bridge' },
    { species: 'rabbit', rarity: 'incomum', routeBias: 'willow_root' },
    { species: 'squirrel', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'squirrel', rarity: 'incomum', routeBias: 'mirror_bridge' },
  ];
  for (const amb of ambientEntries) {
    schedule.push(amb);
  }

  const placements: FaunaPlacement[] = [];

  const isInsideAnyIconZone = (x: number, z: number, extraMargin = 16): boolean => {
    for (const hz of FAUNA_HABITAT_ZONES) {
      if (Math.hypot(x - hz.wx, z - hz.wz) < hz.radius + extraMargin) return true;
    }
    return false;
  };

  const isSpotSafe = (
    x: number,
    z: number,
    species: FaunaSpecies,
    roamRadius: number,
    ignoreSpacing = false,
    targetZone?: FaunaHabitatZone
  ): boolean => {
    const isFrog = species === 'frog';
    const forZone = Boolean(targetZone);

    // Strictly enforce separation: forest/ambient critters cannot intrude into marked icon zones,
    // and marked zones cannot intrude into each other
    if (targetZone) {
      if (species !== targetZone.species) return false;
      for (const hz of FAUNA_HABITAT_ZONES) {
        if (hz.id !== targetZone.id && Math.hypot(x - hz.wx, z - hz.wz) < hz.radius + 14) {
          return false;
        }
      }
    } else if (isInsideAnyIconZone(x, z, 16)) {
      return false;
    }

    // Strictly keep outside cabin yard & garden beds
    if (Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z) < 17.5) return false;
    // Keep outside wooden pier deck
    if (Math.hypot(x - PIER_CENTER.x, z - PIER_CENTER.z) < 11.5) return false;

    // Keep outside town perimeters & bridge plank decks
    if (Math.hypot(x - TOWN_A.x, z - TOWN_A.z) < 22) return false;
    if (Math.hypot(x - TOWN_B.x, z - TOWN_B.z) < 22) return false;
    if (Math.hypot(x - TOWN_C.x, z - TOWN_C.z) < 22) return false;

    for (const b of NARROW_BRIDGES) {
      const dBridge = Math.hypot(x - b.x, z - b.z);
      if (isFrog) {
        const sinY = Math.sin(b.yaw);
        const cosY = Math.cos(b.yaw);
        const alongStream = Math.abs((x - b.x) * cosY - (z - b.z) * sinY);
        const acrossStream = Math.abs((x - b.x) * sinY + (z - b.z) * cosY);
        if (alongStream < b.width * 0.5 + 2.2 && acrossStream < b.length * 0.5 + 1.5) {
          return false;
        }
      } else if (dBridge < 12) {
        return false;
      }
    }

    // Never sit directly on cobblestone trails
    const roadDist = distanceToAnyRoad(x, z);
    if (roadDist < (isFrog ? 3.2 : 4.2)) return false;

    // Water & biome constraints
    const water = getWaterProximity(x, z);
    if (isFrog) {
      if (water.insideWater || water.edgeDist < 0.7 || water.edgeDist > 4.2) return false;
      const roamCheckOffsets: Array<[number, number]> = [
        [roamRadius, 0],
        [-roamRadius, 0],
        [0, roamRadius],
        [0, -roamRadius],
      ];
      for (const [ox, oz] of roamCheckOffsets) {
        if (getWaterProximity(x + ox, z + oz).insideWater) return false;
      }
    } else {
      if (water.insideWater || water.edgeDist < 2.2) return false;
      const gy = groundHeightAt(x, z);
      if (species === 'deer' || species === 'rabbit') {
        if (gy > 2.25) return false;
      } else if (gy > 2.75) {
        return false;
      }
    }

    // Clear tree trunks & obstacle circles including roam radius buffer
    const obsMargin = Math.max(1.85, roamRadius * 0.75 + 1.1);
    for (const ob of obstacles) {
      if (Math.hypot(x - ob.x, z - ob.z) < ob.radius + obsMargin) return false;
    }

    if (!ignoreSpacing) {
      const sameSpeciesMinSep = forZone
        ? isFrog
          ? 4.1
          : 5.4
        : species === 'frog' || species === 'rabbit' || species === 'squirrel' || species === 'beetle'
        ? 11
        : 15;
      const otherMinSep = forZone ? 4.2 : 7;
      for (const prev of placements) {
        const minSep = prev.species === species ? sameSpeciesMinSep : otherMinSep;
        if (Math.hypot(x - prev.x, z - prev.z) < minSep) return false;
      }
    }
    return true;
  };

  const sampleWaterBankNear = (wx: number, wz: number, attempt: number): { x: number; z: number } => {
    const candidates: Array<{ dist: number; kind: 'pond' | 'bridge' | 'puddle'; idx: number }> = [
      ...FOREST_LAKES.map((lake, idx) => ({
        dist: Math.hypot(wx - lake.x, wz - lake.z),
        kind: 'pond' as const,
        idx,
      })),
      ...NARROW_BRIDGES.map((b, idx) => ({
        dist: Math.hypot(wx - b.x, wz - b.z),
        kind: 'bridge' as const,
        idx,
      })),
      ...MIRROR_PUDDLES.map((p, idx) => ({
        dist: Math.hypot(wx - p.x, wz - p.z),
        kind: 'puddle' as const,
        idx,
      })),
    ].sort((a, b) => a.dist - b.dist);

    const nearCandidates = candidates.filter((c) => c.dist <= 65);
    const pool = nearCandidates.length > 0 && attempt < 260 ? nearCandidates : candidates;
    const pick = pool[attempt % Math.min(pool.length, 2)];
    if (pick.kind === 'pond') {
      const lake = FOREST_LAKES[pick.idx] ?? FOREST_LAKES[0];
      const angle = rand() * Math.PI * 2;
      const dist = lakeShoreRadiusAtAngle(lake, angle) + 1.15 + rand() * 2.4;
      return {
        x: lake.x + Math.cos(angle) * dist,
        z: lake.z + Math.sin(angle) * dist,
      };
    }
    if (pick.kind === 'bridge') {
      const b = NARROW_BRIDGES[pick.idx];
      const sinY = Math.sin(b.yaw);
      const cosY = Math.cos(b.yaw);
      const sideLen = rand() > 0.5 ? 1 : -1;
      const sideBank = rand() > 0.5 ? 1 : -1;
      const alongStream = sideLen * (6.4 + rand() * 10.5);
      const acrossStream = sideBank * (3.7 + rand() * 1.9);
      return {
        x: b.x + alongStream * cosY + acrossStream * sinY,
        z: b.z - alongStream * sinY + acrossStream * cosY,
      };
    }
    const puddle = MIRROR_PUDDLES[pick.idx];
    const ang = rand() * Math.PI * 2;
    const dist = puddle.radius + 1.25 + rand() * 1.8;
    return {
      x: puddle.x + Math.cos(ang) * dist,
      z: puddle.z + Math.sin(ang) * dist,
    };
  };

  const sampleFrogCandidate = (hint: number, attempt: number): { x: number; z: number } => {
    const slot = (hint + Math.floor(attempt / 32)) % 9;
    if (NARROW_BRIDGES.length > 0 && slot >= 2 && slot <= 6) {
      const b = NARROW_BRIDGES[(slot + Math.floor(attempt / 14)) % NARROW_BRIDGES.length];
      const sinY = Math.sin(b.yaw);
      const cosY = Math.cos(b.yaw);
      const sideLen = rand() > 0.5 ? 1 : -1;
      const sideBank = rand() > 0.5 ? 1 : -1;
      const alongStream = sideLen * (6.8 + rand() * 8.5);
      const acrossStream = sideBank * (3.9 + rand() * 1.6);
      return {
        x: b.x + alongStream * cosY + acrossStream * sinY,
        z: b.z - alongStream * sinY + acrossStream * cosY,
      };
    }
    if (MIRROR_PUDDLES.length > 0 && slot >= 7) {
      const puddle = MIRROR_PUDDLES[(hint + attempt) % MIRROR_PUDDLES.length];
      const ang = rand() * Math.PI * 2;
      const dist = puddle.radius + 1.4 + rand() * 1.6;
      return {
        x: puddle.x + Math.cos(ang) * dist,
        z: puddle.z + Math.sin(ang) * dist,
      };
    }
    const lakeCount = Math.max(1, FOREST_LAKES.length - 1);
    const lake =
      FOREST_LAKES.length > 1
        ? FOREST_LAKES[1 + ((hint + attempt + slot) % lakeCount)]
        : FOREST_LAKES[0];
    const ang = rand() * Math.PI * 2;
    const dist = lakeShoreRadiusAtAngle(lake, ang) + 1.2 + rand() * 2.1;
    return {
      x: lake.x + Math.cos(ang) * dist,
      z: lake.z + Math.sin(ang) * dist,
    };
  };

  const sampleTreeSideSpot = (
    targetX: number,
    targetZ: number,
    maxSearchRadius: number,
    outsideZonesOnly: boolean,
    minOffset = 1.92,
    spread = 0.75
  ): { x: number; z: number } | null => {
    const nearbyTrees = obstacles.filter((ob) => {
      if (outsideZonesOnly && isInsideAnyIconZone(ob.x, ob.z, 18)) return false;
      return Math.hypot(ob.x - targetX, ob.z - targetZ) <= maxSearchRadius;
    });
    if (nearbyTrees.length === 0) return null;
    const tree = nearbyTrees[Math.floor(rand() * nearbyTrees.length)];
    const ang = rand() * Math.PI * 2;
    const dist = tree.radius + minOffset + rand() * spread;
    return {
      x: tree.x + Math.cos(ang) * dist,
      z: tree.z + Math.sin(ang) * dist,
    };
  };

  const sampleZoneCandidate = (
    zone: FaunaHabitatZone,
    species: FaunaSpecies,
    attempt: number
  ): { x: number; z: number } => {
    if (species === 'frog') {
      return sampleWaterBankNear(zone.wx, zone.wz, attempt);
    }
    if ((species === 'owl' || species === 'squirrel') && attempt < 220) {
      const treeSpot = sampleTreeSideSpot(
        zone.wx,
        zone.wz,
        zone.radius + 6,
        false,
        species === 'owl' ? 1.92 : 3.05,
        species === 'owl' ? 0.72 : 1.65
      );
      if (treeSpot) return treeSpot;
    }
    const ang = rand() * Math.PI * 2;
    const maxR = attempt > 240 ? zone.radius + 12 : zone.radius;
    const r = 3.5 + Math.sqrt(rand()) * Math.max(4, maxR - 3.5);
    return {
      x: zone.wx + Math.cos(ang) * r,
      z: zone.wz + Math.sin(ang) * r,
    };
  };

  const sampleBiomeCandidate = (
    species: FaunaSpecies,
    routeBias: TownId | undefined,
    canopyIdx?: number
  ): { x: number; z: number } => {
    const routes: TownId[] = ['mushroom_skylight', 'mirror_bridge', 'willow_root'];
    const townId = routeBias ?? routes[Math.floor(rand() * routes.length)];

    if (species === 'owl') {
      if (canopyIdx !== undefined || rand() < 0.7) {
        const canopy =
          CANOPY_LANDING_ZONES[
            (canopyIdx ?? Math.floor(rand() * CANOPY_LANDING_ZONES.length)) %
              CANOPY_LANDING_ZONES.length
          ];
        const treeSpot = sampleTreeSideSpot(canopy.x, canopy.z, 34, true, 1.92, 0.72);
        if (treeSpot) return treeSpot;
        const ang = rand() * Math.PI * 2;
        const r = 15 + rand() * 16;
        return { x: canopy.x + Math.cos(ang) * r, z: canopy.z + Math.sin(ang) * r };
      }
      const pt = sampleRoutePoint(townId, 0.22 + rand() * 0.66);
      const treeSpot = sampleTreeSideSpot(pt.x, pt.z, 36, true, 1.92, 0.72);
      if (treeSpot) return treeSpot;
      const side = rand() > 0.5 ? 1 : -1;
      const perp = 11 + rand() * 18;
      return { x: pt.x + -pt.tz * side * perp, z: pt.z + pt.tx * side * perp };
    }

    if (species === 'fox' || species === 'squirrel') {
      const t = 0.08 + rand() * 0.82;
      const pt = sampleRoutePoint(townId, t);
      if (species === 'squirrel' && rand() < 0.75) {
        const treeSpot = sampleTreeSideSpot(pt.x, pt.z, 34, true, 3.05, 1.65);
        if (treeSpot) return treeSpot;
      }
      const side = rand() > 0.5 ? 1 : -1;
      const perp = 6.5 + rand() * 14.5;
      return {
        x: pt.x + -pt.tz * side * perp + (rand() - 0.5) * 6,
        z: pt.z + pt.tx * side * perp + (rand() - 0.5) * 6,
      };
    }

    if (species === 'deer' || species === 'rabbit') {
      const t = 0.14 + rand() * 0.76;
      const pt = sampleRoutePoint(townId, t);
      const side = rand() > 0.5 ? 1 : -1;
      const perp = species === 'rabbit' ? 6.0 + rand() * 13 : 12 + rand() * 22;
      return {
        x: pt.x + -pt.tz * side * perp + (rand() - 0.5) * 8,
        z: pt.z + pt.tx * side * perp + (rand() - 0.5) * 8,
      };
    }

    const t = 0.14 + rand() * 0.76;
    const pt = sampleRoutePoint(townId, t);
    const side = rand() > 0.5 ? 1 : -1;
    const perp = species === 'boar' ? 13 + rand() * 22 : 9 + rand() * 18;
    return {
      x: pt.x + -pt.tz * side * perp + (rand() - 0.5) * 8,
      z: pt.z + pt.tx * side * perp + (rand() - 0.5) * 8,
    };
  };

  const findNearestTreeAnchor = (
    x: number,
    z: number,
    species: FaunaSpecies,
    idx: number
  ): FaunaTreeAnchor | undefined => {
    if (species !== 'owl' && species !== 'squirrel') return undefined;
    let bestOb: ForestObstacleCircle | null = null;
    let bestDist = Infinity;
    for (const ob of obstacles) {
      const d = Math.hypot(x - ob.x, z - ob.z);
      if (d < bestDist && d <= 16) {
        bestDist = d;
        bestOb = ob;
      }
    }
    if (!bestOb) return undefined;
    return {
      x: bestOb.x,
      z: bestOb.z,
      trunkRadius: Math.max(0.3, bestOb.radius * 0.48),
      climbHeight: species === 'owl' ? 2.15 : 2.6 + (idx % 3) * 0.45,
    };
  };

  schedule.forEach((entry, idx) => {
    const { species, zone, rarity, routeBias, waterHint, canopyIdx } = entry;
    const roamRadius =
      species === 'owl'
        ? 0
        : species === 'frog'
        ? 1.15
        : species === 'beetle'
        ? 1.6
        : species === 'deer'
        ? 3.4
        : 2.5;

    let chosenX = 0;
    let chosenZ = 0;
    let found = false;

    for (let attempt = 0; attempt < 360; attempt++) {
      const cand = zone
        ? sampleZoneCandidate(zone, species, attempt)
        : species === 'frog'
        ? sampleFrogCandidate(waterHint ?? idx, attempt)
        : sampleBiomeCandidate(species, routeBias, canopyIdx);

      if (
        zone &&
        attempt < 300 &&
        Math.hypot(cand.x - zone.wx, cand.z - zone.wz) > zone.radius + 16
      ) {
        continue;
      }

      if (isSpotSafe(cand.x, cand.z, species, roamRadius, attempt > 240, zone)) {
        chosenX = cand.x;
        chosenZ = cand.z;
        found = true;
        break;
      }
    }

    if (!found && zone) {
      if (species === 'frog') {
        // Varre a margem orgânica do Lago da Cabana para posicionar todos os sapos em solo seco
        const cabinLake = FOREST_LAKES[0];
        for (let rOff = 1.2; rOff <= 3.5 && !found; rOff += 0.55) {
          for (let step = 0; step < 36; step++) {
            const ang = (step / 36) * Math.PI * 2 + idx * 0.41;
            const shoreR = lakeShoreRadiusAtAngle(cabinLake, ang) + rOff;
            const fx = cabinLake.x + Math.cos(ang) * shoreR;
            const fz = cabinLake.z + Math.sin(ang) * shoreR;
            if (isSpotSafe(fx, fz, species, roamRadius, true, zone)) {
              chosenX = fx;
              chosenZ = fz;
              found = true;
              break;
            }
          }
        }
      } else {
        // Zone-local concentric ring search so every zone always stays fully populated
        for (let r = 5; r <= zone.radius + 16 && !found; r += 3.5) {
          for (let step = 0; step < 16; step++) {
            const ang = (step / 16) * Math.PI * 2 + idx * 0.37;
            const fx = zone.wx + Math.cos(ang) * r;
            const fz = zone.wz + Math.sin(ang) * r;
            if (isSpotSafe(fx, fz, species, roamRadius, true, zone)) {
              chosenX = fx;
              chosenZ = fz;
              found = true;
              break;
            }
          }
        }
      }
    }

    if (!found) {
      for (let step = 0; step < 32; step++) {
        let fx = 0;
        let fz = 0;
        if (species === 'frog') {
          const cand = zone
            ? sampleWaterBankNear(zone.wx, zone.wz, step)
            : NARROW_BRIDGES.length > 0
            ? (() => {
                const b = NARROW_BRIDGES[(idx + step) % NARROW_BRIDGES.length];
                const sinY = Math.sin(b.yaw);
                const cosY = Math.cos(b.yaw);
                const sideSign = step % 2 === 0 ? 1 : -1;
                return {
                  x: b.x + (8.5 + (step % 4) * 1.6) * cosY + sideSign * 4.3 * sinY,
                  z: b.z - (8.5 + (step % 4) * 1.6) * sinY + sideSign * 4.3 * cosY,
                };
              })()
            : (() => {
                const lake = FOREST_LAKES[(idx + step) % FOREST_LAKES.length];
                const ang = ((idx + step) * 1.37) % (Math.PI * 2);
                const dist = lakeShoreRadiusAtAngle(lake, ang) + 1.25 + (step % 3) * 0.65;
                return {
                  x: lake.x + Math.cos(ang) * dist,
                  z: lake.z + Math.sin(ang) * dist,
                };
              })();
          fx = cand.x;
          fz = cand.z;
        } else {
          const pt = sampleRoutePoint(
            routeBias ?? 'mushroom_skylight',
            0.18 + ((idx * 3 + step) % 13) * 0.055
          );
          const side = (idx + step) % 2 === 0 ? 1 : -1;
          const offset = 12 + (step % 4) * 3.5;
          fx = pt.x + -pt.tz * side * offset;
          fz = pt.z + pt.tx * side * offset;
        }
        if (isSpotSafe(fx, fz, species, roamRadius, true, zone)) {
          chosenX = fx;
          chosenZ = fz;
          found = true;
          break;
        }
      }
      if (!found) return;
    }

    const variantSpec = SPECIES_VARIANTS[species][rarity];
    placements.push({
      id: zone ? `fauna-${zone.id}-${species}-${idx + 1}` : `fauna-amb-${species}-${idx + 1}`,
      zoneId: zone?.id,
      species,
      biome: FAUNA_BIOME_BY_SPECIES[species],
      rarity,
      variantLabel: variantSpec.variantLabel,
      scale: variantSpec.scale,
      x: chosenX,
      z: chosenZ,
      phase: rand() * Math.PI * 2,
      roamRadius,
      anchorTree: findNearestTreeAnchor(chosenX, chosenZ, species, idx),
    });
  });

  return placements;
}

export function buildForestFauna(
  root: THREE.Group,
  mats: Ps1MaterialSet,
  obstacles: ForestObstacleCircle[],
  groundHeightAt: (x: number, z: number) => number,
  interactables: InteractableInfo[],
  interactableTargets: THREE.Object3D[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  hitProxyMat: THREE.Material,
  tagInteractable: (obj: THREE.Object3D, id: string) => void,
  textures: THREE.Texture[],
  rand: () => number
): ForestCritterRig[] {
  // 32x32 / 64x64 procedural nearest-neighbor pixel textures for all 7 animal families
  const foxFurTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 501);
        ctx.fillStyle = n > 0.72 ? '#d9652b' : n > 0.3 ? '#b8491e' : '#8f3112';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const deerCoatTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const spot = hash2d(Math.floor(x / 4), Math.floor(y / 4), 509) > 0.87;
        const n = hash2d(x, y, 521);
        ctx.fillStyle = spot ? '#e6d3b3' : n > 0.65 ? '#9c6e46' : n > 0.25 ? '#7d5333' : '#5e3b22';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const owlPlumageTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const bar = y % 6 < 2;
        const n = hash2d(x, Math.floor(y / 2), 541);
        ctx.fillStyle = bar ? '#d9cab2' : n > 0.6 ? '#7a6352' : n > 0.25 ? '#594538' : '#3d2e26';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const boarHideTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const bristle = hash2d(x, Math.floor(y / 3), 557);
        ctx.fillStyle = bristle > 0.7 ? '#4a3a35' : bristle > 0.3 ? '#332624' : '#1f1617';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const beetleShellTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = x === 15 || x === 16;
        const n = hash2d(x, y, 569);
        ctx.fillStyle = seam ? '#121b2b' : n > 0.72 ? '#2b5e73' : n > 0.32 ? '#1e4259' : '#162c42';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  // [Melhoria Visual Sapos] Pele orgânica manchada com tons esmeralda, musgo e reflexos claros
  const frogSkinTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const spotNoise = hash2d(Math.floor(x / 3), Math.floor(y / 3), 577);
        const micro = hash2d(x, y, 587);
        const stripe = Math.abs(x - 16) <= 1 && y > 4 && y < 28;
        if (spotNoise > 0.82) {
          ctx.fillStyle = '#254527'; // Mancha escura de musgo
        } else if (stripe || spotNoise < 0.14) {
          ctx.fillStyle = '#8cc25d'; // Faixa dorsal e pintas claras
        } else if (micro > 0.62) {
          ctx.fillStyle = '#539149'; // Verde folha vibrante
        } else if (micro > 0.25) {
          ctx.fillStyle = '#40753b'; // Verde floresta médio
        } else {
          ctx.fillStyle = '#325e32'; // Sombra úmida
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const rabbitFurTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 593);
        ctx.fillStyle = n > 0.7 ? '#b8a997' : n > 0.3 ? '#968776' : '#736557';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const squirrelFurTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 601);
        ctx.fillStyle = n > 0.68 ? '#a85b32' : n > 0.3 ? '#874523' : '#633018';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  textures.push(
    foxFurTex,
    deerCoatTex,
    owlPlumageTex,
    boarHideTex,
    beetleShellTex,
    frogSkinTex,
    rabbitFurTex,
    squirrelFurTex
  );

  // Shared PS1 materials per (species, rarity) for clear color & rarity diversity
  const baseTextures: Record<FaunaSpecies, THREE.Texture> = {
    fox: foxFurTex,
    deer: deerCoatTex,
    owl: owlPlumageTex,
    boar: boarHideTex,
    beetle: beetleShellTex,
    frog: frogSkinTex,
    rabbit: rabbitFurTex,
    squirrel: squirrelFurTex,
  };
  const variantMaterials = new Map<string, THREE.Material>();
  for (const sp of Object.keys(SPECIES_VARIANTS) as FaunaSpecies[]) {
    for (const r of ['comum', 'incomum', 'raro'] as FaunaRarity[]) {
      const spec = SPECIES_VARIANTS[sp][r];
      variantMaterials.set(
        `${sp}:${r}`,
        mats.makeMat({
          color: spec.tintHex,
          map: baseTextures[sp],
          emissive: r === 'raro' ? spec.tintHex : 0x000000,
          emissiveIntensity: r === 'raro' ? 0.14 : 0,
        })
      );
    }
  }
  const getVariantMat = (sp: FaunaSpecies, r: FaunaRarity): THREE.Material =>
    variantMaterials.get(`${sp}:${r}`)!;

  const creamFurMat = mats.makeMat({ color: 0xe8dfd0 });
  const darkHoofMat = mats.makeMat({ color: 0x1d1921 });
  const antlerMat = mats.makeMat({ color: 0xcab99b });
  const tuskMat = mats.makeMat({ color: 0xf0e9d2 });
  const amberEyeMat = mats.makeMat({
    color: 0xffc857,
    emissive: 0xd98a16,
    emissiveIntensity: 0.7,
  });
  const glowAmberSacMat = mats.makeMat({
    color: 0xffb84d,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.4,
  });
  const glowResinMat = mats.makeMat({
    color: 0x8cf07a,
    emissive: 0x3b9e38,
    emissiveIntensity: 0.9,
  });

  const frogBellyMat = mats.makeMat({ color: 0xdbe6b8, emissive: 0x202b14, emissiveIntensity: 0.18 });
  const frogSpotMat = mats.makeMat({ color: 0x244225 });
  const frogEyeWhiteMat = mats.makeMat({ color: 0xf7f2dc, emissive: 0x3b3522, emissiveIntensity: 0.25 });
  const frogSparkMat = mats.makeMat({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.85 });
  const frogThroatMat = mats.makeMat({
    color: 0xeee7b2,
    emissive: 0x24210c,
    emissiveIntensity: 0.08,
  });

  // Pooled geometry cache so identical primitive dimensions reuse a single tracked BufferGeometry
  const geoPool = new Map<string, THREE.BufferGeometry>();
  const getPooledGeo = <T extends THREE.BufferGeometry>(key: string, create: () => T): T => {
    const existing = geoPool.get(key);
    if (existing) return existing as T;
    const created = trackGeo(create());
    geoPool.set(key, created);
    return created;
  };
  const getBoxGeo = (w: number, h: number, d: number) =>
    getPooledGeo(`b:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));
  const getCylGeo = (rt: number, rb: number, h: number, seg: number) =>
    getPooledGeo(`c:${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
  const getConeGeo = (r: number, h: number, seg: number) =>
    getPooledGeo(`n:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg));
  const getDodecGeo = (r: number, detail = 0) =>
    getPooledGeo(`d:${r}:${detail}`, () => new THREE.DodecahedronGeometry(r, detail));
  const getOctGeo = (r: number, detail = 0) =>
    getPooledGeo(`o:${r}:${detail}`, () => new THREE.OctahedronGeometry(r, detail));

  // Helper to build a top-pivoted articulated limb (shoulder/hip at y=0, extends downward)
  const makeLeg = (rTop: number, rBot: number, len: number, mat: THREE.Material, footMat?: THREE.Material) => {
    const pivot = new THREE.Group();
    const shaft = new THREE.Mesh(getCylGeo(rTop, rBot, len, 5), mat);
    shaft.position.y = -len * 0.5;
    pivot.add(shaft);
    if (footMat) {
      const foot = new THREE.Mesh(getCylGeo(rBot * 1.15, rBot * 1.35, len * 0.24, 5), footMat);
      foot.position.y = -len * 0.9;
      pivot.add(foot);
    }
    return pivot;
  };

  const placements = generateForestFaunaPlacements(obstacles, rand);
  const rigs: ForestCritterRig[] = [];
  const owlDirTmp = new THREE.Vector3();
  const OWL_Y_UP = new THREE.Vector3(0, 1, 0);

  for (const p of placements) {
    const gy =
      p.species === 'frog'
        ? resolveFrogSupportSurfaceY(p.x, p.z, p.scale, groundHeightAt)
        : groundHeightAt(p.x, p.z);
    const meta = FAUNA_SPECIES_META[p.species];
    const foxMat = getVariantMat('fox', p.rarity);
    const deerMat = getVariantMat('deer', p.rarity);
    const owlMat = getVariantMat('owl', p.rarity);
    const boarMat = getVariantMat('boar', p.rarity);
    const beetleMat = getVariantMat('beetle', p.rarity);
    const frogMat = getVariantMat('frog', p.rarity);
    const rabbitMat = getVariantMat('rabbit', p.rarity);
    const squirrelMat = getVariantMat('squirrel', p.rarity);

    const g = new THREE.Group();
    g.position.set(p.x, gy, p.z);
    g.scale.setScalar(p.scale);

    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    let headPivot: THREE.Group | undefined;
    let tailPivot: THREE.Group | undefined;
    let throatSacPivot: THREE.Group | undefined;
    const eyeLids: THREE.Object3D[] = [];
    const legs: THREE.Object3D[] = [];
    const hindLegs: THREE.Object3D[] = [];

    let owlPerchLocalY = 1.95;
    if (p.species === 'fox') {
      // Anatomical low-poly Fox: chest + slender waist, raised neck, angular head with snout & pointed ears, 4 socks legs, bushy tail
      const chest = new THREE.Mesh(getCylGeo(0.18, 0.14, 0.48, 7), foxMat);
      chest.rotation.x = Math.PI / 2;
      chest.position.set(0, 0.42, 0.08);
      const rump = new THREE.Mesh(getCylGeo(0.14, 0.16, 0.38, 7), foxMat);
      rump.rotation.x = Math.PI / 2;
      rump.position.set(0, 0.41, -0.22);
      const neck = new THREE.Mesh(getCylGeo(0.1, 0.14, 0.28, 6), foxMat);
      neck.position.set(0, 0.57, 0.3);
      neck.rotation.x = 0.42;
      const bib = new THREE.Mesh(getConeGeo(0.11, 0.24, 5), creamFurMat);
      bib.position.set(0, 0.46, 0.34);
      bib.rotation.x = Math.PI * 0.88;

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.69, 0.38);
      const cranium = new THREE.Mesh(getDodecGeo(0.14, 0), foxMat);
      const muzzle = new THREE.Mesh(getConeGeo(0.085, 0.24, 5), foxMat);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(0, -0.02, 0.19);
      const nose = new THREE.Mesh(getOctGeo(0.03, 0), darkHoofMat);
      nose.position.set(0, -0.02, 0.31);
      const earGeo = getConeGeo(0.055, 0.15, 4);
      const earL = new THREE.Mesh(earGeo, foxMat);
      earL.position.set(-0.085, 0.14, -0.02);
      earL.rotation.z = 0.18;
      const earR = new THREE.Mesh(earGeo, foxMat);
      earR.position.set(0.085, 0.14, -0.02);
      earR.rotation.z = -0.18;
      const eyeGeo = getOctGeo(0.022, 0);
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.075, 0.03, 0.1);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.075, 0.03, 0.1);
      headPivot.add(cranium, muzzle, nose, earL, earR, eyeL, eyeR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.42, -0.4);
      const tailMain = new THREE.Mesh(getConeGeo(0.11, 0.48, 6), foxMat);
      tailMain.rotation.x = -Math.PI * 0.62;
      tailMain.position.set(0, -0.06, -0.2);
      const tailTip = new THREE.Mesh(getConeGeo(0.065, 0.18, 5), creamFurMat);
      tailTip.rotation.x = Math.PI * 0.38;
      tailTip.position.set(0, -0.17, -0.42);
      tailPivot.add(tailMain, tailTip);

      const legFL = makeLeg(0.045, 0.032, 0.36, foxMat, darkHoofMat);
      legFL.position.set(-0.11, 0.36, 0.22);
      const legFR = makeLeg(0.045, 0.032, 0.36, foxMat, darkHoofMat);
      legFR.position.set(0.11, 0.36, 0.22);
      const legBL = makeLeg(0.055, 0.034, 0.36, foxMat, darkHoofMat);
      legBL.position.set(-0.11, 0.36, -0.28);
      const legBR = makeLeg(0.055, 0.034, 0.36, foxMat, darkHoofMat);
      legBR.position.set(0.11, 0.36, -0.28);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(chest, rump, neck, bib, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'deer') {
      // Anatomical low-poly Deer: deep chest, long raised neck, angular antlers, 4 long legs + hooves
      const torso = new THREE.Mesh(getCylGeo(0.28, 0.25, 1.05, 7), deerMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.set(0, 0.92, 0);
      const rumpPatch = new THREE.Mesh(getDodecGeo(0.16, 0), creamFurMat);
      rumpPatch.position.set(0, 0.92, -0.5);
      const neck = new THREE.Mesh(getCylGeo(0.12, 0.19, 0.62, 6), deerMat);
      neck.position.set(0, 1.24, 0.48);
      neck.rotation.x = 0.36;

      headPivot = new THREE.Group();
      headPivot.position.set(0, 1.54, 0.62);
      const skull = new THREE.Mesh(getDodecGeo(0.16, 0), deerMat);
      const snout = new THREE.Mesh(getConeGeo(0.09, 0.26, 5), deerMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.03, 0.22);
      const nose = new THREE.Mesh(getOctGeo(0.032, 0), darkHoofMat);
      nose.position.set(0, -0.02, 0.34);
      const earGeo = getConeGeo(0.055, 0.18, 4);
      const earL = new THREE.Mesh(earGeo, deerMat);
      earL.position.set(-0.14, 0.12, -0.04);
      earL.rotation.z = 0.65;
      const earR = new THREE.Mesh(earGeo, deerMat);
      earR.position.set(0.14, 0.12, -0.04);
      earR.rotation.z = -0.65;

      // Angular branching antlers
      const beamGeo = getCylGeo(0.02, 0.03, 0.44, 5);
      const tine1Geo = getConeGeo(0.02, 0.2, 4);
      const tine2Geo = getConeGeo(0.018, 0.18, 4);
      for (const side of [-1, 1]) {
        const beam = new THREE.Mesh(beamGeo, antlerMat);
        beam.position.set(side * 0.12, 0.3, -0.02);
        beam.rotation.z = -side * 0.38;
        beam.rotation.x = -0.22;
        const tine1 = new THREE.Mesh(tine1Geo, antlerMat);
        tine1.position.set(side * 0.2, 0.42, 0.08);
        tine1.rotation.x = 0.45;
        const tine2 = new THREE.Mesh(tine2Geo, antlerMat);
        tine2.position.set(side * 0.22, 0.48, -0.08);
        tine2.rotation.z = -side * 0.25;
        headPivot.add(beam, tine1, tine2);
      }
      headPivot.add(skull, snout, nose, earL, earR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.96, -0.54);
      const tail = new THREE.Mesh(getConeGeo(0.06, 0.18, 4), creamFurMat);
      tail.rotation.x = -2.2;
      tailPivot.add(tail);

      const legFL = makeLeg(0.055, 0.036, 0.78, deerMat, darkHoofMat);
      legFL.position.set(-0.15, 0.82, 0.36);
      const legFR = makeLeg(0.055, 0.036, 0.78, deerMat, darkHoofMat);
      legFR.position.set(0.15, 0.82, 0.36);
      const legBL = makeLeg(0.065, 0.038, 0.78, deerMat, darkHoofMat);
      legBL.position.set(-0.15, 0.82, -0.36);
      const legBR = makeLeg(0.065, 0.038, 0.78, deerMat, darkHoofMat);
      legBR.position.set(0.15, 0.82, -0.36);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(torso, rumpPatch, neck, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'owl') {
      // Anatomical low-poly Owl perched coherently on a real nearby tree branch (or tall deadwood bough)
      const treeAnchor = p.anchorTree;
      const distToTree = treeAnchor ? Math.hypot(treeAnchor.x - p.x, treeAnchor.z - p.z) : Infinity;
      if (treeAnchor && distToTree <= 5.5) {
        owlPerchLocalY = treeAnchor.climbHeight;
        const dx = treeAnchor.x - p.x;
        const dz = treeAnchor.z - p.z;
        const span = Math.max(0.6, Math.hypot(dx, dz));
        const branchLen = Number((span + 0.55).toFixed(2));
        const branchMesh = new THREE.Mesh(
          getCylGeo(0.09, 0.16, branchLen, 6),
          mats.barkMat
        );
        owlDirTmp.set(-dx, 0.08, -dz).normalize();
        branchMesh.quaternion.setFromUnitVectors(OWL_Y_UP, owlDirTmp);
        branchMesh.position.set(dx * 0.45, owlPerchLocalY - 0.1, dz * 0.45);

        const forkTwig = new THREE.Mesh(
          getCylGeo(0.04, 0.08, 0.72, 5),
          mats.barkMat
        );
        forkTwig.position.set(-dx * 0.14, owlPerchLocalY + 0.18, -dz * 0.14);
        forkTwig.rotation.z = 0.55;
        g.add(branchMesh, forkTwig);

        // Watch outward away from trunk
        bodyPivot.rotation.y = Math.atan2(-dx, -dz);
      } else {
        owlPerchLocalY = 1.85;
        const perchStump = new THREE.Mesh(
          getCylGeo(0.22, 0.38, owlPerchLocalY, 6),
          mats.barkMat
        );
        perchStump.position.y = owlPerchLocalY * 0.5;
        const perchBranch = new THREE.Mesh(
          getCylGeo(0.1, 0.14, 0.95, 5),
          mats.barkMat
        );
        perchBranch.rotation.z = Math.PI / 2 - 0.12;
        perchBranch.position.set(0.2, owlPerchLocalY - 0.06, 0);
        g.add(perchStump, perchBranch);
      }

      bodyPivot.position.set(0, owlPerchLocalY, 0);
      const torso = new THREE.Mesh(getCylGeo(0.18, 0.22, 0.42, 7), owlMat);
      torso.position.y = 0.24;
      const belly = new THREE.Mesh(getDodecGeo(0.17, 0), creamFurMat);
      belly.scale.set(0.9, 1.15, 0.65);
      belly.position.set(0, 0.22, 0.09);

      const wingGeo = getConeGeo(0.13, 0.42, 5);
      const wingL = new THREE.Mesh(wingGeo, owlMat);
      wingL.position.set(-0.19, 0.24, -0.02);
      wingL.rotation.z = -0.22;
      wingL.rotation.x = Math.PI;
      const wingR = new THREE.Mesh(wingGeo, owlMat);
      wingR.position.set(0.19, 0.24, -0.02);
      wingR.rotation.z = 0.22;
      wingR.rotation.x = Math.PI;

      const tailFeathers = new THREE.Mesh(getConeGeo(0.1, 0.24, 5), owlMat);
      tailFeathers.position.set(0, 0.04, -0.18);
      tailFeathers.rotation.x = 2.4;

      const talonGeo = getConeGeo(0.04, 0.12, 4);
      const talL = new THREE.Mesh(talonGeo, darkHoofMat);
      talL.position.set(-0.08, 0.02, 0.05);
      const talR = new THREE.Mesh(talonGeo, darkHoofMat);
      talR.position.set(0.08, 0.02, 0.05);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.48, 0.02);
      const headDome = new THREE.Mesh(getDodecGeo(0.18, 0), owlMat);
      const disc = new THREE.Mesh(getCylGeo(0.14, 0.14, 0.05, 7), creamFurMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 0, 0.14);
      const eyeGeo = getOctGeo(0.042, 0);
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.068, 0.02, 0.17);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.068, 0.02, 0.17);
      const beak = new THREE.Mesh(getConeGeo(0.032, 0.09, 4), darkHoofMat);
      beak.rotation.x = Math.PI * 0.72;
      beak.position.set(0, -0.03, 0.19);
      const tuftGeo = getConeGeo(0.045, 0.12, 4);
      const tuftL = new THREE.Mesh(tuftGeo, owlMat);
      tuftL.position.set(-0.12, 0.16, 0.04);
      tuftL.rotation.z = 0.45;
      const tuftR = new THREE.Mesh(tuftGeo, owlMat);
      tuftR.position.set(0.12, 0.16, 0.04);
      tuftR.rotation.z = -0.45;
      headPivot.add(headDome, disc, eyeL, eyeR, beak, tuftL, tuftR);

      bodyPivot.add(torso, belly, wingL, wingR, tailFeathers, talL, talR, headPivot);
    } else if (p.species === 'boar') {
      // Anatomical low-poly Wild Boar: heavy barrel body, dorsal bristle ridge, wide flat snout & curved ivory tusks
      const barrel = new THREE.Mesh(getCylGeo(0.28, 0.24, 0.72, 7), boarMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.44, 0);
      const crest = new THREE.Mesh(getConeGeo(0.1, 0.56, 4), boarMat);
      crest.rotation.x = Math.PI / 2;
      crest.position.set(0, 0.7, 0.02);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.48, 0.42);
      const skull = new THREE.Mesh(getDodecGeo(0.22, 0), boarMat);
      const snout = new THREE.Mesh(getCylGeo(0.1, 0.15, 0.24, 6), boarMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.22);
      const noseDisc = new THREE.Mesh(getCylGeo(0.095, 0.095, 0.04, 6), creamFurMat);
      noseDisc.rotation.x = Math.PI / 2;
      noseDisc.position.set(0, -0.05, 0.35);
      const tuskGeo = getConeGeo(0.024, 0.16, 4);
      const tuskL = new THREE.Mesh(tuskGeo, tuskMat);
      tuskL.position.set(-0.095, -0.04, 0.28);
      tuskL.rotation.z = 0.52;
      tuskL.rotation.x = 0.35;
      const tuskR = new THREE.Mesh(tuskGeo, tuskMat);
      tuskR.position.set(0.095, -0.04, 0.28);
      tuskR.rotation.z = -0.52;
      tuskR.rotation.x = 0.35;
      const earGeo = getConeGeo(0.06, 0.13, 4);
      const earL = new THREE.Mesh(earGeo, boarMat);
      earL.position.set(-0.14, 0.18, -0.02);
      earL.rotation.z = 0.35;
      const earR = new THREE.Mesh(earGeo, boarMat);
      earR.position.set(0.14, 0.18, -0.02);
      earR.rotation.z = -0.35;
      headPivot.add(skull, snout, noseDisc, tuskL, tuskR, earL, earR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.5, -0.38);
      const tail = new THREE.Mesh(getConeGeo(0.035, 0.2, 4), boarMat);
      tail.rotation.x = -2.1;
      tailPivot.add(tail);

      const legFL = makeLeg(0.065, 0.042, 0.32, boarMat, darkHoofMat);
      legFL.position.set(-0.16, 0.32, 0.22);
      const legFR = makeLeg(0.065, 0.042, 0.32, boarMat, darkHoofMat);
      legFR.position.set(0.16, 0.32, 0.22);
      const legBL = makeLeg(0.07, 0.042, 0.32, boarMat, darkHoofMat);
      legBL.position.set(-0.16, 0.32, -0.22);
      const legBR = makeLeg(0.07, 0.042, 0.32, boarMat, darkHoofMat);
      legBR.position.set(0.16, 0.32, -0.22);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(barrel, crest, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'beetle') {
      // Anatomical low-poly Rhinoceros Beetle: segmented thorax + domed iridescent elytra + curved frontal horn + 6 articulated legs
      const abdomen = new THREE.Mesh(getDodecGeo(0.28, 0), beetleMat);
      abdomen.scale.set(1.05, 0.72, 1.25);
      abdomen.position.set(0, 0.22, -0.06);
      const thorax = new THREE.Mesh(getCylGeo(0.18, 0.24, 0.22, 6), beetleMat);
      thorax.rotation.x = Math.PI / 2;
      thorax.position.set(0, 0.22, 0.25);
      const headShield = new THREE.Mesh(getDodecGeo(0.13, 0), darkHoofMat);
      headShield.position.set(0, 0.19, 0.38);
      const hornBase = new THREE.Mesh(getCylGeo(0.032, 0.055, 0.22, 5), mats.brassMat);
      hornBase.rotation.x = Math.PI * 0.32;
      hornBase.position.set(0, 0.28, 0.48);
      const hornTip = new THREE.Mesh(getConeGeo(0.032, 0.16, 5), mats.brassMat);
      hornTip.rotation.x = -0.15;
      hornTip.position.set(0, 0.4, 0.56);
      const lanternSac = new THREE.Mesh(getOctGeo(0.14, 0), glowAmberSacMat);
      lanternSac.position.set(0, 0.21, -0.36);

      // 6 articulated scuttling legs (3 per side)
      const femurGeo = getCylGeo(0.026, 0.022, 0.18, 4);
      const tibiaGeo = getCylGeo(0.02, 0.014, 0.2, 4);
      for (const lz of [0.22, 0.02, -0.18]) {
        for (const side of [-1, 1]) {
          const legGroup = new THREE.Group();
          legGroup.position.set(side * 0.22, 0.18, lz);
          const femur = new THREE.Mesh(femurGeo, darkHoofMat);
          femur.rotation.z = side * 1.15;
          femur.position.set(side * 0.08, 0.02, 0);
          const tibia = new THREE.Mesh(tibiaGeo, darkHoofMat);
          tibia.rotation.z = -side * 0.25;
          tibia.position.set(side * 0.17, -0.08, 0);
          legGroup.add(femur, tibia);
          legs.push(legGroup);
          bodyPivot.add(legGroup);
        }
      }

      bodyPivot.add(abdomen, thorax, headShield, hornBase, hornTip, lanternSac);
    } else if (p.species === 'frog') {
      // [Melhoria Visual Sapos] Sapo anatômico expressivo usando geometrias e materiais em pool compartilhado
      const torso = new THREE.Mesh(getDodecGeo(0.24, 1), frogMat);
      torso.scale.set(1.06, 0.72, 1.24);
      torso.rotation.x = -0.34;
      torso.position.set(0, 0.245, -0.02);

      const belly = new THREE.Mesh(getDodecGeo(0.2, 0), frogBellyMat);
      belly.scale.set(0.95, 0.56, 1.12);
      belly.rotation.x = -0.28;
      belly.position.set(0, 0.185, 0.01);

      const spotGeo = getDodecGeo(0.042, 0);
      for (const [sx, sy, sz] of [
        [-0.1, 0.375, -0.05],
        [0.11, 0.365, -0.08],
        [-0.07, 0.315, -0.19],
        [0.08, 0.305, -0.2],
      ]) {
        const spot = new THREE.Mesh(spotGeo, frogSpotMat);
        spot.scale.set(1.1, 0.45, 1.2);
        spot.position.set(sx, sy, sz);
        bodyPivot.add(spot);
      }

      // Cabeça articulada elevada para acomodar o papo acima do solo
      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.305, 0.18);

      const cranium = new THREE.Mesh(getDodecGeo(0.18, 1), frogMat);
      cranium.scale.set(1.16, 0.68, 1.05);
      cranium.position.set(0, 0.02, 0.02);

      const snout = new THREE.Mesh(getCylGeo(0.12, 0.175, 0.13, 6), frogMat);
      snout.rotation.x = Math.PI * 0.5;
      snout.scale.set(1.18, 1.0, 0.68);
      snout.position.set(0, 0.0, 0.14);

      const chin = new THREE.Mesh(getCylGeo(0.11, 0.15, 0.1, 6), frogBellyMat);
      chin.rotation.x = Math.PI * 0.5;
      chin.scale.set(1.1, 1.0, 0.45);
      chin.position.set(0, -0.045, 0.11);

      // Narinas discretas na ponta do focinho
      const nostrilGeo = getBoxGeo(0.018, 0.014, 0.018);
      const nostL = new THREE.Mesh(nostrilGeo, darkHoofMat);
      nostL.position.set(-0.045, 0.042, 0.195);
      const nostR = new THREE.Mesh(nostrilGeo, darkHoofMat);
      nostR.position.set(0.045, 0.042, 0.195);

      throatSacPivot = new THREE.Group();
      throatSacPivot.position.set(0, -0.048, 0.115);
      const throatSacMesh = new THREE.Mesh(getDodecGeo(0.105, 1), frogThroatMat);
      throatSacMesh.position.set(0, -0.008, 0.032);
      throatSacMesh.scale.set(1.06, 0.68, 1.06);
      throatSacPivot.add(throatSacMesh);

      // Olhos grandes salientes (arcada, esclera, íris âmbar, pupila horizontal, brilho e pálpebra)
      const eyeSocketGeo = getDodecGeo(0.072, 1);
      const eyeBallGeo = getDodecGeo(0.06, 1);
      const irisGeo = getCylGeo(0.044, 0.044, 0.022, 8);
      const pupilGeo = getBoxGeo(0.05, 0.018, 0.022);
      const glintGeo = getBoxGeo(0.016, 0.016, 0.012);
      const lidGeo = getBoxGeo(0.115, 0.052, 0.11);

      for (const side of [-1, 1]) {
        const eyeGroup = new THREE.Group();
        eyeGroup.position.set(side * 0.115, 0.105, 0.05);

        const ridge = new THREE.Mesh(eyeSocketGeo, frogMat);
        ridge.scale.set(1.0, 0.88, 1.0);
        ridge.position.set(0, 0.012, -0.008);

        const sclera = new THREE.Mesh(eyeBallGeo, frogEyeWhiteMat);
        sclera.position.set(side * 0.005, 0.004, 0.018);

        const iris = new THREE.Mesh(irisGeo, amberEyeMat);
        iris.rotation.x = Math.PI * 0.5;
        iris.rotation.z = side * -0.22;
        iris.position.set(side * 0.014, 0.005, 0.056);

        const pupil = new THREE.Mesh(pupilGeo, darkHoofMat);
        pupil.rotation.y = side * 0.22;
        pupil.position.set(side * 0.018, 0.005, 0.066);

        const glint = new THREE.Mesh(glintGeo, frogSparkMat);
        glint.position.set(side * 0.004, 0.024, 0.072);

        const lid = new THREE.Mesh(lidGeo, frogMat);
        lid.position.set(side * 0.005, 0.046, 0.018);
        lid.scale.y = 0.08;
        eyeLids.push(lid);

        eyeGroup.add(ridge, sclera, iris, pupil, glint, lid);
        headPivot.add(eyeGroup);
      }

      headPivot.add(cranium, snout, chin, nostL, nostR, throatSacPivot);

      // Patas dianteiras articuladas com dedinhos apoiados em y >= 0
      const frontToeGeo = getConeGeo(0.016, 0.055, 4);
      const frontArmGeo = getCylGeo(0.032, 0.022, 0.19, 5);
      for (const side of [-1, 1]) {
        const fPivot = new THREE.Group();
        fPivot.position.set(side * 0.165, 0.215, 0.15);
        const arm = new THREE.Mesh(frontArmGeo, frogMat);
        arm.position.set(0, -0.095, 0.01);
        arm.rotation.z = side * 0.16;
        fPivot.add(arm);
        for (const tAng of [-0.42, 0, 0.42]) {
          const toe = new THREE.Mesh(frontToeGeo, frogMat);
          toe.rotation.x = Math.PI * 0.5;
          toe.rotation.z = -tAng;
          toe.position.set(
            side * 0.016 + Math.sin(tAng) * 0.025,
            -0.195,
            0.035 + Math.cos(tAng) * 0.025
          );
          fPivot.add(toe);
        }
        legs.push(fPivot);
        bodyPivot.add(fPivot);
      }

      // Pernas traseiras musculosas dobradas em Z com sola palmada apoiada em y >= 0
      const hindToeGeo = getConeGeo(0.022, 0.11, 4);
      const thighGeo = getCylGeo(0.068, 0.046, 0.23, 6);
      const calfGeo = getCylGeo(0.04, 0.026, 0.24, 5);
      const webSoleGeo = getCylGeo(0.055, 0.065, 0.022, 5);
      for (const side of [-1, 1]) {
        const hindPivot = new THREE.Group();
        hindPivot.position.set(side * 0.195, 0.165, -0.13);

        const thigh = new THREE.Mesh(thighGeo, frogMat);
        thigh.rotation.x = -0.92;
        thigh.rotation.z = -side * 0.22;
        thigh.position.set(side * 0.03, 0.055, -0.075);

        const calf = new THREE.Mesh(calfGeo, frogMat);
        calf.rotation.x = 0.84;
        calf.rotation.z = side * 0.12;
        calf.position.set(side * 0.045, -0.05, -0.085);

        const webSole = new THREE.Mesh(webSoleGeo, frogMat);
        webSole.scale.set(1.1, 1, 1.35);
        webSole.position.set(side * 0.042, -0.145, 0.01);

        hindPivot.add(thigh, calf, webSole);
        for (const tAng of [-0.46, 0, 0.46]) {
          const toe = new THREE.Mesh(hindToeGeo, frogMat);
          toe.rotation.x = Math.PI * 0.5;
          toe.rotation.z = -tAng;
          toe.position.set(
            side * 0.042 + Math.sin(tAng) * 0.048,
            -0.142,
            0.055 + Math.cos(tAng) * 0.045
          );
          hindPivot.add(toe);
        }
        hindLegs.push(hindPivot);
        bodyPivot.add(hindPivot);
      }

      bodyPivot.add(torso, belly, headPivot);
    } else if (p.species === 'rabbit') {
      // Anatomical low-poly Rabbit: compact haunches, long tall angled ears, cotton tail, bent hind legs
      const haunch = new THREE.Mesh(getDodecGeo(0.2, 0), rabbitMat);
      haunch.scale.set(0.95, 0.9, 1.25);
      haunch.position.set(0, 0.22, -0.04);
      const chest = new THREE.Mesh(getCylGeo(0.12, 0.15, 0.22, 6), rabbitMat);
      chest.rotation.x = Math.PI * 0.38;
      chest.position.set(0, 0.28, 0.14);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.37, 0.22);
      const skull = new THREE.Mesh(getDodecGeo(0.11, 0), rabbitMat);
      const nose = new THREE.Mesh(getOctGeo(0.024, 0), creamFurMat);
      nose.position.set(0, -0.01, 0.12);
      const earGeo = getConeGeo(0.04, 0.26, 4);
      const earL = new THREE.Mesh(earGeo, rabbitMat);
      earL.position.set(-0.055, 0.19, -0.02);
      earL.rotation.x = -0.2;
      earL.rotation.z = 0.16;
      const earR = new THREE.Mesh(earGeo, rabbitMat);
      earR.position.set(0.055, 0.19, -0.02);
      earR.rotation.x = -0.2;
      earR.rotation.z = -0.16;
      const eyeGeo = getOctGeo(0.018, 0);
      const eyeL = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeL.position.set(-0.065, 0.02, 0.08);
      const eyeR = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeR.position.set(0.065, 0.02, 0.08);
      headPivot.add(skull, nose, earL, earR, eyeL, eyeR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.2, -0.28);
      const cottonTail = new THREE.Mesh(getDodecGeo(0.075, 0), creamFurMat);
      tailPivot.add(cottonTail);

      const fLegL = makeLeg(0.028, 0.02, 0.18, rabbitMat);
      fLegL.position.set(-0.08, 0.18, 0.15);
      const fLegR = makeLeg(0.028, 0.02, 0.18, rabbitMat);
      fLegR.position.set(0.08, 0.18, 0.15);
      legs.push(fLegL, fLegR);

      const hindThighGeo = getDodecGeo(0.08, 0);
      const hindFootGeo = getCylGeo(0.025, 0.032, 0.18, 4);
      for (const side of [-1, 1]) {
        const hind = new THREE.Group();
        hind.position.set(side * 0.12, 0.16, -0.1);
        const thigh = new THREE.Mesh(hindThighGeo, rabbitMat);
        thigh.scale.set(0.7, 0.9, 1.3);
        const foot = new THREE.Mesh(hindFootGeo, rabbitMat);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(0, -0.12, 0.06);
        hind.add(thigh, foot);
        hindLegs.push(hind);
        bodyPivot.add(hind);
      }

      bodyPivot.add(haunch, chest, headPivot, tailPivot, fLegL, fLegR);
    } else {
      // Anatomical low-poly Forest Squirrel: agile arched body, cream belly, nimble paws, curved S-tail
      const torso = new THREE.Mesh(getCylGeo(0.1, 0.13, 0.34, 6), squirrelMat);
      torso.rotation.x = Math.PI * 0.42;
      torso.position.set(0, 0.2, 0.02);
      const belly = new THREE.Mesh(getDodecGeo(0.095, 0), creamFurMat);
      belly.position.set(0, 0.18, 0.05);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.32, 0.18);
      const skull = new THREE.Mesh(getDodecGeo(0.095, 0), squirrelMat);
      const earGeo = getConeGeo(0.03, 0.085, 4);
      const earL = new THREE.Mesh(earGeo, squirrelMat);
      earL.position.set(-0.05, 0.09, -0.02);
      const earR = new THREE.Mesh(earGeo, squirrelMat);
      earR.position.set(0.05, 0.09, -0.02);
      const eyeGeo = getOctGeo(0.018, 0);
      const eyeL = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeL.position.set(-0.055, 0.02, 0.075);
      const eyeR = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeR.position.set(0.055, 0.02, 0.075);
      headPivot.add(skull, earL, earR, eyeL, eyeR);

      // Multi-segment S-curved bushy tail arcing up behind squirrel
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.16, -0.15);
      const t1 = new THREE.Mesh(getCylGeo(0.055, 0.04, 0.22, 5), squirrelMat);
      t1.rotation.x = -0.35;
      t1.position.set(0, 0.1, -0.06);
      const t2 = new THREE.Mesh(getCylGeo(0.08, 0.055, 0.24, 5), squirrelMat);
      t2.rotation.x = 0.25;
      t2.position.set(0, 0.28, -0.08);
      const t3 = new THREE.Mesh(getConeGeo(0.08, 0.18, 5), squirrelMat);
      t3.rotation.x = 0.78;
      t3.position.set(0, 0.42, 0.0);
      tailPivot.add(t1, t2, t3);

      const fL = makeLeg(0.024, 0.016, 0.14, squirrelMat);
      fL.position.set(-0.06, 0.14, 0.12);
      const fR = makeLeg(0.024, 0.016, 0.14, squirrelMat);
      fR.position.set(0.06, 0.14, 0.12);
      const bL = makeLeg(0.032, 0.02, 0.16, squirrelMat);
      bL.position.set(-0.08, 0.16, -0.1);
      const bR = makeLeg(0.032, 0.02, 0.16, squirrelMat);
      bR.position.set(0.08, 0.16, -0.1);
      legs.push(fL, fR, bL, bR);

      bodyPivot.add(torso, belly, headPivot, tailPivot, fL, fR, bL, bR);
    }

    // Raycast hit proxy tailored cleanly to species silhouette & perch height
    const proxyH = p.species === 'deer' ? 1.65 : p.species === 'owl' ? 1.35 : 1.05;
    const hitProxy = new THREE.Mesh(
      getCylGeo(0.68, 0.68, proxyH, 6),
      hitProxyMat
    );
    hitProxy.position.y = p.species === 'owl' ? owlPerchLocalY + 0.35 : proxyH * 0.5;
    g.add(hitProxy);

    tagInteractable(g, p.id);
    root.add(g);
    interactableTargets.push(g);

    const rareTag = p.rarity === 'raro' ? ' · Raro' : '';
    const displayLabel = p.variantLabel ? `${meta.label} (${p.variantLabel}${rareTag})` : meta.label;
    const dropAmount = meta.amount + (p.rarity === 'raro' ? 1 : 0);
    const bonusOil = meta.bonusLanternOil ? meta.bonusLanternOil + (p.rarity === 'raro' ? 6 : 0) : undefined;

    const info: InteractableInfo = {
      id: p.id,
      kind: 'critter',
      label: displayLabel,
      hint: meta.hint,
      x: p.x,
      y: gy + (p.species === 'owl' ? owlPerchLocalY + 0.28 : 0.55),
      z: p.z,
      radius: p.species === 'owl' || p.species === 'squirrel' ? 3.8 : 2.9,
      ingredientId: meta.ingredientId,
    };
    interactables.push(info);

    rigs.push({
      id: p.id,
      zoneId: p.zoneId,
      kind: p.species,
      biome: p.biome,
      rarity: p.rarity,
      variantLabel: p.variantLabel,
      ingredientId: meta.ingredientId,
      dropLabel: meta.dropLabel,
      amount: dropAmount,
      bonusSeed: meta.bonusSeed,
      bonusLanternOil: bonusOil,
      group: g,
      bodyPivot,
      headPivot,
      tailPivot,
      throatSacPivot,
      eyeLids,
      legs,
      hindLegs,
      homeX: p.x,
      homeZ: p.z,
      roamRadius: p.roamRadius,
      phase: p.phase,
      cooldown: 0,
      captured: false,
      scaredTimer: 0,
      soundCooldown: 1.4 + ((rigs.length * 1.63) % 6.2),
      vocalPitchJitter: Number((0.85 + rand() * 0.3).toFixed(3)),
      vocalTimeline: null,
      vocalAnimElapsed: 0,
      fleeOffsetX: 0,
      fleeOffsetZ: 0,
      fleeDirX: 0,
      fleeDirZ: 0,
      anchorTree: p.anchorTree,
      interactable: info,
    });
  }

  return rigs;
}

export interface FaunaRespawnTarget {
  id: string;
  zoneId?: string;
  homeX: number;
  homeZ: number;
  cooldown: number;
  captured: boolean;
  group?: { visible: boolean };
}

export function stepFaunaRespawns(
  critters: FaunaRespawnTarget[],
  playerX: number,
  playerZ: number,
  dt: number
): void {
  const hasPlayerPos = Number.isFinite(playerX) && Number.isFinite(playerZ);

  // 1. Cap cooldown when a whole habitat zone has been cleared, and respawn immediately once the player leaves
  if (hasPlayerPos) {
    for (const zone of FAUNA_HABITAT_ZONES) {
      const zoneCritters = critters.filter((c) => c.zoneId === zone.id);
      if (zoneCritters.length === 0) continue;

      const allCaptured = zoneCritters.every((c) => c.captured);
      if (allCaptured) {
        for (const c of zoneCritters) {
          c.cooldown = Math.min(c.cooldown, 14);
        }
      }

      const distToZone = Math.hypot(playerX - zone.wx, playerZ - zone.wz);
      if (distToZone > zone.radius + 42) {
        for (const c of zoneCritters) {
          if (c.captured) {
            c.captured = false;
            c.cooldown = 0;
            if (c.group) c.group.visible = true;
          }
        }
      }
    }
  }

  // 2. Tick respawn timers for remaining captured critters
  for (const c of critters) {
    if (!c.captured) {
      c.cooldown = Math.max(0, c.cooldown - dt);
      continue;
    }
    c.cooldown = Math.max(0, c.cooldown - dt);
    if (c.cooldown <= 0) {
      c.captured = false;
      c.cooldown = 0;
      if (c.group) c.group.visible = true;
    }
  }
}

export interface SquirrelClimbPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  bodyPitch: number;
  climbing: boolean;
  perched: boolean;
}

const SQUIRREL_CYCLE_SECONDS = 14.0;

function smooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function computeSquirrelClimbPose(
  homeX: number,
  homeZ: number,
  roamRadius: number,
  phase: number,
  anchorTree: FaunaTreeAnchor | undefined,
  groundHeightAtFn: (x: number, z: number) => number
): SquirrelClimbPose {
  const t = phase * 0.95;
  const gx = homeX + Math.cos(t) * roamRadius;
  const gz = homeZ + Math.sin(t * 1.25) * roamRadius * 0.75;
  const vx = -Math.sin(t) * roamRadius * 0.95;
  const vz = Math.cos(t * 1.25) * 1.25 * roamRadius * 0.75 * 0.95;
  const groundYaw = Math.atan2(vx, vz);

  if (!anchorTree) {
    return {
      x: gx,
      y: groundHeightAtFn(gx, gz),
      z: gz,
      yaw: groundYaw,
      bodyPitch: 0,
      climbing: false,
      perched: false,
    };
  }

  const dx = homeX - anchorTree.x;
  const dz = homeZ - anchorTree.z;
  const len = Math.max(0.001, Math.hypot(dx, dz));
  const dirX = dx / len;
  const dirZ = dz / len;
  const attachX = anchorTree.x + dirX * (anchorTree.trunkRadius + 0.14);
  const attachZ = anchorTree.z + dirZ * (anchorTree.trunkRadius + 0.14);
  const baseGy = groundHeightAtFn(attachX, attachZ);
  const inwardYaw = Math.atan2(anchorTree.x - attachX, anchorTree.z - attachZ);
  const outwardYaw = Math.atan2(attachX - anchorTree.x, attachZ - anchorTree.z);

  const u = ((phase / SQUIRREL_CYCLE_SECONDS) % 1 + 1) % 1;

  if (u < 0.34) {
    return {
      x: gx,
      y: groundHeightAtFn(gx, gz),
      z: gz,
      yaw: groundYaw,
      bodyPitch: 0,
      climbing: false,
      perched: false,
    };
  }

  if (u < 0.44) {
    const k = smooth01((u - 0.34) / 0.1);
    const x = gx + (attachX - gx) * k;
    const z = gz + (attachZ - gz) * k;
    return {
      x,
      y: groundHeightAtFn(x, z),
      z,
      yaw: Math.atan2(attachX - gx, attachZ - gz),
      bodyPitch: -0.18 * k,
      climbing: false,
      perched: false,
    };
  }

  if (u < 0.56) {
    const k = smooth01((u - 0.44) / 0.12);
    return {
      x: attachX,
      y: baseGy + k * anchorTree.climbHeight,
      z: attachZ,
      yaw: inwardYaw,
      bodyPitch: -1.25,
      climbing: true,
      perched: false,
    };
  }

  if (u < 0.76) {
    return {
      x: attachX,
      y: baseGy + anchorTree.climbHeight,
      z: attachZ,
      yaw: outwardYaw,
      bodyPitch: 0.06,
      climbing: false,
      perched: true,
    };
  }

  if (u < 0.88) {
    const k = smooth01((u - 0.76) / 0.12);
    return {
      x: attachX,
      y: baseGy + (1 - k) * anchorTree.climbHeight,
      z: attachZ,
      yaw: inwardYaw,
      bodyPitch: 1.15,
      climbing: true,
      perched: false,
    };
  }

  const k = smooth01((u - 0.88) / 0.12);
  const x = attachX + (gx - attachX) * k;
  const z = attachZ + (gz - attachZ) * k;
  return {
    x,
    y: groundHeightAtFn(x, z),
    z,
    yaw: Math.atan2(gx - attachX, gz - attachZ),
    bodyPitch: 0,
    climbing: false,
    perched: false,
  };
}

export interface FaunaSneezeTarget {
  captured: boolean;
  kind: FaunaSpecies;
  scaredTimer: number;
  scareReason?: 'sneeze' | 'sprint' | 'approach';
  fleeDirX: number;
  fleeDirZ: number;
  interactable: Pick<InteractableInfo, 'x' | 'z'>;
}

export function scareFaunaOnSneeze(
  critters: FaunaSneezeTarget[],
  originX: number,
  originZ: number,
  radius = 12
): number {
  let scaredCount = 0;
  for (const c of critters) {
    if (c.captured) continue;
    const dx = c.interactable.x - originX;
    const dz = c.interactable.z - originZ;
    const dist = Math.hypot(dx, dz);
    if (dist <= radius) {
      const invLen = dist > 0.001 ? 1 / dist : 0;
      c.fleeDirX = dist > 0.001 ? dx * invLen : 1;
      c.fleeDirZ = dist > 0.001 ? dz * invLen : 0;
      c.scaredTimer = c.kind === 'owl' ? 4.5 : 6.5;
      c.scareReason = 'sneeze';
      scaredCount += 1;
    }
  }
  return scaredCount;
}

export interface FaunaVocalTarget {
  id: string;
  kind: FaunaSpecies;
  captured: boolean;
  scaredTimer: number;
  scareReason?: 'sneeze' | 'sprint' | 'approach';
  soundCooldown: number;
  fleeDirX: number;
  fleeDirZ: number;
  interactable: { x: number; y: number; z: number };
}

export interface FaunaSoundTriggerEvent {
  id: string;
  species: FaunaSpecies;
  x: number;
  y: number;
  z: number;
  scared: boolean;
  waterNear: boolean;
}

export const SKITTISH_STEALTH_SPECIES: ReadonlySet<FaunaSpecies> = new Set([
  'owl',
  'squirrel',
  'deer',
  'fox',
  'rabbit',
]);

export const STEALTH_HINT_ANIMAL_SPECIES: ReadonlySet<FaunaSpecies> = new Set([
  'owl',
  'squirrel',
  'deer',
]);

export function getFaunaDetectionRadius(
  species: FaunaSpecies,
  isCrouching: boolean,
  isSprinting: boolean
): number {
  if (!SKITTISH_STEALTH_SPECIES.has(species)) {
    return isSprinting && !isCrouching ? 6.2 : 0;
  }
  if (isCrouching) {
    return 0.95;
  }
  if (isSprinting) {
    return 9.2;
  }
  if (species === 'owl' || species === 'deer' || species === 'squirrel') {
    return 6.0;
  }
  return 5.0;
}

export function stepFaunaStealthDetection(
  critters: FaunaVocalTarget[],
  params: {
    playerX: number;
    playerZ: number;
    isCrouching: boolean;
    isSprinting: boolean;
    isMounted: boolean;
    hintRadius?: number;
  }
): {
  startled: FaunaVocalTarget[];
  nearbyHintSpecies: FaunaSpecies | null;
} {
  if (params.isMounted) {
    return { startled: [], nearbyHintSpecies: null };
  }
  const hintRadius = params.hintRadius ?? 10.5;
  const startled: FaunaVocalTarget[] = [];
  let nearbyHintSpecies: FaunaSpecies | null = null;
  let closestHintDist = Infinity;

  for (const c of critters) {
    if (c.captured || (c as { seasonalActive?: boolean }).seasonalActive === false) continue;
    const dx = c.interactable.x - params.playerX;
    const dz = c.interactable.z - params.playerZ;
    const dist = Math.hypot(dx, dz);

    if (STEALTH_HINT_ANIMAL_SPECIES.has(c.kind) && dist <= hintRadius && dist < closestHintDist) {
      closestHintDist = dist;
      nearbyHintSpecies = c.kind;
    }

    if (c.scaredTimer > 0.8) continue;
    const detectRadius = getFaunaDetectionRadius(c.kind, params.isCrouching, params.isSprinting);
    if (detectRadius > 0 && dist <= detectRadius) {
      const invLen = dist > 0.001 ? 1 / dist : 0;
      c.fleeDirX = dist > 0.001 ? dx * invLen : 1;
      c.fleeDirZ = dist > 0.001 ? dz * invLen : 0;
      c.scaredTimer = c.kind === 'owl' ? 4.2 : 5.6;
      c.scareReason = params.isSprinting && !params.isCrouching ? 'sprint' : 'approach';
      if (c.soundCooldown <= 0.65) {
        c.soundCooldown = 2.4;
        startled.push(c);
      }
    }
  }

  return { startled, nearbyHintSpecies };
}

/**
 * [Sons dos Animais do Mundo] Assusta fauna próxima quando o jogador corre usando Shift,
 * retornando os animais recém-assustados para disparar vocalização imediata sem spam.
 */
export function scareFaunaOnSprint(
  critters: FaunaVocalTarget[],
  originX: number,
  originZ: number,
  radius = 6.2
): FaunaVocalTarget[] {
  const startled: FaunaVocalTarget[] = [];
  for (const c of critters) {
    if (c.captured || (c as { seasonalActive?: boolean }).seasonalActive === false || c.scaredTimer > 0.8) continue;
    const dx = c.interactable.x - originX;
    const dz = c.interactable.z - originZ;
    const dist = Math.hypot(dx, dz);
    if (dist <= radius) {
      const invLen = dist > 0.001 ? 1 / dist : 0;
      c.fleeDirX = dist > 0.001 ? dx * invLen : 1;
      c.fleeDirZ = dist > 0.001 ? dz * invLen : 0;
      c.scaredTimer = c.kind === 'owl' ? 3.4 : 4.8;
      c.scareReason = 'sprint';
      if (c.soundCooldown <= 0.65) {
        c.soundCooldown = 2.4;
        startled.push(c);
      }
    }
  }
  return startled;
}

/**
 * [Sons dos Animais do Mundo] Seleciona no máximo 1 vocalização natural por tick respeitando
 * proximidade 3D do jogador, proximidade da água (sapos) e ciclo dia/noite (sem spam sonoro).
 */
export function stepForestFaunaSounds(
  critters: FaunaVocalTarget[],
  params: {
    playerX: number;
    playerY: number;
    playerZ: number;
    fwdX: number;
    fwdZ: number;
    nightFactor: number;
    indoors: boolean;
    dt: number;
    rand?: () => number;
  }
): FaunaSoundTriggerEvent | null {
  const rand = params.rand ?? Math.random;
  let bestCandidate: {
    critter: FaunaVocalTarget;
    dist: number;
    waterNear: boolean;
    interval: number;
  } | null = null;

  for (const c of critters) {
    if (c.captured || (c as { seasonalActive?: boolean }).seasonalActive === false) continue;
    c.soundCooldown = Math.max(0, c.soundCooldown - params.dt);
    if (c.soundCooldown > 0) continue;

    const maxDist = computeWorldAnimalMaxDistance(c.kind);
    const dx = c.interactable.x - params.playerX;
    const dy = c.interactable.y - params.playerY;
    const dz = c.interactable.z - params.playerZ;
    if (dx * dx + dy * dy + dz * dz > maxDist * maxDist) continue;

    const spatial = computeAnimalSoundSpatialParams({
      animalX: c.interactable.x,
      animalY: c.interactable.y,
      animalZ: c.interactable.z,
      listenerX: params.playerX,
      listenerY: params.playerY,
      listenerZ: params.playerZ,
      listenerFwdX: params.fwdX,
      listenerFwdZ: params.fwdZ,
      maxDistance: maxDist,
      indoors: params.indoors,
    });
    if (!spatial.audible) continue;

    const water = getWaterProximity(c.interactable.x, c.interactable.z);
    const waterNear = water.insideWater || water.edgeDist <= 5.5;
    const interval = computeFaunaVocalizationIntervalSec({
      species: c.kind,
      waterEdgeDist: water.edgeDist,
      insideWater: water.insideWater,
      nightFactor: params.nightFactor,
      isScared: c.scaredTimer > 0,
    });
    if (!Number.isFinite(interval)) continue;

    if (!bestCandidate || spatial.distance < bestCandidate.dist) {
      bestCandidate = { critter: c, dist: spatial.distance, waterNear, interval };
    }
  }

  if (!bestCandidate) return null;

  const { critter, waterNear, interval } = bestCandidate;
  critter.soundCooldown =
    critter.kind === 'frog'
      ? interval * (0.62 + rand() * 0.76)
      : interval * (0.78 + rand() * 0.44);
  return {
    id: critter.id,
    species: critter.kind,
    x: critter.interactable.x,
    y: critter.interactable.y,
    z: critter.interactable.z,
    scared: critter.scaredTimer > 0,
    waterNear,
  };
}

const initializedCritterPoseSet = new WeakSet<ForestCritterRig>();

function sampleCritterGroundY(
  c: ForestCritterRig,
  x: number,
  z: number,
  groundHeightAt: (px: number, pz: number) => number,
  frogScale = 0
): number {
  if (
    c._lastGroundX !== undefined &&
    c._lastGroundZ !== undefined &&
    c._lastGroundY !== undefined &&
    Math.abs(x - c._lastGroundX) <= 0.04 &&
    Math.abs(z - c._lastGroundZ) <= 0.04
  ) {
    return c._lastGroundY;
  }
  const y =
    frogScale > 0
      ? resolveFrogSupportSurfaceY(x, z, frogScale, groundHeightAt)
      : groundHeightAt(x, z);
  c._lastGroundX = x;
  c._lastGroundZ = z;
  c._lastGroundY = y;
  return y;
}

export function updateForestFaunaAnimations(
  critters: ForestCritterRig[],
  elapsed: number,
  dt: number,
  isNightWindow: boolean,
  groundHeightAt: (x: number, z: number) => number,
  playerX = Infinity,
  playerZ = Infinity,
  maxVisibleDist = 75,
  seasonState?: SeasonBlendState,
  hourFloat = 13.5
) {
  void isNightWindow;
  stepFaunaRespawns(critters, playerX, playerZ, dt);
  const hasPlayerPos = Number.isFinite(playerX) && Number.isFinite(playerZ);
  const cullRadiusSq = maxVisibleDist * maxVisibleDist;

  for (let critterIdx = 0; critterIdx < critters.length; critterIdx++) {
    const c = critters[critterIdx];
    c.phase += dt;

    if (c.captured) {
      c.seasonalActive = false;
      c.group.visible = false;
      c.scaredTimer = 0;
      c.fleeOffsetX = 0;
      c.fleeOffsetZ = 0;
      continue;
    }

    const isScared = c.scaredTimer > 0;
    if (hasPlayerPos && !isScared && initializedCritterPoseSet.has(c)) {
      const dx = playerX - c.homeX;
      const dz = playerZ - c.homeZ;
      if (dx * dx + dz * dz > cullRadiusSq) {
        c.group.visible = false;
        continue;
      }
    }

    const seasonalBehavior = seasonState
      ? evaluateSeasonalFaunaBehavior(c.kind, seasonState, hourFloat, critterIdx * 1.13)
      : null;

    // Keep wildlife active across day and night; hide specimens awaiting respawn or sheltered for Winter
    const activeVisible = !seasonalBehavior || seasonalBehavior.visible;
    if (!activeVisible) {
      c.seasonalActive = false;
      c.group.visible = false;
      c.scaredTimer = 0;
      c.fleeOffsetX = 0;
      c.fleeOffsetZ = 0;
      continue;
    }
    c.seasonalActive = true;

    const seasonalRoam = c.roamRadius * (seasonalBehavior?.roamMult ?? 1);
    const seasonalSpeed = seasonalBehavior?.speedMult ?? 1;

    if (isScared) {
      c.scaredTimer = Math.max(0, c.scaredTimer - dt);
      if (c.scaredTimer <= 0) {
        c.scareReason = undefined;
      }
    } else if (Math.abs(c.fleeOffsetX) > 0.01 || Math.abs(c.fleeOffsetZ) > 0.01) {
      c.scareReason = undefined;
      const settle = Math.exp(-1.5 * dt);
      c.fleeOffsetX *= settle;
      c.fleeOffsetZ *= settle;
    } else {
      c.scareReason = undefined;
      c.fleeOffsetX = 0;
      c.fleeOffsetZ = 0;
    }

    c.group.visible = true;
    initializedCritterPoseSet.add(c);

    if (c.kind === 'owl') {
      // Perched owl stays on its tree branch / bough and swivels head vigilantly (or ruffles when startled)
      const gy = sampleCritterGroundY(c, c.homeX, c.homeZ, groundHeightAt);
      const startleHop = isScared ? Math.abs(Math.sin(elapsed * 15 + c.phase)) * 0.14 : 0;
      c.group.position.set(c.homeX, gy + startleHop, c.homeZ);
      if (c.headPivot) {
        c.headPivot.rotation.y = Math.sin(elapsed * (isScared ? 7.5 : 1.15) + c.phase) * (isScared ? 1.35 : 0.95);
        c.headPivot.rotation.z = Math.sin(elapsed * (isScared ? 12 : 2.4) + c.phase) * (isScared ? 0.2 : 0.08);
      }
      c.bodyPivot.rotation.x = Math.sin(elapsed * (isScared ? 14 : 1.8) + c.phase) * (isScared ? 0.14 : 0.04);
      c.bodyPivot.rotation.z = isScared ? Math.sin(elapsed * 22 + c.phase) * 0.12 : 0;
      continue;
    }

    if (c.kind === 'squirrel') {
      if (isScared && c.anchorTree) {
        const dx = c.homeX - c.anchorTree.x;
        const dz = c.homeZ - c.anchorTree.z;
        const len = Math.max(0.001, Math.hypot(dx, dz));
        const attachX = c.anchorTree.x + (dx / len) * (c.anchorTree.trunkRadius + 0.14);
        const attachZ = c.anchorTree.z + (dz / len) * (c.anchorTree.trunkRadius + 0.14);
        const baseGy = sampleCritterGroundY(c, attachX, attachZ, groundHeightAt);
        const fleeY = baseGy + c.anchorTree.climbHeight + 0.55;
        const outwardYaw = Math.atan2(attachX - c.anchorTree.x, attachZ - c.anchorTree.z);
        c.group.position.set(attachX, fleeY, attachZ);
        c.group.rotation.y = outwardYaw;
        c.bodyPivot.rotation.x = 0.08 + Math.sin(elapsed * 24) * 0.05;
        c.legs.forEach((leg) => {
          leg.rotation.x = 0;
        });
        if (c.tailPivot) {
          c.tailPivot.rotation.y = Math.sin(elapsed * 18) * 0.48;
          c.tailPivot.rotation.x = 0.2;
        }
        if (c.headPivot) {
          c.headPivot.rotation.y = Math.sin(elapsed * 9) * 0.55;
        }
        c.interactable.x = attachX;
        c.interactable.y = fleeY + 0.42;
        c.interactable.z = attachZ;
        continue;
      }

      const pose = computeSquirrelClimbPose(
        c.homeX,
        c.homeZ,
        seasonalRoam,
        c.phase * seasonalSpeed,
        c.anchorTree,
        groundHeightAt
      );
      if (isScared && !c.anchorTree) {
        const maxDist = 11.5;
        const curDist = Math.hypot(c.fleeOffsetX, c.fleeOffsetZ);
        if (curDist < maxDist) {
          c.fleeOffsetX += c.fleeDirX * 5.2 * dt;
          c.fleeOffsetZ += c.fleeDirZ * 5.2 * dt;
        }
      }
      const sx = pose.x + c.fleeOffsetX;
      const sz = pose.z + c.fleeOffsetZ;
      const sy = isScared ? sampleCritterGroundY(c, sx, sz, groundHeightAt) : pose.y;
      c.group.position.set(sx, sy, sz);
      c.group.rotation.y = isScared ? Math.atan2(c.fleeDirX, c.fleeDirZ) : pose.yaw;
      c.bodyPivot.rotation.x = isScared ? 0 : pose.bodyPitch;

      const gaitFreq = isScared ? 20 : pose.climbing ? 18 : pose.perched ? 0 : 11;
      const gaitAmp = isScared ? 0.6 : pose.climbing ? 0.55 : pose.perched ? 0 : 0.42;
      c.legs.forEach((leg, i) => {
        const sidePhase = i % 2 === 0 ? 0 : Math.PI;
        const pairPhase = i >= 2 ? Math.PI * 0.65 : 0;
        leg.rotation.x = gaitAmp > 0 ? Math.sin(c.phase * gaitFreq + sidePhase + pairPhase) * gaitAmp : 0;
      });
      if (c.tailPivot) {
        c.tailPivot.rotation.y = Math.sin(c.phase * (pose.perched || isScared ? 8.2 : 4.2)) * 0.28;
        c.tailPivot.rotation.x = Math.sin(c.phase * 2.5) * 0.1;
      }
      if (c.headPivot) {
        c.headPivot.rotation.x = Math.sin(c.phase * 2.2) * 0.1;
        c.headPivot.rotation.y = Math.sin(c.phase * (pose.perched ? 2.6 : 1.4)) * (pose.perched ? 0.42 : 0.16);
      }
      c.interactable.x = sx;
      c.interactable.y = sy + 0.42;
      c.interactable.z = sz;
      continue;
    }

    // [Melhoria Visual Sapos] Animação orgânica de sapo: respiração com papo inflando, agachamento pré-salto, arco parabólico e pouso macio
    if (c.kind === 'frog') {
      if (isScared) {
        const curDist = Math.hypot(c.fleeOffsetX, c.fleeOffsetZ);
        if (curDist < 12) {
          c.fleeOffsetX += c.fleeDirX * 3.8 * dt;
          c.fleeOffsetZ += c.fleeDirZ * 3.8 * dt;
        }
      }
      const hopRate = isScared ? 1.05 : 0.42;
      const u = ((c.phase * hopRate) % 1 + 1) % 1;

      let hopHeight = 0;
      let bodyPitch = 0;
      let scaleX = 1;
      let scaleY = 1;
      let scaleZ = 1;
      let hindExtend = 0;
      let frontReach = 0;

      if (u < 0.46) {
        // Repouso no chão: respiração suave + papo pulsante
        const breath = Math.sin(c.phase * 4.4);
        scaleY = 1 + breath * 0.035;
        scaleX = 1 - breath * 0.015;
        bodyPitch = breath * 0.025;
      } else if (u < 0.58) {
        // Antecipação: agacha antes do impulso
        const crouchT = (u - 0.46) / 0.12;
        const ease = Math.sin(crouchT * Math.PI * 0.5);
        scaleX = 1 + ease * 0.11;
        scaleY = 1 - ease * 0.16;
        scaleZ = 1 + ease * 0.08;
        bodyPitch = ease * 0.13;
        hindExtend = -ease * 0.18;
      } else if (u < 0.88) {
        // Salto parabólico no ar com extensão total das pernas
        const airT = (u - 0.58) / 0.3;
        const arc = 4 * airT * (1 - airT);
        hopHeight = arc * (isScared ? 0.52 : 0.38);
        bodyPitch = THREE.MathUtils.lerp(-0.42, 0.28, airT);
        scaleX = 1 - arc * 0.08;
        scaleY = 1 + arc * 0.12;
        scaleZ = 1 + arc * 0.08;
        hindExtend = arc * 0.92;
        frontReach = -arc * 0.55;
      } else {
        // Pouso suave com squash-and-stretch amortecido
        const landT = (u - 0.88) / 0.12;
        const squash = Math.sin(landT * Math.PI);
        scaleX = 1 + squash * 0.12;
        scaleY = 1 - squash * 0.14;
        scaleZ = 1 + squash * 0.09;
        bodyPitch = squash * 0.08;
        hindExtend = -squash * 0.12;
      }

      const orbitAngle = c.phase * 0.28 * seasonalSpeed;
      const cx = c.homeX + Math.sin(orbitAngle) * seasonalRoam + c.fleeOffsetX;
      const cz = c.homeZ + Math.cos(orbitAngle * 0.85) * seasonalRoam * 0.8 + c.fleeOffsetZ;
      const dx = Math.cos(orbitAngle) * seasonalRoam * 0.28 * seasonalSpeed;
      const dz = -Math.sin(orbitAngle * 0.85) * seasonalRoam * 0.8 * 0.85 * 0.28 * seasonalSpeed;

      let sacHeadLift = 0;
      let sacBodyLift = 0;
      if (c.vocalTimeline) {
        c.vocalAnimElapsed = (c.vocalAnimElapsed ?? 0) + dt;
        evaluateFrogVocalSacInto(c.vocalTimeline, c.vocalAnimElapsed, _frogSacEvalScratch);
        if (_frogSacEvalScratch.active) {
          if (c.throatSacPivot) {
            c.throatSacPivot.scale.set(
              _frogSacEvalScratch.x,
              _frogSacEvalScratch.y,
              _frogSacEvalScratch.z
            );
          }
          sacHeadLift = _frogSacEvalScratch.headPitchOffset;
          sacBodyLift = _frogSacEvalScratch.bodyLiftY;
        } else {
          c.vocalTimeline = null;
          c.vocalAnimElapsed = 0;
          if (c.throatSacPivot) {
            const idleBreath = 0.94 + Math.sin(c.phase * 3.6) * 0.04;
            c.throatSacPivot.scale.set(idleBreath, FROG_SAC_REST_Y, idleBreath);
          }
        }
      } else if (c.throatSacPivot) {
        const idleBreath = 0.94 + Math.sin(c.phase * 3.6) * 0.04;
        c.throatSacPivot.scale.set(idleBreath, FROG_SAC_REST_Y, idleBreath);
      }

      const frogScale = c.group.scale.y || 1;
      const supportY = sampleCritterGroundY(c, cx, cz, groundHeightAt, frogScale);
      const pitchComp =
        (Math.max(0, Math.sin(bodyPitch)) * 0.14 + Math.max(0, 1 - scaleY) * 0.05) * frogScale;
      const finalY = supportY + hopHeight + pitchComp + sacBodyLift * frogScale;

      c.group.position.set(cx, finalY, cz);
      c.group.rotation.y = isScared ? Math.atan2(c.fleeDirX, c.fleeDirZ) : Math.atan2(dx, dz);

      c.bodyPivot.rotation.x = bodyPitch;
      c.bodyPivot.scale.set(scaleX, scaleY, scaleZ);
      for (let i = 0; i < c.hindLegs.length; i++) {
        c.hindLegs[i].rotation.x = hindExtend;
      }
      for (let i = 0; i < c.legs.length; i++) {
        c.legs[i].rotation.x = frontReach * (i % 2 === 0 ? 1 : 0.88);
      }

      if (c.headPivot) {
        c.headPivot.rotation.y = u < 0.48 ? Math.sin(c.phase * 1.9) * 0.18 : 0;
        c.headPivot.rotation.x = (u >= 0.58 && u < 0.88 ? -0.1 : 0) + sacHeadLift;
      }
      if (c.eyeLids && c.eyeLids.length > 0) {
        const blinkWindow = ((c.phase * 0.37) % 1 + 1) % 1;
        const lidScaleY = blinkWindow > 0.94 ? 1.15 : 0.08;
        for (let i = 0; i < c.eyeLids.length; i++) {
          c.eyeLids[i].scale.y = lidScaleY;
        }
      }
      c.interactable.x = cx;
      c.interactable.y = finalY + 0.45 * frogScale;
      c.interactable.z = cz;
      continue;
    }

    if (c.kind === 'rabbit') {
      if (isScared) {
        const curDist = Math.hypot(c.fleeOffsetX, c.fleeOffsetZ);
        if (curDist < 12) {
          c.fleeOffsetX += c.fleeDirX * 5.6 * dt;
          c.fleeOffsetZ += c.fleeDirZ * 5.6 * dt;
        }
      }
      // Periodic hop wave with extended hind legs during airborne arc
      const hopRate = 1.9 * seasonalSpeed * (isScared ? 2.1 : 1);
      const cycle = (c.phase * hopRate) % (Math.PI * 2);
      const rawHop = Math.max(0, Math.sin(cycle));
      const hopHeight = rawHop * 0.42 * (isScared ? 1.35 : 1);
      const orbitAngle = c.phase * 0.65 * seasonalSpeed;
      const cx = c.homeX + Math.sin(orbitAngle) * seasonalRoam + c.fleeOffsetX;
      const cz = c.homeZ + Math.cos(orbitAngle * 0.85) * seasonalRoam * 0.8 + c.fleeOffsetZ;
      const dx = Math.cos(orbitAngle) * seasonalRoam * 0.65 * seasonalSpeed;
      const dz = -Math.sin(orbitAngle * 0.85) * seasonalRoam * 0.8 * 0.85 * 0.65 * seasonalSpeed;

      const gy = sampleCritterGroundY(c, cx, cz, groundHeightAt);
      c.group.position.set(cx, gy + hopHeight, cz);
      c.group.rotation.y = isScared ? Math.atan2(c.fleeDirX, c.fleeDirZ) : Math.atan2(dx, dz);

      c.bodyPivot.rotation.x = -rawHop * 0.25;
      c.hindLegs.forEach((hl) => {
        hl.rotation.x = rawHop * 0.72;
      });
      c.legs.forEach((fl, idx) => {
        fl.rotation.x = -rawHop * 0.45 * (idx % 2 === 0 ? 1 : 0.85);
      });
      if (c.headPivot) {
        c.headPivot.rotation.y = Math.sin(c.phase * 3.1) * 0.12;
      }
      c.interactable.x = cx;
      c.interactable.y = gy + 0.45 + hopHeight;
      c.interactable.z = cz;
      continue;
    }

    if (isScared) {
      const curDist = Math.hypot(c.fleeOffsetX, c.fleeOffsetZ);
      if (curDist < 12) {
        const fleeSpeed = c.kind === 'fox' || c.kind === 'deer' ? 5.8 : 4.2;
        c.fleeOffsetX += c.fleeDirX * fleeSpeed * dt;
        c.fleeOffsetZ += c.fleeDirZ * fleeSpeed * dt;
      }
    }

    // Quadruped / 6-legged gait roaming around clearing home coordinate
    const speedRate = (c.kind === 'fox' ? 0.58 : c.kind === 'beetle' ? 0.55 : 0.36) * seasonalSpeed;
    const t = c.phase * speedRate;
    const cx = c.homeX + Math.cos(t) * seasonalRoam + c.fleeOffsetX;
    const cz = c.homeZ + Math.sin(t * 1.25) * seasonalRoam * 0.75 + c.fleeOffsetZ;
    const vx = -Math.sin(t) * seasonalRoam * speedRate;
    const vz = Math.cos(t * 1.25) * 1.25 * seasonalRoam * 0.75 * speedRate;

    const gy = sampleCritterGroundY(c, cx, cz, groundHeightAt);
    c.group.position.set(cx, gy, cz);
    c.group.rotation.y = isScared ? Math.atan2(c.fleeDirX, c.fleeDirZ) : Math.atan2(vx, vz);

    const gaitFreq = (c.kind === 'beetle' ? 14 : 6.5) * (isScared ? 2.1 : 1);
    const gaitAmp = (c.kind === 'beetle' ? 0.32 : 0.42) * (isScared ? 1.35 : 1);
    c.legs.forEach((leg, i) => {
      const sidePhase = i % 2 === 0 ? 0 : Math.PI;
      const pairPhase = i >= 2 ? Math.PI * 0.65 : 0;
      leg.rotation.x = Math.sin(c.phase * gaitFreq + sidePhase + pairPhase) * gaitAmp;
    });

    if (c.tailPivot) {
      c.tailPivot.rotation.y = Math.sin(c.phase * (isScared ? 9.5 : 4.2)) * 0.25;
      c.tailPivot.rotation.x = Math.sin(c.phase * 2.5) * 0.08;
    }
    if (c.headPivot) {
      c.headPivot.rotation.x = Math.sin(c.phase * 1.9) * 0.09;
      c.headPivot.rotation.y = Math.sin(c.phase * 1.3) * 0.14;
    }

    c.interactable.x = cx;
    c.interactable.y = gy + (c.kind === 'deer' ? 1.05 : 0.5);
    c.interactable.z = cz;
  }
}
