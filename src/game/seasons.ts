import type { GameLanguage } from './i18n';
import type { FaunaSpecies, SeasonId } from './types';

export const DAYS_PER_SEASON = 10;
export const SEASON_ORDER: readonly SeasonId[] = ['spring', 'summer', 'autumn', 'winter'] as const;

export interface SeasonWeights {
  spring: number;
  summer: number;
  autumn: number;
  winter: number;
}

export interface SeasonBlendState {
  season: SeasonId;
  nextSeason: SeasonId;
  dayInSeason: number; // 1..DAYS_PER_SEASON
  seasonProgress: number; // 0..1 across current season
  weights: SeasonWeights;
  snowCoverage: number; // 0..1 outdoor ground/roof snow cover
  autumnLeafFactor: number; // 0..1 fallen & drifting autumn leaves
  springBloomFactor: number; // 0..1 spring flowers & sprout lushness
  winterDormancyFactor: number; // 0..1 snow dormancy & winter hush
}

export interface SeasonClimateProfile {
  dayRainProb: number;
  nightRainProb: number;
  nightConsecutiveRainProb: number;
  heavyStormShare: number; // share of heavy_rain among rain events
  daySnowProb: number;
  nightSnowProb: number;
  heavySnowShare: number; // share of heavy_snow among snow events
  baseMidTempC: number;
  diurnalSwingC: number;
  mistDensityMult: number;
  warmthPenaltyUnheatedC: number;
}

export type SeasonalFaunaEntityKind =
  | FaunaSpecies
  | 'bat'
  | 'dayButterflies'
  | 'fireflies';

export interface SeasonalFaunaBehavior {
  /** Overall visibility/activity factor [0..1] */
  activeFactor: number;
  /** Whether creature should be visible outdoors at all */
  visible: boolean;
  /** Multiplier for roam radius around home anchor */
  roamMult: number;
  /** Multiplier for locomotion speed / animation rate */
  speedMult: number;
  /** Multiplier for ambient vocalizations (croak, chirp, etc.) */
  vocalMult: number;
  /** True when creature is tucked away inside winter leaf piles / hollow logs / burrows */
  sheltered: boolean;
  /** Optional shelter style hint for frogs/mammals */
  shelterMode: 'active' | 'water_edge' | 'den_cover' | 'hibernating';
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const smoothstep01 = (t: number): number => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

export function getSeasonLabel(season: SeasonId, lang: GameLanguage = 'pt-BR'): string {
  const en = lang === 'en';
  switch (season) {
    case 'spring':
      return en ? 'Spring' : 'Primavera';
    case 'summer':
      return en ? 'Summer' : 'Verão';
    case 'autumn':
      return en ? 'Autumn' : 'Outono';
    case 'winter':
      return en ? 'Winter' : 'Inverno';
  }
}

export function getSeasonIndexForDay(day: number): number {
  const safeDay = Math.max(1, Math.floor(Number.isFinite(day) ? day : 1));
  return Math.floor((safeDay - 1) / DAYS_PER_SEASON) % SEASON_ORDER.length;
}

export function getSeasonForDay(day: number): SeasonId {
  return SEASON_ORDER[getSeasonIndexForDay(day)];
}

export function getNextSeason(season: SeasonId): SeasonId {
  const idx = SEASON_ORDER.indexOf(season);
  return SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
}

export function getPrevSeason(season: SeasonId): SeasonId {
  const idx = SEASON_ORDER.indexOf(season);
  return SEASON_ORDER[(idx - 1 + SEASON_ORDER.length) % SEASON_ORDER.length];
}

/**
 * Evaluates the current 4-season state and smooth cross-season weights from `(day, hourFloat)`:
 * - Every 10 in-game days advances: Primavera -> Verão -> Outono -> Inverno -> Primavera.
 * - Day 1 starts cleanly in full Primavera (`spring = 1.0`).
 * - Across season transitions (last afternoon of day 10 through noon of day 1 of the next season),
 *   weights interpolate smoothly so foliage, snow, sky, and weather shift organically.
 */
export function evaluateSeasonState(day: number, hourFloat = 13.5): SeasonBlendState {
  const safeDay = Math.max(1, Math.floor(Number.isFinite(day) ? day : 1));
  const safeHour = Number.isFinite(hourFloat) ? ((hourFloat % 24) + 24) % 24 : 13.5;

  const seasonIdx = getSeasonIndexForDay(safeDay);
  const season = SEASON_ORDER[seasonIdx];
  const nextSeason = SEASON_ORDER[(seasonIdx + 1) % SEASON_ORDER.length];
  const prevSeason = SEASON_ORDER[(seasonIdx - 1 + SEASON_ORDER.length) % SEASON_ORDER.length];
  const dayInSeason = ((safeDay - 1) % DAYS_PER_SEASON) + 1;
  const seasonProgress = clamp((dayInSeason - 1 + safeHour / 24) / DAYS_PER_SEASON, 0, 1);

  const weights: SeasonWeights = {
    spring: 0,
    summer: 0,
    autumn: 0,
    winter: 0,
  };

  // Blend smoothly across the season boundary (except Day 1 of the game which starts purely in Spring)
  if (safeDay > 1 && dayInSeason === 1 && safeHour < 12) {
    const t = smoothstep01(0.42 + (safeHour / 12) * 0.58);
    weights[prevSeason] = Number((1 - t).toFixed(4));
    weights[season] = Number(t.toFixed(4));
  } else if (dayInSeason === DAYS_PER_SEASON && safeHour >= 15.6) {
    const t = smoothstep01(((safeHour - 15.6) / 8.4) * 0.42);
    weights[season] = Number((1 - t).toFixed(4));
    weights[nextSeason] = Number(t.toFixed(4));
  } else {
    weights[season] = 1;
  }

  const snowCoverage = clamp(weights.winter, 0, 1);
  const autumnLeafFactor = clamp(weights.autumn + weights.winter * 0.12, 0, 1);
  const springBloomFactor = clamp(weights.spring + weights.summer * 0.45, 0, 1);
  const winterDormancyFactor = clamp(weights.winter, 0, 1);

  return {
    season,
    nextSeason,
    dayInSeason,
    seasonProgress,
    weights,
    snowCoverage,
    autumnLeafFactor,
    springBloomFactor,
    winterDormancyFactor,
  };
}

export function getSeasonClimateProfile(season: SeasonId): SeasonClimateProfile {
  switch (season) {
    case 'spring':
      return {
        dayRainProb: 0.42,
        nightRainProb: 0.62,
        nightConsecutiveRainProb: 0.4,
        heavyStormShare: 0.24,
        daySnowProb: 0,
        nightSnowProb: 0,
        heavySnowShare: 0,
        baseMidTempC: 16.0,
        diurnalSwingC: 4.5,
        mistDensityMult: 1.18,
        warmthPenaltyUnheatedC: -2.0,
      };
    case 'summer':
      return {
        dayRainProb: 0.08,
        nightRainProb: 0.18,
        nightConsecutiveRainProb: 0.06,
        heavyStormShare: 0.36,
        daySnowProb: 0,
        nightSnowProb: 0,
        heavySnowShare: 0,
        baseMidTempC: 24.5,
        diurnalSwingC: 6.5,
        mistDensityMult: 0.88,
        warmthPenaltyUnheatedC: 0,
      };
    case 'autumn':
      return {
        dayRainProb: 0.22,
        nightRainProb: 0.38,
        nightConsecutiveRainProb: 0.2,
        heavyStormShare: 0.22,
        daySnowProb: 0,
        nightSnowProb: 0,
        heavySnowShare: 0,
        baseMidTempC: 11.2,
        diurnalSwingC: 5.0,
        mistDensityMult: 1.1,
        warmthPenaltyUnheatedC: -3.0,
      };
    case 'winter':
      return {
        // Zero rain in Winter — replaced strictly by snow & blizzards
        dayRainProb: 0,
        nightRainProb: 0,
        nightConsecutiveRainProb: 0,
        heavyStormShare: 0,
        daySnowProb: 0.44,
        nightSnowProb: 0.58,
        heavySnowShare: 0.34,
        baseMidTempC: -1.8,
        diurnalSwingC: 4.2,
        mistDensityMult: 1.12,
        warmthPenaltyUnheatedC: -5.5,
      };
  }
}

export function getBlendedSeasonClimateProfile(seasonState: SeasonBlendState): SeasonClimateProfile {
  const w = seasonState.weights;
  const profiles: Array<[SeasonId, number]> = [
    ['spring', w.spring],
    ['summer', w.summer],
    ['autumn', w.autumn],
    ['winter', w.winter],
  ];
  const out: SeasonClimateProfile = {
    dayRainProb: 0,
    nightRainProb: 0,
    nightConsecutiveRainProb: 0,
    heavyStormShare: 0,
    daySnowProb: 0,
    nightSnowProb: 0,
    heavySnowShare: 0,
    baseMidTempC: 0,
    diurnalSwingC: 0,
    mistDensityMult: 0,
    warmthPenaltyUnheatedC: 0,
  };
  for (const [id, weight] of profiles) {
    if (weight <= 0.0001) continue;
    const p = getSeasonClimateProfile(id);
    out.dayRainProb += p.dayRainProb * weight;
    out.nightRainProb += p.nightRainProb * weight;
    out.nightConsecutiveRainProb += p.nightConsecutiveRainProb * weight;
    out.heavyStormShare += p.heavyStormShare * weight;
    out.daySnowProb += p.daySnowProb * weight;
    out.nightSnowProb += p.nightSnowProb * weight;
    out.heavySnowShare += p.heavySnowShare * weight;
    out.baseMidTempC += p.baseMidTempC * weight;
    out.diurnalSwingC += p.diurnalSwingC * weight;
    out.mistDensityMult += p.mistDensityMult * weight;
    out.warmthPenaltyUnheatedC += p.warmthPenaltyUnheatedC * weight;
  }
  return out;
}

/**
 * Computes seasonal creature activity, visibility, and winter sheltering behavior.
 * - Frogs (`frog`) thrive in Spring/Summer around ponds and rain, hug cover in Autumn,
 *   and are completely hidden/sheltered inside burrows/leaf piles/hollow logs in Winter (never exposed on snow).
 * - Butterflies & fireflies vanish during Winter and thin out in late Autumn.
 * - Beetles & bats hibernate in Winter.
 * - Forest mammals (rabbit, squirrel, fox, deer, boar) shrink roaming and shelter more frequently in Winter.
 * - Owls remain active across all four seasons.
 */
export function evaluateSeasonalFaunaBehavior(
  species: SeasonalFaunaEntityKind,
  seasonOrState: SeasonId | SeasonBlendState,
  hourFloat = 13.5,
  phaseSeed = 0
): SeasonalFaunaBehavior {
  const weights: SeasonWeights =
    typeof seasonOrState === 'string'
      ? {
          spring: seasonOrState === 'spring' ? 1 : 0,
          summer: seasonOrState === 'summer' ? 1 : 0,
          autumn: seasonOrState === 'autumn' ? 1 : 0,
          winter: seasonOrState === 'winter' ? 1 : 0,
        }
      : seasonOrState.weights;

  const h = Number.isFinite(hourFloat) ? ((hourFloat % 24) + 24) % 24 : 13.5;
  const winter = weights.winter;
  const autumn = weights.autumn;
  const spring = weights.spring;
  const summer = weights.summer;

  if (species === 'frog') {
    if (winter >= 0.45) {
      return {
        activeFactor: 0,
        visible: false,
        roamMult: 0,
        speedMult: 0,
        vocalMult: 0,
        sheltered: true,
        shelterMode: 'hibernating',
      };
    }
    const springBoost = spring * 1.15 + summer * 0.95 + autumn * 0.42;
    const activeFactor = clamp(springBoost * (1 - winter * 1.8), 0, 1);
    return {
      activeFactor,
      visible: activeFactor > 0.12,
      roamMult: clamp(0.42 + spring * 0.65 + summer * 0.55 - autumn * 0.35, 0.28, 1.1),
      speedMult: clamp(0.55 + spring * 0.55 + summer * 0.4 - autumn * 0.28, 0.35, 1.1),
      vocalMult: clamp(spring * 1.25 + summer * 0.85 + autumn * 0.25, 0, 1.25),
      sheltered: autumn > 0.72,
      shelterMode: autumn > 0.5 ? 'water_edge' : 'active',
    };
  }

  if (species === 'dayButterflies') {
    if (winter >= 0.35) {
      return {
        activeFactor: 0,
        visible: false,
        roamMult: 0,
        speedMult: 0,
        vocalMult: 0,
        sheltered: true,
        shelterMode: 'hibernating',
      };
    }
    const activeFactor = clamp(spring * 1.0 + summer * 1.05 + autumn * 0.28, 0, 1);
    return {
      activeFactor,
      visible: activeFactor > 0.08,
      roamMult: clamp(0.5 + activeFactor * 0.5, 0.3, 1.1),
      speedMult: clamp(0.75 + summer * 0.3 - autumn * 0.15, 0.5, 1.1),
      vocalMult: 0,
      sheltered: false,
      shelterMode: 'active',
    };
  }

  if (species === 'fireflies') {
    if (winter >= 0.3) {
      return {
        activeFactor: 0,
        visible: false,
        roamMult: 0,
        speedMult: 0,
        vocalMult: 0,
        sheltered: true,
        shelterMode: 'hibernating',
      };
    }
    const activeFactor = clamp(spring * 0.92 + summer * 1.1 + autumn * 0.32, 0, 1);
    return {
      activeFactor,
      visible: activeFactor > 0.08,
      roamMult: 1,
      speedMult: 1,
      vocalMult: 0,
      sheltered: false,
      shelterMode: 'active',
    };
  }

  if (species === 'beetle' || species === 'bat') {
    if (winter >= 0.45) {
      return {
        activeFactor: 0,
        visible: false,
        roamMult: 0,
        speedMult: 0,
        vocalMult: 0,
        sheltered: true,
        shelterMode: 'hibernating',
      };
    }
    const activeFactor = clamp(spring * 0.92 + summer * 1.0 + autumn * 0.48, 0, 1);
    return {
      activeFactor,
      visible: activeFactor > 0.15,
      roamMult: clamp(0.5 + activeFactor * 0.5, 0.35, 1),
      speedMult: clamp(0.6 + activeFactor * 0.4, 0.45, 1.05),
      vocalMult: activeFactor,
      sheltered: false,
      shelterMode: 'active',
    };
  }

  if (species === 'owl') {
    return {
      activeFactor: 1,
      visible: true,
      roamMult: 1,
      speedMult: 1,
      vocalMult: clamp(0.95 + winter * 0.25 + autumn * 0.15, 0.9, 1.2),
      sheltered: false,
      shelterMode: 'active',
    };
  }

  // Mammals: rabbit, squirrel, fox, deer, boar
  if (winter >= 0.5) {
    // Deterministic winter sheltering rhythm: half of rabbits/squirrels tuck into dens/hollows,
    // especially during harsh night cold, while remaining active ones keep smaller cautious paths.
    const isSmall = species === 'rabbit' || species === 'squirrel';
    const isHarshNight = h >= 20 || h < 6.5;
    const hideHash = Math.abs(Math.sin((phaseSeed + 1.37) * 12.9898)) % 1;
    const tuckIntoDen = isSmall
      ? hideHash < (isHarshNight ? 0.72 : 0.48)
      : hideHash < (isHarshNight ? 0.42 : 0.25);

    if (tuckIntoDen) {
      return {
        activeFactor: 0.18,
        visible: false,
        roamMult: 0,
        speedMult: 0,
        vocalMult: 0,
        sheltered: true,
        shelterMode: 'den_cover',
      };
    }

    return {
      activeFactor: isSmall ? 0.45 : 0.62,
      visible: true,
      roamMult: isSmall ? 0.42 : 0.65,
      speedMult: isSmall ? 0.72 : 0.8,
      vocalMult: 0.55,
      sheltered: false,
      shelterMode: 'den_cover',
    };
  }

  if (autumn >= 0.5) {
    const forageBoost = species === 'squirrel' || species === 'boar' ? 1.12 : 0.96;
    return {
      activeFactor: 1,
      visible: true,
      roamMult: clamp(0.9 * forageBoost, 0.8, 1.12),
      speedMult: clamp(0.95 * forageBoost, 0.85, 1.1),
      vocalMult: 0.9,
      sheltered: false,
      shelterMode: 'active',
    };
  }

  // Spring / Summer: lush lively outdoor roaming
  return {
    activeFactor: 1,
    visible: true,
    roamMult: clamp(0.95 + spring * 0.12 + summer * 0.08, 0.9, 1.12),
    speedMult: clamp(0.96 + spring * 0.08 + summer * 0.06, 0.9, 1.1),
    vocalMult: 1,
    sheltered: false,
    shelterMode: 'active',
  };
}
