import * as THREE from 'three';
import {
  BESTIARY_PAGE_CANVAS_HEIGHT,
  BESTIARY_PAGE_CANVAS_WIDTH,
  drawBestiaryCoverCanvas,
  drawBestiarySpreadPages,
  ensureBestiaryPixelFontLoaded,
  renderPolaroidDevelopCanvas,
  resolveIndexCategoryClick,
  type BestiaryEntryId,
} from './bestiary';
import {
  drawRecipeBookCoverCanvas,
  drawRecipeBookSpreadPages,
  resolveRecipeIndexCategoryClick,
} from './recipeBook';
import { drawPixelSprite, INGREDIENT_SPRITES } from './ingredientSprites';
import { createPotionModelKit } from './potionModels';
import {
  applyPs1Shader,
  createPs1Uniforms,
  type Ps1Uniforms,
} from './ps1Materials';
import { getOrderBoxScaleFactor } from './alchemy';
import type { GameLanguage } from './i18n';
import type {
  BestiarySpreadScreenBounds,
  IngredientId,
  PotionId,
  RecipeId,
} from './types';

export interface StudyPickupChoreographyPose {
  stage: 1 | 2 | 3 | 4;
  elapsedSec: number;
  bookVisible: boolean;
  bookPos: [number, number, number];
  bookRot: [number, number, number];
  camVisible: boolean;
  camPos: [number, number, number];
  camRot: [number, number, number];
  strapScale: [number, number, number];
  strapRotX: number;
}

export function evaluateStudyPickupChoreography(
  progress: number,
  totalDurationSec = 1.6
): StudyPickupChoreographyPose {
  const p = Math.max(0, Math.min(1, progress));
  const elapsedSec = p * totalDurationSec;
  const smooth = (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  // Book slides from desk into lower-left backpack during 0.0s .. 0.56s
  const bookDoneT = Math.min(1, elapsedSec / 0.56);
  const bookSu = smooth(bookDoneT);
  const bookVisible = elapsedSec < 0.58;
  const bookPos: [number, number, number] = [
    lerp(-0.14, -0.35, bookSu),
    lerp(-0.18, -0.54, bookSu) + Math.sin(bookSu * Math.PI) * 0.055,
    lerp(-0.46, -0.34, bookSu),
  ];
  const bookRot: [number, number, number] = [
    0.26 + bookSu * 0.48,
    -0.28 - bookSu * 0.52,
    bookSu * 0.34,
  ];

  // Camera + overhead strap 4 continuous stages across 1.6s:
  // Stage 1 (0.0s - 0.4s): lifts from desk to center FPP, facing away (-Z lens, +Z rear viewfinder toward player), open strap arch visible overhead
  // Stage 2 (0.4s - 1.0s): rises toward top of screen while strap enlarges and passes cleanly over the player's head/camera
  // Stage 3 (1.0s - 1.5s): descends smoothly out the bottom of the screen onto chest with natural damped pendulum swing
  // Stage 4 (1.5s - 1.6s): finishes settling onto chest below FOV before full control returns
  let stage: 1 | 2 | 3 | 4 = 1;
  let camPos: [number, number, number] = [0, -0.075, -0.43];
  let camRot: [number, number, number] = [0.05, 0.0, 0.0];
  let strapScale: [number, number, number] = [1.0, 1.0, 1.0];
  let strapRotX = 0.24;

  if (elapsedSec < 0.4) {
    stage = 1;
    const su = smooth(elapsedSec / 0.4);
    camPos = [
      lerp(0.12, 0.0, su),
      lerp(-0.34, -0.075, su),
      lerp(-0.52, -0.43, su),
    ];
    camRot = [
      lerp(-0.14, 0.05, su),
      lerp(-0.14, 0.0, su),
      lerp(-0.06, 0.0, su),
    ];
    strapScale = [lerp(0.88, 1.0, su), lerp(0.9, 1.0, su), 1.0];
    strapRotX = lerp(0.1, 0.24, su);
  } else if (elapsedSec < 1.0) {
    stage = 2;
    const u = (elapsedSec - 0.4) / 0.6;
    const su = smooth(u);
    const growU = smooth(Math.min(1, u / 0.65));
    const passU = smooth(Math.max(0, (u - 0.08) / 0.92));
    const crownArc = Math.sin(su * Math.PI) * 0.085;
    camPos = [
      0.0,
      lerp(-0.075, 0.135, su) + crownArc,
      lerp(-0.43, -0.22, su),
    ];
    camRot = [
      lerp(0.05, 0.46, su),
      0.0,
      Math.sin(u * Math.PI) * 0.03,
    ];
    strapScale = [
      lerp(1.0, 1.72, growU),
      lerp(1.0, 2.2, growU),
      lerp(1.0, 1.62, growU),
    ];
    strapRotX = lerp(0.24, 1.64, passU);
  } else if (elapsedSec < 1.5) {
    stage = 3;
    const u = (elapsedSec - 1.0) / 0.5;
    const su = smooth(u);
    const pendulum = Math.sin(u * Math.PI * 1.85) * (1 - 0.3 * u);
    camPos = [
      pendulum * 0.028,
      lerp(0.135, -0.52, su),
      lerp(-0.22, -0.3, su),
    ];
    camRot = [
      lerp(0.46, -0.45, su),
      pendulum * 0.08,
      pendulum * 0.14,
    ];
    // Keep strap length (Y/Z) extended and angled backward toward the nape so the rear loop stays behind the neck (world Z > 0)
    strapScale = [
      lerp(1.72, 1.22, su),
      lerp(2.2, 2.24, su),
      lerp(1.62, 1.38, su),
    ];
    strapRotX = lerp(1.64, 1.44, su);
  } else {
    stage = 4;
    const u = (elapsedSec - 1.5) / 0.1;
    const su = smooth(u);
    const tailSwing =
      Math.sin((1 + u * 0.25) * Math.PI * 1.85) * 0.7 * (1 - su);
    camPos = [
      tailSwing * 0.028,
      lerp(-0.52, -0.64, su),
      lerp(-0.3, -0.31, su),
    ];
    camRot = [
      lerp(-0.45, -0.58, su),
      tailSwing * 0.08,
      tailSwing * 0.14,
    ];
    strapScale = [
      lerp(1.22, 1.16, su),
      2.24,
      lerp(1.38, 1.32, su),
    ];
    strapRotX = lerp(1.44, 1.48, su);
  }

  return {
    stage,
    elapsedSec,
    bookVisible,
    bookPos,
    bookRot,
    camVisible: true,
    camPos,
    camRot,
    strapScale,
    strapRotX,
  };
}

export interface StudyPickupCameraSwaySample {
  pitchOffset: number;
  rollOffset: number;
  yawOffset: number;
}

/**
 * Resposta sutil de câmera durante a animação de colocar a alça da Polaroid no pescoço:
 * - Início (0.0..0.25): leve inclinação para baixo ao erguer a câmera da mesa
 * - Meio (0.25..0.65): leve erguida/inclinação de cabeça enquanto a alça passa por cima
 * - Final (0.65..1.0): acomodação suave no peito retornando exatamente a 0 nas extremidades
 */
export function evaluateStudyPickupCameraSway(
  progress: number
): StudyPickupCameraSwaySample {
  const u = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  if (u <= 0 || u >= 1) {
    return { pitchOffset: 0, rollOffset: 0, yawOffset: 0 };
  }
  const edgeFade = Math.sin(u * Math.PI);
  const liftNod = -0.014 * Math.sin(Math.min(1, u / 0.28) * Math.PI);
  const overheadTilt =
    u > 0.22 && u < 0.72
      ? 0.026 * Math.sin(((u - 0.22) / 0.5) * Math.PI)
      : 0;
  const settleNod =
    u > 0.62
      ? -0.024 * Math.sin(((u - 0.62) / 0.38) * Math.PI)
      : 0;
  const pitchOffset = (liftNod + overheadTilt + settleNod) * (0.4 + 0.6 * edgeFade);
  const rollOffset =
    (0.016 * Math.sin(u * Math.PI * 1.5) - 0.01 * Math.sin(u * Math.PI * 3.1)) *
    edgeFade;
  const yawOffset = -0.012 * Math.sin(u * Math.PI * 1.15) * edgeFade;
  return { pitchOffset, rollOffset, yawOffset };
}

export interface PolaroidRaisePose {
  camPos: [number, number, number];
  camRot: [number, number, number];
  strapScale: [number, number, number];
  strapRotX: number;
}

/**
 * Animação de equipar/desequipar a Câmera Polaroid a partir do pescoço até os olhos:
 * - progress = 0: câmera repousando pendurada pela alça no peito/pescoço (mesma pose final de coleta)
 * - progress = 1: ocular traseira alinhada aos olhos do jogador, pronta para transição ao visor
 * A alça contínua acompanha o trajeto de subida e descida mantendo as pontas presas ao corpo da câmera.
 */
export function evaluatePolaroidRaiseChoreography(progress: number): PolaroidRaisePose {
  const p = Math.max(0, Math.min(1, progress));
  const smooth = (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const su = smooth(p);
  const handArc = Math.sin(su * Math.PI);

  // Fase 1 (0..0.38): mãos erguem a câmera do peito para frente; Fase 2 (0.38..1): ocular encaixa no olho (x=0.044 compensa offset -0.044 da ocular)
  const liftT = smooth(Math.min(1, p / 0.38));
  const aimT = smooth(Math.max(0, (p - 0.25) / 0.75));

  const camPos: [number, number, number] = [
    lerp(0.0, 0.044, aimT) + handArc * 0.012,
    lerp(-0.64, -0.09, su),
    lerp(-0.31, -0.34, liftT) * (1 - aimT) + -0.145 * aimT,
  ];
  const camRot: [number, number, number] = [
    lerp(-0.58, 0.01, su),
    handArc * 0.05,
    -handArc * 0.04,
  ];

  // Alça contínua abre lateralmente para contornar o rosto e relaxa atrás da nuca conforme a câmera sobe do peito até os olhos
  const strapScale: [number, number, number] = [
    lerp(1.16, 1.44, su),
    lerp(2.24, 1.32, su),
    lerp(1.32, 1.12, su),
  ];
  const strapRotX = lerp(1.48, 1.76, su);

  return {
    camPos,
    camRot,
    strapScale,
    strapRotX,
  };
}

export const POLAROID_PRINT_STRAP_SEGMENTS = 7;

/**
 * Calcula os pontos 3D da alça tensionada da Polaroid durante a fase de impressão:
 * liga exatamente o pino lateral (lugPos) da câmera na pose de impressão até o lado
 * correspondente do pescoço/nuca do jogador no espaço do viewmodel (sem folga nem desconexão).
 */
export function computePolaroidPrintStrapSidePoints(
  lugPos: THREE.Vector3,
  sideSign: -1 | 1,
  camRightAxis: THREE.Vector3,
  bobY: number,
  outPoints: THREE.Vector3[]
): void {
  const curveSegments = POLAROID_PRINT_STRAP_SEGMENTS - 1;
  const neckSideX = sideSign * 0.118;
  const neckSideY = -0.018 - bobY * 0.15;
  const neckSideZ = -0.11;

  // Ponto de controle intermediário: sai lateralmente pelo pino para não atravessar o corpo da Polaroid nem a foto saindo
  const ctrlX =
    (lugPos.x + neckSideX) * 0.5 + camRightAxis.x * sideSign * 0.048;
  const ctrlY =
    (lugPos.y + neckSideY) * 0.5 + camRightAxis.y * sideSign * 0.02 + 0.028;
  const ctrlZ =
    (lugPos.z + neckSideZ) * 0.5 + camRightAxis.z * sideSign * 0.048 + 0.032;

  for (let i = 0; i <= curveSegments; i++) {
    const t = i / curveSegments;
    const inv = 1 - t;
    outPoints[i].set(
      inv * inv * lugPos.x + 2 * inv * t * ctrlX + t * t * neckSideX,
      inv * inv * lugPos.y + 2 * inv * t * ctrlY + t * t * neckSideY,
      inv * inv * lugPos.z + 2 * inv * t * ctrlZ + t * t * neckSideZ
    );
  }

  // Segmento final envolve a nuca atrás da câmera de visão (z > 0)
  outPoints[POLAROID_PRINT_STRAP_SEGMENTS].set(0, -0.048 - bobY * 0.15, 0.075);
}

export type BestiaryRayHit =
  | { kind: 'cover' }
  | { kind: 'left_page' }
  | { kind: 'right_page' }
  | { kind: 'index_row'; spread: number };

export interface ViewmodelRig {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  uniforms: Ps1Uniforms;
  parcelBoxGroup: THREE.Group;
  potionGroup: THREE.Group;
  emptyFlaskGroup: THREE.Group;
  ingredientGroup: THREE.Group;
  wateringCanGroup: THREE.Group;
  bestiaryGroup: THREE.Group;
  polaroidCamGroup: THREE.Group;
  studyPickupGroup: THREE.Group;
  raincoatGroup: THREE.Group;
  mushroomCoatGroup: THREE.Group;
  updateParcelBoxTexture: (
    townName: string,
    potionName: string,
    reinforced?: boolean,
    potionCount?: number,
    lang?: GameLanguage
  ) => void;
  setPolaroidCapturedImage: (source: CanvasImageSource | null) => void;
  setPolaroidFilmStatus: (remaining: number, max?: number) => void;
  setStudyPickupMode: (mode: 'kit' | 'camera_only') => void;
  refreshBestiarySpread: (
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
    lang?: GameLanguage
  ) => void;
  refreshRecipeBookSpread: (
    spread: number,
    discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>,
    discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>,
    lang?: GameLanguage
  ) => void;
  preloadBookAssets: (params: {
    activeBook: 'bestiary' | 'recipe_book';
    bestiarySpread: number;
    bestiaryDiscoveredIds: ReadonlyArray<string>;
    bestiaryPhotoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>;
    recipeSpread: number;
    discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>;
    discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>;
    lang: GameLanguage;
  }) => void;
  snapOpenBookPose: (kind?: 'bestiary' | 'recipe_book') => void;
  setLanguage: (lang: GameLanguage) => void;
  raycastBestiaryClick: (
    ndcX: number,
    ndcY: number,
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    isBookOpen: boolean,
    bookKind?: 'bestiary' | 'recipe_book'
  ) => BestiaryRayHit | null;
  getBestiaryOpenPageBounds: () => BestiarySpreadScreenBounds | null;
  update: (
    elapsed: number,
    walkDistance: number,
    speed: number,
    isMounted: boolean,
    headBobEnabled: boolean,
    isCarryingBox: boolean,
    equippedPotionId: PotionId | null,
    holdingEmptyFlask: boolean,
    equippedIngredientId: IngredientId | null,
    holdingWateringCan: boolean,
    wateringPourProgress: number,
    ps1JitterEnabled: boolean,
    wearingRaincoat?: boolean,
    strafe?: number,
    sneezeProgress?: number,
    heldBookKind?: 'none' | 'bestiary' | 'recipe_book',
    bestiaryOpenProgress?: number,
    bestiaryFlipProgress?: number,
    bestiaryFlipDirection?: number,
    polaroidDevelopProgress?: number,
    studyPickupProgress?: number,
    polaroidRaiseProgress?: number,
    holdingPolaroidFilm?: boolean,
    polaroidReloadProgress?: number,
    holdingWaterBucket?: boolean,
    waterBucketHasWater?: boolean,
    wateringCanWater?: number,
    bucketPourProgress?: number,
    wearingMushroomCoat?: boolean,
    coatEquipAnim?: number,
    hideCoatLapels?: boolean
  ) => void;
  dispose: () => void;
}

function makeCratePixelTex(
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

/**
 * Viewmodel rig for held items (Caixa Embalada, Poções, Frasco Vazio, Ingredientes e Regador),
 * with zero hands or arms drawn.
 */
export function createViewmodelRig(): ViewmodelRig {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 10);

  const uniforms = createPs1Uniforms();
  uniforms.uHemiViewDir.value.set(0, 1, 0);
  uniforms.uHemiSkyColor.value.setHex(0x6d84c4);
  uniforms.uHemiGroundColor.value.setHex(0x263830);
  uniforms.uHemiIntensity.value = 1.05;
  uniforms.uSunViewDir.value.set(0.25, 0.75, 0.6).normalize();
  uniforms.uSunColor.value.setHex(0xdbe4ff);
  uniforms.uSunIntensity.value = 0.72;
  // Waist-height warm lantern light below camera illuminates held items subtly
  uniforms.uLanternViewPos.value.set(0.18, -0.62, -0.35);
  uniforms.uLanternColor.value.setHex(0xffa64d);
  uniforms.uLanternIntensity.value = 1.65;
  uniforms.uLanternRadius.value = 4.2;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = (
    params: THREE.MeshLambertMaterialParameters,
    affineScale = 0.65,
    snapScale = 0.7
  ): THREE.MeshLambertMaterial => {
    const m = applyPs1Shader(new THREE.MeshLambertMaterial(params), uniforms, {
      affineScale,
      snapScale,
    });
    materials.push(m);
    return m;
  };

  const parcelCanvas = document.createElement('canvas');
  parcelCanvas.width = 96;
  parcelCanvas.height = 64;
  const parcelCtx = parcelCanvas.getContext('2d')!;
  const parcelLabelTex = new THREE.CanvasTexture(parcelCanvas);
  parcelLabelTex.minFilter = THREE.NearestFilter;
  parcelLabelTex.magFilter = THREE.NearestFilter;
  parcelLabelTex.generateMipmaps = false;
  parcelLabelTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(parcelLabelTex);

  const parcelCrateTex = makeCratePixelTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const plank = y % 8 === 0 || x === 0 || x === s - 1;
        ctx.fillStyle = plank ? '#6e4728' : (x + y) % 5 === 0 ? '#bd8750' : '#9c6b3b';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(parcelCrateTex);

  const parcelBoxGroup = new THREE.Group();
  parcelBoxGroup.position.set(0, -0.27, -0.48);
  parcelBoxGroup.rotation.set(-0.22, 0.28, -0.03);
  parcelBoxGroup.visible = false;

  const crateMat = trackMat({ color: 0xffffff, map: parcelCrateTex });
  const crateMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.22)), crateMat);
  parcelBoxGroup.add(crateMesh);

  const strawMat = trackMat({ color: 0xe3c26b });
  const strawRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.228, 0.025, 0.228)), strawMat);
  strawRim.position.y = 0.045;
  parcelBoxGroup.add(strawRim);

  const twineMat = trackMat({ color: 0x5c3e26 });
  const twineX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.232, 0.168, 0.028)), twineMat);
  const twineZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.168, 0.232)), twineMat);
  parcelBoxGroup.add(twineX, twineZ);

  const parcelLabelMat = trackMat(
    {
      map: parcelLabelTex,
      emissive: 0x614e35,
      emissiveMap: parcelLabelTex,
      emissiveIntensity: 0.58,
    },
    0.35
  );
  const labelTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.012, 0.11)), parcelLabelMat);
  labelTop.position.set(0, 0.086, 0.01);
  const labelFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.012)), parcelLabelMat);
  labelFront.position.set(0, 0.005, 0.116);
  parcelBoxGroup.add(labelTop, labelFront);

  const waxMat = trackMat({
    color: 0xc92c3e,
    emissive: 0x7a1220,
    emissiveIntensity: 0.55,
  });
  const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.016, 6)), waxMat);
  waxSeal.position.set(0.045, 0.092, -0.045);
  parcelBoxGroup.add(waxSeal);

  scene.add(parcelBoxGroup);

  // Floating equipped potion bottle in the lower-left corner (no hand/arm drawn)
  const potionKit = createPotionModelKit(uniforms, { affineScale: 0.45, snapScale: 0.65 });
  const potionGroup = new THREE.Group();
  potionGroup.position.set(-0.25, -0.23, -0.44);
  potionGroup.visible = false;

  const ALL_POTION_IDS: PotionId[] = [
    'elixir_orvalho',
    'tonico_nevoa',
    'essencia_cinzas',
    'nectar_campestre',
    'infusao_silvestre',
    'filtro_lacustre',
    'elixir_crepusculo',
    'soro_asa_noturna',
    'orvalho_lunar',
    'elixir_asa_dourada',
  ];
  const potionMeshes = {} as Record<PotionId, THREE.Group>;
  for (const pid of ALL_POTION_IDS) {
    potionMeshes[pid] = potionKit.createBottleMesh(pid, { scale: 0.96 }).group;
    potionMeshes[pid].visible = false;
    potionGroup.add(potionMeshes[pid]);
  }
  scene.add(potionGroup);

  // Floating empty glass flask in the lower-left corner (no hand/arm drawn)
  const emptyFlaskGroup = potionKit.createEmptyFlaskMesh({ scale: 0.96 }).group;
  emptyFlaskGroup.position.set(-0.25, -0.24, -0.44);
  emptyFlaskGroup.visible = false;
  scene.add(emptyFlaskGroup);

  // Floating equipped ingredient pixel-art sprite in the lower-left corner (no hand/arm drawn)
  const ingredientGroup = new THREE.Group();
  ingredientGroup.position.set(-0.25, -0.24, -0.44);
  ingredientGroup.visible = false;
  const ingredientPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.19, 0.19));
  const ALL_INGREDIENT_IDS: IngredientId[] = [
    'flor_orvalho',
    'cogumelo_vidro',
    'folha_cinza',
    'flor_campo',
    'flor_floresta',
    'flor_agua',
    'fruta_silvestre',
    'frutinha_arbusto',
    'oleo_luminoso',
    'resina',
    'pena_coruja',
    'asa_morcego',
    'esporo_dourado',
    'lagrima_espelho',
    'seiva_salgueiro',
  ];
  const ingredientMeshes = {} as Record<IngredientId, THREE.Mesh>;
  for (const id of ALL_INGREDIENT_IDS) {
    const cv = document.createElement('canvas');
    cv.width = 16;
    cv.height = 16;
    const ctx = cv.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    drawPixelSprite(ctx, INGREDIENT_SPRITES[id], 0, 0, 1);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    const mat = applyPs1Shader(
      new THREE.MeshLambertMaterial({
        map: tex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        emissive: 0x3b352a,
        emissiveMap: tex,
        emissiveIntensity: 0.45,
      }),
      uniforms,
      { affineScale: 0.35, snapScale: 0.65 }
    );
    materials.push(mat);
    const mesh = new THREE.Mesh(ingredientPlaneGeo, mat);
    mesh.visible = false;
    ingredientGroup.add(mesh);
    ingredientMeshes[id] = mesh;
  }
  scene.add(ingredientGroup);

  // Floating rustic PS1 watering can in the lower-left corner (no hand/arm drawn)
  const canTinTex = makeCratePixelTex(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = y === 0 || y === s - 1 || y === 8;
        ctx.fillStyle = seam ? '#4e6975' : (x + y) % 4 === 0 ? '#86a6b5' : '#6c8d9c';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(canTinTex);

  const canBrassTex = makeCratePixelTex(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        ctx.fillStyle = (x + y) % 3 === 0 ? '#dfb868' : '#b7893a';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(canBrassTex);

  const wateringCanGroup = new THREE.Group();
  wateringCanGroup.position.set(-0.27, -0.24, -0.46);
  wateringCanGroup.visible = false;

  const canTinMat = trackMat(
    {
      color: 0xffffff,
      map: canTinTex,
      emissive: 0x1b272e,
      emissiveIntensity: 0.32,
    },
    0.45,
    0.65
  );
  const canDarkWaterMat = trackMat(
    {
      color: 0x2c6380,
      emissive: 0x102838,
      emissiveIntensity: 0.4,
    },
    0.45,
    0.65
  );
  const canBrassMat = trackMat(
    {
      color: 0xffffff,
      map: canBrassTex,
      emissive: 0x3b2a10,
      emissiveIntensity: 0.35,
    },
    0.45,
    0.65
  );

  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.084, 0.098, 0.165, 8)), canTinMat);
  wateringCanGroup.add(canBody);

  const canRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.089, 0.089, 0.015, 8)), canTinMat);
  canRim.position.y = 0.082;
  wateringCanGroup.add(canRim);

  const canWaterSurface = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.008, 8)),
    canDarkWaterMat
  );
  canWaterSurface.position.y = 0.081;
  wateringCanGroup.add(canWaterSurface);

  const canHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.068, 0.012, 4, 8, Math.PI)),
    canTinMat
  );
  canHandle.position.set(-0.01, 0.084, 0);
  canHandle.rotation.y = 0.18;
  wateringCanGroup.add(canHandle);

  const spoutGroup = new THREE.Group();
  spoutGroup.position.set(0.074, -0.02, -0.01);
  spoutGroup.rotation.set(0, 0.34, -0.88);

  const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.029, 0.155, 6)), canTinMat);
  canSpout.position.y = 0.077;
  spoutGroup.add(canSpout);

  const canRose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.038, 6)), canBrassMat);
  canRose.position.y = 0.16;
  canRose.rotation.z = Math.PI;
  spoutGroup.add(canRose);

  const roseOrigin = new THREE.Object3D();
  roseOrigin.position.set(0, 0.182, 0);
  spoutGroup.add(roseOrigin);

  wateringCanGroup.add(spoutGroup);
  scene.add(wateringCanGroup);

  // Wooden well water bucket in lower-left hand when carrying well water to the dragonfly
  const waterBucketGroup = new THREE.Group();
  waterBucketGroup.position.set(-0.26, -0.23, -0.45);
  waterBucketGroup.visible = false;

  const bucketStaveMat = trackMat(
    {
      color: 0x9e6736,
      emissive: 0x2c1a0a,
      emissiveIntensity: 0.28,
    },
    0.45,
    0.65
  );
  const bucketIronMat = trackMat({ color: 0x3c434a, emissive: 0x101215, emissiveIntensity: 0.25 });
  const bucketWaterMat = trackMat({
    color: 0x4ca6e6,
    emissive: 0x1b5c8c,
    emissiveIntensity: 0.55,
  });

  const bucketProfilePoints = [
    new THREE.Vector2(0, -0.0825),
    new THREE.Vector2(0.072, -0.0825),
    new THREE.Vector2(0.092, 0.0825),
    new THREE.Vector2(0.0835, 0.0825),
    new THREE.Vector2(0.0635, -0.0685),
    new THREE.Vector2(0, -0.0685),
  ];
  const bucketBody = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(bucketProfilePoints, 8)),
    bucketStaveMat
  );
  const bucketHoopTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.093, 0.0905, 0.018, 8, 1, true)),
    bucketIronMat
  );
  bucketHoopTop.position.y = 0.056;
  const bucketHoopBot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.077, 0.018, 8, 1, true)),
    bucketIronMat
  );
  bucketHoopBot.position.y = -0.054;
  const bucketBail = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.085, 0.009, 4, 8, Math.PI)),
    bucketIronMat
  );
  bucketBail.position.y = 0.082;
  bucketBail.rotation.y = 0.2;
  const bucketWaterSurface = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0815, 0.0798, 0.012, 8)),
    bucketWaterMat
  );
  bucketWaterSurface.position.y = 0.056;
  bucketWaterSurface.visible = false;
  waterBucketGroup.add(
    bucketBody,
    bucketHoopTop,
    bucketHoopBot,
    bucketBail,
    bucketWaterSurface
  );
  scene.add(waterBucketGroup);

  // Floating Polaroid Film Cartridge pack in the lower-left corner when equipped from backpack/shelf
  const buildPolaroidFilmMeshGroup = (scale = 1): THREE.Group => {
    const grp = new THREE.Group();
    const boxCreamMat = trackMat({ color: 0xf4dca0, emissive: 0x3b2c0d, emissiveIntensity: 0.38 });
    const cassetteMat = trackMat({ color: 0x222026, emissive: 0x09080c, emissiveIntensity: 0.25 });
    const labelDarkMat = trackMat({ color: 0x171411, emissive: 0x090807, emissiveIntensity: 0.2 });
    const goldAccentMat = trackMat({ color: 0xf0be42, emissive: 0x4d3609, emissiveIntensity: 0.32 });

    const sleeve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.132, 0.146, 0.044)), boxCreamMat);
    const cassetteEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.122, 0.022, 0.048)), cassetteMat);
    cassetteEdge.position.y = 0.072;
    const frontBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.112, 0.068, 0.046)), labelDarkMat);
    frontBand.position.y = 0.012;
    const tabGold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.022, 0.048)), goldAccentMat);
    tabGold.position.set(0.024, -0.048, 0);

    grp.add(sleeve, cassetteEdge, frontBand, tabGold);
    const filmStripes = [0xe03e2d, 0xeb8c26, 0xe8c630, 0x4ea658, 0x3a78c2];
    filmStripes.forEach((col, i) => {
      const sMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.016, 0.024, 0.049)),
        trackMat({ color: col, emissive: col, emissiveIntensity: 0.28 })
      );
      sMesh.position.set(-0.034 + i * 0.017, -0.026, 0);
      grp.add(sMesh);
    });
    grp.scale.setScalar(scale);
    return grp;
  };

  const polaroidFilmGroup = buildPolaroidFilmMeshGroup(1.04);
  polaroidFilmGroup.position.set(-0.25, -0.22, -0.44);
  polaroidFilmGroup.visible = false;
  scene.add(polaroidFilmGroup);

  // Blue pixelated water droplets emitted from the watering can spout during pouring
  const DROPLET_COUNT = 28;
  const dropletPositions = new Float32Array(DROPLET_COUNT * 3);
  const dropletVel = new Float32Array(DROPLET_COUNT * 3);
  const dropletAge = new Float32Array(DROPLET_COUNT);
  const dropletMaxAge = new Float32Array(DROPLET_COUNT);
  for (let i = 0; i < DROPLET_COUNT; i++) {
    dropletPositions[i * 3 + 1] = -99;
    dropletAge[i] = 99;
    dropletMaxAge[i] = 0.4;
  }

  const dropletTex = makeCratePixelTex(4, (ctx) => {
    ctx.clearRect(0, 0, 4, 4);
    ctx.fillStyle = '#4ab8f5';
    ctx.fillRect(0, 1, 4, 2);
    ctx.fillRect(1, 0, 2, 4);
    ctx.fillStyle = '#b8f3ff';
    ctx.fillRect(1, 1, 2, 2);
  });
  dropletTex.wrapS = THREE.ClampToEdgeWrapping;
  dropletTex.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(dropletTex);

  const dropletGeo = trackGeo(new THREE.BufferGeometry());
  dropletGeo.setAttribute('position', new THREE.BufferAttribute(dropletPositions, 3));
  const dropletMat = new THREE.PointsMaterial({
    size: 0.036,
    map: dropletTex,
    transparent: true,
    alphaTest: 0.35,
    depthWrite: false,
    sizeAttenuation: true,
    color: 0xffffff,
  });
  materials.push(dropletMat);

  const dropletPoints = new THREE.Points(dropletGeo, dropletMat);
  dropletPoints.frustumCulled = false;
  dropletPoints.visible = false;
  scene.add(dropletPoints);

  // Subtle first-person yellow raincoat shoulder/lapel edges when worn
  const raincoatTex = makeCratePixelTex(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = x === 0 || x === s - 1 || y === s - 2;
        ctx.fillStyle = seam ? '#c98812' : (x + y) % 5 === 0 ? '#ffe359' : '#f2c12e';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(raincoatTex);

  const raincoatMat = trackMat(
    {
      color: 0xffffff,
      map: raincoatTex,
      emissive: 0x3f2e08,
      emissiveIntensity: 0.38,
    },
    0.4,
    0.6
  );
  const raincoatTrimMat = trackMat(
    {
      color: 0xb87614,
      emissive: 0x2a1a04,
      emissiveIntensity: 0.25,
    },
    0.4,
    0.6
  );

  const raincoatGroup = new THREE.Group();
  raincoatGroup.visible = false;

  const leftLapel = new THREE.Group();
  leftLapel.position.set(-0.34, -0.34, -0.3);
  leftLapel.rotation.set(0.18, 0.42, -0.22);
  const leftCoatMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.08)), raincoatMat);
  const leftTrimMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.22, 0.09)), raincoatTrimMat);
  leftTrimMesh.position.x = 0.07;
  leftLapel.add(leftCoatMesh, leftTrimMesh);

  const rightLapel = new THREE.Group();
  rightLapel.position.set(0.34, -0.34, -0.3);
  rightLapel.rotation.set(0.18, -0.42, 0.22);
  const rightCoatMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.08)), raincoatMat);
  const rightTrimMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.22, 0.09)), raincoatTrimMat);
  rightTrimMesh.position.x = -0.07;
  rightLapel.add(rightCoatMesh, rightTrimMesh);

  raincoatGroup.add(leftLapel, rightLapel);
  scene.add(raincoatGroup);

  // Subtle first-person Mushroom Coat lapels (velvety umber wool + spotted mushroom-cap collar trim)
  const mushroomCoatTex = makeCratePixelTex(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = x === 0 || x === s - 1 || y === s - 2;
        const weave = (x * 3 + y * 5) % 7 === 0;
        ctx.fillStyle = seam ? '#3e2318' : weave ? '#6d4431' : '#583424';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(mushroomCoatTex);

  const mushroomTrimTex = makeCratePixelTex(16, (ctx, s) => {
    ctx.fillStyle = '#8b2f21';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#6f2116';
    ctx.fillRect(0, s - 3, s, 3);
    ctx.fillStyle = '#f3e1c4';
    ctx.fillRect(3, 3, 3, 2);
    ctx.fillRect(10, 5, 3, 3);
    ctx.fillRect(5, 10, 2, 2);
    ctx.fillRect(12, 12, 2, 2);
  });
  textures.push(mushroomTrimTex);

  const mushCoatMat = trackMat(
    {
      color: 0xffffff,
      map: mushroomCoatTex,
      emissive: 0x26140c,
      emissiveIntensity: 0.35,
    },
    0.45,
    0.82
  );
  const mushCapTrimMat = trackMat(
    {
      color: 0xffffff,
      map: mushroomTrimTex,
      emissive: 0x2d0f09,
      emissiveIntensity: 0.3,
    },
    0.4,
    0.72
  );
  const mushGillTrimMat = trackMat(
    {
      color: 0xdcc6a4,
      emissive: 0x291e12,
      emissiveIntensity: 0.25,
    },
    0.45,
    0.85
  );

  const mushroomCoatGroup = new THREE.Group();
  mushroomCoatGroup.visible = false;

  const mushLeftLapel = new THREE.Group();
  mushLeftLapel.position.set(-0.34, -0.34, -0.3);
  mushLeftLapel.rotation.set(0.18, 0.42, -0.22);
  const mushLeftBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.165, 0.22, 0.08)), mushCoatMat);
  const mushLeftCapTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.22, 0.092)), mushCapTrimMat);
  mushLeftCapTrim.position.x = 0.072;
  const mushLeftGill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, 0.21, 0.096)), mushGillTrimMat);
  mushLeftGill.position.x = 0.092;
  mushLeftLapel.add(mushLeftBody, mushLeftCapTrim, mushLeftGill);

  const mushRightLapel = new THREE.Group();
  mushRightLapel.position.set(0.34, -0.34, -0.3);
  mushRightLapel.rotation.set(0.18, -0.42, 0.22);
  const mushRightBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.165, 0.22, 0.08)), mushCoatMat);
  const mushRightCapTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.22, 0.092)), mushCapTrimMat);
  mushRightCapTrim.position.x = -0.072;
  const mushRightGill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, 0.21, 0.096)), mushGillTrimMat);
  mushRightGill.position.x = -0.092;
  mushRightLapel.add(mushRightBody, mushRightCapTrim, mushRightGill);

  mushroomCoatGroup.add(mushLeftLapel, mushRightLapel);
  scene.add(mushroomCoatGroup);

  // =========================================================================
  // STUDY KIT PICKUP ANIMATION (Book -> Backpack + Camera Strap Over Head)
  // =========================================================================
  const studyPickupGroup = new THREE.Group();
  studyPickupGroup.visible = false;

  const pickupBookGroup = new THREE.Group();
  const pickupLeatherMat = trackMat({ color: 0x452816, emissive: 0x1a0c04, emissiveIntensity: 0.35 });
  const pickupPaperMat = trackMat({ color: 0xead9b7, emissive: 0x261f14, emissiveIntensity: 0.25 });
  const pickupBrassMat = trackMat({ color: 0xb7893a, emissive: 0x3b2a10, emissiveIntensity: 0.35 });
  const pbCoverA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.01, 0.18)), pickupLeatherMat);
  pbCoverA.position.y = -0.016;
  const pbPages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.024, 0.17)), pickupPaperMat);
  const pbCoverB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.01, 0.18)), pickupLeatherMat);
  pbCoverB.position.y = 0.016;
  const pbClasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.008, 0.055)), pickupBrassMat);
  pbClasp.position.y = 0.022;
  pickupBookGroup.add(pbCoverA, pbPages, pbCoverB, pbClasp);
  studyPickupGroup.add(pickupBookGroup);

  const pickupCamGroup = new THREE.Group();
  const camShellMat = trackMat({ color: 0xebe2cf, emissive: 0x262118, emissiveIntensity: 0.32 });
  const camDarkMat = trackMat({ color: 0x222026, emissive: 0x0a090d, emissiveIntensity: 0.25 });
  const camGlassMat = trackMat({ color: 0x5ca4c9, emissive: 0x1f4b66, emissiveIntensity: 0.5 });
  const camRedMat = trackMat({ color: 0xd93829, emissive: 0x4a0f0a, emissiveIntensity: 0.45 });
  const camGreenLedMat = trackMat({ color: 0x56d97c, emissive: 0x1e6632, emissiveIntensity: 0.55 });
  const camStrapMat = trackMat({ color: 0x7d4e2d, emissive: 0x2a160a, emissiveIntensity: 0.36 });

  // Built with front lens pointing AWAY (-Z) and rear viewfinder facing the player (+Z)
  const pcTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.085, 0.12)), camShellMat);
  pcTop.position.y = 0.038;
  const pcBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.155, 0.028, 0.14)), camDarkMat);
  pcBase.position.set(0, -0.014, -0.008);
  const pcLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.034, 0.035, 8)), camDarkMat);
  pcLens.rotation.x = Math.PI / 2;
  pcLens.position.set(0, 0.038, -0.066);
  const pcGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8)), camGlassMat);
  pcGlass.rotation.x = Math.PI / 2;
  pcGlass.position.set(0, 0.038, -0.082);
  const pcViewfinder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.044, 0.036, 0.058)), camDarkMat);
  pcViewfinder.position.set(-0.044, 0.09, 0.024);
  const pcEyepiece = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.022, 0.012)), camGlassMat);
  pcEyepiece.position.set(-0.044, 0.09, 0.054);
  const pcRearPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.132, 0.062, 0.008)), camDarkMat);
  pcRearPlate.position.set(0, 0.036, 0.059);
  const pcRearLatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.016, 0.012)), camRedMat);
  pcRearLatch.position.set(0.044, 0.038, 0.063);
  const pcRearDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 8)), pickupBrassMat);
  pcRearDial.rotation.x = Math.PI / 2;
  pcRearDial.position.set(0.042, 0.064, 0.062);
  const pcReadyLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.012, 0.008)), camGreenLedMat);
  pcReadyLed.position.set(-0.012, 0.086, 0.054);

  const pcStrapLugL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, 0.02, 0.02)), camDarkMat);
  pcStrapLugL.position.set(-0.08, 0.052, 0.008);
  const pcStrapLugR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, 0.02, 0.02)), camDarkMat);
  pcStrapLugR.position.set(0.08, 0.052, 0.008);
  const pcStrapTetherGeo = trackGeo(new THREE.BoxGeometry(1, 0.018, 0.018));
  const pcStrapTetherL = new THREE.Mesh(pcStrapTetherGeo, camStrapMat);
  pcStrapTetherL.position.set(-0.08, 0.052, 0.008);
  const pcStrapTetherR = new THREE.Mesh(pcStrapTetherGeo, camStrapMat);
  pcStrapTetherR.position.set(0.08, 0.052, 0.008);

  const pickupStrapGroup = new THREE.Group();
  pickupStrapGroup.position.set(0, 0.052, 0.008);
  const pickupStrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.078, 0.0, 0.0),
    new THREE.Vector3(-0.122, 0.07, 0.0),
    new THREE.Vector3(-0.136, 0.15, 0.0),
    new THREE.Vector3(-0.082, 0.22, 0.0),
    new THREE.Vector3(0.0, 0.242, 0.0),
    new THREE.Vector3(0.082, 0.22, 0.0),
    new THREE.Vector3(0.136, 0.15, 0.0),
    new THREE.Vector3(0.122, 0.07, 0.0),
    new THREE.Vector3(0.078, 0.0, 0.0),
  ]);
  const pcStrapLoop = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(pickupStrapCurve, 28, 0.012, 6, false)),
    camStrapMat
  );
  pickupStrapGroup.add(pcStrapLoop);

  pickupCamGroup.add(
    pcTop,
    pcBase,
    pcLens,
    pcGlass,
    pcViewfinder,
    pcEyepiece,
    pcRearPlate,
    pcRearLatch,
    pcRearDial,
    pcReadyLed,
    pcStrapLugL,
    pcStrapLugR,
    pcStrapTetherL,
    pcStrapTetherR,
    pickupStrapGroup
  );
  // Detalhe clássico da faixa arco-íris Polaroid visível no corpo ao erguer a câmera até o rosto
  const pickupRainbowColors = [0xe03e2d, 0xeb8c26, 0xe8c630, 0x4ea658, 0x3a78c2];
  pickupRainbowColors.forEach((col, i) => {
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.007, 0.022, 0.006)),
      trackMat({ color: col, emissive: col, emissiveIntensity: 0.28 })
    );
    stripe.position.set(-0.044 + i * 0.008, 0.024, 0.062);
    pickupCamGroup.add(stripe);
  });

  // Diegetic LCD-style Polaroid pose counter mounted on both the raise camera & print camera
  const filmCounterCanvas = document.createElement('canvas');
  filmCounterCanvas.width = 32;
  filmCounterCanvas.height = 16;
  const filmCounterCtx = filmCounterCanvas.getContext('2d')!;
  const filmCounterTex = new THREE.CanvasTexture(filmCounterCanvas);
  filmCounterTex.minFilter = THREE.NearestFilter;
  filmCounterTex.magFilter = THREE.NearestFilter;
  filmCounterTex.generateMipmaps = false;
  filmCounterTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(filmCounterTex);

  const filmCounterMat = new THREE.MeshBasicMaterial({ map: filmCounterTex });
  materials.push(filmCounterMat);

  const drawFilmCounterCanvas = (remaining: number, max = 10) => {
    const safeRem = Math.max(0, Math.min(max, Math.floor(remaining)));
    filmCounterCtx.fillStyle = '#121613';
    filmCounterCtx.fillRect(0, 0, 32, 16);
    filmCounterCtx.strokeStyle = '#5c5242';
    filmCounterCtx.lineWidth = 1;
    filmCounterCtx.strokeRect(0.5, 0.5, 31, 15);
    const dotCol = safeRem <= 0 ? '#ff4d4d' : safeRem <= 3 ? '#ffbe42' : '#5ef08a';
    filmCounterCtx.fillStyle = dotCol;
    filmCounterCtx.fillRect(3, 6, 4, 4);
    filmCounterCtx.fillStyle = safeRem <= 0 ? '#ff8b8b' : '#f5ecd8';
    filmCounterCtx.font = 'bold 10px monospace';
    filmCounterCtx.textAlign = 'right';
    filmCounterCtx.textBaseline = 'middle';
    filmCounterCtx.fillText(String(safeRem).padStart(2, '0'), 29, 8.5);
    filmCounterTex.needsUpdate = true;

    if (safeRem <= 0) {
      camGreenLedMat.color.setHex(0xe0483e);
      camGreenLedMat.emissive.setHex(0x801a14);
    } else if (safeRem <= 3) {
      camGreenLedMat.color.setHex(0xf2b842);
      camGreenLedMat.emissive.setHex(0x6e4a0c);
    } else {
      camGreenLedMat.color.setHex(0x56d97c);
      camGreenLedMat.emissive.setHex(0x1e6632);
    }
  };
  drawFilmCounterCanvas(10, 10);

  const pcFilmCounterMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.038, 0.019)),
    filmCounterMat
  );
  pcFilmCounterMesh.position.set(0.032, 0.017, 0.064);
  pickupCamGroup.add(pcFilmCounterMesh);

  // Film cartridge used inside studyPickupGroup during the quick 3D reload animation
  const reloadCartridgeGroup = buildPolaroidFilmMeshGroup(0.72);
  reloadCartridgeGroup.visible = false;
  studyPickupGroup.add(reloadCartridgeGroup);

  studyPickupGroup.add(pickupCamGroup);
  scene.add(studyPickupGroup);

  // =========================================================================
  // 3D POLAROID CAMERA IN HAND (FILM EJECTION & GRADUAL DEVELOPING)
  // =========================================================================
  const polaroidCamGroup = new THREE.Group();
  polaroidCamGroup.visible = false;

  const pBodyTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.095, 0.135)), camShellMat);
  pBodyTop.position.set(0, 0.042, 0);
  const pBodyBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.186, 0.034, 0.155)), camDarkMat);
  pBodyBase.position.set(0, -0.018, 0.012);
  const pViewfinder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.042, 0.075)), camDarkMat);
  pViewfinder.position.set(-0.046, 0.098, -0.012);
  const pLensBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.042, 8)), camDarkMat);
  pLensBarrel.rotation.x = Math.PI / 2;
  pLensBarrel.position.set(0.004, 0.042, 0.072);
  const pLensGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8)), camGlassMat);
  pLensGlass.rotation.x = Math.PI / 2;
  pLensGlass.position.set(0.004, 0.042, 0.09);
  const pShutterBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 6)), camRedMat);
  pShutterBtn.rotation.x = Math.PI / 2;
  pShutterBtn.position.set(0.062, 0.062, 0.07);

  // Classic rainbow stripe accent on front face
  const stripeColors = [0xd94b3b, 0xe89c31, 0x57a65c, 0x467ec4];
  stripeColors.forEach((col, i) => {
    const sm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.008, 0.045, 0.01)),
      trackMat({ color: col, emissive: col, emissiveIntensity: 0.25 })
    );
    sm.position.set(-0.012 + i * 0.009, 0.008, 0.07);
    polaroidCamGroup.add(sm);
  });

  // Pinos laterais de fixação da alça na pose de impressão/revelação
  const pStrapLugL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.022, 0.022)), camDarkMat);
  pStrapLugL.position.set(-0.094, 0.056, 0.006);
  const pStrapLugR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.022, 0.022)), camDarkMat);
  pStrapLugR.position.set(0.094, 0.056, 0.006);
  const pStrapEyeletGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.016, 0.016));
  const pStrapEyeletL = new THREE.Mesh(pStrapEyeletGeo, pickupBrassMat);
  pStrapEyeletL.position.set(-0.102, 0.056, 0.006);
  const pStrapEyeletR = new THREE.Mesh(pStrapEyeletGeo, pickupBrassMat);
  pStrapEyeletR.position.set(0.102, 0.056, 0.006);

  // Photo ejection slot + developing Polaroid card
  const polaroidCardCanvas = document.createElement('canvas');
  polaroidCardCanvas.width = 136;
  polaroidCardCanvas.height = 160;
  const polaroidCardTex = new THREE.CanvasTexture(polaroidCardCanvas);
  polaroidCardTex.minFilter = THREE.NearestFilter;
  polaroidCardTex.magFilter = THREE.NearestFilter;
  polaroidCardTex.generateMipmaps = false;
  polaroidCardTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(polaroidCardTex);

  const polaroidCardMat = new THREE.MeshBasicMaterial({
    map: polaroidCardTex,
    side: THREE.DoubleSide,
  });
  materials.push(polaroidCardMat);
  const polaroidCardMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.132, 0.155)), polaroidCardMat);
  polaroidCardMesh.position.set(0, -0.015, 0.095);
  polaroidCardMesh.rotation.x = -0.38;

  const pFilmCounterMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.042, 0.021)),
    filmCounterMat
  );
  pFilmCounterMesh.position.set(0.058, 0.091, 0.01);
  pFilmCounterMesh.rotation.x = -Math.PI * 0.5;

  polaroidCamGroup.add(
    pBodyTop,
    pBodyBase,
    pViewfinder,
    pLensBarrel,
    pLensGlass,
    pShutterBtn,
    pStrapLugL,
    pStrapLugR,
    pStrapEyeletL,
    pStrapEyeletR,
    pFilmCounterMesh,
    polaroidCardMesh
  );
  scene.add(polaroidCamGroup);

  // Alça 3D dedicada à pose de impressão (atualizada no mesmo frame entre os pinos da Polaroid e a nuca)
  const polaroidPrintStrapGroup = new THREE.Group();
  polaroidPrintStrapGroup.visible = false;
  const printStrapSegGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.009, 1));
  const createPrintStrapSegments = () =>
    Array.from({ length: POLAROID_PRINT_STRAP_SEGMENTS }, () => {
      const m = new THREE.Mesh(printStrapSegGeo, camStrapMat);
      m.frustumCulled = false;
      polaroidPrintStrapGroup.add(m);
      return m;
    });
  const printStrapSegsL = createPrintStrapSegments();
  const printStrapSegsR = createPrintStrapSegments();
  scene.add(polaroidPrintStrapGroup);

  const printLugPosL = new THREE.Vector3();
  const printLugPosR = new THREE.Vector3();
  const printCamRightAxis = new THREE.Vector3();
  const printStrapMid = new THREE.Vector3();
  const printStrapPtsL = Array.from(
    { length: POLAROID_PRINT_STRAP_SEGMENTS + 1 },
    () => new THREE.Vector3()
  );
  const printStrapPtsR = Array.from(
    { length: POLAROID_PRINT_STRAP_SEGMENTS + 1 },
    () => new THREE.Vector3()
  );

  let currentLang: GameLanguage = 'pt-BR';
  let lastPolaroidCapturedImage: CanvasImageSource | null = null;
  let lastPolaroidRevealDrawn = -1;
  renderPolaroidDevelopCanvas(polaroidCardCanvas, null, 0, currentLang);
  polaroidCardTex.needsUpdate = true;

  const setPolaroidCapturedImage = (source: CanvasImageSource | null) => {
    lastPolaroidCapturedImage = source;
    lastPolaroidRevealDrawn = -1;
    renderPolaroidDevelopCanvas(polaroidCardCanvas, source, 0.02, currentLang);
    polaroidCardTex.needsUpdate = true;
  };

  // =========================================================================
  // 3D READABLE BESTIARY BOOK IN LEFT HAND (HINGED COVER + FLIPPING PAGES)
  // =========================================================================
  const bestiaryGroup = new THREE.Group();
  bestiaryGroup.visible = false;

  const bookSpineGroup = new THREE.Group();
  bestiaryGroup.add(bookSpineGroup);

  const coverCanvas = document.createElement('canvas');
  coverCanvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  coverCanvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  drawBestiaryCoverCanvas(coverCanvas);
  const coverTex = new THREE.CanvasTexture(coverCanvas);
  coverTex.minFilter = THREE.NearestFilter;
  coverTex.magFilter = THREE.NearestFilter;
  coverTex.generateMipmaps = false;
  coverTex.colorSpace = THREE.SRGBColorSpace;
  coverTex.needsUpdate = true;
  textures.push(coverTex);

  const recipeCoverCanvas = document.createElement('canvas');
  recipeCoverCanvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  recipeCoverCanvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  drawRecipeBookCoverCanvas(recipeCoverCanvas);
  const recipeCoverTex = new THREE.CanvasTexture(recipeCoverCanvas);
  recipeCoverTex.minFilter = THREE.NearestFilter;
  recipeCoverTex.magFilter = THREE.NearestFilter;
  recipeCoverTex.generateMipmaps = false;
  recipeCoverTex.colorSpace = THREE.SRGBColorSpace;
  recipeCoverTex.needsUpdate = true;
  textures.push(recipeCoverTex);

  const leftPageCanvas = document.createElement('canvas');
  leftPageCanvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  leftPageCanvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  const leftPageTex = new THREE.CanvasTexture(leftPageCanvas);
  leftPageTex.minFilter = THREE.NearestFilter;
  leftPageTex.magFilter = THREE.NearestFilter;
  leftPageTex.generateMipmaps = false;
  leftPageTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(leftPageTex);

  const rightPageCanvas = document.createElement('canvas');
  rightPageCanvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  rightPageCanvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  const rightPageTex = new THREE.CanvasTexture(rightPageCanvas);
  rightPageTex.minFilter = THREE.NearestFilter;
  rightPageTex.magFilter = THREE.NearestFilter;
  rightPageTex.generateMipmaps = false;
  rightPageTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(rightPageTex);

  const coverFaceMat = new THREE.MeshBasicMaterial({ map: coverTex });
  const leftPageMat = new THREE.MeshBasicMaterial({ map: leftPageTex });
  const rightPageMat = new THREE.MeshBasicMaterial({ map: rightPageTex });
  const bookEdgeLeatherMat = new THREE.MeshBasicMaterial({ color: 0x3b2213 });
  const bookEdgePaperMat = new THREE.MeshBasicMaterial({ color: 0xdfd0ae });
  const flipSheetMat = new THREE.MeshBasicMaterial({ color: 0xead9b7, side: THREE.DoubleSide });
  const bookBrassMat = new THREE.MeshBasicMaterial({ color: 0xc89d4c });
  const bookRibbonMat = new THREE.MeshBasicMaterial({ color: 0xa62d2a, side: THREE.DoubleSide });
  materials.push(
    coverFaceMat,
    leftPageMat,
    rightPageMat,
    bookEdgeLeatherMat,
    bookEdgePaperMat,
    flipSheetMat,
    bookBrassMat,
    bookRibbonMat
  );

  const PAGE_W = 0.148;
  const PAGE_H = 0.192;
  const COVER_W = 0.156;
  const COVER_H = 0.202;

  // Right side (Back Cover + Page Block + Crisp Right Page)
  const rightSideGroup = new THREE.Group();
  bookSpineGroup.add(rightSideGroup);

  const backCoverMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(COVER_W, COVER_H, 0.008)),
    bookEdgeLeatherMat
  );
  backCoverMesh.position.set(COVER_W * 0.5, 0, -0.006);

  const pageBlockMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PAGE_W, PAGE_H, 0.014)),
    bookEdgePaperMat
  );
  pageBlockMesh.position.set(PAGE_W * 0.5 + 0.002, 0, 0.005);

  const rightPagePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PAGE_W, PAGE_H)),
    rightPageMat
  );
  rightPagePlane.position.set(PAGE_W * 0.5 + 0.002, 0, 0.0135);
  rightSideGroup.add(backCoverMesh, pageBlockMesh, rightPagePlane);

  // Dangling crimson bookmark ribbon dedicated to the Recipe Book
  const recipeRibbonPivot = new THREE.Group();
  recipeRibbonPivot.position.set(PAGE_W * 0.64, -PAGE_H * 0.5 + 0.002, 0.006);
  recipeRibbonPivot.visible = false;
  const ribbonStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.012, 0.036, 0.002)),
    bookRibbonMat
  );
  ribbonStrip.position.set(0, -0.018, 0);
  const ribbonTail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.009, 0.014, 0.002)),
    bookRibbonMat
  );
  ribbonTail.position.set(0, -0.039, 0);
  ribbonTail.rotation.z = Math.PI * 0.25;
  recipeRibbonPivot.add(ribbonStrip, ribbonTail);
  rightSideGroup.add(recipeRibbonPivot);

  // Spine strip
  const spineMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.016, COVER_H, 0.026)),
    bookEdgeLeatherMat
  );
  spineMesh.position.set(0, 0, 0.004);
  bookSpineGroup.add(spineMesh);

  // Articulated Front Cover Pivot (hinged at spine x=0, z=+0.016)
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(0, 0, 0.016);
  bookSpineGroup.add(frontCoverPivot);

  const frontCoverBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(COVER_W, COVER_H, 0.008)),
    bookEdgeLeatherMat
  );
  frontCoverBoard.position.set(COVER_W * 0.5, 0, 0.004);

  const frontCoverGraphic = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(COVER_W - 0.004, COVER_H - 0.004)),
    coverFaceMat
  );
  frontCoverGraphic.position.set(COVER_W * 0.5, 0, 0.0085);

  // Bestiary-specific front cover brass clasp
  const bestiaryDetailGroup = new THREE.Group();
  const claspPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.012, 0.034, 0.005)),
    bookBrassMat
  );
  claspPlate.position.set(COVER_W - 0.004, 0, 0.0085);
  bestiaryDetailGroup.add(claspPlate);

  // Recipe Book-specific front cover brass corner protectors + raised medallion
  const recipeDetailGroup = new THREE.Group();
  recipeDetailGroup.visible = false;
  const cornerGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.016, 0.004));
  const cornerOffsets: Array<[number, number]> = [
    [0.011, COVER_H * 0.5 - 0.011],
    [COVER_W - 0.011, COVER_H * 0.5 - 0.011],
    [0.011, -COVER_H * 0.5 + 0.011],
    [COVER_W - 0.011, -COVER_H * 0.5 + 0.011],
  ];
  cornerOffsets.forEach(([cx, cy]) => {
    const corner = new THREE.Mesh(cornerGeo, bookBrassMat);
    corner.position.set(cx, cy, 0.009);
    recipeDetailGroup.add(corner);
  });
  const recipeEdgeTabs = [
    [COVER_W - 0.003, 0.042],
    [COVER_W - 0.003, -0.042],
  ] as const;
  recipeEdgeTabs.forEach(([tx, ty]) => {
    const tab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.009, 0.022, 0.005)),
      bookBrassMat
    );
    tab.position.set(tx, ty, 0.0085);
    recipeDetailGroup.add(tab);
  });

  // Inside Left Page attached to inner face of front cover (faces -Z when closed -> faces +Z when swung open -PI)
  const leftPageBlock = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PAGE_W, PAGE_H, 0.006)),
    bookEdgePaperMat
  );
  leftPageBlock.position.set(PAGE_W * 0.5 + 0.002, 0, -0.002);

  const leftPagePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PAGE_W, PAGE_H)),
    leftPageMat
  );
  leftPagePlane.position.set(PAGE_W * 0.5 + 0.002, 0, -0.0058);
  leftPagePlane.rotation.y = Math.PI;

  frontCoverPivot.add(
    frontCoverBoard,
    frontCoverGraphic,
    bestiaryDetailGroup,
    recipeDetailGroup,
    leftPageBlock,
    leftPagePlane
  );

  // Animated Center-Hinged Page Turn Sheet
  const flipPagePivot = new THREE.Group();
  flipPagePivot.position.set(0.002, 0, 0.0145);
  flipPagePivot.visible = false;
  const flipSheetPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PAGE_W, PAGE_H)),
    flipSheetMat
  );
  flipSheetPlane.position.set(PAGE_W * 0.5, 0, 0);
  flipPagePivot.add(flipSheetPlane);
  bookSpineGroup.add(flipPagePivot);

  scene.add(bestiaryGroup);

  let rigDisposed = false;
  let studyPickupMode: 'kit' | 'camera_only' = 'kit';
  let activeBookKind: 'bestiary' | 'recipe_book' = 'bestiary';
  let lastBestiarySpread = 0;
  let lastBestiaryDiscoveredIds: ReadonlyArray<string> = [];
  let lastBestiaryPhotoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>> = {};
  let lastRecipeSpread = 0;
  let lastRecipeDiscoveredIngredients: ReadonlyArray<IngredientId> = [];
  let lastRecipeDiscoveredRecipes: ReadonlyArray<RecipeId> = [];

  const setActiveBookKind = (kind: 'bestiary' | 'recipe_book') => {
    if (activeBookKind === kind) return;
    activeBookKind = kind;
    if (kind === 'recipe_book') {
      coverFaceMat.map = recipeCoverTex;
      bookEdgeLeatherMat.color.setHex(0x1f3a24);
      bestiaryDetailGroup.visible = false;
      recipeDetailGroup.visible = true;
      recipeRibbonPivot.visible = true;
    } else {
      coverFaceMat.map = coverTex;
      bookEdgeLeatherMat.color.setHex(0x3b2213);
      bestiaryDetailGroup.visible = true;
      recipeDetailGroup.visible = false;
      recipeRibbonPivot.visible = false;
    }
    coverFaceMat.needsUpdate = true;
  };

  const leftPageCtx = leftPageCanvas.getContext('2d');
  const rightPageCtx = rightPageCanvas.getContext('2d');
  const MAX_BOOK_SPREAD_CACHE = 48;
  const bookSpreadCanvasCache = new Map<
    string,
    { left: HTMLCanvasElement; right: HTMLCanvasElement }
  >();
  let currentDrawnSpreadKey = '';

  const cloneSpreadPair = (
    srcLeft: HTMLCanvasElement,
    srcRight: HTMLCanvasElement
  ): { left: HTMLCanvasElement; right: HTMLCanvasElement } => {
    const cLeft = document.createElement('canvas');
    cLeft.width = srcLeft.width;
    cLeft.height = srcLeft.height;
    cLeft.getContext('2d')?.drawImage(srcLeft, 0, 0);
    const cRight = document.createElement('canvas');
    cRight.width = srcRight.width;
    cRight.height = srcRight.height;
    cRight.getContext('2d')?.drawImage(srcRight, 0, 0);
    return { left: cLeft, right: cRight };
  };

  const storeSpreadCache = (key: string) => {
    if (bookSpreadCanvasCache.size >= MAX_BOOK_SPREAD_CACHE) {
      const oldestKey = bookSpreadCanvasCache.keys().next().value;
      if (oldestKey !== undefined) {
        bookSpreadCanvasCache.delete(oldestKey);
      }
    }
    bookSpreadCanvasCache.set(key, cloneSpreadPair(leftPageCanvas, rightPageCanvas));
  };

  const tryApplyCachedSpread = (key: string): boolean => {
    if (currentDrawnSpreadKey === key) {
      return true;
    }
    const cached = bookSpreadCanvasCache.get(key);
    if (!cached || !leftPageCtx || !rightPageCtx) {
      return false;
    }
    leftPageCtx.clearRect(0, 0, leftPageCanvas.width, leftPageCanvas.height);
    leftPageCtx.drawImage(cached.left, 0, 0);
    rightPageCtx.clearRect(0, 0, rightPageCanvas.width, rightPageCanvas.height);
    rightPageCtx.drawImage(cached.right, 0, 0);
    leftPageTex.needsUpdate = true;
    rightPageTex.needsUpdate = true;
    currentDrawnSpreadKey = key;
    return true;
  };

  const makeBestiarySpreadKey = (
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
    lang: GameLanguage
  ): string => {
    const discKey = discoveredIds.join(',');
    const photoKeys = Object.keys(photoImages)
      .filter((k) => Boolean(photoImages[k as BestiaryEntryId]))
      .sort()
      .join(',');
    return `b|${lang}|${spread}|${discKey}|${photoKeys}`;
  };

  const makeRecipeSpreadKey = (
    spread: number,
    discoveredIngredients: ReadonlyArray<IngredientId>,
    discoveredRecipes: ReadonlyArray<RecipeId>,
    lang: GameLanguage
  ): string => {
    const ingKey = [...discoveredIngredients].sort().join(',');
    const recKey = [...discoveredRecipes].sort().join(',');
    return `r|${lang}|${spread}|${ingKey}|${recKey}`;
  };

  const refreshBestiarySpread = (
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
    lang: GameLanguage = currentLang
  ) => {
    currentLang = lang;
    setActiveBookKind('bestiary');
    lastBestiarySpread = spread;
    lastBestiaryDiscoveredIds = discoveredIds;
    lastBestiaryPhotoImages = photoImages;
    const key = makeBestiarySpreadKey(spread, discoveredIds, photoImages, lang);
    if (tryApplyCachedSpread(key)) {
      return;
    }
    drawBestiarySpreadPages(leftPageCanvas, rightPageCanvas, spread, discoveredIds, photoImages, {
      drawText: false,
      lang,
    });
    leftPageTex.needsUpdate = true;
    rightPageTex.needsUpdate = true;
    currentDrawnSpreadKey = key;
    storeSpreadCache(key);
  };

  const refreshRecipeBookSpread = (
    spread: number,
    discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>,
    discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>,
    lang: GameLanguage = currentLang
  ) => {
    currentLang = lang;
    setActiveBookKind('recipe_book');
    lastRecipeSpread = spread;
    lastRecipeDiscoveredIngredients = Array.from(discoveredIngredients);
    lastRecipeDiscoveredRecipes = Array.from(discoveredRecipes);
    const key = makeRecipeSpreadKey(
      spread,
      lastRecipeDiscoveredIngredients,
      lastRecipeDiscoveredRecipes,
      lang
    );
    if (tryApplyCachedSpread(key)) {
      return;
    }
    drawRecipeBookSpreadPages(
      leftPageCanvas,
      rightPageCanvas,
      spread,
      lastRecipeDiscoveredIngredients,
      lastRecipeDiscoveredRecipes,
      {
        drawText: false,
        lang,
      }
    );
    leftPageTex.needsUpdate = true;
    rightPageTex.needsUpdate = true;
    currentDrawnSpreadKey = key;
    storeSpreadCache(key);
  };

  const preloadBookAssets = (params: {
    activeBook: 'bestiary' | 'recipe_book';
    bestiarySpread: number;
    bestiaryDiscoveredIds: ReadonlyArray<string>;
    bestiaryPhotoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>;
    recipeSpread: number;
    discoveredIngredients: ReadonlySet<IngredientId> | ReadonlyArray<IngredientId>;
    discoveredRecipes: ReadonlySet<RecipeId> | ReadonlyArray<RecipeId>;
    lang: GameLanguage;
  }) => {
    const ingArr = Array.from(params.discoveredIngredients);
    const recArr = Array.from(params.discoveredRecipes);

    // Pre-render & cache spread 0 + active spread for both books on offscreen canvases
    const ensureBestiaryCached = (sp: number) => {
      const k = makeBestiarySpreadKey(sp, params.bestiaryDiscoveredIds, params.bestiaryPhotoImages, params.lang);
      if (bookSpreadCanvasCache.has(k)) return;
      drawBestiarySpreadPages(
        leftPageCanvas,
        rightPageCanvas,
        sp,
        params.bestiaryDiscoveredIds,
        params.bestiaryPhotoImages,
        { drawText: false, lang: params.lang }
      );
      currentDrawnSpreadKey = k;
      storeSpreadCache(k);
    };

    const ensureRecipeCached = (sp: number) => {
      const k = makeRecipeSpreadKey(sp, ingArr, recArr, params.lang);
      if (bookSpreadCanvasCache.has(k)) return;
      drawRecipeBookSpreadPages(leftPageCanvas, rightPageCanvas, sp, ingArr, recArr, {
        drawText: false,
        lang: params.lang,
      });
      currentDrawnSpreadKey = k;
      storeSpreadCache(k);
    };

    ensureBestiaryCached(0);
    if (params.bestiarySpread !== 0) {
      ensureBestiaryCached(params.bestiarySpread);
    }
    ensureRecipeCached(0);
    if (params.recipeSpread !== 0) {
      ensureRecipeCached(params.recipeSpread);
    }

    if (params.activeBook === 'recipe_book') {
      refreshRecipeBookSpread(params.recipeSpread, ingArr, recArr, params.lang);
    } else {
      refreshBestiarySpread(
        params.bestiarySpread,
        params.bestiaryDiscoveredIds,
        params.bestiaryPhotoImages,
        params.lang
      );
    }
  };

  refreshBestiarySpread(0, [], {}, currentLang);

  const setLanguage = (lang: GameLanguage) => {
    if (currentLang === lang) return;
    currentLang = lang;
    currentDrawnSpreadKey = '';
    bookSpreadCanvasCache.clear();
    drawBestiaryCoverCanvas(coverCanvas, lang);
    coverTex.needsUpdate = true;
    drawRecipeBookCoverCanvas(recipeCoverCanvas, lang);
    recipeCoverTex.needsUpdate = true;
    if (activeBookKind === 'recipe_book') {
      refreshRecipeBookSpread(
        lastRecipeSpread,
        lastRecipeDiscoveredIngredients,
        lastRecipeDiscoveredRecipes,
        lang
      );
    } else {
      refreshBestiarySpread(
        lastBestiarySpread,
        lastBestiaryDiscoveredIds,
        lastBestiaryPhotoImages,
        lang
      );
    }
    if (lastPolaroidRevealDrawn >= 0) {
      renderPolaroidDevelopCanvas(polaroidCardCanvas, lastPolaroidCapturedImage, lastPolaroidRevealDrawn, lang);
      polaroidCardTex.needsUpdate = true;
    }
  };

  void ensureBestiaryPixelFontLoaded().then(() => {
    if (rigDisposed) return;
    currentDrawnSpreadKey = '';
    bookSpreadCanvasCache.clear();
    drawBestiaryCoverCanvas(coverCanvas, currentLang);
    coverTex.needsUpdate = true;
    drawRecipeBookCoverCanvas(recipeCoverCanvas, currentLang);
    recipeCoverTex.needsUpdate = true;
    if (activeBookKind === 'recipe_book') {
      refreshRecipeBookSpread(
        lastRecipeSpread,
        lastRecipeDiscoveredIngredients,
        lastRecipeDiscoveredRecipes,
        currentLang
      );
    } else {
      refreshBestiarySpread(
        lastBestiarySpread,
        lastBestiaryDiscoveredIds,
        lastBestiaryPhotoImages,
        currentLang
      );
    }
  });

  const bestiaryRaycaster = new THREE.Raycaster();
  const raycastClickNdc = new THREE.Vector2();
  const raycastBestiaryClick = (
    ndcX: number,
    ndcY: number,
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    isBookOpen: boolean,
    bookKind: 'bestiary' | 'recipe_book' = 'bestiary'
  ): BestiaryRayHit | null => {
    if (!bestiaryGroup.visible) return null;
    bestiaryGroup.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    raycastClickNdc.set(ndcX, ndcY);
    bestiaryRaycaster.setFromCamera(raycastClickNdc, camera);

    if (!isBookOpen) {
      const hits = bestiaryRaycaster.intersectObject(frontCoverBoard, false);
      return hits.length > 0 ? { kind: 'cover' } : null;
    }

    const rHits = bestiaryRaycaster.intersectObject(rightPagePlane, false);
    if (rHits.length > 0) {
      const uv = rHits[0].uv;
      if (spread === 0 && uv) {
        const uvYFromTop = 1 - uv.y;
        const targetSpread =
          bookKind === 'recipe_book'
            ? resolveRecipeIndexCategoryClick(uvYFromTop)
            : resolveIndexCategoryClick(uvYFromTop, discoveredIds);
        if (targetSpread !== null) {
          return { kind: 'index_row', spread: targetSpread };
        }
      }
      return { kind: 'right_page' };
    }

    const lHits = bestiaryRaycaster.intersectObject(leftPagePlane, false);
    if (lHits.length > 0) {
      return { kind: 'left_page' };
    }
    return null;
  };

  const tmpCornerVec = new THREE.Vector3();
  const projectPlaneScreenRect = (plane: THREE.Mesh) => {
    const hw = PAGE_W * 0.5;
    const hh = PAGE_H * 0.5;
    let minX = 1;
    let maxX = -1;
    let minY = 1;
    let maxY = -1;
    const corners: Array<[number, number]> = [
      [-hw, hh],
      [hw, hh],
      [-hw, -hh],
      [hw, -hh],
    ];
    for (const [cx, cy] of corners) {
      tmpCornerVec.set(cx, cy, 0);
      plane.localToWorld(tmpCornerVec);
      tmpCornerVec.project(camera);
      if (tmpCornerVec.x < minX) minX = tmpCornerVec.x;
      if (tmpCornerVec.x > maxX) maxX = tmpCornerVec.x;
      if (tmpCornerVec.y < minY) minY = tmpCornerVec.y;
      if (tmpCornerVec.y > maxY) maxY = tmpCornerVec.y;
    }
    const leftPct = Math.round(((minX + 1) * 0.5) * 1000) / 10;
    const rightPct = Math.round(((maxX + 1) * 0.5) * 1000) / 10;
    const topPct = Math.round(((1 - maxY) * 0.5) * 1000) / 10;
    const bottomPct = Math.round(((1 - minY) * 0.5) * 1000) / 10;
    return {
      leftPct,
      topPct,
      widthPct: Math.max(1, Math.round((rightPct - leftPct) * 10) / 10),
      heightPct: Math.max(1, Math.round((bottomPct - topPct) * 10) / 10),
    };
  };

  let lastBestiaryOpenT = 0;
  const snapOpenBookPose = (kind: 'bestiary' | 'recipe_book' = activeBookKind) => {
    setActiveBookKind(kind);
    const openZ = -0.298;
    const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const visibleH = 2 * Math.abs(openZ) * Math.tan(halfFovRad);
    const visibleW = visibleH * Math.max(0.45, camera.aspect);
    const targetOpenScale = Math.min(
      1.26,
      Math.max(0.55, Math.min((visibleH * 0.72) / COVER_H, (visibleW * 0.9) / (COVER_W * 2)))
    );
    bestiaryGroup.visible = true;
    bestiaryGroup.position.set(0.0, 0.022, openZ);
    bestiaryGroup.rotation.set(-0.02, 0.0, 0.0);
    bestiaryGroup.scale.setScalar(targetOpenScale);
    frontCoverPivot.rotation.y = -Math.PI * 0.975;
    rightSideGroup.rotation.y = -0.04;
    flipPagePivot.visible = false;
    lastBestiaryOpenT = 1;
    bestiaryGroup.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
  };

  const getBestiaryOpenPageBounds = (): BestiarySpreadScreenBounds | null => {
    if (!bestiaryGroup.visible || lastBestiaryOpenT < 0.995) return null;
    bestiaryGroup.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    return {
      left: projectPlaneScreenRect(leftPagePlane),
      right: projectPlaneScreenRect(rightPagePlane),
    };
  };

  let lastElapsed = -1;
  let dropletCursor = 0;
  let dropletSpawnAccum = 0;
  const tmpRosePos = new THREE.Vector3();

  let currentParcelScale = 1;
  const updateParcelBoxTexture = (
    townName: string,
    potionName: string,
    reinforced = false,
    potionCount = 1,
    lang: GameLanguage = currentLang
  ) => {
    const en = lang === 'en';
    parcelCtx.fillStyle = reinforced ? '#d8e3eb' : '#eddab6';
    parcelCtx.fillRect(0, 0, 96, 64);
    parcelCtx.strokeStyle = reinforced ? '#2a587a' : '#7a3525';
    parcelCtx.lineWidth = 3;
    parcelCtx.strokeRect(2, 2, 92, 60);
    parcelCtx.fillStyle = reinforced ? '#1c405c' : '#631d14';
    parcelCtx.font = 'bold 9px monospace';
    parcelCtx.fillText(
      reinforced
        ? en
          ? 'REINF. BOX'
          : 'CAIXA REFORC.'
        : potionCount >= 2
        ? en
          ? 'DOUBLE BOX'
          : 'CAIXA DUPLA'
        : en
        ? 'SEALED BOX'
        : 'CAIXA EMBAL.',
      7,
      15
    );
    parcelCtx.fillStyle = '#24180f';
    parcelCtx.font = 'bold 8px monospace';
    parcelCtx.fillText(townName.slice(0, 14), 7, 32);
    parcelCtx.fillStyle = '#385c3d';
    const qtyLabel = potionCount >= 2 ? `${potionCount}x ${potionName}` : potionName;
    parcelCtx.fillText(qtyLabel.slice(0, 14), 7, 48);
    parcelLabelTex.needsUpdate = true;
    currentParcelScale = getOrderBoxScaleFactor(potionCount);
    parcelBoxGroup.scale.setScalar(currentParcelScale);
  };
  updateParcelBoxTexture('CLARABOIA', 'ELIXIR', false, 1, 'pt-BR');

  const update = (
    elapsed: number,
    walkDistance: number,
    speed: number,
    isMounted: boolean,
    headBobEnabled: boolean,
    isCarryingBox: boolean,
    equippedPotionId: PotionId | null,
    holdingEmptyFlask: boolean,
    equippedIngredientId: IngredientId | null,
    holdingWateringCan: boolean,
    wateringPourProgress: number,
    ps1JitterEnabled: boolean,
    wearingRaincoat = false,
    strafe = 0,
    sneezeProgress = 0,
    heldBookKind: 'none' | 'bestiary' | 'recipe_book' = 'none',
    bestiaryOpenProgress = 0,
    bestiaryFlipProgress = 0,
    bestiaryFlipDirection = 1,
    polaroidDevelopProgress = 0,
    studyPickupProgress = 0,
    polaroidRaiseProgress = 0,
    holdingPolaroidFilm = false,
    polaroidReloadProgress = 0,
    holdingWaterBucket = false,
    waterBucketHasWater = false,
    wateringCanWater = 4,
    bucketPourProgress = 0,
    wearingMushroomCoat = false,
    coatEquipAnim = 0,
    hideCoatLapels = false
  ) => {
    const rawDt = lastElapsed < 0 ? 0.016 : elapsed - lastElapsed;
    lastElapsed = elapsed;
    const dt = rawDt > 0 && rawDt <= 0.25 ? rawDt : 0.016;

    const holdingBook = heldBookKind !== 'none';
    if (heldBookKind !== 'none') {
      setActiveBookKind(heldBookKind);
    }
    const readingBookActive = holdingBook && bestiaryOpenProgress > 0.02;
    uniforms.uTime.value = elapsed;
    uniforms.uPs1Jitter.value = ps1JitterEnabled && !readingBookActive ? 1.0 : 0.0;

    const showStudyPickup = studyPickupProgress > 0.001 && studyPickupProgress < 0.999;
    const showPolaroidReload =
      !showStudyPickup && polaroidReloadProgress > 0.001 && polaroidReloadProgress < 0.999;
    const showPolaroidRaise =
      !showStudyPickup &&
      !showPolaroidReload &&
      polaroidRaiseProgress > 0.001 &&
      polaroidRaiseProgress < 0.999;
    const showPolaroid =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      polaroidDevelopProgress > 0.001 &&
      polaroidDevelopProgress < 0.999;
    const showBestiary =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      holdingBook &&
      (!isMounted || readingBookActive);
    const showBox =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      !showBestiary &&
      isCarryingBox &&
      !isMounted;
    const showPotion =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !isMounted &&
      equippedPotionId !== null;
    const showEmptyFlask =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !showPotion &&
      !isMounted &&
      holdingEmptyFlask;
    const showIngredient =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !showPotion &&
      !showEmptyFlask &&
      !isMounted &&
      equippedIngredientId !== null;
    const showWateringCan =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !showPotion &&
      !showEmptyFlask &&
      !showIngredient &&
      !isMounted &&
      holdingWateringCan;
    const showPolaroidFilm =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !showPotion &&
      !showEmptyFlask &&
      !showIngredient &&
      !showWateringCan &&
      !isMounted &&
      holdingPolaroidFilm;
    const showWaterBucket =
      !showStudyPickup &&
      !showPolaroidReload &&
      !showPolaroidRaise &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !showPotion &&
      !showEmptyFlask &&
      !showIngredient &&
      !showWateringCan &&
      !showPolaroidFilm &&
      !isMounted &&
      holdingWaterBucket;

    studyPickupGroup.visible = showStudyPickup || showPolaroidRaise || showPolaroidReload;
    reloadCartridgeGroup.visible = showPolaroidReload;
    polaroidCamGroup.visible = showPolaroid;
    polaroidPrintStrapGroup.visible = showPolaroid;
    bestiaryGroup.visible = showBestiary;
    parcelBoxGroup.visible = showBox;
    potionGroup.visible = showPotion;
    emptyFlaskGroup.visible = showEmptyFlask;
    ingredientGroup.visible = showIngredient;
    wateringCanGroup.visible = showWateringCan;
    canWaterSurface.visible = wateringCanWater > 0;
    polaroidFilmGroup.visible = showPolaroidFilm;
    waterBucketGroup.visible = showWaterBucket;
    bucketWaterSurface.visible = waterBucketHasWater;
    const showMushroomCoat = Boolean(wearingMushroomCoat && !wearingRaincoat);
    raincoatGroup.visible = wearingRaincoat && !hideCoatLapels;
    mushroomCoatGroup.visible = showMushroomCoat && !hideCoatLapels;

    let sneezeDropY = 0;
    let sneezeJoltZ = 0;
    let sneezeJitterX = 0;
    let sneezePitch = 0;
    if (sneezeProgress > 0 && sneezeProgress < 1) {
      if (sneezeProgress < 0.26) {
        const u = sneezeProgress / 0.26;
        sneezeDropY = 0.012 * u;
        sneezePitch = 0.06 * u;
      } else {
        const u = (sneezeProgress - 0.26) / 0.74;
        const decay = Math.exp(-3.8 * u) * Math.sin(u * Math.PI);
        sneezeDropY = -0.042 * decay;
        sneezeJoltZ = 0.025 * decay;
        sneezeJitterX = Math.sin(sneezeProgress * 46) * 0.014 * (1 - u);
        sneezePitch = -0.16 * decay;
      }
    }

    const moveFactor = Math.min(1, speed / 7.5);
    const gaitPhase = walkDistance * 1.45;
    const bobX =
      (headBobEnabled && !isMounted ? Math.cos(gaitPhase * 0.5) * 0.012 * moveFactor : 0) +
      sneezeJitterX;
    const bobY =
      (headBobEnabled && !isMounted
        ? Math.abs(Math.sin(gaitPhase)) * 0.016 * moveFactor
        : Math.sin(elapsed * 2.2) * 0.005) - sneezeDropY;

    const drapeT = Math.min(1, Math.max(0, coatEquipAnim));
    const drapeOffsetY = drapeT > 0 ? Math.sin(drapeT * Math.PI) * 0.045 - (1 - drapeT) * 0.055 : 0;
    const drapeScale = drapeT > 0 ? 0.94 + Math.sin(drapeT * Math.PI * 0.5) * 0.08 : 1;

    if (wearingRaincoat) {
      const coatSwayX = -strafe * 0.018 + bobX * 0.55;
      const coatBobY = -bobY * 0.65 + (isMounted ? Math.sin(elapsed * 4.5) * 0.008 : 0) + drapeOffsetY;
      raincoatGroup.position.set(coatSwayX, coatBobY, (isMounted ? -0.02 : 0) + sneezeJoltZ * 0.6);
      raincoatGroup.rotation.z = -strafe * 0.055 - bobX * 0.4;
      raincoatGroup.rotation.x = sneezePitch * 0.45;
      raincoatGroup.scale.setScalar(drapeScale);
    }

    if (showMushroomCoat) {
      const coatSwayX = -strafe * 0.018 + bobX * 0.55;
      const coatBobY = -bobY * 0.65 + (isMounted ? Math.sin(elapsed * 4.5) * 0.008 : 0) + drapeOffsetY;
      mushroomCoatGroup.position.set(coatSwayX, coatBobY, (isMounted ? -0.02 : 0) + sneezeJoltZ * 0.6);
      mushroomCoatGroup.rotation.z = -strafe * 0.055 - bobX * 0.4;
      mushroomCoatGroup.rotation.x = sneezePitch * 0.45;
      mushroomCoatGroup.scale.setScalar(drapeScale);
    }

    // 1) Study Kit Pickup Choreography (4 stages across 1.6s) OR Polaroid Neck-to-Eye Equip/Unequip
    if (showStudyPickup) {
      const pose = evaluateStudyPickupChoreography(studyPickupProgress);
      pickupBookGroup.visible = pose.bookVisible && studyPickupMode !== 'camera_only';
      if (pose.bookVisible) {
        pickupBookGroup.position.set(pose.bookPos[0], pose.bookPos[1], pose.bookPos[2]);
        pickupBookGroup.rotation.set(pose.bookRot[0], pose.bookRot[1], pose.bookRot[2]);
      }

      pickupCamGroup.visible = pose.camVisible;
      pickupCamGroup.position.set(pose.camPos[0], pose.camPos[1], pose.camPos[2]);
      pickupCamGroup.rotation.set(pose.camRot[0], pose.camRot[1], pose.camRot[2]);
      pickupStrapGroup.scale.set(pose.strapScale[0], pose.strapScale[1], pose.strapScale[2]);
      pickupStrapGroup.rotation.x = pose.strapRotX;
      const lugBaseX = 0.078;
      const strapRootX = 0.078 * pose.strapScale[0];
      const tetherSpan = Math.abs(strapRootX - lugBaseX) + 0.014;
      const tetherMidX = (lugBaseX + strapRootX) * 0.5;
      pcStrapTetherL.scale.set(tetherSpan, 1, 1);
      pcStrapTetherL.position.set(-tetherMidX, 0.052, 0.008);
      pcStrapTetherR.scale.set(tetherSpan, 1, 1);
      pcStrapTetherR.position.set(tetherMidX, 0.052, 0.008);
    } else if (showPolaroidReload) {
      // Animação rápida de troca de filme: câmera inclina, cartucho desliza para dentro e trava com um clique
      const rp = Math.max(0, Math.min(1, polaroidReloadProgress));
      const inOut = rp < 0.22 ? rp / 0.22 : rp > 0.78 ? (1 - rp) / 0.22 : 1;
      const smoothPose = inOut * inOut * (3 - 2 * inOut);
      const slideU = Math.max(0, Math.min(1, (rp - 0.16) / 0.46));
      const smoothSlide = slideU * slideU * (3 - 2 * slideU);
      const clickBump = rp >= 0.6 && rp <= 0.76 ? Math.sin(((rp - 0.6) / 0.16) * Math.PI) * 0.018 : 0;

      pickupBookGroup.visible = false;
      pickupCamGroup.visible = true;
      pickupCamGroup.position.set(
        THREE.MathUtils.lerp(0.0, 0.035, smoothPose) + bobX * 0.35,
        THREE.MathUtils.lerp(-0.56, -0.145, smoothPose) - bobY * 0.35 + clickBump,
        THREE.MathUtils.lerp(-0.31, -0.37, smoothPose)
      );
      pickupCamGroup.rotation.set(
        THREE.MathUtils.lerp(-0.52, 0.34, smoothPose) + clickBump * 2.2,
        THREE.MathUtils.lerp(0.0, -0.24, smoothPose),
        THREE.MathUtils.lerp(0.0, 0.08, smoothPose)
      );
      pickupStrapGroup.scale.set(1.24, 1.92, 1.28);
      pickupStrapGroup.rotation.x = 1.48;
      pcStrapTetherL.scale.set(0.036, 1, 1);
      pcStrapTetherL.position.set(-0.088, 0.052, 0.008);
      pcStrapTetherR.scale.set(0.036, 1, 1);
      pcStrapTetherR.position.set(0.088, 0.052, 0.008);

      reloadCartridgeGroup.visible = rp < 0.72;
      reloadCartridgeGroup.position.set(
        THREE.MathUtils.lerp(-0.14, 0.035, smoothSlide),
        THREE.MathUtils.lerp(-0.36, -0.175, smoothSlide),
        THREE.MathUtils.lerp(-0.39, -0.37, smoothSlide)
      );
      reloadCartridgeGroup.rotation.set(0.32, -0.24, THREE.MathUtils.lerp(-0.22, 0.08, smoothSlide));
    } else if (showPolaroidRaise) {
      // Animação de equipar/desequipar: câmera sobe do pescoço até os olhos com alça contínua
      const pose = evaluatePolaroidRaiseChoreography(polaroidRaiseProgress);
      const bobBlend = 1 - polaroidRaiseProgress;
      pickupBookGroup.visible = false;
      pickupCamGroup.visible = true;
      pickupCamGroup.position.set(
        pose.camPos[0] + bobX * 0.25 * bobBlend,
        pose.camPos[1] - bobY * 0.25 * bobBlend,
        pose.camPos[2]
      );
      pickupCamGroup.rotation.set(pose.camRot[0], pose.camRot[1], pose.camRot[2]);
      pickupStrapGroup.scale.set(pose.strapScale[0], pose.strapScale[1], pose.strapScale[2]);
      pickupStrapGroup.rotation.x = pose.strapRotX;
      const lugBaseX = 0.078;
      const strapRootX = 0.078 * pose.strapScale[0];
      const tetherSpan = Math.abs(strapRootX - lugBaseX) + 0.014;
      const tetherMidX = (lugBaseX + strapRootX) * 0.5;
      pcStrapTetherL.scale.set(tetherSpan, 1, 1);
      pcStrapTetherL.position.set(-tetherMidX, 0.052, 0.008);
      pcStrapTetherR.scale.set(tetherSpan, 1, 1);
      pcStrapTetherR.position.set(tetherMidX, 0.052, 0.008);
    }

    // 2) Polaroid Camera in hand ejecting & developing captured photo
    if (showPolaroid) {
      const p = polaroidDevelopProgress;
      const raiseT = p < 0.14 ? p / 0.14 : p > 0.86 ? (1 - p) / 0.14 : 1;
      const smoothRaise = raiseT * raiseT * (3 - 2 * raiseT);

      // Camera stays low-center-left tilted comfortably so emerging Polaroid photo is center stage
      polaroidCamGroup.position.set(
        THREE.MathUtils.lerp(0.0, 0.04, smoothRaise) + bobX * 0.4,
        THREE.MathUtils.lerp(-0.48, -0.1, smoothRaise) - bobY * 0.45,
        THREE.MathUtils.lerp(-0.34, -0.43, smoothRaise)
      );
      polaroidCamGroup.rotation.set(
        THREE.MathUtils.lerp(-0.3, -0.12, smoothRaise),
        THREE.MathUtils.lerp(0.12, -0.24, smoothRaise),
        0.04 * Math.sin(elapsed * 2.1)
      );

      // Causa do sumiço anterior: na impressão, `studyPickupGroup` (que tinha a alça) ficava oculto e
      // `polaroidCamGroup` não possuía pinos nem alça ligada ao pescoço.
      // Correção: após a transformada final da câmera nesta pose, atualizamos os 2 lados da alça entre
      // os pinos laterais exatos de `polaroidCamGroup` e a região do pescoço/nuca no mesmo frame.
      polaroidCamGroup.updateMatrixWorld(true);
      pStrapEyeletL.getWorldPosition(printLugPosL);
      pStrapEyeletR.getWorldPosition(printLugPosR);
      printCamRightAxis.set(1, 0, 0).applyQuaternion(polaroidCamGroup.quaternion).normalize();

      computePolaroidPrintStrapSidePoints(printLugPosL, -1, printCamRightAxis, bobY, printStrapPtsL);
      computePolaroidPrintStrapSidePoints(printLugPosR, 1, printCamRightAxis, bobY, printStrapPtsR);

      for (let i = 0; i < POLAROID_PRINT_STRAP_SEGMENTS; i++) {
        const segL = printStrapSegsL[i];
        const aL = printStrapPtsL[i];
        const bL = printStrapPtsL[i + 1];
        printStrapMid.addVectors(aL, bL).multiplyScalar(0.5);
        segL.position.copy(printStrapMid);
        segL.lookAt(bL);
        segL.scale.set(1, 1, Math.max(0.008, aL.distanceTo(bL) * 1.1));

        const segR = printStrapSegsR[i];
        const aR = printStrapPtsR[i];
        const bR = printStrapPtsR[i + 1];
        printStrapMid.addVectors(aR, bR).multiplyScalar(0.5);
        segR.position.copy(printStrapMid);
        segR.lookAt(bR);
        segR.scale.set(1, 1, Math.max(0.008, aR.distanceTo(bR) * 1.1));
      }

      // Slide film card smoothly out of front roller slot (0.04..0.28)
      const ejectT = Math.max(0, Math.min(1, (p - 0.04) / 0.24));
      const ejectSmooth = ejectT * ejectT * (3 - 2 * ejectT);
      polaroidCardMesh.position.set(
        0,
        THREE.MathUtils.lerp(-0.02, -0.075, ejectSmooth),
        THREE.MathUtils.lerp(0.075, 0.175, ejectSmooth)
      );
      polaroidCardMesh.rotation.x = THREE.MathUtils.lerp(-0.85, -0.22, ejectSmooth);

      // Gradually develop image from dark chemical blue-green into crisp photo
      const developT = Math.max(0.02, Math.min(1, (p - 0.14) / 0.66));
      if (Math.abs(developT - lastPolaroidRevealDrawn) >= 0.045 || (developT >= 0.99 && lastPolaroidRevealDrawn < 0.99)) {
        lastPolaroidRevealDrawn = developT;
        renderPolaroidDevelopCanvas(polaroidCardCanvas, lastPolaroidCapturedImage, developT, currentLang);
        polaroidCardTex.needsUpdate = true;
      }
    }

    // 3) Readable 3D Bestiary Book in Left Hand
    if (showBestiary) {
      const openT = Math.max(0, Math.min(1, bestiaryOpenProgress));
      lastBestiaryOpenT = openT;
      const smoothOpen = openT * openT * (3 - 2 * openT);

      // Closed pose: tucked neatly in left hand at bottom-left
      // Open pose: closer, centered, and steady so DOM UI text aligns cleanly over 3D parchment
      const closedX = -0.31 + bobX * 0.7;
      const closedY = -0.21 + Math.sin(elapsed * 2.4) * 0.006 - bobY * 0.8;
      const closedZ = -0.44 + sneezeJoltZ;

      const openZ = -0.298;
      const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const visibleH = 2 * Math.abs(openZ) * Math.tan(halfFovRad);
      const visibleW = visibleH * Math.max(0.45, camera.aspect);
      const targetOpenScale = Math.min(
        1.26,
        Math.max(0.55, Math.min((visibleH * 0.72) / COVER_H, (visibleW * 0.9) / (COVER_W * 2)))
      );
      const swayDamp = 1 - smoothOpen;
      const openX = 0.0;
      const openY = 0.022;

      bestiaryGroup.position.set(
        THREE.MathUtils.lerp(closedX, openX, smoothOpen),
        THREE.MathUtils.lerp(closedY, openY, smoothOpen),
        THREE.MathUtils.lerp(closedZ, openZ + sneezeJoltZ * 0.15 * swayDamp, smoothOpen)
      );
      bestiaryGroup.rotation.set(
        THREE.MathUtils.lerp(-0.42, -0.02, smoothOpen) + sneezePitch * 0.4 * swayDamp,
        THREE.MathUtils.lerp(0.32, 0.0, smoothOpen),
        THREE.MathUtils.lerp(0.18, 0.0, smoothOpen)
      );
      bestiaryGroup.scale.setScalar(THREE.MathUtils.lerp(0.9, targetOpenScale, smoothOpen));

      // Hinged cover swings open ~175 deg toward left (-X) so pages lie nearly coplanar facing camera
      frontCoverPivot.rotation.y = THREE.MathUtils.lerp(0, -Math.PI * 0.975, smoothOpen);
      rightSideGroup.rotation.y = THREE.MathUtils.lerp(0, -0.04, smoothOpen);

      // Animated turning page sheet
      if (bestiaryFlipProgress > 0.01 && bestiaryFlipProgress < 0.99 && smoothOpen > 0.7) {
        flipPagePivot.visible = true;
        const ft = bestiaryFlipProgress;
        const fSmooth = ft * ft * (3 - 2 * ft);
        const startA = bestiaryFlipDirection >= 0 ? -0.04 : -Math.PI * 0.975;
        const endA = bestiaryFlipDirection >= 0 ? -Math.PI * 0.975 : -0.04;
        flipPagePivot.rotation.y = THREE.MathUtils.lerp(startA, endA, fSmooth);
        flipPagePivot.rotation.z = Math.sin(fSmooth * Math.PI) * 0.08 * bestiaryFlipDirection;
      } else {
        flipPagePivot.visible = false;
      }

      if (recipeRibbonPivot.visible) {
        recipeRibbonPivot.rotation.z =
          Math.sin(elapsed * 2.4 + walkDistance * 0.8) * 0.14 * (0.35 + 0.65 * swayDamp);
        recipeRibbonPivot.rotation.x =
          0.08 + Math.cos(elapsed * 1.9) * 0.07 * swayDamp;
      }
    } else {
      lastBestiaryOpenT = 0;
    }

    if (showBox) {
      const zPull = currentParcelScale > 1.05 ? -0.045 : 0;
      const yDrop = currentParcelScale > 1.05 ? -0.015 : 0;
      parcelBoxGroup.position.set(
        -0.08 + bobX,
        -0.24 + yDrop - bobY,
        -0.47 + zPull + sneezeJoltZ
      );
      parcelBoxGroup.rotation.set(-0.22 + bobY * 0.6 + sneezePitch, 0.28, -0.03 - bobX * 0.8);
    }

    const hoverY = Math.sin(elapsed * 2.6) * 0.008;
    const swayRot = Math.sin(elapsed * 1.5) * 0.05;

    if (showPotion && equippedPotionId) {
      for (const pid of ALL_POTION_IDS) {
        potionMeshes[pid].visible = pid === equippedPotionId;
      }
      potionGroup.position.set(-0.25 + bobX * 0.7, -0.24 + hoverY - bobY * 0.85, -0.44 + sneezeJoltZ);
      potionGroup.rotation.set(-0.08 + bobY * 0.5 + sneezePitch, 0.34 + swayRot, -0.06 - bobX * 0.6);
    }

    if (showEmptyFlask) {
      emptyFlaskGroup.position.set(-0.25 + bobX * 0.7, -0.24 + hoverY - bobY * 0.85, -0.44 + sneezeJoltZ);
      emptyFlaskGroup.rotation.set(-0.08 + bobY * 0.5 + sneezePitch, 0.34 + swayRot, -0.06 - bobX * 0.6);
    }

    if (showIngredient && equippedIngredientId) {
      for (const id of ALL_INGREDIENT_IDS) {
        ingredientMeshes[id].visible = id === equippedIngredientId;
      }
      ingredientGroup.position.set(-0.25 + bobX * 0.7, -0.18 + hoverY - bobY * 0.85, -0.44 + sneezeJoltZ);
      ingredientGroup.rotation.set(-0.04 + bobY * 0.4 + sneezePitch, 0.18 + swayRot, -0.04 - bobX * 0.5);
    }

    if (showWateringCan) {
      let tilt = 0;
      if (wateringPourProgress > 0 && wateringPourProgress < 1) {
        if (wateringPourProgress < 0.22) {
          const u = wateringPourProgress / 0.22;
          tilt = u * u * (3 - 2 * u);
        } else if (wateringPourProgress < 0.78) {
          tilt = 1 + Math.sin((wateringPourProgress - 0.22) * Math.PI * 3.5) * 0.05;
        } else {
          const u = (1 - wateringPourProgress) / 0.22;
          tilt = u * u * (3 - 2 * u);
        }
      }

      wateringCanGroup.position.set(
        -0.27 + bobX * 0.7 + tilt * 0.085,
        -0.24 + hoverY - bobY * 0.85 + tilt * 0.045,
        -0.46 - tilt * 0.055
      );
      wateringCanGroup.rotation.set(
        -0.06 + bobY * 0.45 - tilt * 0.28,
        0.26 + swayRot * 0.65 + tilt * 0.14,
        -0.04 - bobX * 0.5 - tilt * 0.74
      );
      wateringCanGroup.updateMatrixWorld(true);
    }

    if (showPolaroidFilm) {
      polaroidFilmGroup.position.set(-0.25 + bobX * 0.7, -0.22 + hoverY - bobY * 0.85, -0.44 + sneezeJoltZ);
      polaroidFilmGroup.rotation.set(-0.1 + bobY * 0.45 + sneezePitch, 0.34 + swayRot, -0.06 - bobX * 0.5);
    }

    if (showWaterBucket) {
      let pourTilt = 0;
      if (bucketPourProgress > 0 && bucketPourProgress < 1) {
        pourTilt = Math.sin(bucketPourProgress * Math.PI);
      }
      waterBucketGroup.position.set(
        -0.26 + bobX * 0.7 + pourTilt * 0.09,
        -0.23 + hoverY - bobY * 0.85 + pourTilt * 0.05,
        -0.45 - pourTilt * 0.07 + sneezeJoltZ
      );
      waterBucketGroup.rotation.set(
        0.14 + bobY * 0.45 - pourTilt * 0.48 + sneezePitch,
        0.22 + swayRot * 0.55,
        -0.04 - bobX * 0.45 - pourTilt * 0.42
      );
    }

    // Update blue pixelated water droplets
    if (!showWateringCan) {
      dropletSpawnAccum = 0;
      for (let i = 0; i < DROPLET_COUNT; i++) {
        dropletAge[i] = 99;
        dropletPositions[i * 3 + 1] = -99;
      }
      dropletPoints.visible = false;
    } else {
      const pouringActive = wateringPourProgress > 0.14 && wateringPourProgress < 0.86;
      if (pouringActive) {
        roseOrigin.getWorldPosition(tmpRosePos);
        dropletSpawnAccum += dt * 38;
        while (dropletSpawnAccum >= 1) {
          dropletSpawnAccum -= 1;
          const idx = dropletCursor;
          dropletCursor = (dropletCursor + 1) % DROPLET_COUNT;
          const p3 = idx * 3;
          dropletPositions[p3] = tmpRosePos.x + (Math.random() - 0.5) * 0.036;
          dropletPositions[p3 + 1] = tmpRosePos.y + (Math.random() - 0.5) * 0.02;
          dropletPositions[p3 + 2] = tmpRosePos.z + (Math.random() - 0.5) * 0.036;
          dropletVel[p3] = 0.18 + (Math.random() - 0.5) * 0.22;
          dropletVel[p3 + 1] = -0.18 - Math.random() * 0.18;
          dropletVel[p3 + 2] = -0.14 + (Math.random() - 0.5) * 0.18;
          dropletAge[idx] = 0;
          dropletMaxAge[idx] = 0.28 + Math.random() * 0.14;
        }
      } else {
        dropletSpawnAccum = 0;
      }

      let anyAlive = false;
      for (let i = 0; i < DROPLET_COUNT; i++) {
        if (dropletAge[i] < dropletMaxAge[i]) {
          anyAlive = true;
          dropletAge[i] += dt;
          const p3 = i * 3;
          dropletVel[p3 + 1] -= 2.8 * dt;
          dropletPositions[p3] += dropletVel[p3] * dt;
          dropletPositions[p3 + 1] += dropletVel[p3 + 1] * dt;
          dropletPositions[p3 + 2] += dropletVel[p3 + 2] * dt;
          if (dropletAge[i] >= dropletMaxAge[i] || dropletPositions[p3 + 1] < -0.68) {
            dropletAge[i] = 99;
            dropletPositions[p3 + 1] = -99;
          }
        }
      }
      dropletPoints.visible = anyAlive;
      if (anyAlive) {
        (dropletGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }
  };

  return {
    scene,
    camera,
    uniforms,
    parcelBoxGroup,
    potionGroup,
    emptyFlaskGroup,
    ingredientGroup,
    wateringCanGroup,
    bestiaryGroup,
    polaroidCamGroup,
    studyPickupGroup,
    raincoatGroup,
    mushroomCoatGroup,
    updateParcelBoxTexture,
    setPolaroidCapturedImage,
    setPolaroidFilmStatus: drawFilmCounterCanvas,
    setStudyPickupMode: (mode: 'kit' | 'camera_only') => {
      studyPickupMode = mode;
    },
    refreshBestiarySpread,
    refreshRecipeBookSpread,
    preloadBookAssets,
    snapOpenBookPose,
    setLanguage,
    raycastBestiaryClick,
    getBestiaryOpenPageBounds,
    update,
    dispose: () => {
      rigDisposed = true;
      bookSpreadCanvasCache.clear();
      potionKit.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

