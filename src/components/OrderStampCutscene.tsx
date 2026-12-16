import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatOrderAcceptedTime,
  formatOrderTagWithDeadline,
  formatOrderUrgentDeadlineClock,
  getOrderHouseShortLabel,
  getOrderRequiredCount,
  getPotionIngredients,
  INGREDIENT_NAMES,
} from '../game/alchemy';
import {
  getIngredientName,
  getPotionName,
  getRecipientName,
  getTownName,
  type GameLanguage,
} from '../game/i18n';
import { computeDeliveryReward } from '../game/townCatalog';
import { computeStampCutsceneTimeline, STAMP_IMPACT_ANIM_MS } from '../game/townReputation';
import type {
  DeliveryOrder,
  OrderStampEvent,
  PlayerUpgrades,
  TownReputationMap,
} from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';
import { UrgentTriangleStamp } from './UrgentTriangleStamp';

interface OrderStampCutsceneProps {
  event: OrderStampEvent | null;
  upgrades: PlayerUpgrades;
  townReputation: TownReputationMap;
  lang: GameLanguage;
  onStampHit?: (success: boolean) => void;
  onComplete: (eventId: number) => void;
}

export const OrderStampCutscene: React.FC<OrderStampCutsceneProps> = ({
  event,
  upgrades,
  townReputation,
  lang,
  onStampHit,
  onComplete,
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const firedStampIndicesRef = useRef<Set<number>>(new Set());
  const processedEventIdsRef = useRef<Set<number>>(new Set());
  const completedRef = useRef(false);
  const eventRef = useRef<OrderStampEvent | null>(event);
  eventRef.current = event;
  const onStampHitRef = useRef(onStampHit);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onStampHitRef.current = onStampHit;
    onCompleteRef.current = onComplete;
  }, [onStampHit, onComplete]);

  const eventId = event?.id ?? null;
  const orderCount = event?.orders.length ?? 0;

  const timeline = useMemo(
    () => (orderCount > 0 ? computeStampCutsceneTimeline(orderCount) : null),
    [orderCount]
  );

  useEffect(() => {
    if (eventId === null || !timeline) {
      setElapsedMs(0);
      return;
    }

    if (processedEventIdsRef.current.has(eventId)) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current(eventId);
      }
      return;
    }

    firedStampIndicesRef.current = new Set();
    completedRef.current = false;
    setElapsedMs(0);

    const startNow = performance.now();
    let rafId: number | null = null;

    const tick = (now: number) => {
      const dtMs = Math.max(0, now - startNow);
      setElapsedMs(dtMs);

      const curEvent = eventRef.current;
      for (let i = 0; i < timeline.stampStartMs.length; i++) {
        // Dispara o impacto sonoro exatamente no pico da batida do carimbo
        const hitAt = timeline.stampStartMs[i] + Math.round(STAMP_IMPACT_ANIM_MS * 0.42);
        if (dtMs >= hitAt && !firedStampIndicesRef.current.has(i)) {
          firedStampIndicesRef.current.add(i);
          onStampHitRef.current?.(curEvent?.outcome === 'completed');
        }
      }

      if (dtMs >= timeline.totalDurationMs) {
        processedEventIdsRef.current.add(eventId);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current(eventId);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [eventId, timeline]);

  if (!event || !timeline || event.orders.length === 0 || processedEventIdsRef.current.has(event.id)) {
    return null;
  }

  const en = lang === 'en';
  const isCompleted = event.outcome === 'completed';
  const fadeAlpha =
    elapsedMs <= timeline.fadeStartMs
      ? 1
      : Math.max(
          0,
          1 -
            (elapsedMs - timeline.fadeStartMs) /
              Math.max(1, timeline.totalDurationMs - timeline.fadeStartMs)
        );
  const multi = event.orders.length > 1;
  const stampLabel = isCompleted
    ? en
      ? 'COMPLETED'
      : 'CONCLUÍDO'
    : event.reason === 'expired'
    ? en
      ? 'EXPIRED'
      : 'EXPIRADO'
    : en
    ? 'FAILED'
    : 'CANCELADO';

  const renderOrderScroll = (ord: DeliveryOrder, idx: number) => {
    const startMs = timeline.stampStartMs[idx] ?? 260;
    const rawP = Math.max(0, Math.min(1, (elapsedMs - startMs) / STAMP_IMPACT_ANIM_MS));
    const stampVisible = elapsedMs >= startMs;

    // Curva física de carimbada: desce grande e rápido, bate com leve rebote elástico
    let stampScale = 2.35;
    let stampOpacity = 0;
    let paperShakeX = 0;
    let paperShakeY = 0;
    if (stampVisible) {
      if (rawP < 0.48) {
        const k = rawP / 0.48;
        const easeIn = k * k;
        stampScale = 2.35 - 1.43 * easeIn;
        stampOpacity = Math.min(1, k * 1.4);
      } else {
        const k = (rawP - 0.48) / 0.52;
        const rebound = Math.sin(k * Math.PI) * 0.08 * (1 - k);
        stampScale = 0.92 + 0.08 * k + rebound;
        stampOpacity = 1;
        const shakeDecay = Math.max(0, 1 - k * 2.2);
        paperShakeX = Math.sin(k * 26) * 4.5 * shakeDecay;
        paperShakeY = Math.cos(k * 22) * 3.5 * shakeDecay;
      }
    }

    const reward = computeDeliveryReward(ord, upgrades, lang, townReputation);
    const reqCount = getOrderRequiredCount(ord);
    const townDisplay = getTownName(ord.townId, lang, ord.townName);
    const houseDisplay = getOrderHouseShortLabel(ord, lang);
    const recipientDisplay = getRecipientName(ord.recipient, lang);
    const potionDisplay = getPotionName(ord.potionId, lang);
    const tagDisplay = formatOrderTagWithDeadline(ord, lang);
    const acceptedTime = formatOrderAcceptedTime(ord);
    const deadlineClock = formatOrderUrgentDeadlineClock(ord);
    const ingredientNames = getPotionIngredients(ord.potionId).map((ingId) =>
      getIngredientName(ingId, lang, INGREDIENT_NAMES[ingId])
    );

    return (
      <div
        key={`${event.id}-${ord.id}-${idx}`}
        className={`relative ${multi ? 'w-[285px] sm:w-[310px]' : 'w-[340px] sm:w-[375px]'}`}
        style={{
          transform: `translate(${paperShakeX.toFixed(1)}px, ${paperShakeY.toFixed(1)}px)`,
        }}
      >
        <ParchmentScrollFrame
          pxWidth={180}
          pinVariant="wax_seal"
          highlight="none"
          openProgress={1}
          contentVisible={true}
          className="w-full"
          contentClassName={`font-pixel relative flex flex-col justify-between px-[14%] ${
            multi ? 'pb-11 pt-12 text-xs' : 'pb-13 pt-14 text-sm'
          } text-center text-[#1f1208] [text-shadow:none]`}
        >
          {/* Carimbo vermelho de Urgente no canto superior direito livre */}
          {ord.tag === 'entrega urgente' && (
            <div className="pointer-events-none absolute right-[9%] top-[9%] z-10">
              <UrgentTriangleStamp lang={lang} size="sm" />
            </div>
          )}

          <div>
            <div className="border-b border-[#4a2b14]/45 pb-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1f1208]">
                {en ? 'Order' : 'Pedido'} #{ord.orderNumber}
              </div>
              {(acceptedTime || deadlineClock) && (
                <div className="mt-0.5 text-[11px] text-[#4a2b14]">
                  {acceptedTime && (en ? `Accepted at ${acceptedTime}` : `Aceito às ${acceptedTime}`)}
                  {acceptedTime && deadlineClock && ' · '}
                  {deadlineClock && (
                    <span className="font-bold text-[#8f1815]">
                      {en ? `Due ${deadlineClock}` : `Limite ${deadlineClock}`}
                    </span>
                  )}
                </div>
              )}
              <h3 className="mt-1 text-lg font-bold leading-snug text-[#1f1208]">
                {townDisplay}
              </h3>
              {houseDisplay && (
                <div className="mt-0.5 text-xs font-bold uppercase text-[#4a2b14]">
                  {houseDisplay}
                </div>
              )}
              <div className="mt-0.5 text-xs text-[#1f1208]">
                {en ? 'Recipient' : 'Cliente'}: {recipientDisplay}
              </div>
            </div>

            <div className="mt-2.5 space-y-2 text-[#1f1208]">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#1f1208]/75">
                  {en ? 'Requested Potion' : 'Poção Solicitada'}
                </div>
                <div className="text-base font-bold">
                  {reqCount >= 2 ? `${reqCount}x ` : ''}
                  {potionDisplay}
                </div>
              </div>

              <div className="text-xs leading-snug text-[#3b2210]">
                {ingredientNames.map((ing, i) => (
                  <React.Fragment key={`${ing}-${i}`}>
                    {i > 0 && ' · '}
                    {reqCount}x {ing}
                  </React.Fragment>
                ))}
              </div>

              <div className="pt-1">
                <div className="text-sm font-bold text-[#1f1208]">
                  {reward.coins} {en ? 'bark coins' : 'moedas de casca'}
                </div>
                {ord.tag === 'entrega urgente' && (
                  <div className="text-[11px] uppercase text-[#4a2b14]">({tagDisplay})</div>
                )}
              </div>
            </div>
          </div>

          {/* Carimbo gigante cobrindo toda a folha do pedido */}
          {stampVisible && (
            <div
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4"
              style={{
                opacity: stampOpacity,
                transform: `scale(${stampScale.toFixed(3)}) rotate(${isCompleted ? -9 : -7}deg)`,
              }}
            >
              {isCompleted ? (
                <svg
                  viewBox="0 0 240 240"
                  className="h-[88%] w-[88%] max-w-[260px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)] mix-blend-multiply"
                  aria-label={en ? 'Completed stamp' : 'Carimbo de concluído'}
                >
                  {/* Moldura quadrada arredondada de carimbo verde (☑️) */}
                  <rect
                    x="18"
                    y="18"
                    width="204"
                    height="204"
                    rx="22"
                    fill="rgba(22, 128, 66, 0.14)"
                    stroke="#146c3a"
                    strokeWidth="12"
                    strokeDasharray="34 3 48 2 38 3"
                  />
                  <rect
                    x="32"
                    y="32"
                    width="176"
                    height="176"
                    rx="14"
                    fill="none"
                    stroke="#1b8247"
                    strokeWidth="4"
                    opacity="0.82"
                  />
                  {/* Grande visto verde de concluído */}
                  <path
                    d="M58 118 L100 162 L184 74"
                    fill="none"
                    stroke="#146c3a"
                    strokeWidth="22"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text
                    x="120"
                    y="196"
                    textAnchor="middle"
                    fill="#10592f"
                    fontSize="21"
                    fontWeight="bold"
                    fontFamily="monospace"
                    letterSpacing="2.2"
                  >
                    {stampLabel}
                  </text>
                </svg>
              ) : (
                <svg
                  viewBox="0 0 240 240"
                  className="h-[88%] w-[88%] max-w-[260px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] mix-blend-multiply"
                  aria-label={en ? 'Failed stamp' : 'Carimbo de falha'}
                >
                  {/* Moldura dupla vermelha de carimbo de falha/cancelado */}
                  <rect
                    x="18"
                    y="18"
                    width="204"
                    height="204"
                    rx="18"
                    fill="rgba(168, 24, 24, 0.14)"
                    stroke="#9e1b18"
                    strokeWidth="12"
                    strokeDasharray="32 3 44 2.5 36 3"
                  />
                  <rect
                    x="32"
                    y="32"
                    width="176"
                    height="176"
                    rx="11"
                    fill="none"
                    stroke="#b52622"
                    strokeWidth="4"
                    opacity="0.82"
                  />
                  {/* Grande X vermelho cobrindo toda a folha */}
                  <path
                    d="M60 58 L180 170 M180 58 L60 170"
                    fill="none"
                    stroke="#9e1b18"
                    strokeWidth="23"
                    strokeLinecap="round"
                  />
                  <text
                    x="120"
                    y="198"
                    textAnchor="middle"
                    fill="#871411"
                    fontSize="21"
                    fontWeight="bold"
                    fontFamily="monospace"
                    letterSpacing="2.2"
                  >
                    {stampLabel}
                  </text>
                </svg>
              )}
            </div>
          )}
        </ParchmentScrollFrame>
      </div>
    );
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-4"
      style={{ opacity: fadeAlpha }}
    >
      <div className="flex max-h-[92vh] max-w-[96vw] flex-wrap items-center justify-center gap-4 overflow-hidden">
        {event.orders.map((ord, idx) => renderOrderScroll(ord, idx))}
      </div>
    </div>
  );
};
