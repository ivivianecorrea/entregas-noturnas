import {
  getIngredientName,
  getOrderObjectiveText,
  getOrderTagLabel,
  getPotionName,
  getRecipeDisplay,
  getTownName,
  type GameLanguage,
} from './i18n';
import { formatClock, isNightPeriod } from './timeCycle';
import {
  getDeliverySpotById,
  TOWN_A,
  TOWN_B,
  TOWN_C,
  TOWN_CENTER_BY_ID,
  TOWN_DELIVERY_SPOTS,
  TOWN_NAMES,
} from './townLayout';
export { TOWN_A, TOWN_B, TOWN_C, TOWN_NAMES };
import type {
  CarriedParcel,
  DeliveryOrder,
  HudSnapshot,
  IngredientId,
  IngredientInventory,
  OrderTag,
  PackedBoxInventory,
  PlantIngredientId,
  PlantSeedInventory,
  PotionId,
  PotionInventory,
  RecipeId,
  ShelfSlotItem,
  TownId,
} from './types';

export interface IngredientMeta {
  id: IngredientId;
  name: string;
  shortHint: string;
  accentHex: string;
}

// Todas as 6 espécies plantáveis nos canteiros (3 ervas base + 3 flores de bioma)
export const PLANT_IDS: PlantIngredientId[] = [
  'flor_orvalho',
  'cogumelo_vidro',
  'folha_cinza',
  'flor_campo',
  'flor_floresta',
  'flor_agua',
];

export const INGREDIENT_LIST: IngredientMeta[] = [
  {
    id: 'flor_orvalho',
    name: 'Flor-de-Orvalho',
    shortHint: 'Canteiro azulado / Floresta',
    accentHex: '#68d8ff',
  },
  {
    id: 'cogumelo_vidro',
    name: 'Cogumelo Vidro',
    shortHint: 'Canteiro violeta / Floresta',
    accentHex: '#b97cff',
  },
  {
    id: 'folha_cinza',
    name: 'Folha de Cinza',
    shortHint: 'Canteiro prateado / Floresta',
    accentHex: '#a4d4b4',
  },
  {
    id: 'flor_campo',
    name: 'Flor do Campo',
    shortHint: 'Campos abertos / Canteiro',
    accentHex: '#ffd966',
  },
  {
    id: 'flor_floresta',
    name: 'Orquídea da Mata',
    shortHint: 'Clareiras da mata / Canteiro',
    accentHex: '#e67be0',
  },
  {
    id: 'flor_agua',
    name: "Lótus d'Água",
    shortHint: 'Lagos e margens / Canteiro',
    accentHex: '#ff9ec9',
  },
  {
    id: 'fruta_silvestre',
    name: 'Fruta de Árvore',
    shortHint: 'Sacuda árvores frutíferas',
    accentHex: '#ff5c6c',
  },
  {
    id: 'frutinha_arbusto',
    name: 'Frutinha de Arbusto',
    shortHint: 'Arbustos frutíferos na floresta',
    accentHex: '#cf66db',
  },
  {
    id: 'oleo_luminoso',
    name: 'Óleo Luminoso',
    shortHint: 'Besouro-Lanterna / Raposa',
    accentHex: '#ffb347',
  },
  {
    id: 'resina',
    name: 'Resina de Musgo',
    shortHint: 'Sapo-da-Floresta',
    accentHex: '#7ad975',
  },
  {
    id: 'pena_coruja',
    name: 'Pena de Coruja',
    shortHint: 'Coruja-do-Bosque',
    accentHex: '#c8b8db',
  },
  {
    id: 'asa_morcego',
    name: 'Asa de Morcego',
    shortHint: 'Morcegos noturnos na mata',
    accentHex: '#9d86c4',
  },
  {
    id: 'esporo_dourado',
    name: 'Esporo Dourado',
    shortHint: 'Raro · Clarabóia dos Cogumelos',
    accentHex: '#ffd966',
  },
  {
    id: 'lagrima_espelho',
    name: 'Lágrima do Espelho',
    shortHint: "Raro · Ponte do Espelho d'Água",
    accentHex: '#94d9ff',
  },
  {
    id: 'seiva_salgueiro',
    name: 'Seiva de Salgueiro',
    shortHint: 'Raro · Raiz Oca do Salgueiro',
    accentHex: '#e68c5c',
  },
];

export const INGREDIENT_NAMES: Record<IngredientId, string> = {
  flor_orvalho: 'Flor-de-Orvalho',
  cogumelo_vidro: 'Cogumelo Vidro',
  folha_cinza: 'Folha de Cinza',
  flor_campo: 'Flor do Campo',
  flor_floresta: 'Orquídea da Mata',
  flor_agua: "Lótus d'Água",
  fruta_silvestre: 'Fruta de Árvore',
  frutinha_arbusto: 'Frutinha de Arbusto',
  oleo_luminoso: 'Óleo Luminoso',
  resina: 'Resina de Musgo',
  pena_coruja: 'Pena de Coruja',
  asa_morcego: 'Asa de Morcego',
  esporo_dourado: 'Esporo Dourado',
  lagrima_espelho: 'Lágrima do Espelho',
  seiva_salgueiro: 'Seiva de Salgueiro',
};

export const SIMPLE_POTION_IDS: readonly PotionId[] = [
  'elixir_orvalho',
  'tonico_nevoa',
  'essencia_cinzas',
];

export const COMPLEX_POTION_IDS: readonly PotionId[] = [
  'nectar_campestre',
  'infusao_silvestre',
  'filtro_lacustre',
  'elixir_crepusculo',
  'soro_asa_noturna',
  'orvalho_lunar',
  'elixir_asa_dourada',
];

export const ALL_POTION_IDS: readonly PotionId[] = [
  ...SIMPLE_POTION_IDS,
  ...COMPLEX_POTION_IDS,
];

export function isComplexPotion(potionId: PotionId): boolean {
  return (COMPLEX_POTION_IDS as readonly string[]).includes(potionId);
}

export const POTION_NAMES: Record<PotionId, string> = {
  elixir_orvalho: 'Elixir de Orvalho',
  tonico_nevoa: 'Tônico de Névoa',
  essencia_cinzas: 'Essência de Cinzas',
  nectar_campestre: 'Néctar Campestre',
  infusao_silvestre: 'Infusão Silvestre',
  filtro_lacustre: 'Filtro Lacustre',
  elixir_crepusculo: 'Elixir do Crepúsculo',
  soro_asa_noturna: 'Soro de Asa Noturna',
  orvalho_lunar: 'Orvalho Lunar',
  elixir_asa_dourada: 'Elixir Asa-Dourada',
};

export const POTION_RECIPES: Record<PotionId, IngredientId[]> = {
  elixir_orvalho: ['flor_orvalho', 'cogumelo_vidro'],
  tonico_nevoa: ['cogumelo_vidro', 'folha_cinza'],
  essencia_cinzas: ['flor_orvalho', 'folha_cinza'],
  // Receitas complexas (3 ingredientes: flores de bioma, frutas e materiais animais incl. Asa de Morcego)
  nectar_campestre: ['flor_campo', 'frutinha_arbusto', 'resina'],
  infusao_silvestre: ['flor_floresta', 'fruta_silvestre', 'pena_coruja'],
  filtro_lacustre: ['flor_agua', 'flor_orvalho', 'resina'],
  elixir_crepusculo: ['flor_floresta', 'fruta_silvestre', 'oleo_luminoso'],
  soro_asa_noturna: ['asa_morcego', 'flor_floresta', 'flor_orvalho'],
  orvalho_lunar: ['asa_morcego', 'flor_agua', 'resina'],
  elixir_asa_dourada: ['flor_campo', 'pena_coruja', 'oleo_luminoso'],
};

export function getPotionIngredients(potionId: PotionId): IngredientId[] {
  return POTION_RECIPES[potionId] ?? POTION_RECIPES.elixir_orvalho;
}

export interface DeliveryHudStatus {
  state: 0 | 1 | 2 | 3 | 4;
  contractLine: string;
  stepLine: string;
}

export function getOrderRequiredCount(
  order?: Pick<DeliveryOrder, 'requiredCount'> | null
): number {
  return Math.max(1, Math.min(2, Math.floor(order?.requiredCount ?? 1)));
}

export function getOrderBoxScaleFactor(potionCount = 1): number {
  return potionCount >= 2 ? 1.34 : 1.0;
}

export const DEFAULT_URGENT_DEADLINE_HOURS = 3;

export function getOrderUrgentDeadlineHours(
  order?: (Pick<DeliveryOrder, 'tag'> &
    Partial<Pick<DeliveryOrder, 'urgentDeadlineHours' | 'requiredCount' | 'potionId'>>) | null
): number | null {
  if (!order || order.tag !== 'entrega urgente') return null;
  if (
    typeof order.urgentDeadlineHours === 'number' &&
    Number.isFinite(order.urgentDeadlineHours)
  ) {
    return Math.max(1, Math.min(6, Math.floor(order.urgentDeadlineHours)));
  }
  return DEFAULT_URGENT_DEADLINE_HOURS;
}

export function formatOrderUrgentDeadlineText(
  hours: number,
  lang: GameLanguage = 'pt-BR'
): string {
  const safeHours = Math.max(1, Math.min(6, Math.floor(hours)));
  if (lang === 'en') {
    return `deliver within ${safeHours} ${safeHours === 1 ? 'hour' : 'hours'}`;
  }
  return `entregue em até ${safeHours} ${safeHours === 1 ? 'hora' : 'horas'}`;
}

export function formatOrderTagWithDeadline(
  order: Pick<DeliveryOrder, 'tag'> &
    Partial<Pick<DeliveryOrder, 'urgentDeadlineHours' | 'requiredCount' | 'potionId'>>,
  lang: GameLanguage = 'pt-BR'
): string {
  const base = getOrderTagLabel(order.tag, lang);
  const hours = getOrderUrgentDeadlineHours(order);
  if (hours === null) return base;
  return `${base} - ${formatOrderUrgentDeadlineText(hours, lang)}`;
}

export function formatOrderUrgentDeadlineClock(
  order?: (Pick<DeliveryOrder, 'tag' | 'acceptedAtHour' | 'urgentDeadlineHours'> &
    Partial<Pick<DeliveryOrder, 'potionId' | 'requiredCount'>>) | null
): string | null {
  if (!order || order.tag !== 'entrega urgente') return null;
  if (typeof order.acceptedAtHour !== 'number' || !Number.isFinite(order.acceptedAtHour)) {
    return null;
  }
  const hours = getOrderUrgentDeadlineHours(order);
  if (hours === null) return null;
  return formatClock(order.acceptedAtHour + hours);
}

export function formatOrderAcceptedTime(
  order?: Pick<DeliveryOrder, 'acceptedAtText' | 'acceptedAtHour'> | null
): string | null {
  if (!order) return null;
  if (typeof order.acceptedAtText === 'string' && /^\d{2}:\d{2}$/.test(order.acceptedAtText)) {
    return order.acceptedAtText;
  }
  if (typeof order.acceptedAtHour === 'number' && Number.isFinite(order.acceptedAtHour)) {
    return formatClock(order.acceptedAtHour);
  }
  return null;
}

export function getOrderHouseShortLabel(
  order: Pick<DeliveryOrder, 'townId' | 'houseId' | 'houseNumber' | 'houseLabel'>,
  lang: GameLanguage = 'pt-BR'
): string {
  const num =
    typeof order.houseNumber === 'number' && Number.isFinite(order.houseNumber)
      ? Math.max(1, Math.floor(order.houseNumber))
      : getDeliverySpotById(order.townId, order.houseId).houseNumber;
  return lang === 'en' ? `House #${num}` : `Casa Nº ${num}`;
}

export function formatDayDeliveriesHudLine(
  day: number,
  completedDeliveriesCount: number,
  lang: GameLanguage = 'pt-BR'
): string {
  const safeDay = Math.max(1, Math.floor(day));
  const count = Math.max(0, Math.floor(completedDeliveriesCount));
  if (lang === 'en') {
    const label = count === 1 ? 'Order Delivered' : 'Orders Delivered';
    return `Day ${safeDay} · ${count} ${label}`;
  }
  const label = count === 1 ? 'Pedido Entregue' : 'Pedidos Entregues';
  return `Dia ${safeDay} · ${count} ${label}`;
}

export function getDeliveryHudStatus(
  hud: Pick<
    HudSnapshot,
    'activeContractOrderId' | 'deliveries' | 'ingredients' | 'craftedPotions' | 'packedBoxes'
  > & { hourFloat?: number },
  lang: GameLanguage = 'pt-BR'
): DeliveryHudStatus {
  const isNight = hud.hourFloat === undefined ? true : isNightPeriod(hud.hourFloat);
  const activeContract = hud.activeContractOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeContractOrderId && !d.delivered) ?? null
    : null;

  if (activeContract) {
    const reqCount = getOrderRequiredCount(activeContract);
    const qtyPrefix = reqCount > 1 ? `${reqCount}x ` : '';
    const houseShort = getOrderHouseShortLabel(activeContract, lang);
    const potionDisplay = getPotionName(activeContract.potionId, lang);
    const townDisplay = getTownName(activeContract.townId, lang, activeContract.townName);
    const contractLine =
      lang === 'en'
        ? `Order #${activeContract.orderNumber}: ${qtyPrefix}${potionDisplay}`
        : `Contrato #${activeContract.orderNumber}: ${qtyPrefix}${potionDisplay}`;

    if ((hud.packedBoxes[activeContract.townId] ?? 0) > 0) {
      return {
        state: 3,
        contractLine,
        stepLine:
          lang === 'en'
            ? isNight
              ? `Deliver to ${townDisplay} · ${houseShort}`
              : `Wait for dusk to deliver to ${townDisplay} · ${houseShort}`
            : isNight
            ? `Entregar em ${townDisplay} · ${houseShort}`
            : `Aguarda o anoitecer para entregar em ${townDisplay} · ${houseShort}`,
      };
    }

    const craftedQty = hud.craftedPotions[activeContract.potionId] ?? 0;
    if (craftedQty > 0) {
      return {
        state: 2,
        contractLine,
        stepLine:
          lang === 'en'
            ? craftedQty >= reqCount
              ? isNight
                ? `Pack ${qtyPrefix}at the workbench box [E] → ${houseShort}`
                : `Wait for dusk · Pack ${qtyPrefix}for ${houseShort}`
              : `Brew +${reqCount - craftedQty} ${potionDisplay} in Cauldron → ${houseShort}`
            : craftedQty >= reqCount
            ? isNight
              ? `Coloque ${qtyPrefix}na caixa da bancada [E] → ${houseShort}`
              : `Aguarda o anoitecer · Embalar ${qtyPrefix}para ${houseShort}`
            : `Falta +${reqCount - craftedQty} ${potionDisplay} no Caldeirão → ${houseShort}`,
      };
    }

    const reqIngs = getPotionIngredients(activeContract.potionId);
    const reqProgressParts = reqIngs.map((ingId) => {
      const cnt = Math.min(reqCount, hud.ingredients[ingId] ?? 0);
      const disp = getIngredientName(ingId, lang, INGREDIENT_NAMES[ingId]);
      return `${cnt}/${reqCount}x ${disp}`;
    });
    const reqJoined = reqProgressParts.join(', ');
    return {
      state: 1,
      contractLine,
      stepLine:
        lang === 'en'
          ? isNight
            ? `Cauldron: ${qtyPrefix}${potionDisplay} (${reqJoined})`
            : `Wait for dusk · Cauldron: ${qtyPrefix}${potionDisplay} (${reqJoined})`
          : isNight
          ? `Caldeirão: ${qtyPrefix}${potionDisplay} (${reqJoined})`
          : `Aguarda o anoitecer · Caldeirão: ${qtyPrefix}${potionDisplay} (${reqJoined})`,
    };
  }

  const completedOrders = hud.deliveries.filter((d) => d.delivered);
  if (completedOrders.length > 0) {
    const lastCompleted = completedOrders[completedOrders.length - 1];
    const potionDisplay = getPotionName(lastCompleted.potionId, lang);
    return {
      state: 4,
      contractLine:
        lang === 'en'
          ? `Order #${lastCompleted.orderNumber}: ${potionDisplay} (Delivered)`
          : `Contrato #${lastCompleted.orderNumber}: ${potionDisplay} (Entregue)`,
      stepLine:
        lang === 'en'
          ? 'Return to the cabin and rest until tomorrow.'
          : 'Volte para a cabana e descanse até amanhã.',
    };
  }

  return {
    state: 0,
    contractLine: '',
    stepLine: '',
  };
}

export function shouldShowContractHudBlock(
  hud: Pick<HudSnapshot, 'tutorialCompleted'>,
  activeContractCount: number
): boolean {
  return Boolean(hud.tutorialCompleted) && activeContractCount > 0;
}

export function shouldShowNightRiskHudBlock(
  hud: Pick<
    HudSnapshot,
    'tutorialCompleted' | 'inCrossroadsFog' | 'onSafeShortcut' | 'nightEscalation' | 'weatherState'
  >
): boolean {
  return (
    Boolean(hud.tutorialCompleted) &&
    (hud.inCrossroadsFog ||
      hud.onSafeShortcut ||
      hud.nightEscalation > 0.1 ||
      hud.weatherState !== 'clear')
  );
}

export const TUTORIAL_COMPLETION_COIN_REWARD = 20;

export interface FirstDeliveryTutorialStep {
  stepNumber: number;
  totalSteps: number;
  id:
    | 'collect_study_kit'
    | 'forage_and_stealth'
    | 'wait_night'
    | 'pick_order'
    | 'gather_ingredients'
    | 'brew_ingredients'
    | 'bottle_potion'
    | 'pack_potion'
    | 'seal_parcel'
    | 'equip_raincoat'
    | 'mount_dragonfly'
    | 'fly_to_town'
    | 'deliver_order'
    | 'return_cabin'
    | 'sleep_finish_day';
  heading: string;
  instruction: string;
  tip: string;
}

export function getFirstDeliveryTutorialStep(
  hud: Pick<
    HudSnapshot,
    | 'completedDeliveriesCount'
    | 'deliveries'
    | 'activeContractOrderId'
    | 'hourFloat'
    | 'ingredients'
    | 'craftedPotions'
    | 'shelfPotions'
    | 'packedBoxes'
    | 'cauldronIngredients'
    | 'packingBenchPotionId'
    | 'equippedIngredientId'
    | 'equippedPotionId'
    | 'holdingEmptyFlask'
    | 'isCarryingBox'
    | 'isMounted'
  > & {
    playerX?: number;
    playerZ?: number;
    hasPolaroidCamera?: boolean;
    hasBestiaryKit?: boolean;
    hasRecipeBook?: boolean;
    hasRaincoat?: boolean;
    wearingRaincoat?: boolean;
    tutorialCompleted?: boolean;
    tutorialReturnedToCabin?: boolean;
  },
  lang: GameLanguage = 'pt-BR'
): FirstDeliveryTutorialStep | null {
  if (hud.tutorialCompleted) {
    return null;
  }

  const en = lang === 'en';
  const TOTAL_STEPS = 15;
  const hasCompletedFirstDelivery =
    hud.completedDeliveriesCount > 0 || hud.deliveries.some((d) => d.delivered);

  if (hasCompletedFirstDelivery) {
    const px = hud.playerX ?? 999;
    const pz = hud.playerZ ?? 999;
    const isAtCabinSafely =
      Boolean(hud.tutorialReturnedToCabin) ||
      (!hud.isMounted && Math.abs(px) <= 4.0 && Math.abs(pz) <= 4.2);

    if (isAtCabinSafely) {
      return {
        stepNumber: 15,
        totalSteps: TOTAL_STEPS,
        id: 'sleep_finish_day',
        heading: en ? 'End the Night' : 'Encerrar a Noite',
        instruction: en ? 'Sleep in the Bed to finish the day.' : 'Durma na Cama para encerrar o dia.',
        tip: en
          ? `Dawn bonus: +${TUTORIAL_COMPLETION_COIN_REWARD} bark coins.`
          : `Bônus ao amanhecer: +${TUTORIAL_COMPLETION_COIN_REWARD} moedas.`,
      };
    }

    return {
      stepNumber: 14,
      totalSteps: TOTAL_STEPS,
      id: 'return_cabin',
      heading: en ? 'Return to Cabin' : 'Voltar à Cabana',
      instruction: en ? 'Return safely to the cabin.' : 'Volte em segurança para a cabana.',
      tip: en
        ? 'Follow your light back to the pier.'
        : 'Siga sua luz de volta ao píer.',
    };
  }

  const isNight = isNightPeriod(hud.hourFloat);
  const activeContract = hud.activeContractOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeContractOrderId && !d.delivered) ?? null
    : null;

  if (!activeContract) {
    const needsCamera =
      hud.hasPolaroidCamera === undefined ? !hud.hasBestiaryKit : !hud.hasPolaroidCamera;
    const needsBestiary = !hud.hasBestiaryKit;
    const needsRecipeBook = hud.hasRecipeBook === false;
    if ((needsCamera || needsBestiary || needsRecipeBook) && !isNight) {
      const remainingItems: string[] = [];
      if (needsCamera) remainingItems.push(en ? 'Polaroid Camera' : 'Câmera Polaroid');
      if (needsRecipeBook) remainingItems.push(en ? 'Recipe Book' : 'Livro de Receitas');
      if (needsBestiary) remainingItems.push(en ? 'Bestiary' : 'Bestiário');

      const joinItems = (items: string[]): string => {
        if (items.length === 1) return items[0];
        if (items.length === 2) {
          return en ? `${items[0]} and ${items[1]}` : `${items[0]} e ${items[1]}`;
        }
        return en
          ? `${items[0]}, ${items[1]}, and ${items[2]}`
          : `${items[0]}, ${items[1]} e ${items[2]}`;
      };

      const instruction =
        remainingItems.length === 3
          ? en
            ? 'Pick up the 3 items on top of the desk before heading out: Polaroid Camera, Recipe Book, and Bestiary.'
            : 'Pegue os 3 itens em cima da mesa antes de sair: Câmera Polaroid, Livro de Receitas e Bestiário.'
          : remainingItems.length === 2
          ? en
            ? `Pick up the remaining 2 items on the desk before heading out: ${joinItems(remainingItems)}.`
            : `Pegue os 2 itens restantes em cima da mesa antes de sair: ${joinItems(remainingItems)}.`
          : en
          ? `Pick up the last item on top of the desk: ${remainingItems[0]}.`
          : `Pegue o último item em cima da mesa: ${remainingItems[0]}.`;
      return {
        stepNumber: 1,
        totalSteps: TOTAL_STEPS,
        id: 'collect_study_kit',
        heading: en ? 'Study Desk' : 'Escrivaninha de Estudos',
        instruction,
        tip: '',
      };
    }

    if (!isNight) {
      const totalPlants =
        (hud.ingredients.flor_orvalho ?? 0) +
        (hud.ingredients.cogumelo_vidro ?? 0) +
        (hud.ingredients.folha_cinza ?? 0);
      if (totalPlants < 2) {
        return {
          stepNumber: 2,
          totalSteps: TOTAL_STEPS,
          id: 'forage_and_stealth',
          heading: en ? 'Foraging & Stealth' : 'Colheita e Furtividade',
          instruction: en
            ? 'Gather 2 herbs outside. In the woods, crouch with [Ctrl] near animals.'
            : 'Colha 2 ervas lá fora. Na mata, aproxime-se agachado com [Ctrl] dos animais.',
          tip: '',
        };
      }
      return {
        stepNumber: 3,
        totalSteps: TOTAL_STEPS,
        id: 'wait_night',
        heading: en ? 'Rest Until Dusk' : 'Descansar até Anoitecer',
        instruction: en
          ? 'Rest in the cabin Bed until dusk.'
          : 'Descanse na Cama da cabana até anoitecer.',
        tip: en
          ? 'Button prompts can be toggled in Settings.'
          : 'Dicas de botões podem ser alternadas nas Configurações.',
      };
    }

    return {
      stepNumber: 4,
      totalSteps: TOTAL_STEPS,
      id: 'pick_order',
      heading: en ? 'Order Board' : 'Mural de Pedidos',
      instruction: en
        ? 'Read a slip on the Order Board to accept your 1st order.'
        : 'Leia uma folha no Mural para aceitar seu 1º pedido.',
      tip: '',
    };
  }

  const potionDisp = getPotionName(activeContract.potionId, lang);
  const townDisp = getTownName(activeContract.townId, lang, activeContract.townName);

  if ((hud.packedBoxes[activeContract.townId] ?? 0) > 0) {
    if (!hud.wearingRaincoat) {
      return {
        stepNumber: 10,
        totalSteps: TOTAL_STEPS,
        id: 'equip_raincoat',
        heading: en ? 'Raincoat' : 'Capa de Chuva',
        instruction: hud.hasRaincoat
          ? en
            ? 'Open Backpack [1] and put on the raincoat.'
            : 'Abra a Mochila [1] e vista a capa de chuva.'
          : en
          ? 'Grab the raincoat from the coat rack, open Backpack [1], and put it on.'
          : 'Pegue a capa de chuva do cabideiro, abra a Mochila [1] e vista ela.',
        tip: '',
      };
    }

    const targetTownPos = TOWN_CENTER_BY_ID[activeContract.townId] ?? TOWN_C;
    const isNearTargetTown =
      hud.playerX !== undefined &&
      hud.playerZ !== undefined &&
      Math.hypot(hud.playerX - targetTownPos.x, hud.playerZ - targetTownPos.z) <= 44;

    if (isNearTargetTown) {
      return {
        stepNumber: 13,
        totalSteps: TOTAL_STEPS,
        id: 'deliver_order',
        heading: en ? 'Deliver at Door' : 'Entregar na Casa',
        instruction: en
          ? 'Land, check the address plaque beside the door, and deliver with box [4].'
          : 'Pouse, confira a placa de endereço ao lado da porta e entregue com a caixa [4].',
        tip: '',
      };
    }

    if (hud.isMounted) {
      return {
        stepNumber: 12,
        totalSteps: TOTAL_STEPS,
        id: 'fly_to_town',
        heading: en ? 'Night Flight' : 'Voo Noturno',
        instruction: en
          ? `Fly to ${townDisp} toward the beacon (Map [3]).`
          : `Voe até ${townDisp} pelo feixe (Mapa [3]).`,
        tip: en
          ? 'Lantern (Right-click):\n1st click: bright · 2nd click: dim · 3rd click: off'
          : 'Lampião (Botão Direito):\n1º clique: forte · 2º clique: baixo · 3º clique: desliga',
      };
    }

    return {
      stepNumber: 11,
      totalSteps: TOTAL_STEPS,
      id: 'mount_dragonfly',
      heading: en ? 'Mount Dragonfly' : 'Subir na Libélula',
      instruction: hud.isCarryingBox
        ? en
          ? 'Head to the pier and mount the Dragonfly.'
          : 'Vá ao píer e monte na Libélula.'
        : en
        ? 'Hold the box [4], head to the pier and mount the Dragonfly.'
        : 'Segure a caixa [4], vá ao píer e monte na Libélula.',
      tip: '',
    };
  }

  if (hud.packingBenchPotionId === activeContract.potionId) {
    return {
      stepNumber: 9,
      totalSteps: TOTAL_STEPS,
      id: 'seal_parcel',
      heading: en ? 'Seal Parcel' : 'Lacrar Encomenda',
      instruction: en
        ? `Seal the ${potionDisp} parcel on the Packing Workbench.`
        : `Sele o pacote de ${potionDisp} na Bancada de Embalagem.`,
      tip: en
        ? 'The sealed box equips in hand [4].'
        : 'A caixa lacrada vai para sua mão [4].',
    };
  }

  if ((hud.craftedPotions[activeContract.potionId] ?? 0) > 0) {
    return {
      stepNumber: 8,
      totalSteps: TOTAL_STEPS,
      id: 'pack_potion',
      heading: en ? 'Pack Potion' : 'Embalar Poção',
      instruction:
        hud.equippedPotionId === activeContract.potionId
          ? en
            ? 'Set the potion on the Packing Workbench.'
            : 'Apoie a poção na Bancada de Embalagem.'
          : en
          ? `Pick ${potionDisp} from Backpack [1] and set it on the Workbench.`
          : `Selecione ${potionDisp} na Mochila [1] e apoie na Bancada.`,
      tip: '',
    };
  }

  if ((hud.shelfPotions[activeContract.potionId] ?? 0) > 0) {
    return {
      stepNumber: 8,
      totalSteps: TOTAL_STEPS,
      id: 'pack_potion',
      heading: en ? 'Pack Potion' : 'Embalar Poção',
      instruction: en
        ? `Take ${potionDisp} from the Shelf and set it on the Workbench.`
        : `Retire ${potionDisp} da Estante e apoie na Bancada.`,
      tip: '',
    };
  }

  const cauldronEval = evaluateCauldronMix(hud.cauldronIngredients, lang);
  if (cauldronEval.state === 'spoiled') {
    return {
      stepNumber: 6,
      totalSteps: TOTAL_STEPS,
      id: 'brew_ingredients',
      heading: en ? 'Clear Cauldron' : 'Esvaziar Caldeirão',
      instruction: en
        ? 'The brew spoiled! Press [F] or interact with the Cauldron to empty it.'
        : 'A mistura desandou! Aperte [F] ou interaja com o Caldeirão para limpar.',
      tip: en
        ? 'Use only the 2 recipe ingredients.'
        : 'Use apenas os 2 ingredientes da receita.',
    };
  }

  if (
    cauldronEval.state === 'ready' &&
    cauldronEval.craftResult?.potionId === activeContract.potionId
  ) {
    return {
      stepNumber: 7,
      totalSteps: TOTAL_STEPS,
      id: 'bottle_potion',
      heading: en ? 'Bottle Potion' : 'Engarrafar Poção',
      instruction: hud.holdingEmptyFlask
        ? en
          ? `Bottle ${potionDisp} directly from the Cauldron.`
          : `Engarrafe ${potionDisp} diretamente no Caldeirão.`
        : en
        ? 'Take an Empty Flask from the Basket beside it and bottle the brew.'
        : 'Pegue um Frasco Vazio no Cesto ao lado e engarrafe a poção.',
      tip: '',
    };
  }

  const reqList = getPotionIngredients(activeContract.potionId);
  const missing: IngredientId[] = reqList.filter(
    (reqId) => !hud.cauldronIngredients.includes(reqId) && (hud.ingredients[reqId] ?? 0) <= 0
  );
  const recipeText = reqList
    .map((id) => getIngredientName(id, lang, INGREDIENT_NAMES[id]))
    .join(' + ');

  if (missing.length > 0) {
    return {
      stepNumber: 5,
      totalSteps: TOTAL_STEPS,
      id: 'gather_ingredients',
      heading: en ? 'Gather Herbs' : 'Colher Ervas',
      instruction: en
        ? `Harvest ${missing.map((id) => getIngredientName(id, lang, INGREDIENT_NAMES[id])).join(' & ')} in the woods or garden beds.`
        : `Colha ${missing.map((id) => INGREDIENT_NAMES[id]).join(' e ')} na mata ou nos canteiros.`,
      tip: en
        ? `Formula: ${recipeText} (Recipe Book [Q]).`
        : `Fórmula: ${recipeText} (Livro de Receitas [Q]).`,
    };
  }

  const remainingNeeded = reqList.filter((id) => !hud.cauldronIngredients.includes(id));
  const nextNeeded = remainingNeeded[0] ?? reqList[0];
  const nextNeededDisp = getIngredientName(nextNeeded, lang, INGREDIENT_NAMES[nextNeeded]);
  const holdingRequired =
    hud.equippedIngredientId !== null && reqList.includes(hud.equippedIngredientId);
  return {
    stepNumber: 6,
    totalSteps: TOTAL_STEPS,
    id: 'brew_ingredients',
    heading: en ? 'Cauldron Brew' : 'Preparo no Caldeirão',
    instruction:
      holdingRequired && hud.equippedIngredientId
        ? en
          ? `Drop ${getIngredientName(hud.equippedIngredientId, lang, INGREDIENT_NAMES[hud.equippedIngredientId])} into the Cauldron.`
          : `Solte ${INGREDIENT_NAMES[hud.equippedIngredientId]} dentro do Caldeirão.`
        : en
        ? `Take ${nextNeededDisp} from Backpack [1] and add it to the Cauldron.`
        : `Pegue ${nextNeededDisp} na Mochila [1] e adicione ao Caldeirão.`,
    tip: `${en ? 'Still needed' : 'Falta no caldo'}: ${remainingNeeded.map((id) => getIngredientName(id, lang, INGREDIENT_NAMES[id])).join(' + ')}.`,
  };
}

export interface CraftResult {
  recipeId?: RecipeId;
  kind: 'order_potion' | 'lantern_oil' | 'field_tonic';
  title: string;
  description: string;
  potionId?: PotionId;
  oilGain?: number;
  oilFlaskGain?: number;
  healthPotionGain?: number;
  healthGain?: number;
  soundFlaskGain?: number;
  fairySweetGain?: number;
  sprintTonicGain?: number;
  warmElixirGain?: number;
}

export interface CauldronRecipeBookEntry {
  id: RecipeId;
  ingA: IngredientId;
  ingB: IngredientId;
  ingC?: IngredientId;
  posterLabel: string;
  name: string;
}

export const CAULDRON_RECIPE_BOOK: CauldronRecipeBookEntry[] = [
  {
    id: 'elixir_orvalho',
    ingA: 'flor_orvalho',
    ingB: 'cogumelo_vidro',
    posterLabel: 'ORVALHO',
    name: 'Elixir de Orvalho',
  },
  {
    id: 'tonico_nevoa',
    ingA: 'cogumelo_vidro',
    ingB: 'folha_cinza',
    posterLabel: 'NEVOA',
    name: 'Tônico de Névoa',
  },
  {
    id: 'essencia_cinzas',
    ingA: 'flor_orvalho',
    ingB: 'folha_cinza',
    posterLabel: 'CINZAS',
    name: 'Essência de Cinzas',
  },
  {
    id: 'oleo_solar',
    ingA: 'oleo_luminoso',
    ingB: 'resina',
    posterLabel: 'OLEO SOLAR',
    name: 'Óleo Solar',
  },
  {
    id: 'oleo_brasa',
    ingA: 'oleo_luminoso',
    ingB: 'flor_orvalho',
    posterLabel: 'OLEO BRASA',
    name: 'Óleo de Brasa',
  },
  {
    id: 'oleo_cristalino',
    ingA: 'oleo_luminoso',
    ingB: 'cogumelo_vidro',
    posterLabel: 'DOCE LUZ [T]',
    name: 'Óleo Cristalino',
  },
  {
    id: 'oleo_cinzas',
    ingA: 'oleo_luminoso',
    ingB: 'folha_cinza',
    posterLabel: 'OLEO VELOZ',
    name: 'Óleo de Penas',
  },
  {
    id: 'cura_campestre',
    ingA: 'resina',
    ingB: 'flor_orvalho',
    posterLabel: 'CURA',
    name: 'Poção de Cura',
  },
  {
    id: 'frasco_suspiro',
    ingA: 'resina',
    ingB: 'cogumelo_vidro',
    posterLabel: 'SOM [G]',
    name: 'Frasco de Suspiro',
  },
  {
    id: 'tonico_agilidade',
    ingA: 'resina',
    ingB: 'folha_cinza',
    posterLabel: 'VELOZ [K]',
    name: 'Tônico Veloz',
  },
  {
    id: 'elixir_termico',
    ingA: 'oleo_luminoso',
    ingB: 'folha_cinza',
    ingC: 'flor_orvalho',
    posterLabel: 'TERMICO [J]',
    name: 'Elixir Térmico',
  },
  // Novas receitas de entrega complexas (3 ingredientes) e elixires/óleos de campo
  {
    id: 'nectar_campestre',
    ingA: 'flor_campo',
    ingB: 'frutinha_arbusto',
    ingC: 'resina',
    posterLabel: 'NECTAR',
    name: 'Néctar Campestre',
  },
  {
    id: 'infusao_silvestre',
    ingA: 'flor_floresta',
    ingB: 'fruta_silvestre',
    ingC: 'pena_coruja',
    posterLabel: 'INFUSAO',
    name: 'Infusão Silvestre',
  },
  {
    id: 'filtro_lacustre',
    ingA: 'flor_agua',
    ingB: 'flor_orvalho',
    ingC: 'resina',
    posterLabel: 'FILTRO',
    name: 'Filtro Lacustre',
  },
  {
    id: 'elixir_crepusculo',
    ingA: 'flor_floresta',
    ingB: 'fruta_silvestre',
    ingC: 'oleo_luminoso',
    posterLabel: 'CREPUSCULO',
    name: 'Elixir do Crepúsculo',
  },
  {
    id: 'tonico_floral',
    ingA: 'flor_campo',
    ingB: 'frutinha_arbusto',
    posterLabel: 'FLORAL [K]',
    name: 'Tônico Floral',
  },
  {
    id: 'unguento_lacustre',
    ingA: 'flor_agua',
    ingB: 'fruta_silvestre',
    posterLabel: 'TERMICO [J]',
    name: 'Bálsamo Lacustre',
  },
  {
    id: 'oleo_plumagem',
    ingA: 'pena_coruja',
    ingB: 'oleo_luminoso',
    posterLabel: 'OLEO PLUMA',
    name: 'Óleo de Plumagem',
  },
  // Novas receitas unindo Asa de Morcego e flores de bioma / gotas animais
  {
    id: 'soro_asa_noturna',
    ingA: 'asa_morcego',
    ingB: 'flor_floresta',
    ingC: 'flor_orvalho',
    posterLabel: 'ASA NOTURNA',
    name: 'Soro de Asa Noturna',
  },
  {
    id: 'orvalho_lunar',
    ingA: 'asa_morcego',
    ingB: 'flor_agua',
    ingC: 'resina',
    posterLabel: 'ORV LUNAR',
    name: 'Orvalho Lunar',
  },
  {
    id: 'elixir_asa_dourada',
    ingA: 'flor_campo',
    ingB: 'pena_coruja',
    ingC: 'oleo_luminoso',
    posterLabel: 'ASA DOURADA',
    name: 'Elixir Asa-Dourada',
  },
  {
    id: 'elixir_eco_noturno',
    ingA: 'asa_morcego',
    ingB: 'flor_campo',
    posterLabel: 'ECO [G+K]',
    name: 'Elixir Eco-Noturno',
  },
  {
    id: 'oleo_morcego',
    ingA: 'asa_morcego',
    ingB: 'oleo_luminoso',
    posterLabel: 'OLEO MORCEGO',
    name: 'Óleo Sombrio de Asa',
  },
];

export interface RecipePosterEntry {
  id: RecipeId;
  ingA: IngredientId;
  ingB: IngredientId;
  ingC?: IngredientId;
  ingADiscovered: boolean;
  ingBDiscovered: boolean;
  ingCDiscovered: boolean;
  recipeDiscovered: boolean;
  label: string;
  name: string;
}

export function getRecipePosterEntries(
  discoveredIngredients: ReadonlySet<IngredientId>,
  discoveredRecipes: ReadonlySet<RecipeId>,
  lang: GameLanguage = 'pt-BR'
): RecipePosterEntry[] {
  return CAULDRON_RECIPE_BOOK.map((entry) => {
    const recipeDiscovered = discoveredRecipes.has(entry.id);
    const localized = getRecipeDisplay(entry.id, lang, {
      name: entry.name,
      posterLabel: entry.posterLabel,
    });
    return {
      id: entry.id,
      ingA: entry.ingA,
      ingB: entry.ingB,
      ingC: entry.ingC,
      ingADiscovered: discoveredIngredients.has(entry.ingA),
      ingBDiscovered: discoveredIngredients.has(entry.ingB),
      ingCDiscovered: entry.ingC ? discoveredIngredients.has(entry.ingC) : false,
      recipeDiscovered,
      label: recipeDiscovered ? localized.posterLabel : '???',
      name: recipeDiscovered ? localized.name : '???',
    };
  });
}

export function createEmptyIngredients(): IngredientInventory {
  return {
    flor_orvalho: 0,
    cogumelo_vidro: 0,
    folha_cinza: 0,
    flor_campo: 0,
    flor_floresta: 0,
    flor_agua: 0,
    fruta_silvestre: 0,
    frutinha_arbusto: 0,
    oleo_luminoso: 0,
    resina: 0,
    pena_coruja: 0,
    asa_morcego: 0,
    esporo_dourado: 0,
    lagrima_espelho: 0,
    seiva_salgueiro: 0,
  };
}

export function createEmptySeeds(): PlantSeedInventory {
  return {
    flor_orvalho: 0,
    cogumelo_vidro: 0,
    folha_cinza: 0,
    flor_campo: 0,
    flor_floresta: 0,
    flor_agua: 0,
  };
}

export function createEmptyPotions(): PotionInventory {
  return {
    elixir_orvalho: 0,
    tonico_nevoa: 0,
    essencia_cinzas: 0,
    nectar_campestre: 0,
    infusao_silvestre: 0,
    filtro_lacustre: 0,
    elixir_crepusculo: 0,
    soro_asa_noturna: 0,
    orvalho_lunar: 0,
    elixir_asa_dourada: 0,
  };
}

export function storePotionInShelf(
  potionId: PotionId,
  craftedPotions: PotionInventory,
  shelfPotions: PotionInventory,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  shelfPotions: PotionInventory;
  message: string;
} {
  const en = lang === 'en';
  const potionDisp = getPotionName(potionId, lang);
  if ((craftedPotions[potionId] ?? 0) <= 0) {
    return {
      ok: false,
      craftedPotions,
      shelfPotions,
      message: en
        ? `You do not have ${potionDisp} in your backpack to store.`
        : `Você não tem ${potionDisp} na mochila para guardar.`,
    };
  }
  return {
    ok: true,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] - 1,
    },
    shelfPotions: {
      ...shelfPotions,
      [potionId]: shelfPotions[potionId] + 1,
    },
    message: en
      ? `${potionDisp} stored on the Cabin Shelf.`
      : `${potionDisp} guardada na Estante da Cabana.`,
  };
}

export function takePotionFromShelfInventory(
  potionId: PotionId,
  craftedPotions: PotionInventory,
  shelfPotions: PotionInventory,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  shelfPotions: PotionInventory;
  message: string;
} {
  const en = lang === 'en';
  const potionDisp = getPotionName(potionId, lang);
  if ((shelfPotions[potionId] ?? 0) <= 0) {
    return {
      ok: false,
      craftedPotions,
      shelfPotions,
      message: en
        ? `No ${potionDisp} stored on the Shelf.`
        : `Não há ${potionDisp} guardada na Estante.`,
    };
  }
  return {
    ok: true,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] + 1,
    },
    shelfPotions: {
      ...shelfPotions,
      [potionId]: shelfPotions[potionId] - 1,
    },
    message: en
      ? `Took ${potionDisp} into your backpack.`
      : `${potionDisp} retirada para sua mochila.`,
  };
}

export const SHELF_SLOT_COUNT = 15;

export function createEmptyShelfSlots(): (ShelfSlotItem | null)[] {
  return Array.from({ length: SHELF_SLOT_COUNT }, () => null);
}

export function countShelfPotions(slots: readonly (ShelfSlotItem | null)[]): PotionInventory {
  const counts = createEmptyPotions();
  for (const item of slots) {
    if (item && item !== 'polaroid_film') {
      counts[item] += 1;
    }
  }
  return counts;
}

export function countShelfPolaroidFilms(slots: readonly (ShelfSlotItem | null)[]): number {
  let count = 0;
  for (const item of slots) {
    if (item === 'polaroid_film') count += 1;
  }
  return count;
}

export function findFirstEmptyShelfSlot(slots: readonly (ShelfSlotItem | null)[]): number {
  return slots.findIndex((s) => s === null);
}

export function placePotionInShelfSlot(
  slotIndex: number,
  potionId: PotionId,
  craftedPotions: PotionInventory,
  shelfSlots: (ShelfSlotItem | null)[],
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  shelfSlots: (ShelfSlotItem | null)[];
  message: string;
} {
  const en = lang === 'en';
  const potionDisp = getPotionName(potionId, lang);
  if (slotIndex < 0 || slotIndex >= shelfSlots.length) {
    return {
      ok: false,
      craftedPotions,
      shelfSlots,
      message: en ? 'Invalid shelf slot.' : 'Espaço inválido na estante.',
    };
  }
  if (shelfSlots[slotIndex] !== null) {
    return {
      ok: false,
      craftedPotions,
      shelfSlots,
      message: en ? 'This shelf slot is already occupied.' : 'Este espaço na estante já está ocupado.',
    };
  }
  if ((craftedPotions[potionId] ?? 0) <= 0) {
    return {
      ok: false,
      craftedPotions,
      shelfSlots,
      message: en
        ? `You do not have ${potionDisp} in your backpack to store.`
        : `Você não tem ${potionDisp} na mochila para guardar.`,
    };
  }
  const nextSlots = [...shelfSlots];
  nextSlots[slotIndex] = potionId;
  return {
    ok: true,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] - 1,
    },
    shelfSlots: nextSlots,
    message: en ? `${potionDisp} stored on the shelf.` : `${potionDisp} guardada na estante.`,
  };
}

export function takePotionFromShelfSlot(
  slotIndex: number,
  craftedPotions: PotionInventory,
  shelfSlots: (ShelfSlotItem | null)[],
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  potionId: PotionId | null;
  craftedPotions: PotionInventory;
  shelfSlots: (ShelfSlotItem | null)[];
  message: string;
} {
  const en = lang === 'en';
  if (slotIndex < 0 || slotIndex >= shelfSlots.length) {
    return {
      ok: false,
      potionId: null,
      craftedPotions,
      shelfSlots,
      message: en ? 'Invalid shelf slot.' : 'Espaço inválido na estante.',
    };
  }
  const slotItem = shelfSlots[slotIndex];
  if (!slotItem || slotItem === 'polaroid_film') {
    return {
      ok: false,
      potionId: null,
      craftedPotions,
      shelfSlots,
      message: en ? 'No potion in this shelf slot.' : 'Sem poção neste espaço da estante.',
    };
  }
  const potionId = slotItem;
  const nextSlots = [...shelfSlots];
  nextSlots[slotIndex] = null;
  const potionDisp = getPotionName(potionId, lang);
  return {
    ok: true,
    potionId,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] + 1,
    },
    shelfSlots: nextSlots,
    message: en ? `Took ${potionDisp} from the shelf.` : `${potionDisp} pega da estante.`,
  };
}

export function placePolaroidFilmInShelfSlot(
  slotIndex: number,
  cartridges: number,
  shelfSlots: (ShelfSlotItem | null)[],
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  cartridges: number;
  shelfSlots: (ShelfSlotItem | null)[];
  message: string;
} {
  const en = lang === 'en';
  if (slotIndex < 0 || slotIndex >= shelfSlots.length) {
    return {
      ok: false,
      cartridges,
      shelfSlots,
      message: en ? 'Invalid shelf slot.' : 'Espaço inválido na estante.',
    };
  }
  if (shelfSlots[slotIndex] !== null) {
    return {
      ok: false,
      cartridges,
      shelfSlots,
      message: en ? 'This shelf slot is already occupied.' : 'Este espaço na estante já está ocupado.',
    };
  }
  if (cartridges <= 0) {
    return {
      ok: false,
      cartridges,
      shelfSlots,
      message: en
        ? 'No Polaroid Film cartridges in your backpack to store.'
        : 'Você não tem Filme Polaroid na mochila para guardar.',
    };
  }
  const nextSlots = [...shelfSlots];
  nextSlots[slotIndex] = 'polaroid_film';
  return {
    ok: true,
    cartridges: cartridges - 1,
    shelfSlots: nextSlots,
    message: en
      ? 'Polaroid Film stored on the shelf.'
      : 'Filme Polaroid guardado na estante.',
  };
}

export function takePolaroidFilmFromShelfSlot(
  slotIndex: number,
  cartridges: number,
  maxCartridges: number,
  shelfSlots: (ShelfSlotItem | null)[],
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  cartridges: number;
  shelfSlots: (ShelfSlotItem | null)[];
  message: string;
} {
  const en = lang === 'en';
  if (slotIndex < 0 || slotIndex >= shelfSlots.length) {
    return {
      ok: false,
      cartridges,
      shelfSlots,
      message: en ? 'Invalid shelf slot.' : 'Espaço inválido na estante.',
    };
  }
  if (shelfSlots[slotIndex] !== 'polaroid_film') {
    return {
      ok: false,
      cartridges,
      shelfSlots,
      message: en ? 'No Polaroid Film in this shelf slot.' : 'Sem Filme Polaroid neste espaço.',
    };
  }
  if (cartridges >= maxCartridges) {
    return {
      ok: false,
      cartridges,
      shelfSlots,
      message: en
        ? `Film pouch full (${cartridges}/${maxCartridges}).`
        : `Bolsa de filmes cheia (${cartridges}/${maxCartridges}).`,
    };
  }
  const nextSlots = [...shelfSlots];
  nextSlots[slotIndex] = null;
  return {
    ok: true,
    cartridges: cartridges + 1,
    shelfSlots: nextSlots,
    message: en
      ? 'Took Polaroid Film from the shelf.'
      : 'Filme Polaroid pego da estante.',
  };
}

export function createEmptyPackedBoxes(): PackedBoxInventory {
  return {
    mushroom_skylight: 0,
    mirror_bridge: 0,
    willow_root: 0,
  };
}

export function getPackedBoxLabel(townName: string, lang: GameLanguage = 'pt-BR'): string {
  return lang === 'en' ? `Packed Box [${townName}]` : `Caixa Embalada [${townName}]`;
}

export function getOrderBoardVisibleSlots(
  deliveries: ReadonlyArray<DeliveryOrder>,
  isNight: boolean
): (DeliveryOrder | null)[] {
  if (!isNight) {
    return [null, null, null];
  }
  return [0, 1, 2].map((idx) => {
    const order = deliveries[idx];
    return order && !order.delivered ? order : null;
  });
}

export function selectOrderContract(
  orderId: string,
  activeContractOrderId: string | null,
  deliveries: DeliveryOrder[],
  packedBoxes: PackedBoxInventory,
  droppedBoxTownId: TownId | null = null,
  isNight = true,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  activeContractOrderId: string | null;
  message: string;
} {
  const en = lang === 'en';
  if (!isNight) {
    return {
      ok: false,
      activeContractOrderId,
      message: en
        ? 'No orders available during the day. Return at dusk.'
        : 'Nenhum pedido disponível durante o dia. Volte ao anoitecer.',
    };
  }

  const target = deliveries.find((d) => d.id === orderId);
  if (!target) {
    return {
      ok: false,
      activeContractOrderId,
      message: en ? 'Order not found on the Board.' : 'Pedido não encontrado no Mural.',
    };
  }
  if (target.delivered) {
    return {
      ok: false,
      activeContractOrderId,
      message: en ? 'This delivery was already completed today!' : 'Esta entrega já foi concluída hoje!',
    };
  }

  const currentActive = activeContractOrderId
    ? deliveries.find((d) => d.id === activeContractOrderId && !d.delivered) ?? null
    : null;
  const hasPackedOrDroppedBox =
    droppedBoxTownId !== null || (Object.values(packedBoxes) as number[]).some((n) => n > 0);

  if (currentActive && currentActive.id !== target.id) {
    return {
      ok: false,
      activeContractOrderId: currentActive.id,
      message: en
        ? 'Finish or deliver your current order first.'
        : 'Conclua ou embale sua entrega atual primeiro.',
    };
  }
  if (!currentActive && hasPackedOrDroppedBox) {
    return {
      ok: false,
      activeContractOrderId: null,
      message: en
        ? 'Finish or deliver your current order first.'
        : 'Conclua ou embale sua entrega atual primeiro.',
    };
  }

  const townDisp = getTownName(target.townId, lang, target.townName);
  const potionDisp = getPotionName(target.potionId, lang);

  if (currentActive && currentActive.id === target.id) {
    return {
      ok: true,
      activeContractOrderId: target.id,
      message: en
        ? `Active contract: Delivery #${target.orderNumber} (${townDisp}).`
        : `Contrato ativo: Entrega #${target.orderNumber} (${townDisp}).`,
    };
  }

  return {
    ok: true,
    activeContractOrderId: target.id,
    message: en
      ? `Contract accepted: ${potionDisp} for ${townDisp}!`
      : `Contrato aceito: ${potionDisp} para ${townDisp}!`,
  };
}

export function abandonActiveOrder(
  activeContractOrderId: string | null,
  deliveries: DeliveryOrder[],
  craftedPotions: PotionInventory,
  packedBoxes: PackedBoxInventory,
  droppedBoxTownId: TownId | null = null,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  activeContractOrderId: null;
  craftedPotions: PotionInventory;
  packedBoxes: PackedBoxInventory;
  droppedBoxTownId: TownId | null;
  refundedPotion: boolean;
  message: string;
} {
  const en = lang === 'en';
  const active = activeContractOrderId
    ? deliveries.find((d) => d.id === activeContractOrderId && !d.delivered) ?? null
    : null;

  if (!active) {
    return {
      ok: false,
      activeContractOrderId: null,
      craftedPotions,
      packedBoxes,
      droppedBoxTownId,
      refundedPotion: false,
      message: en ? 'No active contract to cancel.' : 'Nenhum contrato ativo para cancelar.',
    };
  }

  const boxCount = packedBoxes[active.townId] ?? 0;
  const nextBoxes: PackedBoxInventory =
    boxCount > 0 ? { ...packedBoxes, [active.townId]: 0 } : { ...packedBoxes };
  const nextPotions: PotionInventory =
    boxCount > 0
      ? {
          ...craftedPotions,
          [active.potionId]: craftedPotions[active.potionId] + boxCount,
        }
      : { ...craftedPotions };
  const nextDropped = droppedBoxTownId === active.townId ? null : droppedBoxTownId;

  return {
    ok: true,
    activeContractOrderId: null,
    craftedPotions: nextPotions,
    packedBoxes: nextBoxes,
    droppedBoxTownId: nextDropped,
    refundedPotion: boxCount > 0,
    message:
      boxCount > 0
        ? en
          ? `Canceled Order #${active.orderNumber}. The loose potion returned to your bag.`
          : `Você desistiu do Pedido #${active.orderNumber}. A poção retornou solta para sua bolsa.`
        : en
        ? `Canceled Order #${active.orderNumber}.`
        : `Você desistiu do Pedido #${active.orderNumber}.`,
  };
}

export function createOrdersPreservingActiveContract(
  day: number,
  completedDeliveriesCount: number,
  previousDeliveries: DeliveryOrder[],
  activeContractOrderId: string | null
): {
  deliveries: DeliveryOrder[];
  activeContractOrderId: string | null;
} {
  const preserved = activeContractOrderId
    ? previousDeliveries.find((d) => d.id === activeContractOrderId && !d.delivered) ?? null
    : null;
  const fresh = createOrdersForDay(day, completedDeliveriesCount + 1);

  if (!preserved) {
    return {
      deliveries: fresh,
      activeContractOrderId: null,
    };
  }

  let nextOrderNum = completedDeliveriesCount + 1;
  const deliveries = fresh.map((order) => {
    if (order.townId === preserved.townId) {
      return { ...preserved };
    }
    while (nextOrderNum === preserved.orderNumber) {
      nextOrderNum += 1;
    }
    const assigned = {
      ...order,
      orderNumber: nextOrderNum,
    };
    nextOrderNum += 1;
    return assigned;
  });

  return {
    deliveries,
    activeContractOrderId: preserved.id,
  };
}

export function selectOrderContracts(
  orderId: string,
  activeContractOrderIds: ReadonlyArray<string>,
  deliveries: DeliveryOrder[],
  carriedParcels: ReadonlyArray<CarriedParcel>,
  droppedBoxTownId: TownId | null = null,
  isNight = true,
  maxContracts = 1,
  lang: GameLanguage = 'pt-BR',
  acceptedAtHour?: number
): {
  ok: boolean;
  activeContractOrderIds: string[];
  message: string;
} {
  const en = lang === 'en';
  const cap = Math.max(1, Math.min(4, Math.floor(maxContracts)));
  const cleanActive = activeContractOrderIds.filter((id) =>
    deliveries.some((d) => d.id === id && !d.delivered)
  );

  if (!isNight) {
    return {
      ok: false,
      activeContractOrderIds: cleanActive,
      message: en
        ? 'No orders available during the day. Return at dusk.'
        : 'Nenhum pedido disponível durante o dia. Volte ao anoitecer.',
    };
  }

  const target = deliveries.find((d) => d.id === orderId);
  if (!target) {
    return {
      ok: false,
      activeContractOrderIds: cleanActive,
      message: en ? 'Order not found on the Board.' : 'Pedido não encontrado no Mural.',
    };
  }
  if (target.delivered) {
    return {
      ok: false,
      activeContractOrderIds: cleanActive,
      message: en ? 'This delivery was already completed today!' : 'Esta entrega já foi concluída hoje!',
    };
  }

  const townDisp = getTownName(target.townId, lang, target.townName);
  const potionDisp = getPotionName(target.potionId, lang);

  if (cleanActive.includes(target.id)) {
    return {
      ok: true,
      activeContractOrderIds: cleanActive,
      message: en
        ? `Active order: Delivery #${target.orderNumber} (${townDisp}).`
        : `Contrato ativo: Entrega #${target.orderNumber} (${townDisp}).`,
    };
  }

  const occupiedCount = Math.max(
    cleanActive.length,
    carriedParcels.length + (droppedBoxTownId ? 1 : 0)
  );
  if (occupiedCount >= cap) {
    return {
      ok: false,
      activeContractOrderIds: cleanActive,
      message:
        cap >= 2
          ? en
            ? `You already have ${cap} active parcels/contracts (hands + dragonfly rack).`
            : `Você já está com ${cap} encomendas/contratos ativos (mãos + bagageiro da libélula).`
          : en
          ? 'Finish or deliver your current order first.'
          : 'Conclua ou embale sua entrega atual primeiro.',
    };
  }

  if (typeof acceptedAtHour === 'number' && Number.isFinite(acceptedAtHour)) {
    target.acceptedAtHour = acceptedAtHour;
    target.acceptedAtText = formatClock(acceptedAtHour);
  }

  const nextActive = [...cleanActive, target.id];
  const ordLabelEn =
    nextActive.length === 2
      ? '2nd'
      : nextActive.length === 3
      ? '3rd'
      : `${nextActive.length}th`;
  return {
    ok: true,
    activeContractOrderIds: nextActive,
    message:
      nextActive.length >= 2
        ? en
          ? `${ordLabelEn} Contract accepted: ${potionDisp} for ${townDisp}!`
          : `${nextActive.length}º Contrato aceito: ${potionDisp} para ${townDisp}!`
        : en
        ? `Contract accepted: ${potionDisp} for ${townDisp}!`
        : `Contrato aceito: ${potionDisp} para ${townDisp}!`,
  };
}

export function derivePackedBoxesFromParcels(
  parcels: ReadonlyArray<Pick<CarriedParcel, 'townId'>>
): PackedBoxInventory {
  const out = createEmptyPackedBoxes();
  for (const p of parcels) {
    out[p.townId] = (out[p.townId] ?? 0) + 1;
  }
  return out;
}

export function swapCarriedParcelSlots(
  parcels: ReadonlyArray<CarriedParcel>,
  lang: GameLanguage = 'pt-BR',
  preferredOrderId?: string
): { ok: boolean; parcels: CarriedParcel[]; message: string } {
  const en = lang === 'en';
  if (parcels.length <= 1) {
    return {
      ok: false,
      parcels: [...parcels],
      message: en
        ? 'You are only carrying 1 parcel right now.'
        : 'Você só está carregando 1 encomenda no momento.',
    };
  }
  const handIdx = Math.max(
    0,
    parcels.findIndex((p) => p.slot === 'hand')
  );
  const ordered = [
    parcels[handIdx],
    ...parcels.slice(handIdx + 1),
    ...parcels.slice(0, handIdx),
  ];
  let rotated: CarriedParcel[];
  const preferredIdx = preferredOrderId
    ? ordered.findIndex((p) => p.orderId === preferredOrderId)
    : -1;
  if (preferredIdx > 0) {
    rotated = [
      ordered[preferredIdx],
      ...ordered.slice(0, preferredIdx),
      ...ordered.slice(preferredIdx + 1),
    ];
  } else {
    rotated = [...ordered.slice(1), ordered[0]];
  }
  const normalized = rotated.map((p, idx) => ({
    ...p,
    slot: idx === 0 ? ('hand' as const) : ('rack' as const),
  }));
  const handNow = normalized[0];
  const potionDisp = getPotionName(handNow.potionId, lang);
  const townDisp = getTownName(handNow.townId, lang, handNow.townName);
  return {
    ok: true,
    parcels: normalized,
    message: en
      ? `Now holding in hand: ${potionDisp} -> ${handNow.recipient} (${townDisp}).`
      : `Agora segurando na mão: ${potionDisp} -> ${handNow.recipient} (${townDisp}).`,
  };
}

export function packOrderIntoCarriedParcels(
  order: DeliveryOrder,
  craftedPotions: PotionInventory,
  carriedParcels: ReadonlyArray<CarriedParcel>,
  activeContractOrderIds: ReadonlyArray<string>,
  maxParcels = 1,
  reinforced = false,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  carriedParcels: CarriedParcel[];
  packedBoxes: PackedBoxInventory;
  packedSlot: 'hand' | 'rack' | null;
  message: string;
} {
  const en = lang === 'en';
  const cap = Math.max(1, Math.min(4, Math.floor(maxParcels)));
  if (activeContractOrderIds.length === 0) {
    return {
      ok: false,
      craftedPotions,
      carriedParcels: [...carriedParcels],
      packedBoxes: derivePackedBoxesFromParcels(carriedParcels),
      packedSlot: null,
      message: en
        ? 'Select an active order from the Order Board first.'
        : 'Escolha primeiro um pedido ativo no Mural de Pedidos.',
    };
  }
  if (!activeContractOrderIds.includes(order.id)) {
    return {
      ok: false,
      craftedPotions,
      carriedParcels: [...carriedParcels],
      packedBoxes: derivePackedBoxesFromParcels(carriedParcels),
      packedSlot: null,
      message: en
        ? 'Only the potion for a selected board order can be packed.'
        : 'Apenas a poção de um pedido selecionado no Mural pode ser embalada.',
    };
  }
  if (carriedParcels.some((p) => p.orderId === order.id)) {
    return {
      ok: false,
      craftedPotions,
      carriedParcels: [...carriedParcels],
      packedBoxes: derivePackedBoxesFromParcels(carriedParcels),
      packedSlot: null,
      message: en
        ? `Parcel for Order #${order.orderNumber} is already packed!`
        : `A encomenda do Pedido #${order.orderNumber} já está embalada!`,
    };
  }
  if (carriedParcels.length >= cap) {
    return {
      ok: false,
      craftedPotions,
      carriedParcels: [...carriedParcels],
      packedBoxes: derivePackedBoxesFromParcels(carriedParcels),
      packedSlot: null,
      message:
        cap >= 2
          ? en
            ? `Hands and dragonfly rear rack are already full with ${cap} parcels.`
            : `Mãos e bagageiro da libélula já estão ocupados com ${cap} encomendas.`
          : en
          ? 'Deliver your current parcel before packing another.'
          : 'Conclua ou entregue sua encomenda atual antes de embalar outra.',
    };
  }
  const reqCount = getOrderRequiredCount(order);
  const availableCount = craftedPotions[order.potionId] ?? 0;
  const potionDisp = getPotionName(order.potionId, lang);
  const townDisp = getTownName(order.townId, lang, order.townName);
  if (availableCount < reqCount) {
    return {
      ok: false,
      craftedPotions,
      carriedParcels: [...carriedParcels],
      packedBoxes: derivePackedBoxesFromParcels(carriedParcels),
      packedSlot: null,
      message:
        reqCount > 1
          ? en
            ? `Brew ${reqCount}x loose ${potionDisp} in the Cauldron first (${availableCount}/${reqCount}).`
            : `Falta preparar ${reqCount}x ${potionDisp} soltas no Caldeirão (você tem ${availableCount}/${reqCount}).`
          : en
          ? `Brew loose ${potionDisp} in the Cauldron before packing.`
          : `Falta preparar ${potionDisp} solta no Caldeirão antes de embalar.`,
    };
  }

  const hasHand = carriedParcels.some((p) => p.slot === 'hand');
  const slot: 'hand' | 'rack' = hasHand ? 'rack' : 'hand';
  const houseNumber =
    order.houseNumber ?? getDeliverySpotById(order.townId, order.houseId).houseNumber;
  const nextPotions: PotionInventory = {
    ...craftedPotions,
    [order.potionId]: availableCount - reqCount,
  };
  const newParcel: CarriedParcel = {
    orderId: order.id,
    townId: order.townId,
    townName: order.townName,
    recipient: order.recipient,
    houseId: order.houseId,
    houseNumber,
    houseLabel: order.houseLabel,
    potionId: order.potionId,
    potionName: order.potionName,
    potionCount: reqCount,
    reinforced,
    slot,
  };
  const nextParcels = [...carriedParcels, newParcel];
  const qtyText = reqCount > 1 ? ` (${reqCount}x ${en ? 'bottles' : 'frascos'})` : '';
  return {
    ok: true,
    craftedPotions: nextPotions,
    carriedParcels: nextParcels,
    packedBoxes: derivePackedBoxesFromParcels(nextParcels),
    packedSlot: slot,
    message:
      slot === 'rack'
        ? en
          ? `${getPackedBoxLabel(townDisp, lang)}${qtyText} sealed and strapped to the dragonfly rear rack!`
          : `${getPackedBoxLabel(townDisp, lang)}${qtyText} lacrada e acomodada na traseira de madeira da libélula!`
        : en
        ? `${getPackedBoxLabel(townDisp, lang)}${qtyText} sealed with straw, twine & wax!`
        : `${getPackedBoxLabel(townDisp, lang)}${qtyText} lacrada com palha, barbante e cera!`,
  };
}

export function abandonOrderContract(
  orderIdToAbandon: string | null,
  activeContractOrderIds: ReadonlyArray<string>,
  deliveries: DeliveryOrder[],
  craftedPotions: PotionInventory,
  carriedParcels: ReadonlyArray<CarriedParcel>,
  droppedBoxTownId: TownId | null = null,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  activeContractOrderIds: string[];
  craftedPotions: PotionInventory;
  carriedParcels: CarriedParcel[];
  packedBoxes: PackedBoxInventory;
  droppedBoxTownId: TownId | null;
  refundedPotion: boolean;
  message: string;
} {
  const en = lang === 'en';
  const targetId = orderIdToAbandon ?? activeContractOrderIds[activeContractOrderIds.length - 1] ?? null;
  const active = targetId
    ? deliveries.find((d) => d.id === targetId && !d.delivered) ?? null
    : null;

  if (!active || !activeContractOrderIds.includes(active.id)) {
    return {
      ok: false,
      activeContractOrderIds: [...activeContractOrderIds],
      craftedPotions,
      carriedParcels: [...carriedParcels],
      packedBoxes: derivePackedBoxesFromParcels(carriedParcels),
      droppedBoxTownId,
      refundedPotion: false,
      message: en ? 'No active contract to cancel.' : 'Nenhum contrato ativo para cancelar.',
    };
  }

  const nextIds = activeContractOrderIds.filter((id) => id !== active.id);
  const matchingParcels = carriedParcels.filter((p) => p.orderId === active.id);
  let remainingParcels = carriedParcels.filter((p) => p.orderId !== active.id);
  // Ensure one remaining parcel occupies hand slot if no hand parcel remains
  if (remainingParcels.length > 0 && !remainingParcels.some((p) => p.slot === 'hand')) {
    remainingParcels = remainingParcels.map((p, idx) =>
      idx === 0 ? { ...p, slot: 'hand' as const } : { ...p, slot: 'rack' as const }
    );
  }

  const refundedCount = matchingParcels.reduce(
    (sum, p) => sum + Math.max(1, p.potionCount ?? 1),
    0
  );
  const nextPotions: PotionInventory = { ...craftedPotions };
  if (refundedCount > 0) {
    nextPotions[active.potionId] = (nextPotions[active.potionId] ?? 0) + refundedCount;
  }
  const nextDropped = droppedBoxTownId === active.townId ? null : droppedBoxTownId;
  delete active.acceptedAtHour;
  delete active.acceptedAtText;

  return {
    ok: true,
    activeContractOrderIds: nextIds,
    craftedPotions: nextPotions,
    carriedParcels: remainingParcels,
    packedBoxes: derivePackedBoxesFromParcels(remainingParcels),
    droppedBoxTownId: nextDropped,
    refundedPotion: refundedCount > 0,
    message:
      refundedCount > 0
        ? en
          ? `Canceled Order #${active.orderNumber}. ${
              refundedCount > 1 ? `${refundedCount} loose bottles returned` : 'The loose bottle returned'
            } to your bag.`
          : `Você desistiu do Pedido #${active.orderNumber}. ${
              refundedCount > 1 ? `${refundedCount} poções retornaram` : 'A poção retornou'
            } solta para sua bolsa.`
        : en
        ? `Canceled Order #${active.orderNumber}.`
        : `Você desistiu do Pedido #${active.orderNumber}.`,
  };
}

export function packPotionIntoBox(
  order: DeliveryOrder,
  craftedPotions: PotionInventory,
  packedBoxes: PackedBoxInventory,
  activeContractOrderId?: string | null,
  lang: GameLanguage = 'pt-BR'
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  packedBoxes: PackedBoxInventory;
  message: string;
} {
  const en = lang === 'en';
  const potionDisp = getPotionName(order.potionId, lang);
  const townDisp = getTownName(order.townId, lang, order.townName);
  if (activeContractOrderId !== undefined) {
    if (!activeContractOrderId) {
      return {
        ok: false,
        craftedPotions,
        packedBoxes,
        message: en
          ? 'Pick 1 active order on the Order Board first.'
          : 'Escolha primeiro 1 pedido ativo no Mural de Pedidos.',
      };
    }
    if (order.id !== activeContractOrderId) {
      return {
        ok: false,
        craftedPotions,
        packedBoxes,
        message: en
          ? 'Only the potion for the selected Order Board contract can be packed for this trip.'
          : 'Apenas a poção do pedido selecionado no Mural pode ser embalada para esta viagem.',
      };
    }
    if ((Object.values(packedBoxes) as number[]).some((n) => n > 0)) {
      return {
        ok: false,
        craftedPotions,
        packedBoxes,
        message: en
          ? 'Finish or deliver your current order first.'
          : 'Conclua ou embale sua entrega atual primeiro.',
      };
    }
  }
  if (craftedPotions[order.potionId] <= 0) {
    return {
      ok: false,
      craftedPotions,
      packedBoxes,
      message: en
        ? `Brew loose ${potionDisp} in the Cauldron before packing.`
        : `Falta preparar ${potionDisp} solta no Caldeirão antes de embalar.`,
    };
  }
  const nextPotions: PotionInventory = {
    ...craftedPotions,
    [order.potionId]: craftedPotions[order.potionId] - 1,
  };
  const nextBoxes: PackedBoxInventory = {
    ...packedBoxes,
    [order.townId]: packedBoxes[order.townId] + 1,
  };
  return {
    ok: true,
    craftedPotions: nextPotions,
    packedBoxes: nextBoxes,
    message: en
      ? `${getPackedBoxLabel(townDisp, 'en')} sealed with straw, twine, and wax!`
      : `${getPackedBoxLabel(townDisp, 'pt-BR')} lacrada com palha, barbante e cera!`,
  };
}

export function previewCraft(
  a: IngredientId,
  b: IngredientId,
  lang: GameLanguage = 'pt-BR'
): CraftResult {
  const en = lang === 'en';
  const pair = [a, b].sort().join('+');
  const has = (id: IngredientId) => a === id || b === id;
  const hasPlant = has('flor_orvalho') || has('cogumelo_vidro') || has('folha_cinza');

  if (pair === 'cogumelo_vidro+flor_orvalho') {
    return {
      recipeId: 'elixir_orvalho',
      kind: 'order_potion',
      potionId: 'elixir_orvalho',
      title: en ? 'Dew Elixir (Loose)' : 'Elixir de Orvalho (Solto)',
      description: en
        ? 'Order from Mushroom Skylight — pack before delivering'
        : 'Encomenda da Clarabóia dos Cogumelos — embale antes de entregar',
    };
  }
  if (pair === 'cogumelo_vidro+folha_cinza') {
    return {
      recipeId: 'tonico_nevoa',
      kind: 'order_potion',
      potionId: 'tonico_nevoa',
      title: en ? 'Mist Tonic (Loose)' : 'Tônico de Névoa (Solto)',
      description: en
        ? 'Order from Mirrorwater Bridge — pack before delivering'
        : "Encomenda de Ponte do Espelho d'Água — embale antes de entregar",
    };
  }
  if (pair === 'flor_orvalho+folha_cinza') {
    return {
      recipeId: 'essencia_cinzas',
      kind: 'order_potion',
      potionId: 'essencia_cinzas',
      title: en ? 'Ash Essence (Loose)' : 'Essência de Cinzas (Solta)',
      description: en
        ? "Order from Willow's Hollow Root — pack before delivering"
        : 'Encomenda da Raiz Oca do Salgueiro — embale antes de entregar',
    };
  }
  if (has('esporo_dourado') && hasPlant) {
    return {
      recipeId: 'elixir_orvalho',
      kind: 'order_potion',
      potionId: 'elixir_orvalho',
      title: en ? 'Dew Elixir (Rare)' : 'Elixir de Orvalho (Raro)',
      description: en
        ? 'Catalyzed with Golden Spore — ready to pack or store'
        : 'Catalisado com Esporo Dourado — pronto para embalar ou guardar',
    };
  }
  if (has('lagrima_espelho') && hasPlant) {
    return {
      recipeId: 'tonico_nevoa',
      kind: 'order_potion',
      potionId: 'tonico_nevoa',
      title: en ? 'Mist Tonic (Rare)' : 'Tônico de Névoa (Raro)',
      description: en
        ? 'Catalyzed with Mirror Tear — ready to pack or store'
        : 'Catalisado com Lágrima do Espelho — pronto para embalar ou guardar',
    };
  }
  if (has('seiva_salgueiro') && hasPlant) {
    return {
      recipeId: 'essencia_cinzas',
      kind: 'order_potion',
      potionId: 'essencia_cinzas',
      title: en ? 'Ash Essence (Rare)' : 'Essência de Cinzas (Rara)',
      description: en
        ? 'Catalyzed with Willow Sap — ready to pack or store'
        : 'Catalisado com Seiva de Salgueiro — pronto para embalar ou guardar',
    };
  }
  if (pair === 'oleo_luminoso+resina') {
    return {
      recipeId: 'oleo_solar',
      kind: 'lantern_oil',
      oilGain: 30,
      oilFlaskGain: 2,
      title: en ? 'Solar Oil' : 'Óleo Solar',
      description: en
        ? '+2 oil flasks [R] and +30% lantern oil'
        : '+2 frascos de óleo [R] e +30% no lampião',
    };
  }
  if (pair === 'flor_orvalho+oleo_luminoso') {
    return {
      recipeId: 'oleo_brasa',
      kind: 'lantern_oil',
      oilGain: 35,
      oilFlaskGain: 1,
      healthGain: 15,
      title: en ? 'Ember Oil' : 'Óleo de Brasa',
      description: en
        ? '+1 oil flask [R], +35% lantern oil & +15 HP'
        : '+1 frasco de óleo [R], +35% no lampião e +15 de vida',
    };
  }
  if (pair === 'cogumelo_vidro+oleo_luminoso') {
    return {
      recipeId: 'oleo_cristalino',
      kind: 'lantern_oil',
      oilGain: 20,
      oilFlaskGain: 1,
      fairySweetGain: 1,
      title: en ? 'Crystal Oil' : 'Óleo Cristalino',
      description: en
        ? '+1 oil flask [R], +20% oil & +1 Fairy Sweet [T]'
        : '+1 frasco de óleo [R], +20% óleo e +1 Doce de Fada [T]',
    };
  }
  if (pair === 'folha_cinza+oleo_luminoso') {
    return {
      recipeId: 'oleo_cinzas',
      kind: 'lantern_oil',
      oilGain: 20,
      oilFlaskGain: 1,
      sprintTonicGain: 1,
      title: en ? 'Feather Oil' : 'Óleo de Penas',
      description: en
        ? '+1 oil flask [R], +20% oil & +1 Sprint Tonic [K]'
        : '+1 frasco de óleo [R], +20% óleo e +1 Tônico de Corrida [K]',
    };
  }
  if (pair === 'flor_orvalho+resina') {
    return {
      recipeId: 'cura_campestre',
      kind: 'field_tonic',
      healthPotionGain: 1,
      healthGain: 15,
      title: en ? 'Healing Potion' : 'Poção de Cura',
      description: en
        ? '+1 healing flask & +15 instant HP'
        : '+1 frasco de cura e +15 de vida imediata',
    };
  }
  if (pair === 'cogumelo_vidro+resina') {
    return {
      recipeId: 'frasco_suspiro',
      kind: 'field_tonic',
      healthPotionGain: 1,
      soundFlaskGain: 1,
      title: en ? 'Sigh Flask' : 'Frasco de Suspiro',
      description: en
        ? '+1 healing flask & +1 Sound Flask [G]'
        : '+1 frasco de cura e +1 Frasco de Som [G]',
    };
  }
  if (pair === 'folha_cinza+resina') {
    return {
      recipeId: 'tonico_agilidade',
      kind: 'field_tonic',
      healthPotionGain: 1,
      sprintTonicGain: 1,
      title: en ? 'Swift Tonic' : 'Tônico Veloz',
      description: en
        ? '+1 healing flask & +1 Sprint Tonic [K]'
        : '+1 frasco de cura e +1 Tônico de Corrida [K]',
    };
  }
  if (pair === 'flor_campo+frutinha_arbusto') {
    return {
      recipeId: 'tonico_floral',
      kind: 'field_tonic',
      healthPotionGain: 1,
      sprintTonicGain: 1,
      healthGain: 20,
      title: en ? 'Floral Tonic' : 'Tônico Floral',
      description: en
        ? '+1 healing flask, +1 Sprint Tonic [K] & +20 HP'
        : '+1 frasco de cura, +1 Tônico de Corrida [K] e +20 de vida',
    };
  }
  if (pair === 'flor_agua+fruta_silvestre') {
    return {
      recipeId: 'unguento_lacustre',
      kind: 'field_tonic',
      warmElixirGain: 1,
      healthGain: 20,
      title: en ? 'Lake Balm' : 'Bálsamo Lacustre',
      description: en
        ? '+1 Thermal Elixir [J] & +20 HP'
        : '+1 Elixir Térmico [J] e +20 de vida',
    };
  }
  if (pair === 'oleo_luminoso+pena_coruja') {
    return {
      recipeId: 'oleo_plumagem',
      kind: 'lantern_oil',
      oilGain: 35,
      oilFlaskGain: 2,
      title: en ? 'Plume Oil' : 'Óleo de Plumagem',
      description: en
        ? '+2 oil flasks [R] & +35% lantern oil'
        : '+2 frascos de óleo [R] e +35% no lampião',
    };
  }
  if (pair === 'asa_morcego+flor_campo') {
    return {
      recipeId: 'elixir_eco_noturno',
      kind: 'field_tonic',
      soundFlaskGain: 1,
      sprintTonicGain: 1,
      healthGain: 15,
      title: en ? 'Night-Echo Elixir' : 'Elixir Eco-Noturno',
      description: en
        ? '+1 Sound Flask [G], +1 Sprint Tonic [K] & +15 HP'
        : '+1 Frasco de Som [G], +1 Tônico de Corrida [K] e +15 de vida',
    };
  }
  if (pair === 'asa_morcego+oleo_luminoso') {
    return {
      recipeId: 'oleo_morcego',
      kind: 'lantern_oil',
      oilGain: 40,
      oilFlaskGain: 2,
      title: en ? 'Nightwing Lantern Oil' : 'Óleo Sombrio de Asa',
      description: en
        ? '+2 oil flasks [R] & +40% lantern oil'
        : '+2 frascos de óleo [R] e +40% no lampião',
    };
  }
  if (has('esporo_dourado') || has('lagrima_espelho') || has('seiva_salgueiro')) {
    return {
      kind: 'field_tonic',
      oilGain: 45,
      healthPotionGain: 2,
      title: en ? 'Concentrated Town Elixir' : 'Elixir Concentrado da Cidade',
      description: en
        ? '+2 healing flasks & +45% lantern oil'
        : '+2 frascos de cura e +45% de óleo no lampião',
    };
  }
  if (a === 'oleo_luminoso' || b === 'oleo_luminoso') {
    return {
      recipeId: 'oleo_solar',
      kind: 'lantern_oil',
      oilGain: 20,
      oilFlaskGain: 1,
      title: en ? 'Luminous Oil Flask' : 'Frasco de Óleo Luminoso',
      description: en
        ? '+1 oil flask [R] & +20% lantern oil'
        : '+1 frasco de óleo [R] e +20% no lampião',
    };
  }
  if (a === 'resina' || b === 'resina') {
    return {
      recipeId: 'cura_campestre',
      kind: 'field_tonic',
      healthPotionGain: 1,
      title: en ? 'Travel Potion' : 'Poção de Viagem',
      description: en ? '+1 healing flask in backpack' : '+1 frasco de cura na mochila',
    };
  }

  return {
    kind: 'field_tonic',
    oilGain: 20,
    healthPotionGain: 1,
    title: en ? 'Pure Herb Extract' : 'Extrato Puro de Ervas',
    description: en ? '+1 healing flask & +20% oil' : '+1 frasco de cura e +20% óleo',
  };
}

export const MAX_CAULDRON_INGREDIENTS = 3;

export const INGREDIENT_BREW_HEX: Record<IngredientId, number> = {
  flor_orvalho: 0x42b8e8,
  cogumelo_vidro: 0x9c5ee8,
  folha_cinza: 0x6ab88a,
  flor_campo: 0xf7c948,
  flor_floresta: 0xd957c8,
  flor_agua: 0xff8fbd,
  fruta_silvestre: 0xe64553,
  frutinha_arbusto: 0xb842b8,
  oleo_luminoso: 0xf09d30,
  resina: 0x5eb848,
  pena_coruja: 0xb8a3cf,
  asa_morcego: 0x6c4d96,
  esporo_dourado: 0xf5cc42,
  lagrima_espelho: 0x68c4ff,
  seiva_salgueiro: 0xd97336,
};

export interface CauldronMixEvaluation {
  state: 'empty' | 'brewing' | 'ready' | 'spoiled';
  ingredients: IngredientId[];
  craftResult: CraftResult | null;
  brewHex: number;
  emissiveHex: number;
  bonusExtraBottle: boolean;
  statusLabel: string;
}

function blendRgbHex(colors: number[]): number {
  if (colors.length === 0) return 0x3b2c22;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const hex of colors) {
    r += (hex >> 16) & 0xff;
    g += (hex >> 8) & 0xff;
    b += hex & 0xff;
  }
  const n = colors.length;
  return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n);
}

function scaleHexColor(hex: number, factor: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
}

function getReadyBrewColors(res: CraftResult): { brewHex: number; emissiveHex: number } {
  if (res.kind === 'order_potion') {
    if (res.potionId === 'elixir_orvalho') {
      return { brewHex: 0x4ee0ff, emissiveHex: 0x1e8ec4 };
    }
    if (res.potionId === 'tonico_nevoa') {
      return { brewHex: 0xb97cff, emissiveHex: 0x6c35bd };
    }
    if (res.potionId === 'nectar_campestre') {
      return { brewHex: 0xffc84d, emissiveHex: 0xb87212 };
    }
    if (res.potionId === 'infusao_silvestre') {
      return { brewHex: 0xeb5278, emissiveHex: 0x941f40 };
    }
    if (res.potionId === 'filtro_lacustre') {
      return { brewHex: 0x42e0c8, emissiveHex: 0x12877a };
    }
    if (res.potionId === 'elixir_crepusculo') {
      return { brewHex: 0x8f7cff, emissiveHex: 0x4b2f9e };
    }
    if (res.potionId === 'soro_asa_noturna') {
      return { brewHex: 0xa66eff, emissiveHex: 0x5726a8 };
    }
    if (res.potionId === 'orvalho_lunar') {
      return { brewHex: 0x99f2ff, emissiveHex: 0x2f94b5 };
    }
    if (res.potionId === 'elixir_asa_dourada') {
      return { brewHex: 0xffd257, emissiveHex: 0xc47e14 };
    }
    return { brewHex: 0x56d9a6, emissiveHex: 0x1e805c };
  }
  if (res.kind === 'lantern_oil') {
    return { brewHex: 0xffb347, emissiveHex: 0xc26510 };
  }
  if (res.recipeId === 'elixir_termico' || res.recipeId === 'unguento_lacustre' || res.warmElixirGain) {
    return { brewHex: 0xff7b29, emissiveHex: 0xc43c08 };
  }
  return { brewHex: 0xff5263, emissiveHex: 0xa31a29 };
}

function resolveStrictTwoIngredientCraft(
  a: IngredientId,
  b: IngredientId,
  lang: GameLanguage = 'pt-BR'
): CraftResult | null {
  if (a === b) return null;
  const pair = [a, b].sort().join('+');
  const has = (id: IngredientId) => a === id || b === id;
  const hasPlant = has('flor_orvalho') || has('cogumelo_vidro') || has('folha_cinza');

  if (pair === 'cogumelo_vidro+flor_orvalho') {
    return previewCraft(a, b, lang);
  }
  if (pair === 'cogumelo_vidro+folha_cinza') {
    return previewCraft(a, b, lang);
  }
  if (pair === 'flor_orvalho+folha_cinza') {
    return previewCraft(a, b, lang);
  }
  if (
    (has('esporo_dourado') && hasPlant) ||
    (has('lagrima_espelho') && hasPlant) ||
    (has('seiva_salgueiro') && hasPlant)
  ) {
    return previewCraft(a, b, lang);
  }
  if (pair === 'oleo_luminoso+resina') {
    return previewCraft(a, b, lang);
  }
  if (has('oleo_luminoso') && hasPlant) {
    return previewCraft(a, b, lang);
  }
  if (has('resina') && hasPlant) {
    return previewCraft(a, b, lang);
  }
  // Receitas de campo & óleo (2 ingredientes: flores de bioma, penas e asas de morcego)
  if (
    pair === 'flor_campo+frutinha_arbusto' ||
    pair === 'flor_agua+fruta_silvestre' ||
    pair === 'oleo_luminoso+pena_coruja' ||
    pair === 'asa_morcego+flor_campo' ||
    pair === 'asa_morcego+oleo_luminoso'
  ) {
    return previewCraft(a, b, lang);
  }
  return null;
}

export function evaluateCauldronMix(
  items: IngredientId[],
  lang: GameLanguage = 'pt-BR'
): CauldronMixEvaluation {
  const en = lang === 'en';
  const list = items.slice(0, MAX_CAULDRON_INGREDIENTS);
  if (list.length === 0) {
    return {
      state: 'empty',
      ingredients: [],
      craftResult: null,
      brewHex: 0x3b2c22,
      emissiveHex: 0x140d09,
      bonusExtraBottle: false,
      statusLabel: en ? 'Empty Cauldron' : 'Caldeirão Vazio',
    };
  }

  if (list.length === 1) {
    const c = INGREDIENT_BREW_HEX[list[0]];
    return {
      state: 'brewing',
      ingredients: list,
      craftResult: null,
      brewHex: c,
      emissiveHex: scaleHexColor(c, 0.42),
      bonusExtraBottle: false,
      statusLabel: en
        ? `Mix (${list.length}/3) — add another ingredient`
        : `Mistura (${list.length}/3) — adicione outro ingrediente`,
    };
  }

  if (list.length === 2) {
    const strict = resolveStrictTwoIngredientCraft(list[0], list[1], lang);
    if (strict) {
      const { brewHex, emissiveHex } = getReadyBrewColors(strict);
      return {
        state: 'ready',
        ingredients: list,
        craftResult: strict,
        brewHex,
        emissiveHex,
        bonusExtraBottle: false,
        statusLabel: en ? `${strict.title} ready!` : `${strict.title} pronta!`,
      };
    }
    const blended = blendRgbHex(list.map((id) => INGREDIENT_BREW_HEX[id]));
    return {
      state: 'brewing',
      ingredients: list,
      craftResult: null,
      brewHex: blended,
      emissiveHex: scaleHexColor(blended, 0.35),
      bonusExtraBottle: false,
      statusLabel: en
        ? 'Incomplete mix (2/3) — add another or empty [F]'
        : 'Mistura incompleta (2/3) — adicione outro ou esvazie [F]',
    };
  }

  // 3 ingredients: dedicated 3-ingredient recipes first, then valid base pair + compatible catalyst/booster
  const [i0, i1, i2] = list;
  const sortedKey = [i0, i1, i2].sort().join('+');
  if (sortedKey === 'flor_orvalho+folha_cinza+oleo_luminoso') {
    const warmCraft: CraftResult = {
      recipeId: 'elixir_termico',
      kind: 'field_tonic',
      warmElixirGain: 1,
      title: en ? 'Thermal Elixir' : 'Elixir Térmico',
      description: en
        ? '+1 Thermal Elixir [J] (cold-immune for 2 min)'
        : '+1 Elixir Térmico [J] (imune ao frio por 2 min)',
    };
    const { brewHex, emissiveHex } = getReadyBrewColors(warmCraft);
    return {
      state: 'ready',
      ingredients: list,
      craftResult: warmCraft,
      brewHex,
      emissiveHex,
      bonusExtraBottle: false,
      statusLabel: en ? 'Thermal Elixir ready!' : 'Elixir Térmico pronto!',
    };
  }

  // Poções complexas de entrega (3 ingredientes: flores de bioma + frutas/gotas de animais)
  const complexThreeSpecs: Record<
    string,
    { potionId: PotionId; titlePt: string; titleEn: string; descPt: string; descEn: string }
  > = {
    'flor_campo+frutinha_arbusto+resina': {
      potionId: 'nectar_campestre',
      titlePt: 'Néctar Campestre (Solto)',
      titleEn: 'Meadow Nectar (Loose)',
      descPt: 'Encomenda complexa — embale na Bancada antes de entregar',
      descEn: 'Complex order — pack at the Workbench before delivering',
    },
    'flor_floresta+fruta_silvestre+pena_coruja': {
      potionId: 'infusao_silvestre',
      titlePt: 'Infusão Silvestre (Solta)',
      titleEn: 'Woodland Infusion (Loose)',
      descPt: 'Encomenda complexa — embale na Bancada antes de entregar',
      descEn: 'Complex order — pack at the Workbench before delivering',
    },
    'flor_agua+flor_orvalho+resina': {
      potionId: 'filtro_lacustre',
      titlePt: 'Filtro Lacustre (Solto)',
      titleEn: 'Lake Filter (Loose)',
      descPt: 'Encomenda complexa — embale na Bancada antes de entregar',
      descEn: 'Complex order — pack at the Workbench before delivering',
    },
    'flor_floresta+fruta_silvestre+oleo_luminoso': {
      potionId: 'elixir_crepusculo',
      titlePt: 'Elixir do Crepúsculo (Solto)',
      titleEn: 'Twilight Elixir (Loose)',
      descPt: 'Encomenda complexa — embale na Bancada antes de entregar',
      descEn: 'Complex order — pack at the Workbench before delivering',
    },
    'asa_morcego+flor_floresta+flor_orvalho': {
      potionId: 'soro_asa_noturna',
      titlePt: 'Soro de Asa Noturna (Solto)',
      titleEn: 'Nightwing Serum (Loose)',
      descPt: 'Encomenda noturna — embale na Bancada antes de entregar',
      descEn: 'Nocturnal order — pack at the Workbench before delivering',
    },
    'asa_morcego+flor_agua+resina': {
      potionId: 'orvalho_lunar',
      titlePt: 'Orvalho Lunar (Solto)',
      titleEn: 'Lunar Dew (Loose)',
      descPt: 'Encomenda noturna — embale na Bancada antes de entregar',
      descEn: 'Nocturnal order — pack at the Workbench before delivering',
    },
    'flor_campo+oleo_luminoso+pena_coruja': {
      potionId: 'elixir_asa_dourada',
      titlePt: 'Elixir Asa-Dourada (Solto)',
      titleEn: 'Gilded Wing Elixir (Loose)',
      descPt: 'Encomenda complexa — embale na Bancada antes de entregar',
      descEn: 'Complex order — pack at the Workbench before delivering',
    },
  };

  const complexMatch = complexThreeSpecs[sortedKey];
  if (complexMatch) {
    const complexCraft: CraftResult = {
      recipeId: complexMatch.potionId,
      kind: 'order_potion',
      potionId: complexMatch.potionId,
      title: en ? complexMatch.titleEn : complexMatch.titlePt,
      description: en ? complexMatch.descEn : complexMatch.descPt,
    };
    const { brewHex, emissiveHex } = getReadyBrewColors(complexCraft);
    return {
      state: 'ready',
      ingredients: list,
      craftResult: complexCraft,
      brewHex,
      emissiveHex,
      bonusExtraBottle: false,
      statusLabel: en ? `${complexCraft.title} ready!` : `${complexCraft.title} pronta!`,
    };
  }

  const triples: Array<[IngredientId, IngredientId, IngredientId]> = [
    [i0, i1, i2],
    [i0, i2, i1],
    [i1, i2, i0],
  ];

  for (const [a, b, extra] of triples) {
    const base = resolveStrictTwoIngredientCraft(a, b, lang);
    if (!base) continue;

    if (base.kind === 'order_potion' && base.potionId) {
      const reqList = getPotionIngredients(base.potionId);
      const reqA = reqList[0];
      const reqB = reqList[1] ?? reqList[0];
      const matchingRare: Partial<Record<PotionId, IngredientId>> = {
        elixir_orvalho: 'esporo_dourado',
        tonico_nevoa: 'lagrima_espelho',
        essencia_cinzas: 'seiva_salgueiro',
      };
      if (extra === matchingRare[base.potionId]) {
        const { brewHex, emissiveHex } = getReadyBrewColors(base);
        const potionLabel = getPotionName(base.potionId, lang);
        return {
          state: 'ready',
          ingredients: list,
          craftResult: {
            ...base,
            title: en ? `${potionLabel} (Catalyzed)` : `${potionLabel} (Catalisada)`,
          },
          brewHex,
          emissiveHex,
          bonusExtraBottle: true,
          statusLabel: en
            ? `${potionLabel} catalyzed (+1 bonus bottle)!`
            : `${potionLabel} catalisada (+1 frasco bônus)!`,
        };
      }
      // Duplicate of one of the exact base plants (e.g. player accidentally dropped same plant twice then fixed on 3rd)
      if ((a === reqA && b === reqB && (extra === reqA || extra === reqB)) || (a === reqB && b === reqA && (extra === reqA || extra === reqB))) {
        const { brewHex, emissiveHex } = getReadyBrewColors(base);
        return {
          state: 'ready',
          ingredients: list,
          craftResult: base,
          brewHex,
          emissiveHex,
          bonusExtraBottle: false,
          statusLabel: en ? `${base.title} ready!` : `${base.title} pronta!`,
        };
      }
    }

    if (base.kind === 'lantern_oil' && (extra === 'oleo_luminoso' || extra === 'resina' || extra === 'pena_coruja')) {
      const boosted: CraftResult = {
        ...base,
        oilGain: (base.oilGain ?? 20) + 15,
        oilFlaskGain: Math.min(2, (base.oilFlaskGain ?? 1) + 1),
        title: en ? 'Concentrated Solar Oil' : 'Óleo Solar Concentrado',
      };
      const { brewHex, emissiveHex } = getReadyBrewColors(boosted);
      return {
        state: 'ready',
        ingredients: list,
        craftResult: boosted,
        brewHex,
        emissiveHex,
        bonusExtraBottle: false,
        statusLabel: en ? 'Concentrated Solar Oil ready!' : 'Óleo Solar Concentrado pronto!',
      };
    }

    if (base.kind === 'field_tonic' && extra === 'resina') {
      const boosted: CraftResult = {
        ...base,
        healthPotionGain: (base.healthPotionGain ?? 1) + 1,
        title: en ? 'Concentrated Healing Potion' : 'Poção de Cura Concentrada',
      };
      const { brewHex, emissiveHex } = getReadyBrewColors(boosted);
      return {
        state: 'ready',
        ingredients: list,
        craftResult: boosted,
        brewHex,
        emissiveHex,
        bonusExtraBottle: false,
        statusLabel: en ? 'Concentrated Healing Potion ready!' : 'Poção de Cura Concentrada pronta!',
      };
    }
  }

  // Incompatible 3-ingredient mixture spoils into murky sludge requiring [F] empty
  return {
    state: 'spoiled',
    ingredients: list,
    craftResult: null,
    brewHex: 0x4d3c2d,
    emissiveHex: 0x17110b,
    bonusExtraBottle: false,
    statusLabel: en
      ? 'Spoiled mixture — [F] Empty Cauldron'
      : 'Mistura estragada — [F] Esvaziar Caldeirão',
  };
}

export const TOWN_IDS: readonly TownId[] = [
  'mushroom_skylight',
  'mirror_bridge',
  'willow_root',
];

const TOWN_COORDS_BY_ID: Record<TownId, { x: number; z: number }> = {
  mushroom_skylight: TOWN_A,
  mirror_bridge: TOWN_B,
  willow_root: TOWN_C,
};

const TOWN_POTION_BY_ID: Record<TownId, PotionId> = {
  mushroom_skylight: 'elixir_orvalho',
  mirror_bridge: 'tonico_nevoa',
  willow_root: 'essencia_cinzas',
};

// Progressão gradual de pedidos por dia:
// Dias 1-2: apenas itens simples ao redor da cabana (2 ingredientes).
// Dia 3: introduz flores de bioma / resina (nível intermediário).
// Dia 4+: desbloqueia receitas profundas da mata e gotas de animais noturnos (morcego, coruja, raposa/besouro).
const TOWN_MID_POTIONS_BY_ID: Record<TownId, readonly PotionId[]> = {
  mushroom_skylight: ['nectar_campestre', 'filtro_lacustre'],
  mirror_bridge: ['filtro_lacustre', 'nectar_campestre'],
  willow_root: ['nectar_campestre', 'filtro_lacustre'],
};

const TOWN_LATE_POTIONS_BY_ID: Record<TownId, readonly PotionId[]> = {
  mushroom_skylight: ['infusao_silvestre', 'soro_asa_noturna', 'elixir_crepusculo'],
  mirror_bridge: ['filtro_lacustre', 'orvalho_lunar', 'nectar_campestre'],
  willow_root: ['elixir_asa_dourada', 'orvalho_lunar', 'elixir_crepusculo'],
};

export function getComplexPotionsForDay(townId: TownId, day: number): readonly PotionId[] {
  if (day <= 2) return [];
  if (day === 3) return TOWN_MID_POTIONS_BY_ID[townId];
  return TOWN_LATE_POTIONS_BY_ID[townId];
}

function formatPotionRecipeLabelPt(potionId: PotionId): string {
  return getPotionIngredients(potionId)
    .map((id) => INGREDIENT_NAMES[id])
    .join(' + ');
}

const RECIPIENTS_A = ['Boticária Elara', 'Esporólogo Milo', 'Guardião Ivo'];
const RECIPIENTS_B = ['Faroleiro Orin', 'Barqueira Selene', 'Vidraceiro Bram'];
const RECIPIENTS_C = ['Tecelã Nori', 'Escultor Tarek', 'Vigia Lira'];
const TAG_POOL: OrderTag[] = ['receita pura', 'entrega urgente', 'selo noturno'];
// Pedidos urgentes não podem aparecer no Dia 1; apenas a partir do Dia 2 em diante
const DAY1_TAG_POOL: OrderTag[] = ['receita pura', 'selo noturno'];

function resolveUrgentDeadlineHoursForOrder(
  tag: OrderTag,
  _potionId?: PotionId,
  _requiredCount?: number
): number | undefined {
  if (tag !== 'entrega urgente') return undefined;
  return DEFAULT_URGENT_DEADLINE_HOURS;
}

function clampUnitRng(rng: () => number): number {
  const v = rng();
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(0.9999999, v));
}

export function pickIndependentRandomTownId(rng: () => number = Math.random): TownId {
  return TOWN_IDS[Math.floor(clampUnitRng(rng) * TOWN_IDS.length)];
}

export function generateRandomDeliveryOrder(
  orderNumber: number,
  rng: () => number = Math.random,
  forcedTownId?: TownId,
  options?: { day?: number; complexityMode?: 'simple' | 'complex' | 'auto'; forcedTag?: OrderTag }
): DeliveryOrder {
  const townId = forcedTownId ?? pickIndependentRandomTownId(rng);
  const spots = TOWN_DELIVERY_SPOTS[townId];
  const spot = spots[Math.floor(clampUnitRng(rng) * spots.length)];
  const center = TOWN_COORDS_BY_ID[townId];
  const safeNum = Math.max(1, Math.floor(orderNumber));
  const explicitDay = options?.day;
  const day = explicitDay ?? 1;
  const mode = options?.complexityMode ?? 'auto';

  // Dias 1-2: apenas pedidos simples próximos à cabana (2 ingredientes, 1 frasco).
  // Dia 3: mistura gradual de flores de campo/lago + resina.
  // Dia 4+: inclui receitas distantes de floresta profunda e gotas de animais noturnos.
  let potionId: PotionId = TOWN_POTION_BY_ID[townId];
  if (day >= 3) {
    const complexPool = getComplexPotionsForDay(townId, day);
    const complexChance = Math.min(0.68, 0.36 + (day - 3) * 0.1);
    const shouldUseComplex =
      mode === 'complex' || (mode === 'auto' && clampUnitRng(rng) < complexChance);
    if (shouldUseComplex && complexPool.length > 0) {
      potionId = complexPool[Math.floor(clampUnitRng(rng) * complexPool.length)];
    }
  }

  const tagPool = day <= 1 ? DAY1_TAG_POOL : TAG_POOL;
  const tag = options?.forcedTag ?? tagPool[Math.floor(clampUnitRng(rng) * tagPool.length)];
  const reqRoll = clampUnitRng(rng);
  let requiredCount = 1;
  if (explicitDay === undefined) {
    // Mantém compatibilidade determinística quando day não é informado
    requiredCount = safeNum >= 4 && reqRoll > 0.55 ? 2 : 1;
  } else if (day >= 3) {
    const doubleThreshold = Math.max(0.45, 0.72 - (day - 3) * 0.05);
    requiredCount = reqRoll > doubleThreshold ? 2 : 1;
  }
  const urgentDeadlineHours = resolveUrgentDeadlineHoursForOrder(tag, potionId, requiredCount);

  return {
    id: `order-${safeNum}-${spot.spotId}`,
    orderNumber: safeNum,
    townId,
    townName: TOWN_NAMES[townId],
    recipient: spot.recipientName,
    houseId: spot.spotId,
    houseNumber: spot.houseNumber,
    houseLabel: spot.houseLabel,
    potionId,
    potionName: POTION_NAMES[potionId],
    requiredCount,
    recipeLabel: formatPotionRecipeLabelPt(potionId),
    tag,
    ...(urgentDeadlineHours !== undefined ? { urgentDeadlineHours } : {}),
    x: center.x + spot.standX,
    z: center.z + spot.standZ,
    delivered: false,
  };
}

export function createIndependentOrdersForNight(
  count = 3,
  startingOrderNumber = 1,
  rng: () => number = Math.random,
  day = 1
): DeliveryOrder[] {
  const base = Math.max(1, Math.floor(startingOrderNumber));
  return Array.from({ length: count }, (_, idx) => {
    const mode = day >= 3 ? (idx === 0 ? 'simple' : idx === 1 ? 'complex' : 'auto') : 'simple';
    return generateRandomDeliveryOrder(base + idx, rng, undefined, { day, complexityMode: mode });
  });
}

export function ensureOrderBoardSlotsFilled(
  deliveries: ReadonlyArray<DeliveryOrder>,
  nextOrderNumber: number,
  rng: () => number = Math.random,
  day = 1
): { deliveries: DeliveryOrder[]; addedOrders: DeliveryOrder[]; nextOrderSequence: number } {
  const maxExisting = deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0);
  let seq = Math.max(1, Math.floor(nextOrderNumber), maxExisting + 1);
  const slots: DeliveryOrder[] = [];
  const addedOrders: DeliveryOrder[] = [];

  for (let i = 0; i < 3; i++) {
    const existing = deliveries[i];
    if (existing && !existing.delivered) {
      slots.push(existing);
    } else {
      let complexityMode: 'simple' | 'complex' | 'auto' = day <= 2 ? 'simple' : 'auto';
      if (day >= 3) {
        const currentPool = [...slots, ...deliveries.slice(i + 1).filter((d) => !d.delivered)];
        const hasSimple = currentPool.some((d) => !isComplexPotion(d.potionId));
        const hasComplex = currentPool.some((d) => isComplexPotion(d.potionId));
        if (!hasComplex) complexityMode = 'complex';
        else if (!hasSimple) complexityMode = 'simple';
      }
      const generated = generateRandomDeliveryOrder(seq, rng, undefined, {
        day,
        complexityMode,
      });
      seq += 1;
      slots.push(generated);
      addedOrders.push(generated);
    }
  }

  return { deliveries: slots, addedOrders, nextOrderSequence: seq };
}

export function replenishDeliveredOrderSlot(
  deliveries: ReadonlyArray<DeliveryOrder>,
  deliveredOrderId: string,
  nextOrderNumber: number,
  rng: () => number = Math.random,
  day = 1
): { deliveries: DeliveryOrder[]; newOrder: DeliveryOrder; nextOrderSequence: number } {
  const remaining = deliveries.filter((d) => d.id !== deliveredOrderId && !d.delivered);
  let complexityMode: 'simple' | 'complex' | 'auto' = day <= 2 ? 'simple' : 'auto';
  if (day >= 3 && remaining.length > 0) {
    const hasSimple = remaining.some((d) => !isComplexPotion(d.potionId));
    const hasComplex = remaining.some((d) => isComplexPotion(d.potionId));
    if (!hasComplex) complexityMode = 'complex';
    else if (!hasSimple) complexityMode = 'simple';
  }
  const maxExisting = deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0);
  let seq = Math.max(1, Math.floor(nextOrderNumber), maxExisting + 1);
  const newOrder = generateRandomDeliveryOrder(seq, rng, undefined, {
    day,
    complexityMode,
  });
  seq += 1;

  const idx = deliveries.findIndex((d) => d.id === deliveredOrderId);
  const replaced =
    idx >= 0
      ? deliveries.map((d, i) => (i === idx ? newOrder : d))
      : deliveries.length < 3
      ? [...deliveries, newOrder]
      : [newOrder, ...deliveries.slice(1)];

  const filled = ensureOrderBoardSlotsFilled(replaced, seq, rng, day);
  return {
    deliveries: filled.deliveries,
    newOrder,
    nextOrderSequence: filled.nextOrderSequence,
  };
}

export function createOrdersPreservingActiveContracts(
  day: number,
  completedDeliveriesCount: number,
  previousDeliveries: ReadonlyArray<DeliveryOrder>,
  activeContractOrderIds: ReadonlyArray<string>,
  rng: () => number = Math.random
): {
  deliveries: DeliveryOrder[];
  activeContractOrderIds: string[];
  nextOrderSequence: number;
} {
  const preserved: DeliveryOrder[] = [];
  for (const id of activeContractOrderIds) {
    const found = previousDeliveries.find((d) => d.id === id && !d.delivered);
    if (found && !preserved.some((p) => p.id === found.id)) {
      preserved.push({ ...found });
    }
  }

  let seq = Math.max(
    completedDeliveriesCount + 1,
    previousDeliveries.reduce((m, o) => Math.max(m, o.orderNumber), 0) + 1
  );
  if (day <= 1 && preserved.length === 0 && previousDeliveries.length === 0) {
    const initial = createOrdersForDay(1, 1);
    return {
      deliveries: initial,
      activeContractOrderIds: [],
      nextOrderSequence: 4,
    };
  }

  const slots: DeliveryOrder[] = [];
  for (let i = 0; i < 3; i++) {
    if (i < preserved.length) {
      slots.push(preserved[i]);
    } else {
      let complexityMode: 'simple' | 'complex' | 'auto' = day <= 2 ? 'simple' : 'auto';
      if (day >= 3) {
        const hasSimple = slots.some((s) => !isComplexPotion(s.potionId));
        const hasComplex = slots.some((s) => isComplexPotion(s.potionId));
        if (!hasComplex && i === 2) complexityMode = 'complex';
        else if (!hasSimple && i === 2) complexityMode = 'simple';
        else if (!hasComplex && i === 1) complexityMode = 'complex';
      }
      slots.push(
        generateRandomDeliveryOrder(seq, rng, undefined, {
          day,
          complexityMode,
        })
      );
      seq += 1;
    }
  }

  return {
    deliveries: slots,
    activeContractOrderIds: preserved.map((p) => p.id),
    nextOrderSequence: seq,
  };
}

export function cancelUndeliveredOrdersOnSleep(input: {
  day: number;
  completedDeliveriesCount: number;
  nextOrderSequence: number;
  previousDeliveries: ReadonlyArray<DeliveryOrder>;
  activeContractOrderIds: ReadonlyArray<string>;
  carriedParcels: ReadonlyArray<CarriedParcel>;
  craftedPotions: PotionInventory;
  packingBenchPotions: ReadonlyArray<PotionId>;
  droppedParcel: CarriedParcel | null;
  stolenParcel: CarriedParcel | null;
}): {
  deliveries: DeliveryOrder[];
  activeContractOrderIds: string[];
  activeContractOrderId: null;
  carriedParcels: CarriedParcel[];
  packedBoxes: PackedBoxInventory;
  craftedPotions: PotionInventory;
  packingBenchPotions: PotionId[];
  droppedParcel: null;
  stolenParcel: null;
  droppedBoxTownId: null;
  thiefStolenTownId: null;
  nextOrderSequence: number;
  canceledOrderCount: number;
  refundedPotionCount: number;
} {
  const canceledOrderIds = new Set<string>();
  for (const id of input.activeContractOrderIds) {
    const order = input.previousDeliveries.find((d) => d.id === id);
    if (!order || !order.delivered) {
      canceledOrderIds.add(id);
    }
  }
  for (const parcel of input.carriedParcels) {
    canceledOrderIds.add(parcel.orderId);
  }
  if (input.droppedParcel) {
    canceledOrderIds.add(input.droppedParcel.orderId);
  }
  if (input.stolenParcel) {
    canceledOrderIds.add(input.stolenParcel.orderId);
  }

  const nextPotions: PotionInventory = { ...input.craftedPotions };
  let refundedPotionCount = 0;

  const refundParcel = (parcel: CarriedParcel | null) => {
    if (!parcel) return;
    const count = Math.max(1, parcel.potionCount ?? 1);
    nextPotions[parcel.potionId] = (nextPotions[parcel.potionId] ?? 0) + count;
    refundedPotionCount += count;
  };

  for (const parcel of input.carriedParcels) {
    refundParcel(parcel);
  }
  refundParcel(input.droppedParcel);
  refundParcel(input.stolenParcel);

  for (const pid of input.packingBenchPotions) {
    nextPotions[pid] = (nextPotions[pid] ?? 0) + 1;
    refundedPotionCount += 1;
  }

  const maxPrevOrderNum = input.previousDeliveries.reduce(
    (maxNum, order) => Math.max(maxNum, order.orderNumber),
    0
  );
  const baseSeq = Math.max(
    1,
    input.completedDeliveriesCount + 1,
    input.nextOrderSequence,
    maxPrevOrderNum + 1
  );
  const deliveries = createOrdersForDay(input.day, baseSeq);
  const nextSeq = Math.max(
    baseSeq + deliveries.length,
    deliveries.reduce((maxNum, order) => Math.max(maxNum, order.orderNumber), 0) + 1
  );

  return {
    deliveries,
    activeContractOrderIds: [],
    activeContractOrderId: null,
    carriedParcels: [],
    packedBoxes: createEmptyPackedBoxes(),
    craftedPotions: nextPotions,
    packingBenchPotions: [],
    droppedParcel: null,
    stolenParcel: null,
    droppedBoxTownId: null,
    thiefStolenTownId: null,
    nextOrderSequence: nextSeq,
    canceledOrderCount: canceledOrderIds.size,
    refundedPotionCount,
  };
}

export function createOrdersForDay(day: number, startingOrderNumber?: number): DeliveryOrder[] {
  const idx = Math.max(0, day - 1);
  const baseOrder = startingOrderNumber ?? idx * 3 + 1;
  const spotA = TOWN_DELIVERY_SPOTS.mushroom_skylight[idx % TOWN_DELIVERY_SPOTS.mushroom_skylight.length];
  const spotB = TOWN_DELIVERY_SPOTS.mirror_bridge[idx % TOWN_DELIVERY_SPOTS.mirror_bridge.length];
  const spotC = TOWN_DELIVERY_SPOTS.willow_root[idx % TOWN_DELIVERY_SPOTS.willow_root.length];

  // Noites 1 e 2: apenas poções básicas simples (2 ingredientes, 1 unidade)
  // Noite 3+: mistura garantida entre poções simples e poções complexas (3 ingredientes) + caixas duplas graduais
  let potionA: PotionId = 'elixir_orvalho';
  let potionB: PotionId = 'tonico_nevoa';
  let potionC: PotionId = 'essencia_cinzas';
  let reqA = 1;
  let reqB = 1;
  let reqC = 1;

  if (day >= 3) {
    const complexSlot = idx % 3;
    const secondComplexSlot = day >= 5 ? (idx + 1) % 3 : -1;
    const poolA = getComplexPotionsForDay('mushroom_skylight', day);
    const poolB = getComplexPotionsForDay('mirror_bridge', day);
    const poolC = getComplexPotionsForDay('willow_root', day);
    const complexA = poolA[idx % poolA.length];
    const complexB = poolB[idx % poolB.length];
    const complexC = poolC[idx % poolC.length];

    if (complexSlot === 0 || secondComplexSlot === 0) potionA = complexA;
    if (complexSlot === 1 || secondComplexSlot === 1) potionB = complexB;
    if (complexSlot === 2 || secondComplexSlot === 2) potionC = complexC;

    if (idx % 3 === 0) reqA = 2;
    else if (idx % 3 === 1) reqB = 2;
    else reqC = 2;
  }

  const activeTagPool = day <= 1 ? DAY1_TAG_POOL : TAG_POOL;
  const tagA = activeTagPool[idx % activeTagPool.length];
  const tagB = activeTagPool[(idx + 1) % activeTagPool.length];
  const tagC = activeTagPool[(idx + 2) % activeTagPool.length];
  const deadlineA = resolveUrgentDeadlineHoursForOrder(tagA, potionA, reqA);
  const deadlineB = resolveUrgentDeadlineHoursForOrder(tagB, potionB, reqB);
  const deadlineC = resolveUrgentDeadlineHoursForOrder(tagC, potionC, reqC);

  return [
    {
      id: 'order-moss',
      orderNumber: baseOrder,
      townId: 'mushroom_skylight',
      townName: TOWN_NAMES.mushroom_skylight,
      recipient: RECIPIENTS_A[idx % RECIPIENTS_A.length],
      houseId: spotA.spotId,
      houseNumber: spotA.houseNumber,
      houseLabel: spotA.houseLabel,
      potionId: potionA,
      potionName: POTION_NAMES[potionA],
      requiredCount: reqA,
      recipeLabel: formatPotionRecipeLabelPt(potionA),
      tag: tagA,
      ...(deadlineA !== undefined ? { urgentDeadlineHours: deadlineA } : {}),
      x: TOWN_A.x + spotA.standX,
      z: TOWN_A.z + spotA.standZ,
      delivered: false,
    },
    {
      id: 'order-violet',
      orderNumber: baseOrder + 1,
      townId: 'mirror_bridge',
      townName: TOWN_NAMES.mirror_bridge,
      recipient: RECIPIENTS_B[idx % RECIPIENTS_B.length],
      houseId: spotB.spotId,
      houseNumber: spotB.houseNumber,
      houseLabel: spotB.houseLabel,
      potionId: potionB,
      potionName: POTION_NAMES[potionB],
      requiredCount: reqB,
      recipeLabel: formatPotionRecipeLabelPt(potionB),
      tag: tagB,
      ...(deadlineB !== undefined ? { urgentDeadlineHours: deadlineB } : {}),
      x: TOWN_B.x + spotB.standX,
      z: TOWN_B.z + spotB.standZ,
      delivered: false,
    },
    {
      id: 'order-ash',
      orderNumber: baseOrder + 2,
      townId: 'willow_root',
      townName: TOWN_NAMES.willow_root,
      recipient: RECIPIENTS_C[idx % RECIPIENTS_C.length],
      houseId: spotC.spotId,
      houseNumber: spotC.houseNumber,
      houseLabel: spotC.houseLabel,
      potionId: potionC,
      potionName: POTION_NAMES[potionC],
      requiredCount: reqC,
      recipeLabel: formatPotionRecipeLabelPt(potionC),
      tag: tagC,
      ...(deadlineC !== undefined ? { urgentDeadlineHours: deadlineC } : {}),
      x: TOWN_C.x + spotC.standX,
      z: TOWN_C.z + spotC.standZ,
      delivered: false,
    },
  ];
}

export const HEAL_ANIM_DURATION = 0.88;
export const HEAL_POTION_AMOUNT = 40;

export function canStartHealPotion(
  potionsCarried: number,
  health: number,
  maxHealth: number,
  healAnimTimer: number
): { ok: boolean; reason: 'active' | 'empty' | 'full' | 'ok' } {
  if (healAnimTimer > 0) {
    return { ok: false, reason: 'active' };
  }
  if (potionsCarried <= 0) {
    return { ok: false, reason: 'empty' };
  }
  if (health >= maxHealth) {
    return { ok: false, reason: 'full' };
  }
  return { ok: true, reason: 'ok' };
}

export function stepHealingPotionAnim(
  healAnimTimer: number,
  dt: number,
  potionsCarried: number,
  health: number,
  maxHealth: number
): {
  nextTimer: number;
  completed: boolean;
  nextPotions: number;
  nextHealth: number;
} {
  if (healAnimTimer <= 0) {
    return {
      nextTimer: 0,
      completed: false,
      nextPotions: potionsCarried,
      nextHealth: health,
    };
  }
  const nextTimer = Math.max(0, healAnimTimer - Math.max(0, dt));
  if (nextTimer <= 0) {
    return {
      nextTimer: 0,
      completed: true,
      nextPotions: Math.max(0, potionsCarried - 1),
      nextHealth: Math.min(maxHealth, health + HEAL_POTION_AMOUNT),
    };
  }
  return {
    nextTimer,
    completed: false,
    nextPotions: potionsCarried,
    nextHealth: health,
  };
}

