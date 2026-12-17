import { TOWN_A, TOWN_B } from './alchemy';
import type { GameLanguage } from './i18n';
import {
  AMANITA_WORKSHOP_LOCAL,
  MIRROR_MEETING_HALL_LOCAL,
  THREE_KEYS_CLEARING,
} from './worldLoreLandmarks';

export type NarrativeCutsceneId =
  | 'opening'
  | 'title_sky'
  | 'mirror_1'
  | 'mirror_2'
  | 'forest_night_day2'
  | 'claraboia_first_delivery'
  | 'amanita_workshop'
  | 'three_keys_altar'
  | 'mirror_meeting_hall'
  | 'bestiary_10_monsters'
  | 'breath_revelation';

export const NARRATIVE_CUTSCENE_IDS: readonly NarrativeCutsceneId[] = [
  'opening',
  'title_sky',
  'mirror_1',
  'mirror_2',
  'forest_night_day2',
  'claraboia_first_delivery',
  'amanita_workshop',
  'three_keys_altar',
  'mirror_meeting_hall',
  'bestiary_10_monsters',
  'breath_revelation',
] as const;

export type NarrativeCutsceneFlags = Partial<Record<NarrativeCutsceneId, boolean>>;

export type NarrativeRevealMode = 'word' | 'char';

export interface NarrativeCutsceneSlide {
  pt: string;
  en: string;
}

export interface NarrativeCutsceneScript {
  id: NarrativeCutsceneId;
  slides: readonly NarrativeCutsceneSlide[];
  revealMode: NarrativeRevealMode;
  unitsPerSecond: number;
  fadeInSec: number;
  fadeOutSec: number;
}

export const NARRATIVE_CUTSCENE_SCRIPTS: Record<
  Exclude<NarrativeCutsceneId, 'title_sky'>,
  NarrativeCutsceneScript
> = {
  opening: {
    id: 'opening',
    slides: [
      {
        pt: 'Você vive em uma cabana isolada, cria poções e trabalha com encomendas.',
        en: 'You live in an isolated cabin, brew potions, and work with deliveries.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.1,
    fadeInSec: 1.05,
    fadeOutSec: 1.55,
  },
  mirror_1: {
    id: 'mirror_1',
    slides: [
      {
        pt: 'O chapéu é grande demais, ainda bem. Talvez eu não precise ser o entregador de antes.',
        en: "The hat is too big, thankfully. Maybe I don't need to be the courier I was before.",
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.2,
    fadeInSec: 1.05,
    fadeOutSec: 1.5,
  },
  mirror_2: {
    id: 'mirror_2',
    slides: [
      {
        pt: 'A gema lembra o que eu poderia ser, mas não sou.',
        en: 'The gem remembers what I could be, yet am not.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.1,
    fadeInSec: 1.05,
    fadeOutSec: 1.55,
  },
  forest_night_day2: {
    id: 'forest_night_day2',
    slides: [
      {
        pt: 'Vim do sopro, elas me caçam porque sou a parte que faltou.',
        en: 'I came from the breath, they hunt me because I am the part that was missing.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.0,
    fadeInSec: 1.1,
    fadeOutSec: 1.6,
  },
  claraboia_first_delivery: {
    id: 'claraboia_first_delivery',
    slides: [
      {
        pt: 'Clarabóia ainda está aqui. E eu ainda estou lá.',
        en: 'Skylight is still here. And I am still there.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.0,
    fadeInSec: 1.05,
    fadeOutSec: 1.55,
  },
  amanita_workshop: {
    id: 'amanita_workshop',
    slides: [
      {
        pt: 'A rainha me trouxe de um caldeirão frio. Lembro do cheiro: terra molhada, raiz moída e remédio.',
        en: 'The queen brought me from a cold cauldron. I remember the scent: wet earth, ground root, and remedy.',
      },
    ],
    revealMode: 'char',
    unitsPerSecond: 22,
    fadeInSec: 1.15,
    fadeOutSec: 1.65,
  },
  three_keys_altar: {
    id: 'three_keys_altar',
    slides: [
      {
        pt: 'Não houve grito. Houve silêncio.',
        en: 'There was no scream. There was silence.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 2.8,
    fadeInSec: 1.1,
    fadeOutSec: 1.6,
  },
  mirror_meeting_hall: {
    id: 'mirror_meeting_hall',
    slides: [
      {
        pt: 'Foi a primeira vez que três rainhas se sentaram na mesma mesa. Foi também a última.',
        en: 'It was the first time three queens sat at the same table. It was also the last.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.1,
    fadeInSec: 1.1,
    fadeOutSec: 1.6,
  },
  bestiary_10_monsters: {
    id: 'bestiary_10_monsters',
    slides: [
      {
        pt: 'Toda criatura da névoa me olha como se me conhecesse.',
        en: 'Every creature of the mist looks at me as if it knows me.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.0,
    fadeInSec: 1.1,
    fadeOutSec: 1.6,
  },
  breath_revelation: {
    id: 'breath_revelation',
    slides: [
      {
        pt: 'A lareira ainda está acesa. Você não lembra de tê-la acendido.',
        en: "The hearth is still burning. You don't remember lighting it.",
      },
      {
        pt: 'Eu não vim de longe. Vim do sopro, antes de virar névoa. Elas me caçam porque sou a parte que faltou.',
        en: 'I did not come from far away. I came from the breath, before it turned to mist. They hunt me because I am the part that was missing.',
      },
      {
        pt: 'Eles me caçam porque eu deveria ser um deles.',
        en: 'They hunt me because I was meant to be one of them.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 3.0,
    fadeInSec: 1.2,
    fadeOutSec: 1.8,
  },
};

export function getNarrativeContinuePrompt(language: GameLanguage): string {
  return language === 'en'
    ? 'Click or press any key to continue'
    : 'Clique qualquer botão para continuar';
}

export function getSkyTitleText(language: GameLanguage): string {
  return language === 'en' ? 'Night Deliveries' : 'Entregas Noturnas';
}

export function sanitizeNarrativeCutsceneFlags(raw: unknown): NarrativeCutsceneFlags {
  const out: NarrativeCutsceneFlags = {};
  if (typeof raw !== 'object' || raw === null) return out;
  const src = raw as Record<string, unknown>;
  for (const id of NARRATIVE_CUTSCENE_IDS) {
    if (src[id] === true) {
      out[id] = true;
    }
  }
  return out;
}

export function hasSeenNarrativeCutscene(
  flags: NarrativeCutsceneFlags,
  id: NarrativeCutsceneId
): boolean {
  return flags[id] === true;
}

export function markNarrativeCutsceneSeen(
  flags: NarrativeCutsceneFlags,
  id: NarrativeCutsceneId
): NarrativeCutsceneFlags {
  if (flags[id] === true) return flags;
  return { ...flags, [id]: true };
}

export function countRevealUnits(text: string, mode: NarrativeRevealMode): number {
  if (!text) return 0;
  if (mode === 'char') return Array.from(text).length;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function sliceRevealedText(
  text: string,
  mode: NarrativeRevealMode,
  visibleUnits: number
): string {
  const count = Math.max(0, Math.floor(visibleUnits));
  if (count <= 0) return '';
  if (mode === 'char') {
    const chars = Array.from(text);
    if (count >= chars.length) return text;
    return chars.slice(0, count).join('');
  }
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (count >= words.length) return text;
  return words.slice(0, count).join(' ');
}

export type BlackCutscenePhase =
  | 'idle'
  | 'fade_in'
  | 'revealing'
  | 'waiting'
  | 'slide_gap'
  | 'fade_out';

export interface BlackCutsceneState {
  active: boolean;
  id: Exclude<NarrativeCutsceneId, 'title_sky'> | null;
  phase: BlackCutscenePhase;
  slideIndex: number;
  totalSlides: number;
  language: GameLanguage;
  fullText: string;
  revealMode: NarrativeRevealMode;
  unitsPerSecond: number;
  totalUnits: number;
  revealProgress: number;
  visibleUnits: number;
  backdropAlpha: number;
  textAlpha: number;
  phaseTimer: number;
  fadeInSec: number;
  fadeOutSec: number;
}

export interface BlackCutsceneHudView {
  active: boolean;
  visibleText: string;
  backdropAlpha: number;
  textAlpha: number;
  showContinuePrompt: boolean;
  continuePromptText: string;
}

export function createInitialBlackCutsceneState(): BlackCutsceneState {
  return {
    active: false,
    id: null,
    phase: 'idle',
    slideIndex: 0,
    totalSlides: 0,
    language: 'pt-BR',
    fullText: '',
    revealMode: 'word',
    unitsPerSecond: 3,
    totalUnits: 0,
    revealProgress: 0,
    visibleUnits: 0,
    backdropAlpha: 0,
    textAlpha: 0,
    phaseTimer: 0,
    fadeInSec: 1.05,
    fadeOutSec: 1.55,
  };
}

export function startBlackCutscene(
  id: Exclude<NarrativeCutsceneId, 'title_sky'>,
  language: GameLanguage
): BlackCutsceneState {
  const script = NARRATIVE_CUTSCENE_SCRIPTS[id];
  const slide = script.slides[0];
  const fullText = language === 'en' ? slide.en : slide.pt;
  const totalUnits = countRevealUnits(fullText, script.revealMode);
  return {
    active: true,
    id,
    phase: 'fade_in',
    slideIndex: 0,
    totalSlides: script.slides.length,
    language,
    fullText,
    revealMode: script.revealMode,
    unitsPerSecond: script.unitsPerSecond,
    totalUnits,
    revealProgress: 0,
    visibleUnits: 0,
    backdropAlpha: 0,
    textAlpha: 0,
    phaseTimer: 0,
    fadeInSec: script.fadeInSec,
    fadeOutSec: script.fadeOutSec,
  };
}

export function stepBlackCutscene(
  state: BlackCutsceneState,
  dt: number
): { next: BlackCutsceneState; finished: boolean } {
  if (!state.active || state.phase === 'idle' || !state.id) {
    return { next: state, finished: false };
  }

  const safeDt = Math.max(0, Math.min(0.1, dt));

  if (state.phase === 'fade_in') {
    const nextTimer = state.phaseTimer + safeDt;
    const t = Math.min(1, nextTimer / Math.max(0.1, state.fadeInSec));
    if (t >= 1) {
      return {
        next: {
          ...state,
          phase: 'revealing',
          phaseTimer: 0,
          backdropAlpha: 1,
          textAlpha: 1,
        },
        finished: false,
      };
    }
    return {
      next: {
        ...state,
        phaseTimer: nextTimer,
        backdropAlpha: t,
        textAlpha: Math.max(0, (t - 0.55) / 0.45),
      },
      finished: false,
    };
  }

  if (state.phase === 'revealing') {
    const nextProgress = Math.min(
      state.totalUnits,
      state.revealProgress + safeDt * state.unitsPerSecond
    );
    const visibleUnits = Math.min(state.totalUnits, Math.floor(nextProgress));
    if (visibleUnits >= state.totalUnits) {
      return {
        next: {
          ...state,
          phase: 'waiting',
          revealProgress: state.totalUnits,
          visibleUnits: state.totalUnits,
          backdropAlpha: 1,
          textAlpha: 1,
          phaseTimer: 0,
        },
        finished: false,
      };
    }
    return {
      next: {
        ...state,
        revealProgress: nextProgress,
        visibleUnits,
        backdropAlpha: 1,
        textAlpha: 1,
      },
      finished: false,
    };
  }

  if (state.phase === 'waiting') {
    return {
      next: {
        ...state,
        phaseTimer: state.phaseTimer + safeDt,
        backdropAlpha: 1,
        textAlpha: 1,
      },
      finished: false,
    };
  }

  if (state.phase === 'slide_gap') {
    const nextTimer = state.phaseTimer + safeDt;
    const fadeOutDoneAt = 0.45;
    const blankPauseAt = 0.72;
    if (nextTimer < fadeOutDoneAt) {
      return {
        next: {
          ...state,
          phaseTimer: nextTimer,
          backdropAlpha: 1,
          textAlpha: Math.max(0, 1 - nextTimer / fadeOutDoneAt),
        },
        finished: false,
      };
    }
    if (nextTimer < blankPauseAt) {
      return {
        next: {
          ...state,
          phaseTimer: nextTimer,
          backdropAlpha: 1,
          textAlpha: 0,
        },
        finished: false,
      };
    }
    const script = NARRATIVE_CUTSCENE_SCRIPTS[state.id];
    const nextSlideIndex = state.slideIndex + 1;
    const nextSlide = script.slides[nextSlideIndex];
    if (!nextSlide) {
      return {
        next: {
          ...state,
          phase: 'fade_out',
          phaseTimer: 0,
          backdropAlpha: 1,
          textAlpha: 0,
        },
        finished: false,
      };
    }
    const fullText = state.language === 'en' ? nextSlide.en : nextSlide.pt;
    const totalUnits = countRevealUnits(fullText, script.revealMode);
    return {
      next: {
        ...state,
        phase: 'revealing',
        slideIndex: nextSlideIndex,
        fullText,
        totalUnits,
        revealProgress: 0,
        visibleUnits: 0,
        phaseTimer: 0,
        backdropAlpha: 1,
        textAlpha: 1,
      },
      finished: false,
    };
  }

  // fade_out (slower than fade_in)
  const nextTimer = state.phaseTimer + safeDt;
  const t = Math.min(1, nextTimer / Math.max(0.1, state.fadeOutSec));
  if (t >= 1) {
    return {
      next: createInitialBlackCutsceneState(),
      finished: true,
    };
  }
  const textAlpha = Math.max(0, 1 - t / 0.45);
  const backdropAlpha = Math.max(0, 1 - Math.max(0, (t - 0.18) / 0.82));
  return {
    next: {
      ...state,
      phaseTimer: nextTimer,
      backdropAlpha,
      textAlpha,
    },
    finished: false,
  };
}

export function advanceBlackCutsceneInput(state: BlackCutsceneState): BlackCutsceneState {
  if (!state.active) return state;

  // Prevent accidental instant skip while screen is still fading in
  if (state.phase === 'fade_in') {
    return state;
  }

  // If text is still typing out, pressing a key/click immediately finishes the line
  // so the player can read the full sentence + see "Clique qualquer botão para continuar".
  if (state.phase === 'revealing') {
    return {
      ...state,
      phase: 'waiting',
      revealProgress: state.totalUnits,
      visibleUnits: state.totalUnits,
      backdropAlpha: 1,
      textAlpha: 1,
      phaseTimer: 0,
    };
  }

  if (state.phase === 'waiting') {
    if (state.slideIndex + 1 < state.totalSlides) {
      return {
        ...state,
        phase: 'slide_gap',
        phaseTimer: 0,
        backdropAlpha: 1,
      };
    }
    return {
      ...state,
      phase: 'fade_out',
      phaseTimer: 0,
      backdropAlpha: 1,
    };
  }

  return state;
}

export function buildBlackCutsceneHudView(
  state: BlackCutsceneState
): BlackCutsceneHudView | null {
  if (!state.active) return null;
  return {
    active: true,
    visibleText: sliceRevealedText(state.fullText, state.revealMode, state.visibleUnits),
    backdropAlpha: Number(state.backdropAlpha.toFixed(3)),
    textAlpha: Number(state.textAlpha.toFixed(3)),
    showContinuePrompt: state.phase === 'waiting',
    continuePromptText: getNarrativeContinuePrompt(state.language),
  };
}

export interface SkyTitleState {
  active: boolean;
  phase: 'idle' | 'fade_in' | 'hold' | 'fade_out';
  timer: number;
  opacity: number;
  movementLocked: boolean;
}

export const SKY_TITLE_FADE_IN_SEC = 1.6;
export const SKY_TITLE_LOCK_HOLD_SEC = 1.2;
export const SKY_TITLE_FADE_OUT_SEC = 3.8;

export function createInitialSkyTitleState(): SkyTitleState {
  return {
    active: false,
    phase: 'idle',
    timer: 0,
    opacity: 0,
    movementLocked: false,
  };
}

export function startSkyTitleCutscene(): SkyTitleState {
  return {
    active: true,
    phase: 'fade_in',
    timer: 0,
    opacity: 0,
    movementLocked: true,
  };
}

export function stepSkyTitleCutscene(
  state: SkyTitleState,
  dt: number
): SkyTitleState {
  if (!state.active || state.phase === 'idle') return state;
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const nextTimer = state.timer + safeDt;

  if (state.phase === 'fade_in') {
    const t = Math.min(1, nextTimer / SKY_TITLE_FADE_IN_SEC);
    if (t >= 1) {
      return {
        active: true,
        phase: 'hold',
        timer: 0,
        opacity: 1,
        movementLocked: true,
      };
    }
    return {
      active: true,
      phase: 'fade_in',
      timer: nextTimer,
      opacity: t,
      movementLocked: true,
    };
  }

  if (state.phase === 'hold') {
    if (nextTimer >= SKY_TITLE_LOCK_HOLD_SEC) {
      return {
        active: true,
        phase: 'fade_out',
        timer: 0,
        opacity: 1,
        movementLocked: false,
      };
    }
    return {
      active: true,
      phase: 'hold',
      timer: nextTimer,
      opacity: 1,
      movementLocked: true,
    };
  }

  // fade_out — player is unlocked and walking while title slowly disappears
  const t = Math.min(1, nextTimer / SKY_TITLE_FADE_OUT_SEC);
  if (t >= 1) {
    return createInitialSkyTitleState();
  }
  return {
    active: true,
    phase: 'fade_out',
    timer: nextTimer,
    opacity: 1 - t,
    movementLocked: false,
  };
}

export interface AmanitaStagingState {
  active: boolean;
  timer: number;
  durationSec: number;
  baseYaw: number;
  basePitch: number;
  yawOffset: number;
  pitchOffset: number;
}

export const AMANITA_STAGING_DURATION_SEC = 1.45;

export function createInitialAmanitaStagingState(): AmanitaStagingState {
  return {
    active: false,
    timer: 0,
    durationSec: AMANITA_STAGING_DURATION_SEC,
    baseYaw: 0,
    basePitch: 0,
    yawOffset: 0,
    pitchOffset: 0,
  };
}

export function startAmanitaStaging(baseYaw: number, basePitch: number): AmanitaStagingState {
  return {
    active: true,
    timer: 0,
    durationSec: AMANITA_STAGING_DURATION_SEC,
    baseYaw,
    basePitch,
    yawOffset: 0,
    pitchOffset: 0,
  };
}

export function stepAmanitaStaging(
  state: AmanitaStagingState,
  dt: number
): { next: AmanitaStagingState; completed: boolean } {
  if (!state.active) return { next: state, completed: false };
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const nextTimer = state.timer + safeDt;
  const p = Math.min(1, nextTimer / state.durationSec);

  // Smooth look-left (+0.38 rad), then look-right (-0.42 rad), then settle slightly forward
  let yawOffset = 0;
  if (p < 0.36) {
    const k = p / 0.36;
    const s = k * k * (3 - 2 * k);
    yawOffset = 0.38 * s;
  } else if (p < 0.78) {
    const k = (p - 0.36) / 0.42;
    const s = k * k * (3 - 2 * k);
    yawOffset = 0.38 + (-0.42 - 0.38) * s;
  } else {
    const k = (p - 0.78) / 0.22;
    const s = k * k * (3 - 2 * k);
    yawOffset = -0.42 * (1 - s);
  }
  const pitchOffset = -0.05 * Math.sin(p * Math.PI);

  if (p >= 1) {
    return {
      next: createInitialAmanitaStagingState(),
      completed: true,
    };
  }

  return {
    next: {
      ...state,
      timer: nextTimer,
      yawOffset,
      pitchOffset,
    },
    completed: false,
  };
}

export function isPointInAmanitaWorkshop(x: number, z: number): boolean {
  const cx = TOWN_A.x + AMANITA_WORKSHOP_LOCAL.centerX;
  const cz = TOWN_A.z + AMANITA_WORKSHOP_LOCAL.centerZ;
  const halfW = AMANITA_WORKSHOP_LOCAL.width * 0.5 - 0.55;
  const halfD = AMANITA_WORKSHOP_LOCAL.depth * 0.5 - 0.55;
  return Math.abs(x - cx) <= halfW && Math.abs(z - cz) <= halfD;
}

export function isPointInMirrorMeetingHall(x: number, z: number): boolean {
  const cx = TOWN_B.x + MIRROR_MEETING_HALL_LOCAL.centerX;
  const cz = TOWN_B.z + MIRROR_MEETING_HALL_LOCAL.centerZ;
  const halfW = MIRROR_MEETING_HALL_LOCAL.width * 0.5 - 0.55;
  const halfD = MIRROR_MEETING_HALL_LOCAL.depth * 0.5 - 0.55;
  return Math.abs(x - cx) <= halfW && Math.abs(z - cz) <= halfD;
}

export function isPointAtThreeKeysAltar(x: number, z: number): boolean {
  return (
    Math.hypot(x - THREE_KEYS_CLEARING.x, z - THREE_KEYS_CLEARING.z) <= 11.5
  );
}

export interface HardNightTracker {
  spentNightOutsideSeconds: number;
  facedColdOrRain: boolean;
  encounteredMonster: boolean;
}

export function createInitialHardNightTracker(): HardNightTracker {
  return {
    spentNightOutsideSeconds: 0,
    facedColdOrRain: false,
    encounteredMonster: false,
  };
}

export function canTriggerBreathRevelation(input: {
  completedDeliveriesCount: number;
  alreadySeen: boolean;
  tracker: HardNightTracker;
  healthRatio: number;
  staminaRatio: number;
  oilRatio: number;
  openingDoorFromOutside: boolean;
}): boolean {
  if (input.alreadySeen) return false;
  if (!input.openingDoorFromOutside) return false;
  if (input.completedDeliveriesCount < 15) return false;
  if (input.tracker.spentNightOutsideSeconds < 20) return false;
  if (!input.tracker.facedColdOrRain && !input.tracker.encounteredMonster) return false;
  const exhaustedOrLow =
    input.healthRatio <= 0.55 ||
    input.staminaRatio <= 0.45 ||
    input.oilRatio <= 0.35;
  return exhaustedOrLow;
}
