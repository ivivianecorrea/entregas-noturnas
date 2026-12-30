import type { AchievementAccountState, BadgeId } from './achievements';
import type { DailyTutorialHudView } from './tutorialSystem';
import type { WellBucketState } from './dragonflyCare';
import type { GameLanguage } from './i18n';
import type { BlackCutsceneHudView } from './narrativeCutscenes';
import type { WakeCutsceneHudState } from './wakeCutscene';
export type TimePhase = 'Manhã' | 'Tarde' | 'Anoitecer' | 'Noite' | 'Madrugada';

export type LeftHandItem =
  | 'none'
  | 'parcel_box'
  | 'potion'
  | 'empty_flask'
  | 'ingredient'
  | 'watering_can'
  | 'water_bucket'
  | 'bestiary'
  | 'recipe_book'
  | 'polaroid_film';

export type ShelfSlotItem = PotionId | 'polaroid_film';

export type ActiveOverlayScreen = 'none' | 'list' | 'map' | 'backpack' | 'gallery';

export type LanternMode = 'strong' | 'low' | 'off';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherKind =
  | 'clear'
  | 'light_rain'
  | 'heavy_rain'
  | 'light_snow'
  | 'heavy_snow';

export type MonsterArchetype =
  | 'distant_silhouette'
  | 'peeking_gnome'
  | 'tall_big_eyes'
  | 'smooth_watcher'
  | 'shadow_puller'
  | 'moss_statue'
  | 'dew_tracker'
  | 'thorn_runner'
  | 'magpie_fairy'
  | 'spore_crawler'
  | 'drowned_reflection'
  | 'vine_hanged'
  | 'parcel_thief'
  | 'jumpscare_stalker';

export type TownId = 'mushroom_skylight' | 'mirror_bridge' | 'willow_root';

export type FaunaSpecies =
  | 'fox'
  | 'deer'
  | 'owl'
  | 'boar'
  | 'beetle'
  | 'frog'
  | 'rabbit'
  | 'squirrel';

export interface FaunaMapMarker {
  id: string;
  zoneId?: string;
  species: FaunaSpecies;
  label: string;
  dropLabel: string;
  x: number;
  z: number;
  active: boolean;
  onCooldown: boolean;
}

export type ShopId =
  | 'lantern_atelier'
  | 'pocket_warehouse'
  | 'flask_cork_shop'
  | 'map_stall'
  | 'travel_apothecary'
  | 'dragonfly_workshop';

export type GameMode = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'none' | 'day_complete' | 'oil_depleted' | 'forest_lost';

// Plantas cultiváveis nos canteiros da cabana (ervas base + flores de bioma)
export type PlantIngredientId =
  | 'flor_orvalho'
  | 'cogumelo_vidro'
  | 'folha_cinza'
  | 'flor_campo'
  | 'flor_floresta'
  | 'flor_agua';

// Flores selvagens de biomas (Campo, Floresta e Água) e frutas de árvores/arbustos
export type FlowerIngredientId = 'flor_campo' | 'flor_floresta' | 'flor_agua';
export type FruitIngredientId = 'fruta_silvestre' | 'frutinha_arbusto';

export type RareIngredientId =
  | 'esporo_dourado'
  | 'lagrima_espelho'
  | 'seiva_salgueiro';

export type IngredientId =
  | PlantIngredientId
  | FlowerIngredientId
  | FruitIngredientId
  | 'oleo_luminoso'
  | 'resina'
  | 'pena_coruja'
  | 'asa_morcego'
  | RareIngredientId;

// Poções básicas (2 ingredientes) e complexas (3 ingredientes: flores + gotas de animais, desbloqueadas gradualmente a partir do Dia 3)
export type PotionId =
  | 'elixir_orvalho'
  | 'tonico_nevoa'
  | 'essencia_cinzas'
  | 'nectar_campestre'
  | 'infusao_silvestre'
  | 'filtro_lacustre'
  | 'elixir_crepusculo'
  | 'soro_asa_noturna'
  | 'orvalho_lunar'
  | 'elixir_asa_dourada';

export type RecipeId =
  | PotionId
  | 'oleo_solar'
  | 'oleo_brasa'
  | 'oleo_cristalino'
  | 'oleo_cinzas'
  | 'cura_campestre'
  | 'frasco_suspiro'
  | 'tonico_agilidade'
  | 'elixir_termico'
  | 'tonico_floral'
  | 'unguento_lacustre'
  | 'oleo_plumagem'
  | 'elixir_eco_noturno'
  | 'oleo_morcego';

export type OrderTag = 'entrega urgente' | 'receita pura' | 'selo noturno';

export type IngredientInventory = Record<IngredientId, number>;
export type PlantSeedInventory = Record<PlantIngredientId, number>;
export type PotionInventory = Record<PotionId, number>;
export type PackedBoxInventory = Record<TownId, number>;

export type PlantBedStage = 'empty' | 'planted_dry' | 'growing' | 'ready';

export interface GardenBedStatus {
  id: string;
  // Canteiros 1 e 2 começam desbloqueados; 3 a 6 são compráveis no quintal
  unlocked?: boolean;
  stage: PlantBedStage;
  ingredientId: PlantIngredientId | null;
  watered: boolean;
  nightsRemaining: number;
}

export interface DeliveryOrder {
  id: string;
  orderNumber: number;
  townId: TownId;
  townName: string;
  recipient: string;
  houseId?: string;
  houseNumber?: number;
  houseLabel?: string;
  potionId: PotionId;
  potionName: string;
  requiredCount?: number;
  recipeLabel: string;
  tag: OrderTag;
  urgentDeadlineHours?: number;
  acceptedAtHour?: number;
  acceptedAtText?: string;
  x: number;
  z: number;
  delivered: boolean;
}

export type TownReputationMap = Record<TownId, number>;

export interface OrderHistoryEntry {
  id: string;
  orderNumber: number;
  townId: TownId;
  townName: string;
  houseNumber?: number;
  recipient: string;
  potionId: PotionId;
  requiredCount: number;
  tag: OrderTag;
  urgentDeadlineHours?: number;
  acceptedAtText?: string;
  completedAtText: string;
  completedDay: number;
  coinsEarned: number;
}

export type OrderStampOutcome = 'completed' | 'failed';

export interface OrderStampEvent {
  id: number;
  outcome: OrderStampOutcome;
  reason?: 'delivered' | 'expired' | 'sleep';
  orders: DeliveryOrder[];
}

export interface CarriedParcel {
  orderId: string;
  townId: TownId;
  townName: string;
  recipient: string;
  houseId?: string;
  houseNumber?: number;
  houseLabel?: string;
  potionId: PotionId;
  potionName: string;
  potionCount?: number;
  reinforced: boolean;
  slot: 'hand' | 'rack';
}

export interface PlayerUpgrades {
  lanternLevel: number; // Lampião Aprimorado: 0..3 (+raio de luz e duração de óleo)
  bagLevel: number; // Alforjes da Libélula: 0..3 (+capacidade máxima de ingredientes)
  fragileSeals: number; // Loja de Frascos e Rolhas: lacres resistentes acumuláveis
  mapShortcutsUnlocked: boolean; // Banca de Mapas: marca atalhos no mapa e bosque
  dragonflySpeedLevel: number; // Arnês de Voo: 0..3 (+velocidade de voo da libélula)
  dragonflyAgilityLevel: number; // Arnês de Voo: 0..3 (+agilidade de pouso/decolagem)
  cloakLevel: number; // Capa Reforçada: 0..3 (+vitalidade máxima)
  cauldronLevel: number; // Caldeirão de Cobre: 0..3 (-tempo de preparo e chance de frasco extra)
  cameraLensLevel: number; // Lente Teleobjetiva Polaroid: 0..3 (expande zoom máximo até 5.5x)
  cameraWideAngleLevel: number; // Lente Grande-Angular Polaroid: 0..3 (expande zoom mínimo até 0.7x)
  dragonflyCargoLevel: number; // Bagageiro de Madeira na Libélula: 0..3 (comporta 1..3 caixas na libélula; total 2..4 encomendas)
  dragonflyDualCargo: boolean; // Flag de compatibilidade (>= 1 caixa no bagageiro)
}

export interface SpecialConsumables {
  soundFlasks: number; // Frasco de Suspiro/Som [G]
  fairySweets: number; // Doces para distrair Fadas-Gralha [T]
  sprintTonics: number; // Tônico de Corrida [K]
  hotTeas: number; // Chá Quente [H]
  warmElixirs: number; // Elixir Térmico [J]
  polaroidFilmCartridges: number; // Cartuchos de Filme Polaroid (10 poses cada)
}

export interface AabbCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  minY?: number;
  walkableTopY?: number;
  isWall?: boolean;
  obb?: {
    centerX: number;
    centerZ: number;
    halfW: number;
    halfD: number;
    angleY: number;
  };
}

export type InteractableKind =
  | 'plant_bed'
  | 'wild_plant'
  | 'watering_can'
  | 'critter'
  | 'order_board'
  | 'cauldron'
  | 'empty_flask_basket'
  | 'packing_station'
  | 'oil_barrel'
  | 'bed'
  | 'dragonfly'
  | 'giant_frog'
  | 'delivery_box'
  | 'shop_counter'
  | 'signpost'
  | 'dropped_parcel'
  | 'coat_rack'
  | 'mushroom_coat_rack'
  | 'lamp_cord'
  | 'window_curtain'
  | 'cabin_door'
  | 'polaroid_camera'
  | 'study_desk'
  | 'recipe_book'
  | 'photo_gallery'
  | 'dragonfly_plush'
  | 'frog_plush'
  | 'campfire'
  | 'berry_bush'
  | 'fruit_tree'
  | 'fallen_fruit'
  | 'bat'
  | 'water_well'
  | 'wood_shed'
  | 'forest_stick'
  | 'cabin_hearth'
  | 'town_crystals'
  | 'cabin_mirror'
  | 'coop_radio';

export interface InteractableInfo {
  id: string;
  kind: InteractableKind;
  label: string;
  hint: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  ingredientId?: IngredientId;
  shopId?: ShopId;
  townId?: TownId;
}

export type DifficultyId = 'easy' | 'normal' | 'hard';
export type GraphicsQualityMode = 'high' | 'medium' | 'low';

export type InputModePreference = 'auto' | 'pc' | 'touch';
export type ActiveControlMode = 'pc' | 'touch';

export interface AudioVolumeSettings {
  masterVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  voicesVolume: number;
}

export interface GameSettings extends AudioVolumeSettings {
  headBobEnabled: boolean;
  ps1JitterEnabled: boolean;
  bottomHudHintsEnabled: boolean;
  muted: boolean;
  difficulty: DifficultyId;
  inputModePreference: InputModePreference;
  language: GameLanguage;
  graphicsQuality?: GraphicsQualityMode;
}

export type ActiveStationModal =
  | 'none'
  | 'order_board'
  | 'plant_bed';

export type ActiveDialogue =
  | {
      kind: 'shop';
      shopId: ShopId;
      townName: string;
      shopName: string;
      keeperName: string;
      greeting: string;
    }
  | {
      kind: 'recipient';
      orderId: string;
      townName: string;
      recipientName: string;
      greeting: string;
      deliveredLine: string;
    };

export interface BestiaryPageScreenRect {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

export interface BestiarySpreadScreenBounds {
  left: BestiaryPageScreenRect;
  right: BestiaryPageScreenRect;
}

export interface TownCrystalScreenPoint {
  xPct: number;
  yPct: number;
}

export interface TownCrystalScreenBounds {
  townId: TownId;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  clipPolygon: [
    TownCrystalScreenPoint,
    TownCrystalScreenPoint,
    TownCrystalScreenPoint,
    TownCrystalScreenPoint,
  ];
  opacity: number;
}

export interface PolaroidGalleryItem {
  id: string;
  kind: 'bestiary' | 'scenic';
  categoryLabel: string;
  badge: string;
  accentHex: string;
  pinColorHex: string;
  defaultCaption: string;
  customMemo: string;
  caption: string;
  dateStamp: string;
  defaultDateStamp: string;
  dataUrl: string | null;
}

export interface HudSnapshot {
  mode: GameMode;
  outcome: GameOutcome;
  activeStation: ActiveStationModal;
  activeBedId: string | null;
  activeOrderBoardOrderId: string | null;
  activeDialogue: ActiveDialogue | null;
  activeOverlay: ActiveOverlayScreen;
  day: number;
  hourFloat: number;
  clockText: string;
  phase: TimePhase;
  season: SeasonId;
  dayInSeason: number;
  health: number;
  maxHealth: number;
  baseMaxHealth: number;
  stamina: number;
  maxStamina: number;
  baseMaxStamina: number;
  lanternOil: number;
  maxLanternOil: number;
  lanternMode: LanternMode;
  lanternEmber: boolean;
  oilFlasks: number;
  potionsCarried: number;
  maxPotions: number;
  maxIngredients: number;
  maxOilFlasks: number;
  barkCoins: number;
  upgrades: PlayerUpgrades;
  consumables: SpecialConsumables;
  sprintBoostTimer: number;
  berrySpeedTimer: number;
  berryRegenTimer: number;
  berryJumpTimer: number;
  waterZone: 'dry' | 'shallow' | 'deep';
  submergedEye: boolean;
  ingredients: IngredientInventory;
  seeds: PlantSeedInventory;
  craftedPotions: PotionInventory;
  shelfPotions: PotionInventory;
  packedBoxes: PackedBoxInventory;
  activeParcelTownId: TownId | null;
  hasWateringCan: boolean;
  hasPolaroidCamera: boolean;
  hasBestiaryKit: boolean;
  hasRecipeBook: boolean;
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  hasMushroomCoat: boolean;
  wearingMushroomCoat: boolean;
  hasCold: boolean;
  coldNightsRemaining: number;
  pendingCold: boolean;
  rainExposure: number;
  coldImmunityTimer: number;
  nearCampfire: boolean;
  sticksCarried: number;
  maxCarriedSticks: number;
  shedSticks: number;
  maxShedSticks: number;
  cabinHearthLit: boolean;
  cabinHearthFuel: number;
  cabinHearthMaxFuel: number;
  sneezeAnimActive: boolean;
  sneezeAnimId: number;
  gardenBeds: GardenBedStatus[];
  leftHandItem: LeftHandItem;
  equippedPotionId: PotionId | null;
  equippedIngredientId: IngredientId | null;
  holdingEmptyFlask: boolean;
  holdingWateringCan: boolean;
  holdingWaterBucket: boolean;
  waterBucketHasWater: boolean;
  wateringCanWater: number;
  maxWateringCanWater: number;
  wellBucketState: WellBucketState;
  holdingBestiary: boolean;
  holdingRecipeBook: boolean;
  holdingPolaroidFilm: boolean;
  polaroidViewfinderActive: boolean;
  polaroidEquipPhase: 'stored' | 'raising' | 'ready' | 'lowering';
  polaroidShotsCount: number;
  polaroidFilmRemaining: number;
  polaroidFilmMax: number;
  polaroidFilmCartridges: number;
  polaroidReloading: boolean;
  polaroidZoom: number;
  polaroidMinZoom: number;
  polaroidMaxZoom: number;
  polaroidFlashAlpha: number;
  polaroidDeveloping: boolean;
  bestiaryBookPhase: 'closed' | 'opening' | 'open' | 'closing';
  bestiaryBookSpread: number;
  bestiaryBookTotalSpreads: number;
  bestiaryDiscoveredCount: number;
  bestiaryTotalCount: number;
  bestiaryDiscoveredIds: string[];
  bestiaryPageBounds: BestiarySpreadScreenBounds | null;
  bestiaryFlipping: boolean;
  bestiaryCurrentPhotoDataUrl: string | null;
  bestiaryAlertText: string | null;
  recipeBookPhase: 'closed' | 'opening' | 'open' | 'closing';
  recipeBookSpread: number;
  recipeBookTotalSpreads: number;
  recipeBookPageBounds: BestiarySpreadScreenBounds | null;
  recipeBookFlipping: boolean;
  photoGalleryItems: PolaroidGalleryItem[];
  photoGallerySelectedId: string | null;
  backpackOpen: boolean;
  backpackEmpty: boolean;
  backpackHoveredItem: {
    name: string;
    count: number;
    showCount?: boolean;
    screenX: number;
    screenY: number;
  } | null;
  cauldronIngredients: IngredientId[];
  cauldronState: 'empty' | 'brewing' | 'ready' | 'spoiled';
  cauldronReadyPotionId: PotionId | null;
  discoveredIngredients: IngredientId[];
  discoveredRecipes: RecipeId[];
  packingBenchPotionId: PotionId | null;
  packingBenchPotions?: PotionId[];
  cabinOilCharges: number;
  maxCabinOilCharges: number;
  carryingPurchasedOilBarrel: boolean;
  isCarryingBox: boolean;
  isCrouching: boolean;
  isMounted: boolean;
  isRidingDragonfly: boolean;
  dragonflyDryDays: number;
  dragonflyHydratedToday: boolean;
  dragonflyCanSprint: boolean;
  isPointerLocked: boolean;
  nightEscalation: number;
  weatherState: WeatherKind;
  rainIntensity: number;
  snowIntensity: number;
  soakedIntensity: number;
  isBeingDragged: boolean;
  dragIntensity: number;
  struggleProgress: number;
  dragMonsterName: string | null;
  inCrossroadsFog: boolean;
  onSafeShortcut: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  dragonflyX: number;
  dragonflyZ: number;
  dragonflyYaw: number;
  altitude: number;
  completedDeliveriesCount: number;
  dayDeliveriesCount?: number;
  currentDeliveryNumber: number;
  tutorialCompleted: boolean;
  tutorialReturnedToCabin: boolean;
  tutorialRewardGranted: boolean;
  tutorialDayView: DailyTutorialHudView | null;
  lastTutorialDayRewardText: string | null;
  activeContractOrderId: string | null;
  activeContractOrderIds: string[];
  carriedParcels: CarriedParcel[];
  activeHandParcelOrderId: string | null;
  deliveries: DeliveryOrder[];
  orderHistory: OrderHistoryEntry[];
  townReputation: TownReputationMap;
  activeOrderStampEvent: OrderStampEvent | null;
  crystalFocusActive: boolean;
  crystalScreenBounds: TownCrystalScreenBounds[];
  mirrorFocusActive?: boolean;
  faunaMarkers: FaunaMapMarker[];
  activePrompt: { label: string; hint: string; available: boolean } | null;
  toastMessage: string | null;
  animalStealthHintText: string | null;
  polaroidFilmHintText: string | null;
  healAnimActive: boolean;
  healAnimId: number;
  settings: GameSettings;
  activeControlMode: ActiveControlMode;
  score: number;
  bestScore: number;
  achievements: AchievementAccountState;
  recentBadgeUnlock: {
    id: BadgeId;
    title: string;
    accentHex: string;
    unlockSeq: number;
  } | null;
  wakeCutscene: WakeCutsceneHudState;
  narrativeCutscene?: BlackCutsceneHudView | null;
  jumpscare: {
    active: boolean;
    seq: number;
    progress: number;
    phraseCount: number;
  };
  roadGiantWarning: boolean;
  roadGiantBlackout: boolean;
  coop?: CoopStatusSnapshot;
  appearance?: {
    hatColor: import('./playerAppearance').HatColorId;
    bodyColor: import('./playerAppearance').BodyColorId;
  };
}

export type CoopConnectionPhase =
  | 'idle'
  | 'loading'
  | 'hosting'
  | 'connecting'
  | 'connected'
  | 'error';

export interface CoopPartnerMarkerSnapshot {
  visible: boolean;
  screenX: number;
  screenY: number;
  distanceMeters: number;
  offScreen: boolean;
  pingActive: boolean;
}

export interface CoopChatBubbleSnapshot {
  id: number;
  sender: 'self' | 'peer';
  text: string;
  screenX: number;
  screenY: number;
  opacity: number;
}

export interface CoopChatHistoryEntry {
  id: number;
  sender: 'self' | 'peer';
  text: string;
  opacity: number;
}

export interface CoopStatusSnapshot {
  phase: CoopConnectionPhase;
  role: 'none' | 'host' | 'guest';
  roomCode: string;
  peerConnected: boolean;
  errorText: string | null;
  radioOwned?: boolean;
  radioMuted?: boolean;
  radioSignalState?: 'strong' | 'weak' | 'no_signal';
  radioSignal?: number;
  chatOpen?: boolean;
  partnerMarker?: CoopPartnerMarkerSnapshot | null;
  chatBubbles?: CoopChatBubbleSnapshot[];
  chatHistory?: CoopChatHistoryEntry[];
}

