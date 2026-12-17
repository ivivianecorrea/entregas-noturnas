import type { SeasonBlendState } from './seasons';
import type { SeasonId, TimePhase } from './types';

export interface AtmosphereState {
  phase: TimePhase;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  sunColorHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  lanternWarmth: number;
  starAlpha: number;
  sunElevationRad: number;
  isDragonflyReady: boolean;
  canSleep: boolean;
  nightBlueFogFactor: number;
}

export const START_HOUR = 13.5; // 13:30 - Inicio da Tarde
export const DUSK_HOUR = 17.5; // 17:30 - Anoitecer
export const REST_TO_DUSK_HOUR = 17.75; // 17:45 - Horário após descansar do dia para o anoitecer
export const NIGHT_HOUR = 19.5; // 19:30 - Noite
export const DAWN_HOUR = 3.0; // 03:00 - Madrugada
export const DAY_HOURS = 24;

// 1 game hour = 52 real seconds -> supports 1.5-2.5 min winding routes comfortably within nightfall
export const GAME_HOURS_PER_SECOND = 1 / 52;

export function normalizeHour(hour: number): number {
  const mod = hour % DAY_HOURS;
  return mod < 0 ? mod + DAY_HOURS : mod;
}

export function getTimePhase(hourFloat: number): TimePhase {
  const h = normalizeHour(hourFloat);
  if (h >= 5.5 && h < 12.0) return 'Manhã';
  if (h >= 12.0 && h < 17.5) return 'Tarde';
  if (h >= 17.5 && h < 19.5) return 'Anoitecer';
  if (h >= 19.5 || h < 3.0) return 'Noite';
  return 'Madrugada';
}

export function formatClock(hourFloat: number): string {
  const h = normalizeHour(hourFloat);
  const wholeHours = Math.floor(h);
  const minutes = Math.floor((h - wholeHours) * 60);
  return `${String(wholeHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function isNightPeriod(hourFloat: number): boolean {
  const phase = getTimePhase(hourFloat);
  return phase === 'Anoitecer' || phase === 'Noite' || phase === 'Madrugada';
}

export function isDragonflyFlightWindow(hourFloat: number): boolean {
  return isNightPeriod(hourFloat);
}

export function canPlayerSleep(hourFloat: number): boolean {
  const h = normalizeHour(hourFloat);
  // Late night or early morning (22:00 through 08:00)
  return h >= 22.0 || h < 8.0;
}

export function computeBedTransition(hourFloat: number): {
  kind: 'to_night' | 'to_next_day';
  nextHourFloat: number;
} {
  if (!isNightPeriod(hourFloat)) {
    return {
      kind: 'to_night',
      nextHourFloat: REST_TO_DUSK_HOUR,
    };
  }
  return {
    kind: 'to_next_day',
    nextHourFloat: START_HOUR,
  };
}

function lerpColorHex(hexA: number, hexB: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(rA + (rB - rA) * clamped);
  const g = Math.round(gA + (gB - gA) * clamped);
  const b = Math.round(bA + (bB - bA) * clamped);
  return (r << 16) | (g << 8) | b;
}

function lerp(a: number, b: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return a + (b - a) * c;
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Fator [0..1] da neblina azulada noturna controlada exclusivamente pelo ciclo dia/noite:
 * - Dia e Tarde (07:30–17:00): 0 (completamente desativada, preservando atmosfera normal)
 * - Anoitecer (17:00–18:00): transição suave até 1 (inclui dormir na cama com [E] para 17:45)
 * - Noite (18:00–04:30): 1 (neblina azulada ativa em toda a floresta)
 * - Amanhecer (04:30–07:30): dissipação suave de volta para 0
 */
export function computeNightBlueFogFactor(hourFloat: number): number {
  const h = normalizeHour(hourFloat);
  if (h >= 7.5 && h < 17.0) return 0;
  if (h >= 17.0 && h < 18.0) return smoothstep01(h - 17.0);
  if (h >= 18.0 || h < 4.5) return 1;
  return 1 - smoothstep01((h - 4.5) / 3.0);
}

interface PhasePalette {
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  sunColorHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  lanternWarmth: number;
  starAlpha: number;
}

// Paletas do ciclo dia/noite: dia/tarde limpos e dourados; anoitecer/noite/madrugada assumem a neblina azulada automática na floresta
const TARDE_PALETTE: PhasePalette = {
  skyHex: 0x695443,
  fogHex: 0x735b46,
  fogDensity: 0.019,
  fogNear: 15,
  fogFar: 62,
  sunColorHex: 0xffc673,
  sunIntensity: 1.5,
  hemiSkyHex: 0xb8966e,
  hemiGroundHex: 0x2f3b26,
  hemiIntensity: 0.72,
  lanternWarmth: 0.65,
  starAlpha: 0.0,
};

const ANOITECER_PALETTE: PhasePalette = {
  skyHex: 0x131730,
  fogHex: 0x202745,
  fogDensity: 0.058,
  fogNear: 4.5,
  fogFar: 22.5,
  sunColorHex: 0x995343,
  sunIntensity: 0.24,
  hemiSkyHex: 0x2a2247,
  hemiGroundHex: 0x0d1411,
  hemiIntensity: 0.2,
  lanternWarmth: 1.25,
  starAlpha: 0.55,
};

const NOITE_PALETTE: PhasePalette = {
  skyHex: 0x111730,
  fogHex: 0x222947,
  fogDensity: 0.082,
  fogNear: 3.4,
  fogFar: 19.0,
  sunColorHex: 0x1a2440,
  sunIntensity: 0.04,
  hemiSkyHex: 0x0a0f21,
  hemiGroundHex: 0x030607,
  hemiIntensity: 0.055,
  lanternWarmth: 1.55,
  starAlpha: 1.0,
};

const MADRUGADA_PALETTE: PhasePalette = {
  skyHex: 0x151c38,
  fogHex: 0x202847,
  fogDensity: 0.072,
  fogNear: 3.8,
  fogFar: 21.5,
  sunColorHex: 0x3b4d78,
  sunIntensity: 0.14,
  hemiSkyHex: 0x182342,
  hemiGroundHex: 0x091210,
  hemiIntensity: 0.14,
  lanternWarmth: 1.35,
  starAlpha: 0.7,
};

function blendPalette(a: PhasePalette, b: PhasePalette, t: number): PhasePalette {
  return {
    skyHex: lerpColorHex(a.skyHex, b.skyHex, t),
    fogHex: lerpColorHex(a.fogHex, b.fogHex, t),
    fogDensity: lerp(a.fogDensity, b.fogDensity, t),
    fogNear: lerp(a.fogNear, b.fogNear, t),
    fogFar: lerp(a.fogFar, b.fogFar, t),
    sunColorHex: lerpColorHex(a.sunColorHex, b.sunColorHex, t),
    sunIntensity: lerp(a.sunIntensity, b.sunIntensity, t),
    hemiSkyHex: lerpColorHex(a.hemiSkyHex, b.hemiSkyHex, t),
    hemiGroundHex: lerpColorHex(a.hemiGroundHex, b.hemiGroundHex, t),
    hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, t),
    lanternWarmth: lerp(a.lanternWarmth, b.lanternWarmth, t),
    starAlpha: lerp(a.starAlpha, b.starAlpha, t),
  };
}

interface SeasonalAtmoMod {
  daySkyTint: number;
  dayFogTint: number;
  nightSkyTint: number;
  nightFogTint: number;
  sunTint: number;
  hemiSkyTint: number;
  hemiGroundTint: number;
  tintBlendDay: number;
  tintBlendNight: number;
  fogDensityMult: number;
  sunIntensityMult: number;
  hemiIntensityMult: number;
}

const SEASON_ATMO_MODS: Record<SeasonId, SeasonalAtmoMod> = {
  spring: {
    daySkyTint: 0x7a908a,
    dayFogTint: 0x899990,
    nightSkyTint: 0x162138,
    nightFogTint: 0x24304c,
    sunTint: 0xffe4aa,
    hemiSkyTint: 0xc2d4c2,
    hemiGroundTint: 0x3b4d2e,
    tintBlendDay: 0.24,
    tintBlendNight: 0.2,
    fogDensityMult: 1.06,
    sunIntensityMult: 0.96,
    hemiIntensityMult: 1.04,
  },
  summer: {
    daySkyTint: 0x8a6d4b,
    dayFogTint: 0x947552,
    nightSkyTint: 0x131936,
    nightFogTint: 0x22294a,
    sunTint: 0xffcf70,
    hemiSkyTint: 0xd9b37a,
    hemiGroundTint: 0x334022,
    tintBlendDay: 0.36,
    tintBlendNight: 0.14,
    fogDensityMult: 0.9,
    sunIntensityMult: 1.14,
    hemiIntensityMult: 1.08,
  },
  autumn: {
    daySkyTint: 0x785540,
    dayFogTint: 0x875f44,
    nightSkyTint: 0x191830,
    nightFogTint: 0x2a2442,
    sunTint: 0xff9f52,
    hemiSkyTint: 0xc98b5b,
    hemiGroundTint: 0x47331e,
    tintBlendDay: 0.48,
    tintBlendNight: 0.25,
    fogDensityMult: 1.08,
    sunIntensityMult: 0.94,
    hemiIntensityMult: 0.98,
  },
  winter: {
    daySkyTint: 0x8b9eb8,
    dayFogTint: 0xa2b3cb,
    nightSkyTint: 0x182544,
    nightFogTint: 0x2a3b61,
    sunTint: 0xdce8ff,
    hemiSkyTint: 0xb6cae6,
    hemiGroundTint: 0x62738c,
    tintBlendDay: 0.68,
    tintBlendNight: 0.5,
    fogDensityMult: 1.14,
    sunIntensityMult: 0.84,
    hemiIntensityMult: 1.32,
  },
};

function applySeasonalPaletteMod(
  pal: PhasePalette,
  seasonOrState: SeasonId | SeasonBlendState,
  nightFactor: number
): PhasePalette {
  const weights =
    typeof seasonOrState === 'string'
      ? {
          spring: seasonOrState === 'spring' ? 1 : 0,
          summer: seasonOrState === 'summer' ? 1 : 0,
          autumn: seasonOrState === 'autumn' ? 1 : 0,
          winter: seasonOrState === 'winter' ? 1 : 0,
        }
      : seasonOrState.weights;

  let out = { ...pal };
  const entries: Array<[SeasonId, number]> = [
    ['spring', weights.spring],
    ['summer', weights.summer],
    ['autumn', weights.autumn],
    ['winter', weights.winter],
  ];

  // Weighted accumulate scalar multipliers and progressive color blends
  let fogDensityMult = 0;
  let sunIntensityMult = 0;
  let hemiIntensityMult = 0;

  for (const [id, w] of entries) {
    if (w <= 0.001) continue;
    const mod = SEASON_ATMO_MODS[id];
    fogDensityMult += mod.fogDensityMult * w;
    sunIntensityMult += mod.sunIntensityMult * w;
    hemiIntensityMult += mod.hemiIntensityMult * w;

    const skyTarget = lerpColorHex(mod.daySkyTint, mod.nightSkyTint, nightFactor);
    const fogTarget = lerpColorHex(mod.dayFogTint, mod.nightFogTint, nightFactor);
    const skyBlend = lerp(mod.tintBlendDay, mod.tintBlendNight, nightFactor) * w;

    out.skyHex = lerpColorHex(out.skyHex, skyTarget, skyBlend);
    out.fogHex = lerpColorHex(out.fogHex, fogTarget, skyBlend);
    out.sunColorHex = lerpColorHex(out.sunColorHex, mod.sunTint, (1 - nightFactor * 0.7) * 0.52 * w);
    out.hemiSkyHex = lerpColorHex(out.hemiSkyHex, mod.hemiSkyTint, (1 - nightFactor * 0.55) * 0.5 * w);
    out.hemiGroundHex = lerpColorHex(out.hemiGroundHex, mod.hemiGroundTint, 0.55 * w);
  }

  out.fogDensity *= fogDensityMult || 1;
  out.sunIntensity *= sunIntensityMult || 1;
  out.hemiIntensity *= hemiIntensityMult || 1;
  return out;
}

export function computeAtmosphere(
  hourFloat: number,
  seasonOrState?: SeasonId | SeasonBlendState
): AtmosphereState {
  const h = normalizeHour(hourFloat);
  const phase = getTimePhase(h);

  const nightBlueFogFactor = computeNightBlueFogFactor(h);

  let pal: PhasePalette;
  if (h >= 7.5 && h < 17.0) {
    pal = TARDE_PALETTE;
  } else if (h >= 17.0 && h < 18.5) {
    pal = blendPalette(TARDE_PALETTE, ANOITECER_PALETTE, smoothstep01((h - 17.0) / 1.5));
  } else if (h >= 18.5 && h < 20.5) {
    pal = blendPalette(ANOITECER_PALETTE, NOITE_PALETTE, smoothstep01((h - 18.5) / 2.0));
  } else if (h >= 20.5 || h < 2.5) {
    pal = NOITE_PALETTE;
  } else if (h >= 2.5 && h < 5.5) {
    pal = blendPalette(NOITE_PALETTE, MADRUGADA_PALETTE, smoothstep01((h - 2.5) / 3.0));
  } else {
    pal = blendPalette(MADRUGADA_PALETTE, TARDE_PALETTE, smoothstep01((h - 5.5) / 2.0));
  }

  if (seasonOrState) {
    pal = applySeasonalPaletteMod(pal, seasonOrState, nightBlueFogFactor);
  }

  // Sun/moon elevation angle across 24h cycle
  const sunElevationRad = ((h - 6) / 24) * Math.PI * 2;

  return {
    phase,
    ...pal,
    sunElevationRad,
    isDragonflyReady: isDragonflyFlightWindow(h),
    canSleep: canPlayerSleep(h),
    nightBlueFogFactor,
  };
}

export function advanceGameHour(hourFloat: number, dtSeconds: number, rate = GAME_HOURS_PER_SECOND): {
  hourFloat: number;
  wrappedDay: boolean;
} {
  const prev = normalizeHour(hourFloat);
  const nextRaw = prev + dtSeconds * rate;
  const wrappedDay = nextRaw >= DAY_HOURS;
  return {
    hourFloat: normalizeHour(nextRaw),
    wrappedDay,
  };
}

export interface CelestialSkyPositions {
  sunPos: { x: number; y: number; z: number };
  moonPos: { x: number; y: number; z: number };
  sunVisible: boolean;
  moonVisible: boolean;
  sunlightFactor: number;
}

export function computeCelestialSkyPositions(
  hourFloat: number,
  orbitRadius = 122
): CelestialSkyPositions {
  const h = normalizeHour(hourFloat);
  const sunAngle = ((h - 6) / 24) * Math.PI * 2;
  const moonAngle = sunAngle + Math.PI;
  const orbitalTilt = 0.36;
  const cosTilt = Math.cos(orbitalTilt);
  const sinTilt = Math.sin(orbitalTilt);

  const sunPos = {
    x: Math.cos(sunAngle) * orbitRadius,
    y: Math.sin(sunAngle) * cosTilt * orbitRadius,
    z: -Math.sin(sunAngle) * sinTilt * orbitRadius,
  };
  const moonPos = {
    x: Math.cos(moonAngle) * orbitRadius,
    y: Math.sin(moonAngle) * cosTilt * orbitRadius,
    z: -Math.sin(moonAngle) * sinTilt * orbitRadius,
  };

  const sunlightFactor = Math.max(0, Math.min(1, (Math.sin(sunAngle) + 0.05) / 0.35));

  return {
    sunPos,
    moonPos,
    sunVisible: sunPos.y > -10,
    moonVisible: moonPos.y > -10,
    sunlightFactor,
  };
}

export interface CabinLightingProfile {
  cabinLampIntensity: number;
  sunIntensity: number;
  hemiIntensity: number;
  allowExteriorWorldLights: boolean;
}

export interface CabinLightDayNightBalance {
  nightFactor: number;
  artificialWarmBoost: number;
  windowNaturalFactor: number;
}

/**
 * Computes smooth day/night weighting for cabin interior light sources so
 * daytime favors crisp window daylight while night highlights warm hearth,
 * candles, and central lamp contrast without blowing out surfaces.
 */
export function computeCabinLightDayNightBalance(
  hourFloat: number,
  rainIntensity = 0
): CabinLightDayNightBalance {
  const h = normalizeHour(hourFloat);
  const rain = Math.max(0, Math.min(1, rainIntensity));

  let nightFactor = 0;
  if (h >= 20.0 || h < 5.0) {
    nightFactor = 1;
  } else if (h >= 16.5 && h < 20.0) {
    nightFactor = smoothstep01((h - 16.5) / 3.5);
  } else if (h >= 5.0 && h < 8.2) {
    nightFactor = 1 - smoothstep01((h - 5.0) / 3.2);
  }

  const artificialWarmBoost = lerp(0.86, 1.18, nightFactor) * (1 + rain * 0.08 * (1 - nightFactor));
  const windowNaturalFactor = lerp(1.0, 0.42, nightFactor) * (1 - rain * 0.32);

  return {
    nightFactor,
    artificialWarmBoost,
    windowNaturalFactor,
  };
}

export function computeCabinLightingProfile(
  isInsideCabin: boolean,
  atmoSunIntensity: number,
  atmoHemiIntensity: number,
  stormIntensity = 0,
  cabinLampOn = true
): CabinLightingProfile {
  if (!isInsideCabin) {
    return {
      cabinLampIntensity: cabinLampOn ? 2.4 : 0.32,
      sunIntensity: atmoSunIntensity,
      hemiIntensity: atmoHemiIntensity,
      allowExteriorWorldLights: true,
    };
  }

  // Inside cabin: keep daytime sun/hemi gentle so roofed interior avoids flat washout,
  // while night relies on localized central lamp, hearth, candles, and moonlit windows.
  const hasDaySunlight = atmoSunIntensity > 0.25 && stormIntensity < 0.85;
  return {
    cabinLampIntensity: cabinLampOn ? 2.38 : 0,
    sunIntensity: hasDaySunlight ? atmoSunIntensity * 0.2 : 0,
    hemiIntensity: hasDaySunlight ? atmoHemiIntensity * 0.26 : 0,
    allowExteriorWorldLights: false,
  };
}

export interface CabinWindowAppearance {
  glassColorHex: number;
  glassEmissiveHex: number;
  glassEmissiveIntensity: number;
  bounceColorHex: number;
  bounceIntensity: number;
  beamColorHex: number;
  beamOpacity: number;
}

export function computeCabinWindowAppearance(
  hourFloat: number,
  rainIntensity: number,
  curtainsOpen: boolean,
  lightningFlash = 0
): CabinWindowAppearance {
  const h = normalizeHour(hourFloat);
  const r = Math.max(0, Math.min(1, rainIntensity));
  const flash = Math.max(0, Math.min(1, lightningFlash));

  let glassColorHex = 0xffe4ad;
  let glassEmissiveHex = 0xf0b264;
  let glassEmissiveIntensity = 0.9;
  let bounceColorHex = 0xffd594;
  let bounceIntensity = 0.85;
  let beamColorHex = 0xffe6ad;
  let beamOpacity = 0.24;

  if (h >= 12.0 && h < 16.5) {
    // Crisp warm afternoon daylight streaming in through windows
    glassColorHex = 0xfff0c8;
    glassEmissiveHex = 0xf5c878;
    glassEmissiveIntensity = 0.96;
    bounceColorHex = 0xffe0a6;
    bounceIntensity = 0.92;
    beamColorHex = 0xffe9b8;
    beamOpacity = 0.26;
  } else if (h >= 16.5 && h < 18.8) {
    // Golden sunset blending into twilight indigo
    const t = (h - 16.5) / 2.3;
    glassColorHex = lerpColorHex(0xffbe73, 0x62508c, t);
    glassEmissiveHex = lerpColorHex(0xff843b, 0x3b3069, t);
    glassEmissiveIntensity = lerp(1.02, 0.58, t);
    bounceColorHex = lerpColorHex(0xff9d4f, 0x5d629c, t);
    bounceIntensity = lerp(0.95, 0.46, t);
    beamColorHex = lerpColorHex(0xffa85c, 0x6872b8, t);
    beamOpacity = lerp(0.28, 0.14, t);
  } else if (h >= 18.8 || h < 5.2) {
    // Deep moonlit night blue outside the windows (contrasts richly with warm hearth & candles)
    glassColorHex = 0x2c4885;
    glassEmissiveHex = 0x1a3166;
    glassEmissiveIntensity = 0.56;
    bounceColorHex = 0x4f76cc;
    bounceIntensity = 0.42;
    beamColorHex = 0x638ae0;
    beamOpacity = 0.13;
  } else {
    // Dawn / morning awakening (5.2..12.0)
    const t = (h - 5.2) / 6.8;
    glassColorHex = lerpColorHex(0x52699c, 0xffe8b5, t);
    glassEmissiveHex = lerpColorHex(0x324778, 0xefb76b, t);
    glassEmissiveIntensity = lerp(0.56, 0.92, t);
    bounceColorHex = lerpColorHex(0x738cc2, 0xffd999, t);
    bounceIntensity = lerp(0.45, 0.86, t);
    beamColorHex = lerpColorHex(0x88a1d8, 0xffe4ad, t);
    beamOpacity = lerp(0.15, 0.24, t);
  }

  if (r > 0.05) {
    glassColorHex = lerpColorHex(glassColorHex, 0x2c3e61, r * 0.62);
    glassEmissiveHex = lerpColorHex(glassEmissiveHex, 0x1a2a47, r * 0.68);
    glassEmissiveIntensity *= 1 - r * 0.36;
    bounceColorHex = lerpColorHex(bounceColorHex, 0x4d6899, r * 0.6);
    bounceIntensity *= 1 - r * 0.38;
    beamColorHex = lerpColorHex(beamColorHex, 0x5c79ab, r * 0.65);
    beamOpacity *= 1 - r * 0.45;
  }

  if (flash > 0.01) {
    glassColorHex = lerpColorHex(glassColorHex, 0xd4e8ff, Math.min(0.88, flash * 0.88));
    glassEmissiveHex = lerpColorHex(glassEmissiveHex, 0xa8cbff, Math.min(0.92, flash * 0.92));
    glassEmissiveIntensity += flash * 1.15;
    bounceColorHex = lerpColorHex(bounceColorHex, 0xc2dcff, Math.min(0.88, flash * 0.88));
    bounceIntensity += flash * 0.95;
    beamColorHex = lerpColorHex(beamColorHex, 0xd8ebff, Math.min(0.9, flash * 0.9));
    beamOpacity = Math.min(0.62, beamOpacity + flash * 0.34);
  }

  if (!curtainsOpen) {
    // Closed curtains filter outside light softly into a warm dim curtain tint
    glassEmissiveIntensity *= 0.22;
    bounceIntensity *= 0.12;
    beamOpacity *= 0.06;
  }

  return {
    glassColorHex,
    glassEmissiveHex,
    glassEmissiveIntensity,
    bounceColorHex,
    bounceIntensity,
    beamColorHex,
    beamOpacity,
  };
}



