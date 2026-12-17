import { TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import { CABIN_CENTER, WORLD_RADIUS } from './physics';
import { CANOPY_LANDING_ZONES, distanceToAnyRoad, ROUTE_CROSSROADS } from './routes';
import { normalizeHour } from './timeCycle';
import type { GameLanguage } from './i18n';
import type { LanternMode, MonsterArchetype, TownId } from './types';

export const CROSSROADS_FOG_CENTER = { x: 0, z: 32 };
export const CROSSROADS_FOG_RADIUS = 13.5;
export const CABIN_SAFE_ZONE_RADIUS = 14.0;

export function isPointInCabinSafeZone(x: number, z: number): boolean {
  return Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z) < CABIN_SAFE_ZONE_RADIUS;
}

export interface DenseCanopyZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  reason: string;
}

export const FLIGHT_HAZARD_ZONES: DenseCanopyZone[] = [
  ...CANOPY_LANDING_ZONES,
  {
    id: 'fog-crossroads',
    x: CROSSROADS_FOG_CENTER.x,
    z: CROSSROADS_FOG_CENTER.z,
    radius: 9.5,
    reason: 'Névoa espessa da encruzilhada — pousou para guiar a travessia a pé com o lampião.',
  },
  {
    id: 'town-moss-gate',
    x: TOWN_A.x,
    z: TOWN_A.z,
    radius: 34.0,
    reason: 'Entrada de Clarabóia dos Cogumelos — pousou para explorar os quarteirões a pé.',
  },
  {
    id: 'town-violet-gate',
    x: TOWN_B.x,
    z: TOWN_B.z,
    radius: 34.0,
    reason: "Entrada de Ponte do Espelho d'Água — pousou para cruzar as ruas a pé.",
  },
  {
    id: 'town-ash-gate',
    x: TOWN_C.x,
    z: TOWN_C.z,
    radius: 34.0,
    reason: 'Entrada de Raiz Oca do Salgueiro — pousou para entrar sob as raízes a pé.',
  },
];

export function checkForcedLandingZone(x: number, z: number): DenseCanopyZone | null {
  for (const zone of FLIGHT_HAZARD_ZONES) {
    if (Math.hypot(x - zone.x, z - zone.z) < zone.radius) {
      return zone;
    }
  }
  return null;
}

export function isInCrossroadsFog(x: number, z: number): boolean {
  for (const cr of ROUTE_CROSSROADS) {
    if (cr.inFog && Math.hypot(x - cr.x, z - cr.z) < cr.fogRadius) {
      return true;
    }
  }
  return (
    Math.hypot(x - CROSSROADS_FOG_CENTER.x, z - CROSSROADS_FOG_CENTER.z) < CROSSROADS_FOG_RADIUS
  );
}

const SCRAMBLE_GLYPHS = ['#', '?', '*', '%', '0', '3', '!', '&', '~', '+'];

export function scrambleSignText(realText: string, tick: number, revealProgress = 0): string {
  const reveal = Math.max(0, Math.min(1, revealProgress));
  if (reveal >= 0.99) return realText;

  let out = '';
  for (let i = 0; i < realText.length; i++) {
    const ch = realText[i];
    if (ch === ' ' || ch === '\n' || ch === '<' || ch === '>' || ch === '-' || ch === '^' || ch === 'v' || ch === ':') {
      out += ch;
      continue;
    }
    // Deterministic per-character unlock threshold so letters solidify progressively under lantern light
    const charThreshold = 0.06 + (((i * 37 + ch.charCodeAt(0) * 13) % 90) / 100);
    if (reveal >= charThreshold) {
      out += ch;
      continue;
    }
    const hash = (i * 17 + tick * 7 + ch.charCodeAt(0)) % 11;
    if (reveal <= 0.02 || hash < 8) {
      out += SCRAMBLE_GLYPHS[(i * 3 + tick + ch.charCodeAt(0)) % SCRAMBLE_GLYPHS.length];
    } else {
      out += ch;
    }
  }
  return out;
}

export function computeSignLanternRevealTarget(
  distToSign: number,
  lanternState: 'strong' | 'low' | 'off' | 'ember',
  lanternRadius: number
): { targetReveal: number; revealSpeed: number } {
  if (lanternState === 'off') {
    return { targetReveal: 0, revealSpeed: 3.2 };
  }
  if (lanternState === 'ember') {
    if (distToSign > 2.6) return { targetReveal: 0, revealSpeed: 2.4 };
    const t = Math.max(0, Math.min(1, 1 - distToSign / 2.6));
    return { targetReveal: Number((t * 0.35).toFixed(3)), revealSpeed: 0.5 };
  }
  if (lanternState === 'low') {
    const maxDist = Math.max(4.5, Math.min(7.8, lanternRadius * 0.58));
    const fullDist = 3.6;
    if (distToSign >= maxDist) return { targetReveal: 0, revealSpeed: 2.2 };
    if (distToSign <= fullDist) return { targetReveal: 1, revealSpeed: 0.9 };
    const t = 1 - (distToSign - fullDist) / (maxDist - fullDist);
    return { targetReveal: Number(t.toFixed(3)), revealSpeed: 0.9 };
  }
  // 'strong' lantern reveals faster and from further away
  const maxDist = Math.max(7.5, Math.min(13.0, lanternRadius * 0.52));
  const fullDist = 6.0;
  if (distToSign >= maxDist) return { targetReveal: 0, revealSpeed: 2.4 };
  if (distToSign <= fullDist) return { targetReveal: 1, revealSpeed: 2.2 };
  const t = 1 - (distToSign - fullDist) / (maxDist - fullDist);
  return { targetReveal: Number(t.toFixed(3)), revealSpeed: 2.2 };
}

export function stepSignRevealProgress(
  currentReveal: number,
  targetReveal: number,
  dt: number,
  revealSpeed: number
): number {
  const cur = Math.max(0, Math.min(1, currentReveal));
  const tgt = Math.max(0, Math.min(1, targetReveal));
  const clampedDt = Math.max(0, Math.min(0.25, dt));
  if (tgt > cur) {
    return Math.min(tgt, cur + revealSpeed * clampedDt);
  }
  if (tgt < cur) {
    const scrambleSpeed = Math.max(2.0, revealSpeed);
    return Math.max(tgt, cur - scrambleSpeed * clampedDt);
  }
  return cur;
}

/**
 * Computes night progression factor [0..1.25] from 17:30 (Anoitecer) through 05:00 (Madrugada).
 */
export function computeNightEscalation(hourFloat: number, day = 1): number {
  const h = normalizeHour(hourFloat);
  let hoursSinceDusk = 0;
  if (h >= 17.5) {
    hoursSinceDusk = h - 17.5;
  } else if (h < 6.0) {
    hoursSinceDusk = 6.5 + h;
  } else {
    return 0;
  }
  const base = Math.min(1, 0.12 + (hoursSinceDusk / 10.5) * 0.88);
  const dayBump = Math.min(0.25, Math.max(0, day - 1) * 0.08);
  return Math.min(1.25, base + dayBump);
}

export function getActiveMonsterCount(escalation: number, totalMonsters: number): number {
  if (escalation <= 0.02) return 0;
  const ratio = Math.min(1, 0.35 + escalation * 0.65);
  return Math.max(3, Math.round(totalMonsters * ratio));
}

export function getMonsterSpeedMultiplier(
  escalation: number,
  deliveryNumber = 1,
  difficultyMult = 1
): number {
  const deliveryBonus = deliveryNumber >= 3 ? Math.min(0.42, (deliveryNumber - 2) * 0.07) : 0;
  return (0.9 + Math.min(1.25, escalation) * 0.62 + deliveryBonus) * difficultyMult;
}

/**
 * Reaction time multiplier shrinks as deliveries advance from Entrega 3 onward (shorter telegraph & grace windows).
 */
export function getReactionTimeMultiplier(
  deliveryNumber = 1,
  difficultyReactionMult = 1
): number {
  const base = deliveryNumber <= 3 ? 1.0 : Math.max(0.58, 1.0 - (deliveryNumber - 3) * 0.08);
  return base * difficultyReactionMult;
}

export type DeliveryTensionStage = 'tutorial' | 'uncanny' | 'hostile';

export function getDeliveryStage(deliveryNumber: number): DeliveryTensionStage {
  if (deliveryNumber <= 1) return 'tutorial';
  if (deliveryNumber === 2) return 'uncanny';
  return 'hostile';
}

export const UNCANNY_ARCHETYPES: MonsterArchetype[] = [
  'peeking_gnome',
  'tall_big_eyes',
  'smooth_watcher',
];

export const COMMON_HOSTILE_ARCHETYPES: MonsterArchetype[] = [
  'shadow_puller',
  'moss_statue',
  'dew_tracker',
  'magpie_fairy',
  'thorn_runner',
  'parcel_thief',
];

export const EARLY_NIGHT_ARCHETYPES: MonsterArchetype[] = [
  'distant_silhouette',
  'peeking_gnome',
  'tall_big_eyes',
  'smooth_watcher',
  'magpie_fairy',
  'parcel_thief',
];

export const MID_NIGHT_ARCHETYPES: MonsterArchetype[] = [
  'parcel_thief',
  'dew_tracker',
  'magpie_fairy',
  'thorn_runner',
  'moss_statue',
  'shadow_puller',
];

export const LATE_NIGHT_ARCHETYPES: MonsterArchetype[] = [
  'jumpscare_stalker',
  'shadow_puller',
  'thorn_runner',
  'moss_statue',
  'parcel_thief',
  'dew_tracker',
];

export const NON_STALKER_LATE_ARCHETYPES: MonsterArchetype[] = LATE_NIGHT_ARCHETYPES.filter(
  (a) => a !== 'jumpscare_stalker'
);

export const ROUTE_EXCLUSIVE_MONSTER: Record<TownId, MonsterArchetype> = {
  mushroom_skylight: 'spore_crawler',
  mirror_bridge: 'drowned_reflection',
  willow_root: 'vine_hanged',
};

export function isHostileArchetype(archetype: MonsterArchetype): boolean {
  return (
    archetype !== 'distant_silhouette' &&
    archetype !== 'peeking_gnome' &&
    archetype !== 'tall_big_eyes' &&
    archetype !== 'smooth_watcher'
  );
}

export function isPullCapableArchetype(archetype: MonsterArchetype): boolean {
  return (
    archetype === 'shadow_puller' ||
    archetype === 'moss_statue' ||
    archetype === 'drowned_reflection' ||
    archetype === 'vine_hanged'
  );
}

export interface RouteEncounterSlot {
  id: string;
  townId: TownId;
  triggerProgress: number;
  archetype: MonsterArchetype;
  triggered: boolean;
  resolved: boolean;
}

export type RouteEncounterPlan = Record<TownId, RouteEncounterSlot[]>;

export interface RouteEncounterOptions {
  day?: number;
  direction?: 'outbound' | 'inbound';
  tutorialCompleted?: boolean;
}

export function areHostileMonstersUnlocked(
  deliveryNumber = 1,
  options?: RouteEncounterOptions
): boolean {
  if (options?.tutorialCompleted === false) return false;
  if (options?.day !== undefined) {
    return options.day >= 3;
  }
  return deliveryNumber >= 3;
}

export const PEACEFUL_MONSTER_ARCHETYPES: readonly MonsterArchetype[] = [
  'distant_silhouette',
  'peeking_gnome',
  'tall_big_eyes',
  'smooth_watcher',
];

export function getMaxPeacefulSightingsForDay(day: number): number {
  const safeDay = Math.max(1, Math.floor(Number.isFinite(day) ? day : 1));
  if (safeDay <= 3) return 3;
  if (safeDay === 4) return 5;
  return 6;
}

function pickHarmlessSighting(
  rng: () => number,
  day?: number,
  avoidArchetype?: MonsterArchetype | null
): MonsterArchetype {
  const silChance = day !== undefined && day <= 1 ? 0.56 : 0.28;
  let picked: MonsterArchetype =
    rng() < silChance
      ? 'distant_silhouette'
      : UNCANNY_ARCHETYPES[Math.floor(rng() * UNCANNY_ARCHETYPES.length)];
  if (avoidArchetype && picked === avoidArchetype && rng() < 0.85) {
    const alts = PEACEFUL_MONSTER_ARCHETYPES.filter((a) => a !== avoidArchetype);
    picked = alts[Math.floor(rng() * alts.length)];
  }
  return picked;
}

function pickWeightedCount(
  r: number,
  weights: ReadonlyArray<{ count: number; weight: number }>
): number {
  const total = weights.reduce((acc, entry) => acc + Math.max(0, entry.weight), 0);
  if (total <= 0) return weights[0]?.count ?? 0;
  let cursor = r * total;
  for (const entry of weights) {
    cursor -= Math.max(0, entry.weight);
    if (cursor < 0) return entry.count;
  }
  return weights[weights.length - 1].count;
}

/**
 * Rolls creature encounters for a single route trip:
 * - Days 1-3 (and legacy day-less mode): capped at <= 3 encounters per trip (wider spacing on Days 1-2).
 * - Day 4+: progressively scales up to 5 (Day 4) and 6 (Day 5+) encounters per trip.
 * - Nights 1-2 & unfinished tutorial only produce peaceful observer sightings; Day 3+ unlocks hostiles.
 */
export function rollSingleTripEncounterCount(
  deliveryNumber = 3,
  rng: () => number = Math.random,
  aggroScale = 1,
  options?: RouteEncounterOptions
): number {
  const r = Math.min(0.999999, Math.max(0, rng()));

  if (options?.tutorialCompleted === false) {
    const day = Math.max(1, options.day ?? 1);
    if (day <= 1) {
      return r < 0.4 ? 0 : r < 0.78 ? 1 : r < 0.94 ? 2 : 3;
    }
    return r < 0.22 ? 0 : r < 0.58 ? 1 : r < 0.85 ? 2 : 3;
  }

  if (options?.day !== undefined) {
    const day = Math.max(1, options.day);
    const maxForDay = getMaxPeacefulSightingsForDay(day);

    if (day === 1) {
      const calmBoost = aggroScale < 1 ? (1 - aggroScale) * 0.18 : 0;
      const fierceBoost = aggroScale > 1 ? (aggroScale - 1) * 0.08 : 0;
      return Math.min(
        maxForDay,
        pickWeightedCount(r, [
          { count: 0, weight: Math.max(0.14, 0.28 + calmBoost - fierceBoost) },
          { count: 1, weight: 0.38 },
          { count: 2, weight: 0.22 },
          { count: 3, weight: Math.max(0.06, 0.12 - calmBoost * 0.4 + fierceBoost) },
        ])
      );
    }
    if (day === 2) {
      const calmBoost = aggroScale < 1 ? (1 - aggroScale) * 0.14 : 0;
      const fierceBoost = aggroScale > 1 ? (aggroScale - 1) * 0.08 : 0;
      return Math.min(
        maxForDay,
        pickWeightedCount(r, [
          { count: 0, weight: Math.max(0.08, 0.15 + calmBoost - fierceBoost) },
          { count: 1, weight: 0.30 },
          { count: 2, weight: 0.33 },
          { count: 3, weight: Math.max(0.10, 0.22 - calmBoost * 0.4 + fierceBoost) },
        ])
      );
    }
    if (day === 3) {
      let pZero = 0.10;
      let pOne = 0.22;
      let pTwo = 0.66;
      if (aggroScale < 1) {
        const calm = 1 - aggroScale;
        pZero = Math.min(0.32, pZero + calm * 0.2);
        pOne = Math.min(0.42, pOne + calm * 0.14);
        pTwo = Math.min(0.88, pTwo + calm * 0.18);
      } else if (aggroScale > 1) {
        const fierce = aggroScale - 1;
        pZero = Math.max(0.04, pZero - fierce * 0.08);
        pOne = Math.max(0.12, pOne - fierce * 0.12);
        pTwo = Math.max(0.46, pTwo - fierce * 0.22);
      }
      if (r < pZero) return 0;
      if (r < pZero + pOne) return 1;
      if (r < pTwo) return 2;
      return 3;
    }

    if (day === 4) {
      const calm = aggroScale < 1 ? 1 - aggroScale : 0;
      const fierce = aggroScale > 1 ? aggroScale - 1 : 0;
      return Math.min(
        maxForDay,
        pickWeightedCount(r, [
          { count: 0, weight: calm > 0.05 ? 0.08 * calm : 0 },
          { count: 1, weight: Math.max(0.05, 0.10 + calm * 0.12 - fierce * 0.04) },
          { count: 2, weight: Math.max(0.12, 0.22 + calm * 0.10 - fierce * 0.06) },
          { count: 3, weight: 0.30 },
          { count: 4, weight: Math.max(0.14, 0.24 - calm * 0.08 + fierce * 0.08) },
          { count: 5, weight: Math.max(0.06, 0.14 - calm * 0.10 + fierce * 0.10) },
        ])
      );
    }

    // Day 5+: scales gradually up to 6 spaced sightings per route trip
    const lateShift = Math.min(0.10, Math.max(0, day - 5) * 0.03);
    const calm = aggroScale < 1 ? 1 - aggroScale : 0;
    const fierce = aggroScale > 1 ? aggroScale - 1 : 0;
    return Math.min(
      maxForDay,
      pickWeightedCount(r, [
        { count: 1, weight: calm > 0.05 ? 0.12 * calm : 0 },
        { count: 2, weight: Math.max(0.04, 0.10 + calm * 0.10 - lateShift * 0.4) },
        { count: 3, weight: Math.max(0.10, 0.20 + calm * 0.08 - lateShift * 0.4) },
        { count: 4, weight: 0.28 },
        { count: 5, weight: Math.max(0.14, 0.24 + lateShift * 0.4 - calm * 0.08 + fierce * 0.06) },
        { count: 6, weight: Math.max(0.08, 0.18 + lateShift * 0.6 - calm * 0.10 + fierce * 0.10) },
      ])
    );
  }

  const stage = getDeliveryStage(deliveryNumber);

  if (stage === 'tutorial') {
    // Entrega 1: 0 hostile monsters; optional distant fog silhouette only (~50% chance)
    return r < 0.5 ? 0 : 1;
  }

  if (stage === 'uncanny') {
    // Entrega 2: 1 or 2 harmless eerie sightings
    if (r < 0.12) return 0;
    if (r < 0.58) return 1;
    return 2;
  }

  // Entrega 3+: progressively higher odds of 2-3 hostile encounters, strictly capped at 3
  const ramp = Math.min(1, Math.max(0, deliveryNumber - 3) * 0.16);
  const pZeroBase = Math.max(0.06, 0.16 - ramp * 0.1);
  const pOneBase = Math.max(0.18, 0.44 - ramp * 0.22);
  const pTwoBase = 0.78 - ramp * 0.16;

  let pZero = pZeroBase;
  let pOne = pOneBase;
  let pTwo = pTwoBase;

  if (aggroScale < 1) {
    const calm = 1 - aggroScale;
    pZero = Math.min(0.45, pZeroBase + calm * 0.32);
    pOne = Math.min(0.5, pOneBase + calm * 0.15);
    pTwo = Math.min(0.95, pTwoBase + calm * 0.35);
  } else if (aggroScale > 1) {
    const fierce = aggroScale - 1;
    pZero = Math.max(0.02, pZeroBase - fierce * 0.15);
    pOne = Math.max(0.1, pOneBase - fierce * 0.3);
    pTwo = Math.max(0.42, pTwoBase - fierce * 0.45);
  }

  if (r < pZero) return 0;
  if (r < pZero + pOne) return 1;
  if (r < pTwo) return 2;
  return 3;
}

const ROUTE_SPACED_ANCHORS_4 = [0.14, 0.37, 0.61, 0.84] as const;
const ROUTE_SPACED_ANCHORS_5 = [0.13, 0.31, 0.49, 0.67, 0.85] as const;
const ROUTE_SPACED_ANCHORS_6 = [0.12, 0.27, 0.42, 0.57, 0.72, 0.87] as const;

/**
 * Generates a spatially separated encounter schedule per town route based on current day,
 * delivery number, traversal direction (outbound/inbound), and town-specific exclusivity.
 * Hostile monsters are strictly locked until Day 3+ (after tutorial completion) and capped at
 * <= 3 per route trip, while peaceful observer sightings scale from max 3 (Days 1-3) up to 6 (Day 5+).
 */
export function generateRouteEncounterPlan(
  deliveryNumber = 3,
  rng: () => number = Math.random,
  aggroScale = 1,
  options?: RouteEncounterOptions
): RouteEncounterPlan {
  const plan: RouteEncounterPlan = {
    mushroom_skylight: [],
    mirror_bridge: [],
    willow_root: [],
  };

  const hostilesUnlocked = areHostileMonstersUnlocked(deliveryNumber, options);
  const townIds: TownId[] = ['mushroom_skylight', 'mirror_bridge', 'willow_root'];
  const day = options?.day;
  const dirTag = options?.direction ?? 'trip';

  for (const townId of townIds) {
    const count = rollSingleTripEncounterCount(deliveryNumber, rng, aggroScale, options);
    if (count === 0) continue;

    const picked: number[] = [];
    if (count <= 3) {
      // Wide quiet stretches at start, middle, and town entrance
      const pool = [0.18, 0.35, 0.53, 0.70, 0.86];
      for (let i = 0; i < count && pool.length > 0; i++) {
        const idx = Math.floor(rng() * pool.length);
        const base = pool.splice(idx, 1)[0];
        const jitter = (rng() - 0.5) * 0.045;
        picked.push(Math.max(0.15, Math.min(0.88, base + jitter)));
        for (let j = pool.length - 1; j >= 0; j--) {
          if (Math.abs(pool[j] - base) < 0.17) {
            pool.splice(j, 1);
          }
        }
      }
      picked.sort((a, b) => a - b);
    } else {
      const anchors =
        count === 4
          ? ROUTE_SPACED_ANCHORS_4
          : count === 5
          ? ROUTE_SPACED_ANCHORS_5
          : ROUTE_SPACED_ANCHORS_6;
      const jitterSpan = count === 4 ? 0.04 : count === 5 ? 0.032 : 0.026;
      for (let i = 0; i < anchors.length; i++) {
        const base = anchors[i];
        const jitter = (rng() - 0.5) * jitterSpan;
        picked.push(Math.max(0.10, Math.min(0.89, base + jitter)));
      }
    }

    const exclusive = ROUTE_EXCLUSIVE_MONSTER[townId];
    const allowJumpscareStalker = hostilesUnlocked && deliveryNumber >= 3;
    const maxHostilesThisTrip = 3;
    let hostilesAssigned = 0;
    let lastPeaceful: MonsterArchetype | null = null;

    plan[townId] = picked.map((triggerProgress, i) => {
      let archetype: MonsterArchetype;

      if (!hostilesUnlocked) {
        // Tutorial and Nights 1-2: zero hostile monsters — only peaceful sightings/uncanny watchers
        if (options?.tutorialCompleted === false || (day === undefined && deliveryNumber <= 1)) {
          archetype = 'distant_silhouette';
        } else if (day === undefined && deliveryNumber === 2) {
          archetype = UNCANNY_ARCHETYPES[Math.floor(rng() * UNCANNY_ARCHETYPES.length)];
        } else {
          archetype = pickHarmlessSighting(rng, day, lastPeaceful);
        }
      } else {
        // Day 3+ (with tutorial completed): keep hostiles capped <= 3 per trip while peaceful
        // observer sightings fill additional slots up to 5 (Day 4) or 6 (Day 5+)
        const remainingSlots = picked.length - i;
        const eerieChance =
          picked.length >= 4
            ? 0.42
            : picked.length >= 2 && i === 0
            ? 0.32
            : 0.18;
        const mustBePeaceful = hostilesAssigned >= maxHostilesThisTrip;
        if (mustBePeaceful || (rng() < eerieChance && (hostilesAssigned > 0 || remainingSlots > 1))) {
          archetype = pickHarmlessSighting(rng, day, lastPeaceful);
        } else if (day !== undefined) {
          const stalkerChance = allowJumpscareStalker
            ? Math.min(0.36, 0.18 + Math.max(0, day - 3) * 0.06)
            : 0;
          const roll = rng();
          if (allowJumpscareStalker && roll < stalkerChance) {
            archetype = 'jumpscare_stalker';
          } else if ((i === picked.length - 1 && rng() < 0.52) || rng() < 0.32) {
            archetype = exclusive;
          } else {
            const latePool = allowJumpscareStalker
              ? LATE_NIGHT_ARCHETYPES
              : NON_STALKER_LATE_ARCHETYPES;
            archetype = latePool[Math.floor(rng() * latePool.length)];
          }
          hostilesAssigned += 1;
        } else if (i === picked.length - 1 && rng() < 0.6) {
          archetype = exclusive;
          hostilesAssigned += 1;
        } else if (rng() < 0.35) {
          archetype = exclusive;
          hostilesAssigned += 1;
        } else {
          archetype =
            COMMON_HOSTILE_ARCHETYPES[Math.floor(rng() * COMMON_HOSTILE_ARCHETYPES.length)];
          hostilesAssigned += 1;
        }
      }

      if (!isHostileArchetype(archetype)) {
        lastPeaceful = archetype;
      }

      return {
        id: `${townId}-${dirTag}-enc-${i + 1}`,
        townId,
        triggerProgress,
        archetype,
        triggered: false,
        resolved: false,
      };
    });
  }

  return plan;
}

export const ON_ROAD_MAX_ENCOUNTER_CHANCES = 6;
export const OFF_ROAD_MIN_ENCOUNTER_CHANCES = 1;
export const OFF_ROAD_MAX_ENCOUNTER_CHANCES = 6;
export const OFF_ROAD_DISTANCE_THRESHOLD = 14;

export interface OffRoadEncounterSlot extends RouteEncounterSlot {
  triggerTravelDist: number;
}

export type EncounterZoneMode = 'on_road' | 'off_road';

export function getEncounterZoneMode(
  x: number,
  z: number,
  threshold = OFF_ROAD_DISTANCE_THRESHOLD
): EncounterZoneMode {
  return distanceToAnyRoad(x, z) <= threshold ? 'on_road' : 'off_road';
}

export function getNearestTownSector(x: number, z: number): TownId {
  const dA = Math.hypot(x - TOWN_A.x, z - TOWN_A.z);
  const dB = Math.hypot(x - TOWN_B.x, z - TOWN_B.z);
  const dC = Math.hypot(x - TOWN_C.x, z - TOWN_C.z);
  if (dA <= dB && dA <= dC) return 'mushroom_skylight';
  if (dB <= dC) return 'mirror_bridge';
  return 'willow_root';
}

/**
 * Off-road exploration across the forest follows the day curve when `day` is provided:
 * - Days 1-3: 1..3 spaced encounters (peaceful only on Days 1-2)
 * - Day 4: up to 5 encounters; Day 5+: up to 6 encounters (hostiles capped <= 3)
 */
export function rollOffRoadEncounterCount(
  deliveryNumber = 3,
  rng: () => number = Math.random,
  aggroScale = 1,
  options?: RouteEncounterOptions
): number {
  const day = options?.day;
  const r = Math.min(0.999999, Math.max(0, rng()));

  if (day !== undefined) {
    if (!areHostileMonstersUnlocked(deliveryNumber, options) || day <= 3) {
      if (day === 1) return r < 0.45 ? 1 : r < 0.85 ? 2 : 3;
      if (day === 2) return r < 0.25 ? 1 : r < 0.68 ? 2 : 3;
      return r < 0.16 ? 1 : r < 0.54 ? 2 : 3;
    }
    if (day === 4) {
      const calm = aggroScale < 1 ? 1 - aggroScale : 0;
      const fierce = aggroScale > 1 ? aggroScale - 1 : 0;
      return pickWeightedCount(r, [
        { count: 2, weight: Math.max(0.06, 0.12 + calm * 0.14) },
        { count: 3, weight: 0.28 },
        { count: 4, weight: 0.34 },
        { count: 5, weight: Math.max(0.14, 0.26 - calm * 0.12 + fierce * 0.12) },
      ]);
    }
    const calm = aggroScale < 1 ? 1 - aggroScale : 0;
    const fierce = aggroScale > 1 ? aggroScale - 1 : 0;
    return pickWeightedCount(r, [
      { count: 3, weight: Math.max(0.08, 0.16 + calm * 0.14) },
      { count: 4, weight: 0.26 },
      { count: 5, weight: 0.30 },
      { count: 6, weight: Math.max(0.14, 0.28 - calm * 0.14 + fierce * 0.12) },
    ]);
  }

  let pFive = 0.52;
  if (!areHostileMonstersUnlocked(deliveryNumber, options)) {
    pFive = 0.22;
  } else {
    pFive = Math.min(0.8, 0.55 + Math.max(0, deliveryNumber - 3) * 0.08);
  }

  if (aggroScale < 1) {
    pFive = Math.max(0.15, pFive - (1 - aggroScale) * 0.25);
  } else if (aggroScale > 1) {
    pFive = Math.min(0.92, pFive + (aggroScale - 1) * 0.2);
  }

  return r < pFive ? 5 : 4;
}

const OFF_ROAD_DIST_WINDOWS: Record<number, readonly number[]> = {
  1: [42],
  2: [32, 118],
  3: [26, 84, 152],
  4: [22, 74, 130, 188],
  5: [20, 62, 108, 156, 206],
  6: [18, 56, 96, 138, 182, 226],
};

export function generateOffRoadEncounterPlan(
  deliveryNumber = 3,
  rng: () => number = Math.random,
  aggroScale = 1,
  options?: RouteEncounterOptions
): OffRoadEncounterSlot[] {
  const count = rollOffRoadEncounterCount(deliveryNumber, rng, aggroScale, options);
  const hostilesUnlocked = areHostileMonstersUnlocked(deliveryNumber, options);
  const day = options?.day;
  const dirTag = options?.direction ?? 'wild';
  const allowJumpscareStalker = hostilesUnlocked && deliveryNumber >= 3;

  const baseWindows = OFF_ROAD_DIST_WINDOWS[Math.min(6, Math.max(1, count))] ?? OFF_ROAD_DIST_WINDOWS[4];

  const slots: OffRoadEncounterSlot[] = [];
  let hostilesAssigned = 0;
  let lastPeaceful: MonsterArchetype | null = null;
  for (let i = 0; i < count; i++) {
    const baseDist = baseWindows[i] ?? 24 + i * 38;
    const jitter = (rng() - 0.5) * 10;
    const triggerTravelDist = Math.max(14, Math.round(baseDist + jitter));

    const sectorRoll = rng();
    const sectorTown: TownId =
      sectorRoll < 0.34
        ? 'mushroom_skylight'
        : sectorRoll < 0.67
        ? 'mirror_bridge'
        : 'willow_root';
    const exclusive = ROUTE_EXCLUSIVE_MONSTER[sectorTown];

    let archetype: MonsterArchetype;
    if (!hostilesUnlocked) {
      // Tutorial and Nights 1-2: off-road stays free of hostile monsters (only peaceful/uncanny sightings)
      archetype =
        options?.tutorialCompleted === false || (day === undefined && deliveryNumber <= 1)
          ? 'distant_silhouette'
          : pickHarmlessSighting(rng, day, lastPeaceful);
    } else if (hostilesAssigned >= 3 || rng() < (count >= 4 ? 0.34 : 0.22)) {
      // Night 3+: keep organic eerie sightings mixed into wild forest runs while hostiles stay capped <= 3
      archetype = pickHarmlessSighting(rng, day, lastPeaceful);
    } else if (day !== undefined) {
      const stalkerChance = allowJumpscareStalker
        ? Math.min(0.38, 0.2 + Math.max(0, day - 3) * 0.06)
        : 0;
      const roll = rng();
      if (allowJumpscareStalker && roll < stalkerChance) {
        archetype = 'jumpscare_stalker';
      } else if (rng() < 0.32) {
        archetype = exclusive;
      } else {
        const latePool = allowJumpscareStalker
          ? LATE_NIGHT_ARCHETYPES
          : NON_STALKER_LATE_ARCHETYPES;
        archetype = latePool[Math.floor(rng() * latePool.length)];
      }
      hostilesAssigned += 1;
    } else if (rng() < 0.34) {
      archetype = exclusive;
      hostilesAssigned += 1;
    } else {
      archetype = COMMON_HOSTILE_ARCHETYPES[Math.floor(rng() * COMMON_HOSTILE_ARCHETYPES.length)];
      hostilesAssigned += 1;
    }

    if (!isHostileArchetype(archetype)) {
      lastPeaceful = archetype;
    }

    slots.push({
      id: `offroad-${dirTag}-enc-${i + 1}`,
      townId: sectorTown,
      triggerProgress: (i + 1) / count,
      triggerTravelDist,
      archetype,
      triggered: false,
      resolved: false,
    });
  }

  return slots;
}

export function clampOffRoadMonsterSpawn(
  x: number,
  z: number,
  playerX: number,
  playerZ: number
): { x: number; z: number } {
  let sx = x;
  let sz = z;

  const r = Math.hypot(sx, sz);
  const maxR = WORLD_RADIUS - 14;
  if (r > maxR && r > 0.001) {
    sx = (sx / r) * maxR;
    sz = (sz / r) * maxR;
  }

  // Push outside Cabin & Town sanctuary perimeters if a forward spawn clipped inside one
  const pushOutsideCircle = (cx: number, cz: number, minRad: number) => {
    const dx = sx - cx;
    const dz = sz - cz;
    const d = Math.hypot(dx, dz);
    if (d < minRad) {
      const fx = d > 0.01 ? dx / d : sx - playerX;
      const fz = d > 0.01 ? dz / d : sz - playerZ;
      const fl = Math.hypot(fx, fz) || 1;
      sx = cx + (fx / fl) * minRad;
      sz = cz + (fz / fl) * minRad;
    }
  };

  pushOutsideCircle(CABIN_CENTER.x, CABIN_CENTER.z, CABIN_SAFE_ZONE_RADIUS);
  pushOutsideCircle(TOWN_A.x, TOWN_A.z, 36);
  pushOutsideCircle(TOWN_B.x, TOWN_B.z, 36);
  pushOutsideCircle(TOWN_C.x, TOWN_C.z, 36);

  return { x: sx, z: sz };
}

export interface ForwardSpawnInput {
  playerX: number;
  playerZ: number;
  moveDirX?: number;
  moveDirZ?: number;
  forwardX?: number;
  forwardZ?: number;
  velocityX?: number;
  velocityZ?: number;
  forwardDist?: number;
  lateralOffset?: number;
  archetype?: MonsterArchetype;
  routePointAhead?: { x: number; z: number; tx: number; tz: number };
  roadSampleAhead?: { x: number; z: number; tx: number; tz: number };
  roadSampleBehind?: { x: number; z: number; tx: number; tz: number };
  mirrorPuddles?: ReadonlyArray<{ x: number; z: number }>;
  sideSign?: 1 | -1;
  rng?: () => number;
}

/**
 * Always spawns an approaching monster strictly inside the player's forward directional cone
 * (never behind the player's back, whether traveling outbound or inbound).
 */
export function computeForwardMonsterSpawn(input: ForwardSpawnInput): {
  x: number;
  z: number;
  forwardDot: number;
} {
  const rng = input.rng ?? Math.random;
  const sideSign = input.sideSign ?? (rng() > 0.5 ? 1 : -1);

  const rawFx = input.moveDirX ?? input.forwardX ?? 0;
  const rawFz = input.moveDirZ ?? input.forwardZ ?? 1;
  const fLen = Math.hypot(rawFx, rawFz) || 1;
  let dirX = rawFx / fLen;
  let dirZ = rawFz / fLen;

  const vx = input.velocityX ?? 0;
  const vz = input.velocityZ ?? 0;
  const speed = Math.hypot(vx, vz);
  if (speed > 0.75) {
    const vnx = vx / speed;
    const vnz = vz / speed;
    if (vnx * dirX + vnz * dirZ > 0.2) {
      const bx = dirX * 0.7 + vnx * 0.3;
      const bz = dirZ * 0.7 + vnz * 0.3;
      const bLen = Math.hypot(bx, bz) || 1;
      dirX = bx / bLen;
      dirZ = bz / bLen;
    }
  }

  const scorePoint = (px: number, pz: number) => {
    const dx = px - input.playerX;
    const dz = pz - input.playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.001) return { dist: 0, dot: 0 };
    return { dist, dot: (dx * dirX + dz * dirZ) / dist };
  };

  const candidates = [
    input.routePointAhead,
    input.roadSampleAhead,
    input.roadSampleBehind,
  ].filter((pt): pt is { x: number; z: number; tx: number; tz: number } => Boolean(pt));

  let chosenSample: { x: number; z: number; tx: number; tz: number } | undefined;
  let bestScore = -Infinity;
  for (const pt of candidates) {
    const ev = scorePoint(pt.x, pt.z);
    if (ev.dist >= 10 && ev.dot >= 0.65 && ev.dot > bestScore) {
      bestScore = ev.dot;
      chosenSample = pt;
    }
  }

  const defaultDist =
    input.forwardDist ??
    (input.archetype === 'distant_silhouette'
      ? 24
      : input.archetype === 'tall_big_eyes'
      ? 20
      : 16);

  const perpDefaultX = -dirZ;
  const perpDefaultZ = dirX;
  const lat = input.lateralOffset ?? 2.4 * sideSign;

  let spawnX: number;
  let spawnZ: number;

  if (chosenSample) {
    const perpX = -chosenSample.tz;
    const perpZ = chosenSample.tx;
    if (input.lateralOffset !== undefined) {
      spawnX = chosenSample.x + perpX * input.lateralOffset;
      spawnZ = chosenSample.z + perpZ * input.lateralOffset;
    } else if (input.archetype === 'distant_silhouette') {
      spawnX = chosenSample.x + perpX * 4.2 * sideSign;
      spawnZ = chosenSample.z + perpZ * 4.2 * sideSign;
    } else if (input.archetype === 'peeking_gnome') {
      spawnX = chosenSample.x + perpX * 4.4 * sideSign;
      spawnZ = chosenSample.z + perpZ * 4.4 * sideSign;
    } else if (input.archetype === 'tall_big_eyes') {
      spawnX = chosenSample.x + perpX * 10.5 * sideSign;
      spawnZ = chosenSample.z + perpZ * 10.5 * sideSign;
    } else if (input.archetype === 'smooth_watcher') {
      spawnX = chosenSample.x + perpX * 3.8 * sideSign;
      spawnZ = chosenSample.z + perpZ * 3.8 * sideSign;
    } else if (input.archetype === 'spore_crawler') {
      spawnX = chosenSample.x + perpX * 2.1 * sideSign;
      spawnZ = chosenSample.z + perpZ * 2.1 * sideSign;
    } else if (input.archetype === 'drowned_reflection') {
      const frontPuddle = input.mirrorPuddles?.find((p) => {
        const ev = scorePoint(p.x, p.z);
        return ev.dist >= 10 && ev.dist <= 38 && ev.dot >= 0.65;
      });
      if (frontPuddle) {
        spawnX = frontPuddle.x;
        spawnZ = frontPuddle.z;
      } else {
        spawnX = chosenSample.x + perpX * 1.4 * sideSign;
        spawnZ = chosenSample.z + perpZ * 1.4 * sideSign;
      }
    } else if (input.archetype === 'vine_hanged') {
      spawnX = chosenSample.x + perpX * 1.1 * sideSign;
      spawnZ = chosenSample.z + perpZ * 1.1 * sideSign;
    } else {
      spawnX = chosenSample.x + perpX * 2.4 * sideSign;
      spawnZ = chosenSample.z + perpZ * 2.4 * sideSign;
    }
  } else {
    spawnX = input.playerX + dirX * defaultDist + perpDefaultX * lat;
    spawnZ = input.playerZ + dirZ * defaultDist + perpDefaultZ * lat;
  }

  const minDist =
    input.archetype === 'distant_silhouette'
      ? 20
      : input.archetype === 'tall_big_eyes'
      ? 18
      : 10.5;
  const maxDist = 42;

  let finalEval = scorePoint(spawnX, spawnZ);
  if (finalEval.dot < 0.68 || finalEval.dist < minDist || finalEval.dist > maxDist) {
    // Guarantee placement strictly inside front cone (<= ~24 deg off center -> dot >= 0.91)
    const coneAngle = sideSign * (0.1 + rng() * 0.28);
    const cosA = Math.cos(coneAngle);
    const sinA = Math.sin(coneAngle);
    const rotX = dirX * cosA - dirZ * sinA;
    const rotZ = dirX * sinA + dirZ * cosA;
    const desiredDist = Math.max(minDist, Math.min(maxDist, defaultDist));
    spawnX = input.playerX + rotX * desiredDist;
    spawnZ = input.playerZ + rotZ * desiredDist;
    finalEval = scorePoint(spawnX, spawnZ);
  }

  return {
    x: spawnX,
    z: spawnZ,
    forwardDot: finalEval.dot,
  };
}

export function nextLanternMode(current: LanternMode): LanternMode {
  if (current === 'strong') return 'low';
  if (current === 'low') return 'off';
  return 'strong';
}

export interface LanternLightProfile {
  effectiveState: 'strong' | 'low' | 'off' | 'ember';
  label: string;
  radius: number;
  intensity: number;
  oilDrainPerSec: number;
}

export function getLanternLightProfile(
  mode: LanternMode,
  oil: number,
  atmosphereWarmth: number,
  isInCabin = false,
  drainMultiplier = 1,
  lanternLevel = 0,
  lang: GameLanguage = 'pt-BR'
): LanternLightProfile {
  const en = lang === 'en';
  const radiusMult = 1 + Math.max(0, Math.min(3, lanternLevel)) * 0.22;

  if (oil <= 0.01) {
    return {
      effectiveState: 'ember',
      label: en ? 'Ember Glow' : 'Brasa no Pavio',
      radius: 4.8,
      intensity: 0.52 * Math.max(0.8, atmosphereWarmth),
      oilDrainPerSec: 0,
    };
  }
  if (mode === 'off') {
    return {
      effectiveState: 'off',
      label: en ? 'Off' : 'Apagado',
      radius: 1.5,
      intensity: 0.03,
      oilDrainPerSec: 0,
    };
  }
  if (mode === 'low') {
    return {
      effectiveState: 'low',
      label: en ? 'Low Light' : 'Luz Baixa',
      radius: Number((12.5 * radiusMult).toFixed(2)),
      intensity: 2.15 * atmosphereWarmth,
      oilDrainPerSec: (isInCabin ? 0.06 : 0.30) * drainMultiplier,
    };
  }
  return {
    effectiveState: 'strong',
    label: en ? 'Strong Light' : 'Luz Forte',
    radius: Number((28 * radiusMult).toFixed(2)),
    intensity: 5.55 * atmosphereWarmth,
    oilDrainPerSec: (isInCabin ? 0.15 : 1.15) * drainMultiplier,
  };
}

export function isPointInViewCone(
  camX: number,
  camZ: number,
  forwardX: number,
  forwardZ: number,
  targetX: number,
  targetZ: number,
  minCos: number
): { inCone: boolean; cos: number; dist: number; pan: number } {
  const dx = targetX - camX;
  const dz = targetZ - camZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return { inCone: true, cos: 1, dist: 0, pan: 0 };

  const fLen = Math.hypot(forwardX, forwardZ) || 1;
  const fx = forwardX / fLen;
  const fz = forwardZ / fLen;
  const nx = dx / dist;
  const nz = dz / dist;

  const cos = fx * nx + fz * nz;
  const rightX = -fz;
  const rightZ = fx;
  const pan = Math.max(-1, Math.min(1, nx * rightX + nz * rightZ));

  return {
    inCone: cos >= minCos,
    cos,
    dist,
    pan,
  };
}

export const MONSTER_MAX_ACTIVE_SECONDS = 120;

export type MonsterBehaviorState =
  | 'idle'
  | 'stalking'
  | 'frozen'
  | 'passing'
  | 'telegraph'
  | 'charging'
  | 'recover'
  | 'scared'
  | 'fleeing'
  | 'hiding'
  | 'sinking'
  | 'pulling'
  | 'descending'
  | 'leaping'
  | 'dissolving'
  | 'retreating';

export interface MonsterSimState {
  id: string;
  archetype: MonsterArchetype;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  yaw: number;
  state: MonsterBehaviorState;
  timer: number;
  cooldown: number;
  stillTimer: number;
  stealProgress: number;
  chargeVx: number;
  chargeVz: number;
  stareTimer?: number;
  headTilt?: number;
  pullTimer?: number;
  pullDirX?: number;
  pullDirZ?: number;
  struggleProgress?: number;
  hangHeight?: number;
  reactionGraceTimer?: number;
  activeTimer?: number;
  dissolveTimer?: number;
  fleeGraceTimer?: number;
  crouchNoticeTimer?: number;
  crouchNoticeCooldown?: number;
}

export function createMonsterSimState(
  id: string,
  archetype: MonsterArchetype,
  x: number,
  z: number
): MonsterSimState {
  return {
    id,
    archetype,
    homeX: x,
    homeZ: z,
    x,
    z,
    yaw: 0,
    state: 'idle',
    timer: 0,
    cooldown: 0,
    stillTimer: 0,
    stealProgress: 0,
    chargeVx: 0,
    chargeVz: 0,
    stareTimer: 0,
    headTilt: 0,
    pullTimer: 0,
    pullDirX: 0,
    pullDirZ: 0,
    struggleProgress: 0,
    hangHeight: archetype === 'vine_hanged' ? 3.8 : 0,
    reactionGraceTimer: 0,
    activeTimer: 0,
    dissolveTimer: 0,
    fleeGraceTimer: 0,
    crouchNoticeTimer: 0,
    crouchNoticeCooldown: 0,
  };
}

export interface PlayerObserveContext {
  x: number;
  z: number;
  forwardX: number;
  forwardZ: number;
  speed: number;
  lookDelta: number;
  lanternState: 'strong' | 'low' | 'off' | 'ember';
  isMounted: boolean;
  inCabin: boolean;
  speedMult: number;
  reactionMult?: number;
  damageMult?: number;
  roadNearestX?: number;
  roadNearestZ?: number;
  roadDist?: number;
  inPuddle?: boolean;
  struggleInput?: boolean;
  hasParcelBox?: boolean;
  recoverParcelInput?: boolean;
  playerAltitude?: number;
  crouching?: boolean;
  breathRevelationSeen?: boolean;
}

export interface MonsterStepEvents {
  hitPlayer: boolean;
  stoleItem: boolean;
  telegraphPan: number | null;
  fairyScared: boolean;
  dewPassedHarmlessly: boolean;
  startedPull?: boolean;
  pullDamage?: number;
  brokeFree?: boolean;
  pushBackDirX?: number;
  pushBackDirZ?: number;
  leaptAtPlayer?: boolean;
  vanishedEerie?: boolean;
  pullTickActive?: boolean;
  startedDissolve?: boolean;
  dissolvedTimeout?: boolean;
  stoleParcelBox?: boolean;
  recoveredParcelBox?: boolean;
  triggeredJumpscare?: boolean;
  retreatedSafeZone?: boolean;
}

function computeAwayFromRoadDir(
  playerX: number,
  playerZ: number,
  homeX: number,
  homeZ: number,
  roadNearestX?: number,
  roadNearestZ?: number
): { dx: number; dz: number } {
  if (roadNearestX !== undefined && roadNearestZ !== undefined) {
    const outX = playerX - roadNearestX;
    const outZ = playerZ - roadNearestZ;
    const outLen = Math.hypot(outX, outZ);
    if (outLen > 0.35) {
      return { dx: outX / outLen, dz: outZ / outLen };
    }
  }
  const hx = homeX - playerX;
  const hz = homeZ - playerZ;
  const hLen = Math.hypot(hx, hz);
  if (hLen > 0.25) {
    return { dx: hx / hLen, dz: hz / hLen };
  }
  return { dx: 1, dz: 0 };
}

function stepPullingState(
  m: MonsterSimState,
  player: PlayerObserveContext,
  view: { inCone: boolean; cos: number; dist: number; pan: number },
  dt: number,
  events: MonsterStepEvents
): MonsterStepEvents {
  events.pullTickActive = true;
  m.pullTimer = Math.max(0, (m.pullTimer ?? 30) - dt);
  const dirX = m.pullDirX ?? 1;
  const dirZ = m.pullDirZ ?? 0;

  // Keep monster locked right beside/ahead of player during drag
  m.x = player.x + dirX * 1.45;
  m.z = player.z + dirZ * 1.45;
  m.yaw = Math.atan2(player.x - m.x, player.z - m.z);

  const dps =
    12.0 *
    Math.min(1.45, Math.max(1.0, player.speedMult * 0.92)) *
    (player.damageMult ?? 1.0);
  events.pullDamage = dps * dt;

  // Resistance bar fills on rapid [E] or [Space] taps and decays slowly if player stops mashing
  let progress = m.struggleProgress ?? 0;
  if (player.struggleInput) {
    progress += 0.19;
  } else {
    progress -= dt * 0.24;
  }
  if (view.inCone && player.lanternState === 'strong') {
    progress += dt * 0.14;
  }
  m.struggleProgress = Math.max(0, Math.min(1.15, progress));

  if (m.struggleProgress >= 1.0) {
    m.state = 'recover';
    m.timer = 3.2;
    m.cooldown = 5.2;
    m.pullTimer = 0;
    m.struggleProgress = 0;
    // Shove monster back deeper into brush so player has room to sprint to the road/dragonfly
    m.x += dirX * 5.8;
    m.z += dirZ * 5.8;
    events.brokeFree = true;
    events.pushBackDirX = -dirX;
    events.pushBackDirZ = -dirZ;
    events.pullTickActive = false;
  }
  return events;
}

function beginPullIntoForest(
  m: MonsterSimState,
  player: PlayerObserveContext,
  events: MonsterStepEvents
): MonsterStepEvents {
  const away = computeAwayFromRoadDir(
    player.x,
    player.z,
    m.homeX,
    m.homeZ,
    player.roadNearestX,
    player.roadNearestZ
  );
  m.state = 'pulling';
  m.pullDirX = away.dx;
  m.pullDirZ = away.dz;
  m.pullTimer = 30.0;
  m.struggleProgress = 0.08;
  m.reactionGraceTimer = 0;
  events.startedPull = true;
  events.pullTickActive = true;
  return events;
}

export function stepMonsterAI(
  m: MonsterSimState,
  player: PlayerObserveContext,
  dt: number
): MonsterStepEvents {
  const events: MonsterStepEvents = {
    hitPlayer: false,
    stoleItem: false,
    telegraphPan: null,
    fairyScared: false,
    dewPassedHarmlessly: false,
  };

  m.cooldown = Math.max(0, m.cooldown - dt);
  const reactionMult = player.reactionMult ?? 1.0;

  // Cabin perimeter & town sanctuaries are safe zones: immediately halt pursuit and flee into the woods
  if (player.inCabin) {
    m.stillTimer = 0;
    m.stealProgress = 0;
    m.pullTimer = 0;
    m.struggleProgress = 0;
    m.reactionGraceTimer = 0;
    m.fleeGraceTimer = 0;
    m.cooldown = Math.max(m.cooldown, 12.0);
    if (m.state !== 'retreating' && m.state !== 'passing') {
      m.state = 'retreating';
      m.timer = 1.5;
      events.retreatedSafeZone = true;
    }
    if (m.state === 'retreating') {
      let outX = m.x - CABIN_CENTER.x;
      let outZ = m.z - CABIN_CENTER.z;
      let outLen = Math.hypot(outX, outZ);
      if (outLen < 0.1) {
        outX = m.x - player.x;
        outZ = m.z - player.z;
        outLen = Math.hypot(outX, outZ);
      }
      if (outLen < 0.01) {
        outX = 0;
        outZ = 1;
        outLen = 1;
      }
      const nx = outX / outLen;
      const nz = outZ / outLen;
      m.x += nx * 10.5 * dt;
      m.z += nz * 10.5 * dt;
      m.yaw = Math.atan2(nx, nz);
      m.timer = Math.max(0, m.timer - dt);
      if (m.timer <= 0) {
        m.state = 'passing';
        m.timer = 0;
      }
    }
    return events;
  }

  // Handle 120-second active presence timeout & mist dissolution
  if (m.state === 'dissolving') {
    m.dissolveTimer = Math.max(0, (m.dissolveTimer ?? 1.6) - dt);
    if (m.dissolveTimer <= 0) {
      m.state = 'passing';
      m.timer = 0;
      events.dissolvedTimeout = true;
    }
    return events;
  }

  m.activeTimer = (m.activeTimer ?? 0) + dt;
  if (
    m.activeTimer >= MONSTER_MAX_ACTIVE_SECONDS &&
    m.state !== 'pulling' &&
    m.state !== 'passing' &&
    m.state !== 'fleeing'
  ) {
    m.state = 'dissolving';
    m.dissolveTimer = 1.6;
    events.startedDissolve = true;
    return events;
  }

  const view = isPointInViewCone(
    player.x,
    player.z,
    player.forwardX,
    player.forwardZ,
    m.x,
    m.z,
    0.58 // ~54 deg half cone matches 70deg FOV perspective cleanly
  );

  // Post-revelation detail: when Muscimol crouches near a fog creature, it briefly
  // pauses its attack/chase and turns its head toward Muscimol for an instant before resuming.
  m.crouchNoticeCooldown = Math.max(0, (m.crouchNoticeCooldown ?? 0) - dt);
  if (
    player.breathRevelationSeen &&
    player.crouching &&
    !player.isMounted &&
    m.state !== 'pulling' &&
    m.state !== 'passing' &&
    m.state !== 'retreating' &&
    m.state !== 'scared' &&
    m.state !== 'fleeing'
  ) {
    if ((m.crouchNoticeTimer ?? 0) > 0) {
      m.crouchNoticeTimer = Math.max(0, (m.crouchNoticeTimer ?? 0) - dt);
      return events;
    }
    if ((m.crouchNoticeCooldown ?? 0) <= 0 && view.dist < 18.0 && view.dist > 1.35) {
      m.crouchNoticeTimer = 0.72;
      m.crouchNoticeCooldown = 14.0;
      return events;
    }
  } else if ((m.crouchNoticeTimer ?? 0) > 0) {
    m.crouchNoticeTimer = 0;
  }

  // =========================================================================
  // ENTREGA 1: VULTO DISTANTE NA NÉVOA (Zero danger, pure atmosphere)
  // =========================================================================
  if (m.archetype === 'distant_silhouette') {
    m.yaw = Math.atan2(player.x - m.x, player.z - m.z);
    if (m.state === 'sinking') {
      m.timer -= dt;
      m.x += (m.homeX - player.x) * 0.35 * dt;
      m.z += (m.homeZ - player.z) * 0.35 * dt;
      if (m.timer <= 0) {
        m.state = 'passing';
        m.timer = 0;
      }
      return events;
    }
    if (view.dist < 17) {
      m.state = 'sinking';
      m.timer = 1.1;
      events.vanishedEerie = true;
    }
    return events;
  }

  // =========================================================================
  // ENTREGA 2 (INOFENSIVAS / UNCANNY VALLEY - ZERO DAMAGE)
  // =========================================================================
  if (m.archetype === 'peeking_gnome') {
    m.yaw = Math.atan2(player.x - m.x, player.z - m.z);
    if (m.state === 'hiding') {
      m.timer -= dt;
      const awayX = m.homeX - player.x;
      const awayZ = m.homeZ - player.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      m.x += (awayX / len) * 6.5 * dt;
      m.z += (awayZ / len) * 6.5 * dt;
      if (m.timer <= 0) {
        m.state = 'passing';
        m.timer = 0;
      }
      return events;
    }

    if (view.dist < 24 && view.inCone && view.cos > 0.84) {
      m.state = 'hiding';
      m.timer = 0.85;
      events.vanishedEerie = true;
    } else if (view.dist < 4.5) {
      m.state = 'hiding';
      m.timer = 0.85;
      events.vanishedEerie = true;
    }
    return events;
  }

  if (m.archetype === 'tall_big_eyes') {
    // Always rotates head & body smoothly to track the player
    m.yaw = Math.atan2(player.x - m.x, player.z - m.z);
    if (m.state === 'sinking' || m.state === 'hiding') {
      m.timer -= dt;
      if (m.state === 'hiding') {
        const awayX = m.x - player.x;
        const awayZ = m.z - player.z;
        const len = Math.hypot(awayX, awayZ) || 1;
        m.x += (awayX / len) * 9.5 * dt;
        m.z += (awayZ / len) * 9.5 * dt;
      }
      if (m.timer <= 0) {
        m.state = 'passing';
        m.timer = 0;
      }
      return events;
    }

    if (view.inCone && view.cos > 0.82 && view.dist < 32) {
      m.stareTimer = (m.stareTimer ?? 0) + dt;
    } else {
      m.stareTimer = Math.max(0, (m.stareTimer ?? 0) - dt * 0.5);
    }

    if (view.dist < 8.5 || (m.stareTimer ?? 0) >= 2.6) {
      m.state = (m.stareTimer ?? 0) >= 2.6 ? 'sinking' : 'hiding';
      m.timer = 1.1;
      events.vanishedEerie = true;
    }
    return events;
  }

  if (m.archetype === 'smooth_watcher') {
    m.yaw = Math.atan2(player.x - m.x, player.z - m.z);
    m.timer += dt;
    // Unnatural slow neck tilting angles while player passes by
    const slowTilt = Math.sin(m.timer * 1.45) * 0.58;
    const twitch = Math.sin(m.timer * 5.2) > 0.92 ? 0.34 : 0;
    m.headTilt = slowTilt + twitch;
    if (m.timer > 22 && view.dist > 28) {
      m.state = 'passing';
      m.timer = 0;
    }
    return events;
  }

  // =========================================================================
  // ENTREGA 3+: MONSTROS HOSTIS (COMUNS + EXCLUSIVOS DE ROTA)
  // =========================================================================

  // Handle active drag-into-forest state for any pull-capable monster
  if (m.state === 'pulling') {
    return stepPullingState(m, player, view, dt, events);
  }

  if (m.state === 'recover') {
    m.timer -= dt;
    if (m.timer <= 0) {
      m.state = 'idle';
    }
    return events;
  }

  // 1. ESTÁTUA DE MUSGO (Freeze when viewed; when looked away -> stalks & grabs/drags into forest!)
  if (m.archetype === 'moss_statue') {
    if (view.dist < 28 && view.inCone) {
      m.state = 'frozen';
      m.reactionGraceTimer = 0;
      return events;
    }

    if (view.dist < 26 && m.cooldown <= 0) {
      m.state = 'stalking';
      const moveSpeed = 4.8 * player.speedMult;
      const dx = player.x - m.x;
      const dz = player.z - m.z;
      const len = Math.hypot(dx, dz) || 1;
      m.x += (dx / len) * moveSpeed * dt;
      m.z += (dz / len) * moveSpeed * dt;
      m.yaw = Math.atan2(dx, dz);

      if (len < 1.85) {
        events.hitPlayer = true;
        return beginPullIntoForest(m, player, events);
      }
    } else {
      m.state = 'idle';
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.45);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.45);
    }
    return events;
  }

  // 2. PUXADOR DAS SOMBRAS (Comum - obriga olhar diretamente ao recuar/passar; se desviar o olhar, puxa para o mato!)
  if (m.archetype === 'shadow_puller') {
    if (view.dist < 24 && view.inCone) {
      m.state = 'frozen';
      m.yaw = Math.atan2(player.x - m.x, player.z - m.z);
      m.reactionGraceTimer = 0;
      return events;
    }

    if (view.dist < 17 && m.cooldown <= 0) {
      m.reactionGraceTimer = (m.reactionGraceTimer ?? 0) + dt;
      const graceLimit = 0.62 * reactionMult;
      if (m.reactionGraceTimer >= graceLimit) {
        m.state = 'stalking';
        const dashSpeed = 9.2 * player.speedMult;
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const len = Math.hypot(dx, dz) || 1;
        m.x += (dx / len) * dashSpeed * dt;
        m.z += (dz / len) * dashSpeed * dt;
        m.yaw = Math.atan2(dx, dz);

        if (len < 2.2) {
          events.hitPlayer = true;
          return beginPullIntoForest(m, player, events);
        }
      }
    } else {
      m.reactionGraceTimer = 0;
      m.state = 'idle';
    }
    return events;
  }

  // 3. RASTREADOR DE ORVALHO (Comum - ficar totalmente parado e com lampião baixo/apagado até passar; se falhar e encostar, puxa!)
  if (m.archetype === 'dew_tracker') {
    if (m.state === 'passing') {
      m.timer -= dt;
      const awayX = m.homeX - player.x;
      const awayZ = m.homeZ - player.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      m.x += (awayX / len) * 3.8 * dt;
      m.z += (awayZ / len) * 3.8 * dt;
      if (m.timer <= 0) {
        m.state = 'idle';
        m.cooldown = 8.0;
        m.stillTimer = 0;
      }
      return events;
    }

    const dist = view.dist;
    const isPlayerStill = player.speed < 0.35 && player.lookDelta < 0.035;
    const isLightDim = player.lanternState !== 'strong';

    if (dist < 21 && m.cooldown <= 0) {
      if (isPlayerStill && isLightDim) {
        m.stillTimer += dt;
        m.state = 'idle';
        if (m.stillTimer >= 1.5) {
          m.state = 'passing';
          m.timer = 4.5;
          m.stillTimer = 0;
          events.dewPassedHarmlessly = true;
          return events;
        }
      } else {
        m.stillTimer = Math.max(0, m.stillTimer - dt * 2.0);
        m.state = 'stalking';
        const aggroMult = player.lanternState === 'strong' ? 1.25 : 1.0;
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const len = Math.hypot(dx, dz) || 1;
        m.x += (dx / len) * 4.3 * player.speedMult * aggroMult * dt;
        m.z += (dz / len) * 4.3 * player.speedMult * aggroMult * dt;
        m.yaw = Math.atan2(dx, dz);

        if (len < 1.8) {
          events.hitPlayer = true;
          return beginPullIntoForest(m, player, events);
        }
      }
    } else {
      m.stillTimer = 0;
      m.state = 'idle';
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.6);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.6);
    }
    return events;
  }

  // 4. CORREDOR DE ESPINHOS (Comum - telegraph + dash; se acertar o bote, agarra e arrasta)
  if (m.archetype === 'thorn_runner') {
    if (m.state === 'telegraph') {
      m.timer -= dt;
      const dx = player.x - m.x;
      const dz = player.z - m.z;
      m.yaw = Math.atan2(dx, dz);
      if (m.timer <= 0) {
        const len = Math.hypot(dx, dz) || 1;
        const dashSpeed = 14.5 * player.speedMult;
        m.chargeVx = (dx / len) * dashSpeed;
        m.chargeVz = (dz / len) * dashSpeed;
        m.state = 'charging';
        m.timer = 1.15;
      }
      return events;
    }

    if (m.state === 'charging') {
      m.timer -= dt;
      m.x += m.chargeVx * dt;
      m.z += m.chargeVz * dt;
      const distToPlayer = Math.hypot(player.x - m.x, player.z - m.z);
      if (distToPlayer < 1.75 && m.cooldown <= 0) {
        events.hitPlayer = true;
        return beginPullIntoForest(m, player, events);
      }
      if (m.timer <= 0) {
        m.state = 'recover';
        m.timer = 2.2 * reactionMult;
      }
      return events;
    }

    if (view.dist < 21 && m.cooldown <= 0) {
      m.state = 'telegraph';
      m.timer = 1.25 * reactionMult;
      events.telegraphPan = view.pan;
      return events;
    }

    m.state = 'idle';
    m.x += (m.homeX - m.x) * Math.min(1, dt * 0.7);
    m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.7);
    return events;
  }

  // 5. FADAS-GRALHA (Comum - tentam roubar/derrubar a caixa embalada no escuro; fogem com luz forte)
  if (m.archetype === 'magpie_fairy') {
    if (m.state === 'scared') {
      m.timer -= dt;
      const awayX = m.x - player.x;
      const awayZ = m.z - player.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      m.x += (awayX / len) * 11 * dt;
      m.z += (awayZ / len) * 11 * dt;
      if (m.timer <= 0) {
        m.state = 'idle';
        m.stealProgress = 0;
        m.cooldown = 7.0;
      }
      return events;
    }

    if (player.lanternState === 'strong' && view.dist < 16 && view.cos > 0.68) {
      m.state = 'scared';
      m.timer = 3.0;
      m.stealProgress = 0;
      events.fairyScared = true;
      return events;
    }

    const inDarkness = player.lanternState === 'off' || player.lanternState === 'ember';
    if (!inDarkness || player.isMounted || m.cooldown > 0) {
      m.state = 'idle';
      m.stealProgress = Math.max(0, m.stealProgress - dt * 0.8);
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.5);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.5);
      return events;
    }

    m.state = 'stalking';
    const fLen = Math.hypot(player.forwardX, player.forwardZ) || 1;
    const fx = player.forwardX / fLen;
    const fz = player.forwardZ / fLen;
    const sideSign = m.id.endsWith('1') ? 1 : -1;
    const edgeAngle = sideSign * 0.92;
    const cosA = Math.cos(edgeAngle);
    const sinA = Math.sin(edgeAngle);
    const edgeDirX = fx * cosA - fz * sinA;
    const edgeDirZ = fx * sinA + fz * cosA;
    const targetDist = Math.max(1.6, 5.2 - m.stealProgress * 3.6);
    const targetX = player.x + edgeDirX * targetDist;
    const targetZ = player.z + edgeDirZ * targetDist;

    m.x += (targetX - m.x) * Math.min(1, dt * 3.8 * player.speedMult);
    m.z += (targetZ - m.z) * Math.min(1, dt * 3.8 * player.speedMult);
    m.yaw = Math.atan2(player.x - m.x, player.z - m.z);

    m.stealProgress += dt * (0.28 / Math.max(0.65, reactionMult)) * player.speedMult;
    if (m.stealProgress >= 1.0) {
      m.stealProgress = 0;
      m.cooldown = 10.0;
      m.state = 'scared';
      m.timer = 2.5;
      events.stoleItem = true;
    }
    return events;
  }

  // 6. ESPORO-RASTEJANTE (Exclusivo Clarabóia dos Cogumelos - disfarça de cogumelo e salta se passar correndo perto; se acertar, agarra!)
  if (m.archetype === 'spore_crawler') {
    if (m.state === 'leaping') {
      m.timer -= dt;
      m.x += m.chargeVx * dt;
      m.z += m.chargeVz * dt;
      const dist = Math.hypot(player.x - m.x, player.z - m.z);
      if (dist < 1.85 && m.cooldown <= 0) {
        events.hitPlayer = true;
        return beginPullIntoForest(m, player, events);
      }
      if (m.timer <= 0) {
        m.state = 'recover';
        m.timer = 2.2 * reactionMult;
      }
      return events;
    }

    if (m.state === 'telegraph') {
      m.timer -= dt;
      const dx = player.x - m.x;
      const dz = player.z - m.z;
      m.yaw = Math.atan2(dx, dz);
      if (m.timer <= 0) {
        const len = Math.hypot(dx, dz) || 1;
        const leapSpeed = 13.5 * player.speedMult;
        m.chargeVx = (dx / len) * leapSpeed;
        m.chargeVz = (dz / len) * leapSpeed;
        m.state = 'leaping';
        m.timer = 0.85;
        events.leaptAtPlayer = true;
      }
      return events;
    }

    const triggerRadius = 9.5 + (1 - reactionMult) * 3.0;
    const isMovingFast = player.speed > 4.6 || player.isMounted;
    if (view.dist < triggerRadius && isMovingFast && m.cooldown <= 0) {
      m.state = 'telegraph';
      m.timer = 0.42 * reactionMult;
      events.telegraphPan = view.pan;
    } else {
      m.state = 'idle';
    }
    return events;
  }

  // 7. REFLEXO AFOGADO (Exclusivo Ponte do Espelho d'Água - surge nas poças/canais; puxa se pisar na água ou tirar os olhos dele)
  if (m.archetype === 'drowned_reflection') {
    const dist = view.dist;
    const steppedInWater = Boolean(player.inPuddle) && dist < 12;

    if (steppedInWater && m.cooldown <= 0) {
      events.hitPlayer = true;
      return beginPullIntoForest(m, player, events);
    }

    if (dist < 22 && view.inCone) {
      m.state = 'frozen';
      m.yaw = Math.atan2(player.x - m.x, player.z - m.z);
      m.reactionGraceTimer = 0;
      return events;
    }

    if (dist < 16.5 && m.cooldown <= 0) {
      m.reactionGraceTimer = (m.reactionGraceTimer ?? 0) + dt;
      if (m.reactionGraceTimer >= 0.58 * reactionMult) {
        m.state = 'stalking';
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const len = Math.hypot(dx, dz) || 1;
        m.x += (dx / len) * 8.4 * player.speedMult * dt;
        m.z += (dz / len) * 8.4 * player.speedMult * dt;
        m.yaw = Math.atan2(dx, dz);

        if (len < 2.2) {
          events.hitPlayer = true;
          return beginPullIntoForest(m, player, events);
        }
      }
    } else {
      m.reactionGraceTimer = 0;
      m.state = 'idle';
    }
    return events;
  }

  // 8. ENFORCADO DE CIPÓ (Exclusivo Raiz Oca do Salgueiro - desce dos galhos altos e exige apagar o lampião para não ser puxado)
  if (m.archetype === 'vine_hanged') {
    const dist = view.dist;
    m.yaw = Math.atan2(player.x - m.x, player.z - m.z);
    const lanternOff = player.lanternState === 'off' || player.lanternState === 'ember';

    if (dist < 26) {
      m.hangHeight = Math.max(0.45, (m.hangHeight ?? 3.8) - dt * 2.2 * player.speedMult);
    } else {
      m.hangHeight = Math.min(3.8, (m.hangHeight ?? 3.8) + dt * 1.4);
    }

    if (lanternOff) {
      m.state = dist < 24 ? 'descending' : 'idle';
      m.reactionGraceTimer = 0;
      return events;
    }

    if (dist < 14.5 && m.cooldown <= 0) {
      m.state = 'descending';
      m.reactionGraceTimer = (m.reactionGraceTimer ?? 0) + dt;
      if (m.reactionGraceTimer >= 0.78 * reactionMult) {
        events.hitPlayer = true;
        return beginPullIntoForest(m, player, events);
      }
    } else {
      m.reactionGraceTimer = 0;
      m.state = dist < 26 ? 'descending' : 'idle';
    }
    return events;
  }

  // 9. LADRÃO DE ENCOMENDAS (Rouba a caixa da mão/libélula e foge mais devagar que corrida/voo do jogador)
  if (m.archetype === 'parcel_thief') {
    if (m.state === 'passing') {
      return events;
    }
    if (m.state === 'scared') {
      m.timer -= dt;
      const awayX = m.x - player.x;
      const awayZ = m.z - player.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      m.x += (awayX / len) * 10.5 * dt;
      m.z += (awayZ / len) * 10.5 * dt;
      m.yaw = Math.atan2(awayX, awayZ);
      if (m.timer <= 0) {
        m.state = 'passing';
        m.timer = 0;
      }
      return events;
    }

    if (m.state === 'fleeing') {
      m.fleeGraceTimer = Math.max(0, (m.fleeGraceTimer ?? 0) - dt);
      const canRecoverByInteract = Boolean(player.recoverParcelInput) && view.dist <= 3.85;
      const canRecoverByTouch = m.fleeGraceTimer <= 0 && view.dist <= 2.05;
      if (canRecoverByInteract || canRecoverByTouch) {
        m.state = 'scared';
        m.timer = 2.6;
        m.cooldown = 12.0;
        events.recoveredParcelBox = true;
        return events;
      }

      const awayX = m.x - player.x;
      const awayZ = m.z - player.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      const nx = awayX / len;
      const nz = awayZ / len;
      // Slight zig-zag through forest brush while staying strictly slower than player sprint (8.6) & flight (11.2+)
      const weave = Math.sin((m.activeTimer ?? 0) * 2.2) * 0.28;
      const dirX = nx - nz * weave;
      const dirZ = nz + nx * weave;
      const dLen = Math.hypot(dirX, dirZ) || 1;
      const fleeSpeed = Math.min(6.4, 5.9 * Math.max(0.88, Math.min(1.08, player.speedMult)));
      m.x += (dirX / dLen) * fleeSpeed * dt;
      m.z += (dirZ / dLen) * fleeSpeed * dt;
      m.yaw = Math.atan2(dirX, dirZ);
      return events;
    }

    if (view.dist < 28 && m.cooldown <= 0) {
      m.state = 'stalking';
      const dx = player.x - m.x;
      const dz = player.z - m.z;
      const len = Math.hypot(dx, dz) || 1;
      const approachSpeed = Math.min(8.1, 7.2 * player.speedMult);
      m.x += (dx / len) * approachSpeed * dt;
      m.z += (dz / len) * approachSpeed * dt;
      m.yaw = Math.atan2(dx, dz);

      const alt = player.playerAltitude ?? 0;
      const touchReach = player.isMounted ? (alt < 5.0 ? 2.95 : 0) : 2.25;
      if (touchReach > 0 && len < touchReach) {
        if (player.hasParcelBox) {
          m.state = 'fleeing';
          m.fleeGraceTimer = 0.75;
          m.timer = 0;
          events.stoleParcelBox = true;
          return events;
        }
        events.hitPlayer = true;
        m.state = 'scared';
        m.timer = 2.2;
        m.cooldown = 9.0;
        return events;
      }
    } else {
      m.state = 'idle';
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.5);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.5);
    }
    return events;
  }

  // 10. PERSEGUIDOR DO JUMPSCARE (Noites avançadas - persegue o jogador e dispara jumpscare + grito/choro ao alcançar)
  if (m.archetype === 'jumpscare_stalker') {
    if (m.state === 'passing') {
      return events;
    }
    if (view.dist < 36 && m.cooldown <= 0) {
      m.state = 'stalking';
      const dx = player.x - m.x;
      const dz = player.z - m.z;
      const len = Math.hypot(dx, dz) || 1;
      const lightSlow = player.lanternState === 'strong' && view.inCone && view.dist < 22 ? 0.62 : 1.0;
      const darkBoost = player.lanternState === 'off' || player.lanternState === 'ember' ? 1.18 : 1.0;
      const stalkSpeed = Math.min(9.6, 7.6 * player.speedMult * lightSlow * darkBoost);
      m.x += (dx / len) * stalkSpeed * dt;
      m.z += (dz / len) * stalkSpeed * dt;
      m.yaw = Math.atan2(dx, dz);

      const alt = player.playerAltitude ?? 0;
      const catchReach = player.isMounted ? (alt < 5.2 ? 2.9 : 0) : 2.25;
      if (catchReach > 0 && len < catchReach) {
        events.triggeredJumpscare = true;
        events.hitPlayer = true;
        m.state = 'passing';
        m.timer = 0;
        m.cooldown = 16.0;
        return events;
      }
    } else {
      m.state = 'idle';
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.55);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.55);
    }
    return events;
  }

  return events;
}
