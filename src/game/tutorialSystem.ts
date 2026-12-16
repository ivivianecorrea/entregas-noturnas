import {
  INGREDIENT_NAMES,
  TUTORIAL_COMPLETION_COIN_REWARD,
  evaluateCauldronMix,
  getPotionIngredients,
} from './alchemy';
import { getIngredientName, getPotionName, getTownName, type GameLanguage } from './i18n';
import { TOWN_CENTER_BY_ID } from './townLayout';
import type {
  DeliveryOrder,
  GardenBedStatus,
  IngredientId,
  IngredientInventory,
  PackedBoxInventory,
  PotionId,
  PotionInventory,
  SpecialConsumables,
  TownId,
} from './types';

export const TUTORIAL_MAX_DAYS = 7;

export type TutorialDayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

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
    coins: TUTORIAL_COMPLETION_COIN_REWARD, // 20 bark coins
    consumables: {
      sprintTonics: 1,
    },
    ingredients: {},
  },
  2: {
    day: 2,
    coins: 10,
    consumables: {
      sprintTonics: 1,
    },
    ingredients: {
      flor_orvalho: 2,
    },
  },
  3: {
    day: 3,
    coins: 10,
    consumables: {
      soundFlasks: 1,
      fairySweets: 1,
    },
    ingredients: {},
  },
  4: {
    day: 4,
    coins: 10,
    consumables: {
      polaroidFilmCartridges: 1,
    },
    ingredients: {},
  },
  5: {
    day: 5,
    coins: 15,
    consumables: {
      sprintTonics: 1,
    },
    ingredients: {
      cogumelo_vidro: 2,
    },
  },
  6: {
    day: 6,
    coins: 15,
    consumables: {
      hotTeas: 1,
      warmElixirs: 1,
    },
    ingredients: {},
  },
  7: {
    day: 7,
    coins: 20,
    consumables: {
      sprintTonics: 1,
      warmElixirs: 1,
      polaroidFilmCartridges: 1,
    },
    ingredients: {},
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
  polaroidShotsCount: number;
  playerX: number;
  playerZ: number;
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
    // Backwards-compatible migration for older saves created before the 7-day tutorial existed
    const day = typeof fallback?.day === 'number' ? Math.max(1, Math.floor(fallback.day)) : 1;
    if (fallback?.tutorialCompleted) {
      if (day > TUTORIAL_MAX_DAYS) {
        base.completedDays = [1, 2, 3, 4, 5, 6, 7];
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
  return (
    day === 1 ||
    day === 2 ||
    day === 3 ||
    day === 4 ||
    day === 5 ||
    day === 6 ||
    day === 7
  );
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

function getActiveOrder(input: DailyTutorialEvalInput): DeliveryOrder | null {
  if (!input.activeContractOrderId) return null;
  return (
    input.deliveries.find(
      (d) => d.id === input.activeContractOrderId && !d.delivered
    ) ?? null
  );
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
    ? `Tutorial · Day ${day}/${TUTORIAL_MAX_DAYS}`
    : `Tutorial · Dia ${day}/${TUTORIAL_MAX_DAYS}`;
}

function evaluateDay1(
  input: DailyTutorialEvalInput,
  lang: GameLanguage
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 13;
  const dayLabel = formatDayLabel(1, lang);
  const rewardText = formatTutorialDayRewardText(1, lang);
  const flags = input.tutorialProgress.flags;

  const deliveredToday = input.deliveries.filter((d) => d.delivered).length;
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
        ? 'Return to the cabin (a safe zone where monsters stop chasing) and sleep in bed [E] to finish Day 1.'
        : 'Volte à cabana (zona segura onde monstros não perseguem) e durma na cama [E] para encerrar o Dia 1.',
      rewardHint: en ? `Day 1 reward: ${rewardText}` : `Recompensa Dia 1: ${rewardText}`,
      readyToSleep: true,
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
        ? 'Pick up the Camera, Bestiary [Z], and Recipe Book [Q] on the desk. Press a book key once to hold it, and again to open.'
        : 'Pegue a Câmera, o Bestiário [Z] e o Livro de Receitas [Q] na escrivaninha. Aperte 1x para segurar o livro e outra para abrir.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const targetOrder = input.deliveries[0] ?? null;
  const targetPotionId: PotionId = targetOrder?.potionId ?? 'elixir_orvalho';
  const targetIngredients = getPotionIngredients(targetPotionId);
  const targetOrderNum = targetOrder?.orderNumber ?? 1;
  const targetPotionName = getPotionName(targetPotionId, lang);
  const targetTownName = targetOrder ? getTownName(targetOrder.townId, lang) : '';

  const activeOrder = getActiveOrder(input);
  const hasAnyBox = Object.values(input.packedBoxes).some((n) => n > 0);
  const isEveningOrLater = input.hourFloat >= 19.0;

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
          ? 'Feed or light the hearth under the cauldron [E] with sticks (found around the cabin and in the wood shed).'
          : 'Acenda ou alimente a lareira sob o caldeirão [E] com gravetos (há gravetos ao redor da cabana e no barracão).',
        rewardHint: null,
        readyToSleep: false,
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
        ? 'Rest on the bed [E] to advance time until dusk so the night orders are ready.'
        : 'Descanse na cama [E] para avançar o tempo até o anoitecer e iniciar as entregas.',
      rewardHint: null,
      readyToSleep: false,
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
        ? `At the Order Board, accept Order #${targetOrderNum} (${targetPotionName} — ${targetTownName}), which uses ${exactIngsText}.`
        : `No Mural de Pedidos, aceite o Pedido #${targetOrderNum} (${targetPotionName} — ${targetTownName}), que usa ${exactIngsText}.`,
      rewardHint: null,
      readyToSleep: false,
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
          : 'Pegue a Capa de Chuva no cabideiro ao lado da porta [E] para se proteger da chuva noturna.',
        rewardHint: null,
        readyToSleep: false,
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
          : 'Abra a Mochila [1] e vista a Capa de Chuva para não pegar resfriado durante o voo.',
        rewardHint: null,
        readyToSleep: false,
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
          : `Encontre ${houseText} pela placa e entregue a caixa [4] ao morador na rua ou batendo à porta.`,
        rewardHint: null,
        readyToSleep: false,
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
        : `Apoie ${potionName} na Bancada de Embalagem [E] para lacrar a caixa de entrega [4].`,
      rewardHint: null,
      readyToSleep: false,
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
  };
}

function evaluateDay2(
  input: DailyTutorialEvalInput,
  lang: GameLanguage
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 8;
  const dayLabel = formatDayLabel(2, lang);
  const rewardText = formatTutorialDayRewardText(2, lang);
  const flags = input.tutorialProgress.flags;

  const deliveredToday = input.deliveries.filter((d) => d.delivered).length;
  if (deliveredToday > 0) {
    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 8,
      totalSteps: TOTAL,
      stepId: 'd2_sleep_finish',
      dayLabel,
      heading: en ? 'Sleep in the Cabin' : 'Dormir na Cabana',
      body: en
        ? 'Return to the cabin and sleep in bed [E] to finish Day 2. Pending orders get stamped X when you sleep.'
        : 'Volte à cabana e durma na cama [E] para encerrar o Dia 2. Dormir com pedido pendente carimba X e falha.',
      rewardHint: en ? `Day 2 reward: ${rewardText}` : `Recompensa Dia 2: ${rewardText}`,
      readyToSleep: true,
    };
  }

  const activeOrder = getActiveOrder(input);
  const hasAnyBox = Object.values(input.packedBoxes).some((n) => n > 0);
  const isEveningOrLater = input.hourFloat >= 19.0;

  if (!isEveningOrLater && !activeOrder && !hasAnyBox) {
    const anyBedTended =
      flags.plantedOrWateredBed ||
      input.gardenBeds.some((b) => b.watered);
    if (!anyBedTended) {
      return {
        tutorialDay: 2,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 1,
        totalSteps: TOTAL,
        stepId: 'd2_garden_beds',
        dayLabel,
        heading: en ? 'Tend a Garden Bed' : 'Cuidar de um Canteiro',
        body: en
          ? 'Use the Watering Can [5] to plant or water in one of your 2 starter beds (up to 6 beds can be unlocked).'
          : 'Use o Regador [5] para plantar ou regar em um dos 2 canteiros iniciais (até 6 podem ser liberados).',
        rewardHint: null,
        readyToSleep: false,
      };
    }

    if (!input.dragonflyHydratedToday && !flags.usedWellOrHydrated) {
      return {
        tutorialDay: 2,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 2,
        totalSteps: TOTAL,
        stepId: 'd2_well_hydrate',
        dayLabel,
        heading: en ? 'Hydrate the Dragonfly' : 'Hidratar a Libélula',
        body: en
          ? 'Draw water at the Well [E] and give it to your dragonfly so it keeps fast flight [Shift] and ground running.'
          : 'Tire água no Poço [E] com o balde e dê para a libélula manter o voo rápido [Shift] e a corrida no chão.',
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 3,
      totalSteps: TOTAL,
      stepId: 'd2_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'Rest on the bed [E] to advance time until dusk for Day 2 deliveries.'
        : 'Descanse na cama [E] para avançar o tempo até o anoitecer do Dia 2.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  if (!activeOrder) {
    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 4,
      totalSteps: TOTAL,
      stepId: 'd2_accept_urgent',
      dayLabel,
      heading: en ? 'Accept an Order' : 'Aceitar Pedido',
      body: en
        ? 'Accept a contract on the Order Board [E]. From Day 2 on, red-stamped urgent orders have an hour deadline.'
        : 'Aceite um contrato no Mural [E]. A partir do Dia 2 surgem pedidos urgentes com carimbo vermelho e prazo em horas.',
      rewardHint: null,
      readyToSleep: false,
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
        stepNumber: 6,
        totalSteps: TOTAL,
        stepId: 'd2_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Place ${potionName} on the Packing Bench [E] to seal box [4].`
          : `Apoie ${potionName} na Bancada de Embalagem [E] para lacrar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 2,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 5,
      totalSteps: TOTAL,
      stepId: 'd2_brew_order',
      dayLabel,
      heading: en ? 'Brew & Bottle Potion' : 'Preparar a Poção',
      body: en
        ? `Brew ${potionName} (${formula}) in the lit cauldron and bottle it with an Empty Flask.`
        : `Prepare ${potionName} (${formula}) no caldeirão aceso e engarrafe com um Frasco Vazio.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  return {
    tutorialDay: 2,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 7,
    totalSteps: TOTAL,
    stepId: 'd2_deliver_urgent',
    dayLabel,
    heading: en ? `Deliver On Time (${townName})` : `Entregar no Prazo (${townName})`,
    body: en
      ? `Fly to ${townName} and deliver box [4] before the deadline expires — late orders get stamped X and lower reputation.`
      : `Voe para ${townName} e entregue a caixa [4] antes do prazo acabar — atrasos carimbam X e baixam a reputação.`,
    rewardHint: null,
    readyToSleep: false,
  };
}

function evaluateDay3(
  input: DailyTutorialEvalInput,
  lang: GameLanguage
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 7;
  const dayLabel = formatDayLabel(3, lang);
  const rewardText = formatTutorialDayRewardText(3, lang);

  const deliveredToday = input.deliveries.filter((d) => d.delivered).length;
  if (deliveredToday > 0) {
    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 7,
      totalSteps: TOTAL,
      stepId: 'd3_sleep_finish',
      dayLabel,
      heading: en ? 'Sleep in the Cabin' : 'Dormir na Cabana',
      body: en
        ? 'Return to the cabin safe zone (chasing monsters retreat into the woods) and sleep in bed [E] to finish Day 3.'
        : 'Volte à zona segura da cabana (monstros recuam para a mata) e durma na cama [E] para encerrar o Dia 3.',
      rewardHint: en ? `Day 3 reward: ${rewardText}` : `Recompensa Dia 3: ${rewardText}`,
      readyToSleep: true,
    };
  }

  const activeOrder = getActiveOrder(input);
  const boxReady = getTownOrderBoxReady(input, activeOrder);
  const isEveningOrLater = input.hourFloat >= 19.0;

  if (!isEveningOrLater && !activeOrder && !boxReady) {
    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 1,
      totalSteps: TOTAL,
      stepId: 'd3_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Aguardar o Anoitecer',
      body: en
        ? 'From Night 3 on, real monsters prowl the forest. Rest on the bed [E] when you are ready for dusk.'
        : 'A partir da Noite 3, monstros reais rondam a mata. Descanse na cama [E] quando estiver pronto para anoitecer.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  if (!activeOrder) {
    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 2,
      totalSteps: TOTAL,
      stepId: 'd3_accept_order',
      dayLabel,
      heading: en ? 'Accept Night Order' : 'Aceitar Pedido Noturno',
      body: en
        ? 'Accept an order on the Board [E]. Top up lantern oil at the Solar Oil Barrel outside if needed.'
        : 'Aceite um pedido no Mural [E]. Confira o Barril de Óleo Solar lá fora se o lampião estiver baixo.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const potionName = getPotionName(activeOrder.potionId, lang);
  const formula = formatIngredientList(getPotionIngredients(activeOrder.potionId), lang);

  if (!boxReady) {
    if (getOrderHasBottledPotion(input, activeOrder)) {
      return {
        tutorialDay: 3,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 4,
        totalSteps: TOTAL,
        stepId: 'd3_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Seal ${potionName} on the Packing Bench [E] to prepare box [4].`
          : `Lacre ${potionName} na Bancada de Embalagem [E] para preparar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 3,
      totalSteps: TOTAL,
      stepId: 'd3_brew_order',
      dayLabel,
      heading: en ? 'Brew the Potion' : 'Preparar a Poção',
      body: en
        ? `Brew ${potionName} (${formula}) in the lit cauldron and bottle it with an Empty Flask.`
        : `Prepare ${potionName} (${formula}) no caldeirão aceso e engarrafe com um Frasco Vazio.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  if (isNearTown(activeOrder.townId, input.playerX, input.playerZ)) {
    return {
      tutorialDay: 3,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 6,
      totalSteps: TOTAL,
      stepId: 'd3_safe_deliver',
      dayLabel,
      heading: en ? `Deliver in ${townName}` : `Entregar em ${townName}`,
      body: en
        ? `Deliver box [4] in ${townName}. If chased on your way back, retreat straight to the cabin safe zone.`
        : `Entregue a caixa [4] em ${townName}. Se for perseguido na volta, recue direto para a zona segura da cabana.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  return {
    tutorialDay: 3,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 5,
    totalSteps: TOTAL,
    stepId: 'd3_night_survival',
    dayLabel,
    heading: en ? 'Fly & Evade Monsters' : 'Voar e Evitar Monstros',
    body: en
      ? `Fly to ${townName}. If spotted, crouch [Ctrl] or use Sound Flask [G], Fairy Sweet [T], or Tonic [K].`
      : `Voe até ${townName}. Se um monstro avistar você, agache [Ctrl] ou use Frasco de Som [G], Doce [T] ou Tônico [K].`,
    rewardHint: null,
    readyToSleep: false,
  };
}

function evaluateDay4(
  input: DailyTutorialEvalInput,
  lang: GameLanguage
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 7;
  const dayLabel = formatDayLabel(4, lang);
  const rewardText = formatTutorialDayRewardText(4, lang);
  const flags = input.tutorialProgress.flags;

  const deliveredToday = input.deliveries.filter((d) => d.delivered).length;
  if (deliveredToday > 0) {
    return {
      tutorialDay: 4,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 7,
      totalSteps: TOTAL,
      stepId: 'd4_sleep_finish',
      dayLabel,
      heading: en ? 'Sleep in the Cabin' : 'Dormir na Cabana',
      body: en
        ? 'Return to the cabin (check your snapshots on the Photo Wall) and sleep in bed [E] to finish Day 4.'
        : 'Volte à cabana (veja suas fotos no Mural de Fotos) e durma na cama [E] para encerrar o Dia 4.',
      rewardHint: en ? `Day 4 reward: ${rewardText}` : `Recompensa Dia 4: ${rewardText}`,
      readyToSleep: true,
    };
  }

  const activeOrder = getActiveOrder(input);
  const boxReady = getTownOrderBoxReady(input, activeOrder);
  const isEveningOrLater = input.hourFloat >= 19.0;

  if (!isEveningOrLater && !activeOrder && !boxReady) {
    if (input.polaroidShotsCount <= 0 && !flags.usedPolaroidCamera) {
      return {
        tutorialDay: 4,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 1,
        totalSteps: TOTAL,
        stepId: 'd4_polaroid_shoot',
        dayLabel,
        heading: en ? 'Take a Polaroid Photo' : 'Tirar uma Foto Polaroid',
        body: en
          ? 'Equip Camera [X], aim with Right-click, and snap a creature or landmark to log it in the Bestiary [Z].'
          : 'Equipe a Câmera [X], mire com Botão Direito e fotografe fauna ou paisagens para registrar no Bestiário [Z].',
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 4,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 2,
      totalSteps: TOTAL,
      stepId: 'd4_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'Each film holds 10 poses (reload [R], store spares on the Shelf). Rest on the bed [E] until dusk.'
        : 'Cada filme rende 10 poses (recarregue [R] e guarde extras na Estante). Descanse na cama [E] até anoitecer.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  if (!activeOrder) {
    return {
      tutorialDay: 4,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 3,
      totalSteps: TOTAL,
      stepId: 'd4_accept_order',
      dayLabel,
      heading: en ? 'Accept Night Order' : 'Aceitar Pedido',
      body: en
        ? 'Accept a contract on the Order Board [E] — rarer 3-ingredient recipes can now appear.'
        : 'Aceite um contrato no Mural de Pedidos [E] — receitas mais raras de 3 ingredientes já podem surgir.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const potionName = getPotionName(activeOrder.potionId, lang);
  const formula = formatIngredientList(getPotionIngredients(activeOrder.potionId), lang);

  if (!boxReady) {
    if (getOrderHasBottledPotion(input, activeOrder)) {
      return {
        tutorialDay: 4,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 5,
        totalSteps: TOTAL,
        stepId: 'd4_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Place ${potionName} on the Packing Bench [E] to seal box [4].`
          : `Apoie ${potionName} na Bancada de Embalagem [E] para lacrar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 4,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 4,
      totalSteps: TOTAL,
      stepId: 'd4_brew_order',
      dayLabel,
      heading: en ? 'Brew the Potion' : 'Preparar a Poção',
      body: en
        ? `Brew ${potionName} (${formula}) in the lit cauldron (Recipe Book [Q]) and bottle it with an Empty Flask.`
        : `Prepare ${potionName} (${formula}) no caldeirão aceso (Livro [Q]) e engarrafe com um Frasco Vazio.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  return {
    tutorialDay: 4,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 6,
    totalSteps: TOTAL,
    stepId: 'd4_deliver',
    dayLabel,
    heading: en ? `Deliver in ${townName}` : `Entregar em ${townName}`,
    body: en
      ? `Fly to ${townName} and deliver box [4]. Keep Camera [X] handy if you spot a rare nocturnal creature.`
      : `Voe para ${townName} e entregue a caixa [4]. Deixe a Câmera [X] à mão se avistar uma criatura noturna rara.`,
    rewardHint: null,
    readyToSleep: false,
  };
}

function evaluateDay5(
  input: DailyTutorialEvalInput,
  lang: GameLanguage
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 9;
  const dayLabel = formatDayLabel(5, lang);
  const rewardText = formatTutorialDayRewardText(5, lang);
  const flags = input.tutorialProgress.flags;

  const deliveredToday = input.deliveries.filter((d) => d.delivered).length;
  if (deliveredToday > 0) {
    return {
      tutorialDay: 5,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 9,
      totalSteps: TOTAL,
      stepId: 'd5_sleep_finish',
      dayLabel,
      heading: en ? 'Sleep in the Cabin' : 'Dormir na Cabana',
      body: en
        ? 'Return safely to the cabin (watch for colossal shadows on the roads at night) and sleep in bed [E].'
        : 'Volte seguro à cabana (cuidado com vultos colossais nas estradas à noite) e durma na cama [E].',
      rewardHint: en ? `Day 5 reward: ${rewardText}` : `Recompensa Dia 5: ${rewardText}`,
      readyToSleep: true,
    };
  }

  const activeOrder = getActiveOrder(input);
  const boxReady = getTownOrderBoxReady(input, activeOrder);
  const isEveningOrLater = input.hourFloat >= 19.0;

  if (!isEveningOrLater && !activeOrder && !boxReady) {
    if (!flags.inspectedTownCrystals) {
      return {
        tutorialDay: 5,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 1,
        totalSteps: TOTAL,
        stepId: 'd5_town_crystals',
        dayLabel,
        heading: en ? 'Inspect Town Crystals' : 'Ver Cristais de Reputação',
        body: en
          ? 'Press [E] on the 3 crystals under the Order Board to see each town’s reputation and payout rate.'
          : 'Aperte [E] nos 3 cristais sob o Mural para ver a reputação e a taxa de pagamento de cada cidade.',
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 5,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 2,
      totalSteps: TOTAL,
      stepId: 'd5_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'Review your delivery History anytime in Order List [2]. Rest on the bed [E] until dusk.'
        : 'Consulte seu Histórico de entregas na Lista [2] quando quiser. Descanse na cama [E] até anoitecer.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  if (!activeOrder) {
    return {
      tutorialDay: 5,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 3,
      totalSteps: TOTAL,
      stepId: 'd5_accept_order',
      dayLabel,
      heading: en ? 'Accept Night Order' : 'Aceitar Pedido',
      body: en
        ? 'Accept a contract on the Order Board [E] for your Night 5 delivery.'
        : 'Aceite um contrato no Mural de Pedidos [E] para a entrega da Noite 5.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const potionName = getPotionName(activeOrder.potionId, lang);
  const formula = formatIngredientList(getPotionIngredients(activeOrder.potionId), lang);

  if (!boxReady) {
    if (getOrderHasBottledPotion(input, activeOrder)) {
      return {
        tutorialDay: 5,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 5,
        totalSteps: TOTAL,
        stepId: 'd5_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Place ${potionName} on the Packing Bench [E] to seal box [4].`
          : `Apoie ${potionName} na Bancada de Embalagem [E] para lacrar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 5,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 4,
      totalSteps: TOTAL,
      stepId: 'd5_brew_order',
      dayLabel,
      heading: en ? 'Brew the Potion' : 'Preparar a Poção',
      body: en
        ? `Brew ${potionName} (${formula}) in the lit cauldron and bottle it with an Empty Flask.`
        : `Prepare ${potionName} (${formula}) no caldeirão aceso e engarrafe com um Frasco Vazio.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  if (isNearTown(activeOrder.townId, input.playerX, input.playerZ)) {
    if (!flags.visitedTownShop) {
      return {
        tutorialDay: 5,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 7,
        totalSteps: TOTAL,
        stepId: 'd5_visit_shop',
        dayLabel,
        heading: en ? `Visit ${townName} Shop` : `Visitar Loja de ${townName}`,
        body: en
          ? `Check the local Shop [E] for upgrades, film, or supplies — buying from a town also raises its reputation.`
          : `Confira a Loja local [E] para melhorias, filmes ou suprimentos — comprar na vila também sobe a reputação.`,
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 5,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 8,
      totalSteps: TOTAL,
      stepId: 'd5_deliver',
      dayLabel,
      heading: en ? `Deliver in ${townName}` : `Entregar em ${townName}`,
      body: en
        ? `Deliver box [4] to the indicated house in ${townName}.`
        : `Entregue a caixa [4] na casa indicada em ${townName}.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  return {
    tutorialDay: 5,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 6,
    totalSteps: TOTAL,
    stepId: 'd5_fly_town',
    dayLabel,
    heading: en ? `Fly to ${townName}` : `Voar para ${townName}`,
    body: en
      ? `Fly to ${townName} with box [4] — stay alert for giant shadows crossing the roads at night.`
      : `Voe para ${townName} com a caixa [4] — fique atento a vultos gigantes cruzando as estradas à noite.`,
    rewardHint: null,
    readyToSleep: false,
  };
}

function evaluateDay6(
  input: DailyTutorialEvalInput,
  lang: GameLanguage
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 7;
  const dayLabel = formatDayLabel(6, lang);
  const rewardText = formatTutorialDayRewardText(6, lang);

  const deliveredToday = input.deliveries.filter((d) => d.delivered).length;
  if (deliveredToday > 0) {
    return {
      tutorialDay: 6,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 7,
      totalSteps: TOTAL,
      stepId: 'd6_sleep_finish',
      dayLabel,
      heading: en ? 'Sleep in Warm Cabin' : 'Dormir na Cabana',
      body: en
        ? 'Return to the cabin and sleep in bed [E] with the hearth lit so you do not wake up with a cold.'
        : 'Volte à cabana e durma na cama [E] com a lareira acesa para não acordar resfriado.',
      rewardHint: en ? `Day 6 reward: ${rewardText}` : `Recompensa Dia 6: ${rewardText}`,
      readyToSleep: true,
    };
  }

  const activeOrder = getActiveOrder(input);
  const boxReady = getTownOrderBoxReady(input, activeOrder);
  const isEveningOrLater = input.hourFloat >= 19.0;

  if (!isEveningOrLater && !activeOrder && !boxReady) {
    if (!input.wearingRaincoat) {
      return {
        tutorialDay: 6,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 1,
        totalSteps: TOTAL,
        stepId: 'd6_wear_raincoat',
        dayLabel,
        heading: en ? 'Equip Raincoat' : 'Vestir Capa de Chuva',
        body: en
          ? 'Rain and cold can cause a cold (lowering health and stamina). Wear your Raincoat in Backpack [1].'
          : 'Chuva e friagem podem causar resfriado (reduzindo vida e fôlego). Vista a Capa de Chuva na Mochila [1].',
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 6,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 2,
      totalSteps: TOTAL,
      stepId: 'd6_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'Keep the hearth warm and rest on the bed [E] until dusk.'
        : 'Mantenha a lareira aquecida e descanse na cama [E] até o anoitecer.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  if (!activeOrder) {
    return {
      tutorialDay: 6,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 3,
      totalSteps: TOTAL,
      stepId: 'd6_accept_order',
      dayLabel,
      heading: en ? 'Accept Night Order' : 'Aceitar Pedido',
      body: en
        ? 'Accept an order on the Board [E]. Drink Hot Tea [H] to cure a cold or Warm Elixir [J] to resist chill.'
        : 'Aceite um pedido no Mural [E]. Tome Chá Quente [H] contra resfriado ou Elixir Térmico [J] contra frio.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const potionName = getPotionName(activeOrder.potionId, lang);
  const formula = formatIngredientList(getPotionIngredients(activeOrder.potionId), lang);

  if (!boxReady) {
    if (getOrderHasBottledPotion(input, activeOrder)) {
      return {
        tutorialDay: 6,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 5,
        totalSteps: TOTAL,
        stepId: 'd6_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Place ${potionName} on the Packing Bench [E] to seal box [4].`
          : `Apoie ${potionName} na Bancada de Embalagem [E] para lacrar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 6,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 4,
      totalSteps: TOTAL,
      stepId: 'd6_brew_order',
      dayLabel,
      heading: en ? 'Brew the Potion' : 'Preparar a Poção',
      body: en
        ? `Brew ${potionName} (${formula}) in the lit cauldron and bottle it with an Empty Flask.`
        : `Prepare ${potionName} (${formula}) no caldeirão aceso e engarrafe com um Frasco Vazio.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  return {
    tutorialDay: 6,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 6,
    totalSteps: TOTAL,
    stepId: 'd6_deliver',
    dayLabel,
    heading: en ? `Deliver in ${townName}` : `Entregar em ${townName}`,
    body: en
      ? `Fly to ${townName} (warm up near lit forest Campfires for brief cold immunity) and deliver box [4].`
      : `Voe para ${townName} (aqueça-se perto de Fogueiras acesas na mata contra o frio) e entregue a caixa [4].`,
    rewardHint: null,
    readyToSleep: false,
  };
}

function evaluateDay7(
  input: DailyTutorialEvalInput,
  lang: GameLanguage
): DailyTutorialHudView {
  const en = lang === 'en';
  const TOTAL = 6;
  const dayLabel = formatDayLabel(7, lang);
  const rewardText = formatTutorialDayRewardText(7, lang);

  const deliveredToday = input.deliveries.filter((d) => d.delivered).length;
  if (deliveredToday > 0) {
    return {
      tutorialDay: 7,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 6,
      totalSteps: TOTAL,
      stepId: 'd7_sleep_finish',
      dayLabel,
      heading: en ? 'Graduate Tutorial' : 'Concluir Tutorial',
      body: en
        ? 'Fly back to the cabin and sleep in bed [E] to complete the 7-day tutorial and claim your final reward!'
        : 'Volte à cabana e durma na cama [E] para concluir os 7 dias de tutorial e receber sua recompensa final!',
      rewardHint: en ? `Day 7 reward: ${rewardText}` : `Recompensa Dia 7: ${rewardText}`,
      readyToSleep: true,
    };
  }

  const activeOrder = getActiveOrder(input);
  const boxReady = getTownOrderBoxReady(input, activeOrder);
  const isEveningOrLater = input.hourFloat >= 19.0;

  if (!isEveningOrLater && !activeOrder && !boxReady) {
    return {
      tutorialDay: 7,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 1,
      totalSteps: TOTAL,
      stepId: 'd7_wait_dusk',
      dayLabel,
      heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
      body: en
        ? 'The Rear Rack lets you carry extra boxes [4] and fragile orders need Sturdy Seals. Rest on the bed [E] until dusk.'
        : 'O Bagageiro leva caixas extras [4] e pedidos frágeis pedem Lacre Resistente. Descanse na cama [E] até anoitecer.',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  if (!activeOrder) {
    return {
      tutorialDay: 7,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 2,
      totalSteps: TOTAL,
      stepId: 'd7_accept_order',
      dayLabel,
      heading: en ? 'Accept Final Order' : 'Aceitar Pedido Final',
      body: en
        ? 'Accept your final shift contract on the Board [E] and verify its house number in Order List [2].'
        : 'Aceite seu contrato final no Mural [E] e confira o número da casa na Lista [2].',
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const potionName = getPotionName(activeOrder.potionId, lang);
  const formula = formatIngredientList(getPotionIngredients(activeOrder.potionId), lang);

  if (!boxReady) {
    if (getOrderHasBottledPotion(input, activeOrder)) {
      return {
        tutorialDay: 7,
        totalDays: TUTORIAL_MAX_DAYS,
        stepNumber: 4,
        totalSteps: TOTAL,
        stepId: 'd7_pack_order',
        dayLabel,
        heading: en ? 'Seal Delivery Box' : 'Lacrar Caixa',
        body: en
          ? `Seal ${potionName} on the Packing Bench [E] to prepare box [4].`
          : `Lacre ${potionName} na Bancada de Embalagem [E] para preparar a caixa [4].`,
        rewardHint: null,
        readyToSleep: false,
      };
    }

    return {
      tutorialDay: 7,
      totalDays: TUTORIAL_MAX_DAYS,
      stepNumber: 3,
      totalSteps: TOTAL,
      stepId: 'd7_brew_order',
      dayLabel,
      heading: en ? 'Brew the Potion' : 'Preparar a Poção',
      body: en
        ? `Brew ${potionName} (${formula}) in the lit cauldron and bottle it with an Empty Flask.`
        : `Prepare ${potionName} (${formula}) no caldeirão aceso e engarrafe com um Frasco Vazio.`,
      rewardHint: null,
      readyToSleep: false,
    };
  }

  const townName = getTownName(activeOrder.townId, lang);
  const houseText = activeOrder.houseNumber
    ? en
      ? `House #${activeOrder.houseNumber}`
      : `Casa Nº ${activeOrder.houseNumber}`
    : townName;

  return {
    tutorialDay: 7,
    totalDays: TUTORIAL_MAX_DAYS,
    stepNumber: 5,
    totalSteps: TOTAL,
    stepId: 'd7_deliver_right',
    dayLabel,
    heading: en ? `Deliver at ${houseText}` : `Entregar na ${houseText}`,
    body: en
      ? `Fly to ${townName} and hand the matching box [4] at ${houseText} to finish your final shift.`
      : `Voe para ${townName} e entregue a caixa [4] exata na ${houseText} para fechar o turno final.`,
    rewardHint: null,
    readyToSleep: false,
  };
}

export function evaluateDailyTutorialState(
  input: DailyTutorialEvalInput,
  lang: GameLanguage = 'pt-BR'
): DailyTutorialHudView | null {
  if (!isTutorialDayNumber(input.day)) return null;
  if (input.tutorialProgress.completedDays.includes(input.day)) return null;

  switch (input.day) {
    case 1:
      return evaluateDay1(input, lang);
    case 2:
      return evaluateDay2(input, lang);
    case 3:
      return evaluateDay3(input, lang);
    case 4:
      return evaluateDay4(input, lang);
    case 5:
      return evaluateDay5(input, lang);
    case 6:
      return evaluateDay6(input, lang);
    case 7:
      return evaluateDay7(input, lang);
  }
}
