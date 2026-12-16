import { DEFAULT_URGENT_DEADLINE_HOURS, getOrderUrgentDeadlineHours } from './alchemy';
import type { GameLanguage } from './i18n';
import type {
  DeliveryOrder,
  OrderHistoryEntry,
  OrderTag,
  TownId,
  TownReputationMap,
} from './types';

export const TOWN_REPUTATION_MIN = 0;
export const TOWN_REPUTATION_MAX = 100;
export const TOWN_REPUTATION_INITIAL = 100;

export const REP_DELIVERY_SUCCESS = 12;
export const REP_SHOP_PURCHASE = 4; // Menor que concluir uma entrega
export const REP_WRONG_DELIVERY = -10;
export const REP_FAILED_ORDER = -15;

export const ORDER_HISTORY_MAX_ENTRIES = 24;

export const STAMP_IMPACT_ANIM_MS = 460;
export const STAMP_STAGGER_MS = 720;
export const STAMP_HOLD_AFTER_LAST_MS = 950;
export const STAMP_FADE_OUT_MS = 260;

export const ALL_REPUTATION_TOWN_IDS: readonly TownId[] = [
  'mushroom_skylight',
  'mirror_bridge',
  'willow_root',
];

export function clampTownReputation(value: number): number {
  if (!Number.isFinite(value)) return TOWN_REPUTATION_INITIAL;
  return Math.max(TOWN_REPUTATION_MIN, Math.min(TOWN_REPUTATION_MAX, Math.round(value)));
}

export function createInitialTownReputation(): TownReputationMap {
  return {
    mushroom_skylight: TOWN_REPUTATION_INITIAL,
    mirror_bridge: TOWN_REPUTATION_INITIAL,
    willow_root: TOWN_REPUTATION_INITIAL,
  };
}

export function sanitizeTownReputation(raw: unknown): TownReputationMap {
  const base = createInitialTownReputation();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const townId of ALL_REPUTATION_TOWN_IDS) {
    if (typeof obj[townId] === 'number' && Number.isFinite(obj[townId])) {
      base[townId] = clampTownReputation(obj[townId] as number);
    }
  }
  return base;
}

export function adjustTownReputation(
  current: TownReputationMap,
  townId: TownId,
  delta: number
): { next: TownReputationMap; previousPoints: number; newPoints: number; appliedDelta: number } {
  const previousPoints = clampTownReputation(current[townId] ?? TOWN_REPUTATION_INITIAL);
  const newPoints = clampTownReputation(previousPoints + delta);
  return {
    next: {
      ...current,
      [townId]: newPoints,
    },
    previousPoints,
    newPoints,
    appliedDelta: newPoints - previousPoints,
  };
}

/**
 * Converte a pontuação da cidade (0..100) em multiplicador de pagamento dos pedidos.
 * - 100 pts = 1.00x (pagamento integral padrão)
 * - 50 pts  = 0.78x
 * - 0 pts   = 0.55x (pedidos bem mais baratos quando a cidade desconfia do entregador)
 */
export function getTownReputationPayoutMultiplier(points: number): number {
  const clamped = clampTownReputation(points);
  const t = clamped / TOWN_REPUTATION_MAX;
  return Number((0.55 + t * 0.45).toFixed(4));
}

export interface TownReputationStatusInfo {
  tier: 'high' | 'good' | 'strained' | 'low';
  label: string;
  colorHex: string;
  accentHex: number;
}

export function getTownReputationStatus(
  points: number,
  lang: GameLanguage = 'pt-BR'
): TownReputationStatusInfo {
  const pts = clampTownReputation(points);
  const en = lang === 'en';
  if (pts >= 80) {
    return {
      tier: 'high',
      label: en ? 'Trusted' : 'Confiável',
      colorHex: '#8ef0b2',
      accentHex: 0x76e8a8,
    };
  }
  if (pts >= 55) {
    return {
      tier: 'good',
      label: en ? 'Steady' : 'Estável',
      colorHex: '#e8d77a',
      accentHex: 0xe6cf6e,
    };
  }
  if (pts >= 30) {
    return {
      tier: 'strained',
      label: en ? 'Strained' : 'Abalada',
      colorHex: '#f2a463',
      accentHex: 0xf09b52,
    };
  }
  return {
    tier: 'low',
    label: en ? 'Distrust' : 'Baixa',
    colorHex: '#f07167',
    accentHex: 0xe85a50,
  };
}

/**
 * Calcula horas decorridas desde o horário de aceitação do pedido, lidando
 * corretamente com a virada da meia-noite (ex.: aceito 23:00 -> atual 01:00 = 2h).
 */
export function computeUrgentElapsedHours(
  acceptedAtHour: number,
  currentHourFloat: number
): number {
  const start = ((acceptedAtHour % 24) + 24) % 24;
  const now = ((currentHourFloat % 24) + 24) % 24;
  let diff = now - start;
  if (diff < -0.02) {
    diff += 24;
  }
  // Pequeno jitter negativo ou recém-aceito (< 1 min) vira 0
  if (diff < 0 || diff > 23.5) return 0;
  return diff;
}

export function computeUrgentRemainingHours(
  order: Pick<DeliveryOrder, 'tag' | 'acceptedAtHour' | 'urgentDeadlineHours'> &
    Partial<Pick<DeliveryOrder, 'potionId' | 'requiredCount'>>,
  currentHourFloat: number
): number | null {
  if (order.tag !== 'entrega urgente') return null;
  const deadline =
    typeof order.urgentDeadlineHours === 'number' &&
    Number.isFinite(order.urgentDeadlineHours) &&
    order.urgentDeadlineHours > 0
      ? Math.round(order.urgentDeadlineHours)
      : order.potionId
      ? getOrderUrgentDeadlineHours({
          tag: order.tag,
          potionId: order.potionId,
          requiredCount: order.requiredCount,
          urgentDeadlineHours: order.urgentDeadlineHours,
        })
      : DEFAULT_URGENT_DEADLINE_HOURS;
  if (deadline === null) return null;
  if (typeof order.acceptedAtHour !== 'number' || !Number.isFinite(order.acceptedAtHour)) {
    return deadline;
  }
  const elapsed = computeUrgentElapsedHours(order.acceptedAtHour, currentHourFloat);
  return Math.max(0, deadline - elapsed);
}

export function isUrgentOrderExpired(
  order: Pick<DeliveryOrder, 'tag' | 'delivered' | 'acceptedAtHour' | 'urgentDeadlineHours'> &
    Partial<Pick<DeliveryOrder, 'potionId' | 'requiredCount'>>,
  currentHourFloat: number
): boolean {
  if (order.delivered) return false;
  if (typeof order.acceptedAtHour !== 'number' || !Number.isFinite(order.acceptedAtHour)) {
    return false;
  }
  const remaining = computeUrgentRemainingHours(order, currentHourFloat);
  return remaining !== null && remaining <= 0.0005;
}

export function formatUrgentRemainingShort(
  remainingHours: number,
  lang: GameLanguage = 'pt-BR'
): string {
  const clamped = Math.max(0, remainingHours);
  const totalMinutes = Math.max(0, Math.ceil(clamped * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (totalMinutes <= 0) {
    return lang === 'en' ? 'Expired' : 'Expirado';
  }
  const timePart = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
  return lang === 'en' ? `${timePart} left` : `restam ${timePart}`;
}

export function formatUrgentCountdownClock(
  remainingHours: number,
  lang: GameLanguage = 'pt-BR'
): string {
  const clamped = Math.max(0, remainingHours);
  const totalMinutes = Math.max(0, Math.ceil(clamped * 60));
  if (totalMinutes <= 0) {
    return lang === 'en' ? 'Expired' : 'Expirado';
  }
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface StampCutsceneTimeline {
  orderCount: number;
  stampStartMs: number[];
  stampFinishMs: number[];
  lastStampFinishMs: number;
  fadeStartMs: number;
  totalDurationMs: number;
}

export function computeStampCutsceneTimeline(orderCount: number): StampCutsceneTimeline {
  const count = Math.max(1, Math.floor(orderCount));
  const initialLeadMs = 260;
  const stampStartMs: number[] = [];
  const stampFinishMs: number[] = [];
  for (let i = 0; i < count; i++) {
    const start = initialLeadMs + i * STAMP_STAGGER_MS;
    stampStartMs.push(start);
    stampFinishMs.push(start + STAMP_IMPACT_ANIM_MS);
  }
  const lastStampFinishMs = stampFinishMs[stampFinishMs.length - 1];
  const fadeStartMs = lastStampFinishMs + STAMP_HOLD_AFTER_LAST_MS;
  const totalDurationMs = fadeStartMs + STAMP_FADE_OUT_MS;
  return {
    orderCount: count,
    stampStartMs,
    stampFinishMs,
    lastStampFinishMs,
    fadeStartMs,
    totalDurationMs,
  };
}

export function createOrderHistoryEntry(
  order: DeliveryOrder,
  coinsEarned: number,
  completedDay: number,
  completedAtText: string
): OrderHistoryEntry {
  return {
    id: `${order.id}_done_${completedDay}_${completedAtText}`,
    orderNumber: order.orderNumber,
    townId: order.townId,
    townName: order.townName,
    houseNumber: order.houseNumber,
    recipient: order.recipient,
    potionId: order.potionId,
    requiredCount: order.requiredCount ?? 1,
    tag: order.tag,
    urgentDeadlineHours: order.urgentDeadlineHours,
    acceptedAtText: order.acceptedAtText,
    completedAtText,
    completedDay,
    coinsEarned,
  };
}

export function sanitizeOrderHistory(raw: unknown): OrderHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const validTowns = new Set<string>(ALL_REPUTATION_TOWN_IDS);
  const out: OrderHistoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.id !== 'string' ||
      typeof obj.orderNumber !== 'number' ||
      typeof obj.townId !== 'string' ||
      !validTowns.has(obj.townId) ||
      typeof obj.townName !== 'string' ||
      typeof obj.recipient !== 'string' ||
      typeof obj.potionId !== 'string'
    ) {
      continue;
    }
    out.push({
      id: obj.id,
      orderNumber: Math.max(1, Math.floor(obj.orderNumber)),
      townId: obj.townId as TownId,
      townName: obj.townName,
      houseNumber: typeof obj.houseNumber === 'number' ? Math.max(1, Math.floor(obj.houseNumber)) : undefined,
      recipient: obj.recipient,
      potionId: obj.potionId as OrderHistoryEntry['potionId'],
      requiredCount: typeof obj.requiredCount === 'number' ? Math.max(1, Math.floor(obj.requiredCount)) : 1,
      tag:
        obj.tag === 'entrega urgente' ||
        obj.tag === 'receita pura' ||
        obj.tag === 'selo noturno'
          ? (obj.tag as OrderTag)
          : 'receita pura',
      urgentDeadlineHours:
        typeof obj.urgentDeadlineHours === 'number' && obj.urgentDeadlineHours > 0
          ? Math.floor(obj.urgentDeadlineHours)
          : undefined,
      acceptedAtText: typeof obj.acceptedAtText === 'string' ? obj.acceptedAtText : undefined,
      completedAtText: typeof obj.completedAtText === 'string' ? obj.completedAtText : '00:00',
      completedDay: typeof obj.completedDay === 'number' ? Math.max(1, Math.floor(obj.completedDay)) : 1,
      coinsEarned: typeof obj.coinsEarned === 'number' ? Math.max(0, Math.round(obj.coinsEarned)) : 0,
    });
    if (out.length >= ORDER_HISTORY_MAX_ENTRIES) break;
  }
  return out;
}
