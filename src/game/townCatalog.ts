import { INGREDIENT_NAMES, isComplexPotion, TOWN_A, TOWN_B, TOWN_C, TOWN_NAMES } from './alchemy';
import { MAX_POLAROID_FILM_CARTRIDGES } from './bestiary';
import {
  getHouseLabel,
  getHouseShortLabel,
  getOrderTagLabel,
  getPotionName,
  getRecipientName,
  getShopOfferCopy,
  type GameLanguage,
} from './i18n';
import { DRAGONFLY_MAX_FLY_HEIGHT } from './physics';
import {
  getTownReputationPayoutMultiplier,
  TOWN_REPUTATION_INITIAL,
} from './townReputation';
import type {
  DeliveryOrder,
  IngredientId,
  PlayerUpgrades,
  ShopId,
  SpecialConsumables,
  TownId,
  TownReputationMap,
} from './types';

export const MAX_OIL_FLASKS = 2;
export const MAX_CABIN_OIL_CHARGES = 10;
export const OIL_BARREL_CARGO_COST = 55;
export const MAX_UPGRADE_LEVEL = 3;

export interface ShopPurchaseContext {
  oilFlasks?: number;
  maxOilFlasks?: number;
  ingredientsCount?: number;
  maxIngredients?: number;
  carryingPurchasedOilBarrel?: boolean;
}

export interface ShopItemOffer {
  id: string;
  name: string;
  cost: number;
  getCost?: (u: PlayerUpgrades) => number;
  effectText: string;
  isAvailable: (u: PlayerUpgrades, c: SpecialConsumables, ctx?: ShopPurchaseContext) => boolean;
  statusLabel: (u: PlayerUpgrades, c: SpecialConsumables, ctx?: ShopPurchaseContext) => string;
}

export function getOfferCost(
  offer: Pick<ShopItemOffer, 'cost' | 'getCost'>,
  upgrades: PlayerUpgrades
): number {
  return offer.getCost ? offer.getCost(upgrades) : offer.cost;
}

function steppedLevelCost(steps: readonly number[], currentLevel: number): number {
  const idx = Math.max(0, Math.min(steps.length - 1, Math.floor(currentLevel)));
  return steps[idx];
}

export interface ShopDefinition {
  id: ShopId;
  townId: TownId;
  townName: string;
  name: string;
  keeperName: string;
  greeting: string;
  signLines: string[];
  accentHex: number;
  // Local offset inside the town's 4-block grid
  localX: number;
  localZ: number;
  rotY: number;
  offers: ShopItemOffer[];
}

export interface TownBlockMeta {
  id: TownId;
  name: string;
  center: { x: number; z: number };
  accentHex: number;
  signMainLines: string[];
}

export const TOWN_METADATA: TownBlockMeta[] = [
  {
    id: 'mushroom_skylight',
    name: TOWN_NAMES.mushroom_skylight,
    center: TOWN_A,
    accentHex: 0x62f5c0,
    signMainLines: ['CLARABOIA DOS', 'COGUMELOS', '< ATELIE | ARMAZEM >'],
  },
  {
    id: 'mirror_bridge',
    name: TOWN_NAMES.mirror_bridge,
    center: TOWN_B,
    accentHex: 0x99b8ff,
    signMainLines: ["ESPELHO D'AGUA", 'CANAIS & PONTES', '< FRASCOS | MAPAS >'],
  },
  {
    id: 'willow_root',
    name: TOWN_NAMES.willow_root,
    center: TOWN_C,
    accentHex: 0xffb869,
    signMainLines: ['RAIZ OCA DO', 'SALGUEIRO', '< BOTICA | LIBELULA >'],
  },
];

function isOilSlotAvailable(ctx?: ShopPurchaseContext): boolean {
  if (!ctx || ctx.oilFlasks === undefined) return true;
  const cap = ctx.maxOilFlasks ?? MAX_OIL_FLASKS;
  return ctx.oilFlasks < cap;
}

function oilSlotStatusLabel(ctx?: ShopPurchaseContext): string {
  const cap = ctx?.maxOilFlasks ?? MAX_OIL_FLASKS;
  const cur = ctx?.oilFlasks;
  if (cur !== undefined) {
    return cur >= cap ? `Mochila cheia (${cur}/${cap})` : `Na mochila: ${cur}/${cap}`;
  }
  return `Limite: ${cap} frascos`;
}

function isIngredientSlotAvailable(ctx?: ShopPurchaseContext): boolean {
  if (!ctx || ctx.ingredientsCount === undefined || ctx.maxIngredients === undefined) return true;
  return ctx.ingredientsCount < ctx.maxIngredients;
}

function rareIngredientStatusLabel(ctx?: ShopPurchaseContext): string {
  if (ctx?.ingredientsCount !== undefined && ctx?.maxIngredients !== undefined) {
    return ctx.ingredientsCount >= ctx.maxIngredients
      ? `Mochila cheia (${ctx.ingredientsCount}/${ctx.maxIngredients})`
      : 'Raro exclusivo';
  }
  return 'Raro exclusivo';
}

const OIL_BARREL_CARGO_OFFER: ShopItemOffer = {
  id: 'oil_barrel_cargo',
  name: 'Barril de Óleo',
  cost: OIL_BARREL_CARGO_COST,
  effectText:
    'Leve na libélula até a cabana para reabastecer o Barril Solar para 10/10 cargas',
  isAvailable: (_u, _c, ctx) => !ctx?.carryingPurchasedOilBarrel,
  statusLabel: (_u, _c, ctx) =>
    ctx?.carryingPurchasedOilBarrel ? 'Já carregando 1 barril' : 'Reabastece 10/10 na cabana',
};

const HOT_TEA_OFFER: ShopItemOffer = {
  id: 'hot_tea',
  name: 'Chá Quente [H]',
  cost: 18,
  effectText: 'Cura o resfriado na hora, aquece o corpo e restaura 30 de energia',
  isAvailable: (_u, c) => c.hotTeas < 4,
  statusLabel: (_u, c) => `Na bolsa: ${c.hotTeas}/4`,
};

export const SHOP_CATALOG: Record<ShopId, ShopDefinition> = {
  lantern_atelier: {
    id: 'lantern_atelier',
    townId: 'mushroom_skylight',
    townName: TOWN_NAMES.mushroom_skylight,
    name: 'Ateliê de Lanternas',
    keeperName: 'Mestre Bolota',
    greeting:
      'Se a escuridão piscar para você, pisque com mais luz e esporos dourados. Só não tente enfiar mais de 2 frascos de óleo na bolsa.',
    signLines: ['ATELIE DE', 'LANTERNAS', 'OLEO & PAVIO'],
    accentHex: 0xffb34d,
    localX: -9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'lantern_capacity',
        name: 'Lampião Aprimorado',
        cost: 120,
        getCost: (u) => steppedLevelCost([120, 220, 340], u.lanternLevel),
        effectText: 'Aumenta o raio de iluminação noturna e faz o óleo durar mais tempo',
        isAvailable: (u) => u.lanternLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.lanternLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.lanternLevel}/3`,
      },
      {
        id: 'atelier_oil_refill',
        name: 'Óleo de Lampião',
        cost: 15,
        effectText: '+1 Frasco de Óleo [R] (máx. 2) e enche o lampião na hora',
        isAvailable: (_u, _c, ctx) => isOilSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => oilSlotStatusLabel(ctx),
      },
      OIL_BARREL_CARGO_OFFER,
      {
        id: 'rare_esporo_dourado',
        name: INGREDIENT_NAMES.esporo_dourado,
        cost: 24,
        effectText: 'Ingrediente raro exclusivo da Clarabóia para catalisar poções no Caldeirão',
        isAvailable: (_u, _c, ctx) => isIngredientSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => rareIngredientStatusLabel(ctx),
      },
    ],
  },
  pocket_warehouse: {
    id: 'pocket_warehouse',
    townId: 'mushroom_skylight',
    townName: TOWN_NAMES.mushroom_skylight,
    name: 'Armazém de Bolsos',
    keeperName: 'Alfaiate Trapo',
    greeting:
      'Alforjes reforçados para a libélula e capas costuradas com musgo espesso para aguentar a floresta noturna.',
    signLines: ['ARMAZEM DE', 'ALFORJES', 'BOLSOS & CAPAS'],
    accentHex: 0x62f5c0,
    localX: 9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'bag_expansion',
        name: 'Alforjes da Libélula',
        cost: 140,
        getCost: (u) => steppedLevelCost([140, 260, 400], u.bagLevel),
        effectText: 'Aumenta a capacidade máxima de ingredientes que você carrega na mochila (+10)',
        isAvailable: (u) => u.bagLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.bagLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.bagLevel}/3`,
      },
      {
        id: 'reinforced_cloak',
        name: 'Capa Reforçada',
        cost: 130,
        getCost: (u) => steppedLevelCost([130, 240, 360], u.cloakLevel),
        effectText: 'Aumenta a vitalidade máxima do jogador (+25 PV por nível)',
        isAvailable: (u) => u.cloakLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cloakLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.cloakLevel}/3`,
      },
    ],
  },
  flask_cork_shop: {
    id: 'flask_cork_shop',
    townId: 'mirror_bridge',
    townName: TOWN_NAMES.mirror_bridge,
    name: 'Loja de Frascos e Rolhas',
    keeperName: 'Velha Rolha',
    greeting:
      'Cobre martelado para o caldeirão render frascos extras na estante, além de lágrimas do espelho e óleo para sua viagem.',
    signLines: ['FRASCOS E', 'CALDEIRAO', 'COBRE & ROLHAS'],
    accentHex: 0x99b8ff,
    localX: -9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'copper_cauldron',
        name: 'Caldeirão de Cobre',
        cost: 160,
        getCost: (u) => steppedLevelCost([160, 290, 430], u.cauldronLevel),
        effectText: 'Reduz tempo de preparo das poções e dá chance de gerar +1 frasco na estante',
        isAvailable: (u) => u.cauldronLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cauldronLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.cauldronLevel}/3`,
      },
      {
        id: 'mirror_oil_refill',
        name: 'Óleo de Lampião',
        cost: 15,
        effectText: '+1 Frasco de Óleo [R] (máx. 2) e enche o lampião na hora',
        isAvailable: (_u, _c, ctx) => isOilSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => oilSlotStatusLabel(ctx),
      },
      OIL_BARREL_CARGO_OFFER,
      {
        id: 'rare_lagrima_espelho',
        name: INGREDIENT_NAMES.lagrima_espelho,
        cost: 24,
        effectText: "Ingrediente raro exclusivo de Ponte do Espelho d'Água para poções",
        isAvailable: (_u, _c, ctx) => isIngredientSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => rareIngredientStatusLabel(ctx),
      },
      {
        id: 'sound_flask',
        name: 'Frasco de Suspiro/Som [G]',
        cost: 22,
        effectText: 'Onda sonora que afasta monstros próximos ao destampar [G]',
        isAvailable: (_u, c) => c.soundFlasks < 5,
        statusLabel: (_u, c) => `Na bolsa: ${c.soundFlasks}/5`,
      },
      {
        id: 'sturdy_seal',
        name: 'Caixa Reforçada de Breu',
        cost: 90,
        getCost: (u) => steppedLevelCost([90, 150, 220], u.fragileSeals),
        effectText: 'Impede que Caixas Embaladas quebrem em quedas ou puxões (+25 moedas se frágil)',
        isAvailable: (u) => u.fragileSeals < 3,
        statusLabel: (u) => `Reforços: ${u.fragileSeals}/3`,
      },
      HOT_TEA_OFFER,
    ],
  },
  map_stall: {
    id: 'map_stall',
    townId: 'mirror_bridge',
    townName: TOWN_NAMES.mirror_bridge,
    name: 'Banca de Mapas',
    keeperName: 'Cartógrafo Tinta',
    greeting:
      'Se a Névoa da Encruzilhada embaralhar suas placas de novo, confie no pergaminho — e leve lentes de precisão para sua Polaroid enxergar mais perto ou mais aberto.',
    signLines: ['BANCA DE', 'MAPAS & LENTES', 'ATALHOS & ZOOM'],
    accentHex: 0xc29eff,
    localX: 9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'shortcut_chart',
        name: 'Carta dos Atalhos Seguros',
        cost: 160,
        effectText: 'Marca atalhos seguros no [3] Mapa e protege esses desvios contra emboscadas',
        isAvailable: (u) => !u.mapShortcutsUnlocked,
        statusLabel: (u) => (u.mapShortcutsUnlocked ? 'MÁXIMO' : 'Desbloqueia atalhos'),
      },
      {
        id: 'camera_telephoto',
        name: 'Lente Teleobjetiva',
        cost: 100,
        getCost: (u) => steppedLevelCost([100, 170, 250], u.cameraLensLevel),
        effectText:
          'Expande o zoom máximo da Câmera Polaroid [X] (até 5.5x) para fotografar seres distantes',
        isAvailable: (u) => u.cameraLensLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cameraLensLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.cameraLensLevel}/3`,
      },
      {
        id: 'camera_wide_angle',
        name: 'Lente Grande-Angular',
        cost: 80,
        getCost: (u) => steppedLevelCost([80, 140, 210], u.cameraWideAngleLevel),
        effectText:
          'Expande o zoom mínimo da Câmera Polaroid [X] (até 0.7x) abrindo o campo de visão',
        isAvailable: (u) => u.cameraWideAngleLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cameraWideAngleLevel >= MAX_UPGRADE_LEVEL
            ? 'MÁXIMO'
            : `Nível ${u.cameraWideAngleLevel}/3`,
      },
      {
        id: 'polaroid_film',
        name: 'Filme Polaroid (10 poses)',
        cost: 28,
        effectText:
          'Cartucho com 10 poses para a Câmera Polaroid [X]. Recarregue com [R] ou guarde na estante.',
        isAvailable: (_u, c) => c.polaroidFilmCartridges < MAX_POLAROID_FILM_CARTRIDGES,
        statusLabel: (_u, c) =>
          `Na mochila: ${c.polaroidFilmCartridges}/${MAX_POLAROID_FILM_CARTRIDGES}`,
      },
    ],
  },
  travel_apothecary: {
    id: 'travel_apothecary',
    townId: 'willow_root',
    townName: TOWN_NAMES.willow_root,
    name: 'Botica de Viagem',
    keeperName: 'Vovó Sálvia',
    greeting:
      'Seiva rara das raízes fundas, óleo fresco e doces para enganar Fadas-Gralha no escuro.',
    signLines: ['BOTICA DE', 'VIAGEM', 'SEIVA & OLEO'],
    accentHex: 0xff82a9,
    localX: -9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'willow_oil_refill',
        name: 'Óleo de Lampião',
        cost: 15,
        effectText: '+1 Frasco de Óleo [R] (máx. 2) e enche o lampião na hora',
        isAvailable: (_u, _c, ctx) => isOilSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => oilSlotStatusLabel(ctx),
      },
      OIL_BARREL_CARGO_OFFER,
      {
        id: 'rare_seiva_salgueiro',
        name: INGREDIENT_NAMES.seiva_salgueiro,
        cost: 24,
        effectText: 'Ingrediente raro exclusivo da Raiz Oca do Salgueiro para poções',
        isAvailable: (_u, _c, ctx) => isIngredientSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => rareIngredientStatusLabel(ctx),
      },
      {
        id: 'fairy_sweets',
        name: 'Doces Brilhantes [T]',
        cost: 15,
        effectText: 'Distrai Fadas-Gralha automaticamente ou ao jogar [T]',
        isAvailable: (_u, c) => c.fairySweets < 6,
        statusLabel: (_u, c) => `Na bolsa: ${c.fairySweets}/6`,
      },
      {
        id: 'sprint_tonic',
        name: 'Tônico de Corrida [K]',
        cost: 22,
        effectText: '+40% velocidade e vigor firme por 20s para fugir até a libélula',
        isAvailable: (_u, c) => c.sprintTonics < 4,
        statusLabel: (_u, c) => `Na bolsa: ${c.sprintTonics}/4`,
      },
      HOT_TEA_OFFER,
    ],
  },
  dragonfly_workshop: {
    id: 'dragonfly_workshop',
    townId: 'willow_root',
    townName: TOWN_NAMES.willow_root,
    name: 'Oficina da Libélula',
    keeperName: 'Mecânica Asa-Verde',
    greeting:
      'Arnês aerodinâmico de cipó e couro! Sua libélula vai cortar a chuva noturna muito mais rápido.',
    signLines: ['OFICINA DA', 'LIBELULA', 'ARNES DE VOO'],
    accentHex: 0x5df2a2,
    localX: 9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'wing_tuning',
        name: 'Arnês de Voo',
        cost: 180,
        getCost: (u) => steppedLevelCost([180, 310, 450], u.dragonflySpeedLevel),
        effectText: 'Aumenta a velocidade de voo da libélula e melhora a decolagem',
        isAvailable: (u) => u.dragonflySpeedLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.dragonflySpeedLevel >= MAX_UPGRADE_LEVEL
            ? 'MÁXIMO'
            : `Nível ${u.dragonflySpeedLevel}/3`,
      },
      {
        id: 'dragonfly_dual_cargo',
        name: 'Bagageiro de Madeira · Nível 1 (1 Caixa)',
        cost: 100,
        effectText:
          'Adiciona a traseira de madeira simples na libélula para transportar 1 caixa além da que você segura (total de 2 encomendas)',
        isAvailable: (u) => getDragonflyCargoLevel(u) === 0,
        statusLabel: (u) =>
          getDragonflyCargoLevel(u) >= 1 ? 'INSTALADO' : 'Capacidade: 1 -> 2 caixas',
      },
      {
        id: 'dragonfly_cargo_2',
        name: 'Bagageiro de Madeira · Nível 2 (2 Caixas)',
        cost: 300,
        effectText:
          'Expande a estrutura de madeira na traseira da libélula para acomodar 2 caixas lado a lado (total de 3 encomendas)',
        isAvailable: (u) => getDragonflyCargoLevel(u) === 1,
        statusLabel: (u) => {
          const lvl = getDragonflyCargoLevel(u);
          if (lvl >= 2) return 'INSTALADO';
          if (lvl === 0) return 'Requer Nível 1';
          return 'Capacidade: 2 -> 3 caixas';
        },
      },
      {
        id: 'dragonfly_cargo_3',
        name: 'Bagageiro de Madeira · Nível 3 (3 Caixas)',
        cost: 600,
        effectText:
          'Expande ao máximo a traseira de madeira para suportar 3 caixas visíveis na libélula (total de 4 encomendas por viagem)',
        isAvailable: (u) => getDragonflyCargoLevel(u) === 2,
        statusLabel: (u) => {
          const lvl = getDragonflyCargoLevel(u);
          if (lvl >= 3) return 'INSTALADO';
          if (lvl === 0) return 'Requer Nível 1';
          if (lvl === 1) return 'Requer Nível 2';
          return 'Capacidade: 3 -> 4 caixas';
        },
      },
    ],
  },
};

export function createInitialUpgrades(): PlayerUpgrades {
  return {
    lanternLevel: 0,
    bagLevel: 0,
    fragileSeals: 0,
    mapShortcutsUnlocked: false,
    dragonflySpeedLevel: 0,
    dragonflyAgilityLevel: 0,
    cloakLevel: 0,
    cauldronLevel: 0,
    cameraLensLevel: 0,
    cameraWideAngleLevel: 0,
    dragonflyCargoLevel: 0,
    dragonflyDualCargo: false,
  };
}

export function getDragonflyCargoLevel(
  upgrades: Pick<PlayerUpgrades, 'dragonflyCargoLevel' | 'dragonflyDualCargo'>
): number {
  const rawLevel =
    typeof upgrades.dragonflyCargoLevel === 'number' &&
    Number.isFinite(upgrades.dragonflyCargoLevel)
      ? Math.floor(upgrades.dragonflyCargoLevel)
      : upgrades.dragonflyDualCargo
      ? 1
      : 0;
  return Math.max(0, Math.min(3, Math.max(upgrades.dragonflyDualCargo ? 1 : 0, rawLevel)));
}

export function getMaxActiveParcels(
  upgrades: Pick<PlayerUpgrades, 'dragonflyCargoLevel' | 'dragonflyDualCargo'>
): number {
  return 1 + getDragonflyCargoLevel(upgrades);
}

export function createInitialConsumables(): SpecialConsumables {
  return {
    soundFlasks: 0,
    fairySweets: 0,
    sprintTonics: 0,
    hotTeas: 0,
    warmElixirs: 0,
    polaroidFilmCartridges: 0,
  };
}

export function getMaxLanternOilForUpgrade(upgrades: PlayerUpgrades): number {
  return 100 + upgrades.lanternLevel * 35;
}

export function getLanternDrainMultiplier(upgrades: PlayerUpgrades): number {
  return Math.max(0.5, 1 - upgrades.lanternLevel * 0.16);
}

export function getMaxPotionsForUpgrade(upgrades: PlayerUpgrades): number {
  return 4 + upgrades.bagLevel * 2;
}

export function getMaxIngredientStockForUpgrade(upgrades: PlayerUpgrades): number {
  return 18 + upgrades.bagLevel * 10;
}

export function getMaxOilFlasksForUpgrade(_upgrades?: PlayerUpgrades): number {
  return MAX_OIL_FLASKS;
}

export function getMaxHealthForUpgrade(upgrades: PlayerUpgrades): number {
  return 100 + upgrades.cloakLevel * 25;
}

export function getCauldronBrewDurationMs(upgrades: PlayerUpgrades): number {
  return Math.max(600, 1800 - upgrades.cauldronLevel * 400);
}

export function getCauldronExtraBottleChance(upgrades: PlayerUpgrades): number {
  return Math.min(0.6, Math.max(0, upgrades.cauldronLevel * 0.2));
}

export function hasFragileProtection(upgrades: PlayerUpgrades): boolean {
  return upgrades.fragileSeals > 0;
}

export function getDragonflyFlightModifiers(upgrades: PlayerUpgrades): {
  speedMult: number;
  agilityMult: number;
  takeoffBoost: number;
  maxAltitude: number;
  flightOilEfficiencyMult: number;
} {
  return {
    speedMult: 1 + upgrades.dragonflySpeedLevel * 0.25,
    agilityMult: 1 + upgrades.dragonflyAgilityLevel * 0.3,
    takeoffBoost: 1 + upgrades.dragonflyAgilityLevel * 0.35,
    maxAltitude: DRAGONFLY_MAX_FLY_HEIGHT,
    flightOilEfficiencyMult: Math.max(0.55, 1 - upgrades.dragonflySpeedLevel * 0.15),
  };
}

export interface PurchaseResult {
  ok: boolean;
  message: string;
  barkCoins: number;
  upgrades: PlayerUpgrades;
  consumables: SpecialConsumables;
  oilFlasksGain: number;
  immediateOilFill: number;
  ingredientGain: { id: IngredientId; amount: number } | null;
  healthGain: number;
  purchasedOilBarrel: boolean;
}

export function purchaseShopOffer(
  shopId: ShopId,
  offerId: string,
  barkCoins: number,
  upgrades: PlayerUpgrades,
  consumables: SpecialConsumables,
  ctx?: ShopPurchaseContext,
  lang: GameLanguage = 'pt-BR'
): PurchaseResult {
  const en = lang === 'en';
  const shop = SHOP_CATALOG[shopId];
  const offer = shop?.offers.find((o) => o.id === offerId);
  const emptyResult = {
    barkCoins,
    upgrades,
    consumables,
    oilFlasksGain: 0,
    immediateOilFill: 0,
    ingredientGain: null as { id: IngredientId; amount: number } | null,
    healthGain: 0,
    purchasedOilBarrel: false,
  };

  if (!shop || !offer) {
    return {
      ok: false,
      message: en ? 'Item unavailable at the counter.' : 'Item indisponível no balcão.',
      ...emptyResult,
    };
  }
  const offerDisplayName = getShopOfferCopy(offer.id, lang, {
    name: offer.name,
    effectText: offer.effectText,
  }).name;
  const offerCost = getOfferCost(offer, upgrades);
  if (!offer.isAvailable(upgrades, consumables, ctx)) {
    const isOilOffer =
      offerId === 'atelier_oil_refill' ||
      offerId === 'mirror_oil_refill' ||
      offerId === 'willow_oil_refill';
    const isBarrelOffer = offerId === 'oil_barrel_cargo';
    const isRareOffer = offerId.startsWith('rare_');
    const isHotTeaOffer = offerId === 'hot_tea';
    const isPolaroidFilmOffer = offerId === 'polaroid_film';
    const cargoLevel = getDragonflyCargoLevel(upgrades);
    const isLockedCargoTier2 = offerId === 'dragonfly_cargo_2' && cargoLevel < 1;
    const isLockedCargoTier3 = offerId === 'dragonfly_cargo_3' && cargoLevel < 2;
    return {
      ok: false,
      message: isBarrelOffer
        ? en
          ? 'You are already carrying an Oil Barrel back to the cabin.'
          : 'Você já está transportando um Barril de Óleo até a cabana.'
        : isOilOffer
        ? en
          ? `Lantern Oil limit reached (${ctx?.oilFlasks ?? MAX_OIL_FLASKS}/${ctx?.maxOilFlasks ?? MAX_OIL_FLASKS}).`
          : `Limite máximo de Óleo de Lampião atingido (${ctx?.oilFlasks ?? MAX_OIL_FLASKS}/${ctx?.maxOilFlasks ?? MAX_OIL_FLASKS}).`
        : isRareOffer
        ? en
          ? `Ingredient bag full (${ctx?.ingredientsCount ?? 0}/${ctx?.maxIngredients ?? 18}).`
          : `Mochila de ingredientes cheia (${ctx?.ingredientsCount ?? 0}/${ctx?.maxIngredients ?? 18}).`
        : isHotTeaOffer
        ? en
          ? 'Hot Tea pouch full (4/4).'
          : 'Bolsa cheia de Chá Quente (4/4).'
        : isPolaroidFilmOffer
        ? en
          ? `Polaroid Film pouch full (${MAX_POLAROID_FILM_CARTRIDGES}/${MAX_POLAROID_FILM_CARTRIDGES}).`
          : `Bolsa de filmes cheia (${MAX_POLAROID_FILM_CARTRIDGES}/${MAX_POLAROID_FILM_CARTRIDGES}).`
        : isLockedCargoTier2
        ? en
          ? 'Install Wooden Rack Level 1 before upgrading to Level 2.'
          : 'Instale o Bagageiro de Madeira Nível 1 antes de comprar o Nível 2.'
        : isLockedCargoTier3
        ? en
          ? cargoLevel < 1
            ? 'Install Wooden Rack Levels 1 and 2 before upgrading to Level 3.'
            : 'Install Wooden Rack Level 2 before upgrading to Level 3.'
          : cargoLevel < 1
          ? 'Instale os Níveis 1 e 2 do Bagageiro antes de comprar o Nível 3.'
          : 'Instale o Bagageiro de Madeira Nível 2 antes de comprar o Nível 3.'
        : en
        ? 'You already own the maximum level of this upgrade.'
        : 'Você já possui o nível máximo desta melhoria.',
      ...emptyResult,
    };
  }
  if (barkCoins < offerCost) {
    return {
      ok: false,
      message: en
        ? `Need ${offerCost - barkCoins} more bark coins for ${offerDisplayName}.`
        : `Faltam ${offerCost - barkCoins} moedas de casca para ${offerDisplayName}.`,
      ...emptyResult,
    };
  }

  const nextUpgrades: PlayerUpgrades = { ...upgrades };
  const nextConsumables: SpecialConsumables = { ...consumables };
  let oilFlasksGain = 0;
  let immediateOilFill = 0;
  let ingredientGain: { id: IngredientId; amount: number } | null = null;
  let healthGain = 0;
  let purchasedOilBarrel = false;

  switch (offerId) {
    case 'lantern_capacity':
      nextUpgrades.lanternLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.lanternLevel + 1);
      immediateOilFill = 35;
      break;
    case 'atelier_oil_refill':
    case 'mirror_oil_refill':
    case 'willow_oil_refill':
      oilFlasksGain = 1;
      immediateOilFill = 35;
      break;
    case 'oil_barrel_cargo':
      purchasedOilBarrel = true;
      break;
    case 'bag_expansion':
      nextUpgrades.bagLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.bagLevel + 1);
      break;
    case 'reinforced_cloak':
      nextUpgrades.cloakLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.cloakLevel + 1);
      healthGain = 25;
      break;
    case 'copper_cauldron':
      nextUpgrades.cauldronLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.cauldronLevel + 1);
      break;
    case 'rare_esporo_dourado':
      ingredientGain = { id: 'esporo_dourado', amount: 1 };
      break;
    case 'rare_lagrima_espelho':
      ingredientGain = { id: 'lagrima_espelho', amount: 1 };
      break;
    case 'rare_seiva_salgueiro':
      ingredientGain = { id: 'seiva_salgueiro', amount: 1 };
      break;
    case 'sound_flask':
      nextConsumables.soundFlasks += 1;
      break;
    case 'sturdy_seal':
      nextUpgrades.fragileSeals += 1;
      break;
    case 'shortcut_chart':
      nextUpgrades.mapShortcutsUnlocked = true;
      break;
    case 'camera_telephoto':
      nextUpgrades.cameraLensLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.cameraLensLevel + 1
      );
      break;
    case 'camera_wide_angle':
      nextUpgrades.cameraWideAngleLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.cameraWideAngleLevel + 1
      );
      break;
    case 'fairy_sweets':
      nextConsumables.fairySweets += 1;
      break;
    case 'sprint_tonic':
      nextConsumables.sprintTonics += 1;
      break;
    case 'hot_tea':
      nextConsumables.hotTeas += 1;
      break;
    case 'polaroid_film':
      nextConsumables.polaroidFilmCartridges = Math.min(
        MAX_POLAROID_FILM_CARTRIDGES,
        nextConsumables.polaroidFilmCartridges + 1
      );
      break;
    case 'wing_tuning':
      nextUpgrades.dragonflySpeedLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.dragonflySpeedLevel + 1
      );
      nextUpgrades.dragonflyAgilityLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.dragonflyAgilityLevel + 1
      );
      break;
    case 'dragonfly_dual_cargo':
      nextUpgrades.dragonflyCargoLevel = Math.max(1, getDragonflyCargoLevel(nextUpgrades));
      nextUpgrades.dragonflyDualCargo = true;
      break;
    case 'dragonfly_cargo_2':
      nextUpgrades.dragonflyCargoLevel = Math.max(2, getDragonflyCargoLevel(nextUpgrades));
      nextUpgrades.dragonflyDualCargo = true;
      break;
    case 'dragonfly_cargo_3':
      nextUpgrades.dragonflyCargoLevel = 3;
      nextUpgrades.dragonflyDualCargo = true;
      break;
  }

  return {
    ok: true,
    message: purchasedOilBarrel
      ? en
        ? 'Oil Barrel loaded onto the dragonfly! Carry it to the cabin barrel.'
        : 'Barril de Óleo carregado na libélula! Leve até o barril da cabana.'
      : en
      ? `${offerDisplayName} purchased!`
      : `${offerDisplayName} adquirido!`,
    barkCoins: barkCoins - offerCost,
    upgrades: nextUpgrades,
    consumables: nextConsumables,
    oilFlasksGain,
    immediateOilFill,
    ingredientGain,
    healthGain,
    purchasedOilBarrel,
  };
}

export function getRecipientDialogue(
  order: DeliveryOrder,
  lang: GameLanguage = 'pt-BR'
): {
  greeting: string;
  deliveredLine: string;
} {
  const en = lang === 'en';
  const houseLabelDisplay = order.houseLabel
    ? getHouseLabel(order.townId, order.houseNumber, lang, order.houseLabel)
    : '';
  const houseTag = order.houseNumber
    ? `${getHouseShortLabel(order.houseNumber, lang)}${houseLabelDisplay ? ` (${houseLabelDisplay})` : ''}`
    : houseLabelDisplay;
  const houseSuffix = houseTag
    ? en
      ? ` here at ${houseTag}`
      : ` aqui na ${houseTag}`
    : '';
  const qtyPrefix = (order.requiredCount ?? 1) > 1 ? `${order.requiredCount}x ` : '';
  const potionDisplay = `${qtyPrefix}${getPotionName(order.potionId, lang)}`;
  const recipientDisplay = getRecipientName(order.recipient, lang);
  const tagDisplay = getOrderTagLabel(order.tag, lang);

  if (order.townId === 'mushroom_skylight') {
    return en
      ? {
          greeting: `Look at that, ${recipientDisplay} waiting beneath the spores${houseSuffix}! Did you bring my ${potionDisplay} (${tagDisplay})?`,
          deliveredLine:
            'Splendid! My pet mushrooms were practically sighing with gloom. Here are your bark coins!',
        }
      : {
          greeting: `Olha só, ${recipientDisplay} esperando sob os esporos${houseSuffix}! Trouxe meu ${potionDisplay} (${tagDisplay})?`,
          deliveredLine: `Perfeito! Meus cogumelos de estimação já estavam suspirando de melancolia. Tome suas moedas de casca!`,
        };
  }
  if (order.townId === 'mirror_bridge') {
    return en
      ? {
          greeting: `The canal reflected your lantern glow before you even arrived${houseSuffix}. Did you bring ${potionDisplay}?`,
          deliveredLine:
            'What an eerie, lovely shimmer in this brew! The bridge sleeps easy tonight. Here are your bark coins.',
        }
      : {
          greeting: `O canal refletiu a luz do seu lampião antes mesmo de você chegar${houseSuffix}. Trouxe ${potionDisplay}?`,
          deliveredLine: `Que brilho macabro e adorável neste pedido! A ponte dorme tranquila hoje. Aqui estão suas moedas de casca.`,
        };
  }
  return en
    ? {
        greeting: `The willow roots whispered your name${houseSuffix}. Did the ${potionDisplay} delivery arrive whole?`,
        deliveredLine:
          'Scent of fresh ash and survival! The willow thanks you with a handful of bark coins.',
      }
    : {
        greeting: `As raízes do salgueiro sussurraram seu nome${houseSuffix}. A entrega de ${potionDisplay} veio inteira?`,
        deliveredLine: `Cheirinho de cinza fresca e sobrevivência! O salgueiro agradece com um punhado de moedas de casca.`,
      };
}

export function computeDeliveryReward(
  order: DeliveryOrder,
  upgrades: PlayerUpgrades,
  lang: GameLanguage = 'pt-BR',
  townReputation?: TownReputationMap
): {
  coins: number;
  score: number;
  consumedSeal: boolean;
  bonusNote: string;
} {
  const en = lang === 'en';
  const complex = isComplexPotion(order.potionId);
  // Progressão de pagamento: pedidos simples rendem valores modestos (~28-38),
  // pedidos complexos (3 ingredientes) ou duplos pagam mais, sempre com teto máximo de 100 moedas.
  let coins = complex ? 52 : 24;
  let score = complex ? 420 : 280;
  let consumedSeal = false;
  const notes: string[] = [];

  if (complex) {
    notes.push(en ? 'complex brew' : 'receita complexa');
  }

  if (order.tag === 'entrega urgente') {
    const urgBonus = complex ? 12 : 10;
    coins += urgBonus;
    score += 75;
    notes.push(en ? `+${urgBonus} coins (urgent)` : `+${urgBonus} moedas (urgência)`);
  } else if (order.tag === 'frasco frágil') {
    if (upgrades.fragileSeals > 0) {
      const sealBonus = complex ? 16 : 14;
      coins += sealBonus;
      score += 100;
      consumedSeal = true;
      notes.push(en ? `+${sealBonus} coins (Sturdy Seal)` : `+${sealBonus} moedas (Lacre Resistente)`);
    } else if (upgrades.bagLevel > 0) {
      const bagBonus = complex ? 11 : 9;
      coins += bagBonus;
      score += 60;
      notes.push(en ? `+${bagBonus} coins (Padded Bag)` : `+${bagBonus} moedas (Mochila Acolchoada)`);
    } else {
      const fragBonus = 5;
      coins += fragBonus;
      notes.push(en ? `+${fragBonus} coins (fragile glass)` : `+${fragBonus} moedas (frasco frágil)`);
    }
  } else {
    coins += complex ? 8 : 6;
  }

  const reqCount = Math.max(1, Math.min(2, order.requiredCount ?? 1));
  if (reqCount >= 2) {
    const extraCoins = (complex ? 28 : 22) * (reqCount - 1);
    const extraScore = 150 * (reqCount - 1);
    coins += extraCoins;
    score += extraScore;
    notes.push(
      en
        ? `+${extraCoins} coins (double box ${reqCount}x)`
        : `+${extraCoins} moedas (caixa dupla ${reqCount}x)`
    );
  }

  if (townReputation) {
    const pts = townReputation[order.townId] ?? TOWN_REPUTATION_INITIAL;
    const repMult = getTownReputationPayoutMultiplier(pts);
    if (repMult < 0.999) {
      coins = Math.max(8, Math.round(coins * repMult));
      notes.push(
        en
          ? `reputation ${Math.round(repMult * 100)}%`
          : `reputação ${Math.round(repMult * 100)}%`
      );
    }
  }

  // Teto máximo rígido de 100 moedas por pedido
  coins = Math.min(100, Math.max(1, coins));

  return { coins, score, consumedSeal, bonusNote: notes.join(' · ') };
}
