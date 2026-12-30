export type HatColorId =
  | 'crimson'
  | 'mist_blue'
  | 'purple'
  | 'moss_green'
  | 'amber'
  | 'antique_rose'
  | 'wine'
  | 'slate_blue';

export type BodyColorId =
  | 'plum'
  | 'charcoal'
  | 'midnight'
  | 'pine'
  | 'espresso'
  | 'burgundy'
  | 'slate'
  | 'sage';

export interface PlayerAppearance {
  hatColor: HatColorId;
  bodyColor: BodyColorId;
}

export interface HatColorPreset {
  id: HatColorId;
  labelPt: string;
  labelEn: string;
  swatchHex: string;
  // Cap texture gradient shades (rim -> darkfold -> base -> mid -> light -> tip)
  rimHex: string;
  bandShadowHex: string;
  darkFoldHex: string;
  baseHex: string;
  midLightHex: string;
  tipBrightHex: string;
  tipHighHex: string;
  emissiveHex: number;
  emissiveIntensity: number;
  miniEmissiveHex: number;
}

export interface BodyColorPreset {
  id: BodyColorId;
  labelPt: string;
  labelEn: string;
  swatchHex: string;
  // Calibrated sRGB ramp matching the dark plum turnaround aesthetic
  topHex: number;
  upperHex: number;
  midHex: number;
  lowHex: number;
  ambientRgb: readonly [number, number, number];
}

export const DEFAULT_HAT_COLOR_ID: HatColorId = 'crimson';
export const DEFAULT_BODY_COLOR_ID: BodyColorId = 'plum';
export const PLAYER_APPEARANCE_STORAGE_KEY = 'entregas_noturnas_appearance_v1';

export const HAT_COLOR_PRESETS: readonly HatColorPreset[] = [
  {
    id: 'crimson',
    labelPt: 'Vermelho',
    labelEn: 'Crimson',
    swatchHex: '#a61c2a',
    rimHex: '#4f0912',
    bandShadowHex: '#6e0f1a',
    darkFoldHex: '#7c111d',
    baseHex: '#a61c2a',
    midLightHex: '#c92c3b',
    tipBrightHex: '#d64552',
    tipHighHex: '#e05561',
    emissiveHex: 0x3b0b10,
    emissiveIntensity: 0.36,
    miniEmissiveHex: 0x3b0b12,
  },
  {
    id: 'mist_blue',
    labelPt: 'Azul-Neblina',
    labelEn: 'Mist Blue',
    swatchHex: '#3f6f99',
    rimHex: '#183047',
    bandShadowHex: '#254666',
    darkFoldHex: '#2b5073',
    baseHex: '#3f6f99',
    midLightHex: '#598cb8',
    tipBrightHex: '#6fa0cc',
    tipHighHex: '#84b4db',
    emissiveHex: 0x0e2438,
    emissiveIntensity: 0.38,
    miniEmissiveHex: 0x0e2438,
  },
  {
    id: 'purple',
    labelPt: 'Roxo',
    labelEn: 'Purple',
    swatchHex: '#6f3d8f',
    rimHex: '#2f1442',
    bandShadowHex: '#46215e',
    darkFoldHex: '#50286b',
    baseHex: '#6f3d8f',
    midLightHex: '#8c55b0',
    tipBrightHex: '#a16ac4',
    tipHighHex: '#b380d4',
    emissiveHex: 0x260f38,
    emissiveIntensity: 0.38,
    miniEmissiveHex: 0x260f38,
  },
  {
    id: 'moss_green',
    labelPt: 'Verde-Musgo',
    labelEn: 'Moss Green',
    swatchHex: '#486e3b',
    rimHex: '#1e3317',
    bandShadowHex: '#2c4a22',
    darkFoldHex: '#345728',
    baseHex: '#486e3b',
    midLightHex: '#628f52',
    tipBrightHex: '#76a665',
    tipHighHex: '#8ab879',
    emissiveHex: 0x162911,
    emissiveIntensity: 0.38,
    miniEmissiveHex: 0x162911,
  },
  {
    id: 'amber',
    labelPt: 'Âmbar',
    labelEn: 'Amber',
    swatchHex: '#b87f24',
    rimHex: '#52340b',
    bandShadowHex: '#784e12',
    darkFoldHex: '#8a5a14',
    baseHex: '#b87f24',
    midLightHex: '#d49a38',
    tipBrightHex: '#e3ad4f',
    tipHighHex: '#edc068',
    emissiveHex: 0x382208,
    emissiveIntensity: 0.36,
    miniEmissiveHex: 0x382208,
  },
  {
    id: 'antique_rose',
    labelPt: 'Rosa-Antigo',
    labelEn: 'Antique Rose',
    swatchHex: '#9c4e64',
    rimHex: '#471e2b',
    bandShadowHex: '#662c3e',
    darkFoldHex: '#753448',
    baseHex: '#9c4e64',
    midLightHex: '#ba687f',
    tipBrightHex: '#cc7c92',
    tipHighHex: '#db93a7',
    emissiveHex: 0x331420,
    emissiveIntensity: 0.36,
    miniEmissiveHex: 0x331420,
  },
  {
    id: 'wine',
    labelPt: 'Vinho',
    labelEn: 'Wine',
    swatchHex: '#6e1e36',
    rimHex: '#300915',
    bandShadowHex: '#470f20',
    darkFoldHex: '#541227',
    baseHex: '#6e1e36',
    midLightHex: '#8f2e4b',
    tipBrightHex: '#a33e5c',
    tipHighHex: '#b5506d',
    emissiveHex: 0x2b0a16,
    emissiveIntensity: 0.36,
    miniEmissiveHex: 0x2b0a16,
  },
  {
    id: 'slate_blue',
    labelPt: 'Cinza-Azulado',
    labelEn: 'Slate Blue',
    swatchHex: '#526278',
    rimHex: '#232b38',
    bandShadowHex: '#333f52',
    darkFoldHex: '#3b495e',
    baseHex: '#526278',
    midLightHex: '#6c7e96',
    tipBrightHex: '#8093ab',
    tipHighHex: '#94a7bd',
    emissiveHex: 0x161f2b,
    emissiveIntensity: 0.38,
    miniEmissiveHex: 0x161f2b,
  },
] as const;

export const BODY_COLOR_PRESETS: readonly BodyColorPreset[] = [
  {
    id: 'plum',
    labelPt: 'Ameixa',
    labelEn: 'Plum',
    swatchHex: '#3f2c47',
    topHex: 0x523b59,
    upperHex: 0x3f2c47,
    midHex: 0x2e1f35,
    lowHex: 0x180f1e,
    ambientRgb: [0.46, 0.40, 0.56],
  },
  {
    id: 'charcoal',
    labelPt: 'Carvão',
    labelEn: 'Charcoal',
    swatchHex: '#3b3c42',
    topHex: 0x52535c,
    upperHex: 0x3d3e45,
    midHex: 0x2a2b30,
    lowHex: 0x151518,
    ambientRgb: [0.48, 0.48, 0.52],
  },
  {
    id: 'midnight',
    labelPt: 'Azul-Noite',
    labelEn: 'Midnight',
    swatchHex: '#2b3954',
    topHex: 0x415478,
    upperHex: 0x2f405e,
    midHex: 0x202c42,
    lowHex: 0x101724,
    ambientRgb: [0.38, 0.44, 0.58],
  },
  {
    id: 'pine',
    labelPt: 'Verde-Pinho',
    labelEn: 'Dark Pine',
    swatchHex: '#2d4537',
    topHex: 0x42614f,
    upperHex: 0x314a3b,
    midHex: 0x213328,
    lowHex: 0x101a14,
    ambientRgb: [0.38, 0.52, 0.43],
  },
  {
    id: 'espresso',
    labelPt: 'Cacau',
    labelEn: 'Espresso',
    swatchHex: '#4a352a',
    topHex: 0x63483b,
    upperHex: 0x4d372c,
    midHex: 0x36261e,
    lowHex: 0x1c130e,
    ambientRgb: [0.54, 0.44, 0.37],
  },
  {
    id: 'burgundy',
    labelPt: 'Bordô',
    labelEn: 'Burgundy',
    swatchHex: '#522936',
    topHex: 0x6e394a,
    upperHex: 0x542b38,
    midHex: 0x3b1d26,
    lowHex: 0x1f0e13,
    ambientRgb: [0.54, 0.38, 0.44],
  },
  {
    id: 'slate',
    labelPt: 'Ardósia',
    labelEn: 'Slate',
    swatchHex: '#444f5c',
    topHex: 0x5d6b7a,
    upperHex: 0x47525e,
    midHex: 0x323b45,
    lowHex: 0x191e24,
    ambientRgb: [0.46, 0.50, 0.56],
  },
  {
    id: 'sage',
    labelPt: 'Sálvia',
    labelEn: 'Muted Sage',
    swatchHex: '#4c5749',
    topHex: 0x667362,
    upperHex: 0x4f594b,
    midHex: 0x384035,
    lowHex: 0x1c211a,
    ambientRgb: [0.48, 0.53, 0.46],
  },
] as const;

const HAT_PRESET_MAP = new Map<HatColorId, HatColorPreset>(
  HAT_COLOR_PRESETS.map((p) => [p.id, p])
);
const BODY_PRESET_MAP = new Map<BodyColorId, BodyColorPreset>(
  BODY_COLOR_PRESETS.map((p) => [p.id, p])
);

export function createDefaultPlayerAppearance(): PlayerAppearance {
  return {
    hatColor: DEFAULT_HAT_COLOR_ID,
    bodyColor: DEFAULT_BODY_COLOR_ID,
  };
}

export function isValidHatColorId(value: unknown): value is HatColorId {
  return typeof value === 'string' && HAT_PRESET_MAP.has(value as HatColorId);
}

export function isValidBodyColorId(value: unknown): value is BodyColorId {
  return typeof value === 'string' && BODY_PRESET_MAP.has(value as BodyColorId);
}

export function getHatColorPreset(id: HatColorId): HatColorPreset {
  return HAT_PRESET_MAP.get(id) ?? HAT_COLOR_PRESETS[0];
}

export function getBodyColorPreset(id: BodyColorId): BodyColorPreset {
  return BODY_PRESET_MAP.get(id) ?? BODY_COLOR_PRESETS[0];
}

export function sanitizePlayerAppearance(raw: unknown): PlayerAppearance | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const hatColor = isValidHatColorId(obj.hatColor) ? obj.hatColor : DEFAULT_HAT_COLOR_ID;
  const bodyColor = isValidBodyColorId(obj.bodyColor) ? obj.bodyColor : DEFAULT_BODY_COLOR_ID;
  if (!isValidHatColorId(obj.hatColor) && !isValidBodyColorId(obj.bodyColor)) {
    return null;
  }
  return { hatColor, bodyColor };
}

export function loadStoredPlayerAppearance(): PlayerAppearance {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultPlayerAppearance();
  }
  try {
    const raw = window.localStorage.getItem(PLAYER_APPEARANCE_STORAGE_KEY);
    if (!raw) return createDefaultPlayerAppearance();
    const parsed = JSON.parse(raw);
    return sanitizePlayerAppearance(parsed) ?? createDefaultPlayerAppearance();
  } catch {
    return createDefaultPlayerAppearance();
  }
}

export function saveStoredPlayerAppearance(appearance: PlayerAppearance): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      PLAYER_APPEARANCE_STORAGE_KEY,
      JSON.stringify({
        hatColor: isValidHatColorId(appearance.hatColor)
          ? appearance.hatColor
          : DEFAULT_HAT_COLOR_ID,
        bodyColor: isValidBodyColorId(appearance.bodyColor)
          ? appearance.bodyColor
          : DEFAULT_BODY_COLOR_ID,
      })
    );
  } catch {
    // Ignore storage quota/privacy errors
  }
}
