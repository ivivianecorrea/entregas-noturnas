import type { GameLanguage } from './i18n';
import type { WeatherKind } from './types';

export interface WeatherState {
  kind: WeatherKind;
  targetKind: WeatherKind;
  rainIntensity: number; // 0..1 smooth current intensity
  phaseTimer: number; // seconds remaining in current weather phase
  lightningCooldown: number; // seconds until next lightning check/strike
  nearLightningCooldown: number; // enforces spacing between close strikes
  wasMountedAtNight: boolean;
  lastPeriod?: 'day' | 'night' | null;
  periodRolled?: boolean;
  postRainCooldown?: number;
  consecutiveRainyNights?: number;
  consecutiveRainyDays?: number;
}

export interface WeatherStepInput {
  isNight: boolean;
  isMounted: boolean;
}

export interface LightningStrikeEvent {
  kind: 'distant' | 'near';
  azimuthRad: number; // world angle around player
  distance: number; // meters from player
  thunderDelay: number; // seconds until thunderclap arrives
  peakIntensity: number; // 0..1 flash brightness
}

export interface WeatherStepResult {
  lightningEvents: LightningStrikeEvent[];
  transitionedTo: WeatherKind | null;
}

export const DAY_RAIN_PROBABILITY = 0.16;
export const NIGHT_RAIN_PROBABILITY = 0.4;
export const NIGHT_CONSECUTIVE_RAIN_PROBABILITY = 0.2;
export const NORMAL_RAIN_SHARE = 0.78;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function createInitialWeatherState(): WeatherState {
  return {
    kind: 'clear',
    targetKind: 'clear',
    rainIntensity: 0,
    phaseTimer: 32,
    lightningCooldown: 6,
    nearLightningCooldown: 10,
    wasMountedAtNight: false,
    lastPeriod: null,
    periodRolled: false,
    postRainCooldown: 0,
    consecutiveRainyNights: 0,
    consecutiveRainyDays: 0,
  };
}

/**
 * Resets active weather for a brand-new morning while preserving multi-day rain streak history
 * so dry/clear days and nights naturally interleave between rainstorms.
 */
export function resetWeatherForNewDay(
  prev?: WeatherState | null,
  rng: () => number = Math.random
): WeatherState {
  const next = createInitialWeatherState();
  next.phaseTimer = 30 + rng() * 35;
  if (prev) {
    next.consecutiveRainyNights = prev.consecutiveRainyNights ?? 0;
    next.consecutiveRainyDays = prev.consecutiveRainyDays ?? 0;
  }
  return next;
}

/**
 * Transitions weather cleanly when the player rests in bed from daytime until dusk.
 */
export function prepareWeatherForBedToNight(
  state: WeatherState,
  rng: () => number = Math.random
): void {
  state.kind = 'clear';
  state.targetKind = 'clear';
  state.rainIntensity = 0;
  state.lastPeriod = 'night';
  state.periodRolled = false;
  state.postRainCooldown = 0;
  state.phaseTimer = 10 + rng() * 18;
  state.wasMountedAtNight = false;
}

export function getTargetRainIntensity(kind: WeatherKind): number {
  if (kind === 'heavy_rain') return 1.0;
  if (kind === 'light_rain') return 0.42;
  return 0.0;
}

export interface RainExposureModifiers {
  isRainingOutdoors: boolean;
  isExposed: boolean;
  walkSpeedMult: number;
  lanternDrainMult: number;
  soakedIntensity: number;
}

/**
 * Computes rain penalties on foot/lantern when unprotected vs. wearing the yellow raincoat.
 */
export function computeRainExposureModifiers(
  rainIntensity: number,
  isInsideCabin: boolean,
  wearingRaincoat: boolean
): RainExposureModifiers {
  const intensity = clamp(rainIntensity, 0, 1);
  const isRainingOutdoors = !isInsideCabin && intensity >= 0.15;
  const isExposed = isRainingOutdoors && !wearingRaincoat;

  if (!isExposed) {
    return {
      isRainingOutdoors,
      isExposed: false,
      walkSpeedMult: 1,
      lanternDrainMult: 1,
      soakedIntensity: 0,
    };
  }

  return {
    isRainingOutdoors: true,
    isExposed: true,
    walkSpeedMult: Number((1 - (0.14 + 0.1 * intensity)).toFixed(3)),
    lanternDrainMult: Number((1 + (0.25 + 0.25 * intensity)).toFixed(3)),
    soakedIntensity: Number(Math.min(1, 0.35 + intensity * 0.65).toFixed(3)),
  };
}

export const COLD_EXPOSURE_THRESHOLD = 100;
export const COLD_WALK_SPEED_MULT = 0.9;
export const COLD_STAMINA_REGEN_MULT = 0.85;
export const COLD_DURATION_NIGHTS = 3;
export const COLD_MAX_HEALTH_MULT = 0.75;
export const COLD_MAX_STAMINA_MULT = 0.75;
export const SNEEZE_MIN_INTERVAL_SEC = 25;
export const SNEEZE_MAX_INTERVAL_SEC = 45;
export const COLD_WAKEUP_TOAST =
  'Você pegou um resfriado! Vida e energia reduzidas por 3 noites até curar ou tomar Chá Quente [H].';

export function getColdWakeupToast(lang: GameLanguage = 'pt-BR'): string {
  return lang === 'en'
    ? 'You caught a cold! Max health and stamina are reduced for 3 nights until cured or healed with Hot Tea [H].'
    : COLD_WAKEUP_TOAST;
}

export function getEffectiveColdMaxHealth(baseMaxHealth: number, hasCold: boolean): number {
  const safeBase = Math.max(1, Math.round(baseMaxHealth));
  return hasCold ? Math.max(1, Math.round(safeBase * COLD_MAX_HEALTH_MULT)) : safeBase;
}

export function getEffectiveColdMaxStamina(baseMaxStamina: number, hasCold: boolean): number {
  const safeBase = Math.max(1, Math.round(baseMaxStamina));
  return hasCold ? Math.max(1, Math.round(safeBase * COLD_MAX_STAMINA_MULT)) : safeBase;
}

export interface ColdExposureState {
  exposure: number; // 0..100 accumulated dampness & chill
  pendingCold: boolean; // threshold crossed; cold activates next day / dawn
  hasCold: boolean; // active cold on the following days
  coldNightsRemaining?: number; // nights remaining until untreated cold heals itself (starts at 3)
}

export interface ColdExposureStepInput {
  rainIntensity: number;
  isInsideCabin: boolean;
  wearingRaincoat: boolean;
  wearingMushroomCoat?: boolean;
  coldImmune?: boolean;
  cabinHearthLit?: boolean;
  isNight?: boolean;
}

export interface ColdExposureStepResult {
  justCrossedThreshold: boolean;
  ratePerSec: number;
}

export function createInitialColdExposureState(): ColdExposureState {
  return {
    exposure: 0,
    pendingCold: false,
    hasCold: false,
    coldNightsRemaining: 0,
  };
}

export function rollNextSneezeDelay(rng: () => number = Math.random): number {
  const t = clamp(rng(), 0, 1);
  return SNEEZE_MIN_INTERVAL_SEC + t * (SNEEZE_MAX_INTERVAL_SEC - SNEEZE_MIN_INTERVAL_SEC);
}

/**
 * Updates cold & dampness exposure from rain and unheated cabin:
 * - Unprotected outdoors in rain: accumulates quickly (~37–48s to reach threshold).
 * - With yellow raincoat outdoors in rain: slows buildup ~10x to protect normal outings,
 *   yet prolonged/all-night exposure still reaches the threshold.
 * - Inside cabin with hearth extinguished (`cabinHearthLit === false`): player feels cold indoors and chill builds.
 * - Inside warm cabin or after rain stops: gradually decays if threshold has not been crossed yet.
 */
export function stepRainColdExposure(
  state: ColdExposureState,
  input: ColdExposureStepInput,
  dt: number
): ColdExposureStepResult {
  const safeDt = Math.max(0, Math.min(dt, 0.25));
  const intensity = clamp(input.rainIntensity, 0, 1);
  const rainingOutdoors = !input.isInsideCabin && intensity >= 0.15;
  const coldUnheatedCabin = input.isInsideCabin && input.cabinHearthLit === false;

  if (input.coldImmune || input.wearingMushroomCoat) {
    if (state.pendingCold) {
      state.exposure = COLD_EXPOSURE_THRESHOLD;
      return {
        justCrossedThreshold: false,
        ratePerSec: 0,
      };
    }
    const prevExp = state.exposure;
    const warmDecay = input.coldImmune ? 3.5 : 2.6;
    state.exposure = clamp(state.exposure - warmDecay * safeDt, 0, COLD_EXPOSURE_THRESHOLD);
    return {
      justCrossedThreshold: false,
      ratePerSec: state.exposure < prevExp ? -warmDecay : 0,
    };
  }

  if (rainingOutdoors) {
    const rate = input.wearingRaincoat
      ? 0.16 + 0.12 * intensity
      : 1.6 + 1.1 * intensity;
    const prevPending = state.pendingCold;
    state.exposure = clamp(state.exposure + rate * safeDt, 0, COLD_EXPOSURE_THRESHOLD);
    if (state.exposure >= COLD_EXPOSURE_THRESHOLD) {
      state.pendingCold = true;
    }
    return {
      justCrossedThreshold: !prevPending && state.pendingCold,
      ratePerSec: rate,
    };
  }

  if (coldUnheatedCabin) {
    const rate = input.isNight ? 1.45 : 0.95;
    const prevPending = state.pendingCold;
    state.exposure = clamp(state.exposure + rate * safeDt, 0, COLD_EXPOSURE_THRESHOLD);
    if (state.exposure >= COLD_EXPOSURE_THRESHOLD) {
      state.pendingCold = true;
    }
    return {
      justCrossedThreshold: !prevPending && state.pendingCold,
      ratePerSec: rate,
    };
  }

  // Once the cold threshold is locked in for tomorrow, it no longer decays by simply drying off.
  if (state.pendingCold) {
    state.exposure = COLD_EXPOSURE_THRESHOLD;
    return {
      justCrossedThreshold: false,
      ratePerSec: 0,
    };
  }

  const decayRate = input.isInsideCabin
    ? intensity >= 0.15
      ? 3.2
      : 4.2
    : 1.6;
  state.exposure = clamp(state.exposure - decayRate * safeDt, 0, COLD_EXPOSURE_THRESHOLD);
  return {
    justCrossedThreshold: false,
    ratePerSec: -decayRate,
  };
}

export function resolveDayTransitionCold(state: ColdExposureState): {
  hasCold: boolean;
  becameCold: boolean;
  recovered: boolean;
  coldNightsRemaining: number;
} {
  if (state.pendingCold) {
    state.hasCold = true;
    state.pendingCold = false;
    state.exposure = 0;
    state.coldNightsRemaining = COLD_DURATION_NIGHTS;
    return {
      hasCold: true,
      becameCold: true,
      recovered: false,
      coldNightsRemaining: COLD_DURATION_NIGHTS,
    };
  }
  if (state.hasCold) {
    const prevNights =
      typeof state.coldNightsRemaining === 'number' && Number.isFinite(state.coldNightsRemaining) && state.coldNightsRemaining > 0
        ? Math.floor(state.coldNightsRemaining)
        : 1;
    const remaining = Math.max(0, prevNights - 1);
    state.exposure = 0;
    if (remaining > 0) {
      state.hasCold = true;
      state.coldNightsRemaining = remaining;
      return {
        hasCold: true,
        becameCold: false,
        recovered: false,
        coldNightsRemaining: remaining,
      };
    }
    state.hasCold = false;
    state.coldNightsRemaining = 0;
    return {
      hasCold: false,
      becameCold: false,
      recovered: true,
      coldNightsRemaining: 0,
    };
  }
  state.hasCold = false;
  state.coldNightsRemaining = 0;
  state.exposure = 0;
  return {
    hasCold: false,
    becameCold: false,
    recovered: false,
    coldNightsRemaining: 0,
  };
}

export const COLD_STATE_KEY = 'vespera_cold_state_v1';

export interface PersistedColdState {
  exposure: number;
  pendingCold: boolean;
  hasCold: boolean;
  coldNightsRemaining?: number;
  sneezeCooldown: number;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export function savePersistedColdState(
  state: ColdExposureState,
  sneezeCooldown: number,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    const payload: PersistedColdState = {
      exposure: Number(clamp(state.exposure, 0, COLD_EXPOSURE_THRESHOLD).toFixed(2)),
      pendingCold: Boolean(state.pendingCold),
      hasCold: Boolean(state.hasCold),
      coldNightsRemaining: state.hasCold
        ? Math.max(1, Math.min(COLD_DURATION_NIGHTS, Math.floor(state.coldNightsRemaining ?? COLD_DURATION_NIGHTS)))
        : 0,
      sneezeCooldown: Number(Math.max(0, sneezeCooldown).toFixed(2)),
    };
    target.setItem(COLD_STATE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function loadPersistedColdState(storage?: StorageLike | null): PersistedColdState | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(COLD_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedColdState>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const hasCold = Boolean(parsed.hasCold);
    const coldNightsRemaining = hasCold
      ? typeof parsed.coldNightsRemaining === 'number' && Number.isFinite(parsed.coldNightsRemaining) && parsed.coldNightsRemaining > 0
        ? Math.min(COLD_DURATION_NIGHTS, Math.floor(parsed.coldNightsRemaining))
        : COLD_DURATION_NIGHTS
      : 0;
    return {
      exposure:
        typeof parsed.exposure === 'number' && Number.isFinite(parsed.exposure)
          ? clamp(parsed.exposure, 0, COLD_EXPOSURE_THRESHOLD)
          : 0,
      pendingCold: Boolean(parsed.pendingCold),
      hasCold,
      coldNightsRemaining,
      sneezeCooldown:
        typeof parsed.sneezeCooldown === 'number' && Number.isFinite(parsed.sneezeCooldown)
          ? Math.max(0, parsed.sneezeCooldown)
          : 0,
    };
  } catch {
    return null;
  }
}

export const RAINCOAT_STATE_KEY = 'vespera_raincoat_state_v1';

export interface PersistedRaincoatState {
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
}

export function interactRaincoatRack(
  hasRaincoat: boolean,
  wearingRaincoat: boolean,
  lang: GameLanguage = 'pt-BR'
): {
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  rackHasRaincoat: boolean;
  action: 'picked_up' | 'hung_up';
  wasWearing: boolean;
  message: string;
} {
  const en = lang === 'en';
  if (!hasRaincoat) {
    return {
      hasRaincoat: true,
      wearingRaincoat: false,
      rackHasRaincoat: false,
      action: 'picked_up',
      wasWearing: false,
      message: en
        ? 'You picked up the Yellow Raincoat!'
        : 'Você pegou a Capa de Chuva Amarela!',
    };
  }
  const wasWearing = Boolean(wearingRaincoat);
  return {
    hasRaincoat: false,
    wearingRaincoat: false,
    rackHasRaincoat: true,
    action: 'hung_up',
    wasWearing,
    message: wasWearing
      ? en
        ? 'You took off and hung the Yellow Raincoat on the coat rack.'
        : 'Você tirou e pendurou a Capa de Chuva Amarela no cabideiro.'
      : en
      ? 'You hung the Yellow Raincoat back on the coat rack.'
      : 'Você pendurou a Capa de Chuva Amarela de volta no cabideiro.',
  };
}

export function savePersistedRaincoatState(
  hasRaincoat: boolean,
  wearingRaincoat: boolean,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    const cleanHas = Boolean(hasRaincoat);
    const payload: PersistedRaincoatState = {
      hasRaincoat: cleanHas,
      wearingRaincoat: cleanHas && Boolean(wearingRaincoat),
    };
    target.setItem(RAINCOAT_STATE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function loadPersistedRaincoatState(
  storage?: StorageLike | null
): PersistedRaincoatState | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(RAINCOAT_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedRaincoatState>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const hasRaincoat = Boolean(parsed.hasRaincoat);
    return {
      hasRaincoat,
      wearingRaincoat: hasRaincoat && Boolean(parsed.wearingRaincoat),
    };
  } catch {
    return null;
  }
}

export const MUSHROOM_COAT_STATE_KEY = 'vespera_mushroom_coat_state_v1';

export interface PersistedMushroomCoatState {
  hasMushroomCoat: boolean;
  wearingMushroomCoat: boolean;
}

export interface CoatRackGarmentState {
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  hasMushroomCoat: boolean;
  wearingMushroomCoat: boolean;
}

export type CoatRackGarmentTarget = 'raincoat' | 'mushroom_coat';

export interface CoatRackGarmentResult {
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  hasMushroomCoat: boolean;
  wearingMushroomCoat: boolean;
  rackHasRaincoat: boolean;
  rackHasMushroomCoat: boolean;
  action: 'picked_up' | 'equipped' | 'swapped' | 'hung_up';
  swappedOut: CoatRackGarmentTarget | null;
  wasWearing: boolean;
  message: string;
}

export function interactCoatRackGarment(
  state: CoatRackGarmentState,
  target: CoatRackGarmentTarget,
  lang: GameLanguage = 'pt-BR'
): CoatRackGarmentResult {
  const en = lang === 'en';
  const curHasRain = Boolean(state.hasRaincoat);
  const curWearRain = curHasRain && Boolean(state.wearingRaincoat);
  const curHasMush = Boolean(state.hasMushroomCoat);
  const curWearMush = curHasMush && Boolean(state.wearingMushroomCoat);

  if (target === 'mushroom_coat') {
    if (!curHasMush) {
      const swappedRaincoat = curHasRain || curWearRain;
      return {
        hasRaincoat: false,
        wearingRaincoat: false,
        hasMushroomCoat: true,
        wearingMushroomCoat: true,
        rackHasRaincoat: true,
        rackHasMushroomCoat: false,
        action: swappedRaincoat ? 'swapped' : 'equipped',
        swappedOut: swappedRaincoat ? 'raincoat' : null,
        wasWearing: curWearRain,
        message: swappedRaincoat
          ? en
            ? 'You returned the Yellow Raincoat to its hook and put on the Mushroom Coat!'
            : 'Você devolveu a Capa de Chuva ao gancho e vestiu o Casaco de Cogumelos!'
          : en
          ? 'You put on the Mushroom Coat! Its velvety warmth shields you from the cold.'
          : 'Você vestiu o Casaco de Cogumelos! O calor aveludado protege contra o frio.',
      };
    }
    return {
      hasRaincoat: curHasRain,
      wearingRaincoat: curWearRain,
      hasMushroomCoat: false,
      wearingMushroomCoat: false,
      rackHasRaincoat: !curHasRain,
      rackHasMushroomCoat: true,
      action: 'hung_up',
      swappedOut: null,
      wasWearing: curWearMush,
      message: curWearMush
        ? en
          ? 'You took off and hung the Mushroom Coat on the coat rack.'
          : 'Você tirou e pendurou o Casaco de Cogumelos no cabideiro.'
        : en
        ? 'You hung the Mushroom Coat back on the coat rack.'
        : 'Você pendurou o Casaco de Cogumelos de volta no cabideiro.',
    };
  }

  // Target: yellow raincoat
  if (!curHasRain && (curHasMush || curWearMush)) {
    return {
      hasRaincoat: true,
      wearingRaincoat: true,
      hasMushroomCoat: false,
      wearingMushroomCoat: false,
      rackHasRaincoat: false,
      rackHasMushroomCoat: true,
      action: 'swapped',
      swappedOut: 'mushroom_coat',
      wasWearing: curWearMush,
      message: en
        ? 'You returned the Mushroom Coat to its hook and put on the Yellow Raincoat!'
        : 'Você devolveu o Casaco de Cogumelos ao gancho e vestiu a Capa de Chuva Amarela!',
    };
  }

  const rainRes = interactRaincoatRack(curHasRain, curWearRain, lang);
  return {
    hasRaincoat: rainRes.hasRaincoat,
    wearingRaincoat: rainRes.wearingRaincoat,
    hasMushroomCoat: curHasMush,
    wearingMushroomCoat: curWearMush,
    rackHasRaincoat: rainRes.rackHasRaincoat,
    rackHasMushroomCoat: !curHasMush,
    action: rainRes.action,
    swappedOut: null,
    wasWearing: rainRes.wasWearing,
    message: rainRes.message,
  };
}

export function savePersistedMushroomCoatState(
  hasMushroomCoat: boolean,
  wearingMushroomCoat: boolean,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    const cleanHas = Boolean(hasMushroomCoat);
    const payload: PersistedMushroomCoatState = {
      hasMushroomCoat: cleanHas,
      wearingMushroomCoat: cleanHas && Boolean(wearingMushroomCoat),
    };
    target.setItem(MUSHROOM_COAT_STATE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function loadPersistedMushroomCoatState(
  storage?: StorageLike | null
): PersistedMushroomCoatState | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(MUSHROOM_COAT_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedMushroomCoatState>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const hasMushroomCoat = Boolean(parsed.hasMushroomCoat);
    return {
      hasMushroomCoat,
      wearingMushroomCoat: hasMushroomCoat && Boolean(parsed.wearingMushroomCoat),
    };
  } catch {
    return null;
  }
}

export function rollRainWeatherKind(rng: () => number = Math.random): 'light_rain' | 'heavy_rain' {
  return rng() < NORMAL_RAIN_SHARE ? 'light_rain' : 'heavy_rain';
}

function getEffectivePeriodRainProbability(
  period: 'day' | 'night',
  state: WeatherState
): number {
  if (period === 'day') {
    const streak = state.consecutiveRainyDays ?? 0;
    return streak >= 1 ? 0 : DAY_RAIN_PROBABILITY;
  }
  const streak = state.consecutiveRainyNights ?? 0;
  if (streak >= 2) return 0;
  if (streak === 1) return NIGHT_CONSECUTIVE_RAIN_PROBABILITY;
  return NIGHT_RAIN_PROBABILITY;
}

/**
 * Steps the balanced day/night weather & lightning director:
 * - Night rain occurs with moderate regularity (~30-40% of nights), keeping dry nights between rains.
 * - Daytime rain can also occur at a noticeably lower probability than night.
 * - When rain happens, normal rain ('light_rain') is much more common than heavy storm ('heavy_rain')
 *   with lightning and thunder.
 * - Prevents rain from immediately restarting or re-triggering within the same day/night period.
 */
export function stepWeatherDirector(
  state: WeatherState,
  input: WeatherStepInput,
  dt: number,
  rng: () => number = Math.random
): WeatherStepResult {
  const lightningEvents: LightningStrikeEvent[] = [];
  let transitionedTo: WeatherKind | null = null;
  const safeDt = Math.max(0, Math.min(dt, 0.25));

  state.nearLightningCooldown = Math.max(0, state.nearLightningCooldown - safeDt);
  state.postRainCooldown = Math.max(0, (state.postRainCooldown ?? 0) - safeDt);

  const currentPeriod: 'day' | 'night' = input.isNight ? 'night' : 'day';
  const prevPeriod = state.lastPeriod ?? null;
  const periodChanged = prevPeriod !== null && prevPeriod !== currentPeriod;

  if (prevPeriod === null) {
    state.lastPeriod = currentPeriod;
    state.periodRolled = state.periodRolled ?? false;
    if (currentPeriod === 'night') {
      state.phaseTimer = Math.min(state.phaseTimer, 10 + rng() * 16);
    }
  } else if (periodChanged) {
    state.lastPeriod = currentPeriod;
    if (currentPeriod === 'day') {
      // Transitioning from night to dawn: clear any lingering night storm smoothly
      state.periodRolled = false;
      if (state.targetKind !== 'clear') {
        state.targetKind = 'clear';
        transitionedTo = 'clear';
        state.postRainCooldown = Math.max(state.postRainCooldown, 45 + rng() * 35);
      }
      state.phaseTimer = Math.max(35 + rng() * 45, state.postRainCooldown);
    } else {
      // Transitioning from day to dusk/night
      if (state.targetKind !== 'clear') {
        // Let active late-afternoon rain finish smoothly without immediately starting a second episode
        state.periodRolled = true;
      } else {
        state.periodRolled = false;
        state.postRainCooldown = Math.min(state.postRainCooldown, 24);
        state.phaseTimer = Math.max(10 + rng() * 18, state.postRainCooldown);
      }
    }
  }

  state.wasMountedAtNight = input.isNight && input.isMounted;

  state.phaseTimer -= safeDt;
  if (state.phaseTimer <= 0) {
    if (state.targetKind !== 'clear') {
      // Rain episode finished -> return smoothly to clear sky and lock out same-period restarts
      state.targetKind = 'clear';
      transitionedTo = 'clear';
      state.periodRolled = true;
      state.postRainCooldown = 140 + rng() * 60;
      state.phaseTimer = 240;
    } else if (!state.periodRolled && (state.postRainCooldown ?? 0) <= 0) {
      state.periodRolled = true;
      const rainProb = getEffectivePeriodRainProbability(currentPeriod, state);
      if (rng() < rainProb) {
        const nextRain = rollRainWeatherKind(rng);
        state.targetKind = nextRain;
        transitionedTo = nextRain;
        if (currentPeriod === 'night') {
          state.consecutiveRainyNights = (state.consecutiveRainyNights ?? 0) + 1;
          state.phaseTimer =
            nextRain === 'heavy_rain' ? 28 + rng() * 16 : 34 + rng() * 20;
        } else {
          state.consecutiveRainyDays = (state.consecutiveRainyDays ?? 0) + 1;
          state.phaseTimer =
            nextRain === 'heavy_rain' ? 22 + rng() * 14 : 26 + rng() * 16;
        }
        if (nextRain === 'heavy_rain') {
          state.lightningCooldown = 0.9 + rng() * 2.1;
        }
      } else {
        // Stay clear for this period and reset consecutive rain streak
        if (currentPeriod === 'night') {
          state.consecutiveRainyNights = 0;
        } else {
          state.consecutiveRainyDays = 0;
        }
        state.phaseTimer = 240;
      }
    } else {
      // Already rolled for this period (or still cooling down): stay clear
      state.phaseTimer = 240;
    }
  }

  // Smooth rain intensity ramp (builds faster into storms, tapers gently)
  const targetIntensity = getTargetRainIntensity(state.targetKind);
  const rampRate = targetIntensity > state.rainIntensity ? 0.22 : 0.16;
  const diff = targetIntensity - state.rainIntensity;
  const maxStep = rampRate * safeDt;
  if (Math.abs(diff) <= maxStep) {
    state.rainIntensity = targetIntensity;
  } else {
    state.rainIntensity += Math.sign(diff) * maxStep;
  }
  state.rainIntensity = clamp(state.rainIntensity, 0, 1);

  if (state.rainIntensity < 0.05 && state.targetKind === 'clear') {
    state.kind = 'clear';
  } else if (state.rainIntensity >= 0.62) {
    state.kind = 'heavy_rain';
  } else if (state.rainIntensity >= 0.15) {
    state.kind = 'light_rain';
  }

  // Dynamic lightning & 3D thunder trigger during heavy rainstorms (flying, on foot, or indoors)
  if (state.targetKind === 'heavy_rain' && state.rainIntensity >= 0.45) {
    state.lightningCooldown -= safeDt;
    if (state.lightningCooldown <= 0) {
      const allowNear = state.nearLightningCooldown <= 0;
      const isNear = allowNear && rng() < 0.36;
      if (isNear) {
        state.nearLightningCooldown = 9.5 + rng() * 6.5;
        const distance = 19 + rng() * 15; // 19..34m (close strike!)
        lightningEvents.push({
          kind: 'near',
          azimuthRad: rng() * Math.PI * 2,
          distance,
          thunderDelay: 0.08 + rng() * 0.18,
          peakIntensity: 0.88 + rng() * 0.12,
        });
      } else {
        const distance = 68 + rng() * 42; // 68..110m (distant horizon flash)
        lightningEvents.push({
          kind: 'distant',
          azimuthRad: rng() * Math.PI * 2,
          distance,
          thunderDelay: 0.95 + rng() * 1.25,
          peakIntensity: 0.44 + rng() * 0.24,
        });
      }
      state.lightningCooldown = 2.8 + rng() * 4.2;
    }
  }

  return {
    lightningEvents,
    transitionedTo,
  };
}

/**
 * Multi-flicker realistic lightning brightness curve (0..1) over flash duration.
 */
export function computeLightningFlashEnvelope(
  ageSeconds: number,
  durationSeconds: number,
  peakIntensity: number
): number {
  if (ageSeconds < 0 || ageSeconds >= durationSeconds || durationSeconds <= 0) {
    return 0;
  }
  const t = ageSeconds / durationSeconds;
  // Crisp primary spike + secondary re-strike flicker + exponential decay tail
  const pulse1 = Math.exp(-Math.pow((t - 0.08) / 0.06, 2));
  const pulse2 = 0.85 * Math.exp(-Math.pow((t - 0.28) / 0.07, 2));
  const pulse3 = 0.38 * Math.exp(-Math.pow((t - 0.52) / 0.12, 2));
  const tail = Math.max(0, 1 - t) * 0.18;
  return clamp((pulse1 + pulse2 + pulse3 + tail) * peakIntensity, 0, 1);
}

/**
 * Populates a jagged 3D lightning bolt + forked branches into a pre-allocated LineSegments buffer.
 * Returns the number of vertices written (always even, <= maxSegments * 2).
 */
export function writeLightningBoltSegments(
  outPositions: Float32Array,
  maxSegments: number,
  originX: number,
  originZ: number,
  bottomY: number,
  topY: number,
  kind: 'distant' | 'near',
  rng: () => number = Math.random
): number {
  let segIdx = 0;
  const pushSeg = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number
  ) => {
    if (segIdx >= maxSegments) return;
    const base = segIdx * 6;
    outPositions[base] = ax;
    outPositions[base + 1] = ay;
    outPositions[base + 2] = az;
    outPositions[base + 3] = bx;
    outPositions[base + 4] = by;
    outPositions[base + 5] = bz;
    segIdx += 1;
  };

  const trunkSteps = kind === 'near' ? 12 : 9;
  const jitterAmp = kind === 'near' ? 2.4 : 4.2;
  let curX = originX + (rng() - 0.5) * jitterAmp * 1.4;
  let curY = topY;
  let curZ = originZ + (rng() - 0.5) * jitterAmp * 1.4;

  const forks: Array<{ x: number; y: number; z: number; stepLeft: number }> = [];

  for (let i = 1; i <= trunkSteps; i++) {
    const t = i / trunkSteps;
    const nextY = topY + (bottomY - topY) * t;
    const nextX = curX + (rng() - 0.5) * jitterAmp;
    const nextZ = curZ + (rng() - 0.5) * jitterAmp;
    pushSeg(curX, curY, curZ, nextX, nextY, nextZ);

    if (i >= 2 && i <= trunkSteps - 2 && rng() < 0.45 && forks.length < 3) {
      forks.push({ x: nextX, y: nextY, z: nextZ, stepLeft: 3 + Math.floor(rng() * 3) });
    }

    curX = nextX;
    curY = nextY;
    curZ = nextZ;
  }

  for (const fork of forks) {
    let fx = fork.x;
    let fy = fork.y;
    let fz = fork.z;
    const driftX = (rng() > 0.5 ? 1 : -1) * (kind === 'near' ? 2.2 : 3.6);
    const driftZ = (rng() > 0.5 ? 1 : -1) * (kind === 'near' ? 2.2 : 3.6);
    for (let s = 0; s < fork.stepLeft; s++) {
      const nx = fx + driftX + (rng() - 0.5) * jitterAmp * 0.7;
      const ny = fy - (topY - bottomY) * (0.07 + rng() * 0.04);
      const nz = fz + driftZ + (rng() - 0.5) * jitterAmp * 0.7;
      pushSeg(fx, fy, fz, nx, ny, nz);
      fx = nx;
      fy = ny;
      fz = nz;
    }
  }

  return segIdx * 2;
}

export interface HudWeatherTempInput {
  hourFloat: number;
  weatherState: WeatherKind;
  rainIntensity: number;
  inCrossroadsFog: boolean;
  inCabin: boolean;
  cabinHearthLit: boolean;
  nearCampfire: boolean;
  coldImmunityTimer: number;
  wearingMushroomCoat: boolean;
  wearingRaincoat: boolean;
}

export interface HudWeatherTempInfo {
  weatherLabel: string;
  temperatureC: number;
  tone: 'clear' | 'rain' | 'storm' | 'cold';
}

export function computeHudWeatherTemperature(
  input: HudWeatherTempInput,
  lang: GameLanguage = 'pt-BR'
): HudWeatherTempInfo {
  const en = lang === 'en';
  const rawHour = Number.isFinite(input.hourFloat) ? input.hourFloat : 13.5;
  const h = ((rawHour % 24) + 24) % 24;
  const intensity = clamp(input.rainIntensity, 0, 1);
  const isStorm = input.weatherState === 'heavy_rain' || intensity >= 0.72;
  const isRain = !isStorm && (input.weatherState === 'light_rain' || intensity >= 0.15);

  let temp = 14.5 + 6.5 * Math.cos(((h - 14.0) / 24) * Math.PI * 2);

  if (isStorm) {
    temp -= 4.5;
  } else if (isRain) {
    temp -= 2.5;
  }
  if (input.inCrossroadsFog) {
    temp -= 2.0;
  }

  if (input.inCabin) {
    if (input.cabinHearthLit) {
      temp = Math.max(temp + 5, 20);
    } else {
      temp -= 3;
    }
  }
  if (input.nearCampfire) {
    temp = Math.max(temp + 7, 23);
  }
  if (input.coldImmunityTimer > 0) {
    temp = Math.max(temp + 5, 19);
  }
  if (input.wearingMushroomCoat) {
    temp = Math.max(temp + 6, 18);
  } else if (input.wearingRaincoat && (isRain || isStorm) && !input.inCabin) {
    temp += 2;
  }

  const temperatureC = Math.round(clamp(temp, 2, 32));

  if (isStorm) {
    return {
      weatherLabel: en ? 'Storm' : 'Tempestade',
      temperatureC,
      tone: 'storm',
    };
  }
  if (isRain) {
    return {
      weatherLabel: en ? 'Rainy' : 'Chuvoso',
      temperatureC,
      tone: 'rain',
    };
  }
  if (input.inCrossroadsFog) {
    return {
      weatherLabel: en ? 'Foggy' : 'Neblina',
      temperatureC,
      tone: 'cold',
    };
  }
  if (temperatureC <= 11) {
    return {
      weatherLabel: en ? 'Cold' : 'Frio',
      temperatureC,
      tone: 'cold',
    };
  }

  return {
    weatherLabel: en ? 'Clear' : 'Limpo',
    temperatureC,
    tone: 'clear',
  };
}

