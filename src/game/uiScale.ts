export const UI_SCALE_STORAGE_KEY = 'lumen_grove_ui_scale_v1';
export const UI_SCALE_DEFAULT = 1.0;
export const UI_SCALE_MIN = 0.75;
export const UI_SCALE_MAX = 1.3;
export const UI_SCALE_STEP = 0.05;

export const UI_SCALE_PRESETS: readonly number[] = [0.75, 0.9, 1.0, 1.15, 1.3];

export function clampUiScale(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return UI_SCALE_DEFAULT;
  }
  const rounded = Math.round(value / UI_SCALE_STEP) * UI_SCALE_STEP;
  return Number(Math.max(UI_SCALE_MIN, Math.min(UI_SCALE_MAX, rounded)).toFixed(2));
}

export function loadUiScale(): number {
  try {
    const raw = localStorage.getItem(UI_SCALE_STORAGE_KEY);
    if (!raw) return UI_SCALE_DEFAULT;
    return clampUiScale(Number(raw));
  } catch {
    return UI_SCALE_DEFAULT;
  }
}

export function saveUiScale(scale: number): number {
  const clamped = clampUiScale(scale);
  try {
    localStorage.setItem(UI_SCALE_STORAGE_KEY, String(clamped));
  } catch {
    // ignore storage errors
  }
  return clamped;
}

export function resetUiScale(): number {
  return saveUiScale(UI_SCALE_DEFAULT);
}

export function formatUiScalePercent(scale: number): string {
  return `${Math.round(clampUiScale(scale) * 100)}%`;
}
