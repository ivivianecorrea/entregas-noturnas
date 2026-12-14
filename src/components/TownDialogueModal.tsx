import React from 'react';
import {
  getOrderHouseShortLabel,
  getOrderRequiredCount,
  getPackedBoxLabel,
  INGREDIENT_NAMES,
  POTION_RECIPES,
} from '../game/alchemy';
import {
  getHouseLabel,
  getIngredientName,
  getOrderTagLabel,
  getPotionName,
  getShopOfferCopy,
  getTownName,
  localizeShopStatusLabel,
} from '../game/i18n';
import { isNightPeriod } from '../game/timeCycle';
import { computeDeliveryReward, getOfferCost, SHOP_CATALOG } from '../game/townCatalog';
import type { HudSnapshot, ShopId } from '../game/types';
import { PixelShopItemIcon } from './PixelShopItemIcon';
import { TornPaperNote } from './TornPaperNote';

interface TownDialogueModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onBuyOffer: (shopId: ShopId, offerId: string) => void;
  onConfirmDelivery: () => void;
}

export const TownDialogueModal: React.FC<TownDialogueModalProps> = ({
  hud,
  onClose,
  onBuyOffer,
  onConfirmDelivery,
}) => {
  const dlg = hud.activeDialogue;
  if (!dlg) return null;
  const lang = hud.settings.language;
  const en = lang === 'en';
  const isNight = isNightPeriod(hud.hourFloat);
  const isTouch = hud.activeControlMode === 'touch';

  const activeIds =
    hud.activeContractOrderIds && hud.activeContractOrderIds.length > 0
      ? hud.activeContractOrderIds
      : hud.activeContractOrderId
      ? [hud.activeContractOrderId]
      : [];

  if (dlg.kind === 'shop') {
    const shop = SHOP_CATALOG[dlg.shopId];
    const townParcels = (hud.carriedParcels ?? []).filter(
      (p) => p.townId === shop.townId && activeIds.includes(p.orderId)
    );
    const preferredParcel =
      townParcels.find((p) => p.slot === 'hand') ?? townParcels[0] ?? null;
    const townOrder = preferredParcel
      ? hud.deliveries.find(
          (d) => !d.delivered && d.id === preferredParcel.orderId && activeIds.includes(d.id)
        ) ?? null
      : null;
    const hasPackedBoxForTown = Boolean(townOrder && preferredParcel !== null);
    const deliveryReward = townOrder
      ? computeDeliveryReward(townOrder, hud.upgrades)
      : null;
    const townOrderTownName = townOrder
      ? getTownName(townOrder.townId, lang, townOrder.townName)
      : '';
    const townOrderPotionName = townOrder
      ? getPotionName(townOrder.potionId, lang)
      : '';
    const townOrderHouse = townOrder
      ? townOrder.houseLabel
        ? getHouseLabel(townOrder.townId, townOrder.houseNumber, lang, townOrder.houseLabel)
        : getOrderHouseShortLabel(townOrder, lang)
      : '';

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shop-dialogue-title"
          className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-4xl overflow-y-auto touch-pan-y p-6 sm:p-7"
        >
          {/* Topo: Nome da Cidade em branco pixelado + Saldo de moedas de casca no canto superior direito */}
          <div className="ps1-wood-divider flex flex-wrap items-start justify-between gap-4 border-b-2 pb-3">
            <div>
              <h2
                id="shop-dialogue-title"
                className="text-2xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-3xl"
              >
                {dlg.townName}
              </h2>
              <div className="mt-1 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                {dlg.shopName} · {dlg.keeperName}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="ps1-wood-box flex items-center gap-2 px-3 py-1.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                <PixelShopItemIcon id="bark_coin" size={20} />
                <span>
                  {hud.barkCoins} {en ? 'bark coins' : 'moedas de casca'}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold"
              >
                {isTouch ? (en ? 'Close' : 'Fechar') : en ? 'Close [E / Esc]' : 'Fechar [E / Esc]'}
              </button>
            </div>
          </div>

          {/* Área de Entrega de Encomenda no topo quando o jogador traz a Caixa Embalada desta cidade */}
          {hasPackedBoxForTown && townOrder && deliveryReward && (
            <div className="ps1-wood-box mt-4 flex flex-wrap items-center justify-between gap-4 border-2 !border-[#ffd966] p-4 shadow-[inset_0_0_0_2px_#7a5118]">
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#120904] bg-[#160c05] shadow-[inset_1px_1px_0_0_#4a2d18]">
                  <PixelShopItemIcon id="sealed_crate" size={40} />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-bold text-white">
                    {getPackedBoxLabel(townOrderTownName, lang)}
                    {preferredParcel?.slot === 'rack'
                      ? en
                        ? ' (Dragonfly Rear Rack)'
                        : ' (Traseira da Libélula)'
                      : ''}
                  </div>
                  <div className="text-sm font-bold text-white">
                    {en ? 'Order' : 'Contrato'} #{townOrder.orderNumber} ·{' '}
                    {getOrderRequiredCount(townOrder) >= 2
                      ? `${getOrderRequiredCount(townOrder)}x `
                      : ''}
                    {townOrderPotionName} (+{deliveryReward.coins}{' '}
                    {en ? 'bark coins' : 'moedas de casca'})
                    {` · ${townOrderHouse}`}
                  </div>
                  {!isNight && (
                    <div className="mt-1 text-xs font-bold text-[#ffd966]">
                      {en
                        ? 'Town deliveries can only be completed at night. Come back at dusk!'
                        : 'Entregas nas cidades só podem ser concluídas à noite. Volte ao anoitecer!'}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={!isNight}
                onClick={onConfirmDelivery}
                className={`shrink-0 whitespace-nowrap px-5 py-2.5 text-base font-bold ${
                  isNight ? 'ps1-wood-btn-selected cursor-pointer' : 'ps1-wood-btn'
                }`}
              >
                {isNight
                  ? en
                    ? '[DELIVER PARCEL]'
                    : '[ENTREGAR ENCOMENDA]'
                  : en
                  ? 'Waiting for Dusk'
                  : 'Aguardando Anoitecer'}
              </button>
            </div>
          )}

          {/* Fala do lojista */}
          <blockquote className="ps1-wood-box mt-4 px-4 py-3 text-base leading-relaxed text-white">
            “{dlg.greeting}”
          </blockquote>

          {/* Prateleira de Suprimentos (Grade de Itens com divisórias rústicas e etiqueta em papel rasgado) */}
          <div className="ps1-wood-box mt-4 p-4">
            <div className="mb-3 flex items-center justify-between border-b-4 border-[#120904] pb-2 shadow-[0_2px_0_#5c381e]">
              <span className="text-base font-bold uppercase tracking-wider text-white">
                {en ? 'Supply Shelf' : 'Prateleira de Suprimentos'}
              </span>
              <span className="text-sm text-white/90">
                {isTouch
                  ? en
                    ? 'Tap an item to buy'
                    : 'Toque no item para comprar'
                  : en
                  ? 'Click an item to buy'
                  : 'Clique no item para comprar'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(() => {
                const totalIngredients = Object.values(hud.ingredients).reduce(
                  (a, b) => a + b,
                  0
                );
                const shopCtx = {
                  oilFlasks: hud.oilFlasks,
                  maxOilFlasks: hud.maxOilFlasks,
                  ingredientsCount: totalIngredients,
                  maxIngredients: hud.maxIngredients,
                  carryingPurchasedOilBarrel: hud.carryingPurchasedOilBarrel,
                };
                return shop.offers.map((offer) => {
                  const available = offer.isAvailable(hud.upgrades, hud.consumables, shopCtx);
                  const effectiveCost = getOfferCost(offer, hud.upgrades);
                  const canAfford = hud.barkCoins >= effectiveCost;
                  const canBuy = available && canAfford;
                  const rawStatus = offer.statusLabel(hud.upgrades, hud.consumables, shopCtx);
                  const isMaxed = rawStatus === 'MÁXIMO';
                  const isInstalled = rawStatus === 'INSTALADO';
                  const isLockedPrereq = rawStatus.startsWith('Requer Nível');
                  const status = localizeShopStatusLabel(rawStatus, lang);
                  const offerCopy = getShopOfferCopy(offer.id, lang, offer);
                  const isOilFull =
                    !available &&
                    (offer.id === 'atelier_oil_refill' ||
                      offer.id === 'mirror_oil_refill' ||
                      offer.id === 'willow_oil_refill');
                  const isBarrelCarried = !available && offer.id === 'oil_barrel_cargo';
                  const isBagFull = !available && offer.id.startsWith('rare_');

                  return (
                    <button
                      key={offer.id}
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyOffer(shop.id, offer.id)}
                      className={`flex h-full flex-col justify-between gap-3 p-3.5 text-left ${
                        canBuy
                          ? 'ps1-wood-btn cursor-pointer hover:border-[#ffd966]'
                          : 'ps1-wood-btn'
                      }`}
                    >
                      <div className="flex w-full items-start gap-3">
                        {/* Ícone pixel art nítido na prateleira */}
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#120904] bg-[#160c05] shadow-[inset_1px_1px_0_0_#4a2d18]">
                          <PixelShopItemIcon id={offer.id} size={40} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-lg font-bold leading-snug text-white [text-shadow:2px_2px_0px_#000000]">
                            {offerCopy.name}
                          </div>
                          <div
                            className={`mt-0.5 text-xs font-bold uppercase tracking-wide [text-shadow:2px_2px_0px_#000000] ${
                              isMaxed || isInstalled ? 'text-[#ffd966]' : 'text-white/90'
                            }`}
                          >
                            {status}
                          </div>
                          <p className="mt-1.5 text-sm leading-snug text-white [text-shadow:2px_2px_0px_#000000]">
                            {offerCopy.effectText}
                          </p>
                        </div>
                      </div>

                      {/* Divisória de prateleira + Etiqueta de papel rasgado (#1f1208) + Botão rústico [COMPRAR] */}
                      <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t-2 border-[#120904] pt-2.5 shadow-[inset_0_1px_0_#5c381e]">
                        <TornPaperNote
                          pxWidth={92}
                          className="inline-block"
                          contentClassName="px-3 py-1.5 text-xs font-bold text-[#1f1208] [text-shadow:none]"
                        >
                          {isMaxed
                            ? en
                              ? 'MAX'
                              : 'MÁXIMO'
                            : isInstalled
                            ? en
                              ? 'INSTALLED'
                              : 'INSTALADO'
                            : `${effectiveCost} ${en ? 'bark coins' : 'moedas de casca'}`}
                        </TornPaperNote>

                        <span
                          className={`inline-block border-2 px-3.5 py-1.5 text-sm font-bold uppercase [text-shadow:2px_2px_0px_#000000] ${
                            isMaxed || isInstalled
                              ? 'border-[#ffd966] bg-[#1a0e06] text-[#ffd966]'
                              : !available
                              ? 'border-[#5c381e] bg-[#1a0e06] text-white'
                              : canBuy
                              ? 'border-white bg-[#2c190c] text-white underline decoration-2 underline-offset-4'
                              : 'border-[#5c381e] bg-[#1a0e06] text-white'
                          }`}
                        >
                          {isMaxed
                            ? en
                              ? 'MAX'
                              : 'MÁXIMO'
                            : isInstalled
                            ? en
                              ? 'INSTALLED'
                              : 'INSTALADO'
                            : isBarrelCarried
                            ? en
                              ? 'In Cargo'
                              : 'Na Carga'
                            : isOilFull
                            ? `${en ? 'Full' : 'Limite'} (${hud.oilFlasks}/${hud.maxOilFlasks})`
                            : isBagFull
                            ? en
                              ? 'Bag Full'
                              : 'Mochila Cheia'
                            : isLockedPrereq
                            ? en
                              ? 'Locked'
                              : 'Bloqueado'
                            : !available
                            ? en
                              ? 'Sold Out'
                              : 'Esgotado'
                            : canAfford
                            ? en
                              ? '[BUY]'
                              : '[COMPRAR]'
                            : en
                            ? 'Too Costly'
                            : 'Sem Moedas'}
                        </span>
                      </div>
                    </button>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Diálogo direto com o destinatário da encomenda na cidade
  const order = hud.deliveries.find(
    (d) => d.id === dlg.orderId && activeIds.includes(d.id)
  );
  const matchingParcel = order
    ? (hud.carriedParcels ?? []).find((p) => p.orderId === order.id) ?? null
    : null;
  const looseCount = order ? hud.craftedPotions[order.potionId] : 0;
  const reqCount = order ? getOrderRequiredCount(order) : 1;
  const hasMatchingParcel = Boolean(order && matchingParcel !== null);
  const canDeliver = Boolean(order && !order.delivered && hasMatchingParcel && isNight);
  const orderTownName = order ? getTownName(order.townId, lang, order.townName) : '';
  const packedLabel = order
    ? getPackedBoxLabel(orderTownName, lang)
    : en
    ? 'Packed Parcel'
    : 'Caixa Embalada';
  const houseDisplay = order
    ? order.houseLabel
      ? getHouseLabel(order.townId, order.houseNumber, lang, order.houseLabel)
      : getOrderHouseShortLabel(order, lang)
    : '';
  const orderPotionName = order ? getPotionName(order.potionId, lang) : '';
  const orderIngredientsDisplay = order
    ? (() => {
        const [ingA, ingB] = POTION_RECIPES[order.potionId];
        return `${getIngredientName(ingA, lang, INGREDIENT_NAMES[ingA])} + ${getIngredientName(
          ingB,
          lang,
          INGREDIENT_NAMES[ingB]
        )}`;
      })()
    : '';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipient-dialogue-title"
        className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-xl overflow-y-auto touch-pan-y p-6 sm:p-7"
      >
        <div className="ps1-wood-divider flex items-start justify-between gap-4 border-b-2 pb-3">
          <div>
            <div className="text-base font-bold text-white">
              {dlg.townName}
              {houseDisplay ? ` · ${houseDisplay}` : ''} · {en ? 'Delivery' : 'Entrega'} #
              {order?.orderNumber ?? ''}
            </div>
            <h2 id="recipient-dialogue-title" className="mt-0.5 text-2xl font-bold text-white">
              {dlg.recipientName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold"
          >
            {isTouch ? (en ? 'Close' : 'Fechar') : en ? 'Close [E / Esc]' : 'Fechar [E / Esc]'}
          </button>
        </div>

        <blockquote className="ps1-wood-box mt-4 px-4 py-3 text-base leading-relaxed text-white">
          “{dlg.greeting}”
        </blockquote>

        {order && (
          <div className="ps1-wood-box mt-4 flex items-center gap-3.5 p-4 text-white">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#120904] bg-[#160c05] shadow-[inset_1px_1px_0_0_#4a2d18]">
              <PixelShopItemIcon id="sealed_crate" size={32} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-base font-bold">
                <span className="text-lg">{packedLabel}</span>
                <span>{getOrderTagLabel(order.tag, lang)}</span>
              </div>
              <div className="mt-1 text-base font-bold">
                {en ? 'Contents' : 'Conteúdo'}: {reqCount >= 2 ? `${reqCount}x ` : ''}
                {orderPotionName} ({orderIngredientsDisplay})
              </div>
              <div className="mt-1 text-sm">
                {!isNight
                  ? en
                    ? 'Deliveries are closed during daytime — this order awaits dusk to be completed.'
                    : 'Entregas bloqueadas durante o dia — este pedido aguarda o anoitecer para ser concluído.'
                  : hasMatchingParcel
                  ? en
                    ? `Sealed and ready (${
                        matchingParcel?.slot === 'rack' ? 'on Dragonfly Rear Rack' : 'in Hands'
                      }) — deliver below.`
                    : `Lacrada e pronta (${
                        matchingParcel?.slot === 'rack' ? 'na Traseira da Libélula' : 'em Mãos'
                      }) — entregue abaixo.`
                  : looseCount >= reqCount
                  ? en
                    ? `Potions ready in your bag (${looseCount}/${reqCount}) — pack and seal at the cabin first.`
                    : `Poções prontas na bolsa (${looseCount}/${reqCount}) — embale e lacre na cabana antes de entregar.`
                  : en
                  ? `Brew ${reqCount}x ${orderPotionName} in the Cauldron and seal the box on the Bench.`
                  : `Misture ${reqCount}x ${orderPotionName} no Caldeirão e lacre a caixa na Bancada.`}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-base font-bold text-white">
            <PixelShopItemIcon id="bark_coin" size={20} />
            <span>
              {en ? 'Balance' : 'Saldo'}: {hud.barkCoins}{' '}
              {en ? 'bark coins' : 'moedas de casca'}
            </span>
          </div>
          <button
            type="button"
            disabled={!canDeliver}
            onClick={onConfirmDelivery}
            className={`shrink-0 whitespace-nowrap px-5 py-2.5 text-base font-bold ${
              canDeliver ? 'ps1-wood-btn-selected cursor-pointer' : 'ps1-wood-btn'
            }`}
          >
            {!isNight
              ? en
                ? 'Night Deliveries Only'
                : 'Entregas apenas à noite'
              : hasMatchingParcel
              ? en
                ? '[DELIVER PARCEL]'
                : '[ENTREGAR ENCOMENDA]'
              : en
              ? 'Requires Sealed Parcel'
              : 'Exige Caixa Embalada'}
          </button>
        </div>
      </div>
    </div>
  );
};
