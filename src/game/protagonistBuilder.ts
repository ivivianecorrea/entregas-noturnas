import * as THREE from 'three';
import type { Ps1MaterialSet, Ps1ShaderOptions } from './ps1Materials';
import {
  buildWizardMushroomHat,
  WIZARD_HAT_BASE_Y,
  WIZARD_HAT_CAP_RADIUS,
  WIZARD_HAT_PEAK_Y,
  WIZARD_HAT_PENDANT_COUNT,
  type HatGemGlowParams,
  type ProtagonistAccentVariant,
  type ProtagonistPendantKind,
  type ProtagonistPendantSlot,
} from './protagonistHatBuilder';
import {
  buildProtagonistHeldItemRig,
  type ProtagonistHeldItemKind,
  type ProtagonistHeldItemState,
} from './protagonistHeldItems';
import { computeFirstPersonAvatarOffsets } from './cameraPerspective';
import {
  DEFAULT_BODY_COLOR_ID,
  DEFAULT_HAT_COLOR_ID,
  getBodyColorPreset,
  type BodyColorId,
  type HatColorId,
  type PlayerAppearance,
} from './playerAppearance';

export type { ProtagonistAccentVariant, ProtagonistPendantKind, ProtagonistPendantSlot };
export type { ProtagonistHeldItemKind, ProtagonistHeldItemState };
export {
  evalWizardHatCenterline,
  evalWizardHatNormal,
  evalWizardHatSurface,
} from './protagonistHatBuilder';

// Compact, true-to-reference faceted low-poly PS1 chibi proportions:
// - Short sculpted thighs/shins & defined wedge feet (0.00..0.30m — kept unchanged)
// - Slightly elongated, softly plump pear-shaped torso (0.275..0.895m)
// - Big rounded, quad-faceted chibi head (0.867..1.352m)
// - Two glowing pixel-oval yellow eyes on the lower half of the front face (1.08m, matching PLAYER_EYE_HEIGHT)
// - Wizard-mushroom hat seated snugly low on the forehead (1.080..1.635m), close above eyes without blocking them
export const PROTAGONIST_TORSO_BASE_Y = 0.275;
export const PROTAGONIST_HEAD_BASE_Y = 0.600;
export const PROTAGONIST_HEAD_CENTER_Y = 0.240;
export const PROTAGONIST_HEAD_RADII = { x: 0.258, y: 0.248, z: 0.242 } as const;

export const PROTAGONIST_EYE_HEIGHT = 1.08;
const PROTAGONIST_EYE_LOCAL_Y =
  PROTAGONIST_EYE_HEIGHT - PROTAGONIST_TORSO_BASE_Y - PROTAGONIST_HEAD_BASE_Y; // 0.205m
export const PROTAGONIST_CAP_BASE_Y = WIZARD_HAT_BASE_Y; // 0.205m -> world 1.080m (snugger low hat fit)
const PROTAGONIST_CAP_PEAK_Y = WIZARD_HAT_PEAK_Y; // 0.555m

export const PROTAGONIST_HEIGHT =
  PROTAGONIST_TORSO_BASE_Y +
  PROTAGONIST_HEAD_BASE_Y +
  PROTAGONIST_CAP_BASE_Y +
  PROTAGONIST_CAP_PEAK_Y; // 1.635m
export const PROTAGONIST_CAP_RADIUS = WIZARD_HAT_CAP_RADIUS; // 0.66m
export const PROTAGONIST_PENDANT_COUNT = WIZARD_HAT_PENDANT_COUNT; // 13
export const PROTAGONIST_BELT_ITEM_COUNT = 5;

export const PROTAGONIST_TORSO_SCALE = { x: 1.00, z: 0.88 } as const;
export const PROTAGONIST_BELT_Y = 0.210;

export const PROTAGONIST_TORSO_SEGMENTS = 8;
export const PROTAGONIST_FLAT_FACE_COS = Math.cos(Math.PI / PROTAGONIST_TORSO_SEGMENTS);

const LEG_HIP_Y = 0.345;
const LEG_THIGH_LEN = 0.155;
const LEG_ANKLE_LEN = 0.158;
const LEG_FOOT_H = 0.064; // 0.345 - 0.155 - 0.158 - 0.032 === 0.000 exact standing sole height

const ARM_PIVOT_Y = 0.490;
const ARM_PIVOT_Z = -0.002;
const ARM_X_BARE = 0.158;
const ARM_X_RAINCOAT = 0.228;
const ARM_X_MUSHROOM = 0.238;

const PACK_CENTER_Y = 0.395;
const PACK_TILT_X = -0.15;
const PACK_Z_BARE = 0.148;
const PACK_Z_RAINCOAT = 0.190;
const PACK_Z_MUSHROOM = 0.198;

// Ordered bottom-to-top for outward-facing normals.
// Slightly elongated, softly plump pear/bell torso with crisp crotch V-pinch and narrow sloped shoulders.
const TORSO_PROFILE_PTS: ReadonlyArray<readonly [number, number]> = [
  [0.018, 0.000], // crisp V-wedge crotch pinch (seamless with unchanged legs)
  [0.106, 0.056], // deep-shaded lower pelvis bevel enclosing thigh sockets
  [0.174, 0.148], // faceted lower hip/belly crease
  [0.186, 0.265], // softly plump/rounded belly peak
  [0.170, 0.395], // compact rounded chest
  [0.142, 0.505], // narrow cute sloped shoulders
  [0.096, 0.578], // crisp narrow neck transition under overhanging chibi head
  [0.040, 0.620], // tucked top inside head socket
];

// Gentle forward belly curve (toward -Z) shared consistently by torso, belt, and both coats
function evalTorsoBellyOffsetZ(y: number): number {
  const bellyEnv = Math.max(0, 1 - Math.pow((y - 0.255) / 0.215, 2));
  return -0.011 * bellyEnv * bellyEnv;
}

const RAINCOAT_PROFILE_PTS: ReadonlyArray<readonly [number, number]> = [
  [0.250, -0.018],
  [0.244, 0.056],
  [0.236, 0.148],
  [0.234, 0.265],
  [0.220, 0.395],
  [0.194, 0.505],
  [0.148, 0.578],
  [0.110, 0.608],
];

const MUSHROOM_COAT_PROFILE_PTS: ReadonlyArray<readonly [number, number]> = [
  [0.262, -0.032],
  [0.254, 0.056],
  [0.246, 0.148],
  [0.244, 0.265],
  [0.230, 0.395],
  [0.202, 0.505],
  [0.156, 0.578],
  [0.118, 0.608],
];

export type ProtagonistCoatLayer = 'torso' | 'raincoat' | 'mushroom';

function sampleProfile(
  pts: ReadonlyArray<readonly [number, number]>,
  y: number
): number {
  if (y <= pts[0][1]) return pts[0][0];
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i];
    const [r1, y1] = pts[i + 1];
    if (y <= y1) {
      const t = (y - y0) / (y1 - y0);
      return r0 + (r1 - r0) * t;
    }
  }
  return pts[pts.length - 1][0];
}

export function sampleProtagonistSurfaceRadius(
  layer: ProtagonistCoatLayer,
  torsoLocalY: number
): number {
  if (layer === 'raincoat') return sampleProfile(RAINCOAT_PROFILE_PTS, torsoLocalY);
  if (layer === 'mushroom') return sampleProfile(MUSHROOM_COAT_PROFILE_PTS, torsoLocalY);
  return sampleProfile(TORSO_PROFILE_PTS, torsoLocalY);
}

/**
 * Exact local Z of the flat front (-Z) or back (+Z) faceted torso/coat panel at height `torsoLocalY`,
 * accounting for the half-segment octagonal rotation and the subtle rounded belly bulge.
 */
export function sampleProtagonistFlatPanelZ(
  layer: ProtagonistCoatLayer,
  torsoLocalY: number,
  side: 'front' | 'back'
): number {
  const r = sampleProtagonistSurfaceRadius(layer, torsoLocalY);
  const halfDepth = r * PROTAGONIST_TORSO_SCALE.z * PROTAGONIST_FLAT_FACE_COS;
  const bellyZ = evalTorsoBellyOffsetZ(torsoLocalY);
  return side === 'front' ? bellyZ - halfDepth : bellyZ * 0.35 + halfDepth;
}

export interface ProtagonistPoseInput {
  elapsed: number;
  walkDistance: number;
  horizontalSpeed: number;
  sprinting: boolean;
  crouching: boolean;
  crouchAmount?: number;
  wearingCoat?: boolean;
  turnDeltaYaw?: number;
  grounded?: boolean;
  verticalVelocity?: number;
  jumpAnticipation?: number;
  landingImpact?: number;
  airborneLegParity?: 1 | -1;
  mounted?: boolean;
  mountKind?: 'none' | 'dragonfly' | 'giant_frog';
  heldItem?: ProtagonistHeldItemKind;
  pourProgress?: number;
}

export interface ProtagonistPoseResult {
  bodyOffsetY: number;
  torsoSquashY: number;
  torsoSquashXZ: number;
  torsoPitch: number;
  torsoRoll: number;
  torsoYaw: number;
  headPitch: number;
  headRoll: number;
  hatPitch: number;
  hatRoll: number;
  armLRotX: number;
  armRRotX: number;
  armSpreadZ: number;
  armSpreadZL: number;
  armSpreadZR: number;
  elbowLRotX: number;
  elbowRRotX: number;
  elbowSpreadZ: number;
  legLRotX: number;
  legRRotX: number;
  legTurnoutY: number;
  legSpreadZ: number;
  kneeLRotX: number;
  kneeRRotX: number;
  ankleLRotX: number;
  ankleRRotX: number;
  ankleCrouchRotX: number;
  pendantSwingBase: number;
  pendantSideLean: number;
  pendantAirFlare: number;
  beltItemSwingBase: number;
  stridePhase: number;
  moveWeight: number;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function evaluateProtagonistPose(input: ProtagonistPoseInput): ProtagonistPoseResult {
  const speed = Math.max(0, input.horizontalSpeed);
  const moveWeight = Math.min(1, speed / 3.2);
  const sprintWeight = input.sprinting ? moveWeight : 0;
  const crouchW =
    input.crouchAmount !== undefined
      ? clamp01(input.crouchAmount)
      : input.crouching
      ? 1
      : 0;

  const grounded = input.grounded ?? true;
  const vy = input.verticalVelocity ?? 0;
  const prepW = clamp01(input.jumpAnticipation ?? 0);
  const landW = grounded ? clamp01(input.landingImpact ?? 0) : 0;
  const airW = grounded ? 0 : 1;
  const parity = input.airborneLegParity === -1 ? -1 : 1;

  // Smoothly blend PULANDO (JUMP) across Preparação -> Subida -> Ápice -> Queda -> Pouso
  const airBlendW = airW * (1 - prepW);
  const subidaW = airBlendW * smoothstep01(1.1, 4.0, vy);
  const quedaW = airBlendW * smoothstep01(-1.1, -4.0, vy);
  const apexW = Math.max(0, airBlendW - subidaW - quedaW);

  // Compact, charming chibi stride + shorter sneaky step while crouched
  const strideFreq = input.sprinting ? 3.55 : 2.95 - 0.35 * crouchW;
  const stridePhase = input.walkDistance * strideFreq;
  const strideSin = Math.sin(stridePhase);
  const strideAbs = Math.abs(strideSin);

  const breath = Math.sin(input.elapsed * 2.2);
  const breathSlow = Math.cos(input.elapsed * 1.45);

  const groundFactor = Math.max(0, 1 - airW * 0.9 - prepW * 0.85);
  const idleBounce = breath * 0.007 * (1 - moveWeight * 0.55) * groundFactor;
  const crouchWalkDamp = 1 - crouchW * 0.72;
  const walkBounce =
    strideAbs * (0.022 + sprintWeight * 0.018) * moveWeight * crouchWalkDamp * groundFactor;

  // Base crouch squat (AGACHANDO) + jump launch prep (PREPARAÇÃO) + soft landing cushion (POUSO)
  const effectiveCrouchW = crouchW * (1 - airW * 0.65);
  const crouchThigh = 1.08 * effectiveCrouchW;
  const crouchKnee = -2.02 * effectiveCrouchW;

  const prepThigh = 0.66 * prepW;
  const prepKnee = -1.32 * prepW;

  const landThigh = 0.42 * landW * (1 - crouchW * 0.75);
  const landKnee = -0.84 * landW * (1 - crouchW * 0.75);

  // Airborne leg poses for Subida (extended down), Ápice (one tucked knee), Queda (ready to land)
  const apexBentThigh = 0.62;
  const apexBentKnee = -1.28;
  const apexHangThigh = 0.06;
  const apexHangKnee = -0.32;
  const apexThighL = parity > 0 ? apexBentThigh : apexHangThigh;
  const apexThighR = parity > 0 ? apexHangThigh : apexBentThigh;
  const apexKneeL = parity > 0 ? apexBentKnee : apexHangKnee;
  const apexKneeR = parity > 0 ? apexHangKnee : apexBentKnee;

  const subidaThighL = -0.06 * parity;
  const subidaThighR = 0.08 * parity;
  const subidaKneeL = -0.10;
  const subidaKneeR = -0.18;

  const quedaThighL = 0.22;
  const quedaThighR = 0.14;
  const quedaKneeL = -0.46;
  const quedaKneeR = -0.34;

  // Walking stride damped cleanly when crouching (sneaky walk) or airborne
  const legAmp =
    (0.58 + sprintWeight * 0.28) *
    moveWeight *
    (1 - crouchW * 0.64) *
    (1 - airW) *
    (1 - prepW * 0.85);
  const swingKneeAmp =
    (0.48 + sprintWeight * 0.34) *
    moveWeight *
    (1 - crouchW * 0.58) *
    (1 - airW) *
    (1 - prepW * 0.85);
  const kneeSwingL = Math.max(0, -strideSin) * swingKneeAmp;
  const kneeSwingR = Math.max(0, strideSin) * swingKneeAmp;

  const baseSquatThigh = crouchThigh + prepThigh + landThigh;
  const baseSquatKnee = crouchKnee + prepKnee + landKnee;

  const legLRotX =
    strideSin * legAmp +
    baseSquatThigh * (1 - airW) +
    subidaThighL * subidaW +
    apexThighL * apexW +
    quedaThighL * quedaW;
  const legRRotX =
    -strideSin * legAmp +
    baseSquatThigh * (1 - airW) +
    subidaThighR * subidaW +
    apexThighR * apexW +
    quedaThighR * quedaW;

  const kneeLRotX =
    -kneeSwingL +
    baseSquatKnee * (1 - airW) +
    subidaKneeL * subidaW +
    apexKneeL * apexW +
    quedaKneeL * quedaW;
  const kneeRRotX =
    -kneeSwingR +
    baseSquatKnee * (1 - airW) +
    subidaKneeR * subidaW +
    apexKneeR * apexW +
    quedaKneeR * quedaW;

  // Turnout & slight outward hip splay matching AGACHANDO FRENTE / TRÁS without altering flat sole height
  const legTurnoutY = 0.32 * effectiveCrouchW + 0.08 * prepW + 0.06 * landW;
  const legSpreadZ = 0.04 * effectiveCrouchW + 0.04 * apexW + 0.03 * prepW;

  // Exact analytical vertical offset keeping grounded foot soles flush at y = 0 across crouch, prep, and landing
  const squatSoleY =
    LEG_HIP_Y -
    LEG_THIGH_LEN * Math.cos(baseSquatThigh) * Math.cos(legSpreadZ) -
    LEG_ANKLE_LEN * Math.cos(baseSquatThigh + baseSquatKnee) * Math.cos(legSpreadZ) -
    LEG_FOOT_H * 0.5;
  const groundDropY = -squatSoleY * (1 - airW);
  const airBodyLift = 0.015 * subidaW + 0.025 * apexW;
  const bodyOffsetY = groundDropY + airBodyLift + idleBounce + walkBounce;

  const ankleGroundedRotX = -(baseSquatThigh + baseSquatKnee);
  const ankleAirLRotX = -0.24 * subidaW - 0.18 * apexW - 0.12 * quedaW;
  const ankleAirRRotX = -0.24 * subidaW - 0.22 * apexW - 0.10 * quedaW;
  const ankleLRotX = ankleGroundedRotX * (1 - airW) + ankleAirLRotX;
  const ankleRRotX = ankleGroundedRotX * (1 - airW) + ankleAirRRotX;

  const torsoSquashY =
    1 -
    0.13 * effectiveCrouchW -
    0.09 * prepW -
    0.10 * landW * (1 - crouchW * 0.6) +
    0.045 * subidaW;
  const torsoSquashXZ =
    1 + 0.06 * effectiveCrouchW + 0.04 * prepW + 0.05 * landW - 0.02 * subidaW;

  // Arms: standing swing -> crouch forward/inward resting near knees -> 4-phase jump poses
  const armAmp =
    (0.46 + sprintWeight * 0.28) *
    moveWeight *
    (1 - crouchW * 0.78) *
    (1 - airW) *
    (1 - prepW * 0.9);
  const crouchArmX = 0.44 * effectiveCrouchW;
  const crouchElbowX = 0.28 * effectiveCrouchW;
  const jumpArmX =
    -0.82 * prepW +
    0.26 * subidaW +
    0.16 * apexW +
    0.22 * quedaW -
    0.14 * landW * (1 - crouchW);
  const armLRotX =
    -strideSin * armAmp +
    breath * 0.024 * groundFactor +
    crouchArmX * (1 - airW) +
    jumpArmX;
  const armRRotX =
    strideSin * armAmp -
    breath * 0.024 * groundFactor +
    crouchArmX * (1 - airW) +
    jumpArmX;

  const coat = Boolean(input.wearingCoat);
  const baseSpread = coat ? 0.44 : 0.38;
  const subidaSpread = coat ? 1.54 : 1.62;
  const crouchArmSpreadDelta = coat ? 0.02 : -0.02;
  const armSpreadZ =
    baseSpread +
    0.045 * sprintWeight * (1 - airW) +
    crouchArmSpreadDelta * effectiveCrouchW * (1 - airW) +
    0.04 * prepW +
    (subidaSpread - baseSpread) * subidaW +
    (1.28 - baseSpread) * apexW +
    (0.56 - baseSpread) * quedaW +
    0.09 * landW;

  const crouchElbowSpread = coat ? -0.18 : -0.24;
  const elbowLRotX =
    0.06 * moveWeight * (1 - airW) +
    crouchElbowX * (1 - airW) +
    0.32 * prepW +
    0.18 * subidaW +
    0.24 * apexW +
    0.36 * quedaW +
    0.16 * landW;
  const elbowRRotX = elbowLRotX;
  const elbowSpreadZ =
    crouchElbowSpread * effectiveCrouchW * (1 - airW) +
    0.04 * prepW +
    0.44 * subidaW +
    0.08 * apexW +
    0.04 * quedaW;

  // Torso pitch & roll: zero static lean in neutral idle so standing yellow eyes align strictly at 1.08m
  const torsoPitch = -(
    breath * 0.010 * groundFactor +
    0.06 * moveWeight * (1 - airW) +
    0.13 * sprintWeight * (1 - airW) +
    0.31 * effectiveCrouchW +
    0.24 * prepW -
    0.05 * subidaW +
    0.04 * apexW +
    0.09 * quedaW +
    0.12 * landW * (1 - crouchW * 0.65)
  );
  const torsoRoll = strideSin * 0.052 * moveWeight * (1 - crouchW * 0.45) * (1 - airW);
  const torsoYaw = -strideSin * 0.045 * moveWeight * (1 - crouchW * 0.45) * (1 - airW);

  const headPitch =
    0.03 * moveWeight * (1 - airW) +
    0.05 * sprintWeight * (1 - airW) +
    0.25 * effectiveCrouchW +
    0.16 * prepW +
    0.02 * subidaW +
    0.04 * apexW +
    0.07 * quedaW +
    0.08 * landW * (1 - crouchW * 0.6);
  const headRoll = -torsoRoll * 0.42;
  const hatPitch =
    breath * 0.022 +
    0.075 * sprintWeight * (1 - airW) +
    Math.cos(stridePhase * 2) * 0.032 * moveWeight * (1 - crouchW * 0.5) * (1 - airW) -
    0.03 * effectiveCrouchW +
    0.06 * prepW -
    0.06 * subidaW +
    0.03 * apexW +
    0.05 * quedaW +
    0.10 * landW;
  const turnLean = Math.max(-0.18, Math.min(0.18, (input.turnDeltaYaw ?? 0) * 1.4));
  const hatRoll = breathSlow * 0.018 + strideSin * 0.044 * moveWeight * (1 - airW) + turnLean;

  const pendantSwingBase =
    0.05 +
    0.22 * moveWeight * (1 - crouchW * 0.45) +
    0.20 * sprintWeight +
    0.14 * airW +
    0.24 * landW;
  const pendantSideLean = turnLean * 1.25;
  const pendantAirFlare =
    0.05 * prepW + 0.14 * subidaW + 0.10 * apexW + 0.22 * quedaW + 0.24 * landW + 0.04 * effectiveCrouchW;
  const beltItemSwingBase =
    0.04 + 0.20 * moveWeight * (1 - crouchW * 0.45) + 0.18 * sprintWeight + 0.16 * airW + 0.20 * landW;

  const isMounted = Boolean(input.mounted);
  const heldItem: ProtagonistHeldItemKind = input.heldItem ?? 'none';
  const holdingLeftHandItem = !isMounted && heldItem !== 'none';
  const holdingParcelBox = holdingLeftHandItem && heldItem === 'parcel_box';
  const holdingPolaroid = holdingLeftHandItem && heldItem === 'polaroid_camera';
  const pourWave =
    holdingLeftHandItem && (heldItem === 'watering_can' || heldItem === 'water_bucket')
      ? Math.sin(clamp01(input.pourProgress ?? 0) * Math.PI)
      : 0;

  let finalLegLRotX = legLRotX;
  let finalLegRRotX = legRRotX;
  let finalKneeLRotX = kneeLRotX;
  let finalKneeRRotX = kneeRRotX;
  let finalAnkleLRotX = ankleLRotX;
  let finalAnkleRRotX = ankleRRotX;
  let finalLegTurnoutY = legTurnoutY;
  let finalLegSpreadZ = legSpreadZ;
  let finalBodyOffsetY = bodyOffsetY;

  let finalArmLRotX = armLRotX;
  let finalArmRRotX = armRRotX;
  let armSpreadZL = armSpreadZ;
  let armSpreadZR = armSpreadZ;
  let finalElbowLRotX = elbowLRotX;
  let finalElbowRRotX = elbowRRotX;
  let finalTorsoPitch = torsoPitch;

  let finalHeadPitch = headPitch;
  let finalTorsoRoll = torsoRoll;

  if (isMounted) {
    const isFrog = input.mountKind === 'giant_frog';
    finalBodyOffsetY = -0.055 + breath * 0.008;
    // True seated straddle: thighs forward, knees bent down around saddle flanks, feet relaxed
    finalLegLRotX = isFrog ? 1.02 : 0.96;
    finalLegRRotX = isFrog ? 1.02 : 0.96;
    finalKneeLRotX = isFrog ? -1.28 : -1.24;
    finalKneeRRotX = isFrog ? -1.28 : -1.24;
    finalAnkleLRotX = -0.18;
    finalAnkleRRotX = -0.18;
    finalLegTurnoutY = isFrog ? 0.34 : 0.28;
    finalLegSpreadZ = isFrog ? 0.58 : 0.44;
    finalTorsoPitch = -0.14 - 0.08 * moveWeight;
    finalTorsoRoll = -turnLean * 0.45;
    finalHeadPitch = 0.12 + 0.04 * moveWeight;
    const reinBob = Math.sin(input.elapsed * 4.5) * 0.016;
    // Reach forward & slightly inward so mitten palms meet the stretched reins firmly
    finalArmLRotX = 0.78 + 0.06 * moveWeight + reinBob;
    finalArmRRotX = 0.78 + 0.06 * moveWeight - reinBob;
    finalElbowLRotX = 0.54;
    finalElbowRRotX = 0.54;
    armSpreadZL = isFrog ? (coat ? 0.34 : 0.28) : coat ? 0.28 : 0.22;
    armSpreadZR = isFrog ? (coat ? 0.34 : 0.28) : coat ? 0.28 : 0.22;
  } else if (holdingParcelBox) {
    const walkCradle = Math.cos(stridePhase * 2) * 0.03 * moveWeight;
    finalArmLRotX = 0.72 + walkCradle + crouchArmX * 0.35;
    finalArmRRotX = 0.72 + walkCradle + crouchArmX * 0.35;
    finalElbowLRotX = 0.52;
    finalElbowRRotX = 0.52;
    armSpreadZL = coat ? 0.30 : 0.22;
    armSpreadZR = coat ? 0.30 : 0.22;
  } else if (holdingLeftHandItem) {
    const leftSwingDamp = -strideSin * armAmp * 0.28;
    const targetLiftArmX = holdingPolaroid ? 0.92 : 0.52 + pourWave * 0.34;
    const targetLiftElbowX = holdingPolaroid ? 0.74 : 0.56 + pourWave * 0.22;
    finalArmLRotX =
      targetLiftArmX +
      leftSwingDamp +
      breath * 0.02 * groundFactor +
      crouchArmX * 0.35 * (1 - airW);
    finalElbowLRotX = Math.max(elbowLRotX, targetLiftElbowX);
    armSpreadZL = Math.max(0.24, baseSpread - (holdingPolaroid ? 0.14 : 0.06));
  }

  return {
    bodyOffsetY: finalBodyOffsetY,
    torsoSquashY,
    torsoSquashXZ,
    torsoPitch: finalTorsoPitch,
    torsoRoll: finalTorsoRoll,
    torsoYaw,
    headPitch: finalHeadPitch,
    headRoll,
    hatPitch,
    hatRoll,
    armLRotX: finalArmLRotX,
    armRRotX: finalArmRRotX,
    armSpreadZ,
    armSpreadZL,
    armSpreadZR,
    elbowLRotX: finalElbowLRotX,
    elbowRRotX: finalElbowRRotX,
    elbowSpreadZ,
    legLRotX: finalLegLRotX,
    legRRotX: finalLegRRotX,
    legTurnoutY: finalLegTurnoutY,
    legSpreadZ: finalLegSpreadZ,
    kneeLRotX: finalKneeLRotX,
    kneeRRotX: finalKneeRRotX,
    ankleLRotX: finalAnkleLRotX,
    ankleRRotX: finalAnkleRRotX,
    ankleCrouchRotX: ankleGroundedRotX,
    pendantSwingBase,
    pendantSideLean,
    pendantAirFlare,
    beltItemSwingBase,
    stridePhase,
    moveWeight,
  };
}

export interface ProtagonistBeltItemSlot {
  id: 'key' | 'pouch' | 'charm' | 'vial' | 'rope';
  pivot: THREE.Group;
  angle: number;
  phaseOffset: number;
  baseRadialOffset: number;
  baseOutwardTilt: number;
}

export interface ProtagonistModel {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  headMesh: THREE.Mesh;
  neckMesh: THREE.Mesh;
  capGroup: THREE.Group;
  armLPivot: THREE.Group;
  armRPivot: THREE.Group;
  forearmLPivot: THREE.Group;
  forearmRPivot: THREE.Group;
  handItemSocket: THREE.Group;
  legLPivot: THREE.Group;
  legRPivot: THREE.Group;
  kneeLPivot: THREE.Group;
  kneeRPivot: THREE.Group;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  pendants: ProtagonistPendantSlot[];
  backpackGroup: THREE.Group;
  beltGroup: THREE.Group;
  beltBuckle: THREE.Mesh;
  beltItems: ProtagonistBeltItemSlot[];
  raincoatGroup: THREE.Group;
  raincoatSleeveL: THREE.Group;
  raincoatSleeveR: THREE.Group;
  mushroomCoatGroup: THREE.Group;
  mushroomSleeveL: THREE.Group;
  mushroomSleeveR: THREE.Group;
  syncEquipment: (wearingRaincoat: boolean, wearingMushroomCoat: boolean) => void;
  syncHeldItem: (state: ProtagonistHeldItemState) => void;
  getVisibleHeldItemKind: () => ProtagonistHeldItemKind;
  setFirstPersonVisibility: (hideHeadForFirstPerson: boolean) => void;
  setFirstPersonViewOffsets: (active: boolean, pitchRad?: number) => void;
  updatePose: (input: ProtagonistPoseInput) => void;
  updateGemGlow: (params: HatGemGlowParams) => void;
  applyAppearance: (appearance: PlayerAppearance) => void;
  getAppearance: () => PlayerAppearance;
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

type FacetAoFn = (
  cx: number,
  cy: number,
  cz: number,
  nx: number,
  ny: number,
  nz: number
) => number;

// Calibrated in sRGB -> converted to linear by THREE.Color so under the PS1 mirror/cabin lighting
// the final rendered body hits the exact dark plum-aubergine palette of the reference sheets
// (#423047 top highlight -> #2d1f31 mid -> #150e19 lower -> #060309 deep AO under chin & crotch).
const PLUM_TOP = new THREE.Color(0x523b59);
const PLUM_UPPER = new THREE.Color(0x3f2c47);
const PLUM_MID = new THREE.Color(0x2e1f35);
const PLUM_LOW = new THREE.Color(0x180f1e);
const PLUM_TMP = new THREE.Color();

function samplePlumFacetColor(
  cx: number,
  cy: number,
  cz: number,
  nx: number,
  ny: number,
  nz: number,
  seed: number,
  aoFn?: FacetAoFn
): [number, number, number] {
  // Subtle top-front studio key ramp so upward/front facets clearly step lighter than side/bottom planes
  const key = ny * 0.80 - nz * 0.24 - Math.abs(nx) * 0.14;
  if (key >= 0.35) {
    PLUM_TMP.copy(PLUM_UPPER).lerp(PLUM_TOP, Math.min(1, (key - 0.35) / 0.55));
  } else if (key >= -0.05) {
    PLUM_TMP.copy(PLUM_MID).lerp(PLUM_UPPER, (key + 0.05) / 0.40);
  } else {
    PLUM_TMP.copy(PLUM_MID).lerp(PLUM_LOW, Math.min(1, (-0.05 - key) / 0.72));
  }

  const ao = aoFn ? Math.max(0.10, Math.min(1.12, aoFn(cx, cy, cz, nx, ny, nz))) : 1.0;
  // Mirror-symmetric per-quad tonal break (keeps left/right symmetrical without noisy bowtie diagonals)
  const symKey = Math.round(Math.abs(cx) * 200) * 0.31 + Math.round(cy * 200) * 0.57 + Math.round(cz * 200) * 0.19;
  const jitter = 0.96 + hash2d(symKey, seed, 23) * 0.08;
  // Apply AO strongly in linear space so contact shadows under chin, brim, and crotch read velvety black
  const mult = ao * jitter;
  return [
    Math.min(1, PLUM_TMP.r * mult),
    Math.min(1, PLUM_TMP.g * mult),
    Math.min(1, PLUM_TMP.b * mult),
  ];
}

interface QuadRingPoint {
  x: number;
  y: number;
  z: number;
  u: number;
  v: number;
}

/**
 * Builds a crisp, non-indexed quad-faceted low-poly BufferGeometry from ordered latitude rings
 * (bottom-to-top, CCW around +Y via x = r*sin(theta), z = r*cos(theta)).
 * Both triangles of every quad share ONE identical flat Newell normal, ONE `aFacetCenter` centroid
 * (for uniform per-quad PS1 point-light evaluation), and ONE baked dark-plum + AO vertex color,
 * recreating the clean handcrafted quad-faceted silhouettes of the reference turnarounds.
 */
function buildQuadGridGeometry(
  rings: QuadRingPoint[][],
  opts: {
    bakePlum?: boolean;
    seed?: number;
    aoFn?: FacetAoFn;
    capBottom?: boolean;
    capTop?: boolean;
    capBottomY?: number;
    capTopY?: number;
    capBottomCenter?: [number, number, number];
    capTopCenter?: [number, number, number];
  } = {}
): THREE.BufferGeometry {
  const { bakePlum = true, seed = 1, aoFn } = opts;
  const positions: number[] = [];
  const normals: number[] = [];
  const centers: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];

  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const nVec = new THREE.Vector3();

  const pushTri = (
    a: QuadRingPoint,
    b: QuadRingPoint,
    c: QuadRingPoint,
    nx: number,
    ny: number,
    nz: number,
    cx: number,
    cy: number,
    cz: number,
    col?: [number, number, number]
  ) => {
    e1.set(b.x - a.x, b.y - a.y, b.z - a.z);
    e2.set(c.x - a.x, c.y - a.y, c.z - a.z);
    if (nVec.crossVectors(e1, e2).lengthSq() < 1e-11) return;
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    centers.push(cx, cy, cz, cx, cy, cz, cx, cy, cz);
    uvs.push(a.u, a.v, b.u, b.v, c.u, c.v);
    if (bakePlum && col) {
      colors.push(col[0], col[1], col[2], col[0], col[1], col[2], col[0], col[1], col[2]);
    }
  };

  for (let r = 0; r < rings.length - 1; r++) {
    const lo = rings[r];
    const hi = rings[r + 1];
    const cols = lo.length - 1;
    for (let s = 0; s < cols; s++) {
      const a = lo[s];
      const b = lo[s + 1];
      const c = hi[s + 1];
      const d = hi[s];

      // Newell quad normal (robust even when one horizontal edge shrinks to a pole)
      e1.set(b.x - a.x + (c.x - d.x), b.y - a.y + (c.y - d.y), b.z - a.z + (c.z - d.z));
      e2.set(d.x - a.x + (c.x - b.x), d.y - a.y + (c.y - b.y), d.z - a.z + (c.z - b.z));
      nVec.crossVectors(e1, e2);
      if (nVec.lengthSq() < 1e-11) continue;
      nVec.normalize();
      const nx = nVec.x;
      const ny = nVec.y;
      const nz = nVec.z;

      const cx = (a.x + b.x + c.x + d.x) * 0.25;
      const cy = (a.y + b.y + c.y + d.y) * 0.25;
      const cz = (a.z + b.z + c.z + d.z) * 0.25;

      const col = bakePlum
        ? samplePlumFacetColor(cx, cy, cz, nx, ny, nz, seed + r * 3, aoFn)
        : undefined;

      pushTri(a, b, c, nx, ny, nz, cx, cy, cz, col);
      pushTri(a, c, d, nx, ny, nz, cx, cy, cz, col);
    }
  }

  const addCap = (ring: QuadRingPoint[], isTop: boolean, overrideCenter?: [number, number, number]) => {
    const cols = ring.length - 1;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    if (overrideCenter) {
      [cx, cy, cz] = overrideCenter;
    } else {
      for (let s = 0; s < cols; s++) {
        cx += ring[s].x;
        cy += ring[s].y;
        cz += ring[s].z;
      }
      cx /= cols;
      cy /= cols;
      cz /= cols;
    }
    const centerPt: QuadRingPoint = { x: cx, y: cy, z: cz, u: 0.5, v: isTop ? 1 : 0 };
    const ny = isTop ? 1 : -1;
    const col = bakePlum
      ? samplePlumFacetColor(cx, cy, cz, 0, ny, 0, seed + (isTop ? 97 : 53), aoFn)
      : undefined;
    for (let s = 0; s < cols; s++) {
      const a = ring[s];
      const b = ring[s + 1];
      if (isTop) {
        pushTri(a, b, centerPt, 0, 1, 0, cx, cy, cz, col);
      } else {
        pushTri(b, a, centerPt, 0, -1, 0, cx, cy, cz, col);
      }
    }
  };

  if (opts.capBottom && rings.length > 0) {
    addCap(rings[0], false, opts.capBottomCenter);
  }
  if (opts.capTop && rings.length > 0) {
    addCap(rings[rings.length - 1], true, opts.capTopCenter);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('aFacetCenter', new THREE.Float32BufferAttribute(centers, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (bakePlum) {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Converts a small Box/polyhedron to non-indexed flat facets with `aFacetCenter`
 * (and optional per-facet dark-plum vertex colors with AO).
 */
function buildTriFacetedGeometry(
  source: THREE.BufferGeometry,
  bakePlum: boolean,
  seed = 1,
  aoFn?: FacetAoFn
): THREE.BufferGeometry {
  const geo = source.index ? source.toNonIndexed() : source.clone();
  if (source !== geo) {
    source.dispose();
  }
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const centers = new Float32Array(pos.count * 3);
  const colors = bakePlum ? new Float32Array(pos.count * 3) : null;

  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const nx = (norm.getX(i) + norm.getX(i + 1) + norm.getX(i + 2)) / 3;
    const ny = (norm.getY(i) + norm.getY(i + 1) + norm.getY(i + 2)) / 3;
    const nz = (norm.getZ(i) + norm.getZ(i + 1) + norm.getZ(i + 2)) / 3;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    const unx = nx / nLen;
    const uny = ny / nLen;
    const unz = nz / nLen;

    const col = bakePlum ? samplePlumFacetColor(cx, cy, cz, unx, uny, unz, seed, aoFn) : null;
    for (let k = 0; k < 3; k++) {
      const o = (i + k) * 3;
      centers[o] = cx;
      centers[o + 1] = cy;
      centers[o + 2] = cz;
      norm.setXYZ(i + k, unx, uny, unz);
      if (colors && col) {
        colors[o] = col[0];
        colors[o + 1] = col[1];
        colors[o + 2] = col[2];
      }
    }
  }
  geo.setAttribute('aFacetCenter', new THREE.BufferAttribute(centers, 3));
  if (colors) {
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return geo;
}

/**
 * Builds a quad-faceted head matching the reference turnaround:
 * 10 symmetric columns (flat front face panel straddling -Z) x 6 crisp horizontal facet bands,
 * softly pillowed lower cheeks, flattened front face plane, slightly fuller back cranium,
 * tucked jawline bevel, and deep velvety chin AO + subtle hat-brim brow shadow.
 */
function buildSculptedChibiHeadGeometry(): THREE.BufferGeometry {
  // 10 symmetric columns centered on +Z (back) and -Z (front) with a softly widened flat front face
  // (147°..213°) so both glowing yellow eyes rest squarely inside one crisp quad without crease splitting.
  const colDeg = [18, 50, 82, 114, 147, 213, 246, 278, 310, 342, 378];
  const segs = colDeg.length - 1;
  // Polar angle rings from bottom chin (+PI) to top crown (0); band [2..3] frames y ∈ [0.99, 1.15] cleanly around eyes (1.08)
  const ringLat = [0.995, 0.855, 0.665, 0.455, 0.305, 0.160, 0.005];
  const rings: QuadRingPoint[][] = [];

  for (let ri = 0; ri < ringLat.length; ri++) {
    const t = ringLat[ri];
    const polar = t * Math.PI;
    const sinP = Math.sin(polar);
    const cosP = Math.cos(polar); // -1 chin, +1 crown
    const ring: QuadRingPoint[] = [];

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = (colDeg[s] * Math.PI) / 180;
      const ux = sinP * Math.sin(theta);
      const uy = cosP;
      const uz = sinP * Math.cos(theta);

      // Gentle pillowed lower-cheek fullness keeping the eye/cheek band nearly upright, fuller back cranium, tucked chin
      const cheekBand = Math.exp(-Math.pow((uy + 0.28) / 0.48, 2));
      const cheekPuffX = 1.0 + 0.075 * cheekBand;
      const cheekPuffZ = 1.0 + 0.085 * Math.exp(-Math.pow((uy + 0.42) / 0.34, 2));
      const chinTuck = uy < -0.52 ? 1.0 - (-0.52 - uy) * 0.26 : 1.0;
      const crownSoft = uy > 0.80 ? 0.955 : 1.0;
      const facePlane =
        uz < 0
          ? 1.0 + 0.055 * Math.min(1, -uz / 0.5)
          : 1.0 + 0.030 * Math.min(1, uz / 0.5);
      // Softly square the silhouette corners so it feels cute & handcrafted instead of a plain ball
      const diag = Math.abs(ux * uz);
      const softSquare = 1.0 + 0.055 * diag * (1 - uy * uy);

      ring.push({
        x: ux * PROTAGONIST_HEAD_RADII.x * cheekPuffX * chinTuck * softSquare,
        y: uy * PROTAGONIST_HEAD_RADII.y * crownSoft,
        z: uz * PROTAGONIST_HEAD_RADII.z * facePlane * cheekPuffZ * chinTuck * softSquare,
        u,
        v: 1 - t,
      });
    }
    rings.push(ring);
  }

  return buildQuadGridGeometry(rings, {
    bakePlum: true,
    seed: 7,
    aoFn: (_cx, cy, cz, _nx, ny) => {
      let ao = 1.0;
      // Deep velvety shadow directly beneath chin & tucked lower jawline
      if (ny < -0.22) {
        ao *= Math.max(0.16, 1.0 - (-0.22 - ny) * 1.15);
      }
      if (cy < -0.14) {
        ao *= Math.max(0.28, 1.0 - (-0.14 - cy) * 6.5);
      }
      // Subtle cool forehead shadow cast under the deeply seated wizard-mushroom hat brim (leaves eye quad untouched)
      if (cy > 0.025 && cz < 0.08) {
        const brimT = Math.min(1, (cy - 0.025) / 0.075);
        ao *= 1.0 - 0.44 * brimT * (1 - Math.max(0, cy - 0.17) * 8);
      }
      return ao;
    },
  });
}

/**
 * Builds the 8-sided flat-front sculpted torso (or matching raincoat / mushroom coat shell)
 * with subtle rounded pear-belly curve, crisp V-wedge lower pelvis crease, and deep contact AO
 * under the overhanging head, beneath the belly, and between the thighs.
 */
function buildSculptedTorsoOrCoatGeometry(layer: ProtagonistCoatLayer): THREE.BufferGeometry {
  const pts =
    layer === 'raincoat'
      ? RAINCOAT_PROFILE_PTS
      : layer === 'mushroom'
      ? MUSHROOM_COAT_PROFILE_PTS
      : TORSO_PROFILE_PTS;
  const segs = PROTAGONIST_TORSO_SEGMENTS;
  const phiStart = Math.PI / segs; // flat symmetric front chest/belly facet straddling -Z
  const minY = pts[0][1];
  const maxY = pts[pts.length - 1][1];
  const rings: QuadRingPoint[][] = [];

  for (let ri = 0; ri < pts.length; ri++) {
    const [r, y] = pts[ri];
    const v = (y - minY) / Math.max(1e-5, maxY - minY);
    const bellyZ = evalTorsoBellyOffsetZ(y);
    const ring: QuadRingPoint[] = [];

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = phiStart + u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      // Slight subtle fullness on front belly side vs gently flatter back for backpack seating
      const zShift = cosT < 0 ? bellyZ : bellyZ * 0.35;
      ring.push({
        x: r * PROTAGONIST_TORSO_SCALE.x * sinT,
        y,
        z: r * PROTAGONIST_TORSO_SCALE.z * cosT + zShift,
        u,
        v,
      });
    }
    rings.push(ring);
  }

  return buildQuadGridGeometry(rings, {
    bakePlum: layer === 'torso',
    seed: 3,
    capBottom: layer === 'torso',
    capTop: layer === 'torso',
    aoFn:
      layer === 'torso'
        ? (cx, cy, _cz, _nx, ny) => {
            let ao = 1.0;
            // Crisp dark cast shadow under the overhanging big chibi head
            if (cy > 0.490) {
              const neckT = Math.min(1, (cy - 0.490) / 0.092);
              ao *= 1.0 - 0.80 * neckT;
            }
            // Iconic deep dark faceted V-wedge shadow under the plump belly & between the thighs
            if (cy < 0.165) {
              const pelvT = Math.min(1, (0.165 - cy) / 0.110);
              ao *= 1.0 - 0.78 * pelvT;
            }
            if (ny < -0.20) {
              ao *= Math.max(0.20, 1.0 - (-0.20 - ny) * 1.15);
            }
            // Subtle armpit occlusion along upper sides
            if (cy > 0.39 && cy < 0.53 && Math.abs(cx) > 0.115) {
              ao *= 0.76;
            }
            return ao;
          }
        : undefined,
  });
}

const ARM_ELBOW_Y = -0.154;

/**
 * Builds the upper arm segment down to the elbow socket (`y = 0.022 -> -0.168`).
 */
function buildSculptedUpperArmGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segs = 6;
  const phiStart = Math.PI / segs; // flat symmetric front facet
  const profile: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-0.168, 0.040, 0.041, side * 0.002, 0.000], // elbow overlap cap
    [-0.154, 0.044, 0.045, side * 0.002, 0.000], // elbow pinch
    [-0.050, 0.046, 0.047, -side * 0.002, 0.000], // soft shoulder volume
    [0.022, 0.028, 0.030, -side * 0.008, 0.000], // tucked inside narrow shoulder socket
  ];

  const rings: QuadRingPoint[][] = [];
  for (let ri = 0; ri < profile.length; ri++) {
    const [y, rx, rz, ox, oz] = profile[ri];
    const v = ri / (profile.length - 1);
    const ring: QuadRingPoint[] = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = phiStart + u * Math.PI * 2;
      ring.push({
        x: ox + rx * Math.sin(theta),
        y,
        z: oz + rz * Math.cos(theta),
        u,
        v,
      });
    }
    rings.push(ring);
  }

  return buildQuadGridGeometry(rings, {
    bakePlum: true,
    seed: 11,
    capBottom: true,
    capTop: true,
    aoFn: (_cx, cy, _cz, nx) => {
      let ao = 1.0;
      const innerDot = -side * nx;
      if (innerDot > 0.15) {
        ao *= 1.0 - 0.56 * Math.min(1, (innerDot - 0.15) / 0.75);
      }
      if (cy > -0.05 && innerDot > 0) {
        ao *= 0.60;
      }
      if (cy < -0.145) {
        ao *= 0.86;
      }
      return ao;
    },
  });
}

/**
 * Builds the articulated forearm and tapered mitten hand relative to the elbow pivot (`y = -0.154`).
 */
function buildSculptedForearmGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segs = 6;
  const phiStart = Math.PI / segs;
  const profile: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-0.202, 0.010, 0.010, 0.000, -0.008], // crisp faceted mitten point (-0.356 total)
    [-0.172, 0.036, 0.032, side * 0.002, -0.009], // palm taper
    [-0.134, 0.048, 0.042, side * 0.004, -0.008], // defined chunky little hand/wrist
    [-0.080, 0.052, 0.048, side * 0.005, -0.006], // fuller mid-forearm volume
    [0.000, 0.044, 0.045, side * 0.002, 0.000], // elbow joint
    [0.016, 0.038, 0.040, side * 0.001, 0.000], // tucked elbow overlap (seamless on bend)
  ];

  const rings: QuadRingPoint[][] = [];
  for (let ri = 0; ri < profile.length; ri++) {
    const [y, rx, rz, ox, oz] = profile[ri];
    const v = ri / (profile.length - 1);
    const ring: QuadRingPoint[] = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = phiStart + u * Math.PI * 2;
      ring.push({
        x: ox + rx * Math.sin(theta),
        y,
        z: oz + rz * Math.cos(theta),
        u,
        v,
      });
    }
    rings.push(ring);
  }

  return buildQuadGridGeometry(rings, {
    bakePlum: true,
    seed: 13,
    capBottom: true,
    capTop: true,
    aoFn: (_cx, cy, _cz, nx) => {
      let ao = 1.0;
      const innerDot = -side * nx;
      if (innerDot > 0.15) {
        ao *= 1.0 - 0.56 * Math.min(1, (innerDot - 0.15) / 0.75);
      }
      if (cy < -0.158) {
        ao *= 0.78;
      }
      return ao;
    },
  });
}

/**
 * Builds a short, chunky-at-hip quad-faceted chibi thigh tapering cleanly to the knee.
 */
function buildSculptedThighGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segs = 6;
  const phiStart = Math.PI / segs; // flat symmetric front facet
  const topY = 0.022;
  const botY = -(LEG_THIGH_LEN + 0.008);
  const profile: ReadonlyArray<readonly [number, number, number, number]> = [
    [botY, 0.048, 0.050, 0.000], // tapered knee
    [botY * 0.52, 0.059, 0.060, side * 0.002], // defined faceted mid-thigh volume
    [-0.018, 0.066, 0.064, -side * 0.003], // full upper thigh meeting pelvis cleanly
    [topY, 0.056, 0.056, -side * 0.010], // tucked smoothly inside pelvis
  ];

  const rings: QuadRingPoint[][] = [];
  for (let ri = 0; ri < profile.length; ri++) {
    const [y, rx, rz, ox] = profile[ri];
    const v = ri / (profile.length - 1);
    const ring: QuadRingPoint[] = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = phiStart + u * Math.PI * 2;
      ring.push({
        x: ox + rx * Math.sin(theta),
        y,
        z: rz * Math.cos(theta),
        u,
        v,
      });
    }
    rings.push(ring);
  }

  return buildQuadGridGeometry(rings, {
    bakePlum: true,
    seed: 17,
    capBottom: true,
    capTop: true,
    aoFn: (_cx, cy, _cz, nx) => {
      let ao = 1.0;
      // Deep dark inner-thigh & crotch occlusion matching reference turnarounds
      const innerDot = -side * nx;
      if (innerDot > 0.1) {
        ao *= 1.0 - 0.68 * Math.min(1, (innerDot - 0.1) / 0.75);
      }
      if (cy > -0.055) {
        const hipT = Math.min(1, (cy + 0.055) / 0.075);
        ao *= 1.0 - 0.58 * hipT;
      }
      return ao;
    },
  });
}

/**
 * Builds a short quad-faceted chibi calf/shin tapering neatly down to a trim ankle.
 */
function buildSculptedShinGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segs = 6;
  const phiStart = Math.PI / segs;
  const profile: ReadonlyArray<readonly [number, number, number, number]> = [
    [-LEG_ANKLE_LEN, 0.036, 0.039, 0.000], // defined trim ankle meeting wedge foot
    [-LEG_ANKLE_LEN * 0.48, 0.044, 0.047, 0.004], // subtle calf facet bulge
    [0.014, 0.047, 0.049, 0.000], // knee overlap socket (zero gap on bend)
  ];

  const rings: QuadRingPoint[][] = [];
  for (let ri = 0; ri < profile.length; ri++) {
    const [y, rx, rz, oz] = profile[ri];
    const v = ri / (profile.length - 1);
    const ring: QuadRingPoint[] = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = phiStart + u * Math.PI * 2;
      ring.push({
        x: rx * Math.sin(theta),
        y,
        z: oz + rz * Math.cos(theta),
        u,
        v,
      });
    }
    rings.push(ring);
  }

  return buildQuadGridGeometry(rings, {
    bakePlum: true,
    seed: 23,
    capBottom: true,
    capTop: true,
    aoFn: (_cx, cy, _cz, nx) => {
      let ao = 0.92;
      const innerDot = -side * nx;
      if (innerDot > 0.15) {
        ao *= 1.0 - 0.50 * Math.min(1, (innerDot - 0.15) / 0.75);
      }
      if (cy < -LEG_ANKLE_LEN * 0.72) {
        ao *= 0.80;
      }
      return ao;
    },
  });
}

/**
 * Builds a small, defined, flat-soled faceted chibi wedge foot with crisp dorsal instep bevel
 * and squared-off forward toe (-Z) resting at exact y = -LEG_FOOT_H * 0.5.
 */
function buildSculptedFootGeometry(): THREE.BufferGeometry {
  const halfH = LEG_FOOT_H * 0.5;
  const footRaw = new THREE.BoxGeometry(0.076, LEG_FOOT_H, 0.124, 1, 1, 2);
  const pos = footRaw.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0) {
      if (z < -0.025) {
        // Defined crisp low-profile forward toe cap
        pos.setXYZ(i, x * 0.80, -halfH + LEG_FOOT_H * 0.44, z);
      } else if (Math.abs(z) <= 0.025) {
        // Sloped dorsal instep facet bridging ankle to toe
        pos.setXYZ(i, x * 0.88, -halfH + LEG_FOOT_H * 0.74, z - 0.008);
      } else {
        // Trim heel collar meeting ankle cleanly
        pos.setXYZ(i, x * 0.90, halfH, z);
      }
    } else {
      // Strictly flat sole at -halfH, slightly narrowed toe pad
      const xScale = z < -0.025 ? 0.86 : 0.96;
      pos.setXYZ(i, x * xScale, -halfH, z);
    }
  }
  return buildTriFacetedGeometry(footRaw, true, 29, (_cx, _cy, _cz, _nx, ny) => {
    // Crisp slight highlight on dorsal instep bevel, deep grounding shadow underneath
    if (ny > 0.35) return 1.04;
    if (ny < -0.3) return 0.22;
    return 0.82;
  });
}

/**
 * Builds the 3D PS1 low-poly protagonist model:
 * - Compact, quad-faceted dark plum-black chibi body with baked contact AO (no generic smooth primitives)
 * - Two glowing pixel-oval warm yellow emissive eyes flush on the lower-front face
 * - Asymmetric wavy-brimmed crimson wizard-mushroom hat with pleated cream gills, braided cord,
 *   purple gem brooch, and 13 swaying pendants (from protagonistHatBuilder.ts)
 * - Refitted compact courier backpack and waist utility belt with 5 swaying items (including twin vials)
 * - Refitted flat-faceted yellow raincoat and earthy mushroom coat overlays with zero clipping
 *
 * Facing convention: local -Z is forward (matches `rotation.y = body.yaw`).
 */
export function buildProtagonistModel(
  mats?: Ps1MaterialSet,
  accentVariant: ProtagonistAccentVariant = 'default'
): ProtagonistModel {
  const geometries: THREE.BufferGeometry[] = [];
  const bodyColorGeos: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackBodyGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    bodyColorGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const makeSurfaceMat = (
    params: THREE.MeshLambertMaterialParameters,
    affineScale = 0.45,
    extraPs1?: Ps1ShaderOptions
  ): THREE.MeshLambertMaterial => {
    if (mats) {
      return mats.makeMat(params, { affineScale, snapScale: 0.26, ...extraPs1 });
    }
    return trackMat(new THREE.MeshLambertMaterial(params));
  };

  // 1. Procedural Pixel Textures (wizard-mushroom hat textures live inside protagonistHatBuilder.ts)
  // Ultra-subtle matte velvet grain so crisp quad facets stay bold & unbroken like the reference
  const bodyTex = createPixelTexture(
    8,
    8,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const fine = (x + y * 3) % 7 === 0;
          ctx.fillStyle = fine ? '#faf5fc' : '#ffffff';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  // Crisp pixel-art rounded-oval glowing eye texture matching the golden-rimmed warm yellow eyes
  const eyeTex = createPixelTexture(
    10,
    12,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const isCorner = (x: number, y: number) =>
        (x === 0 || x === w - 1) && (y <= 1 || y >= h - 2) ||
        (x === 1 || x === w - 2) && (y === 0 || y === h - 1);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (isCorner(x, y)) continue;
          const border =
            x === 0 ||
            x === w - 1 ||
            y === 0 ||
            y === h - 1 ||
            ((x === 1 || x === w - 2) && (y === 1 || y === h - 2));
          ctx.fillStyle = border ? '#e8bc64' : '#fff8dc';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping
  );

  // Canvas & stitched leather matching the cozy-dark courier backpack palette
  const canvasTex = createPixelTexture(
    16,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const seam = x === 0 || y === 0 || x === w - 1 || y === h - 1;
          const weave = (x + y) % 2 === 0;
          ctx.fillStyle = seam ? '#453523' : weave ? '#755f42' : '#634f36';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures,
    THREE.RepeatWrapping,
    THREE.RepeatWrapping
  );

  const leatherTex = createPixelTexture(
    16,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const stitch = (y === 2 || y === h - 3) && x % 3 === 1;
          const grain = (x * 5 + y * 3) % 7 === 0;
          ctx.fillStyle = stitch ? '#8c6137' : grain ? '#522f18' : '#3d210f';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures,
    THREE.RepeatWrapping,
    THREE.RepeatWrapping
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

  // True per-quad flat-faceted dark plum-black body material:
  // Zero uniform emissive so baked AO shadows under chin & crotch stay velvety black;
  // subtle AO-multiplied cool-plum facetAmbient keeps facets richly legible even in dim cabin light.
  const bodyMat = makeSurfaceMat(
    {
      color: 0xffffff,
      map: bodyTex,
      vertexColors: true,
      flatShading: true,
      emissive: 0x000000,
    },
    0.25,
    {
      flatFacet: true,
      snapScale: 0.20,
      facetAmbient: [0.46, 0.40, 0.56],
      neutralLightBlend: 0.48,
    }
  );

  const pendantCordMat = makeSurfaceMat({
    color: 0x3d181e,
    emissive: 0x120609,
    emissiveIntensity: 0.3,
  });

  const eyeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe666,
      map: eyeTex,
      alphaTest: 0.5,
      toneMapped: false,
      side: THREE.DoubleSide,
    })
  );
  const eyeCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff8c8,
      toneMapped: false,
    })
  );

  const canvasMat = makeSurfaceMat({
    color: 0xffffff,
    map: canvasTex,
    emissive: 0x1e160d,
    emissiveIntensity: 0.38,
  });

  const leatherMat = makeSurfaceMat({
    color: 0xffffff,
    map: leatherTex,
    emissive: 0x180c06,
    emissiveIntensity: 0.38,
  });

  const leatherDarkMat = makeSurfaceMat({
    color: 0x2e170a,
    emissive: 0x120904,
    emissiveIntensity: 0.32,
  });

  const brassMat = makeSurfaceMat({
    color: 0xcfa044,
    emissive: 0x3b2a10,
    emissiveIntensity: 0.45,
  });

  const bedrollMat = makeSurfaceMat({
    color: 0x7a3430,
    emissive: 0x240d0c,
    emissiveIntensity: 0.34,
  });

  const ropeMat = makeSurfaceMat({
    color: 0xb39a6d,
    emissive: 0x2b2316,
    emissiveIntensity: 0.34,
  });

  const corkMat = makeSurfaceMat({
    color: 0x9e6a3b,
    emissive: 0x24170c,
    emissiveIntensity: 0.28,
  });

  const vialTealMat = makeSurfaceMat({
    color: 0x6ee7c8,
    emissive: 0x208f72,
    emissiveIntensity: 0.72,
  });

  const vialPurpleMat = makeSurfaceMat({
    color: 0xc574ff,
    emissive: 0x6e24b8,
    emissiveIntensity: 0.74,
  });

  const charmCapMat = makeSurfaceMat({
    color: 0xd94848,
    emissive: 0x5c1414,
    emissiveIntensity: 0.58,
  });

  const charmStemMat = makeSurfaceMat({
    color: 0xe8d5b5,
    emissive: 0x3a3224,
    emissiveIntensity: 0.35,
  });

  const raincoatMat = makeSurfaceMat(
    {
      color: 0xffffff,
      map: raincoatTex,
      flatShading: true,
      emissive: 0x4d3808,
      emissiveIntensity: 0.38,
      side: THREE.DoubleSide,
    },
    0.45,
    { flatFacet: true, snapScale: 0.24 }
  );
  const raincoatTrimMat = makeSurfaceMat({
    color: 0xb87614,
    emissive: 0x362004,
    emissiveIntensity: 0.35,
  });

  const mushCoatMat = makeSurfaceMat(
    {
      color: 0xffffff,
      map: mushCoatTex,
      flatShading: true,
      emissive: 0x2c180f,
      emissiveIntensity: 0.36,
      side: THREE.DoubleSide,
    },
    0.45,
    { flatFacet: true, snapScale: 0.24 }
  );
  const mushGillMat = makeSurfaceMat({
    color: 0xcab28e,
    emissive: 0x332818,
    emissiveIntensity: 0.32,
  });
  const mushCuffMat = makeSurfaceMat({
    color: 0x6f5c3e,
    emissive: 0x211b10,
    emissiveIntensity: 0.32,
  });

  // 2. Scene Graph Hierarchy
  const group = new THREE.Group();
  group.name = 'protagonist_root';

  const bodyRoot = new THREE.Group();
  bodyRoot.name = 'protagonist_body_root';
  group.add(bodyRoot);

  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'protagonist_torso_pivot';
  torsoGroup.position.set(0, PROTAGONIST_TORSO_BASE_Y, 0);
  bodyRoot.add(torsoGroup);

  // Separate mesh/gear sub-group carries crouch squash-and-stretch so head/arms never suffer rotation shear
  const torsoSquashGroup = new THREE.Group();
  torsoSquashGroup.name = 'protagonist_torso_squash';
  torsoGroup.add(torsoSquashGroup);

  // Compact, plump, quad-faceted 8-sided dark plum torso (flat front panel, deep chin & pelvis AO)
  const torsoMesh = new THREE.Mesh(
    trackBodyGeo(buildSculptedTorsoOrCoatGeometry('torso')),
    bodyMat
  );
  torsoMesh.name = 'protagonist_torso_mesh';
  torsoSquashGroup.add(torsoMesh);

  // Deep-shaded tucked neck collar so head tilts never expose a seam gap
  const neckRaw = new THREE.CylinderGeometry(0.088, 0.106, 0.068, 8);
  neckRaw.rotateY(Math.PI / 8);
  const neckMesh = new THREE.Mesh(
    trackBodyGeo(buildTriFacetedGeometry(neckRaw, true, 5, () => 0.18)),
    bodyMat
  );
  neckMesh.position.set(0, 0.595, 0);
  torsoSquashGroup.add(neckMesh);

  // Big cute rounded, quad-faceted chibi head (10x6 quad bands with flat symmetric front face)
  const headGroup = new THREE.Group();
  headGroup.name = 'protagonist_head';
  headGroup.position.set(0, PROTAGONIST_HEAD_BASE_Y, 0);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(trackBodyGeo(buildSculptedChibiHeadGeometry()), bodyMat);
  headMesh.name = 'protagonist_head_mesh';
  headMesh.position.set(0, PROTAGONIST_HEAD_CENTER_Y, -0.004);
  headGroup.add(headMesh);
  headMesh.updateMatrixWorld(true);

  // Two small, softly-oval glowing warm-yellow pixel-art eyes seated flush on the lower-front face (-Z)
  const eyeOuterGeo = trackGeo(new THREE.PlaneGeometry(0.068, 0.082));
  eyeOuterGeo.rotateY(Math.PI); // face local -Z
  const eyeCoreGeo = trackGeo(new THREE.PlaneGeometry(0.038, 0.050));
  eyeCoreGeo.rotateY(Math.PI);
  // Thin dark-gold backing rim gives crisp readability at 3/4 diagonal & profile angles without floating
  const eyeRimGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 8));
  eyeRimGeo.rotateX(Math.PI * 0.5);
  eyeRimGeo.scale(0.96, 1.14, 1.0);
  const eyeRimMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0c254,
      toneMapped: false,
    })
  );

  const eyeRay = new THREE.Raycaster();
  group.updateMatrixWorld(true);
  const buildEye = (side: -1 | 1): THREE.Mesh => {
    const eyeX = side * 0.090;
    const eyeY = PROTAGONIST_EYE_LOCAL_Y;
    eyeRay.set(new THREE.Vector3(eyeX, PROTAGONIST_EYE_HEIGHT, -1.5), new THREE.Vector3(0, 0, 1));
    const hit = eyeRay.intersectObject(headMesh, false)[0];
    const faceZ = hit ? hit.point.z : -0.218;
    const faceNormal =
      hit && hit.face
        ? hit.face.normal.clone().normalize()
        : new THREE.Vector3(0, -0.04, -0.999).normalize();

    const eye = new THREE.Mesh(eyeOuterGeo, eyeMat);
    eye.name = side < 0 ? 'protagonist_eye_l' : 'protagonist_eye_r';
    // Seat outer glowing tile flush along the exact facet normal (zero floating, zero z-fighting)
    eye.position.set(eyeX, eyeY, faceZ).addScaledVector(faceNormal, 0.009);
    eye.position.y = eyeY;
    eye.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), faceNormal);

    // Subtle slim rim tucked back into the head mesh so side/profile angles match the turnaround
    const rim = new THREE.Mesh(eyeRimGeo, eyeRimMat);
    rim.position.z = 0.0075;
    // Bright creamy-white pixel core matching the reference mirror glow
    const core = new THREE.Mesh(eyeCoreGeo, eyeCoreMat);
    core.position.z = -0.0018;
    eye.add(rim, core);
    return eye;
  };
  const eyeL = buildEye(-1);
  const eyeR = buildEye(1);
  headGroup.add(eyeL, eyeR);

  // Preserve the updated wizard-mushroom hat seated snugly over the upper forehead (never covering eyes)
  const { capGroup, pendants, updateGemGlow, applyHatColor } = buildWizardMushroomHat({
    trackGeo,
    trackMat,
    makeSurfaceMat: (params, affineScale) => makeSurfaceMat(params, affineScale ?? 0.45),
    createPixelTexture: (w, h, draw, wrapS, wrapT) =>
      createPixelTexture(w, h, draw, textures, wrapS, wrapT),
    hash2d,
    pendantCordMat,
    accentVariant,
  });
  capGroup.position.set(0, PROTAGONIST_CAP_BASE_Y, 0.01);
  headGroup.add(capGroup);

  // Short, sculpted, quad-faceted arms with articulated elbow pivots & tapered pointed mitten hands
  const upperArmGeoL = trackBodyGeo(buildSculptedUpperArmGeometry(-1));
  const upperArmGeoR = trackBodyGeo(buildSculptedUpperArmGeometry(1));
  const forearmGeoL = trackBodyGeo(buildSculptedForearmGeometry(-1));
  const forearmGeoR = trackBodyGeo(buildSculptedForearmGeometry(1));
  const shoulderGeo = trackBodyGeo(
    buildTriFacetedGeometry(new THREE.IcosahedronGeometry(0.044, 0), true, 13, () => 0.72)
  );

  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; forearm: THREE.Group } => {
    const pivot = new THREE.Group();
    pivot.rotation.order = 'ZYX';
    pivot.position.set(side * ARM_X_BARE, ARM_PIVOT_Y, ARM_PIVOT_Z);

    const shoulderJoint = new THREE.Mesh(shoulderGeo, bodyMat);
    shoulderJoint.position.set(-side * 0.014, -0.006, 0.0);

    const upper = new THREE.Mesh(side < 0 ? upperArmGeoL : upperArmGeoR, bodyMat);

    const forearm = new THREE.Group();
    forearm.rotation.order = 'ZYX';
    forearm.position.set(0, ARM_ELBOW_Y, 0);
    const lower = new THREE.Mesh(side < 0 ? forearmGeoL : forearmGeoR, bodyMat);
    forearm.add(lower);

    pivot.add(shoulderJoint, upper, forearm);
    torsoGroup.add(pivot);
    return { shoulder: pivot, forearm };
  };
  const armL = buildArm(-1);
  const armR = buildArm(1);
  const armLPivot = armL.shoulder;
  const armRPivot = armR.shoulder;
  const forearmLPivot = armL.forearm;
  const forearmRPivot = armR.forearm;

  // Held-item socket attached to the left forearm/mitten hand for 3rd-person & mirror visibility
  const heldItemRig = buildProtagonistHeldItemRig({
    mats,
    trackGeo,
    trackMat,
    makeSurfaceMat,
    createPixelTexture: (w, h, draw, wrapS, wrapT) =>
      createPixelTexture(w, h, draw, textures, wrapS, wrapT),
  });
  forearmLPivot.add(heldItemRig.handSocket);

  // Short, sculpted chibi thighs, calves & defined flat-soled wedge feet (hip 0.345 -> sole 0.000)
  const thighGeoL = trackBodyGeo(buildSculptedThighGeometry(-1));
  const thighGeoR = trackBodyGeo(buildSculptedThighGeometry(1));
  const shinGeoL = trackBodyGeo(buildSculptedShinGeometry(-1));
  const shinGeoR = trackBodyGeo(buildSculptedShinGeometry(1));
  const footGeo = trackBodyGeo(buildSculptedFootGeometry());

  const buildLeg = (
    side: -1 | 1
  ): { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group } => {
    const hip = new THREE.Group();
    hip.rotation.order = 'YXZ';
    hip.position.set(side * 0.088, LEG_HIP_Y, 0.0);

    const thigh = new THREE.Mesh(side < 0 ? thighGeoL : thighGeoR, bodyMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -LEG_THIGH_LEN, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(side < 0 ? shinGeoL : shinGeoR, bodyMat);

    const ankle = new THREE.Group();
    ankle.position.set(0, -LEG_ANKLE_LEN, 0);
    const foot = new THREE.Mesh(footGeo, bodyMat);
    foot.name = side < 0 ? 'protagonist_foot_l' : 'protagonist_foot_r';
    foot.position.set(0, 0, -0.024);
    foot.rotation.y = -side * 0.08; // charming subtle natural outward toe stance
    ankle.add(foot);
    knee.add(shin, ankle);

    bodyRoot.add(hip);
    return { hip, knee, ankle };
  };
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // 3. Compact Courier Backpack & Fitted Shoulder Straps (proportioned to the short plump chibi torso)
  const backpackGroup = new THREE.Group();
  backpackGroup.name = 'protagonist_backpack';
  backpackGroup.position.set(0, PACK_CENTER_Y, PACK_Z_BARE);
  backpackGroup.rotation.x = PACK_TILT_X;
  torsoSquashGroup.add(backpackGroup);

  const packDepth = 0.116;
  const packBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.220, 0.194, packDepth)),
    canvasMat
  );
  packBody.position.set(0, 0.0, packDepth * 0.5);
  backpackGroup.add(packBody);

  const packBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.226, 0.030, packDepth + 0.008)),
    leatherDarkMat
  );
  packBase.position.set(0, -0.086, packDepth * 0.5 + 0.002);
  backpackGroup.add(packBase);

  const packFlapTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.230, 0.028, packDepth + 0.014)),
    leatherMat
  );
  packFlapTop.position.set(0, 0.090, packDepth * 0.5 + 0.004);
  const packFlapFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.222, 0.074, 0.020)),
    leatherMat
  );
  packFlapFront.position.set(0, 0.052, packDepth + 0.005);
  backpackGroup.add(packFlapTop, packFlapFront);

  const strapStripGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.140, 0.012));
  const smallBuckleGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.024, 0.016));
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(strapStripGeo, leatherDarkMat);
    strip.position.set(sx * 0.062, 0.010, packDepth + 0.012);
    const buckle = new THREE.Mesh(smallBuckleGeo, brassMat);
    buckle.position.set(sx * 0.062, -0.026, packDepth + 0.016);
    backpackGroup.add(strip, buckle);

    const sidePocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.036, 0.090, 0.070)),
      canvasMat
    );
    sidePocket.position.set(sx * 0.124, -0.020, packDepth * 0.54);
    const sideFlap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.040, 0.022, 0.074)),
      leatherMat
    );
    sideFlap.position.set(sx * 0.124, 0.024, packDepth * 0.54);
    backpackGroup.add(sidePocket, sideFlap);
  }

  // Cozy rolled blanket tucked along the lower back face of the pack (above belt line)
  const bedroll = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.030, 0.030, 0.214, 7)),
    bedrollMat
  );
  bedroll.rotation.z = Math.PI * 0.5;
  bedroll.position.set(0, -0.090, packDepth + 0.028);
  backpackGroup.add(bedroll);
  for (const sx of [-1, 1]) {
    const tie = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.015, 7)),
      leatherDarkMat
    );
    tie.rotation.z = Math.PI * 0.5;
    tie.position.set(sx * 0.062, -0.090, packDepth + 0.028);
    backpackGroup.add(tie);
  }

  const packLoop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.014, 0.005, 4, 8, Math.PI)),
    leatherDarkMat
  );
  packLoop.position.set(0, 0.104, packDepth * 0.38);
  backpackGroup.add(packLoop);

  // Fitted leather shoulder straps curving cleanly over the narrow shoulders down to the front belt
  const buildShoulderStraps = (layer: ProtagonistCoatLayer): THREE.Group => {
    const strapsGroup = new THREE.Group();
    const clear = 0.012;
    for (const sx of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      const arc: Array<[number, number, number]> = [
        [0.30, 0.44, 1],
        [0.41, 0.48, 1],
        [0.52, 0.54, 1],
        [0.578, 0.62, 0.22],
        [0.578, 0.62, -0.22],
        [0.51, 0.56, -1],
        [0.40, 0.52, -1],
        [0.30, 0.50, -1],
        [0.210, 0.50, -1],
      ];
      for (const [y, xFrac, zSign] of arc) {
        const r = sampleProtagonistSurfaceRadius(layer, y) + clear;
        const rx = r * PROTAGONIST_TORSO_SCALE.x;
        const rz = r * PROTAGONIST_TORSO_SCALE.z;
        const bellyZ = evalTorsoBellyOffsetZ(y) * (zSign < 0 ? 1 : 0.35);
        const x = sx * rx * xFrac;
        const z = bellyZ + rz * Math.sqrt(Math.max(0.05, 1 - xFrac * xFrac)) * zSign;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const strapMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 10, 0.012, 4, false)),
        leatherMat
      );
      strapsGroup.add(strapMesh);

      const rChest = sampleProtagonistSurfaceRadius(layer, 0.39) + clear + 0.005;
      const clasp = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.022, 0.020, 0.015)),
        brassMat
      );
      clasp.position.set(
        sx * rChest * PROTAGONIST_TORSO_SCALE.x * 0.52,
        0.39,
        evalTorsoBellyOffsetZ(0.39) - rChest * PROTAGONIST_TORSO_SCALE.z * Math.sqrt(1 - 0.52 * 0.52)
      );
      strapsGroup.add(clasp);
    }
    return strapsGroup;
  };
  const strapsBare = buildShoulderStraps('torso');
  const strapsRaincoat = buildShoulderStraps('raincoat');
  const strapsMushroom = buildShoulderStraps('mushroom');
  strapsRaincoat.visible = false;
  strapsMushroom.visible = false;
  torsoSquashGroup.add(strapsBare, strapsRaincoat, strapsMushroom);

  // 4. Messenger Utility Belt & 5 Compact Swaying Hanging Items (aligned with flat-front 8-sided torso)
  const beltGroup = new THREE.Group();
  beltGroup.name = 'protagonist_belt';
  beltGroup.position.set(0, PROTAGONIST_BELT_Y, 0);
  torsoSquashGroup.add(beltGroup);

  const beltBaseR = sampleProtagonistSurfaceRadius('torso', PROTAGONIST_BELT_Y) + 0.010;
  const beltBandProfile = [
    new THREE.Vector2(beltBaseR - 0.006, -0.019),
    new THREE.Vector2(beltBaseR + 0.007, -0.017),
    new THREE.Vector2(beltBaseR + 0.007, 0.017),
    new THREE.Vector2(beltBaseR - 0.006, 0.019),
  ];
  const beltBand = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        beltBandProfile,
        PROTAGONIST_TORSO_SEGMENTS,
        Math.PI / PROTAGONIST_TORSO_SEGMENTS
      )
    ),
    leatherMat
  );
  beltBand.scale.set(PROTAGONIST_TORSO_SCALE.x, 1.0, PROTAGONIST_TORSO_SCALE.z);
  beltBand.position.z = evalTorsoBellyOffsetZ(PROTAGONIST_BELT_Y) * 0.65;
  beltGroup.add(beltBand);

  const beltBuckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.062, 0.048, 0.022)),
    brassMat
  );
  beltBuckle.name = 'protagonist_belt_buckle';
  const buckleCenter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.030, 0.022, 0.026)),
    leatherDarkMat
  );
  const buckleKeeper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.015, 0.044, 0.024)),
    leatherDarkMat
  );
  buckleKeeper.position.set(0.042, 0, 0.002);
  beltBuckle.add(buckleCenter, buckleKeeper);
  beltGroup.add(beltBuckle);

  const beltItems: ProtagonistBeltItemSlot[] = [];

  const registerBeltItem = (
    id: ProtagonistBeltItemSlot['id'],
    angleDeg: number,
    baseRadialOffset: number,
    phaseOffset: number,
    baseOutwardTilt: number,
    buildContent: (holder: THREE.Group) => void
  ) => {
    const angle = (angleDeg * Math.PI) / 180;
    const pivot = new THREE.Group();
    pivot.name = `protagonist_belt_item_${id}`;
    const holder = new THREE.Group();
    holder.rotation.y = Math.PI * 0.5 - angle;
    holder.scale.setScalar(0.84);
    buildContent(holder);
    pivot.add(holder);
    beltGroup.add(pivot);
    beltItems.push({
      id,
      pivot,
      angle,
      phaseOffset,
      baseRadialOffset,
      baseOutwardTilt,
    });
  };

  registerBeltItem('key', -68, 0.018, 0.2, 0.14, (h) => {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.014, 0.0045, 4, 6)), brassMat);
    ring.position.set(0, -0.016, 0.008);
    const bow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.016, 0.0045, 4, 6)), brassMat);
    bow.position.set(0, -0.040, 0.010);
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.056, 4)), brassMat);
    shaft.position.set(0, -0.076, 0.010);
    const toothA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.020, 0.009, 0.008)), brassMat);
    toothA.position.set(0.010, -0.092, 0.010);
    const toothB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.008, 0.008)), brassMat);
    toothB.position.set(0.007, -0.104, 0.010);
    h.add(ring, bow, shaft, toothA, toothB);
  });

  registerBeltItem('pouch', -42, 0.020, 1.35, 0.12, (h) => {
    const loop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.026, 0.015)), leatherDarkMat);
    loop.position.set(0, -0.010, 0.008);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.086, 0.078, 0.046)), leatherMat);
    body.position.set(0, -0.058, 0.026);
    const flap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.090, 0.034, 0.052)), leatherDarkMat);
    flap.position.set(0, -0.030, 0.028);
    const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.018, 0.015)), brassMat);
    clasp.position.set(0, -0.048, 0.052);
    h.add(loop, body, flap, clasp);
  });

  // Twin glowing potion vials (teal + purple) matching the mirror reference image
  registerBeltItem('vial', -134, 0.022, 2.45, 0.14, (h) => {
    const addBottle = (ox: number, oy: number, oz: number, rotZ: number, mat: THREE.Material, scale: number) => {
      const b = new THREE.Group();
      b.position.set(ox, oy, oz);
      b.rotation.z = rotZ;
      b.scale.setScalar(scale);
      const strap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.020, 6)), leatherDarkMat);
      strap.position.set(0, -0.028, 0);
      const cork = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.010, 0.018, 5)), corkMat);
      cork.position.set(0, -0.012, 0);
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.017, 0.022, 6)), brassMat);
      neck.position.set(0, -0.032, 0);
      const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.034, 1)), mat);
      bulb.position.set(0, -0.068, 0);
      b.add(strap, cork, neck, bulb);
      h.add(b);
    };
    addBottle(-0.024, -0.002, 0.020, 0.14, vialTealMat, 0.88);
    addBottle(0.026, -0.012, 0.024, -0.10, vialPurpleMat, 0.96);
  });

  registerBeltItem('rope', 130, 0.020, 3.6, 0.12, (h) => {
    const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.024, 0.018)), leatherDarkMat);
    tie.position.set(0, -0.014, 0.012);
    const coilA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.038, 0.013, 5, 8)), ropeMat);
    coilA.position.set(0, -0.054, 0.020);
    const coilB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.025, 0.011, 5, 8)), ropeMat);
    coilB.position.set(0, -0.054, 0.028);
    h.add(tie, coilA, coilB);
  });

  registerBeltItem('charm', 50, 0.018, 4.75, 0.16, (h) => {
    const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.044, 4)), pendantCordMat);
    cord.position.set(0, -0.024, 0.010);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.010, 0.013, 0.024, 5)), charmStemMat);
    stem.position.set(0, -0.062, 0.012);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.025, 0.022, 6)), charmCapMat);
    cap.position.set(0, -0.044, 0.012);
    const bead = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.009, 0)), brassMat);
    bead.position.set(0, -0.032, 0.012);
    h.add(cord, stem, cap, bead);
  });

  // 5. Wearable Coat Overlays (matching flat-front 8-sided quad-faceted shells with >= 0.048m / 0.058m clearance)
  // A. Yellow Oilskin Raincoat
  const raincoatGroup = new THREE.Group();
  raincoatGroup.name = 'protagonist_raincoat';
  raincoatGroup.visible = false;

  const rcShell = new THREE.Mesh(
    trackGeo(buildSculptedTorsoOrCoatGeometry('raincoat')),
    raincoatMat
  );
  rcShell.name = 'protagonist_raincoat_shell';

  const rcCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.132, 0.174, 0.048, 8)),
    raincoatTrimMat
  );
  rcCollar.position.set(0, 0.604, 0.0);
  rcCollar.rotation.y = Math.PI / 8;
  rcCollar.scale.set(1.00, 1.0, 0.88);

  // Folded hood resting cleanly above the tilted backpack top (~0.515 local)
  const rcBackHood = new THREE.Mesh(
    trackGeo(buildTriFacetedGeometry(new THREE.BoxGeometry(0.20, 0.052, 0.084), false)),
    raincoatMat
  );
  rcBackHood.name = 'protagonist_raincoat_hood';
  rcBackHood.position.set(0, 0.598, 0.148);
  rcBackHood.rotation.x = 0.16;

  raincoatGroup.add(rcShell, rcCollar, rcBackHood);
  for (const by of [0.47, 0.34, 0.11]) {
    const frontZ = sampleProtagonistFlatPanelZ('raincoat', by, 'front');
    const btn = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.028, 0.028, 0.020)),
      raincoatTrimMat
    );
    btn.position.set(0, by, frontZ - 0.011);
    raincoatGroup.add(btn);
  }
  torsoSquashGroup.add(raincoatGroup);

  const buildRaincoatSleeve = (side: -1 | 1): { upper: THREE.Group; forearm: THREE.Group } => {
    const upper = new THREE.Group();
    upper.visible = false;
    const cap = new THREE.Mesh(
      trackGeo(buildTriFacetedGeometry(new THREE.IcosahedronGeometry(0.068, 0), false)),
      raincoatMat
    );
    cap.position.set(-side * 0.020, -0.008, 0.0);
    cap.scale.set(1.10, 0.96, 1.0);
    const upperSleeveRaw = new THREE.CylinderGeometry(0.056, 0.062, 0.160, 6);
    upperSleeveRaw.rotateY(Math.PI / 6);
    const upperSleeve = new THREE.Mesh(
      trackGeo(buildTriFacetedGeometry(upperSleeveRaw, false)),
      raincoatMat
    );
    upperSleeve.position.y = -0.080;
    upper.add(cap, upperSleeve);

    const forearm = new THREE.Group();
    forearm.visible = false;
    const lowerSleeveRaw = new THREE.CylinderGeometry(0.060, 0.068, 0.120, 6);
    lowerSleeveRaw.rotateY(Math.PI / 6);
    const lowerSleeve = new THREE.Mesh(
      trackGeo(buildTriFacetedGeometry(lowerSleeveRaw, false)),
      raincoatMat
    );
    lowerSleeve.position.y = -0.054;
    const cuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.036, 6)),
      raincoatTrimMat
    );
    cuff.rotation.y = Math.PI / 6;
    cuff.position.y = -0.108;
    forearm.add(lowerSleeve, cuff);
    return { upper, forearm };
  };
  const rcSleevePartsL = buildRaincoatSleeve(-1);
  const rcSleevePartsR = buildRaincoatSleeve(1);
  const raincoatSleeveL = rcSleevePartsL.upper;
  const raincoatSleeveR = rcSleevePartsR.upper;
  const raincoatForearmL = rcSleevePartsL.forearm;
  const raincoatForearmR = rcSleevePartsR.forearm;
  armLPivot.add(raincoatSleeveL);
  armRPivot.add(raincoatSleeveR);
  forearmLPivot.add(raincoatForearmL);
  forearmRPivot.add(raincoatForearmR);

  // B. Earthy Spotted Mushroom Coat
  const mushroomCoatGroup = new THREE.Group();
  mushroomCoatGroup.name = 'protagonist_mushroom_coat';
  mushroomCoatGroup.visible = false;

  const mcShell = new THREE.Mesh(
    trackGeo(buildSculptedTorsoOrCoatGeometry('mushroom')),
    mushCoatMat
  );
  mcShell.name = 'protagonist_mushroom_coat_shell';

  const mcGillCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.146, 0.214, 0.046, 8)),
    mushGillMat
  );
  mcGillCollar.position.set(0, 0.604, 0.0);
  mcGillCollar.rotation.y = Math.PI / 8;
  mcGillCollar.scale.set(1.02, 1.0, 0.88);

  const mcMantleRaw = new THREE.CylinderGeometry(0.150, 0.226, 0.048, 8);
  mcMantleRaw.rotateY(Math.PI / 8);
  const mcBackMantle = new THREE.Mesh(
    trackGeo(buildTriFacetedGeometry(mcMantleRaw, false)),
    mushCoatMat
  );
  mcBackMantle.name = 'protagonist_mushroom_coat_mantle';
  mcBackMantle.position.set(0, 0.596, 0.012);
  mcBackMantle.scale.set(1.02, 1.0, 0.90);

  mushroomCoatGroup.add(mcShell, mcGillCollar, mcBackMantle);
  for (const by of [0.47, 0.34, 0.10]) {
    const frontZ = sampleProtagonistFlatPanelZ('mushroom', by, 'front');
    const toggle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.038, 0.024, 0.020)),
      mushGillMat
    );
    toggle.position.set(0, by, frontZ - 0.011);
    mushroomCoatGroup.add(toggle);
  }
  torsoSquashGroup.add(mushroomCoatGroup);

  const buildMushroomSleeve = (side: -1 | 1): { upper: THREE.Group; forearm: THREE.Group } => {
    const upper = new THREE.Group();
    upper.visible = false;
    const cap = new THREE.Mesh(
      trackGeo(buildTriFacetedGeometry(new THREE.IcosahedronGeometry(0.072, 0), false)),
      mushCoatMat
    );
    cap.position.set(-side * 0.022, -0.008, 0.0);
    cap.scale.set(1.12, 0.96, 1.0);
    const upperSleeveRaw = new THREE.CylinderGeometry(0.058, 0.065, 0.158, 6);
    upperSleeveRaw.rotateY(Math.PI / 6);
    const upperSleeve = new THREE.Mesh(
      trackGeo(buildTriFacetedGeometry(upperSleeveRaw, false)),
      mushCoatMat
    );
    upperSleeve.position.y = -0.079;
    upper.add(cap, upperSleeve);

    const forearm = new THREE.Group();
    forearm.visible = false;
    const lowerSleeveRaw = new THREE.CylinderGeometry(0.063, 0.072, 0.116, 6);
    lowerSleeveRaw.rotateY(Math.PI / 6);
    const lowerSleeve = new THREE.Mesh(
      trackGeo(buildTriFacetedGeometry(lowerSleeveRaw, false)),
      mushCoatMat
    );
    lowerSleeve.position.y = -0.052;
    const cuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.076, 0.076, 0.040, 6)),
      mushCuffMat
    );
    cuff.rotation.y = Math.PI / 6;
    cuff.position.y = -0.104;
    forearm.add(lowerSleeve, cuff);
    return { upper, forearm };
  };
  const mcSleevePartsL = buildMushroomSleeve(-1);
  const mcSleevePartsR = buildMushroomSleeve(1);
  const mushroomSleeveL = mcSleevePartsL.upper;
  const mushroomSleeveR = mcSleevePartsR.upper;
  const mushroomForearmL = mcSleevePartsL.forearm;
  const mushroomForearmR = mcSleevePartsR.forearm;
  armLPivot.add(mushroomSleeveL);
  armRPivot.add(mushroomSleeveR);
  forearmLPivot.add(mushroomForearmL);
  forearmRPivot.add(mushroomForearmR);

  // 6. Dynamic Equipment Fitting & Pose Updates (zero per-frame allocations)
  let activeLayer: ProtagonistCoatLayer = 'torso';

  const layoutBeltAndGear = (layer: ProtagonistCoatLayer) => {
    const surfaceBeltR = sampleProtagonistSurfaceRadius(layer, PROTAGONIST_BELT_Y);
    const targetBandR = surfaceBeltR + 0.010;
    const mult = targetBandR / beltBaseR;
    const bellyZ = evalTorsoBellyOffsetZ(PROTAGONIST_BELT_Y);
    beltBand.scale.set(
      PROTAGONIST_TORSO_SCALE.x * mult,
      1.0,
      PROTAGONIST_TORSO_SCALE.z * mult
    );
    beltBand.position.z = bellyZ * 0.65;

    const frontBeltZ =
      sampleProtagonistFlatPanelZ(layer, PROTAGONIST_BELT_Y, 'front') -
      0.010 * PROTAGONIST_TORSO_SCALE.z * PROTAGONIST_FLAT_FACE_COS;
    beltBuckle.position.set(0, 0, frontBeltZ - 0.010);

    for (let i = 0; i < beltItems.length; i++) {
      const item = beltItems[i];
      const itemR = targetBandR + item.baseRadialOffset;
      const sinA = Math.sin(item.angle);
      const zShift = sinA < 0 ? bellyZ : bellyZ * 0.35;
      item.pivot.position.set(
        Math.cos(item.angle) * itemR * PROTAGONIST_TORSO_SCALE.x,
        -0.008,
        zShift + sinA * itemR * PROTAGONIST_TORSO_SCALE.z
      );
    }

    const packZ =
      layer === 'raincoat'
        ? PACK_Z_RAINCOAT
        : layer === 'mushroom'
        ? PACK_Z_MUSHROOM
        : PACK_Z_BARE;
    backpackGroup.position.set(0, PACK_CENTER_Y, packZ);
    strapsBare.visible = layer === 'torso';
    strapsRaincoat.visible = layer === 'raincoat';
    strapsMushroom.visible = layer === 'mushroom';

    const armX =
      layer === 'raincoat'
        ? ARM_X_RAINCOAT
        : layer === 'mushroom'
        ? ARM_X_MUSHROOM
        : ARM_X_BARE;
    armLPivot.position.x = -armX;
    armRPivot.position.x = armX;
  };

  layoutBeltAndGear('torso');

  const syncEquipment = (wearingRaincoat: boolean, wearingMushroomCoat: boolean) => {
    const showRain = Boolean(wearingRaincoat);
    const showMush = Boolean(wearingMushroomCoat) && !showRain;
    raincoatGroup.visible = showRain;
    raincoatSleeveL.visible = showRain;
    raincoatSleeveR.visible = showRain;
    raincoatForearmL.visible = showRain;
    raincoatForearmR.visible = showRain;
    mushroomCoatGroup.visible = showMush;
    mushroomSleeveL.visible = showMush;
    mushroomSleeveR.visible = showMush;
    mushroomForearmL.visible = showMush;
    mushroomForearmR.visible = showMush;

    const nextLayer: ProtagonistCoatLayer = showRain
      ? 'raincoat'
      : showMush
      ? 'mushroom'
      : 'torso';
    if (nextLayer !== activeLayer) {
      activeLayer = nextLayer;
      layoutBeltAndGear(nextLayer);
    }
  };

  const setFirstPersonVisibility = (hideHeadForFirstPerson: boolean) => {
    const showHead = !hideHeadForFirstPerson;
    headMesh.visible = showHead;
    eyeL.visible = showHead;
    eyeR.visible = showHead;
    neckMesh.visible = showHead;
    backpackGroup.visible = showHead;
    heldItemRig.handSocket.visible = showHead;
  };

  let firstPersonCapPitchOffsetX = 0;

  const setFirstPersonViewOffsets = (active: boolean, pitchRad = 0) => {
    if (!active) {
      firstPersonCapPitchOffsetX = 0;
      bodyRoot.position.z = 0;
      capGroup.position.set(0, PROTAGONIST_CAP_BASE_Y, 0.01);
      capGroup.rotation.x = 0;
      return;
    }
    const offsets = computeFirstPersonAvatarOffsets(pitchRad);
    firstPersonCapPitchOffsetX = offsets.capPitchOffsetX;
    bodyRoot.position.z = offsets.bodyBackOffsetZ;
    capGroup.position.set(0, PROTAGONIST_CAP_BASE_Y + offsets.capLiftY, offsets.capBackOffsetZ);
    capGroup.rotation.x = firstPersonCapPitchOffsetX;
  };

  const updatePose = (input: ProtagonistPoseInput) => {
    const pose =
      input.wearingCoat === undefined && activeLayer !== 'torso'
        ? evaluateProtagonistPose({
            elapsed: input.elapsed,
            walkDistance: input.walkDistance,
            horizontalSpeed: input.horizontalSpeed,
            sprinting: input.sprinting,
            crouching: input.crouching,
            crouchAmount: input.crouchAmount,
            wearingCoat: true,
            turnDeltaYaw: input.turnDeltaYaw,
            grounded: input.grounded,
            verticalVelocity: input.verticalVelocity,
            jumpAnticipation: input.jumpAnticipation,
            landingImpact: input.landingImpact,
            airborneLegParity: input.airborneLegParity,
            mounted: input.mounted,
            mountKind: input.mountKind,
            heldItem: input.heldItem,
            pourProgress: input.pourProgress,
          })
        : evaluateProtagonistPose(input);

    bodyRoot.position.y = pose.bodyOffsetY;
    torsoGroup.rotation.set(pose.torsoPitch, pose.torsoYaw, pose.torsoRoll);
    torsoSquashGroup.scale.set(pose.torsoSquashXZ, pose.torsoSquashY, pose.torsoSquashXZ);

    headGroup.position.y = PROTAGONIST_HEAD_BASE_Y * pose.torsoSquashY;
    headGroup.rotation.set(pose.headPitch, -pose.torsoYaw * 0.55, pose.headRoll);
    capGroup.rotation.set(pose.hatPitch + firstPersonCapPitchOffsetX, 0, pose.hatRoll);

    const armY = ARM_PIVOT_Y * pose.torsoSquashY;
    armLPivot.position.y = armY;
    armRPivot.position.y = armY;
    armLPivot.rotation.set(pose.armLRotX, 0, -pose.armSpreadZL);
    armRPivot.rotation.set(pose.armRRotX, 0, pose.armSpreadZR);
    forearmLPivot.rotation.set(pose.elbowLRotX, 0, -pose.elbowSpreadZ);
    forearmRPivot.rotation.set(pose.elbowRRotX, 0, pose.elbowSpreadZ);

    legL.hip.rotation.set(pose.legLRotX, pose.legTurnoutY, -pose.legSpreadZ);
    legR.hip.rotation.set(pose.legRRotX, -pose.legTurnoutY, pose.legSpreadZ);
    legL.knee.rotation.set(pose.kneeLRotX, 0, 0);
    legR.knee.rotation.set(pose.kneeRRotX, 0, 0);
    legL.ankle.rotation.set(pose.ankleLRotX, 0, pose.legSpreadZ);
    legR.ankle.rotation.set(pose.ankleRRotX, 0, -pose.legSpreadZ);

    // Subtle breathing, ambient breeze, stride inertia, turn lean, and outward jump/land flare for hat & brooch pendants
    const windPhase = input.elapsed * 1.35;
    for (let i = 0; i < pendants.length; i++) {
      const p = pendants[i];
      const sc = p.swayScale;
      const sinA = Math.sin(p.angle);
      const cosA = Math.cos(p.angle);
      const windX = Math.sin(windPhase + p.angle * 0.65) * 0.036 * sc;
      const windZ = Math.cos(windPhase * 0.82 + p.phaseOffset * 0.5) * 0.042 * sc;
      const flutter = Math.sin(input.elapsed * 3.1 + p.phaseOffset) * 0.015 * sc;
      const swayA =
        Math.sin(input.elapsed * 2.5 + p.phaseOffset) * pose.pendantSwingBase * sc;
      const swayB =
        Math.cos(pose.stridePhase + p.phaseOffset) * 0.16 * pose.moveWeight * sc;
      const radialFlare = pose.pendantAirFlare * sc;
      p.pivot.rotation.set(
        swayA * sinA + swayB * 0.72 + windX + flutter * 0.5 - radialFlare * sinA,
        0,
        swayA * cosA + pose.pendantSideLean * sc + windZ + flutter + radialFlare * cosA
      );
    }

    // Subtle pendulum sway for compact belt items biased outward so they never dip into the coat
    const invSquashY = 1 / pose.torsoSquashY;
    for (let i = 0; i < beltItems.length; i++) {
      const item = beltItems[i];
      const cosA = Math.cos(item.angle);
      const sinA = Math.sin(item.angle);
      const swayA =
        Math.sin(input.elapsed * 2.9 + item.phaseOffset) * pose.beltItemSwingBase;
      const swayB =
        Math.cos(pose.stridePhase + item.phaseOffset) * 0.13 * pose.moveWeight;
      const outward =
        item.baseOutwardTilt +
        Math.abs(swayA) * 0.35 +
        Math.abs(swayB) * 0.25 +
        pose.pendantAirFlare * 0.45;
      item.pivot.rotation.set(
        -outward * sinA + swayB * 0.45,
        0,
        outward * cosA + swayA * 0.55 + pose.pendantSideLean * 0.5
      );
      item.pivot.scale.set(1, invSquashY, 1);
    }
  };

  // 7. In-place body & hat color customization (reuses existing materials, textures, and color buffers)
  let currentHatColor: HatColorId = DEFAULT_HAT_COLOR_ID;
  let currentBodyColor: BodyColorId = DEFAULT_BODY_COLOR_ID;
  let cachedOriginalBodyColors: Float32Array[] | null = null;

  const tmpBaseTop = new THREE.Color();
  const tmpBaseMid = new THREE.Color();
  const tmpBaseLow = new THREE.Color();
  const tmpTargetTop = new THREE.Color();
  const tmpTargetUpper = new THREE.Color();
  const tmpTargetMid = new THREE.Color();
  const tmpTargetLow = new THREE.Color();
  const tmpSample = new THREE.Color();

  const applyBodyColor = (bodyColor: BodyColorId) => {
    const preset = getBodyColorPreset(bodyColor);
    if (preset.id === currentBodyColor) return;
    currentBodyColor = preset.id;

    // Lazily snapshot original baked plum vertex colors once so restoring 'plum' is exact.
    if (!cachedOriginalBodyColors) {
      cachedOriginalBodyColors = bodyColorGeos.map((g) => {
        const attr = g.attributes.color as THREE.BufferAttribute | undefined;
        return attr ? new Float32Array(attr.array as ArrayLike<number>) : new Float32Array(0);
      });
    }

    if (preset.id === DEFAULT_BODY_COLOR_ID) {
      for (let gi = 0; gi < bodyColorGeos.length; gi++) {
        const attr = bodyColorGeos[gi].attributes.color as THREE.BufferAttribute | undefined;
        const orig = cachedOriginalBodyColors[gi];
        if (!attr || orig.length === 0) continue;
        (attr.array as Float32Array).set(orig);
        attr.needsUpdate = true;
      }
      bodyMat.color.setHex(0xffffff);
      return;
    }

    tmpBaseTop.setHex(0x523b59);
    tmpBaseMid.setHex(0x2e1f35);
    tmpBaseLow.setHex(0x180f1e);
    const baseMidLum = Math.max(1e-4, 0.2126 * tmpBaseMid.r + 0.7152 * tmpBaseMid.g + 0.0722 * tmpBaseMid.b);
    const baseTopLum = Math.max(1e-4, 0.2126 * tmpBaseTop.r + 0.7152 * tmpBaseTop.g + 0.0722 * tmpBaseTop.b);
    const baseLowLum = Math.max(1e-4, 0.2126 * tmpBaseLow.r + 0.7152 * tmpBaseLow.g + 0.0722 * tmpBaseLow.b);

    tmpTargetTop.setHex(preset.topHex);
    tmpTargetUpper.setHex(preset.upperHex);
    tmpTargetMid.setHex(preset.midHex);
    tmpTargetLow.setHex(preset.lowHex);

    for (let gi = 0; gi < bodyColorGeos.length; gi++) {
      const attr = bodyColorGeos[gi].attributes.color as THREE.BufferAttribute | undefined;
      const orig = cachedOriginalBodyColors[gi];
      if (!attr || orig.length === 0) continue;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < orig.length; i += 3) {
        const r = orig[i];
        const g = orig[i + 1];
        const b = orig[i + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (lum >= baseMidLum) {
          const t = Math.min(1, (lum - baseMidLum) / Math.max(1e-4, baseTopLum - baseMidLum));
          if (t < 0.5) {
            tmpSample.copy(tmpTargetMid).lerp(tmpTargetUpper, t * 2);
          } else {
            tmpSample.copy(tmpTargetUpper).lerp(tmpTargetTop, (t - 0.5) * 2);
          }
          const boost = lum > baseTopLum ? Math.min(1.25, lum / baseTopLum) : 1.0;
          arr[i] = Math.min(1, tmpSample.r * boost);
          arr[i + 1] = Math.min(1, tmpSample.g * boost);
          arr[i + 2] = Math.min(1, tmpSample.b * boost);
        } else {
          const aoRatio = Math.max(0.1, lum / baseMidLum);
          const mixLow = Math.min(1, (baseMidLum - lum) / Math.max(1e-4, baseMidLum - baseLowLum));
          tmpSample.copy(tmpTargetMid).lerp(tmpTargetLow, mixLow);
          const lowScale = Math.max(0.18, Math.min(1.0, aoRatio / Math.max(0.25, 1 - mixLow * 0.55)));
          arr[i] = Math.min(1, tmpSample.r * lowScale);
          arr[i + 1] = Math.min(1, tmpSample.g * lowScale);
          arr[i + 2] = Math.min(1, tmpSample.b * lowScale);
        }
      }
      attr.needsUpdate = true;
    }
    bodyMat.color.setHex(0xffffff);
  };

  const applyAppearance = (appearance: PlayerAppearance) => {
    currentHatColor = appearance.hatColor;
    applyHatColor(appearance.hatColor);
    applyBodyColor(appearance.bodyColor);
  };

  const getAppearance = (): PlayerAppearance => ({
    hatColor: currentHatColor,
    bodyColor: currentBodyColor,
  });

  return {
    group,
    bodyRoot,
    torsoGroup,
    headGroup,
    headMesh,
    neckMesh,
    capGroup,
    armLPivot,
    armRPivot,
    forearmLPivot,
    forearmRPivot,
    handItemSocket: heldItemRig.handSocket,
    legLPivot: legL.hip,
    legRPivot: legR.hip,
    kneeLPivot: legL.knee,
    kneeRPivot: legR.knee,
    eyeL,
    eyeR,
    pendants,
    backpackGroup,
    beltGroup,
    beltBuckle,
    beltItems,
    raincoatGroup,
    raincoatSleeveL,
    raincoatSleeveR,
    mushroomCoatGroup,
    mushroomSleeveL,
    mushroomSleeveR,
    syncEquipment,
    syncHeldItem: heldItemRig.syncHeldItem,
    getVisibleHeldItemKind: heldItemRig.getVisibleItemKind,
    setFirstPersonVisibility,
    setFirstPersonViewOffsets,
    updatePose,
    updateGemGlow,
    applyAppearance,
    getAppearance,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
