import React, { useEffect, useRef, useState } from 'react';
import {
  formatOrderAcceptedTime,
  formatOrderTagWithDeadline,
  formatOrderUrgentDeadlineClock,
  getOrderHouseShortLabel,
  getOrderRequiredCount,
  getOrderUrgentDeadlineHours,
  getPotionIngredients,
  INGREDIENT_NAMES,
  PLANT_IDS,
} from '../game/alchemy';
import {
  getIngredientName,
  getPotionName,
  getRecipientName,
  getTownName,
} from '../game/i18n';
import {
  computeSingleScrollState,
  LIST_SCROLL_CLOSE_MS,
  LIST_SCROLL_OPEN_MS,
  type ParchmentAnimPhase,
} from '../game/parchmentAnim';
import { formatClock } from '../game/timeCycle';
import { computeDeliveryReward } from '../game/townCatalog';
import {
  computeUrgentRemainingHours,
  formatUrgentRemainingShort,
} from '../game/townReputation';
import type {
  DeliveryOrder,
  HudSnapshot,
  PlantIngredientId,
} from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';
import { UrgentTriangleStamp } from './UrgentTriangleStamp';

interface CabinStationModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectOrder: (orderId: string) => { ok: boolean; message: string } | void;
  onAbandonOrder: (orderId?: string) => void;
  onPlantSeed: (seedId: PlantIngredientId) => void;
}

interface SingleScrollAnimState {
  phase: ParchmentAnimPhase;
  progress: number;
  contentVisible: boolean;
}

export const CabinStationModal: React.FC<CabinStationModalProps> = ({
  hud,
  onClose,
  onSelectOrder,
  onAbandonOrder,
  onPlantSeed,
}) => {
  const [boardWarning, setBoardWarning] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const backdropPointerDownRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastViewedOrderRef = useRef<DeliveryOrder | null>(null);

  const lang = hud.settings.language;
  const en = lang === 'en';

  const isPlaying = hud.mode === 'playing';
  const isOrderBoardOpen =
    isPlaying && hud.activeStation === 'order_board' && hud.activeOrderBoardOrderId !== null;
  const isPlantBedOpen = isPlaying && hud.activeStation === 'plant_bed';

  const currentInspectedOrder = hud.activeOrderBoardOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeOrderBoardOrderId) ?? null
    : null;
  const activeContractsKey = (hud.activeContractOrderIds ?? []).join(',');

  const scrollAnimRef = useRef<SingleScrollAnimState>({
    phase: 'closed',
    progress: 0,
    contentVisible: false,
  });
  const [scrollAnim, setScrollAnim] = useState<SingleScrollAnimState>(() => scrollAnimRef.current);

  const commitScrollAnim = (next: SingleScrollAnimState) => {
    const cur = scrollAnimRef.current;
    if (
      cur.phase === next.phase &&
      cur.progress === next.progress &&
      cur.contentVisible === next.contentVisible
    ) {
      return;
    }
    scrollAnimRef.current = next;
    setScrollAnim(next);
  };

  useEffect(() => {
    if (isOrderBoardOpen && currentInspectedOrder) {
      lastViewedOrderRef.current = currentInspectedOrder;
    }
  }, [isOrderBoardOpen, currentInspectedOrder]);

  useEffect(() => {
    if (hud.activeStation !== 'order_board') {
      setConfirmAbandon((prev) => (prev ? false : prev));
      setBoardWarning((prev) => (prev !== null ? null : prev));
    }
  }, [hud.activeStation]);

  useEffect(() => {
    setConfirmAbandon((prev) => (prev ? false : prev));
  }, [activeContractsKey, hud.activeOrderBoardOrderId]);

  useEffect(() => {
    const stopRaf = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    if (!isPlaying || isPlantBedOpen) {
      stopRaf();
      if (scrollAnimRef.current.phase !== 'closed') {
        commitScrollAnim({ phase: 'closed', progress: 0, contentVisible: false });
      }
      lastViewedOrderRef.current = null;
      return stopRaf;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isOrderBoardOpen) {
      const cur = scrollAnimRef.current;
      if ((cur.phase === 'opening' && rafRef.current !== null) || cur.phase === 'open') {
        return stopRaf;
      }
      if (reducedMotion) {
        stopRaf();
        commitScrollAnim({ phase: 'open', progress: 1, contentVisible: true });
        return stopRaf;
      }

      stopRaf();
      const startProgress = cur.phase === 'closing' ? cur.progress : 0;
      const startTime = performance.now();
      const initial = computeSingleScrollState(
        'opening',
        0,
        LIST_SCROLL_OPEN_MS,
        LIST_SCROLL_CLOSE_MS,
        startProgress
      );
      commitScrollAnim(initial);

      const tick = (now: number) => {
        const next = computeSingleScrollState(
          'opening',
          now - startTime,
          LIST_SCROLL_OPEN_MS,
          LIST_SCROLL_CLOSE_MS,
          startProgress
        );
        commitScrollAnim(next);
        if (next.phase === 'opening') {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      return stopRaf;
    }

    // Closing single parchment scroll: hide text immediately and roll shut cleanly
    const cur = scrollAnimRef.current;
    if (cur.phase === 'closed' || (cur.phase === 'closing' && rafRef.current !== null)) {
      return stopRaf;
    }
    if (reducedMotion) {
      stopRaf();
      commitScrollAnim({ phase: 'closed', progress: 0, contentVisible: false });
      lastViewedOrderRef.current = null;
      return stopRaf;
    }

    stopRaf();
    const startProgress = cur.progress;
    const startTime = performance.now();
    commitScrollAnim({
      phase: 'closing',
      progress: startProgress,
      contentVisible: false,
    });

    const tick = (now: number) => {
      const next = computeSingleScrollState(
        'closing',
        now - startTime,
        LIST_SCROLL_OPEN_MS,
        LIST_SCROLL_CLOSE_MS,
        startProgress
      );
      commitScrollAnim(next);
      if (next.phase === 'closing') {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        lastViewedOrderRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return stopRaf;
  }, [isOrderBoardOpen, isPlantBedOpen, isPlaying]);

  if (!isPlaying) return null;

  const isTouch = hud.activeControlMode === 'touch';

  // 1. LEITURA INDIVIDUAL DE PERGAMINHO DO MURAL 3D (sem menu intermediário)
  const displayOrder = currentInspectedOrder ?? lastViewedOrderRef.current;
  if ((isOrderBoardOpen || scrollAnim.phase !== 'closed') && displayOrder) {
    const isClosing = scrollAnim.phase === 'closing';
    const activeIds =
      hud.activeContractOrderIds && hud.activeContractOrderIds.length > 0
        ? hud.activeContractOrderIds
        : hud.activeContractOrderId
        ? [hud.activeContractOrderId]
        : [];
    const isSelected = activeIds.includes(displayOrder.id) && !displayOrder.delivered;
    const reward = computeDeliveryReward(displayOrder, hud.upgrades, lang, hud.townReputation);
    const reqCount = getOrderRequiredCount(displayOrder);
    const townDisplay = getTownName(displayOrder.townId, lang, displayOrder.townName);
    const houseDisplay = getOrderHouseShortLabel(displayOrder, lang);
    const recipientDisplay = getRecipientName(displayOrder.recipient, lang);
    const potionDisplay = getPotionName(displayOrder.potionId, lang);
    const tagDisplay = formatOrderTagWithDeadline(displayOrder, lang);
    const urgentHours = getOrderUrgentDeadlineHours(displayOrder);
    const acceptedTime = formatOrderAcceptedTime(displayOrder);
    const deadlineClock = formatOrderUrgentDeadlineClock(displayOrder);
    const remainingHours = computeUrgentRemainingHours(displayOrder, hud.hourFloat);
    const projectedDeadlineClock =
      urgentHours !== null ? formatClock(hud.hourFloat + urgentHours) : null;
    const orderIngredientNames = getPotionIngredients(displayOrder.potionId).map((ingId) =>
      getIngredientName(ingId, lang, INGREDIENT_NAMES[ingId])
    );
    const tutorialTargetOrderId = hud.tutorialDayView?.targetOrderId;
    const isBlockedByTutorial =
      Boolean(hud.tutorialDayView) &&
      !isSelected &&
      !displayOrder.delivered &&
      displayOrder.id !== tutorialTargetOrderId;
    const tutorialBlockMsg =
      hud.tutorialDayView?.orderRestrictionReason ??
      (en
        ? 'Complete the current tutorial order first.'
        : 'Conclua primeiro o pedido atual do tutorial.');

    const handlePickOrder = () => {
      if (isClosing) return;
      if (isBlockedByTutorial) {
        setBoardWarning(tutorialBlockMsg);
        return;
      }
      const res = onSelectOrder(displayOrder.id);
      if (res && !res.ok) {
        setBoardWarning(res.message);
      } else {
        setBoardWarning(null);
      }
    };

    return (
      <div
        className={`fixed inset-0 z-30 flex items-center justify-center p-4 transition-colors duration-250 ${
          isClosing ? 'pointer-events-none bg-transparent' : 'bg-black/45'
        }`}
        onPointerDown={(e) => {
          if (isClosing) return;
          backdropPointerDownRef.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (isClosing) return;
          if (e.target === e.currentTarget && backdropPointerDownRef.current) {
            onClose();
          }
          backdropPointerDownRef.current = false;
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-scroll-title"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[400px]"
        >
          <ParchmentScrollFrame
            pxWidth={180}
            pinVariant="wax_seal"
            highlight={isSelected ? 'selected' : 'none'}
            openProgress={scrollAnim.progress}
            contentVisible={scrollAnim.contentVisible}
            className="flex w-full flex-col"
            contentClassName="font-pixel relative flex flex-col justify-between px-[14%] pb-14 pt-16 text-center text-[#1f1208] [text-shadow:none]"
          >
            {displayOrder.tag === 'entrega urgente' && (
              <div className="pointer-events-none absolute right-[10%] top-[8.5%] z-10">
                <UrgentTriangleStamp lang={lang} size="sm" />
              </div>
            )}
            <div>
              <div
                className={`border-b border-[#4a2b14]/45 pb-2.5 ${
                  displayOrder.tag === 'entrega urgente' ? 'pt-3' : ''
                }`}
              >
                <div className="px-6 text-xs font-bold uppercase tracking-wider text-[#1f1208]">
                  {en ? 'Order' : 'Pedido'} #{displayOrder.orderNumber}
                </div>
                {urgentHours !== null && !displayOrder.delivered && (
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[11px] font-bold text-[#8f1815]">
                    {acceptedTime ? (
                      <>
                        <span className="text-[#4a2b14]">
                          {en ? `Accepted at ${acceptedTime}` : `Aceito às ${acceptedTime}`}
                        </span>
                        {deadlineClock && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{en ? `Due ${deadlineClock}` : `Limite ${deadlineClock}`}</span>
                          </>
                        )}
                        {remainingHours !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatUrgentRemainingShort(remainingHours, lang)}</span>
                          </>
                        )}
                      </>
                    ) : (
                      projectedDeadlineClock && (
                        <span>
                          {en
                            ? `3h limit (until ${projectedDeadlineClock})`
                            : `Prazo 3h (até ${projectedDeadlineClock})`}
                        </span>
                      )
                    )}
                  </div>
                )}
                <h2
                  id="order-scroll-title"
                  className={`mt-1 text-xl font-bold leading-snug text-[#1f1208] ${
                    displayOrder.delivered ? 'line-through' : ''
                  }`}
                >
                  {townDisplay}
                </h2>
                {houseDisplay && (
                  <div className="mt-0.5 text-xs font-bold uppercase text-[#4a2b14]">
                    {houseDisplay}
                  </div>
                )}
                <div className="mt-0.5 text-sm text-[#1f1208]">
                  {en ? 'Recipient' : 'Cliente'}: {recipientDisplay}
                </div>
              </div>

              <div className="mt-3.5 space-y-2.5 text-[#1f1208]">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-[#1f1208]/80">
                    {en ? 'Requested Potion' : 'Poção Solicitada'}
                  </div>
                  <div
                    className={`text-lg font-bold ${
                      displayOrder.delivered ? 'line-through' : ''
                    }`}
                  >
                    {reqCount >= 2 ? `${reqCount}x ` : ''}
                    {potionDisplay}
                  </div>
                  {reqCount >= 2 && (
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#4a2b14]">
                      {en ? 'Double Order · Large Parcel' : 'Encomenda Dupla · Caixa Maior'}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-[#1f1208]/80">
                    {en ? 'Ingredients' : 'Ingredientes'}
                  </div>
                  <div className="mt-0.5 text-sm leading-snug text-[#1f1208]">
                    {orderIngredientNames.map((ingDisp, ingIdx) => (
                      <React.Fragment key={`${ingDisp}-${ingIdx}`}>
                        {ingIdx > 0 && <br />}
                        {reqCount}x {ingDisp}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-[#1f1208]/80">
                    {en ? 'Reward' : 'Recompensa'}
                  </div>
                  <div className="text-base font-bold text-[#1f1208]">
                    {reward.coins} {en ? 'bark coins' : 'moedas de casca'}
                  </div>
                  {displayOrder.tag === 'entrega urgente' && (
                    <div className="text-xs uppercase text-[#1f1208]">({tagDisplay})</div>
                  )}
                </div>
              </div>

              {(boardWarning || isBlockedByTutorial) && (
                <div
                  role="alert"
                  className="mt-3 border border-[#5e1c14] bg-[#d68c74]/55 px-2.5 py-1.5 text-xs font-bold text-[#1f1208]"
                >
                  {boardWarning || tutorialBlockMsg}
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-[#4a2b14]/45 pt-3 text-sm font-bold text-[#1f1208]">
              <div className="flex flex-wrap items-center justify-center gap-2">
                {displayOrder.delivered ? (
                  <span className="inline-block border border-[#1f1208]/50 bg-[#1f1208]/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208]">
                    {en ? '[Delivered]' : '[Entregue]'}
                  </span>
                ) : isSelected ? (
                  !confirmAbandon ? (
                    <button
                      type="button"
                      onClick={() => setConfirmAbandon(true)}
                      className="cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:border-[#3b0f0a] hover:bg-[#e09d87]"
                    >
                      {en ? 'Drop Contract' : 'Desistir do Pedido'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onAbandonOrder(displayOrder.id);
                          setConfirmAbandon(false);
                          setBoardWarning(null);
                        }}
                        className="cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e09d87]"
                      >
                        {en ? 'Confirm Drop' : 'Confirmar Desistência'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAbandon(false)}
                        className="cursor-pointer border border-[#1f1208]/70 bg-[#d8b878]/85 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e3b95c]"
                      >
                        {en ? 'Keep' : 'Manter'}
                      </button>
                    </>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={handlePickOrder}
                    disabled={isBlockedByTutorial}
                    className={`border px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] ${
                      isBlockedByTutorial
                        ? 'cursor-not-allowed border-[#1f1208]/35 bg-[#c9b48a]/65 opacity-60'
                        : 'cursor-pointer border-[#1f1208]/80 bg-[#d8b878]/85 hover:border-[#1f1208] hover:bg-[#e3b95c]'
                    }`}
                  >
                    {en ? 'Accept Order' : 'Aceitar Pedido'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isClosing}
                  className="cursor-pointer border border-[#1f1208]/60 bg-[#e6d1a4]/85 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#f0dfb9]"
                >
                  {isTouch ? (en ? 'Close' : 'Fechar') : en ? 'Close [ESC]' : 'Fechar [ESC]'}
                </button>
              </div>
            </div>
          </ParchmentScrollFrame>
        </div>
      </div>
    );
  }

  // 2. PLANTIO NO CANTEIRO
  if (isPlantBedOpen) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/52 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plant-bed-title"
          className="ps1-title-panel font-pixel w-full max-w-md p-6 sm:p-7"
        >
          <div className="ps1-title-divider flex items-start justify-between gap-4 border-b-2 pb-3">
            <div>
              <h2 id="plant-bed-title" className="text-2xl font-bold text-white">
                {en ? 'Plant in Garden Bed' : 'Plantar no Canteiro'}
              </h2>
              <p className="mt-1 text-sm leading-snug text-white/90 sm:text-base">
                {en
                  ? 'Pick a sprout and then water it using the Watering Can by the door.'
                  : 'Escolha uma muda e depois regue com o Regador da porta.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ps1-title-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold text-white"
            >
              {en ? 'Close' : 'Fechar'}
            </button>
          </div>

          <div className="mt-4 flex max-h-[55vh] flex-col gap-3 overflow-y-auto pr-1">
            {PLANT_IDS.map((pid) => {
              const seedCount = hud.seeds[pid] ?? 0;
              const ingFallback = seedCount > 0 ? 0 : hud.ingredients[pid] ?? 0;
              const count = seedCount > 0 ? seedCount : ingFallback;
              const ingName = getIngredientName(pid, lang, INGREDIENT_NAMES[pid]);
              const available = count > 0;
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={!available}
                  onClick={() => onPlantSeed(pid)}
                  className={`ps1-title-btn flex items-center justify-between gap-3 p-4 text-left ${
                    available ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-lg font-bold ${
                        available ? 'text-white' : 'text-white/75'
                      }`}
                    >
                      {available ? '> ' : ''}
                      {en ? `${ingName} Seed` : `Muda de ${ingName}`}
                    </div>
                    <div className="mt-0.5 text-xs leading-snug text-white/85 sm:text-sm">
                      {en
                        ? '2 days if watered (3 days without water)'
                        : '2 dias se regar (3 dias sem regar)'}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-lg font-bold tabular-nums ${
                      available ? 'text-[#a7f3d0]' : 'text-white/60'
                    }`}
                  >
                    x{count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
