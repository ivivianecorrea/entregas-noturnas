import * as THREE from 'three';
import type { Ps1MaterialSet } from './ps1Materials';

export const PROTAGONIST_HEIGHT = 1.64;
export const PROTAGONIST_CAP_RADIUS = 0.61;
export const PROTAGONIST_PENDANT_COUNT = 10;

export interface ProtagonistPoseInput {
  elapsed: number;
  walkDistance: number;
  horizontalSpeed: number;
  sprinting: boolean;
  crouching: boolean;
  turnDeltaYaw?: number;
}

export interface ProtagonistPoseResult {
  bodyOffsetY: number;
  torsoPitch: number;
  torsoRoll: number;
  headPitch: number;
  hatPitch: number;
  hatRoll: number;
  armLRotX: number;
  armRRotX: number;
  armSpreadZ: number;
  legLRotX: number;
  legRRotX: number;
  kneeLRotX: number;
  kneeRRotX: number;
  pendantSwingBase: number;
  pendantSideLean: number;
  stridePhase: number;
  moveWeight: number;
}

export function evaluateProtagonistPose(input: ProtagonistPoseInput): ProtagonistPoseResult {
  const speed = Math.max(0, input.horizontalSpeed);
  const moveWeight = Math.min(1, speed / 3.4);
  const sprintWeight = input.sprinting ? moveWeight : 0;
  const crouchW = input.crouching ? 1 : 0;

  // Stride cycle driven by distance traveled so feet sync with ground movement
  const strideFreq = input.sprinting ? 2.8 : 2.35;
  const stridePhase = input.walkDistance * strideFreq;
  const strideSin = Math.sin(stridePhase);
  const strideAbs = Math.abs(strideSin);

  const breath = Math.sin(input.elapsed * 2.15);
  const breathSlow = Math.cos(input.elapsed * 1.45);

  const idleBounce = breath * 0.014 * (1 - moveWeight * 0.5);
  const walkBounce = strideAbs * (0.036 + sprintWeight * 0.032) * moveWeight;
  const crouchDropY = -0.145 * crouchW;
  const bodyOffsetY = crouchDropY + idleBounce + walkBounce;

  // Model faces local -Z; legs hang along -Y so +X rotation swings a limb forward (-Z) and -X swings backward (+Z)
  const legAmp = (0.58 + sprintWeight * 0.36) * moveWeight * (1 - crouchW * 0.65);
  const legLRotX = strideSin * legAmp + 1.16 * crouchW;
  const legRRotX = -strideSin * legAmp + 1.16 * crouchW;

  // Knee bends backward (-X) on backswing/lift and deeply in a grounded crouch tuck
  const kneeSwingL = Math.max(0, -strideSin) * (0.55 + sprintWeight * 0.55) * moveWeight;
  const kneeSwingR = Math.max(0, strideSin) * (0.55 + sprintWeight * 0.55) * moveWeight;
  const kneeLRotX = -(kneeSwingL + 1.82 * crouchW);
  const kneeRRotX = -(kneeSwingR + 1.82 * crouchW);

  const armAmp = (0.48 + sprintWeight * 0.38) * moveWeight * (1 - crouchW * 0.45);
  const armLRotX = -strideSin * armAmp + breath * 0.03 + 0.30 * crouchW;
  const armRRotX = strideSin * armAmp - breath * 0.03 + 0.30 * crouchW;
  const armSpreadZ = 0.14 + 0.05 * sprintWeight + 0.12 * crouchW;

  // Notice: model faces local -Z, so leaning forward tilts +X negative? Wait: rotating around +X by positive tilts +Y toward +Z (backwards); negative X rotation tilts +Y toward -Z (forward)!
  const torsoPitch = -(0.04 * (1 + breath * 0.3) + 0.18 * sprintWeight + 0.14 * crouchW);
  const torsoRoll = strideSin * 0.045 * moveWeight;

  const headPitch = 0.05 * sprintWeight + 0.08 * crouchW;
  const hatPitch =
    breath * 0.025 +
    0.09 * sprintWeight +
    Math.cos(stridePhase * 2) * 0.035 * moveWeight;
  const turnLean = Math.max(-0.18, Math.min(0.18, (input.turnDeltaYaw ?? 0) * 1.4));
  const hatRoll = breathSlow * 0.022 + strideSin * 0.04 * moveWeight + turnLean;

  const pendantSwingBase = 0.06 + 0.24 * moveWeight + 0.22 * sprintWeight;
  const pendantSideLean = turnLean * 1.35;

  return {
    bodyOffsetY,
    torsoPitch,
    torsoRoll,
    headPitch,
    hatPitch,
    hatRoll,
    armLRotX,
    armRRotX,
    armSpreadZ,
    legLRotX,
    legRRotX,
    kneeLRotX,
    kneeRRotX,
    pendantSwingBase,
    pendantSideLean,
    stridePhase,
    moveWeight,
  };
}

export interface ProtagonistPendantSlot {
  pivot: THREE.Group;
  angle: number;
  phaseOffset: number;
  cordLen: number;
}

export interface ProtagonistModel {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  capGroup: THREE.Group;
  armLPivot: THREE.Group;
  armRPivot: THREE.Group;
  legLPivot: THREE.Group;
  legRPivot: THREE.Group;
  kneeLPivot: THREE.Group;
  kneeRPivot: THREE.Group;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  pendants: ProtagonistPendantSlot[];
  raincoatGroup: THREE.Group;
  raincoatSleeveL: THREE.Group;
  raincoatSleeveR: THREE.Group;
  mushroomCoatGroup: THREE.Group;
  mushroomSleeveL: THREE.Group;
  mushroomSleeveR: THREE.Group;
  syncEquipment: (wearingRaincoat: boolean, wearingMushroomCoat: boolean) => void;
  updatePose: (input: ProtagonistPoseInput) => void;
  dispose: () => void;
}

function createPixelTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  textures: THREE.Texture[],
  wrapS: THREE.Wrapping = THREE.RepeatWrapping,
  wrapT: THREE.Wrapping = THREE.ClampToEdgeWrapping
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.needsUpdate = true;
  textures.push(tex);
  return tex;
}

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Builds the 3D PS1 low-poly protagonist model inspired by the attached sprite sheet:
 * - Chubby rounded dark charcoal-black body with thinner arms/hands and legs/feet
 * - Two small 1-pixel glowing yellow eyes tucked under the cap shadow
 * - Huge crimson-red mushroom hat with cream spots & dangling rim orb pendants
 * - Wearable yellow raincoat & earthy mushroom coat overlays
 *
 * Facing convention: local -Z is forward (matches `rotation.y = body.yaw`).
 */
export function buildProtagonistModel(mats?: Ps1MaterialSet): ProtagonistModel {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const makeSurfaceMat = (
    params: THREE.MeshLambertMaterialParameters,
    affineScale = 0.55
  ): THREE.MeshLambertMaterial => {
    if (mats) {
      return mats.makeMat(params, { affineScale, snapScale: 0.72 });
    }
    return trackMat(new THREE.MeshLambertMaterial(params));
  };

  // 1. Procedural Pixel Textures (Crimson Spotted Mushroom Cap, Gills, Dark Body, Raincoat, Mushroom Coat)
  const capTex = createPixelTexture(
    64,
    32,
    (ctx, w, h) => {
      // Base crimson cap gradient (rich bright top -> shaded brim)
      for (let y = 0; y < h; y++) {
        const vNorm = y / (h - 1);
        for (let x = 0; x < w; x++) {
          const grain = hash2d(x, y, 42);
          let col = '#9c1c27';
          if (vNorm < 0.24) {
            col = grain > 0.55 ? '#c42c39' : '#b2222f';
          } else if (vNorm > 0.82) {
            col = grain > 0.4 ? '#6e1019' : '#7f141e';
          } else if (grain > 0.72) {
            col = '#b02430';
          } else if (grain < 0.22) {
            col = '#871620';
          }
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // Pale cream mushroom spots scattered organically across the huge cap
      const spots: Array<[number, number, number, number]> = [
        [8, 12, 3.6, 2.8],
        [20, 17, 4.2, 3.1],
        [34, 11, 3.4, 2.6],
        [46, 18, 4.4, 3.2],
        [57, 13, 3.2, 2.5],
        [13, 24, 3.0, 2.2],
        [28, 25, 2.8, 2.1],
        [40, 24, 2.9, 2.2],
        [53, 25, 2.7, 2.0],
        [24, 7, 2.8, 2.0],
        [50, 7, 2.6, 1.9],
      ];
      for (const [sx, sy, rx, ry] of spots) {
        const minX = Math.floor(sx - rx - 1);
        const maxX = Math.ceil(sx + rx + 1);
        const minY = Math.max(0, Math.floor(sy - ry - 1));
        const maxY = Math.min(h - 2, Math.ceil(sy + ry + 1));
        for (let py = minY; py <= maxY; py++) {
          for (let px = minX; px <= maxX; px++) {
            const wx = ((px % w) + w) % w;
            const dx = (px - sx) / rx;
            const dy = (py - sy) / ry;
            const d2 = dx * dx + dy * dy;
            if (d2 <= 1.0) {
              const rim = d2 > 0.65;
              ctx.fillStyle = rim ? '#d8c2a0' : '#f4e6cb';
              ctx.fillRect(wx, py, 1, 1);
            }
          }
        }
      }

      // Dark outer rim trim
      ctx.fillStyle = '#520b12';
      ctx.fillRect(0, h - 2, w, 2);
    },
    textures
  );

  const gillTex = createPixelTexture(
    48,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const rib = x % 3 === 0;
          const outer = y > h - 4;
          ctx.fillStyle = outer
            ? rib
              ? '#78343d'
              : '#5b222a'
            : rib
            ? '#9c676b'
            : '#4d2228';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const bodyTex = createPixelTexture(
    16,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const subtle = (x + y * 2) % 5 === 0;
          ctx.fillStyle = subtle ? '#1b1a24' : '#111018';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const raincoatTex = createPixelTexture(
    16,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const seam = x === 7 || x === 8 || y === 14;
          const sheen = (x + y) % 5 === 0;
          ctx.fillStyle = seam ? '#c78814' : sheen ? '#ffe359' : '#f2c12e';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const mushCoatTex = createPixelTexture(
    16,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const centerPlacket = x === 7 || x === 8;
          const hemTrim = y >= 14;
          const spot =
            (x === 3 && y === 5) ||
            (x === 12 && y === 4) ||
            (x === 4 && y === 11) ||
            (x === 11 && y === 10);
          const velvet = (x * 3 + y * 5) % 7 === 0;
          ctx.fillStyle = hemTrim
            ? '#6f5c3e'
            : centerPlacket
            ? '#43281d'
            : spot
            ? '#cfb794'
            : velvet
            ? '#683f2c'
            : '#543223';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const bodyMat = makeSurfaceMat({
    color: 0xffffff,
    map: bodyTex,
    emissive: 0x0d0c14,
    emissiveIntensity: 0.42,
  });

  const capMat = makeSurfaceMat({
    color: 0xffffff,
    map: capTex,
    emissive: 0x3b0b10,
    emissiveIntensity: 0.34,
  });

  const gillMat = makeSurfaceMat({
    color: 0xffffff,
    map: gillTex,
    emissive: 0x1d090d,
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });

  const pendantCordMat = makeSurfaceMat({
    color: 0x3d181e,
    emissive: 0x120609,
    emissiveIntensity: 0.3,
  });

  const pendantOrbMat = makeSurfaceMat({
    color: 0xe68478,
    emissive: 0x5c1820,
    emissiveIntensity: 0.55,
  });

  const eyeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe44d,
      toneMapped: false,
    })
  );

  const raincoatMat = makeSurfaceMat({
    color: 0xffffff,
    map: raincoatTex,
    emissive: 0x4d3808,
    emissiveIntensity: 0.45,
  });
  const raincoatTrimMat = makeSurfaceMat({ color: 0xb87614 });

  const mushCoatMat = makeSurfaceMat({
    color: 0xffffff,
    map: mushCoatTex,
    emissive: 0x2c180f,
    emissiveIntensity: 0.42,
  });
  const mushGillMat = makeSurfaceMat({
    color: 0xcab28e,
    emissive: 0x332818,
    emissiveIntensity: 0.3,
  });
  const mushCuffMat = makeSurfaceMat({ color: 0x6f5c3e });

  // 2. Scene Graph Hierarchy
  const group = new THREE.Group();
  group.name = 'protagonist_root';

  const bodyRoot = new THREE.Group();
  bodyRoot.name = 'protagonist_body_root';
  group.add(bodyRoot);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.34, 0);
  bodyRoot.add(torsoGroup);

  // Chubby rounded pear-like dark torso ("silhueta levemente arredondada ('fofa')")
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.16, 0.03),
    new THREE.Vector2(0.235, 0.13),
    new THREE.Vector2(0.242, 0.25),
    new THREE.Vector2(0.21, 0.39),
    new THREE.Vector2(0.155, 0.51),
    new THREE.Vector2(0.02, 0.55),
  ];
  const torsoMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(torsoProfile, 10)),
    bodyMat
  );
  torsoMesh.scale.set(1.04, 1.0, 0.94);
  torsoGroup.add(torsoMesh);

  // Rounded chibi head under mushroom shadow
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.52, 0);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.185, 10, 8)),
    bodyMat
  );
  headMesh.position.set(0, 0.12, -0.01);
  headMesh.scale.set(1.08, 0.94, 0.98);
  headGroup.add(headMesh);

  // Two small 1-pixel-style glowing yellow eyes facing local -Z
  const eyeGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.042, 0.022));
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.068, 0.115, -0.184);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.068, 0.115, -0.184);
  headGroup.add(eyeL, eyeR);

  // Giant Red Mushroom Hat (wide bell-conical cap + spotted dome + underside gills + 10 dangling pendants)
  const capGroup = new THREE.Group();
  capGroup.name = 'protagonist_mushroom_cap';
  capGroup.position.set(0, 0.21, 0.01);
  headGroup.add(capGroup);

  // Ordered bottom-to-top so Three.js LatheGeometry generates outward-facing normals and v=0 maps to the shaded brim
  const capProfile = [
    new THREE.Vector2(0.585, -0.015),
    new THREE.Vector2(PROTAGONIST_CAP_RADIUS, 0.015),
    new THREE.Vector2(0.575, 0.13),
    new THREE.Vector2(0.45, 0.27),
    new THREE.Vector2(0.29, 0.40),
    new THREE.Vector2(0.13, 0.51),
    new THREE.Vector2(0.015, 0.57),
  ];
  const capDome = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(capProfile, 14)),
    capMat
  );
  capDome.name = 'protagonist_cap_dome';
  capDome.scale.set(1.02, 1.0, 0.98);
  capGroup.add(capDome);

  // Concave underside gills canopy
  const gillProfile = [
    new THREE.Vector2(0.14, 0.05),
    new THREE.Vector2(0.32, 0.035),
    new THREE.Vector2(0.50, 0.01),
    new THREE.Vector2(0.585, -0.015),
  ];
  const gillCanopy = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(gillProfile, 14)),
    gillMat
  );
  gillCanopy.scale.set(1.02, 1.0, 0.98);
  capGroup.add(gillCanopy);

  // 10 Hanging Orb Pendants suspended from the outer rim
  const pendants: ProtagonistPendantSlot[] = [];
  const pendantBeadGeo = trackGeo(new THREE.OctahedronGeometry(0.034, 0));
  for (let i = 0; i < PROTAGONIST_PENDANT_COUNT; i++) {
    const angle = (i / PROTAGONIST_PENDANT_COUNT) * Math.PI * 2 + 0.18;
    const rimR = 0.565;
    const cordLen = 0.13 + (i % 3) * 0.034;

    const pivot = new THREE.Group();
    pivot.position.set(
      Math.cos(angle) * rimR * 1.01,
      -0.005,
      Math.sin(angle) * rimR * 0.97
    );

    const cord = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.007, 0.007, cordLen, 4)),
      pendantCordMat
    );
    cord.position.y = -cordLen * 0.5;

    const orb = new THREE.Mesh(pendantBeadGeo, pendantOrbMat);
    orb.position.y = -cordLen - 0.022;
    orb.scale.set(1.0, 1.15, 1.0);

    pivot.add(cord, orb);
    capGroup.add(pivot);
    pendants.push({
      pivot,
      angle,
      phaseOffset: i * 0.87,
      cordLen,
    });
  }

  // Thinner Arms & Small Hands
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.215, 0.43, -0.01);
    const upper = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.038, 0.031, 0.31, 6)),
      bodyMat
    );
    upper.position.y = -0.155;
    const hand = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.042, 6, 5)),
      bodyMat
    );
    hand.position.y = -0.32;
    hand.scale.set(0.95, 1.1, 0.95);
    pivot.add(upper, hand);
    torsoGroup.add(pivot);
    return pivot;
  };
  const armLPivot = buildArm(-1);
  const armRPivot = buildArm(1);

  // Thinner Legs & Small Feet (hip at bodyRoot y = 0.36 -> foot sole at y = 0)
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, 0.36, 0.0);

    const thigh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.046, 0.038, 0.18, 6)),
      bodyMat
    );
    thigh.position.y = -0.09;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.175, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.037, 0.031, 0.15, 6)),
      bodyMat
    );
    shin.position.y = -0.075;

    const foot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.076, 0.048, 0.128)),
      bodyMat
    );
    foot.position.set(0, -0.16, -0.025);
    knee.add(shin, foot);

    bodyRoot.add(hip);
    return { hip, knee };
  };
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // 3. Wearable Coat Overlays (attached to torso & arms so they move 1:1 with character poses!)
  // A. Yellow Oilskin Raincoat
  const raincoatGroup = new THREE.Group();
  raincoatGroup.name = 'protagonist_raincoat';
  raincoatGroup.visible = false;

  const rcSkirt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.185, 0.275, 0.56, 10)),
    raincoatMat
  );
  rcSkirt.position.set(0, 0.25, 0.0);
  rcSkirt.scale.set(1.06, 1.0, 0.96);

  const rcShoulders = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.41, 0.13, 0.26)),
    raincoatMat
  );
  rcShoulders.position.set(0, 0.45, 0.0);

  const rcCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.06, 8)),
    raincoatTrimMat
  );
  rcCollar.position.set(0, 0.525, 0.0);

  const rcBackHood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.15, 0.12)),
    raincoatMat
  );
  rcBackHood.position.set(0, 0.49, 0.16);
  rcBackHood.rotation.x = 0.28;

  raincoatGroup.add(rcSkirt, rcShoulders, rcCollar, rcBackHood);
  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.034, 0.034, 0.032)),
      raincoatTrimMat
    );
    btn.position.set(0, 0.39 - b * 0.125, -0.22 - b * 0.015);
    raincoatGroup.add(btn);
  }
  torsoGroup.add(raincoatGroup);

  const buildRaincoatSleeve = (): THREE.Group => {
    const g = new THREE.Group();
    g.visible = false;
    const sleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.26, 6)),
      raincoatMat
    );
    sleeve.position.y = -0.13;
    const cuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.069, 0.069, 0.036, 6)),
      raincoatTrimMat
    );
    cuff.position.y = -0.255;
    g.add(sleeve, cuff);
    return g;
  };
  const raincoatSleeveL = buildRaincoatSleeve();
  const raincoatSleeveR = buildRaincoatSleeve();
  armLPivot.add(raincoatSleeveL);
  armRPivot.add(raincoatSleeveR);

  // B. Earthy Spotted Mushroom Coat
  const mushroomCoatGroup = new THREE.Group();
  mushroomCoatGroup.name = 'protagonist_mushroom_coat';
  mushroomCoatGroup.visible = false;

  const mcSkirt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.185, 0.285, 0.57, 10)),
    mushCoatMat
  );
  mcSkirt.position.set(0, 0.245, 0.0);
  mcSkirt.scale.set(1.07, 1.0, 0.97);

  const mcShoulders = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.41, 0.12, 0.26)),
    mushCoatMat
  );
  mcShoulders.position.set(0, 0.45, 0.0);

  const mcGillCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.27, 0.065, 10)),
    mushGillMat
  );
  mcGillCollar.position.set(0, 0.52, 0.0);

  const mcBackMantle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 0.14, 8)),
    mushCoatMat
  );
  mcBackMantle.position.set(0, 0.46, 0.11);
  mcBackMantle.rotation.x = 0.25;

  mushroomCoatGroup.add(mcSkirt, mcShoulders, mcGillCollar, mcBackMantle);
  for (let b = 0; b < 3; b++) {
    const toggle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.032, 0.032)),
      mushGillMat
    );
    toggle.position.set(0, 0.39 - b * 0.125, -0.225 - b * 0.015);
    mushroomCoatGroup.add(toggle);
  }
  torsoGroup.add(mushroomCoatGroup);

  const buildMushroomSleeve = (): THREE.Group => {
    const g = new THREE.Group();
    g.visible = false;
    const sleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.25, 6)),
      mushCoatMat
    );
    sleeve.position.y = -0.125;
    const cuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.052, 6)),
      mushCuffMat
    );
    cuff.position.y = -0.245;
    g.add(sleeve, cuff);
    return g;
  };
  const mushroomSleeveL = buildMushroomSleeve();
  const mushroomSleeveR = buildMushroomSleeve();
  armLPivot.add(mushroomSleeveL);
  armRPivot.add(mushroomSleeveR);

  const syncEquipment = (wearingRaincoat: boolean, wearingMushroomCoat: boolean) => {
    const showRain = Boolean(wearingRaincoat);
    const showMush = Boolean(wearingMushroomCoat) && !showRain;
    raincoatGroup.visible = showRain;
    raincoatSleeveL.visible = showRain;
    raincoatSleeveR.visible = showRain;
    mushroomCoatGroup.visible = showMush;
    mushroomSleeveL.visible = showMush;
    mushroomSleeveR.visible = showMush;
  };

  const updatePose = (input: ProtagonistPoseInput) => {
    const pose = evaluateProtagonistPose(input);
    bodyRoot.position.y = pose.bodyOffsetY;
    torsoGroup.rotation.set(pose.torsoPitch, 0, pose.torsoRoll);
    headGroup.rotation.set(pose.headPitch, 0, 0);
    capGroup.rotation.set(pose.hatPitch, 0, pose.hatRoll);

    armLPivot.rotation.set(pose.armLRotX, 0, -pose.armSpreadZ);
    armRPivot.rotation.set(pose.armRRotX, 0, pose.armSpreadZ);

    legL.hip.rotation.set(pose.legLRotX, 0, 0);
    legR.hip.rotation.set(pose.legRRotX, 0, 0);
    legL.knee.rotation.set(pose.kneeLRotX, 0, 0);
    legR.knee.rotation.set(pose.kneeRRotX, 0, 0);

    for (let i = 0; i < pendants.length; i++) {
      const p = pendants[i];
      const swayA = Math.sin(input.elapsed * 2.6 + p.phaseOffset) * pose.pendantSwingBase;
      const swayB = Math.cos(pose.stridePhase + p.phaseOffset) * 0.16 * pose.moveWeight;
      p.pivot.rotation.set(
        swayA * Math.sin(p.angle) + swayB * 0.65,
        0,
        swayA * Math.cos(p.angle) + pose.pendantSideLean
      );
    }
  };

  return {
    group,
    bodyRoot,
    torsoGroup,
    headGroup,
    capGroup,
    armLPivot,
    armRPivot,
    legLPivot: legL.hip,
    legRPivot: legR.hip,
    kneeLPivot: legL.knee,
    kneeRPivot: legR.knee,
    eyeL,
    eyeR,
    pendants,
    raincoatGroup,
    raincoatSleeveL,
    raincoatSleeveR,
    mushroomCoatGroup,
    mushroomSleeveL,
    mushroomSleeveR,
    syncEquipment,
    updatePose,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
