import * as THREE from 'three';
import {
  DEFAULT_HAT_COLOR_ID,
  getHatColorPreset,
  type HatColorId,
  type HatColorPreset,
} from './playerAppearance';

export const WIZARD_HAT_CAP_RADIUS = 0.66;
export const WIZARD_HAT_BASE_Y = 0.205;
export const WIZARD_HAT_PEAK_Y = 0.555;
export const WIZARD_HAT_PENDANT_COUNT = 13; // 10 wavy-brim pendants + 3 purple-gem brooch strands

export type ProtagonistPendantKind =
  | 'mushroom'
  | 'tassel'
  | 'mushroom_tassel'
  | 'brooch_ribbon'
  | 'brooch_mushroom';

export interface ProtagonistPendantSlot {
  pivot: THREE.Group;
  kind: ProtagonistPendantKind;
  angle: number;
  phaseOffset: number;
  cordLen: number;
  swayScale: number;
}

export type ProtagonistAccentVariant = 'default' | 'coop_peer';

export interface WizardHatBuildContext {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  makeSurfaceMat: (
    params: THREE.MeshLambertMaterialParameters,
    affineScale?: number
  ) => THREE.MeshLambertMaterial;
  createPixelTexture: (
    width: number,
    height: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    wrapS?: THREE.Wrapping,
    wrapT?: THREE.Wrapping
  ) => THREE.CanvasTexture | null;
  hash2d: (x: number, y: number, seed: number) => number;
  pendantCordMat: THREE.MeshLambertMaterial;
  accentVariant?: ProtagonistAccentVariant;
}

export interface HatGemGlowParams {
  nightFactor: number;
  fogFactor: number;
  inDenseMist: boolean;
  elapsed: number;
}

export interface HatGemGlowProfile {
  boost: number;
  emissiveIntensity: number;
  gemColorHex: number;
  emissiveHex: number;
  glintColorHex: number;
  haloOpacity: number;
  haloScale: number;
}

export function computeHatGemGlowProfile(
  params: HatGemGlowParams,
  accentVariant: ProtagonistAccentVariant = 'default'
): HatGemGlowProfile {
  const night = Math.max(0, Math.min(1, params.nightFactor));
  const fog = Math.max(0, Math.min(1, params.fogFactor));
  const mistBoost = params.inDenseMist ? 1 : 0;
  const ambientTrigger = Math.max(night, fog * 0.95, mistBoost);
  const pulse = 0.5 + 0.5 * Math.sin(params.elapsed * (1.8 + ambientTrigger * 1.4));

  // Constant gentle sheen during clear day -> crisp bright radiance in dense fog or at night
  const emissiveIntensity = 0.72 + ambientTrigger * 1.75 + pulse * (0.1 + ambientTrigger * 0.28);
  const haloOpacity = 0.22 + ambientTrigger * 0.52 + pulse * (0.04 + ambientTrigger * 0.08);
  const haloScale = 0.145 + ambientTrigger * 0.135 + pulse * (0.012 + ambientTrigger * 0.022);
  const isPeer = accentVariant === 'coop_peer';

  return {
    boost: ambientTrigger,
    emissiveIntensity: Number(emissiveIntensity.toFixed(3)),
    gemColorHex: isPeer
      ? ambientTrigger > 0.35
        ? 0x5cf2df
        : 0x2fbca8
      : ambientTrigger > 0.35
      ? 0xd058df
      : 0xb23aa3,
    emissiveHex: isPeer
      ? ambientTrigger > 0.35
        ? 0x1aa89a
        : 0x106e64
      : ambientTrigger > 0.35
      ? 0x9b22cc
      : 0x6b145c,
    glintColorHex: isPeer
      ? ambientTrigger > 0.35
        ? 0xffffff
        : 0xd8fff9
      : ambientTrigger > 0.35
      ? 0xffffff
      : 0xffe4fb,
    haloOpacity: Number(haloOpacity.toFixed(3)),
    haloScale: Number(haloScale.toFixed(4)),
  };
}

export interface WizardHatBuildResult {
  capGroup: THREE.Group;
  pendants: ProtagonistPendantSlot[];
  broochGroup: THREE.Group;
  ropeGroup: THREE.Group;
  gemMesh: THREE.Mesh;
  gemHaloSprite: THREE.Sprite;
  capMat: THREE.MeshLambertMaterial;
  updateGemGlow: (params: HatGemGlowParams) => void;
  applyHatColor: (hatColor: HatColorId) => void;
}

// Parametric profile rings [u, radius, y, centerX, centerZ]:
// u = 0: tucked outer brim lip meeting underside gills
// u = 0.455: braided rope & purple gem brooch around the crown base
// u = 0.90..1.00: pointed wizard crown sweeping smoothly right (+X) and slightly back (+Z) with curled tip
const HAT_PROFILE_RINGS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0.00, 0.592, -0.015, 0.000, 0.000],
  [0.03, 0.622, 0.002, 0.000, 0.000],
  [0.10, 0.582, 0.022, 0.000, 0.000],
  [0.22, 0.482, 0.048, 0.000, 0.000],
  [0.34, 0.362, 0.078, 0.000, 0.000],
  [0.42, 0.288, 0.118, 0.004, 0.002],
  [0.46, 0.270, 0.150, 0.008, 0.004],
  [0.56, 0.224, 0.236, 0.026, 0.010],
  [0.68, 0.162, 0.348, 0.066, 0.025],
  [0.80, 0.098, 0.460, 0.132, 0.050],
  [0.89, 0.049, 0.538, 0.214, 0.078],
  [0.95, 0.022, WIZARD_HAT_PEAK_Y, 0.280, 0.096],
  [1.00, 0.006, 0.520, 0.334, 0.110],
];

const BROOCH_U = 0.455;
const BROOCH_ANGLE_DEG = -46; // Front-right (+X, -Z) in local & mirror front view

function sampleRing(u: number): { r: number; y: number; cx: number; cz: number } {
  const uc = Math.max(0, Math.min(1, u));
  for (let i = 0; i < HAT_PROFILE_RINGS.length - 1; i++) {
    const a = HAT_PROFILE_RINGS[i];
    const b = HAT_PROFILE_RINGS[i + 1];
    if (uc <= b[0]) {
      const t = (uc - a[0]) / (b[0] - a[0]);
      return {
        r: a[1] + (b[1] - a[1]) * t,
        y: a[2] + (b[2] - a[2]) * t,
        cx: a[3] + (b[3] - a[3]) * t,
        cz: a[4] + (b[4] - a[4]) * t,
      };
    }
  }
  const last = HAT_PROFILE_RINGS[HAT_PROFILE_RINGS.length - 1];
  return { r: last[1], y: last[2], cx: last[3], cz: last[4] };
}

function brimWaveY(theta: number): number {
  // High arch on front-left (-140deg) & front-center (-90deg) to reveal pale cream gills and clear both eyes;
  // graceful dip on front-right (-40deg) under the brooch; softly undulating and lifted at back (+90deg).
  return (
    0.044 * Math.cos(theta + 2.38) +
    0.020 * Math.cos(2 * theta - 2.65) +
    0.015 * Math.sin(3 * theta + 0.85) +
    0.024
  );
}

function brimRadiusScale(theta: number): number {
  return 1.0 + 0.032 * Math.cos(2 * theta) + 0.015 * Math.cos(3 * theta - 0.55);
}

export function evalWizardHatCenterline(
  u: number,
  out: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  const p = sampleRing(u);
  return out.set(p.cx, p.y, p.cz);
}

export function evalWizardHatSurface(
  u: number,
  theta: number,
  out: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  const p = sampleRing(u);
  const rawW = Math.max(0, 1 - u / 0.44);
  const brimW = rawW * rawW * (3 - 2 * rawW);
  const crownT = Math.min(1, u / 0.5);
  const rScale = 1 + (brimRadiusScale(theta) - 1) * brimW;
  const rx = p.r * rScale * (1.00 - 0.01 * crownT);
  const rz = p.r * rScale * (0.94 + 0.04 * crownT);
  const wave = brimWaveY(theta) * brimW;
  return out.set(p.cx + Math.cos(theta) * rx, p.y + wave, p.cz + Math.sin(theta) * rz);
}

export function evalWizardHatNormal(
  u: number,
  theta: number,
  out: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  const epsU = 0.008;
  const epsT = 0.02;
  const u0 = Math.max(0, u - epsU);
  const u1 = Math.min(1, u + epsU);
  const pU0 = evalWizardHatSurface(u0, theta);
  const pU1 = evalWizardHatSurface(u1, theta);
  const pT0 = evalWizardHatSurface(u, theta - epsT);
  const pT1 = evalWizardHatSurface(u, theta + epsT);
  const du = pU1.sub(pU0);
  const dt = pT1.sub(pT0);
  // dP/du x dP/dtheta points outward and upward for x = r*cos(theta), z = r*sin(theta)
  out.crossVectors(du, dt);
  if (out.lengthSq() < 1e-10) return out.set(0, 1, 0);
  return out.normalize();
}

function orientAlongNormal(
  obj: THREE.Object3D,
  normal: THREE.Vector3,
  twistRad = 0,
  axis: 'y' | 'z' = 'y'
) {
  const base = axis === 'y' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  obj.quaternion.setFromUnitVectors(base, normal.clone().normalize());
  if (twistRad !== 0) {
    const twistQ = new THREE.Quaternion().setFromAxisAngle(base, twistRad);
    obj.quaternion.multiply(twistQ);
  }
}

/**
 * Builds the asymmetric, wavy-brimmed pointed wizard-mushroom hat inspired by the reference turnaround:
 * - Crimson Amanita textured upper surface with subtle brim-fold shading & 3D relief cream spots / mini-mushrooms
 * - Pale cream/beige radial pleated underside gills with subtle 3D fluting & inner shadow
 * - Dark twisted braided rope band around the crown base with a circular front-right purple-gem brooch
 * - 10 wavy-brim pendants + 3 draped brooch strands (mini spotted mushrooms, bone beads, cream tassels)
 */
export function buildWizardMushroomHat(ctx: WizardHatBuildContext): WizardHatBuildResult {
  const { trackGeo, trackMat, makeSurfaceMat, createPixelTexture, hash2d, pendantCordMat } = ctx;
  const accentVariant: ProtagonistAccentVariant = ctx.accentVariant ?? 'default';
  const isPeer = accentVariant === 'coop_peer';

  // 1. Procedural PS1 Pixel Textures
  const paintCapTexture = (
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    preset: HatColorPreset
  ) => {
    for (let y = 0; y < h; y++) {
      // Canvas y = 0 -> UV v = 1 (pointed tip); y = h - 1 -> UV v = 0 (outer dark rim)
      const vNorm = 1 - y / (h - 1);
      for (let x = 0; x < w; x++) {
        const theta = (x / w) * Math.PI * 2;
        const grain = hash2d(x, y, 42);
        const foldShade = Math.sin(theta * 3 + 0.6) * 0.5 + Math.cos(theta * 2 - 1.2) * 0.3;
        const ropeBandShadow = Math.abs(vNorm - BROOCH_U) < 0.055;
        let col = preset.baseHex;
        if (vNorm < 0.06) {
          col = preset.rimHex;
        } else if (ropeBandShadow && grain < 0.72) {
          col = preset.bandShadowHex;
        } else if (vNorm > 0.76) {
          col = grain > 0.58 ? preset.tipHighHex : grain > 0.25 ? preset.midLightHex : preset.baseHex;
        } else if (vNorm > 0.45) {
          col =
            foldShade > 0.25 && grain > 0.45
              ? preset.midLightHex
              : foldShade < -0.25 || grain < 0.22
              ? preset.darkFoldHex
              : preset.baseHex;
        } else {
          // Brim painterly tone with darker velvet fold pockets & subtle speckling
          if (foldShade < -0.3 || grain < 0.2) {
            col = preset.darkFoldHex;
          } else if (foldShade > 0.32 && grain > 0.48) {
            col = preset.midLightHex;
          } else if (grain > 0.82) {
            col = preset.tipBrightHex;
          }
        }
        c.fillStyle = col;
        c.fillRect(x, y, 1, 1);
      }
    }

    // Irregular organic pale-cream Amanita warts/spots painted on crown & brim (always kept cream)
    const spots: Array<[number, number, number, number]> = [
      [10, 38, 4.6, 2.8],
      [25, 34, 4.0, 2.4],
      [39, 40, 4.8, 2.7],
      [54, 33, 3.8, 2.4],
      [68, 39, 4.5, 2.9],
      [83, 35, 4.2, 2.5],
      [18, 27, 3.6, 2.3],
      [34, 25, 3.2, 2.2],
      [50, 26, 3.8, 2.4],
      [64, 28, 3.1, 2.0],
      [78, 25, 3.7, 2.3],
      [91, 29, 3.0, 2.0],
      [12, 18, 3.4, 2.3],
      [30, 16, 3.1, 2.1],
      [48, 17, 3.5, 2.2],
      [67, 15, 3.0, 2.0],
      [84, 18, 3.2, 2.1],
      [22, 10, 2.5, 1.8],
      [58, 9, 2.4, 1.7],
      [76, 11, 2.2, 1.6],
      [40, 12, 2.3, 1.7],
    ];
    for (let si = 0; si < spots.length; si++) {
      const [sx, sy, rx, ry] = spots[si];
      const minX = Math.floor(sx - rx - 1);
      const maxX = Math.ceil(sx + rx + 1);
      const minY = Math.max(1, Math.floor(sy - ry - 1));
      const maxY = Math.min(h - 3, Math.ceil(sy + ry + 1));
      for (let py = minY; py <= maxY; py++) {
        for (let px = minX; px <= maxX; px++) {
          const wx = ((px % w) + w) % w;
          const jitter = (hash2d(px, py, 100 + si) - 0.5) * 0.24;
          const dx = (px - sx) / rx;
          const dy = (py - sy) / ry;
          const d2 = dx * dx + dy * dy + jitter;
          if (d2 <= 1.0) {
            c.fillStyle =
              py > sy + ry * 0.45 && d2 > 0.52
                ? '#b09684'
                : d2 > 0.62
                ? '#dfd0bc'
                : '#f7ede0';
            c.fillRect(wx, py, 1, 1);
          }
        }
      }
    }
  };

  const defaultHatPreset = getHatColorPreset(DEFAULT_HAT_COLOR_ID);
  const capTex = createPixelTexture(96, 48, (c, w, h) => {
    paintCapTexture(c, w, h, defaultHatPreset);
  });

  // Pale cream/beige pleated underside radial gills (v = 0 inner dark socket -> v = 1 outer rim)
  const gillTex = createPixelTexture(96, 24, (c, w, h) => {
    for (let y = 0; y < h; y++) {
      const vNorm = 1 - y / (h - 1); // 0 inner socket, 1 outer rim
      for (let x = 0; x < w; x++) {
        const mod = x % 3;
        const groove = mod === 0;
        const mid = mod === 1;
        if (vNorm > 0.90) {
          c.fillStyle = groove ? '#4f0912' : '#73232c';
        } else if (vNorm < 0.24) {
          c.fillStyle = groove ? '#4f3d33' : mid ? '#6b5548' : '#7d6658';
        } else if (vNorm < 0.48) {
          c.fillStyle = groove ? '#7d6858' : mid ? '#b39e89' : '#c9b7a2';
        } else {
          c.fillStyle = groove ? '#947e6d' : mid ? '#dfd0ba' : '#efe4d2';
        }
        c.fillRect(x, y, 1, 1);
      }
    }
  });

  // Dark twisted braided rope texture
  const ropeTex = createPixelTexture(
    16,
    16,
    (c, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const band = (x + y * 2) % 6;
          c.fillStyle =
            band === 0
              ? '#241410'
              : band === 1
              ? '#3b241d'
              : band === 3 || band === 4
              ? '#6e493d'
              : '#59382e';
          c.fillRect(x, y, 1, 1);
        }
      }
    },
    THREE.RepeatWrapping,
    THREE.RepeatWrapping
  );
  if (ropeTex) {
    ropeTex.repeat.set(20, 2);
  }

  // Pale cream fluted tassel/ribbon texture
  const tasselTex = createPixelTexture(
    16,
    16,
    (c, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const strand = x % 3 === 0;
          const bottomShadow = y >= 13;
          const topWrap = y <= 1;
          c.fillStyle = topWrap
            ? '#8c7a6b'
            : bottomShadow
            ? '#b09e8b'
            : strand
            ? '#c9baa6'
            : '#f0e6d6';
          c.fillRect(x, y, 1, 1);
        }
      }
    },
    THREE.RepeatWrapping,
    THREE.ClampToEdgeWrapping
  );

  // Tiny spotted cap texture for hanging mini-mushrooms
  const paintMiniCapTexture = (
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    preset: HatColorPreset
  ) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        c.fillStyle = y >= 6 ? preset.bandShadowHex : y <= 2 ? preset.tipBrightHex : preset.baseHex;
        c.fillRect(x, y, 1, 1);
      }
    }
    const dots: Array<[number, number]> = [
      [2, 2],
      [6, 4],
      [10, 2],
      [14, 4],
      [8, 1],
      [12, 5],
      [4, 5],
    ];
    c.fillStyle = '#f7ede0';
    for (const [dx, dy] of dots) {
      c.fillRect(dx, dy, 2, 1);
    }
  };
  const miniCapTex = createPixelTexture(16, 8, (c, w, h) => {
    paintMiniCapTexture(c, w, h, defaultHatPreset);
  });

  // 2. Materials
  const capMat = makeSurfaceMat({
    color: isPeer ? 0xd4ecee : 0xffffff,
    map: capTex,
    emissive: isPeer ? 0x103640 : 0x3b0b10,
    emissiveIntensity: isPeer ? 0.42 : 0.36,
  });
  const gillMat = makeSurfaceMat({
    color: 0xffffff,
    map: gillTex,
    emissive: 0x3b3026,
    emissiveIntensity: 0.38,
    side: THREE.DoubleSide,
  });
  const ropeMat = makeSurfaceMat({
    color: 0xffffff,
    map: ropeTex,
    emissive: 0x1a0e0a,
    emissiveIntensity: 0.32,
  });
  const bezelMat = makeSurfaceMat({
    color: isPeer ? 0x3f5e62 : 0x5c3e46,
    emissive: isPeer ? 0x142628 : 0x201318,
    emissiveIntensity: 0.4,
  });
  const bezelStudMat = makeSurfaceMat({
    color: isPeer ? 0x7ea6aa : 0x9c7b82,
    emissive: isPeer ? 0x1f3133 : 0x2e2124,
    emissiveIntensity: 0.38,
  });
  const bezelBackMat = makeSurfaceMat({ color: isPeer ? 0x0d1c1e : 0x1c0d1b });
  const gemMat = makeSurfaceMat({
    color: isPeer ? 0x2fbca8 : 0xa83292,
    emissive: isPeer ? 0x106e64 : 0x6b145c,
    emissiveIntensity: 0.72,
  });
  const gemGlintMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: isPeer ? 0xd8fff9 : 0xffe4fb,
      toneMapped: false,
    })
  );
  const wartLightMat = makeSurfaceMat({
    color: 0xf4eadb,
    emissive: 0x3d3328,
    emissiveIntensity: 0.38,
  });
  const wartCreamMat = makeSurfaceMat({
    color: 0xdfd0bc,
    emissive: 0x30271e,
    emissiveIntensity: 0.34,
  });
  const miniCapMat = makeSurfaceMat({
    color: 0xffffff,
    map: miniCapTex,
    emissive: 0x3b0b12,
    emissiveIntensity: 0.42,
  });
  const miniStemMat = makeSurfaceMat({
    color: 0xe6d8c5,
    emissive: 0x382f24,
    emissiveIntensity: 0.36,
  });
  const beadMat = makeSurfaceMat({
    color: 0xc2b6a8,
    emissive: 0x36302a,
    emissiveIntensity: 0.4,
  });
  const tasselMat = makeSurfaceMat({
    color: 0xffffff,
    map: tasselTex,
    emissive: 0x3a3228,
    emissiveIntensity: 0.4,
    side: THREE.DoubleSide,
  });
  const tasselWrapMat = makeSurfaceMat({
    color: 0x705e50,
    emissive: 0x201914,
    emissiveIntensity: 0.32,
  });

  // 3. Root Hat Group
  const capGroup = new THREE.Group();
  capGroup.name = 'protagonist_mushroom_cap';
  capGroup.position.set(0, WIZARD_HAT_BASE_Y, 0.01);

  // 4. Custom Parametric Asymmetric Wavy Top Shell (protagonist_cap_dome)
  const radialSegs = 28;
  const ringCount = HAT_PROFILE_RINGS.length;
  const cols = radialSegs + 1;
  const topPositions = new Float32Array(ringCount * cols * 3);
  const topUvs = new Float32Array(ringCount * cols * 2);
  const topIndices: number[] = [];
  const tmpPt = new THREE.Vector3();

  for (let ui = 0; ui < ringCount; ui++) {
    const u = HAT_PROFILE_RINGS[ui][0];
    for (let ti = 0; ti <= radialSegs; ti++) {
      const s = ti / radialSegs;
      const theta = s * Math.PI * 2;
      evalWizardHatSurface(u, theta, tmpPt);
      const idx = ui * cols + ti;
      topPositions[idx * 3] = tmpPt.x;
      topPositions[idx * 3 + 1] = tmpPt.y;
      topPositions[idx * 3 + 2] = tmpPt.z;
      topUvs[idx * 2] = s;
      topUvs[idx * 2 + 1] = u;
    }
  }
  for (let ui = 0; ui < ringCount - 1; ui++) {
    for (let ti = 0; ti < radialSegs; ti++) {
      const a = ui * cols + ti;
      const b = (ui + 1) * cols + ti;
      const c = (ui + 1) * cols + (ti + 1);
      const d = ui * cols + (ti + 1);
      topIndices.push(a, b, c, a, c, d);
    }
  }
  const topGeo = trackGeo(new THREE.BufferGeometry());
  topGeo.setAttribute('position', new THREE.BufferAttribute(topPositions, 3));
  topGeo.setAttribute('uv', new THREE.BufferAttribute(topUvs, 2));
  topGeo.setIndex(topIndices);
  topGeo.computeVertexNormals();

  const capDome = new THREE.Mesh(topGeo, capMat);
  capDome.name = 'protagonist_cap_dome';
  capGroup.add(capDome);

  // 5. Custom Parametric Pleated Pale-Cream Underside Gills (protagonist_cap_gills)
  const gillRings = 6;
  const gillSegs = 28;
  const gCols = gillSegs + 1;
  const gillPositions = new Float32Array(gillRings * gCols * 3);
  const gillUvs = new Float32Array(gillRings * gCols * 2);
  const gillIndices: number[] = [];

  for (let ri = 0; ri < gillRings; ri++) {
    const v = ri / (gillRings - 1); // 0 = inner socket tucked into head, 1 = outer tucked brim lip
    for (let ti = 0; ti <= gillSegs; ti++) {
      const s = ti / gillSegs;
      const theta = s * Math.PI * 2;
      const outer = evalWizardHatSurface(0, theta, tmpPt);
      const innerRx = 0.170;
      const innerRz = 0.160;
      const innerX = Math.cos(theta) * innerRx;
      const innerZ = -0.02 + Math.sin(theta) * innerRz;
      const innerY = 0.032;

      // Gentle concave arch underneath + crisp alternating radial 3D gill pleats
      const arch = Math.sin(v * Math.PI) * 0.022;
      const pleatEnv = Math.sin(v * Math.PI);
      const pleat = (ti % 2 === 0 ? 1 : -1) * 0.0048 * pleatEnv;

      const idx = ri * gCols + ti;
      gillPositions[idx * 3] = innerX + (outer.x - innerX) * v;
      gillPositions[idx * 3 + 1] = innerY + (outer.y - innerY) * v + arch + pleat;
      gillPositions[idx * 3 + 2] = innerZ + (outer.z - innerZ) * v;
      gillUvs[idx * 2] = s;
      gillUvs[idx * 2 + 1] = v;
    }
  }
  for (let ri = 0; ri < gillRings - 1; ri++) {
    for (let ti = 0; ti < gillSegs; ti++) {
      const a = ri * gCols + ti;
      const b = (ri + 1) * gCols + ti;
      const c = (ri + 1) * gCols + (ti + 1);
      const d = ri * gCols + (ti + 1);
      gillIndices.push(a, b, c, a, c, d);
    }
  }
  const gillGeo = trackGeo(new THREE.BufferGeometry());
  gillGeo.setAttribute('position', new THREE.BufferAttribute(gillPositions, 3));
  gillGeo.setAttribute('uv', new THREE.BufferAttribute(gillUvs, 2));
  gillGeo.setIndex(gillIndices);
  gillGeo.computeVertexNormals();

  const gillCanopy = new THREE.Mesh(gillGeo, gillMat);
  gillCanopy.name = 'protagonist_cap_gills';
  capGroup.add(gillCanopy);

  // 6. 3D Relief Cream Warts & Tiny Sprouting Mini-Mushrooms across Crown & Brim
  const reliefGroup = new THREE.Group();
  reliefGroup.name = 'protagonist_cap_relief';
  capGroup.add(reliefGroup);

  const wartGeo = trackGeo(new THREE.SphereGeometry(1, 5, 4));
  const reliefCapGeo = trackGeo(new THREE.ConeGeometry(0.036, 0.026, 6));
  const reliefStemGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.015, 0.026, 5));

  const placeOnSurface = (
    obj: THREE.Object3D,
    u: number,
    deg: number,
    normalOffset: number,
    twist = 0,
    axis: 'y' | 'z' = 'y'
  ) => {
    const theta = (deg * Math.PI) / 180;
    const pos = evalWizardHatSurface(u, theta);
    const norm = evalWizardHatNormal(u, theta);
    obj.position.copy(pos).addScaledVector(norm, normalOffset);
    orientAlongNormal(obj, norm, twist, axis);
  };

  // Flattened organic cream wart bumps scattered over the wavy brim & mid-crown
  const wartSpecs: Array<[number, number, number, number, boolean]> = [
    [0.08, -142, 0.036, 0.012, true],
    [0.14, -108, 0.032, 0.011, false],
    [0.09, -78, 0.030, 0.011, true],
    [0.12, -20, 0.038, 0.012, true],
    [0.07, 14, 0.031, 0.010, false],
    [0.15, 58, 0.035, 0.012, true],
    [0.11, 102, 0.034, 0.011, false],
    [0.13, 148, 0.036, 0.012, true],
    [0.09, 176, 0.030, 0.010, true],
    [0.26, -126, 0.029, 0.010, false],
    [0.28, -12, 0.032, 0.011, true],
    [0.27, 128, 0.028, 0.010, false],
  ];
  for (let i = 0; i < wartSpecs.length; i++) {
    const [u, deg, rad, height, light] = wartSpecs[i];
    const wart = new THREE.Mesh(wartGeo, light ? wartLightMat : wartCreamMat);
    wart.scale.set(rad * 1.15, height, rad * 0.85);
    placeOnSurface(wart, u, deg, height * 0.25, i * 0.9);
    reliefGroup.add(wart);
  }

  // Tiny 3D sprouting mini-mushrooms clustered around the crown above the braided rope & along brim
  const sproutSpecs: Array<[number, number, number, boolean]> = [
    // [u, angleDeg, scale, redCap]
    [0.54, -92, 1.05, false],
    [0.52, -62, 0.92, true],
    [0.53, -38, 1.10, true],
    [0.55, -22, 0.82, false],
    [0.64, -122, 0.95, false],
    [0.68, -70, 0.85, false],
    [0.54, 48, 0.90, true],
    [0.56, 118, 0.95, false],
    [0.53, 165, 0.88, true],
    [0.20, -68, 0.72, false],
    [0.18, 34, 0.74, false],
    [0.74, -36, 0.68, false],
  ];
  for (let i = 0; i < sproutSpecs.length; i++) {
    const [u, deg, sc, redCap] = sproutSpecs[i];
    const sprout = new THREE.Group();
    const stem = new THREE.Mesh(reliefStemGeo, miniStemMat);
    stem.position.y = 0.008;
    const cap = new THREE.Mesh(reliefCapGeo, redCap ? miniCapMat : wartLightMat);
    cap.position.y = 0.024;
    sprout.add(stem, cap);
    sprout.scale.setScalar(sc);
    placeOnSurface(sprout, u, deg, -0.002, i * 1.1);
    reliefGroup.add(sprout);
  }

  // 7. Dark Twisted Braided Rope Band around the Crown Base
  const ropeGroup = new THREE.Group();
  ropeGroup.name = 'protagonist_hat_rope';
  capGroup.add(ropeGroup);

  const mainRopePts: THREE.Vector3[] = [];
  const ropeSamples = 28;
  for (let i = 0; i < ropeSamples; i++) {
    const theta = (i / ropeSamples) * Math.PI * 2;
    const uWave = BROOCH_U + 0.008 * Math.sin(theta * 2 + 0.8);
    const pt = evalWizardHatSurface(uWave, theta);
    const norm = evalWizardHatNormal(uWave, theta);
    mainRopePts.push(pt.addScaledVector(norm, 0.014));
  }
  const mainRopeCurve = new THREE.CatmullRomCurve3(mainRopePts, true);
  const mainRopeMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(mainRopeCurve, 36, 0.019, 6, true)),
    ropeMat
  );
  ropeGroup.add(mainRopeMesh);

  // Secondary overlapping dark cord twist looping snugly above the front brooch
  const subRopePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const deg = BROOCH_ANGLE_DEG - 92 + t * 184;
    const theta = (deg * Math.PI) / 180;
    const arch = Math.sin(t * Math.PI) * 0.028;
    const u = BROOCH_U + arch;
    const pt = evalWizardHatSurface(u, theta);
    const norm = evalWizardHatNormal(u, theta);
    subRopePts.push(pt.addScaledVector(norm, 0.013));
  }
  const subRopeCurve = new THREE.CatmullRomCurve3(subRopePts, false);
  const subRopeMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(subRopeCurve, 18, 0.0125, 5, false)),
    ropeMat
  );
  ropeGroup.add(subRopeMesh);

  // 8. Circular Ornate Brooch with Faceted Purple Gem (Front-Right of Crown Base)
  const broochGroup = new THREE.Group();
  broochGroup.name = 'protagonist_hat_brooch';
  placeOnSurface(broochGroup, BROOCH_U, BROOCH_ANGLE_DEG, 0.024, 0, 'z');
  capGroup.add(broochGroup);

  const bezelBack = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.014, 10)),
    bezelBackMat
  );
  bezelBack.rotation.x = Math.PI * 0.5;
  const bezelRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.047, 0.013, 6, 12)),
    bezelMat
  );
  bezelRing.position.z = 0.005;
  const gemMesh = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.039, 1)),
    gemMat
  );
  gemMesh.name = 'protagonist_hat_gem';
  gemMesh.scale.set(1.0, 1.0, 0.56);
  gemMesh.position.z = 0.012;
  const gemGlint = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, 0.012, 0.008)),
    gemGlintMat
  );
  gemGlint.position.set(-0.012, 0.012, 0.032);
  const gemHaloTex = ctx.createPixelTexture(32, 32, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const grad = c.createRadialGradient(cx, cy, 1, cx, cy, w * 0.5);
    if (isPeer) {
      grad.addColorStop(0, 'rgba(220, 255, 250, 1.0)');
      grad.addColorStop(0.28, 'rgba(92, 242, 223, 0.82)');
      grad.addColorStop(0.62, 'rgba(32, 180, 168, 0.34)');
      grad.addColorStop(1, 'rgba(16, 110, 100, 0.0)');
    } else {
      grad.addColorStop(0, 'rgba(255, 224, 255, 1.0)');
      grad.addColorStop(0.28, 'rgba(216, 118, 255, 0.82)');
      grad.addColorStop(0.62, 'rgba(146, 52, 214, 0.34)');
      grad.addColorStop(1, 'rgba(110, 26, 170, 0.0)');
    }
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
  });
  const gemHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: gemHaloTex ?? undefined,
      color: isPeer ? 0x58e8d8 : 0xd57dff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const gemHaloSprite = new THREE.Sprite(gemHaloMat);
  gemHaloSprite.name = 'protagonist_hat_gem_halo';
  gemHaloSprite.position.set(0, 0, 0.026);
  gemHaloSprite.scale.set(0.15, 0.15, 1);
  broochGroup.add(bezelBack, bezelRing, gemMesh, gemGlint, gemHaloSprite);

  const studGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.011, 0.011));
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, bezelStudMat);
    stud.position.set(Math.cos(a) * 0.052, Math.sin(a) * 0.052, 0.012);
    broochGroup.add(stud);
  }

  // 9. Hanging Pendants (10 wavy-brim pendants + 3 draped brooch strands)
  const pendants: ProtagonistPendantSlot[] = [];
  const beadGeo = trackGeo(new THREE.OctahedronGeometry(0.020, 1));
  const beadSmallGeo = trackGeo(new THREE.OctahedronGeometry(0.014, 1));
  const tasselWrapGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.018, 6));
  const tasselSkirtGeo = trackGeo(new THREE.ConeGeometry(0.027, 0.078, 7, 1, false));
  const ribbonSkirtGeo = trackGeo(new THREE.ConeGeometry(0.030, 0.145, 5, 1, false));
  const pendMushCapGeo = trackGeo(new THREE.ConeGeometry(0.042, 0.036, 8));
  const pendMushGillGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.012, 0.010, 8));
  const pendMushStemGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.016, 0.042, 6));

  const addBead = (parent: THREE.Group, y: number, small = false) => {
    const b = new THREE.Mesh(small ? beadSmallGeo : beadGeo, beadMat);
    b.position.y = y;
    parent.add(b);
  };

  const addMiniMushroom = (parent: THREE.Group, y: number, scale = 1, withTassel = false) => {
    const m = new THREE.Group();
    m.position.y = y;
    m.scale.setScalar(scale);
    const cap = new THREE.Mesh(pendMushCapGeo, miniCapMat);
    cap.position.y = -0.018;
    const under = new THREE.Mesh(pendMushGillGeo, miniStemMat);
    under.position.y = -0.038;
    m.add(cap, under);
    if (withTassel) {
      const wrap = new THREE.Mesh(tasselWrapGeo, tasselWrapMat);
      wrap.position.y = -0.046;
      const skirt = new THREE.Mesh(tasselSkirtGeo, tasselMat);
      skirt.position.y = -0.088;
      skirt.scale.set(0.88, 1.0, 0.88);
      m.add(wrap, skirt);
    } else {
      const stem = new THREE.Mesh(pendMushStemGeo, miniStemMat);
      stem.position.y = -0.058;
      stem.rotation.z = 0.09;
      m.add(stem);
    }
    parent.add(m);
  };

  const addTassel = (parent: THREE.Group, y: number, scaleY = 1, scaleR = 1) => {
    const wrap = new THREE.Mesh(tasselWrapGeo, tasselWrapMat);
    wrap.position.y = y - 0.008;
    const skirt = new THREE.Mesh(tasselSkirtGeo, tasselMat);
    skirt.position.y = y - 0.014 - 0.039 * scaleY;
    skirt.scale.set(scaleR, scaleY, scaleR);
    parent.add(wrap, skirt);
  };

  // 10 Rim Pendants framing both yellow eyes cleanly (wide open front window between -108deg and -54deg)
  const rimSpecs: Array<[number, 'mushroom' | 'tassel' | 'mushroom_tassel', number]> = [
    [-158, 'mushroom', 0.11], // far screen-left (matches hero leftmost)
    [-124, 'mushroom_tassel', 0.09], // front screen-left (mushroom cap + tassel from reference)
    [-113, 'tassel', 0.10], // inner screen-left, well outside left eye even when swaying at lower hat height
    [-28, 'tassel', 0.10], // front-right, right of brooch cluster
    [-6, 'tassel', 0.085], // far screen-right
    [28, 'mushroom', 0.072], // right-rear, clears swinging coat sleeves during sprints & turns
    [66, 'tassel', 0.095], // back-right
    [108, 'mushroom', 0.105], // back-left
    [146, 'tassel', 0.095], // left-rear
    [174, 'tassel', 0.085], // far left-rear
  ];

  for (let i = 0; i < rimSpecs.length; i++) {
    const [deg, kind, cordLen] = rimSpecs[i];
    const angle = (deg * Math.PI) / 180;
    const anchor = evalWizardHatSurface(0.02, angle);
    const pivot = new THREE.Group();
    pivot.name = `protagonist_hat_pendant_${i}`;
    pivot.position.set(anchor.x, anchor.y - 0.008, anchor.z);

    const cord = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0055, 0.0055, cordLen, 4)),
      pendantCordMat
    );
    cord.position.y = -cordLen * 0.5;
    pivot.add(cord);

    if (kind === 'mushroom') {
      addBead(pivot, -cordLen * 0.52, false);
      addMiniMushroom(pivot, -cordLen, 0.92, false);
    } else if (kind === 'mushroom_tassel') {
      addBead(pivot, -cordLen * 0.45, true);
      addMiniMushroom(pivot, -cordLen, 1.0, true);
    } else {
      addBead(pivot, -cordLen * 0.36, true);
      addBead(pivot, -cordLen * 0.72, false);
      addTassel(pivot, -cordLen, i === 3 ? 1.15 : 0.92, 0.95);
    }

    capGroup.add(pivot);
    pendants.push({
      pivot,
      kind,
      angle,
      phaseOffset: i * 0.83,
      cordLen,
      swayScale: 1.0,
    });
  }

  // 3 Draped Brooch Strands flowing from beneath the purple gem smoothly over the front-right brim edge
  const broochSpecs: Array<{
    startDeg: number;
    endDeg: number;
    kind: 'brooch_ribbon' | 'brooch_mushroom';
    cordLen: number;
    ribbonLen?: number;
  }> = [
    { startDeg: BROOCH_ANGLE_DEG - 4, endDeg: -55, kind: 'brooch_ribbon', cordLen: 0.055, ribbonLen: 1.05 },
    { startDeg: BROOCH_ANGLE_DEG, endDeg: -48, kind: 'brooch_ribbon', cordLen: 0.060, ribbonLen: 1.12 },
    { startDeg: BROOCH_ANGLE_DEG + 4, endDeg: -40, kind: 'brooch_mushroom', cordLen: 0.145 },
  ];

  for (let i = 0; i < broochSpecs.length; i++) {
    const spec = broochSpecs[i];
    const drapePts: THREE.Vector3[] = [];
    const uSteps = [0.43, 0.34, 0.22, 0.10, 0.02];
    for (let k = 0; k < uSteps.length; k++) {
      const t = k / (uSteps.length - 1);
      const deg = spec.startDeg + (spec.endDeg - spec.startDeg) * t;
      const th = (deg * Math.PI) / 180;
      const pt = evalWizardHatSurface(uSteps[k], th);
      const norm = evalWizardHatNormal(uSteps[k], th);
      drapePts.push(pt.addScaledVector(norm, 0.010));
    }
    const drapeCurve = new THREE.CatmullRomCurve3(drapePts);
    const drapeMesh = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          drapeCurve,
          10,
          spec.kind === 'brooch_ribbon' ? 0.0095 : 0.006,
          4,
          false
        )
      ),
      spec.kind === 'brooch_ribbon' ? tasselMat : pendantCordMat
    );
    capGroup.add(drapeMesh);

    const endAngle = (spec.endDeg * Math.PI) / 180;
    const tipAnchor = drapePts[drapePts.length - 1];
    const pivot = new THREE.Group();
    pivot.name = `protagonist_brooch_pendant_${i}`;
    pivot.position.set(tipAnchor.x, tipAnchor.y - 0.004, tipAnchor.z);

    if (spec.kind === 'brooch_ribbon') {
      const cord = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.007, 0.007, spec.cordLen, 4)),
        tasselMat
      );
      cord.position.y = -spec.cordLen * 0.5;
      pivot.add(cord);
      addBead(pivot, -spec.cordLen * 0.35, true);
      const wrap = new THREE.Mesh(tasselWrapGeo, tasselWrapMat);
      wrap.position.y = -spec.cordLen - 0.006;
      const rScale = spec.ribbonLen ?? 1.1;
      const ribbon = new THREE.Mesh(ribbonSkirtGeo, tasselMat);
      ribbon.position.y = -spec.cordLen - 0.012 - 0.0725 * rScale;
      ribbon.scale.set(0.85, rScale, 0.65);
      pivot.add(wrap, ribbon);
    } else {
      const cord = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.006, 0.006, spec.cordLen, 4)),
        pendantCordMat
      );
      cord.position.y = -spec.cordLen * 0.5;
      pivot.add(cord);
      addBead(pivot, -spec.cordLen * 0.30, false);
      addBead(pivot, -spec.cordLen * 0.68, false);
      addMiniMushroom(pivot, -spec.cordLen, 1.12, false);
    }

    capGroup.add(pivot);
    pendants.push({
      pivot,
      kind: spec.kind,
      angle: endAngle,
      phaseOffset: 6.4 + i * 0.62,
      cordLen: spec.cordLen,
      swayScale: spec.kind === 'brooch_ribbon' ? 1.25 : 1.08,
    });
  }

  let appliedHatColor: HatColorId = DEFAULT_HAT_COLOR_ID;
  const applyHatColor = (hatColor: HatColorId) => {
    const preset = getHatColorPreset(hatColor);
    if (preset.id === appliedHatColor) return;
    appliedHatColor = preset.id;

    // Reuse existing CanvasTextures in-place so cream spots stay cream with zero texture/material leaks.
    const capCanvas = capTex?.image as HTMLCanvasElement | undefined;
    const capCtx = capCanvas?.getContext?.('2d');
    if (capCtx && capCanvas && capTex) {
      capCtx.imageSmoothingEnabled = false;
      paintCapTexture(capCtx, capCanvas.width, capCanvas.height, preset);
      capTex.needsUpdate = true;
    }

    const miniCanvas = miniCapTex?.image as HTMLCanvasElement | undefined;
    const miniCtx = miniCanvas?.getContext?.('2d');
    if (miniCtx && miniCanvas && miniCapTex) {
      miniCtx.imageSmoothingEnabled = false;
      paintMiniCapTexture(miniCtx, miniCanvas.width, miniCanvas.height, preset);
      miniCapTex.needsUpdate = true;
    }

    const keepDefaultPeerTint = isPeer && preset.id === DEFAULT_HAT_COLOR_ID;
    capMat.color.setHex(keepDefaultPeerTint ? 0xd4ecee : 0xffffff);
    capMat.emissive.setHex(keepDefaultPeerTint ? 0x103640 : preset.emissiveHex);
    capMat.emissiveIntensity = keepDefaultPeerTint ? 0.42 : preset.emissiveIntensity;
    miniCapMat.emissive.setHex(keepDefaultPeerTint ? 0x103640 : preset.miniEmissiveHex);
  };

  const updateGemGlow = (params: HatGemGlowParams) => {
    const profile = computeHatGemGlowProfile(params, accentVariant);
    gemMat.emissiveIntensity = profile.emissiveIntensity;
    gemMat.color.setHex(profile.gemColorHex);
    gemMat.emissive.setHex(profile.emissiveHex);
    gemGlintMat.color.setHex(profile.glintColorHex);
    gemHaloMat.opacity = profile.haloOpacity;
    gemHaloSprite.scale.set(profile.haloScale, profile.haloScale, 1);
  };

  return {
    capGroup,
    pendants,
    broochGroup,
    ropeGroup,
    gemMesh,
    gemHaloSprite,
    capMat,
    updateGemGlow,
    applyHatColor,
  };
}
