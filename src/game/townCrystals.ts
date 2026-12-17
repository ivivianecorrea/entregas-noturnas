import * as THREE from 'three';
import { type GameLanguage } from './i18n';
import type { Ps1MaterialSet } from './ps1Materials';
import {
  ALL_REPUTATION_TOWN_IDS,
  clampTownReputation,
  TOWN_REPUTATION_INITIAL,
} from './townReputation';
import type {
  TownCrystalScreenBounds,
  TownCrystalScreenPoint,
  TownId,
  TownReputationMap,
} from './types';

export interface CrystalPose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
}

export interface CrystalTownTheme {
  townId: TownId;
  gemColorHex: number;
  emissiveHex: number;
  rimHex: number;
  shimmerHex: number;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  accentCss: string;
}

export const TOWN_CRYSTAL_THEMES: Record<TownId, CrystalTownTheme> = {
  mushroom_skylight: {
    townId: 'mushroom_skylight',
    gemColorHex: 0x3ecfb6,
    emissiveHex: 0x165f59,
    rimHex: 0xaefce9,
    shimmerHex: 0x7efce5,
    bgTop: '#0b2229',
    bgMid: '#153b42',
    bgBot: '#09181d',
    accentCss: '#6ef2d6',
  },
  mirror_bridge: {
    townId: 'mirror_bridge',
    gemColorHex: 0x62a8f0,
    emissiveHex: 0x1a3d6b,
    rimHex: 0xc8e4ff,
    shimmerHex: 0x9ed4ff,
    bgTop: '#0d1b33',
    bgMid: '#1a3357',
    bgBot: '#0b1629',
    accentCss: '#8ec7ff',
  },
  willow_root: {
    townId: 'willow_root',
    gemColorHex: 0xe6ad52,
    emissiveHex: 0x6b4312,
    rimHex: 0xffe9b5,
    shimmerHex: 0xffd27a,
    bgTop: '#241a0d',
    bgMid: '#3d2a12',
    bgBot: '#191108',
    accentCss: '#f7ca72',
  },
};

// Local coordinates inside cabinGroup (floor is at y = 0.2, Order Board is at (0, 1.8, -3.2))
export const CABIN_CRYSTAL_SHRINE_LOCAL = {
  x: 0.0,
  y: 0.2,
  z: -2.84,
} as const;

export const CRYSTAL_OUTER_HALF_W = 0.205;
export const CRYSTAL_OUTER_HALF_H = 0.305;
export const CRYSTAL_OUTER_HALF_D = 0.125;

// Clustered resting poses (relative to shrine group at floor y=0.2; tabletop is y=0.56)
const CLUSTERED_POSES: readonly CrystalPose[] = [
  { x: -0.105, y: 0.635, z: 0.032, rotX: -1.12, rotY: 0.44, rotZ: 0.54, scale: 0.5 },
  { x: 0.012, y: 0.672, z: -0.022, rotX: -0.92, rotY: -0.14, rotZ: -0.18, scale: 0.53 },
  { x: 0.112, y: 0.638, z: 0.036, rotX: -1.18, rotY: -0.46, rotZ: -0.58, scale: 0.5 },
];

// Levitating side-by-side poses (relative to shrine group; clearly framed in front of camera)
const LEVITATING_POSES: readonly CrystalPose[] = [
  { x: -0.455, y: 1.255, z: 0.50, rotX: -0.02, rotY: 0.12, rotZ: 0, scale: 1.0 },
  { x: 0.0, y: 1.295, z: 0.46, rotX: -0.02, rotY: 0.0, rotZ: 0, scale: 1.04 },
  { x: 0.455, y: 1.255, z: 0.50, rotX: -0.02, rotY: -0.12, rotZ: 0, scale: 1.0 },
];

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Pure deterministic layout interpolation between clustered heap and levitating display.
 */
export function computeTownCrystalPoses(
  focusAmount: number,
  elapsedSec = 0
): Record<TownId, CrystalPose> {
  const t = smoothstep01(focusAmount);
  const liftArc = Math.sin(t * Math.PI) * 0.11;
  const out = {} as Record<TownId, CrystalPose>;
  ALL_REPUTATION_TOWN_IDS.forEach((townId, idx) => {
    const a = CLUSTERED_POSES[idx];
    const b = LEVITATING_POSES[idx];
    const bob = t > 0.01 ? Math.sin(elapsedSec * 2.1 + idx * 1.95) * 0.018 * t : 0;
    const swayY = t > 0.01 ? Math.sin(elapsedSec * 1.35 + idx * 1.4) * 0.042 * t : 0;
    const swayZ = t > 0.01 ? Math.cos(elapsedSec * 1.55 + idx * 1.7) * 0.014 * t : 0;
    out[townId] = {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t + liftArc + bob,
      z: a.z + (b.z - a.z) * t,
      rotX: a.rotX + (b.rotX - a.rotX) * t,
      rotY: a.rotY + (b.rotY - a.rotY) * t + swayY,
      rotZ: a.rotZ + (b.rotZ - a.rotZ) * t + swayZ,
      scale: a.scale + (b.scale - a.scale) * t,
    };
  });
  return out;
}

/**
 * Checks whether normalized UV coordinates (0..1, 0..1) lie strictly inside the unit diamond rhombus.
 */
export function isUvInsideDiamond(u: number, v: number, margin = 0): boolean {
  return Math.abs(u - 0.5) * 2 + Math.abs(v - 0.5) * 2 <= Math.max(0.05, 1 - margin);
}

/**
 * Builds a true volumetric 3D faceted rhombohedron crystal BufferGeometry (non-indexed for razor-sharp
 * flat-shaded inclined facets that reflect cabin & shimmer lights realistically from every angle).
 *
 * Structure:
 * - Outer equatorial rhombus: Top (0,+H,0), Right (+W,0,0), Bottom (0,-H,0), Left (-W,0,0)
 * - Front bevel crown ring at z = +0.72*D meeting at a protruding front apex (0,0,+D)
 * - Back mirrored pavilion ring at z = -0.72*D meeting at rear apex (0,0,-D)
 * Total: 24 distinct inclined triangular facets forming a closed 3D crystal solid.
 */
export function createRhombohedronCrystalGeometry(
  halfW = CRYSTAL_OUTER_HALF_W,
  halfH = CRYSTAL_OUTER_HALF_H,
  halfD = CRYSTAL_OUTER_HALF_D
): THREE.BufferGeometry {
  const crownScale = 0.46;
  const crownZ = halfD * 0.72;

  // Equatorial outer diamond vertices (z = 0)
  const T: [number, number, number] = [0, halfH, 0];
  const R: [number, number, number] = [halfW, 0, 0];
  const B: [number, number, number] = [0, -halfH, 0];
  const L: [number, number, number] = [-halfW, 0, 0];

  // Front inclined crown ring + protruding front peak
  const FT: [number, number, number] = [0, halfH * crownScale, crownZ];
  const FR: [number, number, number] = [halfW * crownScale, 0, crownZ];
  const FB: [number, number, number] = [0, -halfH * crownScale, crownZ];
  const FL: [number, number, number] = [-halfW * crownScale, 0, crownZ];
  const FC: [number, number, number] = [0, 0, halfD];

  // Back mirrored pavilion ring + rear peak
  const BT: [number, number, number] = [0, halfH * crownScale, -crownZ];
  const BR: [number, number, number] = [halfW * crownScale, 0, -crownZ];
  const BB: [number, number, number] = [0, -halfH * crownScale, -crownZ];
  const BL: [number, number, number] = [-halfW * crownScale, 0, -crownZ];
  const BC: [number, number, number] = [0, 0, -halfD];

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(
      (a[0] + halfW) / (halfW * 2),
      (a[1] + halfH) / (halfH * 2),
      (b[0] + halfW) / (halfW * 2),
      (b[1] + halfH) / (halfH * 2),
      (c[0] + halfW) / (halfW * 2),
      (c[1] + halfH) / (halfH * 2)
    );
  };

  // Front 4 inclined bezel slopes (CCW when viewed from +Z)
  pushTri(T, FT, FR);
  pushTri(T, FR, R);

  pushTri(R, FR, FB);
  pushTri(R, FB, B);

  pushTri(B, FB, FL);
  pushTri(B, FL, L);

  pushTri(L, FL, FT);
  pushTri(L, FT, T);

  // Front 4 central faceted crown faces meeting at front peak FC
  pushTri(FT, FC, FR);
  pushTri(FR, FC, FB);
  pushTri(FB, FC, FL);
  pushTri(FL, FC, FT);

  // Back 4 inclined pavilion slopes (CCW when viewed from -Z)
  pushTri(T, BR, BT);
  pushTri(T, R, BR);

  pushTri(R, BB, BR);
  pushTri(R, B, BB);

  pushTri(B, BL, BB);
  pushTri(B, L, BL);

  pushTri(L, BT, BL);
  pushTri(L, T, BT);

  // Back 4 central faceted faces meeting at rear peak BC
  pushTri(BT, BR, BC);
  pushTri(BR, BB, BC);
  pushTri(BB, BL, BC);
  pushTri(BL, BT, BC);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds an inner 8-faced rhombic octahedron core solid that glows inside the outer crystal shell.
 */
export function createInnerRhombohedronCoreGeometry(
  halfW = CRYSTAL_OUTER_HALF_W * 0.56,
  halfH = CRYSTAL_OUTER_HALF_H * 0.56,
  halfD = CRYSTAL_OUTER_HALF_D * 0.52
): THREE.BufferGeometry {
  const T: [number, number, number] = [0, halfH, 0];
  const B: [number, number, number] = [0, -halfH, 0];
  const R: [number, number, number] = [halfW, 0, 0];
  const L: [number, number, number] = [-halfW, 0, 0];
  const F: [number, number, number] = [0, 0, halfD];
  const K: [number, number, number] = [0, 0, -halfD];

  const positions: number[] = [];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  // Upper 4 faces
  pushTri(T, F, R);
  pushTri(T, L, F);
  pushTri(T, R, K);
  pushTri(T, K, L);

  // Lower 4 faces
  pushTri(B, R, F);
  pushTri(B, F, L);
  pushTri(B, K, R);
  pushTri(B, L, K);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Pure helper: converts 4 projected NDC corners (top, right, bottom, left) of a crystal silhouette
 * into a viewport bounding rect plus a strictly inset 4-point CSS clip-path polygon.
 */
export function buildCrystalScreenBoundsFromNdcCorners(
  townId: TownId,
  ndcCorners: readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3],
  opacity: number
): TownCrystalScreenBounds | null {
  const screenPts = ndcCorners.map((c) => {
    if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || c.z < -1 || c.z > 1) {
      return null;
    }
    return {
      x: (c.x * 0.5 + 0.5) * 100,
      y: (-c.y * 0.5 + 0.5) * 100,
    };
  });

  if (screenPts.some((p) => p === null)) return null;
  const pts = screenPts as Array<{ x: number; y: number }>;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const widthPct = maxX - minX;
  const heightPct = maxY - minY;
  if (widthPct < 2 || heightPct < 2) return null;

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const relPts = pts.map((p): TownCrystalScreenPoint => ({
    xPct: round2(Math.max(0, Math.min(100, ((p.x - minX) / widthPct) * 100))),
    yPct: round2(Math.max(0, Math.min(100, ((p.y - minY) / heightPct) * 100))),
  }));

  return {
    townId,
    leftPct: round2(minX),
    topPct: round2(minY),
    widthPct: round2(widthPct),
    heightPct: round2(heightPct),
    clipPolygon: [relPts[0], relPts[1], relPts[2], relPts[3]],
    opacity: round2(Math.max(0, Math.min(1, opacity))),
  };
}

export interface TownCrystalsDisplayRefs {
  group: THREE.Group;
  shrineLocalPos: THREE.Vector3;
  syncReputation: (rep: TownReputationMap, lang: GameLanguage) => void;
  updateAnimation: (dt: number, elapsedSec: number, focusAmount: number) => void;
  getWorldFocusPose: (outCamPos: THREE.Vector3, outLookTarget: THREE.Vector3) => void;
  getProjectedScreenBounds: (
    camera: THREE.Camera,
    focusAmount: number
  ) => TownCrystalScreenBounds[];
  dispose: () => void;
}

// Reusable scratch vectors for zero-GC screen projection
const _projTop = new THREE.Vector3();
const _projRight = new THREE.Vector3();
const _projBottom = new THREE.Vector3();
const _projLeft = new THREE.Vector3();

export function buildTownCrystalsDisplay(
  mats: Ps1MaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  _trackTex: <T extends THREE.Texture>(t: T) => T,
  hitProxyMat: THREE.Material
): TownCrystalsDisplayRefs {
  const group = new THREE.Group();
  group.position.set(
    CABIN_CRYSTAL_SHRINE_LOCAL.x,
    CABIN_CRYSTAL_SHRINE_LOCAL.y,
    CABIN_CRYSTAL_SHRINE_LOCAL.z
  );

  // 1. Compact carved dark-wood crystal pedestal table tucked cleanly under the Order Board
  const woodDarkMat = mats.makeMat({ color: 0x3b2314, map: mats.barkMat.map });
  const woodMidMat = mats.makeMat({ color: 0x5c3820, map: mats.cabinWallMat.map });
  const velvetMat = mats.makeMat({ color: 0x1c172b });

  const tableTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.055, 0.36)), woodMidMat);
  tableTop.position.set(0, 0.52, 0);
  const tableApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.075, 0.28)), woodDarkMat);
  tableApron.position.set(0, 0.46, 0);
  const lowerShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.035, 0.26)), woodDarkMat);
  lowerShelf.position.set(0, 0.16, 0);
  const legGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.5, 0.055));
  for (const [lx, lz] of [
    [-0.25, -0.12],
    [0.25, -0.12],
    [-0.25, 0.12],
    [0.25, 0.12],
  ]) {
    const leg = new THREE.Mesh(legGeo, woodDarkMat);
    leg.position.set(lx, 0.25, lz);
    group.add(leg);
  }

  // Velvet cushion tray + gilded rim where the 3 crystals rest clustered together
  const trayFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.028, 0.28)), mats.brassMat);
  trayFrame.position.set(0, 0.556, 0);
  const trayVelvet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.41, 0.024, 0.23)), velvetMat);
  trayVelvet.position.set(0, 0.566, 0);

  group.add(tableTop, tableApron, lowerShelf, trayFrame, trayVelvet);

  // Dual crystal lighting rig: warm key specular glint + cool crystalline rim fill
  const crystalKeyLight = new THREE.PointLight(0xfff1d4, 0.58, 3.6, 2);
  crystalKeyLight.position.set(-0.32, 0.92, 0.36);
  const crystalFillLight = new THREE.PointLight(0x9ce2ff, 0.42, 3.2, 2);
  crystalFillLight.position.set(0.38, 0.72, 0.26);
  group.add(crystalKeyLight, crystalFillLight);

  // Volumetric 3D faceted rhombohedron solid geometry + glowing inner core + sharp facet edge wireframe
  const rhomboGeo = trackGeo(
    createRhombohedronCrystalGeometry(
      CRYSTAL_OUTER_HALF_W,
      CRYSTAL_OUTER_HALF_H,
      CRYSTAL_OUTER_HALF_D
    )
  );
  const innerCoreGeo = trackGeo(
    createInnerRhombohedronCoreGeometry(
      CRYSTAL_OUTER_HALF_W * 0.54,
      CRYSTAL_OUTER_HALF_H * 0.54,
      CRYSTAL_OUTER_HALF_D * 0.5
    )
  );
  const facetEdgesGeo = trackGeo(new THREE.EdgesGeometry(rhomboGeo, 6));

  // Small gilded crown cap & eyelet at the top apex of each crystal
  const crownCapGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.044, 4));
  const eyeletGeo = trackGeo(new THREE.TorusGeometry(0.02, 0.005, 5, 10));
  const bezelMat = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xe6c87a,
      emissive: 0x3b2c10,
      emissiveIntensity: 0.35,
      flatShading: true,
    })
  );

  // Small sparkling shimmer motes orbiting each crystal
  const moteGeo = trackGeo(new THREE.OctahedronGeometry(0.012, 0));

  interface CrystalInstance {
    townId: TownId;
    root: THREE.Group;
    gemMat: THREE.MeshLambertMaterial;
    coreMat: THREE.MeshLambertMaterial;
    edgeMat: THREE.LineBasicMaterial;
    coreMesh: THREE.Mesh;
    motes: THREE.Mesh[];
    repLevel: number;
  }

  const instances: CrystalInstance[] = [];

  ALL_REPUTATION_TOWN_IDS.forEach((townId) => {
    const theme = TOWN_CRYSTAL_THEMES[townId];
    const crystalRoot = new THREE.Group();

    // Primary faceted volumetric rhombohedron shell using lightweight flat-shaded Lambert material
    const gemMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: theme.gemColorHex,
        emissive: theme.emissiveHex,
        emissiveIntensity: 0.42,
        flatShading: true,
        transparent: true,
        opacity: 0.86,
      })
    );
    const gemMesh = new THREE.Mesh(rhomboGeo, gemMat);
    gemMesh.renderOrder = 2;
    crystalRoot.add(gemMesh);

    // Glowing inner faceted rhombohedron heart for volumetric crystalline depth
    const coreMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: theme.rimHex,
        emissive: theme.shimmerHex,
        emissiveIntensity: 0.85,
        flatShading: true,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    const coreMesh = new THREE.Mesh(innerCoreGeo, coreMat);
    coreMesh.renderOrder = 1;
    crystalRoot.add(coreMesh);

    // Crisp luminous crystal ridge highlights along all inclined facet edges
    const edgeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: theme.rimHex,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const facetEdges = new THREE.LineSegments(facetEdgesGeo, edgeMat);
    facetEdges.scale.setScalar(1.006);
    facetEdges.renderOrder = 3;
    crystalRoot.add(facetEdges);

    // Small gilded pinnacle cap + eyelet ring
    const crownCap = new THREE.Mesh(crownCapGeo, bezelMat);
    crownCap.position.set(0, CRYSTAL_OUTER_HALF_H - 0.008, 0);
    crownCap.rotation.y = Math.PI * 0.25;
    const eyelet = new THREE.Mesh(eyeletGeo, bezelMat);
    eyelet.position.set(0, CRYSTAL_OUTER_HALF_H + 0.024, 0);
    crystalRoot.add(crownCap, eyelet);

    // 2 delicate floating light motes orbiting the faceted crystal
    const motes: THREE.Mesh[] = [];
    const moteMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: theme.shimmerHex,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    for (let m = 0; m < 2; m++) {
      const mote = new THREE.Mesh(moteGeo, moteMat);
      crystalRoot.add(mote);
      motes.push(mote);
    }

    group.add(crystalRoot);
    instances.push({
      townId,
      root: crystalRoot,
      gemMat,
      coreMat,
      edgeMat,
      coreMesh,
      motes,
      repLevel: TOWN_REPUTATION_INITIAL / 100,
    });
  });

  // Generous invisible hit proxy covering the tray + resting crystals
  const hitProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.56, 0.44)), hitProxyMat);
  hitProxy.position.set(0, 0.72, 0.02);
  group.add(hitProxy);

  const applyPoses = (focusAmount: number, elapsedSec: number) => {
    const poses = computeTownCrystalPoses(focusAmount, elapsedSec);
    const clampedFocus = Math.max(0, Math.min(1, focusAmount));
    const showMotes = clampedFocus > 0.02;
    instances.forEach((inst, idx) => {
      const p = poses[inst.townId];
      inst.root.position.set(p.x, p.y, p.z);
      inst.root.rotation.set(p.rotX, p.rotY, p.rotZ);
      inst.root.scale.setScalar(p.scale);

      // Gentle opposing internal core spin & facet sparkle pulse
      const shimmerPulse = 0.5 + 0.5 * Math.sin(elapsedSec * 2.7 + idx * 2.1);
      const repGlow = 0.72 + inst.repLevel * 0.48;
      inst.gemMat.emissiveIntensity = (0.36 + clampedFocus * 0.34 + shimmerPulse * 0.18) * repGlow;
      inst.coreMat.emissiveIntensity = (0.65 + clampedFocus * 0.5 + shimmerPulse * 0.35) * repGlow;
      inst.edgeMat.opacity = 0.48 + clampedFocus * 0.32 + shimmerPulse * 0.16;
      inst.coreMesh.rotation.y = elapsedSec * (0.45 + idx * 0.12) * (idx % 2 === 0 ? 1 : -1);

      for (let mIdx = 0; mIdx < inst.motes.length; mIdx++) {
        const mote = inst.motes[mIdx];
        mote.visible = showMotes;
        if (!showMotes) continue;
        const angle = elapsedSec * (1.2 + mIdx * 0.45) + idx * 2.0 + mIdx * Math.PI;
        const radius = 0.21 + clampedFocus * 0.05;
        mote.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle * 1.3) * (0.16 + clampedFocus * 0.08),
          Math.sin(angle) * 0.09 + 0.05
        );
        const s = (0.45 + 0.55 * shimmerPulse) * (0.45 + clampedFocus * 0.65);
        mote.scale.setScalar(s);
      }
    });

    // Dynamic warm key + cool fill lights activate only when inspecting/focusing crystals
    if (clampedFocus <= 0.01) {
      crystalKeyLight.intensity = 0;
      crystalFillLight.intensity = 0;
      return;
    }

    const sweep = Math.sin(elapsedSec * 1.15) * 0.28;
    crystalKeyLight.position.set(
      -0.34 + sweep,
      0.86 + clampedFocus * 0.62,
      0.26 + clampedFocus * 0.68
    );
    crystalKeyLight.intensity = (0.54 + clampedFocus * 1.25 + Math.sin(elapsedSec * 2.9) * 0.1) * clampedFocus;

    crystalFillLight.position.set(
      0.38 - sweep * 0.8,
      0.7 + clampedFocus * 0.46,
      0.2 + clampedFocus * 0.62
    );
    crystalFillLight.intensity = (0.38 + clampedFocus * 0.85 + Math.cos(elapsedSec * 2.4) * 0.08) * clampedFocus;
  };

  // Initialize resting clustered poses
  applyPoses(0, 0);

  const syncReputation = (rep: TownReputationMap, _lang: GameLanguage) => {
    for (const inst of instances) {
      const pts = clampTownReputation(rep[inst.townId] ?? TOWN_REPUTATION_INITIAL);
      inst.repLevel = pts / 100;
    }
  };

  const getWorldFocusPose = (outCamPos: THREE.Vector3, outLookTarget: THREE.Vector3) => {
    group.updateWorldMatrix(true, false);
    // Target center of the 3 levitating 3D rhombohedron crystals
    outLookTarget.set(0, 1.27, 0.48).applyMatrix4(group.matrixWorld);
    // Camera framed closely so all 3 crystals are generously sized and readable
    outCamPos.set(0, 1.28, 1.44).applyMatrix4(group.matrixWorld);
  };

  const getProjectedScreenBounds = (
    camera: THREE.Camera,
    focusAmount: number
  ): TownCrystalScreenBounds[] => {
    const fadeOpacity = smoothstep01((focusAmount - 0.38) / 0.56);
    if (fadeOpacity <= 0.01) return [];

    group.updateWorldMatrix(true, true);
    camera.updateMatrixWorld();

    // Inset slightly (0.945) so crisp vector artwork & typography stay strictly inside the glowing 3D crystal edges
    const inset = 0.945;
    const hw = CRYSTAL_OUTER_HALF_W * inset;
    const hh = CRYSTAL_OUTER_HALF_H * inset;
    const results: TownCrystalScreenBounds[] = [];

    for (const inst of instances) {
      inst.root.updateMatrixWorld();
      _projTop.set(0, hh, 0).applyMatrix4(inst.root.matrixWorld).project(camera);
      _projRight.set(hw, 0, 0).applyMatrix4(inst.root.matrixWorld).project(camera);
      _projBottom.set(0, -hh, 0).applyMatrix4(inst.root.matrixWorld).project(camera);
      _projLeft.set(-hw, 0, 0).applyMatrix4(inst.root.matrixWorld).project(camera);

      const bounds = buildCrystalScreenBoundsFromNdcCorners(
        inst.townId,
        [_projTop, _projRight, _projBottom, _projLeft],
        fadeOpacity
      );
      if (bounds) results.push(bounds);
    }
    return results;
  };

  return {
    group,
    shrineLocalPos: new THREE.Vector3(
      CABIN_CRYSTAL_SHRINE_LOCAL.x,
      CABIN_CRYSTAL_SHRINE_LOCAL.y,
      CABIN_CRYSTAL_SHRINE_LOCAL.z
    ),
    syncReputation,
    updateAnimation: (_dt: number, elapsedSec: number, focusAmount: number) => {
      applyPoses(focusAmount, elapsedSec);
    },
    getWorldFocusPose,
    getProjectedScreenBounds,
    dispose: () => {
      // Geometries & materials are registered with trackGeo/trackMat
    },
  };
}
