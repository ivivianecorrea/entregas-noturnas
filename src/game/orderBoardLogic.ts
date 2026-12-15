import { getTownName, type GameLanguage } from './i18n';
import type { DeliveryOrder, TownId } from './types';

export const MAX_ORDER_BOARD_SLIPS = 3;
export const ORDER_BOARD_ZOOM_IN_SEC = 0.28;
export const ORDER_BOARD_ZOOM_OUT_SEC = 0.34;
export const ORDER_BOARD_CAMERA_STANDOFF = 0.62;

export type OrderBoardPhase = 'closed' | 'zooming_in' | 'open' | 'zooming_out';

export interface OrderBoardSlipDescriptor {
  slotIndex: number;
  order: DeliveryOrder;
  accepted: boolean;
  hovered: boolean;
  inspected: boolean;
  localX: number;
  localY: number;
  tiltZ: number;
}

export interface OrderBoardZoomPose {
  x: number;
  y: number;
  z: number;
  pitch: number;
  yaw: number;
}

const SLIP_TILTS = [-0.036, 0.018, -0.024] as const;

export function getOrderBoardSlipLocalX(slotIndex: number, totalSlips: number): number {
  if (totalSlips <= 1) return 0;
  if (totalSlips === 2) {
    return slotIndex === 0 ? -0.31 : 0.31;
  }
  return (slotIndex - 1) * 0.55;
}

export function getOrderBoardSlipLocalY(slotIndex: number, totalSlips: number): number {
  if (totalSlips <= 1) return 0.02;
  return slotIndex % 2 === 1 ? 0.04 : 0;
}

export function resolveOrderBoardSlips(
  deliveries: ReadonlyArray<DeliveryOrder>,
  activeContractOrderIds: ReadonlyArray<string>,
  isNight: boolean,
  hoveredSlotIndex: number | null = null,
  inspectedOrderId: string | null = null
): OrderBoardSlipDescriptor[] {
  if (!isNight) return [];
  const openOrders = deliveries.filter((d) => !d.delivered).slice(0, MAX_ORDER_BOARD_SLIPS);
  const total = openOrders.length;
  return openOrders.map((order, idx) => ({
    slotIndex: idx,
    order,
    accepted: activeContractOrderIds.includes(order.id),
    hovered: hoveredSlotIndex === idx,
    inspected: inspectedOrderId === order.id,
    localX: getOrderBoardSlipLocalX(idx, total),
    localY: getOrderBoardSlipLocalY(idx, total),
    tiltZ: SLIP_TILTS[idx % SLIP_TILTS.length],
  }));
}

export function getOrderBoardSlipPrompt(
  order: DeliveryOrder,
  accepted: boolean,
  lang: GameLanguage = 'pt-BR'
): { label: string; hint: string; available: boolean } {
  const townDisp = getTownName(order.townId, lang, order.townName);
  if (lang === 'en') {
    return {
      label: `Order #${order.orderNumber} · ${townDisp}${accepted ? ' (Accepted)' : ''}`,
      hint: `[E] Read Order #${order.orderNumber} · ${townDisp}${accepted ? ' (Accepted)' : ''}`,
      available: true,
    };
  }
  return {
    label: `Pedido #${order.orderNumber} · ${townDisp}${accepted ? ' (Aceito)' : ''}`,
    hint: `[E] Ler Pedido #${order.orderNumber} · ${townDisp}${accepted ? ' (Aceito)' : ''}`,
    available: true,
  };
}

export function getOrderBoardEmptyPrompt(
  isNight: boolean,
  hasActiveContract: boolean,
  lang: GameLanguage = 'pt-BR'
): { label: string; hint: string; available: boolean } {
  if (lang === 'en') {
    if (!isNight) {
      return {
        label: 'Order Board',
        hint: hasActiveContract
          ? 'Order Board · No new orders by day (contract awaits dusk)'
          : 'Order Board · No orders by day (return at dusk)',
        available: false,
      };
    }
    return {
      label: 'Order Board',
      hint: 'Order Board · All orders done (rest in bed until tomorrow)',
      available: false,
    };
  }
  if (!isNight) {
    return {
      label: 'Mural de Pedidos',
      hint: hasActiveContract
        ? 'Mural de Pedidos · Sem novos pedidos de dia (aguarde o anoitecer)'
        : 'Mural de Pedidos · Sem pedidos de dia (volte ao anoitecer)',
      available: false,
    };
  }
  return {
    label: 'Mural de Pedidos',
    hint: 'Mural de Pedidos · Pedidos concluídos (descanse na cama até amanhã)',
    available: false,
  };
}

export function getTownBoardAccentColors(
  townId: TownId,
  lang: GameLanguage = 'pt-BR'
): {
  crestHex: string;
  labelShort: string;
} {
  switch (townId) {
    case 'mushroom_skylight':
      return { crestHex: '#7c3aed', labelShort: lang === 'en' ? 'SKYLIGHT' : 'CLARABOIA' };
    case 'mirror_bridge':
      return { crestHex: '#0284c7', labelShort: lang === 'en' ? 'MIRROR BR.' : 'PONTE ESP.' };
    case 'willow_root':
      return { crestHex: '#15803d', labelShort: lang === 'en' ? 'HOLLOW ROOT' : 'RAIZ OCA' };
  }
}

export function wrapShortestAngleDelta(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function smoothstep01(t: number): number {
  const u = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return u * u * (3 - 2 * u);
}

export function interpolateOrderBoardCameraPose(
  base: OrderBoardZoomPose,
  target: OrderBoardZoomPose,
  rawT: number
): OrderBoardZoomPose {
  const s = smoothstep01(rawT);
  const yawDelta = wrapShortestAngleDelta(base.yaw, target.yaw);
  return {
    x: base.x + (target.x - base.x) * s,
    y: base.y + (target.y - base.y) * s,
    z: base.z + (target.z - base.z) * s,
    pitch: base.pitch + (target.pitch - base.pitch) * s,
    yaw: base.yaw + yawDelta * s,
  };
}
