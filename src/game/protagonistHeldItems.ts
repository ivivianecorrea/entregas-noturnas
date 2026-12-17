import * as THREE from 'three';
import { drawPixelSprite, INGREDIENT_SPRITES } from './ingredientSprites';
import { createPotionModelKit } from './potionModels';
import {
  applyPs1Shader,
  createPs1Uniforms,
  type Ps1MaterialSet,
  type Ps1ShaderOptions,
} from './ps1Materials';
import type { IngredientId, PotionId } from './types';

export type ProtagonistHeldItemKind =
  | 'none'
  | 'parcel_box'
  | 'potion'
  | 'empty_flask'
  | 'ingredient'
  | 'watering_can'
  | 'water_bucket'
  | 'polaroid_film'
  | 'bestiary'
  | 'recipe_book'
  | 'polaroid_camera';

export interface ProtagonistHeldItemState {
  kind: ProtagonistHeldItemKind;
  potionId?: PotionId | null;
  ingredientId?: IngredientId | null;
  waterBucketHasWater?: boolean;
  wateringCanWater?: number;
  wateringPourProgress?: number;
  bucketPourProgress?: number;
}

export interface ProtagonistHeldItemBuildContext {
  mats?: Ps1MaterialSet;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  makeSurfaceMat: (
    params: THREE.MeshLambertMaterialParameters,
    affineScale?: number,
    extraPs1?: Ps1ShaderOptions
  ) => THREE.MeshLambertMaterial;
  createPixelTexture: (
    width: number,
    height: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    wrapS?: THREE.Wrapping,
    wrapT?: THREE.Wrapping
  ) => THREE.CanvasTexture | null;
}

export interface ProtagonistHeldItemRig {
  handSocket: THREE.Group;
  syncHeldItem: (state: ProtagonistHeldItemState) => void;
  getVisibleItemKind: () => ProtagonistHeldItemKind;
}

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

/**
 * Builds compact PS1-styled 3D props attached to the protagonist's left forearm/hand socket
 * so held items are clearly visible in 3rd-person view and in the cabin mirror reflection.
 */
export function buildProtagonistHeldItemRig(
  ctx: ProtagonistHeldItemBuildContext
): ProtagonistHeldItemRig {
  const { mats, trackGeo, trackMat, makeSurfaceMat, createPixelTexture } = ctx;
  const potionUniforms = mats?.uniforms ?? createPs1Uniforms();

  const handSocket = new THREE.Group();
  handSocket.name = 'protagonist_hand_item_socket';
  // Seated right at the tapered left mitten palm (forearm tip is y = -0.202, palm = -0.165)
  handSocket.position.set(0.004, -0.165, -0.022);

  // 1. Delivery Parcel Box (positioned slightly inward so left/right hands cradle it together)
  const parcelBoxGroup = new THREE.Group();
  parcelBoxGroup.name = 'protagonist_held_parcel_box';
  parcelBoxGroup.position.set(0.115, 0.015, -0.085);
  parcelBoxGroup.rotation.set(-0.18, 0.16, 0.04);
  parcelBoxGroup.visible = false;

  const crateTex = createPixelTexture(16, 16, (c, s) => {
    c.fillStyle = '#9c6e3b';
    c.fillRect(0, 0, s, s);
    c.fillStyle = '#6f4822';
    c.fillRect(0, 0, s, 2);
    c.fillRect(0, s - 2, s, 2);
    c.fillRect(0, 0, 2, s);
    c.fillRect(s - 2, 0, 2, s);
    c.fillStyle = '#b4834b';
    for (let y = 3; y < s - 3; y += 3) {
      c.fillRect(2, y, s - 4, 1);
    }
  });
  const crateMat = makeSurfaceMat({
    color: 0xffffff,
    map: crateTex ?? undefined,
    emissive: 0x26180a,
    emissiveIntensity: 0.3,
  });
  const strawMat = makeSurfaceMat({ color: 0xe3c26b, emissive: 0x3a2f12, emissiveIntensity: 0.25 });
  const twineMat = makeSurfaceMat({ color: 0x5c3e26 });
  const parcelLabelMat = makeSurfaceMat({
    color: 0xf4e8c9,
    emissive: 0x4b3d28,
    emissiveIntensity: 0.42,
  });
  const waxMat = makeSurfaceMat({
    color: 0xc92c3e,
    emissive: 0x6f111d,
    emissiveIntensity: 0.5,
  });

  const crateMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.185, 0.135, 0.185)), crateMat);
  const strawRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.192, 0.022, 0.192)), strawMat);
  strawRim.position.y = 0.038;
  const twineX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.196, 0.142, 0.024)), twineMat);
  const twineZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.142, 0.196)), twineMat);
  const labelTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.01, 0.09)), parcelLabelMat);
  labelTop.position.set(0, 0.072, 0.008);
  const labelFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.128, 0.08, 0.01)), parcelLabelMat);
  labelFront.position.set(0, 0.005, 0.096);
  const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.014, 6)), waxMat);
  waxSeal.position.set(0.036, 0.077, -0.036);
  parcelBoxGroup.add(crateMesh, strawRim, twineX, twineZ, labelTop, labelFront, waxSeal);
  handSocket.add(parcelBoxGroup);

  // 2. Potion Bottles & Empty Flask
  const potionKit = createPotionModelKit(potionUniforms, { affineScale: 0.45, snapScale: 0.45 });
  const potionGroup = new THREE.Group();
  potionGroup.name = 'protagonist_held_potion';
  potionGroup.position.set(0, -0.015, -0.055);
  potionGroup.rotation.set(0.32, 0.15, -0.08);
  potionGroup.visible = false;

  const potionMeshes = {} as Record<PotionId, THREE.Group>;
  for (const pid of ALL_POTION_IDS) {
    const built = potionKit.createBottleMesh(pid, { scale: 0.82 });
    built.group.visible = false;
    built.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        trackGeo(obj.geometry);
        if (Array.isArray(obj.material)) obj.material.forEach(trackMat);
        else trackMat(obj.material);
      }
    });
    potionGroup.add(built.group);
    potionMeshes[pid] = built.group;
  }
  handSocket.add(potionGroup);

  const emptyFlaskBuilt = potionKit.createEmptyFlaskMesh({ scale: 0.82 });
  const emptyFlaskGroup = emptyFlaskBuilt.group;
  emptyFlaskGroup.name = 'protagonist_held_empty_flask';
  emptyFlaskGroup.position.set(0, -0.015, -0.055);
  emptyFlaskGroup.rotation.set(0.32, 0.15, -0.08);
  emptyFlaskGroup.visible = false;
  emptyFlaskGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      trackGeo(obj.geometry);
      if (Array.isArray(obj.material)) obj.material.forEach(trackMat);
      else trackMat(obj.material);
    }
  });
  handSocket.add(emptyFlaskGroup);

  // 3. Ingredient Pixel-Art Double-Sided Card
  const ingredientGroup = new THREE.Group();
  ingredientGroup.name = 'protagonist_held_ingredient';
  ingredientGroup.position.set(0, -0.01, -0.055);
  ingredientGroup.rotation.set(0.36, 0.2, 0);
  ingredientGroup.visible = false;

  const ingPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.16));
  const ingredientMeshes = {} as Record<IngredientId, THREE.Mesh>;
  for (const id of ALL_INGREDIENT_IDS) {
    const tex = createPixelTexture(
      16,
      16,
      (c) => {
        c.clearRect(0, 0, 16, 16);
        drawPixelSprite(c, INGREDIENT_SPRITES[id], 0, 0, 1);
      },
      THREE.ClampToEdgeWrapping,
      THREE.ClampToEdgeWrapping
    );
    const mat = trackMat(
      applyPs1Shader(
        new THREE.MeshLambertMaterial({
          map: tex ?? undefined,
          alphaTest: 0.5,
          side: THREE.DoubleSide,
          emissive: 0x3b352a,
          emissiveMap: tex ?? undefined,
          emissiveIntensity: 0.45,
        }),
        potionUniforms,
        { affineScale: 0.35, snapScale: 0.45 }
      )
    );
    const mesh = new THREE.Mesh(ingPlaneGeo, mat);
    mesh.visible = false;
    ingredientGroup.add(mesh);
    ingredientMeshes[id] = mesh;
  }
  handSocket.add(ingredientGroup);

  // 4. Watering Can
  const wateringCanGroup = new THREE.Group();
  wateringCanGroup.name = 'protagonist_held_watering_can';
  wateringCanGroup.position.set(-0.01, -0.03, -0.075);
  wateringCanGroup.rotation.set(0.28, -0.25, 0.05);
  wateringCanGroup.visible = false;

  const canTinMat = makeSurfaceMat({
    color: 0x6c8d9c,
    emissive: 0x1b272e,
    emissiveIntensity: 0.34,
  });
  const canWaterMat = makeSurfaceMat({
    color: 0x2c6380,
    emissive: 0x102838,
    emissiveIntensity: 0.4,
  });
  const canBrassMat = makeSurfaceMat({
    color: 0xc99c45,
    emissive: 0x3b2a10,
    emissiveIntensity: 0.35,
  });

  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.08, 0.135, 8)), canTinMat);
  const canRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.013, 8)), canTinMat);
  canRim.position.y = 0.068;
  const canWaterSurface = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.059, 0.059, 0.008, 8)),
    canWaterMat
  );
  canWaterSurface.position.y = 0.066;
  const canHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.056, 0.01, 4, 8, Math.PI)),
    canTinMat
  );
  canHandle.position.set(-0.008, 0.07, 0);
  const spoutPivot = new THREE.Group();
  spoutPivot.position.set(0.01, -0.015, -0.062);
  spoutPivot.rotation.set(-0.82, 0, 0);
  const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.024, 0.128, 6)), canTinMat);
  canSpout.position.y = 0.062;
  const canRose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.03, 0.032, 6)), canBrassMat);
  canRose.position.y = 0.13;
  canRose.rotation.z = Math.PI;
  spoutPivot.add(canSpout, canRose);
  wateringCanGroup.add(canBody, canRim, canWaterSurface, canHandle, spoutPivot);
  handSocket.add(wateringCanGroup);

  // 5. Open-Top Wooden Water Bucket (with water surface when full, NO lid!)
  const waterBucketGroup = new THREE.Group();
  waterBucketGroup.name = 'protagonist_held_water_bucket';
  waterBucketGroup.position.set(-0.005, -0.065, -0.045);
  waterBucketGroup.rotation.set(0.28, 0.12, 0);
  waterBucketGroup.visible = false;

  const bucketStaveMat = makeSurfaceMat({
    color: 0x9e6736,
    emissive: 0x2c1a0a,
    emissiveIntensity: 0.28,
  });
  const bucketIronMat = makeSurfaceMat({ color: 0x3c434a, emissive: 0x101215, emissiveIntensity: 0.25 });
  const bucketWaterMat = makeSurfaceMat({
    color: 0x4ca6e6,
    emissive: 0x1b5c8c,
    emissiveIntensity: 0.55,
  });
  const bucketProfilePts = [
    new THREE.Vector2(0, -0.07),
    new THREE.Vector2(0.06, -0.07),
    new THREE.Vector2(0.076, 0.07),
    new THREE.Vector2(0.069, 0.07),
    new THREE.Vector2(0.053, -0.058),
    new THREE.Vector2(0, -0.058),
  ];
  const bucketBody = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(bucketProfilePts, 8)),
    bucketStaveMat
  );
  const bucketHoopTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.078, 0.075, 0.015, 8, 1, true)),
    bucketIronMat
  );
  bucketHoopTop.position.y = 0.048;
  const bucketHoopBot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.067, 0.064, 0.015, 8, 1, true)),
    bucketIronMat
  );
  bucketHoopBot.position.y = -0.046;
  const bucketBail = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.07, 0.008, 4, 8, Math.PI)),
    bucketIronMat
  );
  bucketBail.position.y = 0.07;
  const bucketWaterSurface = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.067, 0.065, 0.01, 8)),
    bucketWaterMat
  );
  bucketWaterSurface.name = 'protagonist_held_bucket_water';
  bucketWaterSurface.position.y = 0.047;
  bucketWaterSurface.visible = false;
  waterBucketGroup.add(bucketBody, bucketHoopTop, bucketHoopBot, bucketBail, bucketWaterSurface);
  handSocket.add(waterBucketGroup);

  // 6. Polaroid Film Cartridge
  const polaroidFilmGroup = new THREE.Group();
  polaroidFilmGroup.name = 'protagonist_held_polaroid_film';
  polaroidFilmGroup.position.set(0, -0.01, -0.048);
  polaroidFilmGroup.rotation.set(0.32, 0.28, -0.05);
  polaroidFilmGroup.visible = false;

  const boxCreamMat = makeSurfaceMat({ color: 0xf4dca0, emissive: 0x3b2c0d, emissiveIntensity: 0.36 });
  const filmDarkMat = makeSurfaceMat({ color: 0x1e1b22, emissive: 0x09080c, emissiveIntensity: 0.25 });
  const filmGoldMat = makeSurfaceMat({ color: 0xf0be42, emissive: 0x4d3609, emissiveIntensity: 0.32 });
  const filmSleeve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.122, 0.038)), boxCreamMat);
  const filmTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.102, 0.018, 0.041)), filmDarkMat);
  filmTop.position.y = 0.06;
  const filmBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.094, 0.056, 0.04)), filmDarkMat);
  filmBand.position.y = 0.01;
  const filmTab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.018, 0.041)), filmGoldMat);
  filmTab.position.set(0.02, -0.04, 0);
  polaroidFilmGroup.add(filmSleeve, filmTop, filmBand, filmTab);
  handSocket.add(polaroidFilmGroup);

  // 7. Closed Bestiary & Recipe Books
  const buildClosedBook = (name: string, coverHex: number, emissiveHex: number): THREE.Group => {
    const grp = new THREE.Group();
    grp.name = name;
    grp.position.set(0.01, -0.015, -0.065);
    grp.rotation.set(0.45, 0.24, -0.18);
    grp.visible = false;

    const coverMat = makeSurfaceMat({ color: coverHex, emissive: emissiveHex, emissiveIntensity: 0.35 });
    const pageMat = makeSurfaceMat({ color: 0xead8b5, emissive: 0x3b311f, emissiveIntensity: 0.28 });
    const brassBookMat = makeSurfaceMat({ color: 0xc89d4c, emissive: 0x3b2a10, emissiveIntensity: 0.36 });

    const cover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.145, 0.185, 0.038)), coverMat);
    const pages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.132, 0.17, 0.028)), pageMat);
    pages.position.x = 0.008;
    const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.032, 0.044)), brassBookMat);
    clasp.position.set(0.065, 0, 0);
    const emblem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.046, 0.042)), brassBookMat);
    grp.add(cover, pages, clasp, emblem);
    handSocket.add(grp);
    return grp;
  };
  const bestiaryGroup = buildClosedBook('protagonist_held_bestiary', 0x5c3721, 0x241309);
  const recipeBookGroup = buildClosedBook('protagonist_held_recipe_book', 0x7c2329, 0x30090c);

  // 8. Polaroid Instant Camera (visible in 3rd person / mirror when raising, viewfinder, developing, reloading)
  const polaroidCameraGroup = new THREE.Group();
  polaroidCameraGroup.name = 'protagonist_held_polaroid_camera';
  polaroidCameraGroup.position.set(0.02, 0.0, -0.07);
  polaroidCameraGroup.rotation.set(0.32, 0.05, 0);
  polaroidCameraGroup.visible = false;

  const camShellMat = makeSurfaceMat({ color: 0xefe8d6, emissive: 0x3b352a, emissiveIntensity: 0.32 });
  const camDarkMat = makeSurfaceMat({ color: 0x1e1d22, emissive: 0x09080c, emissiveIntensity: 0.24 });
  const camGlassMat = makeSurfaceMat({ color: 0x3f78a8, emissive: 0x17324a, emissiveIntensity: 0.55 });
  const camRedMat = makeSurfaceMat({ color: 0xc92c3e, emissive: 0x6f111d, emissiveIntensity: 0.48 });

  const camBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.145, 0.08, 0.11)), camShellMat);
  camBody.position.y = 0.028;
  const camBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.028, 0.125)), camDarkMat);
  camBase.position.set(0, -0.02, 0.008);
  const camLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.036, 8)), camDarkMat);
  camLens.rotation.x = Math.PI * 0.5;
  camLens.position.set(0, 0.028, -0.06);
  const camGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8)), camGlassMat);
  camGlass.rotation.x = Math.PI * 0.5;
  camGlass.position.set(0, 0.028, -0.078);
  const camShutter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6)), camRedMat);
  camShutter.rotation.x = Math.PI * 0.5;
  camShutter.position.set(0.048, 0.044, -0.056);
  polaroidCameraGroup.add(camBody, camBase, camLens, camGlass, camShutter);
  handSocket.add(polaroidCameraGroup);

  let visibleKind: ProtagonistHeldItemKind = 'none';

  const syncHeldItem = (state: ProtagonistHeldItemState) => {
    const kind = state.kind;
    visibleKind = kind;

    parcelBoxGroup.visible = kind === 'parcel_box';
    potionGroup.visible = kind === 'potion' && Boolean(state.potionId);
    emptyFlaskGroup.visible = kind === 'empty_flask';
    ingredientGroup.visible = kind === 'ingredient' && Boolean(state.ingredientId);
    wateringCanGroup.visible = kind === 'watering_can';
    waterBucketGroup.visible = kind === 'water_bucket';
    polaroidFilmGroup.visible = kind === 'polaroid_film';
    bestiaryGroup.visible = kind === 'bestiary';
    recipeBookGroup.visible = kind === 'recipe_book';
    polaroidCameraGroup.visible = kind === 'polaroid_camera';

    if (kind === 'potion') {
      for (const pid of ALL_POTION_IDS) {
        potionMeshes[pid].visible = pid === state.potionId;
      }
    }
    if (kind === 'ingredient') {
      for (const id of ALL_INGREDIENT_IDS) {
        ingredientMeshes[id].visible = id === state.ingredientId;
      }
    }
    if (kind === 'watering_can') {
      canWaterSurface.visible = (state.wateringCanWater ?? 4) > 0;
      const pour = state.wateringPourProgress ?? 0;
      const tilt = Math.sin(pour * Math.PI) * 0.68;
      wateringCanGroup.rotation.set(0.28 + tilt, -0.25, 0.05);
    }
    bucketWaterSurface.visible = kind === 'water_bucket' && Boolean(state.waterBucketHasWater);
    if (kind === 'water_bucket') {
      const pour = state.bucketPourProgress ?? 0;
      const tilt = Math.sin(pour * Math.PI) * 0.72;
      waterBucketGroup.rotation.set(0.28 + tilt, 0.12, 0);
    }
  };

  return {
    handSocket,
    syncHeldItem,
    getVisibleItemKind: () => visibleKind,
  };
}
