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
  | 'forest_night_day7'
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
  'forest_night_day7',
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
    unitsPerSecond: 2.35,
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
    unitsPerSecond: 3.0,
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
    unitsPerSecond: 3.0,
    fadeInSec: 1.05,
    fadeOutSec: 1.55,
  },
  forest_night_day7: {
    id: 'forest_night_day7',
    slides: [
      {
        pt: 'Vim do sopro, elas me caçam porque sou a parte que faltou.',
        en: 'I came from the breath, they hunt me because I am the part that was missing.',
      },
    ],
    revealMode: 'word',
    unitsPerSecond: 2.6,
    fadeInSec: 1.15,
    fadeOutSec: 1.65,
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

export const SKY_TITLE_CANVAS_WIDTH = 1024;
export const SKY_TITLE_CANVAS_HEIGHT = 256;
export const SKY_TITLE_DISTANCE = 44;
export const SKY_TITLE_HEIGHT_Y = 13.6;

export interface SkyTitleFramingInput {
  playerX: number;
  playerEyeY: number;
  playerZ: number;
  dragonflyX: number;
  dragonflyY: number;
  dragonflyZ: number;
  fallbackYaw: number;
  titleGroundY?: number;
}

export interface SkyTitleFramingResult {
  titleX: number;
  titleY: number;
  titleZ: number;
  targetYaw: number;
  targetPitch: number;
}

export function normalizeAngleRad(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function computeSkyTitleFraming(
  input: SkyTitleFramingInput
): SkyTitleFramingResult {
  const dx = input.dragonflyX - input.playerX;
  const dz = input.dragonflyZ - input.playerZ;
  const horizDist = Math.hypot(dx, dz);
  let dirX: number;
  let dirZ: number;
  let targetYaw: number;
  if (horizDist > 0.25) {
    dirX = dx / horizDist;
    dirZ = dz / horizDist;
    targetYaw = Math.atan2(-dx, -dz);
  } else {
    dirX = -Math.sin(input.fallbackYaw);
    dirZ = -Math.cos(input.fallbackYaw);
    targetYaw = input.fallbackYaw;
  }

  const groundY = Number.isFinite(input.titleGroundY) ? (input.titleGroundY as number) : 0;
  const titleX = input.playerX + dirX * SKY_TITLE_DISTANCE;
  const titleZ = input.playerZ + dirZ * SKY_TITLE_DISTANCE;
  const titleY = Math.max(input.playerEyeY + 11.4, groundY + SKY_TITLE_HEIGHT_Y);

  const titlePitch = Math.atan2(titleY - input.playerEyeY, SKY_TITLE_DISTANCE);
  const targetPitch = Math.min(0.32, Math.max(0.18, titlePitch - 0.045));

  return {
    titleX,
    titleY,
    titleZ,
    targetYaw,
    targetPitch,
  };
}

export interface SkyTitleWorldDimensions {
  width: number;
  height: number;
}

export function computeSkyTitleWorldDimensions(
  fovDeg: number,
  aspect: number,
  distance: number = SKY_TITLE_DISTANCE
): SkyTitleWorldDimensions {
  const safeFov = Math.max(30, Math.min(110, Number.isFinite(fovDeg) ? fovDeg : 70));
  const safeAspect = Math.max(0.65, Math.min(2.4, Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9));
  const safeDist = Math.max(10, Number.isFinite(distance) ? distance : SKY_TITLE_DISTANCE);
  const visibleWidth = 2 * safeDist * Math.tan((safeFov * Math.PI) / 360) * safeAspect;
  // Occupy ~90% of horizontal viewport width, leaving clean lateral safety margins
  const width = visibleWidth * 0.9;
  const height = width * (SKY_TITLE_CANVAS_HEIGHT / SKY_TITLE_CANVAS_WIDTH);
  return { width, height };
}

export interface SkyTitleCanvasLayout {
  lines: string[];
  fontSizePx: number;
  lineHeightPx: number;
  maxMeasuredWidth: number;
  safeMaxTextWidth: number;
}

export function fitSkyTitleCanvasLines(
  text: string,
  measureWidth: (candidate: string, fontSizePx: number) => number,
  canvasWidth: number = SKY_TITLE_CANVAS_WIDTH,
  canvasHeight: number = SKY_TITLE_CANVAS_HEIGHT
): SkyTitleCanvasLayout {
  const normalized = text.trim() || 'Night Deliveries';
  const safeMarginX = Math.round(canvasWidth * 0.055);
  const safeMaxTextWidth = Math.max(64, canvasWidth - safeMarginX * 2);

  let singleSize = 112;
  let measured = measureWidth(normalized, singleSize);
  if (measured > safeMaxTextWidth && measured > 0) {
    singleSize = Math.floor(singleSize * (safeMaxTextWidth / measured));
    while (singleSize > 24 && measureWidth(normalized, singleSize) > safeMaxTextWidth) {
      singleSize -= 2;
    }
  }
  measured = measureWidth(normalized, singleSize);

  // If a very long translation would shrink too much on 1 line, split cleanly into 2 balanced lines
  if (singleSize < 56 && normalized.includes(' ')) {
    const words = normalized.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      let bestSplit = 1;
      let bestDiff = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' ');
        const b = words.slice(i).join(' ');
        const diff = Math.abs(a.length - b.length);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestSplit = i;
        }
      }
      const lineA = words.slice(0, bestSplit).join(' ');
      const lineB = words.slice(bestSplit).join(' ');
      let twoLineSize = Math.min(84, Math.floor((canvasHeight * 0.78) / 2.2));
      const maxTwoLineMeasure = () =>
        Math.max(measureWidth(lineA, twoLineSize), measureWidth(lineB, twoLineSize));
      let m = maxTwoLineMeasure();
      if (m > safeMaxTextWidth && m > 0) {
        twoLineSize = Math.floor(twoLineSize * (safeMaxTextWidth / m));
      }
      while (twoLineSize > 22 && maxTwoLineMeasure() > safeMaxTextWidth) {
        twoLineSize -= 2;
      }
      return {
        lines: [lineA, lineB],
        fontSizePx: twoLineSize,
        lineHeightPx: Math.round(twoLineSize * 1.18),
        maxMeasuredWidth: maxTwoLineMeasure(),
        safeMaxTextWidth,
      };
    }
  }

  return {
    lines: [normalized],
    fontSizePx: singleSize,
    lineHeightPx: Math.round(singleSize * 1.15),
    maxMeasuredWidth: measured,
    safeMaxTextWidth,
  };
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

export const WORD_REVEAL_SOFT_FADE_SPAN = 2.1;

function smoothstep01(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

function getRevealFinishProgress(
  totalUnits: number,
  revealMode: NarrativeRevealMode,
  wordFadeSpan: number
): number {
  if (totalUnits <= 0) return 0;
  if (revealMode === 'word') {
    return Math.max(totalUnits, totalUnits - 1 + Math.max(1, wordFadeSpan));
  }
  return totalUnits;
}

export interface BlackCutsceneCharToken {
  char: string;
  alpha: number;
  revealed: boolean;
}

export interface BlackCutsceneRevealToken {
  text: string;
  alpha: number;
  chars: BlackCutsceneCharToken[];
}

export interface CutsceneTextSoundCue {
  unitIndex: number;
  token: string;
  pitchMultiplier: number;
  gainMultiplier: number;
}

export function isSpeakableCutsceneToken(token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed) return false;
  return /[\p{L}\p{N}]/u.test(trimmed);
}

export function getCutscenePunctuationPauseSec(
  token: string,
  revealMode: NarrativeRevealMode
): number {
  const trimmed = token.trim();
  if (!trimmed) return 0;
  const stripped = trimmed.replace(/["'”’)\]]+$/u, '');
  if (!stripped) return 0;
  const lastChar = stripped.slice(-1);
  if (lastChar === '.' || lastChar === '!' || lastChar === '?' || lastChar === '…') {
    return revealMode === 'char' ? 0.3 : 0.28;
  }
  if (lastChar === ',' || lastChar === ';' || lastChar === ':') {
    return revealMode === 'char' ? 0.14 : 0.13;
  }
  return 0;
}

const CUTSCENE_RETRO_SCALE_RATIOS = [
  0.78, 0.84, 0.91, 0.97, 1.03, 1.1, 1.17, 1.22,
] as const;

export function buildCutsceneTextSoundCue(
  unitIndex: number,
  token: string
): CutsceneTextSoundCue {
  const firstChar = Array.from(token.trim())[0] ?? token;
  const code = firstChar.toLowerCase().codePointAt(0) ?? 0;
  let hash = ((unitIndex + 1) * 2654435761) ^ (code * 2246822519);
  for (let i = 0; i < token.length; i++) {
    hash = ((hash << 5) - hash + token.charCodeAt(i)) | 0;
  }
  const scaleIdx = Math.abs(hash) % CUTSCENE_RETRO_SCALE_RATIOS.length;
  const baseRatio = CUTSCENE_RETRO_SCALE_RATIOS[scaleIdx];
  const microDetune = ((((hash >>> 8) % 1000) / 1000) - 0.5) * 0.04;
  const normGain = ((((hash >>> 16) ^ (unitIndex * 37)) >>> 0) % 1000) / 1000;
  const pitchMultiplier = Number(
    Math.max(0.76, Math.min(1.24, baseRatio + microDetune)).toFixed(4)
  );
  const gainMultiplier = Number((0.92 + normGain * 0.16).toFixed(4));
  return {
    unitIndex,
    token,
    pitchMultiplier,
    gainMultiplier,
  };
}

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
  wordFadeSpan: number;
  totalUnits: number;
  revealProgress: number;
  visibleUnits: number;
  pauseRemainingSec: number;
  lastSoundUnitIndex: number;
  lastPunctPauseCharIndex: number;
  backdropAlpha: number;
  textAlpha: number;
  phaseTimer: number;
  fadeInSec: number;
  fadeOutSec: number;
}

export interface BlackCutsceneHudView {
  active: boolean;
  cutsceneId: Exclude<NarrativeCutsceneId, 'title_sky'> | null;
  phase: BlackCutscenePhase;
  slideIndex: number;
  visibleText: string;
  revealMode: NarrativeRevealMode;
  revealTokens: BlackCutsceneRevealToken[] | null;
  charTokens: BlackCutsceneCharToken[];
  revealedCharCount: number;
  backdropAlpha: number;
  textAlpha: number;
  showContinuePrompt: boolean;
  continuePromptAlpha: number;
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
    unitsPerSecond: 2.35,
    wordFadeSpan: WORD_REVEAL_SOFT_FADE_SPAN,
    totalUnits: 0,
    revealProgress: 0,
    visibleUnits: 0,
    pauseRemainingSec: 0,
    lastSoundUnitIndex: -1,
    lastPunctPauseCharIndex: -1,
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
    wordFadeSpan: script.revealMode === 'word' ? WORD_REVEAL_SOFT_FADE_SPAN : 1,
    totalUnits,
    revealProgress: 0,
    visibleUnits: 0,
    pauseRemainingSec: 0,
    lastSoundUnitIndex: -1,
    lastPunctPauseCharIndex: -1,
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
): {
  next: BlackCutsceneState;
  finished: boolean;
  soundCue?: CutsceneTextSoundCue | null;
  soundCues?: CutsceneTextSoundCue[];
} {
  if (!state.active || state.phase === 'idle' || !state.id) {
    return { next: state, finished: false, soundCue: null, soundCues: [] };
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
          pauseRemainingSec: 0,
          lastSoundUnitIndex: -1,
          lastPunctPauseCharIndex: -1,
          backdropAlpha: 1,
          textAlpha: 1,
        },
        finished: false,
        soundCue: null,
        soundCues: [],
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
      soundCue: null,
      soundCues: [],
    };
  }

  if (state.phase === 'revealing') {
    const finishProgress = getRevealFinishProgress(
      state.totalUnits,
      state.revealMode,
      state.wordFadeSpan
    );

    let remainingDt = safeDt;
    const pauseRemaining = Math.max(0, state.pauseRemainingSec);
    if (pauseRemaining > 0) {
      if (remainingDt <= pauseRemaining) {
        return {
          next: {
            ...state,
            pauseRemainingSec: pauseRemaining - remainingDt,
            backdropAlpha: 1,
            textAlpha: 1,
          },
          finished: false,
          soundCue: null,
          soundCues: [],
        };
      }
      remainingDt -= pauseRemaining;
    }

    const prevProgress = state.revealProgress;
    let nextProgress = Math.min(
      finishProgress,
      prevProgress + remainingDt * state.unitsPerSecond
    );
    let nextPauseRemaining = 0;
    const soundCues: CutsceneTextSoundCue[] = [];
    let nextLastSoundUnitIndex = state.lastSoundUnitIndex;
    let nextLastPunctPauseCharIndex = state.lastPunctPauseCharIndex;

    const chars = Array.from(state.fullText);
    const totalChars = chars.length;
    const progressToChars =
      state.revealMode === 'char'
        ? 1
        : totalChars / Math.max(1, state.totalUnits);

    if (totalChars > 0 && progressToChars > 0) {
      const prevCharProgress = prevProgress * progressToChars;
      let nextCharProgress = nextProgress * progressToChars;
      const prevSlot = Math.floor(prevCharProgress);
      const nextSlot = Math.floor(nextCharProgress);

      if (nextSlot > prevSlot && prevSlot >= 0 && prevSlot + 1 < totalChars) {
        for (let ci = prevSlot; ci < Math.min(nextSlot, totalChars - 1); ci++) {
          if (ci <= state.lastPunctPauseCharIndex) continue;
          const ch = chars[ci];
          const punctPause = getCutscenePunctuationPauseSec(ch, state.revealMode);
          if (
            punctPause > 0 &&
            chars.slice(ci + 1).some((c) => isSpeakableCutsceneToken(c))
          ) {
            nextCharProgress = ci + 1;
            nextProgress = Math.min(finishProgress, (ci + 1) / progressToChars);
            nextPauseRemaining = punctPause;
            nextLastPunctPauseCharIndex = ci;
            break;
          }
        }
      }

      const highestRevealedIdx = Math.min(
        totalChars - 1,
        Math.ceil(nextCharProgress) - 1
      );
      if (
        nextCharProgress > 0 &&
        highestRevealedIdx >= 0 &&
        highestRevealedIdx > state.lastSoundUnitIndex
      ) {
        const startCheck = Math.max(0, state.lastSoundUnitIndex + 1);
        for (let ci = startCheck; ci <= highestRevealedIdx; ci++) {
          const ch = chars[ci];
          if (isSpeakableCutsceneToken(ch)) {
            soundCues.push(buildCutsceneTextSoundCue(ci, ch));
          }
        }
        nextLastSoundUnitIndex = highestRevealedIdx;
      }
    }

    const soundCue = soundCues.length > 0 ? soundCues[soundCues.length - 1] : null;
    const visibleUnits = Math.min(state.totalUnits, Math.floor(nextProgress));
    if (nextProgress >= finishProgress && nextPauseRemaining <= 0) {
      return {
        next: {
          ...state,
          phase: 'waiting',
          revealProgress: finishProgress,
          visibleUnits: state.totalUnits,
          pauseRemainingSec: 0,
          lastSoundUnitIndex: nextLastSoundUnitIndex,
          lastPunctPauseCharIndex: nextLastPunctPauseCharIndex,
          backdropAlpha: 1,
          textAlpha: 1,
          phaseTimer: 0,
        },
        finished: false,
        soundCue,
        soundCues,
      };
    }
    return {
      next: {
        ...state,
        revealProgress: nextProgress,
        visibleUnits,
        pauseRemainingSec: nextPauseRemaining,
        lastSoundUnitIndex: nextLastSoundUnitIndex,
        lastPunctPauseCharIndex: nextLastPunctPauseCharIndex,
        backdropAlpha: 1,
        textAlpha: 1,
      },
      finished: false,
      soundCue,
      soundCues,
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
      soundCue: null,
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
        soundCue: null,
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
        soundCue: null,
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
        soundCue: null,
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
        wordFadeSpan: script.revealMode === 'word' ? WORD_REVEAL_SOFT_FADE_SPAN : 1,
        totalUnits,
        revealProgress: 0,
        visibleUnits: 0,
        pauseRemainingSec: 0,
        lastSoundUnitIndex: -1,
        lastPunctPauseCharIndex: -1,
        phaseTimer: 0,
        backdropAlpha: 1,
        textAlpha: 1,
      },
      finished: false,
      soundCue: null,
    };
  }

  // fade_out (slower than fade_in)
  const nextTimer = state.phaseTimer + safeDt;
  const t = Math.min(1, nextTimer / Math.max(0.1, state.fadeOutSec));
  if (t >= 1) {
    return {
      next: createInitialBlackCutsceneState(),
      finished: true,
      soundCue: null,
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
    soundCue: null,
  };
}

export function advanceBlackCutsceneInput(state: BlackCutsceneState): BlackCutsceneState {
  if (!state.active) return state;

  // Prevent accidental instant skip while screen is still fading in
  if (state.phase === 'fade_in') {
    return state;
  }

  // If text is still fading/typing out, pressing a key/click immediately finishes the line
  // so the player can read the full sentence + see "Clique qualquer botão para continuar".
  if (state.phase === 'revealing') {
    const finishProgress = getRevealFinishProgress(
      state.totalUnits,
      state.revealMode,
      state.wordFadeSpan
    );
    return {
      ...state,
      phase: 'waiting',
      revealProgress: finishProgress,
      visibleUnits: state.totalUnits,
      pauseRemainingSec: 0,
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
        pauseRemainingSec: 0,
        lastSoundUnitIndex: -1,
        lastPunctPauseCharIndex: -1,
        phaseTimer: 0,
        backdropAlpha: 1,
      };
    }
    return {
      ...state,
      phase: 'fade_out',
      pauseRemainingSec: 0,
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

  const allChars = Array.from(state.fullText);
  const totalChars = allChars.length;
  const progressToChars =
    state.revealMode === 'char'
      ? 1
      : totalChars / Math.max(1, state.totalUnits);
  const charProgress = state.revealProgress * progressToChars;
  const charFadeSpan =
    state.revealMode === 'char'
      ? 2.8
      : Math.min(2.6, Math.max(1.2, progressToChars * 0.45));

  const charTokens: BlackCutsceneCharToken[] = allChars.map((ch, idx) => {
    if (state.phase === 'fade_in') {
      return { char: ch, alpha: 0, revealed: false };
    }
    if (state.phase === 'revealing') {
      const revealed = charProgress > idx;
      const alpha = revealed
        ? Number((0.14 + 0.86 * smoothstep01((charProgress - idx) / charFadeSpan)).toFixed(3))
        : 0;
      return { char: ch, alpha, revealed };
    }
    return { char: ch, alpha: 1, revealed: true };
  });

  let revealedCharCount = 0;
  for (let i = 0; i < charTokens.length; i++) {
    if (charTokens[i].revealed) {
      revealedCharCount += 1;
    } else {
      break;
    }
  }

  let revealTokens: BlackCutsceneRevealToken[] | null = null;
  if (state.revealMode === 'word') {
    const words = state.fullText.trim().split(/\s+/).filter(Boolean);
    const span = Math.max(1, state.wordFadeSpan);
    let cursor = 0;
    while (cursor < totalChars && /\s/.test(allChars[cursor])) {
      cursor++;
    }
    revealTokens = words.map((word, idx) => {
      const wordCharsLen = Array.from(word).length;
      const chars = charTokens.slice(cursor, cursor + wordCharsLen);
      cursor += wordCharsLen;
      while (cursor < totalChars && /\s/.test(allChars[cursor])) {
        cursor++;
      }
      let alpha = 1;
      if (state.phase === 'fade_in') {
        alpha = 0;
      } else if (state.phase === 'revealing') {
        alpha = smoothstep01((state.revealProgress - idx) / span);
      }
      return {
        text: word,
        alpha: Number(alpha.toFixed(3)),
        chars,
      };
    });
  }
  const continuePromptAlpha =
    state.phase === 'waiting' ? Number(smoothstep01(state.phaseTimer / 0.55).toFixed(3)) : 0;

  return {
    active: true,
    cutsceneId: state.id,
    phase: state.phase,
    slideIndex: state.slideIndex,
    visibleText: sliceRevealedText(state.fullText, state.revealMode, state.visibleUnits),
    revealMode: state.revealMode,
    revealTokens,
    charTokens,
    revealedCharCount,
    backdropAlpha: Number(state.backdropAlpha.toFixed(3)),
    textAlpha: Number(state.textAlpha.toFixed(3)),
    showContinuePrompt: state.phase === 'waiting',
    continuePromptAlpha,
    continuePromptText: getNarrativeContinuePrompt(state.language),
  };
}

export interface SkyTitleState {
  active: boolean;
  phase: 'idle' | 'fade_in' | 'hold' | 'fade_out';
  timer: number;
  opacity: number;
  movementLocked: boolean;
  targetYaw: number;
  targetPitch: number;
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
    targetYaw: 0,
    targetPitch: 0.14,
  };
}

export function startSkyTitleCutscene(framing?: {
  targetYaw?: number;
  targetPitch?: number;
}): SkyTitleState {
  return {
    active: true,
    phase: 'fade_in',
    timer: 0,
    opacity: 0,
    movementLocked: true,
    targetYaw: Number.isFinite(framing?.targetYaw) ? (framing!.targetYaw as number) : 0,
    targetPitch: Number.isFinite(framing?.targetPitch) ? (framing!.targetPitch as number) : 0.14,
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
        ...state,
        active: true,
        phase: 'hold',
        timer: 0,
        opacity: 1,
        movementLocked: true,
      };
    }
    return {
      ...state,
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
        ...state,
        active: true,
        phase: 'fade_out',
        timer: 0,
        opacity: 1,
        movementLocked: false,
      };
    }
    return {
      ...state,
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
    ...state,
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

export function canTriggerForestNightDay7(input: {
  day: number;
  isNight: boolean;
  inCabinSafeZone: boolean;
  inTownSanctuary: boolean;
  skyTitleActive: boolean;
  distFromCabin: number;
  alreadySeen: boolean;
}): boolean {
  if (input.alreadySeen) return false;
  if (input.day !== 7) return false;
  if (!input.isNight) return false;
  if (input.inCabinSafeZone || input.inTownSanctuary) return false;
  if (input.skyTitleActive) return false;
  if (input.distFromCabin < 16.5) return false;
  return true;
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
