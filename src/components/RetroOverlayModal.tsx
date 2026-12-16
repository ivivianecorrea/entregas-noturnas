import React, { useEffect, useRef, useState } from 'react';
import {
  formatOrderAcceptedTime,
  formatOrderTagWithDeadline,
  formatOrderUrgentDeadlineText,
  getOrderHouseShortLabel,
  getOrderRequiredCount,
  getOrderUrgentDeadlineHours,
  getPotionIngredients,
  INGREDIENT_NAMES,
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
import { isNightPeriod } from '../game/timeCycle';
import {
  computeDeliveryReward,
  getDragonflyCargoLevel,
  getMaxActiveParcels,
} from '../game/townCatalog';
import {
  computeUrgentRemainingHours,
  formatUrgentRemainingShort,
} from '../game/townReputation';
import type { DeliveryOrder, HudSnapshot } from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';
import { TornPaperMap } from './TornPaperMap';
import { UrgentTriangleStamp } from './UrgentTriangleStamp';

interface RetroOverlayModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onToggleCarryBox: () => void;
  onAbandonOrder?: (orderId?: string) => void;
}

interface ListScrollAnimState {
  phase: ParchmentAnimPhase;
  progress: number;
  contentVisible: boolean;
}

export const RetroOverlayModal: React.FC<RetroOverlayModalProps> = ({
  hud,
  onClose,
  onToggleCarryBox,
  onAbandonOrder,
}) => {
  const backdropPointerDownRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const animRef = useRef<ListScrollAnimState>({
    phase: 'closed',
    progress: 0,
    contentVisible: false,
  });

  const lang = hud.settings.language;
  const en = lang === 'en';

  const isPlaying = hud.mode === 'playing';
  const isListOpen = isPlaying && hud.activeOverlay === 'list';
  const isMapOpen = isPlaying && hud.activeOverlay === 'map';

  const [scrollAnim, setScrollAnim] = useState<ListScrollAnimState>({
    phase: 'closed',
    progress: 0,
    contentVisible: false,
  });

  const commitAnim = (next: ListScrollAnimState) => {
    const cur = animRef.current;
    if (
      cur.phase === next.phase &&
      cur.progress === next.progress &&
      cur.contentVisible === next.contentVisible
    ) {
      return;
    }
    animRef.current = next;
    setScrollAnim(next);
  };

  useEffect(() => {
    if (!isListOpen) {
      setSelectedOrderId(null);
      setConfirmAbandon(false);
    }
  }, [isListOpen]);

  useEffect(() => {
    setConfirmAbandon(false);
  }, [selectedOrderId]);

  useEffect(() => {
    const stopRaf = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    if (isMapOpen || !isPlaying) {
      stopRaf();
      if (animRef.current.phase !== 'closed') {
        commitAnim({ phase: 'closed', progress: 0, contentVisible: false });
      }
      return stopRaf;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isListOpen) {
      const cur = animRef.current;
      if ((cur.phase === 'opening' && rafRef.current !== null) || cur.phase === 'open') {
        return stopRaf;
      }
      if (reducedMotion) {
        stopRaf();
        commitAnim({ phase: 'open', progress: 1, contentVisible: true });
        return stopRaf;
      }

      stopRaf();
      const startProgress = cur.phase === 'closing' ? cur.progress : 0;
      const startTime = performance.now();
      commitAnim({ phase: 'opening', progress: startProgress, contentVisible: false });

      const tick = (now: number) => {
        const next = computeSingleScrollState(
          'opening',
          now - startTime,
          LIST_SCROLL_OPEN_MS,
          LIST_SCROLL_CLOSE_MS,
          startProgress
        );
        commitAnim(next);
        if (next.phase === 'opening') {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      return stopRaf;
    }

    const cur = animRef.current;
    if (cur.phase === 'closed' || (cur.phase === 'closing' && rafRef.current !== null)) {
      return stopRaf;
    }
    if (reducedMotion) {
      stopRaf();
      commitAnim({ phase: 'closed', progress: 0, contentVisible: false });
      return stopRaf;
    }

    stopRaf();
    const startProgress = cur.progress;
    const startTime = performance.now();
    commitAnim({ phase: 'closing', progress: startProgress, contentVisible: false });

    const tick = (now: number) => {
      const next = computeSingleScrollState(
        'closing',
        now - startTime,
        LIST_SCROLL_OPEN_MS,
        LIST_SCROLL_CLOSE_MS,
        startProgress
      );
      commitAnim(next);
      if (next.phase === 'closing') {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return stopRaf;
  }, [isListOpen, isMapOpen, isPlaying]);

  if (!isPlaying) return null;

  // 2. MAPA DA FLORESTA — Folha solta de papel rasgado à mão, envelhecido e amassado
  if (isMapOpen) {
    return <TornPaperMap hud={hud} onClose={onClose} />;
  }

  if (scrollAnim.phase === 'closed') return null;

  const isTouch = hud.activeControlMode === 'touch';

  const totalPackedBoxes = (Object.values(hud.packedBoxes) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const activeIds =
    hud.activeContractOrderIds && hud.activeContractOrderIds.length > 0
      ? hud.activeContractOrderIds
      : hud.activeContractOrderId
      ? [hud.activeContractOrderId]
      : [];
  const activeOrders = activeIds
    .map((id) => hud.deliveries.find((d) => d.id === id && !d.delivered) ?? null)
    .filter((d): d is DeliveryOrder => d !== null);
  const maxContracts = getMaxActiveParcels(hud.upgrades);
  const cargoLevel = getDragonflyCargoLevel(hud.upgrades);
  const openOrders = hud.deliveries.filter((d) => !d.delivered);
  const historyOrders = hud.orderHistory ?? [];

  const isNight = isNightPeriod(hud.hourFloat);
  const isClosing = scrollAnim.phase === 'closing';

  const inspectedOrder = selectedOrderId
    ? activeOrders.find((o) => o.id === selectedOrderId) ?? null
    : null;

  // VISUALIZAÇÃO COMPLETA DO PERGAMINHO AO CLICAR EM UMA PRÉVIA (mesma estrutura do Mural de Pedidos)
  if (inspectedOrder) {
    const reward = computeDeliveryReward(inspectedOrder, hud.upgrades, lang, hud.townReputation);
    const reqCount = getOrderRequiredCount(inspectedOrder);
    const townDisplay = getTownName(inspectedOrder.townId, lang, inspectedOrder.townName);
    const houseDisplay = getOrderHouseShortLabel(inspectedOrder, lang);
    const recipientDisplay = getRecipientName(inspectedOrder.recipient, lang);
    const potionDisplay = getPotionName(inspectedOrder.potionId, lang);
    const tagDisplay = formatOrderTagWithDeadline(inspectedOrder, lang);
    const acceptedTime = formatOrderAcceptedTime(inspectedOrder);
    const remainingHours = computeUrgentRemainingHours(inspectedOrder, hud.hourFloat);
    const urgentHours = getOrderUrgentDeadlineHours(inspectedOrder);
    const carriedForThisOrder =
      hud.carriedParcels?.find((p) => p.orderId === inspectedOrder.id) ?? null;
    const packedCount = hud.packedBoxes[inspectedOrder.townId];
    const looseCount = hud.craftedPotions[inspectedOrder.potionId];
    const orderIngredientNames = getPotionIngredients(inspectedOrder.potionId).map((ingId) =>
      getIngredientName(ingId, lang, INGREDIENT_NAMES[ingId])
    );

    return (
      <div
        className={`fixed inset-0 z-30 flex items-center justify-center p-4 transition-colors duration-200 ${
          isClosing ? 'pointer-events-none bg-black/15' : 'cursor-pointer bg-black/45'
        }`}
        onPointerDown={(e) => {
          if (isClosing) return;
          backdropPointerDownRef.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (isClosing) return;
          if (e.target === e.currentTarget && backdropPointerDownRef.current) {
            setSelectedOrderId(null);
          }
          backdropPointerDownRef.current = false;
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="retro-full-order-title"
          className="w-full max-w-[410px] cursor-default"
          onClick={(e) => e.stopPropagation()}
        >
          <ParchmentScrollFrame
            pxWidth={180}
            pinVariant="wax_seal"
            highlight="selected"
            openProgress={scrollAnim.progress}
            contentVisible={scrollAnim.contentVisible}
            className="flex w-full flex-col"
            contentClassName="font-pixel relative flex flex-col justify-between px-[14%] pb-14 pt-16 text-center text-[#1f1208] [text-shadow:none]"
          >
            {/* Carimbo vermelho triangular em área livre do pergaminho urgente */}
            {inspectedOrder.tag === 'entrega urgente' && (
              <div className="pointer-events-none absolute right-[10%] top-[8.5%] z-10">
                <UrgentTriangleStamp lang={lang} size="sm" />
              </div>
            )}

            <div>
              <div
                className={`border-b border-[#4a2b14]/45 pb-2.5 ${
                  inspectedOrder.tag === 'entrega urgente' ? 'pt-3' : ''
                }`}
              >
                <div className="px-6 text-xs font-bold uppercase tracking-wider text-[#1f1208]">
                  {en ? 'Order' : 'Pedido'} #{inspectedOrder.orderNumber}
                  {en ? ' · Active Contract' : ' · Contrato Ativo'}
                </div>
                {(acceptedTime || remainingHours !== null) && (
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[11px] font-bold text-[#4a2b14]">
                    {acceptedTime && (
                      <span>
                        {en ? `Order accepted at ${acceptedTime}` : `Pedido aceito às ${acceptedTime}`}
                      </span>
                    )}
                    {acceptedTime && remainingHours !== null && <span aria-hidden="true">·</span>}
                    {remainingHours !== null && (
                      <span className="text-[#8f1815]">
                        {formatUrgentRemainingShort(remainingHours, lang)}
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-0.5 text-[11px] font-bold text-[#4a2b14]">
                  {en ? 'Cargo' : 'Carga'}: {activeIds.length}/{maxContracts}{' '}
                  {cargoLevel >= 1
                    ? en
                      ? `(Dragonfly Rack Lv.${cargoLevel})`
                      : `(Bagageiro Nv.${cargoLevel})`
                    : ''}
                </div>
                <h2
                  id="retro-full-order-title"
                  className="mt-1 text-xl font-bold leading-snug text-[#1f1208]"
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
                  <div className="text-lg font-bold">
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
                  <div
                    className={`text-xs uppercase ${
                      urgentHours !== null ? 'font-bold text-[#7a1612]' : 'text-[#1f1208]'
                    }`}
                  >
                    ({tagDisplay})
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-[#4a2b14]/45 pt-3 text-sm font-bold text-[#1f1208]">
              {(carriedForThisOrder ||
                (!hud.carriedParcels?.length && packedCount > 0) ||
                looseCount > 0) && (
                <div className="mb-2 text-xs font-bold text-[#1f1208]">
                  {carriedForThisOrder
                    ? en
                      ? `Sealed box (${carriedForThisOrder.slot === 'rack' ? 'Rear Rack' : 'In Hands'})`
                      : `Caixa lacrada (${carriedForThisOrder.slot === 'rack' ? 'Traseira' : 'Em Mãos'})`
                    : !hud.carriedParcels?.length && packedCount > 0
                    ? en
                      ? `Sealed box (${packedCount}x)`
                      : `Caixa lacrada (${packedCount}x)`
                    : en
                    ? `Potion ready (${looseCount}x)`
                    : `Poção pronta (${looseCount}x)`}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="cursor-pointer border border-[#1f1208]/75 bg-[#d8b878]/85 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e3b95c]"
                >
                  {en ? '← Back to List' : '← Voltar à Lista'}
                </button>

                {onAbandonOrder &&
                  (!confirmAbandon ? (
                    <button
                      type="button"
                      onClick={() => setConfirmAbandon(true)}
                      className="cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e09d87]"
                    >
                      {en ? 'Drop' : 'Desistir'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onAbandonOrder(inspectedOrder.id);
                          setSelectedOrderId(null);
                          setConfirmAbandon(false);
                        }}
                        className="cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e09d87]"
                      >
                        {en ? 'Confirm Drop' : 'Confirmar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAbandon(false)}
                        className="cursor-pointer border border-[#1f1208]/60 bg-[#e6d1a4]/85 px-2.5 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208]"
                      >
                        {en ? 'Keep' : 'Manter'}
                      </button>
                    </>
                  ))}

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isClosing}
                  className="cursor-pointer border border-[#1f1208]/60 bg-[#e6d1a4]/85 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#f0dfb9]"
                >
                  {en ? 'Close' : 'Fechar'}
                </button>
              </div>
            </div>
          </ParchmentScrollFrame>
        </div>
      </div>
    );
  }

  // 1. LISTA DE ENTREGAS — Cartões de prévia para todos os pedidos aceitos (1 ou mais) + Seção "Histórico"
  return (
    <div
      className={`fixed inset-0 z-30 flex items-start justify-center overflow-y-auto touch-pan-y p-4 sm:items-center transition-colors duration-200 ${
        isClosing
          ? 'pointer-events-none bg-black/15'
          : 'cursor-pointer bg-black/45'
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
        className="my-auto w-full max-w-2xl cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <ParchmentScrollFrame
          role="dialog"
          ariaLabelledBy="retro-list-title"
          openProgress={scrollAnim.progress}
          contentVisible={scrollAnim.contentVisible}
          className="mx-auto w-full"
          contentClassName="px-[13%] pb-14 pt-14 text-center text-[#1f1208] sm:px-[14%] sm:pb-16 sm:pt-16"
        >
          <h2
            id="retro-list-title"
            className="font-map-title border-b-2 border-[#4a2b14]/45 pb-2 text-xl font-bold uppercase tracking-wider text-[#1f1208] sm:text-2xl"
          >
            {en ? 'Accepted Orders' : 'Pedidos Aceitos'} ({activeOrders.length}/{maxContracts})
          </h2>

          {/* Prévias resumidas para 1 ou mais pedidos aceitos (clique para abrir o pergaminho completo) */}
          <div className="mt-4">
            {activeOrders.length > 0 ? (
              <div className="space-y-2.5">
                {activeOrders.map((ord) => {
                  const ordTownDisplay = getTownName(ord.townId, lang, ord.townName);
                  const ordHouseDisplay = getOrderHouseShortLabel(ord, lang);
                  const ordAcceptedTime = formatOrderAcceptedTime(ord);
                  const ordUrgentHours = getOrderUrgentDeadlineHours(ord);
                  const ordRemainingHours = computeUrgentRemainingHours(ord, hud.hourFloat);
                  const isUrgent = ordUrgentHours !== null;
                  const ordUrgentDeadlineLabel =
                    ordUrgentHours !== null
                      ? formatOrderUrgentDeadlineText(ordUrgentHours, lang)
                      : null;

                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => setSelectedOrderId(ord.id)}
                      className="font-map-hand group relative flex w-full cursor-pointer flex-col gap-1 border-2 border-[#5c3a1d]/70 bg-[#f6ead0]/65 px-4 py-3 text-left text-[#1f1208] transition-colors hover:border-[#2e1909] hover:bg-[#fbf1db]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-map-title text-base font-bold uppercase text-[#1f1208] sm:text-lg">
                            {ordTownDisplay}
                          </div>
                          {ordHouseDisplay && (
                            <div className="text-sm font-bold text-[#4a2b14]">
                              {ordHouseDisplay}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {isUrgent && (
                            <span
                              title={ordUrgentDeadlineLabel ?? undefined}
                              className="inline-flex items-center border border-[#9e1b18] bg-[#9e1b18]/10 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#8f1815]"
                            >
                              ▲ {en ? 'Urgent' : 'Urgente'}
                            </span>
                          )}
                          <span className="font-map-title text-xs font-bold uppercase text-[#5c3a1d] group-hover:text-[#1f1208]">
                            {en ? 'Open ›' : 'Abrir ›'}
                          </span>
                        </div>
                      </div>

                      {/* Horário fixo de aceitação + prazo restante logo ao lado (somente se urgente) */}
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[#5c3a1d]/30 pt-1.5 text-xs text-[#3b2210] sm:text-sm">
                        {ordAcceptedTime && (
                          <span className="font-bold">
                            {en
                              ? `Accepted at ${ordAcceptedTime}`
                              : `Aceito às ${ordAcceptedTime}`}
                          </span>
                        )}
                        {isUrgent && ordRemainingHours !== null && (
                          <>
                            {ordAcceptedTime && <span aria-hidden="true">·</span>}
                            <span className="font-bold text-[#8f1815]">
                              {formatUrgentRemainingShort(ordRemainingHours, lang)}
                              {ordUrgentDeadlineLabel ? ` (${ordUrgentDeadlineLabel})` : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}

                {activeOrders.length < maxContracts &&
                  isNight &&
                  openOrders.length > activeOrders.length && (() => {
                    const freeSlots = maxContracts - activeOrders.length;
                    return (
                      <div className="font-map-hand border border-dashed border-[#5c3a1d]/55 bg-[#f6ead0]/30 px-3 py-2 text-center text-sm font-bold text-[#4a2b14]">
                        {en
                          ? `Free slot on Dragonfly Rear Rack (${activeOrders.length}/${maxContracts}): accept up to ${freeSlots} more ${
                              freeSlots === 1 ? 'order' : 'orders'
                            } at the cabin Order Board!`
                          : `Espaço livre na Traseira da Libélula (${activeOrders.length}/${maxContracts}): aceite mais ${freeSlots} ${
                              freeSlots === 1 ? 'pedido' : 'pedidos'
                            } no Mural da cabana!`}
                      </div>
                    );
                  })()}
              </div>
            ) : (
              <div className="font-map-hand border border-[#5c3a1d]/50 bg-[#f6ead0]/35 p-5 text-center text-[#1f1208]">
                <p className="font-map-title text-lg font-bold text-[#1f1208]">
                  {en
                    ? 'No contract selected at the moment.'
                    : 'Nenhum pedido selecionado no momento.'}
                </p>
                <p className="mt-1.5 text-sm text-[#3b2210] sm:text-base">
                  {!isNight
                    ? en
                      ? 'No orders available during daylight. Wait until dusk.'
                      : 'Nenhum pedido disponível durante o dia. Volte ao anoitecer.'
                    : openOrders.length > 0
                    ? en
                      ? 'Check the Order Board in the cabin to accept a contract.'
                      : 'Consulte o Mural de Pedidos na cabana para aceitar um contrato.'
                    : en
                    ? 'New orders will be pinned to the board as you complete deliveries.'
                    : 'Novos pedidos serão afixados no mural ao concluir suas entregas.'}
                </p>
              </div>
            )}
          </div>

          {/* Seção inferior: Histórico de pedidos concluídos */}
          <div className="mt-5 border-t-2 border-[#4a2b14]/45 pt-4 text-center">
            <h3 className="font-map-title text-base font-bold uppercase tracking-wider text-[#1f1208]">
              {en ? 'History' : 'Histórico'} ({historyOrders.length})
            </h3>
            {historyOrders.length > 0 ? (
              <div className="mt-2.5 max-h-48 space-y-2 overflow-y-auto pr-1">
                {historyOrders.map((done) => {
                  const doneHouse =
                    done.houseNumber !== undefined
                      ? en
                        ? `House #${done.houseNumber}`
                        : `Casa Nº ${done.houseNumber}`
                      : '';
                  return (
                    <div
                      key={done.id}
                      className="completed-delivery-slide font-map-hand flex items-center justify-between gap-2 border border-[#5c3a1d]/50 bg-[#e6cf9d]/45 px-3 py-2 text-left text-[#1f1208]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#1f1208]">
                          {getTownName(done.townId, lang, done.townName)}
                          {doneHouse ? ` · ${doneHouse}` : ''}
                        </div>
                        <div className="text-xs text-[#3b2210]">
                          {done.requiredCount >= 2 ? `${done.requiredCount}x ` : ''}
                          {getPotionName(done.potionId, lang)} —{' '}
                          {getRecipientName(done.recipient, lang)}
                        </div>
                        <div className="text-[11px] text-[#5c3a1d]">
                          {en
                            ? `Day ${done.completedDay} · ${done.completedAtText} · +${done.coinsEarned} coins`
                            : `Dia ${done.completedDay} · ${done.completedAtText} · +${done.coinsEarned} moedas`}
                        </div>
                      </div>
                      <span className="font-map-title shrink-0 -rotate-3 border-2 border-[#146c3a] bg-[#146c3a]/10 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#146c3a]">
                        ✓ {en ? 'Done' : 'Entregue'}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="font-map-hand mt-2 text-sm italic text-[#5c3a1d]">
                {en
                  ? 'Completed orders will be recorded here.'
                  : 'Seus pedidos concluídos aparecerão aqui.'}
              </p>
            )}
          </div>

          {(totalPackedBoxes > 0 || (hud.carriedParcels?.length ?? 0) > 0) && (
            <div className="font-map-hand mt-5 flex flex-col items-center justify-center border-t-2 border-[#4a2b14]/45 pt-3 text-base font-bold text-[#1f1208]">
              <button
                type="button"
                onClick={() => {
                  onToggleCarryBox();
                  onClose();
                }}
                className="font-map-title cursor-pointer border-2 border-[#1f1208] bg-[#d8b878] px-4 py-2 text-sm font-bold text-[#1f1208] hover:bg-[#caa25b]"
              >
                {(hud.carriedParcels?.length ?? 0) >= 2
                  ? isTouch
                    ? en
                      ? 'Swap Parcel (Hands ↔ Rack)'
                      : 'Trocar Encomenda (Mãos ↔ Traseira)'
                    : en
                    ? '[4] Swap Parcel (Hands ↔ Rack)'
                    : '[4] Trocar Encomenda (Mãos ↔ Traseira)'
                  : hud.isCarryingBox
                  ? isTouch
                    ? en
                      ? 'Put Box Away'
                      : 'Guardar Caixa'
                    : en
                    ? '[4] Put Box Away'
                    : '[4] Guardar Caixa'
                  : isTouch
                  ? en
                    ? 'Hold Box'
                    : 'Segurar Caixa'
                  : en
                  ? '[4] Hold Box'
                  : '[4] Segurar Caixa'}
              </button>
            </div>
          )}
        </ParchmentScrollFrame>
      </div>
    </div>
  );
};
