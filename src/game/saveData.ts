import {
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createEmptyShelfSlots,
  createOrdersForDay,
  DEFAULT_URGENT_DEADLINE_HOURS,
  SHELF_SLOT_COUNT,
} from './alchemy';
import { isValidDifficultyId } from './difficulty';
import {
  clampBestiarySpread,
  isValidBestiaryEntryId,
  MAX_POLAROID_FILM_CARTRIDGES,
  POLAROID_FILM_CAPACITY,
  sanitizePolaroidMemosMap,
  type BestiaryEntryId,
  type PolaroidMemoMeta,
} from './bestiary';
import {
  sanitizeDragonflyCareState,
  type DragonflyCareState,
} from './dragonflyCare';
import {
  sanitizeCabinFireState,
  type CabinFireState,
} from './cabinFireCold';
import { createInitialGardenBeds } from './garden';
import { isValidGameLanguage, loadStoredLanguage } from './i18n';
import { INPUT_MODE_ORDER, loadStoredBottomHudHints } from './inputMode';
import { isValidGraphicsQuality, loadStoredGraphicsQuality } from './ps1Config';
import { formatClock, START_HOUR } from './timeCycle';
import {
  createInitialConsumables,
  createInitialUpgrades,
  MAX_CABIN_OIL_CHARGES,
} from './townCatalog';
import {
  sanitizeOrderHistory,
  sanitizeTownReputation,
} from './townReputation';
import {
  sanitizeNarrativeCutsceneFlags,
  type NarrativeCutsceneFlags,
} from './narrativeCutscenes';
import {
  sanitizeTutorialProgress,
  type TutorialProgressState,
} from './tutorialSystem';
import { getDeliverySpotById } from './townLayout';
import type {
  CarriedParcel,
  DeliveryOrder,
  GameSettings,
  GardenBedStatus,
  IngredientId,
  IngredientInventory,
  InputModePreference,
  OrderHistoryEntry,
  OrderTag,
  PackedBoxInventory,
  PlantSeedInventory,
  PlayerUpgrades,
  PotionId,
  PotionInventory,
  RecipeId,
  ShelfSlotItem,
  SpecialConsumables,
  TownReputationMap,
} from './types';
import {
  COLD_DURATION_NIGHTS,
  COLD_EXPOSURE_THRESHOLD,
  createInitialColdExposureState,
  type ColdExposureState,
  type StorageLike,
} from './weather';

export const GUEST_SAVE_KEY = 'vespera_guest_save_v1';
export const ACCOUNT_CACHE_KEY_PREFIX = 'vespera_account_save_cache_v1_';

export const DEFAULT_AUDIO_VOLUME_SETTINGS = {
  masterVolume: 1,
  sfxVolume: 1,
  ambienceVolume: 1,
  voicesVolume: 1,
} as const;

function clampVolumeUnit(val: unknown, fallback = 1): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, Math.round(val * 100) / 100));
}

export interface SerializableBestiaryProgress {
  unlocked: boolean;
  cameraUnlocked?: boolean;
  discoveredIds: BestiaryEntryId[];
  lastPage: number;
  photoMemos?: Record<string, PolaroidMemoMeta>;
  filmRemaining?: number;
  filmHintShown?: boolean;
  dragonflyCare?: DragonflyCareState;
  cabinFireState?: CabinFireState;
  townReputation?: TownReputationMap;
  orderHistory?: OrderHistoryEntry[];
  tutorialProgress?: TutorialProgressState;
  hasMushroomCoat?: boolean;
  wearingMushroomCoat?: boolean;
  narrativeCutscenes?: NarrativeCutsceneFlags;
  monsterPhotosTaken?: number;
}

export interface SerializableGameProgress {
  day: number;
  hourFloat: number;
  score: number;
  bestScore: number;
  barkCoins: number;
  upgrades: PlayerUpgrades;
  consumables: SpecialConsumables;
  oilFlasks: number;
  potionsCarried: number;
  hasWateringCan: boolean;
  hasRecipeBook?: boolean;
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  coldState: ColdExposureState;
  sneezeCooldown: number;
  emptyFlasks: number;
  completedDeliveriesCount: number;
  tutorialCompleted: boolean;
  tutorialReturnedToCabin: boolean;
  stealthAnimalHintShown?: boolean;
  activeContractOrderId: string | null;
  activeContractOrderIds?: string[];
  carriedParcels?: CarriedParcel[];
  nextOrderSequence?: number;
  deliveries: DeliveryOrder[];
  ingredients: IngredientInventory;
  seeds: PlantSeedInventory;
  craftedPotions: PotionInventory;
  shelfSlots: (ShelfSlotItem | null)[];
  packedBoxes: PackedBoxInventory;
  gardenBeds: GardenBedStatus[];
  cauldronIngredients: IngredientId[];
  discoveredIngredients: IngredientId[];
  discoveredRecipes: RecipeId[];
  packingBenchPotionId: PotionId | null;
  packingBenchPotions?: PotionId[];
  cabinOilCharges: number;
  carryingPurchasedOilBarrel: boolean;
  settings: GameSettings;
  bestiary?: SerializableBestiaryProgress;
}

const finiteNonNeg = (val: unknown, fallback = 0): number =>
  typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : fallback;

const intNonNeg = (val: unknown, fallback = 0): number =>
  Math.floor(finiteNonNeg(val, fallback));

function clampRecordNumbers<K extends string>(
  raw: unknown,
  defaults: Record<K, number>
): Record<K, number> {
  const out = { ...defaults };
  if (typeof raw === 'object' && raw !== null) {
    const src = raw as Record<string, unknown>;
    for (const key of Object.keys(defaults) as K[]) {
      out[key] = intNonNeg(src[key], defaults[key]);
    }
  }
  return out;
}

const VALID_POTION_IDS: PotionId[] = [
  'elixir_orvalho',
  'tonico_nevoa',
  'essencia_cinzas',
  'nectar_campestre',
  'infusao_silvestre',
  'filtro_lacustre',
  'elixir_crepusculo',
  'soro_asa_noturna',
  'orvalho_lunar',
  'elixir_asa_dourada',
];

function asPotionOrNull(v: unknown): PotionId | null {
  return typeof v === 'string' && (VALID_POTION_IDS as string[]).includes(v)
    ? (v as PotionId)
    : null;
}

function asShelfItemOrNull(v: unknown): ShelfSlotItem | null {
  if (v === 'polaroid_film') return 'polaroid_film';
  return asPotionOrNull(v);
}

export function sanitizeSerializableProgress(
  raw: unknown
): SerializableGameProgress | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const src = raw as Partial<SerializableGameProgress>;

  const day = Math.max(1, Math.min(99999, intNonNeg(src.day, 1)));
  const completedDeliveriesCount = Math.min(
    999999,
    intNonNeg(src.completedDeliveriesCount, 0)
  );
  const score = Math.min(999999999, intNonNeg(src.score, 0));
  const bestScore = Math.max(score, Math.min(999999999, intNonNeg(src.bestScore, 0)));
  const barkCoins = Math.min(999999999, intNonNeg(src.barkCoins, 35));

  const defaultUpgrades = createInitialUpgrades();
  const rawUpg = (src.upgrades ?? {}) as Partial<PlayerUpgrades>;
  const upgrades: PlayerUpgrades = {
    lanternLevel: Math.min(3, intNonNeg(rawUpg.lanternLevel, defaultUpgrades.lanternLevel)),
    bagLevel: Math.min(3, intNonNeg(rawUpg.bagLevel, defaultUpgrades.bagLevel)),
    fragileSeals: Math.min(99, intNonNeg(rawUpg.fragileSeals, defaultUpgrades.fragileSeals)),
    mapShortcutsUnlocked: Boolean(rawUpg.mapShortcutsUnlocked),
    dragonflySpeedLevel: Math.min(
      3,
      intNonNeg(rawUpg.dragonflySpeedLevel, defaultUpgrades.dragonflySpeedLevel)
    ),
    dragonflyAgilityLevel: Math.min(
      3,
      intNonNeg(rawUpg.dragonflyAgilityLevel, defaultUpgrades.dragonflyAgilityLevel)
    ),
    cloakLevel: Math.min(3, intNonNeg(rawUpg.cloakLevel, defaultUpgrades.cloakLevel)),
    cauldronLevel: Math.min(3, intNonNeg(rawUpg.cauldronLevel, defaultUpgrades.cauldronLevel)),
    cameraLensLevel: Math.min(
      3,
      intNonNeg(rawUpg.cameraLensLevel, defaultUpgrades.cameraLensLevel)
    ),
    cameraWideAngleLevel: Math.min(
      3,
      intNonNeg(rawUpg.cameraWideAngleLevel, defaultUpgrades.cameraWideAngleLevel)
    ),
    dragonflyCargoLevel: Math.min(
      3,
      Math.max(
        rawUpg.dragonflyDualCargo ? 1 : 0,
        intNonNeg(rawUpg.dragonflyCargoLevel, defaultUpgrades.dragonflyCargoLevel)
      )
    ),
    dragonflyDualCargo:
      Math.min(
        3,
        Math.max(
          rawUpg.dragonflyDualCargo ? 1 : 0,
          intNonNeg(rawUpg.dragonflyCargoLevel, defaultUpgrades.dragonflyCargoLevel)
        )
      ) >= 1,
  };

  const defaultCons = createInitialConsumables();
  const rawCons = (src.consumables ?? {}) as Partial<SpecialConsumables>;
  const consumables: SpecialConsumables = {
    soundFlasks: Math.min(5, intNonNeg(rawCons.soundFlasks, defaultCons.soundFlasks)),
    fairySweets: Math.min(5, intNonNeg(rawCons.fairySweets, defaultCons.fairySweets)),
    sprintTonics: Math.min(5, intNonNeg(rawCons.sprintTonics, defaultCons.sprintTonics)),
    hotTeas: Math.min(4, intNonNeg(rawCons.hotTeas, defaultCons.hotTeas)),
    warmElixirs: Math.min(4, intNonNeg(rawCons.warmElixirs, defaultCons.warmElixirs)),
    polaroidFilmCartridges: Math.min(
      MAX_POLAROID_FILM_CARTRIDGES,
      intNonNeg(rawCons.polaroidFilmCartridges, defaultCons.polaroidFilmCartridges)
    ),
  };

  const hasRaincoat = Boolean(src.hasRaincoat);
  const wearingRaincoat = hasRaincoat && Boolean(src.wearingRaincoat);
  const hasMushroomCoat = Boolean(src.bestiary?.hasMushroomCoat);
  const wearingMushroomCoat =
    hasMushroomCoat && !wearingRaincoat && Boolean(src.bestiary?.wearingMushroomCoat);

  const defaultCold = createInitialColdExposureState();
  const rawCold = (src.coldState ?? {}) as Partial<ColdExposureState>;
  const hasCold = Boolean(rawCold.hasCold);
  const coldState: ColdExposureState = {
    exposure: Math.min(
      COLD_EXPOSURE_THRESHOLD,
      finiteNonNeg(rawCold.exposure, defaultCold.exposure)
    ),
    pendingCold: Boolean(rawCold.pendingCold),
    hasCold,
    coldNightsRemaining: hasCold
      ? typeof rawCold.coldNightsRemaining === 'number' &&
        Number.isFinite(rawCold.coldNightsRemaining) &&
        rawCold.coldNightsRemaining > 0
        ? Math.min(COLD_DURATION_NIGHTS, Math.floor(rawCold.coldNightsRemaining))
        : COLD_DURATION_NIGHTS
      : 0,
  };

  const rawDeliveries = Array.isArray(src.deliveries) ? src.deliveries : [];
  const defaultOrders = createOrdersForDay(day, completedDeliveriesCount + 1);
  const deliveries: DeliveryOrder[] =
    rawDeliveries.length > 0
      ? rawDeliveries.slice(0, 6).map((d, idx) => {
          const fallback = defaultOrders[idx % defaultOrders.length];
          const item = (typeof d === 'object' && d !== null ? d : {}) as Partial<DeliveryOrder>;
          const townId = item.townId ?? fallback.townId;
          const houseId = typeof item.houseId === 'string' ? item.houseId : fallback.houseId;
          const spot = getDeliverySpotById(townId, houseId);
          const houseNumber =
            typeof item.houseNumber === 'number' && Number.isFinite(item.houseNumber)
              ? Math.max(1, Math.floor(item.houseNumber))
              : spot.houseNumber;
          const requiredCount =
            typeof item.requiredCount === 'number' && Number.isFinite(item.requiredCount)
              ? Math.max(1, Math.min(2, Math.floor(item.requiredCount)))
              : fallback.requiredCount ?? 1;
          const validTag: OrderTag =
            item.tag === 'entrega urgente' ||
            item.tag === 'receita pura' ||
            item.tag === 'selo noturno'
              ? item.tag
              : fallback.tag;
          const resolvedTag: OrderTag =
            day <= 1 && !item.delivered && validTag === 'entrega urgente'
              ? 'receita pura'
              : validTag;
          const urgentDeadlineHours =
            resolvedTag === 'entrega urgente' ? DEFAULT_URGENT_DEADLINE_HOURS : undefined;
          const acceptedAtHour =
            typeof item.acceptedAtHour === 'number' && Number.isFinite(item.acceptedAtHour)
              ? item.acceptedAtHour
              : undefined;
          const acceptedAtText =
            typeof item.acceptedAtText === 'string' && /^\d{2}:\d{2}$/.test(item.acceptedAtText)
              ? item.acceptedAtText
              : acceptedAtHour !== undefined
              ? formatClock(acceptedAtHour)
              : undefined;
          return {
            id: typeof item.id === 'string' && item.id ? item.id : fallback.id,
            orderNumber: intNonNeg(item.orderNumber, fallback.orderNumber),
            townId,
            townName: typeof item.townName === 'string' ? item.townName : fallback.townName,
            recipient: typeof item.recipient === 'string' ? item.recipient : fallback.recipient,
            houseId,
            houseNumber,
            houseLabel: typeof item.houseLabel === 'string' ? item.houseLabel : spot.houseLabel,
            potionId: asPotionOrNull(item.potionId) ?? fallback.potionId,
            potionName:
              typeof item.potionName === 'string' ? item.potionName : fallback.potionName,
            requiredCount,
            recipeLabel:
              typeof item.recipeLabel === 'string' ? item.recipeLabel : fallback.recipeLabel,
            tag: resolvedTag,
            ...(urgentDeadlineHours !== undefined ? { urgentDeadlineHours } : {}),
            ...(acceptedAtHour !== undefined ? { acceptedAtHour } : {}),
            ...(acceptedAtText !== undefined ? { acceptedAtText } : {}),
            x: typeof item.x === 'number' && Number.isFinite(item.x) ? item.x : fallback.x,
            z: typeof item.z === 'number' && Number.isFinite(item.z) ? item.z : fallback.z,
            delivered: Boolean(item.delivered),
          };
        })
      : defaultOrders;

  const activeContractOrderId =
    typeof src.activeContractOrderId === 'string' &&
    deliveries.some((d) => d.id === src.activeContractOrderId && !d.delivered)
      ? src.activeContractOrderId
      : null;

  const maxContracts = 1 + upgrades.dragonflyCargoLevel;
  const rawActiveIds = Array.isArray(src.activeContractOrderIds)
    ? src.activeContractOrderIds
    : activeContractOrderId
    ? [activeContractOrderId]
    : [];
  const activeContractOrderIds = Array.from(
    new Set(
      rawActiveIds.filter(
        (id): id is string =>
          typeof id === 'string' && deliveries.some((d) => d.id === id && !d.delivered)
      )
    )
  ).slice(0, maxContracts);
  const resolvedPrimaryContractId = activeContractOrderIds[0] ?? activeContractOrderId ?? null;

  // Backfill frozen acceptance timestamp once for legacy saves with active contracts
  const savedHourFallback =
    typeof src.hourFloat === 'number' && Number.isFinite(src.hourFloat)
      ? src.hourFloat
      : START_HOUR;
  for (const activeId of activeContractOrderIds) {
    const activeOrd = deliveries.find((d) => d.id === activeId && !d.delivered);
    if (activeOrd && !activeOrd.acceptedAtText) {
      activeOrd.acceptedAtHour = activeOrd.acceptedAtHour ?? savedHourFallback;
      activeOrd.acceptedAtText = formatClock(activeOrd.acceptedAtHour);
    }
  }

  const rawCarriedParcels = Array.isArray(src.carriedParcels) ? src.carriedParcels : [];
  const carriedParcels: CarriedParcel[] = [];
  for (const rawP of rawCarriedParcels) {
    if (carriedParcels.length >= maxContracts) break;
    if (typeof rawP !== 'object' || rawP === null) continue;
    const p = rawP as Partial<CarriedParcel>;
    if (typeof p.orderId !== 'string') continue;
    const matchingOrder = deliveries.find((d) => d.id === p.orderId && !d.delivered);
    if (!matchingOrder) continue;
    if (carriedParcels.some((existing) => existing.orderId === p.orderId)) continue;
    const slot: 'hand' | 'rack' =
      p.slot === 'rack' &&
      upgrades.dragonflyCargoLevel >= 1 &&
      carriedParcels.some((e) => e.slot === 'hand')
        ? 'rack'
        : carriedParcels.some((e) => e.slot === 'hand')
        ? 'rack'
        : 'hand';
    const potionCount =
      typeof p.potionCount === 'number' && Number.isFinite(p.potionCount)
        ? Math.max(1, Math.min(2, Math.floor(p.potionCount)))
        : matchingOrder.requiredCount ?? 1;
    carriedParcels.push({
      orderId: matchingOrder.id,
      townId: matchingOrder.townId,
      townName: matchingOrder.townName,
      recipient: matchingOrder.recipient,
      houseId: matchingOrder.houseId,
      houseNumber: matchingOrder.houseNumber,
      houseLabel: matchingOrder.houseLabel,
      potionId: matchingOrder.potionId,
      potionName: matchingOrder.potionName,
      potionCount,
      reinforced: Boolean(p.reinforced),
      slot,
    });
  }
  const maxOrderNum = deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0);
  const nextOrderSequence = Math.max(
    maxOrderNum + 1,
    completedDeliveriesCount + 1,
    intNonNeg(src.nextOrderSequence, maxOrderNum + 1)
  );

  const rawShelf = Array.isArray(src.shelfSlots) ? src.shelfSlots : createEmptyShelfSlots();
  const shelfSlots: (ShelfSlotItem | null)[] = Array.from({ length: SHELF_SLOT_COUNT }, (_, idx) =>
    asShelfItemOrNull(rawShelf[idx])
  );

  const defaultBeds = createInitialGardenBeds();
  const rawBeds = Array.isArray(src.gardenBeds) ? src.gardenBeds : [];
  const gardenBeds: GardenBedStatus[] = defaultBeds.map((fb, idx) => {
    const rawEntry = rawBeds[idx];
    const hasSavedBed = typeof rawEntry === 'object' && rawEntry !== null;
    const b = (hasSavedBed ? rawEntry : {}) as Partial<GardenBedStatus>;
    // Saves antigos de 4 canteiros não possuíam `unlocked`; preserva os 4 antigos desbloqueados e mantém novos (5 e 6) bloqueados
    const unlocked = hasSavedBed
      ? b.unlocked !== undefined
        ? Boolean(b.unlocked)
        : rawBeds.length <= 4 && idx < 4
        ? true
        : fb.unlocked !== false
      : fb.unlocked !== false;
    return {
      id: typeof b.id === 'string' && b.id ? b.id : fb.id,
      unlocked,
      stage: unlocked ? b.stage ?? fb.stage : 'empty',
      ingredientId: unlocked ? b.ingredientId ?? null : null,
      watered: unlocked ? Boolean(b.watered) : false,
      nightsRemaining: unlocked ? intNonNeg(b.nightsRemaining, fb.nightsRemaining) : 0,
    };
  });

  const rawSettings = (src.settings ?? {}) as Partial<GameSettings>;
  const settings: GameSettings = {
    headBobEnabled: rawSettings.headBobEnabled !== false,
    ps1JitterEnabled: rawSettings.ps1JitterEnabled !== false,
    bottomHudHintsEnabled:
      typeof rawSettings.bottomHudHintsEnabled === 'boolean'
        ? rawSettings.bottomHudHintsEnabled
        : loadStoredBottomHudHints(),
    muted: Boolean(rawSettings.muted),
    masterVolume: clampVolumeUnit(
      rawSettings.masterVolume,
      DEFAULT_AUDIO_VOLUME_SETTINGS.masterVolume
    ),
    sfxVolume: clampVolumeUnit(rawSettings.sfxVolume, DEFAULT_AUDIO_VOLUME_SETTINGS.sfxVolume),
    ambienceVolume: clampVolumeUnit(
      rawSettings.ambienceVolume,
      DEFAULT_AUDIO_VOLUME_SETTINGS.ambienceVolume
    ),
    voicesVolume: clampVolumeUnit(
      rawSettings.voicesVolume,
      DEFAULT_AUDIO_VOLUME_SETTINGS.voicesVolume
    ),
    difficulty: isValidDifficultyId(rawSettings.difficulty) ? rawSettings.difficulty : 'normal',
    inputModePreference:
      rawSettings.inputModePreference &&
      INPUT_MODE_ORDER.includes(rawSettings.inputModePreference as InputModePreference)
        ? (rawSettings.inputModePreference as InputModePreference)
        : 'auto',
    language: isValidGameLanguage(rawSettings.language)
      ? rawSettings.language
      : loadStoredLanguage(),
    graphicsQuality: isValidGraphicsQuality(rawSettings.graphicsQuality)
      ? rawSettings.graphicsQuality
      : loadStoredGraphicsQuality(),
  };

  return {
    day,
    hourFloat:
      typeof src.hourFloat === 'number' && Number.isFinite(src.hourFloat)
        ? Math.max(0, Math.min(24, src.hourFloat))
        : START_HOUR,
    score,
    bestScore,
    barkCoins,
    upgrades,
    consumables,
    oilFlasks: Math.min(10, intNonNeg(src.oilFlasks, 2)),
    potionsCarried: Math.min(20, intNonNeg(src.potionsCarried, 1)),
    hasWateringCan: Boolean(src.hasWateringCan),
    hasRecipeBook:
      src.hasRecipeBook !== undefined
        ? Boolean(src.hasRecipeBook)
        : Array.isArray(src.discoveredRecipes) && src.discoveredRecipes.length > 0,
    hasRaincoat,
    wearingRaincoat,
    coldState,
    sneezeCooldown: finiteNonNeg(src.sneezeCooldown, 0),
    emptyFlasks: Math.min(20, intNonNeg(src.emptyFlasks, 0)),
    completedDeliveriesCount,
    tutorialCompleted: Boolean(src.tutorialCompleted),
    tutorialReturnedToCabin: Boolean(src.tutorialReturnedToCabin),
    stealthAnimalHintShown: Boolean(src.stealthAnimalHintShown),
    activeContractOrderId: resolvedPrimaryContractId,
    activeContractOrderIds,
    carriedParcels,
    nextOrderSequence,
    deliveries,
    ingredients: clampRecordNumbers(src.ingredients, createEmptyIngredients()),
    seeds: clampRecordNumbers(src.seeds, createEmptySeeds()),
    craftedPotions: clampRecordNumbers(src.craftedPotions, createEmptyPotions()),
    shelfSlots,
    packedBoxes: clampRecordNumbers(src.packedBoxes, createEmptyPackedBoxes()),
    gardenBeds,
    cauldronIngredients: Array.isArray(src.cauldronIngredients)
      ? (src.cauldronIngredients.slice(0, 3) as IngredientId[])
      : [],
    discoveredIngredients: Array.isArray(src.discoveredIngredients)
      ? (src.discoveredIngredients.slice(0, 32) as IngredientId[])
      : [],
    discoveredRecipes: Array.isArray(src.discoveredRecipes)
      ? (src.discoveredRecipes.slice(0, 48) as RecipeId[])
      : [],
    packingBenchPotionId: asPotionOrNull(src.packingBenchPotionId),
    packingBenchPotions: (() => {
      if (Array.isArray(src.packingBenchPotions)) {
        return src.packingBenchPotions
          .map((p) => asPotionOrNull(p))
          .filter((p): p is PotionId => p !== null)
          .slice(0, 2);
      }
      const single = asPotionOrNull(src.packingBenchPotionId);
      return single ? [single] : [];
    })(),
    cabinOilCharges: Math.min(
      MAX_CABIN_OIL_CHARGES,
      intNonNeg(src.cabinOilCharges, MAX_CABIN_OIL_CHARGES)
    ),
    carryingPurchasedOilBarrel: Boolean(src.carryingPurchasedOilBarrel),
    settings,
    bestiary: {
      unlocked: Boolean(src.bestiary?.unlocked),
      cameraUnlocked:
        src.bestiary?.cameraUnlocked !== undefined
          ? Boolean(src.bestiary.cameraUnlocked)
          : Boolean(src.bestiary?.unlocked),
      discoveredIds: Array.isArray(src.bestiary?.discoveredIds)
        ? Array.from(
            new Set(src.bestiary.discoveredIds.filter((id): id is BestiaryEntryId => isValidBestiaryEntryId(id)))
          ).slice(0, 64)
        : [],
      lastPage: clampBestiarySpread(src.bestiary?.lastPage ?? 0),
      photoMemos: sanitizePolaroidMemosMap(src.bestiary?.photoMemos),
      filmRemaining:
        typeof src.bestiary?.filmRemaining === 'number' &&
        Number.isFinite(src.bestiary.filmRemaining)
          ? Math.max(0, Math.min(POLAROID_FILM_CAPACITY, Math.floor(src.bestiary.filmRemaining)))
          : POLAROID_FILM_CAPACITY,
      filmHintShown: Boolean(src.bestiary?.filmHintShown),
      dragonflyCare: sanitizeDragonflyCareState(src.bestiary?.dragonflyCare),
      cabinFireState: sanitizeCabinFireState(src.bestiary?.cabinFireState),
      townReputation: sanitizeTownReputation(src.bestiary?.townReputation),
      orderHistory: sanitizeOrderHistory(src.bestiary?.orderHistory),
      tutorialProgress: sanitizeTutorialProgress(src.bestiary?.tutorialProgress, {
        day,
        tutorialCompleted: Boolean(src.tutorialCompleted),
      }),
      hasMushroomCoat,
      wearingMushroomCoat,
      narrativeCutscenes: sanitizeNarrativeCutsceneFlags(src.bestiary?.narrativeCutscenes),
      monsterPhotosTaken: Math.min(9999, intNonNeg(src.bestiary?.monsterPhotosTaken, 0)),
    },
  };
}

export interface FirestoreGameSavePayload {
  ownerId: string;
  schemaVersion: 1;
  day: number;
  score: number;
  bestScore: number;
  barkCoins: number;
  completedDeliveriesCount: number;
  hasCold: boolean;
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  snapshot: SerializableGameProgress;
}

export function buildFirestoreSavePayload(
  uid: string,
  progress: SerializableGameProgress
): FirestoreGameSavePayload {
  const clean = sanitizeSerializableProgress(progress) ?? progress;
  return {
    ownerId: uid,
    schemaVersion: 1,
    day: Math.max(1, Math.floor(clean.day)),
    score: Math.max(0, clean.score),
    bestScore: Math.max(clean.score, clean.bestScore),
    barkCoins: Math.max(0, clean.barkCoins),
    completedDeliveriesCount: Math.max(0, Math.floor(clean.completedDeliveriesCount)),
    hasCold: Boolean(clean.coldState.hasCold),
    hasRaincoat: Boolean(clean.hasRaincoat),
    wearingRaincoat: Boolean(clean.hasRaincoat && clean.wearingRaincoat),
    snapshot: clean,
  };
}

export function saveLocalProgressBackup(
  key: string,
  progress: SerializableGameProgress,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    target.setItem(key, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalProgressBackup(
  key: string,
  storage?: StorageLike | null
): SerializableGameProgress | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(key);
    if (!raw) return null;
    return sanitizeSerializableProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}
