import { sampleLakeStateAt } from './lakes';
import { CABIN_CENTER, PIER_CENTER } from './physics';
import { bridgeDeckHeightAt, distanceToAnyRoad } from './routes';
import { TOWN_METADATA } from './townCatalog';
import {
  isPointInsideShopInterior,
  isPointOnMirrorCityBridge,
  TOWN_HALF_EXTENT,
} from './townLayout';
import type { AudioVolumeSettings, FaunaSpecies } from './types';

export type FootstepSurface = 'wood' | 'grass' | 'stone' | 'water';
export type AudioCategory = 'sfx' | 'ambience' | 'voices';

export type ItemCollectSoundVariant = 'herb' | 'critter' | 'tool' | 'parcel';
export type PotionConsumeSoundVariant = 'heal' | 'sprint' | 'oil' | 'sound' | 'sweet' | 'tea';

export interface RetroChipNote {
  offset: number;
  duration: number;
  freq: number;
  endFreq?: number;
  wave: OscillatorType;
  volume: number;
}

export function getRetroItemCollectSequence(
  variant: ItemCollectSoundVariant = 'herb'
): RetroChipNote[] {
  switch (variant) {
    case 'critter':
      return [
        { offset: 0, duration: 0.06, freq: 587.33, wave: 'square', volume: 0.048 },
        { offset: 0.055, duration: 0.06, freq: 739.99, wave: 'square', volume: 0.048 },
        { offset: 0.11, duration: 0.06, freq: 880.0, wave: 'square', volume: 0.052 },
        { offset: 0.165, duration: 0.12, freq: 1174.66, wave: 'square', volume: 0.052 },
      ];
    case 'tool':
      return [
        { offset: 0, duration: 0.055, freq: 440.0, wave: 'square', volume: 0.045 },
        { offset: 0.055, duration: 0.095, freq: 659.25, wave: 'square', volume: 0.05 },
      ];
    case 'parcel':
      return [
        { offset: 0, duration: 0.065, freq: 293.66, wave: 'triangle', volume: 0.062 },
        { offset: 0.055, duration: 0.065, freq: 392.0, wave: 'square', volume: 0.045 },
        { offset: 0.115, duration: 0.11, freq: 523.25, wave: 'square', volume: 0.05 },
      ];
    case 'herb':
    default:
      return [
        { offset: 0, duration: 0.05, freq: 523.25, wave: 'square', volume: 0.045 },
        { offset: 0.05, duration: 0.055, freq: 659.25, wave: 'square', volume: 0.05 },
        { offset: 0.1, duration: 0.1, freq: 783.99, wave: 'square', volume: 0.05 },
      ];
  }
}

export function getRetroPotionConsumeSequence(
  variant: PotionConsumeSoundVariant = 'heal'
): RetroChipNote[] {
  switch (variant) {
    case 'sprint':
      return [
        { offset: 0, duration: 0.055, freq: 392.0, wave: 'square', volume: 0.115 },
        { offset: 0.05, duration: 0.055, freq: 523.25, wave: 'square', volume: 0.115 },
        { offset: 0.1, duration: 0.055, freq: 659.25, wave: 'square', volume: 0.125 },
        { offset: 0.15, duration: 0.065, freq: 783.99, wave: 'square', volume: 0.125 },
        { offset: 0.21, duration: 0.14, freq: 1046.5, wave: 'square', volume: 0.135 },
      ];
    case 'oil':
      return [
        { offset: 0, duration: 0.07, freq: 246.94, endFreq: 185.0, wave: 'triangle', volume: 0.14 },
        { offset: 0.08, duration: 0.07, freq: 293.66, endFreq: 220.0, wave: 'triangle', volume: 0.14 },
        { offset: 0.16, duration: 0.09, freq: 440.0, endFreq: 587.33, wave: 'square', volume: 0.105 },
      ];
    case 'sound':
      return [
        { offset: 0, duration: 0.08, freq: 659.25, endFreq: 987.77, wave: 'square', volume: 0.12 },
        { offset: 0.09, duration: 0.11, freq: 987.77, endFreq: 783.99, wave: 'square', volume: 0.095 },
        { offset: 0.21, duration: 0.14, freq: 783.99, endFreq: 523.25, wave: 'square', volume: 0.072 },
      ];
    case 'sweet':
      return [
        { offset: 0, duration: 0.055, freq: 880.0, wave: 'square', volume: 0.095 },
        { offset: 0.055, duration: 0.055, freq: 1174.66, wave: 'square', volume: 0.105 },
        { offset: 0.11, duration: 0.11, freq: 1318.51, wave: 'square', volume: 0.105 },
      ];
    case 'tea':
      return [
        { offset: 0, duration: 0.08, freq: 349.23, endFreq: 440.0, wave: 'triangle', volume: 0.13 },
        { offset: 0.085, duration: 0.08, freq: 440.0, endFreq: 523.25, wave: 'triangle', volume: 0.14 },
        { offset: 0.17, duration: 0.085, freq: 587.33, wave: 'sine', volume: 0.13 },
        { offset: 0.255, duration: 0.15, freq: 698.46, wave: 'triangle', volume: 0.14 },
      ];
    case 'heal':
    default:
      return [
        // 8-bit cork pop + stepped liquid gulps + sparkling heal arpeggio
        { offset: 0.0, duration: 0.055, freq: 330.0, endFreq: 660.0, wave: 'square', volume: 0.105 },
        { offset: 0.18, duration: 0.09, freq: 240.0, endFreq: 340.0, wave: 'triangle', volume: 0.15 },
        { offset: 0.36, duration: 0.09, freq: 270.0, endFreq: 380.0, wave: 'triangle', volume: 0.15 },
        { offset: 0.54, duration: 0.09, freq: 310.0, endFreq: 440.0, wave: 'triangle', volume: 0.15 },
        { offset: 0.72, duration: 0.065, freq: 523.25, wave: 'square', volume: 0.105 },
        { offset: 0.785, duration: 0.065, freq: 659.25, wave: 'square', volume: 0.115 },
        { offset: 0.85, duration: 0.14, freq: 783.99, wave: 'square', volume: 0.125 },
      ];
  }
}

export function getRetroSneezeSequence(): RetroChipNote[] {
  return [
    // Quick 8-bit pre-sneeze inhale + crisp descending "Atchim!" chirp
    { offset: 0.0, duration: 0.055, freq: 290, endFreq: 470, wave: 'triangle', volume: 0.09 },
    { offset: 0.105, duration: 0.045, freq: 880, endFreq: 420, wave: 'square', volume: 0.125 },
    { offset: 0.145, duration: 0.095, freq: 410, endFreq: 160, wave: 'square', volume: 0.115 },
  ];
}

export function getRetroDragonflyBurstSequence(
  kind: 'takeoff' | 'land'
): RetroChipNote[] {
  if (kind === 'takeoff') {
    return [
      { offset: 0, duration: 0.055, freq: 196.0, endFreq: 261.63, wave: 'square', volume: 0.105 },
      { offset: 0.055, duration: 0.055, freq: 261.63, endFreq: 349.23, wave: 'square', volume: 0.115 },
      { offset: 0.11, duration: 0.07, freq: 392.0, endFreq: 523.25, wave: 'square', volume: 0.115 },
      { offset: 0.18, duration: 0.11, freq: 523.25, endFreq: 659.25, wave: 'triangle', volume: 0.13 },
    ];
  }
  return [
    { offset: 0, duration: 0.06, freq: 440.0, endFreq: 330.0, wave: 'square', volume: 0.105 },
    { offset: 0.06, duration: 0.07, freq: 311.13, endFreq: 220.0, wave: 'square', volume: 0.095 },
    { offset: 0.13, duration: 0.09, freq: 164.81, endFreq: 110.0, wave: 'triangle', volume: 0.14 },
  ];
}

export interface NightAmbienceProfile {
  droneGain: number;
  windGain: number;
  cricketBedGain: number;
  nightEventRate: number;
}

export interface DragonflyFlightAudioInput {
  active: boolean;
  mounted: boolean;
  speed3d: number;
  verticalSpeed: number;
  bankAngle: number;
  boostActive: boolean;
  altitude: number;
  groundRunFactor?: number;
  dfX: number;
  dfY: number;
  dfZ: number;
  listenerX: number;
  listenerY: number;
  listenerZ: number;
}

export interface DragonflyFlightAudioParams {
  distance: number;
  wingGain: number;
  wingFreqHz: number;
  wingSubFreqHz: number;
  wingFlutterHz: number;
  wingFilterHz: number;
  wingNoiseGain: number;
  flightWindGain: number;
  flightWindFreqHz: number;
  flightWindPan: number;
}

export interface NarrativeTypewriterTickParams {
  pitchMultiplier: number;
  gainMultiplier: number;
  toneFreqStartHz: number;
  toneFreqEndHz: number;
  toneLowpassHz: number;
  toneGain: number;
  toneDurationSec: number;
  clickBandpassHz: number;
  clickGain: number;
  clickDurationSec: number;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function computeNarrativeTypewriterTickParams(options?: {
  pitchMultiplier?: number;
  gainMultiplier?: number;
  pitchJitterRand?: number;
  gainJitterRand?: number;
}): NarrativeTypewriterTickParams {
  const basePitch = clamp(
    Number.isFinite(options?.pitchMultiplier) ? (options!.pitchMultiplier as number) : 1,
    0.76,
    1.24
  );
  const baseGain = clamp(
    Number.isFinite(options?.gainMultiplier) ? (options!.gainMultiplier as number) : 1,
    0.88,
    1.12
  );
  const pitchRand = clamp(
    Number.isFinite(options?.pitchJitterRand) ? (options!.pitchJitterRand as number) : 0.5,
    0,
    1
  );
  const gainRand = clamp(
    Number.isFinite(options?.gainJitterRand) ? (options!.gainJitterRand as number) : 0.5,
    0,
    1
  );

  const pitchMultiplier = clamp(basePitch + (pitchRand - 0.5) * 0.05, 0.75, 1.25);
  const gainMultiplier = clamp(baseGain + (gainRand - 0.5) * 0.06, 0.88, 1.12);

  return {
    pitchMultiplier,
    gainMultiplier,
    toneFreqStartHz: Math.round(230 * pitchMultiplier * 10) / 10,
    toneFreqEndHz: Math.round(212 * pitchMultiplier * 10) / 10,
    toneLowpassHz: Math.round(580 * pitchMultiplier),
    toneGain: Number((0.025 * gainMultiplier).toFixed(5)),
    toneDurationSec: 0.036,
    clickBandpassHz: Math.round(1120 * pitchMultiplier),
    clickGain: Number((0.032 * gainMultiplier).toFixed(5)),
    clickDurationSec: 0.016,
  };
}

export function detectFootstepSurface(x: number, z: number): FootstepSurface {
  // Cabin interior floor (7.2m x 7.2m) & front porch deck (7.4m x 1.8m at z=4.4)
  if (Math.abs(x - CABIN_CENTER.x) <= 3.65 && z >= CABIN_CENTER.z - 3.65 && z <= CABIN_CENTER.z + 5.3) {
    return 'wood';
  }
  // Wooden pier deck (3.4m x 6.2m at PIER_CENTER)
  if (Math.abs(x - PIER_CENTER.x) <= 1.75 && Math.abs(z - PIER_CENTER.z) <= 3.15) {
    return 'wood';
  }
  // Narrow wooden bridges over forest ravines
  if (bridgeDeckHeightAt(x, z) > -Infinity) {
    return 'wood';
  }
  // Walkable wooden shop interiors inside the 3 towns
  if (isPointInsideShopInterior(x, z)) {
    return 'wood';
  }
  // Canal wooden plank bridges inside Ponte do Espelho d'Água
  if (isPointOnMirrorCityBridge(x, z)) {
    return 'wood';
  }
  // Paved town plazas/streets or cobblestone roads
  for (const t of TOWN_METADATA) {
    if (
      Math.abs(x - t.center.x) <= TOWN_HALF_EXTENT + 1 &&
      Math.abs(z - t.center.z) <= TOWN_HALF_EXTENT + 1
    ) {
      return 'stone';
    }
  }
  if (distanceToAnyRoad(x, z) <= 1.65) {
    return 'stone';
  }
  if (sampleLakeStateAt(x, z).inLake) {
    return 'water';
  }
  return 'grass';
}

export function computeNightAmbienceProfile(
  nightFactor: number,
  outdoors: boolean
): NightAmbienceProfile {
  const nf = clamp(nightFactor, 0, 1);
  const outdoorScale = outdoors ? 1.0 : 0.34;
  const cricketFade = clamp((nf - 0.14) / 0.5, 0, 1);
  const droneFade = clamp((nf - 0.14) / 0.5, 0, 1);
  return {
    droneGain: droneFade * 0.07,
    windGain: (0.03 + nf * 0.082) * (outdoors ? 1.0 : 0.34),
    cricketBedGain: cricketFade * 0.038 * outdoorScale,
    nightEventRate: nf > 0.18 ? (0.45 + nf * 0.85) * (outdoors ? 1.0 : 0.4) : 0,
  };
}

export function computeDragonflyFlightAudioParams(
  input: DragonflyFlightAudioInput
): DragonflyFlightAudioParams {
  const dx = input.dfX - input.listenerX;
  const dy = input.dfY - input.listenerY;
  const dz = input.dfZ - input.listenerZ;
  const distance = Math.hypot(dx, dy, dz);

  if (!input.active) {
    return {
      distance,
      wingGain: 0,
      wingFreqHz: 108,
      wingSubFreqHz: 216,
      wingFlutterHz: 14,
      wingFilterHz: 380,
      wingNoiseGain: 0,
      flightWindGain: 0,
      flightWindFreqHz: 280,
      flightWindPan: 0,
    };
  }

  if (!input.mounted) {
    // Parked / idling dragonfly near the cabin: gentle positional wing buzz audible within ~28m
    const farFade = distance >= 28 ? 0 : clamp(1 - Math.max(0, distance - 18) / 10, 0, 1);
    return {
      distance,
      wingGain: 0.078 * farFade,
      wingFreqHz: 98,
      wingSubFreqHz: 196,
      wingFlutterHz: 13.5,
      wingFilterHz: 390,
      wingNoiseGain: 0.054 * farFade,
      flightWindGain: 0,
      flightWindFreqHz: 280,
      flightWindPan: 0,
    };
  }

  const speedNorm = clamp(input.speed3d / 20, 0, 1.35);
  const climbEffort = clamp(Math.abs(input.verticalSpeed) / 10, 0, 1);
  const boostFactor = input.boostActive ? 1 : 0;
  const altFactor = clamp(input.altitude / 24, 0, 1);
  const groundRunFactor = clamp(input.groundRunFactor ?? 0, 0, 1);
  const aerialMix = 1 - groundRunFactor;

  const effort = clamp(speedNorm * 0.65 + climbEffort * 0.25 + boostFactor * 0.35, 0, 1.3);

  const wingGain = (0.095 + effort * 0.056) * aerialMix;
  const wingFreqHz = 112 + effort * 24;
  const wingSubFreqHz = wingFreqHz * 2;
  const wingFlutterHz = 21 + effort * 11;
  const wingFilterHz = 460 + effort * 340;
  const wingNoiseGain = (0.068 + effort * 0.048) * aerialMix;

  // Rushing wind builds with airspeed, altitude, and dive/climb speed (gentler when running on ground)
  const flightWindGain =
    clamp(
      0.016 + speedNorm * 0.145 + altFactor * 0.036 + climbEffort * 0.04 + boostFactor * 0.055,
      0,
      0.26
    ) * (0.28 + 0.72 * aerialMix);
  const flightWindFreqHz = clamp(290 + speedNorm * 680 + climbEffort * 190 + boostFactor * 220, 260, 1380);
  const flightWindPan = clamp(-input.bankAngle * 2.2, -0.35, 0.35);

  return {
    distance,
    wingGain,
    wingFreqHz,
    wingSubFreqHz,
    wingFlutterHz,
    wingFilterHz,
    wingNoiseGain,
    flightWindGain,
    flightWindFreqHz,
    flightWindPan,
  };
}

export interface DragonflyWingBeatParams {
  intervalSec: number;
  freqHz: number;
  endFreqHz: number;
  durationSec: number;
  volume: number;
  filterHz: number;
}

export function computeDragonflyWingBeatParams(
  speed3d: number,
  verticalSpeed: number,
  boostActive: boolean,
  beatParity = 0
): DragonflyWingBeatParams {
  const speedNorm = clamp(speed3d / 20, 0, 1.35);
  const climbEffort = clamp(Math.abs(verticalSpeed) / 10, 0, 1);
  const effort = clamp(
    speedNorm * 0.65 + climbEffort * 0.25 + (boostActive ? 0.35 : 0),
    0,
    1.25
  );

  // Natural rapid dragonfly wingbeat cadence with soft low air-thrum + airy bandpass sweep
  const intervalSec = clamp(0.118 - effort * 0.036, 0.072, 0.125);
  const freqHz = 82 + effort * 24 + (beatParity % 2 === 0 ? 0 : 7);
  const endFreqHz = freqHz * 0.62;
  const durationSec = clamp(0.044 - effort * 0.008, 0.028, 0.046);
  const volume = clamp(0.024 + effort * 0.016, 0.022, 0.044);
  const filterHz = clamp(350 + effort * 140, 320, 520);

  return {
    intervalSec,
    freqHz,
    endFreqHz,
    durationSec,
    volume,
    filterHz,
  };
}

export interface Thunder3DAudioInput {
  kind: 'distant' | 'near';
  strikeX: number;
  strikeY: number;
  strikeZ: number;
  listenerX: number;
  listenerY: number;
  listenerZ: number;
  listenerFwdX?: number;
  listenerFwdZ?: number;
  outdoors: boolean;
}

export interface Thunder3DAudioParams {
  distance: number;
  stereoPan: number;
  elevationRatio: number;
  rumblePeakGain: number;
  lowpassStartHz: number;
  lowpassEndHz: number;
  crackGain: number;
  subGain: number;
  echoDelaySec: number;
  echoGain: number;
  strikeSparkGain: number;
}

export function computeThunder3DAudioParams(
  input: Thunder3DAudioInput
): Thunder3DAudioParams {
  const dx = input.strikeX - input.listenerX;
  const dy = input.strikeY - input.listenerY;
  const dz = input.strikeZ - input.listenerZ;
  const distance = Math.max(1, Math.hypot(dx, dy, dz));
  const shelterMult = input.outdoors ? 1.0 : 0.38;

  const fwdX = input.listenerFwdX ?? 0;
  const fwdZ = input.listenerFwdZ ?? -1;
  const fwdLen = Math.hypot(fwdX, fwdZ) || 1;
  const nfX = fwdX / fwdLen;
  const nfZ = fwdZ / fwdLen;
  // Right vector in XZ plane: (-nfZ, nfX) -> matches THREE right-handed world
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);

  const elevationRatio = clamp(dy / distance, -1, 1);

  // Air absorption reduces high frequencies as distance increases (18m..125m)
  const distNorm = clamp((distance - 18) / 105, 0, 1);
  const isNear = input.kind === 'near';

  const rumblePeakGain =
    (isNear ? 0.62 - distNorm * 0.12 : 0.38 - distNorm * 0.1) * shelterMult;
  const lowpassStartHz = isNear
    ? (input.outdoors ? 1480 - distNorm * 420 : 420)
    : (input.outdoors ? 360 - distNorm * 110 : 170);
  const lowpassEndHz = isNear ? 68 : 50;

  const crackGain = isNear
    ? (0.42 - distNorm * 0.1) * shelterMult
    : 0.085 * (1 - distNorm * 0.45) * shelterMult;
  const subGain = isNear ? 0.38 * shelterMult : 0.15 * shelterMult;

  const echoDelaySec = isNear
    ? 0.46 + distNorm * 0.14
    : 0.68 + distNorm * 0.24;
  const echoGain =
    (isNear ? 0.25 : 0.18) * shelterMult;
  const strikeSparkGain = isNear
    ? 0.32 * shelterMult
    : 0.11 * shelterMult;

  return {
    distance,
    stereoPan,
    elevationRatio,
    rumblePeakGain,
    lowpassStartHz,
    lowpassEndHz,
    crackGain,
    subGain,
    echoDelaySec,
    echoGain,
    strikeSparkGain,
  };
}

export interface RainAudioProfile {
  lightFilterHz: number;
  lightGain: number;
  heavyFilterHz: number;
  heavyGain: number;
}

export function computeRainAudioProfile(
  rainIntensity: number,
  outdoors: boolean
): RainAudioProfile {
  const r = clamp(rainIntensity, 0, 1);
  if (r <= 0.01) {
    return {
      lightFilterHz: outdoors ? 360 : 220,
      lightGain: 0,
      heavyFilterHz: outdoors ? 195 : 130,
      heavyGain: 0,
    };
  }
  const shelterMult = outdoors ? 1.0 : 0.44;
  const heavyNorm = clamp((r - 0.32) / 0.68, 0, 1);
  const lightFilterHz = outdoors ? 360 + r * 170 : 220 + r * 80;
  const lightGain = (0.038 + Math.min(1, r * 1.3) * 0.076) * shelterMult;
  const heavyFilterHz = outdoors ? 195 + heavyNorm * 115 : 130 + heavyNorm * 65;
  const heavyGain = heavyNorm * heavyNorm * 0.115 * shelterMult;
  return {
    lightFilterHz,
    lightGain,
    heavyFilterHz,
    heavyGain,
  };
}

export const CABIN_HEARTH_POS = {
  x: CABIN_CENTER.x - 2.62,
  y: 0.48,
  z: CABIN_CENTER.z - 1.82,
};

export interface CabinHearthAudioInput {
  listenerX: number;
  listenerY: number;
  listenerZ: number;
  listenerFwdX?: number;
  listenerFwdZ?: number;
  inCabin: boolean;
  cauldronActive?: boolean;
  hearthLit?: boolean;
  nightFactor?: number;
}

export interface CabinHearthAudioProfile {
  distance: number;
  proximity: number;
  stereoPan: number;
  spatialAttenuation: number;
  bedGain: number;
  bedFilterHz: number;
  crackleGainScale: number;
}

export function computeCabinHearthAudioProfile(
  input: CabinHearthAudioInput
): CabinHearthAudioProfile {
  const dx = CABIN_HEARTH_POS.x - input.listenerX;
  const dy = CABIN_HEARTH_POS.y - input.listenerY;
  const dz = CABIN_HEARTH_POS.z - input.listenerZ;
  const distance = Math.max(0.65, Math.hypot(dx, dy, dz));

  const fwdX = input.listenerFwdX ?? 0;
  const fwdZ = input.listenerFwdZ ?? -1;
  const fwdLen = Math.hypot(fwdX, fwdZ) || 1;
  const nfX = fwdX / fwdLen;
  const nfZ = fwdZ / fwdLen;
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);

  if (!input.inCabin || input.hearthLit === false) {
    return {
      distance,
      proximity: 0,
      stereoPan,
      spatialAttenuation: 0,
      bedGain: 0,
      bedFilterHz: 220,
      crackleGainScale: 0,
    };
  }

  const proximity = clamp(1 - (distance - 1.15) / 4.2, 0.14, 1);
  const spatialAttenuation = clamp(
    1.15 / (1.15 + 1.45 * Math.max(0, distance - 1.15)),
    0.12,
    1
  );
  const nf = clamp(input.nightFactor ?? 0, 0, 1);
  const brewBoost = input.cauldronActive ? 1.16 : 1.0;

  return {
    distance,
    proximity,
    stereoPan,
    spatialAttenuation,
    bedGain: (0.095 + nf * 0.018) * brewBoost,
    bedFilterHz: 250 + proximity * 215 + (input.cauldronActive ? 45 : 0),
    crackleGainScale: (0.45 + 0.75 * proximity) * brewBoost,
  };
}

export const MASTER_HEADROOM_BOOST = 3.25;
export const SFX_BUS_BOOST = 1.35;
export const AMBIENCE_BUS_BOOST = 1.45;
export const VOICES_BUS_BOOST = 1.35;

export const INTERACT_SFX_VOLUMES = {
  primary: 0.048,
  secondary: 0.04,
} as const;

export const MASTER_LIMITER_CONFIG = {
  threshold: -7,
  knee: 6,
  ratio: 12,
  attack: 0.002,
  release: 0.12,
} as const;

export function shapeVolumeSliderCurve(rawVolume: number): number {
  const norm = clamp(Number.isFinite(rawVolume) ? rawVolume : 1, 0, 1);
  if (norm <= 0) return 0;
  return Math.pow(norm, 0.82);
}

export interface AudioBusGainsInput extends AudioVolumeSettings {
  muted: boolean;
}

export interface AudioBusGains {
  masterGain: number;
  sfxGain: number;
  ambienceGain: number;
  voicesGain: number;
}

export function computeAudioBusGains(input: AudioBusGainsInput): AudioBusGains {
  const masterCurve = shapeVolumeSliderCurve(input.masterVolume);
  const sfxCurve = shapeVolumeSliderCurve(input.sfxVolume);
  const ambienceCurve = shapeVolumeSliderCurve(input.ambienceVolume);
  const voicesCurve = shapeVolumeSliderCurve(input.voicesVolume);
  return {
    masterGain: input.muted ? 0 : masterCurve * MASTER_HEADROOM_BOOST,
    sfxGain: sfxCurve * SFX_BUS_BOOST,
    ambienceGain: ambienceCurve * AMBIENCE_BUS_BOOST,
    voicesGain: voicesCurve * VOICES_BUS_BOOST,
  };
}

export interface PlushSqueezeAudioParams {
  pitchMult: number;
  squeakStartHz: number;
  squeakPeakHz: number;
  squeakEndHz: number;
  reboundHz: number;
  noiseCenterHz: number;
  durationSec: number;
}

export function computePlushSqueezeAudioParams(
  squeezeCount = 0,
  pitchJitter = 0.5
): PlushSqueezeAudioParams {
  const safeJitter = clamp(Number.isFinite(pitchJitter) ? pitchJitter : 0.5, 0, 1);
  const stepOffset = ((Math.max(0, Math.floor(squeezeCount)) % 3) - 1) * 0.035;
  const pitchMult = clamp(0.93 + safeJitter * 0.16 + stepOffset, 0.85, 1.18);
  return {
    pitchMult,
    squeakStartHz: Math.round(520 * pitchMult),
    squeakPeakHz: Math.round(790 * pitchMult),
    squeakEndHz: Math.round(610 * pitchMult),
    reboundHz: Math.round(415 * pitchMult),
    noiseCenterHz: Math.round(780 * pitchMult),
    durationSec: 0.24,
  };
}

export type NightForestSoundVariant =
  | 'whisper_distant'
  | 'ghostly_sigh'
  | 'owl_hoot'
  | 'leaf_rustle'
  | 'twig_snap';

export const NIGHT_FOREST_SOUND_VARIANTS: readonly NightForestSoundVariant[] = [
  'whisper_distant',
  'ghostly_sigh',
  'owl_hoot',
  'leaf_rustle',
  'twig_snap',
];

export type DayNatureSoundVariant =
  | 'day_bird_soft'
  | 'day_bird_coo'
  | 'day_cricket'
  | 'day_cicada'
  | 'day_breeze';

export const DAY_NATURE_SOUND_VARIANTS: readonly DayNatureSoundVariant[] = [
  'day_bird_soft',
  'day_bird_coo',
  'day_cricket',
  'day_cicada',
  'day_breeze',
];

export function selectNextAmbientVariant<T extends string>(
  variants: readonly T[],
  lastVariant: T | null,
  randomValue = Math.random()
): T {
  if (variants.length === 0) {
    throw new Error('variants must not be empty');
  }
  if (variants.length === 1) return variants[0];
  const pool = lastVariant ? variants.filter((v) => v !== lastVariant) : variants;
  const r = clamp(Number.isFinite(randomValue) ? randomValue : 0, 0, 0.999999);
  const idx = Math.floor(r * pool.length);
  return pool[idx] ?? pool[0];
}

export interface ScatteredNaturePosition {
  x: number;
  y: number;
  z: number;
  distance: number;
  stereoPan: number;
}

export function computeScatteredNaturePosition(
  listenerX: number,
  listenerY: number,
  listenerZ: number,
  minRadius: number,
  maxRadius: number,
  angleRad: number,
  yOffset: number,
  uRadius = 0.5,
  listenerFwdX = 0,
  listenerFwdZ = -1
): ScatteredNaturePosition {
  const r = minRadius + clamp(uRadius, 0, 1) * Math.max(0, maxRadius - minRadius);
  const dx = Math.cos(angleRad) * r;
  const dz = Math.sin(angleRad) * r;
  const fwdLen = Math.hypot(listenerFwdX, listenerFwdZ) || 1;
  const nfX = listenerFwdX / fwdLen;
  const nfZ = listenerFwdZ / fwdLen;
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);
  return {
    x: listenerX + dx,
    y: listenerY + yOffset,
    z: listenerZ + dz,
    distance: r,
    stereoPan,
  };
}

export function computeDayNatureAudioProfile(
  nightFactor: number,
  outdoors: boolean
): { active: boolean; intervalMinSec: number; intervalMaxSec: number; maxFilterHz: number } {
  const nf = clamp(nightFactor, 0, 1);
  return {
    active: outdoors && nf < 0.45,
    intervalMinSec: 3.0,
    intervalMaxSec: 6.4,
    maxFilterHz: 2500,
  };
}

// =========================================================================
// [Sons de Suspense Noturno] Progressão orgânica -> psicológica sem monstros visíveis
// =========================================================================

export type NightSuspenseStage = 'early' | 'mid' | 'intense';

export type NightSuspenseSoundKind =
  | 'distant_footsteps'
  | 'bush_rustle'
  | 'twig_crunch'
  | 'eerie_whistle'
  | 'distant_whisper'
  | 'muffled_murmur'
  | 'hollow_breath'
  | 'unsettling_scrape';

export const EARLY_NIGHT_SUSPENSE_VARIANTS: readonly NightSuspenseSoundKind[] = [
  'bush_rustle',
  'twig_crunch',
  'distant_footsteps',
  'distant_whisper',
  'eerie_whistle',
];

export const MID_NIGHT_SUSPENSE_VARIANTS: readonly NightSuspenseSoundKind[] = [
  'bush_rustle',
  'twig_crunch',
  'distant_footsteps',
  'distant_whisper',
  'eerie_whistle',
  'hollow_breath',
];

export const INTENSE_NIGHT_SUSPENSE_VARIANTS: readonly NightSuspenseSoundKind[] = [
  'bush_rustle',
  'twig_crunch',
  'distant_footsteps',
  'distant_whisper',
  'eerie_whistle',
  'muffled_murmur',
  'hollow_breath',
  'unsettling_scrape',
];

export interface NightSuspenseInput {
  nightFactor: number;
  escalation: number;
  day: number;
  completedDeliveriesCount: number;
  inCabinSafeZone: boolean;
  inCabin: boolean;
  hasVisibleOrChasingMonster: boolean;
  inShopInterior?: boolean;
  inTownSanctuary?: boolean;
}

export interface NightSuspenseProfile {
  active: boolean;
  stage: NightSuspenseStage;
  intensity: number;
  intervalMinSec: number;
  intervalMaxSec: number;
  gainScale: number;
  availableSounds: readonly NightSuspenseSoundKind[];
}

export interface NightSuspenseDirectorState {
  cooldownSec: number;
  lastKind: NightSuspenseSoundKind | null;
  wasActive: boolean;
}

export interface NightSuspenseTrigger {
  kind: NightSuspenseSoundKind;
  stage: NightSuspenseStage;
  intensity: number;
  gainScale: number;
  angleRad: number;
  distance: number;
  variationSeed: number;
  pitchScale?: number;
  volumeJitter?: number;
}

export interface NightSuspenseSpatialParams {
  pos: ScatteredNaturePosition;
  stereoPan: number;
  distanceAtten: number;
  pitchScale: number;
  volumeScale: number;
}

export function computeNightSuspenseSpatialParams(
  trigger: NightSuspenseTrigger,
  listenerPos: { x: number; y: number; z: number },
  listenerFwd: { x: number; z: number }
): NightSuspenseSpatialParams {
  const isGroundSound =
    trigger.kind === 'distant_footsteps' ||
    trigger.kind === 'bush_rustle' ||
    trigger.kind === 'twig_crunch';
  const yOffset = isGroundSound
    ? -0.6 + trigger.variationSeed * 0.5
    : 0.6 + trigger.variationSeed * 2.6;
  const pos = computeScatteredNaturePosition(
    listenerPos.x,
    listenerPos.y,
    listenerPos.z,
    Math.max(8, trigger.distance * 0.92),
    Math.max(10, trigger.distance * 1.08),
    trigger.angleRad,
    yOffset,
    0.5,
    listenerFwd.x,
    listenerFwd.z
  );
  const pitchScale = clamp(
    trigger.pitchScale ?? 0.85 + trigger.variationSeed * 0.32,
    0.78,
    1.24
  );
  const volumeJitter = clamp(
    trigger.volumeJitter ?? 0.82 + ((trigger.variationSeed * 1.73) % 1) * 0.32,
    0.7,
    1.25
  );
  const distanceAtten = clamp(1 - (pos.distance - 8) / 30, 0.28, 0.94);
  const volumeScale = distanceAtten * clamp(trigger.gainScale, 0.65, 1.35) * volumeJitter;
  return {
    pos,
    stereoPan: pos.stereoPan,
    distanceAtten,
    pitchScale,
    volumeScale,
  };
}

export function computeNightSuspenseProfile(
  input: NightSuspenseInput
): NightSuspenseProfile {
  const nf = clamp(Number.isFinite(input.nightFactor) ? input.nightFactor : 0, 0, 1);
  const active =
    !input.inCabinSafeZone &&
    !input.inCabin &&
    !input.inShopInterior &&
    !input.inTownSanctuary &&
    !input.hasVisibleOrChasingMonster &&
    nf >= 0.22;

  if (!active) {
    return {
      active: false,
      stage: 'early',
      intensity: 0,
      intervalMinSec: 11.0,
      intervalMaxSec: 19.5,
      gainScale: 0,
      availableSounds: EARLY_NIGHT_SUSPENSE_VARIANTS,
    };
  }

  const nightProgress = clamp(((Number.isFinite(input.escalation) ? input.escalation : 0.12) - 0.12) / 0.95, 0, 1);
  const dayProgress = clamp((Math.max(1, input.day || 1) - 1) / 2.5, 0, 1);
  const deliveryProgress = clamp(Math.max(0, input.completedDeliveriesCount || 0) / 4, 0, 1);
  const intensity = clamp(
    nightProgress * 0.45 + Math.max(dayProgress, deliveryProgress * 0.85) * 0.55,
    0,
    1
  );

  if (intensity < 0.34) {
    return {
      active: true,
      stage: 'early',
      intensity,
      intervalMinSec: 9.5,
      intervalMaxSec: 18.0,
      gainScale: 0.76 + intensity * 0.45,
      availableSounds: EARLY_NIGHT_SUSPENSE_VARIANTS,
    };
  }

  if (intensity < 0.62) {
    return {
      active: true,
      stage: 'mid',
      intensity,
      intervalMinSec: 7.8,
      intervalMaxSec: 15.0,
      gainScale: 0.88 + (intensity - 0.34) * 0.52,
      availableSounds: MID_NIGHT_SUSPENSE_VARIANTS,
    };
  }

  return {
    active: true,
    stage: 'intense',
    intensity,
    intervalMinSec: 6.0,
    intervalMaxSec: 12.2,
    gainScale: 1.02 + (intensity - 0.62) * 0.45,
    availableSounds: INTENSE_NIGHT_SUSPENSE_VARIANTS,
  };
}

export function createNightSuspenseDirectorState(
  initialCooldownSec = 4.2
): NightSuspenseDirectorState {
  return {
    cooldownSec: initialCooldownSec,
    lastKind: null,
    wasActive: false,
  };
}

export function stepNightSuspenseDirector(
  state: NightSuspenseDirectorState,
  input: NightSuspenseInput,
  dt: number,
  rand: () => number = Math.random
): {
  trigger: NightSuspenseTrigger | null;
  profile: NightSuspenseProfile;
  shouldStopImmediately: boolean;
} {
  const profile = computeNightSuspenseProfile(input);
  if (!profile.active) {
    const shouldStopImmediately = state.wasActive;
    state.wasActive = false;
    state.cooldownSec = Math.max(state.cooldownSec, 2.8 + rand() * 3.6);
    return {
      trigger: null,
      profile,
      shouldStopImmediately,
    };
  }

  if (!state.wasActive) {
    state.wasActive = true;
    state.cooldownSec = Math.max(2.6, Math.min(state.cooldownSec, 6.2));
  }

  state.cooldownSec -= Math.max(0, dt);
  if (state.cooldownSec > 0) {
    return {
      trigger: null,
      profile,
      shouldStopImmediately: false,
    };
  }

  const kind = selectNextAmbientVariant(profile.availableSounds, state.lastKind, rand());
  state.lastKind = kind;

  const minDist = profile.stage === 'early' ? 12.5 : profile.stage === 'mid' ? 10.5 : 8.5;
  const maxDist = profile.stage === 'early' ? 25.0 : profile.stage === 'mid' ? 23.0 : 21.0;
  const distance = minDist + rand() * (maxDist - minDist);
  const angleRad = rand() * Math.PI * 2;
  const variationSeed = rand();
  const pitchScale = 0.85 + rand() * 0.32;
  const volumeJitter = 0.8 + rand() * 0.36;

  state.cooldownSec =
    profile.intervalMinSec + rand() * (profile.intervalMaxSec - profile.intervalMinSec);

  return {
    trigger: {
      kind,
      stage: profile.stage,
      intensity: profile.intensity,
      gainScale: profile.gainScale,
      angleRad,
      distance,
      variationSeed,
      pitchScale,
      volumeJitter,
    },
    profile,
    shouldStopImmediately: false,
  };
}

// =========================================================================
// [Sons dos Animais do Mundo] Funções puras de distância, contexto e cadência
// =========================================================================

export type WorldAnimalSoundSpecies = FaunaSpecies | 'bat' | 'night_creature';

export interface AnimalSoundSpatialInput {
  animalX: number;
  animalY: number;
  animalZ: number;
  listenerX: number;
  listenerY: number;
  listenerZ: number;
  listenerFwdX: number;
  listenerFwdZ: number;
  maxDistance: number;
  indoors?: boolean;
}

export interface AnimalSoundSpatialParams {
  audible: boolean;
  distance: number;
  gainScale: number;
  stereoPan: number;
  airLowpassHz: number;
}

export interface FaunaSoundIntervalInput {
  species: FaunaSpecies | 'bat';
  waterEdgeDist: number;
  insideWater: boolean;
  nightFactor: number;
  isScared: boolean;
}

export function computeWorldAnimalMaxDistance(species: WorldAnimalSoundSpecies): number {
  switch (species) {
    case 'owl':
      return 46;
    case 'frog':
      return 40;
    case 'fox':
    case 'boar':
    case 'night_creature':
      return 38;
    case 'deer':
    case 'bat':
      return 36;
    case 'squirrel':
      return 30;
    case 'rabbit':
      return 28;
    case 'beetle':
    default:
      return 24;
  }
}

/**
 * Calcula atenuação natural por distância, pan estéreo e filtro de absorção do ar.
 * Sons fora de maxDistance retornam audible=false para evitar processamento desnecessário.
 */
export function computeAnimalSoundSpatialParams(
  input: AnimalSoundSpatialInput
): AnimalSoundSpatialParams {
  const dx = input.animalX - input.listenerX;
  const dy = input.animalY - input.listenerY;
  const dz = input.animalZ - input.listenerZ;
  const distance = Math.hypot(dx, dy, dz);
  const fwdLen = Math.hypot(input.listenerFwdX, input.listenerFwdZ) || 1;
  const nfX = input.listenerFwdX / fwdLen;
  const nfZ = input.listenerFwdZ / fwdLen;
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);

  if (!Number.isFinite(distance) || distance >= input.maxDistance) {
    return {
      audible: false,
      distance,
      gainScale: 0,
      stereoPan,
      airLowpassHz: 750,
    };
  }

  const refDist = 2.2;
  const norm = clamp(1 - Math.max(0, distance - refDist) / Math.max(1, input.maxDistance - refDist), 0, 1);
  const indoorScale = input.indoors ? 0.28 : 1.0;
  const gainScale = Math.pow(norm, 1.5) * indoorScale;
  const airLowpassHz = Math.round(920 + norm * 1880);

  return {
    audible: gainScale > 0.012,
    distance,
    gainScale,
    stereoPan,
    airLowpassHz,
  };
}

/**
 * Calcula o intervalo médio (em segundos) entre vocalizações conforme espécie,
 * proximidade da água (principalmente sapos) e fase do ciclo dia/noite.
 */
export function computeFaunaVocalizationIntervalSec(input: FaunaSoundIntervalInput): number {
  const nf = clamp(input.nightFactor, 0, 1);
  const nearWater = input.insideWater || input.waterEdgeDist <= 5.5;

  if (input.isScared) {
    switch (input.species) {
      case 'frog':
        return 1.1;
      case 'bat':
        return 1.6;
      case 'squirrel':
      case 'rabbit':
        return 1.3;
      default:
        return 1.8;
    }
  }

  switch (input.species) {
    case 'frog': {
      // Sapos coacham com muito mais frequência perto da água e ao entardecer/noite
      const base = 7.4;
      const waterMult = nearWater ? 0.56 : 1.08;
      const nightMult = 1 - nf * 0.48; // até ~0.52x à noite
      return Math.max(1.85, base * waterMult * nightMult);
    }
    case 'owl':
      // Corujas vocalizam principalmente ao anoitecer e de madrugada
      return Math.max(6.8, 25.0 * (1 - nf * 0.72));
    case 'bat':
      // Morcegos voam e guincham apenas no crepúsculo/noite
      if (nf < 0.2) return Infinity;
      return Math.max(4.4, 9.2 - nf * 4.2);
    case 'fox':
      return Math.max(7.5, 15.0 * (1 - nf * 0.36));
    case 'boar':
      return Math.max(7.2, 13.0 * (1 - nf * 0.28));
    case 'beetle':
      return Math.max(6.2, 11.5 * (1 - nf * 0.25));
    case 'deer':
      return 14.5 * (1 + nf * 0.32);
    case 'rabbit':
      return 12.5 * (1 + nf * 0.42);
    case 'squirrel':
    default:
      return 10.5 * (1 + nf * 0.65);
  }
}

export interface FrogAirInflationSpec {
  offsetSec: number;
  durationSec: number;
  startFreqHz: number;
  endFreqHz: number;
  filterStartHz: number;
  filterEndHz: number;
  q: number;
  gain: number;
}

export interface AnimalSoundSyllableSpec {
  offsetSec: number;
  durationSec: number;
  startFreqHz: number;
  peakFreqHz: number;
  endFreqHz: number;
  formantLowHz: number;
  formantHighHz: number;
  pulseRateHz: number;
  breathMix: number;
  gain: number;
  fmModHz?: number;
  fmDepthHz?: number;
  bandpassCenterHz?: number;
  bandpassQ?: number;
}

export interface AnimalSoundProfile {
  species: WorldAnimalSoundSpecies;
  pitchJitter: number;
  airInflations?: FrogAirInflationSpec[];
  syllables: AnimalSoundSyllableSpec[];
  wingFlaps: Array<{ offsetSec: number; durationSec: number; centerHz: number; gain: number }>;
  clicks: Array<{ offsetSec: number; durationSec: number; centerHz: number; q: number; gain: number }>;
  totalDurationSec?: number;
  cleanupMs: number;
}

export function buildAnimalSoundProfile(
  species: WorldAnimalSoundSpecies,
  options?: { scared?: boolean; pitchJitter?: number; rand?: () => number }
): AnimalSoundProfile {
  const rand = options?.rand ?? Math.random;
  const scared = Boolean(options?.scared);
  const jitter = clamp(options?.pitchJitter ?? 0.9 + rand() * 0.2, 0.78, 1.24);
  const airInflations: FrogAirInflationSpec[] = [];
  const syllables: AnimalSoundSyllableSpec[] = [];
  const wingFlaps: AnimalSoundProfile['wingFlaps'] = [];
  const clicks: AnimalSoundProfile['clicks'] = [];

  if (species === 'frog') {
    // Sapo-do-Brejo:
    // Etapa 1: Garganta / saco vocal inflando de ar (onda grave oca e elástica subindo em ressonância)
    // Etapa 2: Coachar característico ("cróac-cróac" / "wrebt") com AM/FM em 26–43 Hz + bandpass 300–650 Hz + queda de pitch
    const inflateDur = scared ? 0.1 + rand() * 0.03 : 0.21 + rand() * 0.08;
    const inflateStartHz = (56 + rand() * 12) * jitter;
    const inflateEndHz = (90 + rand() * 16) * jitter;
    airInflations.push({
      offsetSec: 0,
      durationSec: inflateDur,
      startFreqHz: inflateStartHz,
      endFreqHz: inflateEndHz,
      filterStartHz: 145 * jitter,
      filterEndHz: 245 * jitter,
      q: 2.35,
      gain: scared ? 0.095 : 0.11,
    });

    const count = scared ? 1 : rand() < 0.26 ? 3 : 2;
    const baseFreq = clamp((86 + rand() * 26) * jitter, 68, 138);
    let cursor = inflateDur + (scared ? 0.015 : 0.028 + rand() * 0.025);

    for (let i = 0; i < count; i++) {
      const isLast = i === count - 1;
      const dur = scared
        ? 0.145 + rand() * 0.03
        : i === 0
        ? 0.145 + rand() * 0.035
        : isLast
        ? 0.195 + rand() * 0.055
        : 0.15 + rand() * 0.03;
      const pulseHz = 27 + rand() * 13 + (i === 0 ? 0 : 2.5); // 27..42.5 Hz granulação da garganta
      const fLow = clamp((318 + rand() * 68 + i * 22) * jitter, 300, 460);
      const fHigh = clamp((505 + rand() * 98 + (isLast ? 35 : 0)) * jitter, Math.max(fLow + 45, 420), 650);
      const bpCenter = clamp((fLow + fHigh) * 0.5, 330, 620);

      syllables.push({
        offsetSec: cursor,
        durationSec: dur,
        startFreqHz: clamp(baseFreq * (i === 0 ? 1.02 : 0.98), 64, 152),
        peakFreqHz: baseFreq * (i === 0 ? 1.16 : 1.13),
        endFreqHz: baseFreq * (isLast ? 0.67 : 0.72), // queda rápida "cró-ac" no fim da sílaba
        formantLowHz: fLow,
        formantHighHz: fHigh,
        pulseRateHz: pulseHz,
        fmModHz: pulseHz,
        fmDepthHz: 15 + rand() * 8,
        bandpassCenterHz: bpCenter,
        bandpassQ: 3.4 + rand() * 0.85,
        breathMix: 0.16,
        gain: scared ? 0.165 : i === 0 ? 0.145 : 0.162,
      });

      const gapToNext = i === 0 ? 0.085 + rand() * 0.05 : 0.11 + rand() * 0.06;
      if (!isLast && !scared && gapToNext >= 0.08) {
        // Breve retomada elástica de ar entre um coachar e o próximo
        airInflations.push({
          offsetSec: cursor + dur + 0.008,
          durationSec: Math.max(0.055, gapToNext - 0.016),
          startFreqHz: inflateStartHz * 1.05,
          endFreqHz: inflateEndHz * 0.96,
          filterStartHz: 155 * jitter,
          filterEndHz: 225 * jitter,
          q: 2.0,
          gain: 0.058,
        });
      }

      cursor += dur + gapToNext;
    }

    const lastSyl = syllables[syllables.length - 1];
    const totalDurationSec = lastSyl ? lastSyl.offsetSec + lastSyl.durationSec + 0.24 : inflateDur + 0.24;
    return {
      species,
      pitchJitter: jitter,
      airInflations,
      syllables,
      wingFlaps,
      clicks,
      totalDurationSec,
      cleanupMs: Math.round((totalDurationSec + 0.3) * 1000),
    };
  }

  if (species === 'bat') {
    // Morcego: bater macio de asas membranosas + estalos curtíssimos de ecolocalização
    const flapCount = scared ? 4 : 3;
    let fCursor = 0;
    for (let i = 0; i < flapCount; i++) {
      const step = 0.072 + rand() * 0.028;
      wingFlaps.push({
        offsetSec: fCursor,
        durationSec: 0.068,
        centerHz: (380 + (i % 2) * 95 + rand() * 70) * jitter,
        gain: (scared ? 0.058 : 0.044) * (0.9 + rand() * 0.2),
      });
      fCursor += step;
    }
    const tickCount = scared ? 4 : 2 + Math.floor(rand() * 2);
    let cCursor = 0.018;
    for (let i = 0; i < tickCount; i++) {
      const f0 = (2650 + rand() * 550) * jitter;
      syllables.push({
        offsetSec: cCursor,
        durationSec: 0.014 + rand() * 0.005,
        startFreqHz: f0,
        peakFreqHz: f0 * 0.96,
        endFreqHz: f0 * 0.56,
        formantLowHz: 1900 * jitter,
        formantHighHz: 2800 * jitter,
        pulseRateHz: 0,
        breathMix: 0.15,
        gain: scared ? 0.034 : 0.026,
      });
      cCursor += 0.048 + rand() * 0.036;
    }
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 650 };
  }

  if (species === 'owl') {
    // Coruja-do-Bosque: pio quente e aerado "huu... hu-huuu" com leve subida de ataque e vibrato
    const base = (375 + rand() * 52) * jitter;
    if (scared) {
      syllables.push({
        offsetSec: 0,
        durationSec: 0.21,
        startFreqHz: base * 0.95,
        peakFreqHz: base * 1.15,
        endFreqHz: base * 0.84,
        formantLowHz: base * 1.05,
        formantHighHz: base * 2.0,
        pulseRateHz: 5.4,
        breathMix: 0.34,
        gain: 0.062,
      });
      wingFlaps.push({
        offsetSec: 0.04,
        durationSec: 0.16,
        centerHz: 340,
        gain: 0.052,
      });
    } else {
      const gap1 = 0.44 + rand() * 0.14;
      const gap2 = 0.21 + rand() * 0.06;
      syllables.push(
        {
          offsetSec: 0,
          durationSec: 0.31 + rand() * 0.05,
          startFreqHz: base * 0.88,
          peakFreqHz: base * 1.01,
          endFreqHz: base * 0.9,
          formantLowHz: base,
          formantHighHz: base * 1.9,
          pulseRateHz: 4.8,
          breathMix: 0.32,
          gain: 0.052,
        },
        {
          offsetSec: gap1,
          durationSec: 0.16 + rand() * 0.03,
          startFreqHz: base * 0.94,
          peakFreqHz: base * 1.04,
          endFreqHz: base * 0.97,
          formantLowHz: base * 1.04,
          formantHighHz: base * 1.95,
          pulseRateHz: 5.0,
          breathMix: 0.3,
          gain: 0.048,
        },
        {
          offsetSec: gap1 + gap2,
          durationSec: 0.42 + rand() * 0.08,
          startFreqHz: base * 0.91,
          peakFreqHz: base * 0.98,
          endFreqHz: base * 0.81,
          formantLowHz: base * 0.95,
          formantHighHz: base * 1.8,
          pulseRateHz: 4.6,
          breathMix: 0.36,
          gain: 0.056,
        }
      );
    }
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 1350 };
  }

  if (species === 'fox') {
    // Raposa-Vermelha: latido curto e rouco ("yap-yap!") com formantes caninos e sopro áspero
    const count = scared ? 3 : 2;
    let cursor = 0;
    const base = (410 + rand() * 65) * jitter;
    for (let i = 0; i < count; i++) {
      const dur = 0.125 + rand() * 0.035;
      syllables.push({
        offsetSec: cursor,
        durationSec: dur,
        startFreqHz: base * (1 - i * 0.05),
        peakFreqHz: base * (1.36 - i * 0.04),
        endFreqHz: base * 0.64,
        formantLowHz: (670 + rand() * 70) * jitter,
        formantHighHz: (1460 + rand() * 140) * jitter,
        pulseRateHz: 0,
        breathMix: 0.48,
        gain: scared ? 0.072 : 0.06,
      });
      cursor += dur + (scared ? 0.095 : 0.14 + rand() * 0.06);
    }
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 740 };
  }

  if (species === 'boar') {
    // Javali: grunhido gutural duplo grave + bufo nasal áspero nas folhas
    const count = scared ? 2 : rand() < 0.7 ? 2 : 1;
    let cursor = 0;
    const base = (76 + rand() * 18) * jitter;
    for (let i = 0; i < count; i++) {
      const dur = i === 0 ? 0.12 + rand() * 0.03 : 0.18 + rand() * 0.04;
      syllables.push({
        offsetSec: cursor,
        durationSec: dur,
        startFreqHz: base * (i === 0 ? 1.08 : 0.98),
        peakFreqHz: base * 1.15,
        endFreqHz: base * 0.68,
        formantLowHz: (205 + rand() * 35) * jitter,
        formantHighHz: (490 + rand() * 85) * jitter,
        pulseRateHz: 31 + rand() * 8,
        breathMix: 0.54,
        gain: scared ? 0.084 : 0.07,
      });
      wingFlaps.push({
        offsetSec: cursor + 0.015,
        durationSec: dur * 0.85,
        centerHz: (520 + rand() * 160) * jitter,
        gain: 0.056,
      });
      cursor += dur + 0.065 + rand() * 0.045;
    }
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 620 };
  }

  if (species === 'deer') {
    // Cervo: chamado nasal suave (calmo) ou bufo/alarme brusco (assustado)
    if (scared) {
      wingFlaps.push({
        offsetSec: 0,
        durationSec: 0.18,
        centerHz: (1180 + rand() * 220) * jitter,
        gain: 0.074,
      });
      syllables.push({
        offsetSec: 0.02,
        durationSec: 0.16,
        startFreqHz: (360 + rand() * 45) * jitter,
        peakFreqHz: 390 * jitter,
        endFreqHz: 215 * jitter,
        formantLowHz: 560 * jitter,
        formantHighHz: 1320 * jitter,
        pulseRateHz: 0,
        breathMix: 0.65,
        gain: 0.056,
      });
    } else {
      const base = (285 + rand() * 45) * jitter;
      syllables.push({
        offsetSec: 0,
        durationSec: 0.29 + rand() * 0.07,
        startFreqHz: base * 0.9,
        peakFreqHz: base * 1.06,
        endFreqHz: base * 0.78,
        formantLowHz: (560 + rand() * 60) * jitter,
        formantHighHz: (1190 + rand() * 110) * jitter,
        pulseRateHz: 5.5,
        breathMix: 0.4,
        gain: 0.052,
      });
    }
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 560 };
  }

  if (species === 'squirrel') {
    // Esquilo: estalos percussivos curtos de boca/garganta ("chk-chk-chk-chrr")
    const notes = scared ? 5 : 3 + Math.floor(rand() * 2);
    let cursor = 0;
    const base = (1280 + rand() * 220) * jitter;
    for (let i = 0; i < notes; i++) {
      const dur = 0.026 + rand() * 0.008;
      syllables.push({
        offsetSec: cursor,
        durationSec: dur,
        startFreqHz: base * (1 - i * 0.045),
        peakFreqHz: base * 1.05,
        endFreqHz: base * 0.55,
        formantLowHz: 1180 * jitter,
        formantHighHz: 2150 * jitter,
        pulseRateHz: 0,
        breathMix: 0.55,
        gain: scared ? 0.044 : 0.036,
      });
      clicks.push({
        offsetSec: cursor,
        durationSec: 0.015,
        centerHz: (1920 + rand() * 320) * jitter,
        q: 2.6,
        gain: 0.044,
      });
      cursor += dur + 0.045 + rand() * 0.032;
    }
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 620 };
  }

  if (species === 'rabbit') {
    // Coelho: batida abafada de pata traseira na terra + leve farfalhar (ou guincho discreto se assustado)
    const thumps = scared ? 2 : 1;
    let cursor = 0;
    for (let i = 0; i < thumps; i++) {
      syllables.push({
        offsetSec: cursor,
        durationSec: 0.068,
        startFreqHz: (94 + rand() * 14) * jitter,
        peakFreqHz: 94 * jitter,
        endFreqHz: 39,
        formantLowHz: 120,
        formantHighHz: 240,
        pulseRateHz: 0,
        breathMix: 0.6,
        gain: 0.062,
      });
      wingFlaps.push({
        offsetSec: cursor,
        durationSec: 0.055,
        centerHz: 210 + rand() * 60,
        gain: 0.056,
      });
      cursor += 0.11 + rand() * 0.035;
    }
    if (scared) {
      syllables.push({
        offsetSec: 0.045,
        durationSec: 0.075,
        startFreqHz: 1080 * jitter,
        peakFreqHz: 1140 * jitter,
        endFreqHz: 790 * jitter,
        formantLowHz: 1050 * jitter,
        formantHighHz: 1550 * jitter,
        pulseRateHz: 0,
        breathMix: 0.28,
        gain: 0.03,
      });
    }
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 420 };
  }

  if (species === 'beetle') {
    // Besouro-Rinoceronte: estalos secos de carapaça (estridulação) + leve zumbido abafado de élitros
    const clickCount = scared ? 4 : 3;
    let cursor = 0;
    for (let i = 0; i < clickCount; i++) {
      clicks.push({
        offsetSec: cursor,
        durationSec: 0.014,
        centerHz: (2250 + rand() * 550) * jitter,
        q: 3.4,
        gain: 0.036,
      });
      cursor += 0.036 + rand() * 0.022;
    }
    syllables.push({
      offsetSec: 0.02,
      durationSec: 0.145,
      startFreqHz: (132 + rand() * 18) * jitter,
      peakFreqHz: (152 + rand() * 16) * jitter,
      endFreqHz: (126 + rand() * 14) * jitter,
      formantLowHz: 390 * jitter,
      formantHighHz: 680 * jitter,
      pulseRateHz: 46,
      breathMix: 0.58,
      gain: 0.04,
    });
    return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 360 };
  }

  // Criatura da noite / presença da mata: sopro grave rouco + leve rosnado sub-harmônico distante
  syllables.push({
    offsetSec: 0,
    durationSec: 0.48 + rand() * 0.18,
    startFreqHz: (72 + rand() * 12) * jitter,
    peakFreqHz: 64 * jitter,
    endFreqHz: 48 * jitter,
    formantLowHz: (170 + rand() * 40) * jitter,
    formantHighHz: (290 + rand() * 55) * jitter,
    pulseRateHz: 18,
    breathMix: 0.82,
    gain: 0.056,
  });
  wingFlaps.push({
    offsetSec: 0.04,
    durationSec: 0.46,
    centerHz: (230 + rand() * 50) * jitter,
    gain: 0.058,
  });
  return { species, pitchJitter: jitter, syllables, wingFlaps, clicks, cleanupMs: 760 };
}

export type BotanicalHarvestKind = 'plant' | 'berry';

export interface BotanicalBrushLayerSpec {
  offsetSec: number;
  durationSec: number;
  startFreqHz: number;
  endFreqHz: number;
  q: number;
  gain: number;
  flutterHz?: number;
}

export interface BotanicalSoilGrainSpec {
  offsetSec: number;
  durationSec: number;
  centerHz: number;
  q: number;
  gain: number;
}

export interface BotanicalHarvestSoundProfile {
  kind: BotanicalHarvestKind;
  pitchJitter: number;
  filterJitter: number;
  durationScale: number;
  leafBrushes: BotanicalBrushLayerSpec[];
  soilGrains: BotanicalSoilGrainSpec[];
  rootThud: {
    offsetSec: number;
    durationSec: number;
    startHz: number;
    endHz: number;
    lowpassHz: number;
    gain: number;
  } | null;
  twigSnaps: Array<{
    offsetSec: number;
    durationSec: number;
    centerHz: number;
    q: number;
    gain: number;
  }>;
  berryPluckPop: {
    offsetSec: number;
    durationSec: number;
    startHz: number;
    endHz: number;
    gain: number;
  } | null;
  cleanupMs: number;
}

export function buildBotanicalHarvestSoundProfile(
  kind: BotanicalHarvestKind,
  options?: { rand?: () => number }
): BotanicalHarvestSoundProfile {
  const rand = options?.rand ?? Math.random;
  const pitchJitter = 0.86 + rand() * 0.28;
  const filterJitter = 0.84 + rand() * 0.32;
  const durationScale = 0.86 + rand() * 0.28;

  if (kind === 'plant') {
    // Plantas (ervas, flores, cogumelos, raízes):
    // 1. Atrito orgânico de folhas/caules sendo puxados
    const leafBrushes: BotanicalBrushLayerSpec[] = [
      {
        offsetSec: 0,
        durationSec: (0.14 + rand() * 0.045) * durationScale,
        startFreqHz: (1680 + rand() * 520) * filterJitter,
        endFreqHz: (820 + rand() * 260) * filterJitter,
        q: 1.2 + rand() * 0.35,
        gain: 0.145,
      },
      {
        offsetSec: 0.032 + rand() * 0.02,
        durationSec: (0.11 + rand() * 0.04) * durationScale,
        startFreqHz: (2350 + rand() * 550) * filterJitter,
        endFreqHz: (1180 + rand() * 320) * filterJitter,
        q: 1.45 + rand() * 0.4,
        gain: 0.11,
      },
    ];

    // 2. Terra solta / granulada se desfazendo ao arrancar a raiz do solo
    const grainCount = 3 + (rand() > 0.55 ? 1 : 0);
    const soilGrains: BotanicalSoilGrainSpec[] = [];
    let gCursor = 0.042 + rand() * 0.018;
    for (let i = 0; i < grainCount; i++) {
      const dur = (0.034 + rand() * 0.022) * durationScale;
      soilGrains.push({
        offsetSec: gCursor,
        durationSec: dur,
        centerHz: (340 + rand() * 380) * filterJitter,
        q: 1.65 + rand() * 0.75,
        gain: (0.125 - i * 0.015) * (0.9 + rand() * 0.2),
      });
      gCursor += 0.024 + rand() * 0.02;
    }

    // 3. Puxão terroso abafado da raiz/solo cedendo
    const rootThud = {
      offsetSec: 0.038 + rand() * 0.016,
      durationSec: (0.095 + rand() * 0.025) * durationScale,
      startHz: (108 + rand() * 26) * pitchJitter,
      endHz: (42 + rand() * 12) * pitchJitter,
      lowpassHz: 240 * filterJitter,
      gain: 0.115,
    };

    return {
      kind,
      pitchJitter,
      filterJitter,
      durationScale,
      leafBrushes,
      soilGrains,
      rootThud,
      twigSnaps: [],
      berryPluckPop: null,
      cleanupMs: Math.round((0.36 * durationScale + 0.1) * 1000),
    };
  }

  // Frutinhas (berries / arbustos frutíferos):
  // Folhagem densa e galhinhos vibrando rapidamente ao puxar os frutos, sem terra arrancada
  const leafBrushes: BotanicalBrushLayerSpec[] = [
    {
      offsetSec: 0,
      durationSec: (0.095 + rand() * 0.025) * durationScale,
      startFreqHz: (2150 + rand() * 520) * filterJitter,
      endFreqHz: (1280 + rand() * 320) * filterJitter,
      q: 1.25 + rand() * 0.3,
      gain: 0.135,
      flutterHz: 20 + rand() * 7,
    },
    {
      offsetSec: (0.048 + rand() * 0.018) * durationScale,
      durationSec: (0.105 + rand() * 0.03) * durationScale,
      startFreqHz: (2780 + rand() * 640) * filterJitter,
      endFreqHz: (1520 + rand() * 380) * filterJitter,
      q: 1.45 + rand() * 0.35,
      gain: 0.125,
      flutterHz: 24 + rand() * 8,
    },
    {
      offsetSec: (0.102 + rand() * 0.024) * durationScale,
      durationSec: (0.09 + rand() * 0.032) * durationScale,
      startFreqHz: (2420 + rand() * 580) * filterJitter,
      endFreqHz: (1360 + rand() * 320) * filterJitter,
      q: 1.35 + rand() * 0.35,
      gain: 0.092,
      flutterHz: 18 + rand() * 6,
    },
  ];

  const snapCount = 2 + (rand() > 0.62 ? 1 : 0);
  const twigSnaps: BotanicalHarvestSoundProfile['twigSnaps'] = [];
  for (let i = 0; i < snapCount; i++) {
    twigSnaps.push({
      offsetSec: (0.028 + i * (0.036 + rand() * 0.016)) * durationScale,
      durationSec: 0.018 + rand() * 0.008,
      centerHz: (1580 + rand() * 760) * pitchJitter,
      q: 2.8 + rand() * 0.9,
      gain: (0.088 - i * 0.012) * (0.9 + rand() * 0.2),
    });
  }

  return {
    kind,
    pitchJitter,
    filterJitter,
    durationScale,
    leafBrushes,
    soilGrains: [],
    rootThud: null,
    twigSnaps,
    berryPluckPop: {
      offsetSec: (0.045 + rand() * 0.02) * durationScale,
      durationSec: 0.032,
      startHz: (360 + rand() * 90) * pitchJitter,
      endHz: (540 + rand() * 120) * pitchJitter,
      gain: 0.044,
    },
    cleanupMs: Math.round((0.32 * durationScale + 0.1) * 1000),
  };
}

export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private cutsceneAmbienceDucked = false;
  private volumeSettings: AudioVolumeSettings = {
    masterVolume: 1,
    sfxVolume: 1,
    ambienceVolume: 1,
    voicesVolume: 1,
  };
  private masterCompressor: DynamicsCompressorNode | null = null;
  private masterBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private suspenseBus: GainNode | null = null;
  private voicesBus: GainNode | null = null;

  private droneGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private lastDroneTarget = 0;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private creakTimer = 4.5;
  private nightAmbientTimer = 2.2;
  private lastNightEventKind: NightForestSoundVariant | null = null;
  private dayNatureTimer = 1.6;
  private lastDayEventKind: DayNatureSoundVariant | null = null;
  private suspenseDirector: NightSuspenseDirectorState = createNightSuspenseDirectorState();
  private activeSuspenseNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private stepParity = 0;

  // Positional dragonfly airy wing-flutter audio nodes (organic air noise + subtle LFO modulation)
  private wingNoiseSource: AudioBufferSourceNode | null = null;
  private wingBeatNoiseBuffer: AudioBuffer | null = null;
  private wingNoiseFilter: BiquadFilterNode | null = null;
  private wingNoiseGain: GainNode | null = null;
  private wingLfoOsc: OscillatorNode | null = null;
  private wingLfoGain: GainNode | null = null;
  private wingFilter: BiquadFilterNode | null = null;
  private wingGain: GainNode | null = null;
  private wingPanner: PannerNode | null = null;
  private wingFallbackStereoPanner: StereoPannerNode | null = null;
  private wingFallbackDistGain: GainNode | null = null;

  // Dynamic flight wind rush audio nodes
  private flightWindSource: AudioBufferSourceNode | null = null;
  private flightWindFilter: BiquadFilterNode | null = null;
  private flightWindSmoothFilter: BiquadFilterNode | null = null;
  private flightWindPanner: StereoPannerNode | null = null;
  private flightWindGain: GainNode | null = null;

  // Dynamic rain ambience nodes (light drizzle patter + heavy downpour roar)
  private rainLightSource: AudioBufferSourceNode | null = null;
  private rainLightFilter: BiquadFilterNode | null = null;
  private rainLightGain: GainNode | null = null;
  private rainHeavySource: AudioBufferSourceNode | null = null;
  private rainHeavyFilter: BiquadFilterNode | null = null;
  private rainHeavyGain: GainNode | null = null;

  // Cozy cabin hearth fire bed + subtle ember crackle timer (positional under cauldron)
  private hearthSource: AudioBufferSourceNode | null = null;
  private hearthFilter: BiquadFilterNode | null = null;
  private hearthGain: GainNode | null = null;
  private hearthPanner: PannerNode | null = null;
  private hearthFallbackDistGain: GainNode | null = null;
  private hearthFallbackStereoPanner: StereoPannerNode | null = null;
  private hearthCrackleTimer = 0.8;
  private forestCampfireCrackleTimer = 0.5;

  // Jumpscare continuous scream + cry audio nodes (stopped strictly when jumpscare hides)
  private jumpscareNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private jumpscareActive = false;

  private lastListenerPos = { x: 0, y: 0, z: 0 };
  private lastListenerFwd = { x: 0, y: 0, z: -1 };
  private nextWingBeatTime = 0;
  private wingBeatParity = 0;
  // Controle anti-spam para os sons procedurais dos animais do mundo
  private activeAnimalVoices = 0;
  private lastAnimalSoundMs = 0;
  private disposed = false;
  private pendingTimeouts = new Set<number>();
  private pinkNoiseCache = new Map<string, AudioBuffer>();
  private stormNoiseCache = new Map<string, AudioBuffer>();
  private noiseVariantCounter = 0;
  private sfxCooldownMap = new Map<string, number>();
  private narrativeTypewriterBus: GainNode | null = null;
  private narrativeTypewriterNoiseBuffer: AudioBuffer | null = null;
  private activeNarrativeTypewriterNodes = new Set<{ stop?: () => void; disconnect: () => void }>();

  private scheduleTimeout(fn: () => void, delayMs: number): void {
    if (this.disposed) return;
    if (typeof window === 'undefined') {
      const id = setTimeout(() => {
        this.pendingTimeouts.delete(id as unknown as number);
        if (!this.disposed) fn();
      }, delayMs) as unknown as number;
      this.pendingTimeouts.add(id);
      return;
    }
    const id = window.setTimeout(() => {
      this.pendingTimeouts.delete(id);
      if (!this.disposed) fn();
    }, delayMs);
    this.pendingTimeouts.add(id);
  }

  private canPlaySfxCooldown(key: string, minIntervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const last = this.sfxCooldownMap.get(key) ?? -Infinity;
    if (now - last < minIntervalMs) return false;
    this.sfxCooldownMap.set(key, now);
    return true;
  }

  /**
   * Retorna o AudioContext apenas se já estiver ativo após interação do usuário,
   * evitando avisos/erros de autoplay no console antes do jogador interagir.
   */
  private getRunningContext(): AudioContext | null {
    if (this.disposed || this.muted || !this.ctx) return null;
    if (this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tryReserveAnimalVoice(durationMs: number, minGapMs = 620, maxConcurrent = 3): boolean {
    if (this.disposed) return false;
    const nowMs = Date.now();
    if (this.activeAnimalVoices >= maxConcurrent) return false;
    if (nowMs - this.lastAnimalSoundMs < minGapMs) return false;
    this.activeAnimalVoices += 1;
    this.lastAnimalSoundMs = nowMs;
    this.scheduleTimeout(() => {
      this.activeAnimalVoices = Math.max(0, this.activeAnimalVoices - 1);
    }, Math.max(250, durationMs));
    return true;
  }

  private ensureBuses(ctx: AudioContext) {
    if (!this.masterBus) {
      const masterBus = ctx.createGain();
      const sfxBus = ctx.createGain();
      const ambienceBus = ctx.createGain();
      const suspenseBus = ctx.createGain();
      const voicesBus = ctx.createGain();

      sfxBus.connect(masterBus);
      ambienceBus.connect(masterBus);
      suspenseBus.gain.value = 1;
      suspenseBus.connect(ambienceBus);
      voicesBus.connect(masterBus);

      if (typeof ctx.createDynamicsCompressor === 'function') {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = MASTER_LIMITER_CONFIG.threshold;
        comp.knee.value = MASTER_LIMITER_CONFIG.knee;
        comp.ratio.value = MASTER_LIMITER_CONFIG.ratio;
        comp.attack.value = MASTER_LIMITER_CONFIG.attack;
        comp.release.value = MASTER_LIMITER_CONFIG.release;
        masterBus.connect(comp);
        comp.connect(ctx.destination);
        this.masterCompressor = comp;
      } else {
        masterBus.connect(ctx.destination);
      }

      this.masterBus = masterBus;
      this.sfxBus = sfxBus;
      this.ambienceBus = ambienceBus;
      this.suspenseBus = suspenseBus;
      this.voicesBus = voicesBus;
      this.applyBusGains(ctx);
    }
  }

  private getBus(ctx: AudioContext, category: AudioCategory = 'sfx'): AudioNode {
    this.ensureBuses(ctx);
    if (category === 'ambience' && this.ambienceBus) return this.ambienceBus;
    if (category === 'voices' && this.voicesBus) return this.voicesBus;
    if (this.sfxBus) return this.sfxBus;
    return this.masterBus ?? ctx.destination;
  }

  private applyBusGains(ctx: AudioContext) {
    const gains = computeAudioBusGains({
      muted: this.muted,
      ...this.volumeSettings,
    });
    const now = ctx.currentTime;
    if (this.masterBus) {
      this.masterBus.gain.setTargetAtTime(gains.masterGain, now, 0.04);
    }
    if (this.sfxBus) {
      this.sfxBus.gain.setTargetAtTime(gains.sfxGain, now, 0.04);
    }
    if (this.ambienceBus) {
      const targetAmbience = this.cutsceneAmbienceDucked ? 0 : gains.ambienceGain;
      this.ambienceBus.gain.setTargetAtTime(targetAmbience, now, 0.08);
    }
    if (this.voicesBus) {
      this.voicesBus.gain.setTargetAtTime(gains.voicesGain, now, 0.04);
    }
  }

  public setCutsceneAmbienceDucked(ducked: boolean) {
    if (this.cutsceneAmbienceDucked === ducked) return;
    this.cutsceneAmbienceDucked = ducked;
    if (ducked) {
      this.stopNightSuspenseAudio();
      this.silenceDragonflyFlightAudio();
    }
    if (this.ctx) {
      this.applyBusGains(this.ctx);
    }
  }

  public setVolumeSettings(volumes: AudioVolumeSettings) {
    this.volumeSettings = {
      masterVolume: clamp(volumes.masterVolume, 0, 1),
      sfxVolume: clamp(volumes.sfxVolume, 0, 1),
      ambienceVolume: clamp(volumes.ambienceVolume, 0, 1),
      voicesVolume: clamp(volumes.voicesVolume, 0, 1),
    };
    if (this.ctx) {
      this.applyBusGains(this.ctx);
    }
  }

  public playVolumePreview(target: AudioCategory | 'master') {
    if (this.muted) return;
    if (target === 'voices') {
      this.playTone(587.33, 0.12, 'triangle', 0.14, 'voices');
    } else if (target === 'ambience') {
      this.playTone(329.63, 0.14, 'sine', 0.13, 'ambience');
    } else {
      this.playTone(466.16, 0.1, 'triangle', 0.135, 'sfx');
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx) {
      this.applyBusGains(this.ctx);
    }
    const now = this.ctx?.currentTime ?? 0;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(muted ? 0 : this.lastDroneTarget, now, 0.08);
    }
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(muted ? 0 : 0.036, now, 0.12);
    }
    if (muted) {
      this.stopJumpscareScreamCry();
      this.stopNightSuspenseAudio();
      this.stopNarrativeTypewriterAudio();
    }
    if (muted && this.ctx) {
      this.nextWingBeatTime = 0;
      if (this.wingGain) {
        this.wingGain.gain.setTargetAtTime(0, now, 0.05);
      }
      if (this.flightWindGain) {
        this.flightWindGain.gain.setTargetAtTime(0, now, 0.05);
      }
      if (this.rainLightGain) {
        this.rainLightGain.gain.setTargetAtTime(0, now, 0.06);
      }
      if (this.rainHeavyGain) {
        this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.06);
      }
      if (this.hearthGain) {
        this.hearthGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed || this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx) {
      this.ensureBuses(this.ctx);
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const safeSec = Math.max(0.05, seconds);
    const isShort = safeSec <= 1.4;
    const bucketSec = !isShort
      ? Math.round(safeSec * 100) / 100
      : safeSec <= 0.16
      ? 0.16
      : safeSec <= 0.35
      ? 0.35
      : safeSec <= 0.72
      ? 0.72
      : 1.4;
    const variant = isShort ? (this.noiseVariantCounter++ & 1) : 0;
    const key = `${ctx.sampleRate}:${bucketSec}:${variant}`;
    const cached = this.pinkNoiseCache.get(key);
    if (cached) return cached;

    const len = Math.max(1, Math.floor(ctx.sampleRate * bucketSec));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.55;
    }
    const fade = Math.min(2000, Math.floor(len * 0.05));
    for (let i = 0; i < fade; i++) {
      const w = i / fade;
      data[i] *= w;
      data[len - 1 - i] *= w;
    }
    this.pinkNoiseCache.set(key, buffer);
    return buffer;
  }

  private createStormNoiseBuffer(ctx: AudioContext, seconds = 3.5): AudioBuffer {
    const bucketSec = Math.max(0.5, Math.ceil(Math.max(0.25, seconds) * 2) / 2);
    const key = `${ctx.sampleRate}:${bucketSec}`;
    const cached = this.stormNoiseCache.get(key);
    if (cached) return cached;

    const len = Math.max(1, Math.floor(ctx.sampleRate * bucketSec));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let peak = 0.001;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.055;
      b1 = 0.985 * b1 + white * 0.065;
      b2 = 0.94 * b2 + white * 0.085;
      const sample = b0 + b1 + b2 + white * 0.06;
      data[i] = sample;
      const abs = Math.abs(sample);
      if (abs > peak) peak = abs;
    }
    const normScale = Math.min(3.5, 0.85 / peak);
    const fade = Math.min(1800, Math.floor(len * 0.05));
    for (let i = 0; i < len; i++) {
      let env = normScale;
      if (i < fade) env *= i / fade;
      else if (i >= len - fade) env *= (len - 1 - i) / fade;
      data[i] *= env;
    }
    this.stormNoiseCache.set(key, buffer);
    return buffer;
  }

  /**
   * Seamless overlap-crossfaded brown-pink noise buffer with zero dip at loop boundaries.
   */
  private createSeamlessRainNoiseBuffer(ctx: AudioContext, seconds = 9.5): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const overlap = Math.min(Math.floor(ctx.sampleRate * 0.45), Math.floor(len * 0.25));
    const total = len + overlap;
    const raw = new Float32Array(total);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    for (let i = 0; i < total; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.9985 * b0 + white * 0.022;
      b1 = 0.991 * b1 + white * 0.024;
      b2 = 0.972 * b2 + white * 0.026;
      b3 = 0.92 * b3 + white * 0.018;
      raw[i] = (b0 + b1 + b2 + b3) * 0.36;
    }
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = raw[i];
    }
    for (let i = 0; i < overlap; i++) {
      const t = i / overlap;
      const headFade = Math.sin(t * Math.PI * 0.5);
      const tailFade = Math.cos(t * Math.PI * 0.5);
      data[i] = raw[i] * headFade + raw[len + i] * tailFade;
    }
    return buffer;
  }

  private ensureFlightAndWingNodes(ctx: AudioContext) {
    if (!this.wingBeatNoiseBuffer) {
      this.wingBeatNoiseBuffer = this.createPinkNoiseBuffer(ctx, 1.5);
    }
    if (!this.wingGain) {
      const wingNoiseSource = ctx.createBufferSource();
      wingNoiseSource.buffer = this.createPinkNoiseBuffer(ctx, 2.5);
      wingNoiseSource.loop = true;

      const wingNoiseFilter = ctx.createBiquadFilter();
      wingNoiseFilter.type = 'bandpass';
      wingNoiseFilter.frequency.value = 460;
      wingNoiseFilter.Q.value = 1.15;

      const wingNoiseGain = ctx.createGain();
      wingNoiseGain.gain.value = 0.24;

      if (typeof ctx.createOscillator === 'function') {
        const wingLfoOsc = ctx.createOscillator();
        wingLfoOsc.type = 'sine';
        wingLfoOsc.frequency.value = 18;
        const wingLfoGain = ctx.createGain();
        wingLfoGain.gain.value = 0.085;
        wingLfoOsc.connect(wingLfoGain);
        wingLfoGain.connect(wingNoiseGain.gain);
        wingLfoOsc.start();
        this.wingLfoOsc = wingLfoOsc;
        this.wingLfoGain = wingLfoGain;
      }

      const wingFilter = ctx.createBiquadFilter();
      wingFilter.type = 'lowpass';
      wingFilter.frequency.value = 540;
      wingFilter.Q.value = 0.75;

      const wingGain = ctx.createGain();
      wingGain.gain.value = 0;

      wingNoiseSource.connect(wingNoiseFilter);
      wingNoiseFilter.connect(wingNoiseGain);
      wingNoiseGain.connect(wingFilter);
      wingFilter.connect(wingGain);

      if (typeof ctx.createPanner === 'function') {
        const panner = ctx.createPanner();
        try {
          panner.panningModel = 'HRTF';
        } catch {
          panner.panningModel = 'equalpower';
        }
        panner.distanceModel = 'inverse';
        panner.refDistance = 2.2;
        panner.maxDistance = 34;
        panner.rolloffFactor = 1.35;
        panner.coneInnerAngle = 360;
        panner.coneOuterAngle = 360;
        panner.coneOuterGain = 1;
        wingGain.connect(panner);
        panner.connect(this.getBus(ctx, 'sfx'));
        this.wingPanner = panner;
      } else {
        const distGain = ctx.createGain();
        distGain.gain.value = 1;
        wingGain.connect(distGain);
        if (typeof ctx.createStereoPanner === 'function') {
          const stereoPanner = ctx.createStereoPanner();
          distGain.connect(stereoPanner);
          stereoPanner.connect(this.getBus(ctx, 'sfx'));
          this.wingFallbackStereoPanner = stereoPanner;
        } else {
          distGain.connect(this.getBus(ctx, 'sfx'));
        }
        this.wingFallbackDistGain = distGain;
      }

      wingNoiseSource.start();

      this.wingNoiseSource = wingNoiseSource;
      this.wingNoiseFilter = wingNoiseFilter;
      this.wingNoiseGain = wingNoiseGain;
      this.wingFilter = wingFilter;
      this.wingGain = wingGain;
    }

    if (!this.flightWindGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 3.2);
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 320;
      bandpass.Q.value = 0.85;

      const smoothLp = ctx.createBiquadFilter();
      smoothLp.type = 'lowpass';
      smoothLp.frequency.value = 1850;
      smoothLp.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(bandpass);
      bandpass.connect(smoothLp);
      smoothLp.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = 0;
        gain.connect(panner);
        panner.connect(this.getBus(ctx, 'sfx'));
        this.flightWindPanner = panner;
      } else {
        gain.connect(this.getBus(ctx, 'sfx'));
      }

      src.start();
      this.flightWindSource = src;
      this.flightWindFilter = bandpass;
      this.flightWindSmoothFilter = smoothLp;
      this.flightWindGain = gain;
    }

    if (!this.rainLightGain) {
      const lightSrc = ctx.createBufferSource();
      lightSrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 9.5);
      lightSrc.loop = true;

      const lightFilter = ctx.createBiquadFilter();
      lightFilter.type = 'lowpass';
      lightFilter.frequency.value = 440;
      lightFilter.Q.value = 0.45;

      const lightGain = ctx.createGain();
      lightGain.gain.value = 0;

      lightSrc.connect(lightFilter);
      lightFilter.connect(lightGain);
      lightGain.connect(this.getBus(ctx, 'ambience'));
      lightSrc.start();

      this.rainLightSource = lightSrc;
      this.rainLightFilter = lightFilter;
      this.rainLightGain = lightGain;
    }

    if (!this.rainHeavyGain) {
      const heavySrc = ctx.createBufferSource();
      heavySrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 11.2);
      heavySrc.loop = true;

      const heavyFilter = ctx.createBiquadFilter();
      heavyFilter.type = 'lowpass';
      heavyFilter.frequency.value = 240;
      heavyFilter.Q.value = 0.4;

      const heavyGain = ctx.createGain();
      heavyGain.gain.value = 0;

      heavySrc.connect(heavyFilter);
      heavyFilter.connect(heavyGain);
      heavyGain.connect(this.getBus(ctx, 'ambience'));
      heavySrc.start();

      this.rainHeavySource = heavySrc;
      this.rainHeavyFilter = heavyFilter;
      this.rainHeavyGain = heavyGain;
    }

    if (!this.hearthGain) {
      const hearthSrc = ctx.createBufferSource();
      hearthSrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 7.6);
      hearthSrc.loop = true;

      const hearthFilter = ctx.createBiquadFilter();
      hearthFilter.type = 'lowpass';
      hearthFilter.frequency.value = 340;
      hearthFilter.Q.value = 0.75;

      const hearthGain = ctx.createGain();
      hearthGain.gain.value = 0;

      hearthSrc.connect(hearthFilter);
      hearthFilter.connect(hearthGain);

      if (typeof ctx.createPanner === 'function') {
        const panner = ctx.createPanner();
        try {
          panner.panningModel = 'HRTF';
        } catch {
          panner.panningModel = 'equalpower';
        }
        panner.distanceModel = 'inverse';
        panner.refDistance = 1.15;
        panner.maxDistance = 8.5;
        panner.rolloffFactor = 1.45;
        panner.coneInnerAngle = 360;
        panner.coneOuterAngle = 360;
        panner.coneOuterGain = 1;
        const now = ctx.currentTime;
        if (panner.positionX) {
          panner.positionX.setValueAtTime(CABIN_HEARTH_POS.x, now);
          panner.positionY.setValueAtTime(CABIN_HEARTH_POS.y, now);
          panner.positionZ.setValueAtTime(CABIN_HEARTH_POS.z, now);
        } else {
          try {
            panner.setPosition?.(CABIN_HEARTH_POS.x, CABIN_HEARTH_POS.y, CABIN_HEARTH_POS.z);
          } catch {
            // ignore
          }
        }
        hearthGain.connect(panner);
        panner.connect(this.getBus(ctx, 'ambience'));
        this.hearthPanner = panner;
      } else {
        const distGain = ctx.createGain();
        distGain.gain.value = 1;
        hearthGain.connect(distGain);
        if (typeof ctx.createStereoPanner === 'function') {
          const stereoPanner = ctx.createStereoPanner();
          distGain.connect(stereoPanner);
          stereoPanner.connect(this.getBus(ctx, 'ambience'));
          this.hearthFallbackStereoPanner = stereoPanner;
        } else {
          distGain.connect(this.getBus(ctx, 'ambience'));
        }
        this.hearthFallbackDistGain = distGain;
      }

      hearthSrc.start();

      this.hearthSource = hearthSrc;
      this.hearthFilter = hearthFilter;
      this.hearthGain = hearthGain;
    }
  }

  public startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.droneOsc) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 64;
      filter.type = 'lowpass';
      filter.frequency.value = 160;
      gain.gain.value = 0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.getBus(ctx, 'ambience'));
      osc.start();
      this.droneOsc = osc;
      this.droneGain = gain;
    }

    if (!this.windSource) {
      const buffer = this.createPinkNoiseBuffer(ctx, 3);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 250;
      windFilter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);

      const windGain = ctx.createGain();
      windGain.gain.value = this.muted ? 0 : 0.034;

      src.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.getBus(ctx, 'ambience'));

      src.start();
      lfo.start();
      this.windSource = src;
      this.windGain = windGain;
      this.windLfo = lfo;
    }

    this.ensureFlightAndWingNodes(ctx);
  }

  public updateAmbience(
    dt: number,
    nightFactor: number,
    outdoors: boolean,
    inCabin = false,
    cauldronActive = false,
    hearthLit = true
  ) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const nf = Math.max(0, Math.min(1, nightFactor));
    const profile = computeNightAmbienceProfile(nf, outdoors);
    const hearthProfile = computeCabinHearthAudioProfile({
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      inCabin,
      cauldronActive,
      hearthLit,
      nightFactor: nf,
    });

    if (this.droneGain) {
      const targetDrone = this.muted ? 0 : inCabin ? profile.droneGain * 0.55 : profile.droneGain;
      this.lastDroneTarget = inCabin ? profile.droneGain * 0.55 : profile.droneGain;
      this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.25);
    }
    if (this.windGain) {
      const targetWind = this.muted ? 0 : profile.windGain;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.35);
    }
    if (this.hearthFilter) {
      this.hearthFilter.frequency.setTargetAtTime(hearthProfile.bedFilterHz, now, 0.18);
    }
    if (this.hearthFallbackDistGain) {
      this.hearthFallbackDistGain.gain.setTargetAtTime(hearthProfile.spatialAttenuation, now, 0.12);
    }
    if (this.hearthFallbackStereoPanner) {
      this.hearthFallbackStereoPanner.pan.setTargetAtTime(hearthProfile.stereoPan, now, 0.08);
    }
    if (this.hearthGain) {
      const targetHearth = this.muted ? 0 : hearthProfile.bedGain;
      this.hearthGain.gain.setTargetAtTime(targetHearth, now, 0.22);
    }

    if (!this.muted && inCabin && hearthLit) {
      this.hearthCrackleTimer -= dt;
      if (this.hearthCrackleTimer <= 0) {
        this.hearthCrackleTimer = 0.38 + Math.random() * 1.15;
        this.playHearthCrackle(hearthProfile);
      }
    }

    if (!this.muted && nf > 0.2) {
      if (outdoors) {
        this.creakTimer -= dt;
        if (this.creakTimer <= 0) {
          this.creakTimer = 6.2 + Math.random() * 9.5;
          this.playBranchCreak();
        }
      }

      this.nightAmbientTimer -= dt * Math.max(0.32, profile.nightEventRate);
      if (this.nightAmbientTimer <= 0) {
        this.nightAmbientTimer = outdoors ? 2.8 + Math.random() * 3.8 : 4.5 + Math.random() * 5.0;
        if (outdoors) {
          // Sons aleatórios de coruja removidos daqui: corujas só cantam onde há corujas reais via stepForestFaunaSounds
          const naturalCandidates: readonly NightForestSoundVariant[] = ['leaf_rustle', 'twig_snap'];
          const chosen = selectNextAmbientVariant(naturalCandidates, this.lastNightEventKind);
          this.lastNightEventKind = chosen;
          switch (chosen) {
            case 'twig_snap':
              this.playNightTwigSnap();
              break;
            case 'leaf_rustle':
            default:
              this.playNightLeafRustle();
              break;
          }
        } else {
          this.playCabinWoodCreak();
        }
      }
    }

    const dayProfile = computeDayNatureAudioProfile(nf, outdoors);
    if (!this.muted && dayProfile.active) {
      this.dayNatureTimer -= dt;
      if (this.dayNatureTimer <= 0) {
        this.dayNatureTimer =
          dayProfile.intervalMinSec +
          Math.random() * (dayProfile.intervalMaxSec - dayProfile.intervalMinSec);
        // Durante o dia, apenas brisa suave nas folhas; sons de animais só vêm onde há aquele animal no mundo
        this.lastDayEventKind = 'day_breeze';
        this.playDaySoftBreezeLeaves();
      }
    }
  }

  public updateListenerPose(
    posX: number,
    posY: number,
    posZ: number,
    fwdX: number,
    fwdY: number,
    fwdZ: number,
    upX: number,
    upY: number,
    upZ: number
  ) {
    this.lastListenerPos = { x: posX, y: posY, z: posZ };
    this.lastListenerFwd = { x: fwdX, y: fwdY, z: fwdZ };
    const ctx = this.ctx;
    if (!ctx) return;

    const listener = ctx.listener;
    if (!listener) return;
    const now = ctx.currentTime;

    if (
      listener.positionX &&
      listener.forwardX &&
      listener.upX
    ) {
      listener.positionX.setTargetAtTime(posX, now, 0.02);
      listener.positionY.setTargetAtTime(posY, now, 0.02);
      listener.positionZ.setTargetAtTime(posZ, now, 0.02);
      listener.forwardX.setTargetAtTime(fwdX, now, 0.02);
      listener.forwardY.setTargetAtTime(fwdY, now, 0.02);
      listener.forwardZ.setTargetAtTime(fwdZ, now, 0.02);
      listener.upX.setTargetAtTime(upX, now, 0.02);
      listener.upY.setTargetAtTime(upY, now, 0.02);
      listener.upZ.setTargetAtTime(upZ, now, 0.02);
    } else {
      try {
        listener.setPosition?.(posX, posY, posZ);
        listener.setOrientation?.(fwdX, fwdY, fwdZ, upX, upY, upZ);
      } catch {
        // ignore unsupported legacy AudioListener signatures
      }
    }
  }

  public updateDragonflyFlightAudio(input: Omit<DragonflyFlightAudioInput, 'listenerX' | 'listenerY' | 'listenerZ'> & {
    listenerX?: number;
    listenerY?: number;
    listenerZ?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.muted) {
      this.silenceDragonflyFlightAudio();
      return;
    }
    this.ensureFlightAndWingNodes(ctx);

    const listenerX = input.listenerX ?? this.lastListenerPos.x;
    const listenerY = input.listenerY ?? this.lastListenerPos.y;
    const listenerZ = input.listenerZ ?? this.lastListenerPos.z;

    const params = computeDragonflyFlightAudioParams({
      ...input,
      listenerX,
      listenerY,
      listenerZ,
    });

    const now = ctx.currentTime;

    if (this.wingPanner) {
      if (this.wingPanner.positionX) {
        this.wingPanner.positionX.setTargetAtTime(input.dfX, now, 0.025);
        this.wingPanner.positionY.setTargetAtTime(input.dfY, now, 0.025);
        this.wingPanner.positionZ.setTargetAtTime(input.dfZ, now, 0.025);
      } else {
        try {
          this.wingPanner.setPosition?.(input.dfX, input.dfY, input.dfZ);
        } catch {
          // ignore
        }
      }
    } else if (this.wingFallbackDistGain) {
      const dist = Math.max(2.2, params.distance);
      const distAtten = params.distance >= 34 ? 0 : 2.2 / (2.2 + 1.35 * (dist - 2.2));
      this.wingFallbackDistGain.gain.setTargetAtTime(distAtten, now, 0.05);
      if (this.wingFallbackStereoPanner) {
        const dx = input.dfX - listenerX;
        const dz = input.dfZ - listenerZ;
        const horizLen = Math.hypot(dx, dz) || 1;
        // Right vector in XZ plane from forward (fwdX, fwdZ): right = (-fwdZ, fwdX)
        const rightX = -this.lastListenerFwd.z;
        const rightZ = this.lastListenerFwd.x;
        const pan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);
        this.wingFallbackStereoPanner.pan.setTargetAtTime(pan, now, 0.04);
      }
    }

    if (this.wingNoiseFilter) {
      this.wingNoiseFilter.frequency.setTargetAtTime(params.wingFilterHz * 1.15, now, 0.08);
    }
    if (this.wingLfoOsc) {
      this.wingLfoOsc.frequency.setTargetAtTime(params.wingFlutterHz, now, 0.08);
    }
    if (this.wingFilter) {
      this.wingFilter.frequency.setTargetAtTime(params.wingFilterHz, now, 0.08);
    }
    const aerialMix = 1 - clamp(input.groundRunFactor ?? 0, 0, 1);
    if (this.wingNoiseGain) {
      this.wingNoiseGain.gain.setTargetAtTime(
        input.mounted ? 0.34 * aerialMix : 0,
        now,
        0.08
      );
    }
    if (this.wingGain) {
      this.wingGain.gain.setTargetAtTime(input.active && input.mounted ? params.wingGain * 0.62 : 0, now, 0.07);
    }

    const isGroundRunning = (input.groundRunFactor ?? 0) > 0.65;
    if (input.active && input.mounted && !isGroundRunning) {
      if (this.nextWingBeatTime <= 0 || this.nextWingBeatTime < now - 0.16) {
        this.nextWingBeatTime = now + 0.015;
      }
      if (this.nextWingBeatTime <= now + 0.03) {
        const beatTime = Math.max(now, this.nextWingBeatTime);
        const beatParams = computeDragonflyWingBeatParams(
          input.speed3d,
          input.verticalSpeed,
          input.boostActive,
          this.wingBeatParity++
        );
        this.playDragonflyWingBeatAt(ctx, beatTime, beatParams, aerialMix);
        this.nextWingBeatTime = beatTime + beatParams.intervalSec;
      }
    } else {
      this.nextWingBeatTime = 0;
    }

    if (this.flightWindFilter) {
      this.flightWindFilter.frequency.setTargetAtTime(params.flightWindFreqHz, now, 0.1);
    }
    if (this.flightWindPanner) {
      this.flightWindPanner.pan.setTargetAtTime(params.flightWindPan, now, 0.08);
    }
    if (this.flightWindGain) {
      this.flightWindGain.gain.setTargetAtTime(params.flightWindGain, now, 0.09);
    }
  }

  private playDragonflyWingBeatAt(
    ctx: AudioContext,
    when: number,
    params: DragonflyWingBeatParams,
    mixScale = 1
  ) {
    const effectiveVol = Math.max(0.001, params.volume * clamp(mixScale, 0, 1));
    const destination: AudioNode =
      this.wingPanner ?? this.wingFallbackDistGain ?? this.getBus(ctx, 'sfx');

    // 1. Organic airy wingbeat whoosh (filtered pink-noise puff with downward sweep)
    const buffer =
      this.wingBeatNoiseBuffer ?? (this.wingBeatNoiseBuffer = this.createPinkNoiseBuffer(ctx, 1.5));
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(120, when);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(params.filterHz * 1.35, when);
    bp.frequency.exponentialRampToValueAtTime(
      Math.max(160, params.filterHz * 0.72),
      when + params.durationSec
    );
    bp.Q.value = 1.25;

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0002, when);
    airGain.gain.linearRampToValueAtTime(effectiveVol * 1.18, when + params.durationSec * 0.34);
    airGain.gain.exponentialRampToValueAtTime(0.0002, when + params.durationSec);

    noiseSrc.connect(hp);
    hp.connect(bp);
    bp.connect(airGain);
    airGain.connect(destination);

    const offset = (this.wingBeatParity * 0.17) % 0.9;
    noiseSrc.onended = () => {
      try {
        noiseSrc.disconnect();
        hp.disconnect();
        bp.disconnect();
        airGain.disconnect();
      } catch {
        // ignore
      }
    };
    noiseSrc.start(when, offset, params.durationSec + 0.012);

    // 2. Subtle soft low-end membrane air-thrum (sine only, heavily lowpassed)
    const thrumOsc = ctx.createOscillator();
    thrumOsc.type = 'sine';
    thrumOsc.frequency.setValueAtTime(params.freqHz, when);
    thrumOsc.frequency.exponentialRampToValueAtTime(
      Math.max(40, params.endFreqHz),
      when + params.durationSec
    );

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(185, when);
    lp.Q.value = 0.65;

    const thrumGain = ctx.createGain();
    thrumGain.gain.setValueAtTime(0.0002, when);
    thrumGain.gain.linearRampToValueAtTime(effectiveVol * 0.34, when + 0.005);
    thrumGain.gain.exponentialRampToValueAtTime(0.0002, when + params.durationSec);

    thrumOsc.connect(lp);
    lp.connect(thrumGain);
    thrumGain.connect(destination);
    thrumOsc.onended = () => {
      try {
        thrumOsc.disconnect();
        lp.disconnect();
        thrumGain.disconnect();
      } catch {
        // ignore
      }
    };
    thrumOsc.start(when);
    thrumOsc.stop(when + params.durationSec + 0.008);
  }

  public silenceDragonflyFlightAudio() {
    this.nextWingBeatTime = 0;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.wingGain) {
      this.wingGain.gain.setTargetAtTime(0, now, 0.06);
    }
    if (this.flightWindGain) {
      this.flightWindGain.gain.setTargetAtTime(0, now, 0.07);
    }
    if (this.rainLightGain) {
      this.rainLightGain.gain.setTargetAtTime(0, now, 0.08);
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public resetDayAmbienceState() {
    this.stopJumpscareScreamCry();
    this.stopNightSuspenseAudio();
    this.suspenseDirector = createNightSuspenseDirectorState();
    this.silenceDragonflyFlightAudio();
    this.creakTimer = 4.5;
    this.nightAmbientTimer = 2.2;
    this.dayNatureTimer = 0.6;
    this.lastNightEventKind = null;
    this.lastDayEventKind = null;
    this.hearthCrackleTimer = 0.8;
    this.forestCampfireCrackleTimer = 0.5;
    this.lastAnimalSoundMs = 0;
    this.updateRainAudio(0, false, false);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dayProfile = computeNightAmbienceProfile(0, false);
    this.lastDroneTarget = 0;
    if (this.droneGain) {
      this.droneGain.gain.cancelScheduledValues(now);
      this.droneGain.gain.setValueAtTime(0, now);
    }
    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setValueAtTime(this.muted ? 0 : dayProfile.windGain, now);
    }
    if (this.rainLightGain) {
      this.rainLightGain.gain.cancelScheduledValues(now);
      this.rainLightGain.gain.setValueAtTime(0, now);
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.cancelScheduledValues(now);
      this.rainHeavyGain.gain.setValueAtTime(0, now);
    }
    this.updateAmbience(0.016, 0, false, true, false);
  }

  public updateRainAudio(rainIntensity: number, outdoors: boolean, active = true) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.muted || !active || rainIntensity <= 0.01) {
      const now = ctx.currentTime;
      if (this.rainLightGain) this.rainLightGain.gain.setTargetAtTime(0, now, 0.14);
      if (this.rainHeavyGain) this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.14);
      return;
    }
    this.ensureFlightAndWingNodes(ctx);

    const now = ctx.currentTime;
    const profile = computeRainAudioProfile(rainIntensity, outdoors);

    if (this.rainLightFilter) {
      this.rainLightFilter.frequency.setTargetAtTime(profile.lightFilterHz, now, 0.22);
    }
    if (this.rainLightGain) {
      this.rainLightGain.gain.setTargetAtTime(profile.lightGain, now, 0.22);
    }
    if (this.rainHeavyFilter) {
      this.rainHeavyFilter.frequency.setTargetAtTime(profile.heavyFilterHz, now, 0.24);
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.setTargetAtTime(profile.heavyGain, now, 0.24);
    }
  }

  private createSpatialOutput3D(
    ctx: AudioContext,
    x: number,
    y: number,
    z: number,
    refDistance: number,
    maxDistance: number,
    rolloffFactor: number,
    fallbackPan: number,
    fallbackGainScale = 1,
    category: AudioCategory = 'sfx',
    customBus?: AudioNode | null
  ): AudioNode {
    const now = ctx.currentTime;
    const bus = customBus ?? this.getBus(ctx, category);
    if (typeof ctx.createPanner === 'function') {
      const panner = ctx.createPanner();
      try {
        panner.panningModel = 'HRTF';
      } catch {
        panner.panningModel = 'equalpower';
      }
      panner.distanceModel = 'inverse';
      panner.refDistance = refDistance;
      panner.maxDistance = maxDistance;
      panner.rolloffFactor = rolloffFactor;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 360;
      panner.coneOuterGain = 1;

      if (panner.positionX) {
        panner.positionX.setValueAtTime(x, now);
        panner.positionY.setValueAtTime(y, now);
        panner.positionZ.setValueAtTime(z, now);
      } else {
        try {
          panner.setPosition?.(x, y, z);
        } catch {
          // ignore
        }
      }
      panner.connect(bus);
      return panner;
    }

    const attenGain = ctx.createGain();
    attenGain.gain.setValueAtTime(fallbackGainScale, now);
    if (typeof ctx.createStereoPanner === 'function') {
      const stereo = ctx.createStereoPanner();
      stereo.pan.setValueAtTime(clamp(fallbackPan, -1, 1), now);
      attenGain.connect(stereo);
      stereo.connect(bus);
    } else {
      attenGain.connect(bus);
    }
    return attenGain;
  }

  private scheduleDisconnect(node: AudioNode, delayMs: number) {
    this.scheduleTimeout(() => {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }, delayMs);
  }

  /**
   * Instantaneous 3D electric arc snap / sky ionization flash at the lightning bolt's 3D coordinates.
   */
  public playLightningStrike3D(
    kind: 'distant' | 'near',
    strikeX: number,
    strikeY: number,
    strikeZ: number,
    outdoors = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const params = computeThunder3DAudioParams({
      kind,
      strikeX,
      strikeY,
      strikeZ,
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      outdoors,
    });

    const now = ctx.currentTime;
    const isNear = kind === 'near';
    const dur = isNear ? 0.24 : 0.16;

    const spatialOut = this.createSpatialOutput3D(
      ctx,
      strikeX,
      strikeY,
      strikeZ,
      isNear ? 16 : 30,
      isNear ? 110 : 210,
      isNear ? 0.95 : 0.62,
      params.stereoPan
    );

    const sparkSrc = ctx.createBufferSource();
    sparkSrc.buffer = this.createStormNoiseBuffer(ctx, dur + 0.08);

    const sparkBp = ctx.createBiquadFilter();
    sparkBp.type = 'bandpass';
    sparkBp.frequency.setValueAtTime(isNear ? 2550 : 1120, now);
    sparkBp.frequency.exponentialRampToValueAtTime(isNear ? 840 : 420, now + dur);
    sparkBp.Q.value = isNear ? 1.35 : 0.9;

    const sparkGain = ctx.createGain();
    sparkGain.gain.setValueAtTime(0.0005, now);
    sparkGain.gain.linearRampToValueAtTime(params.strikeSparkGain, now + 0.012);
    sparkGain.gain.exponentialRampToValueAtTime(0.0006, now + dur);

    sparkSrc.connect(sparkBp);
    sparkBp.connect(sparkGain);
    sparkGain.connect(spatialOut);
    sparkSrc.start(now);
    sparkSrc.stop(now + dur + 0.03);

    this.scheduleDisconnect(spatialOut, Math.round((dur + 0.2) * 1000));
  }

  /**
   * 3D spatialized thunderclap & rolling forest valley echo placed at the lightning bolt's world position.
   */
  public playThunder3D(
    kind: 'distant' | 'near',
    strikeX: number,
    strikeY: number,
    strikeZ: number,
    outdoors = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const params = computeThunder3DAudioParams({
      kind,
      strikeX,
      strikeY,
      strikeZ,
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      outdoors,
    });

    const now = ctx.currentTime;
    const isNear = kind === 'near';
    const dur = isNear ? 3.1 + Math.random() * 0.75 : 2.8 + Math.random() * 1.1;

    const spatialOut = this.createSpatialOutput3D(
      ctx,
      strikeX,
      strikeY,
      strikeZ,
      isNear ? 22 : 44,
      isNear ? 160 : 280,
      isNear ? 0.85 : 0.55,
      params.stereoPan
    );

    // Primary rolling thunder body
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.createStormNoiseBuffer(ctx, dur + 0.25);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.value = isNear ? 1.2 : 0.78;
    lowpass.frequency.setValueAtTime(params.lowpassStartHz, now);
    lowpass.frequency.exponentialRampToValueAtTime(params.lowpassEndHz, now + dur * 0.88);

    const gain = ctx.createGain();
    const peakVol = params.rumblePeakGain;
    gain.gain.setValueAtTime(0.0008, now);
    if (isNear) {
      gain.gain.linearRampToValueAtTime(peakVol, now + 0.04);
      gain.gain.linearRampToValueAtTime(peakVol * 0.54, now + 0.36);
      gain.gain.linearRampToValueAtTime(peakVol * 0.76, now + 0.68);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    } else {
      gain.gain.linearRampToValueAtTime(peakVol * 0.78, now + 0.34);
      gain.gain.linearRampToValueAtTime(peakVol, now + 0.92);
      gain.gain.linearRampToValueAtTime(peakVol * 0.62, now + 1.55);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    }

    noiseSrc.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(spatialOut);
    noiseSrc.start(now);
    noiseSrc.stop(now + dur + 0.05);

    // Secondary 3D forest canopy / ravine echo reflected across the opposite quadrant
    const echoStart = now + params.echoDelaySec;
    const echoDur = dur * 0.82;
    const dx = strikeX - this.lastListenerPos.x;
    const dz = strikeZ - this.lastListenerPos.z;
    const echoX = this.lastListenerPos.x - dx * 0.65 + dz * 0.45;
    const echoY = Math.max(this.lastListenerPos.y + 4, strikeY * 0.6);
    const echoZ = this.lastListenerPos.z - dz * 0.65 - dx * 0.45;
    const echoSpatial = this.createSpatialOutput3D(
      ctx,
      echoX,
      echoY,
      echoZ,
      30,
      260,
      0.55,
      -params.stereoPan * 0.75
    );

    const echoSrc = ctx.createBufferSource();
    echoSrc.buffer = this.createStormNoiseBuffer(ctx, echoDur + 0.2);
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.setValueAtTime(outdoors ? 210 : 120, echoStart);
    echoLp.frequency.exponentialRampToValueAtTime(46, echoStart + echoDur * 0.9);
    echoLp.Q.value = 0.7;

    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.0005, echoStart);
    echoGain.gain.linearRampToValueAtTime(params.echoGain, echoStart + 0.38);
    echoGain.gain.exponentialRampToValueAtTime(0.0006, echoStart + echoDur);

    echoSrc.connect(echoLp);
    echoLp.connect(echoGain);
    echoGain.connect(echoSpatial);
    echoSrc.start(echoStart);
    echoSrc.stop(echoStart + echoDur + 0.05);

    // Sub-bass pressure wave (strong on near strikes, subtle atmospheric boom on distant)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(isNear ? 116 : 74, now);
    subOsc.frequency.exponentialRampToValueAtTime(isNear ? 28 : 34, now + (isNear ? 0.62 : 0.85));
    subGain.gain.setValueAtTime(params.subGain, now);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + (isNear ? 0.66 : 0.92));
    subOsc.connect(subGain);
    subGain.connect(spatialOut);
    subOsc.start(now);
    subOsc.stop(now + 0.95);

    // Sharp close lightning crack for near strikes
    if (isNear) {
      const snapSrc = ctx.createBufferSource();
      snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.28);
      const snapBp = ctx.createBiquadFilter();
      snapBp.type = 'bandpass';
      snapBp.frequency.setValueAtTime(outdoors ? 1320 : 480, now);
      snapBp.Q.value = 1.25;
      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(params.crackGain, now);
      snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
      snapSrc.connect(snapBp);
      snapBp.connect(snapGain);
      snapGain.connect(spatialOut);
      snapSrc.start(now);
      snapSrc.stop(now + 0.22);
    }

    const cleanupMs = Math.round((params.echoDelaySec + echoDur + 0.4) * 1000);
    this.scheduleDisconnect(spatialOut, cleanupMs);
    this.scheduleDisconnect(echoSpatial, cleanupMs);
  }

  public playThunder(kind: 'distant' | 'near', pan = 0, outdoors = true) {
    const dist = kind === 'near' ? 24 : 85;
    const clampedPan = clamp(pan, -1, 1);
    const rightX = -this.lastListenerFwd.z;
    const rightZ = this.lastListenerFwd.x;
    const fwdWeight = Math.sqrt(Math.max(0, 1 - clampedPan * clampedPan));
    const dirX = this.lastListenerFwd.x * fwdWeight + rightX * clampedPan;
    const dirZ = this.lastListenerFwd.z * fwdWeight + rightZ * clampedPan;
    const strikeX = this.lastListenerPos.x + dirX * dist;
    const strikeY = this.lastListenerPos.y + (kind === 'near' ? 14 : 24);
    const strikeZ = this.lastListenerPos.z + dirZ * dist;
    this.playThunder3D(kind, strikeX, strikeY, strikeZ, outdoors);
  }

  private connectWithRandomPan(
    ctx: AudioContext,
    source: AudioNode,
    panSpan = 1.6,
    category: AudioCategory = 'ambience'
  ) {
    const bus = this.getBus(ctx, category);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime((Math.random() - 0.5) * panSpan, ctx.currentTime);
      source.connect(panner);
      panner.connect(bus);
      return panner;
    }
    source.connect(bus);
    return null;
  }

  public playNightCricketChirp(_volumeScale = 1.0) {
    // High-pitched nocturnal cricket chirp disabled to avoid constant beeping noise.
  }

  public playNightOwlHoot() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      20,
      44,
      Math.random() * Math.PI * 2,
      4 + Math.random() * 6,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      14,
      70,
      0.85,
      pos.stereoPan,
      0.7,
      'ambience'
    );
    const basePitch = 380 + Math.random() * 62;

    // Pio noturno quente e aerado: "huu... hu-huuu" com sopro suave e vibrato natural
    const notes: Array<{ offset: number; dur: number; freq: number; endFreq: number; peak: number }> = [
      { offset: 0, dur: 0.34, freq: basePitch, endFreq: basePitch * 0.9, peak: 0.052 },
      { offset: 0.56, dur: 0.18, freq: basePitch * 1.03, endFreq: basePitch * 0.97, peak: 0.046 },
      { offset: 0.8, dur: 0.48, freq: basePitch * 0.96, endFreq: basePitch * 0.81, peak: 0.058 },
    ];

    for (const n of notes) {
      const start = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq * 0.88, start);
      osc.frequency.exponentialRampToValueAtTime(n.freq, start + 0.045);
      osc.frequency.exponentialRampToValueAtTime(n.endFreq, start + n.dur);

      const harmonic = ctx.createOscillator();
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(n.freq * 1.76, start);
      harmonic.frequency.exponentialRampToValueAtTime(n.endFreq * 2, start + n.dur);
      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.14, start);

      const breathSrc = ctx.createBufferSource();
      breathSrc.buffer = this.createPinkNoiseBuffer(ctx, n.dur + 0.05);
      const breathBp = ctx.createBiquadFilter();
      breathBp.type = 'bandpass';
      breathBp.frequency.setValueAtTime(n.freq * 1.15, start);
      breathBp.Q.value = 2.6;
      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.45, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(780, start);
      lp.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(n.peak, start + 0.065);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + n.dur);

      osc.connect(lp);
      harmonic.connect(harmGain);
      harmGain.connect(lp);
      breathSrc.connect(breathBp);
      breathBp.connect(breathGain);
      breathGain.connect(lp);
      lp.connect(gain);
      gain.connect(out);

      osc.start(start);
      harmonic.start(start);
      breathSrc.start(start);
      osc.stop(start + n.dur + 0.03);
      harmonic.stop(start + n.dur + 0.03);
      breathSrc.stop(start + n.dur + 0.03);
    }

    this.scheduleDisconnect(out, 1550);
  }

  public playNightLeafRustle() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.24 + Math.random() * 0.18;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      10,
      28,
      Math.random() * Math.PI * 2,
      0.5 + Math.random() * 2.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      8,
      46,
      0.95,
      pos.stereoPan,
      0.85,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.08);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1080 + Math.random() * 380, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + dur);
    bp.Q.value = 1.45;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.056 + Math.random() * 0.028, now + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.25) * 1000));
  }

  /**
   * Distant eerie whispered cadence drifting from random 3D directions in the dark woods.
   * Uses dual vocal-formant filters over warm pink noise with gentle hushed syllables (zero shrill hiss).
   */
  public playNightDistantWhisper() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      14,
      36,
      Math.random() * Math.PI * 2,
      0.8 + Math.random() * 2.4,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      10,
      54,
      0.95,
      pos.stereoPan,
      0.78,
      'ambience'
    );

    const syllableCount = 2 + Math.floor(Math.random() * 2);
    let cursor = now;
    let totalMs = 0;

    for (let i = 0; i < syllableCount; i++) {
      const sylDur = 0.28 + Math.random() * 0.24;
      const gap = 0.12 + Math.random() * 0.16;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, sylDur + 0.08);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(520 + Math.random() * 210, cursor);
      f1.frequency.linearRampToValueAtTime(420 + Math.random() * 180, cursor + sylDur);
      f1.Q.value = 3.6;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(1320 + Math.random() * 440, cursor);
      f2.frequency.linearRampToValueAtTime(1080 + Math.random() * 320, cursor + sylDur);
      f2.Q.value = 4.2;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2150;

      const gain = ctx.createGain();
      const peak = 0.048 + Math.random() * 0.026;
      gain.gain.setValueAtTime(0.0004, cursor);
      gain.gain.linearRampToValueAtTime(peak, cursor + sylDur * 0.34);
      gain.gain.exponentialRampToValueAtTime(0.0004, cursor + sylDur);

      src.connect(f1);
      src.connect(f2);
      f1.connect(lp);
      f2.connect(lp);
      lp.connect(gain);
      gain.connect(out);

      src.start(cursor);
      src.stop(cursor + sylDur + 0.03);
      cursor += sylDur + gap;
      totalMs = Math.round((cursor - now + 0.2) * 1000);
    }

    this.scheduleDisconnect(out, Math.max(900, totalMs));
  }

  public playNightGhostlySigh() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 1.25 + Math.random() * 0.65;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      18,
      42,
      Math.random() * Math.PI * 2,
      1.8 + Math.random() * 4.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      12,
      62,
      0.85,
      pos.stereoPan,
      0.78,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.12);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340 + Math.random() * 110, now);
    bp.frequency.exponentialRampToValueAtTime(175, now + dur);
    bp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0004, now);
    gain.gain.linearRampToValueAtTime(0.052, now + dur * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.04);

    this.scheduleDisconnect(out, Math.round((dur + 0.25) * 1000));
  }

  public playNightTwigSnap() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      12,
      30,
      Math.random() * Math.PI * 2,
      -0.4,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      9,
      46,
      1.05,
      pos.stereoPan,
      0.82,
      'ambience'
    );

    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.12);
    const snapBp = ctx.createBiquadFilter();
    snapBp.type = 'bandpass';
    snapBp.frequency.setValueAtTime(1250 + Math.random() * 400, now);
    snapBp.Q.value = 2.4;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0005, now);
    snapGain.gain.linearRampToValueAtTime(0.062, now + 0.005);
    snapGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);
    snapSrc.connect(snapBp);
    snapBp.connect(snapGain);
    snapGain.connect(out);
    snapSrc.start(now);
    snapSrc.stop(now + 0.08);

    // Occasional double-snap step
    if (Math.random() < 0.55) {
      const t2 = now + 0.14 + Math.random() * 0.12;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t2);
      osc.frequency.exponentialRampToValueAtTime(140, t2 + 0.045);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0005, t2);
      g2.gain.linearRampToValueAtTime(0.044, t2 + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0005, t2 + 0.05);
      osc.connect(g2);
      g2.connect(out);
      osc.start(t2);
      osc.stop(t2 + 0.06);
    }

    this.scheduleDisconnect(out, 450);
  }

  private registerSuspenseNode(node: { stop?: () => void; disconnect: () => void }) {
    this.activeSuspenseNodes.push(node);
  }

  public stopNightSuspenseAudio() {
    if (this.ctx && this.suspenseBus) {
      const now = this.ctx.currentTime;
      this.suspenseBus.gain.cancelScheduledValues(now);
      this.suspenseBus.gain.setTargetAtTime(0, now, 0.035);
    }
    for (const node of this.activeSuspenseNodes) {
      try {
        node.stop?.();
      } catch {
        // ignore already stopped sources
      }
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSuspenseNodes = [];
  }

  public updateNightSuspenseAudio(dt: number, input: NightSuspenseInput) {
    const step = stepNightSuspenseDirector(this.suspenseDirector, input, dt);
    if (step.shouldStopImmediately || !step.profile.active) {
      this.stopNightSuspenseAudio();
      return;
    }
    if (step.trigger) {
      this.playNightSuspenseSound3D(step.trigger);
    }
  }

  public playNightSuspenseSound3D(trigger: NightSuspenseTrigger): boolean {
    const ctx = this.getRunningContext();
    if (!ctx) return false;
    this.ensureBuses(ctx);
    const now = ctx.currentTime;
    if (this.suspenseBus) {
      this.suspenseBus.gain.cancelScheduledValues(now);
      this.suspenseBus.gain.setValueAtTime(1, now);
    }

    const spatial = computeNightSuspenseSpatialParams(
      trigger,
      this.lastListenerPos,
      this.lastListenerFwd
    );
    const { pos, pitchScale } = spatial;

    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      7.5,
      46,
      0.95,
      spatial.stereoPan,
      spatial.volumeScale,
      'ambience',
      this.suspenseBus
    );
    this.registerSuspenseNode(out);

    const gScale = clamp(
      trigger.gainScale * (trigger.volumeJitter ?? 1),
      0.58,
      1.38
    );
    let totalDurationMs = 1500;

    if (trigger.kind === 'distant_footsteps') {
      const steps = 3 + Math.floor(trigger.variationSeed * 3);
      let cursor = now;
      for (let i = 0; i < steps; i++) {
        const stepDur = 0.08 + Math.random() * 0.03;
        const approachBoost = 0.85 + (i / Math.max(1, steps - 1)) * 0.25;

        const thumpOsc = ctx.createOscillator();
        thumpOsc.type = 'sine';
        thumpOsc.frequency.setValueAtTime((102 + Math.random() * 24) * pitchScale, cursor);
        thumpOsc.frequency.exponentialRampToValueAtTime(44 * pitchScale, cursor + 0.055);
        const thumpGain = ctx.createGain();
        thumpGain.gain.setValueAtTime(0.0004, cursor);
        thumpGain.gain.linearRampToValueAtTime(0.072 * gScale * approachBoost, cursor + 0.008);
        thumpGain.gain.exponentialRampToValueAtTime(0.0004, cursor + 0.065);
        thumpOsc.connect(thumpGain);
        thumpGain.connect(out);
        thumpOsc.start(cursor);
        thumpOsc.stop(cursor + 0.075);
        this.registerSuspenseNode(thumpOsc);

        const crunchSrc = ctx.createBufferSource();
        crunchSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.14);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((940 + Math.random() * 440) * pitchScale, cursor);
        bp.Q.value = 1.6;
        const cGain = ctx.createGain();
        cGain.gain.setValueAtTime(0.0004, cursor);
        cGain.gain.linearRampToValueAtTime(0.054 * gScale * approachBoost, cursor + 0.012);
        cGain.gain.exponentialRampToValueAtTime(0.0004, cursor + stepDur);
        crunchSrc.connect(bp);
        bp.connect(cGain);
        cGain.connect(out);
        crunchSrc.start(cursor);
        crunchSrc.stop(cursor + stepDur + 0.02);
        this.registerSuspenseNode(crunchSrc);

        cursor += 0.42 + Math.random() * 0.24;
      }
      totalDurationMs = Math.round((cursor - now + 0.35) * 1000);
    } else if (trigger.kind === 'bush_rustle') {
      const swells = 2 + (trigger.variationSeed > 0.55 ? 1 : 0);
      let cursor = now;
      for (let i = 0; i < swells; i++) {
        const dur = 0.28 + Math.random() * 0.22;
        const src = ctx.createBufferSource();
        src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.1);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((520 + Math.random() * 260) * pitchScale, cursor);
        bp.frequency.exponentialRampToValueAtTime((1180 + Math.random() * 240) * pitchScale, cursor + dur * 0.45);
        bp.frequency.exponentialRampToValueAtTime(480 * pitchScale, cursor + dur);
        bp.Q.value = 1.3;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0004, cursor);
        g.gain.linearRampToValueAtTime(0.078 * gScale, cursor + dur * 0.32);
        g.gain.exponentialRampToValueAtTime(0.0004, cursor + dur);
        src.connect(bp);
        bp.connect(g);
        g.connect(out);
        src.start(cursor);
        src.stop(cursor + dur + 0.03);
        this.registerSuspenseNode(src);
        cursor += dur * 0.65 + 0.12;
      }
      totalDurationMs = Math.round((cursor - now + 0.3) * 1000);
    } else if (trigger.kind === 'twig_crunch') {
      const snapSrc = ctx.createBufferSource();
      snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.14);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((1180 + Math.random() * 420) * pitchScale, now);
      bp.Q.value = 2.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(0.084 * gScale, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.07);
      snapSrc.connect(bp);
      bp.connect(g);
      g.connect(out);
      snapSrc.start(now);
      snapSrc.stop(now + 0.085);
      this.registerSuspenseNode(snapSrc);

      const woodOsc = ctx.createOscillator();
      woodOsc.type = 'triangle';
      woodOsc.frequency.setValueAtTime(295 * pitchScale, now);
      woodOsc.frequency.exponentialRampToValueAtTime(112 * pitchScale, now + 0.055);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.0004, now);
      wg.gain.linearRampToValueAtTime(0.058 * gScale, now + 0.004);
      wg.gain.exponentialRampToValueAtTime(0.0004, now + 0.06);
      woodOsc.connect(wg);
      wg.connect(out);
      woodOsc.start(now);
      woodOsc.stop(now + 0.07);
      this.registerSuspenseNode(woodOsc);
      totalDurationMs = 520;
    } else if (trigger.kind === 'eerie_whistle') {
      // Short sharp OR eerie 3-note melodic whistle echoing through distant trees
      const melodic = trigger.variationSeed > 0.46;
      const intervals = melodic
        ? trigger.variationSeed > 0.72
          ? [1.0, 1.12, 0.84]
          : [1.0, 0.91, 0.76]
        : [1.0, 0.86];
      const noteCount = trigger.variationSeed < 0.22 ? 1 : intervals.length;
      const baseHz = (540 + Math.random() * 195) * pitchScale;

      const echoPos = computeScatteredNaturePosition(
        this.lastListenerPos.x,
        this.lastListenerPos.y,
        this.lastListenerPos.z,
        pos.distance + 8,
        pos.distance + 15,
        trigger.angleRad + (trigger.variationSeed > 0.5 ? 0.95 : -0.95),
        1.6,
        0.5,
        this.lastListenerFwd.x,
        this.lastListenerFwd.z
      );
      const echoOut = this.createSpatialOutput3D(
        ctx,
        echoPos.x,
        echoPos.y,
        echoPos.z,
        10,
        56,
        0.92,
        echoPos.stereoPan,
        spatial.volumeScale * 0.42,
        'ambience',
        this.suspenseBus
      );
      this.registerSuspenseNode(echoOut);

      let cursor = now;
      for (let i = 0; i < noteCount; i++) {
        const dur = melodic
          ? 0.44 + Math.random() * 0.24
          : 0.58 + Math.random() * 0.34;
        const startHz = baseHz * intervals[i];
        const endHz = startHz * (melodic ? 0.94 : 0.82);

        const scheduleWhistleVoice = (
          startAt: number,
          targetOut: AudioNode,
          levelScale: number,
          maxCutoffHz: number
        ) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(startHz * 0.96, startAt);
          osc.frequency.linearRampToValueAtTime(startHz, startAt + 0.11);
          osc.frequency.exponentialRampToValueAtTime(endHz, startAt + dur);

          const lfo = ctx.createOscillator();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(4.0 + Math.random() * 1.1, startAt);
          const lfoDepth = ctx.createGain();
          lfoDepth.gain.setValueAtTime(6.8 * pitchScale, startAt);
          lfo.connect(lfoDepth);
          lfoDepth.connect(osc.frequency);

          const breathSrc = ctx.createBufferSource();
          breathSrc.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.12);
          const breathBp = ctx.createBiquadFilter();
          breathBp.type = 'bandpass';
          breathBp.frequency.setValueAtTime(startHz, startAt);
          breathBp.frequency.exponentialRampToValueAtTime(endHz, startAt + dur);
          breathBp.Q.value = 5.5;
          const breathGain = ctx.createGain();
          breathGain.gain.setValueAtTime(0.32, startAt);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(maxCutoffHz, startAt);
          lp.Q.value = 0.8;

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0004, startAt);
          env.gain.linearRampToValueAtTime(0.052 * gScale * levelScale, startAt + dur * 0.25);
          env.gain.exponentialRampToValueAtTime(0.0004, startAt + dur);

          osc.connect(lp);
          breathSrc.connect(breathBp);
          breathBp.connect(breathGain);
          breathGain.connect(lp);
          lp.connect(env);
          env.connect(targetOut);

          osc.start(startAt);
          lfo.start(startAt);
          breathSrc.start(startAt);
          osc.stop(startAt + dur + 0.03);
          lfo.stop(startAt + dur + 0.03);
          breathSrc.stop(startAt + dur + 0.03);
          this.registerSuspenseNode(osc);
          this.registerSuspenseNode(lfo);
          this.registerSuspenseNode(breathSrc);
        };

        scheduleWhistleVoice(cursor, out, 1.0, 1460);
        scheduleWhistleVoice(cursor + 0.31 + trigger.variationSeed * 0.09, echoOut, 0.36, 940);

        cursor += dur + (melodic ? 0.14 + Math.random() * 0.12 : 0.22 + Math.random() * 0.14);
      }
      totalDurationMs = Math.round((cursor - now + 0.85) * 1000);
      this.scheduleDisconnect(echoOut, totalDurationMs);
    } else if (trigger.kind === 'distant_whisper') {
      // Hushed muffled whispers drifting through trees with dual vocal formants
      const sylCount = 2 + Math.floor(trigger.variationSeed * 3);
      let cursor = now;
      for (let i = 0; i < sylCount; i++) {
        const sylDur = 0.24 + Math.random() * 0.22;
        const gap = 0.11 + Math.random() * 0.15;
        const src = ctx.createBufferSource();
        src.buffer = this.createPinkNoiseBuffer(ctx, sylDur + 0.08);

        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime((490 + Math.random() * 190) * pitchScale, cursor);
        f1.frequency.linearRampToValueAtTime((390 + Math.random() * 160) * pitchScale, cursor + sylDur);
        f1.Q.value = 3.5;

        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.setValueAtTime((1240 + Math.random() * 410) * pitchScale, cursor);
        f2.frequency.linearRampToValueAtTime((1020 + Math.random() * 290) * pitchScale, cursor + sylDur);
        f2.Q.value = 4.0;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1950;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0004, cursor);
        gain.gain.linearRampToValueAtTime((0.056 + Math.random() * 0.022) * gScale, cursor + sylDur * 0.34);
        gain.gain.exponentialRampToValueAtTime(0.0004, cursor + sylDur);

        src.connect(f1);
        src.connect(f2);
        f1.connect(lp);
        f2.connect(lp);
        lp.connect(gain);
        gain.connect(out);

        src.start(cursor);
        src.stop(cursor + sylDur + 0.03);
        this.registerSuspenseNode(src);
        cursor += sylDur + gap;
      }
      totalDurationMs = Math.round((cursor - now + 0.32) * 1000);
    } else if (trigger.kind === 'muffled_murmur') {
      // Muffled unintelligible voices murmuring in the dark
      const sylCount = 3 + Math.floor(Math.random() * 3);
      let cursor = now;
      const basePitch = (118 + Math.random() * 38) * pitchScale;
      for (let i = 0; i < sylCount; i++) {
        const sylDur = 0.21 + Math.random() * 0.2;
        const gap = 0.08 + Math.random() * 0.13;

        const glottal = ctx.createOscillator();
        glottal.type = 'sawtooth';
        glottal.frequency.setValueAtTime(basePitch * (0.94 + Math.random() * 0.14), cursor);
        glottal.frequency.linearRampToValueAtTime(basePitch * (0.82 + Math.random() * 0.1), cursor + sylDur);
        const gMix = ctx.createGain();
        gMix.gain.setValueAtTime(0.24, cursor);

        const breathSrc = ctx.createBufferSource();
        breathSrc.buffer = this.createPinkNoiseBuffer(ctx, sylDur + 0.08);
        const bMix = ctx.createGain();
        bMix.gain.setValueAtTime(0.76, cursor);

        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime((360 + Math.random() * 190) * pitchScale, cursor);
        f1.frequency.linearRampToValueAtTime((310 + Math.random() * 150) * pitchScale, cursor + sylDur);
        f1.Q.value = 3.2;

        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.setValueAtTime((920 + Math.random() * 340) * pitchScale, cursor);
        f2.frequency.linearRampToValueAtTime((780 + Math.random() * 260) * pitchScale, cursor + sylDur);
        f2.Q.value = 3.6;

        const muffleLp = ctx.createBiquadFilter();
        muffleLp.type = 'lowpass';
        muffleLp.frequency.value = 1320;
        muffleLp.Q.value = 0.9;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0004, cursor);
        env.gain.linearRampToValueAtTime((0.06 + Math.random() * 0.024) * gScale, cursor + sylDur * 0.34);
        env.gain.exponentialRampToValueAtTime(0.0004, cursor + sylDur);

        glottal.connect(gMix);
        breathSrc.connect(bMix);
        gMix.connect(f1);
        gMix.connect(f2);
        bMix.connect(f1);
        bMix.connect(f2);
        f1.connect(muffleLp);
        f2.connect(muffleLp);
        muffleLp.connect(env);
        env.connect(out);

        glottal.start(cursor);
        breathSrc.start(cursor);
        glottal.stop(cursor + sylDur + 0.03);
        breathSrc.stop(cursor + sylDur + 0.03);
        this.registerSuspenseNode(glottal);
        this.registerSuspenseNode(breathSrc);

        cursor += sylDur + gap;
      }
      totalDurationMs = Math.round((cursor - now + 0.3) * 1000);
    } else if (trigger.kind === 'hollow_breath') {
      const dur = 1.15 + Math.random() * 0.55;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.12);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((420 + Math.random() * 140) * pitchScale, now);
      bp.frequency.exponentialRampToValueAtTime(215 * pitchScale, now + dur);
      bp.Q.value = 3.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(0.068 * gScale, now + dur * 0.38);
      g.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(now);
      src.stop(now + dur + 0.04);
      this.registerSuspenseNode(src);
      totalDurationMs = Math.round((dur + 0.25) * 1000);
    } else {
      // unsettling_scrape: slow creepy bark/wood drag
      const dur = 0.68 + Math.random() * 0.36;
      const groan = ctx.createOscillator();
      groan.type = 'sawtooth';
      groan.frequency.setValueAtTime((165 + Math.random() * 45) * pitchScale, now);
      groan.frequency.exponentialRampToValueAtTime(84 * pitchScale, now + dur);

      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(19 + Math.random() * 7, now);
      const modGain = ctx.createGain();
      modGain.gain.setValueAtTime(18, now);
      mod.connect(modGain);
      modGain.connect(groan.frequency);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((620 + Math.random() * 240) * pitchScale, now);
      bp.frequency.exponentialRampToValueAtTime(320 * pitchScale, now + dur);
      bp.Q.value = 3.8;

      const gritSrc = ctx.createBufferSource();
      gritSrc.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.1);
      const gritGain = ctx.createGain();
      gritGain.gain.setValueAtTime(0.45, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0004, now);
      env.gain.linearRampToValueAtTime(0.062 * gScale, now + dur * 0.28);
      env.gain.exponentialRampToValueAtTime(0.0004, now + dur);

      groan.connect(bp);
      gritSrc.connect(gritGain);
      gritGain.connect(bp);
      bp.connect(env);
      env.connect(out);

      groan.start(now);
      mod.start(now);
      gritSrc.start(now);
      groan.stop(now + dur + 0.04);
      mod.stop(now + dur + 0.04);
      gritSrc.stop(now + dur + 0.04);
      this.registerSuspenseNode(groan);
      this.registerSuspenseNode(mod);
      this.registerSuspenseNode(gritSrc);
      totalDurationMs = Math.round((dur + 0.25) * 1000);
    }

    this.scheduleDisconnect(out, totalDurationMs);
    return true;
  }

  /**
   * Soft, warm daytime birdsong scattered across canopy points (strictly lowpassed to avoid shrill highs).
   */
  public playDaySoftBirdsong() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      14,
      40,
      Math.random() * Math.PI * 2,
      3.5 + Math.random() * 6.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      12,
      64,
      0.85,
      pos.stereoPan,
      0.65,
      'ambience'
    );

    const base = 1040 + Math.random() * 340;
    const phrase =
      Math.random() < 0.5
        ? [
            { off: 0, dur: 0.11, f0: base, f1: base * 1.18, peak: 0.038 },
            { off: 0.15, dur: 0.13, f0: base * 1.16, f1: base * 1.32, peak: 0.042 },
            { off: 0.34, dur: 0.17, f0: base * 1.24, f1: base * 0.96, peak: 0.036 },
          ]
        : [
            { off: 0, dur: 0.12, f0: base * 1.15, f1: base * 0.94, peak: 0.038 },
            { off: 0.22, dur: 0.15, f0: base * 1.05, f1: base * 1.28, peak: 0.04 },
          ];

    for (const n of phrase) {
      const start = now + n.off;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f0, start);
      osc.frequency.exponentialRampToValueAtTime(n.f1, start + n.dur);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1950, start);
      lp.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(n.peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + n.dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + n.dur + 0.025);
    }

    this.scheduleDisconnect(out, 850);
  }

  public playDayWoodDoveCoo() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      18,
      44,
      Math.random() * Math.PI * 2,
      4.0 + Math.random() * 6.0,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      14,
      68,
      0.85,
      pos.stereoPan,
      0.78,
      'ambience'
    );

    const fBase = 440 + Math.random() * 55;
    const notes = [
      { off: 0, dur: 0.24, f0: fBase, f1: fBase * 1.12, peak: 0.038 },
      { off: 0.34, dur: 0.16, f0: fBase * 1.14, f1: fBase * 1.06, peak: 0.034 },
      { off: 0.56, dur: 0.34, f0: fBase * 1.04, f1: fBase * 0.9, peak: 0.04 },
    ];
    for (const n of notes) {
      const start = now + n.off;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f0, start);
      osc.frequency.exponentialRampToValueAtTime(n.f1, start + n.dur);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 920;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(n.peak, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + n.dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + n.dur + 0.03);
    }

    this.scheduleDisconnect(out, 1150);
  }

  public playDayGentleCricket() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      12,
      30,
      Math.random() * Math.PI * 2,
      -0.3,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      10,
      46,
      1.05,
      pos.stereoPan,
      0.7,
      'ambience'
    );

    const freq = 2150 + Math.random() * 260;
    const pulses = 3;
    for (let i = 0; i < pulses; i++) {
      const start = now + i * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2450;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0003, start);
      gain.gain.linearRampToValueAtTime(0.024, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0003, start + 0.058);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.07);
    }

    this.scheduleDisconnect(out, 480);
  }

  public playDayDistantCicada() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 1.2 + Math.random() * 0.55;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      16,
      40,
      Math.random() * Math.PI * 2,
      2.5 + Math.random() * 4.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      12,
      58,
      0.9,
      pos.stereoPan,
      0.7,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.12);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1750 + Math.random() * 320, now);
    bp.Q.value = 3.2;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0004, now);
    gain.gain.linearRampToValueAtTime(0.03, now + dur * 0.42);
    gain.gain.linearRampToValueAtTime(0.025, now + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.25) * 1000));
  }

  public playDaySoftBreezeLeaves() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.75 + Math.random() * 0.45;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      10,
      26,
      Math.random() * Math.PI * 2,
      1.8 + Math.random() * 3.0,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      8,
      42,
      0.9,
      pos.stereoPan,
      0.78,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.1);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(720 + Math.random() * 240, now);
    bp.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0004, now);
    gain.gain.linearRampToValueAtTime(0.036, now + dur * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.2) * 1000));
  }

  // =========================================================================
  // [Sons dos Animais do Mundo] Síntese procedimental Web Audio (sapos, morcegos, fauna)
  // =========================================================================

  /**
   * Coachar procedimental dos sapos (etapa de garganta inflando + "cróac-cróac" ressonante).
   * Respeita distância 3D, pan estéreo, estado de mudo/volume e limite anti-spam.
   */
  public playFrogCroak3D(
    x: number,
    y: number,
    z: number,
    options?: {
      scared?: boolean;
      indoors?: boolean;
      pitchJitter?: number;
      onPlayedProfile?: (profile: AnimalSoundProfile) => void;
    }
  ): boolean {
    return this.playAnimalSound3D('frog', x, y, z, options);
  }

  /**
   * Toca imediatamente o som característico da espécie ao capturar/coletar um animal no mundo.
   * Roteia para o barramento de SFX e ignora trava anti-spam para sempre dar retorno na coleta.
   */
  public playAnimalCollectSound(
    species: WorldAnimalSoundSpecies,
    x: number,
    y: number,
    z: number,
    options?: {
      pitchJitter?: number;
      onPlayedProfile?: (profile: AnimalSoundProfile) => void;
    }
  ): boolean {
    return this.playAnimalSound3D(species, x, y, z, {
      scared: false,
      indoors: false,
      pitchJitter: options?.pitchJitter,
      ignoreCooldown: true,
      busCategoryOverride: 'sfx',
      minGainScale: 0.9,
      ensureCtx: true,
      onPlayedProfile: options?.onPlayedProfile,
    });
  }

  /**
   * Toca som procedimental 3D adequado para cada espécie animal do mundo e criaturas noturnas.
   * Nunca inicializa AudioContext antes da interação do jogador para evitar erros de console.
   */
  public playAnimalSound3D(
    species: WorldAnimalSoundSpecies,
    x: number,
    y: number,
    z: number,
    options?: {
      scared?: boolean;
      indoors?: boolean;
      pitchJitter?: number;
      ignoreCooldown?: boolean;
      busCategoryOverride?: AudioCategory;
      minGainScale?: number;
      ensureCtx?: boolean;
      onPlayedProfile?: (profile: AnimalSoundProfile) => void;
    }
  ): boolean {
    const ctx = options?.ensureCtx ? this.ensureContext() : this.getRunningContext();
    if (!ctx || this.muted) return false;

    const maxDist = computeWorldAnimalMaxDistance(species);
    const spatial = computeAnimalSoundSpatialParams({
      animalX: x,
      animalY: y,
      animalZ: z,
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      maxDistance: maxDist,
      indoors: options?.indoors,
    });
    const minGainScale = options?.minGainScale ?? 0;
    const effectiveGainScale = Math.max(minGainScale, spatial.gainScale);
    if (!spatial.audible && minGainScale <= 0) return false;

    const scared = options?.scared ?? false;
    if (!options?.ignoreCooldown) {
      const minGapMs = scared ? 240 : species === 'frog' ? 320 : 680;
      const voiceHoldMs = species === 'owl' ? 1250 : species === 'frog' ? 880 : 620;
      const maxConcurrent = species === 'frog' ? 4 : 3;
      if (!this.tryReserveAnimalVoice(voiceHoldMs, minGapMs, maxConcurrent)) return false;
    }

    const now = ctx.currentTime;
    const profile = buildAnimalSoundProfile(species, {
      scared,
      pitchJitter: options?.pitchJitter,
    });
    const busCategory: AudioCategory = options?.busCategoryOverride ?? (scared ? 'sfx' : 'ambience');
    const out = this.createSpatialOutput3D(
      ctx,
      x,
      y,
      z,
      2.6,
      maxDist,
      1.15,
      spatial.stereoPan,
      effectiveGainScale,
      busCategory
    );

    const airLp = ctx.createBiquadFilter();
    airLp.type = 'lowpass';
    airLp.frequency.setValueAtTime(Math.max(1200, spatial.airLowpassHz), now);
    airLp.Q.value = 0.7;
    airLp.connect(out);

    const distScale = clamp(effectiveGainScale * 1.18, 0.24, 1.08);

    // 0. Etapa pré-coachar (sapos): garganta / saco vocal inflando com ar (som grave, oco e elástico)
    if (profile.airInflations && profile.airInflations.length > 0) {
      for (const inf of profile.airInflations) {
        const start = now + inf.offsetSec;
        const dur = Math.max(0.04, inf.durationSec);

        const sacOsc = ctx.createOscillator();
        sacOsc.type = 'triangle';
        sacOsc.frequency.setValueAtTime(Math.max(32, inf.startFreqHz), start);
        sacOsc.frequency.exponentialRampToValueAtTime(Math.max(36, inf.endFreqHz), start + dur);

        const sacSub = ctx.createOscillator();
        sacSub.type = 'sine';
        sacSub.frequency.setValueAtTime(Math.max(28, inf.startFreqHz * 0.72), start);
        sacSub.frequency.exponentialRampToValueAtTime(Math.max(32, inf.endFreqHz * 0.75), start + dur);

        const sacFilter = ctx.createBiquadFilter();
        sacFilter.type = 'bandpass';
        sacFilter.frequency.setValueAtTime(Math.max(80, inf.filterStartHz), start);
        sacFilter.frequency.exponentialRampToValueAtTime(Math.max(100, inf.filterEndHz), start + dur);
        sacFilter.Q.value = inf.q;

        const sacGain = ctx.createGain();
        const peakGain = inf.gain * distScale;
        sacGain.gain.setValueAtTime(0.0004, start);
        sacGain.gain.linearRampToValueAtTime(peakGain, start + dur * 0.56);
        sacGain.gain.exponentialRampToValueAtTime(Math.max(0.0008, peakGain * 0.35), start + dur * 0.94);
        sacGain.gain.exponentialRampToValueAtTime(0.0004, start + dur);

        // Sopro de ar oco acompanhando o enchimento do papo
        const puffSrc = ctx.createBufferSource();
        puffSrc.buffer = this.createPinkNoiseBuffer(ctx, Math.max(0.08, dur + 0.04));
        const puffGain = ctx.createGain();
        puffGain.gain.setValueAtTime(0.28, start);

        const subGain = ctx.createGain();
        subGain.gain.setValueAtTime(0.52, start);

        sacOsc.connect(sacFilter);
        sacSub.connect(subGain);
        subGain.connect(sacFilter);
        puffSrc.connect(puffGain);
        puffGain.connect(sacFilter);
        sacFilter.connect(sacGain);
        sacGain.connect(airLp);

        sacOsc.start(start);
        sacSub.start(start);
        puffSrc.start(start);
        sacOsc.stop(start + dur + 0.02);
        sacSub.stop(start + dur + 0.02);
        puffSrc.stop(start + dur + 0.02);
      }
    }

    // 1. Camada de asas / farfalhar / bufo nasal em ruído rosa filtrado
    for (const wf of profile.wingFlaps) {
      const start = now + wf.offsetSec;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, Math.max(0.08, wf.durationSec + 0.04));
      const bp = ctx.createBiquadFilter();
      bp.type = species === 'rabbit' ? 'lowpass' : 'bandpass';
      bp.frequency.setValueAtTime(wf.centerHz, start);
      if (species === 'deer' && scared) {
        bp.frequency.exponentialRampToValueAtTime(Math.max(320, wf.centerHz * 0.44), start + wf.durationSec);
      }
      bp.Q.value = species === 'bat' ? 1.25 : 1.75;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0004, start);
      g.gain.linearRampToValueAtTime(wf.gain * distScale, start + Math.min(0.02, wf.durationSec * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0004, start + wf.durationSec);
      src.connect(bp);
      bp.connect(g);
      g.connect(airLp);
      src.start(start);
      src.stop(start + wf.durationSec + 0.03);
    }

    // 2. Estalos percussivos curtos (carapaça de besouro, dentes de esquilo)
    for (const ck of profile.clicks) {
      const start = now + ck.offsetSec;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 0.06);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(ck.centerHz, start);
      bp.Q.value = ck.q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0004, start);
      g.gain.linearRampToValueAtTime(ck.gain * distScale, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0004, start + ck.durationSec);
      src.connect(bp);
      bp.connect(g);
      g.connect(airLp);
      src.start(start);
      src.stop(start + ck.durationSec + 0.02);
    }

    // 3. Sílabas vocais com formantes duplos, vibrato/pulsação glotal AM/FM e camada de ar natural
    for (const syl of profile.syllables) {
      const start = now + syl.offsetSec;
      const dur = syl.durationSec;
      const envGain = ctx.createGain();
      const attack = species === 'frog' ? Math.min(0.024, dur * 0.16) : Math.min(0.045, Math.max(0.004, dur * 0.16));
      envGain.gain.setValueAtTime(0.0004, start);
      envGain.gain.linearRampToValueAtTime(syl.gain * distScale, start + attack);
      if (species === 'frog') {
        envGain.gain.setValueAtTime(syl.gain * distScale * 0.88, start + dur * 0.58);
      }
      envGain.gain.exponentialRampToValueAtTime(0.0004, start + dur);
      envGain.connect(airLp);

      // Núcleo harmônico da espécie
      const osc = ctx.createOscillator();
      osc.type =
        species === 'owl' || species === 'rabbit'
          ? 'sine'
          : species === 'bat' || species === 'squirrel' || species === 'beetle'
          ? 'triangle'
          : 'sawtooth';
      osc.frequency.setValueAtTime(Math.max(30, syl.startFreqHz), start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, syl.peakFreqHz), start + (species === 'frog' ? dur * 0.26 : dur * 0.38));
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, syl.endFreqHz), start + dur);

      // Sub-harmônico / calor corporal para evitar timbre fino de sintetizador
      const subOsc = ctx.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(
        Math.max(28, syl.startFreqHz * (species === 'owl' ? 2 : 0.5)),
        start
      );
      subOsc.frequency.exponentialRampToValueAtTime(
        Math.max(28, syl.endFreqHz * (species === 'owl' ? 2 : 0.5)),
        start + dur
      );
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(species === 'owl' ? 0.14 : species === 'frog' ? 0.36 : 0.28, start);

      // Formantes duplos (garganta + cavidade nasal/bucal)
      const f1 = ctx.createBiquadFilter();
      f1.type = species === 'owl' || species === 'rabbit' ? 'lowpass' : 'bandpass';
      f1.frequency.setValueAtTime(Math.max(80, syl.formantLowHz), start);
      if (species === 'frog') {
        f1.frequency.exponentialRampToValueAtTime(Math.min(650, syl.formantLowHz * 1.24), start + dur * 0.34);
        f1.frequency.exponentialRampToValueAtTime(Math.max(280, syl.formantLowHz * 0.86), start + dur);
      }
      f1.Q.value = species === 'frog' ? (syl.bandpassQ ?? 3.6) : species === 'owl' ? 1.1 : 2.1;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(Math.max(120, syl.bandpassCenterHz ?? syl.formantHighHz), start);
      if (species === 'frog') {
        const bpBase = syl.bandpassCenterHz ?? syl.formantHighHz;
        f2.frequency.exponentialRampToValueAtTime(Math.min(650, bpBase * 1.18), start + dur * 0.32);
        f2.frequency.exponentialRampToValueAtTime(Math.max(290, bpBase * 0.82), start + dur);
      }
      f2.Q.value = species === 'frog' ? (syl.bandpassQ ?? 3.4) : 2.0;

      const f2Gain = ctx.createGain();
      f2Gain.gain.setValueAtTime(species === 'owl' ? 0.25 : species === 'frog' ? 0.82 : 0.65, start);

      const modTarget =
        syl.pulseRateHz > 0 && species !== 'owl' && species !== 'deer'
          ? ctx.createGain()
          : envGain;
      if (modTarget !== envGain) {
        modTarget.gain.setValueAtTime(species === 'frog' ? 0.62 : 0.68, start);
        if (species === 'frog') {
          // Ressonador peaking de cavidade bucal (~450 Hz) para corpo orgânico de coachar
          const throatPeak = ctx.createBiquadFilter();
          throatPeak.type = 'peaking';
          throatPeak.frequency.setValueAtTime(syl.bandpassCenterHz ?? 450, start);
          throatPeak.Q.value = 2.2;
          throatPeak.gain.setValueAtTime(4.5, start);
          modTarget.connect(throatPeak);
          throatPeak.connect(envGain);
        } else {
          modTarget.connect(envGain);
        }
      }

      osc.connect(f1);
      subOsc.connect(subGain);
      subGain.connect(f1);
      f1.connect(modTarget);

      if (species !== 'rabbit') {
        osc.connect(f2);
        f2.connect(f2Gain);
        f2Gain.connect(modTarget);
      }

      // Modulação glotal AM/FM orgânica (textura granulada de garganta vibrando nos sapos)
      if (syl.pulseRateHz > 0) {
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(syl.pulseRateHz, start);
        if (species === 'owl' || species === 'deer') {
          const lfoGain = ctx.createGain();
          lfoGain.gain.setValueAtTime(Math.max(2.5, syl.peakFreqHz * 0.015), start);
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
        } else if (species === 'frog') {
          // AM rápida + FM simultânea em 25–45 Hz para granulação orgânica da membrana
          const amGain = ctx.createGain();
          amGain.gain.setValueAtTime(0.42, start);
          lfo.connect(amGain);
          amGain.connect(modTarget.gain);

          const fmGain = ctx.createGain();
          fmGain.gain.setValueAtTime(syl.fmDepthHz ?? 16, start);
          lfo.connect(fmGain);
          fmGain.connect(osc.frequency);
        } else {
          const lfoGain = ctx.createGain();
          lfoGain.gain.setValueAtTime(0.32, start);
          lfo.connect(lfoGain);
          lfoGain.connect(modTarget.gain);
        }
        lfo.start(start);
        lfo.stop(start + dur + 0.025);
      }

      // Camada de ar / respiração filtrada pelos mesmos formantes
      if (syl.breathMix > 0.02) {
        const bSrc = ctx.createBufferSource();
        bSrc.buffer = this.createPinkNoiseBuffer(ctx, Math.max(0.08, dur + 0.04));
        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(syl.breathMix, start);
        bSrc.connect(bGain);
        bGain.connect(f1);
        if (species !== 'rabbit') {
          bGain.connect(f2);
        }
        bSrc.start(start);
        bSrc.stop(start + dur + 0.025);
      }

      osc.start(start);
      subOsc.start(start);
      osc.stop(start + dur + 0.025);
      subOsc.stop(start + dur + 0.025);
    }

    options?.onPlayedProfile?.(profile);
    this.scheduleDisconnect(airLp, profile.cleanupMs);
    this.scheduleDisconnect(out, profile.cleanupMs + 80);
    return true;
  }

  public playCabinWoodCreak() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.26 + Math.random() * 0.18;
    const out = this.createStereoPannerOrPass(ctx, (Math.random() - 0.5) * 1.2, 'ambience');

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const startFreq = 115 + Math.random() * 45;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.78, now + dur);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280, now);
    bp.Q.value = 3.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.044, now + dur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.2) * 1000));
  }

  private createStereoPannerOrPass(
    ctx: AudioContext,
    pan: number,
    category: AudioCategory = 'sfx'
  ): AudioNode {
    const bus = this.getBus(ctx, category);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(pan, -1, 1), ctx.currentTime);
      panner.connect(bus);
      return panner;
    }
    const g = ctx.createGain();
    g.gain.value = 1;
    g.connect(bus);
    return g;
  }

  private playBranchCreak() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.42 + Math.random() * 0.38;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const startFreq = 88 + Math.random() * 55;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.74, now + dur * 0.65);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.85, now + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340 + Math.random() * 220, now);
    filter.Q.value = 5.5;

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.054 + Math.random() * 0.032, now + dur * 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    const panned = this.connectWithRandomPan(ctx, gain, 1.7, 'ambience');
    osc.connect(filter);
    filter.connect(gain);

    osc.start(now);
    osc.stop(now + dur + 0.02);
    if (panned) {
      this.scheduleDisconnect(panned, Math.round((dur + 0.15) * 1000));
    }
  }

  public playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.15,
    category: AudioCategory = 'sfx'
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const pitchJitter = 1 + (Math.random() - 0.5) * 0.08;
    osc.frequency.setValueAtTime(freq * pitchJitter, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.getBus(ctx, category));
    osc.start(now);
    osc.stop(now + duration);
  }

  public playFootstep(surface: FootstepSurface = 'grass', intensity = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.canPlaySfxCooldown('footstep', 85)) return;
    const now = ctx.currentTime;
    const scale = clamp(intensity, 0.55, 1.5);
    const parity = this.stepParity;
    this.stepParity = (this.stepParity + 1) & 1;
    const pitchVar = (parity === 0 ? 1.04 : 0.96) * (0.95 + Math.random() * 0.1);
    const out = this.createStereoPannerOrPass(ctx, parity === 0 ? -0.1 : 0.1);

    if (surface === 'wood') {
      // Hollow cabin/bridge wooden plank knock + warm board resonance
      const bodyOsc = ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(142 * pitchVar, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(66 * pitchVar, now + 0.075);

      const plankBp = ctx.createBiquadFilter();
      plankBp.type = 'bandpass';
      plankBp.frequency.setValueAtTime(320 * pitchVar, now);
      plankBp.Q.value = 2.1;

      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.145 * scale, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      bodyOsc.connect(plankBp);
      plankBp.connect(bodyGain);
      bodyGain.connect(out);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.095);

      // Dry wooden heel tap transient
      const tapSrc = ctx.createBufferSource();
      tapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.08);
      const tapBp = ctx.createBiquadFilter();
      tapBp.type = 'bandpass';
      tapBp.frequency.setValueAtTime(880 * pitchVar, now);
      tapBp.Q.value = 2.6;
      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(0.095 * scale, now);
      tapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);

      tapSrc.connect(tapBp);
      tapBp.connect(tapGain);
      tapGain.connect(out);
      tapSrc.start(now);
      tapSrc.stop(now + 0.045);

      this.scheduleDisconnect(out, 180);
      return;
    }

    if (surface === 'stone') {
      // Crisp cobblestone tap + tight low click
      const clickOsc = ctx.createOscillator();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(165 * pitchVar, now);
      clickOsc.frequency.exponentialRampToValueAtTime(78, now + 0.045);

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.098 * scale, now);
      clickGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);

      clickOsc.connect(clickGain);
      clickGain.connect(out);
      clickOsc.start(now);
      clickOsc.stop(now + 0.055);

      const gritSrc = ctx.createBufferSource();
      gritSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.06);
      const gritBp = ctx.createBiquadFilter();
      gritBp.type = 'bandpass';
      gritBp.frequency.setValueAtTime(1450 * pitchVar, now);
      gritBp.Q.value = 2.4;
      const gritGain = ctx.createGain();
      gritGain.gain.setValueAtTime(0.078 * scale, now);
      gritGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

      gritSrc.connect(gritBp);
      gritBp.connect(gritGain);
      gritGain.connect(out);
      gritSrc.start(now);
      gritSrc.stop(now + 0.04);

      this.scheduleDisconnect(out, 160);
      return;
    }

    if (surface === 'water') {
      // Splash / slosh de passo ou nado raso nos lagos
      const splashSrc = ctx.createBufferSource();
      splashSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.16);
      const splashBp = ctx.createBiquadFilter();
      splashBp.type = 'bandpass';
      splashBp.frequency.setValueAtTime(1150 * pitchVar, now);
      splashBp.frequency.exponentialRampToValueAtTime(520 * pitchVar, now + 0.12);
      splashBp.Q.value = 1.4;

      const splashGain = ctx.createGain();
      splashGain.gain.setValueAtTime(0.001, now);
      splashGain.gain.linearRampToValueAtTime(0.145 * scale, now + 0.014);
      splashGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);

      splashSrc.connect(splashBp);
      splashBp.connect(splashGain);
      splashGain.connect(out);
      splashSrc.start(now);
      splashSrc.stop(now + 0.145);

      const bubbleOsc = ctx.createOscillator();
      bubbleOsc.type = 'sine';
      bubbleOsc.frequency.setValueAtTime(210 * pitchVar, now + 0.02);
      bubbleOsc.frequency.exponentialRampToValueAtTime(340 * pitchVar, now + 0.09);
      const bubbleGain = ctx.createGain();
      bubbleGain.gain.setValueAtTime(0.048 * scale, now + 0.02);
      bubbleGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

      bubbleOsc.connect(bubbleGain);
      bubbleGain.connect(out);
      bubbleOsc.start(now + 0.02);
      bubbleOsc.stop(now + 0.105);

      this.scheduleDisconnect(out, 210);
      return;
    }

    // Forest grass / moss: soft brushing foliage rustle + muted soil thud
    const brushSrc = ctx.createBufferSource();
    brushSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.12);
    const brushBp = ctx.createBiquadFilter();
    brushBp.type = 'bandpass';
    brushBp.frequency.setValueAtTime(1680 * pitchVar, now);
    brushBp.frequency.exponentialRampToValueAtTime(820 * pitchVar, now + 0.08);
    brushBp.Q.value = 1.05;

    const brushGain = ctx.createGain();
    brushGain.gain.setValueAtTime(0.0008, now);
    brushGain.gain.linearRampToValueAtTime(0.1 * scale, now + 0.012);
    brushGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

    brushSrc.connect(brushBp);
    brushBp.connect(brushGain);
    brushGain.connect(out);
    brushSrc.start(now);
    brushSrc.stop(now + 0.095);

    const earthOsc = ctx.createOscillator();
    earthOsc.type = 'sine';
    earthOsc.frequency.setValueAtTime(84 * pitchVar, now);
    earthOsc.frequency.exponentialRampToValueAtTime(44, now + 0.055);
    const earthGain = ctx.createGain();
    earthGain.gain.setValueAtTime(0.072 * scale, now);
    earthGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

    earthOsc.connect(earthGain);
    earthGain.connect(out);
    earthOsc.start(now);
    earthOsc.stop(now + 0.068);

    this.scheduleDisconnect(out, 180);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playInteract() {
    this.playTone(440, 0.11, 'triangle', INTERACT_SFX_VOLUMES.primary, 'sfx');
    this.scheduleTimeout(
      () => this.playTone(587, 0.14, 'triangle', INTERACT_SFX_VOLUMES.secondary, 'sfx'),
      65
    );
  }

  public playDelivery() {
    this.playTone(523.25, 0.14, 'triangle', 0.12, 'voices');
    this.scheduleTimeout(() => this.playTone(659.25, 0.16, 'triangle', 0.12, 'voices'), 90);
    this.scheduleTimeout(() => this.playTone(783.99, 0.24, 'sine', 0.14, 'voices'), 180);
  }

  public playHurt() {
    this.playTone(130, 0.2, 'sawtooth', 0.095, 'sfx');
  }

  public playLanternSwitch(isBright: boolean) {
    this.playTone(isBright ? 520 : 280, 0.08, 'triangle', 0.055, 'sfx');
  }

  private playChipSequence(
    notes: RetroChipNote[],
    stereoPan = 0,
    category: AudioCategory = 'voices'
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || notes.length === 0) return;

    const now = ctx.currentTime;
    const out = this.createStereoPannerOrPass(ctx, stereoPan, category);
    let maxEnd = 0;

    for (const note of notes) {
      const start = now + Math.max(0, note.offset);
      const dur = Math.max(0.025, note.duration);
      const end = start + dur;
      if (note.offset + dur > maxEnd) {
        maxEnd = note.offset + dur;
      }

      const osc = ctx.createOscillator();
      osc.type = note.wave;
      osc.frequency.setValueAtTime(Math.max(40, note.freq), start);
      if (note.endFreq && note.endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, note.endFreq), end);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(note.volume, start + Math.min(0.008, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0008, end);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(end + 0.015);
    }

    this.scheduleDisconnect(out, Math.round((maxEnd + 0.12) * 1000));
  }

  public playItemCollect(variant: ItemCollectSoundVariant = 'herb') {
    this.playChipSequence(getRetroItemCollectSequence(variant));
  }

  public playBotanicalHarvest(kind: BotanicalHarvestKind) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const now = ctx.currentTime;
    const profile = buildBotanicalHarvestSoundProfile(kind);
    const out = this.createStereoPannerOrPass(ctx, (Math.random() - 0.5) * 0.28, 'sfx');

    // 1. Atrito / farfalhar de folhas e arbustos
    for (const lb of profile.leafBrushes) {
      const start = now + lb.offsetSec;
      const dur = Math.max(0.04, lb.durationSec);
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, Math.max(0.08, dur + 0.04));

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.max(120, lb.startFreqHz), start);
      bp.frequency.exponentialRampToValueAtTime(Math.max(100, lb.endFreqHz), start + dur);
      bp.Q.value = lb.q;

      const envGain = ctx.createGain();
      envGain.gain.setValueAtTime(0.0005, start);
      envGain.gain.linearRampToValueAtTime(lb.gain, start + Math.min(0.018, dur * 0.22));
      envGain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

      if (lb.flutterHz && lb.flutterHz > 0) {
        const modGain = ctx.createGain();
        modGain.gain.setValueAtTime(0.72, start);
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(lb.flutterHz, start);
        const lfoDepth = ctx.createGain();
        lfoDepth.gain.setValueAtTime(0.28, start);
        lfo.connect(lfoDepth);
        lfoDepth.connect(modGain.gain);
        bp.connect(modGain);
        modGain.connect(envGain);
        lfo.start(start);
        lfo.stop(start + dur + 0.02);
      } else {
        bp.connect(envGain);
      }

      src.connect(bp);
      envGain.connect(out);
      src.start(start);
      src.stop(start + dur + 0.025);
    }

    // 2. Grãos de terra solta / solo revirado (exclusivo de plantas/raízes)
    for (const sg of profile.soilGrains) {
      const start = now + sg.offsetSec;
      const dur = Math.max(0.02, sg.durationSec);
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, Math.max(0.06, dur + 0.03));

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.max(120, sg.centerHz), start);
      bp.frequency.exponentialRampToValueAtTime(Math.max(90, sg.centerHz * 0.68), start + dur);
      bp.Q.value = sg.q;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(sg.gain, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(out);
      src.start(start);
      src.stop(start + dur + 0.02);
    }

    // 3. Puxão abafado da raiz no solo (exclusivo de plantas/cogumelos/raízes)
    if (profile.rootThud) {
      const rt = profile.rootThud;
      const start = now + rt.offsetSec;
      const dur = Math.max(0.04, rt.durationSec);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(Math.max(36, rt.startHz), start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(32, rt.endHz), start + dur);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.max(120, rt.lowpassHz), start);
      lp.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0006, start);
      gain.gain.linearRampToValueAtTime(rt.gain, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }

    // 4. Estalos leves de galhos pequenos (arbustos de frutinhas)
    for (const ts of profile.twigSnaps) {
      const start = now + ts.offsetSec;
      const dur = Math.max(0.012, ts.durationSec);
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 0.06);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(ts.centerHz, start);
      bp.Q.value = ts.q;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(ts.gain, start + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(out);
      src.start(start);
      src.stop(start + dur + 0.015);
    }

    // 5. Desprendimento suave da frutinha do raminho
    if (profile.berryPluckPop) {
      const bp = profile.berryPluckPop;
      const start = now + bp.offsetSec;
      const dur = Math.max(0.02, bp.durationSec);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(bp.startHz, start);
      osc.frequency.exponentialRampToValueAtTime(bp.endHz, start + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(bp.gain, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.015);
    }

    this.scheduleDisconnect(out, profile.cleanupMs);
  }

  public playPlantHarvest() {
    this.playBotanicalHarvest('plant');
  }

  public playBerryHarvest() {
    this.playBotanicalHarvest('berry');
  }

  // Coleta de frutinha silvestre em arbusto (substitui o som genérico por farfalhar denso de arbusto e galhos)
  public playBerryCollect(_variant?: 'swift' | 'vitality' | 'leap') {
    this.playBerryHarvest();
  }

  // Efeito sonoro ao sacudir árvore frutífera (farfalhar + queda de frutas)
  public playTreeShakeFruit() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const rustle = ctx.createBufferSource();
    rustle.buffer = this.createPinkNoiseBuffer(ctx, 0.3);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.24);
    bp.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.17, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
    rustle.connect(bp);
    bp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    rustle.start(now);
    rustle.stop(now + 0.28);
    this.scheduleDisconnect(gain, 340);

    this.playChipSequence([
      { offset: 0.06, duration: 0.05, freq: 349.23, endFreq: 220, wave: 'triangle', volume: 0.125 },
      { offset: 0.15, duration: 0.06, freq: 440, endFreq: 261.63, wave: 'triangle', volume: 0.115 },
    ], 0, 'sfx');
  }

  public playPotionConsume(variant: PotionConsumeSoundVariant = 'heal') {
    this.playChipSequence(getRetroPotionConsumeSequence(variant));
  }

  public playDragonflyTakeoff() {
    this.playChipSequence(getRetroDragonflyBurstSequence('takeoff'));
  }

  public playDragonflyLand() {
    this.playChipSequence(getRetroDragonflyBurstSequence('land'));
  }

  public playHealPotionDrink() {
    this.playPotionConsume('heal');
  }

  public playHotTeaDrink() {
    this.playPotionConsume('tea');
  }

  public playSneeze() {
    this.playChipSequence(getRetroSneezeSequence());
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const now = ctx.currentTime;
    const burstStart = now + 0.1;
    const burstDur = 0.16;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.25);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, burstStart);
    bp.frequency.exponentialRampToValueAtTime(920, burstStart + burstDur);
    bp.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, burstStart);
    gain.gain.linearRampToValueAtTime(0.2, burstStart + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, burstStart + burstDur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getBus(ctx, 'voices'));
    src.start(burstStart);
    src.stop(burstStart + burstDur + 0.02);
    this.scheduleDisconnect(gain, 350);
  }

  public playRaincoatToggle(puttingOn: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const now = ctx.currentTime;
    const duration = 0.19;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.25);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(puttingOn ? 780 : 1480, now);
    bp.frequency.exponentialRampToValueAtTime(puttingOn ? 1580 : 620, now + duration);
    bp.Q.value = 1.15;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = puttingOn ? 2400 : 2100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(puttingOn ? 0.145 : 0.135, now + 0.032);
    gain.gain.linearRampToValueAtTime(0.082, now + 0.095);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + duration + 0.02);
    this.scheduleDisconnect(gain, 300);

    // Subtle soft fabric settle fold right after the rustle
    const foldOsc = ctx.createOscillator();
    const foldGain = ctx.createGain();
    const foldStart = now + 0.055;
    foldOsc.type = 'triangle';
    foldOsc.frequency.setValueAtTime(puttingOn ? 260 : 310, foldStart);
    foldOsc.frequency.exponentialRampToValueAtTime(puttingOn ? 350 : 210, foldStart + 0.075);
    foldGain.gain.setValueAtTime(0.0008, foldStart);
    foldGain.gain.linearRampToValueAtTime(0.045, foldStart + 0.015);
    foldGain.gain.exponentialRampToValueAtTime(0.0008, foldStart + 0.08);
    foldOsc.connect(foldGain);
    foldGain.connect(this.getBus(ctx, 'sfx'));
    foldOsc.start(foldStart);
    foldOsc.stop(foldStart + 0.09);
  }

  public playFairyScreech() {
    this.playTone(840, 0.16, 'sine', 0.14, 'voices');
    this.scheduleTimeout(() => this.playTone(1080, 0.14, 'triangle', 0.105, 'voices'), 60);
  }

  public playDirectionalAlert(pan: number) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.32);
    gain.gain.setValueAtTime(0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    const bus = this.getBus(ctx, 'voices');
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      osc.connect(gain);
      gain.connect(bus);
    }

    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playPullGrab() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.38);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    osc.start(now);
    osc.stop(now + 0.43);
  }

  public playUncannyRustle() {
    this.playTone(170, 0.08, 'triangle', 0.085);
    this.scheduleTimeout(() => this.playTone(135, 0.09, 'sine', 0.075), 55);
  }

  public playSporeLeap() {
    this.playTone(280, 0.14, 'sawtooth', 0.15);
    this.scheduleTimeout(() => this.playTone(190, 0.12, 'triangle', 0.125), 60);
  }

  public playCauldronBubble(ready: boolean, spoiled: boolean) {
    if (!this.canPlaySfxCooldown('cauldronBubble', 70)) return;
    if (spoiled) {
      this.playTone(170, 0.16, 'sawtooth', 0.068);
      this.scheduleTimeout(() => this.playTone(125, 0.22, 'sawtooth', 0.06), 80);
      return;
    }
    this.playTone(320, 0.09, 'sine', 0.056);
    this.scheduleTimeout(() => this.playTone(430, 0.09, 'sine', 0.052), 70);
    this.scheduleTimeout(
      () => this.playTone(ready ? 640 : 510, ready ? 0.16 : 0.08, 'triangle', 0.06),
      145
    );
    if (ready) {
      this.scheduleTimeout(() => this.playTone(860, 0.2, 'sine', 0.056), 240);
    }
  }

  public playCauldronEmpty() {
    this.playTone(240, 0.1, 'triangle', 0.052);
    this.scheduleTimeout(() => this.playTone(175, 0.14, 'sine', 0.05), 65);
    this.scheduleTimeout(() => this.playTone(125, 0.18, 'sine', 0.044), 140);
  }

  public playBottlingPotion() {
    this.playTone(540, 0.08, 'sine', 0.056);
    this.scheduleTimeout(() => this.playTone(680, 0.11, 'triangle', 0.06), 75);
    this.scheduleTimeout(() => this.playTone(910, 0.16, 'sine', 0.065), 160);
  }

  public playBoxPack() {
    this.playTone(260, 0.07, 'square', 0.044);
    this.scheduleTimeout(() => this.playTone(390, 0.09, 'triangle', 0.048), 65);
  }

  public playBoxSeal() {
    this.playTone(310, 0.08, 'triangle', 0.056);
    this.scheduleTimeout(() => this.playTone(440, 0.09, 'triangle', 0.056), 75);
    this.scheduleTimeout(() => this.playTone(620, 0.14, 'sine', 0.065), 160);
  }

  public playOilBarrelRefill() {
    const notes = [210, 260, 320, 410];
    notes.forEach((f, idx) => {
      this.scheduleTimeout(() => this.playTone(f, 0.12, 'sine', 0.062), idx * 85);
    });
  }

  public playWateringPour() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.88;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 1.0);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1450, now);
    bandpass.frequency.exponentialRampToValueAtTime(840, now + duration);
    bandpass.Q.value = 1.65;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.14);
    gain.gain.setValueAtTime(0.095, now + 0.56);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));

    src.start(now);
    src.stop(now + duration + 0.02);

    const dropNotes = [610, 760, 640, 840, 560];
    dropNotes.forEach((freq, i) => {
      this.scheduleTimeout(() => this.playTone(freq, 0.065, 'sine', 0.036, 'sfx'), 110 + i * 130);
    });
  }

  public playBackpackOpen() {
    this.playTone(210, 0.09, 'triangle', 0.05, 'sfx');
    this.scheduleTimeout(() => this.playTone(340, 0.08, 'sine', 0.044, 'sfx'), 65);
    this.scheduleTimeout(() => this.playTone(480, 0.06, 'triangle', 0.04, 'sfx'), 140);
  }

  public playBackpackClose() {
    this.playTone(410, 0.06, 'triangle', 0.044, 'sfx');
    this.scheduleTimeout(() => this.playTone(250, 0.09, 'triangle', 0.048, 'sfx'), 75);
  }

  public playBackpackHover() {
    if (!this.canPlaySfxCooldown('backpackHover', 55)) return;
    this.playTone(580, 0.035, 'sine', 0.045, 'sfx');
  }

  public playBadgeUnlock() {
    const fanfare: Array<{ freq: number; dur: number; delay: number }> = [
      { freq: 523.25, dur: 0.09, delay: 0 },
      { freq: 659.25, dur: 0.09, delay: 80 },
      { freq: 783.99, dur: 0.1, delay: 160 },
      { freq: 1046.5, dur: 0.24, delay: 250 },
    ];
    fanfare.forEach((n) => {
      this.scheduleTimeout(() => this.playTone(n.freq, n.dur, 'square', 0.115, 'voices'), n.delay);
    });
  }

  public playWakeUpChime() {
    const notes: Array<{ freq: number; dur: number; delay: number }> = [
      { freq: 392.0, dur: 0.14, delay: 0 },
      { freq: 493.88, dur: 0.16, delay: 110 },
      { freq: 587.33, dur: 0.24, delay: 230 },
    ];
    notes.forEach((n) => {
      this.scheduleTimeout(() => this.playTone(n.freq, n.dur, 'triangle', 0.085, 'voices'), n.delay);
    });
  }

  private playHearthCrackle(hearthProfile?: CabinHearthAudioProfile) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const scale = hearthProfile?.crackleGainScale ?? 1.0;
    const dur = 0.032 + Math.random() * 0.038;
    const jitterX = (Math.random() - 0.5) * 0.16;
    const jitterZ = (Math.random() - 0.5) * 0.16;
    const out = this.createSpatialOutput3D(
      ctx,
      CABIN_HEARTH_POS.x + jitterX,
      CABIN_HEARTH_POS.y,
      CABIN_HEARTH_POS.z + jitterZ,
      1.15,
      8.5,
      1.45,
      hearthProfile?.stereoPan ?? -0.35,
      hearthProfile?.spatialAttenuation ?? 0.65,
      'ambience'
    );

    // Warm woody ember crackle
    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.12);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920 + Math.random() * 980, now);
    bp.Q.value = 2.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime((0.026 + Math.random() * 0.024) * scale, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Occasional soft low ember puff for cozy warmth
    if (Math.random() < 0.42) {
      const puffSrc = ctx.createBufferSource();
      puffSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.16);
      const puffLp = ctx.createBiquadFilter();
      puffLp.type = 'lowpass';
      puffLp.frequency.setValueAtTime(320 + Math.random() * 140, now);
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0005, now);
      puffGain.gain.linearRampToValueAtTime(0.032 * scale, now + 0.022);
      puffGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
      puffSrc.connect(puffLp);
      puffLp.connect(puffGain);
      puffGain.connect(out);
      puffSrc.start(now);
      puffSrc.stop(now + 0.16);
    }

    this.scheduleDisconnect(out, 220);
  }

  public updateCampfireAudio(
    dt: number,
    nearestPos: { x: number; y: number; z: number } | null,
    dist: number,
    inCabin: boolean
  ) {
    const ctx = this.ctx;
    if (!ctx || this.muted || inCabin || !nearestPos || !Number.isFinite(dist) || dist > 18) {
      return;
    }
    this.forestCampfireCrackleTimer -= dt;
    if (this.forestCampfireCrackleTimer > 0) return;
    this.forestCampfireCrackleTimer = 0.24 + Math.random() * 0.56;

    const now = ctx.currentTime;
    const atten = Math.max(0.08, Math.min(1, 1 - dist / 18));
    const dx = nearestPos.x - this.lastListenerPos.x;
    const dz = nearestPos.z - this.lastListenerPos.z;
    const rightX = -this.lastListenerFwd.z;
    const rightZ = this.lastListenerFwd.x;
    const horiz = Math.hypot(dx, dz) || 1;
    const pan = Math.max(-0.92, Math.min(0.92, (dx * rightX + dz * rightZ) / horiz));

    const out = this.createSpatialOutput3D(
      ctx,
      nearestPos.x + (Math.random() - 0.5) * 0.22,
      nearestPos.y + 0.35,
      nearestPos.z + (Math.random() - 0.5) * 0.22,
      1.35,
      18.0,
      1.35,
      pan,
      atten,
      'ambience'
    );

    const dur = 0.036 + Math.random() * 0.044;
    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.14);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(880 + Math.random() * 1050, now);
    bp.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime((0.034 + Math.random() * 0.028) * atten, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.02);

    if (Math.random() < 0.48) {
      const puffSrc = ctx.createBufferSource();
      puffSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.18);
      const puffLp = ctx.createBiquadFilter();
      puffLp.type = 'lowpass';
      puffLp.frequency.setValueAtTime(290 + Math.random() * 140, now);
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0005, now);
      puffGain.gain.linearRampToValueAtTime(0.036 * atten, now + 0.024);
      puffGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      puffSrc.connect(puffLp);
      puffLp.connect(puffGain);
      puffGain.connect(out);
      puffSrc.start(now);
      puffSrc.stop(now + 0.18);
    }

    this.scheduleDisconnect(out, 240);
  }

  public playCampfireWarmthBoost() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.34);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(260, now + 0.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + 0.34);
    this.scheduleDisconnect(g, 380);

    this.playTone(329.63, 0.13, 'sine', 0.078, 'sfx');
    this.scheduleTimeout(() => this.playTone(440.0, 0.14, 'sine', 0.082, 'sfx'), 85);
    this.scheduleTimeout(() => this.playTone(554.37, 0.2, 'triangle', 0.074, 'sfx'), 175);
  }

  public playLampCordPull(turnedOn: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Subtle linen cord slide/rustle
    const cordSrc = ctx.createBufferSource();
    cordSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.14);
    const cordBp = ctx.createBiquadFilter();
    cordBp.type = 'bandpass';
    cordBp.frequency.setValueAtTime(1350, now);
    cordBp.frequency.exponentialRampToValueAtTime(860, now + 0.075);
    cordBp.Q.value = 1.8;

    const cordGain = ctx.createGain();
    cordGain.gain.setValueAtTime(0.0006, now);
    cordGain.gain.linearRampToValueAtTime(0.07, now + 0.014);
    cordGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.085);

    cordSrc.connect(cordBp);
    cordBp.connect(cordGain);
    cordGain.connect(this.getBus(ctx, 'sfx'));
    cordSrc.start(now);
    cordSrc.stop(now + 0.095);
    this.scheduleDisconnect(cordGain, 150);

    // 2. Crisp wood & brass chain click
    const clickTime = now + 0.048;
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(turnedOn ? 690 : 540, clickTime);
    clickOsc.frequency.exponentialRampToValueAtTime(turnedOn ? 270 : 195, clickTime + 0.042);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.0008, clickTime);
    clickGain.gain.linearRampToValueAtTime(0.14, clickTime + 0.003);
    clickGain.gain.exponentialRampToValueAtTime(0.0006, clickTime + 0.052);

    clickOsc.connect(clickGain);
    clickGain.connect(this.getBus(ctx, 'sfx'));
    clickOsc.start(clickTime);
    clickOsc.stop(clickTime + 0.06);

    // 3. Soft warm brass/wood overtone confirming state
    const chimeTime = now + 0.065;
    const chimeOsc = ctx.createOscillator();
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(turnedOn ? 587.33 : 392.0, chimeTime);
    chimeOsc.frequency.exponentialRampToValueAtTime(turnedOn ? 783.99 : 311.13, chimeTime + 0.09);

    const chimeGain = ctx.createGain();
    chimeGain.gain.setValueAtTime(0.0006, chimeTime);
    chimeGain.gain.linearRampToValueAtTime(0.058, chimeTime + 0.012);
    chimeGain.gain.exponentialRampToValueAtTime(0.0006, chimeTime + 0.11);

    chimeOsc.connect(chimeGain);
    chimeGain.connect(this.getBus(ctx, 'sfx'));
    chimeOsc.start(chimeTime);
    chimeOsc.stop(chimeTime + 0.12);
  }

  public playCurtainSlide(opened: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.22;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.28);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opened ? 740 : 1220, now);
    bp.frequency.exponentialRampToValueAtTime(opened ? 1320 : 620, now + dur);
    bp.Q.value = 1.25;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0006, now);
    gain.gain.linearRampToValueAtTime(0.105, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + dur + 0.02);
    this.scheduleDisconnect(gain, 280);

    // Subtle wooden curtain-ring clacks
    [0.02, 0.085].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(420 + i * 70, t);
      osc.frequency.exponentialRampToValueAtTime(230, t + 0.032);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0006, t);
      g.gain.linearRampToValueAtTime(0.048, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.036);
      osc.connect(g);
      g.connect(this.getBus(ctx, 'sfx'));
      osc.start(t);
      osc.stop(t + 0.042);
    });
  }

  public playCabinDoorToggle(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Brass latch click
    const latchOsc = ctx.createOscillator();
    latchOsc.type = 'triangle';
    const latchT = opening ? now : now + 0.16;
    latchOsc.frequency.setValueAtTime(opening ? 520 : 410, latchT);
    latchOsc.frequency.exponentialRampToValueAtTime(opening ? 310 : 590, latchT + 0.042);
    const latchGain = ctx.createGain();
    latchGain.gain.setValueAtTime(0.0006, latchT);
    latchGain.gain.linearRampToValueAtTime(0.11, latchT + 0.004);
    latchGain.gain.exponentialRampToValueAtTime(0.0006, latchT + 0.048);
    latchOsc.connect(latchGain);
    latchGain.connect(this.getBus(ctx, 'sfx'));
    latchOsc.start(latchT);
    latchOsc.stop(latchT + 0.055);

    // 2. Soft rustic oak timber creak & air sweep
    const woodDur = opening ? 0.24 : 0.19;
    const woodSrc = ctx.createBufferSource();
    woodSrc.buffer = this.createPinkNoiseBuffer(ctx, woodDur + 0.06);
    const woodBp = ctx.createBiquadFilter();
    woodBp.type = 'bandpass';
    woodBp.frequency.setValueAtTime(opening ? 210 : 280, now);
    woodBp.frequency.exponentialRampToValueAtTime(opening ? 340 : 140, now + woodDur);
    woodBp.Q.value = 1.9;

    const woodGain = ctx.createGain();
    woodGain.gain.setValueAtTime(0.0006, now);
    woodGain.gain.linearRampToValueAtTime(0.098, now + 0.04);
    woodGain.gain.exponentialRampToValueAtTime(0.0006, now + woodDur);

    woodSrc.connect(woodBp);
    woodBp.connect(woodGain);
    woodGain.connect(this.getBus(ctx, 'sfx'));
    woodSrc.start(now);
    woodSrc.stop(now + woodDur + 0.02);
    this.scheduleDisconnect(woodGain, 320);

    // 3. Snug wood thud when shutting
    if (!opening) {
      const thudT = now + 0.145;
      const thudOsc = ctx.createOscillator();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(102, thudT);
      thudOsc.frequency.exponentialRampToValueAtTime(48, thudT + 0.085);
      const thudGain = ctx.createGain();
      thudGain.gain.setValueAtTime(0.0008, thudT);
      thudGain.gain.linearRampToValueAtTime(0.135, thudT + 0.008);
      thudGain.gain.exponentialRampToValueAtTime(0.0006, thudT + 0.095);
      thudOsc.connect(thudGain);
      thudGain.connect(this.getBus(ctx, 'sfx'));
      thudOsc.start(thudT);
      thudOsc.stop(thudT + 0.105);
    }
  }

  public playPlushSqueeze(
    squeezeCount = 0,
    worldX?: number,
    worldY?: number,
    worldZ?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.canPlaySfxCooldown('plushSqueeze', 80)) return;
    const now = ctx.currentTime;
    const p = computePlushSqueezeAudioParams(squeezeCount, Math.random());

    const dest: AudioNode =
      worldX !== undefined && worldY !== undefined && worldZ !== undefined
        ? this.createSpatialOutput3D(ctx, worldX, worldY, worldZ, 1.4, 7.5, 0.9, 0)
        : this.getBus(ctx, 'sfx');

    // 1. Soft fabric & cotton stuffing puff as plush compresses
    const clothSrc = ctx.createBufferSource();
    clothSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.12);
    const clothBp = ctx.createBiquadFilter();
    clothBp.type = 'bandpass';
    clothBp.frequency.setValueAtTime(p.noiseCenterHz, now);
    clothBp.frequency.exponentialRampToValueAtTime(
      Math.max(260, p.noiseCenterHz * 0.62),
      now + 0.075
    );
    clothBp.Q.value = 1.35;

    const clothGain = ctx.createGain();
    clothGain.gain.setValueAtTime(0.0005, now);
    clothGain.gain.linearRampToValueAtTime(0.052, now + 0.012);
    clothGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.085);

    clothSrc.connect(clothBp);
    clothBp.connect(clothGain);
    clothGain.connect(dest);
    clothSrc.start(now);
    clothSrc.stop(now + 0.095);

    // 2. Warm muffled cloth-toy reed squeak (soft sine + gentle harmonic through warm lowpass)
    const sqFilter = ctx.createBiquadFilter();
    sqFilter.type = 'lowpass';
    sqFilter.frequency.setValueAtTime(1480 * p.pitchMult, now);
    sqFilter.frequency.exponentialRampToValueAtTime(980 * p.pitchMult, now + 0.16);
    sqFilter.Q.value = 0.85;

    const sqGain = ctx.createGain();
    sqGain.gain.setValueAtTime(0.0006, now);
    sqGain.gain.linearRampToValueAtTime(0.095, now + 0.018);
    sqGain.gain.linearRampToValueAtTime(0.068, now + 0.068);
    sqGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.155);

    const oscMain = ctx.createOscillator();
    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(p.squeakStartHz, now);
    oscMain.frequency.exponentialRampToValueAtTime(p.squeakPeakHz, now + 0.046);
    oscMain.frequency.exponentialRampToValueAtTime(p.squeakEndHz, now + 0.145);

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(p.squeakStartHz * 1.5, now);
    oscHarm.frequency.exponentialRampToValueAtTime(p.squeakPeakHz * 1.48, now + 0.046);
    oscHarm.frequency.exponentialRampToValueAtTime(p.squeakEndHz * 1.45, now + 0.145);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.18;

    oscMain.connect(sqFilter);
    oscHarm.connect(harmGain);
    harmGain.connect(sqFilter);
    sqFilter.connect(sqGain);
    sqGain.connect(dest);

    oscMain.start(now);
    oscMain.stop(now + 0.165);
    oscHarm.start(now);
    oscHarm.stop(now + 0.165);

    // 3. Delicate plush rebound chirp as cotton springs back
    const rebT = now + 0.115;
    const rebOsc = ctx.createOscillator();
    rebOsc.type = 'sine';
    rebOsc.frequency.setValueAtTime(p.reboundHz, rebT);
    rebOsc.frequency.exponentialRampToValueAtTime(p.reboundHz * 1.24, rebT + 0.068);

    const rebGain = ctx.createGain();
    rebGain.gain.setValueAtTime(0.0005, rebT);
    rebGain.gain.linearRampToValueAtTime(0.04, rebT + 0.014);
    rebGain.gain.exponentialRampToValueAtTime(0.0005, rebT + 0.088);

    rebOsc.connect(rebGain);
    rebGain.connect(dest);
    rebOsc.start(rebT);
    rebOsc.stop(rebT + 0.095);

    if (dest !== this.getBus(ctx, 'sfx')) {
      this.scheduleDisconnect(dest, 320);
    } else {
      this.scheduleDisconnect(clothGain, 320);
      this.scheduleDisconnect(sqGain, 320);
      this.scheduleDisconnect(rebGain, 320);
    }
  }

  public playDragonflyPet(
    petCount = 0,
    worldX?: number,
    worldY?: number,
    worldZ?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.canPlaySfxCooldown('dragonflyPet', 220)) return;
    const now = ctx.currentTime;
    const pitchMod = 0.96 + ((petCount % 4) * 0.04) + (Math.random() - 0.5) * 0.05;
    const dest: AudioNode =
      worldX !== undefined && worldY !== undefined && worldZ !== undefined
        ? this.createSpatialOutput3D(ctx, worldX, worldY, worldZ, 1.5, 9.0, 0.9, 0)
        : this.getBus(ctx, 'sfx');

    // Soft happy wing rustle
    const brushSrc = ctx.createBufferSource();
    brushSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.16);
    const brushBp = ctx.createBiquadFilter();
    brushBp.type = 'bandpass';
    brushBp.frequency.setValueAtTime(640 * pitchMod, now);
    brushBp.frequency.exponentialRampToValueAtTime(1180 * pitchMod, now + 0.12);
    brushBp.Q.value = 1.4;
    const brushGain = ctx.createGain();
    brushGain.gain.setValueAtTime(0.0005, now);
    brushGain.gain.linearRampToValueAtTime(0.048, now + 0.02);
    brushGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.14);
    brushSrc.connect(brushBp);
    brushBp.connect(brushGain);
    brushGain.connect(dest);
    brushSrc.start(now);
    brushSrc.stop(now + 0.15);

    // Warm affectionate purr / trill
    const trill = ctx.createOscillator();
    trill.type = 'triangle';
    trill.frequency.setValueAtTime(340 * pitchMod, now);
    trill.frequency.exponentialRampToValueAtTime(510 * pitchMod, now + 0.09);
    trill.frequency.exponentialRampToValueAtTime(640 * pitchMod, now + 0.22);
    const trillLp = ctx.createBiquadFilter();
    trillLp.type = 'lowpass';
    trillLp.frequency.value = 1650;
    const trillGain = ctx.createGain();
    trillGain.gain.setValueAtTime(0.0005, now);
    trillGain.gain.linearRampToValueAtTime(0.088, now + 0.03);
    trillGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);
    trill.connect(trillLp);
    trillLp.connect(trillGain);
    trillGain.connect(dest);
    trill.start(now);
    trill.stop(now + 0.26);

    const chirpT = now + 0.11;
    const chirp = ctx.createOscillator();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime(587 * pitchMod, chirpT);
    chirp.frequency.exponentialRampToValueAtTime(784 * pitchMod, chirpT + 0.13);
    const chirpGain = ctx.createGain();
    chirpGain.gain.setValueAtTime(0.0005, chirpT);
    chirpGain.gain.linearRampToValueAtTime(0.055, chirpT + 0.02);
    chirpGain.gain.exponentialRampToValueAtTime(0.0005, chirpT + 0.15);
    chirp.connect(chirpGain);
    chirpGain.connect(dest);
    chirp.start(chirpT);
    chirp.stop(chirpT + 0.16);

    if (dest !== this.getBus(ctx, 'sfx')) {
      this.scheduleDisconnect(dest, 380);
    } else {
      this.scheduleDisconnect(brushGain, 380);
      this.scheduleDisconnect(trillGain, 380);
      this.scheduleDisconnect(chirpGain, 380);
    }
  }

  public playDragonflyDrink(
    worldX?: number,
    worldY?: number,
    worldZ?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dest: AudioNode =
      worldX !== undefined && worldY !== undefined && worldZ !== undefined
        ? this.createSpatialOutput3D(ctx, worldX, worldY, worldZ, 1.5, 10.0, 0.9, 0)
        : this.getBus(ctx, 'sfx');

    // Refreshing bucket pour splash
    const splashSrc = ctx.createBufferSource();
    splashSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.36);
    const splashBp = ctx.createBiquadFilter();
    splashBp.type = 'bandpass';
    splashBp.frequency.setValueAtTime(920, now);
    splashBp.frequency.exponentialRampToValueAtTime(1750, now + 0.18);
    splashBp.frequency.exponentialRampToValueAtTime(640, now + 0.34);
    splashBp.Q.value = 1.1;
    const splashGain = ctx.createGain();
    splashGain.gain.setValueAtTime(0.0008, now);
    splashGain.gain.linearRampToValueAtTime(0.11, now + 0.04);
    splashGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.35);
    splashSrc.connect(splashBp);
    splashBp.connect(splashGain);
    splashGain.connect(dest);
    splashSrc.start(now);
    splashSrc.stop(now + 0.36);

    // 3 refreshing water gulps + happy chime
    const gulps = [0.06, 0.17, 0.28];
    gulps.forEach((off, idx) => {
      const t = now + off;
      const gOsc = ctx.createOscillator();
      gOsc.type = 'sine';
      const base = 240 + idx * 48;
      gOsc.frequency.setValueAtTime(base, t);
      gOsc.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.085);
      const gGain = ctx.createGain();
      gGain.gain.setValueAtTime(0.0005, t);
      gGain.gain.linearRampToValueAtTime(0.085, t + 0.015);
      gGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.095);
      gOsc.connect(gGain);
      gGain.connect(dest);
      gOsc.start(t);
      gOsc.stop(t + 0.1);
      if (dest === this.getBus(ctx, 'sfx')) this.scheduleDisconnect(gGain, 480);
    });

    const chimeT = now + 0.36;
    const chime = ctx.createOscillator();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(523.25, chimeT);
    chime.frequency.exponentialRampToValueAtTime(783.99, chimeT + 0.16);
    const chimeGain = ctx.createGain();
    chimeGain.gain.setValueAtTime(0.0005, chimeT);
    chimeGain.gain.linearRampToValueAtTime(0.072, chimeT + 0.02);
    chimeGain.gain.exponentialRampToValueAtTime(0.0005, chimeT + 0.2);
    chime.connect(chimeGain);
    chimeGain.connect(dest);
    chime.start(chimeT);
    chime.stop(chimeT + 0.21);

    if (dest !== this.getBus(ctx, 'sfx')) {
      this.scheduleDisconnect(dest, 680);
    } else {
      this.scheduleDisconnect(splashGain, 680);
      this.scheduleDisconnect(chimeGain, 680);
    }
  }

  public playDragonflyLegStep(
    worldX?: number,
    worldY?: number,
    worldZ?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.canPlaySfxCooldown('dfLegStep', 55)) return;
    const now = ctx.currentTime;
    const jitter = 0.88 + Math.random() * 0.26;
    const dest: AudioNode =
      worldX !== undefined && worldY !== undefined && worldZ !== undefined
        ? this.createSpatialOutput3D(ctx, worldX, worldY, worldZ, 1.2, 8.0, 0.85, 0)
        : this.getBus(ctx, 'sfx');

    const tapSrc = ctx.createBufferSource();
    tapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.045);
    const tapBp = ctx.createBiquadFilter();
    tapBp.type = 'bandpass';
    tapBp.frequency.setValueAtTime(980 * jitter, now);
    tapBp.Q.value = 1.8;
    const tapGain = ctx.createGain();
    tapGain.gain.setValueAtTime(0.0004, now);
    tapGain.gain.linearRampToValueAtTime(0.038, now + 0.005);
    tapGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.036);
    tapSrc.connect(tapBp);
    tapBp.connect(tapGain);
    tapGain.connect(dest);
    tapSrc.start(now);
    tapSrc.stop(now + 0.04);

    const tick = ctx.createOscillator();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(310 * jitter, now);
    tick.frequency.exponentialRampToValueAtTime(145 * jitter, now + 0.025);
    const tickGain = ctx.createGain();
    tickGain.gain.setValueAtTime(0.0004, now);
    tickGain.gain.linearRampToValueAtTime(0.026, now + 0.003);
    tickGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.028);
    tick.connect(tickGain);
    tickGain.connect(dest);
    tick.start(now);
    tick.stop(now + 0.032);

    if (dest !== this.getBus(ctx, 'sfx')) {
      this.scheduleDisconnect(dest, 110);
    } else {
      this.scheduleDisconnect(tapGain, 110);
      this.scheduleDisconnect(tickGain, 110);
    }
  }

  public playWellCrank(
    direction: 'down' | 'up',
    worldX?: number,
    worldY?: number,
    worldZ?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dest: AudioNode =
      worldX !== undefined && worldY !== undefined && worldZ !== undefined
        ? this.createSpatialOutput3D(ctx, worldX, worldY, worldZ, 1.5, 11.0, 0.9, 0)
        : this.getBus(ctx, 'sfx');

    const clicks = direction === 'down' ? [0.0, 0.14, 0.28, 0.42] : [0.0, 0.16, 0.32, 0.48];
    clicks.forEach((off, idx) => {
      const t = now + off;
      const woodOsc = ctx.createOscillator();
      woodOsc.type = 'triangle';
      const baseFreq = direction === 'down' ? 190 - idx * 14 : 155 + idx * 18;
      woodOsc.frequency.setValueAtTime(baseFreq, t);
      woodOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, t + 0.075);
      const woodGain = ctx.createGain();
      woodGain.gain.setValueAtTime(0.0005, t);
      woodGain.gain.linearRampToValueAtTime(0.072, t + 0.012);
      woodGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.085);
      woodOsc.connect(woodGain);
      woodGain.connect(dest);
      woodOsc.start(t);
      woodOsc.stop(t + 0.09);
      if (dest === this.getBus(ctx, 'sfx')) this.scheduleDisconnect(woodGain, 700);
    });

    const ropeSrc = ctx.createBufferSource();
    ropeSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.56);
    const ropeBp = ctx.createBiquadFilter();
    ropeBp.type = 'bandpass';
    ropeBp.frequency.setValueAtTime(direction === 'down' ? 620 : 480, now);
    ropeBp.Q.value = 1.6;
    const ropeGain = ctx.createGain();
    ropeGain.gain.setValueAtTime(0.0006, now);
    ropeGain.gain.linearRampToValueAtTime(0.055, now + 0.06);
    ropeGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.54);
    ropeSrc.connect(ropeBp);
    ropeBp.connect(ropeGain);
    ropeGain.connect(dest);
    ropeSrc.start(now);
    ropeSrc.stop(now + 0.55);

    if (dest !== this.getBus(ctx, 'sfx')) {
      this.scheduleDisconnect(dest, 720);
    } else {
      this.scheduleDisconnect(ropeGain, 720);
    }
  }

  public playWellWaterSplash(
    worldX?: number,
    worldY?: number,
    worldZ?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dest: AudioNode =
      worldX !== undefined && worldY !== undefined && worldZ !== undefined
        ? this.createSpatialOutput3D(ctx, worldX, worldY, worldZ, 1.5, 11.0, 0.9, 0)
        : this.getBus(ctx, 'sfx');

    const splashSrc = ctx.createBufferSource();
    splashSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.34);
    const splashBp = ctx.createBiquadFilter();
    splashBp.type = 'bandpass';
    splashBp.frequency.setValueAtTime(760, now);
    splashBp.frequency.exponentialRampToValueAtTime(1680, now + 0.1);
    splashBp.frequency.exponentialRampToValueAtTime(520, now + 0.32);
    splashBp.Q.value = 1.25;
    const splashGain = ctx.createGain();
    splashGain.gain.setValueAtTime(0.0008, now);
    splashGain.gain.linearRampToValueAtTime(0.115, now + 0.03);
    splashGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.33);
    splashSrc.connect(splashBp);
    splashBp.connect(splashGain);
    splashGain.connect(dest);
    splashSrc.start(now);
    splashSrc.stop(now + 0.34);

    const dropOsc = ctx.createOscillator();
    dropOsc.type = 'sine';
    dropOsc.frequency.setValueAtTime(360, now + 0.05);
    dropOsc.frequency.exponentialRampToValueAtTime(720, now + 0.14);
    const dropGain = ctx.createGain();
    dropGain.gain.setValueAtTime(0.0005, now + 0.05);
    dropGain.gain.linearRampToValueAtTime(0.07, now + 0.07);
    dropGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
    dropOsc.connect(dropGain);
    dropGain.connect(dest);
    dropOsc.start(now + 0.05);
    dropOsc.stop(now + 0.17);

    if (dest !== this.getBus(ctx, 'sfx')) {
      this.scheduleDisconnect(dest, 480);
    } else {
      this.scheduleDisconnect(splashGain, 480);
      this.scheduleDisconnect(dropGain, 480);
    }
  }

  public playStudyPickupClothAndStrap() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Stage 1 (0.0s..0.4s): Soft linen & backpack fabric rustle
    const clothSrc = ctx.createBufferSource();
    clothSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.55);
    const clothBp = ctx.createBiquadFilter();
    clothBp.type = 'bandpass';
    clothBp.frequency.setValueAtTime(680, now);
    clothBp.frequency.exponentialRampToValueAtTime(1180, now + 0.25);
    clothBp.frequency.exponentialRampToValueAtTime(520, now + 0.5);
    clothBp.Q.value = 1.15;
    const clothGain = ctx.createGain();
    clothGain.gain.setValueAtTime(0.0008, now);
    clothGain.gain.linearRampToValueAtTime(0.115, now + 0.08);
    clothGain.gain.linearRampToValueAtTime(0.068, now + 0.28);
    clothGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.52);
    clothSrc.connect(clothBp);
    clothBp.connect(clothGain);
    clothGain.connect(this.getBus(ctx, 'sfx'));
    clothSrc.start(now);
    clothSrc.stop(now + 0.54);
    this.scheduleDisconnect(clothGain, 620);

    // Stage 2 (0.4s..1.0s): Camera leather strap lifting over the head + cloth brush
    const strapT = now + 0.4;
    const strapSrc = ctx.createBufferSource();
    strapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.56);
    const strapBp = ctx.createBiquadFilter();
    strapBp.type = 'bandpass';
    strapBp.frequency.setValueAtTime(480, strapT);
    strapBp.frequency.exponentialRampToValueAtTime(980, strapT + 0.28);
    strapBp.frequency.exponentialRampToValueAtTime(620, strapT + 0.52);
    strapBp.Q.value = 1.5;
    const strapGain = ctx.createGain();
    strapGain.gain.setValueAtTime(0.0008, strapT);
    strapGain.gain.linearRampToValueAtTime(0.115, strapT + 0.09);
    strapGain.gain.exponentialRampToValueAtTime(0.0006, strapT + 0.54);
    strapSrc.connect(strapBp);
    strapBp.connect(strapGain);
    strapGain.connect(this.getBus(ctx, 'sfx'));
    strapSrc.start(strapT);
    strapSrc.stop(strapT + 0.56);
    this.scheduleDisconnect(strapGain, 1020);

    const brushT = now + 0.44;
    const brushSrc = ctx.createBufferSource();
    brushSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.52);
    const brushBp = ctx.createBiquadFilter();
    brushBp.type = 'bandpass';
    brushBp.frequency.setValueAtTime(1250, brushT);
    brushBp.frequency.exponentialRampToValueAtTime(780, brushT + 0.48);
    brushBp.Q.value = 1.1;
    const brushGain = ctx.createGain();
    brushGain.gain.setValueAtTime(0.0006, brushT);
    brushGain.gain.linearRampToValueAtTime(0.068, brushT + 0.12);
    brushGain.gain.exponentialRampToValueAtTime(0.0005, brushT + 0.5);
    brushSrc.connect(brushBp);
    brushBp.connect(brushGain);
    brushGain.connect(this.getBus(ctx, 'sfx'));
    brushSrc.start(brushT);
    brushSrc.stop(brushT + 0.52);
    this.scheduleDisconnect(brushGain, 1040);

    // Stage 3-4 (~1.25s): Soft cloth settle as camera rests onto chest
    const settleT = now + 1.22;
    const settleSrc = ctx.createBufferSource();
    settleSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.26);
    const settleBp = ctx.createBiquadFilter();
    settleBp.type = 'bandpass';
    settleBp.frequency.setValueAtTime(420, settleT);
    settleBp.frequency.exponentialRampToValueAtTime(260, settleT + 0.22);
    settleBp.Q.value = 1.4;
    const settleGain = ctx.createGain();
    settleGain.gain.setValueAtTime(0.0008, settleT);
    settleGain.gain.linearRampToValueAtTime(0.08, settleT + 0.05);
    settleGain.gain.exponentialRampToValueAtTime(0.0006, settleT + 0.24);
    settleSrc.connect(settleBp);
    settleBp.connect(settleGain);
    settleGain.connect(this.getBus(ctx, 'sfx'));
    settleSrc.start(settleT);
    settleSrc.stop(settleT + 0.25);
    this.scheduleDisconnect(settleGain, 1520);

    this.playTone(440, 0.09, 'triangle', 0.072, 'sfx');
    this.scheduleTimeout(() => this.playTone(587.33, 0.14, 'sine', 0.078, 'sfx'), 420);
  }

  public playPolaroidEquip(raising: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const clothSrc = ctx.createBufferSource();
    clothSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.2);
    const clothBp = ctx.createBiquadFilter();
    clothBp.type = 'bandpass';
    clothBp.frequency.setValueAtTime(raising ? 640 : 980, now);
    clothBp.frequency.exponentialRampToValueAtTime(raising ? 1120 : 520, now + 0.18);
    clothBp.Q.value = 1.6;
    const clothGain = ctx.createGain();
    clothGain.gain.setValueAtTime(0.0008, now);
    clothGain.gain.linearRampToValueAtTime(0.09, now + 0.04);
    clothGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
    clothSrc.connect(clothBp);
    clothBp.connect(clothGain);
    clothGain.connect(this.getBus(ctx, 'sfx'));
    clothSrc.start(now);
    clothSrc.stop(now + 0.21);
    this.scheduleDisconnect(clothGain, 260);

    this.playTone(raising ? 540 : 340, 0.045, 'triangle', 0.088, 'sfx');
  }

  public playPolaroidShutter() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Crisp mechanical double-leaf shutter snap
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.11);
    const snapHp = ctx.createBiquadFilter();
    snapHp.type = 'highpass';
    snapHp.frequency.value = 1650;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.21, now + 0.004);
    snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    snapSrc.connect(snapHp);
    snapHp.connect(snapGain);
    snapGain.connect(this.getBus(ctx, 'sfx'));
    snapSrc.start(now);
    snapSrc.stop(now + 0.085);
    this.scheduleDisconnect(snapGain, 150);

    // 2. Shutter spring click + subtle flash capacitor chirp
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(980, now);
    clickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.032);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.115, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.036);
    clickOsc.connect(clickGain);
    clickGain.connect(this.getBus(ctx, 'sfx'));
    clickOsc.start(now);
    clickOsc.stop(now + 0.042);

    const flashOsc = ctx.createOscillator();
    flashOsc.type = 'sine';
    flashOsc.frequency.setValueAtTime(1620, now + 0.025);
    flashOsc.frequency.exponentialRampToValueAtTime(2480, now + 0.16);
    const flashGain = ctx.createGain();
    flashGain.gain.setValueAtTime(0.0006, now + 0.025);
    flashGain.gain.linearRampToValueAtTime(0.052, now + 0.045);
    flashGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    flashOsc.connect(flashGain);
    flashGain.connect(this.getBus(ctx, 'sfx'));
    flashOsc.start(now + 0.025);
    flashOsc.stop(now + 0.19);
  }

  public playPolaroidDevelop() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Classic Polaroid film motor ejection whir (0.0 -> 0.42s)
    const whirOsc = ctx.createOscillator();
    whirOsc.type = 'sawtooth';
    whirOsc.frequency.setValueAtTime(142, now);
    whirOsc.frequency.linearRampToValueAtTime(178, now + 0.16);
    whirOsc.frequency.linearRampToValueAtTime(128, now + 0.4);
    const whirBp = ctx.createBiquadFilter();
    whirBp.type = 'bandpass';
    whirBp.frequency.value = 520;
    whirBp.Q.value = 1.9;
    const whirGain = ctx.createGain();
    whirGain.gain.setValueAtTime(0.0008, now);
    whirGain.gain.linearRampToValueAtTime(0.115, now + 0.04);
    whirGain.gain.setValueAtTime(0.1, now + 0.3);
    whirGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.43);
    whirOsc.connect(whirBp);
    whirBp.connect(whirGain);
    whirGain.connect(this.getBus(ctx, 'sfx'));
    whirOsc.start(now);
    whirOsc.stop(now + 0.45);

    // 2. Crisp paper-roller slide & gentle developing shimmer
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.55);
    const slideBp = ctx.createBiquadFilter();
    slideBp.type = 'bandpass';
    slideBp.frequency.setValueAtTime(1450, now);
    slideBp.frequency.exponentialRampToValueAtTime(2200, now + 0.38);
    slideBp.Q.value = 1.4;
    const slideGain = ctx.createGain();
    slideGain.gain.setValueAtTime(0.0006, now);
    slideGain.gain.linearRampToValueAtTime(0.078, now + 0.06);
    slideGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.44);
    slideSrc.connect(slideBp);
    slideBp.connect(slideGain);
    slideGain.connect(this.getBus(ctx, 'sfx'));
    slideSrc.start(now);
    slideSrc.stop(now + 0.46);
    this.scheduleDisconnect(slideGain, 550);
  }

  public playPolaroidEmptyClick() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Dry mechanical shutter button click with no motor advance
    const tickSrc = ctx.createBufferSource();
    tickSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.045);
    const tickBp = ctx.createBiquadFilter();
    tickBp.type = 'bandpass';
    tickBp.frequency.value = 2100;
    tickBp.Q.value = 2.4;
    const tickGain = ctx.createGain();
    tickGain.gain.setValueAtTime(0.001, now);
    tickGain.gain.linearRampToValueAtTime(0.14, now + 0.003);
    tickGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.036);
    tickSrc.connect(tickBp);
    tickBp.connect(tickGain);
    tickGain.connect(this.getBus(ctx, 'sfx'));
    tickSrc.start(now);
    tickSrc.stop(now + 0.042);
    this.scheduleDisconnect(tickGain, 100);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.028);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.03);
    osc.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playPolaroidReload() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Latch open click
    this.playTone(460, 0.04, 'triangle', 0.08, 'sfx');

    // 2. Cardboard/plastic cartridge slide-in friction (0.10s..0.34s)
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.28);
    const slideBp = ctx.createBiquadFilter();
    slideBp.type = 'bandpass';
    slideBp.frequency.setValueAtTime(920, now + 0.09);
    slideBp.frequency.exponentialRampToValueAtTime(1750, now + 0.34);
    slideBp.Q.value = 1.7;
    const slideGain = ctx.createGain();
    slideGain.gain.setValueAtTime(0.0008, now + 0.09);
    slideGain.gain.linearRampToValueAtTime(0.095, now + 0.14);
    slideGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.34);
    slideSrc.connect(slideBp);
    slideBp.connect(slideGain);
    slideGain.connect(this.getBus(ctx, 'sfx'));
    slideSrc.start(now + 0.09);
    slideSrc.stop(now + 0.36);
    this.scheduleDisconnect(slideGain, 420);

    // 3. Snap latch shut + quick motor prime chirp at 0.38s
    const snapT = now + 0.36;
    const snapOsc = ctx.createOscillator();
    snapOsc.type = 'square';
    snapOsc.frequency.setValueAtTime(760, snapT);
    snapOsc.frequency.exponentialRampToValueAtTime(240, snapT + 0.038);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.095, snapT);
    snapGain.gain.exponentialRampToValueAtTime(0.0006, snapT + 0.042);
    snapOsc.connect(snapGain);
    snapGain.connect(this.getBus(ctx, 'sfx'));
    snapOsc.start(snapT);
    snapOsc.stop(snapT + 0.05);

    const primeT = now + 0.42;
    const primeOsc = ctx.createOscillator();
    primeOsc.type = 'sawtooth';
    primeOsc.frequency.setValueAtTime(175, primeT);
    primeOsc.frequency.linearRampToValueAtTime(235, primeT + 0.14);
    const primeBp = ctx.createBiquadFilter();
    primeBp.type = 'bandpass';
    primeBp.frequency.value = 640;
    primeBp.Q.value = 2.0;
    const primeGain = ctx.createGain();
    primeGain.gain.setValueAtTime(0.0008, primeT);
    primeGain.gain.linearRampToValueAtTime(0.085, primeT + 0.03);
    primeGain.gain.exponentialRampToValueAtTime(0.0006, primeT + 0.18);
    primeOsc.connect(primeBp);
    primeBp.connect(primeGain);
    primeGain.connect(this.getBus(ctx, 'sfx'));
    primeOsc.start(primeT);
    primeOsc.stop(primeT + 0.2);
    this.scheduleDisconnect(primeGain, 700);
  }

  public playBestiaryBookToggle(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Soft leather thump + brass clasp
    const thumpOsc = ctx.createOscillator();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(opening ? 135 : 175, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(opening ? 210 : 88, now + 0.08);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.115, now + 0.008);
    thumpGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.095);
    thumpOsc.connect(thumpGain);
    thumpGain.connect(this.getBus(ctx, 'sfx'));
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.1);

    this.playTone(opening ? 620 : 410, 0.05, 'sine', 0.056, 'sfx');
  }

  public playDeskCameraPickup() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Crisp mechanical shutter/latch click when grabbing camera
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(840, now);
    clickOsc.frequency.exponentialRampToValueAtTime(260, now + 0.036);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.001, now);
    clickGain.gain.linearRampToValueAtTime(0.13, now + 0.003);
    clickGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.042);
    clickOsc.connect(clickGain);
    clickGain.connect(this.getBus(ctx, 'sfx'));
    clickOsc.start(now);
    clickOsc.stop(now + 0.048);

    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.06);
    const snapHp = ctx.createBiquadFilter();
    snapHp.type = 'highpass';
    snapHp.frequency.value = 1800;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.14, now + 0.003);
    snapGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.045);
    snapSrc.connect(snapHp);
    snapHp.connect(snapGain);
    snapGain.connect(this.getBus(ctx, 'sfx'));
    snapSrc.start(now);
    snapSrc.stop(now + 0.052);
    this.scheduleDisconnect(snapGain, 120);

    // 2. Quick bag/strap tuck rustle (0.06s..0.28s)
    const tuckT = now + 0.06;
    const tuckSrc = ctx.createBufferSource();
    tuckSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.24);
    const tuckBp = ctx.createBiquadFilter();
    tuckBp.type = 'bandpass';
    tuckBp.frequency.setValueAtTime(760, tuckT);
    tuckBp.frequency.exponentialRampToValueAtTime(480, tuckT + 0.2);
    tuckBp.Q.value = 1.4;
    const tuckGain = ctx.createGain();
    tuckGain.gain.setValueAtTime(0.0006, tuckT);
    tuckGain.gain.linearRampToValueAtTime(0.095, tuckT + 0.04);
    tuckGain.gain.exponentialRampToValueAtTime(0.0006, tuckT + 0.21);
    tuckSrc.connect(tuckBp);
    tuckBp.connect(tuckGain);
    tuckGain.connect(this.getBus(ctx, 'sfx'));
    tuckSrc.start(tuckT);
    tuckSrc.stop(tuckT + 0.23);
    this.scheduleDisconnect(tuckGain, 320);
  }

  public playDeskBookPickup() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Soft leather cover tap
    const thumpOsc = ctx.createOscillator();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(160, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(92, now + 0.075);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.11, now + 0.006);
    thumpGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.085);
    thumpOsc.connect(thumpGain);
    thumpGain.connect(this.getBus(ctx, 'sfx'));
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.092);

    // 2. Crisp paper/parchment flutter into backpack (0.03s..0.24s)
    const paperT = now + 0.03;
    const paperSrc = ctx.createBufferSource();
    paperSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.24);
    const paperBp = ctx.createBiquadFilter();
    paperBp.type = 'bandpass';
    paperBp.frequency.setValueAtTime(980, paperT);
    paperBp.frequency.exponentialRampToValueAtTime(1950, paperT + 0.11);
    paperBp.frequency.exponentialRampToValueAtTime(840, paperT + 0.2);
    paperBp.Q.value = 1.25;
    const paperGain = ctx.createGain();
    paperGain.gain.setValueAtTime(0.0006, paperT);
    paperGain.gain.linearRampToValueAtTime(0.105, paperT + 0.035);
    paperGain.gain.exponentialRampToValueAtTime(0.0006, paperT + 0.21);
    paperSrc.connect(paperBp);
    paperBp.connect(paperGain);
    paperGain.connect(this.getBus(ctx, 'sfx'));
    paperSrc.start(paperT);
    paperSrc.stop(paperT + 0.23);
    this.scheduleDisconnect(paperGain, 320);
  }

  public playBestiaryPageFlip() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.2);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.frequency.exponentialRampToValueAtTime(2150, now + 0.14);
    bp.Q.value = 1.3;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0006, now);
    gain.gain.linearRampToValueAtTime(0.098, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.16);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + 0.17);
    this.scheduleDisconnect(gain, 240);
  }

  public playParchmentScroll(opening: boolean, cascade = false) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const triggerRustle = (
      offsetSec: number,
      durSec: number,
      freqStart: number,
      freqEnd: number,
      peakGain: number
    ) => {
      const start = now + offsetSec;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, durSec + 0.08);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freqStart, start);
      bp.frequency.exponentialRampToValueAtTime(freqEnd, start + durSec * 0.88);
      bp.Q.value = opening ? 1.15 : 1.28;

      const hs = ctx.createBiquadFilter();
      hs.type = 'lowpass';
      hs.frequency.setValueAtTime(opening ? 3400 : 2800, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.045, durSec * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0005, start + durSec);

      src.connect(bp);
      bp.connect(hs);
      hs.connect(gain);
      gain.connect(this.getBus(ctx, 'sfx'));
      src.start(start);
      src.stop(start + durSec + 0.03);
      this.scheduleDisconnect(gain, (offsetSec + durSec) * 1000 + 120);
    };

    if (opening) {
      if (cascade) {
        triggerRustle(0, 0.34, 680, 1780, 0.082);
        triggerRustle(0.06, 0.34, 780, 1940, 0.072);
        triggerRustle(0.12, 0.35, 860, 2100, 0.066);
      } else {
        triggerRustle(0, 0.39, 620, 1880, 0.098);
      }
      return;
    }

    // Closing: soft descending paper roll + subtle wooden cylinder settle
    triggerRustle(0, cascade ? 0.28 : 0.29, 1760, 560, cascade ? 0.095 : 0.086);
    if (cascade) {
      triggerRustle(0.045, 0.24, 1540, 520, 0.062);
    }

    const settleAt = now + 0.21;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, settleAt);
    osc.frequency.exponentialRampToValueAtTime(92, settleAt + 0.065);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0005, settleAt);
    oscGain.gain.linearRampToValueAtTime(0.052, settleAt + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.0005, settleAt + 0.075);
    osc.connect(oscGain);
    oscGain.connect(this.getBus(ctx, 'sfx'));
    osc.start(settleAt);
    osc.stop(settleAt + 0.085);
    this.scheduleDisconnect(oscGain, 380);
  }

  public isJumpscareAudioPlaying(): boolean {
    return this.jumpscareActive;
  }

  /**
   * Starts a continuous, looping scream + weeping cry sound that holds at full intensity
   * until `stopJumpscareScreamCry()` is called at the exact moment the jumpscare vanishes.
   */
  public startJumpscareScreamCry() {
    this.stopJumpscareScreamCry();
    if (this.muted) return;
    this.jumpscareActive = true;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.28, now + 0.025);
    masterGain.connect(this.getBus(ctx, 'voices'));

    // 1. Continuous looping shriek breath / rasp noise
    const breathSrc = ctx.createBufferSource();
    breathSrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 2.4);
    breathSrc.loop = true;
    const breathBp = ctx.createBiquadFilter();
    breathBp.type = 'bandpass';
    breathBp.frequency.value = 1280;
    breathBp.Q.value = 1.65;
    const breathLfo = ctx.createOscillator();
    breathLfo.type = 'sine';
    breathLfo.frequency.value = 6.2;
    const breathLfoGain = ctx.createGain();
    breathLfoGain.gain.value = 420;
    breathLfo.connect(breathLfoGain);
    breathLfoGain.connect(breathBp.frequency);
    const breathGain = ctx.createGain();
    breathGain.gain.value = 0.46;
    breathSrc.connect(breathBp);
    breathBp.connect(breathGain);
    breathGain.connect(masterGain);
    breathSrc.start(now);
    breathLfo.start(now);

    // 2. Piercing dissonant dual-oscillator scream (continuous wail + vibrato, zero decay)
    const shriekA = ctx.createOscillator();
    shriekA.type = 'sawtooth';
    shriekA.frequency.value = 605;
    const shriekB = ctx.createOscillator();
    shriekB.type = 'sawtooth';
    shriekB.frequency.value = 646;

    const vibratoLfo = ctx.createOscillator();
    vibratoLfo.type = 'sine';
    vibratoLfo.frequency.value = 5.9;
    const vibratoGain = ctx.createGain();
    vibratoGain.gain.value = 48;
    vibratoLfo.connect(vibratoGain);
    vibratoGain.connect(shriekA.frequency);
    vibratoGain.connect(shriekB.frequency);

    const wailLfo = ctx.createOscillator();
    wailLfo.type = 'triangle';
    wailLfo.frequency.value = 1.35;
    const wailGain = ctx.createGain();
    wailGain.gain.value = 115;
    wailLfo.connect(wailGain);
    wailGain.connect(shriekA.frequency);
    wailGain.connect(shriekB.frequency);

    const shriekFilter = ctx.createBiquadFilter();
    shriekFilter.type = 'bandpass';
    shriekFilter.frequency.value = 1480;
    shriekFilter.Q.value = 1.35;
    const shriekGain = ctx.createGain();
    shriekGain.gain.value = 0.26;
    shriekA.connect(shriekFilter);
    shriekB.connect(shriekFilter);
    shriekFilter.connect(shriekGain);
    shriekGain.connect(masterGain);
    shriekA.start(now);
    shriekB.start(now);
    vibratoLfo.start(now);
    wailLfo.start(now);

    // 3. Trembling weeping / sobbing voice ("choro" tremolo oscillating continuously)
    const cryOscA = ctx.createOscillator();
    cryOscA.type = 'triangle';
    cryOscA.frequency.value = 345;
    const cryOscB = ctx.createOscillator();
    cryOscB.type = 'sawtooth';
    cryOscB.frequency.value = 352;

    const sobPitchLfo = ctx.createOscillator();
    sobPitchLfo.type = 'sawtooth';
    sobPitchLfo.frequency.value = 1.15;
    const sobPitchGain = ctx.createGain();
    sobPitchGain.gain.value = -58;
    sobPitchLfo.connect(sobPitchGain);
    sobPitchGain.connect(cryOscA.frequency);
    sobPitchGain.connect(cryOscB.frequency);

    const cryFilter = ctx.createBiquadFilter();
    cryFilter.type = 'lowpass';
    cryFilter.frequency.value = 980;
    cryFilter.Q.value = 1.1;

    const cryGain = ctx.createGain();
    cryGain.gain.value = 0.24;
    const sobAmpLfo = ctx.createOscillator();
    sobAmpLfo.type = 'sine';
    sobAmpLfo.frequency.value = 3.85;
    const sobAmpGain = ctx.createGain();
    sobAmpGain.gain.value = 0.14;
    sobAmpLfo.connect(sobAmpGain);
    sobAmpGain.connect(cryGain.gain);

    cryOscA.connect(cryFilter);
    cryOscB.connect(cryFilter);
    cryFilter.connect(cryGain);
    cryGain.connect(masterGain);
    cryOscA.start(now);
    cryOscB.start(now);
    sobPitchLfo.start(now);
    sobAmpLfo.start(now);

    this.jumpscareNodes = [
      breathSrc,
      breathBp,
      breathLfo,
      breathLfoGain,
      breathGain,
      shriekA,
      shriekB,
      vibratoLfo,
      vibratoGain,
      wailLfo,
      wailGain,
      shriekFilter,
      shriekGain,
      cryOscA,
      cryOscB,
      sobPitchLfo,
      sobPitchGain,
      cryFilter,
      cryGain,
      sobAmpLfo,
      sobAmpGain,
      masterGain,
    ];
  }

  public stopJumpscareScreamCry() {
    this.jumpscareActive = false;
    if (this.jumpscareNodes.length === 0) return;
    for (const node of this.jumpscareNodes) {
      this.stopAndDisconnect(node);
    }
    this.jumpscareNodes = [];
  }

  public playRoadGiantFootstep(intensity = 1) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const sfxOut = this.getBus(ctx, 'sfx');
    const level = Math.max(0.25, Math.min(1.5, intensity));

    // Heavy sub-bass ground thud
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(76, now);
    subOsc.frequency.exponentialRampToValueAtTime(28, now + 0.36);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.32 * level, now + 0.015);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    subOsc.connect(subGain);
    subGain.connect(sfxOut);
    subOsc.start(now);
    subOsc.stop(now + 0.44);

    // Filtered dirt/gravel crunch
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.4);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14 * level, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    nSrc.connect(lp);
    lp.connect(nGain);
    nGain.connect(sfxOut);
    nSrc.start(now);
    nSrc.stop(now + 0.3);
  }

  public playRoadGiantNotice() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const sfxOut = this.getBus(ctx, 'sfx');

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(84, now);
    oscA.frequency.exponentialRampToValueAtTime(52, now + 0.95);
    oscB.frequency.setValueAtTime(126, now);
    oscB.frequency.exponentialRampToValueAtTime(77, now + 0.95);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.linearRampToValueAtTime(780, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.95);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(sfxOut);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 1.0);
    oscB.stop(now + 1.0);
  }

  public playRoadGiantCrushImpact() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const sfxOut = this.getBus(ctx, 'sfx');

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(22, now + 0.55);
    boomGain.gain.setValueAtTime(0.45, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    boom.connect(boomGain);
    boomGain.connect(sfxOut);
    boom.start(now);
    boom.stop(now + 0.6);

    const crack = ctx.createBufferSource();
    crack.buffer = this.createPinkNoiseBuffer(ctx, 0.45);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.Q.setValueAtTime(0.9, now);
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.36, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    crack.connect(bp);
    bp.connect(crackGain);
    crackGain.connect(sfxOut);
    crack.start(now);
    crack.stop(now + 0.36);
  }

  public playStickPickup() {
    if (this.muted) return;
    this.playTone(290, 0.045, 'triangle', 0.07, 'sfx');
    this.scheduleTimeout(() => this.playTone(540, 0.038, 'square', 0.032, 'sfx'), 35);
  }

  public playWoodShedStore() {
    if (this.muted) return;
    this.playTone(175, 0.075, 'triangle', 0.09, 'sfx');
    this.scheduleTimeout(() => this.playTone(235, 0.065, 'triangle', 0.075, 'sfx'), 55);
  }

  public playHearthStoke(relit: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    this.playTone(150, 0.08, 'triangle', 0.09, 'sfx');
    if (relit) {
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = this.createPinkNoiseBuffer(ctx, 0.38);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(320, now + 0.03);
      bp.frequency.exponentialRampToValueAtTime(860, now + 0.28);
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.03);
      g.gain.linearRampToValueAtTime(0.11, now + 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      whoosh.connect(bp);
      bp.connect(g);
      g.connect(this.getBus(ctx, 'sfx'));
      whoosh.start(now + 0.03);
      whoosh.stop(now + 0.38);
      this.scheduleDisconnect(g, 420);
      this.scheduleTimeout(() => this.playTone(440, 0.09, 'sine', 0.055, 'sfx'), 100);
    }
  }

  public playColdCauldronClank() {
    if (this.muted) return;
    this.playTone(210, 0.09, 'square', 0.05, 'sfx');
    this.scheduleTimeout(() => this.playTone(145, 0.12, 'triangle', 0.06, 'sfx'), 45);
  }

  private stopAndDisconnect(node: { stop?: () => void; disconnect: () => void } | null) {
    if (!node) return;
    if (node.stop) {
      try {
        node.stop();
      } catch {
        // ignore
      }
    }
    try {
      node.disconnect();
    } catch {
      // ignore
    }
  }

  public playStampImpact(success: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getBus(ctx, 'sfx');

    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(success ? 155 : 122, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(success ? 52 : 38, now + 0.14);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.32, now + 0.008);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    thumpOsc.connect(thumpGain);
    thumpGain.connect(out);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.2);

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.14);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(success ? 980 : 620, now);
    bp.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.24, now + 0.006);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    noiseSrc.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.13);

    const freqs = success ? [523.25, 659.25] : [220, 174.61];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = now + 0.03 + idx * 0.055;
      osc.type = success ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(success ? 0.08 : 0.055, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  public playCrystalLevitate(rising: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getBus(ctx, 'sfx');
    const notes = rising ? [587.33, 739.99, 880, 1174.66] : [880, 739.99, 587.33];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = now + idx * 0.065;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * (rising ? 1.02 : 0.98), t0 + 0.34);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.075, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  private getNarrativeTypewriterNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (
      this.narrativeTypewriterNoiseBuffer &&
      this.narrativeTypewriterNoiseBuffer.sampleRate === ctx.sampleRate
    ) {
      return this.narrativeTypewriterNoiseBuffer;
    }
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.06));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const fade = Math.max(4, Math.floor(len * 0.08));
    for (let i = 0; i < fade; i++) {
      const w = i / fade;
      data[i] *= w;
      data[len - 1 - i] *= w;
    }
    this.narrativeTypewriterNoiseBuffer = buffer;
    return buffer;
  }

  private ensureNarrativeTypewriterBus(ctx: AudioContext): GainNode {
    if (!this.narrativeTypewriterBus) {
      const g = ctx.createGain();
      g.gain.value = 1;
      g.connect(this.getBus(ctx, 'sfx'));
      this.narrativeTypewriterBus = g;
    }
    return this.narrativeTypewriterBus;
  }

  public stopNarrativeTypewriterAudio() {
    if (this.narrativeTypewriterBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.narrativeTypewriterBus.gain.cancelScheduledValues(now);
      this.narrativeTypewriterBus.gain.setValueAtTime(
        Math.max(0.0001, this.narrativeTypewriterBus.gain.value),
        now
      );
      this.narrativeTypewriterBus.gain.linearRampToValueAtTime(0.0001, now + 0.014);
    }
    const nodes = Array.from(this.activeNarrativeTypewriterNodes);
    if (nodes.length > 0) {
      this.scheduleTimeout(() => {
        for (const n of nodes) {
          this.stopAndDisconnect(n);
          this.activeNarrativeTypewriterNodes.delete(n);
        }
      }, 18);
    }
  }

  public playNarrativeTypewriterTick(options?: {
    pitchMultiplier?: number;
    gainMultiplier?: number;
  }) {
    if (this.disposed || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const bus = this.ensureNarrativeTypewriterBus(ctx);
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(1, now);

    const params = computeNarrativeTypewriterTickParams({
      pitchMultiplier: options?.pitchMultiplier,
      gainMultiplier: options?.gainMultiplier,
      pitchJitterRand: Math.random(),
      gainJitterRand: Math.random(),
    });

    // 1. Muffled mechanical typewriter key click (bandpass-filtered micro noise burst)
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = this.getNarrativeTypewriterNoiseBuffer(ctx);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(params.clickBandpassHz, now);
    clickFilter.Q.value = 1.25;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(params.clickGain, now + 0.002);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + params.clickDurationSec);
    clickSrc.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(bus);
    clickSrc.start(now);
    clickSrc.stop(now + params.clickDurationSec + 0.005);

    // 2. Warm low-mid 8-bit retro pulse (softly lowpass-filtered square wave)
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(params.toneFreqStartHz, now);
    osc.frequency.exponentialRampToValueAtTime(
      params.toneFreqEndHz,
      now + params.toneDurationSec
    );
    const toneLp = ctx.createBiquadFilter();
    toneLp.type = 'lowpass';
    toneLp.frequency.setValueAtTime(params.toneLowpassHz, now);
    toneLp.Q.value = 0.7;
    const toneGain = ctx.createGain();
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.linearRampToValueAtTime(params.toneGain, now + 0.0035);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + params.toneDurationSec);
    osc.connect(toneLp);
    toneLp.connect(toneGain);
    toneGain.connect(bus);
    osc.start(now);
    osc.stop(now + params.toneDurationSec + 0.008);

    const tracked: Array<{ stop?: () => void; disconnect: () => void }> = [
      clickSrc,
      clickFilter,
      clickGain,
      osc,
      toneLp,
      toneGain,
    ];
    for (const node of tracked) {
      this.activeNarrativeTypewriterNodes.add(node);
    }
    this.scheduleTimeout(() => {
      for (const node of tracked) {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
        this.activeNarrativeTypewriterNodes.delete(node);
      }
    }, 90);
  }

  public dispose() {
    this.disposed = true;
    for (const id of this.pendingTimeouts) {
      if (typeof window !== 'undefined') {
        window.clearTimeout(id);
      } else {
        clearTimeout(id);
      }
    }
    this.pendingTimeouts.clear();
    this.pinkNoiseCache.clear();
    this.stormNoiseCache.clear();
    this.sfxCooldownMap.clear();
    this.activeAnimalVoices = 0;

    this.stopNarrativeTypewriterAudio();
    for (const n of this.activeNarrativeTypewriterNodes) {
      this.stopAndDisconnect(n);
    }
    this.activeNarrativeTypewriterNodes.clear();
    this.stopAndDisconnect(this.narrativeTypewriterBus);
    this.narrativeTypewriterBus = null;
    this.narrativeTypewriterNoiseBuffer = null;

    this.stopJumpscareScreamCry();
    this.stopAndDisconnect(this.droneOsc);
    this.droneOsc = null;
    this.stopAndDisconnect(this.droneGain);
    this.droneGain = null;

    this.stopAndDisconnect(this.windSource);
    this.windSource = null;
    this.stopAndDisconnect(this.windLfo);
    this.windLfo = null;
    this.stopAndDisconnect(this.windGain);
    this.windGain = null;

    this.stopAndDisconnect(this.wingNoiseSource);
    this.wingNoiseSource = null;
    this.wingBeatNoiseBuffer = null;
    this.stopAndDisconnect(this.wingNoiseFilter);
    this.wingNoiseFilter = null;
    this.stopAndDisconnect(this.wingNoiseGain);
    this.wingNoiseGain = null;
    this.stopAndDisconnect(this.wingLfoOsc);
    this.wingLfoOsc = null;
    this.stopAndDisconnect(this.wingLfoGain);
    this.wingLfoGain = null;
    this.stopAndDisconnect(this.wingFilter);
    this.wingFilter = null;
    this.stopAndDisconnect(this.wingGain);
    this.wingGain = null;
    this.stopAndDisconnect(this.wingPanner);
    this.wingPanner = null;
    this.stopAndDisconnect(this.wingFallbackStereoPanner);
    this.wingFallbackStereoPanner = null;
    this.stopAndDisconnect(this.wingFallbackDistGain);
    this.wingFallbackDistGain = null;

    this.stopAndDisconnect(this.flightWindSource);
    this.flightWindSource = null;
    this.stopAndDisconnect(this.flightWindFilter);
    this.flightWindFilter = null;
    this.stopAndDisconnect(this.flightWindSmoothFilter);
    this.flightWindSmoothFilter = null;
    this.stopAndDisconnect(this.flightWindPanner);
    this.flightWindPanner = null;
    this.stopAndDisconnect(this.flightWindGain);
    this.flightWindGain = null;

    this.stopAndDisconnect(this.rainLightSource);
    this.rainLightSource = null;
    this.stopAndDisconnect(this.rainLightFilter);
    this.rainLightFilter = null;
    this.stopAndDisconnect(this.rainLightGain);
    this.rainLightGain = null;

    this.stopAndDisconnect(this.rainHeavySource);
    this.rainHeavySource = null;
    this.stopAndDisconnect(this.rainHeavyFilter);
    this.rainHeavyFilter = null;
    this.stopAndDisconnect(this.rainHeavyGain);
    this.rainHeavyGain = null;

    this.stopAndDisconnect(this.hearthSource);
    this.hearthSource = null;
    this.stopAndDisconnect(this.hearthFilter);
    this.hearthFilter = null;
    this.stopAndDisconnect(this.hearthGain);
    this.hearthGain = null;
    this.stopAndDisconnect(this.hearthPanner);
    this.hearthPanner = null;
    this.stopAndDisconnect(this.hearthFallbackDistGain);
    this.hearthFallbackDistGain = null;
    this.stopAndDisconnect(this.hearthFallbackStereoPanner);
    this.hearthFallbackStereoPanner = null;

    this.stopJumpscareScreamCry();
    this.stopNightSuspenseAudio();
    this.stopAndDisconnect(this.suspenseBus);
    this.suspenseBus = null;
    this.stopAndDisconnect(this.sfxBus);
    this.sfxBus = null;
    this.stopAndDisconnect(this.ambienceBus);
    this.ambienceBus = null;
    this.stopAndDisconnect(this.voicesBus);
    this.voicesBus = null;
    this.stopAndDisconnect(this.masterBus);
    this.masterBus = null;
    this.stopAndDisconnect(this.masterCompressor);
    this.masterCompressor = null;

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
