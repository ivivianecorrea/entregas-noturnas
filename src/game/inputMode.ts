import type {
  ActiveControlMode,
  ActiveOverlayScreen,
  ActiveStationModal,
  InputModePreference,
  LeftHandItem,
} from './types';

export const INPUT_MODE_ORDER: InputModePreference[] = ['auto', 'pc', 'touch'];

export const INPUT_MODE_LABELS: Record<InputModePreference, string> = {
  auto: 'Auto',
  pc: 'PC',
  touch: 'Touch',
};

export interface InputEnvironmentInfo {
  hasCoarsePointer?: boolean;
  maxTouchPoints?: number;
  viewportWidth?: number;
  viewportHeight?: number;
}

export function nextInputModePreference(current: InputModePreference): InputModePreference {
  const idx = INPUT_MODE_ORDER.indexOf(current);
  if (idx === -1) return 'auto';
  return INPUT_MODE_ORDER[(idx + 1) % INPUT_MODE_ORDER.length];
}

export function detectInitialControlMode(env?: InputEnvironmentInfo): ActiveControlMode {
  let hasCoarsePointer = env?.hasCoarsePointer;
  let maxTouchPoints = env?.maxTouchPoints;
  let viewportWidth = env?.viewportWidth;
  let viewportHeight = env?.viewportHeight;

  if (typeof window !== 'undefined') {
    if (hasCoarsePointer === undefined) {
      hasCoarsePointer =
        typeof window.matchMedia === 'function'
          ? window.matchMedia('(pointer: coarse)').matches
          : false;
    }
    if (maxTouchPoints === undefined && typeof navigator !== 'undefined') {
      maxTouchPoints = navigator.maxTouchPoints ?? 0;
    }
    if (viewportWidth === undefined) {
      viewportWidth = window.innerWidth;
    }
    if (viewportHeight === undefined) {
      viewportHeight = window.innerHeight;
    }
  }

  const coarse = Boolean(hasCoarsePointer);
  const touchPoints = maxTouchPoints ?? 0;
  const w = viewportWidth ?? 1280;
  const h = viewportHeight ?? 720;
  const shortest = Math.min(w, h);
  const longest = Math.max(w, h);

  if (coarse && touchPoints > 0 && (shortest <= 960 || longest <= 1380)) {
    return 'touch';
  }
  if (touchPoints > 0 && shortest <= 768) {
    return 'touch';
  }
  return 'pc';
}

export function resolveActiveControlMode(
  preference: InputModePreference,
  detectedMode: ActiveControlMode
): ActiveControlMode {
  if (preference === 'pc') return 'pc';
  if (preference === 'touch') return 'touch';
  return detectedMode;
}

const TOUCH_REPLACEMENTS: Array<[RegExp, string]> = [
  [/^\s*\[E\]\s*/i, 'Interagir: '],
  [/^\s*\[F\]\s*/i, 'Esvaziar: '],
  [/\[E \/ Esc\]/gi, ''],
  [/\[2 \/ Esc\]/gi, ''],
  [/\[3 \/ Esc\]/gi, ''],
  [/\[1 \/ Esc\]/gi, 'Mochila'],
  [/aperte \[F\] ou \[E\]/gi, 'toque em Esvaziar ou Interagir'],
  [/Aperte \[F\] ou \[E\]/g, 'Toque em Esvaziar ou Interagir'],
  [/press \[F\] or \[E\]/gi, 'tap Empty or Interact'],
  [/Press \[F\] or \[E\]/g, 'Tap Empty or Interact'],
  [/\[F\]\s*ou\s*\[E\]/gi, 'Esvaziar ou Interagir'],
  [/\[F\]\s*or\s*\[E\]/gi, 'Empty or Interact'],
  [/\[Aperte E repetidamente para se soltar\]/gi, '[Toque em SOLTAR! repetidamente]'],
  [/\[Mash E repeatedly to break free\]/gi, '[Tap BREAK FREE! repeatedly]'],
  [/aperte \[E\]/gi, 'toque em Interagir'],
  [/Aperte \[E\]/g, 'Toque em Interagir'],
  [/pressione \[E\]/gi, 'toque em Interagir'],
  [/Pressione \[E\]/g, 'Toque em Interagir'],
  [/press \[E\]/gi, 'tap Interact'],
  [/Press \[E\]/g, 'Tap Interact'],
  [/aperte \[F\]/gi, 'toque em Esvaziar'],
  [/Aperte \[F\]/g, 'Toque em Esvaziar'],
  [/press \[F\]/gi, 'tap Empty'],
  [/Press \[F\]/g, 'Tap Empty'],
  [/Aperte \[4\]/g, 'Toque em Caixa'],
  [/aperte \[4\]/gi, 'toque em Caixa'],
  [/Press \[4\]/g, 'Tap Box'],
  [/press \[4\]/gi, 'tap Box'],
  [/Aperte \[5\]/g, 'Toque em Regador'],
  [/aperte \[5\]/gi, 'toque em Regador'],
  [/Press \[5\]/g, 'Tap Watering Can'],
  [/press \[5\]/gi, 'tap Watering Can'],
  [/mire com o Botão Direito/gi, 'abra o visor'],
  [/aim with Right-click/gi, 'open the viewfinder'],
  [/Lampião \(Botão Direito\)/gi, 'Botão Lampião'],
  [/Botão Direito do mouse/gi, 'botão Lampião'],
  [/Botão Direito/gi, 'botão Lampião'],
  [/Right-click/gi, 'tap Lantern'],
  [/right-click/gi, 'tap Lantern'],
  [/1º clique:/gi, '1º toque:'],
  [/2º clique:/gi, '2º toque:'],
  [/3º clique:/gi, '3º toque:'],
  [/1st click:/gi, '1st tap:'],
  [/2nd click:/gi, '2nd tap:'],
  [/3rd click:/gi, '3rd tap:'],
  [/\[Espaço\] sobe · \[Ctrl\] desce/gi, 'Subir / Descer altitude'],
  [/\[Space\] ascends · \[Ctrl\] descends/gi, 'Ascend / Descend altitude'],
  [/\[WASD\]/gi, 'Analógico'],
  [/\[Espaço\]/gi, 'Subir'],
  [/\[Space\]/gi, 'Ascend'],
  [/Agache com \[Ctrl\]/g, 'Use Agachar'],
  [/agache com \[Ctrl\]/gi, 'use Agachar'],
  [/Agache \[Ctrl\]/g, 'Use Agachar'],
  [/agache \[Ctrl\]/gi, 'use Agachar'],
  [/usando \[Ctrl\]/gi, 'pelo botão Agachar'],
  [/agachado com \[Ctrl\]/gi, 'usando o botão Agachar'],
  [/Aproxime-se agachado \[Ctrl\]/gi, 'Aproxime-se usando Agachar'],
  [/aproxime-se agachado \[Ctrl\]/gi, 'aproxime-se usando Agachar'],
  [/\[C \/ Ctrl\]/gi, 'Descer'],
  [/\[Ctrl\]/gi, 'Descer'],
  [/\[Shift\]/gi, 'Correr'],
  [/Recarregue filmes com \[R\]/gi, 'Use o botão Recarregar'],
  [/recarregue filmes com \[R\]/gi, 'use o botão Recarregar'],
  [/recarregue com \[R\]/gi, 'use o botão Recarregar'],
  [/Recarregue com \[R\]/g, 'Use o botão Recarregar'],
  [/\[F \/ Clique\]/gi, 'Carinho:'],
  [/\[F \/ Click\]/gi, 'Pet:'],
  [/\[Clique\]/gi, 'Toque'],
  [/\[Click\]/gi, 'Tap'],
  [/clique em /gi, 'toque em '],
  [/Clique em /g, 'Toque em '],
  [/Aperte \[H\]/g, 'Toque em Chá'],
  [/aperte \[H\]/gi, 'toque em Chá'],
  [/Press \[H\]/g, 'Tap Tea'],
  [/press \[H\]/gi, 'tap Tea'],
  [/\[E\]/gi, ''],
  [/\[R\]/gi, 'Óleo'],
  [/\[H\]/gi, 'Chá'],
  [/\[1\]/gi, ''],
  [/\[2\]/gi, ''],
  [/\[3\]/gi, ''],
  [/\[4\]/gi, ''],
  [/\[5\]/gi, ''],
  [/use \[X\] para sacar a câmera e \[Z\] para abrir o Bestiário/gi, 'toque em Câmera para fotografar e em Bestiário para ler'],
  [/Use \[X\] para sacar a câmera e \[Z\] para abrir o Bestiário/g, 'Toque em Câmera para fotografar e em Bestiário para ler'],
  [/press \[X\] for Camera and \[Z\] for Bestiary/gi, 'tap Camera to shoot and Bestiary to read'],
  [/use \[X\] para sacar a câmera/gi, 'toque em Câmera para fotografar'],
  [/Use \[X\] para sacar a câmera/g, 'Toque em Câmera para fotografar'],
  [/Câmera Polaroid \[X\]/gi, 'Câmera Polaroid'],
  [/Polaroid Camera \[X\]/gi, 'Polaroid Camera'],
  [/Polaroid \[X\]/gi, 'Polaroid'],
  [/Bestiário \[Z\]/gi, 'Bestiário'],
  [/Bestiary \[Z\]/gi, 'Bestiary'],
  [/Livro de Receitas \[Q\]/gi, 'Livro de Receitas'],
  [/Recipe Book \[Q\]/gi, 'Recipe Book'],
  [/Receitas \[Q\]/gi, 'Receitas'],
  [/Recipes \[Q\]/gi, 'Recipes'],
  [/aperte \[X\]/gi, 'toque em Câmera'],
  [/Aperte \[X\]/g, 'Toque em Câmera'],
  [/press \[X\]/gi, 'tap Camera'],
  [/Press \[X\]/g, 'Tap Camera'],
  [/\[X\]/gi, 'Câmera'],
  [/\[Z\]/gi, 'Bestiário'],
  [/\[Q\]\s*ou\s*Toque\s*Abrir/gi, 'Toque para abrir'],
  [/\[Q\]\s*or\s*Tap\s*Open/gi, 'Tap to open'],
  [/\[Q\]/gi, 'Receitas'],
  [/\[K\]/gi, ''],
  [/\[G\]/gi, ''],
  [/\[T\]/gi, ''],
  [/\[J\]/gi, ''],
];

export function adaptControlPromptText(
  text: string,
  mode: ActiveControlMode,
  lang: 'pt-BR' | 'en' = 'pt-BR'
): string {
  if (!text || mode === 'pc') return text;

  let adapted = text;
  if (lang === 'en') {
    adapted = adapted
      .replace(/^\s*\[E\]\s*/i, 'Interact: ')
      .replace(/^\s*\[F\]\s*/i, 'Empty: ')
      .replace(/\[1 \/ Esc\]/gi, 'Backpack')
      .replace(/Reload 10-shot film with \[R\]/gi, 'Tap Reload for 10-shot film')
      .replace(/reload with \[R\]/gi, 'tap Reload')
      .replace(/Reload with \[R\]/g, 'Tap Reload')
      .replace(/aim with Right-click/gi, 'open the viewfinder')
      .replace(/\[Shift\]/gi, 'Sprint')
      .replace(/\[R\]/gi, 'Oil')
      .replace(/\[H\]/gi, 'Tea')
      .replace(/Câmera Polaroid \[X\]/gi, 'Polaroid Camera')
      .replace(/Polaroid Camera \[X\]/gi, 'Polaroid Camera')
      .replace(/Polaroid \[X\]/gi, 'Polaroid')
      .replace(/Bestiary \[Z\]/gi, 'Bestiary')
      .replace(/Recipe Book \[Q\]/gi, 'Recipe Book')
      .replace(/Recipes \[Q\]/gi, 'Recipes')
      .replace(/press \[X\]/gi, 'tap Camera')
      .replace(/Press \[X\]/g, 'Tap Camera')
      .replace(/\[X\]/gi, 'Camera')
      .replace(/\[Z\]/gi, 'Bestiary')
      .replace(/\[Q\]\s*or\s*\[Click\]\s*Open/gi, 'Tap to open')
      .replace(/\[Q\]/gi, 'Recipes')
      .replace(/using \[Ctrl\]/gi, 'with the Crouch button')
      .replace(/crouch softly with \[Ctrl\]/gi, 'tap Crouch softly')
      .replace(/crouch with \[Ctrl\]/gi, 'tap Crouch')
      .replace(/Crouch with \[Ctrl\]/gi, 'Tap Crouch')
      .replace(/Crouch \[Ctrl\]/g, 'Tap Crouch')
      .replace(/crouch \[Ctrl\]/gi, 'tap Crouch')
      .replace(/\[F \/ Click\]/gi, 'Pet:')
      .replace(/\[C \/ Ctrl\]/gi, 'Descend')
      .replace(/\[Ctrl\]/gi, 'Descend');
  }
  for (const [pattern, replacement] of TOUCH_REPLACEMENTS) {
    adapted = adapted.replace(pattern, replacement);
  }

  return adapted
    .replace(/\(\s*\)/g, '')
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/[^\S\n]+([.,!?:;])/g, '$1')
    .replace(/:[^\S\n]*([.,!?])/g, '$1')
    .replace(/[^\S\n]+\n/g, '\n')
    .replace(/\n[^\S\n]+/g, '\n')
    .trim();
}

export type WorldLeftClickTargetKind =
  | 'book'
  | 'dragonfly'
  | 'window_curtain'
  | 'lamp_cord'
  | 'cabin_door'
  | 'dragonfly_plush'
  | 'order_board';

export function canTriggerWithLeftClick(kind: WorldLeftClickTargetKind): boolean {
  return kind === 'book' || kind === 'dragonfly';
}

export function canLeftClickStorePolaroidFilmOnShelf(params: {
  holdingPolaroidFilm: boolean;
  isMounted: boolean;
  hasOrderBoardTarget: boolean;
  shelfTarget: { kind: 'place' | 'take'; item?: string; slotIndex: number } | null;
  modalBlocked: boolean;
}): boolean {
  if (
    params.modalBlocked ||
    params.isMounted ||
    params.hasOrderBoardTarget ||
    !params.holdingPolaroidFilm
  ) {
    return false;
  }
  return (
    params.shelfTarget?.kind === 'place' &&
    params.shelfTarget.item === 'polaroid_film'
  );
}

export function canDirectTapCabinProp(propId: string): boolean {
  if (
    propId === 'cabin_lamp_cord' ||
    propId === 'cabin_recipe_book' ||
    propId === 'town_crystals' ||
    propId.startsWith('window_curtain_')
  ) {
    return false;
  }
  return true;
}

export interface UnequipHandStateSnapshot {
  leftHandItem: LeftHandItem;
  polaroidViewfinderActive: boolean;
  polaroidEquipPhase: 'stored' | 'raising' | 'ready' | 'lowering';
  activeOverlay: ActiveOverlayScreen;
  activeStation: ActiveStationModal;
  hasDialogue: boolean;
  backpackPhase: 'closed' | 'opening' | 'open' | 'closing';
  bestiaryBookPhase: 'closed' | 'opening' | 'open' | 'closing';
  recipeBookPhase: 'closed' | 'opening' | 'open' | 'closing';
  cameraFov?: number;
}

export function hasAnyHandOrUiToUnequip(state: UnequipHandStateSnapshot): boolean {
  const hasOpenUi =
    state.hasDialogue ||
    state.activeStation !== 'none' ||
    state.activeOverlay !== 'none' ||
    state.backpackPhase !== 'closed';
  const hasHandOrBookOrCamera =
    state.leftHandItem !== 'none' ||
    state.polaroidViewfinderActive ||
    state.polaroidEquipPhase === 'raising' ||
    state.polaroidEquipPhase === 'ready' ||
    state.bestiaryBookPhase !== 'closed' ||
    state.recipeBookPhase !== 'closed' ||
    (typeof state.cameraFov === 'number' && Math.abs(state.cameraFov - 70) > 0.01);
  return hasOpenUi || hasHandOrBookOrCamera;
}

export const BOTTOM_HUD_HINTS_STORAGE_KEY = 'vespera_bottom_hud_hints_v1';

interface BottomHudHintsStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function hasStoredBottomHudHints(
  storage?: BottomHudHintsStorageLike | null
): boolean {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return false;
  try {
    const raw = target.getItem(BOTTOM_HUD_HINTS_STORAGE_KEY);
    return raw === 'true' || raw === 'false' || raw === '1' || raw === '0';
  } catch {
    return false;
  }
}

export function loadStoredBottomHudHints(
  storage?: BottomHudHintsStorageLike | null
): boolean {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return true;
  try {
    const raw = target.getItem(BOTTOM_HUD_HINTS_STORAGE_KEY);
    if (raw === 'false' || raw === '0') return false;
    if (raw === 'true' || raw === '1') return true;
  } catch {
    // ignore
  }
  return true;
}

export function saveStoredBottomHudHints(
  enabled: boolean,
  storage?: BottomHudHintsStorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    target.setItem(BOTTOM_HUD_HINTS_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}


