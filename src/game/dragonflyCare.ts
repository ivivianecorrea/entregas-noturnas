import type { GameLanguage } from './i18n';

export const DRAGONFLY_DEHYDRATION_DAYS = 2;
export const MAX_WATERING_CAN_WATER = 4;

export type WellBucketState =
  | 'top_empty'
  | 'bottom_water'
  | 'top_full'
  | 'in_hand_full'
  | 'in_hand_empty';

export interface DragonflyCareState {
  dryDays: number;
  hydratedToday: boolean;
  wellBucketState: WellBucketState;
  wateringCanWater: number;
}

const VALID_BUCKET_STATES: ReadonlySet<WellBucketState> = new Set([
  'top_empty',
  'bottom_water',
  'top_full',
  'in_hand_full',
  'in_hand_empty',
]);

export function createInitialDragonflyCareState(): DragonflyCareState {
  return {
    dryDays: 0,
    hydratedToday: false,
    wellBucketState: 'top_empty',
    wateringCanWater: MAX_WATERING_CAN_WATER,
  };
}

export function sanitizeDragonflyCareState(raw: unknown): DragonflyCareState {
  const defaults = createInitialDragonflyCareState();
  if (typeof raw !== 'object' || raw === null) return defaults;
  const src = raw as Partial<DragonflyCareState>;
  const dryDays =
    typeof src.dryDays === 'number' && Number.isFinite(src.dryDays)
      ? Math.max(0, Math.min(99, Math.floor(src.dryDays)))
      : defaults.dryDays;
  const wellBucketState: WellBucketState =
    typeof src.wellBucketState === 'string' &&
    VALID_BUCKET_STATES.has(src.wellBucketState as WellBucketState)
      ? (src.wellBucketState as WellBucketState)
      : defaults.wellBucketState;
  const wateringCanWater =
    typeof src.wateringCanWater === 'number' && Number.isFinite(src.wateringCanWater)
      ? Math.max(0, Math.min(MAX_WATERING_CAN_WATER, Math.floor(src.wateringCanWater)))
      : defaults.wateringCanWater;
  return {
    dryDays,
    hydratedToday: Boolean(src.hydratedToday),
    wellBucketState,
    wateringCanWater,
  };
}

export function canDragonflySprint(
  state: Pick<DragonflyCareState, 'dryDays'>
): boolean {
  return state.dryDays < DRAGONFLY_DEHYDRATION_DAYS;
}

export function isHoldingWellBucket(
  state: Pick<DragonflyCareState, 'wellBucketState'>
): boolean {
  return (
    state.wellBucketState === 'in_hand_full' ||
    state.wellBucketState === 'in_hand_empty'
  );
}

export function doesHeldBucketHaveWater(
  state: Pick<DragonflyCareState, 'wellBucketState'>
): boolean {
  return state.wellBucketState === 'in_hand_full';
}

export function resetWellBucketForNewDay(
  state: DragonflyCareState
): DragonflyCareState {
  if (state.wellBucketState === 'in_hand_full') {
    return { ...state, wellBucketState: 'top_full' };
  }
  if (state.wellBucketState === 'in_hand_empty') {
    return { ...state, wellBucketState: 'top_empty' };
  }
  return state;
}

export function advanceDragonflyHydrationNight(state: DragonflyCareState): {
  nextState: DragonflyCareState;
  becameDehydrated: boolean;
  dryDays: number;
} {
  const base = resetWellBucketForNewDay(state);
  const nextDryDays = base.hydratedToday ? 0 : Math.min(99, base.dryDays + 1);
  const becameDehydrated =
    base.dryDays < DRAGONFLY_DEHYDRATION_DAYS &&
    nextDryDays >= DRAGONFLY_DEHYDRATION_DAYS;
  return {
    nextState: {
      ...base,
      dryDays: nextDryDays,
      hydratedToday: false,
    },
    becameDehydrated,
    dryDays: nextDryDays,
  };
}

export function hydrateDragonflyWithBucket(
  state: DragonflyCareState,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  nextState: DragonflyCareState;
  restoredSprint: boolean;
  recoveredNight: boolean;
  message: string;
} {
  const en = lang === 'en';
  if (state.wellBucketState !== 'in_hand_full') {
    return {
      ok: false,
      nextState: state,
      restoredSprint: false,
      recoveredNight: false,
      message: en
        ? 'You need a bucket full of well water to hydrate the dragonfly.'
        : 'Você precisa do balde cheio com água do poço para hidratar a libélula.',
    };
  }
  if (state.hydratedToday && state.dryDays === 0) {
    return {
      ok: false,
      nextState: state,
      restoredSprint: false,
      recoveredNight: false,
      message: en
        ? 'The dragonfly already drank enough water today! Return the bucket to the well.'
        : 'A libélula já bebeu água hoje! Devolva o balde ao poço.',
    };
  }

  const wasDehydrated = !canDragonflySprint(state);
  const hadMissedNight = state.dryDays > 0;
  const nextState: DragonflyCareState = {
    ...state,
    dryDays: 0,
    hydratedToday: true,
    wellBucketState: 'in_hand_empty',
  };

  const message = wasDehydrated
    ? en
      ? 'Dragonfly hydrated! Recovered from past nights and [Shift] fast flight is restored! Return the empty bucket to the well.'
      : 'Libélula hidratada! Ela se recuperou e o voo rápido no [Shift] foi restaurado! Devolva o balde vazio ao poço.'
    : hadMissedNight
    ? en
      ? 'Dragonfly hydrated and recovered from last night! Return the empty bucket to the well.'
      : 'Libélula hidratada e recuperada da noite passada! Devolva o balde vazio ao poço.'
    : en
    ? 'Dragonfly refreshed with cool well water! Return the empty bucket to the well.'
    : 'Libélula hidratada com água fresca do poço! Devolva o balde vazio ao poço.';

  return {
    ok: true,
    nextState,
    restoredSprint: wasDehydrated,
    recoveredNight: hadMissedNight,
    message,
  };
}

export function lowerWellBucket(
  state: DragonflyCareState,
  lang: GameLanguage = 'pt-BR'
): { ok: boolean; nextState: DragonflyCareState; message: string } {
  const en = lang === 'en';
  if (state.wellBucketState !== 'top_empty') {
    return {
      ok: false,
      nextState: state,
      message: en
        ? 'The well bucket is not ready to be lowered.'
        : 'O balde do poço não está pronto para descer.',
    };
  }
  return {
    ok: true,
    nextState: { ...state, wellBucketState: 'bottom_water' },
    message: en
      ? 'Lowered the bucket into the cool well water! Press [E] to wind it back up.'
      : 'Balde descido até a água do poço! Pressione [E] para puxá-lo cheio.',
  };
}

export function raiseWellBucket(
  state: DragonflyCareState,
  lang: GameLanguage = 'pt-BR'
): { ok: boolean; nextState: DragonflyCareState; message: string } {
  const en = lang === 'en';
  if (state.wellBucketState !== 'bottom_water') {
    return {
      ok: false,
      nextState: state,
      message: en
        ? 'Lower the bucket into the well first.'
        : 'Desça o balde no poço primeiro.',
    };
  }
  return {
    ok: true,
    nextState: { ...state, wellBucketState: 'top_full' },
    message: en
      ? 'Pulled up the bucket full of fresh water! Pick it up or refill your watering can with [E].'
      : 'Balde puxado cheio de água fresca! Pegue o balde ou encha o regador com [E].',
  };
}

export function takeFilledWellBucket(
  state: DragonflyCareState,
  lang: GameLanguage = 'pt-BR'
): { ok: boolean; nextState: DragonflyCareState; message: string } {
  const en = lang === 'en';
  if (state.wellBucketState !== 'top_full') {
    return {
      ok: false,
      nextState: state,
      message: en
        ? 'Pull up a bucket full of water at the well first.'
        : 'Puxe primeiro um balde cheio de água no poço.',
    };
  }
  return {
    ok: true,
    nextState: { ...state, wellBucketState: 'in_hand_full' },
    message: en
      ? 'Picked up the water bucket! Bring it to the dragonfly or place it back on the well.'
      : 'Pegou o balde com água! Leve até a libélula ou devolva ao poço.',
  };
}

export function returnBucketToWell(
  state: DragonflyCareState,
  lang: GameLanguage = 'pt-BR'
): { ok: boolean; nextState: DragonflyCareState; message: string } {
  const en = lang === 'en';
  if (!isHoldingWellBucket(state)) {
    return {
      ok: false,
      nextState: state,
      message: en ? 'You are not holding the well bucket.' : 'Você não está segurando o balde.',
    };
  }
  const nextBucketState: WellBucketState =
    state.wellBucketState === 'in_hand_full' ? 'top_full' : 'top_empty';
  return {
    ok: true,
    nextState: { ...state, wellBucketState: nextBucketState },
    message:
      nextBucketState === 'top_full'
        ? en
          ? 'Placed the filled water bucket back onto the well.'
          : 'Balde com água colocado de volta no poço.'
        : en
        ? 'Returned the empty bucket to the well.'
        : 'Balde vazio devolvido ao poço.',
  };
}

export function refillWateringCanAtWell(
  state: DragonflyCareState,
  hasWateringCan: boolean,
  holdingWateringCan: boolean,
  lang: GameLanguage = 'pt-BR'
): { ok: boolean; changed: boolean; nextState: DragonflyCareState; message: string } {
  const en = lang === 'en';
  if (!hasWateringCan || !holdingWateringCan) {
    return {
      ok: false,
      changed: false,
      nextState: state,
      message: en
        ? 'Hold the Watering Can in hand to refill it from the well bucket.'
        : 'Segure o Regador na mão para enchê-lo no balde do poço.',
    };
  }
  if (state.wellBucketState !== 'top_full') {
    return {
      ok: false,
      changed: false,
      nextState: state,
      message: en
        ? 'Draw a full bucket of water at the well first.'
        : 'Puxe primeiro um balde com água no poço.',
    };
  }
  if (state.wateringCanWater >= MAX_WATERING_CAN_WATER) {
    return {
      ok: false,
      changed: false,
      nextState: state,
      message: en
        ? `Watering Can is already full (${MAX_WATERING_CAN_WATER}/${MAX_WATERING_CAN_WATER}).`
        : `O Regador já está cheio (${MAX_WATERING_CAN_WATER}/${MAX_WATERING_CAN_WATER}).`,
    };
  }
  return {
    ok: true,
    changed: true,
    nextState: { ...state, wateringCanWater: MAX_WATERING_CAN_WATER },
    message: en
      ? `Watering Can refilled with fresh well water (${MAX_WATERING_CAN_WATER}/${MAX_WATERING_CAN_WATER})!`
      : `Regador enchido com água do poço (${MAX_WATERING_CAN_WATER}/${MAX_WATERING_CAN_WATER})!`,
  };
}

/**
 * Returns 0..1 indicating how strongly the mounted dragonfly should switch from
 * aerial wing-hovering to running on its 6 little legs along dry ground.
 */
export function computeDragonflyGroundRunBlend(
  altitudeOverGround: number,
  overWater = false
): number {
  if (overWater || !Number.isFinite(altitudeOverGround)) return 0;
  if (altitudeOverGround <= 0.98) return 1;
  if (altitudeOverGround >= 1.24) return 0;
  const t = (altitudeOverGround - 0.98) / (1.24 - 0.98);
  return 1 - t * t * (3 - 2 * t);
}

export const DRAGONFLY_GROUND_REST_HEIGHT = 1.005;

export function computeDragonflyParkedGroundY(surfaceHeights: readonly number[]): number {
  let maxSurface = -Infinity;
  for (const h of surfaceHeights) {
    if (Number.isFinite(h) && h > maxSurface) {
      maxSurface = h;
    }
  }
  const safeBase = Number.isFinite(maxSurface) ? maxSurface : 0;
  return safeBase + DRAGONFLY_GROUND_REST_HEIGHT;
}

export interface DragonflyWingPose {
  rotZ: number;
  rotY: number;
  amp: number;
}

export function computeDragonflyWingPose(
  isMounted: boolean,
  groundRunMix: number,
  elapsed: number,
  wingIndex: number
): DragonflyWingPose {
  const sign = wingIndex % 2 === 0 ? 1 : -1;
  const isHind = wingIndex >= 2;
  const airSweep = isHind ? -0.18 : 0.15;
  const restSweep = isHind ? 0.22 : 0.36;

  if (!isMounted) {
    // Dismounted & resting on the ground: wings stay completely still in calm folded-back pose
    return {
      rotZ: 0.06 * sign,
      rotY: sign * restSweep,
      amp: 0,
    };
  }

  const mix = Math.max(0, Math.min(1, Number.isFinite(groundRunMix) ? groundRunMix : 0));
  const airWeight = 1 - mix;
  const amp = 0.34 * airWeight;
  const bias = 0.16 * airWeight + 0.06 * mix;

  return {
    rotZ: (bias + Math.sin(elapsed * 38 + wingIndex * 0.4) * amp) * sign,
    rotY: sign * (airSweep * airWeight + restSweep * mix),
    amp,
  };
}

export interface DragonflyLegPose {
  hipRotX: number;
  hipRotZ: number;
  kneeRotX: number;
}

export function computeDragonflyLegPose(
  isMounted: boolean,
  groundRunMix: number,
  walkDistance: number,
  moveSpeed: number,
  legIndex: 0 | 1 | 2,
  side: -1 | 1
): DragonflyLegPose {
  if (!isMounted) {
    // Dismounted & resting on the ground: all 6 legs extended symmetrically with flat feet resting flush on surface
    return {
      hipRotX: 0,
      hipRotZ: side * -0.04,
      kneeRotX: -0.06,
    };
  }

  const mix = Math.max(0, Math.min(1, Number.isFinite(groundRunMix) ? groundRunMix : 0));
  if (mix <= 0.04) {
    return {
      hipRotX: 0.28,
      hipRotZ: side * 0.22,
      kneeRotX: -0.65,
    };
  }

  const airHipX = 0.28;
  const airHipZ = side * 0.22;
  const airKneeX = -0.65;

  const tripodParity = (legIndex + (side > 0 ? 1 : 0)) % 2 === 0 ? 0 : Math.PI;
  const legPhaseBase = walkDistance * 5.8;
  const strideBlend = Math.max(0, Math.min(1, (moveSpeed - 0.15) / 0.85));
  const stride = Math.sin(legPhaseBase + tripodParity) * strideBlend;
  const lift = Math.max(0, Math.cos(legPhaseBase + tripodParity)) * strideBlend;
  const activeAmp = mix * (0.28 + Math.min(0.45, Math.max(0, moveSpeed) / 22));

  const groundHipX = stride * activeAmp;
  const groundHipZ = side * (-0.06 + lift * 0.16 * mix);
  const groundKneeX = -0.18 + Math.max(0, -stride) * 0.35 * mix;

  return {
    hipRotX: airHipX + (groundHipX - airHipX) * mix,
    hipRotZ: airHipZ + (groundHipZ - airHipZ) * mix,
    kneeRotX: airKneeX + (groundKneeX - airKneeX) * mix,
  };
}

export interface DragonflyInteractionPrompt {
  label: string;
  hint: string;
  available: boolean;
}

export function getDragonflyInteractionPrompt(
  careState: Pick<DragonflyCareState, 'dryDays' | 'wellBucketState'>,
  lang: GameLanguage = 'pt-BR',
  touchMode = false
): DragonflyInteractionPrompt {
  const en = lang === 'en';
  const thirsty = !canDragonflySprint(careState);
  const label = thirsty
    ? en
      ? 'Giant Dragonfly (Thirsty)'
      : 'Libélula Gigante (Com sede)'
    : en
    ? 'Giant Dragonfly'
    : 'Libélula Gigante';

  if (careState.wellBucketState === 'in_hand_full') {
    return {
      label,
      hint: touchMode
        ? en
          ? 'GIVE WATER TO DRAGONFLY\nPET'
          : 'DAR ÁGUA À LIBÉLULA\nAFAGAR'
        : en
        ? '[E] GIVE WATER TO DRAGONFLY\n[F] PET'
        : '[E] DAR ÁGUA À LIBÉLULA\n[F] AFAGAR',
      available: true,
    };
  }

  if (careState.wellBucketState === 'in_hand_empty') {
    return {
      label,
      hint: touchMode
        ? en
          ? 'Bucket empty — return to well\nPET'
          : 'Balde vazio — devolva ao poço\nAFAGAR'
        : en
        ? 'Bucket empty — return to well\n[F] PET'
        : 'Balde vazio — devolva ao poço\n[F] AFAGAR',
      available: false,
    };
  }

  return {
    label,
    hint: touchMode
      ? en
        ? 'MOUNT\nPET'
        : 'MONTAR\nAFAGAR'
      : en
      ? '[E] MOUNT\n[F] PET'
      : '[E] MONTAR\n[F] AFAGAR',
    available: true,
  };
}


