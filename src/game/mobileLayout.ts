import type { GameLanguage } from './i18n';

export type MobileControlId =
  | 'joystick'
  | 'interact'
  | 'jump'
  | 'descend'
  | 'coat'
  | 'mount'
  | 'camera'
  | 'backpack';

export interface MobileControlPlacement {
  /** Horizontal center position as percentage of viewport width (0..100). */
  xPct: number;
  /** Vertical center position as percentage of viewport height (0..100). */
  yPct: number;
  /** Button/joystick scale multiplier. */
  scale: number;
  /** Control opacity (0.35..1). */
  opacity: number;
}

export type MobileLayoutMap = Record<MobileControlId, MobileControlPlacement>;

export const MOBILE_LAYOUT_STORAGE_KEY = 'lumen_grove_mobile_layout_v1';

export const MOBILE_CONTROL_ORDER: readonly MobileControlId[] = [
  'joystick',
  'interact',
  'jump',
  'descend',
  'mount',
  'coat',
  'camera',
  'backpack',
];

export const MOBILE_SCALE_MIN = 0.75;
export const MOBILE_SCALE_MAX = 1.5;
export const MOBILE_OPACITY_MIN = 0.35;
export const MOBILE_OPACITY_MAX = 1.0;

/** Base pixel size (at scale = 1.0) before safe-area margin clamping. */
export const MOBILE_CONTROL_BASE_PX: Record<MobileControlId, { w: number; h: number }> = {
  joystick: { w: 138, h: 138 },
  interact: { w: 72, h: 72 },
  jump: { w: 68, h: 68 },
  descend: { w: 64, h: 52 },
  mount: { w: 68, h: 52 },
  coat: { w: 68, h: 50 },
  camera: { w: 64, h: 48 },
  backpack: { w: 68, h: 50 },
};

export const DEFAULT_MOBILE_LAYOUT: Readonly<MobileLayoutMap> = {
  joystick: { xPct: 16, yPct: 72, scale: 1.0, opacity: 0.88 },
  interact: { xPct: 89, yPct: 73, scale: 1.0, opacity: 0.9 },
  jump: { xPct: 78, yPct: 79, scale: 1.0, opacity: 0.88 },
  descend: { xPct: 78, yPct: 65, scale: 1.0, opacity: 0.84 },
  mount: { xPct: 89, yPct: 58, scale: 1.0, opacity: 0.86 },
  coat: { xPct: 89, yPct: 44, scale: 1.0, opacity: 0.84 },
  camera: { xPct: 11, yPct: 40, scale: 1.0, opacity: 0.82 },
  backpack: { xPct: 11, yPct: 52, scale: 1.0, opacity: 0.85 },
};

export function getMobileControlLabel(id: MobileControlId, lang: GameLanguage): string {
  const en = lang === 'en';
  switch (id) {
    case 'joystick':
      return en ? 'Joystick' : 'Analógico';
    case 'interact':
      return en ? 'Interact' : 'Interagir';
    case 'jump':
      return en ? 'Jump' : 'Pular';
    case 'descend':
      return en ? 'Crouch / Down' : 'Descer / Agachar';
    case 'mount':
      return en ? 'Mount' : 'Montar';
    case 'coat':
      return en ? 'Coat' : 'Roupa';
    case 'camera':
      return en ? 'Camera' : 'Câmera';
    case 'backpack':
      return en ? 'Backpack' : 'Mochila';
  }
}

export function clampMobilePlacement(raw: Partial<MobileControlPlacement>, fallback: MobileControlPlacement): MobileControlPlacement {
  const clamp = (v: unknown, min: number, max: number, fb: number): number => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return fb;
    return Math.max(min, Math.min(max, v));
  };
  return {
    xPct: clamp(raw.xPct, 6, 94, fallback.xPct),
    yPct: clamp(raw.yPct, 12, 92, fallback.yPct),
    scale: clamp(raw.scale, MOBILE_SCALE_MIN, MOBILE_SCALE_MAX, fallback.scale),
    opacity: clamp(raw.opacity, MOBILE_OPACITY_MIN, MOBILE_OPACITY_MAX, fallback.opacity),
  };
}

export function getDefaultMobileLayout(): MobileLayoutMap {
  return {
    joystick: { ...DEFAULT_MOBILE_LAYOUT.joystick },
    interact: { ...DEFAULT_MOBILE_LAYOUT.interact },
    jump: { ...DEFAULT_MOBILE_LAYOUT.jump },
    descend: { ...DEFAULT_MOBILE_LAYOUT.descend },
    mount: { ...DEFAULT_MOBILE_LAYOUT.mount },
    coat: { ...DEFAULT_MOBILE_LAYOUT.coat },
    camera: { ...DEFAULT_MOBILE_LAYOUT.camera },
    backpack: { ...DEFAULT_MOBILE_LAYOUT.backpack },
  };
}

export function sanitizeMobileLayout(raw: unknown): MobileLayoutMap {
  const defaults = getDefaultMobileLayout();
  if (!raw || typeof raw !== 'object') return defaults;
  const rec = raw as Record<string, unknown>;
  for (const id of MOBILE_CONTROL_ORDER) {
    const entry = rec[id];
    if (entry && typeof entry === 'object') {
      defaults[id] = clampMobilePlacement(entry as Partial<MobileControlPlacement>, defaults[id]);
    }
  }
  return defaults;
}

export function loadMobileLayout(): MobileLayoutMap {
  try {
    const raw = localStorage.getItem(MOBILE_LAYOUT_STORAGE_KEY);
    if (!raw) return getDefaultMobileLayout();
    return sanitizeMobileLayout(JSON.parse(raw));
  } catch {
    return getDefaultMobileLayout();
  }
}

export function saveMobileLayout(layout: MobileLayoutMap): void {
  try {
    localStorage.setItem(MOBILE_LAYOUT_STORAGE_KEY, JSON.stringify(sanitizeMobileLayout(layout)));
  } catch {
    // ignore storage errors
  }
}

export function resetMobileLayout(): MobileLayoutMap {
  const defaults = getDefaultMobileLayout();
  saveMobileLayout(defaults);
  return defaults;
}
