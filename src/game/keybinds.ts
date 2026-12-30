import type { GameLanguage } from './i18n';

export type KeybindAction =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'sprint'
  | 'jump'
  | 'interact'
  | 'removeCoat'
  | 'toggleCamera'
  | 'toggleBackpack'
  | 'mountDismount';

export type KeybindMap = Record<KeybindAction, string>;

export const KEYBIND_STORAGE_KEY = 'lumen_grove_keybinds_v1';

export const KEYBIND_ACTION_ORDER: readonly KeybindAction[] = [
  'moveForward',
  'moveBackward',
  'moveLeft',
  'moveRight',
  'sprint',
  'jump',
  'interact',
  'mountDismount',
  'removeCoat',
  'toggleCamera',
  'toggleBackpack',
];

export const DEFAULT_KEYBINDS: Readonly<KeybindMap> = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  interact: 'KeyE',
  mountDismount: 'KeyE',
  removeCoat: 'KeyV',
  toggleCamera: 'F5',
  toggleBackpack: 'Digit1',
};

const KEYBIND_LABELS_PT: Record<KeybindAction, string> = {
  moveForward: 'Mover para frente',
  moveBackward: 'Mover para trás',
  moveLeft: 'Mover para esquerda',
  moveRight: 'Mover para direita',
  sprint: 'Correr',
  jump: 'Pular',
  interact: 'Interagir',
  mountDismount: 'Montar / Desmontar',
  removeCoat: 'Tirar roupa',
  toggleCamera: 'Alternar 1ª/3ª pessoa',
  toggleBackpack: 'Abrir mochila',
};

const KEYBIND_LABELS_EN: Record<KeybindAction, string> = {
  moveForward: 'Move forward',
  moveBackward: 'Move backward',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  sprint: 'Sprint',
  jump: 'Jump',
  interact: 'Interact',
  mountDismount: 'Mount / Dismount',
  removeCoat: 'Remove coat',
  toggleCamera: 'Toggle 1st/3rd person',
  toggleBackpack: 'Open backpack',
};

export function getKeybindActionLabel(action: KeybindAction, lang: GameLanguage): string {
  return lang === 'en' ? KEYBIND_LABELS_EN[action] : KEYBIND_LABELS_PT[action];
}

export function getDefaultKeybinds(): KeybindMap {
  return { ...DEFAULT_KEYBINDS };
}

export function isCompatibleSharedKeybindPair(
  actionA: KeybindAction,
  actionB: KeybindAction
): boolean {
  return (
    (actionA === 'interact' && actionB === 'mountDismount') ||
    (actionA === 'mountDismount' && actionB === 'interact')
  );
}

export function normalizeKeyboardCode(code: string): string {
  if (code === 'ShiftRight') return 'ShiftLeft';
  if (code === 'ControlRight') return 'ControlLeft';
  if (code === 'AltRight') return 'AltLeft';
  return code;
}

export function isValidKeybindCode(code: unknown): code is string {
  if (typeof code !== 'string') return false;
  const trimmed = code.trim();
  if (!trimmed || trimmed.length > 24) return false;
  if (trimmed === 'Escape' || trimmed === 'Tab') return false;
  return /^[A-Za-z][A-Za-z0-9]*$/.test(trimmed);
}

export function sanitizeKeybinds(raw: unknown): KeybindMap {
  const result = getDefaultKeybinds();
  if (!raw || typeof raw !== 'object') return result;
  const rec = raw as Record<string, unknown>;
  for (const action of KEYBIND_ACTION_ORDER) {
    const val = rec[action];
    if (isValidKeybindCode(val)) {
      result[action] = normalizeKeyboardCode(val);
    }
  }
  return result;
}

export function loadKeybinds(): KeybindMap {
  try {
    const raw = localStorage.getItem(KEYBIND_STORAGE_KEY);
    if (!raw) return getDefaultKeybinds();
    return sanitizeKeybinds(JSON.parse(raw));
  } catch {
    return getDefaultKeybinds();
  }
}

export function saveKeybinds(keybinds: KeybindMap): void {
  try {
    localStorage.setItem(KEYBIND_STORAGE_KEY, JSON.stringify(sanitizeKeybinds(keybinds)));
  } catch {
    // ignore storage errors
  }
}

export function resetKeybinds(): KeybindMap {
  const defaults = getDefaultKeybinds();
  saveKeybinds(defaults);
  return defaults;
}

export function findKeybindConflict(
  keybinds: KeybindMap,
  targetAction: KeybindAction,
  candidateCode: string,
  ignoreCompatiblePair = true
): KeybindAction | null {
  const norm = normalizeKeyboardCode(candidateCode);
  for (const action of KEYBIND_ACTION_ORDER) {
    if (action === targetAction) continue;
    if (ignoreCompatiblePair && isCompatibleSharedKeybindPair(targetAction, action)) continue;
    if (normalizeKeyboardCode(keybinds[action]) === norm) {
      return action;
    }
  }
  return null;
}

export function applyKeybindChange(
  keybinds: KeybindMap,
  targetAction: KeybindAction,
  newCode: string,
  replaceConflict = false
): { keybinds: KeybindMap; conflictAction: KeybindAction | null; changed: boolean } {
  if (!isValidKeybindCode(newCode)) {
    return { keybinds, conflictAction: null, changed: false };
  }
  const norm = normalizeKeyboardCode(newCode);
  const conflict = findKeybindConflict(keybinds, targetAction, norm, true);
  if (conflict && !replaceConflict) {
    return { keybinds, conflictAction: conflict, changed: false };
  }
  const next: KeybindMap = { ...keybinds };
  if (conflict && replaceConflict) {
    // Swap old key of targetAction onto the conflicting action so nothing ends up unbound.
    const previousCode = next[targetAction];
    next[conflict] =
      normalizeKeyboardCode(previousCode) === norm ? DEFAULT_KEYBINDS[conflict] : previousCode;
  }
  next[targetAction] = norm;
  return { keybinds: next, conflictAction: conflict, changed: true };
}

export function matchesKeybind(
  code: string,
  keybinds: KeybindMap,
  action: KeybindAction
): boolean {
  const normCode = normalizeKeyboardCode(code);
  const bound = normalizeKeyboardCode(keybinds[action]);
  if (normCode === bound) return true;
  if (action === 'toggleBackpack' && bound === 'Digit1' && normCode === 'Numpad1') {
    return true;
  }
  return false;
}

export function formatKeybindLabel(code: string, lang: GameLanguage = 'pt-BR'): string {
  const norm = normalizeKeyboardCode(code);
  if (norm.startsWith('Key') && norm.length === 4) {
    return norm.slice(3).toUpperCase();
  }
  if (norm.startsWith('Digit') && norm.length === 6) {
    return norm.slice(5);
  }
  if (norm.startsWith('Numpad')) {
    return `Num ${norm.slice(6)}`;
  }
  switch (norm) {
    case 'Space':
      return lang === 'en' ? 'SPACE' : 'ESPAÇO';
    case 'ShiftLeft':
      return 'SHIFT';
    case 'ControlLeft':
      return 'CTRL';
    case 'AltLeft':
      return 'ALT';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Enter':
      return 'ENTER';
    case 'Backspace':
      return 'BKSP';
    default:
      return norm.toUpperCase();
  }
}

export function formatKeyTag(code: string, lang: GameLanguage = 'pt-BR'): string {
  return `[${formatKeybindLabel(code, lang)}]`;
}

export function rewritePromptKeyHint(
  text: string,
  keybinds: KeybindMap,
  lang: GameLanguage = 'pt-BR'
): string {
  let out = text;
  const interactTag = formatKeyTag(keybinds.interact, lang);
  const mountTag = formatKeyTag(keybinds.mountDismount, lang);
  const coatTag = formatKeyTag(keybinds.removeCoat, lang);
  const spaceTag = formatKeyTag(keybinds.jump, lang);
  const shiftTag = formatKeyTag(keybinds.sprint, lang);

  if (keybinds.interact !== DEFAULT_KEYBINDS.interact) {
    out = out.replace(/\[E\]/g, interactTag);
  }
  if (
    keybinds.mountDismount !== DEFAULT_KEYBINDS.mountDismount &&
    (out.includes('MONTAR') || out.includes('MOUNT') || out.includes('RIDE') || out.includes('DESMONTAR') || out.includes('DISMOUNT'))
  ) {
    out = out.replace(/\[(E|[^\]]+)\]\s*(MONTAR|MOUNT|RIDE|DESMONTAR|DISMOUNT)/gi, `${mountTag} $2`);
  }
  if (keybinds.removeCoat !== DEFAULT_KEYBINDS.removeCoat) {
    out = out.replace(/\[V\]/g, coatTag);
  }
  if (keybinds.jump !== DEFAULT_KEYBINDS.jump) {
    out = out.replace(/\[(?:SPACE|ESPAÇO)\]/g, spaceTag);
  }
  if (keybinds.sprint !== DEFAULT_KEYBINDS.sprint) {
    out = out.replace(/\[SHIFT\]/g, shiftTag);
  }
  return out;
}
