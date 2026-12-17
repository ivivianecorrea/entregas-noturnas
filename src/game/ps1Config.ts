import type { GameLanguage } from './i18n';
import type { GraphicsQualityMode } from './types';

export interface Ps1Resolution {
  width: number;
  height: number;
}

export interface GraphicsQualityPreset {
  id: GraphicsQualityMode;
  maxWorldLights: number;
  fogFarScale: number;
  secondaryParticles: boolean;
  labelPt: string;
  labelEn: string;
}

export const GRAPHICS_QUALITY_KEY = 'vespera_graphics_quality_v1';

export const GRAPHICS_QUALITY_ORDER: readonly GraphicsQualityMode[] = ['high', 'medium', 'low'];

export const GRAPHICS_QUALITY_PRESETS: Record<GraphicsQualityMode, GraphicsQualityPreset> = {
  high: {
    id: 'high',
    maxWorldLights: 10,
    fogFarScale: 1.0,
    secondaryParticles: true,
    labelPt: 'Alto',
    labelEn: 'High',
  },
  medium: {
    id: 'medium',
    maxWorldLights: 6,
    fogFarScale: 0.85,
    secondaryParticles: true,
    labelPt: 'Médio',
    labelEn: 'Medium',
  },
  low: {
    id: 'low',
    maxWorldLights: 3,
    fogFarScale: 0.65,
    secondaryParticles: false,
    labelPt: 'Fraco',
    labelEn: 'Low',
  },
};

export function isValidGraphicsQuality(value: unknown): value is GraphicsQualityMode {
  return value === 'high' || value === 'medium' || value === 'low';
}

export function getGraphicsQualityLabel(mode: GraphicsQualityMode, lang: GameLanguage): string {
  const preset = GRAPHICS_QUALITY_PRESETS[mode] ?? GRAPHICS_QUALITY_PRESETS.high;
  return lang === 'en' ? preset.labelEn : preset.labelPt;
}

export function cycleGraphicsQuality(current: GraphicsQualityMode): GraphicsQualityMode {
  const idx = GRAPHICS_QUALITY_ORDER.indexOf(current);
  return GRAPHICS_QUALITY_ORDER[(idx + 1) % GRAPHICS_QUALITY_ORDER.length];
}

export function hasStoredGraphicsQuality(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    return isValidGraphicsQuality(target?.getItem(GRAPHICS_QUALITY_KEY));
  } catch {
    return false;
  }
}

export function loadStoredGraphicsQuality(storage?: Pick<Storage, 'getItem'> | null): GraphicsQualityMode {
  try {
    const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const raw = target?.getItem(GRAPHICS_QUALITY_KEY);
    return isValidGraphicsQuality(raw) ? raw : 'high';
  } catch {
    return 'high';
  }
}

export interface HardwareCapabilityProbe {
  isSoftwareGl?: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  isCoarsePointer?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
}

export function detectRecommendedGraphicsQuality(
  probe?: HardwareCapabilityProbe
): GraphicsQualityMode {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : null;
  const isSoftwareGl = Boolean(probe?.isSoftwareGl);
  if (isSoftwareGl) return 'low';

  const memory = probe?.deviceMemory ?? nav?.deviceMemory;
  const cores = probe?.hardwareConcurrency ?? nav?.hardwareConcurrency;
  const coarse =
    probe?.isCoarsePointer ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false);
  const vw =
    probe?.viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const vh =
    probe?.viewportHeight ?? (typeof window !== 'undefined' ? window.innerHeight : 720);
  const minDim = Math.min(vw, vh);

  if (
    (typeof memory === 'number' && memory > 0 && memory <= 2) ||
    (typeof cores === 'number' && cores > 0 && cores <= 2)
  ) {
    return 'low';
  }

  const constrainedCpuOrRam =
    (typeof memory === 'number' && memory > 0 && memory <= 4) ||
    (typeof cores === 'number' && cores > 0 && cores <= 4);

  if (constrainedCpuOrRam && (coarse || minDim <= 520)) {
    return 'low';
  }

  if (constrainedCpuOrRam || coarse || minDim <= 520) {
    return 'medium';
  }

  return 'high';
}

export function computeMirrorRtSize(
  ps1Width: number,
  ps1Height: number,
  quality: GraphicsQualityMode = 'high'
): Ps1Resolution {
  const scale = quality === 'low' ? 0.44 : quality === 'medium' ? 0.55 : 0.75;
  const minW = quality === 'low' ? 112 : quality === 'medium' ? 136 : 160;
  const minH = quality === 'low' ? 80 : quality === 'medium' ? 96 : 112;
  return {
    width: Math.max(minW, Math.round(ps1Width * scale)),
    height: Math.max(minH, Math.round(ps1Height * scale)),
  };
}

export function saveStoredGraphicsQuality(
  mode: GraphicsQualityMode,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    target?.setItem(GRAPHICS_QUALITY_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

/**
 * Computes native PS1 internal resolution adjusted by graphics quality mode:
 * - High: 426x240 (16:9), 320x240 (4:3), 240xH (portrait)
 * - Medium: 320x180 (16:9), 280x210 (4:3), 200xH (portrait)
 * - Low (PC Fraco): capped at 256x192 (or 192x256 portrait) for minimal GPU fragment load
 */
export function computePs1InternalSize(
  viewportWidth: number,
  viewportHeight: number,
  quality: GraphicsQualityMode = 'high'
): Ps1Resolution {
  const w = Math.max(1, viewportWidth);
  const h = Math.max(1, viewportHeight);
  const aspect = w / h;

  if (quality === 'low') {
    if (aspect < 1.0) {
      return {
        width: 192,
        height: Math.max(220, Math.min(288, Math.round(192 / aspect))),
      };
    }
    return { width: 256, height: 192 };
  }

  if (quality === 'medium') {
    if (aspect < 1.0) {
      return {
        width: 200,
        height: Math.max(240, Math.min(340, Math.round(200 / aspect))),
      };
    }
    if (aspect < 1.5) {
      return { width: 280, height: 210 };
    }
    return { width: 320, height: 180 };
  }

  if (aspect < 1.0) {
    return {
      width: 240,
      height: Math.max(280, Math.min(426, Math.round(240 / aspect))),
    };
  }

  if (aspect < 1.5) {
    return { width: 320, height: 240 };
  }

  return { width: 426, height: 240 };
}
