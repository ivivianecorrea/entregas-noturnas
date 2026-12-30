import type {
  BestiaryCategoryId,
  BestiaryEntryId,
} from './bestiary';
import type {
  DifficultyId,
  FaunaSpecies,
  IngredientId,
  InteractableInfo,
  MonsterArchetype,
  OrderTag,
  PotionId,
  RecipeId,
  ShopId,
  TownId,
} from './types';

export type GameLanguage = 'pt-BR' | 'en';

export const LANGUAGE_STORAGE_KEY = 'vespera_language_v1';
export const DEFAULT_GAME_LANGUAGE: GameLanguage = 'en';

export function isValidGameLanguage(val: unknown): val is GameLanguage {
  return val === 'pt-BR' || val === 'en';
}

export function hasStoredLanguage(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return isValidGameLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadStoredLanguage(): GameLanguage {
  if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_GAME_LANGUAGE;
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidGameLanguage(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GAME_LANGUAGE;
}

export function saveStoredLanguage(lang: GameLanguage): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export const LANGUAGE_OPTIONS: Array<{ id: GameLanguage; label: string; short: string }> = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'pt-BR', label: 'Português (BR)', short: 'PT-BR' },
];

// =========================================================================
// TIME PHASES & DIFFICULTIES & TAGS
// =========================================================================

const TIME_PHASE_EN: Record<string, string> = {
  Manhã: 'Morning',
  Tarde: 'Afternoon',
  Anoitecer: 'Dusk',
  Noite: 'Night',
  Madrugada: 'Late Night',
};

export function getTimePhaseLabel(phase: string, lang: GameLanguage): string {
  if (lang === 'en') return TIME_PHASE_EN[phase] ?? phase;
  return phase;
}

const DIFFICULTY_EN: Record<DifficultyId, { label: string; summary: string; cycleSummary: string; monsterSummary: string }> = {
  easy: {
    label: 'Easy',
    summary: 'Slower day/night cycle (0.72x) and gentler forest creatures.',
    cycleSummary: 'Day/night cycle 0.72x (slower)',
    monsterSummary: 'Less aggressive monsters',
  },
  normal: {
    label: 'Normal',
    summary: 'Standard 1.0x cycle and balanced forest encounters.',
    cycleSummary: 'Day/night cycle 1.0x (standard)',
    monsterSummary: 'Standard aggression',
  },
  hard: {
    label: 'Hard',
    summary: 'Faster cycle (1.4x) and fierce night creatures.',
    cycleSummary: 'Day/night cycle 1.4x (faster)',
    monsterSummary: 'Highly aggressive monsters',
  },
};

export function getDifficultyCopy(
  id: DifficultyId,
  lang: GameLanguage,
  fallbackPt: { label: string; cycleSummary: string; monsterSummary: string }
): { label: string; summary: string; cycleSummary: string; monsterSummary: string } {
  if (lang === 'en') return DIFFICULTY_EN[id] ?? { ...fallbackPt, summary: `${fallbackPt.cycleSummary} · ${fallbackPt.monsterSummary}` };
  return { ...fallbackPt, summary: `${fallbackPt.cycleSummary} · ${fallbackPt.monsterSummary}` };
}

const ORDER_TAG_EN: Record<OrderTag, string> = {
  'entrega urgente': 'urgent delivery',
  'receita pura': 'pure recipe',
  'selo noturno': 'night seal',
};

export function getOrderTagLabel(tag: OrderTag, lang: GameLanguage): string {
  const safeTag: OrderTag =
    tag === 'entrega urgente' || tag === 'receita pura' || tag === 'selo noturno'
      ? tag
      : 'receita pura';
  if (lang === 'en') return ORDER_TAG_EN[safeTag] ?? safeTag;
  return safeTag;
}

// =========================================================================
// TOWNS, HOUSES & RECIPIENTS
// =========================================================================

const TOWN_NAMES_EN: Record<TownId, string> = {
  mushroom_skylight: 'Mushroom Skylight',
  mirror_bridge: 'Mirrorwater Bridge',
  willow_root: "Willow's Hollow Root",
};

const TOWN_SHORT_EN: Record<TownId, string> = {
  mushroom_skylight: 'SKYLIGHT',
  mirror_bridge: 'MIRRORWATER',
  willow_root: 'WILLOW ROOT',
};

const TOWN_SHORT_PT: Record<TownId, string> = {
  mushroom_skylight: 'CLARABOIA',
  mirror_bridge: 'ESPELHO',
  willow_root: 'SALGUEIRO',
};

const TOWN_SUBTITLE_EN: Record<TownId, string> = {
  mushroom_skylight: 'Northwest Valley · Spore Road',
  mirror_bridge: 'Northeast Valley · Mirror Canal',
  willow_root: 'Deep South · Ancient Canopy',
};

const TOWN_LORE_EN: Record<TownId, string> = {
  mushroom_skylight:
    'Vibrant mushroom-roofed cottages bathed in cyan spore lanterns and timber alleys.',
  mirror_bridge:
    'Stone-and-timber townhouses rising along a dark canal linked by plank bridges.',
  willow_root:
    'Huts carved beneath monumental willow roots, hanging vines, and warm amber alley lights.',
};

export function getTownName(townId: TownId, lang: GameLanguage, fallbackPt?: string): string {
  if (lang === 'en') return TOWN_NAMES_EN[townId] ?? fallbackPt ?? townId;
  if (fallbackPt) return fallbackPt;
  const pt: Record<TownId, string> = {
    mushroom_skylight: 'Clarabóia dos Cogumelos',
    mirror_bridge: "Ponte do Espelho d'Água",
    willow_root: 'Raiz Oca do Salgueiro',
  };
  return pt[townId];
}

export function getTownShortBoxName(townId: TownId, lang: GameLanguage): string {
  return lang === 'en' ? TOWN_SHORT_EN[townId] : TOWN_SHORT_PT[townId];
}

export function getTownSubtitle(townId: TownId, lang: GameLanguage, fallbackPt?: string): string {
  if (lang === 'en') return TOWN_SUBTITLE_EN[townId] ?? fallbackPt ?? '';
  return fallbackPt ?? '';
}

export function getTownLore(townId: TownId, lang: GameLanguage, fallbackPt?: string): string {
  if (lang === 'en') return TOWN_LORE_EN[townId] ?? fallbackPt ?? '';
  return fallbackPt ?? '';
}

export function getHouseLabel(
  townId: TownId,
  houseNumber: number | undefined,
  lang: GameLanguage,
  fallbackPt: string
): string {
  if (lang !== 'en') return fallbackPt;
  const num = houseNumber ?? 1;
  if (townId === 'mushroom_skylight') return `Mushroom House #${num}`;
  if (townId === 'mirror_bridge') return `Canal House #${num}`;
  return `Root Cottage #${num}`;
}

export function getHouseShortLabel(houseNumber: number, lang: GameLanguage): string {
  return lang === 'en' ? `House #${houseNumber}` : `Casa Nº ${houseNumber}`;
}

const RECIPIENT_NAME_EN: Record<string, string> = {
  'Boticária Elara': 'Apothecary Elara',
  'Esporólogo Milo': 'Sporologist Milo',
  'Guardião Ivo': 'Warden Ivo',
  'Faroleiro Orin': 'Lampkeeper Orin',
  'Barqueira Selene': 'Boatwoman Selene',
  'Vidraceiro Bram': 'Glassblower Bram',
  'Tecelã Nori': 'Weaver Nori',
  'Escultor Tarek': 'Carver Tarek',
  'Vigia Lira': 'Lookout Lira',
  'Mestre Bolota': 'Master Acorn',
  'Alfaiate Trapo': 'Tailor Patch',
  'Velha Rolha': 'Old Cork',
  'Cartógrafo Tinta': 'Cartographer Ink',
  'Vovó Sálvia': 'Granny Sage',
  'Mecânica Asa-Verde': 'Tinker Greenwing',
};

export function getRecipientName(namePt: string, lang: GameLanguage): string {
  if (lang === 'en') return RECIPIENT_NAME_EN[namePt] ?? namePt;
  return namePt;
}

// =========================================================================
// POTIONS, INGREDIENTS & RECIPES
// =========================================================================

const POTION_NAMES_EN: Record<PotionId, string> = {
  elixir_orvalho: 'Dew Elixir',
  tonico_nevoa: 'Mist Tonic',
  essencia_cinzas: 'Ash Essence',
  nectar_campestre: 'Meadow Nectar',
  infusao_silvestre: 'Woodland Infusion',
  filtro_lacustre: 'Lake Filter',
  elixir_crepusculo: 'Twilight Elixir',
  soro_asa_noturna: 'Nightwing Serum',
  orvalho_lunar: 'Lunar Dew',
  elixir_asa_dourada: 'Gilded Wing Elixir',
};

const POTION_SHORT_BOX_EN: Record<PotionId, string> = {
  elixir_orvalho: 'DEW ELIXIR',
  tonico_nevoa: 'MIST TONIC',
  essencia_cinzas: 'ASH ESSENCE',
  nectar_campestre: 'MEADOW NECTAR',
  infusao_silvestre: 'WOOD INFUSION',
  filtro_lacustre: 'LAKE FILTER',
  elixir_crepusculo: 'TWILIGHT ELX',
  soro_asa_noturna: 'NIGHTWING',
  orvalho_lunar: 'LUNAR DEW',
  elixir_asa_dourada: 'GILDED WING',
};

const POTION_SHORT_BOX_PT: Record<PotionId, string> = {
  elixir_orvalho: 'ELIXIR',
  tonico_nevoa: 'TONICO',
  essencia_cinzas: 'ESSENCIA',
  nectar_campestre: 'NECTAR',
  infusao_silvestre: 'INFUSAO',
  filtro_lacustre: 'FILTRO',
  elixir_crepusculo: 'CREPUSCULO',
  soro_asa_noturna: 'ASA NOTURNA',
  orvalho_lunar: 'ORV LUNAR',
  elixir_asa_dourada: 'ASA DOURADA',
};

export function getPotionName(potionId: PotionId, lang: GameLanguage): string {
  if (lang === 'en') return POTION_NAMES_EN[potionId];
  const pt: Record<PotionId, string> = {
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
  return pt[potionId];
}

export function getPotionShortBoxName(potionId: PotionId, lang: GameLanguage): string {
  return lang === 'en' ? POTION_SHORT_BOX_EN[potionId] : POTION_SHORT_BOX_PT[potionId];
}

const INGREDIENT_EN: Record<IngredientId, { name: string; shortHint: string; origin: string }> = {
  flor_orvalho: {
    name: 'Dewflower',
    shortHint: 'Blue garden bed / Forest',
    origin: 'Cabin garden & Northwest Woods',
  },
  cogumelo_vidro: {
    name: 'Glass Mushroom',
    shortHint: 'Violet garden bed / Forest',
    origin: 'Cabin garden & Deep Woods',
  },
  folha_cinza: {
    name: 'Ashleaf',
    shortHint: 'Silver garden bed / Forest',
    origin: 'Cabin garden & Southern Woods',
  },
  flor_campo: {
    name: 'Meadow Daisy',
    shortHint: 'Sunny meadows / Garden',
    origin: 'Open fields near trails & cabin garden',
  },
  flor_floresta: {
    name: 'Forest Orchid',
    shortHint: 'Shaded woodland glades / Garden',
    origin: 'Deep pine clearings & cabin garden',
  },
  flor_agua: {
    name: 'Water Lotus',
    shortHint: 'Forest lakes / Garden',
    origin: 'Cabin Lake shores & garden beds',
  },
  fruta_silvestre: {
    name: 'Wild Tree Fruit',
    shortHint: 'Shake fruit trees',
    origin: 'Dropped from orchard & forest trees',
  },
  frutinha_arbusto: {
    name: 'Forest Berry',
    shortHint: 'Glowing berry bushes',
    origin: 'Gathered from forest berry shrubs',
  },
  oleo_luminoso: {
    name: 'Luminous Oil',
    shortHint: 'Rhinoceros Beetle / Fox',
    origin: 'Red Fox & Rhinoceros Beetle',
  },
  resina: {
    name: 'Moss Resin',
    shortHint: 'Forest Frog',
    origin: 'Forest Frog & Mossy Glades',
  },
  pena_coruja: {
    name: 'Owl Feather',
    shortHint: 'Woodland Owl',
    origin: 'Woodland Owl in quiet pine groves',
  },
  asa_morcego: {
    name: 'Bat Wing',
    shortHint: 'Nocturnal forest bats',
    origin: 'Nocturnal Bats in quiet forest glades',
  },
  esporo_dourado: {
    name: 'Golden Spore',
    shortHint: 'Rare · Mushroom Skylight',
    origin: 'Lantern Atelier (Skylight)',
  },
  lagrima_espelho: {
    name: 'Mirror Tear',
    shortHint: 'Rare · Mirrorwater Bridge',
    origin: 'Flask & Cork Shop (Mirrorwater)',
  },
  seiva_salgueiro: {
    name: 'Willow Sap',
    shortHint: "Rare · Willow's Hollow Root",
    origin: 'Travel Apothecary (Willow Root)',
  },
};

export function getIngredientName(
  id: IngredientId,
  lang: GameLanguage,
  fallbackPt?: string
): string {
  if (lang === 'en') return INGREDIENT_EN[id]?.name ?? fallbackPt ?? id;
  if (fallbackPt) return fallbackPt;
  const pt: Record<IngredientId, string> = {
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
  return pt[id];
}

export function getIngredientShortHint(
  id: IngredientId,
  lang: GameLanguage,
  fallbackPt?: string
): string {
  if (lang === 'en') return INGREDIENT_EN[id]?.shortHint ?? fallbackPt ?? '';
  return fallbackPt ?? '';
}

export function getIngredientOrigin(
  id: IngredientId,
  lang: GameLanguage,
  fallbackPt?: string
): string {
  if (lang === 'en') return INGREDIENT_EN[id]?.origin ?? fallbackPt ?? '';
  return fallbackPt ?? '';
}

const RECIPE_EN: Record<RecipeId, { name: string; posterLabel: string }> = {
  elixir_orvalho: { name: 'Dew Elixir', posterLabel: 'DEW' },
  tonico_nevoa: { name: 'Mist Tonic', posterLabel: 'MIST' },
  essencia_cinzas: { name: 'Ash Essence', posterLabel: 'ASH' },
  nectar_campestre: { name: 'Meadow Nectar', posterLabel: 'NECTAR' },
  infusao_silvestre: { name: 'Woodland Infusion', posterLabel: 'INFUSION' },
  filtro_lacustre: { name: 'Lake Filter', posterLabel: 'LAKE FILTER' },
  elixir_crepusculo: { name: 'Twilight Elixir', posterLabel: 'TWILIGHT' },
  soro_asa_noturna: { name: 'Nightwing Serum', posterLabel: 'NIGHTWING' },
  orvalho_lunar: { name: 'Lunar Dew', posterLabel: 'LUNAR DEW' },
  elixir_asa_dourada: { name: 'Gilded Wing Elixir', posterLabel: 'GILDED WING' },
  oleo_solar: { name: 'Solar Oil', posterLabel: 'SOLAR OIL' },
  oleo_brasa: { name: 'Ember Oil', posterLabel: 'EMBER OIL' },
  oleo_cristalino: { name: 'Crystal Oil', posterLabel: 'CANDY GLOW [T]' },
  oleo_cinzas: { name: 'Feather Oil', posterLabel: 'SWIFT OIL' },
  cura_campestre: { name: 'Healing Potion', posterLabel: 'HEAL' },
  frasco_suspiro: { name: 'Sigh Flask', posterLabel: 'SOUND [G]' },
  tonico_agilidade: { name: 'Swift Tonic', posterLabel: 'SWIFT [K]' },
  elixir_termico: { name: 'Thermal Elixir', posterLabel: 'THERMAL [J]' },
  tonico_floral: { name: 'Floral Tonic', posterLabel: 'FLORAL [K]' },
  unguento_lacustre: { name: 'Lake Balm', posterLabel: 'WARM [J]' },
  oleo_plumagem: { name: 'Plume Oil', posterLabel: 'PLUME OIL' },
  elixir_eco_noturno: { name: 'Night-Echo Elixir', posterLabel: 'ECHO [G+K]' },
  oleo_morcego: { name: 'Nightwing Lantern Oil', posterLabel: 'BAT OIL' },
};

export function getRecipeDisplay(
  recipeId: RecipeId,
  lang: GameLanguage,
  fallbackPt: { name: string; posterLabel: string }
): { name: string; posterLabel: string } {
  if (lang === 'en') return RECIPE_EN[recipeId] ?? fallbackPt;
  return fallbackPt;
}

export function getOrderObjectiveText(
  order: { potionId: PotionId; townId: TownId; requiredCount?: number },
  lang: GameLanguage,
  fallbackPt?: string
): string {
  const count = Math.max(1, order.requiredCount ?? 1);
  if (lang === 'en') {
    const qty = count >= 2 ? `${count}x ` : '';
    return `Brew, pack & deliver ${qty}${getPotionName(order.potionId, 'en')} to ${getTownName(order.townId, 'en')}`;
  }
  return (
    fallbackPt ??
    `Preparar, embalar e entregar ${count >= 2 ? `${count}x ` : ''}${getPotionName(order.potionId, 'pt-BR')} em ${getTownName(order.townId, 'pt-BR')}`
  );
}

// =========================================================================
// SHOPS & OFFERS
// =========================================================================

const SHOP_COPY_EN: Record<ShopId, { shopName: string; keeperName: string; greeting: string }> = {
  lantern_atelier: {
    shopName: 'Lantern Atelier',
    keeperName: 'Master Acorn',
    greeting:
      'If the darkness blinks at you, blink back with brighter light and golden spores. Just do not try cramming more than 2 oil flasks in your bag.',
  },
  pocket_warehouse: {
    shopName: 'Pocket Warehouse',
    keeperName: 'Tailor Patch',
    greeting:
      'Reinforced saddlebags for your dragonfly and thick moss-lined cloaks to endure the night woods.',
  },
  flask_cork_shop: {
    shopName: 'Flask & Cork Shop',
    keeperName: 'Old Cork',
    greeting:
      'Hammered copper so your cauldron yields extra bottles on the shelf, plus mirror tears and oil for your journey.',
  },
  map_stall: {
    shopName: 'Map Stall',
    keeperName: 'Cartographer Ink',
    greeting:
      'If the Crossroads Mist scrambles your signs again, trust the parchment — and bring precision lenses so your Polaroid sees farther or wider.',
  },
  travel_apothecary: {
    shopName: 'Travel Apothecary',
    keeperName: 'Granny Sage',
    greeting:
      'Rare sap from deep roots, fresh oil, and sweet treats to fool Magpie Fairies in the dark.',
  },
  dragonfly_workshop: {
    shopName: 'Dragonfly Workshop',
    keeperName: 'Tinker Greenwing',
    greeting:
      'Aerodynamic vine-and-leather harness! Your dragonfly will slice through night rain much faster.',
  },
};

export function getShopCopy(
  shopId: ShopId,
  lang: GameLanguage,
  fallbackPt: { shopName: string; keeperName: string; greeting: string }
): { shopName: string; keeperName: string; greeting: string } {
  if (lang === 'en') return SHOP_COPY_EN[shopId] ?? fallbackPt;
  return fallbackPt;
}

const SHOP_OFFER_EN: Record<string, { name: string; effectText: string }> = {
  lantern_capacity: {
    name: 'Upgraded Lantern',
    effectText: 'Increases night lantern range and makes oil burn longer.',
  },
  atelier_oil_refill: {
    name: 'Lantern Oil',
    effectText: '+1 Oil Flask [R] (max 2) and tops off your lantern immediately.',
  },
  oil_barrel_cargo: {
    name: 'Oil Barrel',
    effectText: 'Carry on the dragonfly back to the cabin to refill the Solar Barrel to 10/10.',
  },
  rare_esporo_dourado: {
    name: 'Golden Spore',
    effectText: 'Rare ingredient exclusive to Skylight to catalyze potions in the Cauldron.',
  },
  bag_expansion: {
    name: 'Dragonfly Saddlebags',
    effectText: 'Expands max ingredient capacity in your backpack (+10 per level).',
  },
  reinforced_cloak: {
    name: 'Reinforced Cloak',
    effectText: 'Increases max player vitality (+25 HP per level).',
  },
  copper_cauldron: {
    name: 'Copper Cauldron',
    effectText: 'Cuts brewing time and gives a chance to produce +1 extra bottle on the shelf.',
  },
  mirror_oil_refill: {
    name: 'Lantern Oil',
    effectText: '+1 Oil Flask [R] (max 2) and tops off your lantern immediately.',
  },
  rare_lagrima_espelho: {
    name: 'Mirror Tear',
    effectText: 'Rare ingredient exclusive to Mirrorwater Bridge for potion brewing.',
  },
  sound_flask: {
    name: 'Sigh/Sound Flask [G]',
    effectText: 'Sonic burst that drives nearby monsters away when uncorked [G].',
  },
  sturdy_seal: {
    name: 'Pitch-Reinforced Box',
    effectText: 'Stops Packed Boxes from breaking during high falls or monster grabs.',
  },
  hot_tea: {
    name: 'Hot Tea [H]',
    effectText: 'Cures a cold right away, warms your body, and restores 30 stamina.',
  },
  shortcut_chart: {
    name: 'Safe Shortcuts Charter',
    effectText: 'Marks safe shortcuts on the [3] Map and shields those boardwalks from ambushes.',
  },
  camera_telephoto: {
    name: 'Telephoto Lens',
    effectText: 'Boosts max Polaroid [X] zoom (up to 5.5x) to photograph distant beings.',
  },
  camera_wide_angle: {
    name: 'Wide-Angle Lens',
    effectText: 'Widens Polaroid [X] min zoom (down to 0.7x) opening up the field of view.',
  },
  polaroid_film: {
    name: 'Polaroid Film (10 shots)',
    effectText:
      '10-shot cartridge for the Polaroid Camera [X]. Reload with [R] or store on the shelf.',
  },
  willow_oil_refill: {
    name: 'Lantern Oil',
    effectText: '+1 Oil Flask [R] (max 2) and tops off your lantern immediately.',
  },
  rare_seiva_salgueiro: {
    name: 'Willow Sap',
    effectText: "Rare ingredient exclusive to Willow's Hollow Root for potion brewing.",
  },
  fairy_sweets: {
    name: 'Glowing Sweets [T]',
    effectText: 'Distracts Magpie Fairies automatically or when tossed with [T].',
  },
  sprint_tonic: {
    name: 'Sprint Tonic [K]',
    effectText: '+40% speed and steady stamina for 20s to sprint back to your dragonfly.',
  },
  wing_tuning: {
    name: 'Flight Harness',
    effectText: 'Increases dragonfly flight speed and improves takeoff agility.',
  },
  dragonfly_dual_cargo: {
    name: 'Wooden Rack · Level 1 (1 Box)',
    effectText:
      'Adds a simple wooden rear rack on the dragonfly to carry 1 box besides the one in your hands (2 parcels total).',
  },
  dragonfly_cargo_2: {
    name: 'Wooden Rack · Level 2 (2 Boxes)',
    effectText:
      'Expands the wooden rear frame on the dragonfly to hold 2 boxes side by side (3 parcels total).',
  },
  dragonfly_cargo_3: {
    name: 'Wooden Rack · Level 3 (3 Boxes)',
    effectText:
      'Maxes out the wooden rear rack to hold 3 visible boxes on the dragonfly (4 parcels per trip).',
  },
};

export function getShopOfferCopy(
  offerId: string,
  lang: GameLanguage,
  fallbackPt: { name: string; effectText: string }
): { name: string; effectText: string } {
  if (lang === 'en') return SHOP_OFFER_EN[offerId] ?? fallbackPt;
  return fallbackPt;
}

export function localizeShopStatusLabel(statusPt: string, lang: GameLanguage): string {
  if (lang !== 'en') return statusPt;
  return statusPt
    .replace(/^MÁXIMO$/, 'MAX')
    .replace(/^INSTALADO$/, 'INSTALLED')
    .replace(/^Nível (\d+)\/(\d+)$/, 'Level $1/$2')
    .replace(/^Requer Nível (\d+)$/, 'Requires Level $1')
    .replace(/^Reforços: (\d+)\/(\d+)$/, 'Seals: $1/$2')
    .replace(/^Mochila cheia \((\d+\/\d+)\)$/, 'Bag full ($1)')
    .replace(/^Na mochila: (\d+\/\d+)$/, 'In bag: $1')
    .replace(/^Na bolsa: (\d+\/\d+)$/, 'In pouch: $1')
    .replace(/^Limite: (\d+) frascos$/, 'Limit: $1 flasks')
    .replace(/^Raro exclusivo$/, 'Exclusive rare')
    .replace(/^Já carregando 1 barril$/, 'Already carrying 1 barrel')
    .replace(/^Reabastece 10\/10 na cabana$/, 'Refills 10/10 at cabin')
    .replace(/^Desbloqueia atalhos$/, 'Unlocks shortcuts')
    .replace(/^Capacidade: (\d+) -> (\d+) caixas$/, 'Capacity: $1 -> $2 boxes');
}

// =========================================================================
// ACHIEVEMENTS (12 BADGES)
// =========================================================================

const BADGE_COPY_EN: Record<string, { title: string; description: string }> = {
  first_flight: {
    title: 'Wings of the Night',
    description: 'Take off on the Giant Dragonfly at dusk for the first time.',
  },
  first_delivery: {
    title: 'First Wax Seal',
    description: 'Deliver your first sealed parcel to one of the valley towns.',
  },
  valley_cartographer: {
    title: 'Valley Cartographer',
    description: "Visit all three towns: Skylight, Mirrorwater Bridge, and Willow's Root.",
  },
  night_survivor: {
    title: 'Shift Survived',
    description: 'Endure the darkness of the woods and rest at the cabin at day’s end.',
  },
  wildlife_friend: {
    title: 'Forest Eye',
    description: 'Gather essences or seeds from 4 different wildlife species.',
  },
  storm_courier: {
    title: 'Rain Courier',
    description: 'Complete a night delivery while rain falls across the valley.',
  },
  first_brew: {
    title: 'Cauldron Apprentice',
    description: 'Brew and bottle your first mixture in the cabin cauldron.',
  },
  garden_keeper: {
    title: 'Hands in the Soil',
    description: 'Harvest ingredients grown in the cabin yard garden beds.',
  },
  recipe_collector: {
    title: 'Living Grimoire',
    description: 'Unlock 5 different recipes in the Recipe Book [Q].',
  },
  master_alchemist: {
    title: 'Master Alchemist',
    description: 'Discover 10 recipes in the Recipe Book [Q].',
  },
  rare_essence: {
    title: 'Rare Essence',
    description: 'Obtain one of the 3 rare ingredients sold exclusively in valley shops.',
  },
  warm_remedy: {
    title: 'Cabin Tea',
    description: 'Cure a cold by drinking Hot Tea.',
  },
};

export function getBadgeCopy(
  id: string,
  lang: GameLanguage,
  fallbackPt: { title: string; description: string }
): { title: string; description: string } {
  if (lang === 'en') return BADGE_COPY_EN[id] ?? fallbackPt;
  return fallbackPt;
}

export function localizeBadgeProgressLabel(labelPt: string, lang: GameLanguage): string {
  if (lang !== 'en') return labelPt;
  return labelPt
    .replace(/^Concluído$/, 'Completed')
    .replace(/^(\d+\/\d+) voo$/, '$1 flight')
    .replace(/^(\d+\/\d+) entrega$/, '$1 delivery')
    .replace(/^(\d+\/\d+) vilas$/, '$1 towns')
    .replace(/^(\d+\/\d+) dia$/, '$1 day')
    .replace(/^(\d+\/\d+) espécies$/, '$1 species')
    .replace(/^(\d+\/\d+) sob chuva$/, '$1 in rain')
    .replace(/^(\d+\/\d+) mistura$/, '$1 brew')
    .replace(/^(\d+\/\d+) colheita$/, '$1 harvest')
    .replace(/^(\d+\/\d+) receitas$/, '$1 recipes')
    .replace(/^(\d+\/\d+) raro$/, '$1 rare')
    .replace(/^(\d+\/\d+) cura$/, '$1 cure');
}

const FAUNA_HABITAT_EN: Record<string, string> = {
  'Lago da Cabana': 'Cabin Pond',
  'Clareira Noroeste': 'Northwest Clearing',
  'Mata dos Cogumelos': 'Mushroom Woods',
  'Raízes da Clarabóia': 'Skylight Roots',
  'Campos Leste': 'Eastern Meadows',
  "Margem do Espelho d'Água": 'Mirrorwater Shore',
  'Pinhal do Salgueiro': 'Willow Pines',
  'Copas do Salgueiro': 'Willow Canopies',
};

export function getFaunaHabitatName(habitatPt: string, lang: GameLanguage): string {
  if (lang === 'en') return FAUNA_HABITAT_EN[habitatPt] ?? habitatPt;
  return habitatPt;
}

// =========================================================================
// FAUNA, MONSTERS, INTERACTABLES & SIGNPOSTS
// =========================================================================

const FAUNA_EN: Record<FaunaSpecies, { label: string; hint: string; dropLabel: string }> = {
  frog: {
    label: 'Forest Frog',
    hint: '[E] Gather Moss Resin',
    dropLabel: 'Moss Resin',
  },
  rabbit: {
    label: 'Woodland Rabbit',
    hint: '[E] Gather Herbs & Dewflower Seeds',
    dropLabel: 'Dewflower + Seeds',
  },
  fox: {
    label: 'Red Fox',
    hint: '[E] Gather Ember Essence (Luminous Oil)',
    dropLabel: 'Luminous Oil',
  },
  boar: {
    label: 'Root Boar',
    hint: '[E] Gather Truffles & Glass Mushrooms',
    dropLabel: 'Glass Mushroom',
  },
  deer: {
    label: 'Glade Deer',
    hint: '[E] Gather Antler Dew Moss (Dewflower)',
    dropLabel: 'Dewflower',
  },
  beetle: {
    label: 'Rhinoceros Beetle',
    hint: '[E] Gather Luminous Oil & Refill Lantern',
    dropLabel: 'Luminous Oil (+Lantern Oil)',
  },
  squirrel: {
    label: 'Forest Squirrel',
    hint: '[E] Gather Ashleaf & Forest Seeds',
    dropLabel: 'Ashleaf + Seeds',
  },
  owl: {
    label: 'Woodland Owl',
    hint: '[E] Gather Night Plume (Ashleaf)',
    dropLabel: 'Ashleaf',
  },
};

export function getFaunaCopy(
  species: FaunaSpecies,
  lang: GameLanguage,
  fallbackPt: { label: string; hint: string; dropLabel: string }
): { label: string; hint: string; dropLabel: string } {
  if (lang === 'en') return FAUNA_EN[species] ?? fallbackPt;
  return fallbackPt;
}

const MONSTER_NAMES_EN: Record<MonsterArchetype, string> = {
  shadow_puller: 'Shadow Puller',
  moss_statue: 'Moss Statue',
  dew_tracker: 'Dew Tracker',
  thorn_runner: 'Thorn Runner',
  spore_crawler: 'Spore Crawler',
  drowned_reflection: 'Drowned Reflection',
  vine_hanged: 'Vine Hanged',
  jumpscare_stalker: 'Pale Stalker',
  magpie_fairy: 'Magpie Fairy',
  parcel_thief: 'Parcel Thief',
  distant_silhouette: 'Distant Silhouette',
  peeking_gnome: 'Peeking Gnome',
  tall_big_eyes: 'Tall Wide-Eyes',
  smooth_watcher: 'Smooth Watcher',
};

const MONSTER_NAMES_PT: Record<MonsterArchetype, string> = {
  shadow_puller: 'Puxador das Sombras',
  moss_statue: 'Estátua de Musgo',
  dew_tracker: 'Rastreador do Orvalho',
  thorn_runner: 'Corredor dos Espinhos',
  spore_crawler: 'Esporo-Rastejante',
  drowned_reflection: 'Reflexo Afogado',
  vine_hanged: 'Enforcado dos Cipós',
  jumpscare_stalker: 'Perseguidor Pálido',
  magpie_fairy: 'Fada-Gralha',
  parcel_thief: 'Ladrão de Encomendas',
  distant_silhouette: 'Vulto Distante',
  peeking_gnome: 'Gnomo Espreitador',
  tall_big_eyes: 'Alto dos Olhos Grandes',
  smooth_watcher: 'Observador Liso',
};

export function getMonsterDisplayName(archetype: MonsterArchetype, lang: GameLanguage): string {
  return lang === 'en' ? MONSTER_NAMES_EN[archetype] : MONSTER_NAMES_PT[archetype];
}

const SIGNPOST_LINES_EN: Record<string, string[]> = {
  'sign-crossroads': [
    '<- MIRROR BRIDGE',
    '^ WILLOW ROOT',
    '-> MUSHROOM SKYLIGHT',
  ],
  'sign-west-mid': [
    '^ SKYLIGHT (NORTHWEST)',
    'v CABIN / CROSSROADS',
    'WOODEN BRIDGE AHEAD',
  ],
  'sign-east-mid': [
    '^ MIRRORWATER BRIDGE',
    'v CABIN / CROSSROADS',
    'DENSE CANOPY AHEAD',
  ],
  'sign-north-mid': [
    '^ WILLOW HOLLOW ROOT',
    'v SOUTH CROSSROADS',
    'DANGER: THICK MIST',
  ],
};

const SIGNPOST_BACK_LINES_EN: Record<string, string[]> = {
  'sign-crossroads': [
    '^ CABIN & PIER',
    'v TRAIL TO 3 TOWNS',
    '<- SKYLIGHT | MIRROR ->',
  ],
  'sign-west-mid': [
    '^ CABIN / CROSSROADS',
    'v MUSHROOM SKYLIGHT',
    'SOUTH MAIN TRAIL',
  ],
  'sign-east-mid': [
    '^ CABIN / CROSSROADS',
    'v MIRRORWATER BRIDGE',
    'RETURN TRAIL AHEAD',
  ],
  'sign-north-mid': [
    '^ CABIN / CROSSROADS',
    'v WILLOW HOLLOW ROOT',
    'FOLLOW TRAIL SOUTH',
  ],
};

export function getSignpostLines(
  id: string,
  lang: GameLanguage,
  fallbackPt: string[],
  side: 'outbound' | 'return' = 'outbound'
): string[] {
  if (lang === 'en') {
    const table = side === 'return' ? SIGNPOST_BACK_LINES_EN : SIGNPOST_LINES_EN;
    return table[id] ?? fallbackPt;
  }
  return fallbackPt;
}

const TOWN_ENTRANCE_SIGN_LINES_EN: Record<TownId, string[]> = {
  mushroom_skylight: ['MUSHROOM', 'SKYLIGHT', '< ATELIER | STORAGE >'],
  mirror_bridge: ['MIRRORWATER', 'CANALS & BRIDGES', '< FLASKS | MAPS >'],
  willow_root: ["WILLOW'S", 'HOLLOW ROOT', '< APOTHECARY | FLY >'],
};

const TOWN_ALLEY_SIGN_LINES_EN: Record<TownId, string[]> = {
  mushroom_skylight: ['SPORE PLAZA', '< LANTERN ATELIER', 'POCKET WAREHOUSE >'],
  mirror_bridge: ['CANAL PLAZA', '< FLASKS & CORKS', 'MAP STALL >'],
  willow_root: ['WILLOW PLAZA', '< TRAVEL APOTHECARY', 'DRAGONFLY SHOP >'],
};

const TOWN_ALLEY_SIGN_LINES_PT: Record<TownId, string[]> = {
  mushroom_skylight: ['PRACA DOS ESPOROS', '< ATELIE LANTERNAS', 'ARMAZEM BOLSOS >'],
  mirror_bridge: ['PRACA DO CANAL', '< FRASCOS & ROLHAS', 'BANCA DE MAPAS >'],
  willow_root: ['PRACA DO SALGUEIRO', '< BOTICA DE VIAGEM', 'OFICINA LIBELULA >'],
};

const SHOP_SIGN_LINES_EN: Record<ShopId, string[]> = {
  lantern_atelier: ['LANTERN', 'ATELIER', 'OIL & WICK'],
  pocket_warehouse: ['POCKET', 'WAREHOUSE', 'BAGS & CLOAKS'],
  flask_cork_shop: ['FLASKS &', 'CAULDRON', 'COPPER & CORKS'],
  map_stall: ['MAPS &', 'LENSES', 'SHORTCUTS & ZOOM'],
  travel_apothecary: ['TRAVEL', 'APOTHECARY', 'SAP & OIL'],
  dragonfly_workshop: ['DRAGONFLY', 'WORKSHOP', 'FLIGHT HARNESS'],
};

export function getTownEntranceSignLines(
  townId: TownId,
  lang: GameLanguage,
  fallbackPt: string[]
): string[] {
  if (lang === 'en') return TOWN_ENTRANCE_SIGN_LINES_EN[townId] ?? fallbackPt;
  return fallbackPt;
}

export function getTownAlleySignLines(
  townId: TownId,
  lang: GameLanguage,
  fallbackPt?: string[]
): string[] {
  if (lang === 'en') {
    return TOWN_ALLEY_SIGN_LINES_EN[townId] ?? fallbackPt ?? [];
  }
  return TOWN_ALLEY_SIGN_LINES_PT[townId] ?? fallbackPt ?? [];
}

export function getShopSignLines(
  shopId: ShopId,
  lang: GameLanguage,
  fallbackPt: string[]
): string[] {
  if (lang === 'en') return SHOP_SIGN_LINES_EN[shopId] ?? fallbackPt;
  return fallbackPt;
}

export function getTownSignInteractableCopy(
  signId: string,
  lang: GameLanguage,
  fallbackLabel: string,
  fallbackHint: string
): { label: string; hint: string } {
  if (lang !== 'en') {
    return { label: fallbackLabel, hint: fallbackHint };
  }
  if (signId.startsWith('sign-town-')) {
    const townId = signId.slice('sign-town-'.length) as TownId;
    if (townId in TOWN_ENTRANCE_SIGN_LINES_EN) {
      return {
        label: `Sign · ${getTownName(townId, 'en')}`,
        hint: TOWN_ENTRANCE_SIGN_LINES_EN[townId].join(' · '),
      };
    }
  }
  if (signId.startsWith('sign-alley-')) {
    const townId = signId.slice('sign-alley-'.length) as TownId;
    if (townId in TOWN_ALLEY_SIGN_LINES_EN) {
      return {
        label: `Plaza Sign · ${getTownName(townId, 'en')}`,
        hint: TOWN_ALLEY_SIGN_LINES_EN[townId].join(' · '),
      };
    }
  }
  return { label: fallbackLabel, hint: fallbackHint };
}

// =========================================================================
// BESTIARY (5 CATEGORIES + ALL 40 ENTRIES + LENS LABELS)
// =========================================================================

const BESTIARY_CATEGORY_EN: Record<
  BestiaryCategoryId,
  { title: string; shortTitle: string; subtitle: string }
> = {
  hostile: {
    title: 'Hostile Beings',
    shortTitle: 'Hostile',
    subtitle: 'Direct threats that hunt, grab, or strike in the dark.',
  },
  furtive: {
    title: 'Furtive & Watchers',
    shortTitle: 'Furtive',
    subtitle: 'Stalkers, woodland thieves, and silent silhouettes.',
  },
  nature: {
    title: 'Fauna & Nature',
    shortTitle: 'Nature',
    subtitle: 'Wild animals that yield alchemy ingredients and essences.',
  },
  towns: {
    title: 'Towns',
    shortTitle: 'Towns',
    subtitle: 'The 3 valley settlements, their atmospheres, and orders.',
  },
  residents: {
    title: 'Residents',
    shortTitle: 'Residents',
    subtitle: 'Clients, artisans, and merchants across the three towns.',
  },
};

export function getBestiaryCategoryCopy(
  id: BestiaryCategoryId,
  lang: GameLanguage,
  fallbackPt: { title: string; shortTitle: string; subtitle: string }
): { title: string; shortTitle: string; subtitle: string } {
  if (lang === 'en') return BESTIARY_CATEGORY_EN[id] ?? fallbackPt;
  return fallbackPt;
}

export interface BestiaryEntryLocalizedCopy {
  name: string;
  habitat: string;
  lockedHint?: string;
  lore: string;
  survivalTitle: string;
  survivalTip: string;
}

const BESTIARY_ENTRIES_EN: Record<BestiaryEntryId, BestiaryEntryLocalizedCopy> = {
  // HOSTILE (8)
  shadow_puller: {
    name: 'Shadow Puller',
    habitat: 'Roads & deep forest edges',
    lore: 'Long limbs lurk among dense trunks. It despises being ignored behind your back.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Keep your eyes locked on it while backing away or passing. Look away too close and it drags you into the brush.',
  },
  moss_statue: {
    name: 'Moss Statue',
    habitat: 'Ancient trails & Skylight fringes',
    lore: 'A lichen-covered carving that only moves when nobody watches it directly.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Stare directly at it to freeze it in place. Turn your back nearby and it surges forward to grab you.',
  },
  dew_tracker: {
    name: 'Dew Tracker',
    habitat: 'Damp late-night trails',
    lore: 'Blind to stillness, yet drawn sharply to bright beams and hurried footsteps.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Stand still and dim or snuff your lantern for a few seconds until it passes without noticing you.',
  },
  thorn_runner: {
    name: 'Thorn Runner',
    habitat: 'Crossroads & forest forks',
    lore: 'A swift beast of twisted brambles that lets out a shrill shriek right before charging.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Listen for the screech and sidestep before the charge. Sprint [Shift] or soar high on your dragonfly.',
  },
  spore_crawler: {
    name: 'Spore Crawler',
    habitat: 'Mushroom Skylight',
    lore: 'Masquerades as an ordinary cap until it senses running steps or low flight nearby.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Never sprint or fly low past giant caps around Skylight. Walk slowly so you do not rouse it.',
  },
  drowned_reflection: {
    name: 'Drowned Reflection',
    habitat: 'Mirrorwater Bridge',
    lore: 'A drenched apparition rising from the misty canals along the Mirrorwater Bridge route.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Hold your gaze steady on it while crossing the road — looking away lets it lunge and drag you off the path.',
  },
  vine_hanged: {
    name: 'Vine Hanged',
    habitat: "Willow's Hollow Root",
    lore: 'Lowers slowly from high canopy boughs, swaying above the path in search of lantern glow.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Snuff your lantern the instant it descends from the branches. In darkness or dim ember it cannot grab you.',
  },
  jumpscare_stalker: {
    name: 'Pale Stalker',
    habitat: 'Deep nights in the forest',
    lore: 'A relentless entity of late deliveries. Its pale face appears wherever your light falters.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Shine your strong lantern beam to slow it down and flee at full sprint or high flight. Never wander dark when it hunts.',
  },

  // FURTIVE & WATCHERS (6)
  magpie_fairy: {
    name: 'Magpie Fairy',
    habitat: 'Any dark stretch of woods',
    lore: 'Tiny winged pilferers that creep closer only when a traveler lets the lantern go out.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Ignite the strong lantern and look straight at her to scare her off with light. Fairy Candy also wards off raids.',
  },
  parcel_thief: {
    name: 'Parcel Thief',
    habitat: 'Roads between towns',
    lore: 'A nimble hooded lurker with a sack on its back who covets sealed parcels and flees zigzagging.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'If it snatches your box, chase it sprinting [Shift] or by dragonfly and press [E] to snatch it back.',
  },
  distant_silhouette: {
    name: 'Distant Silhouette',
    habitat: 'Early forest mist',
    lore: 'A quiet presence spotted afar on the first night. It merely watches the courier ride by.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Harmless. Approaching it makes it sink softly and dissolve into the mist without attacking.',
  },
  peeking_gnome: {
    name: 'Peeking Gnome',
    habitat: 'Behind pine trunks & thickets',
    lore: 'A short creature in a pointed cap that spies on travelers from behind the pines.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Harmless. Look straight at it or step closer and it scurries hurriedly back into the brush.',
  },
  tall_big_eyes: {
    name: 'Tall Wide-Eyes',
    habitat: 'Trail margins',
    lore: 'A slender figure whose pale eyes track every step you take without uttering a single sound.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Deals no harm. Holding its gaze for a few seconds or walking closer makes it retreat into the shadow.',
  },
  smooth_watcher: {
    name: 'Smooth Watcher',
    habitat: 'Bridge edges & crossroads',
    lore: 'A featureless silhouette that tilts its head at uncanny angles while keeping silent vigil.',
    survivalTitle: 'HOW TO SURVIVE',
    survivalTip:
      'Only watches quietly and never strikes. Keep calm and stay on your delivery route.',
  },

  // NATURE & FAUNA (8)
  frog: {
    name: 'Forest Frog',
    habitat: 'Cabin pond & streams',
    lore: 'A placid amphibian resting on damp banks, croaking gently as dusk settles.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'Approach without sprinting and press [E] to gather Moss Resin. Cold sneezes startle it into the water.',
  },
  rabbit: {
    name: 'Woodland Rabbit',
    habitat: 'Northwest Clearing',
    lore: 'A nimble long-eared hopper foraging for tender shoots beneath the daylight canopy.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'Walk calmly and press [E] to gather Herbs & Dewflower Seeds. Bolts swiftly if you sprint or sneeze.',
  },
  fox: {
    name: 'Red Fox',
    habitat: 'Mushroom Woods',
    lore: 'A quick fox whose burnt-orange tail holds warm sparks of dry pine resin.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'Approach slowly in the Mushroom Woods and press [E] to receive Ember Essence (Luminous Oil).',
  },
  boar: {
    name: 'Root Boar',
    habitat: 'Skylight Roots',
    lore: 'A sturdy short-tusked creature that roots up hidden fungi beneath tangled earth.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'Found in the Skylight Roots. Interact with [E] to collect Truffles & Roots (Glass Mushroom).',
  },
  deer: {
    name: 'Glade Deer',
    habitat: 'Eastern Meadows',
    lore: 'A graceful stag whose antlers cradle damp moss and morning dew.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'In the Eastern Meadows, step quietly and press [E] to gather Antler Moss (Dewflower).',
  },
  beetle: {
    name: 'Rhinoceros Beetle',
    habitat: 'Mirrorwater Banks',
    lore: 'A blue-shelled beetle that secretes pure droplets of bright lamp fuel.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'Along the Mirrorwater Banks, press [E] to collect Luminous Oil and replenish oil straight into your lantern.',
  },
  squirrel: {
    name: 'Forest Squirrel',
    habitat: 'Willow Pine Grove',
    lore: 'A bushy-tailed climber that stashes dried leaves and seeds inside hollow bark.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'In the Willow Pine Grove, creep near before it scrambles up a trunk and press [E] for Ashleaf and seeds.',
  },
  owl: {
    name: 'Woodland Owl',
    habitat: "Willow's Hollow Canopy",
    lore: 'A silent bird with wide golden eyes watching over the high southern timber.',
    survivalTitle: 'HABITAT & HARVEST',
    survivalTip:
      'Look near tall trunks and boughs around Willow Root; press [E] gently for Night Plumes (Ashleaf).',
  },

  // TOWNS (3)
  town_mushroom_skylight: {
    name: 'Mushroom Skylight',
    habitat: 'Northwest Valley · Spore Road',
    lockedHint: 'Northwest town lit by giant glowing caps and cyan spores',
    lore: 'Vibrant mushroom cottages bathed in cyan spore lanterns and weathered timber alleys.',
    survivalTitle: 'ORDERS & POTIONS',
    survivalTip:
      'Mostly orders Dew Elixir (Dewflower + Glass Mushroom). Sells Golden Spore, lanterns, and saddlebags.',
  },
  town_mirror_bridge: {
    name: 'Mirrorwater Bridge',
    habitat: 'Northeast Valley · Mirror Canal',
    lockedHint: 'Northeast stone townhouses linked by bridges over a dark canal',
    lore: 'Stone and wood townhouses standing along a glassy canal spanned by plank bridges.',
    survivalTitle: 'ORDERS & POTIONS',
    survivalTip:
      'Often requests Mist Tonic (Glass Mushroom + Ashleaf). Supplies Mirror Tear, cauldrons, and camera lenses.',
  },
  town_willow_root: {
    name: "Willow's Hollow Root",
    habitat: 'Deep South · Ancient Woods',
    lockedHint: 'Southern village carved beneath colossal roots and hanging vines',
    lore: 'Cabins carved beneath monumental willow roots, curtain vines, and warm amber alleys.',
    survivalTitle: 'ORDERS & POTIONS',
    survivalTip:
      'Orders Ash Essence (Dewflower + Ashleaf). Home to Willow Sap and the dragonfly workshop.',
  },

  // RESIDENTS (15)
  res_elara: {
    name: 'Apothecary Elara',
    habitat: 'Mushroom Skylight',
    lockedHint: 'Client in the central square of Mushroom Skylight',
    lore: 'A methodical herbalist who tends pet mushrooms on her porch and records every raindrop.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Receives Dew Elixir orders at the square. Dislikes shaken bottles and keeps dry coins inside tea tins.',
  },
  res_milo: {
    name: 'Sporologist Milo',
    habitat: 'Mushroom Skylight',
    lockedHint: 'Researcher seen on the square of Mushroom Skylight',
    lore: 'Studies bioluminescent spores late into the night and always carries a cyan-stained notebook.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Orders Dew Elixir to preserve rare spore samples. Often strolls past the mushroom cottages at dusk.',
  },
  res_ivo: {
    name: 'Warden Ivo',
    habitat: 'Mushroom Skylight',
    lockedHint: 'Watchman seated near the square benches in Skylight',
    lore: 'A calm keeper who tends the village streetlamps and knows the call of every northern owl.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Loyal buyer of mild brews after night shifts. Always inspects the wax seal before thanking the courier.',
  },
  res_bolota: {
    name: 'Master Acorn',
    habitat: 'Mushroom Skylight (Atelier)',
    lockedHint: 'Craftsman behind the counter of Lantern Atelier',
    lore: 'A cheerful glass-smith who tempers wicks with golden spores to push shadows off the road.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Sells Upgraded Lanterns, Oil, Barrel refills, and Golden Spore. Admires couriers who never let their flame die.',
  },
  res_trapo: {
    name: 'Tailor Patch',
    habitat: 'Mushroom Skylight (Warehouse)',
    lockedHint: 'Merchant behind the counter of Pocket Warehouse',
    lore: 'Stitches dragonfly saddlebags and moss-lined cloaks while humming old courier ballads.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Specialist in Dragonfly Saddlebags and Reinforced Cloaks. Favors tidy couriers who pack ahead.',
  },
  res_orin: {
    name: 'Lampkeeper Orin',
    habitat: 'Mirrorwater Bridge',
    lockedHint: 'Client in the central square of Mirrorwater Bridge',
    lore: 'Tends the lanterns across the three canal bridges and reads water reflections to forecast dense fog.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Requests Mist Tonic to clear his sight before dawn. Recognizes your lantern glow before you reach the bridge.',
  },
  res_selene: {
    name: 'Boatwoman Selene',
    habitat: 'Mirrorwater Bridge',
    lockedHint: 'Resident spotted near the canal of Mirrorwater Bridge',
    lore: 'Poles quiet skiffs down the dark canal and collects river-smoothed shards of colored glass.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Orders Mist Tonic on moonless nights. Loves the violet shimmer of bottles reflected on dark water.',
  },
  res_bram: {
    name: 'Glassblower Bram',
    habitat: 'Mirrorwater Bridge',
    lockedHint: 'Artisan seen beside the bridges of Mirrorwater',
    lore: 'Spends long evenings blowing slender ampoules and mirrors inside canal-side workshops.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Orders Mist Tonic to cool his throat beside the kilns. Values sturdy seals on his parcels.',
  },
  res_rolha: {
    name: 'Old Cork',
    habitat: 'Mirrorwater Bridge (Shop)',
    lockedHint: 'Shopkeeper behind the counter of Flask & Cork Shop',
    lore: 'A sharp-eared veteran alchemist who hammers copper cauldrons and guards mirror tears.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Sells Copper Cauldrons, Mirror Tear, Sound Flasks, and Pitch Seals. Appreciates prompt deliveries.',
  },
  res_tinta: {
    name: 'Cartographer Ink',
    habitat: 'Mirrorwater Bridge (Stall)',
    lockedHint: 'Cartographer behind the counter of the Map Stall',
    lore: 'Charts hidden boardwalks across misty forks and grinds precision lenses for field photographers.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Sells the Shortcut Charter plus Telephoto & Wide-Angle lenses. Loves seeing a Bestiary packed with crisp photos.',
  },
  res_nori: {
    name: 'Weaver Nori',
    habitat: "Willow's Hollow Root",
    lockedHint: "Client in the square of Willow's Hollow Root",
    lore: 'Braids dry vine curtains that whisper in the south wind and knows every trail beneath the roots.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Often orders Ash Essence to dye night fibers. Loves parcels delivered while the bottle is still warm.',
  },
  res_tarek: {
    name: 'Carver Tarek',
    habitat: "Willow's Hollow Root",
    lockedHint: "Resident spotted near the benches of Willow's Hollow Root",
    lore: 'Carves protective masks and trail signs straight into ancient trunks without harming the living bark.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Orders Ash Essence to cure wood varnish. Loves the scent of fresh ash and pine resin.',
  },
  res_lira: {
    name: 'Lookout Lira',
    habitat: "Willow's Hollow Root",
    lockedHint: "Watchwoman patrolling the alleys of Willow's Hollow Root",
    lore: 'Listens for rustling canopy vines to warn travelers whenever the Vine Hanged lowers from above.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Orders Ash Essence to stay sharp on night patrols. Advises snuffing your lantern when overhead vines stir.',
  },
  res_salvia: {
    name: 'Granny Sage',
    habitat: "Willow's Hollow Root (Apothecary)",
    lockedHint: 'Healer behind the counter of Travel Apothecary',
    lore: 'A warm-hearted apothecary brewing ginger tea, glowing sweets, and tonics for night couriers.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Sells Willow Sap, Candy [T], Tonic [K], Hot Tea, and Oil. Always reminds riders to wear their raincoat.',
  },
  res_asa_verde: {
    name: 'Tinker Greenwing',
    habitat: "Willow's Hollow Root (Workshop)",
    lockedHint: 'Mechanic behind the counter of Dragonfly Workshop',
    lore: 'Ingenious crafter of leather-and-vine flight harnesses who knows every wingbeat of giant dragonflies.',
    survivalTitle: 'PREFERENCES & ROUTINE',
    survivalTip:
      'Upgrades the dragonfly Flight Harness. Loves watching deliveries soar through heavy rain without delay.',
  },
};

export function getBestiaryEntryCopy(
  id: BestiaryEntryId,
  lang: GameLanguage,
  fallbackPt: BestiaryEntryLocalizedCopy
): BestiaryEntryLocalizedCopy {
  if (lang === 'en') return BESTIARY_ENTRIES_EN[id] ?? fallbackPt;
  return fallbackPt;
}

export function getCameraLensDisplayName(
  lensLevel: number,
  wideAngleLevel: number,
  lang: GameLanguage,
  fallbackPt: string
): string {
  if (lang !== 'en') return fallbackPt;
  const clampedTele = Math.max(0, Math.min(3, Math.round(lensLevel)));
  const clampedWide = Math.max(0, Math.min(3, Math.round(wideAngleLevel)));
  if (clampedWide > 0 && clampedTele > 0) {
    return `Wide ${clampedWide} + Tele ${clampedTele}`;
  }
  if (clampedWide > 0) return `Wide-Angle Lv. ${clampedWide}`;
  if (clampedTele > 0) return `Telephoto Lv. ${clampedTele}`;
  return 'Standard Lens';
}

// =========================================================================
// RECIPIENT DIALOGUES BY ORDER TAG
// =========================================================================

export interface RecipientDialoguePack {
  greetings: Record<OrderTag, string>;
  thankYous: Record<OrderTag, string>;
}

export const RECIPIENT_DIALOGUES_BY_TAG_EN: RecipientDialoguePack = {
  greetings: {
    'entrega urgente':
      'Thank goodness you made it through the mist! Did you bring my sealed bottle in time?',
    'receita pura':
      'You can smell the fresh herbs from here. Is that my pure brew in the box?',
    'selo noturno':
      'What a calm night at the porch... did you brave the dark woods to bring my bottle?',
  },
  thankYous: {
    'entrega urgente':
      'Right on time! Here is your fair pay for racing through the forest mist.',
    'receita pura':
      'Sublime blend, courier! My shelves will smell of forest herbs for days.',
    'selo noturno':
      'Seal intact and bottle still warm. Safe flight back through the dark!',
  },
};

// =========================================================================
// STALKER JUMPSCARE TEXTS
// =========================================================================

export function getStalkerJumpscarePhrases(lang: GameLanguage): string[] {
  if (lang === 'en') {
    return [
      'stay with me :(',
      'stay with me :(',
      'STAY WITH ME :(',
      'stay with me... :(',
      "don't go :(",
    ];
  }
  return [
    'fica comigo :(',
    'fica comigo :(',
    'FICA COMIGO :(',
    'fica comigo... :(',
    'não vai embora :(',
  ];
}

export function getStalkerPrimaryPhrase(lang: GameLanguage): string {
  return lang === 'en' ? 'stay with me :(' : 'fica comigo :(';
}

// =========================================================================
// WORLD & CABIN INTERACTABLE PROMPTS
// =========================================================================

const WINDOW_LABELS_EN: Record<string, string> = {
  window_front_left: 'Front Window (Bed)',
  window_front_right: 'Front Window (Bench)',
  window_side_east: 'Cabin Side Window',
};

export function getLocalizedInteractablePrompt(
  item: InteractableInfo,
  lang: GameLanguage
): { label: string; hint: string } {
  if (lang !== 'en') {
    return { label: item.label, hint: item.hint };
  }
  switch (item.kind) {
    case 'wild_plant': {
      const ingName = item.ingredientId
        ? getIngredientName(item.ingredientId, 'en', item.label)
        : item.label;
      const isGardenPlant =
        item.ingredientId === 'flor_orvalho' ||
        item.ingredientId === 'cogumelo_vidro' ||
        item.ingredientId === 'folha_cinza' ||
        item.ingredientId === 'flor_campo' ||
        item.ingredientId === 'flor_floresta' ||
        item.ingredientId === 'flor_agua';
      return {
        label:
          item.ingredientId === 'flor_orvalho' ||
          item.ingredientId === 'cogumelo_vidro' ||
          item.ingredientId === 'folha_cinza'
            ? `Wild ${ingName}`
            : ingName,
        hint: isGardenPlant
          ? `[E] Harvest ${ingName} (+Seed)`
          : `[E] Gather ${ingName}`,
      };
    }
    case 'bat':
      return {
        label: 'Nocturnal Bat',
        hint: '[E] Bat Wing',
      };
    case 'watering_can':
      return {
        label: 'Watering Can',
        hint: '[E] Watering Can',
      };
    case 'coat_rack':
      return {
        label: 'Cabin Coat Rack',
        hint: '[E] Yellow Raincoat',
      };
    case 'mushroom_coat_rack':
      return {
        label: 'Mushroom Coat',
        hint: '[E] MUSHROOM COAT',
      };
    case 'polaroid_camera':
      return {
        label: 'Polaroid Camera',
        hint: '[E] Polaroid Camera',
      };
    case 'study_desk':
      return {
        label: 'Bestiary',
        hint: '[E] Bestiary',
      };
    case 'recipe_book':
      return {
        label: 'Recipe Book',
        hint: '[E] Recipe Book',
      };
    case 'dragonfly_plush':
      return {
        label: 'Dragonfly Plushie',
        hint: '[E] Squeeze Plushie',
      };
    case 'frog_plush':
      return {
        label: 'Frog Plushie',
        hint: '[E] Squeeze Plushie',
      };
    case 'dragonfly':
      return {
        label: 'Giant Dragonfly',
        hint: '[E] MOUNT\n[F] PET',
      };
    case 'giant_frog':
      return {
        label: 'Giant Frog',
        hint: '[E] MOUNT',
      };
    case 'water_well':
      return {
        label: 'Water Well',
        hint: '[E] Lower Bucket',
      };
    case 'wood_shed':
      return {
        label: 'Wood Shed',
        hint: '[E] Wood Shed',
      };
    case 'forest_stick':
      return {
        label: 'Firewood Stick',
        hint: '[E] Firewood Stick',
      };
    case 'cabin_hearth':
      return {
        label: 'Cabin Hearth',
        hint: '[E] Feed Hearth',
      };
    case 'dropped_parcel':
      return {
        label: 'Dropped Parcel',
        hint: '[E] Dropped Parcel',
      };
    case 'campfire':
      return {
        label: 'Forest Campfire',
        hint: '[E] Warm Hands',
      };
    case 'empty_flask_basket':
      return {
        label: 'Empty Flask Basket',
        hint: '[E] Empty Flask',
      };
    case 'bed':
      return {
        label: 'Cabin Bed',
        hint: '[E] Sleep until Next Afternoon',
      };
    case 'photo_gallery':
      return {
        label: 'Polaroid Photo Board',
        hint: '[E] Open Photo Board',
      };
    case 'window_curtain':
      return {
        label: WINDOW_LABELS_EN[item.id] ?? 'Cabin Window',
        hint: '[E] Toggle Curtain',
      };
    case 'cabin_door':
      return {
        label: 'Cabin Door',
        hint: '[E] Open / Close Door',
      };
    case 'lamp_cord':
      return {
        label: 'Lamp Pull Cord',
        hint: '[E] Toggle Light',
      };
    case 'cauldron':
      return {
        label: 'CAULDRON',
        hint: 'CAULDRON',
      };
    case 'packing_station':
      return {
        label: 'PACKING BENCH',
        hint: 'PACKING BENCH',
      };
    case 'cabin_mirror':
      return {
        label: 'Full-Body Mirror',
        hint: '[E] Look in Mirror',
      };
    case 'coop_radio':
      return {
        label: 'Walkie-Talkie Radio',
        hint: '[E] WALKIE-TALKIE RADIO',
      };
    case 'oil_barrel':
      return {
        label: 'Solar Oil Barrel',
        hint: '[E] Refill Lantern',
      };
    case 'shop_counter': {
      const shopName = item.shopId
        ? getShopCopy(item.shopId, 'en', {
            shopName: item.label,
            keeperName: '',
            greeting: '',
          }).shopName
        : item.label;
      return {
        label: shopName,
        hint: `[E] ${shopName}`,
      };
    }
    case 'signpost':
      return getTownSignInteractableCopy(item.id, 'en', item.label, item.hint);
    case 'delivery_box':
      return {
        label: item.townId ? getTownName(item.townId, 'en', item.label) : 'Delivery Box',
        hint: '[E] Speak with Recipient',
      };
    case 'berry_bush': {
      const lower = item.label.toLowerCase();
      if (lower.includes('veloz')) {
        return {
          label: 'Swift Berry Bush',
          hint: '[E] Eat Berry',
        };
      }
      if (lower.includes('revig') || lower.includes('vital')) {
        return {
          label: 'Vitality Berry Bush',
          hint: '[E] Eat Berry',
        };
      }
      if (lower.includes('salto') || lower.includes('pulo')) {
        return {
          label: 'Spring Berry Bush',
          hint: '[E] Eat Berry',
        };
      }
      return {
        label: 'Wild Berry Bush',
        hint: '[E] Eat Berry',
      };
    }
    case 'fruit_tree':
      return {
        label: 'Fruit Tree',
        hint: '[E] Shake Tree',
      };
    case 'fallen_fruit':
      return {
        label: 'Wild Forest Fruit',
        hint: '[E] Wild Forest Fruit',
      };
    default:
      return { label: item.label, hint: item.hint };
  }
}

export type ConfirmDialogAction = 'restart_day' | 'new_shift';

export interface ConfirmActionCopy {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}

export function getConfirmActionCopy(
  action: ConfirmDialogAction,
  language: GameLanguage,
  day?: number | null
): ConfirmActionCopy {
  const en = language === 'en';
  const resolvedDay = typeof day === 'number' && day > 0 ? day : 1;

  if (action === 'restart_day') {
    return {
      title: en ? 'Restart Day' : 'Reiniciar Dia',
      message: en
        ? `Are you sure you want to restart Day ${resolvedDay}? All progress made since this morning will be lost.`
        : `Tem certeza que deseja reiniciar o Dia ${resolvedDay}? Todo o progresso feito desde a manhã de hoje será perdido.`,
      confirmLabel: en ? 'Yes, Restart Day' : 'Sim, Reiniciar',
      cancelLabel: en ? 'Cancel' : 'Cancelar',
    };
  }

  return {
    title: en ? 'Start New Shift' : 'Novo Turno',
    message: en
      ? `Are you sure you want to start a New Shift? Your current saved progress (Day ${resolvedDay}) will be erased and replaced by a fresh run.`
      : `Tem certeza que deseja iniciar um Novo Turno? Seu progresso salvo atual (Dia ${resolvedDay}) será apagado e substituído por um novo jogo.`,
    confirmLabel: en ? 'Yes, New Shift' : 'Sim, Novo Turno',
    cancelLabel: en ? 'Cancel' : 'Cancelar',
  };
}


