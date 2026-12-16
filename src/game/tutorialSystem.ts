import {
  INGREDIENT_NAMES,
  PLANT_IDS,
  evaluateCauldronMix,
  getPotionIngredients,
} from './alchemy';
import type { WellBucketState } from './dragonflyCare';
import { getIngredientName, getPotionName, getTownName, type GameLanguage } from './i18n';
import { isNightPeriod } from './timeCycle';
import { TOWN_CENTER_BY_ID } from './townLayout';
import type {
  DeliveryOrder,
  GardenBedStatus,
  IngredientId,
  IngredientInventory,
  OrderHistoryEntry,
  PackedBoxInventory,
  PlantSeedInventory,
  PotionId,
  PotionInventory,
  SpecialConsumables,
  TownId,
} from './types';

export const TUTORIAL_MAX_DAYS = 3;

export type TutorialDayNumber = 1 | 2 | 3;

export interface TutorialMilestoneFlags {
  openedRecipeBook: boolean;
  openedBestiary: boolean;
  tendedHearthOrWood: boolean;
  plantedOrWateredBed: boolean;
  usedWellOrHydrated: boolean;
  usedPolaroidCamera: boolean;
  inspectedTownCrystals: boolean;
  visitedTownShop: boolean;
  checkedOrderListOrHistory: boolean;
  usedWarmthOrSurvivalTool: boolean;
}

export interface TutorialProgressState {
  completedDays: number[];
  flags: TutorialMilestoneFlags;
  lastRewardDay: number | null;
}

export interface TutorialDayRewardSpec {
  day: TutorialDayNumber;
  coins: number;
  consumables: Partial<Record<keyof SpecialConsumables, number>>;
  ingredients: Partial<Record<IngredientId, number>>;
}

export const TUTORIAL_DAY_REWARDS: Record<TutorialDayNumber, TutorialDayRewardSpec> = {
  1: {
    day: 1,
    coins: 45,
    consumables: {
      sprintTonics: 1,
    },
    ingredients: {},
  },
  2: {
    day: 2,
    coins: 20,
    consumables: {
      sprintTonics: 1,
      polaroidFilmCartridges: 1,
    },
    ingredients: {
      flor_orvalho: 2,
    },
  },
  3: {
    day: 3,
    coins: 30,
    consumables: {
      soundFlasks: 1,
      fairySweets: 1,
      warmElixirs: 1,
    },
    ingredients: {
      cogumelo_vidro: 2,
    },
  },
};

export interface DailyTutorialHudView {
  tutorialDay: TutorialDayNumber;
  totalDays: number;
  stepNumber: number;
  totalSteps: number;
  stepId: string;
  dayLabel: string;
  heading: string;
  body: string;
  rewardHint: string | null;
  readyToSleep: boolean;
  targetOrderId?: string | null;
  orderRestrictionReason?: string | null;
}

export interface TutorialOrderRestriction {
  restricted: boolean;
  targetOrderId: string | null;
  targetOrderNumber: number | null;
  deliveredToday: boolean;
  reasonPt: string;
  reasonEn: string;
}

export interface DailyTutorialEvalInput {
  day: number;
  hourFloat: number;
  tutorialCompleted: boolean;
  tutorialProgress: TutorialProgressState;
  hasPolaroidCamera: boolean;
  hasBestiaryKit: boolean;
  hasRecipeBook: boolean;
  hasWateringCan: boolean;
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  cabinHearthLit: boolean;
  sticksCarried: number;
  shedSticks: number;
  ingredients: IngredientInventory;
  craftedPotions: PotionInventory;
  shelfPotions: PotionInventory;
  packedBoxes: PackedBoxInventory;
  gardenBeds: GardenBedStatus[];
  cauldronIngredients: IngredientId[];
  packingBenchPotionId: PotionId | null;
  activeContractOrderId: string | null;
  deliveries: DeliveryOrder[];
  equippedIngredientId: IngredientId | null;
  equippedPotionId: PotionId | null;
  holdingEmptyFlask: boolean;
  isCarryingBox: boolean;
  isMounted: boolean;
  dragonflyHydratedToday: boolean;
  wellBucketState?: WellBucketState;
  wateringCanWater?: number;
  seeds?: PlantSeedInventory;
  polaroidShotsCount: number;
  playerX: number;
  playerZ: number;
  deliveredTodayCount?: number;
  orderHistory?: ReadonlyArray<OrderHistoryEntry>;
  lanternLevel?: number;
  barkCoins?: number;
  isCrouching?: boolean;
}

export function createInitialTutorialMilestoneFlags(): TutorialMilestoneFlags {
  return {
    openedRecipeBook: false,
    openedBestiary: false,
    tendedHearthOrWood: false,
    plantedOrWateredBed: false,
    usedWellOrHydrated: false,
    usedPolaroidCamera: false,
    inspectedTownCrystals: false,
    visitedTownShop: false,
    checkedOrderListOrHistory: false,
    usedWarmthOrSurvivalTool: false,
  };
}

export function createInitialTutorialProgress(): TutorialProgressState {
  return {
    completedDays: [],
    flags: createInitialTutorialMilestoneFlags(),
    lastRewardDay: null,
  };
}

export function sanitizeTutorialProgress(
  raw: unknown,
  fallback?: { day?: number; tutorialCompleted?: boolean }
): TutorialProgressState {
  const base = createInitialTutorialProgress();
  if (!raw || typeof raw !== 'object') {
    const day = typeof fallback?.day === 'number' ? Math.max(1, Math.floor(fallback.day)) : 1;
    if (fallback?.tutorialCompleted) {
      if (day > TUTORIAL_MAX_DAYS) {
        base.completedDays = [1, 2, 3];
      } else {
        const done: number[] = [];
        for (let d = 1; d < day; d += 1) {
          if (d <= TUTORIAL_MAX_DAYS) done.push(d);
        }
        if (!done.includes(1)) done.unshift(1);
        base.completedDays = done;
      }
    }
    return base;
  }

  const obj = raw as Record<string, unknown>;
  const rawDays = Array.isArray(obj.completedDays) ? obj.completedDays : [];
  const cleanDays = Array.from(
    new Set(
      rawDays
        .map((n) => (typeof n === 'number' && Number.isFinite(n) ? Math.floor(n) : 0))
        .filter((n) => n >= 1 && n <= TUTORIAL_MAX_DAYS)
    )
  ).sort((a, b) => a - b);

  const rawFlags = (obj.flags && typeof obj.flags === 'object'
    ? obj.flags
    : {}) as Record<string, unknown>;

  const lastRewardDay =
    typeof obj.lastRewardDay === 'number' &&
    Number.isFinite(obj.lastRewardDay) &&
    obj.lastRewardDay >= 1 &&
    obj.lastRewardDay <= TUTORIAL_MAX_DAYS
      ? Math.floor(obj.lastRewardDay)
      : null;

  return {
    completedDays: cleanDays,
    flags: {
      openedRecipeBook: Boolean(rawFlags.openedRecipeBook),
      openedBestiary: Boolean(rawFlags.openedBestiary),
      tendedHearthOrWood: Boolean(rawFlags.tendedHearthOrWood),
      plantedOrWateredBed: Boolean(rawFlags.plantedOrWateredBed),
      usedWellOrHydrated: Boolean(rawFlags.usedWellOrHydrated),
      usedPolaroidCamera: Boolean(rawFlags.usedPolaroidCamera),
      inspectedTownCrystals: Boolean(rawFlags.inspectedTownCrystals),
      visitedTownShop: Boolean(rawFlags.visitedTownShop),
      checkedOrderListOrHistory: Boolean(rawFlags.checkedOrderListOrHistory),
      usedWarmthOrSurvivalTool: Boolean(rawFlags.usedWarmthOrSurvivalTool),
    },
    lastRewardDay,
  };
}

export function isTutorialDayNumber(day: number): day is TutorialDayNumber {
  return day === 1 || day === 2 || day === 3;
}

export function isTutorialActiveForDay(
  day: number,
  tutorialProgress: TutorialProgressState
): boolean {
  return isTutorialDayNumber(day) && !tutorialProgress.completedDays.includes(day);
}

export function getDeliveredTodayCount(input: {
  day: number;
  deliveries: ReadonlyArray<DeliveryOrder>;
  deliveredTodayCount?: number;
  orderHistory?: ReadonlyArray<OrderHistoryEntry>;
}): number {
  const fromDeliveries = input.deliveries.filter((d) => d.delivered).length;
  const fromHistory = (input.orderHistory ?? []).filter(
    (h) => h.completedDay === input.day
  ).length;
  return Math.max(input.deliveredTodayCount ?? 0, fromDeliveries, fromHistory);
}

export function getTutorialTargetOrderForDay(
  day: TutorialDayNumber,
  deliveries: ReadonlyArray<DeliveryOrder>
): DeliveryOrder | null {
  const pending = deliveries.filter((d) => !d.delivered);
  if (pending.length === 0) return null;

  if (day === 1) {
    return (
      pending.find((d) => d.tag !== 'entrega urgente') ??
      pending[0] ??
      null
    );
  }

  if (day === 2) {
    return (
      pending.find((d) => d.tag === 'entrega urgente' && d.townId === 'mushroom_skylight') ??
      pending.find((d) => d.tag === 'entrega urgente') ??
      pending[0] ??
      null
    );
  }

  return pending[0] ?? null;
}

export function getTutorialOrderRestriction(params: {
  day: number;
  tutorialProgress: TutorialProgressState;
  deliveries: ReadonlyArray<DeliveryOrder>;
  deliveredTodayCount?: number;
  orderHistory?: ReadonlyArray<OrderHistoryEntry>;
  lanternLevel?: number;
}): TutorialOrderRestriction {
  if (!isTutorialActiveForDay(params.day, params.tutorialProgress)) {
    return {
      restricted: false,
      targetOrderId: null,
      targetOrderNumber: null,
      deliveredToday: false,
      reasonPt: '',
      reasonEn: '',
    };
  }

  const day = params.day as TutorialDayNumber;
  const deliveredToday = getDeliveredTodayCount(params) > 0;
  if (deliveredToday) {
    const needsLantern = day === 2 && (params.lanternLevel ?? 0) < 1;
    return {
      restricted: true,
      targetOrderId: null,
      targetOrderNumber: null,
      deliveredToday: true,
      reasonPt: needsLantern
        ? 'Compre a 1ª melhoria do Lampião em Clarabóia dos Cogumelos antes de pegar novos pedidos.'
        : 'Entrega do dia concluída! Durma na cabana para avançar no tutorial.',
      reasonEn: needsLantern
        ? 'Buy the 1st Lantern upgrade in Mushroom Skylight before taking new orders.'
        : "Today's delivery is done! Sleep in the cabin to advance the tutorial.",
    };
  }

  const targetOrder = getTutorialTargetOrderForDay(day, params.deliveries);
  if (!targetOrder) {
    return {
      restricted: true,
      targetOrderId: null,
      targetOrderNumber: null,
      deliveredToday: false,
      reasonPt: 'Conclua o pedido atual do tutorial.',
      reasonEn: 'Complete the current tutorial order.',
    };
  }

  return {
    restricted: true,
    targetOrderId: targetOrder.id,
    targetOrderNumber: targetOrder.orderNumber,
    deliveredToday: false,
    reasonPt:
      day === 2
        ? `No tutorial do Dia 2, aceite e entregue apenas o Pedido Urgente #${targetOrder.orderNumber}.`
        : `No tutorial, aceite e entregue apenas o Pedido #${targetOrder.orderNumber}.`,
    reasonEn:
      day === 2
        ? `In Day 2 tutorial, accept and deliver only Urgent Order #${targetOrder.orderNumber}.`
        : `During the tutorial, accept and deliver only Order #${targetOrder.orderNumber}.`,
  };
}

export function formatTutorialDayRewardText(
  day: TutorialDayNumber,
  lang: GameLanguage = 'pt-BR'
): string {
  const spec = TUTORIAL_DAY_REWARDS[day];
  const en = lang === 'en';
  const parts: string[] = [];

  if (spec.coins > 0) {
    parts.push(en ? `+${spec.coins} bark coins` : `+${spec.coins} moedas de casca`);
  }
  if (spec.consumables.sprintTonics) {
    parts.push(
      en
        ? `${spec.consumables.sprintTonics}x Sprint Tonic`
        : `${spec.consumables.sprintTonics}x Tônico de Corrida`
    );
  }
  if (spec.consumables.soundFlasks) {
    parts.push(
      en
        ? `${spec.consumables.soundFlasks}x Sound Flask`
        : `${spec.consumables.soundFlasks}x Frasco de Som`
    );
  }
  if (spec.consumables.fairySweets) {
    parts.push(
      en
        ? `${spec.consumables.fairySweets}x Fairy Sweet`
        : `${spec.consumables.fairySweets}x Doce de Fada`
    );
  }
  if (spec.consumables.hotTeas) {
    parts.push(
      en ? `${spec.consumables.hotTeas}x Hot Tea` : `${spec.consumables.hotTeas}x Chá Quente`
    );
  }
  if (spec.consumables.warmElixirs) {
    parts.push(
      en
        ? `${spec.consumables.warmElixirs}x Warm Elixir`
        : `${spec.consumables.warmElixirs}x Elixir Térmico`
    );
  }
  if (spec.consumables.polaroidFilmCartridges) {
    parts.push(
      en
        ? `${spec.consumables.polaroidFilmCartridges}x Polaroid Film`
        : `${spec.consumables.polaroidFilmCartridges}x Filme Polaroid`
    );
  }
  for (const [id, qty] of Object.entries(spec.ingredients)) {
    if (!qty || qty <= 0) continue;
    const ingId = id as IngredientId;
    const name = getIngredientName(ingId, lang, INGREDIENT_NAMES[ingId]);
    parts.push(`${qty}x ${name}`);
  }

  return parts.join(' · ');
}

export interface GrantTutorialRewardResult {
  granted: boolean;
  day: TutorialDayNumber | null;
  barkCoins: number;
  consumables: SpecialConsumables;
  ingredients: IngredientInventory;
  tutorialProgress: TutorialProgressState;
  rewardSummaryText: string | null;
}

export function grantTutorialDayReward(params: {
  day: number;
  deliveredCountToday: number;
  barkCoins: number;
  consumables: SpecialConsumables;
  ingredients: IngredientInventory;
  tutorialProgress: TutorialProgressState;
  lang?: GameLanguage;
  maxCartridges?: number;
}): GrantTutorialRewardResult {
  const {
    day,
    deliveredCountToday,
    barkCoins,
    consumables,
    ingredients,
    tutorialProgress,
    lang = 'pt-BR',
    maxCartridges = 10,
  } = params;

  if (!isTutorialDayNumber(day) || deliveredCountToday <= 0) {
    return {
      granted: false,
      day: null,
      barkCoins,
      consumables: { ...consumables },
      ingredients: { ...ingredients },
      tutorialProgress,
      rewardSummaryText: null,
    };
  }

  if (tutorialProgress.completedDays.includes(day)) {
    return {
      granted: false,
      day: null,
      barkCoins,
      consumables: { ...consumables },
      ingredients: { ...ingredients },
      tutorialProgress,
      rewardSummaryText: null,
    };
  }

  const spec = TUTORIAL_DAY_REWARDS[day];
  const nextConsumables: SpecialConsumables = { ...consumables };
  for (const [key, qty] of Object.entries(spec.consumables)) {
    if (!qty || qty <= 0) continue;
    const k = key as keyof SpecialConsumables;
    const rawNext = (nextConsumables[k] ?? 0) + qty;
    nextConsumables[k] = k === 'polaroidFilmCartridges' ? Math.min(maxCartridges, rawNext) : rawNext;
  }

  const nextIngredients: IngredientInventory = { ...ingredients };
  for (const [key, qty] of Object.entries(spec.ingredients)) {
    if (!qty || qty <= 0) continue;
    const ingId = key as IngredientId;
    nextIngredients[ingId] = (nextIngredients[ingId] ?? 0) + qty;
  }

  const nextCompleted = Array.from(new Set([...tutorialProgress.completedDays, day])).sort(
    (a, b) => a - b
  );
  const nextProgress: TutorialProgressState = {
    ...tutorialProgress,
    completedDays: nextCompleted,
    lastRewardDay: day,
  };

  const rewardItemsText = formatTutorialDayRewardText(day, lang);
  const en = lang === 'en';
  const rewardSummaryText =
    day === TUTORIAL_MAX_DAYS
      ? en
        ? `Tutorial Complete (Day ${day}/${TUTORIAL_MAX_DAYS}): ${rewardItemsText}`
        : `Tutorial Concluído (Dia ${day}/${TUTORIAL_MAX_DAYS}): ${rewardItemsText}`
      : en
      ? `Tutorial Day ${day}/${TUTORIAL_MAX_DAYS} Reward: ${rewardItemsText}`
      : `Recompensa do Dia ${day}/${TUTORIAL_MAX_DAYS}: ${rewardItemsText}`;

  return {
    granted: true,
    day,
    barkCoins: barkCoins + spec.coins,
    consumables: nextConsumables,
    ingredients: nextIngredients,
    tutorialProgress: nextProgress,
    rewardSummaryText,
  };
}

function isNearTown(townId: TownId, playerX: number, playerZ: number, radius = 85): boolean {
  const t = TOWN_CENTER_BY_ID[townId];
  if (!t) return false;
  return Math.hypot(playerX - t.x, playerZ - t.z) <= radius;
}

function getActiveOrder(
  input: DailyTutorialEvalInput,
  preferredTargetOrder: DeliveryOrder | null
): DeliveryOrder | null {
  if (input.activeContractOrderId) {
    const matched = input.deliveries.find(
      (d) => d.id === input.activeContractOrderId && !d.delivered
    );
    if (matched) return matched;
  }
  if (
    preferredTargetOrder &&
    input.activeContractOrderId === preferredTargetOrder.id &&
    !preferredTargetOrder.delivered
  ) {
    return preferredTargetOrder;
  }
  return null;
}

function getTownOrderBoxReady(input: DailyTutorialEvalInput, order: DeliveryOrder | null): boolean {
  if (!order) return false;
  return (input.packedBoxes[order.townId] ?? 0) > 0;
}

function getOrderHasBottledPotion(input: DailyTutorialEvalInput, order: DeliveryOrder | null): boolean {
  if (!order) return false;
  return (
    (input.craftedPotions[order.potionId] ?? 0) > 0 ||
    (input.shelfPotions[order.potionId] ?? 0) > 0 ||
    input.packingBenchPotionId === order.potionId
  );
}

function formatIngredientList(ids: readonly IngredientId[], lang: GameLanguage): string {
  const counts = new Map<IngredientId, number>();
  for (const id of ids) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const parts = Array.from(counts.entries()).map(([id, qty]) => {
    const name = getIngredientName(id, lang, INGREDIENT_NAMES[id]);
    return `${qty} ${name}`;
  });
  if (parts.length <= 1) return parts[0] ?? '';
  const conj = lang === 'en' ? ' and ' : ' e ';
  if (parts.length === 2) return `${parts[0]}${conj}${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')}${conj}${parts[parts.length - 1]}`;
}

function getMissingIngredientsForPotion(
  potionId: PotionId,
  input: DailyTutorialEvalInput
): IngredientId[] {
  const required = getPotionIngredients(potionId);
  const available = new Map<IngredientId, number>();
  for (const id of required) {
    if (!available.has(id)) {
      const inBag = input.ingredients[id] ?? 0;
      const inCauldron = input.cauldronIngredients.filter((c) => c === id).length;
      available.set(id, inBag + inCauldron);
    }
  }
  const missing: IngredientId[] = [];
  for (const id of required) {
    const cur = available.get(id) ?? 0;
    if (cur > 0) {
      available.set(id, cur - 1);
    } else {
      missing.push(id);
    }
  }
  return missing;
}

function formatDayLabel(day: TutorialDayNumber, lang: GameLanguage): string {
  return lang === 'en'
    ? `TUTORIAL - DAY ${day}/${TUTORIAL_MAX_DAYS}`
    : `TUTORIAL - DIA ${day}/${TUTORIAL_MAX_DAYS}`;
}

function evaluateDay1(
  input: DailyTutorialEvalInput,
  lang: GameLanguage,
  restriction: TutorialOrderRestriction
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 13;
  const dayLabel = formatDayLabel(1, lang);
  const rewardText = formatTutorialDayRewardText(1, lang);
  const flags = input.tutorialProgress.flags;

  const deliveredToday = getDeliveredTodayCount(input);
  if (deliveredToday > 0) {
    return {
      tutorialDay: 1,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 13,
      totalSteps: TOTAL,
      stepId: 'd1_sleep_finish',
      dayLabel,
      heading: en ? 'Sleep in the Cabin' : 'Dormir na Cabana',
      body: en
        ? 'Return to the cabin (a safe zone) and sleep in bed [E] to finish Day 1.'
        : 'Volte à cabana (zona segura) e durma na cama [E] para encerrar o Dia 1.',
      rewardHint: en ? `Day 1 reward: ${rewardText}` : `Recompensa Dia 1: ${rewardText}`,
      readyToSleep: true,
      targetOrderId: null,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const missingDeskKit = !input.hasPolaroidCamera || !input.hasBestiaryKit || !input.hasRecipeBook;
  if (missingDeskKit) {
    return {
      tutorialDay: 1,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 1,
      totalSteps: TOTAL,
      stepId: 'd1_study_kit',
      dayLabel,
      heading: en ? 'Study Desk Kit' : 'Kit da Escrivaninha',
      body: en
        ? 'Pick up the camera, bestiary, and recipe book on the cabin desk.'
        : 'Pegue a câmera, o bestiário e o livro de receitas na mesa da cabana.',
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const targetOrder = getTutorialTargetOrderForDay(1, input.deliveries);
  const targetPotionId: PotionId = targetOrder?.potionId ?? 'elixir_orvalho';
  const targetIngredients = getPotionIngredients(targetPotionId);
  const targetOrderNum = targetOrder?.orderNumber ?? 1;
  const targetPotionName = getPotionName(targetPotionId, lang);
  const targetTownName = targetOrder ? getTownName(targetOrder.townId, lang) : '';

  const activeOrder = getActiveOrder(input, targetOrder);
  const hasAnyBox = Object.values(input.packedBoxes).some((n) => n > 0);
  const isEveningOrLater = isNightPeriod(input.hourFloat);

  if (!isEveningOrLater && !activeOrder && !hasAnyBox) {
    const alreadyHasTargetPotion =
      (input.craftedPotions[targetPotionId] ?? 0) > 0 ||
      (input.shelfPotions[targetPotionId] ?? 0) > 0 ||
      input.packingBenchPotionId === targetPotionId;
    const missingIngredients = alreadyHasTargetPotion
      ? []
      : getMissingIngredientsForPotion(targetPotionId, input);

    if (missingIngredients.length > 0) {
      const missingText = formatIngredientList(missingIngredients, lang);
      const isPartial = missingIngredients.length < targetIngredients.length;
      return {
        tutorialDay: 1,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 2,
        totalSteps: TOTAL,
        stepId: 'd1_forage_exact',
        dayLabel,
        heading: en ? 'Gather Exact Ingredients' : 'Colher Ingredientes',
        body: isPartial
          ? en
            ? `Pick ${missingText} in the woods to complete the ingredients for Order #${targetOrderNum}.`
            : `Pegue ${missingText} na mata para completar os ingredientes do Pedido #${targetOrderNum}.`
          : en
          ? `Pick ${missingText} in the woods. Crouch [Ctrl] near animals so they stay calm.`
          : `Pegue ${missingText} na mata. Agache com [Ctrl] perto de animais para não assustá-los.`,
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    if (!flags.tendedHearthOrWood || !input.cabinHearthLit) {
      return {
        tutorialDay: 1,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 3,
        totalSteps: TOTAL,
        stepId: 'd1_hearth',
        dayLabel,
        heading: en ? 'Light the Hearth' : 'Acender a Lareira',
        body: en
          ? 'Light the hearth under the cauldron [E] using sticks from around the cabin or the wood shed.'
          : 'Acenda a lareira sob o caldeirão [E] com gravetos de fora ou do armazém de madeira.',
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    return {
      tutorialDay: 1,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 4,
      totalSteps: TOTAL,
      stepId: 'd1_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'Rest on the bed [E] to advance time until dusk and start night deliveries.'
        : 'Descanse na cama [E] para avançar o tempo até o anoitecer e iniciar as entregas.',
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  if (!activeOrder) {
    const exactIngsText = formatIngredientList(targetIngredients, lang);
    return {
      tutorialDay: 1,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 5,
      totalSteps: TOTAL,
      stepId: 'd1_order_board',
      dayLabel,
      heading: en ? `Accept Order #${targetOrderNum}` : `Aceitar Pedido #${targetOrderNum}`,
      body: en
        ? `At the Order Board, accept Order #${targetOrderNum} (${targetPotionName} — ${targetTownName}) using ${exactIngsText}.`
        : `No Mural de Pedidos, aceite o Pedido #${targetOrderNum} (${targetPotionName} — ${targetTownName}), que usa ${exactIngsText}.`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const boxReady = getTownOrderBoxReady(input, activeOrder);
  const potionName = getPotionName(activeOrder.potionId, lang);
  const townName = getTownName(activeOrder.townId, lang);

  if (boxReady) {
    if (!input.hasRaincoat) {
      return {
        tutorialDay: 1,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 9,
        totalSteps: TOTAL,
        stepId: 'd1_grab_raincoat',
        dayLabel,
        heading: en ? 'Pick Up Raincoat' : 'Pegar Capa de Chuva',
        body: en
          ? 'Pick up the Raincoat from the rack beside the cabin door [E] to stay dry during night rain.'
          : 'Pegue a Capa de Chuva no cabideiro ao lado da porta [E] para se proteger da chuva.',
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    if (!input.wearingRaincoat) {
      return {
        tutorialDay: 1,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 10,
        totalSteps: TOTAL,
        stepId: 'd1_wear_raincoat',
        dayLabel,
        heading: en ? 'Wear Raincoat' : 'Vestir Capa de Chuva',
        body: en
          ? 'Open Backpack [1] and equip the Raincoat so you do not catch a cold in flight.'
          : 'Abra a Mochila [1] e vista a Capa de Chuva para não pegar resfriado no voo.',
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    if (isNearTown(activeOrder.townId, input.playerX, input.playerZ)) {
      const houseText = activeOrder.houseNumber
        ? en
          ? `House #${activeOrder.houseNumber}`
          : `Casa Nº ${activeOrder.houseNumber}`
        : townName;
      return {
        tutorialDay: 1,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 12,
        totalSteps: TOTAL,
        stepId: 'd1_deliver',
        dayLabel,
        heading: en ? `Deliver in ${townName}` : `Entregar em ${townName}`,
        body: en
          ? `Find ${houseText} by its plaque and hand box [4] to the villager outside or at the door.`
          : `Encontre ${houseText} pela placa e entregue a caixa [4] ao morador ou à porta.`,
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    return {
      tutorialDay: 1,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 11,
      totalSteps: TOTAL,
      stepId: 'd1_fly_town',
      dayLabel,
      heading: en ? `Fly to ${townName}` : `Voar para ${townName}`,
      body: en
        ? `Mount the dragonfly at the pier [E] and fly to ${townName} following the beacon on Map [3].`
        : `Monte na libélula no cais [E] e voe até ${townName} seguindo o feixe no Mapa [3].`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  if (getOrderHasBottledPotion(input, activeOrder)) {
    return {
      tutorialDay: 1,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 8,
      totalSteps: TOTAL,
      stepId: 'd1_pack_box',
      dayLabel,
      heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
      body: en
        ? `Place ${potionName} on the Packing Bench [E] to seal delivery box [4].`
        : `Apoie ${potionName} na Bancada de Embalagem [E] para lacrar a caixa [4].`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const cauldronEval = evaluateCauldronMix(input.cauldronIngredients, lang);
  if (
    cauldronEval.state === 'ready' &&
    cauldronEval.craftResult?.potionId === activeOrder.potionId
  ) {
    return {
      tutorialDay: 1,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 7,
      totalSteps: TOTAL,
      stepId: 'd1_bottle_potion',
      dayLabel,
      heading: en ? 'Bottle the Potion' : 'Engarrafar a Poção',
      body: en
        ? `Grab an Empty Flask from the basket [E] and bottle the ready ${potionName} from the cauldron.`
        : `Pegue um Frasco Vazio no cesto [E] e engarrafe ${potionName} pronta no caldeirão.`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const reqList = getPotionIngredients(activeOrder.potionId);
  const formula = formatIngredientList(reqList, lang);
  const brewBody =
    cauldronEval.state === 'spoiled'
      ? en
        ? `The mix spoiled! Press [F] at the Cauldron to empty it, then drop ${formula}.`
        : `A mistura desandou! Aperte [F] no Caldeirão para limpar e coloque ${formula}.`
      : en
      ? `Drop ${formula} into the lit cauldron to brew ${potionName} for Order #${activeOrder.orderNumber}.`
      : `Coloque ${formula} no caldeirão aceso para preparar ${potionName} do Pedido #${activeOrder.orderNumber}.`;

  return {
    tutorialDay: 1,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 6,
    totalSteps: TOTAL,
    stepId: 'd1_brew_cauldron',
    dayLabel,
    heading: en ? 'Brew in Cauldron' : 'Preparar no Caldeirão',
    body: brewBody,
    rewardHint: null,
    readyToSleep: false,
    targetOrderId: restriction.targetOrderId,
    orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
  };
}

function evaluateDay2(
  input: DailyTutorialEvalInput,
  lang: GameLanguage,
  restriction: TutorialOrderRestriction
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 13;
  const dayLabel = formatDayLabel(2, lang);
  const rewardText = formatTutorialDayRewardText(2, lang);
  const flags = input.tutorialProgress.flags;

  const deliveredToday = getDeliveredTodayCount(input);
  if (deliveredToday > 0) {
    if ((input.lanternLevel ?? 0) < 1) {
      const townName = getTownName('mushroom_skylight', lang);
      return {
        tutorialDay: 2,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 12,
        totalSteps: TOTAL,
        stepId: 'd2_buy_lantern_upgrade',
        dayLabel,
        heading: en ? 'Upgrade Your Lantern' : 'Melhorar o Lampião',
        body: en
          ? `Visit the Lantern Atelier [E] in ${townName} and buy the 1st Upgraded Lantern (longer oil duration).`
          : `Vá ao Ateliê de Lanternas [E] em ${townName} e compre a 1ª melhoria do Lampião Aprimorado.`,
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: null,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 13,
      totalSteps: TOTAL,
      stepId: 'd2_sleep_finish',
      dayLabel,
      heading: en ? 'Sleep in the Cabin' : 'Dormir na Cabana',
      body: en
        ? 'Return to the cabin and sleep in bed [E] to finish Day 2 and advance to the final tutorial day.'
        : 'Volte à cabana e durma na cama [E] para encerrar o Dia 2 e ir ao último dia do tutorial.',
      rewardHint: en ? `Day 2 reward: ${rewardText}` : `Recompensa Dia 2: ${rewardText}`,
      readyToSleep: true,
      targetOrderId: null,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const targetOrder = getTutorialTargetOrderForDay(2, input.deliveries);
  const activeOrder = getActiveOrder(input, targetOrder);
  const hasAnyBox = Object.values(input.packedBoxes).some((n) => n > 0);
  const isEveningOrLater = isNightPeriod(input.hourFloat);

  if (!isEveningOrLater && !activeOrder && !hasAnyBox) {
    const unlockedBeds = input.gardenBeds.filter((b) => b.unlocked !== false);
    const hasWateredGrowingBed = unlockedBeds.some((b) => b.stage === 'growing');
    const hasPlantedDryBed = unlockedBeds.some((b) => b.stage === 'planted_dry');
    const hasEmptyBed = unlockedBeds.some((b) => b.stage === 'empty');
    const hasReadyBed = unlockedBeds.some((b) => b.stage === 'ready');
    const hasPlantableItem = PLANT_IDS.some(
      (id) => (input.seeds?.[id] ?? 0) > 0 || (input.ingredients[id] ?? 0) > 0
    );

    if (
      !flags.plantedOrWateredBed &&
      !hasWateredGrowingBed &&
      (hasReadyBed || hasEmptyBed || hasPlantedDryBed)
    ) {
      if (hasPlantedDryBed) {
        if (!input.hasWateringCan) {
          return {
            tutorialDay: 2,
            totalDays: TUTORIAL_MAX_DAYS,
            stepNumber: 3,
            totalSteps: TOTAL,
            stepId: 'd2_grab_watering_can',
            dayLabel,
            heading: en ? 'Pick Up Watering Can' : 'Pegar o Regador',
            body: en
              ? 'Pick up the Watering Can [E] beside the cabin front door.'
              : 'Pegue o Regador [E] ao lado da porta da cabana.',
            rewardHint: null,
            readyToSleep: false,
            targetOrderId: restriction.targetOrderId,
            orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
          };
        }

        if ((input.wateringCanWater ?? 1) <= 0) {
          return {
            tutorialDay: 2,
            totalDays: TUTORIAL_MAX_DAYS,
            stepNumber: 3,
            totalSteps: TOTAL,
            stepId: 'd2_refill_watering_can',
            dayLabel,
            heading: en ? 'Refill Watering Can' : 'Encher o Regador',
            body:
              input.wellBucketState === 'top_full'
                ? en
                  ? 'Use the full Well bucket [E] with the Watering Can in hand to refill it.'
                  : 'Use o balde cheio no Poço [E] com o Regador na mão para enchê-lo.'
                : en
                ? 'Draw water at the Well [E] to refill your empty Watering Can.'
                : 'Puxe água no Poço [E] para encher o Regador vazio.',
            rewardHint: null,
            readyToSleep: false,
            targetOrderId: restriction.targetOrderId,
            orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
          };
        }

        return {
          tutorialDay: 2,
          totalDays: TUTORIAL_MAX_DAYS,
          stepNumber: 4,
          totalSteps: TOTAL,
          stepId: 'd2_water_plant',
          dayLabel,
          heading: en ? 'Water the Plant' : 'Regar a Planta',
          body: en
            ? 'Water the planted bed [E]. Without watering, the plant takes 1 extra day to grow.'
            : 'Regue o canteiro plantado [E]. Se não regar, a planta demora 1 dia a mais para crescer.',
          rewardHint: null,
          readyToSleep: false,
          targetOrderId: restriction.targetOrderId,
          orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
        };
      }

      if (hasEmptyBed) {
        if (hasPlantableItem) {
          return {
            tutorialDay: 2,
            totalDays: TUTORIAL_MAX_DAYS,
            stepNumber: 2,
            totalSteps: TOTAL,
            stepId: 'd2_plant_seed',
            dayLabel,
            heading: en ? 'Plant in Garden Bed' : 'Plantar no Canteiro',
            body: en
              ? 'Interact with the empty bed [E] and plant a seedling.'
              : 'Interaja com o canteiro vazio [E] e plante uma muda.',
            rewardHint: null,
            readyToSleep: false,
            targetOrderId: restriction.targetOrderId,
            orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
          };
        }

        if (hasReadyBed) {
          return {
            tutorialDay: 2,
            totalDays: TUTORIAL_MAX_DAYS,
            stepNumber: 1,
            totalSteps: TOTAL,
            stepId: 'd2_harvest_bed',
            dayLabel,
            heading: en ? 'Harvest Garden Bed' : 'Colher Canteiro',
            body: en
              ? 'Harvest a ripe bed [E] beside the cabin to get seedlings for planting.'
              : 'Colha um canteiro maduro [E] perto da cabana para conseguir mudas.',
            rewardHint: null,
            readyToSleep: false,
            targetOrderId: restriction.targetOrderId,
            orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
          };
        }

        return {
          tutorialDay: 2,
          totalDays: TUTORIAL_MAX_DAYS,
          stepNumber: 2,
          totalSteps: TOTAL,
          stepId: 'd2_gather_seedling',
          dayLabel,
          heading: en ? 'Gather a Seedling' : 'Colher uma Muda',
          body: en
            ? 'Pick a flower or herb in the woods [E] to plant in the empty bed.'
            : 'Colha uma flor ou erva na mata [E] para plantar no canteiro.',
          rewardHint: null,
          readyToSleep: false,
          targetOrderId: restriction.targetOrderId,
          orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
        };
      }

      if (hasReadyBed) {
        return {
          tutorialDay: 2,
          totalDays: TUTORIAL_MAX_DAYS,
          stepNumber: 1,
          totalSteps: TOTAL,
          stepId: 'd2_harvest_bed',
          dayLabel,
          heading: en ? 'Harvest Garden Bed' : 'Colher Canteiro',
          body: en
            ? 'Harvest a ripe bed [E] beside the cabin to free space for planting.'
            : 'Colha um canteiro maduro [E] perto da cabana para liberar espaço de plantio.',
          rewardHint: null,
          readyToSleep: false,
          targetOrderId: restriction.targetOrderId,
          orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
        };
      }
    }

    if (!input.dragonflyHydratedToday) {
      if (input.wellBucketState === 'in_hand_full' || input.wellBucketState === undefined) {
        return {
          tutorialDay: 2,
          totalDays: TUTORIAL_MAX_DAYS,
          stepNumber: 6,
          totalSteps: TOTAL,
          stepId: 'd2_hydrate_dragonfly',
          dayLabel,
          heading: en ? 'Give Water to Dragonfly' : 'Dar Água à Libélula',
          body: en
            ? 'Give the water bucket to the dragonfly at the pier [E]. Without water, she cannot run or fly faster.'
            : 'Dê o balde de água à libélula no cais [E]. Sem água, ela não consegue correr ou voar mais rápido.',
          rewardHint: null,
          readyToSleep: false,
          targetOrderId: restriction.targetOrderId,
          orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
        };
      }

      const wellHeading =
        input.wellBucketState === 'bottom_water'
          ? en
            ? 'Pull Up Water Bucket'
            : 'Puxar Balde do Poço'
          : input.wellBucketState === 'top_full'
          ? en
            ? 'Take Water Bucket'
            : 'Pegar Balde com Água'
          : input.wellBucketState === 'in_hand_empty'
          ? en
            ? 'Refill Bucket at Well'
            : 'Encher Balde no Poço'
          : en
          ? 'Draw Well Water'
          : 'Tirar Água do Poço';

      const wellBody =
        input.wellBucketState === 'bottom_water'
          ? en
            ? 'Crank the Well [E] to pull up the full water bucket for your dragonfly.'
            : 'Puxe a manivela do Poço [E] para subir o balde cheio para a libélula.'
          : input.wellBucketState === 'top_full'
          ? en
            ? 'Pick up the full water bucket at the Well [E] for your dragonfly.'
            : 'Pegue o balde cheio no Poço [E] para levar até a libélula.'
          : input.wellBucketState === 'in_hand_empty'
          ? en
            ? 'Place the empty bucket on the Well [E] to draw fresh water.'
            : 'Devolva o balde vazio ao Poço [E] para tirar água fresca.'
          : en
          ? 'Lower the bucket in the Well [E] beside the cabin to draw water for your dragonfly.'
          : 'Use o Poço [E] ao lado da cabana para tirar água para a libélula.';

      return {
        tutorialDay: 2,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 5,
        totalSteps: TOTAL,
        stepId: 'd2_draw_well_water',
        dayLabel,
        heading: wellHeading,
        body: wellBody,
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    if (input.wellBucketState === 'in_hand_empty') {
      return {
        tutorialDay: 2,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 6,
        totalSteps: TOTAL,
        stepId: 'd2_return_bucket',
        dayLabel,
        heading: en ? 'Return Bucket to Well' : 'Devolver Balde ao Poço',
        body: en
          ? 'Return the empty bucket to the Well [E] to free your hands.'
          : 'Devolva o balde vazio ao Poço [E] para liberar suas mãos.',
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 7,
      totalSteps: TOTAL,
      stepId: 'd2_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'Rest on the bed [E] until dusk for your Day 2 urgent delivery.'
        : 'Descanse na cama [E] até anoitecer para a entrega urgente do Dia 2.',
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  if (!activeOrder) {
    const orderNum = targetOrder?.orderNumber ?? 4;
    const townName = targetOrder ? getTownName(targetOrder.townId, lang) : getTownName('mushroom_skylight', lang);
    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 8,
      totalSteps: TOTAL,
      stepId: 'd2_accept_urgent',
      dayLabel,
      heading: en ? `Accept Urgent Order #${orderNum}` : `Aceitar Pedido Urgente #${orderNum}`,
      body: en
        ? `At the Order Board [E], accept Urgent Order #${orderNum} for ${townName} (watch the hour deadline).`
        : `No Mural [E], aceite o Pedido Urgente #${orderNum} de ${townName} (atenção ao prazo em horas).`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const boxReady = getTownOrderBoxReady(input, activeOrder);
  const potionName = getPotionName(activeOrder.potionId, lang);
  const formula = formatIngredientList(getPotionIngredients(activeOrder.potionId), lang);

  if (!boxReady) {
    if (getOrderHasBottledPotion(input, activeOrder)) {
      return {
        tutorialDay: 2,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 10,
        totalSteps: TOTAL,
        stepId: 'd2_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Place ${potionName} on the Packing Bench [E] to seal box [4].`
          : `Apoie ${potionName} na Bancada de Embalagem [E] para lacrar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 9,
      totalSteps: TOTAL,
      stepId: 'd2_brew_order',
      dayLabel,
      heading: en ? 'Brew Urgent Potion' : 'Preparar Poção Urgente',
      body: en
        ? `Brew ${potionName} (${formula}) in the lit cauldron and bottle it with an Empty Flask.`
        : `Prepare ${potionName} (${formula}) no caldeirão aceso e engarrafe com um Frasco Vazio.`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  return {
    tutorialDay: 2,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 11,
    totalSteps: TOTAL,
    stepId: 'd2_deliver_urgent',
    dayLabel,
    heading: en ? `Deliver On Time (${townName})` : `Entregar no Prazo (${townName})`,
    body: en
      ? `Fly to ${townName} and deliver box [4] before the urgent deadline runs out!`
      : `Voe para ${townName} e entregue a caixa [4] antes que o prazo urgente acabe!`,
    rewardHint: null,
    readyToSleep: false,
    targetOrderId: restriction.targetOrderId,
    orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
  };
}

function evaluateDay3(
  input: DailyTutorialEvalInput,
  lang: GameLanguage,
  restriction: TutorialOrderRestriction
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 9;
  const dayLabel = formatDayLabel(3, lang);
  const rewardText = formatTutorialDayRewardText(3, lang);
  const flags = input.tutorialProgress.flags;

  const deliveredToday = getDeliveredTodayCount(input);
  if (deliveredToday > 0) {
    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 9,
      totalSteps: TOTAL,
      stepId: 'd3_sleep_finish',
      dayLabel,
      heading: en ? 'Complete Tutorial' : 'Concluir Tutorial',
      body: en
        ? 'Return to the cabin and sleep in bed [E] to finish the tutorial and unlock all orders!'
        : 'Volte à cabana e durma na cama [E] para concluir o tutorial e liberar todos os pedidos!',
      rewardHint: en ? `Final reward: ${rewardText}` : `Recompensa final: ${rewardText}`,
      readyToSleep: true,
      targetOrderId: null,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const targetOrder = getTutorialTargetOrderForDay(3, input.deliveries);
  const activeOrder = getActiveOrder(input, targetOrder);
  const hasAnyBox = Object.values(input.packedBoxes).some((n) => n > 0);
  const isEveningOrLater = isNightPeriod(input.hourFloat);

  if (!isEveningOrLater && !activeOrder && !hasAnyBox) {
    if (!input.dragonflyHydratedToday && !flags.usedWellOrHydrated) {
      return {
        tutorialDay: 3,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 1,
        totalSteps: TOTAL,
        stepId: 'd3_well_hydrate',
        dayLabel,
        heading: en ? 'Hydrate the Dragonfly' : 'Hidratar a Libélula',
        body: en
          ? 'Draw water at the Well [E] with the bucket and pour it for your dragonfly to keep fast flight [Shift].'
          : 'Tire água no Poço [E] com o balde e dê à libélula para manter o voo rápido [Shift].',
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    if (input.polaroidShotsCount <= 0 && !flags.usedPolaroidCamera) {
      return {
        tutorialDay: 3,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 2,
        totalSteps: TOTAL,
        stepId: 'd3_polaroid_bestiary',
        dayLabel,
        heading: en ? 'Stealth & Bestiary Photo' : 'Furtividade e Foto Polaroid',
        body: en
          ? 'Crouch [Ctrl] near creatures or snap a photo with Camera [X] to catalog it in Bestiary [Z].'
          : 'Agache [Ctrl] perto de animais ou tire uma foto com a Câmera [X] para o Bestiário [Z].',
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    if (!flags.inspectedTownCrystals) {
      return {
        tutorialDay: 3,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 3,
        totalSteps: TOTAL,
        stepId: 'd3_town_crystals',
        dayLabel,
        heading: en ? 'Check Reputation Crystals' : 'Ver Cristais das Cidades',
        body: en
          ? 'Press [E] on the 3 crystals under the Order Board to inspect each town reputation.'
          : 'Aperte [E] nos 3 cristais sob o Mural de Pedidos para ver a reputação das cidades.',
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 4,
      totalSteps: TOTAL,
      stepId: 'd3_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'Rest on the bed [E] until dusk for the final tutorial shift (watch out for night monsters!).'
        : 'Descanse na cama [E] até anoitecer para o último turno (cuidado com monstros à noite!).',
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  if (!activeOrder) {
    const orderNum = targetOrder?.orderNumber ?? 7;
    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 5,
      totalSteps: TOTAL,
      stepId: 'd3_accept_order',
      dayLabel,
      heading: en ? `Accept Order #${orderNum}` : `Aceitar Pedido #${orderNum}`,
      body: en
        ? `Accept Order #${orderNum} on the Board [E] and check Order List [2] or Map [3] anytime.`
        : `Aceite o Pedido #${orderNum} no Mural [E] e confira a Lista [2] ou o Mapa [3] quando quiser.`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const potionName = getPotionName(activeOrder.potionId, lang);
  const formula = formatIngredientList(getPotionIngredients(activeOrder.potionId), lang);
  const boxReady = getTownOrderBoxReady(input, activeOrder);

  if (!boxReady) {
    if (getOrderHasBottledPotion(input, activeOrder)) {
      return {
        tutorialDay: 3,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 7,
        totalSteps: TOTAL,
        stepId: 'd3_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Seal ${potionName} on the Packing Bench [E] to prepare box [4].`
          : `Lacre ${potionName} na Bancada de Embalagem [E] para preparar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
        targetOrderId: restriction.targetOrderId,
        orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
      };
    }

    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 6,
      totalSteps: TOTAL,
      stepId: 'd3_brew_order',
      dayLabel,
      heading: en ? 'Brew the Potion' : 'Preparar a Poção',
      body: en
        ? `Check Recipe Book [Q], brew ${potionName} (${formula}) in the cauldron, and bottle it.`
        : `Confira o Livro [Q], prepare ${potionName} (${formula}) no caldeirão e engarrafe.`,
      rewardHint: null,
      readyToSleep: false,
      targetOrderId: restriction.targetOrderId,
      orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  return {
    tutorialDay: 3,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 8,
    totalSteps: TOTAL,
    stepId: 'd3_deliver_order',
    dayLabel,
    heading: en ? `Deliver in ${townName}` : `Entregar em ${townName}`,
    body: en
      ? `Fly to ${townName} and deliver box [4].`
      : `Voe para ${townName} e entregue a caixa [4].`,
    rewardHint: null,
    readyToSleep: false,
    targetOrderId: restriction.targetOrderId,
    orderRestrictionReason: en ? restriction.reasonEn : restriction.reasonPt,
  };
}

export function evaluateDailyTutorialState(
  input: DailyTutorialEvalInput,
  lang: GameLanguage = 'pt-BR'
): DailyTutorialHudView | null {
  if (!isTutorialActiveForDay(input.day, input.tutorialProgress)) return null;

  const restriction = getTutorialOrderRestriction({
    day: input.day,
    tutorialProgress: input.tutorialProgress,
    deliveries: input.deliveries,
    deliveredTodayCount: input.deliveredTodayCount,
    orderHistory: input.orderHistory,
    lanternLevel: input.lanternLevel,
  });

  switch (input.day as TutorialDayNumber) {
    case 1:
      return evaluateDay1(input, lang, restriction);
    case 2:
      return evaluateDay2(input, lang, restriction);
    case 3:
      return evaluateDay3(input, lang, restriction);
  }
}
