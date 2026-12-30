import * as THREE from 'three';
import type { BestiaryEntryId, PolaroidMemoMeta, ScenicPolaroidPhoto } from './bestiary';
import {
  buildCanopyArchSide,
  buildCrossedFoliageGeoAt,
  buildTwistedTreeGeometries,
  mergeCompatibleGeometries,
} from './treeBuilder';
import { mergeStaticGroupMeshes } from './geometryMerge';
import { FLIGHT_HAZARD_ZONES } from './nightMonsters';
import {
  buildNightMonsters,
  buildRoadGiantVisual,
  type NightMonsterVisual,
  type RoadGiantVisual,
} from './monsterBuilder';
export type { NightMonsterVisual, RoadGiantVisual } from './monsterBuilder';
import {
  buildCozyCabinDecor,
  type CabinDecorRefs,
  type DeskPickupItemKind,
} from './cabinDecorBuilder';
export type { CabinDecorRefs, DeskPickupItemKind } from './cabinDecorBuilder';
import {
  buildGiantFrogMount,
  GIANT_FROG_GROUND_REST_HEIGHT,
  type GiantFrogMountRefs,
} from './coopPropsBuilder';
export type { GiantFrogMountRefs } from './coopPropsBuilder';
import {
  buildTownCrystalsDisplay,
  CABIN_CRYSTAL_SHRINE_LOCAL,
  type TownCrystalsDisplayRefs,
} from './townCrystals';
export type { TownCrystalsDisplayRefs } from './townCrystals';
import {
  buildCabinMirror,
  CABIN_MIRROR_GLASS_BOUNDS,
  CABIN_MIRROR_LOCAL,
  type CabinMirrorBuildResult,
} from './cabinMirror';
export type { CabinMirrorBuildResult } from './cabinMirror';
import {
  CABIN_CENTER,
  groundHeightAt,
  LAKE_AQUATIC_FLORA,
  PIER_CENTER,
  TOWN_A,
  TOWN_B,
  TOWN_C,
  WELL_POS,
  WORLD_RADIUS,
} from './physics';
import {
  generateForestStickSpawns,
  INITIAL_WOOD_SHED_STICKS,
  MAX_WOOD_SHED_STICKS,
  WOOD_SHED_POS,
} from './cabinFireCold';
import {
  DRAGONFLY_GROUND_REST_HEIGHT,
  type WellBucketState,
} from './dragonflyCare';
import {
  FOREST_LAKES,
  lakeDepthAtNormalizedRadius,
  lakeShoreRadiusAtAngle,
  sampleLakeStateAt,
} from './lakes';
import {
  generateDayGlowingButterflies,
  generateTerrestrialFloraLayout,
  type BerryBushNode,
  type FruitTreeNode,
  type TreeFruitType,
} from './floraSystem';
export type { BerryBushNode, FruitTreeNode, TreeFruitType } from './floraSystem';
import type { Ps1MaterialSet } from './ps1Materials';
import {
  ALL_POTION_IDS,
  getOrderBoardVisibleSlots,
  getOrderBoxScaleFactor,
} from './alchemy';
import type { GameLanguage } from './i18n';
import { createPotionModelKit } from './potionModels';
import { GARDEN_DRY_GROWTH_DAYS, GARDEN_WATERED_GROWTH_DAYS } from './garden';
import {
  bridgeDeckHeightAt,
  sampleRoutePoint,
  TOWN_ROUTES,
  TRUNK_PATH,
} from './routes';
import {
  buildThreeTowns,
  type TownPhotoLandmark,
  type TownResidentVisual,
} from './townBuilder';
export type { TownPhotoLandmark, TownResidentVisual } from './townBuilder';
import {
  buildForestFauna,
  FAUNA_HABITAT_ZONES,
  type ForestCritterRig,
  type ForestObstacleCircle,
} from './faunaBuilder';
import { generateFullMapForestLayout } from './forestLayout';
import {
  CAMPFIRE_COUNT,
  FOREST_CAMPFIRE_SPOTS,
  normalizeCampfireIndices,
} from './campfires';
import {
  CELESTIAL_GRID_SIZE,
  createCanvasPlotter,
  paintPixelMoonBody,
  paintPixelMoonHalo,
  paintPixelSunBody,
  paintPixelSunHalo,
  resolveLunarPhaseForDay,
  resolveSunToneForElevation,
  type SunToneId,
} from './celestialArt';
import type { SeasonBlendState } from './seasons';
import { THREE_KEYS_CLEARING } from './worldLoreLandmarks';
import type {
  AabbCollider,
  DeliveryOrder,
  FlowerIngredientId,
  GardenBedStatus,
  IngredientId,
  InteractableInfo,
  PlantIngredientId,
  PotionId,
  RecipeId,
  ShelfSlotItem,
  TownId,
} from './types';

export const CROSSROADS_SIGNPOST_LAYOUT = {
  // Lowered from 1.88m to 1.38m so the board sits naturally near player eye/chest level.
  boardCenterY: 1.38,
  boardWidth: 1.72,
  boardHeight: 0.96,
  boardDepth: 0.12,
  // Supporting post terminates strictly at the bottom edge of the backing board (0.90m),
  // preventing the central post from poking through either the front or back text plane.
  postWidth: 0.18,
  postHeight: 0.90,
  postDepth: 0.18,
  postCenterY: 0.45,
  // Front & back text planes sit +8mm proud of the backing board faces (0.068 > 0.060).
  textOffsetZ: 0.068,
  textWidth: 1.60,
  textHeight: 0.86,
  // Upper wooden cap trim rests strictly above the backing board (never overlaps text planes).
  capY: 1.895,
  capWidth: 1.80,
  capHeight: 0.07,
  capDepth: 0.15,
  proxyCenterY: 1.0,
  proxyHeight: 1.95,
} as const;

export const NIGHT_STAR_COUNT = 88;
export const NIGHT_STAR_PIXEL_SIZE = 1.0;
export const NIGHT_STAR_RADIUS = 135;

export interface NightStarfieldData {
  count: number;
  positions: Float32Array;
  colors: Float32Array;
  baseAlphas: Float32Array;
  phases: Float32Array;
  speeds: Float32Array;
}

const NIGHT_STAR_PALETTE = [
  0x7688b2, // cool slate blue
  0x8998bd, // dusty nocturnal periwinkle
  0x9ba8c4, // soft silver-blue
  0xb3b09a, // muted warm starlight
] as const;

export function generateNightStarfieldLayout(
  rand: () => number,
  count = NIGHT_STAR_COUNT
): NightStarfieldData {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const baseAlphas = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const dirsX = new Float32Array(count);
  const dirsY = new Float32Array(count);
  const dirsZ = new Float32Array(count);
  const minDot = Math.cos(0.115);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    let dx = 0;
    let dy = 1;
    let dz = 0;
    let phi = 0.25 * Math.PI;

    for (let attempt = 0; attempt < 24; attempt++) {
      const theta = rand() * Math.PI * 2;
      // Weight toward open mid/upper sky so horizon haze stays uncluttered
      phi = (0.09 + Math.pow(rand(), 0.78) * 0.38) * Math.PI;
      const cosPhi = Math.cos(phi);
      dx = Math.cos(theta) * cosPhi;
      dy = Math.sin(phi);
      dz = Math.sin(theta) * cosPhi;

      let tooClose = false;
      for (let j = 0; j < i; j++) {
        if (dx * dirsX[j] + dy * dirsY[j] + dz * dirsZ[j] > minDot) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) break;
    }

    dirsX[i] = dx;
    dirsY[i] = dy;
    dirsZ[i] = dz;

    positions[i * 3] = dx * NIGHT_STAR_RADIUS;
    positions[i * 3 + 1] = dy * NIGHT_STAR_RADIUS + 15;
    positions[i * 3 + 2] = dz * NIGHT_STAR_RADIUS;

    const paletteIdx = Math.min(
      NIGHT_STAR_PALETTE.length - 1,
      Math.floor(rand() * NIGHT_STAR_PALETTE.length)
    );
    tmpColor.setHex(NIGHT_STAR_PALETTE[paletteIdx]);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;

    const horizonFade = Math.min(1, Math.max(0.45, (phi - 0.08 * Math.PI) / (0.16 * Math.PI)));
    const isHero = rand() < 0.14;
    baseAlphas[i] = (isHero ? 0.46 + rand() * 0.14 : 0.26 + rand() * 0.20) * horizonFade;
    phases[i] = rand() * Math.PI * 2;
    speeds[i] = 0.55 + rand() * 0.8;
  }

  return { count, positions, colors, baseAlphas, phases, speeds };
}

export interface CrossroadsSignpost {
  id: string;
  x: number;
  z: number;
  rotY: number;
  lines: string[];
  backLines: string[];
  outboundHint: string;
  returnHint: string;
  inFogZone: boolean;
  revealProgress: number;
  interactable: InteractableInfo;
  refreshSign: (fogActive: boolean, tick: number, revealProgress?: number, lang?: GameLanguage) => void;
}

export interface PlantBedVisual {
  id: string;
  syncVisual: (status: GardenBedStatus) => void;
}

export interface WildPlantNode {
  id: string;
  ingredientId: PlantIngredientId | FlowerIngredientId;
  label: string;
  group: THREE.Group;
  harvested: boolean;
}

export interface WorldBatRig {
  id: string;
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  homeX: number;
  homeY: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  phase: number;
  orbitRadius: number;
  cooldown: number;
  scaredTimer: number;
  soundCooldown: number;
  captured: boolean;
  pitchJitter: number;
  interactable: InteractableInfo;
}

export interface DragonflyLegRig {
  side: -1 | 1;
  index: 0 | 1 | 2;
  hipPivot: THREE.Group;
  kneePivot: THREE.Group;
  baseHipX: number;
  baseHipY: number;
  baseHipZ: number;
}

export interface WorldRefs {
  root: THREE.Group;
  interactables: InteractableInfo[];
  interactableTargets: THREE.Object3D[];
  groundSurfaceTargets: THREE.Object3D[];
  cabinOccluderTargets: THREE.Object3D[];
  plantBeds: Map<string, PlantBedVisual>;
  wildPlants: Map<string, WildPlantNode>;
  wateringCanProp: THREE.Group;
  syncRaincoatRack: (hasRaincoatOnRack: boolean) => void;
  syncMushroomCoatRack: (hasMushroomCoatOnRack: boolean) => void;
  triggerCoatRackFeedback: (target: 'raincoat' | 'mushroom_coat', action: 'equip' | 'hang') => void;
  updateCoatRackVisuals: (dt: number) => void;
  syncPolaroidCameraDeskProp: (availableOnDesk: boolean) => void;
  syncStudyDeskKit: (availableOnDesk: boolean) => void;
  syncRecipeBookDeskProp: (availableOnDesk: boolean) => void;
  syncCoopRadioDeskProp: (visible: boolean, signalState?: 'strong' | 'weak' | 'no_signal') => void;
  triggerDeskItemPickup: (kind: DeskPickupItemKind) => void;
  updateDeskItemPickups: (dt: number, camera: THREE.Camera) => void;
  syncPhotoGalleryBoard: (
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
    scenicPhotos?: ReadonlyArray<ScenicPolaroidPhoto>,
    lang?: GameLanguage,
    photoMemos?: Readonly<Record<string, PolaroidMemoMeta>>
  ) => void;
  getPhotoGalleryCanvasPointFromWorld: (worldPoint: THREE.Vector3) => { x: number; y: number } | null;
  critters: ForestCritterRig[];
  bats: WorldBatRig[];
  resetWorldBats: () => void;
  deliveryVisuals: Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>;
  npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  townResidents: TownResidentVisual[];
  townPhotoLandmarks: TownPhotoLandmark[];
  townGroups: Map<TownId, THREE.Group>;
  cabinInteriorDetailGroup: THREE.Group;
  shortcutMarkersGroup: THREE.Group;
  dragonflyGroup: THREE.Group;
  dragonflyWings: THREE.Mesh[];
  dragonflyLegs: DragonflyLegRig[];
  dragonflyRestPos: THREE.Vector3;
  giantFrog: GiantFrogMountRefs;
  giantFrogRestPos: THREE.Vector3;
  setCoopWorldActive: (active: boolean) => void;
  dragonflyParcelGroup: THREE.Group;
  dragonflyRearRackGroup: THREE.Group;
  dragonflyRearParcelGroup: THREE.Group;
  dragonflyRearParcelGroups: THREE.Group[];
  dragonflyOilBarrelGroup: THREE.Group;
  syncWaterWell: (
    bucketState: WellBucketState,
    crankAnimKind?: 'none' | 'lowering' | 'raising',
    crankAnimProgress?: number
  ) => void;
  triggerDragonflyPetVisual: () => void;
  triggerDragonflyDrinkVisual: () => void;
  updateDragonflyEffects: (dt: number) => void;
  updateDragonflyParcelTexture: (
    townName: string,
    potionName: string,
    reinforced?: boolean,
    potionCount?: number,
    lang?: GameLanguage
  ) => void;
  updateDragonflyRearParcelTexture: (
    townName: string,
    potionName: string,
    reinforced?: boolean,
    potionCount?: number,
    lang?: GameLanguage,
    slotIndex?: number
  ) => void;
  syncDragonflyCargoVisual: (
    cargoLevel: number,
    rackParcels: ReadonlyArray<{
      townLabel: string;
      potionLabel: string;
      reinforced: boolean;
      potionCount: number;
    }>,
    lang?: GameLanguage
  ) => void;
  dragonflyReinAnchorL: THREE.Object3D;
  dragonflyReinAnchorR: THREE.Object3D;
  dragonflyReinsGroup: THREE.Group;
  dragonflyReinSegmentsL: THREE.Mesh[];
  dragonflyReinSegmentsR: THREE.Mesh[];
  monsters: NightMonsterVisual[];
  roadGiant: RoadGiantVisual;
  droppedParcelGroup: THREE.Group;
  droppedParcelInteractable: InteractableInfo;
  signposts: CrossroadsSignpost[];
  cauldronBrew: THREE.Mesh;
  syncCauldronVisual: (
    brewHex: number,
    emissiveHex: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    count: number,
    hearthLit?: boolean
  ) => void;
  spawnCauldronSplash: (colorHex: number, isReady: boolean) => void;
  updateCauldronParticles: (
    dt: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    glowHex?: number,
    hearthLit?: boolean,
    enableParticles?: boolean
  ) => void;
  syncWoodShed: (shedSticks: number) => void;
  syncForestSticks: (harvestedIds: ReadonlyArray<string> | ReadonlySet<string>) => void;
  syncPackingCrate: (
    potions: PotionId | ReadonlyArray<PotionId> | null,
    sealedVisual: boolean,
    requiredCount?: number
  ) => void;
  updateRecipePoster: (
    discoveredIngredients: ReadonlySet<IngredientId>,
    discoveredRecipes: ReadonlySet<RecipeId>,
    lang?: GameLanguage
  ) => void;
  oilLevelMesh: THREE.Mesh;
  syncPotionShelf: (shelfSlots: (ShelfSlotItem | null)[], highlightedSlot?: number | null) => void;
  getNearestFreeShelfSlotForHit: (
    hitPointWorld: THREE.Vector3,
    shelfSlots: (ShelfSlotItem | null)[],
    preferredTier?: number
  ) => number | null;
  syncOrderBoard: (
    deliveries: ReadonlyArray<DeliveryOrder>,
    activeContractOrderId: string | ReadonlyArray<string> | null,
    isNight: boolean,
    highlightedSlot?: number | null,
    lang?: GameLanguage
  ) => void;
  getOrderBoardSlipWorldPose: (
    slotIndex: number,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion
  ) => boolean;
  starsPoints: THREE.Points;
  starsUniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
  };
  sunGroup: THREE.Group;
  moonGroup: THREE.Group;
  sunHaloMesh: THREE.Mesh;
  moonHaloMesh: THREE.Mesh;
  syncCelestialSprites: (params: {
    sunElevationY: number;
    day: number;
    elapsed: number;
    rainIntensity: number;
  }) => void;
  cabinLight: THREE.PointLight;
  cabinLights: THREE.PointLight[];
  cabinDecor: CabinDecorRefs;
  townCrystals: TownCrystalsDisplayRefs;
  cabinMirror: CabinMirrorBuildResult;
  firefliesPoints: THREE.Points;
  firefliesUniforms: {
    uTime: { value: number };
    uNightFactor: { value: number };
    uPixelRatio: { value: number };
  };
  dayButterfliesMesh: THREE.Mesh;
  dayButterfliesGlowPoints: THREE.Points;
  dayButterfliesUniforms: {
    uTime: { value: number };
    uDayFactor: { value: number };
    uPixelRatio: { value: number };
  };
  syncSeasonalWorldVisuals: (
    seasonState: SeasonBlendState,
    elapsed: number,
    playerX: number,
    playerZ: number,
    particleDensity?: number,
    insideCabin?: boolean
  ) => void;
  sampleTerrainSurfaceY: (x: number, z: number) => number;
  ambientLights: THREE.PointLight[];
  treeColliders: AabbCollider[];
  chimneySmokeOrigin: THREE.Vector3;
  syncCampfireLocations: (indices: ReadonlyArray<number>) => Array<{ x: number; y: number; z: number }>;
  updateCampfiresAnimation: (
    dt: number,
    elapsed: number,
    nightFactor: number,
    playerX?: number,
    playerZ?: number,
    maxDist?: number,
    enableParticles?: boolean
  ) => void;
  berryBushes: BerryBushNode[];
  fruitTrees: FruitTreeNode[];
  fallenFruitSlots: ReadonlyArray<{
    id: string;
    active: boolean;
    x: number;
    y: number;
    z: number;
    fruitType: TreeFruitType;
  }>;
  syncBerryBushVisual: (index: number, readyRatio: number) => void;
  syncFruitTreeVisual: (index: number, regrowRatio: number) => void;
  spawnFallenFruits: (treeIndex: number, count: number) => void;
  collectFallenFruit: (
    slotId: string
  ) => { fruitType: TreeFruitType; x: number; y: number; z: number } | null;
  resetNatureInteractables: () => void;
  spawnNatureBurst: (x: number, y: number, z: number, colorHex: number) => void;
  updateFloraEffects: (
    dt: number,
    elapsed: number,
    playerX?: number,
    playerZ?: number,
    enableParticles?: boolean
  ) => void;
  syncTownSignsLanguage: (lang: GameLanguage) => void;
  updateLoreAtmosphere: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    nightFactor: number,
    enableParticles?: boolean
  ) => void;
  dispose: () => void;
}

function tagInteractable(obj: THREE.Object3D, id: string) {
  obj.traverse((child) => {
    child.userData.interactableId = id;
  });
}

export function buildWorld(mats: Ps1MaterialSet): WorldRefs {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const interactables: InteractableInfo[] = [];
  const interactableTargets: THREE.Object3D[] = [];
  const groundSurfaceTargets: THREE.Object3D[] = [];
  const plantBeds = new Map<string, PlantBedVisual>();
  const wildPlants = new Map<string, WildPlantNode>();
  const ambientLights: THREE.PointLight[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const hitProxyMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );

  // 1. Low-poly terrain mesh with vertex heightfield & bridge ravines
  const TERRAIN_SEGMENTS = 136;
  const TERRAIN_SPAN = WORLD_RADIUS * 2.15;
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(TERRAIN_SPAN, TERRAIN_SPAN, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(x, z));
  }
  terrainGeo.computeVertexNormals();
  const terrainIndexAttr = terrainGeo.getIndex();
  const terrainHalfSpan = TERRAIN_SPAN * 0.5;
  const terrainCellSize = TERRAIN_SPAN / TERRAIN_SEGMENTS;
  const evalTerrainTriY = (
    ia: number,
    ib: number,
    ic: number,
    px: number,
    pz: number
  ): number | null => {
    const ax = posAttr.getX(ia);
    const az = posAttr.getZ(ia);
    const bx = posAttr.getX(ib);
    const bz = posAttr.getZ(ib);
    const cx = posAttr.getX(ic);
    const cz = posAttr.getZ(ic);
    const denom = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(denom) < 1e-8) return null;
    const w1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / denom;
    const w2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / denom;
    const w3 = 1 - w1 - w2;
    if (w1 >= -1e-4 && w2 >= -1e-4 && w3 >= -1e-4) {
      return w1 * posAttr.getY(ia) + w2 * posAttr.getY(ib) + w3 * posAttr.getY(ic);
    }
    return null;
  };
  const sampleTerrainSurfaceY = (x: number, z: number): number => {
    let surfaceY = groundHeightAt(x, z);
    if (
      terrainIndexAttr &&
      Math.abs(x) <= terrainHalfSpan &&
      Math.abs(z) <= terrainHalfSpan
    ) {
      const ix = Math.max(0, Math.min(TERRAIN_SEGMENTS - 1, Math.floor((x + terrainHalfSpan) / terrainCellSize)));
      const iz = Math.max(0, Math.min(TERRAIN_SEGMENTS - 1, Math.floor((z + terrainHalfSpan) / terrainCellSize)));
      const base = (iz * TERRAIN_SEGMENTS + ix) * 6;
      const t1 = evalTerrainTriY(
        terrainIndexAttr.getX(base),
        terrainIndexAttr.getX(base + 1),
        terrainIndexAttr.getX(base + 2),
        x,
        z
      );
      if (t1 !== null) {
        surfaceY = t1;
      } else {
        const t2 = evalTerrainTriY(
          terrainIndexAttr.getX(base + 3),
          terrainIndexAttr.getX(base + 4),
          terrainIndexAttr.getX(base + 5),
          x,
          z
        );
        if (t2 !== null) surfaceY = t2;
      }
    }
    return Math.max(surfaceY, bridgeDeckHeightAt(x, z));
  };

  const terrainWellCutoutMat = mats.makeMat(
    { color: 0xffffff, map: mats.terrainMat.map },
    {
      affineScale: 0.75,
      cutoutHole: { x: WELL_POS.x, z: WELL_POS.z, radius: 0.63 },
      seasonRole: 'ground',
    }
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainWellCutoutMat);
  root.add(terrainMesh);
  groundSurfaceTargets.push(terrainMesh);

  // 2. Continuous winding cobblestone paths connecting Cabin, Crossroads, and all 3 Towns
  const roadsGroup = new THREE.Group();
  const roadGroundSet = new Set<THREE.Object3D>();
  const addRoadSegment = (x1: number, z1: number, x2: number, z2: number, width: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.ceil(len / 4.5));
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const mx = THREE.MathUtils.lerp(x1, x2, (t0 + t1) * 0.5);
      const mz = THREE.MathUtils.lerp(z1, z2, (t0 + t1) * 0.5);
      const segLen = len / steps + 0.4;
      const segGeo = trackGeo(new THREE.PlaneGeometry(width, segLen));
      segGeo.rotateX(-Math.PI / 2);
      const seg = new THREE.Mesh(segGeo, mats.roadMat);
      seg.position.set(mx, groundHeightAt(mx, mz) + 0.04, mz);
      seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      roadsGroup.add(seg);
      roadGroundSet.add(seg);
      groundSurfaceTargets.push(seg);
    }
  };

  for (let i = 0; i < TRUNK_PATH.length - 1; i++) {
    addRoadSegment(TRUNK_PATH[i].x, TRUNK_PATH[i].z, TRUNK_PATH[i + 1].x, TRUNK_PATH[i + 1].z, 3.1);
  }
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]) {
    const pts = TOWN_ROUTES[townId];
    for (let i = 0; i < pts.length - 1; i++) {
      addRoadSegment(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, 3.2);
    }
  }
  root.add(roadsGroup);
  mergeStaticGroupMeshes(roadsGroup, {
    trackGeo,
    groundSurfaceSet: roadGroundSet,
    groundSurfaceTargets,
  });

  // 3. Alchemist Cabin at (0, 0) with Porch & Open Doorway
  const cabinGroup = new THREE.Group();
  const cabinGroundSet = new Set<THREE.Object3D>();
  const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
  cabinGroup.position.set(CABIN_CENTER.x, baseY, CABIN_CENTER.z);

  const foundation = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.25, 7.8)), mats.stoneMat);
  foundation.position.set(0, 0.04, 0);
  cabinGroup.add(foundation);
  cabinGroundSet.add(foundation);
  groundSurfaceTargets.push(foundation);

  // Front Porch Deck extending out to z = +5.2
  const porchDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.4, 0.16, 1.8)), mats.cabinFloorMat);
  porchDeck.position.set(0, 0.1, 4.4);
  cabinGroup.add(porchDeck);
  cabinGroundSet.add(porchDeck);
  groundSurfaceTargets.push(porchDeck);

  for (const px of [-3.3, -1.45, 1.45, 3.3]) {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.9, 0.18)), mats.barkMat);
    post.position.set(px, 1.6, 5.15);
    cabinGroup.add(post);
  }
  const porchAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.18, 2.1)), mats.roofMat);
  porchAwning.position.set(0, 3.1, 4.35);
  porchAwning.rotation.x = 0.22;
  cabinGroup.add(porchAwning);

  // Malhas subdivididas no interior da cabana para gradiente suave da iluminação Gouraud por vértice
  const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.08, 7.2, 12, 1, 12)), mats.cabinFloorMat);
  floor.position.set(0, 0.16, 0);
  cabinGroup.add(floor);
  cabinGroundSet.add(floor);
  groundSurfaceTargets.push(floor);

  const wallHeight = 3.2;
  const wallY = 0.2 + wallHeight / 2;
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, wallHeight, 0.35, 10, 5, 1)), mats.cabinWallMat);
  backWall.position.set(0, wallY, -3.45);
  cabinGroup.add(backWall);

  const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, wallHeight, 7.2, 1, 5, 10)), mats.cabinWallMat);
  leftWall.position.set(-3.45, wallY, 0);
  cabinGroup.add(leftWall);

  const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, wallHeight, 7.2, 1, 5, 10)), mats.cabinWallMat);
  rightWall.position.set(3.45, wallY, 0);
  cabinGroup.add(rightWall);

  const frontLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.25, wallHeight, 0.35, 4, 5, 1)), mats.cabinWallMat);
  frontLeftWall.position.set(-2.45, wallY, 3.45);
  cabinGroup.add(frontLeftWall);

  const frontRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.25, wallHeight, 0.35, 4, 5, 1)), mats.cabinWallMat);
  frontRightWall.position.set(2.45, wallY, 3.45);
  cabinGroup.add(frontRightWall);

  const doorHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.75, 0.42, 4, 2, 1)), mats.cabinWallMat);
  doorHeader.position.set(0, 3.05, 3.45);
  cabinGroup.add(doorHeader);

  const roofPanelGeo = trackGeo(new THREE.BoxGeometry(4.8, 0.24, 8.2, 6, 1, 10));
  const roofLeft = new THREE.Mesh(roofPanelGeo, mats.roofMat);
  roofLeft.position.set(-1.9, 4.25, 0);
  roofLeft.rotation.z = 0.56;
  cabinGroup.add(roofLeft);

  const roofRight = new THREE.Mesh(roofPanelGeo, mats.roofMat);
  roofRight.position.set(1.9, 4.25, 0);
  roofRight.rotation.z = -0.56;
  cabinGroup.add(roofRight);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-3.6, 0);
  gableShape.lineTo(3.6, 0);
  gableShape.lineTo(0, 2.2);
  gableShape.closePath();
  const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.35, bevelEnabled: false }));
  const frontGable = new THREE.Mesh(gableGeo, mats.cabinWallMat);
  frontGable.position.set(0, 3.38, 3.27);
  cabinGroup.add(frontGable);
  const backGable = new THREE.Mesh(gableGeo, mats.cabinWallMat);
  backGable.position.set(0, 3.38, -3.62);
  cabinGroup.add(backGable);

  const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.8, 0.95)), mats.stoneMat);
  chimney.position.set(-2.3, 4.7, -2.1);
  cabinGroup.add(chimney);

  // Lampião da varanda com suporte metálico e tampa rústica
  const porchLanternGroup = new THREE.Group();
  porchLanternGroup.position.set(1.55, 2.55, 5.15);
  const porchLanternBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.34, 0.26)), mats.warmWindowMat);
  const porchLanternCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.24, 0.14, 4)), mats.barkMat);
  porchLanternCap.rotation.y = Math.PI / 4;
  porchLanternCap.position.y = 0.23;
  const porchLanternBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.05, 0.3)), mats.barkMat);
  porchLanternBase.position.y = -0.19;
  const porchLanternStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 5)), mats.barkMat);
  porchLanternStem.position.y = 0.38;
  porchLanternGroup.add(porchLanternBody, porchLanternCap, porchLanternBase, porchLanternStem);
  cabinGroup.add(porchLanternGroup);

  // Melhoria de Iluminação — Luz Central da Cabana (distribuição aconchegante com decaimento suave)
  // Central Hanging Cabin Light Fixture pivoted at ceiling mount (0, 5.02, 0), light core at (0, 2.84, 0)
  const centerLampGroup = new THREE.Group();
  centerLampGroup.position.set(0, 5.02, 0);
  const ceilingPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.36)), mats.barkMat);
  ceilingPlate.position.set(0, 0, 0);
  const suspensionRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.9, 5)), mats.barkMat);
  suspensionRod.position.set(0, -0.97, 0);
  const lampHood = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.38, 0.19, 6)), mats.brassMat);
  lampHood.position.set(0, -1.96, 0);
  const lampCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffdf9a,
      fog: false,
    })
  );
  const lampCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), lampCoreMat);
  lampCore.position.set(0, -2.18, 0);
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 4));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(strutGeo, mats.brassMat);
    strut.position.set(Math.cos(a) * 0.21, -2.18, Math.sin(a) * 0.21);
    centerLampGroup.add(strut);
  }
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.08, 0.12, 6)), mats.brassMat);
  lampBase.position.set(0, -2.36, 0);
  centerLampGroup.add(ceilingPlate, suspensionRod, lampHood, lampCore, lampBase);
  cabinGroup.add(centerLampGroup);

  // Alcance ajustado (6.8m) evita que o centro lave os cantos e preserva contraste quente ao redor
  const cabinLight = new THREE.PointLight(0xffb45c, 2.38, 6.8, 1.4);
  cabinLight.position.set(0, -2.18, 0);
  centerLampGroup.add(cabinLight);
  ambientLights.push(cabinLight);

  // Interior Prop A: Mural de Pedidos 3D Dinâmico (mounted on back wall between Cauldron and Oil Barrel)
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 96;
  boardCanvas.height = 68;
  const bCtx = boardCanvas.getContext('2d')!;
  bCtx.imageSmoothingEnabled = false;
  bCtx.fillStyle = '#523826';
  bCtx.fillRect(0, 0, 96, 68);
  // Plank grain lines
  bCtx.fillStyle = '#432d1e';
  for (let py = 12; py < 64; py += 14) {
    bCtx.fillRect(4, py, 88, 2);
  }
  bCtx.fillStyle = '#63452f';
  for (let py = 7; py < 64; py += 14) {
    bCtx.fillRect(6, py, 84, 1);
  }
  // Dark wood border frame
  bCtx.strokeStyle = '#2a1a10';
  bCtx.lineWidth = 4;
  bCtx.strokeRect(2, 2, 92, 64);
  bCtx.strokeStyle = '#6f4c32';
  bCtx.lineWidth = 1;
  bCtx.strokeRect(5, 5, 86, 58);

  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.minFilter = THREE.NearestFilter;
  boardTex.magFilter = THREE.NearestFilter;
  boardTex.generateMipmaps = false;
  boardTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(boardTex);

  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.8, -3.2);
  const boardMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.88, 1.28, 0.1)),
    mats.makeMat({ map: boardTex }, { affineScale: 0.35 })
  );
  boardMesh.userData.interactableId = 'order_board_frame';
  boardGroup.add(boardMesh);

  // Subtle brass mounting nails on board corners
  const nailGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 6));
  for (const [nx, ny] of [
    [-0.86, 0.56],
    [0.86, 0.56],
    [-0.86, -0.56],
    [0.86, -0.56],
  ] as const) {
    const nail = new THREE.Mesh(nailGeo, mats.brassMat);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(nx, ny, 0.056);
    nail.userData.interactableId = 'order_board_frame';
    boardGroup.add(nail);
  }

  interface OrderBoardSlipVisual {
    slotIndex: number;
    anchor: THREE.Group;
    slipMesh: THREE.Mesh;
    slipMat: THREE.MeshLambertMaterial;
    outlineMesh: THREE.Mesh;
    outlineMat: THREE.MeshLambertMaterial;
    pinMesh: THREE.Mesh;
    pinMat: THREE.MeshLambertMaterial;
    collider: THREE.Mesh;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
    lastDrawKey: string;
  }

  const slipLayout: ReadonlyArray<{ x: number; y: number; rotZ: number }> = [
    { x: -0.54, y: 0.01, rotZ: 0.028 },
    { x: 0.0, y: 0.035, rotZ: -0.018 },
    { x: 0.54, y: 0.005, rotZ: 0.022 },
  ];
  const slipGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.62, 0.016));
  const slipOutlineGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.66, 0.008));
  const slipPinGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.026, 6));
  const slipColliderGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.7, 0.22));
  const POTION_SWATCH_HEX: Record<PotionId, string> = {
    elixir_orvalho: '#48d8a8',
    tonico_nevoa: '#689cff',
    essencia_cinzas: '#f27c38',
    nectar_campestre: '#ffcf5c',
    infusao_silvestre: '#e072d8',
    filtro_lacustre: '#73e5ff',
    elixir_crepusculo: '#ff7066',
    soro_asa_noturna: '#a66eff',
    orvalho_lunar: '#75e8ff',
    elixir_asa_dourada: '#ffd257',
  };

  const drawOrderSlipTexture = (
    ctx: CanvasRenderingContext2D,
    order: DeliveryOrder,
    isActiveContract: boolean,
    isHighlighted: boolean,
    lang: GameLanguage = 'pt-BR'
  ) => {
    const W = 64;
    const H = 96;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    // Outer ink/highlight border
    ctx.fillStyle = isHighlighted ? '#ffe27a' : isActiveContract ? '#d99b2e' : '#3a2212';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = isActiveContract ? '#b87a1c' : '#9c7848';
    ctx.fillRect(2, 2, W - 4, H - 4);

    // Aged parchment body
    ctx.fillStyle = '#ead7ae';
    ctx.fillRect(4, 4, W - 8, H - 8);
    // Subtle torn top & bottom rolled curl strips
    ctx.fillStyle = '#cfa96e';
    ctx.fillRect(5, 5, W - 10, 4);
    ctx.fillRect(5, H - 9, W - 10, 4);
    ctx.fillStyle = '#f3e5c3';
    ctx.fillRect(7, 11, W - 14, H - 22);

    // Top pin shadow
    ctx.fillStyle = '#6c4f2b';
    ctx.fillRect(29, 10, 6, 4);

    // Order number badge
    ctx.fillStyle = '#2d1a0d';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`#${order.orderNumber}`, 10, 22);

    // Colored potion vial icon on top-right
    const potColor = POTION_SWATCH_HEX[order.potionId] ?? '#48d8a8';
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(42, 14, 10, 11);
    ctx.fillStyle = '#a89a86';
    ctx.fillRect(45, 13, 4, 2);
    ctx.fillStyle = potColor;
    ctx.fillRect(44, 17, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(45, 18, 2, 2);

    // Divider line
    ctx.fillStyle = '#6e4b28';
    ctx.fillRect(10, 29, W - 20, 2);

    // Handwritten ink script lines (town + recipient + potion + coins)
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(10, 36, 36, 3);
    ctx.fillRect(10, 42, 28, 2);
    ctx.fillRect(10, 49, 42, 3);
    ctx.fillRect(10, 55, 32, 2);
    ctx.fillRect(10, 63, 38, 3);
    ctx.fillRect(10, 69, 24, 2);

    // Wax seal or active contract ribbon stamp at bottom
    if (isActiveContract) {
      ctx.fillStyle = '#c47b14';
      ctx.fillRect(9, 75, W - 18, 11);
      ctx.fillStyle = '#fff5cf';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(lang === 'en' ? 'ACTIVE' : 'ATIVO', 18, 83);
    } else {
      ctx.fillStyle = '#9e2620';
      ctx.fillRect(42, 74, 10, 10);
      ctx.fillStyle = '#cf3f36';
      ctx.fillRect(44, 76, 6, 6);
    }
  };

  const orderBoardSlips: OrderBoardSlipVisual[] = slipLayout.map((cfg, slotIndex) => {
    const anchor = new THREE.Group();
    anchor.position.set(cfg.x, cfg.y, 0.072);
    anchor.rotation.z = cfg.rotZ;
    anchor.visible = false;
    boardGroup.add(anchor);

    const outlineMat = mats.makeMat({
      color: 0xffe27a,
      emissive: 0xffc83d,
      emissiveIntensity: 1.05,
    });
    const outlineMesh = new THREE.Mesh(slipOutlineGeo, outlineMat);
    outlineMesh.position.set(0, 0, -0.005);
    outlineMesh.visible = false;
    anchor.add(outlineMesh);

    const slipCanvas = document.createElement('canvas');
    slipCanvas.width = 64;
    slipCanvas.height = 96;
    const slipCtx = slipCanvas.getContext('2d')!;
    const slipTex = new THREE.CanvasTexture(slipCanvas);
    slipTex.minFilter = THREE.NearestFilter;
    slipTex.magFilter = THREE.NearestFilter;
    slipTex.generateMipmaps = false;
    slipTex.colorSpace = THREE.SRGBColorSpace;
    textures.push(slipTex);

    const slipMat = mats.makeMat(
      { map: slipTex, emissive: 0x000000, emissiveIntensity: 0 },
      { affineScale: 0.3 }
    );
    const slipMesh = new THREE.Mesh(slipGeo, slipMat);
    slipMesh.userData.interactableId = `order_board_slip_${slotIndex}`;
    slipMesh.userData.orderBoardSlotIndex = slotIndex;
    anchor.add(slipMesh);

    const pinMat = mats.makeMat({
      color: 0xb83c4c,
      emissive: 0x3b0f14,
      emissiveIntensity: 0.45,
    });
    const pinMesh = new THREE.Mesh(slipPinGeo, pinMat);
    pinMesh.rotation.x = Math.PI / 2;
    pinMesh.position.set(0, 0.255, 0.015);
    pinMesh.userData.interactableId = `order_board_slip_${slotIndex}`;
    pinMesh.userData.orderBoardSlotIndex = slotIndex;
    anchor.add(pinMesh);

    const collider = new THREE.Mesh(slipColliderGeo, hitProxyMat);
    collider.position.set(0, 0, 0.04);
    collider.userData.interactableId = `order_board_slip_${slotIndex}`;
    collider.userData.orderBoardSlotIndex = slotIndex;
    collider.visible = false;
    anchor.add(collider);

    return {
      slotIndex,
      anchor,
      slipMesh,
      slipMat,
      outlineMesh,
      outlineMat,
      pinMesh,
      pinMat,
      collider,
      canvas: slipCanvas,
      ctx: slipCtx,
      tex: slipTex,
      lastDrawKey: '',
    };
  });

  const syncOrderBoard = (
    deliveries: ReadonlyArray<DeliveryOrder>,
    activeContractOrderIds: string | ReadonlyArray<string> | null,
    isNight: boolean,
    highlightedSlot: number | null = null,
    lang: GameLanguage = 'pt-BR'
  ) => {
    const activeIds = Array.isArray(activeContractOrderIds)
      ? activeContractOrderIds
      : activeContractOrderIds
      ? [activeContractOrderIds]
      : [];
    const slots = getOrderBoardVisibleSlots(deliveries, isNight);
    for (let i = 0; i < orderBoardSlips.length; i++) {
      const slip = orderBoardSlips[i];
      const order = slots[i] ?? null;
      const visible = order !== null;
      slip.anchor.visible = visible;
      slip.collider.visible = visible;
      if (!visible || !order) {
        slip.outlineMesh.visible = false;
        continue;
      }

      const isActive = activeIds.includes(order.id);
      const isHovered = highlightedSlot === i;
      const cfg = slipLayout[i];
      slip.anchor.position.set(
        cfg.x,
        cfg.y + (isHovered ? 0.012 : 0),
        0.072 + (isHovered ? 0.025 : isActive ? 0.008 : 0)
      );
      slip.anchor.scale.setScalar(isHovered ? 1.07 : 1.0);

      slip.outlineMesh.visible = isHovered || isActive;
      slip.outlineMat.color.setHex(isHovered ? 0xffe27a : 0xd99b2e);
      slip.outlineMat.emissive.setHex(isHovered ? 0xffc83d : 0x8c5a10);
      slip.outlineMat.emissiveIntensity = isHovered ? 1.2 : 0.65;

      slip.slipMat.emissive.setHex(isHovered ? 0x5c4212 : isActive ? 0x2e1f06 : 0x000000);
      slip.slipMat.emissiveIntensity = isHovered ? 0.45 : isActive ? 0.22 : 0;

      slip.pinMat.color.setHex(isActive ? 0xe8b238 : 0xb83c4c);
      slip.pinMat.emissive.setHex(isActive ? 0x7a520a : 0x3b0f14);

      const drawKey = `${order.id}|${order.orderNumber}|${order.townId}|${order.potionId}|${order.requiredCount ?? 1}|${isActive}|${isHovered}|${lang}`;
      if (slip.lastDrawKey !== drawKey) {
        slip.lastDrawKey = drawKey;
        drawOrderSlipTexture(slip.ctx, order, isActive, isHovered, lang);
        slip.tex.needsUpdate = true;
      }
    }
  };

  const getOrderBoardSlipWorldPose = (
    slotIndex: number,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion
  ): boolean => {
    const slip = orderBoardSlips[slotIndex];
    if (!slip) return false;
    boardGroup.updateWorldMatrix(true, true);
    slip.slipMesh.getWorldPosition(outPos);
    slip.slipMesh.getWorldQuaternion(outQuat);
    return true;
  };

  cabinGroup.add(boardGroup);
  interactableTargets.push(boardGroup);

  // Shared potion & empty flask kit for cabin stations
  const potionKit = createPotionModelKit(mats.uniforms);

  // Melhoria 4: O antigo mural físico na parede acima do caldeirão foi removido em favor
  // do Livro de Receitas legível na interface ([Q]), mantendo apenas o callback no-op para compatibilidade.
  const updateRecipePoster = (
    _discoveredIngredients: ReadonlySet<IngredientId>,
    _discoveredRecipes: ReadonlySet<RecipeId>,
    _lang: GameLanguage = 'pt-BR'
  ) => {};

  // Interior Prop B2: Caldeirão 3D (Alchemy Cauldron Workbench + Splash/Steam Particles)
  const cauldronGroup = new THREE.Group();
  const benchTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.85, 1.04)), mats.cabinWallMat);
  benchTable.position.set(-2.26, 0.62, -2.35);
  cauldronGroup.add(benchTable);

  const cauldronBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.3, 0.52, 8)), mats.stoneMat);
  cauldronBase.position.set(-2.62, 1.3, -2.35);
  cauldronGroup.add(cauldronBase);

  const brewMat = mats.makeMat({
    color: 0x3b2c22,
    emissive: 0x16110e,
    emissiveIntensity: 0.25,
  });
  const cauldronBrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 8)), brewMat);
  cauldronBrew.position.set(-2.62, 1.46, -2.35);
  cauldronBrew.scale.set(0.92, 0.65, 0.92);
  cauldronGroup.add(cauldronBrew);

  const cauldronProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.38, 0.92)), hitProxyMat);
  cauldronProxy.position.set(-2.62, 0.88, -2.35);
  cauldronGroup.add(cauldronProxy);

  // Cauldron particle system (splash + bubbles + magical sparks)
  const CAULDRON_PARTICLES = 28;
  const cParticlePos = new Float32Array(CAULDRON_PARTICLES * 3);
  const cParticleCol = new Float32Array(CAULDRON_PARTICLES * 3);
  const cParticleVel = Array.from({ length: CAULDRON_PARTICLES }, () => new THREE.Vector3());
  const cParticleLife = new Float32Array(CAULDRON_PARTICLES);
  const cParticleMaxLife = new Float32Array(CAULDRON_PARTICLES).fill(1);
  for (let i = 0; i < CAULDRON_PARTICLES; i++) {
    cParticlePos[i * 3 + 1] = -999;
  }
  const cParticleGeo = trackGeo(new THREE.BufferGeometry());
  cParticleGeo.setAttribute('position', new THREE.BufferAttribute(cParticlePos, 3));
  cParticleGeo.setAttribute('color', new THREE.BufferAttribute(cParticleCol, 3));

  const cSparkCanvas = document.createElement('canvas');
  cSparkCanvas.width = 8;
  cSparkCanvas.height = 8;
  const csCtx = cSparkCanvas.getContext('2d')!;
  csCtx.fillStyle = '#ffffff';
  csCtx.fillRect(2, 1, 4, 6);
  csCtx.fillRect(1, 2, 6, 4);
  const cSparkTex = new THREE.CanvasTexture(cSparkCanvas);
  cSparkTex.minFilter = THREE.NearestFilter;
  cSparkTex.magFilter = THREE.NearestFilter;
  textures.push(cSparkTex);

  const cParticleMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.085,
      map: cSparkTex,
      vertexColors: true,
      transparent: true,
      alphaTest: 0.35,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  const cauldronParticles = new THREE.Points(cParticleGeo, cParticleMat);
  cauldronParticles.frustumCulled = false;
  cauldronGroup.add(cauldronParticles);

  let ambientParticleTimer = 0;
  const tmpColor = new THREE.Color();

  const spawnCauldronParticleSlot = (
    idx: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    colorHex: number
  ) => {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.random() * 0.2;
    cParticlePos[idx * 3] = -2.62 + Math.cos(angle) * rad;
    cParticlePos[idx * 3 + 1] = 1.56;
    cParticlePos[idx * 3 + 2] = -2.35 + Math.sin(angle) * rad;
    cParticleVel[idx].set(vx, vy, vz);
    cParticleLife[idx] = life;
    cParticleMaxLife[idx] = life;
    tmpColor.setHex(colorHex);
    cParticleCol[idx * 3] = tmpColor.r;
    cParticleCol[idx * 3 + 1] = tmpColor.g;
    cParticleCol[idx * 3 + 2] = tmpColor.b;
  };

  const spawnCauldronSplash = (colorHex: number, isReady: boolean) => {
    let spawned = 0;
    for (let i = 0; i < CAULDRON_PARTICLES && spawned < 12; i++) {
      if (cParticleLife[i] <= 0 || spawned < 6) {
        const angle = Math.random() * Math.PI * 2;
        const speedHoriz = (isReady ? 0.65 : 0.45) + Math.random() * 0.45;
        spawnCauldronParticleSlot(
          i,
          Math.cos(angle) * speedHoriz,
          (isReady ? 1.35 : 0.95) + Math.random() * 0.65,
          Math.sin(angle) * speedHoriz,
          0.55 + Math.random() * 0.4,
          isReady && spawned % 2 === 0 ? 0xfff2a6 : colorHex
        );
        spawned++;
      }
    }
    cParticleGeo.attributes.position.needsUpdate = true;
    cParticleGeo.attributes.color.needsUpdate = true;
  };

  const updateCauldronParticles = (
    dt: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    glowHex = 0x7df5b0,
    hearthLit = true,
    enableParticles = true
  ) => {
    if (!enableParticles) {
      cauldronParticles.visible = false;
      return;
    }
    cauldronParticles.visible = true;

    if (state !== 'empty' && hearthLit) {
      ambientParticleTimer += dt;
      const interval = state === 'ready' ? 0.1 : 0.24;
      if (ambientParticleTimer >= interval) {
        ambientParticleTimer = 0;
        for (let i = 0; i < CAULDRON_PARTICLES; i++) {
          if (cParticleLife[i] <= 0) {
            const pColor =
              state === 'ready'
                ? Math.random() > 0.45
                  ? glowHex
                  : 0xfff1a8
                : state === 'spoiled'
                  ? 0x73805c
                  : glowHex;
            spawnCauldronParticleSlot(
              i,
              (Math.random() - 0.5) * 0.16,
              state === 'ready' ? 0.62 + Math.random() * 0.35 : 0.32 + Math.random() * 0.22,
              (Math.random() - 0.5) * 0.16,
              state === 'ready' ? 0.75 : 0.55,
              pColor
            );
            break;
          }
        }
      }
    }

    let dirty = false;
    for (let i = 0; i < CAULDRON_PARTICLES; i++) {
      if (cParticleLife[i] > 0) {
        cParticleLife[i] -= dt;
        if (cParticleLife[i] <= 0) {
          cParticlePos[i * 3 + 1] = -999;
        } else {
          cParticleVel[i].y -= dt * 1.15;
          cParticlePos[i * 3] += cParticleVel[i].x * dt;
          cParticlePos[i * 3 + 1] += cParticleVel[i].y * dt;
          cParticlePos[i * 3 + 2] += cParticleVel[i].z * dt;
        }
        dirty = true;
      }
    }
    if (dirty) {
      cParticleGeo.attributes.position.needsUpdate = true;
      cParticleGeo.attributes.color.needsUpdate = true;
    }
  };

  const syncCauldronVisual = (
    brewHex: number,
    emissiveHex: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    count: number,
    hearthLit = true
  ) => {
    brewMat.color.setHex(hearthLit ? brewHex : 0x262930);
    brewMat.emissive.setHex(hearthLit ? emissiveHex : 0x0b0d12);
    brewMat.emissiveIntensity = !hearthLit
      ? 0.08
      : state === 'ready'
      ? 1.75
      : state === 'brewing'
      ? 0.95
      : state === 'spoiled'
      ? 0.4
      : 0.2;
    const fillScale = state === 'empty' ? 0.72 : 0.92 + Math.min(3, count) * 0.04;
    cauldronBrew.scale.set(fillScale, state === 'empty' ? 0.5 : 1.0, fillScale);
    cauldronBrew.position.y = state === 'empty' ? 1.44 : 1.52 + Math.min(3, count) * 0.015;
  };

  tagInteractable(cauldronGroup, 'cauldron');
  cabinGroup.add(cauldronGroup);
  interactableTargets.push(cauldronGroup);
  interactables.push({
    id: 'cauldron',
    kind: 'cauldron',
    label: 'CALDEIRÃO',
    hint: 'CALDEIRÃO',
    x: -2.62,
    y: baseY + 1.2,
    z: -2.35,
    radius: 2.45,
  });

  // Interior Prop B3: Cesto de Frascos Vazios 3D (Infinitos)
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-1.74, 1.05, -2.26);
  const basketStrawMat = mats.makeMat({ color: 0xba8f4a, map: mats.cabinWallMat.map });
  const basketDarkMat = mats.makeMat({ color: 0x7c5726 });
  const basketBottom = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.05, 8)),
    basketDarkMat
  );
  basketBottom.position.y = 0.025;
  basketGroup.add(basketBottom);

  const basketSideGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.035));
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const wall = new THREE.Mesh(basketSideGeo, basketStrawMat);
    wall.position.set(Math.sin(a) * 0.23, 0.13, Math.cos(a) * 0.23);
    wall.rotation.y = a;
    wall.rotation.x = 0.14;
    basketGroup.add(wall);
  }
  const basketRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.245, 0.024, 5, 10)),
    basketDarkMat
  );
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.y = 0.23;
  basketGroup.add(basketRim);

  const flaskOffsets: Array<[number, number, number, number, number]> = [
    [-0.08, 0.06, -0.05, 0.25, -0.2],
    [0.08, 0.06, -0.04, -0.22, 0.26],
    [0.0, 0.08, 0.06, 0.35, 0.1],
    [-0.06, 0.11, 0.05, -0.45, -0.25],
    [0.07, 0.1, 0.05, 0.2, 0.42],
  ];
  for (const [fx, fy, fz, rx, rz] of flaskOffsets) {
    const flask = potionKit.createEmptyFlaskMesh({ scale: 0.7 }).group;
    flask.position.set(fx, fy, fz);
    flask.rotation.set(rx, Math.random() * 2, rz);
    basketGroup.add(flask);
  }

  const basketProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.42, 0.54)), hitProxyMat);
  basketProxy.position.y = 0.18;
  basketGroup.add(basketProxy);

  tagInteractable(basketGroup, 'empty_flask_basket');
  cabinGroup.add(basketGroup);
  interactableTargets.push(basketGroup);
  interactables.push({
    id: 'empty_flask_basket',
    kind: 'empty_flask_basket',
    label: 'Cesto de Frascos Vazios',
    hint: '[E] FRASCO VAZIO',
    x: -1.74,
    y: baseY + 1.2,
    z: -2.26,
    radius: 2.35,
  });

  // Interior Prop C: Barril de Óleo Solar (10 cargas)
  const oilGroup = new THREE.Group();
  const oilStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.5, 1.0)), mats.stoneMat);
  oilStand.position.set(2.35, 0.44, -2.35);
  oilGroup.add(oilStand);

  const oilBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 8)), mats.brassMat);
  oilBarrel.rotation.z = Math.PI / 2;
  oilBarrel.position.set(2.35, 1.08, -2.35);
  oilGroup.add(oilBarrel);

  const oilGlassMat = mats.makeMat({
    color: 0xffb14d,
    emissive: 0xff8c24,
    emissiveIntensity: 1.25,
  });
  const oilLevelMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.55, 0.14)), oilGlassMat);
  oilLevelMesh.position.set(1.85, 1.08, -2.0);
  oilGroup.add(oilLevelMesh);

  const oilProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 1.32, 1.06)), hitProxyMat);
  oilProxy.position.set(2.35, 0.85, -2.35);
  oilGroup.add(oilProxy);

  tagInteractable(oilGroup, 'oil_barrel');
  cabinGroup.add(oilGroup);
  interactableTargets.push(oilGroup);
  interactables.push({
    id: 'oil_barrel',
    kind: 'oil_barrel',
    label: 'Barril de Óleo Solar',
    hint: '[E] Encher Lampião (10/10)',
    x: 2.35,
    y: baseY + 1.0,
    z: -2.35,
    radius: 2.45,
  });

  // Interior Prop D: Cama (base frame & proxy here; cozy pillow/quilted blanket added by cabinDecorBuilder)
  const bedGroup = new THREE.Group();
  // Cabeceira encostada na parede frontal (sem vão): desloca todo o conjunto da cama em +Z
  bedGroup.position.set(0, 0, 0.78);
  const bedFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.42, 2.05)), mats.cabinWallMat);
  bedFrame.position.set(-2.4, 0.4, 1.45);
  bedGroup.add(bedFrame);

  const bedProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.28, 0.56, 2.08)), hitProxyMat);
  bedProxy.position.set(-2.4, 0.5, 1.45);
  bedGroup.add(bedProxy);

  tagInteractable(bedGroup, 'bed');
  cabinGroup.add(bedGroup);
  interactableTargets.push(bedGroup);
  interactables.push({
    id: 'bed',
    kind: 'bed',
    label: 'Cama da Cabana',
    hint: '[E] Dormir até a Tarde Seguinte',
    x: -2.4,
    y: baseY + 0.65,
    z: 2.23,
    radius: 2.45,
  });

  // Interior Prop E: Mesa de Embalagem 3D (caixa aberta interativa com palha, frasco interno e tampa/lacre)
  const packGroup = new THREE.Group();
  const packBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.86, 1.75)), mats.cabinWallMat);
  packBench.position.set(2.45, 0.62, 1.3);
  packGroup.add(packBench);

  const boxMat = mats.makeMat({ color: 0xa67a4e, map: mats.cabinWallMat.map });
  const strawMat = mats.makeMat({ color: 0xe3c268 });
  const twineMat = mats.makeMat({ color: 0xc9b48d });
  const waxMat = mats.makeMat({ color: 0xb82c3a, emissive: 0x5c1018, emissiveIntensity: 0.45 });

  // Hollow open crate on bench at (2.38, 1.05, 1.05) — scales to 1.34x for 2-potion orders
  const packingCrateGroup = new THREE.Group();
  packingCrateGroup.position.set(2.38, 1.05, 1.05);
  packGroup.add(packingCrateGroup);

  const crateBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.04, 0.48)), boxMat);
  crateBase.position.set(0, 0.02, 0);
  packingCrateGroup.add(crateBase);

  const strawBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.045, 0.38)), strawMat);
  strawBed.position.set(0, 0.06, 0);
  packingCrateGroup.add(strawBed);

  const crateWallNSGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.28, 0.045));
  const crateWallEWGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.28, 0.39));
  const wallN = new THREE.Mesh(crateWallNSGeo, boxMat);
  wallN.position.set(0, 0.16, -0.2175);
  const wallS = new THREE.Mesh(crateWallNSGeo, boxMat);
  wallS.position.set(0, 0.16, 0.2175);
  const wallW = new THREE.Mesh(crateWallEWGeo, boxMat);
  wallW.position.set(-0.2175, 0.16, 0);
  const wallE = new THREE.Mesh(crateWallEWGeo, boxMat);
  wallE.position.set(0.2175, 0.16, 0);
  packingCrateGroup.add(wallN, wallS, wallW, wallE);

  // Inner bottle slots inside the open crate (supports 1 or 2 bottles side-by-side)
  const cratePotionSlots: Array<Record<PotionId, THREE.Group>> = [0, 1].map(() => {
    const slotMap = {} as Record<PotionId, THREE.Group>;
    for (const pid of ALL_POTION_IDS) {
      slotMap[pid] = potionKit.createBottleMesh(pid, { scale: 0.92 }).group;
      slotMap[pid].position.set(0, 0.08, 0);
      slotMap[pid].visible = false;
      packingCrateGroup.add(slotMap[pid]);
    }
    return slotMap;
  });

  // Sealed lid + twine + wax overlay shown briefly when sealing
  const crateSealedOverlay = new THREE.Group();
  crateSealedOverlay.position.set(0, 0.31, 0);
  crateSealedOverlay.visible = false;
  const crateLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.045, 0.5)), boxMat);
  const lidTwineX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.06, 0.045)), twineMat);
  const lidTwineZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.06, 0.52)), twineMat);
  const lidWax = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.072, 0.025, 6)), waxMat);
  lidWax.position.set(0.09, 0.032, -0.09);
  crateSealedOverlay.add(crateLid, lidTwineX, lidTwineZ, lidWax);
  packingCrateGroup.add(crateSealedOverlay);

  const syncPackingCrate = (
    potions: PotionId | ReadonlyArray<PotionId> | null,
    sealedVisual: boolean,
    requiredCount = 1
  ) => {
    const list = Array.isArray(potions)
      ? potions
      : potions
      ? [potions]
      : [];
    const effectiveCount = Math.max(requiredCount, list.length, 1);
    const scaleFactor = getOrderBoxScaleFactor(effectiveCount);
    packingCrateGroup.scale.setScalar(scaleFactor);
    const sideBySide = effectiveCount >= 2;
    cratePotionSlots.forEach((slotMap, slotIdx) => {
      const slotPid = list[slotIdx] ?? null;
      const offsetX = !sideBySide ? 0 : slotIdx === 0 ? -0.095 : 0.095;
      for (const pid of ALL_POTION_IDS) {
        slotMap[pid].position.set(offsetX, 0.08, 0);
        slotMap[pid].visible = !sealedVisual && pid === slotPid;
      }
    });
    crateSealedOverlay.visible = sealedVisual;
  };

  const twineSpool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 6)), twineMat);
  twineSpool.position.set(2.12, 1.14, 1.72);
  packGroup.add(twineSpool);

  const waxBlock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.08, 0.06, 6)), waxMat);
  waxBlock.position.set(2.58, 1.08, 1.78);
  packGroup.add(waxBlock);

  const packProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 1.16, 1.8)), hitProxyMat);
  packProxy.position.set(2.45, 0.78, 1.3);
  packGroup.add(packProxy);

  tagInteractable(packGroup, 'packing_station');
  cabinGroup.add(packGroup);
  interactableTargets.push(packGroup);
  interactables.push({
    id: 'packing_station',
    kind: 'packing_station',
    label: 'MESA DE EMBALAGEM',
    hint: 'MESA DE EMBALAGEM',
    x: 2.45,
    y: baseY + 1.1,
    z: 1.3,
    radius: 2.45,
  });

  // Interior Prop F: Estante de Poções (diegetic 3D bookcase with 15 individual slot colliders & distinct bottle models)
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-2.95, 0.2, -0.65);
  shelfGroup.rotation.y = Math.PI / 2;

  const shelfFrameTag = (obj: THREE.Object3D, tierIdx?: number) => {
    obj.userData.interactableId = 'potion_shelf_frame';
    if (tierIdx !== undefined) {
      obj.userData.shelfTier = tierIdx;
    }
  };

  const shelfBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.3, 1.84, 0.07)),
    mats.barkMat
  );
  shelfBack.position.set(0, 0.94, -0.2);
  shelfFrameTag(shelfBack);
  shelfGroup.add(shelfBack);

  const shelfPostGeo = trackGeo(new THREE.BoxGeometry(0.09, 1.88, 0.46));
  for (const sx of [-0.62, 0.62]) {
    const post = new THREE.Mesh(shelfPostGeo, mats.cabinWallMat);
    post.position.set(sx, 0.94, 0);
    shelfFrameTag(post);
    shelfGroup.add(post);
  }

  const shelfTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.1, 0.5)),
    mats.cabinWallMat
  );
  shelfTop.position.set(0, 1.88, 0);
  shelfFrameTag(shelfTop);
  shelfGroup.add(shelfTop);

  const shelfBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.34, 0.14, 0.46)),
    mats.cabinWallMat
  );
  shelfBase.position.set(0, 0.07, 0);
  shelfFrameTag(shelfBase);
  shelfGroup.add(shelfBase);

  const plankGeo = trackGeo(new THREE.BoxGeometry(1.22, 0.06, 0.42));
  const tierYs = [1.4, 0.94, 0.48];
  tierYs.forEach((ty, tierIdx) => {
    const plank = new THREE.Mesh(plankGeo, mats.cabinWallMat);
    plank.position.set(0, ty, 0);
    shelfFrameTag(plank, tierIdx);
    shelfGroup.add(plank);
  });

  const slotColliderGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.34, 0.3));
  const potionIds: readonly PotionId[] = ALL_POTION_IDS;

  const shelfFilmCreamMat = mats.makeMat({
    color: 0xf4dca0,
    emissive: 0x30230a,
    emissiveIntensity: 0.35,
  });
  const shelfFilmCreamHiMat = mats.makeMat({
    color: 0xfff0c4,
    emissive: 0x9c7218,
    emissiveIntensity: 1.05,
  });
  const shelfFilmDarkMat = mats.makeMat({
    color: 0x222026,
    emissive: 0x0b0a0e,
    emissiveIntensity: 0.25,
  });
  const shelfFilmDarkHiMat = mats.makeMat({
    color: 0x3b3642,
    emissive: 0x6b5626,
    emissiveIntensity: 0.75,
  });
  const shelfFilmGoldMat = mats.makeMat({
    color: 0xf0be42,
    emissive: 0x4d3609,
    emissiveIntensity: 0.32,
  });
  const shelfFilmSleeveGeo = trackGeo(new THREE.BoxGeometry(0.116, 0.132, 0.04));
  const shelfFilmTopGeo = trackGeo(new THREE.BoxGeometry(0.106, 0.02, 0.044));
  const shelfFilmBandGeo = trackGeo(new THREE.BoxGeometry(0.098, 0.056, 0.042));
  const shelfFilmTabGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.02, 0.044));
  const shelfFilmStripeGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.022, 0.045));
  const shelfFilmStripeMats = [0xe03e2d, 0xeb8c26, 0xe8c630, 0x4ea658, 0x3a78c2].map((col) =>
    mats.makeMat({ color: col, emissive: col, emissiveIntensity: 0.3 })
  );

  const createShelfFilmCartridgeMesh = (interactableId: string, slotIndex: number) => {
    const grp = new THREE.Group();
    const tagMesh = (m: THREE.Mesh) => {
      m.userData.interactableId = interactableId;
      m.userData.shelfSlotIndex = slotIndex;
      return m;
    };
    const sleeve = tagMesh(new THREE.Mesh(shelfFilmSleeveGeo, shelfFilmCreamMat));
    sleeve.position.y = 0.068;
    const topCap = tagMesh(new THREE.Mesh(shelfFilmTopGeo, shelfFilmDarkMat));
    topCap.position.y = 0.138;
    const band = tagMesh(new THREE.Mesh(shelfFilmBandGeo, shelfFilmDarkMat));
    band.position.y = 0.084;
    const tab = tagMesh(new THREE.Mesh(shelfFilmTabGeo, shelfFilmGoldMat));
    tab.position.set(0.022, 0.024, 0);
    grp.add(sleeve, topCap, band, tab);
    shelfFilmStripeMats.forEach((sMat, idx) => {
      const st = tagMesh(new THREE.Mesh(shelfFilmStripeGeo, sMat));
      st.position.set(-0.03 + idx * 0.015, 0.046, 0);
      grp.add(st);
    });
    grp.visible = false;
    return {
      group: grp,
      setHighlighted: (highlighted: boolean) => {
        sleeve.material = highlighted ? shelfFilmCreamHiMat : shelfFilmCreamMat;
        topCap.material = highlighted ? shelfFilmDarkHiMat : shelfFilmDarkMat;
        band.material = highlighted ? shelfFilmDarkHiMat : shelfFilmDarkMat;
      },
    };
  };

  interface ShelfSlotVisual {
    slotIndex: number;
    tierIdx: number;
    localX: number;
    baseY: number;
    localZ: number;
    anchor: THREE.Group;
    collider: THREE.Mesh;
    variants: Record<
      PotionId,
      {
        group: THREE.Group;
        setHighlighted: (highlighted: boolean) => void;
      }
    >;
    filmVariant: {
      group: THREE.Group;
      setHighlighted: (highlighted: boolean) => void;
    };
  }

  const shelfSlotVisuals: ShelfSlotVisual[] = [];

  for (let tierIdx = 0; tierIdx < tierYs.length; tierIdx++) {
    const shelfY = tierYs[tierIdx] + 0.03;
    for (let col = 0; col < 5; col++) {
      const slotIndex = tierIdx * 5 + col;
      const xPos = -0.44 + col * 0.22;
      const zPos = col % 2 === 0 ? 0.04 : -0.02;
      const slotInteractId = `potion_shelf_slot_${slotIndex}`;

      const anchor = new THREE.Group();
      anchor.position.set(xPos, shelfY, zPos);
      anchor.rotation.y = (col - 2) * 0.12;
      shelfGroup.add(anchor);

      const variants = {} as ShelfSlotVisual['variants'];
      for (const pid of potionIds) {
        const bottle = potionKit.createBottleMesh(pid, {
          scale: 1,
          interactableId: slotInteractId,
          shelfSlotIndex: slotIndex,
        });
        bottle.group.visible = false;
        anchor.add(bottle.group);
        variants[pid] = bottle;
      }

      const filmVariant = createShelfFilmCartridgeMesh(slotInteractId, slotIndex);
      anchor.add(filmVariant.group);

      const collider = new THREE.Mesh(slotColliderGeo, hitProxyMat);
      collider.position.set(xPos, shelfY + 0.17, 0.02);
      collider.userData.interactableId = slotInteractId;
      collider.userData.shelfSlotIndex = slotIndex;
      shelfGroup.add(collider);

      shelfSlotVisuals.push({
        slotIndex,
        tierIdx,
        localX: xPos,
        baseY: shelfY,
        localZ: zPos,
        anchor,
        collider,
        variants,
        filmVariant,
      });
    }
  }

  const syncPotionShelf = (
    shelfSlots: (ShelfSlotItem | null)[],
    highlightedSlot: number | null = null
  ) => {
    for (let i = 0; i < shelfSlotVisuals.length; i++) {
      const slotVis = shelfSlotVisuals[i];
      const slotItem = shelfSlots[i] ?? null;
      const isHighlighted = slotItem !== null && highlightedSlot === i;

      for (const variantId of potionIds) {
        const v = slotVis.variants[variantId];
        const active = variantId === slotItem;
        v.group.visible = active;
        v.setHighlighted(active && isHighlighted);
      }

      const filmActive = slotItem === 'polaroid_film';
      slotVis.filmVariant.group.visible = filmActive;
      slotVis.filmVariant.setHighlighted(filmActive && isHighlighted);

      slotVis.anchor.position.y = slotVis.baseY + (isHighlighted ? 0.015 : 0);
      slotVis.anchor.scale.setScalar(isHighlighted ? 1.09 : 1.0);

      if (slotItem !== null) {
        slotVis.collider.position.set(slotVis.localX, slotVis.baseY + 0.14, slotVis.localZ);
        slotVis.collider.scale.set(0.9, 0.85, 0.72);
      } else {
        slotVis.collider.position.set(slotVis.localX, slotVis.baseY + 0.18, 0.02);
        slotVis.collider.scale.set(1.05, 1.02, 1.05);
      }
    }
  };

  const _shelfLocalHit = new THREE.Vector3();
  const getNearestFreeShelfSlotForHit = (
    hitPointWorld: THREE.Vector3,
    shelfSlots: (ShelfSlotItem | null)[],
    preferredTier?: number
  ): number | null => {
    _shelfLocalHit.copy(hitPointWorld);
    shelfGroup.worldToLocal(_shelfLocalHit);

    let bestIdx: number | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < shelfSlotVisuals.length; i++) {
      if (shelfSlots[i] !== null) continue;
      const s = shelfSlotVisuals[i];
      const dx = s.localX - _shelfLocalHit.x;
      const dy = s.baseY + 0.12 - _shelfLocalHit.y;
      const tierPenalty =
        preferredTier !== undefined && s.tierIdx !== preferredTier ? 0.65 : 0;
      const distSq = dx * dx + dy * dy * 1.4 + tierPenalty;
      if (distSq < bestScore) {
        bestScore = distSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  cabinGroup.add(shelfGroup);
  interactableTargets.push(shelfGroup);

  // Interior Prop G: Cabideiro de Chapéus e Paletós ao lado da porta (Capa de Chuva + Casaco de Cogumelos)
  const coatRackGroup = new THREE.Group();
  coatRackGroup.position.set(1.78, 0.2, 2.98);

  const rackWoodMat = mats.makeMat({ color: 0x6b4325, map: mats.cabinWallMat.map });
  const rackDarkWoodMat = mats.makeMat({ color: 0x452a16, map: mats.barkMat.map });

  // Crossed floor stand feet + central wooden post
  const rackFootA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.09)), rackDarkWoodMat);
  rackFootA.position.y = 0.03;
  const rackFootB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.06, 0.46)), rackDarkWoodMat);
  rackFootB.position.y = 0.03;
  const rackPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.062, 1.72, 6)), rackWoodMat);
  rackPost.position.y = 0.88;
  coatRackGroup.add(rackFootA, rackFootB, rackPost);

  // Wall-mounted wooden rail brace & brass pegs right behind the rack
  const wallBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.16, 0.05)), rackWoodMat);
  wallBoard.position.set(0.01, 1.54, 0.26);
  coatRackGroup.add(wallBoard);

  const pegGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.026, 0.14, 5));
  const pegOffsets: Array<[number, number, number, number, number]> = [
    [-0.19, 1.55, -0.02, -0.6, 0.18],
    [0.21, 1.55, 0.01, -0.6, -0.18],
    [0.0, 1.69, -0.04, -0.72, 0],
    [-0.27, 1.54, 0.21, 1.15, 0],
    [0.29, 1.54, 0.21, 1.15, 0],
  ];
  for (const [px, py, pz, rx, rz] of pegOffsets) {
    const peg = new THREE.Mesh(pegGeo, mats.brassMat);
    peg.position.set(px, py, pz);
    peg.rotation.set(rx, 0, rz);
    coatRackGroup.add(peg);
  }

  // Rustic traveler hat permanently resting on top-center peg so rack stays recognizable even after pickup
  const hatMat = mats.makeMat({ color: 0x3b2f26 });
  const hatBandMat = mats.makeMat({ color: 0x8c5630 });
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0.0, 1.73, -0.02);
  hatGroup.rotation.set(-0.55, 0.12, -0.14);
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.18, 0.024, 8)), hatMat);
  const hatCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.125, 7)), hatMat);
  hatCrown.position.y = 0.068;
  const hatBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.108, 0.112, 0.026, 7)), hatBandMat);
  hatBand.position.y = 0.024;
  hatGroup.add(hatBrim, hatCrown, hatBand);
  coatRackGroup.add(hatGroup);

  // Pixel-art yellow oilskin raincoat hanging visibly on the left hook
  const raincoatCanvas = document.createElement('canvas');
  raincoatCanvas.width = 16;
  raincoatCanvas.height = 16;
  const rcCtx = raincoatCanvas.getContext('2d')!;
  rcCtx.imageSmoothingEnabled = false;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const seam = x === 7 || x === 8 || y === 14;
      const highlight = (x + y) % 5 === 0;
      rcCtx.fillStyle = seam ? '#c78814' : highlight ? '#ffe359' : '#f2c12e';
      rcCtx.fillRect(x, y, 1, 1);
    }
  }
  const raincoatTex = new THREE.CanvasTexture(raincoatCanvas);
  raincoatTex.minFilter = THREE.NearestFilter;
  raincoatTex.magFilter = THREE.NearestFilter;
  raincoatTex.generateMipmaps = false;
  raincoatTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(raincoatTex);

  const raincoatMat = mats.makeMat(
    {
      color: 0xffffff,
      map: raincoatTex,
      emissive: 0x4d3808,
      emissiveIntensity: 0.48,
    },
    { affineScale: 0.45 }
  );
  const raincoatTrimMat = mats.makeMat({ color: 0xb87614 });

  const hangingRaincoatGroup = new THREE.Group();
  hangingRaincoatGroup.position.set(-0.19, 1.5, -0.02);

  const rcShoulders = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.13, 0.15)), raincoatMat);
  rcShoulders.position.set(0, -0.06, 0);
  const rcBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.21, 0.7, 7)), raincoatMat);
  rcBody.position.set(0, -0.43, 0.01);
  const rcHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.17, 0.15)), raincoatMat);
  rcHood.position.set(0, 0.07, 0.03);
  const rcSleeveL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.062, 0.43, 5)), raincoatMat);
  rcSleeveL.position.set(-0.17, -0.27, 0);
  rcSleeveL.rotation.z = 0.15;
  const rcSleeveR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.062, 0.43, 5)), raincoatMat);
  rcSleeveR.position.set(0.17, -0.27, 0);
  rcSleeveR.rotation.z = -0.15;
  const rcCollar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.048, 0.13)), raincoatTrimMat);
  rcCollar.position.set(0, -0.01, -0.02);

  hangingRaincoatGroup.add(rcShoulders, rcBody, rcHood, rcSleeveL, rcSleeveR, rcCollar);
  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.034, 0.03)), raincoatTrimMat);
    btn.position.set(0, -0.2 - b * 0.18, -0.15);
    hangingRaincoatGroup.add(btn);
  }
  tagInteractable(hangingRaincoatGroup, 'coat_rack');
  coatRackGroup.add(hangingRaincoatGroup);

  // Pixel-art Mushroom Coat hanging right beside the yellow raincoat on the right hook
  const mushCoatCanvas = document.createElement('canvas');
  mushCoatCanvas.width = 16;
  mushCoatCanvas.height = 16;
  const mcCtx = mushCoatCanvas.getContext('2d')!;
  mcCtx.imageSmoothingEnabled = false;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const centerPlacket = x === 7 || x === 8;
      const hemTrim = y >= 14;
      const subtleSpot =
        (x === 3 && y === 5) ||
        (x === 12 && y === 4) ||
        (x === 4 && y === 11) ||
        (x === 11 && y === 10);
      const velvetGrain = (x * 3 + y * 5) % 7 === 0;
      mcCtx.fillStyle = hemTrim
        ? '#6f5c3e'
        : centerPlacket
        ? '#43281d'
        : subtleSpot
        ? '#cfb794'
        : velvetGrain
        ? '#683f2c'
        : '#543223';
      mcCtx.fillRect(x, y, 1, 1);
    }
  }
  const mushCoatTex = new THREE.CanvasTexture(mushCoatCanvas);
  mushCoatTex.minFilter = THREE.NearestFilter;
  mushCoatTex.magFilter = THREE.NearestFilter;
  mushCoatTex.generateMipmaps = false;
  mushCoatTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(mushCoatTex);

  const mushCapCanvas = document.createElement('canvas');
  mushCapCanvas.width = 16;
  mushCapCanvas.height = 16;
  const mcapCtx = mushCapCanvas.getContext('2d')!;
  mcapCtx.imageSmoothingEnabled = false;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const spot =
        (Math.abs(x - 3) <= 1 && Math.abs(y - 4) <= 1 && !(x === 2 && y === 3)) ||
        (Math.abs(x - 10) <= 1 && Math.abs(y - 6) <= 1 && !(x === 11 && y === 7)) ||
        (x === 6 && y === 10) ||
        (x === 13 && y === 11) ||
        (x === 2 && y === 12);
      const rim = y >= 14;
      const shade = (x + y * 2) % 6 === 0;
      mcapCtx.fillStyle = rim
        ? '#bfa480'
        : spot
        ? '#ebd8b7'
        : shade
        ? '#6a2d24'
        : '#853c2e';
      mcapCtx.fillRect(x, y, 1, 1);
    }
  }
  const mushCapTex = new THREE.CanvasTexture(mushCapCanvas);
  mushCapTex.minFilter = THREE.NearestFilter;
  mushCapTex.magFilter = THREE.NearestFilter;
  mushCapTex.generateMipmaps = false;
  mushCapTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(mushCapTex);

  const mushCoatMat = mats.makeMat(
    {
      color: 0xffffff,
      map: mushCoatTex,
      emissive: 0x2c180f,
      emissiveIntensity: 0.42,
    },
    { affineScale: 0.45 }
  );
  const mushCapMat = mats.makeMat(
    {
      color: 0xffffff,
      map: mushCapTex,
      emissive: 0x3b1a12,
      emissiveIntensity: 0.45,
    },
    { affineScale: 0.45 }
  );
  const mushGillMat = mats.makeMat({
    color: 0xcab28e,
    emissive: 0x332818,
    emissiveIntensity: 0.3,
  });
  const mushCuffMat = mats.makeMat({ color: 0x6f5c3e });

  const hangingMushroomCoatGroup = new THREE.Group();
  hangingMushroomCoatGroup.position.set(0.21, 1.5, 0.01);

  const mcShoulders = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.11, 0.15)), mushCoatMat);
  mcShoulders.position.set(0, -0.07, 0);
  const mcBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.125, 0.22, 0.69, 7)),
    mushCoatMat
  );
  mcBody.position.set(0, -0.43, 0.01);

  // Mushroom-cap hood + scalloped gill collar resting neatly at the top
  const mcCapHood = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.075, 0.235, 0.14, 8)),
    mushCapMat
  );
  mcCapHood.position.set(0, 0.045, 0.01);
  const mcCapDome = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.09, 0.05, 7)),
    mushCapMat
  );
  mcCapDome.position.set(0, 0.135, 0.015);
  const mcGillRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.215, 0.036, 8)),
    mushGillMat
  );
  mcGillRing.position.set(0, -0.03, 0.005);

  const mcSleeveL = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.052, 0.068, 0.42, 5)),
    mushCoatMat
  );
  mcSleeveL.position.set(-0.165, -0.27, 0);
  mcSleeveL.rotation.z = 0.16;
  const mcSleeveR = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.052, 0.068, 0.42, 5)),
    mushCoatMat
  );
  mcSleeveR.position.set(0.165, -0.27, 0);
  mcSleeveR.rotation.z = -0.16;

  const mcCuffL = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.07, 0.072, 0.052, 5)),
    mushCuffMat
  );
  mcCuffL.position.set(-0.195, -0.46, 0);
  mcCuffL.rotation.z = 0.16;
  const mcCuffR = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.07, 0.072, 0.052, 5)),
    mushCuffMat
  );
  mcCuffR.position.set(0.195, -0.46, 0);
  mcCuffR.rotation.z = -0.16;

  hangingMushroomCoatGroup.add(
    mcShoulders,
    mcBody,
    mcCapHood,
    mcCapDome,
    mcGillRing,
    mcSleeveL,
    mcSleeveR,
    mcCuffL,
    mcCuffR
  );
  for (let b = 0; b < 3; b++) {
    const toggle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.032, 0.028)), mushGillMat);
    toggle.position.set(0, -0.19 - b * 0.175, -0.145);
    hangingMushroomCoatGroup.add(toggle);
  }
  tagInteractable(hangingMushroomCoatGroup, 'mushroom_coat_rack');
  coatRackGroup.add(hangingMushroomCoatGroup);

  const raincoatProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 1.24, 0.44)),
    hitProxyMat
  );
  raincoatProxy.position.set(-0.19, 1.14, -0.01);
  tagInteractable(raincoatProxy, 'coat_rack');
  coatRackGroup.add(raincoatProxy);

  const mushroomCoatProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 1.24, 0.44)),
    hitProxyMat
  );
  mushroomCoatProxy.position.set(0.21, 1.14, 0.01);
  tagInteractable(mushroomCoatProxy, 'mushroom_coat_rack');
  coatRackGroup.add(mushroomCoatProxy);

  const raincoatRackAnim = { swingVel: 0, swingAngle: 0, scalePop: 1 };
  const mushroomCoatRackAnim = { swingVel: 0, swingAngle: 0, scalePop: 1 };

  const syncRaincoatRack = (hasRaincoatOnRack: boolean) => {
    hangingRaincoatGroup.visible = hasRaincoatOnRack;
  };
  const syncMushroomCoatRack = (hasMushroomCoatOnRack: boolean) => {
    hangingMushroomCoatGroup.visible = hasMushroomCoatOnRack;
  };
  const triggerCoatRackFeedback = (
    target: 'raincoat' | 'mushroom_coat',
    action: 'equip' | 'hang'
  ) => {
    const anim = target === 'mushroom_coat' ? mushroomCoatRackAnim : raincoatRackAnim;
    anim.swingVel = action === 'hang' ? 1.55 : -1.1;
    anim.scalePop = action === 'hang' ? 0.86 : 1.06;
  };
  const updateCoatRackVisuals = (dt: number) => {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    for (const [grp, anim] of [
      [hangingRaincoatGroup, raincoatRackAnim],
      [hangingMushroomCoatGroup, mushroomCoatRackAnim],
    ] as const) {
      const k = 28;
      const d = 5.4;
      anim.swingVel += (-anim.swingAngle * k - anim.swingVel * d) * safeDt;
      anim.swingAngle += anim.swingVel * safeDt;
      anim.scalePop += (1 - anim.scalePop) * (1 - Math.exp(-14 * safeDt));
      grp.rotation.z = anim.swingAngle * 0.45;
      grp.rotation.x = anim.swingAngle * 0.22;
      grp.scale.setScalar(anim.scalePop);
    }
  };

  cabinGroup.add(coatRackGroup);
  interactableTargets.push(coatRackGroup);
  interactables.push({
    id: 'coat_rack',
    kind: 'coat_rack',
    label: 'Cabideiro da Cabana',
    hint: '[E] CAPA DE CHUVA AMARELA',
    x: 1.59,
    y: baseY + 1.25,
    z: 2.97,
    radius: 2.45,
  });
  interactables.push({
    id: 'mushroom_coat_rack',
    kind: 'mushroom_coat_rack',
    label: 'Casaco de Cogumelos',
    hint: '[E] CASACO DE COGUMELOS',
    x: 1.99,
    y: baseY + 1.25,
    z: 2.99,
    radius: 2.45,
  });

  // Cozy Cabin Interior Upgrades: rugs, bedding, bookcase, herbs, kettles, 3 dynamic windows+curtains, secondary lights, lamp pull cord
  const cabinDecor = buildCozyCabinDecor({
    cabinGroup,
    baseY,
    mats,
    hitProxyMat,
    trackGeo,
    trackMat,
    textures,
    interactables,
    interactableTargets,
    centerLampGroup,
    lampCoreMat,
    cabinLight,
    bedGroup,
    cauldronBrewMat: brewMat,
    oilGlassMat,
    porchLanternPos: new THREE.Vector3(1.55, 2.55, 5.15),
  });

  // Porch Prop: Suporte fixo + Regador ao lado da porta de entrada da casa
  const wateringCanStand = new THREE.Group();
  wateringCanStand.position.set(1.68, 0.21, 3.88);
  const standBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.06, 0.62)), mats.cabinWallMat);
  const standRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.03, 0.5)), mats.barkMat);
  standRim.position.y = 0.035;
  const canProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.62, 0.68)), hitProxyMat);
  canProxy.position.y = 0.26;
  wateringCanStand.add(standBase, standRim, canProxy);
  tagInteractable(wateringCanStand, 'watering_can');
  cabinGroup.add(wateringCanStand);
  interactableTargets.push(wateringCanStand);

  const wateringCanProp = new THREE.Group();
  wateringCanProp.position.set(1.68, 0.255, 3.88);
  const canTinMat = mats.makeMat({ color: 0x71909e, map: mats.brassMat.map });
  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.36, 8)), canTinMat);
  canBody.position.y = 0.18;
  wateringCanProp.add(canBody);
  const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.065, 0.34, 6)), canTinMat);
  canSpout.position.set(-0.2, 0.24, 0.1);
  canSpout.rotation.z = 0.88;
  wateringCanProp.add(canSpout);
  const canRose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.08, 6)), mats.brassMat);
  canRose.position.set(-0.34, 0.35, 0.1);
  canRose.rotation.z = 0.88;
  wateringCanProp.add(canRose);
  const canHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.025, 4, 8, Math.PI)), canTinMat);
  canHandle.position.set(0.04, 0.36, 0);
  wateringCanProp.add(canHandle);

  tagInteractable(wateringCanProp, 'watering_can');
  cabinGroup.add(wateringCanProp);
  interactables.push({
    id: 'watering_can',
    kind: 'watering_can',
    label: 'Regador da Cabana',
    hint: '[E] REGADOR',
    x: 1.68,
    y: baseY + 0.45,
    z: 3.88,
    radius: 2.45,
  });

  const townCrystals = buildTownCrystalsDisplay(
    mats,
    trackGeo,
    trackMat,
    trackTex,
    hitProxyMat
  );
  tagInteractable(townCrystals.group, 'town_crystals');
  cabinGroup.add(townCrystals.group);
  interactableTargets.push(townCrystals.group);
  interactables.push({
    id: 'town_crystals',
    kind: 'town_crystals',
    label: 'Cristais das Cidades',
    hint: '[E] Cristais das Cidades',
    x: CABIN_CENTER.x + CABIN_CRYSTAL_SHRINE_LOCAL.x,
    y: baseY + CABIN_CRYSTAL_SHRINE_LOCAL.y + 0.72,
    z: CABIN_CENTER.z + CABIN_CRYSTAL_SHRINE_LOCAL.z,
    radius: 2.65,
  });

  const cabinMirror = buildCabinMirror(mats, hitProxyMat, tagInteractable);
  cabinGroup.add(cabinMirror.group);
  interactableTargets.push(cabinMirror.group);
  interactables.push({
    id: 'cabin_mirror',
    kind: 'cabin_mirror',
    label: 'Espelho da Cabana',
    hint: '[E] Olhar no Espelho',
    x: CABIN_CENTER.x + CABIN_MIRROR_LOCAL.x,
    y: baseY + CABIN_MIRROR_LOCAL.y + CABIN_MIRROR_GLASS_BOUNDS.centerY,
    z: CABIN_CENTER.z + CABIN_MIRROR_LOCAL.z,
    radius: 2.85,
  });

  root.add(cabinGroup);
  const cabinSkipSet = new Set<THREE.Object3D>([
    centerLampGroup,
    boardGroup,
    cauldronGroup,
    basketGroup,
    oilGroup,
    bedGroup,
    packGroup,
    shelfGroup,
    coatRackGroup,
    cabinDecor.interiorDetailGroup,
    wateringCanStand,
    wateringCanProp,
    townCrystals.group,
    cabinMirror.group,
  ]);
  mergeStaticGroupMeshes(cabinGroup, {
    trackGeo,
    skipObjects: cabinSkipSet,
    groundSurfaceSet: cabinGroundSet,
    groundSurfaceTargets,
  });
  const cabinOccluderTargets: THREE.Object3D[] = [];
  for (const child of cabinGroup.children) {
    if (!cabinSkipSet.has(child)) {
      cabinOccluderTargets.push(child);
    }
  }
  for (const child of cabinDecor.interiorDetailGroup.children) {
    if (
      child instanceof THREE.Mesh &&
      !child.userData.interactableId &&
      !(child.material instanceof THREE.Material && child.material.transparent)
    ) {
      cabinOccluderTargets.push(child);
    }
  }

  // 3B. Exterior PS1 Stone & Timber Water Well beside the cabin (West side)
  // Real hollow stone curb & apron (open center hole r=0.60) opening into a deep below-ground stone shaft with water
  const wellBaseY = groundHeightAt(WELL_POS.x, WELL_POS.z);
  const waterWellGroup = new THREE.Group();
  waterWellGroup.position.set(WELL_POS.x, wellBaseY, WELL_POS.z);

  const WELL_SEGMENTS = 10;
  // Hollow stone apron + outer curb + beveled stone lip (traced bottom-outside -> top-lip -> upper inner wall)
  const wellCurbProfile = [
    new THREE.Vector2(1.18, -0.08),
    new THREE.Vector2(1.14, 0.08),
    new THREE.Vector2(0.82, 0.08),
    new THREE.Vector2(0.76, 0.73),
    new THREE.Vector2(0.73, 0.78),
    new THREE.Vector2(0.62, 0.78),
    new THREE.Vector2(0.595, 0.72),
    new THREE.Vector2(0.595, 0.56),
  ];
  const wellCurbAndApron = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(wellCurbProfile, WELL_SEGMENTS)),
    mats.stoneMat
  );

  const wellRimCap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.082, 5, WELL_SEGMENTS)),
    mats.stoneMat
  );
  wellRimCap.rotation.x = Math.PI / 2;
  wellRimCap.position.y = 0.75;

  // Deep tiered interior stone shaft lining (traced top-to-bottom so normals & front faces point inward into the open shaft)
  const wellInnerUpperMat = mats.makeMat({ color: 0x6c7580, map: mats.stoneMat.map });
  const wellInnerMidMat = mats.makeMat({ color: 0x34404d, map: mats.stoneMat.map });
  const wellInnerDeepMat = mats.makeMat({ color: 0x101822 });

  const wellShaftUpper = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.596, 0.71), new THREE.Vector2(0.592, -0.15)],
        WELL_SEGMENTS
      )
    ),
    wellInnerUpperMat
  );
  const wellShaftMid = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.592, -0.14), new THREE.Vector2(0.586, -0.98)],
        WELL_SEGMENTS
      )
    ),
    wellInnerMidMat
  );
  const wellShaftDeep = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.586, -0.97), new THREE.Vector2(0.578, -1.75)],
        WELL_SEGMENTS
      )
    ),
    wellInnerDeepMat
  );

  // Abyssal underwater shaft bottom at y = -1.72
  const wellPitDarkMat = mats.makeMat({ color: 0x05090e });
  const wellShaftBottom = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.59, WELL_SEGMENTS)),
    wellPitDarkMat
  );
  wellShaftBottom.rotation.x = -Math.PI / 2;
  wellShaftBottom.position.y = -1.72;

  // Deep glistening well water surface at y = -0.95 (1.70m below the stone rim, visible when peering inside)
  const wellWaterDiscMat = mats.makeMat({
    color: 0x2674b0,
    emissive: 0x0f3b61,
    emissiveIntensity: 0.76,
    transparent: true,
    opacity: 0.86,
  });
  const wellShaftWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.588, WELL_SEGMENTS)),
    wellWaterDiscMat
  );
  wellShaftWater.rotation.x = -Math.PI / 2;
  wellShaftWater.position.y = -0.95;

  // Subtle pale water ripple ring visible around the bucket when submerged in the well water
  const wellRippleMat = mats.makeMat({
    color: 0x8fd4ff,
    emissive: 0x4ca6e0,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.55,
  });
  const wellWaterRipple = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.22, 0.31, WELL_SEGMENTS)),
    wellRippleMat
  );
  wellWaterRipple.rotation.x = -Math.PI / 2;
  wellWaterRipple.position.y = -0.935;
  wellWaterRipple.visible = false;

  waterWellGroup.add(
    wellCurbAndApron,
    wellRimCap,
    wellShaftUpper,
    wellShaftMid,
    wellShaftDeep,
    wellShaftBottom,
    wellShaftWater,
    wellWaterRipple
  );

  // Timber roof posts & shingled canopy
  for (const sx of [-0.74, 0.74]) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 1.88, 0.14)),
      mats.barkMat
    );
    post.position.set(sx, 1.44, 0);
    waterWellGroup.add(post);
  }
  const wellRoofPanelGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.12, 1.72));
  const wellRoofL = new THREE.Mesh(wellRoofPanelGeo, mats.roofMat);
  wellRoofL.position.set(-0.46, 2.52, 0);
  wellRoofL.rotation.z = 0.58;
  const wellRoofR = new THREE.Mesh(wellRoofPanelGeo, mats.roofMat);
  wellRoofR.position.set(0.46, 2.52, 0);
  wellRoofR.rotation.z = -0.58;
  const wellRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.12, 1.76)),
    mats.barkMat
  );
  wellRidge.position.set(0, 2.8, 0);
  waterWellGroup.add(wellRoofL, wellRoofR, wellRidge);

  // Rotating windlass crank & drum
  const wellCrankPivot = new THREE.Group();
  wellCrankPivot.position.set(0, 1.72, 0);
  const wellDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 1.48, 8)),
    mats.cabinWallMat
  );
  wellDrum.rotation.z = Math.PI / 2;
  const wellRopeSpool = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.34, 8)),
    mats.makeMat({ color: 0xc29356, map: mats.cabinWallMat.map })
  );
  wellRopeSpool.rotation.z = Math.PI / 2;
  const crankArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.34, 0.06)),
    mats.brassMat
  );
  crankArm.position.set(0.84, 0.15, 0);
  const crankGrip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 6)),
    mats.barkMat
  );
  crankGrip.rotation.z = Math.PI / 2;
  crankGrip.position.set(0.95, 0.31, 0);
  wellCrankPivot.add(wellDrum, wellRopeSpool, crankArm, crankGrip);
  waterWellGroup.add(wellCrankPivot);

  // Dynamic rope & wooden water bucket
  const wellRopeMat = mats.makeMat({ color: 0xc29356, map: mats.cabinWallMat.map });
  const wellRopeMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1, 5)),
    wellRopeMat
  );
  wellRopeMesh.position.set(0, 1.35, 0);
  waterWellGroup.add(wellRopeMesh);

  const wellBucketGroup = new THREE.Group();
  wellBucketGroup.position.set(0, 0.96, 0);
  const wellBucketWoodMat = mats.makeMat({ color: 0x9b6636, map: mats.cabinWallMat.map });
  const wellBucketIronMat = mats.makeMat({ color: 0x424a52 });
  const wbProfilePoints = [
    new THREE.Vector2(0, -0.16),
    new THREE.Vector2(0.165, -0.16),
    new THREE.Vector2(0.21, 0.16),
    new THREE.Vector2(0.192, 0.16),
    new THREE.Vector2(0.147, -0.135),
    new THREE.Vector2(0, -0.135),
  ];
  const wbBody = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(wbProfilePoints, 8)),
    wellBucketWoodMat
  );
  const wbHoopTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.212, 0.207, 0.036, 8, 1, true)),
    wellBucketIronMat
  );
  wbHoopTop.position.y = 0.11;
  const wbHoopBot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.182, 0.176, 0.036, 8, 1, true)),
    wellBucketIronMat
  );
  wbHoopBot.position.y = -0.1;
  const wbBail = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.185, 0.018, 4, 8, Math.PI)),
    wellBucketIronMat
  );
  wbBail.position.y = 0.15;
  const wellBucketWaterMat = mats.makeMat({
    color: 0x2f7fb8,
    emissive: 0x13436b,
    emissiveIntensity: 0.72,
  });
  const wellBucketWaterMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.1865, 0.1834, 0.02, 8)),
    wellBucketWaterMat
  );
  wellBucketWaterMesh.position.y = 0.115;
  wellBucketWaterMesh.visible = false;
  wellBucketGroup.add(wbBody, wbHoopTop, wbHoopBot, wbBail, wellBucketWaterMesh);
  waterWellGroup.add(wellBucketGroup);

  const wellProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.48, 2.35, 1.48)),
    hitProxyMat
  );
  wellProxy.position.y = 1.18;
  waterWellGroup.add(wellProxy);

  tagInteractable(waterWellGroup, 'water_well');
  root.add(waterWellGroup);
  interactableTargets.push(waterWellGroup);
  interactables.push({
    id: 'water_well',
    kind: 'water_well',
    label: 'Poço de Água',
    hint: '[E] Descer Balde',
    x: WELL_POS.x,
    y: wellBaseY + 1.05,
    z: WELL_POS.z,
    radius: 2.75,
  });

  const syncWaterWell = (
    bucketState: WellBucketState,
    crankAnimKind: 'none' | 'lowering' | 'raising' = 'none',
    crankAnimProgress = 0
  ) => {
    const inHand = bucketState === 'in_hand_full' || bucketState === 'in_hand_empty';
    const topBucketY = 0.96;
    const bottomBucketY = -0.82;
    let bucketY = topBucketY;
    let crankRotX = 0;

    if (crankAnimKind === 'lowering') {
      const s = crankAnimProgress * crankAnimProgress * (3 - 2 * crankAnimProgress);
      bucketY = THREE.MathUtils.lerp(topBucketY, bottomBucketY, s);
      crankRotX = s * Math.PI * 7;
    } else if (crankAnimKind === 'raising') {
      const s = crankAnimProgress * crankAnimProgress * (3 - 2 * crankAnimProgress);
      bucketY = THREE.MathUtils.lerp(bottomBucketY, topBucketY, s);
      crankRotX = (1 - s) * Math.PI * 7;
    } else if (bucketState === 'bottom_water') {
      bucketY = bottomBucketY;
      crankRotX = Math.PI * 7;
    }

    wellCrankPivot.rotation.x = crankRotX;
    wellBucketGroup.visible = !inHand;
    wellBucketGroup.position.y = bucketY;
    wellBucketWaterMesh.visible =
      bucketState === 'top_full' ||
      crankAnimKind === 'raising' ||
      (bucketState === 'bottom_water' &&
        (crankAnimKind !== 'lowering' || crankAnimProgress > 0.72));
    wellWaterRipple.visible =
      bucketState === 'bottom_water' ||
      (crankAnimKind === 'lowering' && crankAnimProgress > 0.72) ||
      (crankAnimKind === 'raising' && crankAnimProgress < 0.28);

    const ropeTopY = 1.72;
    const ropeEndY = inHand ? 1.22 : bucketY + 0.31;
    const ropeLen = Math.max(0.18, ropeTopY - ropeEndY);
    wellRopeMesh.scale.set(1, ropeLen, 1);
    wellRopeMesh.position.y = ropeEndY + ropeLen * 0.5;
  };
  syncWaterWell('top_empty');

  // 3C. Exterior PS1 Small Wooden Firewood Shed (East side of cabin)
  const woodShedBaseY = groundHeightAt(WOOD_SHED_POS.x, WOOD_SHED_POS.z);
  const woodShedGroup = new THREE.Group();
  woodShedGroup.position.set(WOOD_SHED_POS.x, woodShedBaseY, WOOD_SHED_POS.z);

  const shedFrameWoodMat = mats.makeMat({ color: 0x6f4726, map: mats.cabinWallMat.map });
  const shedDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.32, 0.1, 1.9)),
    mats.cabinWallMat
  );
  shedDeck.position.y = 0.05;
  woodShedGroup.add(shedDeck);

  // Corner support posts (taller along cabin wall -X, sloped down toward +X)
  for (const [px, pz, h] of [
    [-0.56, -0.84, 1.88],
    [-0.56, 0.84, 1.88],
    [0.56, -0.84, 1.46],
    [0.56, 0.84, 1.46],
  ] as const) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, h, 0.11)),
      shedFrameWoodMat
    );
    post.position.set(px, 0.08 + h * 0.5, pz);
    woodShedGroup.add(post);
  }

  // Horizontal side rails & slatted back wall
  for (const sz of [-0.84, 0.84]) {
    const sideRailLow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.16, 0.08, 0.07)),
      shedFrameWoodMat
    );
    sideRailLow.position.set(0, 0.58, sz);
    const sideRailMid = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.16, 0.08, 0.07)),
      shedFrameWoodMat
    );
    sideRailMid.position.set(0, 1.12, sz);
    woodShedGroup.add(sideRailLow, sideRailMid);
  }
  for (const by of [0.42, 0.78, 1.14, 1.48]) {
    const backSlat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.14, 1.72)),
      mats.cabinWallMat
    );
    backSlat.position.set(-0.56, by, 0);
    woodShedGroup.add(backSlat);
  }

  // Angled lean-to shingled roof
  const shedRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 0.11, 2.08)),
    mats.roofMat
  );
  shedRoof.position.set(0.02, 1.77, 0);
  shedRoof.rotation.z = -0.34;
  woodShedGroup.add(shedRoof);

  // Stacked firewood log slots (16 logs visible proportionally to stored sticks)
  const shedLogGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.082, 0.92, 6));
  const shedLogEndGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.93, 6));
  const shedLogCoreMat = mats.makeMat({ color: 0xc99c62, map: mats.cabinWallMat.map });
  const shedLogSlots: THREE.Group[] = [];
  for (let i = 0; i < MAX_WOOD_SHED_STICKS; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const logGroup = new THREE.Group();
    const barkMesh = new THREE.Mesh(shedLogGeo, mats.barkMat);
    barkMesh.rotation.z = Math.PI / 2;
    const cutEnds = new THREE.Mesh(shedLogEndGeo, shedLogCoreMat);
    cutEnds.rotation.z = Math.PI / 2;
    logGroup.add(barkMesh, cutEnds);
    const rowJitter = ((i * 37) % 5 - 2) * 0.014;
    logGroup.position.set(
      rowJitter,
      0.19 + row * 0.165,
      -0.54 + col * 0.36 + (row % 2) * 0.04
    );
    logGroup.rotation.y = ((i % 3) - 1) * 0.045;
    woodShedGroup.add(logGroup);
    shedLogSlots.push(logGroup);
  }

  const woodShedProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 1.72, 1.92)),
    hitProxyMat
  );
  woodShedProxy.position.y = 0.9;
  woodShedGroup.add(woodShedProxy);

  tagInteractable(woodShedGroup, 'wood_shed');
  root.add(woodShedGroup);
  interactableTargets.push(woodShedGroup);
  interactables.push({
    id: 'wood_shed',
    kind: 'wood_shed',
    label: 'Armazém de Madeira',
    hint: 'Armazém de Madeira',
    x: WOOD_SHED_POS.x,
    y: woodShedBaseY + 0.95,
    z: WOOD_SHED_POS.z,
    radius: 2.75,
  });

  const syncWoodShed = (shedSticks: number) => {
    const clamped = Math.max(0, Math.min(MAX_WOOD_SHED_STICKS, Math.floor(shedSticks)));
    for (let i = 0; i < shedLogSlots.length; i++) {
      shedLogSlots[i].visible = i < clamped;
    }
  };
  syncWoodShed(INITIAL_WOOD_SHED_STICKS);

  // 4. QUINTAL: Até 6 Canteiros de Plantas & Flores (2 iniciais + 4 desbloqueáveis progressivamente)
  const stemMatShared = mats.makeMat({ color: 0x3b7d54 });
  const petalMatShared = mats.makeMat({
    color: 0x73e2ff,
    emissive: 0x248fb8,
    emissiveIntensity: 1.15,
  });
  const capVidroMatShared = mats.makeMat({
    color: 0xc285ff,
    emissive: 0x7330cc,
    emissiveIntensity: 1.15,
  });
  const leafCinzaMatShared = mats.makeMat({
    color: 0xb2d8be,
    emissive: 0x3b594a,
    emissiveIntensity: 0.55,
  });
  const sproutMatShared = mats.makeMat({ color: 0x5ca65c });
  const moundMatShared = mats.makeMat({ color: 0x4d3424 });
  const campoBedPetalMat = mats.makeMat({
    color: 0xffe46b,
    emissive: 0x6b5314,
    emissiveIntensity: 0.55,
  });
  const campoBedCoreMat = mats.makeMat({ color: 0xd97324 });
  const florestaBedPetalMat = mats.makeMat({
    color: 0xe67be0,
    emissive: 0x5c1f63,
    emissiveIntensity: 0.72,
  });
  const florestaBedCoreMat = mats.makeMat({
    color: 0xffe0ff,
    emissive: 0xb85ad6,
    emissiveIntensity: 0.55,
  });
  const lotusBedPetalMat = mats.makeMat({
    color: 0xffa8cf,
    emissive: 0x6e2449,
    emissiveIntensity: 0.65,
  });
  const lotusBedPadMat = mats.makeMat({
    color: 0x357848,
    emissive: 0x122b1a,
    emissiveIntensity: 0.25,
  });
  const lockWoodMat = mats.makeMat({ color: 0x4a311d, map: mats.cabinWallMat.map });

  const BED_BUD_MATS: Record<PlantIngredientId, THREE.MeshLambertMaterial> = {
    flor_orvalho: petalMatShared,
    cogumelo_vidro: capVidroMatShared,
    folha_cinza: leafCinzaMatShared,
    flor_campo: campoBedPetalMat,
    flor_floresta: florestaBedPetalMat,
    flor_agua: lotusBedPetalMat,
  };

  const createSpeciesCluster = (species: PlantIngredientId): THREE.Group => {
    const grp = new THREE.Group();
    const offsets = [
      [-0.5, -0.22],
      [0.0, 0.18],
      [0.52, -0.15],
    ];
    if (species === 'flor_orvalho') {
      for (const [ox, oz] of offsets) {
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 5)), stemMatShared);
        stem.position.set(ox, 0.21, oz);
        const bloom = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), petalMatShared);
        bloom.position.set(ox, 0.46, oz);
        grp.add(stem, bloom);
      }
    } else if (species === 'cogumelo_vidro') {
      for (const [ox, oz] of offsets) {
        const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.28, 6)), mats.mushroomStemMat);
        stalk.position.set(ox, 0.14, oz);
        const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.24, 6)), capVidroMatShared);
        cap.position.set(ox, 0.34, oz);
        grp.add(stalk, cap);
      }
    } else if (species === 'folha_cinza') {
      for (const [ox, oz] of offsets) {
        const l1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.44, 0.06)), leafCinzaMatShared);
        l1.position.set(ox - 0.06, 0.2, oz);
        l1.rotation.z = 0.28;
        const l2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.42, 0.06)), leafCinzaMatShared);
        l2.position.set(ox + 0.07, 0.2, oz);
        l2.rotation.z = -0.32;
        grp.add(l1, l2);
      }
    } else if (species === 'flor_campo') {
      for (const [ox, oz] of offsets) {
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.042, 0.42, 5)), stemMatShared);
        stem.position.set(ox, 0.21, oz);
        const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.15, 0.065, 6)), campoBedPetalMat);
        head.position.set(ox, 0.43, oz);
        const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 6, 5)), campoBedCoreMat);
        core.position.set(ox, 0.46, oz);
        grp.add(stem, head, core);
      }
    } else if (species === 'flor_floresta') {
      for (const [ox, oz] of offsets) {
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.045, 0.46, 5)), stemMatShared);
        stem.position.set(ox, 0.23, oz);
        stem.rotation.z = ox * 0.14;
        const blossom = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.17, 0)), florestaBedPetalMat);
        blossom.position.set(ox, 0.47, oz);
        blossom.scale.set(1.15, 0.85, 1.15);
        const heart = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.085, 0)), florestaBedCoreMat);
        heart.position.set(ox, 0.5, oz);
        grp.add(stem, blossom, heart);
      }
    } else {
      // flor_agua cultivada em canteiro: 2 vitórias-régias compactas com lótus rosa florescendo
      const spots = [
        [-0.36, -0.1],
        [0.36, 0.1],
      ];
      for (const [ox, oz] of spots) {
        const pad = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.36, 0.34, 0.035, 8, 1, false, 0.2, Math.PI * 1.82)),
          lotusBedPadMat
        );
        pad.position.set(ox, 0.03, oz);
        grp.add(pad);
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.095, 0.22, 4)), lotusBedPetalMat);
          petal.position.set(ox + Math.cos(ang) * 0.09, 0.13, oz + Math.sin(ang) * 0.09);
          petal.rotation.z = -Math.cos(ang) * 0.52;
          petal.rotation.x = Math.sin(ang) * 0.52;
          grp.add(petal);
        }
        const center = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 6, 5)), campoBedPetalMat);
        center.position.set(ox, 0.14, oz);
        grp.add(center);
      }
    }
    return grp;
  };

  // Estágio intermediário (regado / em crescimento) distinto por espécie com caule e botão colorido
  const createGrowingBudCluster = (species: PlantIngredientId): THREE.Group => {
    const grp = new THREE.Group();
    const offsets = [
      [-0.45, -0.18],
      [0.0, 0.15],
      [0.46, -0.12],
    ];
    for (const [ox, oz] of offsets) {
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.042, 0.26, 5)), sproutMatShared);
      stem.position.set(ox, 0.13, oz);
      const bud = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.085, 0)), BED_BUD_MATS[species]);
      bud.position.set(ox, 0.28, oz);
      grp.add(stem, bud);
    }
    return grp;
  };

  const PLANTABLE_SPECIES_LIST: PlantIngredientId[] = [
    'flor_orvalho',
    'cogumelo_vidro',
    'folha_cinza',
    'flor_campo',
    'flor_floresta',
    'flor_agua',
  ];

  const buildPlantBed = (id: string, x: number, z: number) => {
    const gy = groundHeightAt(x, z);
    const bedGroup = new THREE.Group();
    bedGroup.position.set(x, gy, z);

    const boxFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.34, 1.4)), mats.cabinWallMat);
    boxFrame.position.y = 0.17;
    bedGroup.add(boxFrame);

    const soilMat = mats.makeMat({ color: 0x3b2c23, map: mats.terrainMat.map });
    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.08, 1.2)), soilMat);
    soil.position.y = 0.34;
    bedGroup.add(soil);

    // Tampa de tábuas e cadeado de latão exibida enquanto o canteiro estiver bloqueado
    const lockedCoverGroup = new THREE.Group();
    lockedCoverGroup.position.y = 0.4;
    for (const lz of [-0.34, 0, 0.34]) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.055, 0.26)), lockWoodMat);
      slat.position.set(0, 0, lz);
      lockedCoverGroup.add(slat);
    }
    const crossBrace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.075, 1.12)), mats.barkMat);
    crossBrace.position.y = 0.025;
    const padlockBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.2, 0.14)), mats.brassMat);
    padlockBody.position.set(0, 0.13, 0);
    lockedCoverGroup.add(crossBrace, padlockBody);
    bedGroup.add(lockedCoverGroup);

    const plantsRoot = new THREE.Group();
    plantsRoot.position.y = 0.38;

    // Estágio 1 (Seco / recém-plantado): montes de terra e brotos verdes baixos
    const sproutGroup = new THREE.Group();
    for (const [ox, oz] of [[-0.45, -0.18], [0, 0.15], [0.46, -0.12]]) {
      const mound = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 0.05, 6)), moundMatShared);
      mound.position.set(ox, 0.025, oz);
      const sprout = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.075, 0.19, 5)), sproutMatShared);
      sprout.position.set(ox, 0.11, oz);
      sproutGroup.add(mound, sprout);
    }
    plantsRoot.add(sproutGroup);

    // Estágio 2 (Regado / crescendo): caules e botões na cor da espécie
    const growingBudGroups = {} as Record<PlantIngredientId, THREE.Group>;
    // Estágio 3 (Maduro): agrupamento completo da espécie
    const speciesGroups = {} as Record<PlantIngredientId, THREE.Group>;
    for (const sp of PLANTABLE_SPECIES_LIST) {
      const growGrp = createGrowingBudCluster(sp);
      growGrp.visible = false;
      growingBudGroups[sp] = growGrp;
      plantsRoot.add(growGrp);

      const readyGrp = createSpeciesCluster(sp);
      readyGrp.visible = false;
      speciesGroups[sp] = readyGrp;
      plantsRoot.add(readyGrp);
    }

    bedGroup.add(plantsRoot);
    const bedHitProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.92, 1.45)), hitProxyMat);
    bedHitProxy.position.y = 0.46;
    bedGroup.add(bedHitProxy);
    tagInteractable(bedGroup, id);
    root.add(bedGroup);
    interactableTargets.push(bedGroup);

    const syncVisual = (status: GardenBedStatus) => {
      const unlocked = status.unlocked !== false;
      lockedCoverGroup.visible = !unlocked;
      plantsRoot.visible = unlocked;

      if (!unlocked) {
        soilMat.color.setHex(0x46362b);
        return;
      }

      if (status.watered) {
        soilMat.color.setHex(0x18141e);
      } else if (status.stage === 'planted_dry') {
        soilMat.color.setHex(0x523b2a);
      } else {
        soilMat.color.setHex(0x3b2c23);
      }

      const isDrySprout = status.stage === 'planted_dry';
      const isWateredGrowing = status.stage === 'growing';
      sproutGroup.visible = isDrySprout;
      if (isDrySprout) {
        const dryProgress = Math.max(
          0,
          Math.min(1, (GARDEN_DRY_GROWTH_DAYS - status.nightsRemaining) / Math.max(1, GARDEN_DRY_GROWTH_DAYS))
        );
        sproutGroup.scale.set(1, 0.72 + dryProgress * 0.48, 1);
      }

      const growProgress = Math.max(
        0,
        Math.min(1, (GARDEN_WATERED_GROWTH_DAYS - status.nightsRemaining) / Math.max(1, GARDEN_WATERED_GROWTH_DAYS))
      );

      for (const sp of PLANTABLE_SPECIES_LIST) {
        const showGrowing = isWateredGrowing && status.ingredientId === sp;
        growingBudGroups[sp].visible = showGrowing;
        if (showGrowing) {
          growingBudGroups[sp].scale.set(1, 0.78 + growProgress * 0.32, 1);
        }
        speciesGroups[sp].visible = status.stage === 'ready' && status.ingredientId === sp;
      }
    };

    plantBeds.set(id, { id, syncVisual });
    interactables.push({
      id,
      kind: 'plant_bed',
      label: 'Canteiro do Quintal',
      hint: '[E] Interagir com Canteiro',
      x,
      y: gy + 0.5,
      z,
      radius: 2.75,
    });
  };

  buildPlantBed('bed-orvalho', -4.2, 6.4);
  buildPlantBed('bed-vidro', 4.2, 6.4);
  buildPlantBed('bed-cinza', -4.6, 9.8);
  buildPlantBed('bed-livre', 4.6, 9.8);
  buildPlantBed('bed-campo', -7.1, 6.6);
  buildPlantBed('bed-agua', 7.1, 6.6);

  // 4B. WILD FOREST PLANTS (Perto do quintal e ao longo das estradas longas para replantar nos canteiros)
  const wildConfigs: Array<{ id: string; species: PlantIngredientId; label: string; x: number; z: number }> = [
    { id: 'wild-1', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -3.8, z: 12.6 },
    { id: 'wild-2', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: 4.1, z: 13.4 },
    { id: 'wild-3', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: -5.4, z: 17.5 },
    { id: 'wild-4', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: 7.2, z: 20.5 },
    { id: 'wild-5', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: -9.5, z: 24.0 },
    { id: 'wild-6', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 10.0, z: 30.0 },
    { id: 'wild-7', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -115, z: 98 },
    { id: 'wild-8', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: -172, z: 158 },
    { id: 'wild-9', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: -272, z: 202 },
    { id: 'wild-10', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: 122, z: 96 },
    { id: 'wild-11', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: 188, z: 166 },
    { id: 'wild-12', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 274, z: 262 },
    { id: 'wild-13', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -28, z: 94 },
    { id: 'wild-14', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: -62, z: 252 },
    { id: 'wild-15', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 32, z: 376 },
  ];

  for (const wc of wildConfigs) {
    const gy = groundHeightAt(wc.x, wc.z);
    const wg = new THREE.Group();
    wg.position.set(wc.x, gy, wc.z);
    const cluster = createSpeciesCluster(wc.species);
    cluster.scale.setScalar(0.85);
    wg.add(cluster);
    const wProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.1, 1.4)), hitProxyMat);
    wProxy.position.y = 0.45;
    wg.add(wProxy);
    tagInteractable(wg, wc.id);
    root.add(wg);
    interactableTargets.push(wg);
    wildPlants.set(wc.id, {
      id: wc.id,
      ingredientId: wc.species,
      label: wc.label,
      group: wg,
      harvested: false,
    });
    interactables.push({
      id: wc.id,
      kind: 'wild_plant',
      label: wc.label,
      hint: `[E] ${wc.label.toUpperCase()}`,
      x: wc.x,
      y: gy + 0.45,
      z: wc.z,
      radius: 2.75,
      ingredientId: wc.species,
    });
  }

  // 4C. FLORES DE BIOMA COLETÁVEIS (Campo, Floresta e Água) para novas receitas alquímicas
  const campoPetalMat = mats.makeMat({
    color: 0xffe46b,
    emissive: 0x6b5314,
    emissiveIntensity: 0.45,
  });
  const campoCoreMat = mats.makeMat({ color: 0xd97324 });
  const florestaPetalMat = mats.makeMat({
    color: 0xe67be0,
    emissive: 0x5c1f63,
    emissiveIntensity: 0.65,
  });
  const florestaCoreMat = mats.makeMat({
    color: 0xffe0ff,
    emissive: 0xb85ad6,
    emissiveIntensity: 0.55,
  });
  const lotusPetalMat = mats.makeMat({
    color: 0xffa8cf,
    emissive: 0x6e2449,
    emissiveIntensity: 0.55,
  });
  const lotusPadMat = mats.makeMat({
    color: 0x357848,
    emissive: 0x122b1a,
    emissiveIntensity: 0.25,
  });

  const createWildFlowerCluster = (flowerId: FlowerIngredientId): THREE.Group => {
    const grp = new THREE.Group();
    if (flowerId === 'flor_campo') {
      const spots = [
        [-0.32, -0.18, 1.0],
        [0.05, 0.16, 1.15],
        [0.36, -0.1, 0.92],
      ];
      for (const [ox, oz, sc] of spots) {
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.38 * sc, 5)), stemMatShared);
        stem.position.set(ox, 0.19 * sc, oz);
        const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18 * sc, 0.14 * sc, 0.06, 6)), campoPetalMat);
        head.position.set(ox, 0.39 * sc, oz);
        const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07 * sc, 6, 5)), campoCoreMat);
        core.position.set(ox, 0.42 * sc, oz);
        grp.add(stem, head, core);
      }
    } else if (flowerId === 'flor_floresta') {
      const spots = [
        [-0.28, -0.14, 1.0],
        [0.14, 0.18, 1.12],
        [0.32, -0.2, 0.95],
      ];
      for (const [ox, oz, sc] of spots) {
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.045, 0.44 * sc, 5)), stemMatShared);
        stem.position.set(ox, 0.22 * sc, oz);
        stem.rotation.z = ox * 0.18;
        const blossom = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16 * sc, 0)), florestaPetalMat);
        blossom.position.set(ox, 0.45 * sc, oz);
        blossom.scale.set(1.15, 0.85, 1.15);
        const heart = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08 * sc, 0)), florestaCoreMat);
        heart.position.set(ox, 0.48 * sc, oz);
        grp.add(stem, blossom, heart);
      }
    } else {
      // flor_agua: vitória-régia compacta com lótus rosa em camadas sobre a lâmina d'água
      const pad = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.46, 0.44, 0.035, 10, 1, false, 0.2, Math.PI * 1.85)),
        lotusPadMat
      );
      pad.position.set(0, 0.02, 0);
      grp.add(pad);
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.24, 4)), lotusPetalMat);
        petal.position.set(Math.cos(ang) * 0.11, 0.13, Math.sin(ang) * 0.11);
        petal.rotation.z = -Math.cos(ang) * 0.55;
        petal.rotation.x = Math.sin(ang) * 0.55;
        grp.add(petal);
      }
      const center = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 6, 5)), campoPetalMat);
      center.position.set(0, 0.14, 0);
      grp.add(center);
    }
    return grp;
  };

  const landFlowerConfigs: Array<{
    id: string;
    species: 'flor_campo' | 'flor_floresta';
    label: string;
    x: number;
    z: number;
  }> = [
    // Flores do Campo (áreas abertas próximas às trilhas e clareiras ensolaradas)
    { id: 'flower-campo-1', species: 'flor_campo', label: 'Flor do Campo', x: -8.8, z: 12.2 },
    { id: 'flower-campo-2', species: 'flor_campo', label: 'Flor do Campo', x: 7.4, z: 15.8 },
    { id: 'flower-campo-3', species: 'flor_campo', label: 'Flor do Campo', x: -6.5, z: 27.5 },
    { id: 'flower-campo-4', species: 'flor_campo', label: 'Flor do Campo', x: 6.2, z: 38.0 },
    { id: 'flower-campo-5', species: 'flor_campo', label: 'Flor do Campo', x: -42.0, z: 66.0 },
    { id: 'flower-campo-6', species: 'flor_campo', label: 'Flor do Campo', x: 48.0, z: 62.0 },
    { id: 'flower-campo-7', species: 'flor_campo', label: 'Flor do Campo', x: -98.0, z: 82.0 },
    { id: 'flower-campo-8', species: 'flor_campo', label: 'Flor do Campo', x: 102.0, z: 78.0 },
    // Orquídeas da Mata (clareiras arborizadas ao longo das rotas)
    { id: 'flower-mata-1', species: 'flor_floresta', label: 'Orquídea da Mata', x: -16.5, z: 34.0 },
    { id: 'flower-mata-2', species: 'flor_floresta', label: 'Orquídea da Mata', x: -34.0, z: 108.0 },
    { id: 'flower-mata-3', species: 'flor_floresta', label: 'Orquídea da Mata', x: 38.0, z: 112.0 },
    { id: 'flower-mata-4', species: 'flor_floresta', label: 'Orquídea da Mata', x: -156.0, z: 146.0 },
    { id: 'flower-mata-5', species: 'flor_floresta', label: 'Orquídea da Mata', x: 172.0, z: 148.0 },
    { id: 'flower-mata-6', species: 'flor_floresta', label: 'Orquídea da Mata', x: -46.0, z: 232.0 },
    { id: 'flower-mata-7', species: 'flor_floresta', label: 'Orquídea da Mata', x: 248.0, z: 238.0 },
    { id: 'flower-mata-8', species: 'flor_floresta', label: 'Orquídea da Mata', x: -252.0, z: 244.0 },
  ];

  for (const fc of landFlowerConfigs) {
    if (sampleLakeStateAt(fc.x, fc.z).inLake) continue;
    const gy = groundHeightAt(fc.x, fc.z);
    const fg = new THREE.Group();
    fg.position.set(fc.x, gy, fc.z);
    const cluster = createWildFlowerCluster(fc.species);
    fg.add(cluster);
    const fProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 1.05, 1.35)), hitProxyMat);
    fProxy.position.y = 0.42;
    fg.add(fProxy);
    tagInteractable(fg, fc.id);
    root.add(fg);
    interactableTargets.push(fg);
    wildPlants.set(fc.id, {
      id: fc.id,
      ingredientId: fc.species,
      label: fc.label,
      group: fg,
      harvested: false,
    });
    interactables.push({
      id: fc.id,
      kind: 'wild_plant',
      label: fc.label,
      hint: `[E] ${fc.label.toUpperCase()}`,
      x: fc.x,
      y: gy + 0.42,
      z: fc.z,
      radius: 2.75,
      ingredientId: fc.species,
    });
  }

  // Lótus d'Água coletáveis nos lagos (Lago da Cabana + lagos da floresta)
  FOREST_LAKES.forEach((lake, lakeIdx) => {
    const angles = [0.65, 2.75, 4.45];
    const perLakeCount = lakeIdx === 0 ? 3 : 2;
    for (let i = 0; i < perLakeCount; i++) {
      const ang = angles[i % angles.length] + lakeIdx * 0.4;
      const shoreR = lakeShoreRadiusAtAngle(lake, ang);
      const r = shoreR * (0.58 + i * 0.11);
      const fx = lake.x + Math.cos(ang) * r;
      const fz = lake.z + Math.sin(ang) * r;
      const sample = sampleLakeStateAt(fx, fz);
      if (!sample.inLake) continue;

      const fid = `flower-agua-${lake.id}-${i + 1}`;
      const fg = new THREE.Group();
      fg.position.set(fx, lake.waterLevel + 0.025, fz);
      fg.add(createWildFlowerCluster('flor_agua'));
      const fProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 1.0, 1.45)), hitProxyMat);
      fProxy.position.y = 0.36;
      fg.add(fProxy);
      tagInteractable(fg, fid);
      root.add(fg);
      interactableTargets.push(fg);
      wildPlants.set(fid, {
        id: fid,
        ingredientId: 'flor_agua',
        label: "Lótus d'Água",
        group: fg,
        harvested: false,
      });
      interactables.push({
        id: fid,
        kind: 'wild_plant',
        label: "Lótus d'Água",
        hint: "[E] LÓTUS D'ÁGUA",
        x: fx,
        y: lake.waterLevel + 0.35,
        z: fz,
        radius: 3.0,
        ingredientId: 'flor_agua',
      });
    }
  });

  // 4D. GRAVETOS COLETÁVEIS NA FLORESTA E AO REDOR DA CABANA (Visíveis e abundantes para a Lareira e Armazém de Madeira)
  const forestStickSpawns = generateForestStickSpawns(5150);
  const forestStickBarkMat = mats.makeMat({
    color: 0xa46f40,
    emissive: 0x3b220c,
    emissiveIntensity: 0.44,
    map: mats.cabinWallMat.map,
  });
  const forestStickHighlightMat = mats.makeMat({
    color: 0xe2b87d,
    emissive: 0x623f18,
    emissiveIntensity: 0.58,
    map: mats.cabinWallMat.map,
  });
  const forestStickCutEndMat = mats.makeMat({
    color: 0xf4dfb4,
    emissive: 0x735224,
    emissiveIntensity: 0.65,
  });
  const forestStickMainGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.074, 1.02, 5));
  const forestStickForkGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.054, 0.68, 5));
  const forestStickEndCapGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.035, 5));
  const forestStickHitGeo = trackGeo(new THREE.BoxGeometry(1.38, 0.96, 1.38));
  const forestStickEntries = new Map<
    string,
    { id: string; group: THREE.Group; interactable: InteractableInfo }
  >();

  for (const sp of forestStickSpawns) {
    const gy = groundHeightAt(sp.x, sp.z);
    const sg = new THREE.Group();
    sg.position.set(sp.x, gy + 0.08, sp.z);
    sg.rotation.y = sp.rotY;

    const mainTwig = new THREE.Mesh(forestStickMainGeo, forestStickBarkMat);
    mainTwig.rotation.z = Math.PI / 2 - 0.12;
    mainTwig.position.set(0, 0.06, 0);

    // Pale freshly-snapped wood tip for instant silhouette clarity on mossy terrain
    const cutTip = new THREE.Mesh(forestStickEndCapGeo, forestStickCutEndMat);
    cutTip.rotation.z = Math.PI / 2 - 0.12;
    cutTip.position.set(0.51, 0.12, 0);

    // Propped-up crossed golden-tan branch so the cluster rises cleanly above grass
    const forkTwig = new THREE.Mesh(forestStickForkGeo, forestStickHighlightMat);
    forkTwig.rotation.z = Math.PI / 2 - 0.42;
    forkTwig.rotation.y = 0.66;
    forkTwig.position.set(0.06, 0.15, 0.1);
    sg.add(mainTwig, cutTip, forkTwig);

    const extraTwig = new THREE.Mesh(
      forestStickForkGeo,
      sp.variant === 2 ? forestStickHighlightMat : forestStickBarkMat
    );
    extraTwig.rotation.z = Math.PI / 2 + 0.28;
    extraTwig.rotation.y = -0.82;
    extraTwig.position.set(-0.12, 0.11, -0.11);
    sg.add(extraTwig);

    const sProxy = new THREE.Mesh(forestStickHitGeo, hitProxyMat);
    sProxy.position.y = 0.36;
    sg.add(sProxy);

    tagInteractable(sg, sp.id);
    root.add(sg);
    interactableTargets.push(sg);

    const stickInfo: InteractableInfo = {
      id: sp.id,
      kind: 'forest_stick',
      label: 'Graveto da Floresta',
      hint: '[E] GRAVETO',
      x: sp.x,
      y: gy + 0.34,
      z: sp.z,
      radius: 3.0,
    };
    interactables.push(stickInfo);
    forestStickEntries.set(sp.id, { id: sp.id, group: sg, interactable: stickInfo });
  }

  const syncForestSticks = (harvestedIds: ReadonlyArray<string> | ReadonlySet<string>) => {
    const harvestedSet =
      harvestedIds instanceof Set ? harvestedIds : new Set(harvestedIds);
    forestStickEntries.forEach((entry) => {
      const hidden = harvestedSet.has(entry.id);
      entry.group.visible = !hidden;
      entry.interactable.y = hidden ? -90 : groundHeightAt(entry.interactable.x, entry.interactable.z) + 0.3;
    });
  };

  // 5. Daytime forest wildlife is spawned after tree placement (step 7C) so animals stay strictly in safe forest clearings away from cabin walls and trunks.

  // 6. Lagos Batimétricos (Margens Rasas -> Centro Fundo), Vitórias-Régias e Flores Aquáticas
  const pierY = groundHeightAt(PIER_CENTER.x, PIER_CENTER.z);

  const buildLakeBedGeo = (lake: (typeof FOREST_LAKES)[number]) => {
    const rings = 16;
    const segs = 28;
    const positions: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const cShallow = new THREE.Color(0x989778);
    const cMid = new THREE.Color(0x405b57);
    const cDeep = new THREE.Color(0x132030);
    const tmpCol = new THREE.Color();

    // Centro do leito
    const cy = groundHeightAt(lake.x, lake.z);
    positions.push(lake.x, cy, lake.z);
    uvs.push(0.5, 0.5);
    colors.push(cDeep.r, cDeep.g, cDeep.b);

    for (let r = 1; r <= rings; r++) {
      const tNorm = r / rings;
      const radialFrac = tNorm <= 0.85 ? (tNorm / 0.85) * 1.0 : 1.0 + ((tNorm - 0.85) / 0.15) * 0.18;
      for (let s = 0; s < segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const shoreR = lakeShoreRadiusAtAngle(lake, theta);
        const rad = shoreR * radialFrac;
        const wx = lake.x + Math.cos(theta) * rad;
        const wz = lake.z + Math.sin(theta) * rad;
        const wy = groundHeightAt(wx, wz) - (radialFrac <= 1.0 ? 0.01 : 0.04);
        positions.push(wx, wy, wz);
        uvs.push(0.5 + Math.cos(theta) * radialFrac * 0.5, 0.5 + Math.sin(theta) * radialFrac * 0.5);
        const depthNorm =
          radialFrac >= 1.0
            ? 0
            : Math.min(1, lakeDepthAtNormalizedRadius(lake, radialFrac, wx, wz) / lake.maxDepth);
        if (depthNorm < 0.45) {
          tmpCol.copy(cShallow).lerp(cMid, depthNorm / 0.45);
        } else {
          tmpCol.copy(cMid).lerp(cDeep, (depthNorm - 0.45) / 0.55);
        }
        colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }

    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      indices.push(0, 1 + next, 1 + s);
    }
    for (let r = 1; r < rings; r++) {
      const rowA = 1 + (r - 1) * segs;
      const rowB = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const next = (s + 1) % segs;
        indices.push(rowA + s, rowA + next, rowB + next);
        indices.push(rowA + s, rowB + next, rowB + s);
      }
    }

    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const buildLakeWaterGeo = (lake: (typeof FOREST_LAKES)[number]) => {
    const rings = 14;
    const segs = 28;
    const positions: number[] = [];
    const uvs: number[] = [];
    const depths: number[] = [];
    const indices: number[] = [];

    positions.push(lake.x, lake.waterLevel, lake.z);
    uvs.push(0.5, 0.5);
    depths.push(1.0);

    for (let r = 1; r <= rings; r++) {
      const radialFrac = r / rings;
      for (let s = 0; s < segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const shoreR = lakeShoreRadiusAtAngle(lake, theta);
        const rad = shoreR * radialFrac;
        const wx = lake.x + Math.cos(theta) * rad;
        const wz = lake.z + Math.sin(theta) * rad;
        positions.push(wx, lake.waterLevel, wz);
        uvs.push(0.5 + Math.cos(theta) * radialFrac * 0.5, 0.5 + Math.sin(theta) * radialFrac * 0.5);
        const depthNorm =
          radialFrac >= 0.99
            ? 0
            : Math.min(1, lakeDepthAtNormalizedRadius(lake, radialFrac, wx, wz) / lake.maxDepth);
        depths.push(depthNorm);
      }
    }

    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      indices.push(0, 1 + next, 1 + s);
    }
    for (let r = 1; r < rings; r++) {
      const rowA = 1 + (r - 1) * segs;
      const rowB = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const next = (s + 1) % segs;
        indices.push(rowA + s, rowA + next, rowB + next);
        indices.push(rowA + s, rowB + next, rowB + s);
      }
    }

    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('aWaterDepth', new THREE.Float32BufferAttribute(depths, 1));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  for (const lake of FOREST_LAKES) {
    const bedMesh = new THREE.Mesh(buildLakeBedGeo(lake), mats.lakeBedMat);
    bedMesh.renderOrder = 1;
    root.add(bedMesh);
    groundSurfaceTargets.push(bedMesh);

    const waterMesh = new THREE.Mesh(buildLakeWaterGeo(lake), mats.lakeWaterMat);
    waterMesh.renderOrder = 2;
    root.add(waterMesh);
  }

  // Clareira das Três Chaves (santuário central da floresta: água parada escura, raízes retorcidas, altar com 3 fechaduras, névoa das rachaduras e esporos)
  const clearingGroup = new THREE.Group();
  clearingGroup.position.set(THREE_KEYS_CLEARING.x, 0, THREE_KEYS_CLEARING.z);

  // Dark lake bed & calm reflective dark water ring around the central altar island
  const clearingBedMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(THREE_KEYS_CLEARING.waterRadius + 0.35, 28)),
    mats.lakeBedMat
  );
  clearingBedMesh.rotation.x = -Math.PI / 2;
  clearingBedMesh.position.y = THREE_KEYS_CLEARING.poolBedY;
  clearingBedMesh.renderOrder = 1;
  clearingGroup.add(clearingBedMesh);
  groundSurfaceTargets.push(clearingBedMesh);

  const clearingWaterMesh = new THREE.Mesh(
    trackGeo(
      new THREE.RingGeometry(
        THREE_KEYS_CLEARING.islandRadius - 0.12,
        THREE_KEYS_CLEARING.waterRadius,
        32
      )
    ),
    mats.darkMirrorWaterMat
  );
  clearingWaterMesh.rotation.x = -Math.PI / 2;
  clearingWaterMesh.position.y = THREE_KEYS_CLEARING.waterLevel;
  clearingWaterMesh.renderOrder = 2;
  clearingGroup.add(clearingWaterMesh);

  // Low stepping stones from South edge across the shallow still water to the central island
  for (let s = 0; s < 5; s++) {
    const sz = THREE_KEYS_CLEARING.islandRadius + 1.0 + s * 1.32;
    const sx = Math.sin(s * 1.3) * 0.42;
    const stepStone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.24, 7)),
      mats.wetStoneMat
    );
    stepStone.position.set(sx, THREE_KEYS_CLEARING.waterLevel - 0.02, sz);
    stepStone.rotation.y = s * 0.9;
    clearingGroup.add(stepStone);
  }

  // Central carved stone island & weathered circular altar with 3 recessed keyholes/locks
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, THREE_KEYS_CLEARING.islandY, 0);
  const islandCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(THREE_KEYS_CLEARING.islandRadius * 0.92, THREE_KEYS_CLEARING.islandRadius, 0.24, 14)),
    mats.wetStoneMat
  );
  islandCap.position.y = -0.06;
  const plinthA = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.36, 1.54, 0.28, 12)),
    mats.mossStatueMat
  );
  plinthA.position.y = 0.14;
  const altarShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.96, 1.12, 0.92, 12)),
    mats.stoneMat
  );
  altarShaft.position.y = 0.72;
  const carvedRingGroove = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.02, 0.06, 5, 14)),
    mats.mossStatueMat
  );
  carvedRingGroove.rotation.x = Math.PI / 2;
  carvedRingGroove.position.y = 0.72;
  const altarTopSlab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.26, 1.16, 0.26, 14)),
    mats.wetStoneMat
  );
  altarTopSlab.position.y = 1.28;
  const topCarvedSeal = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.045, 5, 12)),
    mats.brassMat
  );
  topCarvedSeal.rotation.x = Math.PI / 2;
  topCarvedSeal.position.y = 1.42;
  altarGroup.add(islandCap, plinthA, altarShaft, carvedRingGroove, altarTopSlab, topCarvedSeal);

  // 3 distinct carved lock recesses & keyholes around the circular altar
  const lockPlateMat = mats.makeMat({ color: 0x3b2c20 });
  const keyholeSlotMat = mats.makeMat({ color: 0x09080c });
  for (let k = 0; k < 3; k++) {
    const ang = -Math.PI * 0.5 + (k - 1) * ((Math.PI * 2) / 3);
    const lockGroup = new THREE.Group();
    lockGroup.position.set(Math.cos(ang) * 1.05, 0.88, Math.sin(ang) * 1.05);
    lockGroup.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));

    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.42, 0.14)), mats.brassMat);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.34, 0.16)), lockPlateMat);
    const keyCircle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 8)),
      keyholeSlotMat
    );
    keyCircle.rotation.x = Math.PI / 2;
    keyCircle.position.y = 0.055;
    const keySlit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.13, 0.18)), keyholeSlotMat);
    keySlit.position.y = -0.035;
    lockGroup.add(plate, frame, keyCircle, keySlit);
    altarGroup.add(lockGroup);
  }
  clearingGroup.add(altarGroup);

  // Twisted weeping-willow roots emerging from clearing banks and dipping into the dark still water
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * Math.PI * 2 + 0.25;
    const outerR = 13.6 + (r % 2) * 1.4;
    const bankR = 9.8;
    const tipR = 6.2 + (r % 3) * 0.7;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang - 0.08) * outerR, 1.85 + (r % 2) * 0.55, Math.sin(ang - 0.08) * outerR),
      new THREE.Vector3(Math.cos(ang) * (outerR * 0.86), 0.78, Math.sin(ang) * (outerR * 0.86)),
      new THREE.Vector3(Math.cos(ang + 0.07) * bankR, 0.52, Math.sin(ang + 0.07) * bankR),
      new THREE.Vector3(Math.cos(ang - 0.04) * tipR, THREE_KEYS_CLEARING.poolBedY + 0.04, Math.sin(ang - 0.04) * tipR),
    ]);
    const rootMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(rootCurve, 12, 0.34 + (r % 2) * 0.09, 6, false)),
      mats.willowRootMat
    );
    clearingGroup.add(rootMesh);
  }

  // Ground fissures around the clearing banks emitting denser mist & glowing spores
  const crackDarkMat = mats.makeMat({ color: 0x0b0d12 });
  const clearingMistSprites: Array<{
    sprite: THREE.Sprite;
    baseY: number;
    baseScaleX: number;
    phase: number;
  }> = [];
  const makeClearingSoftTex = (): THREE.Texture | null => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,0.9)');
      grad.addColorStop(0.5, 'rgba(215,235,248,0.42)');
      grad.addColorStop(1, 'rgba(215,235,248,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    textures.push(tex);
    return tex;
  };
  const clearingSoftTex = makeClearingSoftTex();

  for (let c = 0; c < 7; c++) {
    const ang = (c / 7) * Math.PI * 2 + 0.55;
    const dist = 10.6 + (c % 2) * 1.4;
    const fx = Math.cos(ang) * dist;
    const fz = Math.sin(ang) * dist;
    const fissure = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.06, 2.8 + (c % 3) * 0.65)),
      crackDarkMat
    );
    fissure.position.set(fx, THREE_KEYS_CLEARING.bankY + 0.02, fz);
    fissure.rotation.y = ang + 0.35;
    clearingGroup.add(fissure);

    if (clearingSoftTex) {
      const mistMat = trackMat(
        new THREE.SpriteMaterial({
          map: clearingSoftTex,
          color: 0xa6c4d9,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      );
      const mist = new THREE.Sprite(mistMat);
      mist.position.set(fx, THREE_KEYS_CLEARING.bankY + 0.65, fz);
      mist.scale.set(4.6, 1.85, 1);
      clearingGroup.add(mist);
      clearingMistSprites.push({
        sprite: mist,
        baseY: THREE_KEYS_CLEARING.bankY + 0.65,
        baseScaleX: 4.6,
        phase: c * 0.95,
      });
    }
  }

  // Low surface mist patches hugging the still dark water
  if (clearingSoftTex) {
    for (let m = 0; m < 6; m++) {
      const ang = (m / 6) * Math.PI * 2;
      const mx = Math.cos(ang) * 5.8;
      const mz = Math.sin(ang) * 5.8;
      const mistMat = trackMat(
        new THREE.SpriteMaterial({
          map: clearingSoftTex,
          color: 0x9bbbd4,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      );
      const mist = new THREE.Sprite(mistMat);
      mist.position.set(mx, THREE_KEYS_CLEARING.waterLevel + 0.45, mz);
      mist.scale.set(5.8, 1.65, 1);
      clearingGroup.add(mist);
      clearingMistSprites.push({
        sprite: mist,
        baseY: THREE_KEYS_CLEARING.waterLevel + 0.45,
        baseScaleX: 5.8,
        phase: m * 1.15 + 0.5,
      });
    }
  }

  // Floating glowing spores rising from ground cracks & water surface
  const CLEARING_SPORE_COUNT = 92;
  const clearingSporeAnchors = new Float32Array(CLEARING_SPORE_COUNT * 3);
  const clearingSporePositions = new Float32Array(CLEARING_SPORE_COUNT * 3);
  const clearingSporeCols = new Float32Array(CLEARING_SPORE_COUNT * 3);
  const clearingTmpColor = new THREE.Color();
  for (let i = 0; i < CLEARING_SPORE_COUNT; i++) {
    const ang = i * 2.39996;
    const rad = 2.6 + ((i * 17) % 120) * 0.095;
    const sx = Math.cos(ang) * rad;
    const sy = 0.45 + ((i * 11) % 34) * 0.08;
    const sz = Math.sin(ang) * rad;
    clearingSporeAnchors[i * 3] = sx;
    clearingSporeAnchors[i * 3 + 1] = sy;
    clearingSporeAnchors[i * 3 + 2] = sz;
    clearingSporePositions[i * 3] = sx;
    clearingSporePositions[i * 3 + 1] = sy;
    clearingSporePositions[i * 3 + 2] = sz;
    clearingTmpColor.setHex(i % 3 === 0 ? 0x7ef7e6 : i % 3 === 1 ? 0xb48eff : 0x9ce3ff);
    clearingSporeCols[i * 3] = clearingTmpColor.r;
    clearingSporeCols[i * 3 + 1] = clearingTmpColor.g;
    clearingSporeCols[i * 3 + 2] = clearingTmpColor.b;
  }
  const clearingSporeGeo = trackGeo(new THREE.BufferGeometry());
  clearingSporeGeo.setAttribute('position', new THREE.BufferAttribute(clearingSporePositions, 3));
  clearingSporeGeo.setAttribute('color', new THREE.BufferAttribute(clearingSporeCols, 3));
  const clearingSporeMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.2,
      map: clearingSoftTex ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: true,
    })
  );
  const clearingSporesPoints = new THREE.Points(clearingSporeGeo, clearingSporeMat);
  clearingSporesPoints.frustumCulled = false;
  clearingGroup.add(clearingSporesPoints);

  const clearingLight = new THREE.PointLight(0x7cd8e8, 2.2, 18, 1.35);
  clearingLight.position.set(0, 2.4, 0);
  clearingGroup.add(clearingLight);
  ambientLights.push(clearingLight);
  root.add(clearingGroup);

  // Vitórias-régias instanciadas (com recorte em V e borda levemente erguida)
  const lilyGeo = trackGeo(new THREE.CylinderGeometry(1.0, 0.96, 0.04, 13, 1, false, 0.22, Math.PI * 1.84));
  lilyGeo.translate(0, 0.015, 0);
  const lilyPadsInstanced = new THREE.InstancedMesh(
    lilyGeo,
    mats.lilyPadMat,
    Math.max(1, LAKE_AQUATIC_FLORA.lilyPads.length)
  );
  const aqDummy = new THREE.Object3D();
  const aqColor = new THREE.Color();
  LAKE_AQUATIC_FLORA.lilyPads.forEach((pad, idx) => {
    aqDummy.position.set(pad.x, pad.y, pad.z);
    aqDummy.rotation.set(0, pad.rotY, 0);
    aqDummy.scale.set(pad.radius, 1, pad.radius);
    aqDummy.updateMatrix();
    lilyPadsInstanced.setMatrixAt(idx, aqDummy.matrix);
    const greenVar = 0.85 + ((idx * 17) % 10) * 0.025;
    aqColor.setRGB(greenVar * 0.88, greenVar * 1.05, greenVar * 0.9);
    lilyPadsInstanced.setColorAt(idx, aqColor);
  });
  lilyPadsInstanced.computeBoundingSphere();
  lilyPadsInstanced.renderOrder = 3;
  root.add(lilyPadsInstanced);

  // Flores aquáticas (lótus / ninfeias) instanciadas sobre vitórias-régias e águas calmas
  const ensureColorGeo = (geo: THREE.BufferGeometry, r: number, g: number, b: number) => {
    const pos = geo.attributes.position;
    if (!geo.attributes.uv) {
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
    }
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      cols[i * 3] = r;
      cols[i * 3 + 1] = g;
      cols[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    return geo;
  };

  const lotusParts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 6; p++) {
    const petal = new THREE.ConeGeometry(0.085, 0.24, 4);
    petal.rotateX(Math.PI * 0.34);
    petal.translate(0, 0.07, 0.12);
    petal.rotateY((p / 6) * Math.PI * 2);
    lotusParts.push(ensureColorGeo(petal, 1, 1, 1));
  }
  for (let p = 0; p < 5; p++) {
    const inner = new THREE.ConeGeometry(0.06, 0.19, 4);
    inner.rotateX(Math.PI * 0.16);
    inner.translate(0, 0.1, 0.055);
    inner.rotateY((p / 5) * Math.PI * 2 + 0.32);
    lotusParts.push(ensureColorGeo(inner, 1, 0.96, 0.98));
  }
  const lotusCore = new THREE.DodecahedronGeometry(0.055, 0);
  lotusCore.translate(0, 0.085, 0);
  lotusParts.push(ensureColorGeo(lotusCore, 1.0, 0.85, 0.28));
  const lotusGeo = trackGeo(mergeCompatibleGeometries(lotusParts));
  lotusParts.forEach((p) => p.dispose());

  const aquaticFlowersInstanced = new THREE.InstancedMesh(
    lotusGeo,
    mats.aquaticFlowerMat,
    Math.max(1, LAKE_AQUATIC_FLORA.aquaticFlowers.length)
  );
  LAKE_AQUATIC_FLORA.aquaticFlowers.forEach((af, idx) => {
    aqDummy.position.set(af.x, af.y, af.z);
    aqDummy.rotation.set(0, af.rotY, 0);
    aqDummy.scale.setScalar(af.scale);
    aqDummy.updateMatrix();
    aquaticFlowersInstanced.setMatrixAt(idx, aqDummy.matrix);
    aqColor.setHex(af.tintHex);
    aquaticFlowersInstanced.setColorAt(idx, aqColor);
  });
  aquaticFlowersInstanced.computeBoundingSphere();
  aquaticFlowersInstanced.renderOrder = 4;
  root.add(aquaticFlowersInstanced);

  const pierGroup = new THREE.Group();
  pierGroup.position.set(PIER_CENTER.x, pierY, PIER_CENTER.z);

  const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.22, 6.2)), mats.cabinWallMat);
  deck.position.set(0, 0.42, 0);
  pierGroup.add(deck);
  groundSurfaceTargets.push(deck);

  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.1, 6));
  for (const px of [-1.4, 1.4]) {
    for (const pz of [-2.4, 0, 2.4]) {
      const piling = new THREE.Mesh(pilingGeo, mats.barkMat);
      piling.position.set(px, 0.25, pz);
      pierGroup.add(piling);
    }
  }

  const pierLight = new THREE.PointLight(0xff9b42, 2.0, 10.5, 1.7);
  pierLight.position.set(1.35, 2.0, -1.8);
  pierGroup.add(pierLight);
  ambientLights.push(pierLight);

  const pierPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.0, 0.18)), mats.barkMat);
  pierPost.position.set(1.35, 1.3, -1.8);
  pierGroup.add(pierPost);

  const pierBulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.3, 0.24)), mats.warmWindowMat);
  pierBulb.position.set(1.35, 1.9, -1.8);
  pierGroup.add(pierBulb);

  root.add(pierGroup);

  // Giant Dragonfly Mount waiting at the pier near the cabin (feet resting flush on pier deck top at pierY + 0.53)
  const dragonflyGroup = new THREE.Group();
  const dragonflyRestPos = new THREE.Vector3(
    PIER_CENTER.x,
    pierY + 0.53 + DRAGONFLY_GROUND_REST_HEIGHT,
    PIER_CENTER.z + 0.4
  );
  dragonflyGroup.position.copy(dragonflyRestPos);

  const thorax = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.65, 0)), mats.dragonflyBodyMat);
  thorax.scale.set(0.95, 0.85, 1.35);
  dragonflyGroup.add(thorax);

  const head = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.46, 0)), mats.dragonflyBodyMat);
  head.position.set(0, 0.14, 0.85);
  dragonflyGroup.add(head);

  const eyeMat = mats.makeMat({
    color: 0xffb347,
    emissive: 0xd96b1c,
    emissiveIntensity: 0.9,
  });
  const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.3, 0.24, 0.98);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.3, 0.24, 0.98);
  dragonflyGroup.add(eyeL, eyeR);

  for (let s = 0; s < 5; s++) {
    const rad = 0.34 - s * 0.045;
    const seg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rad, rad * 0.85, 0.62, 6)), mats.dragonflyBodyMat);
    seg.rotation.x = Math.PI / 2;
    seg.position.set(0, 0.02 - s * 0.03, -0.85 - s * 0.56);
    dragonflyGroup.add(seg);
  }

  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.22, 0.95)), mats.cabinWallMat);
  saddle.position.set(0, 0.46, -0.1);
  dragonflyGroup.add(saddle);

  // Rustic leather & braided hemp rope harness around neck/front thorax
  const leatherMat = mats.makeMat({ color: 0x4f2c16, map: mats.barkMat.map });
  const ropeMat = mats.makeMat({ color: 0xc29356, map: mats.cabinWallMat.map });

  const collarLeather = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.052, 5, 8)), leatherMat);
  collarLeather.position.set(0, 0.14, 0.52);
  collarLeather.rotation.x = 0.16;
  const collarRope = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.47, 0.026, 4, 8)), ropeMat);
  collarRope.position.set(0, 0.14, 0.54);
  collarRope.rotation.x = 0.16;
  dragonflyGroup.add(collarLeather, collarRope);

  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.05, 0.52)), leatherMat);
    strap.position.set(side * 0.34, 0.34, 0.34);
    strap.rotation.x = 0.42;
    strap.rotation.y = side * -0.18;
    const ring = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), mats.brassMat);
    ring.position.set(side * 0.42, 0.24, 0.52);
    dragonflyGroup.add(strap, ring);
  }

  const dragonflyReinAnchorL = new THREE.Object3D();
  dragonflyReinAnchorL.position.set(-0.42, 0.24, 0.52);
  const dragonflyReinAnchorR = new THREE.Object3D();
  dragonflyReinAnchorR.position.set(0.42, 0.24, 0.52);
  dragonflyGroup.add(dragonflyReinAnchorL, dragonflyReinAnchorR);

  // Front-saddle carried Caixa Embalada (shown while mounted and carrying a packed box)
  const dragonflyParcelGroup = new THREE.Group();
  dragonflyParcelGroup.position.set(0, 0.67, 0.24);
  dragonflyParcelGroup.visible = false;

  const dfParcelCanvas = document.createElement('canvas');
  dfParcelCanvas.width = 96;
  dfParcelCanvas.height = 64;
  const dfParcelCtx = dfParcelCanvas.getContext('2d')!;
  const dfParcelLabelTex = new THREE.CanvasTexture(dfParcelCanvas);
  dfParcelLabelTex.minFilter = THREE.NearestFilter;
  dfParcelLabelTex.magFilter = THREE.NearestFilter;
  dfParcelLabelTex.generateMipmaps = false;
  dfParcelLabelTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(dfParcelLabelTex);

  const updateDragonflyParcelTexture = (
    townName: string,
    potionName: string,
    reinforced = false,
    potionCount = 1,
    lang: GameLanguage = 'pt-BR'
  ) => {
    dfParcelCtx.fillStyle = reinforced ? '#d8e3eb' : '#eddab6';
    dfParcelCtx.fillRect(0, 0, 96, 64);
    dfParcelCtx.strokeStyle = reinforced ? '#2a587a' : '#7a3525';
    dfParcelCtx.lineWidth = 3;
    dfParcelCtx.strokeRect(2, 2, 92, 60);
    dfParcelCtx.fillStyle = reinforced ? '#1c405c' : '#631d14';
    dfParcelCtx.font = 'bold 9px monospace';
    dfParcelCtx.fillText(
      lang === 'en'
        ? reinforced
          ? 'REINF. BOX'
          : potionCount >= 2
          ? 'DOUBLE BOX'
          : 'SEALED BOX'
        : reinforced
        ? 'CAIXA REFORC.'
        : potionCount >= 2
        ? 'CAIXA DUPLA'
        : 'CAIXA EMBAL.',
      7,
      15
    );
    dfParcelCtx.fillStyle = '#24180f';
    dfParcelCtx.font = 'bold 8px monospace';
    dfParcelCtx.fillText(townName.slice(0, 14), 7, 32);
    dfParcelCtx.fillStyle = '#385c3d';
    const qtyLabel = potionCount >= 2 ? `${potionCount}x ${potionName}` : potionName;
    dfParcelCtx.fillText(qtyLabel.slice(0, 14), 7, 48);
    dfParcelLabelTex.needsUpdate = true;
    dragonflyParcelGroup.scale.setScalar(getOrderBoxScaleFactor(potionCount));
  };
  updateDragonflyParcelTexture('CLARABOIA', 'ELIXIR', false, 1);

  const dfCrateBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.22, 0.34)),
    mats.makeMat({ color: 0xc9965d, map: mats.cabinWallMat.map })
  );
  const dfStrawRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.375, 0.032, 0.355)),
    mats.makeMat({ color: 0xe3c26b })
  );
  dfStrawRim.position.y = 0.055;
  const dfTwineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.23, 0.04)), mats.barkMat);
  const dfTwineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.23, 0.36)), mats.barkMat);
  const dfLabelMat = mats.makeMat(
    {
      map: dfParcelLabelTex,
      emissive: 0x614e35,
      emissiveMap: dfParcelLabelTex,
      emissiveIntensity: 0.55,
    },
    { affineScale: 0.35 }
  );
  const dfLabelTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.17)), dfLabelMat);
  dfLabelTop.position.set(0, 0.115, 0.01);
  const dfWaxSeal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.02, 6)),
    mats.makeMat({ color: 0xc92c3e, emissive: 0x7a1220, emissiveIntensity: 0.55 })
  );
  dfWaxSeal.position.set(0.075, 0.12, -0.075);
  dragonflyParcelGroup.add(dfCrateBody, dfStrawRim, dfTwineA, dfTwineB, dfLabelTop, dfWaxSeal);
  dragonflyGroup.add(dragonflyParcelGroup);

  // Rear wooden cargo rack upgrade (3 progressive tiers: 1, 2, or 3 rear Caixa Embalada boxes)
  const dragonflyRearRackGroup = new THREE.Group();
  dragonflyRearRackGroup.position.set(0, 0.28, -1.2);
  dragonflyRearRackGroup.visible = false;

  const dfRackWoodMat = mats.makeMat({ color: 0x8d5a2e, map: mats.cabinWallMat.map });
  const dfRackTrimMat = mats.makeMat({ color: 0x563218, map: mats.barkMat.map });

  // Tier 1 Frame (1 rear box centered)
  const rackFrameTier1 = new THREE.Group();
  const rackStrutL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.68)), dfRackTrimMat);
  rackStrutL.position.set(-0.24, -0.05, 0.14);
  const rackStrutR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.68)), dfRackTrimMat);
  rackStrutR.position.set(0.24, -0.05, 0.14);
  rackFrameTier1.add(rackStrutL, rackStrutR);

  for (let pIdx = -1; pIdx <= 1; pIdx++) {
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.05, 0.17)), dfRackWoodMat);
    plank.position.set(0, 0.02, pIdx * 0.21);
    rackFrameTier1.add(plank);
  }
  for (const sx of [-0.27, 0.27]) {
    for (const sz of [-0.29, 0.29]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.26, 0.06)), dfRackTrimMat);
      post.position.set(sx, 0.15, sz);
      rackFrameTier1.add(post);
    }
    const sideRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.06, 0.62)), dfRackWoodMat);
    sideRail.position.set(sx, 0.22, 0);
    const sideLashing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.16, 0.055)), ropeMat);
    sideLashing.position.set(sx, 0.02, 0.25);
    rackFrameTier1.add(sideRail, sideLashing);
  }
  const t1BackRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.06, 0.045)), dfRackWoodMat);
  t1BackRail.position.set(0, 0.22, -0.29);
  const t1FrontRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.05, 0.045)), dfRackWoodMat);
  t1FrontRail.position.set(0, 0.16, 0.29);
  const t1BrassLatchL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, 0.05)), mats.brassMat);
  t1BrassLatchL.position.set(-0.27, 0.25, -0.29);
  const t1BrassLatchR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, 0.05)), mats.brassMat);
  t1BrassLatchR.position.set(0.27, 0.25, -0.29);
  rackFrameTier1.add(t1BackRail, t1FrontRail, t1BrassLatchL, t1BrassLatchR);
  dragonflyRearRackGroup.add(rackFrameTier1);

  // Shared builder for Tier 2 (2 boxes side by side) & Tier 3 (2 lower boxes + 1 elevated upper box)
  const buildWideRackBase = (targetGroup: THREE.Group, includeUpperCradle: boolean) => {
    for (const sx of [-0.36, 0.36]) {
      const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.7)), dfRackTrimMat);
      strut.position.set(sx, -0.05, 0.15);
      targetGroup.add(strut);
    }
    const crossBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.07, 0.09)), dfRackTrimMat);
    crossBeam.position.set(0, -0.04, 0.02);
    targetGroup.add(crossBeam);

    for (let pIdx = -1; pIdx <= 1; pIdx++) {
      const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 0.05, 0.18)), dfRackWoodMat);
      plank.position.set(0, 0.02, pIdx * 0.21);
      targetGroup.add(plank);
    }
    const centerDivider = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.18, 0.6)), dfRackTrimMat);
    centerDivider.position.set(0, 0.12, 0);
    targetGroup.add(centerDivider);

    for (const sx of [-0.51, 0.51]) {
      for (const sz of [-0.29, 0.29]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.26, 0.06)), dfRackTrimMat);
        post.position.set(sx, 0.15, sz);
        targetGroup.add(post);
      }
      const sideRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, 0.62)), dfRackWoodMat);
      sideRail.position.set(sx, 0.22, 0);
      const lashing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.16, 0.06)), ropeMat);
      lashing.position.set(sx, 0.02, 0.24);
      const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.06, 0.055)), mats.brassMat);
      latch.position.set(sx, 0.25, -0.29);
      targetGroup.add(sideRail, lashing, latch);
    }
    const backRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.06, 0.045)), dfRackWoodMat);
    backRail.position.set(0, 0.22, -0.29);
    const frontRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.05, 0.045)), dfRackWoodMat);
    frontRail.position.set(0, 0.16, 0.29);
    targetGroup.add(backRail, frontRail);

    if (includeUpperCradle) {
      // Tier 3 elevated upper wooden cradle + brass brackets for the 3rd rear box
      for (const sx of [-0.27, 0.27]) {
        const pillarBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.28, 0.06)), dfRackTrimMat);
        pillarBack.position.set(sx, 0.31, -0.27);
        const pillarFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.22, 0.055)), dfRackTrimMat);
        pillarFront.position.set(sx, 0.27, 0.19);
        const upperSideRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.05, 0.52)), dfRackWoodMat);
        upperSideRail.position.set(sx, 0.44, -0.04);
        const brassBracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.055, 0.065)), mats.brassMat);
        brassBracket.position.set(sx, 0.44, -0.27);
        targetGroup.add(pillarBack, pillarFront, upperSideRail, brassBracket);
      }
      for (let upIdx = -1; upIdx <= 1; upIdx++) {
        const upperPlank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.045, 0.14)), dfRackWoodMat);
        upperPlank.position.set(0, 0.3, -0.04 + upIdx * 0.16);
        targetGroup.add(upperPlank);
      }
      const upperBackRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.055, 0.045)), dfRackWoodMat);
      upperBackRail.position.set(0, 0.44, -0.27);
      const upperRope = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.04, 0.045)), ropeMat);
      upperRope.position.set(0, 0.39, 0.19);
      targetGroup.add(upperBackRail, upperRope);
    }
  };

  const rackFrameTier2 = new THREE.Group();
  rackFrameTier2.visible = false;
  buildWideRackBase(rackFrameTier2, false);
  dragonflyRearRackGroup.add(rackFrameTier2);

  const rackFrameTier3 = new THREE.Group();
  rackFrameTier3.visible = false;
  buildWideRackBase(rackFrameTier3, true);
  dragonflyRearRackGroup.add(rackFrameTier3);

  const createRearParcelSlot = (slotIdx: number) => {
    const group = new THREE.Group();
    group.position.set(0, 0.16, 0);
    group.visible = false;

    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const labelTex = new THREE.CanvasTexture(canvas);
    labelTex.minFilter = THREE.NearestFilter;
    labelTex.magFilter = THREE.NearestFilter;
    labelTex.generateMipmaps = false;
    labelTex.colorSpace = THREE.SRGBColorSpace;
    textures.push(labelTex);

    const slotNumber = slotIdx + 2;
    const updateTexture = (
      townName: string,
      potionName: string,
      reinforced = false,
      potionCount = 1,
      lang: GameLanguage = 'pt-BR'
    ) => {
      ctx.fillStyle = reinforced ? '#d8e3eb' : '#eddab6';
      ctx.fillRect(0, 0, 96, 64);
      ctx.strokeStyle = reinforced ? '#2a587a' : '#7a3525';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 92, 60);
      ctx.fillStyle = reinforced ? '#1c405c' : '#631d14';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(
        lang === 'en'
          ? reinforced
            ? `REINF. #${slotNumber}`
            : potionCount >= 2
            ? `DOUBLE #${slotNumber}`
            : `REAR #${slotNumber}`
          : reinforced
          ? `REFORC. #${slotNumber}`
          : potionCount >= 2
          ? `DUPLA #${slotNumber}`
          : `TRASEIRA #${slotNumber}`,
        7,
        15
      );
      ctx.fillStyle = '#24180f';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(townName.slice(0, 14), 7, 32);
      ctx.fillStyle = '#385c3d';
      const qtyLabel = potionCount >= 2 ? `${potionCount}x ${potionName}` : potionName;
      ctx.fillText(qtyLabel.slice(0, 14), 7, 48);
      labelTex.needsUpdate = true;
      group.scale.setScalar(getOrderBoxScaleFactor(potionCount));
    };
    updateTexture('MIRANTE', 'ELIXIR', false, 1);

    const crateBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.4, 0.24, 0.42)),
      mats.makeMat({ color: 0xc9965d, map: mats.cabinWallMat.map })
    );
    const strawRim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.415, 0.034, 0.435)),
      mats.makeMat({ color: 0xe3c26b })
    );
    strawRim.position.y = 0.06;
    const twineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.25, 0.045)), mats.barkMat);
    const twineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.25, 0.44)), mats.barkMat);
    const labelMat = mats.makeMat(
      {
        map: labelTex,
        emissive: 0x614e35,
        emissiveMap: labelTex,
        emissiveIntensity: 0.55,
      },
      { affineScale: 0.35 }
    );
    const labelTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.015, 0.2)), labelMat);
    labelTop.position.set(0, 0.125, 0.01);
    const waxSeal = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.046, 0.05, 0.02, 6)),
      mats.makeMat({ color: 0xc92c3e, emissive: 0x7a1220, emissiveIntensity: 0.55 })
    );
    waxSeal.position.set(0.09, 0.13, -0.09);
    group.add(crateBody, strawRim, twineA, twineB, labelTop, waxSeal);
    dragonflyRearRackGroup.add(group);
    return { group, updateTexture };
  };

  const rearParcelSlots = [
    createRearParcelSlot(0),
    createRearParcelSlot(1),
    createRearParcelSlot(2),
  ];
  const dragonflyRearParcelGroups = rearParcelSlots.map((slot) => slot.group);
  const dragonflyRearParcelGroup = dragonflyRearParcelGroups[0];

  const updateDragonflyRearParcelTexture = (
    townName: string,
    potionName: string,
    reinforced = false,
    potionCount = 1,
    lang: GameLanguage = 'pt-BR',
    slotIndex = 0
  ) => {
    const slot = rearParcelSlots[slotIndex] ?? rearParcelSlots[0];
    slot.updateTexture(townName, potionName, reinforced, potionCount, lang);
  };

  const syncDragonflyCargoVisual = (
    cargoLevel: number,
    rackParcels: ReadonlyArray<{
      townLabel: string;
      potionLabel: string;
      reinforced: boolean;
      potionCount: number;
    }>,
    lang: GameLanguage = 'pt-BR'
  ) => {
    const level = Math.max(0, Math.min(3, Math.floor(cargoLevel)));
    dragonflyRearRackGroup.visible = level >= 1;
    rackFrameTier1.visible = level === 1;
    rackFrameTier2.visible = level === 2;
    rackFrameTier3.visible = level >= 3;

    const slotCoords: ReadonlyArray<readonly [number, number, number]> =
      level <= 1
        ? [
            [0, 0.16, 0],
            [0, 0.16, 0],
            [0, 0.44, -0.04],
          ]
        : level === 2
        ? [
            [-0.255, 0.16, 0],
            [0.255, 0.16, 0],
            [0, 0.44, -0.04],
          ]
        : [
            [-0.255, 0.16, 0.03],
            [0.255, 0.16, 0.03],
            [0, 0.44, -0.04],
          ];

    for (let i = 0; i < rearParcelSlots.length; i++) {
      const slot = rearParcelSlots[i];
      const [px, py, pz] = slotCoords[i];
      slot.group.position.set(px, py, pz);
      const parcel = i < level ? rackParcels[i] : undefined;
      if (parcel) {
        slot.updateTexture(
          parcel.townLabel,
          parcel.potionLabel,
          parcel.reinforced,
          parcel.potionCount,
          lang
        );
        slot.group.visible = true;
      } else {
        slot.group.visible = false;
      }
    }
  };
  dragonflyGroup.add(dragonflyRearRackGroup);

  // Side-saddle purchased Barril de Óleo cargo (shown while transporting town barrel back to cabin)
  const dragonflyOilBarrelGroup = new THREE.Group();
  dragonflyOilBarrelGroup.position.set(0.46, 0.22, -0.68);
  dragonflyOilBarrelGroup.visible = false;
  const dfBarrelBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 8)),
    mats.brassMat
  );
  dfBarrelBody.rotation.x = Math.PI / 2;
  const dfBarrelHoopA = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.195, 0.195, 0.045, 8)),
    mats.barkMat
  );
  dfBarrelHoopA.rotation.x = Math.PI / 2;
  dfBarrelHoopA.position.z = 0.13;
  const dfBarrelHoopB = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.195, 0.195, 0.045, 8)),
    mats.barkMat
  );
  dfBarrelHoopB.rotation.x = Math.PI / 2;
  dfBarrelHoopB.position.z = -0.13;
  const dfBarrelGlow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.08)),
    oilGlassMat
  );
  dfBarrelGlow.position.set(0.14, 0.08, 0);
  dragonflyOilBarrelGroup.add(dfBarrelBody, dfBarrelHoopA, dfBarrelHoopB, dfBarrelGlow);
  dragonflyGroup.add(dragonflyOilBarrelGroup);

  // Stretched low-poly rope reins rendered in world space while mounted (no hands)
  const dragonflyReinsGroup = new THREE.Group();
  dragonflyReinsGroup.visible = false;
  const reinSegGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1, 5));
  const dragonflyReinSegmentsL: THREE.Mesh[] = [];
  const dragonflyReinSegmentsR: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const segL = new THREE.Mesh(reinSegGeo, ropeMat);
    const segR = new THREE.Mesh(reinSegGeo, ropeMat);
    dragonflyReinsGroup.add(segL, segR);
    dragonflyReinSegmentsL.push(segL);
    dragonflyReinSegmentsR.push(segR);
  }
  root.add(dragonflyReinsGroup);

  const dragonflyWings: THREE.Mesh[] = [];
  const wingGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.68));
  wingGeo.translate(1.3, 0, 0);
  const wingConfigs = [
    { x: 0.32, y: 0.44, z: 0.25, side: 1, sweep: 0.15 },
    { x: -0.32, y: 0.44, z: 0.25, side: -1, sweep: 0.15 },
    { x: 0.3, y: 0.36, z: -0.35, side: 1, sweep: -0.22 },
    { x: -0.3, y: 0.36, z: -0.35, side: -1, sweep: -0.22 },
  ];
  for (const cfg of wingConfigs) {
    const wing = new THREE.Mesh(wingGeo, mats.dragonflyWingMat);
    wing.position.set(cfg.x, cfg.y, cfg.z);
    if (cfg.side < 0) wing.scale.x = -1;
    wing.rotation.y = cfg.sweep * cfg.side;
    dragonflyGroup.add(wing);
    dragonflyWings.push(wing);
  }

  // 6 articulated low-poly legs under the dragonfly thorax for ground running
  const dragonflyLegs: DragonflyLegRig[] = [];
  const legChitinMat = mats.makeMat({ color: 0x26443d, emissive: 0x0b1714, emissiveIntensity: 0.25 });
  const legFootMat = mats.makeMat({ color: 0x1a2c29 });
  const femurGeo = trackGeo(new THREE.BoxGeometry(0.4, 0.065, 0.065));
  const tibiaGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.58, 0.055));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.045, 0.14));
  const legZOffsets = [0.36, 0.02, -0.32] as const;

  for (let idx = 0; idx < 3; idx++) {
    const legIndex = idx as 0 | 1 | 2;
    const baseHipZ = legZOffsets[idx];
    for (const side of [-1, 1] as const) {
      const baseHipX = side * 0.34;
      const baseHipY = -0.22;
      const hipPivot = new THREE.Group();
      hipPivot.position.set(baseHipX, baseHipY, baseHipZ);

      const femur = new THREE.Mesh(femurGeo, legChitinMat);
      femur.position.set(side * 0.18, -0.09, 0);
      femur.rotation.z = side * -0.46;
      hipPivot.add(femur);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(side * 0.34, -0.18, 0);
      hipPivot.add(kneePivot);

      const tibia = new THREE.Mesh(tibiaGeo, legChitinMat);
      tibia.position.set(side * 0.02, -0.28, 0);
      tibia.rotation.z = side * 0.06;
      kneePivot.add(tibia);

      const foot = new THREE.Mesh(footGeo, legFootMat);
      foot.position.set(side * 0.04, -0.56, 0.03);
      kneePivot.add(foot);

      dragonflyGroup.add(hipPivot);
      dragonflyLegs.push({
        side,
        index: legIndex,
        hipPivot,
        kneePivot,
        baseHipX,
        baseHipY,
        baseHipZ,
      });
    }
  }

  // Petting floating warm hearts & drink water splash particles attached near dragonfly
  const heartMat = mats.makeMat({
    color: 0xff7fa8,
    emissive: 0xff4b87,
    emissiveIntensity: 0.95,
  });
  const heartGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 0));
  const petParticles: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    age: number;
    maxAge: number;
  }> = [];
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(heartGeo, heartMat);
    mesh.visible = false;
    dragonflyGroup.add(mesh);
    petParticles.push({ mesh, vx: 0, vy: 0, vz: 0, age: 99, maxAge: 1 });
  }

  const dfDrinkMat = mats.makeMat({
    color: 0x6fd0ff,
    emissive: 0x2b8ad1,
    emissiveIntensity: 0.75,
  });
  const dfDrinkGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.075, 0.075));
  const drinkParticles: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    age: number;
    maxAge: number;
  }> = [];
  for (let i = 0; i < 10; i++) {
    const mesh = new THREE.Mesh(dfDrinkGeo, dfDrinkMat);
    mesh.visible = false;
    dragonflyGroup.add(mesh);
    drinkParticles.push({ mesh, vx: 0, vy: 0, vz: 0, age: 99, maxAge: 0.7 });
  }

  const triggerDragonflyPetVisual = () => {
    petParticles.forEach((p, i) => {
      const ang = (i / petParticles.length) * Math.PI * 2 + Math.random() * 0.4;
      p.mesh.position.set(
        Math.cos(ang) * 0.45,
        0.55 + (i % 2) * 0.14,
        0.35 + Math.sin(ang) * 0.45
      );
      p.vx = Math.cos(ang) * 0.28;
      p.vy = 0.85 + Math.random() * 0.45;
      p.vz = Math.sin(ang) * 0.28;
      p.age = 0;
      p.maxAge = 0.85 + Math.random() * 0.35;
      p.mesh.visible = true;
      p.mesh.scale.setScalar(1);
    });
  };

  const triggerDragonflyDrinkVisual = () => {
    drinkParticles.forEach((p, i) => {
      const ang = (i / drinkParticles.length) * Math.PI * 2 + Math.random() * 0.35;
      p.mesh.position.set(Math.cos(ang) * 0.24, 0.02, 0.96 + Math.sin(ang) * 0.22);
      p.vx = Math.cos(ang) * (0.45 + Math.random() * 0.35);
      p.vy = 0.8 + Math.random() * 0.65;
      p.vz = Math.sin(ang) * (0.45 + Math.random() * 0.35);
      p.age = 0;
      p.maxAge = 0.48 + Math.random() * 0.22;
      p.mesh.visible = true;
      p.mesh.scale.setScalar(1);
    });
  };

  const updateDragonflyEffects = (dt: number) => {
    for (const p of petParticles) {
      if (p.age >= p.maxAge) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.maxAge;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.y += dt * 4.5;
      const sc = Math.max(0.05, (1 - t) * (1 + Math.sin(t * Math.PI) * 0.35));
      p.mesh.scale.setScalar(sc);
    }
    for (const p of drinkParticles) {
      if (p.age >= p.maxAge) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.maxAge;
      p.vy -= 3.6 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.05, 1 - t));
    }
  };

  const dragonflyProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 1.2, 2.8)), hitProxyMat);
  dragonflyProxy.position.set(0, 0.1, -0.35);
  dragonflyGroup.add(dragonflyProxy);

  tagInteractable(dragonflyGroup, 'dragonfly');
  root.add(dragonflyGroup);
  interactableTargets.push(dragonflyGroup);

  interactables.push({
    id: 'dragonfly',
    kind: 'dragonfly',
    label: 'Libélula Gigante',
    hint: '[E] MONTAR\n[F] AFAGAR',
    x: dragonflyRestPos.x,
    y: dragonflyRestPos.y,
    z: dragonflyRestPos.z,
    radius: 3.4,
  });

  // Co-op Exclusive Giant Frog Mount waiting beside the cabin yard / pier
  const makeCoopPixelTex = (
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    texList: THREE.Texture[],
    transparent = false
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (transparent) ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    texList.push(tex);
    return tex;
  };
  const coopHash2d = (x: number, y: number, seedVal = 41): number => {
    const n = Math.sin(x * 127.1 + y * 311.7 + seedVal * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const frogX = PIER_CENTER.x + 3.2;
  const frogZ = PIER_CENTER.z - 0.8;
  const giantFrogRestPos = new THREE.Vector3(
    frogX,
    groundHeightAt(frogX, frogZ) + GIANT_FROG_GROUND_REST_HEIGHT,
    frogZ
  );
  const giantFrog = buildGiantFrogMount({
    mats,
    hitProxyMat,
    trackGeo,
    trackMat,
    textures,
    makePixelTex: makeCoopPixelTex,
    hash2d: coopHash2d,
  });
  giantFrog.group.position.copy(giantFrogRestPos);
  giantFrog.group.rotation.y = -0.55;
  giantFrog.group.visible = false; // Shown only when co-op mode is active
  tagInteractable(giantFrog.group, 'giant_frog');
  root.add(giantFrog.group);
  interactableTargets.push(giantFrog.group);
  interactables.push({
    id: 'giant_frog',
    kind: 'giant_frog',
    label: 'Sapo Gigante',
    hint: '[E] MONTAR',
    x: giantFrogRestPos.x,
    y: giantFrogRestPos.y + 0.85,
    z: giantFrogRestPos.z,
    radius: 3.4,
  });
  const setCoopWorldActive = (active: boolean) => {
    giantFrog.group.visible = active;
    cabinDecor.setCoopBunkBedVisible(active);
  };

  // 7. Instanced Pine Forest + Tall Twisted Low-Poly PS1 Trunks + Outer Cliffs + Fireflies
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const { treeCoords, twistedCoords, fernCoords } = generateFullMapForestLayout(42);

  // Octagonal tree trunks + Crossed Alpha-Test Foliage Planes (authentic PS1 cutout trees, zero soft alpha)
  const buildCrossedFoliageGeo = (w: number, h: number, yCenter: number) =>
    trackGeo(buildCrossedFoliageGeoAt(w, h, new THREE.Vector3(0, yCenter, 0)));

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.54, 5.6, 7));
  trunkGeo.translate(0, 2.8, 0);
  const boughsLowGeo = buildCrossedFoliageGeo(4.8, 4.6, 4.7);
  const boughsTopGeo = buildCrossedFoliageGeo(3.4, 3.8, 7.1);

  const count = treeCoords.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.barkMat, count);
  const canopiesLow = new THREE.InstancedMesh(boughsLowGeo, mats.foliageCrossMat, count);
  const canopiesTop = new THREE.InstancedMesh(boughsTopGeo, mats.foliageCrossMat, count);
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  const pineRots: number[] = [];

  treeCoords.forEach((tc, idx) => {
    const gy = groundHeightAt(tc.x, tc.z);
    const rotY = rand() * Math.PI * 2;
    pineRots.push(rotY);
    dummy.position.set(tc.x, gy - 0.3, tc.z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.setScalar(tc.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopiesLow.setMatrixAt(idx, dummy.matrix);
    canopiesTop.setMatrixAt(idx, dummy.matrix);

    const shade = 0.72 + rand() * 0.35;
    tintColor.setRGB(shade * 0.85, shade * 1.0, shade * 0.92);
    canopiesLow.setColorAt(idx, tintColor);
    canopiesTop.setColorAt(idx, tintColor);
  });
  trunks.computeBoundingSphere();
  canopiesLow.computeBoundingSphere();
  canopiesTop.computeBoundingSphere();
  root.add(trunks, canopiesLow, canopiesTop);

  // 7B. Tall Twisted Low-Poly PS1 Trunks (pivot-to-tip connected trunk, limbs & tip-anchored foliage)
  const twistedBuilt = buildTwistedTreeGeometries();
  const twistedLocalCanopies = twistedBuilt.canopies.map((c) => ({
    x: c.center.x,
    y: c.center.y,
    z: c.center.z,
  }));
  Object.values(twistedBuilt.segments).forEach((seg) => seg.geometry.dispose());
  const twistedTrunkGeo = trackGeo(twistedBuilt.trunkGeometry);
  const twistedTopGeo = trackGeo(twistedBuilt.foliageGeometry);
  const twistedTrunks = new THREE.InstancedMesh(twistedTrunkGeo, mats.willowRootMat, twistedCoords.length);
  const twistedCanopies = new THREE.InstancedMesh(twistedTopGeo, mats.foliageCrossMat, twistedCoords.length);
  twistedCoords.forEach((tc, idx) => {
    const gy = groundHeightAt(tc.x, tc.z);
    dummy.position.set(tc.x, gy - 0.35, tc.z);
    dummy.rotation.set(0, tc.rot, 0);
    dummy.scale.setScalar(tc.s);
    dummy.updateMatrix();
    twistedTrunks.setMatrixAt(idx, dummy.matrix);
    twistedCanopies.setMatrixAt(idx, dummy.matrix);
    const shade = 0.65 + rand() * 0.28;
    tintColor.setRGB(shade * 0.8, shade * 0.92, shade * 0.88);
    twistedCanopies.setColorAt(idx, tintColor);
  });
  twistedTrunks.computeBoundingSphere();
  twistedCanopies.computeBoundingSphere();
  root.add(twistedTrunks, twistedCanopies);

  // Scattered Crossed Alpha-Test Forest Fern / Grass Tufts along trails, cabin clearing & forest
  const fernGeo = buildCrossedFoliageGeo(1.05, 0.95, 0.45);
  const ferns = new THREE.InstancedMesh(fernGeo, mats.fernTuftMat, fernCoords.length);
  const fernTintPalette = [0xffffff, 0xdef5cf, 0xcbe8be, 0xe8f7d4];
  fernCoords.forEach((fc, idx) => {
    const gy = groundHeightAt(fc.x, fc.z);
    dummy.position.set(fc.x, gy - 0.04, fc.z);
    dummy.rotation.set(0, fc.rot, 0);
    dummy.scale.setScalar(fc.s);
    dummy.updateMatrix();
    ferns.setMatrixAt(idx, dummy.matrix);
    tintColor.setHex(fernTintPalette[idx % fernTintPalette.length]);
    ferns.setColorAt(idx, tintColor);
  });
  ferns.computeBoundingSphere();
  root.add(ferns);

  // 7B-2. Flora Terrestre por Bioma (Ruído Procedural), Arbustos Comuns, Arbustos Frutíferos e Árvores Frutíferas
  const floraLayout = generateTerrestrialFloraLayout({
    treeCoords,
    pineRots,
    twistedCoords,
    twistedLocalCanopies,
    seedInit: 7331,
  });

  // Geometrias instanciadas das flores de campo e floresta
  const daisyParts: THREE.BufferGeometry[] = [];
  const dStem = new THREE.CylinderGeometry(0.018, 0.022, 0.26, 4);
  dStem.translate(0, 0.13, 0);
  daisyParts.push(ensureColorGeo(dStem, 0.42, 0.65, 0.38));
  for (let p = 0; p < 5; p++) {
    const pet = new THREE.ConeGeometry(0.052, 0.13, 4);
    pet.rotateX(Math.PI * 0.42);
    pet.translate(0, 0.26, 0.075);
    pet.rotateY((p / 5) * Math.PI * 2);
    daisyParts.push(ensureColorGeo(pet, 1, 1, 1));
  }
  const dCore = new THREE.DodecahedronGeometry(0.038, 0);
  dCore.translate(0, 0.27, 0);
  daisyParts.push(ensureColorGeo(dCore, 1.0, 0.85, 0.25));
  const daisyGeo = trackGeo(mergeCompatibleGeometries(daisyParts));
  daisyParts.forEach((g) => g.dispose());

  const spikeParts: THREE.BufferGeometry[] = [];
  const sStem = new THREE.CylinderGeometry(0.018, 0.025, 0.42, 4);
  sStem.translate(0, 0.21, 0);
  spikeParts.push(ensureColorGeo(sStem, 0.4, 0.64, 0.38));
  for (let b = 0; b < 4; b++) {
    const bud = new THREE.OctahedronGeometry(0.055 - b * 0.008, 0);
    bud.translate(((b % 2) - 0.5) * 0.035, 0.25 + b * 0.055, (((b + 1) % 2) - 0.5) * 0.03);
    spikeParts.push(ensureColorGeo(bud, 1, 1, 1));
  }
  const spikeGeo = trackGeo(mergeCompatibleGeometries(spikeParts));
  spikeParts.forEach((g) => g.dispose());

  const bellParts: THREE.BufferGeometry[] = [];
  const bStem = new THREE.CylinderGeometry(0.016, 0.022, 0.36, 4);
  bStem.rotateZ(0.18);
  bStem.translate(-0.02, 0.18, 0);
  bellParts.push(ensureColorGeo(bStem, 0.34, 0.58, 0.48));
  const bCap = new THREE.ConeGeometry(0.085, 0.14, 5);
  bCap.rotateX(Math.PI);
  bCap.translate(-0.06, 0.31, 0);
  bellParts.push(ensureColorGeo(bCap, 1, 1, 1));
  const bellGeo = trackGeo(mergeCompatibleGeometries(bellParts));
  bellParts.forEach((g) => g.dispose());

  const orchidParts: THREE.BufferGeometry[] = [];
  const oStem = new THREE.CylinderGeometry(0.016, 0.022, 0.3, 4);
  oStem.translate(0, 0.15, 0);
  orchidParts.push(ensureColorGeo(oStem, 0.32, 0.56, 0.46));
  for (let p = 0; p < 3; p++) {
    const wing = new THREE.ConeGeometry(0.055, 0.16, 4);
    wing.rotateX(Math.PI * 0.28);
    wing.translate(0, 0.3, 0.055);
    wing.rotateY((p / 3) * Math.PI * 2);
    orchidParts.push(ensureColorGeo(wing, 1, 1, 1));
  }
  const orchidGeo = trackGeo(mergeCompatibleGeometries(orchidParts));
  orchidParts.forEach((g) => g.dispose());

  const buildInstancedFlowers = (
    list: ReadonlyArray<{ x: number; z: number; scale: number; rotY: number; tintHex: number }>,
    geo: THREE.BufferGeometry,
    mat: THREE.Material
  ) => {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    list.forEach((fl, idx) => {
      const gy = groundHeightAt(fl.x, fl.z);
      dummy.position.set(fl.x, gy - 0.02, fl.z);
      dummy.rotation.set(0, fl.rotY, 0);
      dummy.scale.setScalar(fl.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
      tintColor.setHex(fl.tintHex);
      mesh.setColorAt(idx, tintColor);
    });
    mesh.computeBoundingSphere();
    root.add(mesh);
    return mesh;
  };

  const daisyMesh = buildInstancedFlowers(floraLayout.meadowDaisies, daisyGeo, mats.flowerMeadowMat);
  const spikeMesh = buildInstancedFlowers(floraLayout.meadowSpikes, spikeGeo, mats.flowerMeadowMat);
  const bellMesh = buildInstancedFlowers(floraLayout.forestBells, bellGeo, mats.flowerForestMat);
  const orchidMesh = buildInstancedFlowers(floraLayout.forestOrchids, orchidGeo, mats.flowerForestMat);

  const seasonalFlowerGroups = [
    { mesh: daisyMesh, list: floraLayout.meadowDaisies },
    { mesh: spikeMesh, list: floraLayout.meadowSpikes },
    { mesh: bellMesh, list: floraLayout.forestBells },
    { mesh: orchidMesh, list: floraLayout.forestOrchids },
  ];

  // Folhas secas de outono espalhadas pelo chão perto de caminhos e árvores
  const groundLeafGeo = trackGeo(new THREE.PlaneGeometry(0.42, 0.34));
  groundLeafGeo.rotateX(-Math.PI / 2);
  const autumnLeafMat = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
  );
  const groundLeafCount = 460;
  const autumnGroundLeavesMesh = new THREE.InstancedMesh(groundLeafGeo, autumnLeafMat, groundLeafCount);
  const autumnPalette = [0xc95a24, 0xd98c2b, 0xa83b1e, 0x8f5629, 0xdf9f32];
  let leafPlaced = 0;
  for (let i = 0; i < groundLeafCount * 2 && leafPlaced < groundLeafCount; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 6 + Math.pow(rand(), 0.72) * (WORLD_RADIUS - 18);
    const lx = Math.cos(angle) * dist;
    const lz = Math.sin(angle) * dist;
    if (sampleLakeStateAt(lx, lz).inLake) continue;
    const gy = groundHeightAt(lx, lz);
    dummy.position.set(lx, gy + 0.025, lz);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.set(0.65 + rand() * 0.85, 1, 0.65 + rand() * 0.85);
    dummy.updateMatrix();
    autumnGroundLeavesMesh.setMatrixAt(leafPlaced, dummy.matrix);
    tintColor.setHex(autumnPalette[leafPlaced % autumnPalette.length]);
    autumnGroundLeavesMesh.setColorAt(leafPlaced, tintColor);
    leafPlaced++;
  }
  autumnGroundLeavesMesh.count = leafPlaced;
  autumnGroundLeavesMesh.visible = false;
  autumnGroundLeavesMesh.computeBoundingSphere();
  root.add(autumnGroundLeavesMesh);

  // Partículas de folhas caindo lentamente ao vento no Outono
  const fallingLeafGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.11));
  const fallingLeafMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
  );
  const fallingLeafCount = 150;
  const fallingLeavesMesh = new THREE.InstancedMesh(fallingLeafGeo, fallingLeafMat, fallingLeafCount);
  fallingLeavesMesh.frustumCulled = false;
  fallingLeavesMesh.visible = false;
  const fallingLeafOffsets = new Float32Array(fallingLeafCount * 4); // dx, dz, phase, fallSpeed
  const fallingLeafGroundY = new Float32Array(fallingLeafCount).fill(-9999);
  const fallingLeafPrevFrac = new Float32Array(fallingLeafCount).fill(2);
  let lastLeafSamplePlayerX = NaN;
  let lastLeafSamplePlayerZ = NaN;
  for (let i = 0; i < fallingLeafCount; i++) {
    fallingLeafOffsets[i * 4] = (rand() - 0.5) * 34;
    fallingLeafOffsets[i * 4 + 1] = (rand() - 0.5) * 34;
    fallingLeafOffsets[i * 4 + 2] = rand() * Math.PI * 2;
    fallingLeafOffsets[i * 4 + 3] = 0.85 + rand() * 0.85;
    tintColor.setHex(autumnPalette[i % autumnPalette.length]);
    fallingLeavesMesh.setColorAt(i, tintColor);
  }
  root.add(fallingLeavesMesh);

  // Arbustos decorativos (sub-bosque variado instanciado)
  const shrubLobeA = new THREE.DodecahedronGeometry(0.55, 0);
  shrubLobeA.translate(0, 0.42, 0);
  const shrubLobeB = new THREE.DodecahedronGeometry(0.4, 0);
  shrubLobeB.translate(0.35, 0.3, 0.14);
  const shrubLobeC = new THREE.DodecahedronGeometry(0.38, 0);
  shrubLobeC.translate(-0.32, 0.28, -0.18);
  const shrubGeo = trackGeo(mergeCompatibleGeometries([shrubLobeA, shrubLobeB, shrubLobeC]));
  shrubLobeA.dispose();
  shrubLobeB.dispose();
  shrubLobeC.dispose();

  const commonShrubsInstanced = new THREE.InstancedMesh(
    shrubGeo,
    mats.shrubMat,
    Math.max(1, floraLayout.commonShrubs.length)
  );
  floraLayout.commonShrubs.forEach((sh, idx) => {
    const gy = groundHeightAt(sh.x, sh.z);
    dummy.position.set(sh.x, gy - 0.05, sh.z);
    dummy.rotation.set(0, sh.rotY, 0);
    dummy.scale.set(sh.scaleX, sh.scaleY, sh.scaleZ);
    dummy.updateMatrix();
    commonShrubsInstanced.setMatrixAt(idx, dummy.matrix);
    tintColor.setHex(sh.tintHex);
    commonShrubsInstanced.setColorAt(idx, tintColor);
  });
  commonShrubsInstanced.computeBoundingSphere();
  root.add(commonShrubsInstanced);

  // [Mais Arbustos nas Florestas] Variante instanciada de arbusto largo/baixo para variedade visual no sub-bosque
  const broadParts: THREE.BufferGeometry[] = [];
  const bCore = new THREE.OctahedronGeometry(0.62, 1);
  bCore.scale(1.18, 0.58, 1.12);
  bCore.translate(0, 0.34, 0);
  broadParts.push(bCore);
  for (let s = 0; s < 3; s++) {
    const ang = (s / 3) * Math.PI * 2 + 0.4;
    const lobe = new THREE.DodecahedronGeometry(0.38, 0);
    lobe.scale(1.12, 0.65, 1.05);
    lobe.translate(Math.cos(ang) * 0.44, 0.25 + (s % 2) * 0.06, Math.sin(ang) * 0.44);
    broadParts.push(lobe);
  }
  const broadShrubGeo = trackGeo(mergeCompatibleGeometries(broadParts));
  broadParts.forEach((g) => g.dispose());

  const forestBroadShrubsInstanced = new THREE.InstancedMesh(
    broadShrubGeo,
    mats.shrubMat,
    Math.max(1, floraLayout.forestBroadShrubs.length)
  );
  floraLayout.forestBroadShrubs.forEach((sh, idx) => {
    const gy = groundHeightAt(sh.x, sh.z);
    dummy.position.set(sh.x, gy - 0.05, sh.z);
    dummy.rotation.set(0, sh.rotY, 0);
    dummy.scale.set(sh.scaleX, sh.scaleY, sh.scaleZ);
    dummy.updateMatrix();
    forestBroadShrubsInstanced.setMatrixAt(idx, dummy.matrix);
    tintColor.setHex(sh.tintHex);
    forestBroadShrubsInstanced.setColorAt(idx, tintColor);
  });
  forestBroadShrubsInstanced.computeBoundingSphere();
  root.add(forestBroadShrubsInstanced);

  // [Mais Matos & Grama Alta] Tufos instanciados de capim/mato com lâminas variadas
  const tuftBlades: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 5; b++) {
    const bAng = (b / 5) * Math.PI * 2 + (b % 2) * 0.28;
    const bLean = 0.24 + (b % 3) * 0.1;
    const bH = 0.44 + (b % 3) * 0.11;
    const blade = new THREE.ConeGeometry(0.085, bH, 3);
    blade.translate(0, bH * 0.5, 0);
    blade.rotateX(bLean);
    blade.rotateY(bAng);
    blade.translate(Math.sin(bAng) * 0.09, 0, Math.cos(bAng) * 0.09);
    tuftBlades.push(blade);
  }
  const grassTuftGeo = trackGeo(mergeCompatibleGeometries(tuftBlades));
  tuftBlades.forEach((g) => g.dispose());

  const grassTuftsInstanced = new THREE.InstancedMesh(
    grassTuftGeo,
    mats.shrubMat,
    Math.max(1, floraLayout.grassTufts.length)
  );
  floraLayout.grassTufts.forEach((gt, idx) => {
    const gy = groundHeightAt(gt.x, gt.z);
    dummy.position.set(gt.x, gy - 0.03, gt.z);
    dummy.rotation.set(0, gt.rotY, 0);
    dummy.scale.set(gt.scaleX, gt.scaleY, gt.scaleZ);
    dummy.updateMatrix();
    grassTuftsInstanced.setMatrixAt(idx, dummy.matrix);
    tintColor.setHex(gt.tintHex);
    grassTuftsInstanced.setColorAt(idx, tintColor);
  });
  grassTuftsInstanced.computeBoundingSphere();
  root.add(grassTuftsInstanced);

  // [Mais Matos nas Florestas] Moitas altas de capim silvestre de 7 lâminas (1 único draw call)
  const tallBlades: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 7; b++) {
    const bAng = (b / 7) * Math.PI * 2 + (b % 2) * 0.22;
    const bLean = 0.18 + (b % 4) * 0.09;
    const bH = 0.62 + (b % 3) * 0.15;
    const blade = new THREE.ConeGeometry(0.078, bH, 3);
    blade.translate(0, bH * 0.5, 0);
    blade.rotateX(bLean);
    blade.rotateY(bAng);
    blade.translate(Math.sin(bAng) * 0.12, 0, Math.cos(bAng) * 0.12);
    tallBlades.push(blade);
  }
  const tallGrassGeo = trackGeo(mergeCompatibleGeometries(tallBlades));
  tallBlades.forEach((g) => g.dispose());

  const forestTallGrassInstanced = new THREE.InstancedMesh(
    tallGrassGeo,
    mats.shrubMat,
    Math.max(1, floraLayout.forestTallGrass.length)
  );
  floraLayout.forestTallGrass.forEach((gt, idx) => {
    const gy = groundHeightAt(gt.x, gt.z);
    dummy.position.set(gt.x, gy - 0.03, gt.z);
    dummy.rotation.set(0, gt.rotY, 0);
    dummy.scale.set(gt.scaleX, gt.scaleY, gt.scaleZ);
    dummy.updateMatrix();
    forestTallGrassInstanced.setMatrixAt(idx, dummy.matrix);
    tintColor.setHex(gt.tintHex);
    forestTallGrassInstanced.setColorAt(idx, tintColor);
  });
  forestTallGrassInstanced.computeBoundingSphere();
  root.add(forestTallGrassInstanced);

  // Arbustos com frutinhas interativos (folhagem + cachos instanciados)
  const berryBushFoliage = new THREE.InstancedMesh(
    shrubGeo,
    mats.shrubMat,
    Math.max(1, floraLayout.berryBushes.length)
  );
  const berryClusterParts: THREE.BufferGeometry[] = [];
  const berryOffsets: Array<[number, number, number]> = [
    [0.34, 0.56, 0.34],
    [-0.28, 0.62, 0.38],
    [0.42, 0.48, -0.22],
    [-0.36, 0.52, -0.32],
    [0.05, 0.82, 0.18],
    [0.14, 0.72, -0.34],
    [-0.12, 0.44, 0.46],
  ];
  for (const [bx, by, bz] of berryOffsets) {
    const orb = new THREE.OctahedronGeometry(0.085, 0);
    orb.translate(bx, by, bz);
    berryClusterParts.push(orb);
  }
  const berryClusterGeo = trackGeo(mergeCompatibleGeometries(berryClusterParts));
  berryClusterParts.forEach((g) => g.dispose());

  const berryClustersInstanced = new THREE.InstancedMesh(
    berryClusterGeo,
    mats.berryMat,
    Math.max(1, floraLayout.berryBushes.length)
  );
  berryClustersInstanced.frustumCulled = false;
  const berryBushProxyGeo = trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 1.15, 7));

  floraLayout.berryBushes.forEach((bb, idx) => {
    const gy = groundHeightAt(bb.x, bb.z);
    dummy.position.set(bb.x, gy - 0.04, bb.z);
    dummy.rotation.set(0, bb.rotY, 0);
    dummy.scale.setScalar(bb.scale);
    dummy.updateMatrix();
    berryBushFoliage.setMatrixAt(idx, dummy.matrix);
    berryClustersInstanced.setMatrixAt(idx, dummy.matrix);

    tintColor.setHex(0x639c57);
    berryBushFoliage.setColorAt(idx, tintColor);
    tintColor.setHex(bb.berryColorHex);
    berryClustersInstanced.setColorAt(idx, tintColor);

    const bProxy = new THREE.Mesh(berryBushProxyGeo, hitProxyMat);
    bProxy.position.set(bb.x, gy + 0.52, bb.z);
    tagInteractable(bProxy, bb.id);
    root.add(bProxy);
    interactableTargets.push(bProxy);

    interactables.push({
      id: bb.id,
      kind: 'berry_bush',
      label: bb.labelPt,
      hint: '[E] Comer Frutinha',
      x: bb.x,
      y: gy + 0.55,
      z: bb.z,
      radius: 2.75,
    });
  });
  berryBushFoliage.computeBoundingSphere();
  berryClustersInstanced.computeBoundingSphere();
  root.add(berryBushFoliage, berryClustersInstanced);

  const syncBerryBushVisual = (index: number, readyRatio: number) => {
    const bb = floraLayout.berryBushes[index];
    if (!bb) return;
    const gy = groundHeightAt(bb.x, bb.z);
    const s = readyRatio <= 0.01 ? 0.0001 : bb.scale * Math.min(1, readyRatio);
    dummy.position.set(bb.x, gy - 0.04, bb.z);
    dummy.rotation.set(0, bb.rotY, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    berryClustersInstanced.setMatrixAt(index, dummy.matrix);
    berryClustersInstanced.instanceMatrix.needsUpdate = true;
  };

  // Árvores frutíferas (~18% da floresta com frutas presas às copas + colisão para sacudir)
  const fruitOrbGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const fruitStemGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.14, 4);
  fruitStemGeo.translate(0, 0.24, 0);
  const treeFruitGeo = trackGeo(mergeCompatibleGeometries([fruitOrbGeo, fruitStemGeo]));
  fruitOrbGeo.dispose();
  fruitStemGeo.dispose();

  const totalHangingFruits = floraLayout.fruitTrees.reduce((sum, ft) => sum + ft.fruitAnchors.length, 0);
  const hangingFruitsInstanced = new THREE.InstancedMesh(
    treeFruitGeo,
    mats.treeFruitMat,
    Math.max(1, totalHangingFruits)
  );
  hangingFruitsInstanced.frustumCulled = false;

  const fruitTreeInstanceRanges: Array<{ start: number; count: number; anchors: Array<{ x: number; y: number; z: number }> }> = [];
  const fruitTreeProxyGeo = trackGeo(new THREE.CylinderGeometry(1.1, 1.25, 3.6, 6));

  let fruitCursor = 0;
  floraLayout.fruitTrees.forEach((ft) => {
    const baseY = groundHeightAt(ft.x, ft.z) - (ft.treeKind === 'pine' ? 0.3 : 0.35);
    const start = fruitCursor;
    const worldAnchors: Array<{ x: number; y: number; z: number }> = [];
    for (const anch of ft.fruitAnchors) {
      const wy = baseY + anch.worldYOffset;
      worldAnchors.push({ x: anch.worldX, y: wy, z: anch.worldZ });
      dummy.position.set(anch.worldX, wy, anch.worldZ);
      dummy.rotation.set(0, (fruitCursor * 1.1) % (Math.PI * 2), 0);
      dummy.scale.setScalar(Math.max(0.85, ft.scale * 0.92));
      dummy.updateMatrix();
      hangingFruitsInstanced.setMatrixAt(fruitCursor, dummy.matrix);
      tintColor.setHex(ft.fruitColorHex);
      hangingFruitsInstanced.setColorAt(fruitCursor, tintColor);
      fruitCursor++;
    }
    fruitTreeInstanceRanges.push({ start, count: ft.fruitAnchors.length, anchors: worldAnchors });

    const ftProxy = new THREE.Mesh(fruitTreeProxyGeo, hitProxyMat);
    ftProxy.position.set(ft.x, baseY + 1.8, ft.z);
    tagInteractable(ftProxy, ft.id);
    root.add(ftProxy);
    interactableTargets.push(ftProxy);

    interactables.push({
      id: ft.id,
      kind: 'fruit_tree',
      label: 'Árvore Frutífera',
      hint: '[E] Sacudir Árvore',
      x: ft.x,
      y: baseY + 1.5,
      z: ft.z,
      radius: 3.1,
    });
  });
  hangingFruitsInstanced.computeBoundingSphere();
  root.add(hangingFruitsInstanced);

  const syncFruitTreeVisual = (index: number, regrowRatio: number) => {
    const ft = floraLayout.fruitTrees[index];
    const range = fruitTreeInstanceRanges[index];
    if (!ft || !range) return;
    const s = regrowRatio <= 0.01 ? 0.0001 : Math.max(0.85, ft.scale * 0.92) * Math.min(1, regrowRatio);
    for (let k = 0; k < range.count; k++) {
      const pos = range.anchors[k];
      dummy.position.set(pos.x, pos.y, pos.z);
      dummy.rotation.set(0, ((range.start + k) * 1.1) % (Math.PI * 2), 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      hangingFruitsInstanced.setMatrixAt(range.start + k, dummy.matrix);
    }
    hangingFruitsInstanced.instanceMatrix.needsUpdate = true;
  };

  // Pool reutilizável de frutas caídas no chão ao sacudir árvores frutíferas
  const fallenFruitPool: Array<{
    id: string;
    active: boolean;
    fruitType: TreeFruitType;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    group: THREE.Group;
    meshMat: THREE.MeshLambertMaterial;
    interactable: InteractableInfo;
  }> = [];
  const fallenProxyGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.85, 0.95));
  for (let i = 0; i < 16; i++) {
    const id = `fallen_fruit_${i}`;
    const fg = new THREE.Group();
    const fMat = trackMat(
      mats.makeMat({ color: 0xe63939, emissive: 0x3b120c, emissiveIntensity: 0.35 })
    );
    const fMesh = new THREE.Mesh(treeFruitGeo, fMat);
    fMesh.scale.setScalar(1.05);
    const fProxy = new THREE.Mesh(fallenProxyGeo, hitProxyMat);
    fProxy.position.y = 0.25;
    fg.add(fMesh, fProxy);
    fg.visible = false;
    tagInteractable(fg, id);
    root.add(fg);
    interactableTargets.push(fg);

    const info: InteractableInfo = {
      id,
      kind: 'fallen_fruit',
      label: 'Fruta Silvestre Caída',
      hint: '[E] FRUTA SILVESTRE',
      x: 0,
      y: -80,
      z: 0,
      radius: 2.75,
    };
    interactables.push(info);
    fallenFruitPool.push({
      id,
      active: false,
      fruitType: 'apple',
      x: 0,
      y: -80,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      group: fg,
      meshMat: fMat,
      interactable: info,
    });
  }

  let nextFallenSlot = 0;
  const spawnFallenFruits = (treeIndex: number, dropCount: number) => {
    const ft = floraLayout.fruitTrees[treeIndex];
    const range = fruitTreeInstanceRanges[treeIndex];
    if (!ft || !range) return;
    const clampedCount = Math.max(1, Math.min(dropCount, range.anchors.length));
    for (let k = 0; k < clampedCount; k++) {
      const slot = fallenFruitPool[nextFallenSlot % fallenFruitPool.length];
      nextFallenSlot++;
      const anch = range.anchors[k];
      const dx = anch.x - ft.x;
      const dz = anch.z - ft.z;
      const dLen = Math.hypot(dx, dz) || 1;
      const outSpeed = 1.65 + (k % 2) * 0.55;
      slot.active = true;
      slot.fruitType = ft.fruitType;
      slot.x = anch.x;
      slot.y = anch.y;
      slot.z = anch.z;
      slot.vx = (dx / dLen) * outSpeed + (rand() - 0.5) * 0.45;
      slot.vy = 1.2 + rand() * 0.9;
      slot.vz = (dz / dLen) * outSpeed + (rand() - 0.5) * 0.45;
      slot.meshMat.color.setHex(ft.fruitColorHex);
      slot.group.position.set(slot.x, slot.y, slot.z);
      slot.group.visible = true;
      slot.interactable.x = slot.x;
      slot.interactable.y = slot.y + 0.18;
      slot.interactable.z = slot.z;
    }
  };

  const collectFallenFruit = (
    slotId: string
  ): { fruitType: TreeFruitType; x: number; y: number; z: number } | null => {
    const slot = fallenFruitPool.find((f) => f.id === slotId && f.active);
    if (!slot) return null;
    const result = { fruitType: slot.fruitType, x: slot.x, y: slot.y, z: slot.z };
    slot.active = false;
    slot.group.visible = false;
    slot.interactable.y = -80;
    return result;
  };

  const resetNatureInteractables = () => {
    for (let i = 0; i < floraLayout.berryBushes.length; i++) {
      syncBerryBushVisual(i, 1);
    }
    for (let i = 0; i < floraLayout.fruitTrees.length; i++) {
      syncFruitTreeVisual(i, 1);
    }
    for (const slot of fallenFruitPool) {
      slot.active = false;
      slot.group.visible = false;
      slot.interactable.y = -80;
    }
  };

  // Pool de partículas 3D para feedback visual de coleta de frutinhas e frutas
  const BURST_PARTICLE_COUNT = 32;
  const burstPos = new Float32Array(BURST_PARTICLE_COUNT * 3);
  const burstCol = new Float32Array(BURST_PARTICLE_COUNT * 3);
  const burstVel = new Float32Array(BURST_PARTICLE_COUNT * 3);
  const burstLife = new Float32Array(BURST_PARTICLE_COUNT);
  for (let i = 0; i < BURST_PARTICLE_COUNT; i++) {
    burstPos[i * 3 + 1] = -999;
  }
  const burstGeo = trackGeo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  burstGeo.setAttribute('color', new THREE.BufferAttribute(burstCol, 3));
  const burstMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.19,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      fog: false,
    })
  );
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  root.add(burstPoints);

  let nextBurstCursor = 0;
  const burstColorScratch = new THREE.Color();
  const spawnNatureBurst = (x: number, y: number, z: number, colorHex: number) => {
    burstColorScratch.setHex(colorHex);
    for (let k = 0; k < 12; k++) {
      const idx = nextBurstCursor % BURST_PARTICLE_COUNT;
      nextBurstCursor++;
      const ang = (k / 12) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 1.4 + Math.random() * 1.9;
      burstPos[idx * 3] = x;
      burstPos[idx * 3 + 1] = y + 0.15;
      burstPos[idx * 3 + 2] = z;
      burstVel[idx * 3] = Math.cos(ang) * spd;
      burstVel[idx * 3 + 1] = 2.4 + Math.random() * 2.1;
      burstVel[idx * 3 + 2] = Math.sin(ang) * spd;
      burstCol[idx * 3] = burstColorScratch.r;
      burstCol[idx * 3 + 1] = burstColorScratch.g;
      burstCol[idx * 3 + 2] = burstColorScratch.b;
      burstLife[idx] = 0.72 + Math.random() * 0.28;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.color.needsUpdate = true;
  };

  let lilyPadsSyncedOnce = false;

  // Atualiza animação suave das vitórias-régias, física das frutas caídas e partículas naturais
  const updateFloraEffects = (
    dt: number,
    elapsed: number,
    playerX?: number,
    playerZ?: number,
    enableParticles = true
  ) => {
    let shouldAnimateLilyPads = !lilyPadsSyncedOnce;
    if (!shouldAnimateLilyPads) {
      if (playerX === undefined || playerZ === undefined || !Number.isFinite(playerX) || !Number.isFinite(playerZ)) {
        shouldAnimateLilyPads = true;
      } else {
        const maxDistSq = 78 * 78;
        for (let i = 0; i < FOREST_LAKES.length; i++) {
          const lake = FOREST_LAKES[i];
          const dx = playerX - lake.x;
          const dz = playerZ - lake.z;
          if (dx * dx + dz * dz <= maxDistSq) {
            shouldAnimateLilyPads = true;
            break;
          }
        }
      }
    }

    if (shouldAnimateLilyPads && LAKE_AQUATIC_FLORA.lilyPads.length > 0) {
      lilyPadsSyncedOnce = true;
      // Leve balanço das vitórias-régias na superfície dos lagos (sem alocação de objetos por quadro)
      for (let i = 0; i < LAKE_AQUATIC_FLORA.lilyPads.length; i++) {
        const pad = LAKE_AQUATIC_FLORA.lilyPads[i];
        const bob = Math.sin(elapsed * 1.45 + pad.x * 0.7 + pad.z * 0.5) * 0.018;
        aqDummy.position.set(pad.x, pad.y + bob, pad.z);
        aqDummy.rotation.set(
          Math.sin(elapsed * 1.1 + i) * 0.03,
          pad.rotY,
          Math.cos(elapsed * 0.95 + i) * 0.03
        );
        aqDummy.scale.set(pad.radius, 1, pad.radius);
        aqDummy.updateMatrix();
        lilyPadsInstanced.setMatrixAt(i, aqDummy.matrix);
      }
      lilyPadsInstanced.instanceMatrix.needsUpdate = true;
    }

    // Queda com quique das frutas derrubadas das árvores
    for (const slot of fallenFruitPool) {
      if (!slot.active) continue;
      slot.vy -= 14.5 * dt;
      slot.x += slot.vx * dt;
      slot.y += slot.vy * dt;
      slot.z += slot.vz * dt;
      const floorY = groundHeightAt(slot.x, slot.z) + 0.22;
      if (slot.y <= floorY) {
        slot.y = floorY;
        if (Math.abs(slot.vy) > 1.35) {
          slot.vy = -slot.vy * 0.36;
          slot.vx *= 0.65;
          slot.vz *= 0.65;
        } else {
          slot.vy = 0;
          slot.vx *= 0.72;
          slot.vz *= 0.72;
        }
      }
      slot.group.position.set(slot.x, slot.y, slot.z);
      slot.group.rotation.y += dt * (Math.hypot(slot.vx, slot.vz) > 0.2 ? 2.5 : 0.45);
      slot.interactable.x = slot.x;
      slot.interactable.y = slot.y + 0.16;
      slot.interactable.z = slot.z;
    }

    burstPoints.visible = enableParticles;
    if (!enableParticles) return;

    // Partículas de coleta
    let anyBurst = false;
    for (let i = 0; i < BURST_PARTICLE_COUNT; i++) {
      if (burstLife[i] <= 0) continue;
      anyBurst = true;
      burstLife[i] -= dt;
      if (burstLife[i] <= 0) {
        burstPos[i * 3 + 1] = -999;
      } else {
        burstVel[i * 3 + 1] -= 6.8 * dt;
        burstPos[i * 3] += burstVel[i * 3] * dt;
        burstPos[i * 3 + 1] += burstVel[i * 3 + 1] * dt;
        burstPos[i * 3 + 2] += burstVel[i * 3 + 2] * dt;
      }
    }
    if (anyBurst) {
      burstGeo.attributes.position.needsUpdate = true;
    }
  };

  const cliffGeo = trackGeo(new THREE.ConeGeometry(28, 52, 5));
  const cliffCount = 42;
  const cliffs = new THREE.InstancedMesh(cliffGeo, mats.stoneMat, cliffCount);
  for (let i = 0; i < cliffCount; i++) {
    const a = (i / cliffCount) * Math.PI * 2;
    const r = WORLD_RADIUS + 14;
    dummy.position.set(Math.cos(a) * r, 16, Math.sin(a) * r);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1.3 + (i % 3) * 0.3, 0.9 + (i % 4) * 0.25, 1.3);
    dummy.updateMatrix();
    cliffs.setMatrixAt(i, dummy.matrix);
  }
  cliffs.computeBoundingSphere();
  root.add(cliffs);

  // 7C. Trunk Colliders + Daytime Forest Wildlife
  const treeColliders: AabbCollider[] = [];
  for (const t of treeCoords) {
    const gy = groundHeightAt(t.x, t.z);
    const half = 0.52 * t.s;
    treeColliders.push({
      minX: t.x - half,
      maxX: t.x + half,
      minZ: t.z - half,
      maxZ: t.z + half,
      maxY: gy + 7.2 * t.s,
    });
  }
  for (const t of twistedCoords) {
    const gy = groundHeightAt(t.x, t.z);
    const half = 0.72 * t.s;
    treeColliders.push({
      minX: t.x - half,
      maxX: t.x + half,
      minZ: t.z - half,
      maxZ: t.z + half,
      maxY: gy + 10.5 * t.s,
    });
  }

  const forestObstacleCircles: ForestObstacleCircle[] = [
    ...treeCoords.map((t) => ({ x: t.x, z: t.z, radius: 0.9 * t.s })),
    ...twistedCoords.map((t) => ({ x: t.x, z: t.z, radius: 1.15 * t.s })),
  ];
  const critters = buildForestFauna(
    root,
    mats,
    forestObstacleCircles,
    sampleTerrainSurfaceY,
    interactables,
    interactableTargets,
    trackGeo,
    hitProxyMat,
    tagInteractable,
    textures,
    rand
  );

  // Abrigos naturais de margem (troncos ocos e montes de folhas) perto dos sapos para proteção no Inverno
  const frogList = critters.filter((c) => c.kind === 'frog');
  if (frogList.length > 0) {
    const shelterLogGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.72, 6, 1, false, 0, Math.PI));
    shelterLogGeo.rotateZ(Math.PI / 2);
    const shelterHollowGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.66, 6));
    shelterHollowGeo.rotateZ(Math.PI / 2);
    const shelterMoundGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
    shelterMoundGeo.scale(1.15, 0.55, 1.05);

    const shelterHollowMat = trackMat(new THREE.MeshLambertMaterial({ color: 0x0b0b0d }));
    const shelterLogsMesh = new THREE.InstancedMesh(shelterLogGeo, mats.barkMat, frogList.length);
    const shelterHollowsMesh = new THREE.InstancedMesh(shelterHollowGeo, shelterHollowMat, frogList.length);
    const shelterMoundsMesh = new THREE.InstancedMesh(shelterMoundGeo, mats.shrubMat, frogList.length);

    frogList.forEach((frog, idx) => {
      let nearestLake = FOREST_LAKES[0];
      let nearestLakeDist = Infinity;
      for (const fl of FOREST_LAKES) {
        const d = Math.hypot(frog.homeX - fl.x, frog.homeZ - fl.z);
        if (d < nearestLakeDist) {
          nearestLakeDist = d;
          nearestLake = fl;
        }
      }
      const lake = sampleLakeStateAt(frog.homeX, frog.homeZ);
      const useLakeDir = lake.edgeDist < 12 && Boolean(nearestLake);
      const outDirX = useLakeDir && nearestLake ? frog.homeX - nearestLake.x : 0.7;
      const outDirZ = useLakeDir && nearestLake ? frog.homeZ - nearestLake.z : 0.7;
      const len = Math.max(0.01, Math.hypot(outDirX, outDirZ));
      let sx = frog.homeX + (outDirX / len) * 0.95;
      let sz = frog.homeZ + (outDirZ / len) * 0.95;
      if (sampleLakeStateAt(sx, sz).inLake) {
        sx += (outDirX / len) * 1.1;
        sz += (outDirZ / len) * 1.1;
      }
      const sy = sampleTerrainSurfaceY(sx, sz);
      const yaw = Math.atan2(outDirX, outDirZ) + 0.35;
      frog.shelterX = sx;
      frog.shelterZ = sz;

      dummy.position.set(sx, sy + 0.04, sz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shelterLogsMesh.setMatrixAt(idx, dummy.matrix);
      shelterHollowsMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(sx - Math.sin(yaw) * 0.25, sy + 0.06, sz - Math.cos(yaw) * 0.25);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shelterMoundsMesh.setMatrixAt(idx, dummy.matrix);
    });
    shelterLogsMesh.computeBoundingSphere();
    shelterHollowsMesh.computeBoundingSphere();
    shelterMoundsMesh.computeBoundingSphere();
    root.add(shelterLogsMesh, shelterHollowsMesh, shelterMoundsMesh);
  }

  let lastAppliedFlowerScale = 1;
  const leafDummy = new THREE.Object3D();
  const syncSeasonalWorldVisuals = (
    seasonState: SeasonBlendState,
    elapsed: number,
    playerX: number,
    playerZ: number,
    particleDensity = 1,
    insideCabin = false
  ) => {
    const winter = seasonState.weights.winter;
    const hideFlowersInWinter = winter >= 0.55;
    const targetFlowerScale = hideFlowersInWinter
      ? 0
      : Math.max(
          0.35,
          1.16 * seasonState.weights.spring +
            1.0 * seasonState.weights.summer +
            0.72 * seasonState.weights.autumn +
            0.25 * winter
        );

    for (const fg of seasonalFlowerGroups) {
      fg.mesh.visible = !hideFlowersInWinter;
    }

    if (!hideFlowersInWinter && Math.abs(targetFlowerScale - lastAppliedFlowerScale) > 0.025) {
      lastAppliedFlowerScale = targetFlowerScale;
      for (const fg of seasonalFlowerGroups) {
        fg.list.forEach((fl, idx) => {
          const gy = groundHeightAt(fl.x, fl.z);
          leafDummy.position.set(fl.x, gy - 0.02, fl.z);
          leafDummy.rotation.set(0, fl.rotY, 0);
          leafDummy.scale.setScalar(fl.scale * targetFlowerScale);
          leafDummy.updateMatrix();
          fg.mesh.setMatrixAt(idx, leafDummy.matrix);
        });
        fg.mesh.instanceMatrix.needsUpdate = true;
      }
    }

    autumnGroundLeavesMesh.visible = seasonState.autumnLeafFactor > 0.08;

    const driftWeight = seasonState.weights.autumn;
    if (driftWeight > 0.08 && particleDensity > 0 && !insideCabin) {
      fallingLeavesMesh.visible = true;
      const densityClamped = Math.max(0.25, Math.min(1, particleDensity));
      const activeCount = Math.min(
        fallingLeafCount,
        Math.max(12, Math.floor(fallingLeafCount * Math.min(1, driftWeight * 1.1) * densityClamped))
      );
      fallingLeavesMesh.count = activeCount;
      const playerShifted =
        !Number.isFinite(lastLeafSamplePlayerX) ||
        (playerX - lastLeafSamplePlayerX) * (playerX - lastLeafSamplePlayerX) +
          (playerZ - lastLeafSamplePlayerZ) * (playerZ - lastLeafSamplePlayerZ) >
          4.0;
      if (playerShifted) {
        lastLeafSamplePlayerX = playerX;
        lastLeafSamplePlayerZ = playerZ;
      }
      for (let i = 0; i < activeCount; i++) {
        const dx = fallingLeafOffsets[i * 4];
        const dz = fallingLeafOffsets[i * 4 + 1];
        const phase = fallingLeafOffsets[i * 4 + 2];
        const speed = fallingLeafOffsets[i * 4 + 3];
        const px = playerX + dx + Math.sin(elapsed * 0.65 + phase) * 1.8;
        const pz = playerZ + dz + Math.cos(elapsed * 0.55 + phase * 1.3) * 1.8;
        const dropFrac = ((elapsed * speed * 0.16 + phase * 0.159) % 1 + 1) % 1;
        if (
          playerShifted ||
          fallingLeafGroundY[i] < -9000 ||
          dropFrac < fallingLeafPrevFrac[i]
        ) {
          fallingLeafGroundY[i] = groundHeightAt(px, pz);
        }
        fallingLeafPrevFrac[i] = dropFrac;
        const gy = fallingLeafGroundY[i];
        const py = gy + 0.15 + (1 - dropFrac) * 9.5;
        leafDummy.position.set(px, py, pz);
        leafDummy.rotation.set(
          elapsed * 1.7 + phase,
          elapsed * 1.2 + phase * 0.7,
          Math.sin(elapsed * 2.1 + phase) * 0.8
        );
        leafDummy.scale.setScalar(0.8 + 0.4 * Math.sin(phase));
        leafDummy.updateMatrix();
        fallingLeavesMesh.setMatrixAt(i, leafDummy.matrix);
      }
      fallingLeavesMesh.instanceMatrix.needsUpdate = true;
    } else {
      fallingLeavesMesh.visible = false;
    }
  };

  // 7D. Morcegos Noturnos na floresta (fornecem Asa de Morcego ao abordar com cuidado e emitem som 3D)
  const batBodyMat = mats.makeMat({ color: 0x3a2a4d });
  const batWingMat = mats.makeMat({ color: 0x5c3f80, side: THREE.DoubleSide });
  const batEyeMat = mats.makeMat({
    color: 0xffc866,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.25,
  });
  const batBodyGeo = trackGeo(new THREE.SphereGeometry(0.15, 6, 5));
  const batEarGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.11, 4));
  const batEyeGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.032, 0.032));
  const batWingGeo = trackGeo(new THREE.PlaneGeometry(0.42, 0.24));
  batWingGeo.translate(0.21, 0, 0);

  const batSpots: ReadonlyArray<{ x: number; z: number; orbit: number }> = [
    { x: -24, z: 32, orbit: 2.1 },
    { x: 26, z: 36, orbit: 2.3 },
    { x: -58, z: 72, orbit: 2.6 },
    { x: 64, z: 78, orbit: 2.5 },
    { x: -118, z: 108, orbit: 2.4 },
    { x: 128, z: 110, orbit: 2.4 },
    { x: -180, z: 158, orbit: 2.6 },
    { x: 184, z: 162, orbit: 2.6 },
    { x: -54, z: 224, orbit: 2.8 },
    { x: 52, z: 236, orbit: 2.7 },
    { x: -255, z: 222, orbit: 2.6 },
    { x: 256, z: 242, orbit: 2.6 },
  ];

  const bats: WorldBatRig[] = [];
  batSpots.forEach((spot, idx) => {
    const id = `bat-${idx + 1}`;
    const gy = sampleTerrainSurfaceY(spot.x, spot.z);
    const homeY = gy + 1.48;
    const grp = new THREE.Group();
    grp.position.set(spot.x, homeY, spot.z);

    const bodyMesh = new THREE.Mesh(batBodyGeo, batBodyMat);
    bodyMesh.scale.set(0.85, 1.05, 1.15);
    const earL = new THREE.Mesh(batEarGeo, batBodyMat);
    earL.position.set(-0.075, 0.14, 0.04);
    earL.rotation.z = 0.25;
    const earR = new THREE.Mesh(batEarGeo, batBodyMat);
    earR.position.set(0.075, 0.14, 0.04);
    earR.rotation.z = -0.25;
    const eyeL = new THREE.Mesh(batEyeGeo, batEyeMat);
    eyeL.position.set(-0.055, 0.04, 0.13);
    const eyeR = new THREE.Mesh(batEyeGeo, batEyeMat);
    eyeR.position.set(0.055, 0.04, 0.13);

    const wingL = new THREE.Mesh(batWingGeo, batWingMat);
    wingL.position.set(-0.1, 0.02, 0);
    wingL.scale.x = -1;
    const wingR = new THREE.Mesh(batWingGeo, batWingMat);
    wingR.position.set(0.1, 0.02, 0);

    const hitProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.05, 1.15)), hitProxyMat);
    grp.add(bodyMesh, earL, earR, eyeL, eyeR, wingL, wingR, hitProxy);
    tagInteractable(grp, id);
    root.add(grp);
    interactableTargets.push(grp);

    const info: InteractableInfo = {
      id,
      kind: 'bat',
      label: 'Morcego Noturno',
      hint: '[E] ASA DE MORCEGO',
      x: spot.x,
      y: homeY,
      z: spot.z,
      radius: 3.0,
      ingredientId: 'asa_morcego',
    };
    interactables.push(info);
    bats.push({
      id,
      group: grp,
      wingL,
      wingR,
      homeX: spot.x,
      homeY,
      homeZ: spot.z,
      x: spot.x,
      y: homeY,
      z: spot.z,
      phase: idx * 1.17,
      orbitRadius: spot.orbit,
      cooldown: 0,
      scaredTimer: 0,
      soundCooldown: 1.5 + (idx % 4) * 1.1,
      captured: false,
      pitchJitter: 0.92 + (idx % 5) * 0.04,
      interactable: info,
    });
  });

  const resetWorldBats = () => {
    for (const b of bats) {
      b.captured = false;
      b.cooldown = 0;
      b.scaredTimer = 0;
      b.soundCooldown = 1.5 + (b.phase % 3);
      b.x = b.homeX;
      b.y = b.homeY;
      b.z = b.homeZ;
      b.group.position.set(b.homeX, b.homeY, b.homeZ);
      b.group.visible = true;
      b.interactable.x = b.homeX;
      b.interactable.y = b.homeY;
      b.interactable.z = b.homeZ;
    }
  };

  // 8. Three Modular 4-Block Towns (Clarabóia dos Cogumelos, Ponte do Espelho d'Água, Raiz Oca do Salgueiro)
  const {
    deliveryVisuals,
    npcGroups,
    townResidents,
    townPhotoLandmarks,
    townGroups,
    shortcutMarkersGroup,
    syncTownSignsLanguage,
    updateTownAtmosphere,
  } = buildThreeTowns(
    root,
    mats,
    interactables,
    interactableTargets,
    ambientLights,
    trackGeo,
    trackMat,
    hitProxyMat,
    tagInteractable,
    textures,
    groundSurfaceTargets
  );

  // 9. Dense Canopy Branch Arches (Forced Dragonfly Landing Zones — grounded & pivot-connected)
  const canopyArchesGroup = new THREE.Group();
  for (const zone of FLIGHT_HAZARD_ZONES) {
    if (!zone.id.startsWith('canopy-') || zone.id.startsWith('canopy-bridge-')) continue;
    const gy = groundHeightAt(zone.x, zone.z);
    for (const offset of [-5.5, 0, 5.5]) {
      const canopyGroup = new THREE.Group();
      const groupX = zone.x + offset * 0.55;
      const groupZ = zone.z + offset;
      canopyGroup.position.set(groupX, gy, groupZ);

      for (const side of [-1, 1] as const) {
        const sideGroundY = groundHeightAt(groupX + side * 5.6, groupZ);
        const builtArch = buildCanopyArchSide(side, sideGroundY - gy);
        const trunk = new THREE.Mesh(trackGeo(builtArch.trunk.geometry), mats.willowRootMat);
        const branch = new THREE.Mesh(trackGeo(builtArch.archLimb.geometry), mats.willowRootMat);
        canopyGroup.add(trunk, branch);

        const crownA = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.1, 0)), mats.foliageMat);
        crownA.scale.set(1.3, 0.72, 1.3);
        crownA.position.copy(builtArch.trunkCrownCenter);

        const crownB = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.35, 0)), mats.foliageMat);
        crownB.scale.set(1.4, 0.68, 1.4);
        crownB.position.copy(builtArch.limbCrownCenter);
        canopyGroup.add(crownA, crownB);
      }
      canopyArchesGroup.add(canopyGroup);
    }
  }
  root.add(canopyArchesGroup);
  mergeStaticGroupMeshes(canopyArchesGroup, { trackGeo });

  // 10. Placas de direção nas estradas removidas para manter o trajeto livre de obstáculos
  const signposts: CrossroadsSignpost[] = [];

  // 11. Nocturnal Encounter Pool (1 reusable rig per archetype, activated by progression & route director)
  const monsters: NightMonsterVisual[] = buildNightMonsters({
    mats,
    trackGeo,
    trackMat,
    trackTex: (t) => {
      textures.push(t);
      return t;
    },
  });
  monsters.forEach((m) => root.add(m.group));
  const roadGiant = buildRoadGiantVisual({
    mats,
    trackGeo,
    trackMat,
    trackTex: (t) => {
      textures.push(t);
      return t;
    },
  });
  root.add(roadGiant.group);

  // 11B. Reusable Dropped Packed Parcel (when Fadas-Gralha knock down a packed box)
  const droppedParcelGroup = new THREE.Group();
  const droppedCrate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.42, 0.54)),
    mats.makeMat({ color: 0xb88652, emissive: 0x3b2814, emissiveIntensity: 0.45 })
  );
  droppedCrate.position.y = 0.21;
  const droppedWax = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 6)),
    mats.makeMat({ color: 0xd4374a, emissive: 0x801a26, emissiveIntensity: 0.7 })
  );
  droppedWax.position.y = 0.44;
  const droppedProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.95, 1.15)), hitProxyMat);
  droppedProxy.position.y = 0.38;
  droppedParcelGroup.add(droppedCrate, droppedWax, droppedProxy);
  tagInteractable(droppedParcelGroup, 'dropped-parcel');
  droppedParcelGroup.visible = false;
  root.add(droppedParcelGroup);
  interactableTargets.push(droppedParcelGroup);

  const droppedParcelInteractable: InteractableInfo = {
    id: 'dropped-parcel',
    kind: 'dropped_parcel',
    label: 'Caixa Embalada Derrubada',
    hint: '[E] CAIXA EMBALADA',
    x: 0,
    y: -50,
    z: 0,
    radius: 2.8,
  };
  interactables.push(droppedParcelInteractable);

  // 11C. Rare Relocatable Forest Campfires (3 active scattered across West/East/North clearings)
  interface CampfireRig {
    id: string;
    group: THREE.Group;
    interactable: InteractableInfo;
    light: THREE.PointLight;
    emberMat: THREE.MeshLambertMaterial;
    outerFlame: THREE.Mesh;
    midFlame: THREE.Mesh;
    coreFlame: THREE.Mesh;
    sparks: THREE.Points;
    sparkGeo: THREE.BufferGeometry;
    sparkPositions: Float32Array;
    sparkPhases: Float32Array;
    phase: number;
  }

  const campfireRigs: CampfireRig[] = [];
  const stoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const ashBedGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.75, 0.08, 8));
  const emberBedGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
  const logGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.105, 1.08, 6));
  const flameOuterGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.88, 5));
  flameOuterGeo.translate(0, 0.44, 0);
  const flameMidGeo = trackGeo(new THREE.ConeGeometry(0.21, 0.66, 5));
  flameMidGeo.translate(0, 0.33, 0);
  const flameCoreGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.42, 4));
  flameCoreGeo.translate(0, 0.21, 0);
  const campfireHitGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 1.9, 8));

  const ashMat = trackMat(
    mats.makeMat({ color: 0x221b18, emissive: 0x160a04, emissiveIntensity: 0.35 })
  );
  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff6718, fog: false })
  );
  const flameMidMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffb62e, fog: false })
  );
  const flameCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfff4ad, fog: false })
  );
  const sparkMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffb84d,
      size: 0.11,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.92,
      fog: false,
      depthWrite: false,
    })
  );

  const SPARK_COUNT = 14;
  for (let i = 0; i < CAMPFIRE_COUNT; i++) {
    const id = `forest_campfire_${i}`;
    const cfGroup = new THREE.Group();

    const ashBed = new THREE.Mesh(ashBedGeo, ashMat);
    ashBed.position.y = 0.04;
    cfGroup.add(ashBed);

    // 8 low-poly cobble stones around the hearth pit
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2 + (s % 2) * 0.12;
      const stone = new THREE.Mesh(stoneGeo, mats.stoneMat);
      stone.position.set(Math.cos(ang) * 0.78, 0.11, Math.sin(ang) * 0.78);
      stone.rotation.set(s * 0.7, ang, s * 0.4);
      stone.scale.set(1.15, 0.68, 0.95);
      cfGroup.add(stone);
    }

    const emberMat = trackMat(
      mats.makeMat({
        color: 0xff4b12,
        emissive: 0xff5a14,
        emissiveIntensity: 1.35,
      })
    );
    const emberBed = new THREE.Mesh(emberBedGeo, emberMat);
    emberBed.position.y = 0.11;
    emberBed.scale.set(1.25, 0.34, 1.25);
    cfGroup.add(emberBed);

    // 4 crossed firewood logs forming a teepee/cradle
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + 0.35;
      const log = new THREE.Mesh(logGeo, mats.barkMat);
      log.position.set(Math.cos(ang) * 0.22, 0.22, Math.sin(ang) * 0.22);
      log.rotation.order = 'YXZ';
      log.rotation.y = ang;
      log.rotation.x = 1.05;
      cfGroup.add(log);
    }

    const outerFlame = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    outerFlame.position.y = 0.16;
    const midFlame = new THREE.Mesh(flameMidGeo, flameMidMat);
    midFlame.position.y = 0.2;
    midFlame.rotation.y = 0.55;
    const coreFlame = new THREE.Mesh(flameCoreGeo, flameCoreMat);
    coreFlame.position.y = 0.22;
    coreFlame.rotation.y = 1.1;
    cfGroup.add(outerFlame, midFlame, coreFlame);

    const sparkPositions = new Float32Array(SPARK_COUNT * 3);
    const sparkPhases = new Float32Array(SPARK_COUNT);
    for (let p = 0; p < SPARK_COUNT; p++) {
      sparkPhases[p] = (p / SPARK_COUNT) + rand() * 0.15;
    }
    const sparkGeo = trackGeo(new THREE.BufferGeometry());
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    cfGroup.add(sparks);

    const fireLight = new THREE.PointLight(0xff8e3c, 3.2, 18.0, 1.35);
    fireLight.position.set(0, 0.95, 0);
    cfGroup.add(fireLight);
    ambientLights.push(fireLight);

    const cfProxy = new THREE.Mesh(campfireHitGeo, hitProxyMat);
    cfProxy.position.y = 0.85;
    cfGroup.add(cfProxy);

    tagInteractable(cfGroup, id);
    root.add(cfGroup);
    interactableTargets.push(cfGroup);

    const cfInfo: InteractableInfo = {
      id,
      kind: 'campfire',
      label: 'Fogueira da Floresta',
      hint: '[E] Aquecer as Mãos',
      x: 0,
      y: 0,
      z: 0,
      radius: 3.1,
    };
    interactables.push(cfInfo);

    campfireRigs.push({
      id,
      group: cfGroup,
      interactable: cfInfo,
      light: fireLight,
      emberMat,
      outerFlame,
      midFlame,
      coreFlame,
      sparks,
      sparkGeo,
      sparkPositions,
      sparkPhases,
      phase: i * 2.17 + 0.5,
    });
  }

  const syncCampfireLocations = (
    indices: ReadonlyArray<number>
  ): Array<{ x: number; y: number; z: number }> => {
    const resolved = normalizeCampfireIndices(indices);
    const positions: Array<{ x: number; y: number; z: number }> = [];
    for (let i = 0; i < campfireRigs.length; i++) {
      const rig = campfireRigs[i];
      const spot = FOREST_CAMPFIRE_SPOTS[resolved[i] % FOREST_CAMPFIRE_SPOTS.length];
      const gy = groundHeightAt(spot.x, spot.z);
      rig.group.position.set(spot.x, gy, spot.z);
      rig.group.rotation.y = spot.yaw;
      rig.interactable.x = spot.x;
      rig.interactable.y = gy + 0.65;
      rig.interactable.z = spot.z;
      positions.push({ x: spot.x, y: gy, z: spot.z });
    }
    return positions;
  };
  syncCampfireLocations([0, 6, 12]);

  const updateCampfiresAnimation = (
    _dt: number,
    elapsed: number,
    nightFactor: number,
    playerX?: number,
    playerZ?: number,
    maxDist = 92,
    enableParticles = true
  ) => {
    const hasPlayerPos =
      playerX !== undefined &&
      playerZ !== undefined &&
      Number.isFinite(playerX) &&
      Number.isFinite(playerZ);
    const maxDistSq = maxDist * maxDist;

    for (const rig of campfireRigs) {
      if (hasPlayerPos) {
        const dx = rig.group.position.x - playerX;
        const dz = rig.group.position.z - playerZ;
        if (dx * dx + dz * dz > maxDistSq) {
          rig.sparks.visible = false;
          continue;
        }
      }

      const t = elapsed + rig.phase;
      const flickerA = Math.sin(t * 11.4) * 0.5 + Math.sin(t * 19.7) * 0.5;
      const flickerB = Math.cos(t * 14.2) * 0.5 + Math.sin(t * 23.1) * 0.5;

      rig.outerFlame.scale.set(
        0.92 + flickerA * 0.14,
        0.88 + flickerB * 0.22,
        0.92 - flickerA * 0.12
      );
      rig.outerFlame.rotation.y = t * 1.1;
      rig.outerFlame.rotation.z = flickerA * 0.12;

      rig.midFlame.scale.set(
        0.94 - flickerB * 0.12,
        0.9 + flickerA * 0.24,
        0.94 + flickerB * 0.12
      );
      rig.midFlame.rotation.y = -t * 1.45;
      rig.midFlame.rotation.x = flickerB * 0.11;

      rig.coreFlame.scale.set(
        0.96 + flickerA * 0.1,
        0.92 + flickerB * 0.2,
        0.96 + flickerA * 0.1
      );

      rig.emberMat.emissiveIntensity = 1.2 + nightFactor * 0.45 + flickerA * 0.22;
      rig.light.intensity = 2.6 + nightFactor * 1.65 + flickerA * 0.55;
      rig.light.position.x = flickerB * 0.04;
      rig.light.position.z = flickerA * 0.04;

      rig.sparks.visible = enableParticles;
      if (enableParticles) {
        for (let p = 0; p < SPARK_COUNT; p++) {
          const age = (elapsed * 0.58 + rig.sparkPhases[p]) % 1;
          const angle = rig.sparkPhases[p] * Math.PI * 2 + elapsed * 1.8 + p;
          const sway = (0.14 + age * 0.34) * Math.sin(angle);
          const swayZ = (0.14 + age * 0.34) * Math.cos(angle);
          rig.sparkPositions[p * 3] = sway;
          rig.sparkPositions[p * 3 + 1] = 0.28 + age * 1.85;
          rig.sparkPositions[p * 3 + 2] = swayZ;
        }
        rig.sparkGeo.attributes.position.needsUpdate = true;
      }
    }
  };

  // 12. Night sky stars (sparse 1x1 native pixel-art points with muted contrast & gentle twinkle)
  const starfield = generateNightStarfieldLayout(rand, NIGHT_STAR_COUNT);
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starfield.positions, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starfield.colors, 3));
  starGeo.setAttribute('aBaseAlpha', new THREE.BufferAttribute(starfield.baseAlphas, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starfield.phases, 1));
  starGeo.setAttribute('aSpeed', new THREE.BufferAttribute(starfield.speeds, 1));
  const starsUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  const starMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: starsUniforms,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aBaseAlpha;
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = ${NIGHT_STAR_PIXEL_SIZE.toFixed(1)};
          float twinkle = 0.72 + 0.28 * sin(uTime * aSpeed + aPhase);
          vColor = aColor;
          vAlpha = uOpacity * aBaseAlpha * twinkle;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.02) discard;
          gl_FragColor = vec4(vColor, vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
    })
  );
  const starsPoints = new THREE.Points(starGeo, starMat);
  starsPoints.renderOrder = -1;
  starsPoints.frustumCulled = false;
  root.add(starsPoints);

  // 12A. Artisanal Pixel-Art Sun & Moon Billboards (Pre-rendered Offscreen Canvases, Zero Smoothing)
  const makeCelestialPixelTex = (
    size: number,
    draw: (ctx: CanvasRenderingContext2D, s: number) => void
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  const SUN_TONES: readonly SunToneId[] = ['horizon_deep', 'sunset', 'golden', 'midday'];
  const sunBodyTextures: Record<SunToneId, [THREE.CanvasTexture, THREE.CanvasTexture]> = {
    horizon_deep: [null!, null!],
    sunset: [null!, null!],
    golden: [null!, null!],
    midday: [null!, null!],
  };
  const sunHaloTextures: Record<SunToneId, [THREE.CanvasTexture, THREE.CanvasTexture]> = {
    horizon_deep: [null!, null!],
    sunset: [null!, null!],
    golden: [null!, null!],
    midday: [null!, null!],
  };

  for (const tone of SUN_TONES) {
    for (const frame of [0, 1] as const) {
      sunBodyTextures[tone][frame] = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelSunBody(createCanvasPlotter(ctx, s, s), tone, frame, s);
      });
      sunHaloTextures[tone][frame] = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelSunHalo(createCanvasPlotter(ctx, s, s), tone, frame, s);
      });
    }
  }

  const moonTextureCache = new Map<
    string,
    { body: THREE.CanvasTexture; halo: THREE.CanvasTexture }
  >();
  const getMoonTextures = (day: number, frame: 0 | 1) => {
    const phase = resolveLunarPhaseForDay(day);
    const key = `${phase.index}_${frame}`;
    let entry = moonTextureCache.get(key);
    if (!entry) {
      const body = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelMoonBody(createCanvasPlotter(ctx, s, s), phase, frame, s);
      });
      const halo = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelMoonHalo(createCanvasPlotter(ctx, s, s), phase, frame, s);
      });
      entry = { body, halo };
      moonTextureCache.set(key, entry);
    }
    return { phase, ...entry };
  };

  const initialMoon = getMoonTextures(1, 0);

  const sunGroup = new THREE.Group();
  const sunBodyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: sunBodyTextures.midday[0],
      alphaTest: 0.5,
      fog: false,
      dithering: false,
    })
  );
  const sunHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: sunHaloTextures.midday[0],
      transparent: true,
      opacity: 0.72,
      alphaTest: 0.05,
      depthWrite: false,
      fog: false,
      dithering: false,
    })
  );
  const sunBody = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(29.5, 29.5)), sunBodyMat);
  const sunHaloMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 34)), sunHaloMat);
  sunHaloMesh.position.z = -0.35;
  sunGroup.add(sunHaloMesh, sunBody);
  root.add(sunGroup);

  const moonGroup = new THREE.Group();
  const moonBodyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: initialMoon.body,
      alphaTest: 0.5,
      fog: false,
      dithering: false,
    })
  );
  const moonHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: initialMoon.halo,
      transparent: true,
      opacity: 0.62,
      alphaTest: 0.05,
      depthWrite: false,
      fog: false,
      dithering: false,
    })
  );
  const moonBody = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(26, 26)), moonBodyMat);
  const moonHaloMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(31, 31)), moonHaloMat);
  moonHaloMesh.position.z = -0.35;
  moonGroup.add(moonHaloMesh, moonBody);
  root.add(moonGroup);

  let lastSunTexKey = '';
  let lastMoonTexKey = '';
  const syncCelestialSprites = ({
    sunElevationY,
    day,
    elapsed,
    rainIntensity,
  }: {
    sunElevationY: number;
    day: number;
    elapsed: number;
    rainIntensity: number;
  }) => {
    const sunTone = resolveSunToneForElevation(sunElevationY);
    const sunFrame: 0 | 1 = Math.floor(elapsed * 2.1) % 2 === 0 ? 0 : 1;
    const sunKey = `${sunTone}_${sunFrame}`;
    if (sunKey !== lastSunTexKey) {
      lastSunTexKey = sunKey;
      sunBodyMat.map = sunBodyTextures[sunTone][sunFrame];
      sunHaloMat.map = sunHaloTextures[sunTone][sunFrame];
    }

    const rainAtten = Math.max(0.28, 1 - rainIntensity * 0.62);
    const sunTintScale = Math.max(0.55, 1 - rainIntensity * 0.42);
    sunBodyMat.color.setRGB(sunTintScale, sunTintScale, sunTintScale);
    const sunPulse = 0.94 + 0.06 * Math.sin(elapsed * 2.2);
    const baseSunHaloOpacity = sunTone === 'horizon_deep' ? 0.64 : 0.78;
    sunHaloMat.opacity = baseSunHaloOpacity * rainAtten * sunPulse;

    const moonFrame: 0 | 1 = Math.floor(elapsed * 1.35) % 2 === 0 ? 0 : 1;
    const moonEntry = getMoonTextures(day, moonFrame);
    const moonKey = `${moonEntry.phase.index}_${moonFrame}`;
    if (moonKey !== lastMoonTexKey) {
      lastMoonTexKey = moonKey;
      moonBodyMat.map = moonEntry.body;
      moonHaloMat.map = moonEntry.halo;
    }

    const moonTintScale = Math.max(0.45, 1 - rainIntensity * 0.52);
    moonBodyMat.color.setRGB(moonTintScale, moonTintScale, moonTintScale);
    const moonPulse = 0.93 + 0.07 * Math.sin(elapsed * 1.35);
    const baseMoonHaloOpacity = 0.36 + moonEntry.phase.illumination * 0.36;
    moonHaloMat.opacity = baseMoonHaloOpacity * rainAtten * moonPulse;
  };

  // 12B. Pixelated Forest Fireflies (yellow-green & bluish particles floating slowly among trees & clearings, zero scene lighting)
  const fireflyCoords: Array<{ x: number; y: number; z: number; isBlue: boolean; phase: number }> = [];
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]) {
    for (let i = 0; i < 88; i++) {
      const t = (i + rand()) / 88;
      const pt = sampleRoutePoint(townId, t);
      const side = rand() > 0.5 ? 1 : -1;
      const offset = 2.0 + rand() * 19.0;
      const fx = pt.x + -pt.tz * side * offset + (rand() - 0.5) * 8;
      const fz = pt.z + pt.tx * side * offset + (rand() - 0.5) * 8;
      const gy = groundHeightAt(fx, fz);
      fireflyCoords.push({
        x: fx,
        y: Math.max(0.8, gy + 0.9 + rand() * 3.4),
        z: fz,
        isBlue: rand() < 0.45,
        phase: rand() * Math.PI * 2,
      });
    }
  }
  // Extra fireflies around cabin clearing & central crossroads
  for (let i = 0; i < 36; i++) {
    const a = rand() * Math.PI * 2;
    const r = 7 + rand() * 32;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r + 14;
    if (Math.hypot(fx - CABIN_CENTER.x, fz - CABIN_CENTER.z) < 5.5) continue;
    fireflyCoords.push({
      x: fx,
      y: groundHeightAt(fx, fz) + 0.9 + rand() * 2.8,
      z: fz,
      isBlue: rand() < 0.45,
      phase: rand() * Math.PI * 2,
    });
  }

  const ffCount = fireflyCoords.length;
  const ffPos = new Float32Array(ffCount * 3);
  const ffColors = new Float32Array(ffCount * 3);
  const ffPhases = new Float32Array(ffCount);
  const ffSeedColor = new THREE.Color();
  fireflyCoords.forEach((fc, idx) => {
    ffPos[idx * 3] = fc.x;
    ffPos[idx * 3 + 1] = fc.y;
    ffPos[idx * 3 + 2] = fc.z;
    ffSeedColor.setHex(fc.isBlue ? 0x58dcff : 0xc8ff4d);
    ffColors[idx * 3] = ffSeedColor.r;
    ffColors[idx * 3 + 1] = ffSeedColor.g;
    ffColors[idx * 3 + 2] = ffSeedColor.b;
    ffPhases[idx] = fc.phase;
  });

  const ffGeo = trackGeo(new THREE.BufferGeometry());
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('aColor', new THREE.BufferAttribute(ffColors, 3));
  ffGeo.setAttribute('aPhase', new THREE.BufferAttribute(ffPhases, 1));

  const firefliesUniforms = {
    uTime: { value: 0 },
    uNightFactor: { value: 0 },
    uPixelRatio: { value: 1 },
  };
  const ffMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: firefliesUniforms,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        uniform float uTime;
        uniform float uNightFactor;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.42 + aPhase) * 0.85;
          p.y += sin(uTime * 0.68 + aPhase * 1.7) * 0.42;
          p.z += cos(uTime * 0.37 + aPhase * 1.3) * 0.85;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          float dist = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;

          float distFade = smoothstep(54.0, 22.0, dist) * smoothstep(0.5, 2.0, dist);
          float blink = 0.25 + 0.75 * max(0.0, sin(uTime * 1.55 + aPhase * 3.1));
          vAlpha = distFade * blink * (0.2 + 0.8 * uNightFactor);
          vColor = aColor;

          float rawSize = (18.0 / max(dist, 1.0)) * uPixelRatio;
          gl_PointSize = clamp(floor(rawSize + 0.5), 2.0, 4.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.04) discard;
          gl_FragColor = vec4(vColor, vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false,
    })
  );
  const firefliesPoints = new THREE.Points(ffGeo, ffMat);
  firefliesPoints.frustumCulled = false;
  root.add(firefliesPoints);

  // Daytime atmospheric glowing 3D butterflies fluttering across forest flowers & clearings
  const dayButterflySpecs = generateDayGlowingButterflies({
    flowerAnchors: [
      ...landFlowerConfigs.map((fc) => ({ x: fc.x, z: fc.z, scale: 1.15 })),
      ...floraLayout.forestBells,
      ...floraLayout.forestOrchids,
      ...floraLayout.meadowDaisies,
    ],
    groundHeightAt: sampleTerrainSurfaceY,
    cabinCenter: CABIN_CENTER,
    maxButterflies: 128,
    rand,
  });

  const butterflyWingTex = (() => {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, size, size);
      for (let py = 0; py < size; py++) {
        for (let px = 0; px < size; px++) {
          const u = px / (size - 1);
          const v = 1 - py / (size - 1); // v=1 top (forewing), v=0 bottom (hindwing)
          const isFore = v >= 0.44;
          let inside = false;
          let edgeDist = 1;

          if (isFore) {
            const ft = (v - 0.44) / 0.56;
            const maxU = 0.2 + Math.sin(ft * Math.PI * 0.92) * 0.76 + ft * 0.1;
            const minU = 0.04;
            if (u >= minU && u <= maxU && v <= 0.96) {
              inside = true;
              edgeDist = Math.min(u - minU, maxU - u, 0.96 - v, v - 0.44);
            }
          } else {
            const ht = v / 0.44;
            const maxU = 0.14 + Math.sin(ht * Math.PI * 0.95) * 0.56;
            const minU = 0.04;
            if (u >= minU && u <= maxU && v >= 0.05) {
              inside = true;
              edgeDist = Math.min(u - minU, maxU - u, v - 0.05);
            }
          }

          if (!inside) continue;

          const isOutline = edgeDist < 0.075;
          const isVein =
            (isFore && Math.abs((v - 0.52) - u * 0.34) < 0.045) ||
            (!isFore && Math.abs((0.36 - v) - u * 0.36) < 0.045);
          const isSpot =
            (isFore && Math.hypot(u - 0.68, v - 0.72) < 0.09) ||
            (!isFore && Math.hypot(u - 0.46, v - 0.24) < 0.07);

          if (isOutline) {
            ctx.fillStyle = 'rgba(34, 24, 46, 0.94)';
          } else if (isSpot) {
            ctx.fillStyle = 'rgba(255, 255, 244, 1.0)';
          } else if (isVein) {
            ctx.fillStyle = 'rgba(218, 224, 236, 0.88)';
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          }
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    textures.push(tex);
    return tex;
  })();

  // Symmetrical low-poly 3D butterfly base geometry: left wing (x < 0), right wing (x > 0), thin central body
  const butterflyPositions = new Float32Array([
    // Left wing (x: -0.22..0, z: -0.17..+0.19)
    0, 0, -0.17,
    -0.22, 0, -0.17,
    -0.22, 0, 0.19,
    0, 0, -0.17,
    -0.22, 0, 0.19,
    0, 0, 0.19,
    // Right wing (x: 0..+0.22, z: -0.17..+0.19)
    0, 0, -0.17,
    0.22, 0, 0.19,
    0.22, 0, -0.17,
    0, 0, -0.17,
    0, 0, 0.19,
    0.22, 0, 0.19,
    // Slim dark body rib along z
    -0.014, 0.008, -0.13,
    0.014, 0.008, -0.13,
    0.014, 0.008, 0.14,
    -0.014, 0.008, -0.13,
    0.014, 0.008, 0.14,
    -0.014, 0.008, 0.14,
  ]);
  const butterflyUvs = new Float32Array([
    // Left wing: u=0 spine -> u=1 tip, v=0 hindwing -> v=1 forewing
    0, 0,
    1, 0,
    1, 1,
    0, 0,
    1, 1,
    0, 1,
    // Right wing: u=0 spine -> u=1 tip, v=0 hindwing -> v=1 forewing
    0, 0,
    1, 1,
    1, 0,
    0, 0,
    0, 1,
    1, 1,
    // Body rib: inner dark edge sample
    0.05, 0.5,
    0.05, 0.5,
    0.05, 0.5,
    0.05, 0.5,
    0.05, 0.5,
    0.05, 0.5,
  ]);
  const butterflyPartFlags = new Float32Array([
    1, 1, 1, 1, 1, 1, // left wing
    1, 1, 1, 1, 1, 1, // right wing
    0, 0, 0, 0, 0, 0, // body rib
  ]);

  const bflyCount = Math.max(1, dayButterflySpecs.length);
  const bflyAnchor = new Float32Array(bflyCount * 3);
  const bflyFlight = new Float32Array(bflyCount * 4);
  const bflyFlap = new Float32Array(bflyCount * 4);
  const bflyColor = new Float32Array(bflyCount * 3);
  const bflyGlowColor = new Float32Array(bflyCount * 3);
  const bflySeedColor = new THREE.Color();

  dayButterflySpecs.forEach((bf, idx) => {
    bflyAnchor[idx * 3] = bf.anchorX;
    bflyAnchor[idx * 3 + 1] = bf.anchorY;
    bflyAnchor[idx * 3 + 2] = bf.anchorZ;
    bflyFlight[idx * 4] = bf.wanderRadiusX;
    bflyFlight[idx * 4 + 1] = bf.wanderRadiusZ;
    bflyFlight[idx * 4 + 2] = bf.wanderSpeed;
    bflyFlight[idx * 4 + 3] = bf.bobAmp;
    bflyFlap[idx * 4] = bf.flapSpeed;
    bflyFlap[idx * 4 + 1] = bf.scale;
    bflyFlap[idx * 4 + 2] = bf.phase;
    bflyFlap[idx * 4 + 3] = 0;
    bflySeedColor.setHex(bf.colorHex);
    bflyColor[idx * 3] = bflySeedColor.r;
    bflyColor[idx * 3 + 1] = bflySeedColor.g;
    bflyColor[idx * 3 + 2] = bflySeedColor.b;
    bflySeedColor.setHex(bf.glowHex);
    bflyGlowColor[idx * 3] = bflySeedColor.r;
    bflyGlowColor[idx * 3 + 1] = bflySeedColor.g;
    bflyGlowColor[idx * 3 + 2] = bflySeedColor.b;
  });

  const butterflyInstancedGeo = trackGeo(new THREE.InstancedBufferGeometry());
  butterflyInstancedGeo.setAttribute('position', new THREE.BufferAttribute(butterflyPositions, 3));
  butterflyInstancedGeo.setAttribute('uv', new THREE.BufferAttribute(butterflyUvs, 2));
  butterflyInstancedGeo.setAttribute('aIsWing', new THREE.BufferAttribute(butterflyPartFlags, 1));
  butterflyInstancedGeo.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(bflyAnchor, 3));
  butterflyInstancedGeo.setAttribute('aFlight', new THREE.InstancedBufferAttribute(bflyFlight, 4));
  butterflyInstancedGeo.setAttribute('aFlap', new THREE.InstancedBufferAttribute(bflyFlap, 4));
  butterflyInstancedGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(bflyColor, 3));
  butterflyInstancedGeo.instanceCount = dayButterflySpecs.length;

  const dayButterfliesUniforms = {
    uTime: { value: 0 },
    uDayFactor: { value: 1 },
    uPixelRatio: { value: 1 },
  };

  const butterflyFlightChunkGLSL = `
    vec3 computeButterflyWorldOffset(vec4 flight, vec4 flap, float time) {
      float rx = flight.x;
      float rz = flight.y;
      float wanderSpeed = flight.z;
      float bobAmp = flight.w;
      float flapSpeed = flap.x;
      float phase = flap.z;
      float t = time * wanderSpeed + phase;
      return vec3(
        sin(t) * rx + sin(t * 2.1 + phase) * 0.28,
        sin(t * 1.6 + phase * 0.8) * bobAmp + cos(time * flapSpeed + phase) * 0.032,
        sin(t * 0.5 + 0.9) * rz + cos(t * 1.3 - phase) * 0.24
      );
    }
  `;

  const butterflyMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        ...dayButterfliesUniforms,
        uWingMap: { value: butterflyWingTex },
      },
      vertexShader: `
        attribute float aIsWing;
        attribute vec3 aAnchor;
        attribute vec4 aFlight;
        attribute vec4 aFlap;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uDayFactor;
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vIsWing;
        varying float vAlpha;
        varying float vFlapBeat;
        ${butterflyFlightChunkGLSL}
        void main() {
          float rx = aFlight.x;
          float rz = aFlight.y;
          float wanderSpeed = aFlight.z;
          float flapSpeed = aFlap.x;
          float scale = aFlap.y;
          float phase = aFlap.z;

          vec3 local = position * scale;
          float flapWave = sin(uTime * flapSpeed + phase);
          float glideMod = 0.62 + 0.38 * sin(uTime * 0.85 + phase * 2.3);
          float flapAngle = flapWave * 0.92 * glideMod + 0.16;

          if (aIsWing > 0.5 && abs(local.x) > 0.0001) {
            float side = sign(local.x);
            float a = side * flapAngle;
            float ca = cos(a);
            float sa = sin(a);
            local.xy = vec2(local.x * ca - local.y * sa, local.x * sa + local.y * ca);
          }
          // Gentle forward flight pitch
          local.y += local.z * 0.16;

          // Heading from analytical horizontal velocity
          float t = uTime * wanderSpeed + phase;
          float vx = (cos(t) * rx + cos(t * 2.1 + phase) * 0.28 * 2.1) * wanderSpeed;
          float vz = (cos(t * 0.5 + 0.9) * 0.5 * rz - sin(t * 1.3 - phase) * 0.24 * 1.3) * wanderSpeed;
          vec2 dir = normalize(vec2(vx, vz) + vec2(0.0001, 0.0002));
          vec3 rotated = vec3(
            local.x * dir.y + local.z * dir.x,
            local.y,
            -local.x * dir.x + local.z * dir.y
          );

          vec3 worldPos = aAnchor + computeButterflyWorldOffset(aFlight, aFlap, uTime) + rotated;
          vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
          float dist = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;

          vUv = uv;
          vColor = aColor;
          vIsWing = aIsWing;
          vFlapBeat = 0.5 + 0.5 * flapWave;
          vAlpha = smoothstep(56.0, 22.0, dist) * smoothstep(0.3, 1.0, dist) * uDayFactor;
        }
      `,
      fragmentShader: `
        uniform sampler2D uWingMap;
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vIsWing;
        varying float vAlpha;
        varying float vFlapBeat;
        void main() {
          if (vAlpha < 0.03) discard;
          if (vIsWing < 0.5) {
            gl_FragColor = vec4(vec3(0.16, 0.12, 0.2), vAlpha);
            return;
          }
          vec4 texel = texture2D(uWingMap, vUv);
          if (texel.a < 0.35) discard;
          float shimmer = 0.88 + 0.32 * vFlapBeat;
          vec3 litColor = texel.rgb * mix(vColor, vec3(1.0, 0.98, 0.92), 0.22) * shimmer;
          gl_FragColor = vec4(litColor, texel.a * vAlpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: true,
      fog: false,
    })
  );

  const dayButterfliesMesh = new THREE.Mesh(butterflyInstancedGeo, butterflyMat);
  dayButterfliesMesh.frustumCulled = false;
  root.add(dayButterfliesMesh);

  // Soft glowing aura halo synced with each daytime butterfly
  const butterflyGlowGeo = trackGeo(new THREE.BufferGeometry());
  butterflyGlowGeo.setAttribute('position', new THREE.BufferAttribute(bflyAnchor, 3));
  butterflyGlowGeo.setAttribute('aFlight', new THREE.BufferAttribute(bflyFlight, 4));
  butterflyGlowGeo.setAttribute('aFlap', new THREE.BufferAttribute(bflyFlap, 4));
  butterflyGlowGeo.setAttribute('aColor', new THREE.BufferAttribute(bflyGlowColor, 3));

  const butterflyGlowMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: dayButterfliesUniforms,
      vertexShader: `
        attribute vec4 aFlight;
        attribute vec4 aFlap;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uDayFactor;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        ${butterflyFlightChunkGLSL}
        void main() {
          vec3 worldPos = position + computeButterflyWorldOffset(aFlight, aFlap, uTime);
          vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
          float dist = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;

          float pulse = 0.65 + 0.35 * sin(uTime * aFlap.x + aFlap.z);
          float distFade = smoothstep(54.0, 18.0, dist) * smoothstep(0.45, 1.3, dist);
          vAlpha = distFade * pulse * 0.48 * uDayFactor;
          vColor = aColor;

          float rawSize = (34.0 * aFlap.y / max(dist, 1.0)) * uPixelRatio;
          gl_PointSize = clamp(rawSize, 4.0, 22.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.02) discard;
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float halo = pow(max(0.0, 1.0 - d), 2.3);
          gl_FragColor = vec4(vColor, vAlpha * halo);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );

  const dayButterfliesGlowPoints = new THREE.Points(butterflyGlowGeo, butterflyGlowMat);
  dayButterfliesGlowPoints.frustumCulled = false;
  dayButterfliesGlowPoints.visible = dayButterflySpecs.length > 0;
  dayButterfliesMesh.visible = dayButterflySpecs.length > 0;
  root.add(dayButterfliesGlowPoints);

  const CLEARING_ATMO_DIST_SQ = 64 * 64;
  const updateLoreAtmosphere = (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    nightFactor: number,
    enableParticles = true
  ) => {
    updateTownAtmosphere(dt, elapsed, playerX, playerZ, nightFactor, enableParticles);

    const dxC = playerX - THREE_KEYS_CLEARING.x;
    const dzC = playerZ - THREE_KEYS_CLEARING.z;
    if (dxC * dxC + dzC * dzC <= CLEARING_ATMO_DIST_SQ) {
      for (let i = 0; i < clearingMistSprites.length; i++) {
        const ms = clearingMistSprites[i];
        const wave = Math.sin(elapsed * 0.72 + ms.phase);
        ms.sprite.position.y = ms.baseY + wave * 0.16;
        ms.sprite.scale.x = ms.baseScaleX + wave * 0.45;
        ms.sprite.material.opacity = 0.4 + nightFactor * 0.18 + Math.abs(wave) * 0.1;
      }
      clearingSporesPoints.visible = enableParticles;
      if (enableParticles) {
        for (let i = 0; i < CLEARING_SPORE_COUNT; i++) {
          const idx = i * 3;
          const phase = i * 0.63;
          const lift = ((elapsed * 0.42 + phase) % 2.4) - 0.6;
          clearingSporePositions[idx] =
            clearingSporeAnchors[idx] + Math.sin(elapsed * 0.8 + phase) * 0.52;
          clearingSporePositions[idx + 1] = clearingSporeAnchors[idx + 1] + lift;
          clearingSporePositions[idx + 2] =
            clearingSporeAnchors[idx + 2] + Math.cos(elapsed * 0.74 + phase) * 0.52;
        }
        clearingSporesPoints.geometry.attributes.position.needsUpdate = true;
      }
    } else {
      clearingSporesPoints.visible = false;
    }
  };

  return {
    root,
    interactables,
    interactableTargets,
    cabinOccluderTargets,
    groundSurfaceTargets,
    plantBeds,
    wildPlants,
    wateringCanProp,
    syncRaincoatRack,
    syncMushroomCoatRack,
    triggerCoatRackFeedback,
    updateCoatRackVisuals,
    critters,
    bats,
    resetWorldBats,
    deliveryVisuals,
    npcGroups,
    townResidents,
    townPhotoLandmarks,
    townGroups,
    cabinInteriorDetailGroup: cabinDecor.interiorDetailGroup,
    shortcutMarkersGroup,
    dragonflyGroup,
    dragonflyWings,
    dragonflyLegs,
    dragonflyRestPos,
    giantFrog,
    giantFrogRestPos,
    setCoopWorldActive,
    dragonflyParcelGroup,
    dragonflyRearRackGroup,
    dragonflyRearParcelGroup,
    dragonflyRearParcelGroups,
    dragonflyOilBarrelGroup,
    syncWaterWell,
    triggerDragonflyPetVisual,
    triggerDragonflyDrinkVisual,
    updateDragonflyEffects,
    updateDragonflyParcelTexture,
    updateDragonflyRearParcelTexture,
    syncDragonflyCargoVisual,
    dragonflyReinAnchorL,
    dragonflyReinAnchorR,
    dragonflyReinsGroup,
    dragonflyReinSegmentsL,
    dragonflyReinSegmentsR,
    monsters,
    roadGiant,
    droppedParcelGroup,
    droppedParcelInteractable,
    signposts,
    cauldronBrew,
    syncCauldronVisual,
    spawnCauldronSplash,
    updateCauldronParticles,
    syncWoodShed,
    syncForestSticks,
    syncPackingCrate,
    updateRecipePoster,
    oilLevelMesh,
    syncPotionShelf,
    getNearestFreeShelfSlotForHit,
    syncOrderBoard,
    getOrderBoardSlipWorldPose,
    starsPoints,
    starsUniforms,
    sunGroup,
    moonGroup,
    sunHaloMesh,
    moonHaloMesh,
    syncCelestialSprites,
    cabinLight,
    cabinLights: cabinDecor.cabinLights,
    cabinDecor,
    townCrystals,
    cabinMirror,
    syncPolaroidCameraDeskProp: cabinDecor.syncPolaroidCameraDeskProp,
    syncStudyDeskKit: cabinDecor.syncStudyDeskKit,
    syncRecipeBookDeskProp: cabinDecor.syncRecipeBookDeskProp,
    syncCoopRadioDeskProp: cabinDecor.syncCoopRadioDeskProp,
    triggerDeskItemPickup: cabinDecor.triggerDeskItemPickup,
    updateDeskItemPickups: cabinDecor.updateDeskItemPickups,
    syncPhotoGalleryBoard: cabinDecor.syncPhotoGalleryBoard,
    getPhotoGalleryCanvasPointFromWorld: cabinDecor.getPhotoGalleryCanvasPointFromWorld,
    firefliesPoints,
    firefliesUniforms,
    dayButterfliesMesh,
    dayButterfliesGlowPoints,
    dayButterfliesUniforms,
    syncSeasonalWorldVisuals,
    sampleTerrainSurfaceY,
    ambientLights,
    treeColliders,
    chimneySmokeOrigin: new THREE.Vector3(CABIN_CENTER.x - 2.3, baseY + 6.2, CABIN_CENTER.z - 2.1),
    syncCampfireLocations,
    updateCampfiresAnimation,
    berryBushes: floraLayout.berryBushes,
    fruitTrees: floraLayout.fruitTrees,
    fallenFruitSlots: fallenFruitPool,
    syncBerryBushVisual,
    syncFruitTreeVisual,
    spawnFallenFruits,
    collectFallenFruit,
    resetNatureInteractables,
    spawnNatureBurst,
    updateFloraEffects,
    syncTownSignsLanguage,
    updateLoreAtmosphere,
    dispose: () => {
      cabinMirror.dispose();
      potionKit.dispose();
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
