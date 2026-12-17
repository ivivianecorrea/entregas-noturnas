import * as THREE from 'three';
import type { Ps1MaterialSet } from './ps1Materials';
import type { TownId } from './types';

export type VillagerGarmentStyle = 'apron' | 'shawl' | 'cape' | 'vest';
export type VillagerHatStyle =
  | 'mushroom_cap'
  | 'folk_hat'
  | 'beret'
  | 'hood'
  | 'knit_beanie'
  | 'artisan_cap'
  | 'hair_bun'
  | 'hair_bob';

export interface VillagerAppearanceProfile {
  seedKey: string;
  townId: TownId;
  role: 'shopkeeper' | 'recipient' | 'townsfolk';
  skinHex: number;
  cheekHex: number;
  hairHex: number;
  tunicHex: number;
  trimHex: number;
  pantsHex: number;
  bootHex: number;
  garmentStyle: VillagerGarmentStyle;
  garmentHex: number;
  hatStyle: VillagerHatStyle;
  hatHex: number;
  hatBandHex: number;
  hatSpotHex: number;
  hatGillHex: number;
  hatVariantSeed: number;
  heightScale: number;
  shoulderScale: number;
  hasSporeBrooch: boolean;
  hasGlasses: boolean;
  sporeGlowHex: number;
}

export interface VillagerRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headPivot: THREE.Group;
  eyeLPivot: THREE.Group;
  eyeRPivot: THREE.Group;
  armLPivot: THREE.Group;
  armRPivot: THREE.Group;
  legLPivot: THREE.Group;
  legRPivot: THREE.Group;
  garmentSwingPivot: THREE.Group | null;
  profile: VillagerAppearanceProfile;
  currentHeadYaw: number;
  currentHeadPitch: number;
  blinkSeed: number;
}

export interface VillagerAssetPool {
  acquireMat: (
    colorHex: number,
    options?: {
      textured?: 'cloth' | 'knit' | 'leather';
      emissiveHex?: number;
      emissiveIntensity?: number;
      doubleSide?: boolean;
      outerLayer?: boolean;
    }
  ) => THREE.MeshLambertMaterial;
  geos: {
    torso: THREE.LatheGeometry;
    tunicHem: THREE.CylinderGeometry;
    belt: THREE.CylinderGeometry;
    buckle: THREE.BoxGeometry;
    pouch: THREE.BoxGeometry;
    sporeGem: THREE.OctahedronGeometry;
    apron: THREE.BoxGeometry;
    apronPocket: THREE.BoxGeometry;
    shawl: THREE.CylinderGeometry;
    scarfTail: THREE.BoxGeometry;
    cape: THREE.CylinderGeometry;
    capeCollar: THREE.CylinderGeometry;
    vestPanel: THREE.BoxGeometry;
    satchel: THREE.BoxGeometry;
    armSleeve: THREE.CylinderGeometry;
    cuff: THREE.CylinderGeometry;
    hand: THREE.DodecahedronGeometry;
    leg: THREE.CylinderGeometry;
    boot: THREE.BoxGeometry;
    bootCuff: THREE.CylinderGeometry;
    head: THREE.LatheGeometry;
    nose: THREE.BoxGeometry;
    cheek: THREE.BoxGeometry;
    smile: THREE.BoxGeometry;
    eyeSclera: THREE.BoxGeometry;
    eyeIris: THREE.BoxGeometry;
    eyeGlint: THREE.BoxGeometry;
    brow: THREE.BoxGeometry;
    hairBack: THREE.DodecahedronGeometry;
    hairSide: THREE.BoxGeometry;
    hairBangs: THREE.BoxGeometry;
    hairBun: THREE.DodecahedronGeometry;
    ribbonPin: THREE.BoxGeometry;
    folkHatBrim: THREE.CylinderGeometry;
    folkHatCrown: THREE.CylinderGeometry;
    folkHatBand: THREE.CylinderGeometry;
    beretCap: THREE.CylinderGeometry;
    beretKnot: THREE.CylinderGeometry;
    hoodDome: THREE.CylinderGeometry;
    hoodPoint: THREE.ConeGeometry;
    hoodMantle: THREE.CylinderGeometry;
    beanieCap: THREE.CylinderGeometry;
    beanieCuff: THREE.CylinderGeometry;
    beaniePom: THREE.DodecahedronGeometry;
    artisanCrown: THREE.CylinderGeometry;
    artisanVisor: THREE.BoxGeometry;
    mushroomCapDome: THREE.LatheGeometry;
    mushroomCapGills: THREE.LatheGeometry;
    mushroomCapBand: THREE.CylinderGeometry;
    mushroomCapSpot: THREE.DodecahedronGeometry;
    glassesFrame: THREE.BoxGeometry;
  };
}

export const VILLAGER_STANDING_BASE_HEIGHT = 1.56;
const LEG_HIP_Y = 0.52;
const LEG_THIGH_SHIN_LEN = 0.41;
const BOOT_H = 0.12; // Hip (0.52) - (0.41 + 0.11) => exact sole at y = 0.000
const TORSO_BASE_Y = 0.50;
const HEAD_NECK_Y = 0.58;

const SKIN_PALETTE = [0xebc7a8, 0xe0b492, 0xc99672, 0xf1d4ba, 0xa87556, 0x875840] as const;
const HAIR_PALETTE = [0x3d281c, 0x5c3a25, 0x241d24, 0x7b4e2c, 0x8c7b72, 0x4d3c33] as const;
const BOOT_PALETTE = [0x3a2518, 0x2e211b, 0x4a3121, 0x26242b] as const;
const PANTS_PALETTE = [0x2c2b33, 0x39312a, 0x2a3836, 0x3b2d2f] as const;

export const CLARABOIA_MUSHROOM_HAT_PALETTE = [
  0x7d4c32, // Castanho Terroso (Bolota)
  0x2f7d76, // Azul-Esverdeado Petróleo (Trapo)
  0x597343, // Verde Musgo Claro (Elara)
  0x68528a, // Roxo-Lavanda Fosco (Milo)
  0xc48b2d, // Mostarda Âmbar (Ivo)
  0x7a3846, // Vinho Ameixa Suave (Clara)
  0xc9a976, // Creme Aveia Dourado (Breno)
  0x3b6682, // Azul Ardósia (Fia)
  0xb5643c, // Terracota Queimada (Casa 7)
  0x7e8f48, // Oliva Líquen (Casa 8)
  0x8a5873, // Malva Uva (Casa 9)
  0x2c6352, // Verde Pinheiro (Casa 10)
  0x9e7143, // Bronze Mel (Casa 11)
  0x695d63, // Cinza Champignon (Casa 12)
] as const;

const CLARABOIA_MUSHROOM_SPOT_PALETTE = [
  0xf2e7cb,
  0xe8d4a7,
  0xd5e8ca,
  0xf5e29d,
  0xeadbf0,
  0xf0d9c8,
] as const;

const CLARABOIA_CITIZEN_COLOR_SLOT: Record<string, number> = {
  res_bolota: 0,
  res_trapo: 1,
  res_elara: 2,
  res_milo: 3,
  res_ivo: 4,
  res_moss_h4: 5,
  res_moss_h5: 6,
  res_moss_h6: 7,
  townsfolk_mushroom_skylight_7: 8,
  townsfolk_mushroom_skylight_8: 9,
  townsfolk_mushroom_skylight_9: 10,
  townsfolk_mushroom_skylight_10: 11,
  townsfolk_mushroom_skylight_11: 12,
  townsfolk_mushroom_skylight_12: 13,
};

const TOWN_PALETTES: Record<
  TownId,
  {
    tunics: readonly number[];
    garments: readonly number[];
    hats: readonly number[];
    trims: readonly number[];
    sporeGlows: readonly number[];
  }
> = {
  // Clarabóia dos Cogumelos: tons terrosos, musgo, líquen, ameixa suave e acentos de esporo
  mushroom_skylight: {
    tunics: [0x3e614e, 0x4f5a40, 0x5b4250, 0x3b585c, 0x6b533e, 0x495363],
    garments: [0x826748, 0x5d7055, 0x7a4e46, 0x9c8b6e, 0x476b63, 0x6c5969],
    hats: CLARABOIA_MUSHROOM_HAT_PALETTE,
    trims: [0xb8a37e, 0x7cc7a4, 0xd49c6a, 0x92b596],
    sporeGlows: [0x7ef7d4, 0x8fe8a8, 0xffc978],
  },
  // Ponte do Espelho d'Água: azul ardósia, névoa, turquesa apagado e madeira úmida
  mirror_bridge: {
    tunics: [0x3c4d6e, 0x3a5c63, 0x4d4c66, 0x594a3f, 0x36524e, 0x485869],
    garments: [0x7c8a99, 0x9c7b54, 0x486978, 0x68574b, 0xa89b82, 0x535c7a],
    hats: [0x344663, 0x4a596e, 0x635042, 0x38575c, 0x4d4466, 0x5c6873],
    trims: [0x9fb8d4, 0xd9b372, 0x8bc2bc, 0xc7bfb2],
    sporeGlows: [0x99b8ff, 0x7de2d1],
  },
  // Raiz Oca do Salgueiro: casca quente, âmbar, sálvia, ocre e trigo
  willow_root: {
    tunics: [0x6b4a35, 0x596142, 0x7a5638, 0x4d5949, 0x694238, 0x5e4d3a],
    garments: [0xa68963, 0x78563c, 0x66734e, 0x8c4e3e, 0x9e7d47, 0x544438],
    hats: [0x593d2b, 0x4c5e41, 0x78593a, 0x694735, 0x826c47, 0x4f4438],
    trims: [0xd9b26f, 0x9bb578, 0xc98b5b, 0xe0cba8],
    sporeGlows: [0xffb869, 0xd9b26f],
  },
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeSeededPick(seed: number) {
  let s = seed || 1337;
  const next = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length) % arr.length];
  return { next, pick };
}

function blendHex(hexA: number, hexB: number, t: number): number {
  const ar = (hexA >> 16) & 255;
  const ag = (hexA >> 8) & 255;
  const ab = hexA & 255;
  const br = (hexB >> 16) & 255;
  const bg = (hexB >> 8) & 255;
  const bb = hexB & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const b = Math.round(ab + (bb - ab) * t);
  return ((r & 255) << 16) | ((g & 255) << 8) | (b & 255);
}

function createClothPixelTexture(textures: THREE.Texture[], variant: 'cloth' | 'knit'): THREE.Texture | undefined {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const weave =
        variant === 'knit'
          ? (y % 2 === 0 ? 12 : -8) + (x % 2 === 0 ? 6 : -6)
          : ((x + y) % 2 === 0 ? 8 : -7) + (y % 4 === 0 ? -5 : 3);
      const base = 228 + weave;
      const clamped = Math.max(195, Math.min(255, base));
      ctx.fillStyle = `rgb(${clamped},${clamped},${clamped})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  textures.push(tex);
  return tex;
}

export function createVillagerAssetPool(
  mats: Ps1MaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  textures: THREE.Texture[]
): VillagerAssetPool {
  const clothTex = createClothPixelTexture(textures, 'cloth');
  const knitTex = createClothPixelTexture(textures, 'knit');
  const matCache = new Map<string, THREE.MeshLambertMaterial>();

  const acquireMat: VillagerAssetPool['acquireMat'] = (colorHex, options = {}) => {
    const texKind = options.textured ?? 'none';
    const emissiveHex = options.emissiveHex ?? 0;
    const emissiveIntensity = options.emissiveIntensity ?? 0;
    const dbl = options.doubleSide ? 1 : 0;
    const outer = options.outerLayer ? 1 : 0;
    const key = `${colorHex.toString(16)}-${texKind}-${emissiveHex.toString(16)}-${emissiveIntensity.toFixed(2)}-${dbl}-${outer}`;
    const existing = matCache.get(key);
    if (existing) return existing;

    const map =
      texKind === 'cloth'
        ? clothTex
        : texKind === 'knit'
        ? knitTex
        : undefined;
    const mat = mats.makeMat(
      {
        color: colorHex,
        map,
        emissive: emissiveHex,
        emissiveIntensity,
        side: options.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        ...(options.outerLayer
          ? {
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
            }
          : {}),
      },
      {
        snapScale: 0.18,
        affineScale: 0.45,
      }
    );
    matCache.set(key, mat);
    return mat;
  };

  // Sculpted 8-sided faceted PS1 folk torso (bottom y=0 at hip/pelvis, top y=0.60 at neck)
  const torsoPts = [
    new THREE.Vector2(0.03, 0.0),
    new THREE.Vector2(0.185, 0.02),
    new THREE.Vector2(0.215, 0.14),
    new THREE.Vector2(0.225, 0.28),
    new THREE.Vector2(0.205, 0.43),
    new THREE.Vector2(0.162, 0.54),
    new THREE.Vector2(0.10, 0.59),
    new THREE.Vector2(0.02, 0.60),
  ];
  const torso = trackGeo(new THREE.LatheGeometry(torsoPts, 8));
  torso.rotateY(Math.PI / 8);

  // Sculpted 8-sided rounded folk head (y=0 neck socket, y=0.33 crown)
  const headPts = [
    new THREE.Vector2(0.04, 0.0),
    new THREE.Vector2(0.14, 0.035),
    new THREE.Vector2(0.195, 0.108),
    new THREE.Vector2(0.204, 0.185),
    new THREE.Vector2(0.182, 0.26),
    new THREE.Vector2(0.128, 0.312),
    new THREE.Vector2(0.02, 0.33),
  ];
  const head = trackGeo(new THREE.LatheGeometry(headPts, 8));
  head.rotateY(Math.PI / 8);

  const tunicHem = trackGeo(new THREE.CylinderGeometry(0.195, 0.265, 0.25, 8));
  tunicHem.rotateY(Math.PI / 8);

  const belt = trackGeo(new THREE.CylinderGeometry(0.228, 0.234, 0.072, 8));
  belt.rotateY(Math.PI / 8);

  // Back-only open cape arc strictly spanning behind shoulders (-Z, theta centered at PI)
  const cape = trackGeo(
    new THREE.CylinderGeometry(0.225, 0.365, 0.40, 8, 1, true, Math.PI * 0.65, Math.PI * 0.70)
  );

  // Stylized low-poly 8-sided mushroom cap dome (inspired by hero's mushroom hat silhouette, compact villager scale)
  const mushroomCapDomePts = [
    new THREE.Vector2(0.315, 0.000),
    new THREE.Vector2(0.328, 0.018),
    new THREE.Vector2(0.295, 0.056),
    new THREE.Vector2(0.232, 0.118),
    new THREE.Vector2(0.155, 0.178),
    new THREE.Vector2(0.080, 0.218),
    new THREE.Vector2(0.016, 0.235),
  ];
  const mushroomCapDome = trackGeo(new THREE.LatheGeometry(mushroomCapDomePts, 8));
  mushroomCapDome.rotateY(Math.PI / 8);

  // Pale underside radial gill skirt tucked strictly inside outer rim
  const mushroomCapGillPts = [
    new THREE.Vector2(0.308, 0.002),
    new THREE.Vector2(0.225, 0.022),
    new THREE.Vector2(0.155, 0.036),
  ];
  const mushroomCapGills = trackGeo(new THREE.LatheGeometry(mushroomCapGillPts, 8));
  mushroomCapGills.rotateY(Math.PI / 8);

  return {
    acquireMat,
    geos: {
      torso,
      tunicHem,
      belt,
      buckle: trackGeo(new THREE.BoxGeometry(0.072, 0.062, 0.042)),
      pouch: trackGeo(new THREE.BoxGeometry(0.09, 0.11, 0.065)),
      sporeGem: trackGeo(new THREE.OctahedronGeometry(0.042, 0)),
      apron: trackGeo(new THREE.BoxGeometry(0.25, 0.39, 0.036)),
      apronPocket: trackGeo(new THREE.BoxGeometry(0.14, 0.11, 0.024)),
      shawl: trackGeo(new THREE.CylinderGeometry(0.195, 0.295, 0.16, 8)),
      scarfTail: trackGeo(new THREE.BoxGeometry(0.075, 0.22, 0.036)),
      cape,
      capeCollar: trackGeo(new THREE.CylinderGeometry(0.18, 0.235, 0.08, 8)),
      vestPanel: trackGeo(new THREE.BoxGeometry(0.11, 0.31, 0.048)),
      satchel: trackGeo(new THREE.BoxGeometry(0.11, 0.15, 0.08)),
      armSleeve: trackGeo(new THREE.CylinderGeometry(0.072, 0.058, 0.33, 6)),
      cuff: trackGeo(new THREE.CylinderGeometry(0.064, 0.064, 0.058, 6)),
      hand: trackGeo(new THREE.DodecahedronGeometry(0.055, 0)),
      leg: trackGeo(new THREE.CylinderGeometry(0.082, 0.064, LEG_THIGH_SHIN_LEN, 6)),
      boot: trackGeo(new THREE.BoxGeometry(0.112, BOOT_H, 0.175)),
      bootCuff: trackGeo(new THREE.CylinderGeometry(0.074, 0.07, 0.055, 6)),
      head,
      nose: trackGeo(new THREE.BoxGeometry(0.028, 0.03, 0.03)),
      cheek: trackGeo(new THREE.BoxGeometry(0.048, 0.024, 0.012)),
      smile: trackGeo(new THREE.BoxGeometry(0.042, 0.012, 0.012)),
      eyeSclera: trackGeo(new THREE.BoxGeometry(0.046, 0.052, 0.012)),
      eyeIris: trackGeo(new THREE.BoxGeometry(0.034, 0.042, 0.016)),
      eyeGlint: trackGeo(new THREE.BoxGeometry(0.012, 0.013, 0.018)),
      brow: trackGeo(new THREE.BoxGeometry(0.054, 0.015, 0.018)),
      hairBack: trackGeo(new THREE.DodecahedronGeometry(0.185, 0)),
      hairSide: trackGeo(new THREE.BoxGeometry(0.065, 0.16, 0.14)),
      hairBangs: trackGeo(new THREE.BoxGeometry(0.24, 0.065, 0.085)),
      hairBun: trackGeo(new THREE.DodecahedronGeometry(0.085, 0)),
      ribbonPin: trackGeo(new THREE.BoxGeometry(0.065, 0.045, 0.035)),
      folkHatBrim: trackGeo(new THREE.CylinderGeometry(0.29, 0.31, 0.042, 8)),
      folkHatCrown: trackGeo(new THREE.CylinderGeometry(0.15, 0.195, 0.165, 8)),
      folkHatBand: trackGeo(new THREE.CylinderGeometry(0.198, 0.198, 0.038, 8)),
      beretCap: trackGeo(new THREE.CylinderGeometry(0.23, 0.175, 0.095, 8)),
      beretKnot: trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 0.048, 5)),
      hoodDome: trackGeo(new THREE.CylinderGeometry(0.145, 0.215, 0.21, 7)),
      hoodPoint: trackGeo(new THREE.ConeGeometry(0.14, 0.22, 6)),
      hoodMantle: trackGeo(new THREE.CylinderGeometry(0.165, 0.245, 0.12, 8)),
      beanieCap: trackGeo(new THREE.CylinderGeometry(0.13, 0.196, 0.18, 8)),
      beanieCuff: trackGeo(new THREE.CylinderGeometry(0.205, 0.205, 0.075, 8)),
      beaniePom: trackGeo(new THREE.DodecahedronGeometry(0.052, 0)),
      artisanCrown: trackGeo(new THREE.CylinderGeometry(0.175, 0.195, 0.115, 8)),
      artisanVisor: trackGeo(new THREE.BoxGeometry(0.24, 0.028, 0.13)),
      mushroomCapDome,
      mushroomCapGills,
      mushroomCapBand: trackGeo(new THREE.CylinderGeometry(0.192, 0.196, 0.032, 8)),
      mushroomCapSpot: trackGeo(new THREE.DodecahedronGeometry(0.036, 0)),
      glassesFrame: trackGeo(new THREE.BoxGeometry(0.056, 0.036, 0.026)),
    },
  };
}

function clampHatTint(rawHex: number, fallbackHex: number): number {
  const r = (rawHex >> 16) & 255;
  const g = (rawHex >> 8) & 255;
  const b = rawHex & 255;
  // Softly mute overly neon hint colors so hats blend naturally with cozy-dark folklore outfits
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (maxC - minC > 90) {
    return blendHex(rawHex, fallbackHex, 0.42);
  }
  return rawHex;
}

export function createVillagerAppearanceProfile(input: {
  seedKey: string;
  townId: TownId;
  role: 'shopkeeper' | 'recipient' | 'townsfolk';
  hintHatHex?: number;
  variantIndex?: number;
}): VillagerAppearanceProfile {
  const seed = hashString(`${input.townId}:${input.role}:${input.seedKey}`);
  const { next, pick } = makeSeededPick(seed);
  const pal = TOWN_PALETTES[input.townId];
  const idx = input.variantIndex ?? Math.floor(next() * 12);

  const skinHex = SKIN_PALETTE[idx % SKIN_PALETTE.length];
  const cheekHex = blendHex(skinHex, 0xc95a50, 0.36);
  const hairHex = pick(HAIR_PALETTE);
  const tunicHex = pal.tunics[idx % pal.tunics.length];
  const trimHex = pal.trims[(idx + 1) % pal.trims.length];
  const pantsHex = pick(PANTS_PALETTE);
  const bootHex = pick(BOOT_PALETTE);

  const garmentPool: VillagerGarmentStyle[] =
    input.role === 'shopkeeper'
      ? ['apron', 'vest']
      : input.role === 'recipient'
      ? ['apron', 'shawl', 'cape', 'vest']
      : ['shawl', 'cape', 'vest', 'apron'];
  const garmentStyle = garmentPool[(idx + Math.floor(next() * 3)) % garmentPool.length];
  const garmentHex = pal.garments[(idx + 2) % pal.garments.length];

  const isClaraboya = input.townId === 'mushroom_skylight';
  const claraboyaSlot =
    CLARABOIA_CITIZEN_COLOR_SLOT[input.seedKey] ??
    (seed % CLARABOIA_MUSHROOM_HAT_PALETTE.length);

  const hatPool: VillagerHatStyle[] = isClaraboya
    ? ['mushroom_cap']
    : input.role === 'shopkeeper'
    ? ['artisan_cap', 'beret', 'folk_hat', 'hair_bun']
    : input.townId === 'mirror_bridge'
    ? ['knit_beanie', 'folk_hat', 'hood', 'artisan_cap', 'beret', 'hair_bob']
    : ['folk_hat', 'hood', 'beret', 'knit_beanie', 'hair_bun', 'hair_bob'];
  const hatStyle = hatPool[(idx + (input.role === 'townsfolk' ? 1 : 0)) % hatPool.length];
  const baseTownHat = isClaraboya
    ? CLARABOIA_MUSHROOM_HAT_PALETTE[claraboyaSlot % CLARABOIA_MUSHROOM_HAT_PALETTE.length]
    : pal.hats[idx % pal.hats.length];
  const hatHex = isClaraboya
    ? baseTownHat
    : input.hintHatHex !== undefined
    ? clampHatTint(input.hintHatHex, baseTownHat)
    : baseTownHat;
  const hatBandHex = trimHex;
  const hatSpotHex =
    CLARABOIA_MUSHROOM_SPOT_PALETTE[claraboyaSlot % CLARABOIA_MUSHROOM_SPOT_PALETTE.length];
  const hatGillHex = 0xefe3c6;
  const hatVariantSeed = seed;

  const heightScale = 0.95 + next() * 0.09;
  const shoulderScale = 0.94 + next() * 0.11;
  const hasSporeBrooch =
    input.townId === 'mushroom_skylight' || (input.role === 'shopkeeper' && next() > 0.45);
  const hasGlasses =
    input.seedKey.includes('milo') ||
    input.seedKey.includes('bram') ||
    input.seedKey.includes('caio') ||
    input.seedKey.includes('bolota') ||
    (input.role === 'shopkeeper' && idx % 2 === 0);
  const sporeGlowHex = pick(pal.sporeGlows);

  return {
    seedKey: input.seedKey,
    townId: input.townId,
    role: input.role,
    skinHex,
    cheekHex,
    hairHex,
    tunicHex,
    trimHex,
    pantsHex,
    bootHex,
    garmentStyle,
    garmentHex,
    hatStyle,
    hatHex,
    hatBandHex,
    hatSpotHex,
    hatGillHex,
    hatVariantSeed,
    heightScale,
    shoulderScale,
    hasSporeBrooch,
    hasGlasses,
    sporeGlowHex,
  };
}

export function buildVillagerModel(
  pool: VillagerAssetPool,
  profile: VillagerAppearanceProfile,
  phaseOffset: number
): VillagerRig {
  const { geos, acquireMat } = pool;

  const group = new THREE.Group();
  group.userData.noMerge = true;
  group.userData.villagerTownId = profile.townId;
  group.userData.villagerKey = profile.seedKey;

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.set(profile.shoulderScale, profile.heightScale, profile.shoulderScale);
  group.add(bodyRoot);

  const skinMat = acquireMat(profile.skinHex);
  const cheekMat = acquireMat(profile.cheekHex);
  const hairMat = acquireMat(profile.hairHex);
  const tunicMat = acquireMat(profile.tunicHex, { textured: 'cloth' });
  const garmentMat = acquireMat(profile.garmentHex, { textured: 'cloth', outerLayer: true });
  const trimMat = acquireMat(profile.trimHex, { textured: 'knit', outerLayer: true });
  const pantsMat = acquireMat(profile.pantsHex, { textured: 'cloth' });
  const bootMat = acquireMat(profile.bootHex);
  const beltMat = acquireMat(0x3a2415, { outerLayer: true });
  const buckleMat = acquireMat(0xc49a4c, { outerLayer: true });
  const hatMat = acquireMat(profile.hatHex, {
    textured: profile.hatStyle === 'knit_beanie' ? 'knit' : 'cloth',
  });
  const hatBandMat = acquireMat(profile.hatBandHex);
  const scleraMat = acquireMat(0xf4eedc);
  const irisMat = acquireMat(0x1b1419);
  const browMat = acquireMat(blendHex(profile.hairHex, 0x161012, 0.45));
  const mouthMat = acquireMat(blendHex(profile.skinHex, 0x5c3028, 0.52));

  // 1. Articulated Legs & Folklore Boots (exact y = 0.000 standing sole)
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.092, LEG_HIP_Y, 0);

    const thighShin = new THREE.Mesh(geos.leg, pantsMat);
    thighShin.position.set(0, -LEG_THIGH_SHIN_LEN * 0.5, 0);

    const boot = new THREE.Mesh(geos.boot, bootMat);
    // Top of boot overlaps lower shin slightly; bottom sits at -0.440 relative to hip => world y = 0.000
    boot.position.set(0, -LEG_HIP_Y + BOOT_H * 0.5, 0.025);

    const cuff = new THREE.Mesh(geos.bootCuff, trimMat);
    cuff.position.set(0, -LEG_HIP_Y + BOOT_H + 0.02, 0.0);

    legPivot.add(thighShin, boot, cuff);
    return legPivot;
  };
  const legLPivot = makeLeg(-1);
  const legRPivot = makeLeg(1);
  bodyRoot.add(legLPivot, legRPivot);

  // 2. Sculpted Faceted Torso & Folklore Garment Layer
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, TORSO_BASE_Y, 0);
  bodyRoot.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(geos.torso, tunicMat);
  const tunicHemMesh = new THREE.Mesh(geos.tunicHem, tunicMat);
  tunicHemMesh.position.set(0, -0.02, 0);

  const beltMesh = new THREE.Mesh(geos.belt, beltMat);
  beltMesh.position.set(0, 0.14, 0);
  const buckleMesh = new THREE.Mesh(geos.buckle, buckleMat);
  buckleMesh.position.set(0, 0.14, 0.248);

  const pouch = new THREE.Mesh(geos.pouch, beltMat);
  pouch.position.set(-0.252, 0.09, 0.06);
  pouch.rotation.z = 0.14;

  torsoGroup.add(torsoMesh, tunicHemMesh, beltMesh, buckleMesh, pouch);

  // Garment specialization & optional swinging cape/apron/shawl (cleanly offset from torso & belt to prevent z-fighting)
  let garmentSwingPivot: THREE.Group | null = null;
  if (profile.garmentStyle === 'apron') {
    garmentSwingPivot = new THREE.Group();
    garmentSwingPivot.position.set(0, 0.44, 0.248);
    const apronBib = new THREE.Mesh(geos.apron, garmentMat);
    apronBib.position.set(0, -0.20, 0.032);
    const pocket = new THREE.Mesh(geos.apronPocket, trimMat);
    pocket.position.set(0, -0.26, 0.058);
    garmentSwingPivot.add(apronBib, pocket);
    torsoGroup.add(garmentSwingPivot);
  } else if (profile.garmentStyle === 'shawl') {
    const shawl = new THREE.Mesh(geos.shawl, garmentMat);
    shawl.position.set(0, 0.495, 0);
    garmentSwingPivot = new THREE.Group();
    garmentSwingPivot.position.set(0, 0.46, 0.242);
    const tailL = new THREE.Mesh(geos.scarfTail, trimMat);
    tailL.position.set(-0.058, -0.10, 0.03);
    tailL.rotation.z = 0.12;
    const tailR = new THREE.Mesh(geos.scarfTail, garmentMat);
    tailR.position.set(0.058, -0.09, 0.044);
    tailR.rotation.z = -0.14;
    garmentSwingPivot.add(tailL, tailR);
    torsoGroup.add(shawl, garmentSwingPivot);
  } else if (profile.garmentStyle === 'cape') {
    const collar = new THREE.Mesh(geos.capeCollar, trimMat);
    collar.position.set(0, 0.515, 0);
    garmentSwingPivot = new THREE.Group();
    garmentSwingPivot.position.set(0, 0.52, -0.06);
    const capeMat = acquireMat(profile.garmentHex, {
      textured: 'cloth',
      doubleSide: true,
      outerLayer: true,
    });
    const capeBody = new THREE.Mesh(geos.cape, capeMat);
    capeBody.position.set(0, -0.20, 0);
    garmentSwingPivot.add(capeBody);
    torsoGroup.add(collar, garmentSwingPivot);
  } else {
    // 'vest' + shoulder satchel
    const vestL = new THREE.Mesh(geos.vestPanel, garmentMat);
    vestL.position.set(-0.112, 0.31, 0.218);
    vestL.rotation.y = -0.36;
    const vestR = new THREE.Mesh(geos.vestPanel, garmentMat);
    vestR.position.set(0.112, 0.31, 0.218);
    vestR.rotation.y = 0.36;
    const collar = new THREE.Mesh(geos.capeCollar, trimMat);
    collar.position.set(0, 0.525, 0);
    garmentSwingPivot = new THREE.Group();
    garmentSwingPivot.position.set(0.258, 0.16, -0.02);
    const satchel = new THREE.Mesh(geos.satchel, beltMat);
    satchel.position.set(0, -0.06, 0);
    garmentSwingPivot.add(satchel);
    torsoGroup.add(vestL, vestR, collar, garmentSwingPivot);
  }

  // Clarabóia dos Cogumelos / artisan subtle spore glow brooch on collar/belt
  if (profile.hasSporeBrooch) {
    const gemMat = acquireMat(profile.sporeGlowHex, {
      emissiveHex: profile.sporeGlowHex,
      emissiveIntensity: 0.95,
      outerLayer: true,
    });
    const gem = new THREE.Mesh(geos.sporeGem, gemMat);
    gem.position.set(0.105, 0.47, 0.232);
    const beltGem = new THREE.Mesh(geos.sporeGem, gemMat);
    beltGem.scale.setScalar(0.8);
    beltGem.position.set(-0.262, 0.16, 0.095);
    torsoGroup.add(gem, beltGem);
  }

  // 3. Articulated Arms & Hands
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.212, 0.50, 0);

    const sleeve = new THREE.Mesh(geos.armSleeve, tunicMat);
    sleeve.position.set(0, -0.165, 0);

    const cuff = new THREE.Mesh(geos.cuff, trimMat);
    cuff.position.set(0, -0.315, 0);

    const hand = new THREE.Mesh(geos.hand, skinMat);
    hand.position.set(0, -0.365, 0.012);

    armPivot.add(sleeve, cuff, hand);
    armPivot.rotation.z = side * 0.14;
    return armPivot;
  };
  const armLPivot = makeArm(-1);
  const armRPivot = makeArm(1);
  torsoGroup.add(armLPivot, armRPivot);

  // 4. Head, Expressive Retro Face (+Z forward) & Folklore Headgear
  const headPivot = new THREE.Group();
  headPivot.position.set(0, HEAD_NECK_Y, 0);
  torsoGroup.add(headPivot);

  const headMesh = new THREE.Mesh(geos.head, skinMat);
  headPivot.add(headMesh);

  // Expressive retro eyes on +Z front face with independent blink pivots (proud of 0.1885m front facet)
  const makeEye = (side: -1 | 1) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.068, 0.162, 0.196);
    eyePivot.rotation.y = side * 0.14;

    const sclera = new THREE.Mesh(geos.eyeSclera, scleraMat);
    const iris = new THREE.Mesh(geos.eyeIris, irisMat);
    iris.position.set(-side * 0.004, -0.002, 0.004);
    const glint = new THREE.Mesh(geos.eyeGlint, scleraMat);
    glint.position.set(-side * 0.01, 0.011, 0.009);

    eyePivot.add(sclera, iris, glint);

    // Subtle brow sitting just above the eye
    const brow = new THREE.Mesh(geos.brow, browMat);
    brow.position.set(side * 0.068, 0.203, 0.196);
    brow.rotation.y = side * 0.14;
    brow.rotation.z = -side * 0.08;
    headPivot.add(brow, eyePivot);
    return eyePivot;
  };
  const eyeLPivot = makeEye(-1);
  const eyeRPivot = makeEye(1);

  // Nose, rosy cheeks, subtle warm smile
  const nose = new THREE.Mesh(geos.nose, cheekMat);
  nose.position.set(0, 0.132, 0.205);
  const cheekL = new THREE.Mesh(geos.cheek, cheekMat);
  cheekL.position.set(-0.105, 0.112, 0.175);
  cheekL.rotation.y = -0.36;
  const cheekR = new THREE.Mesh(geos.cheek, cheekMat);
  cheekR.position.set(0.105, 0.112, 0.175);
  cheekR.rotation.y = 0.36;
  const smile = new THREE.Mesh(geos.smile, mouthMat);
  smile.position.set(0, 0.090, 0.194);
  headPivot.add(nose, cheekL, cheekR, smile);

  if (profile.hasGlasses) {
    const lensMat = acquireMat(0xd4eef7, { emissiveHex: 0x263847, emissiveIntensity: 0.35 });
    const glassL = new THREE.Mesh(geos.glassesFrame, buckleMat);
    glassL.position.set(-0.068, 0.162, 0.212);
    glassL.rotation.y = -0.14;
    const glassR = new THREE.Mesh(geos.glassesFrame, buckleMat);
    glassR.position.set(0.068, 0.162, 0.212);
    glassR.rotation.y = 0.14;
    const bridge = new THREE.Mesh(geos.brow, buckleMat);
    bridge.scale.set(0.85, 0.8, 0.8);
    bridge.position.set(0, 0.168, 0.216);
    const glintPane = new THREE.Mesh(geos.cheek, lensMat);
    glintPane.scale.set(0.75, 0.9, 0.5);
    glintPane.position.set(-0.068, 0.162, 0.220);
    const glintPaneR = glintPane.clone();
    glintPaneR.position.set(0.068, 0.162, 0.220);
    headPivot.add(glassL, glassR, bridge, glintPane, glintPaneR);
  }

  // Hair base around back/sides + bangs
  const hairBack = new THREE.Mesh(geos.hairBack, hairMat);
  hairBack.position.set(0, 0.195, -0.042);
  hairBack.scale.set(1.04, 1.0, 1.04);
  const hairSideL = new THREE.Mesh(geos.hairSide, hairMat);
  hairSideL.position.set(-0.152, 0.155, 0.01);
  const hairSideR = new THREE.Mesh(geos.hairSide, hairMat);
  hairSideR.position.set(0.152, 0.155, 0.01);
  const hairBangs = new THREE.Mesh(geos.hairBangs, hairMat);
  hairBangs.position.set(0, 0.255, 0.135);
  headPivot.add(hairBack, hairSideL, hairSideR, hairBangs);

  // Distinct Headgear (Clarabóia residents wear stylized low-poly mushroom hats; hero keeps iconic crimson wizard-mushroom hat)
  if (profile.hatStyle === 'mushroom_cap') {
    const mushHatPivot = new THREE.Group();
    mushHatPivot.position.set(0, 0.252, -0.012);
    const tiltSide = ((profile.hatVariantSeed % 5) - 2) * 0.028;
    const scaleBias = 0.96 + ((profile.hatVariantSeed >>> 3) % 4) * 0.03;
    mushHatPivot.rotation.z = tiltSide;
    mushHatPivot.rotation.x = -0.06;
    mushHatPivot.scale.set(scaleBias, 0.96 + ((profile.hatVariantSeed >>> 6) % 3) * 0.06, scaleBias);

    const dome = new THREE.Mesh(geos.mushroomCapDome, hatMat);
    const gillMat = acquireMat(profile.hatGillHex, { doubleSide: true });
    const gills = new THREE.Mesh(geos.mushroomCapGills, gillMat);
    const band = new THREE.Mesh(geos.mushroomCapBand, hatBandMat);
    band.position.y = -0.004;
    mushHatPivot.add(dome, gills, band);

    // 4 seeded 3D relief spots perched cleanly above the dome surface (outerLayer avoids z-fighting)
    const spotMat = acquireMat(profile.hatSpotHex, { outerLayer: true });
    const spotPhase = (profile.hatVariantSeed % 360) * (Math.PI / 180);
    const spotSpecs: ReadonlyArray<readonly [number, number, number, number]> = [
      [0.23, 0.098, 1.05, spotPhase],
      [0.185, 0.148, 0.85, spotPhase + 1.65],
      [0.215, 0.112, 0.92, spotPhase + 3.25],
      [0.135, 0.186, 0.72, spotPhase + 4.75],
    ];
    for (const [r, yOff, sc, ang] of spotSpecs) {
      const spot = new THREE.Mesh(geos.mushroomCapSpot, spotMat);
      spot.position.set(Math.cos(ang) * r, yOff, Math.sin(ang) * r);
      spot.scale.set(sc * 0.95, sc * 0.55, sc * 0.95);
      spot.rotation.y = -ang;
      spot.rotation.z = -0.45;
      mushHatPivot.add(spot);
    }

    headPivot.add(mushHatPivot);
  } else if (profile.hatStyle === 'folk_hat') {
    const brim = new THREE.Mesh(geos.folkHatBrim, hatMat);
    brim.position.set(0, 0.273, 0);
    brim.rotation.x = -0.06;
    const crown = new THREE.Mesh(geos.folkHatCrown, hatMat);
    crown.position.set(0, 0.355, -0.01);
    crown.rotation.x = -0.06;
    const band = new THREE.Mesh(geos.folkHatBand, hatBandMat);
    band.position.set(0, 0.293, -0.005);
    band.rotation.x = -0.06;
    headPivot.add(brim, crown, band);
  } else if (profile.hatStyle === 'beret') {
    const beret = new THREE.Mesh(geos.beretCap, hatMat);
    beret.position.set(-0.02, 0.30, -0.01);
    beret.rotation.z = 0.16;
    beret.rotation.x = -0.08;
    const knot = new THREE.Mesh(geos.beretKnot, hatBandMat);
    knot.position.set(-0.035, 0.355, -0.015);
    headPivot.add(beret, knot);
  } else if (profile.hatStyle === 'hood') {
    const dome = new THREE.Mesh(geos.hoodDome, hatMat);
    dome.position.set(0, 0.24, -0.025);
    const point = new THREE.Mesh(geos.hoodPoint, hatMat);
    point.position.set(0, 0.31, -0.135);
    point.rotation.x = -0.82;
    const mantle = new THREE.Mesh(geos.hoodMantle, hatBandMat);
    mantle.position.set(0, 0.04, -0.01);
    headPivot.add(dome, point, mantle);
  } else if (profile.hatStyle === 'knit_beanie') {
    const cap = new THREE.Mesh(geos.beanieCap, hatMat);
    cap.position.set(0, 0.298, -0.01);
    const cuff = new THREE.Mesh(geos.beanieCuff, hatBandMat);
    cuff.position.set(0, 0.245, 0);
    const pom = new THREE.Mesh(geos.beaniePom, trimMat);
    pom.position.set(0, 0.395, -0.02);
    headPivot.add(cap, cuff, pom);
  } else if (profile.hatStyle === 'artisan_cap') {
    const crown = new THREE.Mesh(geos.artisanCrown, hatMat);
    crown.position.set(0, 0.298, -0.01);
    const visor = new THREE.Mesh(geos.artisanVisor, hatBandMat);
    visor.position.set(0, 0.245, 0.18);
    visor.rotation.x = 0.15;
    headPivot.add(crown, visor);
  } else if (profile.hatStyle === 'hair_bun') {
    const bun = new THREE.Mesh(geos.hairBun, hairMat);
    bun.position.set(0, 0.278, -0.182);
    const pin = new THREE.Mesh(geos.ribbonPin, hatBandMat);
    pin.position.set(0, 0.288, -0.112);
    headPivot.add(bun, pin);
  } else {
    // 'hair_bob'
    const pin = new THREE.Mesh(geos.ribbonPin, hatBandMat);
    pin.position.set(0.142, 0.248, 0.108);
    pin.rotation.y = 0.4;
    headPivot.add(pin);
  }

  return {
    group,
    bodyRoot,
    torsoGroup,
    headPivot,
    eyeLPivot,
    eyeRPivot,
    armLPivot,
    armRPivot,
    legLPivot,
    legRPivot,
    garmentSwingPivot,
    profile,
    currentHeadYaw: 0,
    currentHeadPitch: 0,
    blinkSeed: Math.abs(Math.sin(phaseOffset * 7.13 + 1.41)),
  };
}

export interface VillagerAnimationInput {
  dt: number;
  elapsed: number;
  phase: number;
  moving: boolean;
  speed?: number;
  npcX: number;
  npcZ: number;
  npcYaw: number;
  playerX?: number;
  playerZ?: number;
}

function wrapAngleRad(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export function updateVillagerRigPose(rig: VillagerRig, input: VillagerAnimationInput): void {
  const safeDt = Math.max(0.001, Math.min(0.1, input.dt));
  const t = input.elapsed + input.phase;
  const breath = Math.sin(t * 2.15);
  const breathCos = Math.cos(t * 1.45);

  // 1. Subtle breathing & natural walking stride (feet remain grounded at y = 0 when idle)
  if (input.moving) {
    const walkFreq = 7.4 * Math.max(0.75, Math.min(1.25, (input.speed ?? 1.5) / 1.55));
    const walkSin = Math.sin(input.elapsed * walkFreq + input.phase);
    const walkAbs = Math.abs(walkSin);

    rig.bodyRoot.position.y = walkAbs * 0.032;
    rig.torsoGroup.scale.set(1, 1 + breath * 0.014, 1);
    rig.torsoGroup.rotation.x = 0.05;
    rig.torsoGroup.rotation.y = -walkSin * 0.055;
    rig.torsoGroup.rotation.z = walkSin * 0.032;

    rig.legLPivot.rotation.x = walkSin * 0.52;
    rig.legRPivot.rotation.x = -walkSin * 0.52;
    rig.armLPivot.rotation.x = -walkSin * 0.42;
    rig.armRPivot.rotation.x = walkSin * 0.42;

    if (rig.garmentSwingPivot) {
      if (rig.profile.garmentStyle === 'cape') {
        rig.garmentSwingPivot.rotation.x = 0.18 + walkAbs * 0.12;
        rig.garmentSwingPivot.rotation.z = 0;
      } else if (rig.profile.garmentStyle === 'vest') {
        rig.garmentSwingPivot.rotation.x = walkSin * 0.05;
        rig.garmentSwingPivot.rotation.z = -0.06 - walkAbs * 0.08;
      } else {
        rig.garmentSwingPivot.rotation.x = -0.08 - walkAbs * 0.06;
        rig.garmentSwingPivot.rotation.z = 0;
      }
    }
  } else {
    rig.bodyRoot.position.y = 0;
    rig.torsoGroup.scale.set(1, 1 + breath * 0.018, 1);
    rig.torsoGroup.rotation.x = breath * 0.018;
    rig.torsoGroup.rotation.y = breathCos * 0.025;
    rig.torsoGroup.rotation.z = 0;

    rig.legLPivot.rotation.x = 0;
    rig.legRPivot.rotation.x = 0;

    const shopGest =
      rig.profile.role === 'shopkeeper'
        ? Math.sin(t * 1.1) * 0.06 - 0.12
        : breath * 0.035;
    rig.armLPivot.rotation.x = shopGest;
    rig.armRPivot.rotation.x = -breath * 0.035 + (rig.profile.role === 'shopkeeper' ? -0.08 : 0);

    if (rig.garmentSwingPivot) {
      if (rig.profile.garmentStyle === 'cape') {
        rig.garmentSwingPivot.rotation.x = 0.10 + Math.max(0, breath) * 0.035;
        rig.garmentSwingPivot.rotation.z = 0;
      } else if (rig.profile.garmentStyle === 'vest') {
        rig.garmentSwingPivot.rotation.x = breath * 0.02;
        rig.garmentSwingPivot.rotation.z = -0.04;
      } else {
        rig.garmentSwingPivot.rotation.x = -0.05 - Math.abs(breath) * 0.025;
        rig.garmentSwingPivot.rotation.z = 0;
      }
    }
  }

  // 2. Natural staggered eye blinking
  const blinkCycle = 3.6 + rig.blinkSeed * 2.1;
  const blinkMod = (input.elapsed + rig.blinkSeed * 11.3) % blinkCycle;
  const blinkClose =
    blinkMod < 0.14
      ? Math.sin((blinkMod / 0.14) * Math.PI)
      : 0;
  const eyeScaleY = Math.max(0.12, 1 - blinkClose * 0.88);
  rig.eyeLPivot.scale.y = eyeScaleY;
  rig.eyeRPivot.scale.y = eyeScaleY;

  // 3. Gentle gaze look-around & look-at toward nearby player when idle
  let targetHeadYaw = Math.sin(t * 0.65) * 0.16;
  let targetHeadPitch = Math.sin(t * 0.9) * 0.04;

  if (!input.moving && input.playerX !== undefined && input.playerZ !== undefined) {
    const dx = input.playerX - input.npcX;
    const dz = input.playerZ - input.npcZ;
    const distSq = dx * dx + dz * dz;
    if (distSq > 0.25 && distSq < 8.5 * 8.5) {
      const worldAngleToPlayer = Math.atan2(dx, dz);
      const relYaw = wrapAngleRad(worldAngleToPlayer - input.npcYaw);
      if (Math.abs(relYaw) < 1.35) {
        targetHeadYaw = Math.max(-0.56, Math.min(0.56, relYaw));
        targetHeadPitch = -0.05;
      }
    }
  } else if (input.moving) {
    targetHeadYaw = Math.sin(t * 0.8) * 0.08;
    targetHeadPitch = 0.02;
  }

  const dampAlpha = 1 - Math.exp(-6.5 * safeDt);
  rig.currentHeadYaw += (targetHeadYaw - rig.currentHeadYaw) * dampAlpha;
  rig.currentHeadPitch += (targetHeadPitch - rig.currentHeadPitch) * dampAlpha;
  rig.headPivot.rotation.y = rig.currentHeadYaw;
  rig.headPivot.rotation.x = rig.currentHeadPitch;
}
